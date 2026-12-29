import AgenticKit
import CryptoKit
import Foundation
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
        var token = ""
        var resourceIssuer: String?, resource: String?, serverIssuer: String?, tokenEndpoint: String?
        var scoped = false, scopedResource = savedHub + "/api/computers", scopedIssuer = savedTeam
        var appMetadataDown = false, grantList: String?
        var challengeMetadata: String?, forbidden = Set<String>()
        var issued = 0
        var live = Set<String>()
        var challenge = ""
        var holdBearer: String?, holdPath = "/api/computers"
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
        case "/api/computers": reply(#"{"computers":[{"id":"forge","name":"Forge","isLocal":true,"online":true,"lifecycleGeneration":"g","providers":[]}]}"#)
        case "/api/sessions": reply(#"{"sessions":[\#(session)],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#)
        case "/api/session-order": reply(#"{"sessionOrder":{"revision":1,"order":{}}}"#)
        case "/api/settings": reply(#"{"settings":{"profileId":"fixture","revision":1,"values":{}}}"#)
        case "/api/session-categories": reply(#"{"sessionCategories":{"revision":1,"categories":[]}}"#)
        case "/api/last-opened-session": reply(#"{"lastOpened":null}"#)
        case let upload where upload.hasPrefix("/api/manager/files/"): reply("", 204)
        default: reply("{}", 404)
        }
    }

    private func authorized(_ path: String, bearer: String) {
        let run = Self.now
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
        if run.denied.contains(bearer) { return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""]) }
        routes(path)
    }

    override func startLoading() {
        let url = request.url!
        let auth = request.value(forHTTPHeaderField: "Authorization")
        let run = Self.state.withLock { $0.requests += 1; return $0 }
        if url.path.hasPrefix("/api/") {
            if url.absoluteString.hasPrefix(savedTunnel + "/api/") {
                precondition(auth == nil && request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
                if url.path == "/api/computers", let status = run.tunnelStatus { return reply("{}", status) }
                return routes(url.path)
            }
            precondition(url.absoluteString.hasPrefix(savedHub + "/api/"))
            guard let auth else {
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
    var failSave = false, failRemove = false, throwAfterSave = false
    func load(_ id: UUID) throws -> Data? { records[id] }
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
    /// A response for a superseded bearer is a route error: offline, and the next read decides.
    var superseded: Bool { if case .failure(let error) = self { error as? HubError == .offline } else { false } }
    var connected: Bool { if case .success(.some) = self { true } else { false } }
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
    let refusals: [(String, (inout SavedFixture.State) -> Void)] = [
        ("invalid_grant", { $0.token = "invalid_grant" }),
        ("invalid_client", { $0.token = "invalid_client" }),
        ("unauthorized_client", { $0.token = "unauthorized_client" }),
        ("roster challenges the fresh bearer", { $0.challengeAll = true }),
        ("roster 401 without a challenge (Hub:317)", { $0.roster = 401 }),
        ("resource names another issuer", { $0.resourceIssuer = "https://other.cloudflareaccess.com" }),
        ("another resource with the saved issuer (MA:218)", { $0.resource = "https://other.example" }),
        ("issuer metadata names another issuer (MA:285)", { $0.serverIssuer = "https://other.cloudflareaccess.com" }),
        ("issuer dropped refresh_token", { $0.refreshGrant = false }),
        ("issuer lists no grant types (MA:232)", { $0.grantList = "[]" }),
        ("issuer moved its token endpoint", { $0.tokenEndpoint = "https://other.example/token" }),
        ("scoped metadata names another resource (MA:281)", { $0.scoped = true; $0.scopedResource = "https://other.example/api/computers" }),
        ("scoped metadata names another issuer", { $0.scoped = true; $0.scopedIssuer = "https://other.cloudflareaccess.com" }),
        ("scoped metadata names another resource, app metadata unreachable (MA:210)", {
            $0.scoped = true; $0.scopedResource = "https://other.example/api/computers"; $0.appMetadataDown = true
        }),
        ("scoped metadata names another issuer, app metadata unreachable", {
            $0.scoped = true; $0.scopedIssuer = "https://other.cloudflareaccess.com"; $0.appMetadataDown = true
        }),
        ("protected address answers without sign-in", { $0.open = true })
    ]
    for (name, arrange) in refusals {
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
        report.expect(SavedFixture.now.exchanges - before <= 1, "\(name): exchanged more than once")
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
    report.expect(second.hasLogin(bench.profile.id) && second.warning?.contains("renewed sign-in") == true,
                  "unsaved rotation: no rotation warning or login lost")
    if case .success(let hub?) = restored {
        let renewal = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:2"); return nil }
        report.expect(renewal.failed && SavedFixture.now.exchanges == 1, "unsaved rotation exchanged again (NL:511)")
    }
    bench.vault.failSave = false
    second.retryStorage()
    report.expect(second.warning == nil && bench.vault.records != saved, "retryStorage did not save the rotated token")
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
    report.expect(flaky.warning == nil && flaky.hasLogin(bench.profile.id), "committed save stayed pending (NL:618)")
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
    report.expect(session.warning != nil && bench.vault.records == saved, "failed replacement save changed the record")
    let blocked = await attempt { _ = try await replacement.eventRequest(replacing: "Bearer oauth:2"); return nil }
    report.expect(blocked.failed && SavedFixture.now.exchanges == 0, "unsaved replacement rotated (NL:511)")
    // NL:167: until its first save, a new sign-in keeps the stronger warning, however often the save fails.
    for _ in 0..<2 {
        report.expect(session.warning?.contains("previous login may reopen") == true,
                      "unsaved replacement lost its warning after a failed retry (NL:167)")
        session.retryStorage()
    }
    bench.vault.failSave = false
    session.retryStorage()
    let renewed = await attempt { _ = try await replacement.eventRequest(replacing: "Bearer oauth:2"); return nil }
    report.expect(session.warning == nil && !renewed.failed && SavedFixture.now.exchanges == 1,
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
    report.expect(SavedFixture.now.registrations == 2 && expiring.warning != nil && bench.vault.records == saved,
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
    // Hub:230: a late challenge of a superseded bearer is a route error; it cannot refuse a newer renewal.
    SavedFixture.reset()
    var bench = try Bench()
    var logins = bench.launch()
    var hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.refused = ["oauth:1"]; $0.holdBearer = "oauth:2" }
    let pending = hub
    let roster = Task { _ = try await pending.computers() }
    for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
    let events = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:2"); return nil }
    report.expect(!events.failed, "Hub:230: event renewal failed")
    let release = SavedFixture.state.withLock { state in
        state.refused = ["oauth:1", "oauth:2"]
        defer { state.held = nil }
        return state.held
    }
    release?()
    let late = await attempt { try await roster.value; return nil }
    report.expect(late.superseded && logins.hasLogin(bench.profile.id), "Hub:230: superseded bearer refused the newer login")
    SavedFixture.state.withLock { $0.refused = [] }
    // The roster and the event path renewed once each; the next read needs no further exchange.
    let renewals = SavedFixture.now.exchanges
    let decides = await attempt { _ = try await hub.computers(); return nil }
    report.expect(!decides.failed && renewals == 2 && SavedFixture.now.exchanges == renewals,
                  "Hub:230: the next read did not decide with the newer bearer")
    bench.close()
    let newer = await attempt { try await bench.reopen(bench.launch()) }
    report.expect(newer.connected, "Hub:230: newer login lost")
    bench.close()

    // Hub:217: a bearer renewed before the roster call and then challenged is refused, not renewed again.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    hub = try await bench.signIn(logins)
    _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    SavedFixture.state.withLock { $0.refused = ["oauth:2"] }
    let challenged = await attempt { _ = try await hub.computers(); return nil }
    report.expect(challenged.failed && SavedFixture.now.exchanges == 1, "Hub:217: fresh bearer started a second exchange")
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
    report.expect(page.superseded && logins.hasLogin(bench.profile.id), "Hub:241: an HTML roster was not a route error")
    SavedFixture.state.withLock { $0.html = []; $0.refused = ["oauth:2"] }
    let exchanged = SavedFixture.now.exchanges
    let paged = await attempt { _ = try await bench.hubs.last?.snapshot(); return nil }
    report.expect(paged.failed && exchanged == 1 && SavedFixture.now.exchanges == exchanged,
                  "Hub:241: an HTML roster accepted the fresh bearer, so its challenge renewed")
    report.expect(!logins.hasLogin(bench.profile.id) && bench.vault.records.count == 1, "Hub:241: not refused or deleted")
    bench.close()

    // Hub:331: a late bare roster 401 for bearer A after B took over is a route error; the login stays usable.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.holdBearer = "oauth:1" }
    let bareHub = hub
    let bareRoster = Task { _ = try await bareHub.computers() }
    for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
    _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    let bareRelease = SavedFixture.state.withLock { state in
        state.bare = ["oauth:1"]
        defer { state.held = nil }
        return state.held
    }
    bareRelease?()
    let bareLate = await attempt { try await bareRoster.value; return nil }
    report.expect(bareLate.superseded && logins.hasLogin(bench.profile.id), "Hub:331: superseded bare 401 refused the newer login")
    let usable = await attempt { _ = try await hub.computers(); return nil }
    report.expect(!usable.failed && SavedFixture.now.exchanges == 1, "Hub:331: login not usable after a superseded 401")
    bench.close()

    // Hub:240: a late roster 200 for bearer A after B took over leaves B accepted: B's own first challenge renews.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.holdBearer = "oauth:1" }
    let oldHub = hub
    let oldRoster = Task { _ = try await oldHub.computers() }
    for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
    _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    let accepted = await attempt { _ = try await hub.computers(); return nil }
    report.expect(!accepted.failed, "Hub:240: roster refused the renewed bearer")
    let oldRelease = SavedFixture.state.withLock { state in
        defer { state.held = nil }
        return state.held
    }
    oldRelease?()
    let oldLate = await attempt { try await oldRoster.value; return nil }
    report.expect(oldLate.superseded, "Hub:240: a late 200 for an older bearer supplied roster data")
    SavedFixture.state.withLock { $0.refused = ["oauth:2"] }
    let renewedAgain = await attempt { _ = try await hub.computers(); return nil }
    report.expect(!renewedAgain.failed && logins.hasLogin(bench.profile.id) && SavedFixture.now.exchanges == 2,
                  "Hub:240: a late older 200 turned the accepted bearer's challenge into a refusal")
    bench.close()

    // Hub:242: a late roster redirect for bearer A after B took over is a route error; it does not close the hub.
    SavedFixture.reset()
    bench = try Bench()
    logins = bench.launch()
    hub = try await bench.signIn(logins)
    SavedFixture.state.withLock { $0.holdBearer = "oauth:1" }
    let redirectHub = hub
    let redirectRoster = Task { _ = try await redirectHub.computers() }
    for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
    _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
    let redirectRelease = SavedFixture.state.withLock { state in
        state.redirected = ["oauth:1"]
        defer { state.held = nil }
        return state.held
    }
    redirectRelease?()
    let redirectLate = await attempt { try await redirectRoster.value; return nil }
    report.expect(redirectLate.superseded && logins.hasLogin(bench.profile.id),
                  "Hub:242: a late redirect for an older bearer refused the login")
    let open = await attempt { _ = try await hub.computers(); return nil }
    report.expect(!open.failed && SavedFixture.now.exchanges == 1, "Hub:242: a late redirect for an older bearer closed the hub")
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
    report.expect(logins.warning?.contains("previous login may reopen") == true, "NL:169: unsaved sign-in not warned")
    bench.profile = first
    let rotated = await attempt { try await bench.reopen(logins) }
    report.expect(rotated.connected && logins.warning?.contains("previous login may reopen") == true,
                  "NL:169: another profile's unsaved rotation overwrote the unsaved sign-in's warning")
    bench.vault.failSave = false
    logins.retryStorage()
    report.expect(logins.warning == nil && bench.vault.records.count == 2, "NL:169: warning stayed after both were saved")
    bench.close()

    // Hub:191: only the roster speaks for or against a login. Another request's answer stands whatever bearer
    // it carried; a denial for a superseded bearer fails only that request and leaves the hub open.
    struct Accepted: Decodable, Sendable {}
    func lateAnswer(_ path: String, denied: Bool = false, _ call: @escaping @MainActor @Sendable (Hub) async throws -> Void)
        async throws -> (late: Result<Hub?, Error>, next: Result<Hub?, Error>, kept: Bool) {
        SavedFixture.reset()
        let bench = try Bench()
        let logins = bench.launch()
        let hub = try await bench.signIn(logins)
        SavedFixture.state.withLock { $0.holdPath = path; $0.holdBearer = "oauth:1"; if denied { $0.denied = ["oauth:1"] } }
        let pending = Task { try await call(hub) }
        for _ in 0..<300 where SavedFixture.state.withLock({ $0.held == nil }) { try await Task.sleep(for: .milliseconds(10)) }
        _ = await attempt { _ = try await hub.eventRequest(replacing: "Bearer oauth:1"); return nil }
        let answer = SavedFixture.state.withLock { state in
            defer { state.held = nil }
            return state.held
        }
        answer?()
        let late = await attempt { try await pending.value; return nil }
        let next = await attempt { _ = try await hub.computers(); return nil }
        let kept = logins.hasLogin(bench.profile.id)
        bench.close()
        return (late, next, kept)
    }
    let setting = try await lateAnswer("/api/settings") { hub in
        let _: Accepted = try await hub.request("settings", body: Data(#"{"changes":{}}"#.utf8), method: "PATCH")
    }
    report.expect(!setting.late.failed && !setting.next.failed && setting.kept,
                  "Hub:191: a settings save answered after a renewal was not reported saved")
    let upload = try await lateAnswer("/api/manager/files/draft") { hub in
        let _: Hub.NoContent = try await hub.request("manager/files/draft", method: "DELETE")
    }
    report.expect(!upload.late.failed && !upload.next.failed && upload.kept,
                  "Hub:191: an upload deletion answered after a renewal was not reported deleted")
    let message = try await lateAnswer("/api/sessions/one/messages", denied: true) { hub in
        let _: Accepted = try await hub.request("sessions/one/messages", body: Data(#"{"content":"synthetic"}"#.utf8))
    }
    let turnedAway = if case .failure(let error) = message.late { error as? HubError == .response(401) } else { false }
    report.expect(turnedAway && !message.next.failed && message.kept,
                  "Hub:191: a message denied for a superseded bearer was not refused alone with the hub kept open")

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
    report.expect(logins.warning != nil && !logins.hasLogin(bench.profile.id), "failed Disconnect: no warning or still used")
    let requests = SavedFixture.now.requests
    let kept = await attempt { try await bench.reopen(logins) }
    report.expect(!kept.connected && SavedFixture.now.requests == requests, "failed Disconnect: restored in the same run")
    bench.vault.failRemove = false
    _ = logins.forget(bench.profile.id)
    report.expect(bench.vault.records.isEmpty && logins.warning == nil, "Disconnect did not delete the saved login")
    let gone = try await bench.reopen(bench.launch())
    report.expect(gone == nil, "disconnected login restored")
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
    report.expect(first.warning != nil && bench.vault.records == saved, "NL:827: failed account switch changed the record")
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
        let issued = expires ? Date(timeIntervalSinceNow: -3598.5) : Date.now
        let pairing = TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding, now: issued)
        _ = try await bench.signIn(bench.launch(), grant: TunnelGrant(tunnel, data: tunnelSecret, pairing: pairing), policy: .phone)
        bench.close()
        report.expect(bench.vault.records.count == 1, "\(name): not saved")
        if expires { try await Task.sleep(for: .seconds(2)) }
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
    let closing = TunnelGrant.PhoneAuthorization(data: tunnelSecret, binding: binding, now: Date(timeIntervalSinceNow: -3596))
    _ = try await bench.signIn(bench.launch(), grant: TunnelGrant(tunnel, data: tunnelSecret, pairing: closing), policy: .phone)
    bench.close()
    let running = bench.launch()
    let live = try await bench.reopen(running, policy: .phone, pairing: { _, _ in binding })
    try await Task.sleep(for: .seconds(5))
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
}

@MainActor func savedLoginChecks() async {
    let report = Report()
    let groups: [(String, @MainActor (Report) async throws -> Void)] = [
        ("records", recordChecks), ("refusals", refusalChecks), ("retries", retryChecks),
        ("rotation", rotationChecks), ("orderings", orderingChecks), ("disconnect", disconnectChecks),
        ("direct", directChecks), ("tunnel", tunnelChecks)
    ]
    for (name, group) in groups {
        do { try await group(report) } catch { report.expect(false, "\(name) threw \(error)") }
    }
    guard report.failures.isEmpty else {
        print("FAIL \(report.failures.count) saved-login checks")
        exit(1)
    }
    print("PASS saved logins: one record, never deleted by the app, rotate-save-go, refusal for this run, retry on network failure")
}
