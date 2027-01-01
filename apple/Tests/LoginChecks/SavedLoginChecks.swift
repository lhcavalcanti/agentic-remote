import AgenticKit
import CryptoKit
import Foundation
#if os(macOS)
import HubWeb
#endif
import PhoneUI
import Synchronization

// Saved native logins follow five rules:
// 1. One saved record per profile.
// 2. The app never deletes a saved login by itself; only Disconnect, removing
//    the profile or a completed new sign-in for that profile replaces it.
// 3. A rotated token is saved before it is used again; a failed save keeps it
//    in memory until retryStorage saves it, with no further exchange.
// 4. A refusal stops the saved login for this run only. A network failure,
//    including a lost or garbled exchange reply, is retried.
// 5. The next launch tries the saved login once more.

private let savedHub = "https://hub.example"
private let savedTeam = "https://fixture.cloudflareaccess.com"
private let savedCallback = "io.github.lhcavalcanti.agenticremote:/oauth/callback"
private let savedTunnel = "https://test-work-4317.usw2.devtunnels.ms"
private let tunnelSecret = Data("synthetic.fixture.only".utf8)
/// One text for anything unsaved, a rotation or a new sign-in.
private let unsavedWarning = "Couldn’t save this sign-in. Unlock this device before quitting, or you’ll need to sign in again."

private final class SavedFixture: URLProtocol, @unchecked Sendable {
    struct State {
        var direct = false, open = false, sessions401 = false
        var accessRedirect: String?
        var challengeAll = false, noRefresh = false, refreshGrant = true, metadataDown = false
        var refused = Set<String>(), bare = Set<String>(), redirected = Set<String>(), denied = Set<String>()
        var html = Set<String>()
        var expiresIn = 900, registrations = 0
        var roster: Int?
        var tunnelStatus: Int?
        var tunnelBearer = "synthetic.fixture.only"
        var token = ""
        var resourceIssuer: String?, resource: String?, serverIssuer: String?, tokenEndpoint: String?
        var scoped = false, scopedResource = savedHub + "/api/computers", scopedIssuer = savedTeam
        var appMetadataDown = false, grantList: String?
        var challengeMetadata: String?, forbidden = Set<String>(), unauthorized = Set<String>()
        var issued = 0
        var live = Set<String>()
        var challenge = ""
        var holdBearer: String?, holdPath = "/api/computers"
        /// Hold the next unauthenticated roster probe, or the next refresh-token exchange.
        var holdProbe = false, holdToken = false
        /// Hold the next read of the app-level resource metadata.
        var holdMetadata = false
        /// The roster names one computer twice.
        var malformedRoster = false
        /// A captive portal answers every API request: 302 to its own page, or 200 with an HTML page.
        var portal: Int?
        var held: (@Sendable () -> Void)?
        var exchanges = 0, codes = 0, requests = 0
    }
    static let state = Mutex(State())
    static func reset() { state.withLock { $0 = State() } }
    static var now: State { state.withLock { $0 } }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}

    private var body: Data {
        if let bytes = request.httpBody { return bytes }
        guard let stream = request.httpBodyStream else { return Data() }
        stream.open()
        defer { stream.close() }
        var buffer = [UInt8](repeating: 0, count: 4096)
        let n = stream.read(&buffer, maxLength: buffer.count)
        return Data(buffer.prefix(max(n, 0)))
    }

    private func reply(_ json: String, _ status: Int = 200, _ headers: [String: String] = [:]) {
        let response = HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil,
            headerFields: headers.merging(["Content-Type": "application/json"]) { current, _ in current })!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(json.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }

    private func fail(_ code: URLError.Code) { client?.urlProtocol(self, didFailWithError: URLError(code)) }

    private func routes(_ path: String) {
        let session = #"{"id":"one","title":"North loop","cwd":"/fixture","provider":"copilot","computerId":"forge","computerName":"Forge","status":"idle","updatedAt":"2026-12-17T18:31:00Z","messages":[]}"#
        switch path {
        case "/api/computers":
            let run = Self.now
            let forge = #"{"id":"forge","name":"Forge","isLocal":true,"online":true,"lifecycleGeneration":"g","providers":[]}"#
            reply(#"{"computers":[\#(forge)\#(run.malformedRoster ? "," + forge : "")]}"#)
        case "/api/sessions": reply(#"{"sessions":[\#(session)],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#)
        case "/api/session-order": reply(#"{"sessionOrder":{"revision":1,"order":{}}}"#)
        case "/api/settings": reply(#"{"settings":{"profileId":"fixture","revision":1,"values":{}}}"#)
        case "/api/session-categories": reply(#"{"sessionCategories":{"revision":1,"categories":[]}}"#)
        case "/api/last-opened-session": reply(#"{"lastOpened":null}"#)
        case let upload where upload.hasPrefix("/api/manager/files/"): reply("", 204)
        default: reply("{}", 404)
        }
    }

    private func portalPage(_ status: Int) {
        if status == 302 { return reply("", 302, ["Location": "http://captive.example/login"]) }
        reply("<html>", 200, ["Content-Type": "text/html"])
    }

    private func authorized(_ path: String, bearer: String) {
        let run = Self.now
        if let portal = run.portal { return portalPage(portal) }
        if path == "/api/computers" {
            if run.challengeAll || run.refused.contains(bearer) {
                let named = run.challengeMetadata.map { ", resource_metadata=\"\($0)\"" } ?? ""
                return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\"" + named])
            }
            if run.bare.contains(bearer) { return reply("{}", 401) }
            if run.html.contains(bearer) { return reply("<html>", 200, ["Content-Type": "text/html"]) }
            if run.redirected.contains(bearer) {
                return reply("", 302, ["Location": savedTeam + "/cdn-cgi/access/login/hub.example"])
            }
            if let status = run.roster { return reply("{}", status) }
        }
        if path == "/api/sessions", run.sessions401 { return reply("{}", 401) }
        if run.forbidden.contains(path) { return reply("<html>", 403, ["Content-Type": "text/html"]) }
        if run.unauthorized.contains(path) { return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""]) }
        if run.denied.contains(bearer) { return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""]) }
        routes(path)
    }

    private func refresh(_ fields: [String: String]) {
        let run = Self.now
        Self.state.withLock { $0.exchanges += 1 }
        switch run.token {
        case "503": return reply("", 503)
        case "lost": return fail(.networkConnectionLost)
        case "garbled": return reply(#"{"access_token":"oauth:"#)
        case "invalid_grant", "invalid_client", "unauthorized_client":
            return reply(#"{"error":"\#(run.token)"}"#, 400)
        default: break
        }
        let next: Int? = Self.state.withLock { state in
            guard state.live.remove(fields["refresh_token"]!) != nil else { return nil }
            state.issued += 1
            state.live.insert("renew\(state.issued)")
            return state.issued
        }
        guard let next else { return reply(#"{"error":"invalid_grant"}"#, 400) }
        if run.token == "lost-after" { return fail(.networkConnectionLost) }
        return reply(#"{"access_token":"oauth:\#(next)","token_type":"Bearer","expires_in":\#(run.expiresIn),"refresh_token":"renew\#(next)"}"#)
    }

    override func startLoading() {
        let url = request.url!
        let auth = request.value(forHTTPHeaderField: "Authorization")
        let run = Self.state.withLock { $0.requests += 1; return $0 }
        if url.path.hasPrefix("/api/") {
            if let portal = run.portal { return portalPage(portal) }
            if url.absoluteString.hasPrefix(savedTunnel + "/api/") {
                precondition(auth == nil && request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel " + run.tunnelBearer)
                if url.path == "/api/computers", let status = run.tunnelStatus { return reply("{}", status) }
                return routes(url.path)
            }
            precondition(url.absoluteString.hasPrefix(savedHub + "/api/"))
            guard let auth else {
                if run.holdProbe {
                    Self.state.withLock { $0.holdProbe = false; $0.held = { self.startLoading() } }
                    return
                }
                if let path = run.accessRedirect, url.path == path {
                    return reply("", 302, ["Location": savedTeam + "/cdn-cgi/access/login/hub.example"])
                }
                if run.direct || run.open {
                    if run.sessions401, url.path == "/api/sessions" { return reply("{}", 401) }
                    if let status = run.roster, url.path == "/api/computers" { return reply("{}", status) }
                    return routes(url.path)
                }
                precondition(url.path == "/api/computers")
                let metadata = run.scoped ? "cloudflare-access-protected-resource/api/computers" : "oauth-protected-resource"
                return reply("", 401, ["WWW-Authenticate":
                    "Bearer realm=\"Access\", resource_metadata=\"\(savedHub)/.well-known/\(metadata)\""])
            }
            precondition(auth.hasPrefix("Bearer oauth:"))
            let bearer = String(auth.dropFirst("Bearer ".count))
            if url.path == run.holdPath, run.holdBearer == bearer {
                let path = url.path
                Self.state.withLock { $0.holdBearer = nil; $0.held = { self.authorized(path, bearer: bearer) } }
                return
            }
            return authorized(url.path, bearer: bearer)
        }
        precondition(auth == nil)
        switch url.absoluteString {
        case savedHub + "/.well-known/oauth-protected-resource":
            if run.holdMetadata {
                Self.state.withLock { $0.holdMetadata = false; $0.held = { self.startLoading() } }
                return
            }
            if run.appMetadataDown { return fail(.notConnectedToInternet) }
            reply(#"{"resource":"\#(run.resource ?? savedHub)","authorization_servers":["\#(run.resourceIssuer ?? savedTeam)"]}"#)
        case savedHub + "/.well-known/cloudflare-access-protected-resource/api/computers":
            reply(#"{"resource":"\#(run.scopedResource)","authorization_servers":["\#(run.scopedIssuer)"],"protected":true,"authentication_methods":[{"name":"oauth"}]}"#)
        case savedTeam + "/.well-known/oauth-authorization-server":
            if run.metadataDown { return fail(.notConnectedToInternet) }
            let grants = run.grantList ?? (run.refreshGrant ? #"["authorization_code","refresh_token"]"# : #"["authorization_code"]"#)
            let token = run.tokenEndpoint ?? savedTeam + "/cdn-cgi/access/oauth/token"
            reply(#"{"issuer":"\#(run.serverIssuer ?? savedTeam)","authorization_endpoint":"\#(savedTeam)/cdn-cgi/access/oauth/authorization","registration_endpoint":"\#(savedTeam)/cdn-cgi/access/oauth/registration","token_endpoint":"\#(token)","response_types_supported":["code"],"grant_types_supported":\#(grants),"code_challenge_methods_supported":["S256"],"token_endpoint_auth_methods_supported":["none"]}"#)
        case savedTeam + "/cdn-cgi/access/oauth/registration":
            let count = Self.state.withLock { $0.registrations += 1; return $0.registrations }
            let client = count == 1 ? "public" : "public-\(count)"
            reply(#"{"client_id":"\#(client)","redirect_uris":["\#(savedCallback)"],"token_endpoint_auth_method":"none"}"#, 201)
        case savedTeam + "/cdn-cgi/access/oauth/token":
            let form = URLComponents(string: "?" + String(decoding: body, as: UTF8.self))!.queryItems!
            let fields = Dictionary(uniqueKeysWithValues: form.map { ($0.name, $0.value!) })
            precondition(fields["client_id"]!.hasPrefix("public") && fields["resource"] == savedHub)
            if fields["grant_type"] == "refresh_token" {
                if run.holdToken {
                    Self.state.withLock { $0.holdToken = false; $0.held = { self.refresh(fields) } }
                    return
                }
                return refresh(fields)
            }
            precondition(fields["grant_type"] == "authorization_code" && fields["code"] == "safe+code")
            let hash = Data(SHA256.hash(data: Data(fields["code_verifier"]!.utf8))).base64EncodedString()
                .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
            let next = Self.state.withLock { state in
                precondition(state.challenge == hash)
                state.codes += 1
                state.issued += 1
                if !state.noRefresh { state.live.insert("renew\(state.issued)") }
                return state.issued
            }
            let refresh = run.noRefresh ? "" : #","refresh_token":"renew\#(next)""#
            reply(#"{"access_token":"oauth:\#(next)","token_type":"bearer","expires_in":\#(run.expiresIn)\#(refresh)}"#)
        default: reply("", 404)
        }
    }
}

@MainActor private func savedApprove(_ attempt: ManagedAuthorization) throws -> URL {
    let items = URLComponents(url: attempt.url, resolvingAgainstBaseURL: false)!.queryItems!
    let values = Dictionary(uniqueKeysWithValues: items.map { ($0.name, $0.value!) })
    SavedFixture.state.withLock { $0.challenge = values["code_challenge"]! }
    return URL(string: "\(savedCallback)?code=safe%2Bcode&state=\(values["state"]!)")!
}

@MainActor private final class MemoryVault: LoginVault {
    var records = [UUID: Data]()
    var failSave = false, failRemove = false, throwAfterSave = false, failLoad = false
    func load(_ id: UUID) throws -> Data? {
        guard !failLoad else { throw HubError.offline }
        return records[id]
    }
    func save(_ data: Data, id: UUID, paired: Bool) throws {
        guard !failSave else { throw HubError.offline }
        records[id] = data
        if throwAfterSave { throwAfterSave = false; throw HubError.offline }
    }
    func remove(_ id: UUID) throws {
        guard !failRemove else { throw HubError.offline }
        records[id] = nil
    }
}

@MainActor private final class Bench {
    let suite = "local.synthetic.saved.\(UUID())"
    let defaults: UserDefaults
    let vault = MemoryVault()
    var profile = Profiles().active
    var hubs = [Hub]()

    init(_ address: String = savedHub) throws {
        defaults = UserDefaults(suiteName: suite)!
        profile.origin = try Origin(address)
    }

    deinit { UserDefaults(suiteName: suite)?.removePersistentDomain(forName: suite) }

    func launch() -> NativeLogins { NativeLogins(defaults: defaults, vault: vault) }

    func keep(_ hub: Hub) -> Hub { hubs.append(hub); return hub }
    func close() { hubs.forEach { $0.close() } }

    func signIn(_ logins: NativeLogins, policy: Hub.Policy = .desktop) async throws -> Hub {
        let hub = keep(Hub(profile.origin!, policy: policy, transport: SavedFixture.self))
        hub.enableLogin(current: { true }, open: savedApprove)
        logins.remember(hub, profile: profile)
        _ = try await hub.snapshot()
        return hub
    }

    func signIn(_ logins: NativeLogins, grant: TunnelGrant, policy: Hub.Policy = .desktop) async throws -> Hub {
        let hub = keep(Hub(grant: grant, policy: policy, transport: SavedFixture.self))
        logins.remember(hub, profile: profile)
        _ = try await hub.snapshot()
        return hub
    }

    /// Restores and loads one snapshot. Nil means nothing was offered.
    func reopen(_ logins: NativeLogins, policy: Hub.Policy = .desktop, cached: NativeLogins.CachedTunnel? = nil,
                pairing: NativeLogins.Pairing? = nil) async throws -> Hub? {
        guard let hub = try await logins.restore(profile, policy: policy, transport: SavedFixture.self,
                                                 cached: cached, pairing: pairing) else { return nil }
        _ = keep(hub)
        _ = try await hub.snapshot()
        return hub
    }
}

@MainActor private final class Report {
    var failures = [String]()
    func expect(_ ok: Bool, _ name: String) {
        if !ok { failures.append(name); print("FAIL saved login: \(name)") }
    }
}

@MainActor private func attempt(_ work: () async throws -> Hub?) async -> Result<Hub?, Error> {
    do { return .success(try await work()) } catch { return .failure(error) }
}

private extension Result where Success == Hub? {
    var failed: Bool { if case .failure = self { true } else { false } }
    /// Offline: neither accepted nor refused. A late answer for a superseded bearer ends this way, as does an outage.
    var offline: Bool { if case .failure(let error) = self { error as? HubError == .offline } else { false } }
    var connected: Bool { if case .success(.some) = self { true } else { false } }
}

/// Replaces the phone authorization inside a saved record's property list; the record type is private.
private func replacingAuthorization(_ value: Any, with authorization: Any) -> Any {
    guard var fields = value as? [String: Any] else { return value }
    if fields["expires"] != nil { return authorization }
    for (key, inner) in fields { fields[key] = replacingAuthorization(inner, with: authorization) }
    return fields
}

@MainActor private func savedRecord(_ bench: Bench, _ report: Report) async throws -> [UUID: Data] {
    let first = bench.launch()
    _ = try await bench.signIn(first)
    bench.close()
    report.expect(bench.vault.records.count == 1, "sign-in saved one record")
    return bench.vault.records
}

// Rules 2, 4 and 5 for each way a server or a local check refuses a saved login at relaunch.
@MainActor private func refusalChecks(_ report: Report) async throws {
    // Only a server that answered the exchange or the roster spends one exchange; every other refusal spends none.
    let refusals: [(String, Int, (inout SavedFixture.State) -> Void)] = [
        ("invalid_grant", 1, { $0.token = "invalid_grant" }),
        ("invalid_client", 1, { $0.token = "invalid_client" }),
        ("unauthorized_client", 1, { $0.token = "unauthorized_client" }),
        ("roster challenges the fresh bearer", 1, { $0.challengeAll = true }),
        ("roster 401 without a challenge (Hub:317)", 1, { $0.roster = 401 }),
        ("resource names another issuer", 0, { $0.resourceIssuer = "https://other.cloudflareaccess.com" }),
        ("another resource with the saved issuer (MA:218)", 0, { $0.resource = "https://other.example" }),
        ("issuer metadata names another issuer (MA:285)", 0, { $0.serverIssuer = "https://other.cloudflareaccess.com" }),
        ("issuer dropped refresh_token", 0, { $0.refreshGrant = false }),
        ("issuer lists no grant types (MA:232)", 0, { $0.grantList = "[]" }),
        ("issuer moved its token endpoint", 0, { $0.tokenEndpoint = "https://other.example/token" }),
        ("scoped metadata names another resource (MA:281)", 0, { $0.scoped = true; $0.scopedResource = "https://other.example/api/computers" }),
        ("scoped metadata names another issuer", 0, { $0.scoped = true; $0.scopedIssuer = "https://other.cloudflareaccess.com" }),
        ("scoped metadata names another resource, app metadata unreachable (MA:210)", 0, {
            $0.scoped = true; $0.scopedResource = "https://other.example/api/computers"; $0.appMetadataDown = true
        }),
        ("scoped metadata names another issuer, app metadata unreachable", 0, {
            $0.scoped = true; $0.scopedIssuer = "https://other.cloudflareaccess.com"; $0.appMetadataDown = true
        }),
        ("protected address answers without sign-in", 0, { $0.open = true })
    ]
    for (name, expected, arrange) in refusals {
        SavedFixture.reset()
        let bench = try Bench()
        _ = try await savedRecord(bench, report)
        SavedFixture.state.withLock { arrange(&$0) }
        let second = bench.launch()
        let before = SavedFixture.now.exchanges
        let result = await attempt { try await bench.reopen(second) }
        report.expect(result.failed, "\(name): refused login connected")
        report.expect(!second.hasLogin(bench.profile.id), "\(name): still offered in this run")
        report.expect(bench.vault.records.count == 1, "\(name): saved login deleted (rule 2)")
        report.expect(SavedFixture.now.exchanges - before == expected, "\(name): exchanged \(SavedFixture.now.exchanges - before) times")
        let requests = SavedFixture.now.requests
        let again = await attempt { try await bench.reopen(second) }
        report.expect(!again.connected && SavedFixture.now.requests == requests, "\(name): retried in the same run (rule 4)")
        SavedFixture.state.withLock { state in let live = state.live; let issued = state.issued; state = .init(); state.live = live; state.issued = issued }
        let third = bench.launch()
        let next = await attempt { try await bench.reopen(third) }
        report.expect(next.connected && SavedFixture.now.exchanges == 1, "\(name): next launch did not try once more (rule 5)")
        bench.close()
    }

    // Local checks: an unreadable record, or one saved for another address, is refused with no request and kept.
    for name in ["unreadable saved record", "record saved for another address"] {
        SavedFixture.reset()
        let bench = try Bench()
        _ = try await savedRecord(bench, report)
        if name.hasPrefix("unreadable") { bench.vault.records[bench.profile.id] = Data("not a record".utf8) }
        else { bench.profile.origin = try Origin("https://moved.example") }
        let kept = bench.vault.records
        let second = bench.launch()
        let requests = SavedFixture.now.requests
        let result = await attempt { try await bench.reopen(second) }
        report.expect(result.failed && !second.hasLogin(bench.profile.id), "\(name): not refused")
        report.expect(bench.vault.records == kept && SavedFixture.now.requests == requests, "\(name): deleted or requested")
        bench.close()
    }
}

// Rule 4: a network failure or a lost or garbled reply is retried, not refused.
@MainActor private func retryChecks(_ report: Report) async throws {
    let failures: [(String, (inout SavedFixture.State) -> Void)] = [
        ("503 from the token endpoint", { $0.token = "503" }),
        ("lost exchange reply", { $0.token = "lost" }),
        ("garbled exchange reply", { $0.token = "garbled" }),
        ("issuer metadata unreachable", { $0.metadataDown = true }),
        ("roster 403", { $0.roster = 403 }),
        ("app metadata names no issuer", { $0.resourceIssuer = "" }),
        ("scoped metadata names no resource", { $0.scoped = true; $0.scopedResource = "" })
    ]
    for (name, arrange) in failures {
        SavedFixture.reset()
        let bench = try Bench()
        let saved = try await savedRecord(bench, report)
        SavedFixture.state.withLock { arrange(&$0) }
        let second = bench.launch()
        let failed = await attempt { try await bench.reopen(second) }
        report.expect(failed.failed, "\(name): connected through a failure")
        report.expect(second.hasLogin(bench.profile.id), "\(name): treated as a refusal")
        report.expect(bench.vault.records.count == 1, "\(name): saved login deleted")
        bench.close()
        SavedFixture.state.withLock { state in
            state.token = ""; state.metadataDown = false; state.roster = nil; state.resourceIssuer = nil; state.scoped = false
        }
        let retried = await attempt { try await bench.reopen(second) }
        report.expect(retried.connected, "\(name): the same run could not retry")
        if name == "roster 403" { report.expect(bench.vault.records != saved, "roster 403: rotation not saved") }
        bench.close()
    }

    // The issuer rotated but the reply was lost: the retry is refused, the same end as any refusal.
    SavedFixture.reset()
    let bench = try Bench()
    _ = try await savedRecord(bench, report)
    SavedFixture.state.withLock { $0.token = "lost-after" }
    let second = bench.launch()
    _ = await attempt { try await bench.reopen(second) }
    report.expect(second.hasLogin(bench.profile.id), "spent lost reply: refused before the retry")
    SavedFixture.state.withLock { $0.token = "" }
    let retried = await attempt { try await bench.reopen(second) }
    report.expect(retried.failed && !second.hasLogin(bench.profile.id), "spent lost reply: retry not refused")
    report.expect(bench.vault.records.count == 1, "spent lost reply: saved login deleted")
    bench.close()
}

// Rule 1: one record per profile across sign-in, rotation and a replacing sign-in.
@MainActor private func recordChecks(_ report: Report) async throws {
    SavedFixture.reset()
    let bench = try Bench()
    let first = bench.launch()
    _ = try await bench.signIn(first)
    report.expect(Array(bench.vault.records.keys) == [bench.profile.id], "sign-in record not keyed by its profile")
    let second = bench.launch()
    _ = try await bench.reopen(second)
    report.expect(Array(bench.vault.records.keys) == [bench.profile.id], "rotation added a record")
    let rotated = bench.vault.records
    _ = try await bench.signIn(second)
    report.expect(Array(bench.vault.records.keys) == [bench.profile.id] && bench.vault.records != rotated,
                  "a new sign-in added a record or did not replace it")
    bench.close()
    let third = bench.launch()
    let before = SavedFixture.now.exchanges
    let reopened = try await bench.reopen(third)
    report.expect(reopened != nil && SavedFixture.now.exchanges == before + 1, "the replacing sign-in was not restored")
    bench.close()

    // Hub:414: a roster that names one computer twice is malformed before it completes a sign-in; it never
    // replaces the saved login.
    let kept = bench.vault.records
    SavedFixture.state.withLock { $0.malformedRoster = true }
    let malformed = await attempt { try await bench.signIn(bench.launch()) }
    report.expect(malformed.failed && bench.vault.records == kept, "Hub:414: a malformed roster replaced the saved login")
    bench.close()

    // Hub:252: a malformed roster accepts no bearer either, so the next roster challenge refuses with no renewal.
    SavedFixture.reset()
    let accepting = try Bench()
    _ = try await savedRecord(accepting, report)
    let acceptLogins = accepting.launch()
    SavedFixture.state.withLock { $0.malformedRoster = true }
    if let restored = try await acceptLogins.restore(accepting.profile, policy: .desktop, transport: SavedFixture.self) {
        _ = accepting.keep(restored)
        let unaccepted = await attempt { _ = try await restored.computers(); return nil }
        let spent = SavedFixture.now.exchanges
        SavedFixture.state.withLock { $0.malformedRoster = false; $0.challengeAll = true }
        let challenged = await attempt { _ = try await restored.computers(); return nil }
        report.expect(unaccepted.failed && challenged.failed && SavedFixture.now.exchanges == spent,
                      "Hub:252: a malformed roster accepted its bearer, so a later challenge renewed it")
    } else {
        report.expect(false, "Hub:252: nothing restored")
    }
    accepting.close()
}

// Rule 3: rotate, save, then go on. A failed save keeps the token in memory.
@MainActor private func rotationChecks(_ report: Report) async throws {
    SavedFixture.reset()
    var bench = try Bench()
    var saved = try await savedRecord(bench, report)
    bench.vault.failSave = true
    let second = bench.launch()
    let restored = await attempt { try await bench.reopen(second) }
    report.expect(restored.connected, "unsaved rotation: connection did not stay")
    report.expect(second.hasLogin(bench.profile.id) && second.warning(bench.profile.id) == unsavedWarning,
                  "unsaved rotation: no unsaved warning or login lost")
    if case .success(let hub?) = restored {
        let renewal = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:2"); return nil }
        report.expect(renewal.failed && SavedFixture.now.exchanges == 1, "unsaved rotation exchanged again (NL:511)")
    }
    bench.vault.failSave = false
    second.retryStorage()
    report.expect(second.warning(bench.profile.id) == nil && bench.vault.records != saved, "retryStorage did not save the rotated token")
    bench.close()
    let third = bench.launch()
    let rotatedLaunch = await attempt { try await bench.reopen(third) }
    report.expect(rotatedLaunch.connected && SavedFixture.now.exchanges == 2,
                  "relaunch after retryStorage did not use the rotated token")
    bench.close()

    // Quitting before the save: the spent token is refused once, then Sign in again.
    SavedFixture.reset()
    bench = try Bench()
    _ = try await savedRecord(bench, report)
    bench.vault.failSave = true
    _ = await attempt { try await bench.reopen(bench.launch()) }
    bench.close()
    bench.vault.failSave = false
    let relaunch = bench.launch()
    let spent = await attempt { try await bench.reopen(relaunch) }
    report.expect(spent.failed && !relaunch.hasLogin(bench.profile.id) && SavedFixture.now.exchanges == 2,
                  "quit before save: spent token not refused exactly once")
    report.expect(bench.vault.records.count == 1, "quit before save: saved login deleted")
    bench.close()

    // A save that committed but reported an error is settled by the next retry (NL:618).
    SavedFixture.reset()
    bench = try Bench()
    saved = try await savedRecord(bench, report)
    bench.vault.throwAfterSave = true
    let flaky = bench.launch()
    let reopened = await attempt { try await bench.reopen(flaky) }
    flaky.retryStorage()
    report.expect(flaky.warning(bench.profile.id) == nil && flaky.hasLogin(bench.profile.id), "committed save stayed pending (NL:618)")
    if case .success(let hub?) = reopened {
        let renewal = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:2"); return nil }
        report.expect(!renewal.failed && SavedFixture.now.exchanges == 2, "committed save blocked the next rotation (NL:618)")
    } else {
        report.expect(false, "committed save: restore failed")
    }
    bench.close()

    // A replacing sign-in whose save failed cannot rotate until it is saved (NL:511).
    SavedFixture.reset()
    bench = try Bench()
    saved = try await savedRecord(bench, report)
    let session = bench.launch()
    bench.vault.failSave = true
    let replacement = try await bench.signIn(session)
    report.expect(session.warning(bench.profile.id) != nil && bench.vault.records == saved, "failed replacement save changed the record")
    let blocked = await attempt { _ = try await replacement.eventRequest(replacing: "Bearer oauth:2"); return nil }
    report.expect(blocked.failed && SavedFixture.now.exchanges == 0, "unsaved replacement rotated (NL:511)")
    // NL:167: until its first save, a new sign-in keeps the warning, however often the save fails.
    for _ in 0..<2 {
        report.expect(session.warning(bench.profile.id) == unsavedWarning, "unsaved replacement lost its warning after a failed retry (NL:167)")
        session.retryStorage()
    }
    bench.vault.failSave = false
    session.retryStorage()
    let renewed = await attempt { _ = try await replacement.eventRequest(replacing: "Bearer oauth:2"); return nil }
    report.expect(session.warning(bench.profile.id) == nil && !renewed.failed && SavedFixture.now.exchanges == 1,
                  "saved replacement could not rotate")
    bench.close()

    // checks:427: a new registration whose save fails and whose bearer then expires is not exchanged.
    SavedFixture.reset()
    bench = try Bench()
    saved = try await savedRecord(bench, report)
    let expiring = bench.launch()
    bench.vault.failSave = true
    // 16 s outlives sign-in; a second later the bearer is within renewal's 15 s margin.
    SavedFixture.state.withLock { $0.expiresIn = 16 }
    let registered = try await bench.signIn(expiring)
    report.expect(SavedFixture.now.registrations == 2 && expiring.warning(bench.profile.id) != nil && bench.vault.records == saved,
                  "checks:427: replacement did not use a new registration or changed the record")
    try await Task.sleep(for: .milliseconds(1500))
    let expired = await attempt { _ = try await registered.computers(); return nil }
    report.expect(expired.failed && SavedFixture.now.exchanges == 0, "checks:427: unsaved replacement exchanged at expiry")
    bench.vault.failSave = false
    expiring.retryStorage()
    let resumed = await attempt { _ = try await registered.computers(); return nil }
    report.expect(!resumed.failed && SavedFixture.now.exchanges == 1, "checks:427: saved replacement did not renew at expiry")
    bench.close()
}

// Hub orderings from the train 121 review (#1198).
@MainActor private func orderingChecks(_ report: Report) async throws {
    // Holds the request for `bearer` at `path`, renews past it through the event path, then answers it late.
    struct Late { var late, next: Result<Hub?, Error>; var accepted, kept: Bool; var exchanges: Int }
    func lateAnswer(_ path: String = "/api/computers", bearer: String = "oauth:1",
                    before: (inout SavedFixture.State) -> Void = { _ in },
                    release: (inout SavedFixture.State) -> Void = { _ in },
                    accept: Bool = false, beforeNext: (inout SavedFixture.State) -> Void = { _ in },
                    calling call: @escaping @MainActor @Sendable (Hub) async throws -> Void = { _ = try await $0.computers() })
        async throws -> Late {
        SavedFixture.reset()
        let bench = try Bench()
        let logins = bench.launch()
        let hub = try await bench.signIn(logins)
        defer { bench.close() }
        SavedFixture.state.withLock { $0.holdPath = path; $0.holdBearer = bearer; before(&$0) }
        let pending = Task { try await call(hub) }
        for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
        _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer " + bearer); return nil }
        let accepted = accept ? !(await attempt { _ = try await hub.computers(); return nil }).failed : true
        let answer = SavedFixture.state.withLock { state in
            release(&state)
            defer { state.held = nil }
            return state.held
        }
        answer?()
        let late = await attempt { try await pending.value; return nil }
        SavedFixture.state.withLock { beforeNext(&$0) }
        let next = await attempt { _ = try await hub.computers(); return nil }
        return Late(late: late, next: next, accepted: accepted, kept: logins.hasLogin(bench.profile.id),
                    exchanges: SavedFixture.now.exchanges)
    }

    // Hub:230: a late challenge of a superseded bearer is a route error; it cannot refuse a newer renewal.
    // The roster and the event path renewed once each; the next read needs no further exchange.
    let challenged = try await lateAnswer(bearer: "oauth:2", before: { $0.refused = ["oauth:1"] },
                                          release: { $0.refused = ["oauth:1", "oauth:2"] })
    report.expect(challenged.late.offline && challenged.kept, "Hub:230: superseded bearer refused the newer login")
    report.expect(!challenged.next.failed && challenged.exchanges == 2, "Hub:230: the next read did not decide with the newer bearer")

    // Hub:331: a late bare roster 401 for bearer A after B took over is a route error; the login stays usable.
    let bare = try await lateAnswer(release: { $0.bare = ["oauth:1"] })
    report.expect(bare.late.offline && bare.kept, "Hub:331: superseded bare 401 refused the newer login")
    report.expect(!bare.next.failed && bare.exchanges == 1, "Hub:331: login not usable after a superseded 401")

    // Hub:240: a late roster 200 for bearer A after B was accepted leaves B accepted: B's own challenge renews.
    let older = try await lateAnswer(accept: true, beforeNext: { $0.refused = ["oauth:2"] })
    report.expect(older.accepted && older.late.offline, "Hub:240: a late 200 for an older bearer supplied roster data")
    report.expect(!older.next.failed && older.kept && older.exchanges == 2,
                  "Hub:240: a late older 200 turned the accepted bearer's challenge into a refusal")

    // Hub:242: a late roster redirect for bearer A after B took over is a route error; it does not close the hub.
    let redirect = try await lateAnswer(release: { $0.redirected = ["oauth:1"] })
    report.expect(redirect.late.offline && redirect.kept, "Hub:242: a late redirect for an older bearer refused the login")
    report.expect(!redirect.next.failed && redirect.exchanges == 1, "Hub:242: a late redirect for an older bearer closed the hub")

    // Hub:217: a bearer renewed before the roster call and then challenged is refused, not renewed again.
    SavedFixture.reset()
    var bench = try Bench()
    var logins = bench.launch()
    var hub = try await bench.signIn(logins)
    _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    SavedFixture.state.withLock { $0.refused = ["oauth:2"] }
    let fresh = await attempt { _ = try await hub.computers(); return nil }
    report.expect(fresh.failed && SavedFixture.now.exchanges == 1, "Hub:217: fresh bearer started a second exchange")
    report.expect(!logins.hasLogin(bench.profile.id) && bench.vault.records.count == 1, "Hub:217: not refused or deleted")
    bench.close()

    // Hub:241: an HTML 200 on the roster is not the roster; it accepts nothing, so the fresh bearer's
    // first challenge is still a refusal, not a renewal.
    SavedFixture.reset()
    bench = try Bench()
    _ = try await savedRecord(bench, report)
    logins = bench.launch()
    SavedFixture.state.withLock { $0.html = ["oauth:2"] }
    let page = await attempt { try await bench.reopen(logins) }
    report.expect(page.offline && logins.hasLogin(bench.profile.id), "Hub:241: an HTML roster was not a route error")
    SavedFixture.state.withLock { $0.html = []; $0.refused = ["oauth:2"] }
    let exchanged = SavedFixture.now.exchanges
    let paged = await attempt { _ = try await bench.hubs.last?.snapshot(); return nil }
    report.expect(paged.failed && exchanged == 1 && SavedFixture.now.exchanges == exchanged,
                  "Hub:241: an HTML roster accepted the fresh bearer, so its challenge renewed")
    report.expect(!logins.hasLogin(bench.profile.id) && bench.vault.records.count == 1, "Hub:241: not refused or deleted")
    bench.close()

    // Hub:346: Access's own redirect on a restored OAuth hub's first roster is a refusal from the first read on.
    SavedFixture.reset()
    bench = try Bench()
    _ = try await savedRecord(bench, report)
    logins = bench.launch()
    SavedFixture.state.withLock { $0.redirected = ["oauth:1", "oauth:2"] }
    let accessFirst = await attempt { try await bench.reopen(logins) }
    let managedGate = if case .failure(let error) = accessFirst { error as? HubError == .managedRefused } else { false }
    report.expect(managedGate, "Hub:346: Access's own redirect before the first restored snapshot was retried as offline")
    bench.close()

    // MA:321: losing refresh_token support during a session is a refusal, not an outage.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.refreshGrant = false }
    let dropped = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    report.expect(dropped.failed && !logins.hasLogin(bench.profile.id), "MA:321: lost refresh support treated as offline")
    report.expect(bench.vault.records.count == 1 && SavedFixture.now.exchanges == 0, "MA:321: deleted or exchanged")
    bench.close()

    // Hub:238: a roster challenge on an active login gets restore's check of THIS challenge before renewing.
    // Another issuer or resource refuses for this run with no exchange; metadata that can't be read is offline.
    let activeChallenges: [(String, refused: Bool, (inout SavedFixture.State) -> Void)] = [
        ("app metadata now names another issuer", true, { $0.resourceIssuer = "https://other.cloudflareaccess.com" }),
        ("app metadata now names another resource", true, { $0.resource = "https://other.example" }),
        ("the challenge's scoped metadata names another resource", true, {
            $0.challengeMetadata = savedHub + "/.well-known/cloudflare-access-protected-resource/api/computers"
            $0.scopedResource = "https://other.example/api/computers"
        }),
        ("the challenge names metadata elsewhere", false, { $0.challengeMetadata = "https://elsewhere.example/metadata" }),
        ("app metadata unreachable", false, { $0.appMetadataDown = true })
    ]
    for (name, refusedLogin, arrange) in activeChallenges {
        SavedFixture.reset()
        bench = try Bench()
        logins = bench.launch()
        hub = try await bench.signIn(logins)
        SavedFixture.state.withLock { arrange(&$0); $0.refused = ["oauth:1"] }
        let challenged = await attempt { _ = try await hub.computers(); return nil }
        report.expect(challenged.failed && SavedFixture.now.exchanges == 0, "Hub:238: \(name): renewed anyway")
        report.expect(logins.hasLogin(bench.profile.id) != refusedLogin, "Hub:238: \(name): wrong outcome for the login")
        report.expect(bench.vault.records.count == 1, "Hub:238: \(name): saved login deleted")
        if !refusedLogin {
            SavedFixture.state.withLock { state in
                state.challengeMetadata = nil; state.appMetadataDown = false
            }
            let recovered = await attempt { _ = try await hub.computers(); return nil }
            report.expect(!recovered.failed && SavedFixture.now.exchanges == 1, "Hub:238: \(name): no renewal once readable")
        }
        bench.close()
    }

    // MA:331: a renewal without a challenge checks the hub first, too. The challenge lookup failed, the hub has
    // changed issuers since, and the next read renews by expiry: refused for this run, no exchange.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    SavedFixture.state.withLock { $0.expiresIn = 16 }
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.challengeMetadata = "https://elsewhere.example/metadata"; $0.refused = ["oauth:1"] }
    let lookup = await attempt { _ = try await hub.computers(); return nil }
    report.expect(lookup.failed && logins.hasLogin(bench.profile.id), "MA:331: a failed challenge lookup was not a retry")
    SavedFixture.state.withLock { state in
        state.challengeMetadata = nil; state.refused = []; state.resourceIssuer = "https://other.cloudflareaccess.com"
    }
    try await Task.sleep(for: .milliseconds(1500))
    let byExpiry = await attempt { _ = try await hub.computers(); return nil }
    report.expect(byExpiry.failed && SavedFixture.now.exchanges == 0,
                  "MA:331: a renewal without a challenge asked only the old issuer and exchanged")
    report.expect(!logins.hasLogin(bench.profile.id) && bench.vault.records.count == 1, "MA:331: not refused, or deleted")
    bench.close()

    // Hub:331: a 403 on any request but the roster refuses that request alone, read or write.
    struct Refusable: Decodable, Sendable {}
    let forbiddenCalls: [(String, @MainActor (Hub) async throws -> Void)] = [
        ("/api/sessions/one/messages", { hub in
            let _: Refusable = try await hub.request("sessions/one/messages", body: Data(#"{"content":"synthetic"}"#.utf8))
        }),
        ("/api/settings", { hub in
            let _: Refusable = try await hub.request("settings", body: Data(#"{"changes":{}}"#.utf8), method: "PATCH")
        }),
        ("/api/session-order", { hub in let _: Refusable = try await hub.request("session-order") })
    ]
    for (path, call) in forbiddenCalls {
        SavedFixture.reset()
        bench = try Bench()
        logins = bench.launch()
        hub = try await bench.signIn(logins)
        SavedFixture.state.withLock { $0.forbidden = [path] }
        let forbidden = await attempt { try await call(hub); return nil }
        let alone = if case .failure(let error) = forbidden { error as? HubError == .response(403) } else { false }
        let next = await attempt { _ = try await hub.computers(); return nil }
        report.expect(alone && !next.failed && logins.hasLogin(bench.profile.id) && !logins.needsSignIn(bench.profile.id),
                      "Hub:331: a 403 on \(path) did more than refuse that request")
        report.expect(SavedFixture.now.exchanges == 0, "Hub:331: a 403 on \(path) renewed the login")
        bench.close()
    }
    let note = Data(#"{"content":"synthetic"}"#.utf8)
    func refusedAlone(_ result: Result<Hub?, Error>) -> Bool {
        if case .failure(let error) = result { error as? HubError == .response(401) } else { false }
    }

    // Hub:331: a write's 401 refuses that request alone, too. The hub stays; the roster decides about the login.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.unauthorized = ["/api/sessions/one/messages"] }
    let unauthorized = await attempt { let _: Refusable = try await hub.request("sessions/one/messages", body: note); return nil }
    let afterWrite = await attempt { _ = try await hub.computers(); return nil }
    report.expect(refusedAlone(unauthorized) && !afterWrite.failed && logins.hasLogin(bench.profile.id),
                  "Hub:331: a write's 401 did more than refuse that request")
    bench.close()

    // Hub:332: a sign-in without a refresh token has a lease but saved nothing, so a 403 is the sign-in gate, as on main.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    SavedFixture.state.withLock { $0.noRefresh = true }
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.forbidden = ["/api/settings"] }
    let nothingSaved = await attempt {
        let _: Refusable = try await hub.request("settings", body: Data(#"{"changes":{}}"#.utf8), method: "PATCH")
        return nil
    }
    let gate = if case .failure(let error) = nothingSaved { error as? HubError == .managedRefused } else { false }
    report.expect(gate && bench.vault.records.isEmpty, "Hub:332: a 403 without a saved login was taken as a saved login's")
    bench.close()

    // Hub:180: a write whose authorization failed before it left was not sent: refused, not "not confirmed".
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    SavedFixture.state.withLock { $0.expiresIn = 16 }
    hub = try await bench.signIn(logins)
    try await Task.sleep(for: .milliseconds(1500))
    SavedFixture.state.withLock { $0.token = "503" }
    let unsent = await attempt { let _: Refusable = try await hub.request("sessions/one/messages", body: note); return nil }
    report.expect(refusedAlone(unsent) && logins.hasLogin(bench.profile.id),
                  "Hub:180: a write that never left was reported as not confirmed")
    bench.close()

    // NL:169: the warning is derived from every profile's unsaved state, so no order of saves overwrites it.
    SavedFixture.reset()
    bench = try Bench()
    _ = try await savedRecord(bench, report)
    let first = bench.profile
    logins = bench.launch()
    bench.vault.failSave = true
    bench.profile = Profiles().active
    bench.profile.origin = first.origin
    _ = try await bench.signIn(logins)
    report.expect(logins.warning(bench.profile.id) == unsavedWarning, "NL:169: unsaved sign-in not warned")
    bench.profile = first
    let rotated = await attempt { try await bench.reopen(logins) }
    logins.retryStorage()
    report.expect(rotated.connected && logins.warning(bench.profile.id) == unsavedWarning,
                  "NL:169: a retry cleared the warning while two profiles had unsaved tokens")
    bench.vault.failSave = false
    logins.retryStorage()
    report.expect(logins.warning(bench.profile.id) == nil && bench.vault.records.count == 2, "NL:169: warning stayed after both were saved")
    bench.close()

    // Hub:191: only the roster speaks for or against a login. Another request's answer stands whatever bearer
    // it carried; a denial for a superseded bearer fails only that request and leaves the hub open.
    struct Accepted: Decodable, Sendable {}
    let setting = try await lateAnswer("/api/settings", calling: { hub in
        let _: Accepted = try await hub.request("settings", body: Data(#"{"changes":{}}"#.utf8), method: "PATCH")
    })
    report.expect(!setting.late.failed && !setting.next.failed && setting.kept,
                  "Hub:191: a settings save answered after a renewal was not reported saved")
    let upload = try await lateAnswer("/api/manager/files/draft", calling: { hub in
        let _: Hub.NoContent = try await hub.request("manager/files/draft", method: "DELETE")
    })
    report.expect(!upload.late.failed && !upload.next.failed && upload.kept,
                  "Hub:191: an upload deletion answered after a renewal was not reported deleted")
    let message = try await lateAnswer("/api/sessions/one/messages", before: { $0.denied = ["oauth:1"] }, calling: { hub in
        let _: Accepted = try await hub.request("sessions/one/messages", body: Data(#"{"content":"synthetic"}"#.utf8))
    })
    let turnedAway = if case .failure(let error) = message.late { error as? HubError == .response(401) } else { false }
    report.expect(turnedAway && !message.next.failed && message.kept,
                  "Hub:191: a message denied for a superseded bearer was not refused alone with the hub kept open")
    // Hub:204: only a real denial (401, 403, Access's own redirect) refuses a superseded bearer's request. A portal's
    // redirect or page is offline, so the message stays "not confirmed".
    for portal in [302, 200] {
        let portalMessage = try await lateAnswer("/api/sessions/one/messages", release: { $0.portal = portal },
                                                 beforeNext: { $0.portal = nil }, calling: { hub in
            let _: Accepted = try await hub.request("sessions/one/messages", body: Data(#"{"content":"synthetic"}"#.utf8))
        })
        let unconfirmed = if case .failure(let error) = portalMessage.late { error as? HubError == .uncertain } else { false }
        report.expect(unconfirmed && !portalMessage.next.failed && portalMessage.kept,
                      "Hub:204: a portal \(portal) for a superseded bearer's message was not \"not confirmed\"")
    }

    // A refused new sign-in leaves the saved one in use.
    SavedFixture.reset()
    bench = try Bench()
    let saved = try await savedRecord(bench, report)
    logins = bench.launch()
    SavedFixture.state.withLock { $0.refused = ["oauth:2"] }
    let candidate = await attempt { try await bench.signIn(logins) }
    report.expect(candidate.failed && logins.hasLogin(bench.profile.id) && bench.vault.records == saved,
                  "a refused new sign-in stopped the saved login")
    bench.close()
}

// Disconnect deletes; a failed delete warns and stops the login for this run.
@MainActor private func disconnectChecks(_ report: Report) async throws {
    SavedFixture.reset()
    let bench = try Bench()
    _ = try await savedRecord(bench, report)
    let logins = bench.launch()
    bench.vault.failRemove = true
    _ = logins.forget(bench.profile.id)
    report.expect(logins.warning(bench.profile.id) != nil && !logins.hasLogin(bench.profile.id), "failed Disconnect: no warning or still used")
    let requests = SavedFixture.now.requests
    let kept = await attempt { try await bench.reopen(logins) }
    report.expect(!kept.connected && SavedFixture.now.requests == requests, "failed Disconnect: restored in the same run")
    bench.vault.failRemove = false
    _ = logins.forget(bench.profile.id)
    report.expect(bench.vault.records.isEmpty && logins.warning(bench.profile.id) == nil, "Disconnect did not delete the saved login")
    let gone = try await bench.reopen(bench.launch())
    report.expect(gone == nil, "disconnected login restored")
    bench.close()

    // NL:139: a failed delete keeps the open connection: the lease goes only when the delete succeeds.
    SavedFixture.reset()
    let open = try Bench()
    let running = open.launch()
    let hub = try await open.signIn(running)
    open.vault.failRemove = true
    let removed = running.forget(open.profile.id)
    let renewed = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    report.expect(!removed && !renewed.failed && SavedFixture.now.exchanges == 1,
                  "NL:139: a failed delete broke the open connection")
    // A sign-in saved for that profile clears "Couldn’t remove".
    report.expect(running.warning(open.profile.id) == NativeLogins.removeFailed, "failed Disconnect: no removal warning")
    _ = try await open.signIn(running)
    report.expect(running.warning(open.profile.id) == nil && running.hasLogin(open.profile.id),
                  "a saved sign-in did not clear the removal warning")
    open.close()

    // A sign-in that saves clears "can’t be renewed".
    SavedFixture.reset()
    SavedFixture.state.withLock { $0.noRefresh = true }
    let plain = try Bench()
    let notes = plain.launch()
    _ = try await plain.signIn(notes)
    report.expect(notes.warning(plain.profile.id)?.contains("can’t be renewed") == true, "no-refresh sign-in: no warning")
    SavedFixture.state.withLock { $0.noRefresh = false }
    _ = try await plain.signIn(notes)
    report.expect(notes.warning(plain.profile.id) == nil && plain.vault.records.count == 1, "a saved sign-in did not clear “can’t be renewed”")
    plain.close()
}

// Orders of events around one token: two restores, a background save, and a token reply that arrives
// after Disconnect or after a completed new sign-in.
@MainActor private func concurrencyChecks(_ report: Report) async throws {
    func waitHeld() async throws {
        for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
    }
    func release() {
        let answer = SavedFixture.state.withLock { state in defer { state.held = nil }; return state.held }
        answer?()
    }

    // NL:207: two restores of one profile spend one token at a time; the later one uses the rotated token.
    SavedFixture.reset()
    var bench = try Bench()
    _ = try await savedRecord(bench, report)
    var logins = bench.launch()
    SavedFixture.state.withLock { $0.holdProbe = true }
    let parked = Task { await attempt { try await bench.reopen(logins) } }
    try await waitHeld()
    let first = await attempt { try await bench.reopen(logins) }
    release()
    let second = await parked.value
    report.expect(first.connected && second.connected && logins.hasLogin(bench.profile.id),
                  "NL:207: a second restore spent the token the first one rotated")
    report.expect(SavedFixture.now.exchanges == 2 && bench.vault.records.count == 1, "NL:207: wrong exchanges or records")
    bench.close()

    // MA:305: a token whose save failed is saved by the next renewal, even if retryStorage never runs.
    SavedFixture.reset()
    bench = try Bench()
    let saved = try await savedRecord(bench, report)
    logins = bench.launch()
    bench.vault.failSave = true
    let restored = await attempt { try await bench.reopen(logins) }
    bench.vault.failSave = false
    if case .success(let hub?) = restored {
        let renewal = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:2"); return nil }
        report.expect(!renewal.failed && SavedFixture.now.exchanges == 2 && logins.warning(bench.profile.id) == nil && bench.vault.records != saved,
                      "MA:305: the next renewal did not save the unsaved token first")
    } else {
        report.expect(false, "MA:305: restore failed")
    }
    bench.close()

    // Disconnect while the token request is out: its reply saves nothing.
    SavedFixture.reset()
    bench = try Bench()
    _ = try await savedRecord(bench, report)
    logins = bench.launch()
    SavedFixture.state.withLock { $0.holdToken = true }
    let leaving = Task { await attempt { try await bench.reopen(logins) } }
    try await waitHeld()
    report.expect(logins.forget(bench.profile.id), "held token: Disconnect failed")
    release()
    _ = await leaving.value
    report.expect(bench.vault.records.isEmpty && !logins.hasLogin(bench.profile.id),
                  "a token reply after Disconnect saved the login again")
    bench.close()

    // A completed new sign-in while the token request is out: the late reply doesn't overwrite it.
    SavedFixture.reset()
    bench = try Bench()
    _ = try await savedRecord(bench, report)
    logins = bench.launch()
    SavedFixture.state.withLock { $0.holdToken = true }
    let overtaken = Task { await attempt { try await bench.reopen(logins) } }
    try await waitHeld()
    _ = try await bench.signIn(logins)
    let replaced = bench.vault.records
    release()
    _ = await overtaken.value
    report.expect(bench.vault.records == replaced && logins.hasLogin(bench.profile.id),
                  "a late token reply overwrote the completed new sign-in")
    bench.close()
    let next = await attempt { try await bench.reopen(bench.launch()) }
    report.expect(next.connected, "the completed new sign-in did not reopen")
    bench.close()

    // MA:309: a roster challenge is checked once, before it joins a running renewal. Its roster read is out
    // with bearer 1 when an event renewal starts and holds its exchange; the hub then changes issuers.
    @MainActor final class Settled { var on = false }
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    let joinHub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.refused = ["oauth:1"]; $0.holdPath = "/api/computers"; $0.holdBearer = "oauth:1" }
    let settled = Settled()
    let follower = Task {
        let result = await attempt { _ = try await joinHub.computers(); return nil }
        settled.on = true
        return result
    }
    try await waitHeld()
    let rosterAnswer = SavedFixture.state.withLock { state in defer { state.held = nil }; return state.held }
    SavedFixture.state.withLock { $0.holdToken = true }
    let leader = Task { await attempt { _ = try await joinHub.eventRequest(replacing: "Bearer oauth:1"); return nil } }
    try await waitHeld()
    SavedFixture.state.withLock { $0.resourceIssuer = "https://other.cloudflareaccess.com" }
    rosterAnswer?()
    // The signal: the challenge settles on its own while the leader's exchange is still held.
    for _ in 0..<300 where !settled.on { try await Task.sleep(for: .milliseconds(10)) }
    report.expect(settled.on, "MA:309: the challenge waited for the running renewal before its check")
    release()
    _ = await leader.value
    let joinedResult = await follower.value
    report.expect(joinedResult.failed && !logins.hasLogin(bench.profile.id),
                  "MA:309: a challenge that joined a running renewal skipped the check of that challenge")
    report.expect(SavedFixture.now.exchanges == 1 && bench.vault.records.count == 1, "MA:309: exchanged again, or deleted")
    bench.close()

    // MA:310: a challenge whose check finishes after another renewal replaced its bearer uses that renewal's grant.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    let lateHub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.refused = ["oauth:1"]; $0.holdMetadata = true }
    let lateRoster = Task { await attempt { _ = try await lateHub.computers(); return nil } }
    try await waitHeld()
    let checkAnswer = SavedFixture.state.withLock { state in defer { state.held = nil }; return state.held }
    let eventRenewal = await attempt { _ = try await lateHub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    report.expect(!eventRenewal.failed && SavedFixture.now.exchanges == 1, "MA:310: the event renewal did not run")
    checkAnswer?()
    let lateResult = await lateRoster.value
    report.expect(!lateResult.failed && SavedFixture.now.exchanges == 1 && logins.hasLogin(bench.profile.id),
                  "MA:310: a challenge checked after another renewal exchanged again")
    bench.close()
}

// Direct HTTPS logins: only the roster speaks. Its 401 or a new Access redirect refuses the login, on the
// first snapshot or a later one; a Sessions 401 or Sessions redirect fails that read and keeps the login.
@MainActor private func directChecks(_ report: Report) async throws {
    let cases: [(String, Bool, (inout SavedFixture.State) -> Void)] = [
        ("Sessions 401 alone", false, { $0.sessions401 = true }),
        ("Sessions now redirects to Access", false, { $0.accessRedirect = "/api/sessions" }),
        ("direct roster now redirects to Access", true, { $0.accessRedirect = "/api/computers" }),
        ("direct roster 401", true, { $0.roster = 401 })
    ]
    for (name, refused, arrange) in cases {
        for later in [false, true] {
            SavedFixture.reset()
            SavedFixture.state.withLock { $0.direct = true }
            let bench = try Bench()
            let first = bench.launch()
            let seed = bench.keep(Hub(bench.profile.origin!, transport: SavedFixture.self))
            first.remember(seed, profile: bench.profile)
            _ = try await seed.snapshot()
            bench.close()
            let second = bench.launch()
            let label = later ? "\(name) after the first snapshot" : name
            let result: Result<Hub?, Error>
            if later {
                let hub = try await bench.reopen(second)
                SavedFixture.state.withLock { arrange(&$0) }
                result = await attempt { _ = try await hub?.snapshot(); return hub }
            } else {
                SavedFixture.state.withLock { arrange(&$0) }
                result = await attempt { try await bench.reopen(second) }
            }
            report.expect(result.failed, "\(label): connected")
            report.expect(second.hasLogin(bench.profile.id) == !refused, "\(label): wrong refusal")
            report.expect(bench.vault.records.count == 1, "\(label): saved login deleted")
            bench.close()
        }
    }
}

// Tunnel grants: local checks refuse with no request; a roster 401 refuses and a 403 retries.
@MainActor private func tunnelChecks(_ report: Report) async throws {
    let tunnel = try Origin(savedTunnel).tunnel!
    let accountA = Data(repeating: 1, count: 32), accountB = Data(repeating: 2, count: 32)
    let binding = Data(repeating: 5, count: 32)

    // NL:827: an account switch whose save fails keeps the previous login.
    SavedFixture.reset()
    var bench = try Bench(savedTunnel)
    let first = bench.launch()
    _ = try await bench.signIn(first, grant: TunnelGrant(tunnel, data: tunnelSecret, account: accountA))
    let saved = bench.vault.records
    bench.vault.failSave = true
    _ = try await bench.signIn(first, grant: TunnelGrant(tunnel, data: tunnelSecret, account: accountB))
    report.expect(first.warning(bench.profile.id) != nil && bench.vault.records == saved, "NL:827: failed account switch changed the record")
    bench.close()
    bench.vault.failSave = false
    var requested = [Data]()
    let relaunch = bench.launch()
    let reopened = await attempt {
        try await bench.reopen(relaunch, cached: { tunnel, _, account in
            requested.append(account)
            return try TunnelGrant(tunnel, data: tunnelSecret, account: account)
        })
    }
    report.expect(reopened.connected && requested == [accountA], "NL:827: relaunch lost the previous login")
    bench.close()

    // A different CLI account is a refusal.
    let other = bench.launch()
    let before = SavedFixture.now.requests
    let changed = await attempt {
        try await bench.reopen(other, cached: { tunnel, _, _ in try TunnelGrant(tunnel, data: tunnelSecret, account: accountB) })
    }
    report.expect(changed.failed && !other.hasLogin(bench.profile.id), "changed CLI account not refused")
    report.expect(bench.vault.records.count == 1 && SavedFixture.now.requests == before, "changed CLI account: deleted or requested")
    bench.close()

    // Phone grants: expiry and re-pairing are refusals with no request.
    for (name, expires, paired) in [("expired phone grant", true, binding), ("re-paired phone", false, Data(repeating: 6, count: 32))] {
        SavedFixture.reset()
        bench = try Bench(savedTunnel)
        let pairing = TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding)
        _ = try await bench.signIn(bench.launch(), grant: TunnelGrant(tunnel, data: tunnelSecret, pairing: pairing), policy: .phone)
        bench.close()
        report.expect(bench.vault.records.count == 1, "\(name): not saved")
        if expires {
            // The same record, written back with an hour that is over: no clock, no margin.
            let id = bench.profile.id
            let lapsedPairing = TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding,
                                                               now: Date(timeIntervalSinceNow: -3660))
            let record = try PropertyListSerialization.propertyList(from: bench.vault.records[id]!, format: nil)
            let replacement = try PropertyListSerialization.propertyList(from: PropertyListEncoder().encode(lapsedPairing), format: nil)
            bench.vault.records[id] = try PropertyListSerialization.data(
                fromPropertyList: replacingAuthorization(record, with: replacement), format: .binary, options: 0)
        }
        let phone = bench.launch()
        let requests = SavedFixture.now.requests
        let result = await attempt { try await bench.reopen(phone, policy: .phone, pairing: { _, _ in paired }) }
        report.expect(!result.connected && !phone.hasLogin(bench.profile.id), "\(name): not refused")
        report.expect(bench.vault.records.count == 1 && SavedFixture.now.requests == requests, "\(name): deleted or requested")
        bench.close()
    }

    // Hub:181: a phone grant that expires during the run is a local refusal; the record stays.
    SavedFixture.reset()
    bench = try Bench(savedTunnel)
    // A live hub holds its grant in memory, so this one has to lapse by the clock: 8 s for setup, then wait for it.
    let closing = TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding, now: Date(timeIntervalSinceNow: -3592))
    _ = try await bench.signIn(bench.launch(), grant: TunnelGrant(tunnel, data: tunnelSecret, pairing: closing), policy: .phone)
    bench.close()
    let running = bench.launch()
    let live = try await bench.reopen(running, policy: .phone, pairing: { _, _ in binding })
    report.expect(live != nil, "Hub:181: setup took longer than the grant's remaining 8 s")
    for _ in 0..<150 where closing.valid() { try await Task.sleep(for: .milliseconds(100)) }
    report.expect(!closing.valid(), "Hub:181: the grant did not lapse")
    let lapsed = await attempt { _ = try await live?.snapshot(); return live }
    report.expect(lapsed.failed && !running.hasLogin(bench.profile.id) && bench.vault.records.count == 1,
                  "Hub:181: a phone grant that expired during the run was not refused, or was deleted")
    bench.close()

    for status in [401, 403] {
        SavedFixture.reset()
        bench = try Bench(savedTunnel)
        let pairing = TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding)
        _ = try await bench.signIn(bench.launch(), grant: TunnelGrant(tunnel, data: tunnelSecret, pairing: pairing), policy: .phone)
        bench.close()
        SavedFixture.state.withLock { $0.tunnelStatus = status }
        let phone = bench.launch()
        let result = await attempt { try await bench.reopen(phone, policy: .phone, pairing: { _, _ in binding }) }
        report.expect(result.failed && phone.hasLogin(bench.profile.id) == (status == 403), "tunnel roster \(status): wrong outcome")
        report.expect(bench.vault.records.count == 1, "tunnel roster \(status): saved login deleted")
        bench.close()
    }

    // Hub:339: a relay 401 for a CLI grant the roster accepted is an expired token, not a refusal.
    SavedFixture.reset()
    let expiring = try Bench(savedTunnel)
    let accepted = expiring.launch()
    let tunnelHub = try await expiring.signIn(accepted, grant: TunnelGrant(tunnel, data: tunnelSecret, account: accountA))
    SavedFixture.state.withLock { $0.tunnelStatus = 401 }
    let lapsed401 = await attempt { _ = try await tunnelHub.snapshot(); return nil }
    report.expect(lapsed401.failed && accepted.hasLogin(expiring.profile.id),
                  "Hub:339: a 401 after the roster accepted the CLI grant refused the login")
    expiring.close()
    SavedFixture.reset()
    let manual = Hub(grant: try TunnelGrant(tunnel, data: tunnelSecret, account: accountA),
                     policy: .desktop, transport: SavedFixture.self)
    accepted.remember(manual, profile: expiring.profile)
    let desktop = Workspace(sample: false)
    desktop.inspector = .none
    desktop.beginConnection(client: manual, profile: expiring.profile.id)
    await desktop.refresh()
    report.expect(desktop.selection?.key?.session == "one", "Desktop reconnect lost the fallback when focus was absent")
    desktop.disconnect()

    // Hub:342: with a login the app holds, a captive portal (a redirect or an HTML page that isn't Access's own)
    // after the first snapshot is offline: still connected, nothing paused, the draft kept, the next read ready.
    let cliGrant: NativeLogins.CachedTunnel = { tunnel, _, account in
        try TunnelGrant(tunnel, data: tunnelSecret, account: account)
    }
    for (kind, address) in [("managed", savedHub), ("tunnel", savedTunnel)] {
        for portal in [302, 200] {
            let label = "Hub:342: \(kind) portal \(portal)"
            SavedFixture.reset()
            let portalBench = try Bench(address)
            if kind == "tunnel" {
                _ = try await portalBench.signIn(portalBench.launch(),
                                                 grant: TunnelGrant(tunnel, data: tunnelSecret, account: accountA))
                portalBench.close()
            } else {
                _ = try await savedRecord(portalBench, report)
            }
            let portalLogins = portalBench.launch()
            guard let portalHub = try await portalLogins.restore(portalBench.profile, policy: .desktop,
                                                                 transport: SavedFixture.self, cached: cliGrant) else {
                report.expect(false, "\(label): nothing restored")
                continue
            }
            _ = portalBench.keep(portalHub)
            let portalSpace = Workspace(sample: false)
            portalSpace.inspector = .none
            portalSpace.beginConnection(client: portalHub, profile: portalBench.profile.id)
            await portalSpace.refresh()
            report.expect(portalSpace.ready, "\(label): the restore was not ready")
            let kept = portalSpace.oracleTarget
            portalSpace.edit("Kept", for: kept)
            SavedFixture.state.withLock { $0.portal = portal }
            await portalSpace.refresh(automatic: true)
            report.expect(portalSpace.origin != nil && portalSpace.draft(kept) == "Kept" &&
                          portalLogins.hasLogin(portalBench.profile.id),
                          "\(label): the portal ended the connection, lost the draft or the login")
            SavedFixture.state.withLock { $0.portal = nil }
            await portalSpace.refresh(automatic: true)
            report.expect(portalSpace.ready && portalSpace.draft(kept) == "Kept", "\(label): the next read was not ready")
            portalBench.close()
        }
    }
}

// The apps: a launch restore's states settle; Connect, Reconnect, Login and Sign In always sign in.
@MainActor private func appChecks(_ report: Report) async throws {
    func until(_ done: () -> Bool) async throws {
        for _ in 0..<300 where !done() { try await Task.sleep(for: .milliseconds(10)) }
    }

    let empty = try Bench()
    empty.vault.failLoad = true
    let welcome = PhoneModel(store: empty.defaults, transport: SavedFixture.self, logins: empty.launch())
    welcome.connect("http://192.168.42.8:4317")
    await welcome.restore()
    report.expect(welcome.issue?.contains("trusted HTTPS") == true && !welcome.reconnecting,
                  "An empty profile lost the address validation error during a vault retry")

    // NL:60: the focus is kept by profile, so forget() clears it with no lease loaded.
    SavedFixture.reset()
    var bench = try Bench()
    let focused = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: bench.launch())
    focused.space.inspector = .none
    focused.managedBrowser = savedApprove
    focused.connect(savedHub)
    await focused.refreshConnection()
    try await until { focused.space.ready }
    focused.space.select(Key(computer: "forge", session: "one"))
    focused.space.disconnect()
    let focusSuite = bench.defaults
    func focusKeys() -> Bool { focusSuite.dictionaryRepresentation().keys.contains { $0.hasPrefix("focus.") } }
    report.expect(focusKeys(), "NL:60: the focus was not saved")
    report.expect(bench.launch().forget(focused.profiles.active.id) && !focusKeys(),
                  "NL:60: forget() without a loaded lease kept the focus")

    #if os(macOS)
    // PS:238: Cancel on the Mac tunnel page only dismisses it; the saved CLI login stays.
    SavedFixture.reset()
    let macTunnelBench = try Bench(savedTunnel)
    let macTunnelLogins = macTunnelBench.launch()
    let tunnelMac = ProfileSession(defaults: macTunnelBench.defaults, transport: SavedFixture.self, logins: macTunnelLogins)
    tunnelMac.space.inspector = .none
    var tunnelItem = tunnelMac.active
    tunnelItem.origin = try Origin(savedTunnel)
    try tunnelMac.apply(.save(tunnelItem), from: tunnelMac.ticket)
    macTunnelBench.profile = tunnelMac.active
    let macGrant = try TunnelGrant(try Origin(savedTunnel).tunnel!, data: tunnelSecret, account: Data(repeating: 1, count: 32))
    _ = try await macTunnelBench.signIn(macTunnelLogins, grant: macGrant)
    macTunnelBench.close()
    report.expect(macTunnelLogins.hasLogin(tunnelMac.active.id), "PS:238: Mac CLI login not saved")
    try tunnelMac.apply(.connect, from: tunnelMac.ticket)
    report.expect(tunnelMac.guide != nil, "PS:238: Connect on a Mac tunnel did not open the tunnel page")
    try tunnelMac.apply(.dismissGuide, from: tunnelMac.ticket)
    report.expect(tunnelMac.guide == nil && macTunnelLogins.hasLogin(tunnelMac.active.id) &&
                  macTunnelBench.vault.records.count == 1, "PS:238: Cancel on the tunnel page removed the saved login")
    try tunnelMac.apply(.connect, from: tunnelMac.ticket)
    try tunnelMac.apply(.disconnect, from: tunnelMac.ticket)
    report.expect(tunnelMac.guide == nil && !macTunnelLogins.hasLogin(tunnelMac.active.id) &&
                  macTunnelBench.vault.records.isEmpty, "PS:223: Disconnect with the tunnel page open kept the saved login")

    // PS:231: Remove forgets the login first. A failing vault delete leaves the drafts; a failing draft cleanup
    // after it has lost only the login.
    SavedFixture.reset()
    let removeBench = try Bench()
    var removable = Profiles()
    try removable.add("Second")
    var removableItem = removable.active
    removableItem.origin = try Origin(savedHub)
    try removable.update(removableItem)
    try removable.save(to: removeBench.defaults)
    removeBench.profile = removable.active
    let removeLogins = removeBench.launch()
    _ = try await removeBench.signIn(removeLogins)
    removeBench.close()
    let removeRoot = FileManager.default.temporaryDirectory.appending(path: "saved-remove-\(UUID().uuidString)")
    try FileManager.default.createDirectory(at: removeRoot, withIntermediateDirectories: true)
    defer { try? FileManager.default.removeItem(at: removeRoot) }
    let draftDirectory = removeRoot.appending(path: removeBench.profile.id.uuidString)
    try FileManager.default.createDirectory(at: draftDirectory, withIntermediateDirectories: true)
    let draftFile = draftDirectory.appending(path: String(repeating: "a", count: 64) + ".sealed")
    try Data("draft".utf8).write(to: draftFile)
    let removing = ProfileSession(defaults: removeBench.defaults, archiveRoot: removeRoot, transport: SavedFixture.self,
                                  logins: removeLogins)
    removing.space.inspector = .none
    removeBench.vault.failRemove = true
    let lockedRemoval = Result { try removing.apply(.remove, from: removing.ticket) { _ in true } }
    removeBench.vault.failRemove = false
    let lockedKept = if case .success(false) = lockedRemoval { true } else { false }
    report.expect(lockedKept && FileManager.default.fileExists(atPath: draftFile.path) &&
                  removeBench.vault.records.count == 1 && removing.items.map(\.id) == removable.items.map(\.id),
                  "PS:231: a failing vault delete on Remove had already removed the drafts")
    // A symbolic link where the drafts live makes their cleanup fail.
    try FileManager.default.removeItem(at: draftDirectory)
    try FileManager.default.createSymbolicLink(at: draftDirectory, withDestinationURL: removeRoot)
    let profileRemoval = Result { try removing.apply(.remove, from: removing.ticket) { _ in true } }
    let removalFailed = if case .failure = profileRemoval { true } else { false }
    report.expect(removalFailed && removeBench.vault.records.isEmpty && removing.items.map(\.id) == removable.items.map(\.id),
                  "PS:231: a failed draft cleanup on Remove lost more than the login")
    #endif

    // PM:171: the pairing's own change goes first. A failed pairing save, or unchanged keys, keep the grant;
    // PM:163: a changed binding whose grant removal fails throws, and the grant stays for Disconnect.
    SavedFixture.reset()
    let tunnelBench = try Bench(savedTunnel)
    let binding = Data(repeating: 5, count: 32)
    let pairedLogins = tunnelBench.launch()
    let paired = PhoneModel(store: tunnelBench.defaults, transport: SavedFixture.self, logins: pairedLogins,
                            pairing: { _, _ in binding })
    paired.space.inspector = .none
    paired.saveTunnel(savedTunnel)
    tunnelBench.profile = paired.profiles.active
    let tunnel = try Origin(savedTunnel).tunnel!
    let grant = try TunnelGrant(tunnel, data: tunnelSecret,
                                pairing: TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding))
    _ = try await tunnelBench.signIn(pairedLogins, grant: grant, policy: .phone)
    tunnelBench.close()
    let pairedID = tunnelBench.profile.id
    report.expect(tunnelBench.vault.records[pairedID] != nil, "PM:171: phone grant not saved")
    if let entry = paired.tunnelEntry {
        let failedSave = await attempt {
            try await paired.changePairing(entry, changed: true) { throw HubError.offline }
            return nil
        }
        let unchanged = await attempt {
            try await paired.changePairing(entry, changed: false) {}
            return nil
        }
        report.expect(failedSave.failed && !unchanged.failed && tunnelBench.vault.records[pairedID] != nil &&
                      pairedLogins.hasLogin(pairedID), "PM:171: a failed pairing save, or unchanged keys, removed the grant")
        tunnelBench.vault.failRemove = true
        let removal = await attempt {
            try await paired.changePairing(entry, changed: true) {}
            return nil
        }
        tunnelBench.vault.failRemove = false
        report.expect(removal.failed && tunnelBench.vault.records[pairedID] != nil,
                      "PM:163: a failed removal after a pairing change did not throw, or removed the grant")
        let changedPairing = await attempt {
            try await paired.changePairing(entry, changed: true) {}
            return nil
        }
        report.expect(!changedPairing.failed && tunnelBench.vault.records[pairedID] == nil,
                      "PM:171: a changed binding kept the grant bound to the old pairing")
    } else {
        report.expect(false, "PM:171: no tunnel entry")
    }

    // PM:165: a restore that finishes while the pairing changes never attaches; the grant still goes.
    _ = try await tunnelBench.signIn(pairedLogins, grant: grant, policy: .phone)
    tunnelBench.close()
    let (pairingGate, openPairing) = AsyncStream<Void>.makeStream()
    let (changeGate, openChange) = AsyncStream<Void>.makeStream()
    let (changeStarted, startedChange) = AsyncStream<Void>.makeStream()
    let gated = PhoneModel(store: tunnelBench.defaults, transport: SavedFixture.self, logins: tunnelBench.launch(),
                           pairing: { _, _ in
                               for await _ in pairingGate {}
                               return binding
                           })
    gated.space.inspector = .none
    if let gatedEntry = gated.tunnelEntry {
        let inFlight = Task { await gated.restore() }
        try await until { gated.reconnecting }
        let pairingChange = Task {
            // Ends the start wait if changePairing throws before its change runs.
            defer { startedChange.finish() }
            try await gated.changePairing(gatedEntry, changed: true) {
                startedChange.yield(())
                for await _ in changeGate {}
            }
        }
        var changeBegan = false
        for await _ in changeStarted { changeBegan = true; break }
        report.expect(changeBegan, "PM:165: changePairing threw before its change ran")
        openPairing.finish()
        await inFlight.value
        openChange.finish()
        let changeResult = await attempt {
            try await pairingChange.value
            return nil
        }
        report.expect(!changeResult.failed && gated.space.origin == nil && tunnelBench.vault.records[pairedID] == nil,
                      "PM:165: a restore attached while the pairing changed, or the grant stayed")
    } else {
        report.expect(false, "PM:165: no tunnel entry")
    }

    // PM:391: forgetting a tunnel address forgets the login first. A failing vault delete leaves the pairing;
    // a failing pairing removal after it has lost only the login.
    _ = try await tunnelBench.signIn(pairedLogins, grant: grant, policy: .phone)
    tunnelBench.close()
    var pairingRemovals = 0
    let unpairable = PhoneModel(store: tunnelBench.defaults, transport: SavedFixture.self, logins: tunnelBench.launch(),
                                pairing: { _, _ in binding }, removePairing: { _, _ in
                                    pairingRemovals += 1
                                    throw HubError.offline
                                })
    unpairable.space.inspector = .none
    tunnelBench.vault.failRemove = true
    unpairable.forget()
    tunnelBench.vault.failRemove = false
    report.expect(pairingRemovals == 0 && tunnelBench.vault.records[pairedID] != nil &&
                  unpairable.profiles.active.origin != nil,
                  "PM:391: a failing vault delete had already removed the pairing")
    unpairable.forget()
    report.expect(pairingRemovals == 1 && tunnelBench.vault.records[pairedID] == nil &&
                  unpairable.profiles.active.origin != nil,
                  "PM:391: a failed pairing removal lost more than the login")

    // PM:142: a restore refused while a confirmation is open does not leave "Reconnecting" behind.
    SavedFixture.reset()
    bench = try Bench()
    let seeded = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: bench.launch())
    seeded.space.inspector = .none
    seeded.managedBrowser = savedApprove
    seeded.connect(savedHub)
    await seeded.refreshConnection()
    try await until { seeded.space.ready }
    seeded.space.disconnect()
    let held = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: bench.launch())
    held.space.inspector = .none
    SavedFixture.state.withLock { $0.holdProbe = true }
    let parked = Task { await held.restore() }
    try await until { SavedFixture.state.withLock { $0.held != nil } }
    held.forgetDrafts()
    SavedFixture.state.withLock { $0.token = "invalid_grant" }
    let answer = SavedFixture.state.withLock { state in defer { state.held = nil }; return state.held }
    answer?()
    await parked.value
    report.expect(!held.reconnecting, "PM:142: a refused restore left the iPhone on “Reconnecting”")
    held.cancelChange()

    // The resume prompt stays with the refused profile after switching away and back.
    var stored = try Profiles.load(from: bench.defaults)
    let refusedID = stored.active.id
    try stored.add("Other")
    let otherID = stored.active.id
    try stored.pick(refusedID)
    try stored.save(to: bench.defaults)
    let switching = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: bench.launch())
    switching.space.inspector = .none
    await switching.restore()
    report.expect(switching.issue?.hasPrefix("Sign in to resume") == true, "refused restore did not offer resume")
    switching.pick(otherID)
    switching.pick(refusedID)
    await switching.restore()
    report.expect(switching.issue?.hasPrefix("Sign in to resume") == true,
                  "switching away and back forgot the resume prompt")
    let before = switching.profiles.active
    switching.saveTunnel(savedTunnel)
    report.expect(switching.profiles.active.id != refusedID && switching.profiles.items.contains(before) &&
                  bench.vault.records[refusedID] != nil, "Adding a tunnel dropped a refused login")
}

@MainActor func savedLoginChecks() async {
    let report = Report()
    let groups: [(String, @MainActor (Report) async throws -> Void)] = [
        ("records", recordChecks), ("refusals", refusalChecks), ("retries", retryChecks),
        ("rotation", rotationChecks), ("orderings", orderingChecks), ("disconnect", disconnectChecks),
        ("direct", directChecks), ("tunnel", tunnelChecks), ("concurrency", concurrencyChecks),
        ("apps", appChecks), ("phone retention", phoneRetentionChecks), ("phone rotation", phoneRotationChecks)
    ]
    for (name, group) in groups {
        do { try await group(report) } catch { report.expect(false, "\(name) threw \(error)") }
    }

    @MainActor func phoneRotationChecks(_ report: Report) async throws {
        @MainActor final class Choice { var remember = true }
        let policyBench = try Bench(savedTunnel)
        defer { policyBench.close() }
        SavedFixture.reset()
        let tunnel = policyBench.profile.origin!.tunnel!
        let binding = Data(repeating: 7, count: 32)
        let firstData = Data("synthetic-policy-first-token".utf8)
        let nextData = Data("synthetic-policy-next-token".utf8)
        do {
            _ = try TunnelGrant(tunnel, data: firstData, pairing: .init(data: nextData, binding: binding))
            report.expect(false, "phone grant accepted different stored and in-use tokens")
        } catch {
            report.expect(error as? HubError == .access, "phone token mismatch used the wrong failure")
        }
        let choice = Choice()
        let first = try TunnelGrant(tunnel, data: firstData, pairing: .init(data: firstData, binding: binding),
                                    rememberPhone: { choice.remember })
        let oldReceipt = Date.now.addingTimeInterval(-7200)
        let next = try TunnelGrant(tunnel, data: nextData,
            pairing: .init(data: nextData, binding: binding, issuerExpires: .now.addingTimeInterval(3600), now: oldReceipt))
        SavedFixture.state.withLock { $0.tunnelBearer = String(decoding: firstData, as: UTF8.self) }
        let policyLogins = policyBench.launch()
        let policyClient = try await policyBench.signIn(policyLogins, grant: first, policy: .phone)
        choice.remember = false
        let policyRecord = policyBench.vault.records
        let disabled = await attempt {
            _ = try policyLogins.persistPhone(next, client: policyClient, profile: policyBench.profile)
            return policyClient
        }
        report.expect(disabled.failed && policyBench.vault.records == policyRecord,
                      "phone renewal ignored Remember this iPhone being off")
        choice.remember = true
        _ = try policyLogins.persistPhone(next, client: policyClient, profile: policyBench.profile)
        choice.remember = false
        let capped = await attempt { _ = try await policyClient.eventRequest(); return policyClient }
        report.expect(capped.failed && policyLogins.needsSignIn(policyBench.profile.id),
                      "rotated phone grant lost the original profile's live retention policy")
        for failSave in [false, true] {
            SavedFixture.reset()
            let bench = try Bench(savedTunnel)
            defer { bench.close() }
            let tunnel = bench.profile.origin!.tunnel!
            let binding = Data(repeating: 7, count: 32)
            let firstData = Data("synthetic-first-phone-token".utf8)
            let nextData = Data("synthetic-next-phone-token".utf8)
            let first = try TunnelGrant(tunnel, data: firstData,
                pairing: .init(data: firstData, binding: binding))
            let next = try TunnelGrant(tunnel, data: nextData,
                pairing: .init(data: nextData, binding: binding))
            SavedFixture.state.withLock { $0.tunnelBearer = String(decoding: firstData, as: UTF8.self) }
            let logins = bench.launch()
            let client = try await bench.signIn(logins, grant: first, policy: .phone)
            let space = Workspace(sample: false)
            space.inspector = .none
            space.beginConnection(client: client, profile: bench.profile.id)
            defer { space.disconnect() }
            await space.refresh()
            let selected = space.data.sessions.first!.key
            space.select(selected)
            let previous = bench.vault.records
            bench.vault.failSave = failSave
            let saved = try logins.persistPhone(next, client: client, profile: bench.profile)
            report.expect(saved == !failSave, "phone renewal did not report actual vault persistence")
            report.expect((logins.warning(bench.profile.id) != nil) == failSave,
                          "phone renewal lost its unsaved-token warning")
            guard saved == !failSave, (logins.warning(bench.profile.id) != nil) == failSave else { continue }
            if failSave {
                report.expect(bench.vault.records == previous, "failed phone renewal overwrote the earlier login")
                let repeated = await attempt {
                    _ = try logins.persistPhone(next, client: client, profile: bench.profile)
                    return client
                }
                report.expect(repeated.failed, "phone renewal accepted another rotation before saving the first")
                guard repeated.failed else { continue }
            }
            SavedFixture.state.withLock { $0.tunnelBearer = String(decoding: nextData, as: UTF8.self) }
            _ = try await client.snapshot()
            await space.refresh()
            report.expect(space.selection?.key == selected, "phone renewal lost the selected conversation")
            report.expect(try logins.phoneGrantSaved(client: client, profile: bench.profile) == !failSave,
                          "phone renewal claimed an unsaved grant was durable")
            bench.vault.failSave = false
            logins.retryStorage()
            report.expect(try logins.phoneGrantSaved(client: client, profile: bench.profile),
                          "phone renewal did not recover after the device vault became writable")
            let wrongBinding = try TunnelGrant(tunnel, data: nextData,
                pairing: .init(data: nextData, binding: Data(repeating: 8, count: 32)))
            let beforeWrongBinding = bench.vault.records
            let rePaired = await attempt {
                _ = try logins.persistPhone(wrongBinding, client: client, profile: bench.profile)
                return client
            }
            report.expect(rePaired.failed && bench.vault.records == beforeWrongBinding,
                          "phone renewal accepted another device pairing")
            var changed = bench.profile
            changed.origin = try Origin(savedHub)
            let changedResult = await attempt {
                _ = try logins.persistPhone(next, client: client, profile: changed)
                return client
            }
            report.expect(changedResult.failed, "phone renewal wrote across a changed profile origin")
            _ = try await bench.signIn(logins, grant: next, policy: .phone)
            let superseded = await attempt {
                _ = try logins.persistPhone(next, client: client, profile: bench.profile)
                return client
            }
            report.expect(superseded.failed, "an earlier phone connection overwrote a newer sign-in")
            report.expect(logins.forget(bench.profile.id), "synthetic phone logout failed")
            let forgotten = bench.vault.records
            let late = await attempt {
                _ = try logins.persistPhone(next, client: client, profile: bench.profile)
                return client
            }
            report.expect(late.failed && bench.vault.records == forgotten,
                          "a late phone renewal recreated a logged-out profile")
        }
    }

    @MainActor func phoneRetentionChecks(_ report: Report) async throws {
        SavedFixture.reset()
        let bench = try Bench(savedTunnel)
        var profiles = Profiles()
        var active = profiles.active
        active.origin = bench.profile.origin
        try profiles.update(active)
        try profiles.save(to: bench.defaults)
        bench.profile = active
        let binding = Data(repeating: 7, count: 32)
        let now = Date.now
        let payload = Data(#"{"exp":\#(Int(now.addingTimeInterval(3600).timeIntervalSince1970))}"#.utf8).base64EncodedString()
            .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        let data = Data("synthetic.\(payload).fixture".utf8)
        SavedFixture.state.withLock { $0.tunnelBearer = String(decoding: data, as: UTF8.self) }
        let authorization = TunnelGrant.PhoneAuthorization(data: data, binding: binding, now: now.addingTimeInterval(-7200))
        let grant = try TunnelGrant(active.origin!.tunnel!, data: data, pairing: authorization)
        _ = try await bench.signIn(bench.launch(), grant: grant, policy: .phone)
        bench.close()
        let logins = bench.launch()
        let model = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: logins,
                               pairing: { _, _ in binding })
        model.space.inspector = .none
        await model.restore()
        await model.space.refresh()
        report.expect(model.space.origin != nil, "valid long-lived phone grant did not restore")
        model.rememberTunnel(false)
        await model.space.refresh()
        report.expect(model.space.origin == nil, "one-hour opt-out did not pause the old grant")
        model.rememberTunnel(true)
        await model.restore()
        await model.space.refresh()
        report.expect(model.space.origin != nil && !logins.needsSignIn(active.id),
                      "remember-on did not recover from local retention pause")
        let key = model.space.data.sessions.first!.key
        model.space.select(key)
        model.space.flushDrafts()
        model.space.disconnect()
        bench.close()

        let cold = bench.launch()
        let prior = try await cold.restore(active, policy: .phone, transport: SavedFixture.self, pairing: { _, _ in binding })
        prior?.close()
        let fresh = Hub(grant: grant, policy: .phone, transport: SavedFixture.self)
        cold.remember(fresh, profile: active)
        let space = Workspace(sample: false)
        space.inspector = .none
        space.beginConnection(client: fresh, profile: active.id)
        await space.refresh()
        report.expect(space.selection?.key == key, "interactive reauthorization did not restore prior phone focus")
        func reconnect() {
            let client = Hub(grant: grant, policy: .phone, transport: SavedFixture.self)
            cold.remember(client, profile: active)
            space.beginConnection(client: client, profile: active.id)
        }
        for interrupted in [false, true] {
            space.pauseConnection("Expired")
            reconnect()
            if interrupted { space.pauseConnection("Retry interrupted") }
            space.returnToList()
            report.expect(space.webURL == active.origin?.url, "Back kept a challenged conversation in Open web")
            if interrupted { reconnect() }
            await space.refresh()
            let launch = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: bench.launch(),
                                    pairing: { _, _ in binding })
            launch.space.inspector = .none
            await launch.restore()
            await launch.refreshConnection()
            report.expect(launch.space.ready && launch.path.isEmpty,
                          "Back before roster acceptance reopened the old conversation (interrupted: \(interrupted))")
            launch.space.disconnect()
            space.select(key)
        }
        space.pauseConnection("Expired")
        report.expect(space.webURL == active.origin?.link(key), "The paused conversation lost its web handoff")
        space.returnToList()
        report.expect(space.webURL == active.origin?.url, "Open web on paused Sessions still targeted the old conversation")
        reconnect()
        await space.refresh()
        space.disconnect()
        let reopened = PhoneModel(store: bench.defaults, transport: SavedFixture.self, logins: bench.launch(),
                                  pairing: { _, _ in binding })
        reopened.space.inspector = .none
        await reopened.restore()
        await reopened.refreshConnection()
        report.expect(reopened.space.ready && reopened.path.isEmpty,
                      "Backing out while paused reopened the old conversation after reauthorization")
        SavedFixture.state.withLock { $0.tunnelStatus = 401 }
        await reopened.space.refresh()
        let attempts = SavedFixture.now.requests
        reopened.rememberTunnel(true)
        await reopened.restore()
        report.expect(reopened.space.origin == nil && reopened.tunnelEntry != nil && SavedFixture.now.requests == attempts,
                      "A refused phone grant was silently reattached after an accepted roster")
        SavedFixture.state.withLock { $0.tunnelStatus = nil }
        let rejected = Hub(grant: grant, policy: .phone, transport: SavedFixture.self)
        cold.remember(rejected, profile: active)
        SavedFixture.state.withLock { $0.portal = 302 }
        let redirected = await attempt { _ = try await rejected.snapshot(); return nil }
        if case .failure(let error) = redirected {
            report.expect(error as? HubError == .access, "fresh sign-in redirect was classified as network outage")
        } else { report.expect(false, "fresh sign-in accepted a redirect") }
        rejected.close()
    }
    guard report.failures.isEmpty else {
        print("FAIL \(report.failures.count) saved-login checks")
        exit(1)
    }
    print("PASS saved logins: one record, never deleted by the app, rotate-save-go, refusal for this run, retry on network failure")
}
