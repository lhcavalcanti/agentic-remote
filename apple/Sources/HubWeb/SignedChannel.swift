import AgenticKit
import WebKit

extension WebWorkspace: SignedChannel {
    package func perform(_ call: HubCall) async throws -> (Data, HTTPURLResponse) {
        let request = call.request
        guard sealed, let marker = document, view.url == health, !view.isLoading,
              let url = request.url, url.absoluteString.hasPrefix(origin.url.absoluteString + "/api/"),
              let method = request.httpMethod, ["GET", "POST", "PATCH", "DELETE", "PUT"].contains(method) else { throw HubError.access }
        let write = method != "GET"
        let headers = (request.allHTTPHeaderFields ?? [:]).filter {
            ["content-type", "accept", "x-requested-with", "x-transcript-window",
             "x-agentic-remote-pairing-generation"].contains($0.key.lowercased())
        }
        let arguments: [String: Any] = [
            "expected": health.absoluteString, "marker": marker, "endpoint": url.absoluteString,
            "method": method, "headers": headers, "payload": String(decoding: request.httpBody ?? Data(), as: UTF8.self),
            "timeout": write ? 240_000 : 12_000, "responseLimit": call.responseLimit
        ]
        let result = try await fetch(arguments, deadline: write ? 245 : 17)
        guard sealed, marker == document, view.url == health, !view.isLoading else { throw HubError.access }
        guard let http = HTTPURLResponse(url: url, statusCode: result.status, httpVersion: nil,
                                         headerFields: ["Content-Type": result.mime]) else { throw HubError.malformed }
        return (Data(result.text.utf8), http)
    }

    private struct Reply: Sendable {
        let status: Int
        let mime, text: String
        init(_ value: Any) throws {
            guard let result = value as? [String: Any] else { throw HubError.malformed }
            if result["access"] as? Bool == true { throw HubError.access }
            if result["network"] as? Bool == true { throw HubError.offline }
            guard let status = result["status"] as? Int, let mime = result["mime"] as? String,
                  let text = result["text"] as? String else { throw HubError.malformed }
            self.status = status
            self.mime = mime
            self.text = text
        }
    }

    // The web process may disappear without settling a pending JavaScript promise.
    private func fetch(_ arguments: [String: Any], deadline: Int) async throws -> Reply {
        try await withCheckedThrowingContinuation { continuation in
            let flight = Flight(continuation)
            let timer = Task {
                do { try await Task.sleep(for: .seconds(deadline)) } catch { return }
                flight.finish(.failure(URLError(.timedOut)))
            }
            view.callAsyncJavaScript(Self.script, arguments: arguments, in: nil, in: world) { result in
                timer.cancel()
                flight.finish(Result { try Reply(result.get()) })
            }
        }
    }

    @MainActor private final class Flight {
        private var continuation: CheckedContinuation<Reply, Error>?
        init(_ continuation: CheckedContinuation<Reply, Error>) { self.continuation = continuation }
        func finish(_ result: Result<Reply, Error>) {
            continuation?.resume(with: result)
            continuation = nil
        }
    }

    // No page-world handlers. Only this fixed program receives Hub's typed requests.
    private static let script = """
        const valid = () => window === top && location.href === expected &&
            globalThis.agenticDocument === marker && !navigator.serviceWorker?.controller;
        const target = new URL(endpoint);
        if (!valid() || target.origin !== location.origin || !target.pathname.startsWith("/api/") ||
            target.username || target.password || target.hash) return {access:true};
        const abort = new AbortController();
        const timer = setTimeout(() => abort.abort(), timeout);
        try {
            const response = await fetch(endpoint, {
                method, headers, body: method !== "GET" && payload.length ? payload : undefined,
                mode:"same-origin", credentials:"same-origin", cache:"no-store",
                redirect:"manual", referrerPolicy:"same-origin", signal:abort.signal
            });
            if (!valid() || response.type === "opaqueredirect" || response.redirected ||
                response.url !== endpoint || response.status === 401 || response.status === 403 ||
                (response.status >= 300 && response.status < 400)) return {access:true};
            const mime = (response.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
            if (response.ok && mime === "text/html") return {access:true};
            const status = response.status;
            if (mime !== "application/json") return {status, mime, text:""};
            const reader = response.body.getReader(), decoder = new TextDecoder("utf-8", {fatal:true});
            let length = 0, text = "";
            while (true) {
                const {done, value} = await reader.read();
                if (done) break;
                length += value.byteLength;
                if (length >= responseLimit) { abort.abort(); return {oversize:true}; }
                text += decoder.decode(value, {stream:true});
            }
            return valid() ? {status, mime, text:text + decoder.decode()} : {access:true};
        } catch {
            return valid() ? {network:true} : {access:true};
        } finally { clearTimeout(timer); }
        """
}
