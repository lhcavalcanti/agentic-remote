import CryptoKit
import Foundation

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

private struct Server: Decodable {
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

/// One Hub, one explicit connect, no credential persistence or shared browser state.
@MainActor final class ManagedAccess {
    private struct Grant {
        let server: Server
        let client: String
        let bearer: String
        let refresh: String?
        let deadline: ContinuousClock.Instant
        var eventsRefused = false
    }

    private let resource: String
    private let network: URLSession
    private var grant: Grant?
    private var flight: Task<Grant, Error>?
    private var closed = false
    private var needsRefresh = false

    init(origin: Origin, network: URLSession) {
        resource = origin.url.absoluteString
        self.network = network
    }

    func close() {
        closed = true
        flight?.cancel()
        flight = nil
        grant = nil
    }

    private func fetch<T: Decodable>(_ address: String, body: Data? = nil, form: Bool = false) async throws -> T {
        guard !closed, !Task.isCancelled, let url = URL(string: address) else { throw HubError.managedCancelled }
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
        guard let http = response as? HTTPURLResponse, http.url == url,
              http.statusCode == 200 || (body != nil && !form && http.statusCode == 201),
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
        guard !closed, !Task.isCancelled else { throw HubError.managedCancelled }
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

    private func discover(_ response: HTTPURLResponse) async throws -> Server {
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
        guard matches.count == 1, let value = matches.first?.output.1,
              value == scoped || value == root else { throw HubError.managedSetup }
        // A challenge for one API path does not authorize its siblings. Require the
        // app-level resource to name the same issuer before requesting one grant.
        var pathIssuer: String?
        if value == scoped {
            let path: Resource = try await fetch(scoped)
            guard path.resource == resource + "/api/computers", path.protected == true,
                  path.authentication_methods?.contains(where: { $0.name == "oauth" }) == true,
                  path.authorization_servers.count == 1
            else { throw HubError.managedSetup }
            pathIssuer = path.authorization_servers[0]
        }
        let app: Resource = try await fetch(root)
        guard app.resource == resource || app.resource == resource + "/",
              app.authorization_servers.count == 1, let issuer = app.authorization_servers.first,
              pathIssuer == nil || pathIssuer == issuer,
              issuer.wholeMatch(of: /https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com/) != nil
        else { throw HubError.managedSetup }
        let server: Server = try await fetch(issuer + "/.well-known/oauth-authorization-server")
        let base = issuer + "/cdn-cgi/access/oauth/"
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
              token.refresh_token?.isEmpty != true else { throw HubError.managedRefused }
        return Grant(server: server, client: client, bearer: token.access_token,
                     refresh: token.refresh_token ?? fields["refresh_token"],
                     deadline: start + .seconds(token.expires_in))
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
        catch is URLError { throw HubError.managedOffline }
        catch HubError.offline { throw HubError.managedOffline }
        catch let error as HubError { throw error }
        catch { throw HubError.managedSetup }
    }

    func refuseEvents(for request: URLRequest) {
        guard let grant, request.value(forHTTPHeaderField: "Authorization") == "Bearer " + grant.bearer else { return }
        self.grant?.eventsRefused = true
    }

    func authorize(_ request: inout URLRequest, replacing rejected: String? = nil) async throws {
        guard let url = request.url, url.fragment == nil,
              url.absoluteString.hasPrefix(resource + "/api/") ||
                (request.httpMethod == "GET" && url.absoluteString == "wss" + resource.dropFirst(5) + EventFeed.suffix)
        else { throw HubError.managedRefused }
        // A gateway can refuse upgrades but still serve the roster. Only a new grant
        // should try the socket again; regular HTTP polling still rotates the grant.
        if url.scheme == "wss", let grant {
            if grant.eventsRefused { throw EventUpgradeError.unauthorized }
            if grant.refresh == nil, rejected == "Bearer " + grant.bearer {
                self.grant?.eventsRefused = true
                throw EventUpgradeError.unauthorized
            }
        }
        if let previous = grant, needsRefresh || previous.deadline <= .now + .seconds(15) || rejected == "Bearer " + previous.bearer {
            if flight == nil {
                guard let refresh = previous.refresh else { throw HubError.managedRefused }
                needsRefresh = true
                flight = Task {
                    defer { flight = nil }
                    let next = try await exchange(previous.server, client: previous.client, parameters: [
                        "grant_type": "refresh_token", "refresh_token": refresh
                    ])
                    guard !closed, !Task.isCancelled else { throw HubError.managedRefused }
                    grant = next
                    needsRefresh = false
                    return next
                }
            }
        }
        if let flight {
            do { _ = try await flight.value }
            catch is URLError { throw HubError.offline }
            catch HubError.offline { throw HubError.offline }
            catch { throw HubError.managedRefused }
        }
        guard !closed, let grant, grant.deadline > .now else { throw HubError.managedRefused }
        try Task.checkCancellation()
        request.setValue("Bearer " + grant.bearer, forHTTPHeaderField: "Authorization")
    }
}
