import AgenticKit
import CryptoKit
import Foundation
import HubWeb
import LoginKit
import PhoneUI
import Synchronization

private let hubURL = "https://hub.example"
private let team = "https://fixture.cloudflareaccess.com"
private let callback = "io.github.lhcavalcanti.agenticremote:/oauth/callback"

private final class AccessFixture: URLProtocol, @unchecked Sendable {
    struct Run {
        var scenario = ""
        var challenge = ""
        var rosterAttempts = 0
        var registrations = 0, grants = 0, refreshes = 0, writes = 0
        var accessLists = 0, tunnelLists = 0
        var holdRead = false
        var held: (@Sendable () -> Void)?
        var effects = [String]()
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
            if scenario == "profiles" {
                precondition(request.httpMethod == "GET" && url.query?.contains("opened=1") != true)
                if url.path == "/api/sessions" {
                    Self.run.withLock {
                        if tunnel { $0.tunnelLists += 1 } else { $0.accessLists += 1 }
                    }
                }
            }
            if scenario == "tunnel" || (scenario == "profiles" && tunnel) {
                precondition(tunnel && auth == nil)
                precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
            } else if scenario == "direct" {
                precondition(auth == nil)
            } else if auth == nil {
                precondition(url.path == "/api/computers")
                let attempt = Self.run.withLock { $0.rosterAttempts += 1; return $0.rosterAttempts }
                if scenario == "timeout" && attempt == 1 || scenario == "unreachable" {
                    client?.urlProtocol(self, didFailWithError: URLError(.timedOut))
                    return
                }
                if scenario == "unconfigured" { return reply("", 401, ["Content-Type": "text/html"]) }
                let host = scenario == "foreign" ? "https://other.example" : hubURL
                let path = scenario == "standard" ? "oauth-protected-resource" : "cloudflare-access-protected-resource/api/computers"
                return reply("", 401, ["WWW-Authenticate": "Bearer realm=\"Access\", resource_metadata=\"\(host)/.well-known/\(path)\""])
            } else {
                precondition(["Bearer oauth:first", "Bearer oauth:next", "Bearer oauth:restored"].contains(auth!))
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
                if request.httpMethod == "POST" || url.query?.contains("opened=1") == true {
                    Self.run.withLock { $0.writes += 1 }
                    return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""])
                }
                if scenario == "refused" || (["rotate", "transient"].contains(scenario) && auth == "Bearer oauth:first") ||
                    (scenario == "restore-events" && auth == "Bearer oauth:next") {
                    return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""])
                }
                if scenario != "tunnel" {
                    precondition(url.absoluteString.hasPrefix(hubURL + "/api/"))
                    precondition(request.value(forHTTPHeaderField: "Origin") == hubURL)
                    precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == nil)
                }
            }
            switch url.path {
            case "/api/computers": reply(#"{"computers":[{"id":"forge","name":"Forge","isLocal":true,"online":true,"lifecycleGeneration":"g","providers":[]}]}"#)
            case "/api/sessions": reply(#"{"sessions":[{"id":"one","title":"North loop","cwd":"/fixture","provider":"copilot","computerId":"forge","computerName":"Forge","status":"idle","updatedAt":"2026-12-17T18:31:00Z","messages":[]}],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#)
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
            if scenario == "offline" {
                client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
                return
            }
            let token = scenario == "endpoint" ? "https://other.example" : team
            reply(#"{"issuer":"\#(team)","authorization_endpoint":"\#(team)/cdn-cgi/access/oauth/authorization","registration_endpoint":"\#(team)/cdn-cgi/access/oauth/registration","token_endpoint":"\#(token)/cdn-cgi/access/oauth/token","response_types_supported":["code"],"grant_types_supported":["authorization_code","refresh_token"],"code_challenge_methods_supported":["S256"],"token_endpoint_auth_methods_supported":["none"]}"#)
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
                Self.run.withLock { $0.refreshes += 1 }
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
                    precondition(fields["refresh_token"] == "renew2")
                    return reply(#"{"access_token":"oauth:restored","token_type":"Bearer","expires_in":900}"#)
                }
                precondition(fields["refresh_token"] == "renew+1")
                if scenario == "transient" { return reply("", 503) }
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

@MainActor func managedChecks() async throws {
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
            AccessFixture.run.withLock { $0.scenario = "rotate" }
            async let a = client.computers()
            async let b = client.computers()
            _ = try await (a, b)
            let renewed = try await client.eventRequest()
            precondition(renewed.value(forHTTPHeaderField: "Authorization") == "Bearer oauth:next")
            _ = try await client.oracle()
            do { try await client.ask("Synthetic"); preconditionFailure("write accepted") }
            catch HubError.managedRefused {}
            AccessFixture.run.withLock {
                precondition($0.registrations == 1 && $0.grants == 1 && $0.refreshes == 1 && $0.writes == 1)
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
    AccessFixture.run.withLock { $0.scenario = "transient" }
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
    let mac = ProfileSession(defaults: nil, transport: AccessFixture.self)
    let tunnel = mac.space
    tunnel.inspector = .none
    var first = mac.active
    first.origin = grant.tunnel.origin
    try mac.apply(.save(first, connect: true), from: mac.ticket)
    try mac.finishTunnel(grant, from: mac.ticket)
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
    try mac.apply(.disconnect, from: mac.ticket) { _ in true }
    try mac.apply(.pick(first.id), from: mac.ticket)
    precondition(access.address == nil && tunnel.ready && tunnel.tunnelConnected && tunnel.draft(a) == "Tunnel draft")
    try mac.apply(.disconnect, from: mac.ticket) { _ in true }
    print("PASS independent Access and Dev Tunnel profiles, stale round-trip sign-in, retained drafts and no replay")
}
