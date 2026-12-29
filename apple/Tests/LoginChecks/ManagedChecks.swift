import AgenticKit
import CryptoKit
import Foundation
#if os(macOS)
import HubWeb
import LoginKit
#endif
import PhoneUI
import Synchronization

private let hubURL = "https://hub.example"
private let team = "https://fixture.cloudflareaccess.com"
private let callback = "io.github.lhcavalcanti.agenticremote:/oauth/callback"

private final class AccessFixture: URLProtocol, @unchecked Sendable {
    struct Run {
        var scenario = ""
        var denyHTTP = false
        var httpFirst = 0
        var challenge = ""
        var rosterAttempts = 0
        var redirectPath: String?
        var metadata = 0
        var registrations = 0, grants = 0, refreshes = 0, writes = 0
        var accessLists = 0, tunnelLists = 0
        var holdRead = false
        /// Hold the first-bearer roster challenges until two arrive, and the refresh-token exchange's reply.
        var holdRefresh = false
        var challenged = [@Sendable () -> Void]()
        var held: (@Sendable () -> Void)?
        var effects = [String]()
        /// A cold launch keeps the token the previous process rotated.
        var relaunch = false
    }
    static let run = Mutex(Run())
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
        precondition(n > 0 && n < buffer.count)
        return Data(buffer.prefix(n))
    }

    override func startLoading() {
        let url = request.url!
        let scenario = Self.run.withLock { $0.scenario }
        let auth = request.value(forHTTPHeaderField: "Authorization")
        precondition(request.value(forHTTPHeaderField: "Cookie") == nil)
        @Sendable func reply(_ json: String, _ status: Int = 200, _ headers: [String: String] = [:]) {
            let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: nil,
                headerFields: headers.merging(["Content-Type": "application/json"]) { current, _ in current })!
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: Data(json.utf8))
            client?.urlProtocolDidFinishLoading(self)
        }
        if url.path.hasPrefix("/api/") {
            let tunnel = url.host == "test-work-4317.usw2.devtunnels.ms"
            let redirect = Self.run.withLock { $0.redirectPath }
            if let path = redirect {
                precondition(request.httpMethod == "GET" && url.query?.contains("opened=1") != true)
                if scenario != "protected-redirect" {
                    precondition(url.absoluteString.hasPrefix(hubURL + "/api/") && auth == nil)
                    precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == nil)
                }
                if scenario == "concurrent", url.path == "/api/sessions" {
                    Self.run.withLock { $0.held = { reply("", 302, ["Location": "/cdn-cgi/access/login/hub.example"]) } }
                    return
                }
                if url.query == nil { Self.run.withLock { $0.effects.append(url.path) } }
                if url.path == path {
                    if scenario == "html" { return reply("", 200, ["Content-Type": "text/html"]) }
                    let location = scenario == "access-team" ? team + "/login" : "/cdn-cgi/access/login/hub.example"
                    return reply("", 302, ["Location": location])
                }
            }
            if scenario == "profiles" {
                precondition(request.httpMethod == "GET" && url.query?.contains("opened=1") != true)
                if url.path == "/api/sessions" {
                    Self.run.withLock {
                        if tunnel { $0.tunnelLists += 1 } else { $0.accessLists += 1 }
                    }
                }
            }
            if scenario == "tunnel" || (scenario == "profiles" && tunnel) ||
                (scenario == "protected-redirect" && tunnel) {
                precondition(tunnel && auth == nil)
                precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
            } else if scenario.hasPrefix("direct") || url.host == "work.example" || (auth == nil && redirect != nil) {
                precondition(auth == nil && request.httpMethod == "GET" && url.query?.contains("opened=1") != true)
            } else if auth == nil {
                precondition(url.path == "/api/computers")
                let attempt = Self.run.withLock { $0.rosterAttempts += 1; return $0.rosterAttempts }
                if scenario == "timeout" && attempt == 1 || scenario == "unreachable" {
                    client?.urlProtocol(self, didFailWithError: URLError(.timedOut))
                    return
                }
                if scenario == "unconfigured" { return reply("", 401, ["Content-Type": "text/html"]) }
                if scenario == "html" { return reply("", 200, ["Content-Type": "text/html"]) }
                let host = scenario == "foreign" ? "https://other.example" : hubURL
                let path = scenario == "standard" ? "oauth-protected-resource" : "cloudflare-access-protected-resource/api/computers"
                return reply("", 401, ["WWW-Authenticate": "Bearer realm=\"Access\", resource_metadata=\"\(host)/.well-known/\(path)\""])
            } else {
                precondition(["Bearer oauth:first", "Bearer oauth:next", "Bearer oauth:restored"].contains(auth!))
                if auth == "Bearer oauth:first", Self.run.withLock({ run in
                    run.httpFirst += 1
                    return run.denyHTTP
                }) {
                    return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""])
                }
                if scenario.hasPrefix("read-") {
                    let receipt = url.query?.contains("opened=1") == true
                    let position = request.httpMethod == "PUT" && url.path == "/api/last-opened-session"
                    let detail = url.path == "/api/computers/forge/sessions/one"
                    if request.httpMethod == "PUT" || receipt {
                        Self.run.withLock { $0.effects.append(receipt ? "opened" : position ? "position" : "clear") }
                    }
                    if scenario == "read-clear" && url.path == "/api/session-order" {
                        return reply(#"{"sessionOrder":{"revision":1,"order":{},"unread":["forge:one"]}}"#)
                    }
                    if url.path == "/api/session-order/forge/one" {
                        return reply(#"{"sessionOrder":{"revision":2,"order":{},"unread":[]}}"#)
                    }
                    if position || detail {
                        let json = position ? #"{"lastOpened":{"computerId":"forge","sessionId":"one"}}"# :
                            #"{"session":{"id":"one","title":"North loop","cwd":"/fixture","provider":"copilot","computerId":"forge","computerName":"Forge","status":"idle","updatedAt":"2026-12-17T18:31:00Z","messages":[]}}"#
                        let hold = Self.run.withLock { run in
                            guard run.holdRead, (scenario == "read-opened") == position else { return false }
                            run.holdRead = false
                            run.held = { reply(json) }
                            return true
                        }
                        if hold { return }
                        return reply(json)
                    }
                }
                if request.httpMethod != "GET" || url.query?.contains("opened=1") == true {
                    Self.run.withLock { $0.writes += 1 }
                    return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""])
                }
                if scenario == "refused" || (["rotate", "transient", "not-sent"].contains(scenario) && auth == "Bearer oauth:first") ||
                    (scenario == "restore-events" && auth == "Bearer oauth:next") {
                    let challenge: @Sendable () -> Void = { reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""]) }
                    let pair: [@Sendable () -> Void]? = Self.run.withLock { run in
                        guard run.holdRefresh, scenario == "rotate", url.path == "/api/computers" else { return nil }
                        run.challenged.append(challenge)
                        guard run.challenged.count == 2 else { return [] }
                        defer { run.challenged = [] }
                        return run.challenged
                    }
                    guard let pair else { return challenge() }
                    pair.forEach { $0() }
                    return
                }
                if scenario != "tunnel" {
                    precondition(url.absoluteString.hasPrefix(hubURL + "/api/"))
                    precondition(request.value(forHTTPHeaderField: "Origin") == hubURL)
                    precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == nil)
                }
            }
            if scenario == "late" && url.path == "/api/sessions" {
                return reply(#"{"sessions":[],"answeredComputerIds":[],"pairingGenerations":{"forge":"g"}}"#)
            }
            if scenario == "recovered" && url.path == "/api/session-order" {
                return reply(#"{"sessionOrder":{"revision":2,"order":{},"unread":["forge:one"]}}"#)
            }
            switch url.path {
            case "/api/computers": reply(#"{"computers":[{"id":"forge","name":"Forge","isLocal":true,"online":true,"lifecycleGeneration":"g","providers":[]}]}"#)
            case "/api/sessions": reply(#"{"sessions":[{"id":"one","title":"North loop","cwd":"/fixture","provider":"copilot","computerId":"forge","computerName":"Forge","status":"idle","updatedAt":"2026-12-17T18:31:00Z","messages":[]}],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#)
            case "/api/computers/forge/sessions/one/knowledge-root": reply("{}", 404)
            case "/api/session-order": reply(#"{"sessionOrder":{"revision":1,"order":{}}}"#)
            case "/api/settings": reply(#"{"settings":{"profileId":"fixture","revision":1,"values":{}}}"#)
            case "/api/session-categories": reply(#"{"sessionCategories":{"revision":1,"categories":[]}}"#)
            case "/api/last-opened-session": reply(#"{"lastOpened":null}"#)
            case "/api/manager": reply(#"{"available":true,"status":"idle","messages":[],"queued":0,"managedSessions":[]}"#)
            case "/api/computers/forge/sessions/one": reply(#"{"session":{"id":"one","title":"North loop","cwd":"/fixture","provider":"copilot","computerId":"forge","computerName":"Forge","status":"idle","updatedAt":"2026-12-17T18:31:00Z","messages":[]}}"#)
            default: preconditionFailure("unexpected native request")
            }
            return
        }
        precondition(auth == nil && request.value(forHTTPHeaderField: "Origin") == nil)
        switch url.absoluteString {
        case hubURL + "/.well-known/cloudflare-access-protected-resource/api/computers":
            let path = scenario == "path" ? "/api/sessions" : "/api/computers"
            let issuer = scenario == "mismatch" ? "https://other.cloudflareaccess.com" : team
            let methods = switch scenario {
            case "missing-methods": ""
            case "wrong-method": #""authentication_methods":[{"name":"cloudflared","description":"oauth","documentation":"https://docs.example/oauth"}],"#
            case "string-method": #""authentication_methods":["oauth"],"#
            case "malformed-method": #""authentication_methods":[{"name":"oauth"},{"name":false}],"#
            case "missing-name": #""authentication_methods":[{"description":"oauth"}],"#
            default:
                #"""
                "authentication_methods":[
                  {"name":"cloudflared","description":"Cloudflare CLI","documentation":"https://docs.example/cli"},
                  {"name":"oauth","description":"Managed OAuth","documentation":"https://docs.example/oauth"}
                ],
                """#
            }
            reply(#"""
                {
                  "resource":"\#(hubURL + path)",
                  "authorization_servers":["\#(issuer)"],
                  "team_domain":"fixture.cloudflareaccess.com",
                  \#(methods)
                  "protected":true
                }
                """#)
        case hubURL + "/.well-known/oauth-protected-resource":
            if scenario == "unconfigured" {
                return reply("", 302, ["Location": team + "/cdn-cgi/access/login/hub.example"])
            }
            let issuer = scenario == "issuer" ? team + ".example" : team
            let resource = scenario == "resource" ? "https://other.example" : hubURL
            reply(#"{"resource":"\#(resource)","authorization_servers":["\#(issuer)"]}"#)
        case team + "/.well-known/oauth-authorization-server":
            precondition(request.httpMethod == "GET" && request.httpBody == nil && request.httpBodyStream == nil)
            Self.run.withLock { $0.metadata += 1 }
            if scenario == "offline" {
                client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
                return
            }
            if scenario == "metadata-portal" { return reply("offline", 200, ["Content-Type": "text/html"]) }
            if scenario == "metadata-busy" { return reply("", 503) }
            let token = scenario == "endpoint" ? "https://other.example" : team
            let metadata = #"{"issuer":"\#(team)","authorization_endpoint":"\#(team)/cdn-cgi/access/oauth/authorization","registration_endpoint":"\#(team)/cdn-cgi/access/oauth/registration","token_endpoint":"\#(token)/cdn-cgi/access/oauth/token","response_types_supported":["code"],"grant_types_supported":["authorization_code","refresh_token"],"code_challenge_methods_supported":["S256"],"token_endpoint_auth_methods_supported":["none"]}"#
            if scenario == "held-metadata" || scenario == "held-outage" {
                Self.run.withLock { $0.held = { scenario == "held-outage" ? reply("", 503) : reply(metadata) } }
                return
            }
            reply(metadata)
        case team + "/cdn-cgi/access/oauth/registration":
            let json = try! JSONSerialization.jsonObject(with: body) as! [String: Any]
            precondition(json["redirect_uris"] as? [String] == [callback] && json["token_endpoint_auth_method"] as? String == "none")
            Self.run.withLock { $0.registrations += 1 }
            reply(#"{"client_id":"public","redirect_uris":["\#(callback)"],"token_endpoint_auth_method":"none"}"#, 201)
        case team + "/cdn-cgi/access/oauth/token":
            let form = URLComponents(string: "?" + String(decoding: body, as: UTF8.self))!.queryItems!
            let fields = Dictionary(uniqueKeysWithValues: form.map { ($0.name, $0.value!) })
            precondition(fields["client_id"] == "public" && fields["client_secret"] == nil && fields["resource"] == hubURL)
            if fields["grant_type"] == "refresh_token" {
                let rotatedRead = scenario.hasPrefix("read-") &&
                    Self.run.withLock({ $0.refreshes == 1 })
                let rotated = scenario == "restore-events" || rotatedRead
                let relaunched = Self.run.withLock { $0.relaunch } && fields["refresh_token"] == "renew2"
                precondition(relaunched || fields["refresh_token"] == (rotated ? "renew2" : "renew+1"),
                             "refresh credential did not belong to the expected registration")
                Self.run.withLock { $0.refreshes += 1 }
                if scenario == "offline" || scenario == "post-offline" {
                    client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
                    return
                }
                if scenario == "revoked" { return reply(#"{"error":"invalid_grant"}"#, 400) }
                if scenario == "not-sent" {
                    client?.urlProtocol(self, didFailWithError: URLError(.cannotConnectToHost))
                    return
                }
                if scenario == "rate-limited" { return reply("", 429) }
                if scenario == "unknown-400" { return reply(#"{"error":"unknown"}"#, 400) }
                if scenario == "portal" { return reply("offline", 200, ["Content-Type": "text/html"]) }
                if scenario.hasPrefix("read-") {
                    if fields["refresh_token"] == "renew+1" {
                        // Force the next API call to wait for renewal at dispatch.
                        return reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":10,"refresh_token":"renew2"}"#)
                    }
                    precondition(fields["refresh_token"] == "renew2")
                    Self.run.withLock { run in
                        run.held = { reply(#"{"access_token":"oauth:restored","token_type":"Bearer","expires_in":900}"#) }
                    }
                    return
                }
                if scenario == "restore-events" {
                    return reply(#"{"access_token":"oauth:restored","token_type":"Bearer","expires_in":900}"#)
                }
                if scenario == "transient" { return reply("", 503) }
                let holding = Self.run.withLock { run in
                    defer { run.holdRefresh = false }
                    return run.holdRefresh
                }
                if holding {
                    Self.run.withLock { run in
                        run.held = { reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":900,"refresh_token":"renew2"}"#) }
                    }
                    return
                }
                return reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":900,"refresh_token":"renew2"}"#)
            }
            precondition(fields["grant_type"] == "authorization_code" && fields["redirect_uri"] == callback && fields["code"] == "safe+code")
            let hash = Data(SHA256.hash(data: Data(fields["code_verifier"]!.utf8))).base64EncodedString()
                .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
            Self.run.withLock { run in
                precondition(run.challenge == hash)
                run.grants += 1
            }
            let lifetime = scenario == "expiry" ? 1 : 900
            if scenario == "no-refresh" {
                return reply(#"{"access_token":"oauth:first","token_type":"bearer","expires_in":900}"#)
            }
            reply(#"{"access_token":"oauth:first","token_type":"bearer","expires_in":\#(lifetime),"refresh_token":"renew+1"}"#)
        default: preconditionFailure("unexpected destination")
        }
    }
}

@MainActor private func approve(_ attempt: ManagedAuthorization) throws -> URL {
    let url = attempt.url
    precondition(url.absoluteString.hasPrefix(team + "/cdn-cgi/access/oauth/authorization?"))
    let items = URLComponents(url: url, resolvingAgainstBaseURL: false)!.queryItems!
    let values = Dictionary(uniqueKeysWithValues: items.map { ($0.name, $0.value!) })
    precondition(values["resource"] == hubURL && values["redirect_uri"] == callback && values["client_id"] == "public")
    precondition(values["response_type"] == "code" && values["code_challenge_method"] == "S256")
    let state = values["state"]!
    precondition(state.count >= 32 && state != values["code_challenge"] && values["code_verifier"] == nil)
    let scenario = AccessFixture.run.withLock { run in
        run.challenge = values["code_challenge"]!
        return run.scenario
    }
    if scenario == "cancel" { throw CancellationError() }
    let base = scenario == "callback" ? callback + "/" : callback
    let extra = scenario == "duplicate" ? "&state=\(state)" : scenario == "denied" ? "&error=access_denied" : ""
    return URL(string: "\(base)?code=safe%2Bcode&state=\(scenario == "stale" ? "old" : state)\(extra)")!
}

/// One step of a real relaunch: a separate process with the device vault. See Tests/relaunch.sh.
/// Sequence: login, restore, refused, retry, logout, idle, clean.
@MainActor func coldLaunch(_ step: String) async throws {
    guard let id = Bundle.main.bundleIdentifier, id.hasPrefix("local.synthetic.relaunch.") else {
        throw ProfileError.unavailable
    }
    let store = UserDefaults.standard
    let logins = NativeLogins(defaults: store)
    let phone = PhoneModel(store: store, transport: AccessFixture.self, logins: logins)
    phone.space.inspector = .none
    if step.hasPrefix("phone-settings-") {
        if let outcome = await settingsTransition(step, phone: phone) { print("FAIL \(outcome)"); throw HubError.stale }
        print("PASS \(step)")
        return
    }
    let mac = step.hasPrefix("mac-")
    let mode = String(step.drop { $0 != "-" }.dropFirst())
    AccessFixture.run.withLock { $0 = .init(scenario: mode == "refused" ? "revoked" : "", relaunch: true) }
    let profile = try Profiles.load(from: store).active
    if mode == "clean" {
        precondition(logins.forget(profile.id) && !logins.saved(profile.id))
        store.removePersistentDomain(forName: id)
        print("PASS \(step)")
        return
    }
    var space = phone.space
    var issue: () -> String? = { phone.issue }
    var disconnect = { phone.disconnect() }
    phone.managedBrowser = mode == "login" ? approve : { _ in preconditionFailure("browser on relaunch") }
    #if os(macOS)
    let session = ProfileSession(defaults: store, transport: AccessFixture.self, logins: logins)
    session.space.inspector = .none
    session.managedBrowser = phone.managedBrowser
    if mac {
        if mode == "login" {
            var item = session.active
            item.origin = try Origin(hubURL)
            try session.apply(.save(item, connect: true), from: session.ticket)
        } else if mode != "logout" {
            await session.restore()
        }
        space = session.space
        issue = { session.restoreError }
        disconnect = { _ = try? session.apply(.disconnect, from: session.ticket) }
    }
    #endif
    if !mac && mode == "login" {
        phone.connect(hubURL)
        await phone.refreshConnection()
    } else if !mac && mode != "logout" {
        await phone.restore()
        if mode != "refused" { await phone.refreshConnection() }
    }
    for _ in 0..<300 where space.origin != nil && (!space.ready || space.refreshing) {
        try await Task.sleep(for: .milliseconds(10))
    }
    if mode == "logout" { disconnect() }
    let current = try Profiles.load(from: store).active
    let run = AccessFixture.run.withLock { $0 }
    let evidence = "\(step): saved=\(logins.saved(current.id)) refused=\(logins.needsSignIn(current.id)) ready=\(space.ready) browser=\(run.grants) refresh=\(run.refreshes) challenge=\(run.rosterAttempts)"
    FileHandle.standardOutput.write(Data((evidence + "\n").utf8))
    let connected = space.ready && space.data.sessions.map(\.title) == ["North loop"] && logins.hasLogin(current.id)
    let passed = switch mode {
    case "login": connected && run.grants == 1 && run.refreshes == 0 && logins.warning(current.id) == nil
    // Rule 5: a refusal in the previous run does not stop this one from trying once more.
    case "restore", "retry": connected && run.grants == 0 && run.refreshes == 1 && run.metadata == 1
    // Rules 2 and 4: "Sign in again" for this run, and the saved login stays on disk.
    case "refused":
        !space.ready && logins.needsSignIn(current.id) && logins.saved(current.id) && run.grants == 0 &&
            run.refreshes == 1 && issue()?.hasPrefix("Sign in again") == true
    case "logout": !logins.saved(current.id) && logins.warning(current.id) == nil
    case "idle": !space.ready && space.origin == nil && run.rosterAttempts == 0 && run.refreshes == 0
    default: preconditionFailure("unknown relaunch step")
    }
    guard passed, run.writes == 0 else {
        print("FAIL \(step)")
        throw HubError.stale
    }
    print("PASS \(step)")
}

#if os(iOS) && targetEnvironment(simulator)
import SwiftUI
@main struct SimulatorRelaunch: App {
    var body: some Scene {
        WindowGroup {
            Text("Synthetic relaunch check").task {
                let step = CommandLine.arguments[1]
                let result: String
                do {
                    try await coldLaunch(step)
                    result = "PASS \(step)"
                } catch {
                    result = "FAIL \(step)"
                }
                try! Data(result.utf8).write(to: URL.documentsDirectory.appending(path: "result"), options: .atomic)
            }
        }
    }
}
#endif
private struct CheckFailure: Error, CustomStringConvertible {
    let description: String
    init(_ description: String) { self.description = description }
}

@MainActor private final class FixtureVault: LoginVault {
    var records = [UUID: Data]()
    var changes = [String]()
    func load(_ id: UUID) throws -> Data? { records[id] }
    func save(_ data: Data, id: UUID, paired: Bool) throws {
        records[id] = data
        changes.append("saved")
    }
    func remove(_ id: UUID) throws {
        records[id] = nil
        changes.append("removed")
    }
}

@MainActor private func settingsTransition(_ step: String, phone: PhoneModel) async -> String? {
    AccessFixture.run.withLock { $0 = .init(scenario: "direct") }
    let work = phone.profiles.items[0].id
    let personal = phone.profiles.items[1].id
    let key = Key(computer: "forge", session: "one")
    switch step {
    case "phone-settings-seed":
        phone.connect("https://work.example")
        await phone.refreshConnection()
        guard phone.space.ready else { return "seed" }
        phone.show(key)
        phone.pick(personal)
        phone.connect("https://personal.example")
        await phone.refreshConnection()
        guard phone.space.ready, phone.sessionsLoaded(first: true, inSettings: true) else { return "explicit Connect" }
    case "phone-settings-pick", "phone-settings-late":
        await phone.restore()
        await phone.refreshConnection()
        guard phone.space.ready, phone.profiles.active.id == personal else { return "initial profile" }
        phone.chooseTab(changing: true)
        phone.pick(work)
        await phone.restore()
        if step == "phone-settings-late" { AccessFixture.run.withLock { $0.scenario = "late" } }
        await phone.refreshConnection()
        let switched = phone.sessionsLoaded(first: true, inSettings: true)
        AccessFixture.run.withLock { $0.scenario = "recovered" }
        await phone.space.refresh(automatic: true)
        guard phone.space.ready, phone.profiles.active.id == work, !switched, phone.path.isEmpty,
              phone.space.data.unread.contains("forge:one") else {
            return "\(step) switched=\(switched) selected=\(!phone.path.isEmpty)"
        }
    case "phone-settings-startup":
        await phone.restore()
        await phone.refreshConnection()
        guard phone.space.ready, phone.profiles.active.id == work,
              phone.space.selection?.key == key else { return "normal startup lost focus" }
        phone.disconnect()
        phone.pick(personal)
        phone.disconnect()
        phone.pick(work)
    default: preconditionFailure("unknown settings lifecycle")
    }
    return AccessFixture.run.withLock { $0.writes == 0 && $0.grants == 0 ? nil : "automatic side effect" }
}

@MainActor private func offlineRenewalChecks() async throws -> [String] {
    let suite = "local.synthetic.offline.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    var failures = [String]()
    var item = Profiles().active
    let origin = try Origin(hubURL)
    item.origin = origin
    for scenario in ["offline", "metadata-portal", "metadata-busy", "endpoint", "post-offline", "held-metadata"] {
        let vault = FixtureVault()
        let logins = NativeLogins(defaults: defaults, vault: vault)
        let hub = Hub(origin, policy: .phone, transport: AccessFixture.self)
        defer { hub.close(); logins.forget(item.id) }
        logins.remember(hub, profile: item)
        AccessFixture.run.withLock { $0 = .init() }
        hub.enableLogin(current: { true }, open: approve)
        _ = try await hub.snapshot()
        let saved = vault.records
        vault.changes = []
        AccessFixture.run.withLock { $0.scenario = scenario }
        let renewal = Task { try await hub.eventRequest(replacing: "Bearer oauth:first") }
        if scenario == "held-metadata" {
            for _ in 0..<300 where AccessFixture.run.withLock({ $0.held == nil && $0.refreshes == 0 }) {
                try await Task.sleep(for: .milliseconds(5))
            }
            logins.forget(item.id)
            let release = AccessFixture.run.withLock { run in defer { run.held = nil }; return run.held }
            release?()
        }
        // A changed token endpoint is the issuer's own refusal; a lost reply is retried.
        let expected: HubError = scenario == "endpoint" ? .managedRefused : scenario == "held-metadata" ? .stale : .offline
        do { _ = try await renewal.value; failures.append("\(scenario) unexpectedly authorized events") }
        catch let error as HubError where error == expected {}
        catch { failures.append("\(scenario) incorrect error") }
        let calls = AccessFixture.run.withLock { $0 }
        if calls.metadata != 2 || calls.refreshes != (scenario == "post-offline" ? 1 : 0) ||
            calls.registrations != 1 || calls.grants != 1 || calls.writes != 0 {
            failures.append("\(scenario) metadata=\(calls.metadata) refreshes=\(calls.refreshes)")
        }
        if scenario == "held-metadata" {
            logins.retryStorage()
            if logins.hasLogin(item.id) || !vault.records.isEmpty { failures.append("\(scenario) revived login") }
            continue
        }
        if scenario == "endpoint" || scenario == "post-offline" {
            let kept = scenario == "post-offline"
            if vault.records != saved || !vault.changes.isEmpty || logins.hasLogin(item.id) != kept ||
                logins.needsSignIn(item.id) == kept {
                failures.append("\(scenario) changed the saved login or its refusal")
            }
            continue
        }
        guard vault.records == saved, vault.changes.isEmpty, logins.hasLogin(item.id) else {
            failures.append("\(scenario) changed secure storage")
            continue
        }
        let before = calls.httpFirst
        for _ in 0..<2 {
            do { _ = try await hub.snapshot(automatic: true) }
            catch { failures.append("\(scenario) stalled HTTP polling"); break }
        }
        if vault.records != saved || !vault.changes.isEmpty ||
            AccessFixture.run.withLock({ $0.metadata != 2 || $0.refreshes != 0 || $0.httpFirst <= before }) {
            failures.append("\(scenario) HTTP fallback did not retain its own grant")
        }
        AccessFixture.run.withLock { $0.scenario = "rotate" }
        let snapshot = try await hub.snapshot(automatic: true)
        let events = try await hub.eventRequest()
        guard snapshot.sessions.count == 1, events.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:next",
              AccessFixture.run.withLock({ $0.metadata == 3 && $0.refreshes == 1 && $0.grants == 1 && $0.writes == 0 })
        else { failures.append("\(scenario) failed silent recovery"); continue }
    }
    for policy in [Hub.Policy.desktop, .phone] {
        AccessFixture.run.withLock { $0 = .init() }
        let hub = Hub(origin, policy: policy, transport: AccessFixture.self)
        defer { hub.close() }
        hub.enableLogin(current: { true }, open: approve)
        _ = try await hub.snapshot()
        AccessFixture.run.withLock { $0.scenario = "held-outage" }
        let socket = Task { try await hub.eventRequest(replacing: "Bearer oauth:first") }
        for _ in 0..<300 where AccessFixture.run.withLock({ $0.held == nil }) {
            try await Task.sleep(for: .milliseconds(5))
        }
        guard let release = AccessFixture.run.withLock({ run in defer { run.held = nil }; return run.held }) else {
            throw CheckFailure("\(policy) held outage never reached metadata")
        }
        let before = AccessFixture.run.withLock { $0.httpFirst }
        let poll = Task { try await hub.snapshot(automatic: true) }
        for _ in 0..<200 where AccessFixture.run.withLock({ $0.httpFirst == before }) {
            try await Task.sleep(for: .milliseconds(5))
        }
        if AccessFixture.run.withLock({ $0.httpFirst == before }) {
            failures.append("\(policy) poll waited for socket metadata")
            release()
            _ = await socket.result
            _ = await poll.result
            continue
        }
        _ = try await poll.value
        let sent = AccessFixture.run.withLock { run in run.denyHTTP = true; return run.httpFirst }
        let roster = Task { try await hub.computers() }
        for _ in 0..<200 where AccessFixture.run.withLock({ $0.httpFirst == sent }) {
            try await Task.sleep(for: .milliseconds(5))
        }
        AccessFixture.run.withLock { $0.scenario = "metadata-busy" }
        release()
        do { _ = try await socket.value; failures.append("accepted refused socket") }
        catch HubError.offline, EventUpgradeError.unauthorized {}
        do { _ = try await roster.value; failures.append("accepted refused roster") }
        catch HubError.offline {}
        let denied = AccessFixture.run.withLock { run in run.denyHTTP = false; return run.httpFirst }
        do { _ = try await hub.snapshot(automatic: true); failures.append("cleared HTTP denial") }
        catch HubError.offline {}
        if denied != sent + 1 || AccessFixture.run.withLock({ $0.httpFirst != denied || $0.refreshes != 0 || $0.writes != 0 }) {
            failures.append("retried an HTTP-denied bearer")
        }
    }
    return failures
}

@MainActor private func eventRecoveryChecks() async throws -> [String] {
    var failures = [String]()
    let origin = try Origin(hubURL)
    for policy in [Hub.Policy.desktop, .phone] {
        for outcome in ["success", "refused", "post-offline", "revoked"] {
            AccessFixture.run.withLock { $0 = .init() }
            let hub = Hub(origin, policy: policy, transport: AccessFixture.self)
            hub.enableLogin(current: { true }, open: approve)
            let space = Workspace(sample: false)
            space.inspector = .none
            space.beginConnection(client: hub)
            defer { space.disconnect() }
            await space.refresh()
            let target = space.oracleTarget
            space.edit("Unsent during event outage", for: target)
            let label = "\(policy) \(outcome)"
            var upgrades = 0
            func observe(_ request: URLRequest) throws {
                upgrades += 1
                let bearer = request.value(forHTTPHeaderField: "Authorization")
                if upgrades == 1 {
                    precondition(bearer == "Bearer oauth:first")
                    throw EventUpgradeError.unauthorized
                }
                guard upgrades == 2, bearer == "Bearer oauth:next" else {
                    failures.append("\(label) repeated an upgrade or reused the rejected bearer")
                    throw HubError.stale
                }
                if outcome == "refused" { throw EventUpgradeError.unauthorized }
            }
            AccessFixture.run.withLock { $0.scenario = "metadata-busy" }
            if outcome == "success" {
                let start = ContinuousClock.now
                var recovered: ContinuousClock.Instant?
                let watcher = Task {
                    await space.followEvents { request in
                        try observe(request)
                        recovered = .now
                    }
                }
                let deadline = start + .seconds(12)
                while AccessFixture.run.withLock({ $0.metadata < 3 }) && .now < deadline {
                    try await Task.sleep(for: .milliseconds(10))
                }
                let retried = ContinuousClock.now
                await space.refresh(automatic: true)
                if start.duration(to: retried) < .seconds(2) || upgrades != 1 || !space.ready ||
                    space.draft(target) != "Unsent during event outage" ||
                    AccessFixture.run.withLock({ $0.metadata != 3 || $0.refreshes != 0 || $0.denyHTTP }) {
                    failures.append("\(label) incorrect first backoff")
                }
                AccessFixture.run.withLock { $0.scenario = "" }
                while recovered == nil && .now < deadline { try await Task.sleep(for: .milliseconds(10)) }
                watcher.cancel()
                await watcher.value
                let calls = AccessFixture.run.withLock { $0 }
                guard let recovered, start.duration(to: recovered) >= .seconds(6), upgrades == 2,
                      calls.metadata == 4, calls.refreshes == 1, calls.registrations == 1, calls.grants == 1,
                      calls.writes == 0, calls.effects.isEmpty, !calls.denyHTTP, space.ready else {
                    failures.append("\(label) live updates did not recover on backoff")
                    continue
                }
                print("PASS \(policy) live updates resumed after 2s/4s backoff without HTTP refusal")
                continue
            }
            for _ in 0..<2 {
                do { try await space.observeEvents(observe); failures.append("\(label) accepted refused upgrade") }
                catch HubError.offline {}
                catch { failures.append("\(label) stopped checking the issuer") }
                await space.refresh(automatic: true)
            }
            if upgrades != 1 || !space.ready || space.draft(target) != "Unsent during event outage" ||
                AccessFixture.run.withLock({ $0.metadata != 3 || $0.refreshes != 0 || $0.denyHTTP }) {
                failures.append("\(label) did not keep HTTP independent")
            }
            AccessFixture.run.withLock { $0.scenario = outcome == "refused" ? "" : outcome }
            do {
                try await space.observeEvents(observe)
                if outcome != "success" { failures.append("\(label) accepted failed renewal") }
            } catch EventUpgradeError.unauthorized where outcome == "refused" {
                do { try await space.observeEvents(observe); failures.append("\(label) retried second refusal") }
                catch EventUpgradeError.unauthorized {}
                await space.refresh(automatic: true)
            } catch HubError.managedRefused where outcome == "revoked" {
                do { _ = try await space.eventRequest(); failures.append("\(label) reused an invalid grant") }
                catch HubError.managedRefused {}
            } catch HubError.offline where outcome == "post-offline" {
                // A lost reply is not a refusal: the next backoff renews again.
            } catch { failures.append("\(label) did not resume from the socket path") }
            let calls = AccessFixture.run.withLock { $0 }
            if upgrades != (["success", "refused"].contains(outcome) ? 2 : 1) || calls.refreshes != 1 ||
                calls.metadata != 4 || calls.writes != 0 || calls.grants != 1 || calls.registrations != 1 ||
                !calls.effects.isEmpty || !space.ready {
                failures.append("\(label) upgrades=\(upgrades) checks=\(calls.metadata) refreshes=\(calls.refreshes)")
            }
        }
    }
    return failures
}

@MainActor private func directRestoreChecks() async throws -> [String] {
    let suite = "local.synthetic.direct.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    let origin = try Origin(hubURL)
    var profile = Profiles().active
    profile.origin = origin
    var failures = [String]()
    let required = ["/api/computers", "/api/sessions", "/api/session-order", "/api/settings", "/api/session-categories"]
    let optional = "/api/last-opened-session"
    let cases = required.flatMap { [("access-login", $0), ("access-team", $0)] } +
        [("html", "/api/computers"), ("html", "/api/sessions"), ("access-login", optional), ("unreachable", "")]
    for policy in [Hub.Policy.desktop, .phone] {
        let owner = NativeLogins(defaults: defaults, vault: vault)
        let seed = Hub(origin, policy: policy, transport: AccessFixture.self)
        owner.remember(seed, profile: profile)
        AccessFixture.run.withLock { $0 = .init(scenario: "direct") }
        _ = try await seed.snapshot()
        seed.close()
        let saved = vault.records
        for (scenario, path) in cases {
            let restart = NativeLogins(defaults: defaults, vault: vault)
            guard let client = try await restart.restore(profile, policy: policy, transport: AccessFixture.self)
            else { throw CheckFailure("\(policy) direct restore before \(scenario) found no login") }
            let space = Workspace(sample: false)
            space.inspector = .none
            space.beginConnection(client: client, profile: profile.id)
            AccessFixture.run.withLock { $0 = .init(scenario: scenario, redirectPath: path.isEmpty ? nil : path) }
            await space.refresh()
            let label = "\(policy) \(scenario) \(path)"
            let challenge = scenario.hasPrefix("access-") && path != optional
            if path == optional {
                if !space.ready || space.selection != nil { failures.append("\(label) blocked optional read") }
            } else if space.ready || space.resuming == challenge || (space.origin == nil) != challenge ||
                        space.webURL != origin.url || space.error == nil {
                failures.append("\(label) wrong restore handoff")
            }
            if challenge {
                await space.refresh(automatic: true)
            } else if path != optional {
                AccessFixture.run.withLock { $0.scenario = "direct"; $0.redirectPath = nil }
                await space.refresh(automatic: true)
                if !space.ready { failures.append("\(label) failed to recover") }
            }
            let run = AccessFixture.run.withLock { $0 }
            let expected = path.isEmpty ? [] : Array(required.prefix { $0 != path }) + [path]
            if run.effects != expected || run.rosterAttempts != (path.isEmpty ? 1 : 0) ||
                run.metadata != 0 || run.registrations != 0 || run.grants != 0 ||
                run.refreshes != 0 || run.writes != 0 || vault.records != saved {
                failures.append("\(label) repeated a request or changed saved access")
            }
            space.disconnect()
        }
        let restart = NativeLogins(defaults: defaults, vault: vault)
        guard let client = try await restart.restore(profile, policy: policy, transport: AccessFixture.self)
        else { throw CheckFailure("\(policy) concurrent restore found no login") }
        AccessFixture.run.withLock { $0 = .init(scenario: "concurrent", redirectPath: "/api/manager") }
        let pending = Task { try await client.snapshot() }
        for _ in 0..<300 where AccessFixture.run.withLock({ $0.held == nil }) {
            try await Task.sleep(for: .milliseconds(10))
        }
        guard let release = AccessFixture.run.withLock({ run in defer { run.held = nil }; return run.held })
        else { throw CheckFailure("\(policy) concurrent read was never held") }
        do { _ = try await client.oracle(); failures.append("unrelated redirect accepted") }
        catch HubError.offline {}
        release()
        do { _ = try await pending.value; failures.append("snapshot redirect accepted") }
        catch HubError.access {}
        catch HubError.offline { failures.append("\(policy) late challenge still offline") }
        client.close()
        owner.forget(profile.id)
    }
    for tunnel in [false, true] {
        let owner = NativeLogins(defaults: defaults, vault: vault)
        let binding = Data(repeating: 5, count: 32)
        let seed: Hub
        if tunnel {
            let site = try Origin("https://test-work-4317.usw2.devtunnels.ms")
            profile.origin = site
            let data = Data("synthetic.fixture.only".utf8)
            let grant = try TunnelGrant(site.tunnel!, data: data, pairing: .init(data: data, binding: binding))
            seed = Hub(grant: grant, policy: .phone, transport: AccessFixture.self)
        } else {
            seed = Hub(origin, policy: .phone, transport: AccessFixture.self)
            seed.enableLogin(current: { true }, open: approve)
        }
        owner.remember(seed, profile: profile)
        AccessFixture.run.withLock { $0 = .init(scenario: tunnel ? "tunnel" : "") }
        _ = try await seed.snapshot()
        seed.close()
        let restart = NativeLogins(defaults: defaults, vault: vault)
        let entry = profile
        func reopen() async throws -> Hub {
            AccessFixture.run.withLock { $0.scenario = tunnel ? "tunnel" : ""; $0.redirectPath = nil; $0.relaunch = true }
            guard let hub = try await restart.restore(entry, policy: .phone, transport: AccessFixture.self,
                                                      pairing: { _, _ in binding }) else {
                throw CheckFailure("protected restore (tunnel \(tunnel)) found no login")
            }
            return hub
        }
        var restored = try await reopen()
        for path in ["/api/computers", "/api/sessions"] {
            AccessFixture.run.withLock { $0.scenario = "protected-redirect"; $0.redirectPath = path }
            // Access's own redirect ends an OAuth connection from the first read on, and the kept login opens the
            // next one. A tunnel's connection retries.
            do { _ = try await restored.snapshot(); failures.append("protected redirect accepted") }
            catch HubError.offline where tunnel {}
            catch HubError.managedRefused where !tunnel { restored = try await reopen() }
        }
        AccessFixture.run.withLock { $0.scenario = tunnel ? "tunnel" : ""; $0.redirectPath = nil }
        _ = try await restored.snapshot()
        let run = AccessFixture.run.withLock { $0 }
        if !restart.hasLogin(profile.id) || run.writes != 0 || run.refreshes != (tunnel ? 0 : 3) {
            failures.append("redirect invalidated protected restore")
        }
        // Later, a protected roster's redirect ends this connection; it is not a refusal, so the login stays.
        AccessFixture.run.withLock { $0.scenario = "protected-redirect"; $0.redirectPath = "/api/computers" }
        do { _ = try await restored.snapshot(); failures.append("later protected redirect accepted") } catch {}
        if !restart.hasLogin(profile.id) { failures.append("later protected redirect (tunnel \(tunnel)) refused the login") }
        restored.close()
        restart.forget(profile.id)
    }
    return failures
}

/// Within one run: Settings focus, a retry after gateway answers the issuer did not word as a refusal,
/// and event renewal. Refusals and lost replies are rows of SavedLoginChecks.
@MainActor private func transitionChecks() async throws -> [String] {
    let suite = "local.synthetic.transitions.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    var failures = [String]()
    do { failures += try await directRestoreChecks() } catch { failures.append("direct restore threw \(error)") }
    do { failures += try await offlineRenewalChecks() } catch { failures.append("offline renewal threw \(error)") }
    do { failures += try await eventRecoveryChecks() } catch { failures.append("event recovery threw \(error)") }
    let vault = FixtureVault()
    func launch(_ logins: NativeLogins) -> PhoneModel {
        let phone = PhoneModel(store: defaults, transport: AccessFixture.self, logins: logins)
        phone.space.inspector = .none
        phone.managedBrowser = { _ in preconditionFailure("browser on restore") }
        return phone
    }
    for pick in ["phone-settings-pick", "phone-settings-late"] {
        for step in ["phone-settings-seed", pick, "phone-settings-startup"] {
            if let failure = await settingsTransition(step, phone: launch(NativeLogins(defaults: defaults, vault: vault))) {
                failures.append(failure)
            }
        }
        defaults.removePersistentDomain(forName: suite)
    }
    for scenario in ["portal", "rate-limited", "unknown-400"] {
        let phone = launch(NativeLogins(defaults: defaults, vault: vault))
        phone.managedBrowser = approve
        AccessFixture.run.withLock { $0 = .init() }
        phone.connect(hubURL)
        await phone.refreshConnection()
        precondition(phone.space.ready)
        let saved = vault.records
        AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
        let restored = launch(NativeLogins(defaults: defaults, vault: vault))
        await restored.restore()
        if !restored.reconnecting || restored.space.ready || vault.records != saved {
            failures.append("\(scenario) retryability")
        }
        AccessFixture.run.withLock { $0.scenario = "" }
        let next = launch(NativeLogins(defaults: defaults, vault: vault))
        await next.restore()
        if next.space.origin != nil { await next.refreshConnection() }
        let run = AccessFixture.run.withLock { $0 }
        if !next.space.ready || run.refreshes != 2 || run.writes != 0 {
            failures.append("\(scenario) resumed=\(next.space.ready) attempts=\(run.refreshes)")
        }
        next.disconnect()
        if !vault.records.isEmpty { failures.append("\(scenario) Disconnect kept the saved login") }
    }
    // PhoneModel:57: a refused write pauses the workspace without refusing the login; Disconnect stays and works.
    do {
        let phone = launch(NativeLogins(defaults: defaults, vault: vault))
        phone.managedBrowser = approve
        AccessFixture.run.withLock { $0 = .init() }
        phone.connect(hubURL)
        await phone.refreshConnection()
        precondition(phone.space.ready && !vault.records.isEmpty)
        // What Workspace does when the hub refuses a write on the phone.
        phone.space.pauseConnection(HubError.managedRefused.localizedDescription)
        if phone.space.origin != nil || !phone.canDisconnect { failures.append("paused saved login hid Disconnect") }
        phone.disconnect()
        if !vault.records.isEmpty || phone.canDisconnect { failures.append("Disconnect after a paused write kept the login") }
    }
    AccessFixture.run.withLock { $0 = .init() }
    let hub = Hub(try Origin(hubURL), transport: AccessFixture.self)
    defer { hub.close() }
    hub.enableLogin(current: { true }, open: approve)
    _ = try await hub.snapshot()
    AccessFixture.run.withLock { $0.scenario = "transient" }
    for _ in 0..<2 {
        do { _ = try await hub.eventRequest(replacing: "Bearer oauth:first"); failures.append("ambiguous event accepted") }
        catch HubError.offline {}
    }
    if AccessFixture.run.withLock({ $0.refreshes != 2 || $0.writes != 0 }) {
        failures.append("event renewal did not retry after a gateway error")
    }
    return failures
}

#if os(macOS)
@MainActor func managedChecks() async throws {
    let failures = try await transitionChecks()
    if !failures.isEmpty { print("FAIL login transitions: \(failures)"); exit(1) }
    print("PASS saved login retried after non-refusals, event renewal, direct restore and Settings profile navigation")
    let origin = try Origin(hubURL)
    try await scopedResourceChecks(origin)
    try await interruptionChecks(origin)
    try await notificationCheck(origin)
    try await retiredReadChecks(origin)
    try await eventUpgradeChecks(origin)
    try await connectTimeoutChecks(origin)
    for scenario in ["foreign", "path", "mismatch", "resource", "issuer", "endpoint", "unconfigured",
                     "cancel", "callback", "duplicate", "stale", "denied", "refused"] {
        AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
        let client = Hub(origin, transport: AccessFixture.self)
        client.enableLogin(current: { true }, open: approve)
        do {
            _ = try await client.snapshot()
            preconditionFailure("connected after \(scenario)")
        } catch let error as HubError {
            precondition([.managedSetup, .managedCancelled, .managedRefused].contains(error))
        }
        AccessFixture.run.withLock {
            precondition($0.grants == (scenario == "refused" ? 1 : 0))
            if ["foreign", "path", "mismatch", "resource", "issuer", "endpoint", "unconfigured"].contains(scenario) {
                precondition($0.registrations == 0)
            }
        }
        client.close()
    }
    for policy in [Hub.Policy.desktop, .phone] {
        for scenario in ["direct", "standard", "expiry", "managed"] {
            AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
            let client = Hub(origin, policy: policy, transport: AccessFixture.self)
            defer { client.close() }
            client.enableLogin(current: { true }, open: approve)
            let snapshot = try await client.snapshot()
            precondition(snapshot.sessions.map(\.title) == ["North loop"] && snapshot.computers.map(\.name) == ["Forge"])
            let events = try await client.eventRequest()
            precondition(events.url?.absoluteString == "wss://hub.example/api/events?patches=1&window=1&tasks=changes&keepalive=1")
            let expected = scenario == "direct" ? nil : scenario == "expiry" ? "Bearer oauth:next" : "Bearer oauth:first"
            precondition(events.value(forHTTPHeaderField: "Authorization") == expected)
            precondition(events.value(forHTTPHeaderField: "X-Tunnel-Authorization") == nil && origin.link().absoluteString == hubURL)
            guard scenario == "managed" else { continue }
            // Both rosters are challenged together, and the exchange waits until both have checked their challenges.
            AccessFixture.run.withLock { $0.scenario = "rotate"; $0.holdRefresh = true }
            async let a = client.computers()
            async let b = client.computers()
            for _ in 0..<300 where AccessFixture.run.withLock({ $0.held == nil || $0.metadata < 3 }) {
                try await Task.sleep(for: .milliseconds(10))
            }
            let rotation = AccessFixture.run.withLock { run in defer { run.held = nil }; return run.held }
            guard let rotation else { preconditionFailure("rotate: the exchange never started") }
            rotation()
            _ = try await (a, b)
            let renewed = try await client.eventRequest()
            precondition(renewed.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:next")
            _ = try await client.oracle()
            do { try await client.ask("Synthetic"); preconditionFailure("write accepted") }
            catch HubError.managedRefused {}
            // Each challenged roster checks its challenge before it starts or joins the renewal (MA:309).
            AccessFixture.run.withLock {
                precondition($0.registrations == 1 && $0.grants == 1 && $0.metadata == 3 && $0.refreshes == 1 && $0.writes == 1)
            }
        }
    }
    print("PASS Mac and phone direct/Managed OAuth roster, events, discovery, PKCE, cancellation, refresh and no write replay")
    try await profileChecks(origin)
}

@MainActor private func connectTimeoutChecks(_ origin: Origin) async throws {
    for policy in [Hub.Policy.desktop, .phone] {
        AccessFixture.run.withLock { $0 = .init(scenario: "timeout") }
        let client = Hub(origin, policy: policy, transport: AccessFixture.self)
        client.enableLogin(current: { true }, open: approve)
        defer { client.close() }
        do {
            let snapshot = try await client.snapshot()
            precondition(snapshot.sessions.map(\.title) == ["North loop"])
        } catch HubError.offline {
            print("FAIL one roster timeout lost the explicit Connect action")
            exit(1)
        }
        AccessFixture.run.withLock { precondition($0.rosterAttempts == 2 && $0.registrations == 1) }
    }
    AccessFixture.run.withLock { $0 = .init(scenario: "unreachable") }
    let client = Hub(origin, transport: AccessFixture.self)
    client.enableLogin(current: { true }, open: approve)
    defer { client.close() }
    do { _ = try await client.snapshot(); preconditionFailure("unreachable roster succeeded") }
    catch HubError.offline {}
    AccessFixture.run.withLock { precondition($0.rosterAttempts == 2); $0.scenario = "" }
    do { _ = try await client.snapshot(automatic: true); preconditionFailure("a later poll started login") }
    catch HubError.access {}
    AccessFixture.run.withLock { precondition($0.registrations == 0) }
    print("PASS Connect tolerates one roster timeout without leaving a browser prompt for passive polls")
}

@MainActor private func eventUpgradeChecks(_ origin: Origin) async throws {
    for policy in [Hub.Policy.desktop, .phone] {
        AccessFixture.run.withLock { $0 = .init() }
        let client = Hub(origin, policy: policy, transport: AccessFixture.self)
        client.enableLogin(current: { true }, open: approve)
        let space = Workspace(sample: false)
        space.inspector = .none
        space.beginConnection(client: client)
        defer { space.disconnect() }
        await space.refresh()
        var attempts = 0
        do {
            try await space.observeEvents { request in
                attempts += 1
                if attempts == 1 {
                    precondition(request.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:first")
                    throw EventUpgradeError.unauthorized
                }
                precondition(request.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:next")
            }
        } catch EventUpgradeError.unauthorized {
            print("FAIL event upgrade 401 did not refresh a rejected bearer")
            exit(1)
        }
        precondition(attempts == 2 && space.ready)
        AccessFixture.run.withLock { precondition($0.registrations == 1 && $0.refreshes == 1) }
        for scenario in ["socket-only", "no-refresh"] {
            AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
            let polling = Hub(origin, policy: policy, transport: AccessFixture.self)
            polling.enableLogin(current: { true }, open: approve)
            space.beginConnection(client: polling)
            await space.refresh()
            let target = space.oracleTarget
            space.edit("Keep this draft", for: target)
            var denied = 0
            for _ in 0..<2 {
                do {
                    try await space.observeEvents { _ in
                        denied += 1
                        throw EventUpgradeError.unauthorized
                    }
                    preconditionFailure("socket-only refusal reported as success")
                } catch EventUpgradeError.unauthorized {
                    let before = space.lastRefresh
                    await space.refresh(automatic: true)
                    precondition(space.ready && space.lastRefresh != before && space.draft(target) == "Keep this draft")
                } catch HubError.managedRefused {
                    print("FAIL event-only 401 ended an otherwise valid API connection")
                    exit(1)
                }
            }
            let expected = scenario == "socket-only" ? 1 : 0
            precondition(denied == 1 + expected)
            AccessFixture.run.withLock { precondition($0.registrations == 1 && $0.refreshes == expected) }
            if scenario == "socket-only" {
                // Only a bearer the roster accepted renews on its challenge (rule 4); then renewal
                // must use the token the event renewal rotated.
                await space.refresh()
                AccessFixture.run.withLock { $0.scenario = "restore-events" }
                await space.refresh(automatic: true)
                let restored = try await space.eventRequest()
                precondition(restored.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:restored")
                AccessFixture.run.withLock { precondition($0.registrations == 1 && $0.refreshes == 2) }
            }
        }
    }
    print("PASS Mac and phone renew a rejected event bearer once, then keep polling on socket-only refusal")
}

@MainActor private func notificationCheck(_ origin: Origin) async throws {
    AccessFixture.run.withLock { $0 = .init() }
    let client = Hub(origin, transport: AccessFixture.self)
    defer { client.close() }
    client.enableLogin(current: { true }, open: approve)
    let snapshot = try await client.snapshot()
    do {
        _ = try await client.detail(snapshot.sessions[0].key, opening: true)
        preconditionFailure("refused notification read was accepted")
    } catch HubError.managedRefused {}
    let counts = AccessFixture.run.withLock { ($0.writes, $0.refreshes) }
    guard counts == (1, 0) else {
        print("FAIL opened=1 GET: \(counts.0) attempts and \(counts.1) refreshes")
        exit(1)
    }
    print("PASS notification read receipt was not replayed after 401")
}

@MainActor private func retiredReadChecks(_ origin: Origin) async throws {
    func heldResponse() async throws -> @Sendable () -> Void {
        for _ in 0..<300 {
            if let release = AccessFixture.run.withLock({ run in
                defer { run.held = nil }
                return run.held
            }) { return release }
            try await Task.sleep(for: .milliseconds(10))
        }
        throw URLError(.timedOut)
    }
    var failures = [String]()
    for scenario in ["read-clear", "read-position", "read-opened"] {
        AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
        let mac = ProfileSession(defaults: nil, transport: AccessFixture.self)
        mac.managedBrowser = approve
        let space = mac.space
        space.inspector = .none
        var profile = mac.active
        profile.origin = origin
        try mac.apply(.save(profile, connect: true), from: mac.ticket)
        for _ in 0..<300 where !space.ready || space.refreshing { try await Task.sleep(for: .milliseconds(10)) }
        guard let target = space.selection, let key = target.key else { throw HubError.stale }
        space.readerVisible = true
        AccessFixture.run.withLock { $0.holdRead = true }
        let opening = Task { await space.open(key) }
        let releaseRead = try await heldResponse()
        try await space.observeEvents { request in
            if request.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:first" {
                throw EventUpgradeError.unauthorized
            }
        }
        releaseRead()
        let releaseRenewal = try await heldResponse()
        precondition(space.recordingRead)
        try mac.apply(.pick(mac.items[1].id), from: mac.ticket)
        let before = space.lastRefresh
        let passive = Task { await space.refresh(automatic: true) }
        if scenario != "read-position" { try mac.apply(.pick(profile.id), from: mac.ticket) }
        releaseRenewal()
        await opening.value
        await passive.value
        let expected = scenario == "read-opened" ? ["position"] : []
        let effects = AccessFixture.run.withLock { $0.effects }
        if effects != expected || !space.ready || space.lastRefresh == before ||
            space.selection != target || space.actionError != nil {
            failures.append("\(scenario): \(effects), expected \(expected)")
        }
        AccessFixture.run.withLock { precondition($0.refreshes == 2 && $0.grants == 1) }
        if mac.active.id != profile.id { try mac.apply(.pick(profile.id), from: mac.ticket) }
        try mac.apply(.disconnect, from: mac.ticket)
    }
    guard failures.isEmpty else { print("FAIL retired read dispatch: \(failures)"); exit(1) }
    print("PASS parked read effects suppressed after Access renewal without cancelling passive refresh")
}

@MainActor private func scopedResourceChecks(_ origin: Origin) async throws {
    var failures = [String]()
    for policy in [Hub.Policy.desktop, .phone] {
        for scenario in ["scoped", "missing-methods", "wrong-method", "string-method", "malformed-method", "missing-name"] {
            AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
            let client = Hub(origin, policy: policy, transport: AccessFixture.self)
            defer { client.close() }
            client.enableLogin(current: { true }, open: approve)
            do {
                let snapshot = try await client.snapshot()
                if scenario != "scoped" || snapshot.sessions.map(\.title) != ["North loop"] {
                    failures.append("\(policy) accepted \(scenario)")
                }
            } catch HubError.managedSetup {
                if scenario == "scoped" { failures.append("\(policy) rejected scoped method objects") }
            }
            if scenario != "scoped", AccessFixture.run.withLock({ $0.registrations != 0 || $0.grants != 0 }) {
                failures.append("\(policy) continued past invalid discovery: \(scenario)")
            }
        }
    }
    if !failures.isEmpty { print("FAIL: \(failures)"); exit(1) }
    print("PASS Mac and phone scoped Access method objects; malformed or missing OAuth stops before registration")
}

@MainActor private func interruptionChecks(_ origin: Origin) async throws {
    AccessFixture.run.withLock { $0 = .init() }
    let suite = "local.synthetic.interrupt." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    var failures = [String]()
    let phone = PhoneModel(store: defaults, transport: AccessFixture.self)
    var scene: Task<Void, Never>?
    phone.managedBrowser = { attempt in
        scene?.cancel() // The scene went to the background to get an identity-provider PIN.
        try Task.checkCancellation()
        return try approve(attempt)
    }
    phone.connect(hubURL)
    scene = Task { await phone.refreshConnection() }
    await scene?.value
    if !phone.space.ready { failures.append("background cancelled phone login") }
    phone.disconnect()

    AccessFixture.run.withLock { $0 = .init(scenario: "offline") }
    let offline = Hub(origin, transport: AccessFixture.self)
    offline.enableLogin(current: { true }, open: approve)
    do { _ = try await offline.snapshot(); preconditionFailure("offline login succeeded") }
    catch {
        if (error as? HubError) != .managedOffline { failures.append("offline discovery reported as configuration") }
    }
    offline.close()
    AccessFixture.run.withLock { $0 = .init() }
    let client = Hub(origin, transport: AccessFixture.self)
    client.enableLogin(current: { true }, open: approve)
    _ = try await client.snapshot()
    AccessFixture.run.withLock { $0.scenario = "not-sent" }
    do { _ = try await client.computers(); preconditionFailure("unavailable issuer succeeded") }
    catch {
        if (error as? HubError) != .offline { failures.append("temporary issuer outage ended connection") }
    }
    AccessFixture.run.withLock { $0.scenario = "rotate" }
    if (try? await client.snapshot()) == nil { failures.append("refresh did not recover") }
    client.close()
    if !failures.isEmpty { print("FAIL: \(failures)"); exit(1) }
    AccessFixture.run.withLock { precondition($0.registrations == 1 && $0.refreshes == 2) }
    print("PASS phone authentication across backgrounding and temporary issuer outage recovery")
}

@MainActor private func profileChecks(_ origin: Origin) async throws {
    let suite = "local.synthetic.access." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let phone = PhoneModel(store: defaults, transport: AccessFixture.self)
    let personal = phone.profiles.items[1].id
    AccessFixture.run.withLock { $0 = .init() }
    phone.managedBrowser = { attempt in
        phone.pick(personal)
        return try approve(attempt)
    }
    phone.connect(hubURL)
    await phone.space.refresh()
    precondition(phone.profiles.active.id == personal && !phone.space.ready && phone.space.origin == nil)
    AccessFixture.run.withLock { precondition($0.grants == 0) }
    phone.managedBrowser = approve
    phone.connect(hubURL)
    let stored = defaults.data(forKey: "profiles")
    await phone.space.refresh()
    precondition(phone.space.ready && phone.space.data.sessions.map(\.title) == ["North loop"])
    let events = try await phone.space.eventRequest()
    precondition(events.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:first")
    precondition(defaults.data(forKey: "profiles") == stored && phone.browserURL?.absoluteString == hubURL)
    let target = phone.space.oracleTarget
    phone.space.edit("Keep this draft", for: target)
    AccessFixture.run.withLock { $0.scenario = "refused" }
    await phone.space.refresh(automatic: true)
    precondition(!phone.space.ready && phone.space.origin == nil && phone.safari == nil)
    AccessFixture.run.withLock { precondition($0.registrations == 2); $0.scenario = "" }
    phone.connect(hubURL)
    await phone.space.refresh()
    precondition(phone.space.ready && phone.space.draft(target) == "Keep this draft")
    phone.space.edit("", for: target)
    phone.disconnect()

    let mac = ProfileSession(defaults: nil, transport: AccessFixture.self)
    mac.space.inspector = .none
    var profile = mac.active
    profile.origin = origin
    var switched = false
    mac.managedBrowser = { attempt in
        try mac.apply(.pick(mac.items[1].id), from: mac.ticket)
        switched = true
        return try approve(attempt)
    }
    try mac.apply(.save(profile, connect: true), from: mac.ticket)
    for _ in 0..<200 where !switched { try await Task.sleep(for: .milliseconds(10)) }
    precondition(switched && mac.active.id != profile.id && mac.space.origin == nil)
    try mac.apply(.pick(profile.id), from: mac.ticket)
    let app = LoginBrowser(id: "com.apple.Safari", url: URL(filePath: "/Fixture/Safari.app"))
    mac.managedBrowser = { attempt in
        let picker = AccessBrowser(attempt: attempt, discover: { [app] }, open: { url, chosen, config in
            precondition(url == attempt.url && chosen == app.url && !config.allowsRunningApplicationSubstitution)
        })
        let task = Task { try await picker.authenticate() }
        while !picker.waiting { await Task.yield() }
        let valid = try approve(attempt)
        precondition(!picker.receive(valid))
        await picker.choose(app)
        precondition(!picker.receive(URL(string: callback + "?code=old&state=stale")!))
        precondition(picker.receive(valid) && !picker.receive(valid))
        return try await task.value
    }
    try mac.apply(.connect, from: mac.ticket)
    for _ in 0..<300 where !mac.space.ready || mac.space.refreshing { try await Task.sleep(for: .milliseconds(10)) }
    precondition(mac.space.ready && mac.space.data.sessions.map(\.title) == ["North loop"])
    let macEvents = try await mac.space.eventRequest()
    precondition(macEvents.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:first")
    try mac.apply(.disconnect, from: mac.ticket)
    print("PASS profile switch during login, stale/duplicate callback, native Sessions, phone draft and explicit reconnect")
}

@MainActor func tunnelRoster(_ grant: TunnelGrant) async throws {
    AccessFixture.run.withLock { $0 = .init(scenario: "tunnel") }
    let mac = ProfileSession(defaults: nil, transport: AccessFixture.self)
    mac.space.inspector = .none
    var profile = mac.active
    profile.origin = grant.tunnel.origin
    try mac.apply(.save(profile, connect: true), from: mac.ticket)
    try mac.finishTunnel(grant, from: mac.ticket)
    for _ in 0..<300 where !mac.space.ready || mac.space.refreshing { try await Task.sleep(for: .milliseconds(10)) }
    precondition(mac.space.ready && mac.space.data.sessions.map(\.title) == ["North loop"])
    let events = try await mac.space.eventRequest()
    precondition(events.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
    precondition(events.value(forHTTPHeaderField: "Authorization") == nil)
    try mac.apply(.disconnect, from: mac.ticket)
    print("PASS Mac Dev Tunnel native roster and events")
    try await authenticatedProfiles(grant)
}

@MainActor private func authenticatedProfiles(_ grant: TunnelGrant) async throws {
    AccessFixture.run.withLock { $0 = .init(scenario: "profiles") }
    let suite = "local.synthetic.mac.dual.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    func launch() -> ProfileSession {
        let session = ProfileSession(defaults: defaults, transport: AccessFixture.self,
                                     logins: NativeLogins(defaults: defaults, vault: vault))
        session.space.inspector = .none
        return session
    }
    let mac = launch()
    let tunnel = mac.space
    var first = mac.active
    first.origin = grant.tunnel.origin
    let account = Data(repeating: 5, count: 32)
    let pinned = try TunnelGrant(grant.tunnel, data: Data("synthetic.fixture.only".utf8), account: account)
    try mac.apply(.save(first, connect: true), from: mac.ticket)
    try mac.finishTunnel(pinned, from: mac.ticket)
    for _ in 0..<300 where !tunnel.ready || tunnel.refreshing { try await Task.sleep(for: .milliseconds(10)) }
    guard let a = tunnel.selection else { throw HubError.stale }
    tunnel.edit("Tunnel draft", for: a)
    try mac.apply(.pick(mac.items[1].id), from: mac.ticket)
    guard mac.space !== tunnel, tunnel.tunnelConnected, !mac.space.ready else {
        print("FAIL switching away discarded the authenticated tunnel or auto-connected another profile")
        exit(1)
    }

    let access = mac.space
    access.inspector = .none
    var second = mac.active
    second.origin = try Origin(hubURL)
    var staleReturn = false
    mac.managedBrowser = { [weak mac] attempt in
        guard let mac else { throw CancellationError() }
        let result = try approve(attempt)
        try mac.apply(.pick(first.id), from: mac.ticket)
        try mac.apply(.pick(second.id), from: mac.ticket)
        staleReturn = true
        return result
    }
    try mac.apply(.save(second, connect: true), from: mac.ticket)
    for _ in 0..<300 where !staleReturn || access.refreshing { try await Task.sleep(for: .milliseconds(10)) }
    precondition(staleReturn && !access.ready && access.address == nil && access.error != nil)
    AccessFixture.run.withLock { precondition($0.grants == 0 && $0.writes == 0) }

    mac.managedBrowser = approve
    try mac.apply(.connect, from: mac.ticket)
    for _ in 0..<300 where !access.ready || access.refreshing { try await Task.sleep(for: .milliseconds(10)) }
    guard let b = access.selection else { throw HubError.stale }
    precondition(a != b && a.key == b.key && access.draft(b).isEmpty)
    access.edit("Access draft", for: b)
    try mac.apply(.pick(first.id), from: mac.ticket)
    // One initial list and one poll per runtime, including the parked one.
    let deadline = ContinuousClock.now + .seconds(16)
    while .now < deadline {
        if AccessFixture.run.withLock({ $0.accessLists >= 2 && $0.tunnelLists >= 2 }),
           !access.refreshing, !tunnel.refreshing { break }
        try await Task.sleep(for: .milliseconds(50))
    }
    AccessFixture.run.withLock { precondition($0.accessLists == 2 && $0.tunnelLists == 2) }
    let accessEvents = try await access.eventRequest()
    precondition(accessEvents.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:first")
    precondition(accessEvents.value(forHTTPHeaderField: "X-Tunnel-Authorization") == nil)
    precondition(mac.space === tunnel && tunnel.selection == a && tunnel.draft(a) == "Tunnel draft")
    try mac.apply(.pick(second.id), from: mac.ticket)
    await tunnel.refresh()
    let tunnelEvents = try await tunnel.eventRequest()
    precondition(tunnelEvents.value(forHTTPHeaderField: "Authorization") == nil)
    precondition(tunnelEvents.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
    precondition(mac.space === access && access.selection == b && access.draft(b) == "Access draft")
    AccessFixture.run.withLock {
        precondition($0.rosterAttempts == 2 && $0.registrations == 2 && $0.grants == 1 && $0.writes == 0)
    }
    let fresh = launch()
    fresh.managedBrowser = { _ in preconditionFailure("browser during automatic reconnect") }
    var cached = 0
    fresh.cachedTunnel = { requested, provider, pin in
        precondition(requested == grant.tunnel && provider == .entra && pin == account)
        cached += 1
        return pinned
    }
    await fresh.restore()
    let restored = fresh.space
    for _ in 0..<300 where !restored.ready || restored.refreshing || cached == 0 {
        try await Task.sleep(for: .milliseconds(10))
    }
    precondition(fresh.active.id == second.id && restored.ready && restored.selection?.key == b.key && cached == 1)
    try fresh.apply(.pick(first.id), from: fresh.ticket)
    let parked = fresh.space
    for _ in 0..<300 where !parked.ready || parked.refreshing { try await Task.sleep(for: .milliseconds(10)) }
    precondition(parked.tunnelConnected && parked.ready && parked.selection?.key == a.key && restored !== parked)
    try fresh.apply(.disconnect, from: fresh.ticket)
    try fresh.apply(.pick(second.id), from: fresh.ticket)
    precondition(fresh.space === restored && restored.ready && vault.records.count == 1)
    try fresh.apply(.disconnect, from: fresh.ticket)
    precondition(vault.records.isEmpty)
    AccessFixture.run.withLock { precondition($0.grants == 1 && $0.refreshes == 1 && $0.writes == 0) }
    print("PASS both native profiles resume independently without a visit, browser or read receipt")
    try mac.apply(.disconnect, from: mac.ticket) { _ in true }
    try mac.apply(.pick(first.id), from: mac.ticket)
    precondition(access.address == nil && tunnel.ready && tunnel.tunnelConnected && tunnel.draft(a) == "Tunnel draft")
    try mac.apply(.disconnect, from: mac.ticket) { _ in true }
    print("PASS independent Access and Dev Tunnel profiles, stale round-trip sign-in, retained drafts and no replay")
}
#endif
