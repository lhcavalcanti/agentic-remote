import CryptoKit
import Foundation
#if os(iOS)
import UIKit
#endif

/// Only a validated Access server can supply a page to the system browser.
package struct ManagedAuthorization {
    package static let scheme = "io.github.lhcavalcanti.agenticremote"
    fileprivate static let redirect = scheme + ":/oauth/callback"
    package let url: URL
    fileprivate let state: String

    package func matches(_ callback: URL) -> Bool {
        guard callback.absoluteString.hasPrefix(Self.redirect + "?"), callback.fragment == nil,
              callback.absoluteString.utf8.count <= 16_384,
              let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems else { return false }
        return items.filter { $0.name == "state" }.map(\.value) == [state]
    }

    fileprivate func code(_ callback: URL, server: Server) throws -> String {
        guard matches(callback),
              let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems,
              !items.contains(where: { $0.name == "error" }) else { throw HubError.managedRefused }
        let issuers = items.filter { $0.name == "iss" }
        let codes = items.filter { $0.name == "code" }
        guard (issuers.isEmpty && server.authorization_response_iss_parameter_supported != true) ||
                issuers.map(\.value) == [server.issuer],
              codes.count == 1, let code = codes.first?.value, !code.isEmpty else { throw HubError.managedRefused }
        return code
    }
}

package typealias ManagedBrowser = @MainActor (ManagedAuthorization) async throws -> URL

private struct Resource: Decodable {
    struct AuthenticationMethod: Decodable {
        let name: String
    }

    let resource: String
    let authorization_servers: [String]
    let protected: Bool?
    let authentication_methods: [AuthenticationMethod]?
}

struct Server: Decodable {
    let issuer, authorization_endpoint, registration_endpoint, token_endpoint: String
    let code_challenge_methods_supported, response_types_supported, token_endpoint_auth_methods_supported: [String]
    let grant_types_supported: [String]?
    let authorization_response_iss_parameter_supported: Bool?
}

private struct Registration: Decodable {
    let client_id: String
    let redirect_uris: [String]
    let token_endpoint_auth_method: String
    let client_secret: String?
}

private struct Token: Decodable {
    let access_token, token_type: String
    let refresh_token: String?
    let expires_in: Int
}

/// UIKit may end the background allowance before the network task completes.
/// Releasing it must not abandon a rotation the issuer may have committed.
@MainActor package final class RenewalBudget {
    private var release: (() -> Void)?

    package init(begin: (@escaping @MainActor @Sendable () -> Void) -> (() -> Void)?) {
        release = begin { [weak self] in self?.end() }
    }

    package func end() {
        let finish = release
        release = nil
        finish?()
    }
}

/// Browser access belongs only to the explicit connect. Renewal never registers a client.
@MainActor final class ManagedAccess {
    private struct Rejection: Decodable { let error: String }
    /// The issuer said in so many words that this grant or client is invalid.
    private struct Refused: Error {}
    enum EventAccess { case available, awaitingRenewal, refused }
    struct Grant {
        let server: Server
        let client: String
        let bearer: String
        let refresh: String?
        let deadline: ContinuousClock.Instant
        var events = EventAccess.available
        var renewal: Renewal? {
            guard let refresh, server.grant_types_supported?.contains("refresh_token") != false else { return nil }
            return Renewal(issuer: server.issuer, client: client, refresh: refresh)
        }
    }

    private let resource: String
    private let network: URLSession
    private let lease: LoginLease?
    private var grant: Grant?
    private var flight: Task<Grant, Error>?
    private var closed = false
    private var needsRefresh = false
    var renewal: Renewal? { grant?.renewal }
    var authorization: String? { grant.map { "Bearer " + $0.bearer } }
    var awaitingEventRenewal: Bool { grant?.events == .awaitingRenewal }

    init(origin: Origin, transport: URLProtocol.Type?, lease: LoginLease?) {
        resource = origin.url.absoluteString
        self.lease = lease
        network = Hub.directSession(transport: transport)
    }

    func close() {
        closed = true
        if flight == nil || lease?.renewal == nil {
            flight?.cancel()
            network.invalidateAndCancel()
        }
        grant = nil
    }

    private func fetch<T: Decodable>(_ address: String, body: Data? = nil, form: Bool = false) async throws -> T {
        guard !Task.isCancelled, let url = URL(string: address) else { throw HubError.managedCancelled }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let body {
            request.httpMethod = "POST"
            request.httpBody = body
            request.setValue(form ? "application/x-www-form-urlencoded" : "application/json", forHTTPHeaderField: "Content-Type")
        }
        let (bytes, response) = try await network.bytes(for: request)
        defer { bytes.task.cancel() }
        if let http = response as? HTTPURLResponse, http.statusCode == 429 || (500...599).contains(http.statusCode) {
            throw HubError.offline
        }
        if form, let http = response as? HTTPURLResponse, http.url == url, http.mimeType == "text/html" {
            throw HubError.offline
        }
        guard let http = response as? HTTPURLResponse, http.url == url,
              http.statusCode == 200 || (body != nil && !form && http.statusCode == 201) ||
                (form && [400, 401].contains(http.statusCode)),
              http.mimeType == "application/json" else {
            if body == nil, address.hasSuffix("/oauth-protected-resource"), let http = response as? HTTPURLResponse,
               !Self.accessRedirect(http) { throw HubError.access }
            throw form ? HubError.managedRefused : HubError.managedSetup
        }
        var data = Data()
        for try await byte in bytes {
            guard data.count < 65_536 else { throw HubError.managedSetup }
            data.append(byte)
        }
        guard !Task.isCancelled else { throw HubError.managedCancelled }
        if form, http.statusCode != 200 {
            if let refusal = try? JSONDecoder().decode(Rejection.self, from: data),
               ["invalid_grant", "invalid_client", "unauthorized_client"].contains(refusal.error) { throw Refused() }
            throw HubError.offline
        }
        return try JSONDecoder().decode(T.self, from: data)
    }

    static func accessRedirect(_ response: HTTPURLResponse) -> Bool {
        guard (300...399).contains(response.statusCode),
              let location = response.value(forHTTPHeaderField: "Location"),
              let url = URL(string: location, relativeTo: response.url) else { return false }
        return url.path.hasPrefix("/cdn-cgi/access/") || url.host?.hasSuffix(".cloudflareaccess.com") == true
    }

    static func bearerChallenge(_ response: HTTPURLResponse) -> Bool {
        let header = response.value(forHTTPHeaderField: "WWW-Authenticate") ?? ""
        return response.statusCode == 401 && header.lowercased().split(separator: " ").first == "bearer"
    }

    /// A saved login refuses only when metadata names another value; an empty name is garbled and retried.
    private static func other(_ named: String?, _ saved: String...) -> Bool {
        named.map { !$0.isEmpty && !saved.contains($0) } ?? false
    }

    /// A renewal's challenge that names no metadata is checked against the app-level metadata, as restore's would be.
    private func discover(_ response: HTTPURLResponse, expected: String? = nil, renewing: Bool = false) async throws -> Server {
        let root = resource + "/.well-known/oauth-protected-resource"
        let scoped = resource + "/.well-known/cloudflare-access-protected-resource/api/computers"
        let header = response.value(forHTTPHeaderField: "WWW-Authenticate") ?? ""
        guard Self.bearerChallenge(response) else {
            if Self.accessRedirect(response) { throw HubError.managedSetup }
            // Unconfigured Access may return a bare 401 and redirect only discovery.
            if response.statusCode == 401, header.isEmpty, response.mimeType != "application/json" {
                let _: Resource = try await fetch(root)
                throw HubError.managedSetup
            }
            throw HubError.access
        }
        let matches = header.matches(of: /(?i)(?:^|[ ,])resource_metadata\s*=\s*"([^"]+)"/)
        let named = matches.count == 1 ? matches.first.map { String($0.output.1) } : (renewing && matches.isEmpty ? root : nil)
        guard let value = named, value == scoped || value == root else { throw HubError.managedSetup }
        // A challenge for one API path does not authorize its siblings. Require the
        // app-level resource to name the same issuer before requesting one grant.
        var pathIssuer: String?, pathResource: String?
        if value == scoped {
            let path: Resource = try await fetch(scoped)
            // Judged as soon as it's read: a later fetch that fails must not turn this refusal into "offline".
            if let expected, path.authorization_servers.contains(where: { Self.other($0, expected) }) ||
                Self.other(path.resource, resource + "/api/computers") {
                lease?.refuse()
                throw HubError.managedRefused
            }
            guard path.protected == true,
                  path.authentication_methods?.contains(where: { $0.name == "oauth" }) == true,
                  path.authorization_servers.count == 1
            else { throw HubError.managedSetup }
            pathIssuer = path.authorization_servers[0]
            pathResource = path.resource
        }
        return try await appServer(expected: expected, pathIssuer: pathIssuer, pathResource: pathResource)
    }

    /// The hub's own word on its issuer, asked before every exchange of a saved login, with a challenge or without:
    /// another issuer or resource refuses for this run; a failed fetch is offline to the caller.
    private func appServer(expected: String?, pathIssuer: String? = nil, pathResource: String? = nil) async throws -> Server {
        let app: Resource = try await fetch(resource + "/.well-known/oauth-protected-resource")
        if let expected, app.authorization_servers.contains(where: { Self.other($0, expected) }) ||
            Self.other(app.resource, resource, resource + "/") {
            lease?.refuse()
            throw HubError.managedRefused
        }
        guard app.resource == resource || app.resource == resource + "/",
              pathResource == nil || pathResource == resource + "/api/computers",
              app.authorization_servers.count == 1, let issuer = app.authorization_servers.first,
              pathIssuer == nil || pathIssuer == issuer,
              issuer.wholeMatch(of: /https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com/) != nil
        else { throw HubError.managedSetup }
        return try await authorizationServer(issuer, saved: expected != nil)
    }

    private func authorizationServer(_ issuer: String, saved: Bool = false) async throws -> Server {
        let server: Server = try await fetch(issuer + "/.well-known/oauth-authorization-server")
        let base = issuer + "/cdn-cgi/access/oauth/"
        if saved, Self.other(server.issuer, issuer) || Self.other(server.token_endpoint, base + "token") ||
            server.grant_types_supported.map({ !$0.contains("refresh_token") }) == true {
            // The issuer no longer renews this saved login.
            lease?.refuse()
            throw HubError.managedRefused
        }
        guard server.issuer == issuer, server.authorization_endpoint == base + "authorization",
              server.token_endpoint == base + "token", server.registration_endpoint == base + "registration",
              server.code_challenge_methods_supported.contains("S256"), server.response_types_supported.contains("code"),
              server.token_endpoint_auth_methods_supported.contains("none"),
              server.grant_types_supported?.contains("authorization_code") != false
        else { throw HubError.managedSetup }
        return server
    }

    private func exchange(_ server: Server, client: String, parameters: [String: String]) async throws -> Grant {
        var fields = parameters
        fields["client_id"] = client
        fields["resource"] = resource
        let body = fields.map { "\($0.key)=\(Origin.encode($0.value))" }.joined(separator: "&")
        let start = ContinuousClock.now
        let token: Token = try await fetch(server.token_endpoint, body: Data(body.utf8), form: true)
        guard token.token_type.lowercased() == "bearer", (1...31_536_000).contains(token.expires_in),
              (1...16_384).contains(token.access_token.utf8.count),
              token.access_token.utf8.allSatisfy({ (33...126).contains($0) }),
              token.refresh_token.map({ (1...16_384).contains($0.utf8.count) }) != false else { throw HubError.managedRefused }
        return Grant(server: server, client: client, bearer: token.access_token,
                     refresh: token.refresh_token ?? fields["refresh_token"],
                     deadline: start + .seconds(token.expires_in))
    }

    func restore(_ saved: Renewal) async throws {
        guard let url = URL(string: resource + "/api/computers") else { throw HubError.managedSetup }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12)
        request.setValue(resource, forHTTPHeaderField: "Origin")
        request.setValue("XMLHttpRequest", forHTTPHeaderField: "X-Requested-With")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        let (bytes, response) = try await network.bytes(for: request)
        defer { bytes.task.cancel() }
        guard let http = response as? HTTPURLResponse, http.url == url else { throw HubError.offline }
        if http.statusCode == 200, http.mimeType == "application/json" {
            var data = Data()
            for try await byte in bytes {
                guard data.count < 1_048_576 else { throw HubError.offline }
                data.append(byte)
            }
            guard let roster = try? JSONDecoder().decode(Hub.Computers.self, from: data),
                  roster.computers.allSatisfy({ Hub.validID($0.id) }),
                  Set(roster.computers.map(\.id)).count == roster.computers.count else { throw HubError.offline }
            try Task.checkCancellation()
            // Do not silently downgrade to direct HTTPS or send a saved token.
            lease?.refuse()
            throw HubError.gatewayChanged
        }
        guard Self.bearerChallenge(http) else { throw HubError.offline }
        let server: Server
        do { server = try await discover(http, expected: saved.issuer) }
        catch HubError.managedRefused { throw HubError.managedRefused }
        catch { throw HubError.offline }
        try Task.checkCancellation()
        grant = try await renew(saved, server: server)
    }

    // A profile switch may close the Hub after the issuer has rotated the token.
    // Finish saving that response on the lease, not on the departed Hub.
    private func renew(_ known: Renewal, server: Server, challenge: HTTPURLResponse? = nil,
                       replacing rejected: String? = nil) async throws -> Grant {
        // A challenge gets restore's own check of it once, here, before this joins or starts a renewal.
        if let challenge {
            do { _ = try await discover(challenge, expected: (lease?.latest ?? known).issuer, renewing: true) }
            catch HubError.managedRefused { grant = nil; throw HubError.managedRefused }
            catch { throw HubError.offline }
            // A renewal that finished during the check already replaced the challenged bearer: use it.
            if let rejected, let current = grant, rejected != "Bearer " + current.bearer { return current }
        }
        if let active = lease?.renewal ?? flight { return try await active.value }
        guard !closed, lease?.superseded != true else { throw HubError.stale }
        // A Mac in the background never runs the window's retry: try the save here first.
        if let value = lease?.unsaved { lease?.commit(value) }
        // Rotate, save, then go on: an unsaved token is never exchanged again.
        guard lease?.unsaved == nil else { throw HubError.offline }
        // Another restore of this profile may have rotated the token this one loaded.
        let saved = lease?.latest ?? known
        let task = Task {
            #if os(iOS)
            let budget = RenewalBudget { expire in
                let app = UIApplication.shared
                let id = app.beginBackgroundTask(withName: "Save renewed sign-in", expirationHandler: expire)
                guard id != .invalid else { return nil }
                return { app.endBackgroundTask(id) }
            }
            defer { budget.end() }
            #endif
            defer {
                lease?.renewal = nil
                flight = nil
                if closed { network.finishTasksAndInvalidate() }
            }
            // Restore just checked the issuer, and a challenge was checked above. Expiry or events on an active
            // grant ask the hub's app-level metadata again, without credentials, before any exchange.
            if grant != nil, challenge == nil {
                do { _ = try await appServer(expected: saved.issuer) }
                catch HubError.managedRefused { grant = nil; throw HubError.managedRefused }
                catch { throw HubError.offline }
            }
            guard !closed, !Task.isCancelled, lease?.superseded != true else { throw HubError.stale }
            needsRefresh = true
            var next: Grant
            do {
                next = try await exchange(server, client: saved.client, parameters: [
                    "grant_type": "refresh_token", "refresh_token": saved.refresh
                ])
            } catch is Refused {
                grant = nil
                lease?.refuse()
                throw HubError.managedRefused
            } catch {
                // A lost or garbled reply is retried. If the issuer spent the token, the retry is refused.
                throw HubError.offline
            }
            if grant?.bearer == next.bearer, grant?.events != .available { next.events = .refused }
            if let value = next.renewal { lease?.commit(.managed(value)) }
            if !closed {
                grant = next
                needsRefresh = false
            }
            return next
        }
        flight = task
        lease?.renewal = task
        return try await task.value
    }

    private func login(_ response: HTTPURLResponse, current: () -> Bool, open: ManagedBrowser) async throws -> Grant {
        func check() throws {
            guard current(), !closed, !Task.isCancelled else { throw HubError.managedCancelled }
        }
        try check()
        let server = try await discover(response)
        try check()
        let redirect = ManagedAuthorization.redirect
        let registration = try JSONSerialization.data(withJSONObject: [
            "client_name": "Agentic Remote", "redirect_uris": [redirect], "token_endpoint_auth_method": "none",
            "response_types": ["code"], "grant_types": ["authorization_code", "refresh_token"]
        ])
        let client: Registration = try await fetch(server.registration_endpoint, body: registration)
        try check()
        guard client.redirect_uris == [redirect], client.token_endpoint_auth_method == "none",
              client.client_secret?.isEmpty != false, !client.client_id.isEmpty else { throw HubError.managedSetup }
        let state = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
        let verifier = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).webValue
        let fields = ["client_id": client.client_id, "response_type": "code", "redirect_uri": redirect,
                      "resource": resource, "state": state, "code_challenge": challenge, "code_challenge_method": "S256"]
        let query = fields.map { "\($0.key)=\(Origin.encode($0.value))" }.joined(separator: "&")
        guard let url = URL(string: server.authorization_endpoint + "?" + query) else { throw HubError.managedSetup }
        let attempt = ManagedAuthorization(url: url, state: state)
        let callback = try await open(attempt)
        try check()
        let code = try attempt.code(callback, server: server)
        let result = try await exchange(server, client: client.client_id, parameters: [
            "grant_type": "authorization_code", "code": code, "code_verifier": verifier, "redirect_uri": redirect
        ])
        try check()
        return result
    }

    func signIn(_ response: HTTPURLResponse, current: @escaping () -> Bool, open: @escaping ManagedBrowser) async throws {
        let task = Task { try await login(response, current: current, open: open) }
        flight = task
        let timer = Task {
            do { try await Task.sleep(for: .seconds(180)) } catch { return }
            task.cancel()
        }
        defer { timer.cancel(); flight = nil }
        do {
            let result = try await withTaskCancellationHandler { try await task.value } onCancel: { task.cancel() }
            guard current(), !closed, !Task.isCancelled else { throw HubError.managedCancelled }
            grant = result
        } catch is CancellationError { throw HubError.managedCancelled }
        catch where task.isCancelled { throw HubError.managedCancelled }
        catch is Refused { throw HubError.managedRefused }
        catch is URLError { throw HubError.managedOffline }
        catch HubError.offline { throw HubError.managedOffline }
        catch let error as HubError { throw error }
        catch { throw HubError.managedSetup }
    }

    func refuseEvents(for request: URLRequest) {
        guard let grant, request.value(forHTTPHeaderField: "Authorization") == "Bearer " + grant.bearer else { return }
        self.grant?.events = .refused
    }

    func authorize(_ request: inout URLRequest, replacing rejected: String? = nil,
                   challenge: HTTPURLResponse? = nil) async throws {
        guard let url = request.url, url.fragment == nil,
              url.absoluteString.hasPrefix(resource + "/api/") ||
                (request.httpMethod == "GET" && url.absoluteString == "wss" + resource.dropFirst(5) + EventFeed.suffix)
        else { throw HubError.managedRefused }
        let socket = url.scheme == "wss"
        guard let previous = grant else { throw HubError.managedRefused }
        let denied = rejected == "Bearer " + previous.bearer
        if socket {
            if previous.events == .refused { throw EventUpgradeError.unauthorized }
            if denied {
                guard previous.renewal != nil else {
                    grant?.events = .refused
                    throw EventUpgradeError.unauthorized
                }
                // The next backoff attempt must renew, never retry the refused bearer.
                grant?.events = .awaitingRenewal
            }
        }
        let required = needsRefresh || previous.deadline <= .now + .seconds(15) || (!socket && denied)
        if required || (socket && awaitingEventRenewal) {
            guard let saved = previous.renewal else { throw HubError.managedRefused }
            // A socket-only preflight must not block HTTP or undo a concurrent roster denial.
            if required { needsRefresh = true }
            _ = try await renew(saved, server: previous.server, challenge: challenge, replacing: rejected)
        }
        guard !closed, let grant, grant.deadline > .now else { throw HubError.managedRefused }
        if socket, grant.events != .available { throw EventUpgradeError.unauthorized }
        try Task.checkCancellation()
        request.setValue("Bearer " + grant.bearer, forHTTPHeaderField: "Authorization")
    }
}
