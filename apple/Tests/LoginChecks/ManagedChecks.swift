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
        var clientID = "public"
        var challenge = ""
        var rosterAttempts = 0
        var redirectPath: String?
        var tunnelFirewall = false
        var denyTunnelList = false
        var tunnelReads = [String]()
        var metadata = 0
        var registrations = 0, grants = 0, refreshes = 0, writes = 0
        var accessLists = 0, tunnelLists = 0
        var holdRead = false
        var expired = false
        var held: (@Sendable () -> Void)?
        var effects = [String]()
    }
    static let run = Mutex(Run())
    static let heldRenewal = Mutex<(@Sendable () -> Void)?>(nil)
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
        let (scenario, clientID) = Self.run.withLock { ($0.scenario, $0.clientID) }
        let issuerBase = scenario.hasPrefix("different-issuer") ? "https://second.cloudflareaccess.com" : team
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
                    if scenario == "redirect" { return reply("", 307, ["Location": "https://login.example"]) }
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
            if scenario == "tunnel" || scenario == "revoked-tunnel" || (scenario == "profiles" && tunnel) ||
                (scenario == "protected-redirect" && tunnel) {
                precondition(tunnel && auth == nil)
                precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
                let denied = Self.run.withLock { state in
                    state.tunnelReads.append(url.path)
                    return state.denyTunnelList && url.path == "/api/sessions"
                }
                if denied { return reply("", 401) }
                if scenario == "revoked-tunnel" { return reply("", 401) }
                if Self.run.withLock({ $0.tunnelFirewall }) { return reply("{}", 403) }
            } else if scenario.hasPrefix("direct") || url.host == "work.example" || (auth == nil && redirect != nil) {
                precondition(auth == nil && request.httpMethod == "GET" && url.query?.contains("opened=1") != true)
                if scenario == "direct-list" && url.path == "/api/sessions" { return reply("", 401) }
            } else if auth == nil {
                precondition(url.path == "/api/computers")
                let attempt = Self.run.withLock { $0.rosterAttempts += 1; return $0.rosterAttempts }
                if scenario == "timeout" && attempt == 1 || scenario == "unreachable" {
                    client?.urlProtocol(self, didFailWithError: URLError(.timedOut))
                    return
                }
                if scenario == "unconfigured" { return reply("", 401, ["Content-Type": "text/html"]) }
                if scenario == "html" { return reply("", 200, ["Content-Type": "text/html"]) }
                if scenario == "redirect" { return reply("", 307, ["Location": "https://login.example"]) }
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
                if scenario == "firewall" { return reply("Unavailable", 403, ["Content-Type": "text/html"]) }
                if (scenario == "separate" && url.path == "/api/manager") ||
                    (scenario == "separate-list" && url.path == "/api/sessions") {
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
                    if scenario == "action-denied" { return reply(#"{"error":"Permission denied"}"#, 403) }
                    return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""])
                }
                if scenario == "refused" || (["rotate", "transient", "not-sent", "reject-candidate", "held-rejection"].contains(scenario) && auth == "Bearer oauth:first") ||
                    (scenario == "restore-events" && auth == "Bearer oauth:next") ||
                    // The restored grant expires after its first roster, inside the first snapshot.
                    (scenario == "held-restored" && auth == "Bearer oauth:next" && Self.run.withLock({ run in
                        defer { if url.path == "/api/computers" { run.expired = true } }
                        return run.expired || url.path != "/api/computers"
                    })) {
                    return reply("", 401, ["WWW-Authenticate": "Bearer error=\"invalid_token\""])
                }
                if scenario != "tunnel" {
                    precondition(url.absoluteString.hasPrefix(hubURL + "/api/"))
                    precondition(request.value(forHTTPHeaderField: "Origin") == hubURL)
                    precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == nil)
                }
            }
            if scenario == "order-down" && url.path == "/api/session-order" { return reply("", 503) }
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
            let issuer = ["mismatch", "changed-team"].contains(scenario) ? "https://other.cloudflareaccess.com" : issuerBase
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
            let issuer = scenario == "issuer" ? team + ".example" : scenario == "changed-team" ? "https://other.cloudflareaccess.com" : issuerBase
            let resource = scenario == "resource" ? "https://other.example" : hubURL
            reply(#"{"resource":"\#(resource)","authorization_servers":["\#(issuer)"]}"#)
        case issuerBase + "/.well-known/oauth-authorization-server":
            precondition(request.httpMethod == "GET" && request.httpBody == nil && request.httpBodyStream == nil)
            Self.run.withLock { $0.metadata += 1 }
            if scenario == "offline" {
                client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
                return
            }
            if scenario == "metadata-portal" { return reply("offline", 200, ["Content-Type": "text/html"]) }
            if scenario == "metadata-busy" { return reply("", 503) }
            let token = scenario == "endpoint" ? "https://other.example" : issuerBase
            let metadata = #"{"issuer":"\#(issuerBase)","authorization_endpoint":"\#(issuerBase)/cdn-cgi/access/oauth/authorization","registration_endpoint":"\#(issuerBase)/cdn-cgi/access/oauth/registration","token_endpoint":"\#(token)/cdn-cgi/access/oauth/token","response_types_supported":["code"],"grant_types_supported":["authorization_code","refresh_token"],"code_challenge_methods_supported":["S256"],"token_endpoint_auth_methods_supported":["none"]}"#
            if scenario == "held-metadata" || scenario == "held-outage" {
                Self.run.withLock { $0.held = { scenario == "held-outage" ? reply("", 503) : reply(metadata) } }
                return
            }
            reply(metadata)
        case issuerBase + "/cdn-cgi/access/oauth/registration":
            let json = try! JSONSerialization.jsonObject(with: body) as! [String: Any]
            precondition(json["redirect_uris"] as? [String] == [callback] && json["token_endpoint_auth_method"] as? String == "none")
            Self.run.withLock { $0.registrations += 1 }
            reply(#"{"client_id":"\#(clientID)","redirect_uris":["\#(callback)"],"token_endpoint_auth_method":"none"}"#, 201)
        case issuerBase + "/cdn-cgi/access/oauth/token":
            let form = URLComponents(string: "?" + String(decoding: body, as: UTF8.self))!.queryItems!
            let fields = Dictionary(uniqueKeysWithValues: form.map { ($0.name, $0.value!) })
            precondition(fields["client_id"] == clientID && fields["client_secret"] == nil && fields["resource"] == hubURL)
            let renewal = clientID == "public" ? "renew+1" : "renew-\(clientID)"
            if fields["grant_type"] == "refresh_token" {
                let rotatedRead = (scenario.hasPrefix("read-") || scenario == "held-restored") &&
                    Self.run.withLock({ $0.refreshes == 1 })
                let rotated = scenario == "restore-events" || scenario == "held-rotated" || rotatedRead
                precondition(fields["refresh_token"] == (rotated ? "renew2" : renewal),
                             "refresh credential did not belong to the expected registration")
                Self.run.withLock { $0.refreshes += 1 }
                if scenario == "offline" || scenario == "post-offline" {
                    client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
                    return
                }
                if scenario == "held-renewal" || scenario == "held-rotated" {
                    Self.heldRenewal.withLock { held in
                        precondition(held == nil)
                        held = { reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":900,"refresh_token":"renew2"}"#) }
                    }
                    return
                }
                if scenario == "held-restored" && rotatedRead {
                    Self.heldRenewal.withLock { held in
                        precondition(held == nil)
                        held = { reply(#"{"access_token":"oauth:restored","token_type":"Bearer","expires_in":900,"refresh_token":"renew3"}"#) }
                    }
                    return
                }
                if scenario == "lost-reply" {
                    client?.urlProtocol(self, didFailWithError: URLError(.networkConnectionLost))
                    return
                }
                if scenario == "invalid-reply" {
                    return reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":0,"refresh_token":"renew2"}"#)
                }
                if scenario == "separate" || scenario == "separate-list" {
                    return reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":900}"#)
                }
                if scenario == "revoked" || scenario == "reject-candidate" { return reply(#"{"error":"invalid_grant"}"#, 400) }
                if scenario == "held-rejection" {
                    Self.heldRenewal.withLock { $0 = { reply(#"{"error":"invalid_grant"}"#, 400) } }
                    return
                }
                if scenario == "not-sent" {
                    client?.urlProtocol(self, didFailWithError: URLError(.cannotConnectToHost))
                    return
                }
                if scenario == "rate-limited" { return reply("", 429) }
                if scenario == "unknown-400" { return reply(#"{"error":"unknown"}"#, 400) }
                if scenario == "truncated" {
                    let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil,
                                                   headerFields: ["Content-Type": "application/json"])!
                    client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
                    client?.urlProtocol(self, didLoad: Data("{".utf8))
                    client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
                    return
                }
                if scenario == "background-revocation" {
                    Thread.sleep(forTimeInterval: 0.2)
                    return reply(#"{"error":"invalid_grant"}"#, 400)
                }
                if scenario == "portal" { return reply("offline", 200, ["Content-Type": "text/html"]) }
                if scenario == "slow" { Thread.sleep(forTimeInterval: 0.2) }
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
                return reply(#"{"access_token":"oauth:next","token_type":"Bearer","expires_in":900,"refresh_token":"renew2"}"#)
            }
            precondition(fields["grant_type"] == "authorization_code" && fields["redirect_uri"] == callback && fields["code"] == "safe+code")
            if scenario == "bad-code" { return reply(#"{"error":"invalid_grant"}"#, 400) }
            let hash = Data(SHA256.hash(data: Data(fields["code_verifier"]!.utf8))).base64EncodedString()
                .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
            Self.run.withLock { run in
                precondition(run.challenge == hash)
                run.grants += 1
            }
            let lifetime = scenario == "expiry" ? 1 : scenario == "short-grant" ? 20 : 900
            if scenario == "no-refresh" || scenario == "different-issuer-session" {
                return reply(#"{"access_token":"oauth:first","token_type":"bearer","expires_in":900}"#)
            }
            reply(#"{"access_token":"oauth:first","token_type":"bearer","expires_in":\#(lifetime),"refresh_token":"\#(renewal)"}"#)
        default: preconditionFailure("unexpected destination")
        }
    }
}

@MainActor private func approve(_ attempt: ManagedAuthorization) throws -> URL {
    let url = attempt.url
    let issuer = AccessFixture.run.withLock { $0.scenario.hasPrefix("different-issuer") ? "https://second.cloudflareaccess.com" : team }
    precondition(url.absoluteString.hasPrefix(issuer + "/cdn-cgi/access/oauth/authorization?"))
    let items = URLComponents(url: url, resolvingAgainstBaseURL: false)!.queryItems!
    let values = Dictionary(uniqueKeysWithValues: items.map { ($0.name, $0.value!) })
    precondition(values["resource"] == hubURL && values["redirect_uri"] == callback &&
                 values["client_id"] == AccessFixture.run.withLock { $0.clientID })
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

private protocol LockedRecords: LoginVault {}
extension LockedRecords {
    func load(_ id: UUID) throws -> Data? { throw HubError.offline }
    func save(_ data: Data, id: UUID, paired: Bool) throws { throw HubError.offline }
    func remove(_ id: UUID) throws { throw HubError.offline }
}
private struct LockedVault: LockedRecords {}
private struct LockedIndex: LockedRecords {
    func saveControl(_ data: Data, profile: UUID) throws { throw HubError.offline }
}

@MainActor func coldLaunch(_ step: String) async throws {
    guard let id = Bundle.main.bundleIdentifier, id.hasPrefix("local.synthetic.relaunch.") else {
        throw ProfileError.unavailable
    }
    let store = UserDefaults.standard
    let legacy = step.hasSuffix("-legacy-locked")
    let switchIssuer = step.hasSuffix("-other-issuer") || legacy
    let returning = step.hasSuffix("-locked-return") || step.hasSuffix("-locked-session")
    let replacing = step.hasSuffix("-replace") || switchIssuer || returning
    let accessOnly = step.hasSuffix("-temporary")
    let restoring = step.hasSuffix("-restore") || step.hasSuffix("-reopen") || step.hasSuffix("-unchanged")
    let committing = step.hasSuffix("-commit")
    let interrupted = step.hasSuffix("-interrupt")
    let blocked = step.hasSuffix("-blocked")
    let rollbackCheck = step.hasSuffix("-denied")
    let outage = step.hasSuffix("-offline-poll") || step.hasSuffix("-offline-events")
    let priorPointer = store.string(forKey: "nativeLogin.v1.\(try Profiles.load(from: store).active.id)")
    AccessFixture.run.withLock {
        if replacing || committing || step.hasSuffix("-switch") || step.hasSuffix("-reopen") || interrupted { $0.clientID = "public-b" }
        if rollbackCheck || step.hasSuffix("-unchanged") { $0.scenario = "restore-events" }
        if switchIssuer { $0.scenario = "different-issuer" }
        if accessOnly || step.hasSuffix("-locked-session") { $0 = .init(scenario: "no-refresh", clientID: "public-c") }
        if interrupted { $0.scenario = "held-rotated" }
        if outage { $0.scenario = "short-grant" }
    }
    let vault: (any LoginVault)? = returning || legacy ? LockedIndex() : replacing ? LockedVault() : nil
    let logins = NativeLogins(defaults: store, vault: vault)
    let phone = PhoneModel(store: store, transport: AccessFixture.self, logins: logins)
    phone.space.inspector = .none
    if step == "phone-transitions" {
        let failures = try await transitionChecks()
        guard failures.isEmpty else { print("FAIL \(failures)"); throw HubError.stale }
        print("PASS \(step)")
        return
    }
    if step.hasPrefix("phone-settings-") {
        let outcome = await settingsTransition(step, phone: phone)
        if let outcome { print("FAIL \(outcome)"); throw HubError.stale }
        print("PASS \(step)")
        return
    }
    if step.hasSuffix("-uncertain") {
        AccessFixture.run.withLock { $0.scenario = "transient" }
        do {
            _ = try await logins.restore(phone.profiles.active, policy: step.hasPrefix("phone") ? .phone : .desktop,
                                         transport: AccessFixture.self)
            throw HubError.stale
        } catch HubError.managedRefused {}
        guard !logins.hasLogin(phone.profiles.active.id),
              AccessFixture.run.withLock({ $0.refreshes == 1 && $0.writes == 0 }) else { throw HubError.stale }
        print("PASS \(step)")
        return
    }
    if step.hasSuffix("-idle") { return }
    if step.hasSuffix("-logout") {
        #if os(macOS)
        if step.hasPrefix("mac-") {
            let mac = ProfileSession(defaults: store, transport: AccessFixture.self, logins: logins)
            try mac.apply(.disconnect, from: mac.ticket)
        } else { phone.disconnect() }
        #else
        phone.disconnect()
        #endif
        guard !logins.hasLogin(phone.profiles.active.id) else { throw HubError.stale }
        print("PASS \(step)")
        return
    }
    if rollbackCheck {
        let profile = phone.profiles.active
        var restored: Bool
        #if os(macOS)
        if step.hasPrefix("mac-") {
            let mac = ProfileSession(defaults: store, transport: AccessFixture.self, logins: logins)
            await mac.restore()
            restored = mac.space.origin != nil || mac.reconnecting
        } else {
            await phone.restore()
            restored = phone.space.origin != nil || phone.reconnecting
        }
        #else
        await phone.restore()
        restored = phone.space.origin != nil || phone.reconnecting
        #endif
        let run = AccessFixture.run.withLock { $0 }
        let pointer = store.string(forKey: "nativeLogin.v1.\(profile.id)")
        #if LEGACY_RELAUNCH
        let retained = false
        #else
        let retained = pointer == priorPointer && logins.hasSuspendedLogin(profile.id)
        #endif
        guard !restored, !logins.hasLogin(profile.id), pointer == nil || retained,
              run.rosterAttempts == 0, run.grants == 0, run.refreshes == 0, run.writes == 0 else {
            print("FAIL \(step) restored=\(restored) renewals=\(run.refreshes)")
            exit(1)
        }
        print("PASS \(step) no native access or renewal")
        return
    }
    if step.hasSuffix("-clean") {
        logins.forget(phone.profiles.active.id)
        precondition(logins.warning == nil && !logins.hasLogin(phone.profiles.active.id))
        store.removePersistentDomain(forName: id)
        return
    }
    if interrupted || blocked {
        let policy: Hub.Policy = step.hasPrefix("phone") ? .phone : .desktop
        let profile = phone.profiles.active
        if interrupted {
            let renewal = Task { try await logins.restore(profile, policy: policy, transport: AccessFixture.self) }
            for _ in 0..<300 where AccessFixture.heldRenewal.withLock({ $0 == nil }) {
                try await Task.sleep(for: .milliseconds(10))
            }
            guard AccessFixture.heldRenewal.withLock({ $0 != nil }) else {
                renewal.cancel()
                throw HubError.stale
            }
        } else {
            do {
                let hub = try await logins.restore(profile, policy: policy, transport: AccessFixture.self)
                guard hub == nil else { throw HubError.stale }
            } catch HubError.access {}
            guard !logins.hasLogin(profile.id), AccessFixture.run.withLock({ $0.refreshes == 0 && $0.writes == 0 }) else {
                throw HubError.stale
            }
        }
        print("PASS \(step)")
        return
    }
    var space = phone.space
    #if os(macOS)
    let mac = ProfileSession(defaults: store, transport: AccessFixture.self, logins: logins)
    mac.space.inspector = .none
    if step.hasPrefix("mac-") && !restoring {
        var item = mac.active
        item.origin = try Origin(hubURL)
        mac.managedBrowser = approve
        try mac.apply(.save(item, connect: true), from: mac.ticket)
        space = mac.space
    } else if step.hasPrefix("mac-") {
        await mac.restore()
        space = mac.space
    }
    #endif
    if step.hasPrefix("phone-") && !restoring {
        phone.managedBrowser = approve
        phone.connect(hubURL)
        await phone.refreshConnection()
    } else if step.hasPrefix("phone-") {
        await phone.restore()
        await phone.refreshConnection()
    }
    for _ in 0..<300 where space.origin != nil && (!space.ready || space.refreshing) {
        try await Task.sleep(for: .milliseconds(10))
    }
    if outage {
        let profile = try Profiles.load(from: store).active
        guard space.ready, logins.hasLogin(profile.id) else { throw HubError.stale }
        AccessFixture.run.withLock { $0.scenario = "offline" }
        try await Task.sleep(for: .seconds(6))
        if step.hasSuffix("-offline-events") {
            do { _ = try await space.eventRequest(); throw HubError.stale }
            catch HubError.offline {}
        } else {
            await space.refresh(automatic: true)
            guard !space.ready else { throw HubError.stale }
        }
        let calls = AccessFixture.run.withLock { $0 }
        guard logins.hasLogin(profile.id), calls.grants == 1, calls.metadata == 2, calls.refreshes == 0,
              calls.writes == 0, space.origin == profile.origin else { throw HubError.stale }
        print("PASS \(step) login retained, no refresh submitted")
        return
    }
    let runs = AccessFixture.run.withLock { $0 }
    let configured = try Profiles.load(from: store).active
    if legacy {
        guard let priorPointer, store.string(forKey: "nativeLogin.v1.\(configured.id)") == priorPointer,
              !space.ready, logins.warning != nil, runs.registrations == 0, runs.grants == 0, runs.refreshes == 0,
              runs.rosterAttempts == 0, runs.writes == 0 else {
            print("FAIL \(step) replacement started before legacy protection")
            throw HubError.stale
        }
        print("PASS \(step) replacement deferred before provider access")
        return
    }
    if returning {
        logins.retryStorage()
        guard let priorPointer, store.string(forKey: "nativeLogin.v1.\(configured.id)") == priorPointer,
              !(store.stringArray(forKey: "pendingNativeLogout.v1") ?? []).contains(configured.id.uuidString),
              !(store.stringArray(forKey: "retiredNativeLogins.v1") ?? []).contains(priorPointer) else {
            print("FAIL \(step) lost or queued the saved login for deletion")
            throw HubError.stale
        }
    }
    if committing {
        // Restore the preferences actually visible before this replacement.
        store.set(priorPointer, forKey: "nativeLogin.v1.\(configured.id)")
    }
    let evidence = "\(step): profile=\(configured.origin != nil) saved=\(logins.hasLogin(configured.id)) ready=\(space.ready) sessions=\(space.data.sessions.count) browser=\(runs.grants) refresh=\(runs.refreshes) retry=\(phone.reconnecting) challenge=\(runs.rosterAttempts)"
    FileHandle.standardOutput.write(Data((evidence + "\n").utf8))
    guard (logins.warning != nil) == (replacing || accessOnly), space.ready,
          space.data.sessions.map(\.title) == ["North loop"], !space.isSample,
          runs.refreshes == (restoring ? 1 : 0), runs.writes == 0, runs.metadata == 1,
          runs.grants == (restoring ? 0 : 1) else { throw HubError.stale }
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
@MainActor private final class FixtureVault: LoginVault {
    var records = [UUID: Data]()
    var changes = [String]()
    var locked = false
    var failNextRead = false
    var unreadable: UUID?
    var rejectSave = false
    var throwAfterSave = false
    var lockAfterSave = false
    var failPublication = false
    var controls = [UUID: Data]()
    var rejectControl = false
    var rejectIndexRead = false
    var rejectIndexWrite = false
    func loadControl(_ profile: UUID) throws -> Data? {
        guard !rejectControl, !rejectIndexRead else { throw HubError.offline }
        return controls[profile]
    }
    func saveControl(_ data: Data, profile: UUID) throws {
        guard !rejectControl, !rejectIndexWrite else { throw HubError.offline }
        controls[profile] = data
    }
    func load(_ id: UUID) throws -> Data? {
        if failNextRead { failNextRead = false; throw HubError.offline }
        guard !locked, id != unreadable else { throw HubError.offline }
        return records[id]
    }
    func save(_ data: Data, id: UUID, paired: Bool) throws {
        guard !locked, !rejectSave else { throw HubError.offline }
        records[id] = data
        changes.append("saved")
        if failPublication { rejectIndexWrite = true }
        if lockAfterSave { locked = true; throw HubError.offline }
        if throwAfterSave { throw HubError.offline }
    }
    func remove(_ id: UUID) throws {
        guard !locked else { throw HubError.offline }
        records[id] = nil
        changes.append("removed")
    }

    func makeLegacy(_ slot: UUID, profile: UUID) throws {
        let envelope = try PropertyListSerialization.propertyList(from: records[slot]!, format: nil) as! [String: Any]
        var record = envelope["login"] as! [String: Any]
        record["generation"] = nil
        record["rotating"] = nil
        records[slot] = try PropertyListSerialization.data(fromPropertyList: record, format: .binary, options: 0)
        controls[profile] = nil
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

@MainActor private func indexedRetryChecks() async throws -> [String] {
    var failures = [String]()
    for scenario in ["indexed", "session-only", "marker-only", "replace", "logout", "revoked",
                     "readable-index", "readable-session"] {
        let suite = "local.synthetic.indexed.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        let vault = FixtureVault()
        func launch() -> PhoneModel {
            let phone = PhoneModel(store: defaults, transport: AccessFixture.self,
                                   logins: NativeLogins(defaults: defaults, vault: vault))
            phone.space.inspector = .none
            phone.managedBrowser = { _ in preconditionFailure("browser on automatic restore") }
            return phone
        }
        func connect(_ phone: PhoneModel, _ client: String, _ mode: String, failAfterDiscovery: Bool = false) async {
            AccessFixture.run.withLock { $0 = .init(scenario: mode, clientID: client) }
            phone.managedBrowser = { attempt in
                // Preflight saw the v2 index, but commit can no longer read it.
                if failAfterDiscovery { vault.rejectControl = true }
                return try approve(attempt)
            }
            phone.connect(hubURL)
            await phone.refreshConnection()
            precondition(phone.space.ready)
        }
        let phone = launch()
        await connect(phone, "public", "")
        let id = phone.profiles.active.id
        let original = vault.records
        let pointer = "nativeLogin.v1.\(id)"
        let slot = defaults.string(forKey: pointer)!
        vault.changes = []
        let readable = scenario.hasPrefix("readable-")
        vault.rejectSave = !readable
        if !readable && scenario != "marker-only" { await connect(phone, "public-b", "different-issuer") }
        vault.locked = !readable
        vault.rejectIndexWrite = readable
        let sessionOnly = scenario == "session-only" || scenario == "readable-session"
        let issuer = sessionOnly ? "different-issuer-session" : "different-issuer"
        await connect(phone, "public-c", issuer, failAfterDiscovery: !readable)
        precondition(vault.rejectControl == !readable)
        if vault.records != original || defaults.string(forKey: pointer) != slot {
            failures.append("\(scenario): lost prior registration before replacement")
            continue
        }
        vault.rejectControl = false
        vault.locked = false
        AccessFixture.run.withLock { $0 = .init() }
        for rejectSuspension in [true, false, false] {
            vault.rejectIndexWrite = rejectSuspension
            let fresh = launch()
            await fresh.restore()
            if fresh.space.origin != nil || fresh.reconnecting != rejectSuspension ||
                vault.records != original || !vault.changes.isEmpty || defaults.string(forKey: pointer) != slot ||
                !(defaults.stringArray(forKey: "retiredNativeLogins.v1") ?? []).isEmpty ||
                !(defaults.stringArray(forKey: "pendingNativeLogout.v1") ?? []).isEmpty {
                failures.append("\(scenario): failed to suspend without retiring the slot")
                break
            }
        }
        let calls = AccessFixture.run.withLock { $0 }
        if calls.rosterAttempts != 0 || calls.registrations != 0 || calls.refreshes != 0 || calls.writes != 0 {
            failures.append("\(scenario): attempted automatic access while unverified")
        }
        vault.rejectIndexWrite = false
        let recovery = launch()
        if scenario == "logout" {
            recovery.disconnect()
            if recovery.profiles.active.origin?.url.absoluteString != hubURL ||
                defaults.string(forKey: pointer) != nil || !vault.records.isEmpty {
                failures.append("suspended Disconnect did not preserve just the address")
            }
        } else if scenario == "replace" {
            vault.rejectSave = false
            await connect(recovery, "public-d", "different-issuer")
        } else {
            // A verified session-only return may use only the original registration on next launch.
            await connect(recovery, "public-e", "no-refresh")
        }
        vault.rejectSave = false
        let mode = scenario == "replace" ? "different-issuer" : scenario == "revoked" ? "revoked" : ""
        AccessFixture.run.withLock { $0 = .init(scenario: mode, clientID: scenario == "replace" ? "public-d" : "public") }
        let next = launch()
        await next.restore()
        if next.space.origin != nil { await next.refreshConnection() }
        let allowed = scenario != "logout" && scenario != "revoked"
        if next.space.ready != allowed || vault.records.isEmpty == allowed ||
            AccessFixture.run.withLock({ $0.refreshes != (scenario == "logout" ? 0 : 1) || $0.writes != 0 }) {
            failures.append("\(scenario): incorrect recovery")
        }
        next.disconnect()
    }
    return failures
}

@MainActor private func disconnectChecks() async throws -> [String] {
    var failures = [String]()
    for scenario in ["refusal", "legacy", "restart", "foreign", "locked-index", "reconnect", "prior-index",
                     "rollback-blocked", "rollback-indexed", "rollback-index-only", "rollback-reused", "rollback-current",
                     "rollback-old-block", "rollback-active-queue", "rollback-replace", "rollback-malformed",
                     "rollback-malformed-connect", "malformed", "malformed-restart", "malformed-reconnect"] {
        let suite = "local.synthetic.disconnect.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        let vault = FixtureVault()
        let owner = NativeLogins(defaults: defaults, vault: vault)
        let phone = PhoneModel(store: defaults, transport: AccessFixture.self, logins: owner)
        phone.space.inspector = .oracle
        phone.managedBrowser = approve
        let work = phone.profiles.active.id
        let personal = phone.profiles.items[1].id
        AccessFixture.run.withLock { $0 = .init() }
        phone.pick(personal)
        phone.connect(hubURL)
        await phone.refreshConnection()
        let other = vault.records
        precondition(other.count == 1)
        let otherSlot = other.keys.first!
        phone.pick(work)
        phone.connect(hubURL)
        await phone.refreshConnection()
        let key = "nativeLogin.v1.\(work)"
        let slot = UUID(uuidString: defaults.string(forKey: key)!)!
        let savedIndex = vault.controls[work]
        precondition(phone.space.ready && vault.records.count == 2)
        if scenario == "refusal" {
            #if !LEGACY_RELAUNCH
            AccessFixture.run.withLock { $0 = .init(scenario: "action-denied") }
            let target = phone.space.oracleTarget
            phone.space.edit("Synthetic question", for: target)
            await phone.space.submit(target)
            guard phone.space.origin == nil, phone.space.handoffOrigin != nil, owner.hasLogin(work),
                  phone.space.draft(target) == "Synthetic question", AccessFixture.run.withLock({ $0.writes == 1 })
            else { throw HubError.stale }
            if !phone.canDisconnect { failures.append("no Disconnect after refused write") }
            phone.disconnect()
            precondition(owner.hasLogin(work))
            phone.confirmChange()
            if phone.canDisconnect { failures.append("Disconnect still offered after logout") }
            #endif
        } else {
            // Legacy slots have no index; the preference alone cannot prove ownership.
            try vault.makeLegacy(slot, profile: work)
            if scenario == "foreign" { defaults.set(otherSlot.uuidString, forKey: key) }
            let malformed = scenario.contains("malformed")
            if malformed {
                vault.controls[work] = Data("not an index".utf8)
                let passive = NativeLogins(defaults: defaults, vault: vault)
                passive.retryStorage()
                precondition(vault.controls[work] == Data("not an index".utf8) && vault.records.count == 2)
            }
            vault.locked = true
            vault.rejectIndexWrite = malformed || ["locked-index", "rollback-blocked", "rollback-current"].contains(scenario)
            let locked = NativeLogins(defaults: defaults, vault: vault)
            locked.forget(work)
            locked.retryStorage()
            precondition(!locked.hasLogin(work) && vault.records.count == 2)
            if scenario.hasPrefix("rollback-") {
                let newer = scenario == "rollback-reused" ? slot : UUID()
                let otherIndex = vault.controls[personal]
                let original = vault.records[slot]!
                if scenario == "rollback-active-queue" {
                    // An intervening Connect carried the old queue forward. The rollback client
                    // then replaced that login and retired its slot, leaving the index behind.
                    vault.locked = false
                    vault.unreadable = slot
                    let interim = PhoneModel(store: defaults, transport: AccessFixture.self, logins: locked)
                    interim.managedBrowser = approve
                    interim.space.inspector = .none
                    interim.connect(hubURL)
                    await interim.refreshConnection()
                    let interimSlot = UUID(uuidString: defaults.string(forKey: key)!)!
                    precondition(interim.space.ready && interimSlot != slot)
                    vault.records[interimSlot] = nil
                    vault.unreadable = nil
                }
                vault.records[newer] = original
                defaults.set(newer.uuidString, forKey: key)
                if scenario == "rollback-index-only" { defaults.removeObject(forKey: "pendingNativeCleanup.v1") }
                if scenario == "rollback-old-block" {
                    // A previous client removed its indexed record but failed to publish the tombstone.
                    vault.controls[work] = savedIndex
                    vault.records[slot] = nil
                    defaults.removeObject(forKey: "pendingNativeCleanup.v1")
                    defaults.set([work.uuidString], forKey: "pendingNativeLogout.v1")
                }
                var profiles = try Profiles.load(from: defaults)
                try profiles.pick(personal)
                try profiles.save(to: defaults)
                vault.locked = false
                vault.rejectIndexWrite = false
                if scenario == "rollback-current" {
                    // An intervening client has its own authenticated index and generation.
                    defaults.removeObject(forKey: "pendingNativeLogout.v1")
                    let client = NativeLogins(defaults: defaults, vault: vault)
                    let hub = try await client.restore(profiles.items[0], policy: .phone, transport: AccessFixture.self)
                    guard let hub else { throw HubError.stale }
                    hub.close()
                    defaults.set([work.uuidString], forKey: "pendingNativeLogout.v1")
                }
                let replacement = vault.records[newer]!
                AccessFixture.run.withLock { $0 = .init() }
                if scenario == "rollback-malformed-connect" {
                    vault.rejectIndexWrite = true
                    let pending = NativeLogins(defaults: defaults, vault: vault)
                    let client = Hub(profiles.items[0].origin!, policy: .phone, transport: AccessFixture.self)
                    pending.remember(client, profile: profiles.items[0])
                    client.close()
                    if vault.records[newer] != replacement || defaults.string(forKey: key) != newer.uuidString {
                        failures.append("Connect during logout erased a newer rollback login")
                    }
                }
                for stage in ["locked", "index-failure", "unlock", "repeat"] {
                    vault.locked = stage == "locked"
                    vault.rejectIndexWrite = stage == "index-failure"
                    let retry = NativeLogins(defaults: defaults, vault: vault)
                    retry.retryStorage()
                    retry.retryStorage()
                    if vault.records[newer] != replacement || defaults.string(forKey: key) != newer.uuidString ||
                        vault.records[otherSlot] != other[otherSlot] || vault.controls[personal] != otherIndex {
                        failures.append("\(scenario): cleanup changed a current login at \(stage)")
                        break
                    }
                }
                vault.locked = false
                vault.rejectIndexWrite = false
                if newer != slot, vault.records[slot] != nil { failures.append("\(scenario): stale slot survived") }
                let fresh = NativeLogins(defaults: defaults, vault: vault)
                fresh.retryStorage()
                if scenario == "rollback-current" {
                    if !fresh.hasLogin(work) { failures.append("blocked retry tombstoned a newer index") }
                } else {
                    do {
                        if try await fresh.restore(profiles.items[0], policy: .phone, transport: AccessFixture.self) != nil {
                            failures.append("\(scenario): restored a divergent login")
                        }
                    } catch HubError.access {}
                    if fresh.hasLogin(work) || vault.records[newer] != replacement ||
                        defaults.string(forKey: key) != newer.uuidString {
                        failures.append("\(scenario): reconciliation consumed the rollback login")
                    }
                }
                if AccessFixture.run.withLock({ $0.refreshes != 0 || $0.rosterAttempts != 0 || $0.writes != 0 }) {
                    failures.append("\(scenario): cleanup contacted the provider")
                }
                #if !LEGACY_RELAUNCH
                if scenario == "rollback-replace" {
                    failures += try await rollbackReplacementChecks(profiles.items[0], slot: newer, other: otherSlot,
                                                                    original: vault)
                }
                #endif
                continue
            }
            if scenario == "prior-index" {
                // The previous version left only an index on disk. Work isn't visited on relaunch.
                defaults.removeObject(forKey: "pendingNativeCleanup.v1")
                var profiles = try Profiles.load(from: defaults)
                try profiles.pick(personal)
                try profiles.save(to: defaults)
            }
            let retry = ["legacy", "malformed"].contains(scenario) ? locked : NativeLogins(defaults: defaults, vault: vault)
            vault.rejectControl = scenario == "prior-index"
            if malformed {
                vault.rejectIndexRead = true
                vault.rejectIndexWrite = false
            }
            retry.retryStorage()
            vault.rejectIndexRead = false
            vault.rejectControl = false
            vault.locked = false
            if malformed {
                guard vault.controls[work] == Data("not an index".utf8), vault.records.count == 2,
                      defaults.stringArray(forKey: "pendingNativeLogout.v1")?.contains(work.uuidString) == true
                else { throw HubError.stale }
                vault.rejectIndexWrite = true
                if scenario == "malformed-reconnect" {
                    let replacement = PhoneModel(store: defaults, transport: AccessFixture.self, logins: retry)
                    replacement.space.inspector = .none
                    replacement.managedBrowser = approve
                    AccessFixture.run.withLock { $0 = .init(clientID: "public-b") }
                    replacement.connect(hubURL)
                    await replacement.refreshConnection()
                    precondition(replacement.space.ready && !retry.hasLogin(work))
                }
                retry.retryStorage()
                precondition(!retry.hasLogin(work))
            }
            vault.rejectIndexWrite = false
            if scenario == "reconnect" {
                vault.unreadable = slot
                let replacement = PhoneModel(store: defaults, transport: AccessFixture.self, logins: retry)
                replacement.managedBrowser = approve
                replacement.space.inspector = .none
                replacement.connect(hubURL)
                await replacement.refreshConnection()
                guard replacement.space.ready, vault.records.count == 3 else { throw HubError.stale }
                vault.unreadable = nil
                retry.retryStorage()
                if !retry.hasLogin(work) || vault.records.count != 2 || vault.records[slot] != nil {
                    failures.append("delayed removal missed the old slot or deleted the new login")
                }
                replacement.disconnect()
            }
            retry.retryStorage()
            retry.retryStorage()
            if malformed {
                let replacement = scenario == "malformed-reconnect"
                if defaults.stringArray(forKey: "pendingNativeLogout.v1")?.contains(work.uuidString) != false ||
                    vault.controls[work] == Data("not an index".utf8) || retry.hasLogin(work) != replacement ||
                    vault.records[slot] != nil || vault.records[otherSlot] != other[otherSlot] {
                    failures.append("\(scenario): logout did not recover after writes resumed")
                }
                if replacement {
                    if AccessFixture.run.withLock({ $0.grants != 1 || $0.refreshes != 0 || $0.writes != 0 }) {
                        failures.append("deferred login repeated a request")
                    }
                    retry.forget(work)
                }
            }
            if scenario == "prior-index" {
                var profiles = try Profiles.load(from: defaults)
                try profiles.pick(work)
                try profiles.save(to: defaults)
            }
            if scenario == "foreign" {
                if vault.records.count != 2 { failures.append("foreign pointer authorized removal") }
            } else if vault.records != other || retry.warning != nil {
                failures.append("\(scenario): unlock left the previous login behind")
            }
        }
        let reopened = NativeLogins(defaults: defaults, vault: vault)
        let fresh = PhoneModel(store: defaults, transport: AccessFixture.self, logins: reopened)
        await fresh.restore()
        if fresh.space.origin != nil || fresh.profiles.active.origin?.url.absoluteString != hubURL ||
            !reopened.hasLogin(personal) || vault.records[otherSlot] != other[otherSlot] ||
            AccessFixture.run.withLock({ $0.refreshes != 0 || $0.writes != (scenario == "refusal" ? 1 : 0) }) {
            failures.append("\(scenario): logout reopened, replayed or crossed profiles")
        }
        if scenario != "foreign", vault.records[slot] != nil { failures.append("\(scenario): retained disconnected slot") }
    }
    return failures
}

#if !LEGACY_RELAUNCH
@MainActor private func rollbackReplacementChecks(_ profile: Profile, slot: UUID, other: UUID,
                                                  original: FixtureVault) async throws -> [String] {
    var failures = [String]()
    for scenario in ["saved", "failed", "retry", "late", "locked", "unpublished", "publish-retry", "session",
                     "cancel", "logout", "new-pointer", "reused", "foreign", "rejected", "superseded",
                     "missing-at-start", "foreign-at-start", "renewing", "replacement", "replacement.v2",
                     "blocked-saved", "blocked-cancel", "blocked-logout", "blocked-superseded", "blocked-reused",
                     "blocked-new-pointer", "blocked-changed-back", "blocked-terminated"] {
        let blocked = scenario.hasPrefix("blocked-")
        let step = blocked ? String(scenario.dropFirst("blocked-".count)) : scenario
        let suite = "local.synthetic.swap.\(UUID())"
        let defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        let vault = FixtureVault()
        vault.records = original.records
        vault.controls = original.controls
        let key = "nativeLogin.v1.\(profile.id)"
        defaults.set(slot.uuidString, forKey: key)
        if blocked {
            defaults.set([profile.id.uuidString], forKey: "pendingNativeLogout.v1")
            vault.rejectIndexWrite = true
        }
        let owner = NativeLogins(defaults: defaults, vault: vault)
        let client = Hub(profile.origin!, policy: .phone, transport: AccessFixture.self)
        defer { client.close() }
        if step == "missing-at-start" { vault.records[slot] = nil }
        if step == "foreign-at-start" { defaults.set(other.uuidString, forKey: key) }
        let marked = ["renewing", "replacement", "replacement.v2"].contains(step)
        if marked { defaults.set(true, forKey: "\(step).\(slot)") }
        let accepted = owner.remember(client, profile: profile)
        if marked {
            if accepted || owner.warning?.contains("Disconnect") != true || vault.records != original.records {
                failures.append("\(step): did not stop before sign-in with a recovery action")
            }
            owner.forget(profile.id)
            if vault.records[slot] != nil || vault.records[other] != original.records[other] {
                failures.append("\(step): marker cleanup crossed profiles")
            }
            continue
        }
        if step.hasSuffix("-at-start") {
            if !accepted || defaults.object(forKey: key) != nil || vault.records[other] != original.records[other] {
                failures.append("\(step): unusable pointer blocked a fresh Connect")
            }
            continue
        }
        precondition(accepted)
        client.enableLogin(current: { true }, open: approve)
        let mode = step == "session" ? "no-refresh" : step == "cancel" ? "cancel" : ""
        AccessFixture.run.withLock { $0 = .init(scenario: mode, clientID: "public-b") }
        vault.rejectSave = !blocked && !["saved", "late", "locked", "unpublished", "publish-retry"].contains(step)
        vault.throwAfterSave = step == "late"
        vault.lockAfterSave = step == "locked"
        vault.failPublication = step == "unpublished" || step == "publish-retry"
        do { _ = try await client.snapshot() }
        catch HubError.managedCancelled where step == "cancel" {}
        if blocked {
            for _ in 0..<3 { owner.retryStorage() }
            if vault.records != original.records || !vault.changes.isEmpty || owner.hasLogin(profile.id) {
                failures.append("\(scenario): saved or authorized before the logout index was durable")
            }
            if step == "changed-back" {
                defaults.set(other.uuidString, forKey: key)
                owner.retryStorage()
                defaults.set(slot.uuidString, forKey: key)
            }
        }
        if step == "rejected" {
            AccessFixture.run.withLock { $0.scenario = "reject-candidate" }
            do { _ = try await client.computers(); failures.append("rejected candidate succeeded") }
            catch HubError.managedRefused, HubError.offline {}
        }
        if step == "logout" { owner.forget(profile.id) }
        if step == "foreign" { defaults.set(other.uuidString, forKey: key) }
        if step == "reused" { vault.records[slot] = original.records[other] }
        if step == "new-pointer" {
            let newer = UUID()
            vault.records[newer] = vault.records.removeValue(forKey: slot)
            defaults.set(newer.uuidString, forKey: key)
        }
        if step == "superseded" {
            let next = Hub(profile.origin!, policy: .phone, transport: AccessFixture.self)
            precondition(owner.remember(next, profile: profile))
            next.close()
        }
        let expected = vault.records
        let pointer = defaults.string(forKey: key)
        vault.locked = false
        vault.lockAfterSave = false
        vault.throwAfterSave = false
        vault.rejectSave = step == "failed"
        if step != "unpublished" { vault.rejectIndexWrite = false; vault.failPublication = false }
        if step != "terminated" {
            owner.retryStorage()
            owner.retryStorage()
        }
        if blocked, AccessFixture.run.withLock({ $0.grants != (step == "cancel" ? 0 : 1) ||
            $0.refreshes != 0 || $0.writes != 0 || $0.registrations != 1 }) {
            failures.append("\(scenario): storage retry repeated a provider request")
        }
        let committed = ["saved", "retry", "late", "locked", "publish-retry"].contains(step)
        let restart = NativeLogins(defaults: defaults, vault: vault)
        vault.rejectIndexWrite = false
        restart.retryStorage()
        let actual = defaults.string(forKey: key)
        if committed {
            if vault.records.count != 2 || vault.records[slot] == original.records[slot] ||
                actual != slot.uuidString || vault.changes != ["saved"] {
                failures.append("\(scenario): did not replace exactly one credential")
            }
        } else if actual != pointer || vault.records != expected ||
                    (["failed", "session", "cancel", "rejected"].contains(step) &&
                     (vault.records != original.records || actual != slot.uuidString)) {
            failures.append("\(scenario): lost or changed the preserved registration")
        }
        if step == "unpublished", vault.records[slot] == original.records[slot] {
            failures.append("publication interruption did not follow the secure write")
        }
        AccessFixture.run.withLock { $0 = .init(clientID: "public-b") }
        let reopened: Hub?
        do { reopened = try await restart.restore(profile, policy: .phone, transport: AccessFixture.self) }
        catch HubError.access { failures.append("\(step): lost registration during reconciliation"); reopened = nil }
        reopened?.close()
        if (reopened != nil) != committed || vault.records[other] != original.records[other] ||
            AccessFixture.run.withLock({ $0.refreshes != (committed ? 1 : 0) || $0.grants != 0 || $0.writes != 0 }) {
            failures.append("\(scenario): incorrect automatic access")
        }
        if !["foreign", "reused"].contains(step) {
            restart.forget(profile.id)
            restart.retryStorage()
            if vault.records.count != 1 || vault.records[other] != original.records[other] {
                failures.append("\(step): explicit logout leaked or crossed profiles")
            }
        }
    }
    return failures
}

#endif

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
        do { _ = try await renewal.value; failures.append("\(scenario) unexpectedly authorized events") }
        catch HubError.offline where scenario != "post-offline" {}
        catch HubError.stale where scenario == "held-metadata" {}
        catch HubError.managedRefused where scenario == "post-offline" {}
        catch { failures.append("\(scenario) incorrect error") }
        let calls = AccessFixture.run.withLock { $0 }
        if calls.metadata != 2 || calls.refreshes != (scenario == "post-offline" ? 1 : 0) ||
            calls.registrations != 1 || calls.grants != 1 || calls.writes != 0 {
            failures.append("\(scenario) metadata=\(calls.metadata) refreshes=\(calls.refreshes)")
        }
        if scenario == "post-offline" || scenario == "held-metadata" {
            logins.retryStorage()
            if logins.hasLogin(item.id) || !vault.records.isEmpty { failures.append("\(scenario) revived login") }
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
            throw HubError.stale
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
            #if !LEGACY_RELAUNCH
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
            #endif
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
            } catch HubError.managedRefused where outcome == "post-offline" || outcome == "revoked" {
                do { _ = try await space.eventRequest(); failures.append("\(label) reused an invalid grant") }
                catch HubError.managedRefused {}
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
        [("redirect", "/api/computers"), ("html", "/api/computers"), ("redirect", "/api/sessions"),
         ("html", "/api/sessions"), ("access-login", optional), ("unreachable", "")]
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
            else { throw HubError.stale }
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
        else { throw HubError.stale }
        AccessFixture.run.withLock { $0 = .init(scenario: "concurrent", redirectPath: "/api/manager") }
        let pending = Task { try await client.snapshot() }
        for _ in 0..<300 where AccessFixture.run.withLock({ $0.held == nil }) {
            try await Task.sleep(for: .milliseconds(10))
        }
        guard let release = AccessFixture.run.withLock({ run in defer { run.held = nil }; return run.held })
        else { throw HubError.stale }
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
        guard let restored = try await restart.restore(profile, policy: .phone, transport: AccessFixture.self,
                                                       pairing: { _, _ in binding }) else { throw HubError.stale }
        for path in ["/api/computers", "/api/sessions"] {
            AccessFixture.run.withLock { $0.scenario = "protected-redirect"; $0.redirectPath = path }
            do { _ = try await restored.snapshot(); failures.append("protected redirect accepted") }
            catch HubError.offline {}
        }
        AccessFixture.run.withLock { $0.scenario = tunnel ? "tunnel" : ""; $0.redirectPath = nil }
        _ = try await restored.snapshot()
        let run = AccessFixture.run.withLock { $0 }
        if !restart.hasLogin(profile.id) || run.writes != 0 || run.refreshes != (tunnel ? 0 : 1) {
            failures.append("redirect invalidated protected restore")
        }
        restored.close()
        restart.forget(profile.id)
    }
    return failures
}

@MainActor private func transitionChecks() async throws -> [String] {
    let suite = "local.synthetic.transitions.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    var failures = try await indexedRetryChecks()
    failures += try await directRestoreChecks()
    failures += try await disconnectChecks()
    failures += try await offlineRenewalChecks()
    failures += try await eventRecoveryChecks()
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
    for scenario in ["transient", "portal", "rate-limited", "unknown-400", "truncated", "not-sent"] {
        let owner = NativeLogins(defaults: defaults, vault: vault)
        let phone = launch(owner)
        phone.managedBrowser = approve
        AccessFixture.run.withLock { $0 = .init() }
        phone.connect(hubURL)
        await phone.refreshConnection()
        precondition(phone.space.ready)
        AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
        let restored = launch(NativeLogins(defaults: defaults, vault: vault))
        await restored.restore()
        let retryable = scenario == "not-sent"
        if restored.reconnecting != retryable { failures.append("\(scenario) retryability") }
        AccessFixture.run.withLock { $0.scenario = "" }
        let next = launch(NativeLogins(defaults: defaults, vault: vault))
        await next.restore()
        if next.space.origin != nil { await next.refreshConnection() }
        let run = AccessFixture.run.withLock { $0 }
        if next.space.ready != retryable || run.refreshes != (retryable ? 2 : 1) || run.writes != 0 {
            failures.append("\(scenario) resumed=\(next.space.ready) attempts=\(run.refreshes)")
        }
        next.disconnect()
    }
    for scenario in ["index-return", "session-only-return", "first-read-return", "locked-return", "locked-session-return",
                     "retry-return", "index-away", "locked-away", "retry-away", "locked-roundtrip", "unavailable-away",
                     "reject-candidate", "held-rejection", "reject-same", "disconnect"] {
        let owner = NativeLogins(defaults: defaults, vault: vault)
        let phone = launch(owner)
        phone.managedBrowser = approve
        func connect(_ client: String, _ mode: String = "") async {
            AccessFixture.run.withLock { $0 = .init(scenario: mode, clientID: client) }
            phone.connect(hubURL)
            await phone.refreshConnection()
            precondition(phone.space.ready)
        }
        await connect("public")
        let saved = vault.records
        let id = phone.profiles.active.id
        vault.rejectSave = true
        if scenario.hasSuffix("-return") {
            await connect("public-b", "different-issuer")
            vault.rejectIndexWrite = true
            vault.failNextRead = scenario == "first-read-return"
            vault.locked = scenario.hasPrefix("locked") || scenario == "retry-return"
            await connect("public-c", scenario.contains("session") ? "no-refresh" : "")
            vault.locked = true
            owner.retryStorage()
            vault.locked = false
            if vault.records != saved || defaults.string(forKey: "nativeLogin.v1.\(id)") != saved.keys.first?.uuidString ||
                (defaults.stringArray(forKey: "pendingNativeLogout.v1") ?? []).contains(id.uuidString) ||
                !(defaults.stringArray(forKey: "retiredNativeLogins.v1") ?? []).isEmpty {
                failures.append("\(scenario) lost or queued original slot")
            }
            vault.rejectIndexWrite = false
            if scenario == "retry-return" {
                vault.rejectSave = false
                owner.retryStorage()
                if vault.records == saved || owner.warning != nil { failures.append("verified retry did not commit") }
            } else {
                let restart = launch(NativeLogins(defaults: defaults, vault: vault))
                AccessFixture.run.withLock { $0 = .init() }
                await restart.restore()
                if restart.space.origin != nil || vault.records != saved ||
                    AccessFixture.run.withLock({ $0.refreshes != 0 || $0.rosterAttempts != 0 }) {
                    failures.append("\(scenario) resumed or deleted despite issuer mismatch")
                }
                await connect("public-d")
            }
        } else if scenario.hasSuffix("-away") || scenario == "locked-roundtrip" {
            vault.rejectIndexWrite = true
            vault.locked = scenario != "index-away"
            if scenario == "unavailable-away" {
                vault.rejectControl = true
                let other = launch(NativeLogins(defaults: defaults, vault: vault))
                other.managedBrowser = approve
                AccessFixture.run.withLock { $0 = .init(scenario: "different-issuer", clientID: "public-b") }
                other.connect(hubURL)
                await other.refreshConnection()
                if other.space.ready || AccessFixture.run.withLock({ $0.grants != 0 || $0.rosterAttempts != 0 }) {
                    failures.append("unverified format started an interactive sign-in")
                }
                vault.rejectControl = false
            } else {
                await connect("public-b", "different-issuer")
            }
            if scenario == "locked-roundtrip" { await connect("public-c") }
            if vault.locked && (vault.records != saved || defaults.string(forKey: "nativeLogin.v1.\(id)") == nil) {
                failures.append("\(scenario) removed while locked")
            }
            vault.locked = false
            vault.rejectIndexWrite = false
            if scenario == "retry-away" {
                vault.rejectSave = false
                owner.retryStorage()
                if vault.records == saved || owner.warning != nil { failures.append("issuer switch retry did not commit") }
            }
        } else {
            if scenario == "reject-same" { vault.rejectSave = false }
            await connect(scenario == "reject-same" ? "public" : "public-b")
            if scenario == "disconnect" { phone.disconnect() }
            else if scenario == "held-rejection" {
                AccessFixture.run.withLock { $0.scenario = scenario }
                let poll = Task { await phone.space.refresh() }
                for _ in 0..<300 where AccessFixture.heldRenewal.withLock({ $0 == nil }) {
                    try await Task.sleep(for: .milliseconds(5))
                }
                let release = AccessFixture.heldRenewal.withLock { held in defer { held = nil }; return held }
                guard let release else { throw HubError.stale }
                vault.locked = true
                release()
                await poll.value
                vault.locked = false
            } else {
                AccessFixture.run.withLock { $0.scenario = "reject-candidate" }
                await phone.space.refresh(automatic: false)
                await phone.restore()
                if phone.space.ready || AccessFixture.run.withLock({ $0.refreshes != 1 || $0.writes != 0 }) {
                    failures.append("\(scenario) remained connected or retried")
                }
            }
        }
        vault.rejectSave = false
        if !scenario.hasSuffix("-return") && !scenario.hasSuffix("-away") && scenario != "locked-roundtrip" {
            owner.retryStorage()
        }
        let fresh = NativeLogins(defaults: defaults, vault: vault)
        let next = launch(fresh)
        AccessFixture.run.withLock {
            $0 = .init()
            if scenario == "retry-return" { $0.clientID = "public-c" }
            if scenario == "retry-away" { $0 = .init(scenario: "different-issuer", clientID: "public-b") }
        }
        await next.restore()
        if next.space.origin != nil { await next.refreshConnection() }
        let allowed = scenario.hasSuffix("-return") || scenario == "retry-away" || scenario == "locked-roundtrip" ||
            scenario == "unavailable-away" ||
            scenario == "reject-candidate" || scenario == "held-rejection"
        if next.space.ready != allowed || AccessFixture.run.withLock({ $0.refreshes != (allowed ? 1 : 0) || $0.writes != 0 }) {
            failures.append("\(scenario) wrong registration on restart")
        }
        fresh.forget(id)
    }
    AccessFixture.run.withLock { $0 = .init() }
    let hub = Hub(try Origin(hubURL), transport: AccessFixture.self)
    defer { hub.close() }
    hub.enableLogin(current: { true }, open: approve)
    _ = try await hub.snapshot()
    AccessFixture.run.withLock { $0.scenario = "transient" }
    for _ in 0..<2 {
        do { _ = try await hub.eventRequest(replacing: "Bearer oauth:first"); failures.append("ambiguous event accepted") }
        catch HubError.managedRefused {}
    }
    if AccessFixture.run.withLock({ $0.refreshes != 1 || $0.writes != 0 }) {
        failures.append("unpersisted event renewal replayed after gateway error")
    }
    return failures
}

#if os(macOS)
@MainActor private func rollbackChecks() async throws {
    let suite = "local.synthetic.rollback." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    var profiles = try Profiles.load(from: defaults)
    var first = profiles.active
    first.origin = try Origin(hubURL)
    try profiles.update(first)
    var second = profiles.items[1]
    second.origin = first.origin
    func key(_ profile: Profile) -> String { "nativeLogin.v1.\(profile.id)" }
    func connect(_ profile: Profile, store: NativeLogins, scenario: String = "") async throws {
        AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
        let client = Hub(profile.origin!, policy: .phone, transport: AccessFixture.self)
        defer { client.close() }
        store.remember(client, profile: profile)
        client.enableLogin(current: { true }, open: approve)
        _ = try await client.snapshot()
    }
    let secondOwner = NativeLogins(defaults: defaults, vault: vault)
    try await connect(second, store: secondOwner)
    let other = UUID(uuidString: defaults.string(forKey: key(second))!)!
    let otherRecord = vault.records[other]
    for change in ["missing", "replaced", "foreign", "foreign-connect", "b102", "malformed", "missing-index",
                   "renewing", "different-issuer", "retired", "unreadable", "retry-after-logout"] {
        let owner = NativeLogins(defaults: defaults, vault: vault)
        try await connect(first, store: owner)
        let slot = UUID(uuidString: defaults.string(forKey: key(first))!)!
        switch change {
        case "missing": defaults.removeObject(forKey: key(first))
        case "replaced": defaults.set(UUID().uuidString, forKey: key(first))
        case "foreign", "foreign-connect":
            defaults.set(other.uuidString, forKey: key(first))
            if change == "foreign-connect" { vault.controls[first.id] = nil }
        case "b102":
            var old = try PropertyListSerialization.propertyList(from: vault.controls[first.id]!, format: nil) as! [String: Any]
            old["version"] = nil
            vault.controls[first.id] = try PropertyListSerialization.data(fromPropertyList: old, format: .binary, options: 0)
            defaults.removeObject(forKey: key(first))
        case "malformed": vault.controls[first.id] = Data("unknown".utf8)
        case "missing-index": vault.controls[first.id] = nil
        case "renewing": defaults.set(true, forKey: "renewing.\(slot)")
        case "different-issuer": defaults.set(Data(repeating: 1, count: 32), forKey: "replacement.v2.\(slot)")
        case "retired": defaults.set([slot.uuidString], forKey: "retiredNativeLogins.v1")
        case "unreadable":
            vault.unreadable = slot
            owner.forget(first.id)
        default:
            vault.rejectSave = true
            try await connect(first, store: owner)
            defaults.removeObject(forKey: key(first))
            vault.rejectSave = false
            owner.retryStorage()
        }
        AccessFixture.run.withLock { $0 = .init() }
        let fresh = NativeLogins(defaults: defaults, vault: vault)
        if change != "foreign-connect" {
            do {
                let result = try await fresh.restore(first, policy: .phone, transport: AccessFixture.self)
                precondition(result == nil)
            } catch HubError.access {}
            precondition(!fresh.hasLogin(first.id) && defaults.object(forKey: key(first)) == nil)
            AccessFixture.run.withLock { precondition($0.rosterAttempts == 0 && $0.refreshes == 0) }
        }
        try await connect(first, store: fresh)
        guard let current = defaults.string(forKey: key(first)), current != slot.uuidString,
              vault.records[other] == otherRecord else {
            print("FAIL rollback slot ownership: \(change)")
            exit(1)
        }
        fresh.forget(first.id)
        precondition(vault.records[other] == otherRecord && fresh.hasLogin(second.id))
        // Only the test knows the original slot when both references are lost.
        vault.records[slot] = nil
    }
    defaults.set(other.uuidString, forKey: key(first))
    vault.controls[first.id] = nil
    vault.locked = true
    vault.rejectIndexWrite = true
    let unknown = NativeLogins(defaults: defaults, vault: vault)
    do {
        try await connect(first, store: unknown, scenario: "different-issuer")
        preconditionFailure("started a replacement for an unverified slot")
    } catch HubError.stale {}
    AccessFixture.run.withLock { precondition($0.rosterAttempts == 0 && $0.grants == 0) }
    vault.locked = false
    vault.rejectIndexWrite = false
    let reopened = NativeLogins(defaults: defaults, vault: vault)
    AccessFixture.run.withLock { $0 = .init() }
    do {
        guard let client = try await reopened.restore(second, policy: .phone, transport: AccessFixture.self) else {
            throw HubError.access
        }
        client.close()
    } catch HubError.access {
        print("FAIL unverifiable profile wrote a veto on another profile's grant")
        exit(1)
    }
    reopened.forget(first.id)
    secondOwner.forget(second.id)
    precondition(vault.records.isEmpty)
    print("PASS rollback ownership, prior-format refusal, stale retry and independent profile cleanup")
}

@MainActor private func managedReplacementChecks() async throws {
    let suite = "local.synthetic.registration." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    var profiles = try Profiles.load(from: defaults)
    var profile = profiles.active
    let origin = try Origin(hubURL)
    profile.origin = origin
    try profiles.update(profile)
    try profiles.save(to: defaults)
    var failures = [String]()
    for scenario in ["restart", "repeat", "retry", "legacy", "legacy-mismatch", "changed-team",
                     "revoked", "disconnect", "interrupted", "origin", "method", "issuer-change", "repeat-switch"] {
        let logins = NativeLogins(defaults: defaults, vault: vault)
        func connect(_ clientID: String, using setup: String = "") async throws {
            AccessFixture.run.withLock { $0 = .init(scenario: setup, clientID: clientID) }
            let hub = Hub(origin, policy: .phone, transport: AccessFixture.self)
            defer { hub.close() }
            logins.remember(hub, profile: profile)
            hub.enableLogin(current: { true }, open: approve)
            _ = try await hub.snapshot()
        }
        try await connect("public", using: scenario == "method" ? "direct" : "")
        let original = vault.records
        precondition(original.count == 1)
        let saved = original.keys.first!
        if scenario.hasPrefix("legacy") || scenario == "interrupted" {
            try vault.makeLegacy(saved, profile: profile.id)
            defaults.set(saved.uuidString, forKey: "nativeLogin.v1.\(profile.id)")
        }
        if scenario.hasPrefix("legacy") {
            let registration = scenario == "legacy" ? "public" : "other"
            let prior = Data("\(saved)|managed|\(team)|\(registration)".utf8)
            defaults.set(Data(SHA256.hash(data: prior)), forKey: "replacement.\(saved)")
        }
        if scenario == "interrupted" { defaults.set(true, forKey: "renewing.\(saved)") }
        let preserved = vault.records
        vault.changes = []
        vault.rejectSave = true
        if scenario == "legacy" {
            do {
                try await connect("public-b")
                preconditionFailure("contacted the provider before protecting the legacy record")
            } catch HubError.stale {}
            AccessFixture.run.withLock { precondition($0.rosterAttempts == 0 && $0.grants == 0) }
        } else {
            try await connect("public-b", using: scenario == "issuer-change" ? "different-issuer" : "")
        }
        if scenario == "repeat" { try await connect("public-c") }
        logins.retryStorage()
        if ["legacy-mismatch", "interrupted"].contains(scenario) {
            precondition(vault.records[saved] == nil, "ineligible legacy grant retained")
        } else if vault.records != preserved || !vault.changes.isEmpty {
            failures.append("\(scenario): prior login retired before save")
        }
        if scenario == "repeat-switch" {
            try await connect("public-c", using: "different-issuer")
            precondition(vault.records == preserved)
        }
        vault.rejectSave = false
        if scenario == "disconnect" { logins.forget(profile.id); logins.retryStorage() }
        if scenario == "retry" {
            logins.retryStorage()
            precondition(vault.changes == ["saved"] && vault.records.count == 1 && vault.records[saved] != preserved[saved])
        }
        let fresh = NativeLogins(defaults: defaults, vault: vault)
        var other = profiles.items[1]
        other.origin = origin
        let foreign = try await fresh.restore(other, policy: .phone, transport: AccessFixture.self)
        precondition(foreign == nil)
        var selected = profile
        if scenario == "origin" { selected.origin = try Origin("https://other.example") }
        AccessFixture.run.withLock { $0 = .init(scenario: scenario, clientID: scenario == "retry" ? "public-b" : "public") }
        let shouldRestore = ["restart", "repeat", "retry", "legacy"].contains(scenario)
        var ready = false
        do {
            if let restored = try await fresh.restore(selected, policy: .phone, transport: AccessFixture.self) {
                defer { restored.close() }
                ready = try await restored.snapshot().sessions.map(\.title) == ["North loop"]
            }
        } catch HubError.access, HubError.managedRefused {}
        let run = AccessFixture.run.withLock { $0 }
        if ready != shouldRestore || run.refreshes != (shouldRestore || scenario == "revoked" ? 1 : 0) ||
            run.registrations != 0 || run.grants != 0 || run.writes != 0 {
            failures.append("\(scenario): ready=\(ready), renewals=\(run.refreshes)")
        }
        fresh.forget(profile.id)
        precondition(vault.records.isEmpty)
    }
    if !failures.isEmpty { print("FAIL managed replacement: \(failures)"); exit(1) }
    print("PASS dynamic OAuth registration replacement, original renewal pairing, secure retry and scoped refusal")
}

@MainActor private func durableReplacementChecks() async throws {
    let suite = "local.synthetic.durability." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    var profiles = try Profiles.load(from: defaults)
    var profile = profiles.active
    let origin = try Origin(hubURL)
    profile.origin = origin
    try profiles.update(profile)
    try profiles.save(to: defaults)
    var failures = [String]()
    for scenario in ["rotation", "late-after-commit", "lost-defaults", "issuer-return", "issuer-restart", "no-refresh",
                     "disconnect", "index-unavailable", "lost-reply", "invalid-reply", "unreadable",
                     "locked-rotation", "uncommitted-rotation"] {
        var logins = NativeLogins(defaults: defaults, vault: vault)
        func connect(_ clientID: String, using setup: String = "") async throws {
            AccessFixture.run.withLock { $0 = .init(scenario: setup, clientID: clientID) }
            let hub = Hub(origin, policy: .phone, transport: AccessFixture.self)
            defer { hub.close() }
            logins.remember(hub, profile: profile)
            hub.enableLogin(current: { true }, open: approve)
            _ = try await hub.snapshot()
        }
        try await connect("public")
        let before = defaults.persistentDomain(forName: suite)!
        switch scenario {
        case "rotation", "late-after-commit":
            AccessFixture.run.withLock { $0 = .init(scenario: "held-renewal") }
            let rotating = Task { try await logins.restore(profile, policy: .phone, transport: AccessFixture.self) }
            for _ in 0..<300 where AccessFixture.heldRenewal.withLock({ $0 == nil }) {
                try await Task.sleep(for: .milliseconds(5))
            }
            let release = AccessFixture.heldRenewal.withLock { held in defer { held = nil }; return held }
            guard let release else { throw HubError.stale }
            vault.rejectSave = scenario == "rotation"
            vault.throwAfterSave = scenario == "late-after-commit"
            try await connect("public-b")
            vault.rejectSave = false
            vault.throwAfterSave = false
            release()
            do { try await rotating.value?.close() }
            catch HubError.stale, HubError.managedRefused {}
        case "lost-defaults":
            try await connect("public-b")
            defaults.setPersistentDomain(before, forName: suite)
        case "issuer-return", "issuer-restart":
            vault.rejectSave = true
            try await connect("public-b", using: "different-issuer")
            if scenario == "issuer-restart" {
                logins = NativeLogins(defaults: defaults, vault: vault)
                do {
                    let denied = try await logins.restore(profile, policy: .phone, transport: AccessFixture.self)
                    precondition(denied == nil)
                } catch HubError.access {}
                precondition(!logins.hasLogin(profile.id))
                AccessFixture.run.withLock { precondition($0.refreshes == 0) }
            }
            try await connect("public-c")
            vault.rejectSave = false
        case "disconnect", "index-unavailable":
            vault.locked = scenario == "disconnect"
            vault.rejectControl = scenario == "index-unavailable"
            logins.forget(profile.id)
            defaults.setPersistentDomain(before, forName: suite)
            vault.locked = false
            vault.rejectControl = false
        case "lost-reply", "invalid-reply", "unreadable", "locked-rotation", "uncommitted-rotation":
            AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
            vault.rejectControl = scenario == "unreadable"
            vault.rejectSave = scenario == "locked-rotation"
            if scenario == "uncommitted-rotation" { vault.throwAfterSave = true }
            do {
                let unexpected = try await logins.restore(profile, policy: .phone, transport: AccessFixture.self)
                unexpected?.close()
                failures.append("\(scenario): did not stop")
            } catch HubError.offline, HubError.managedRefused, HubError.access {}
            let attempts = AccessFixture.run.withLock { $0.refreshes }
            if attempts != (scenario.hasSuffix("-reply") ? 1 : 0) { failures.append("\(scenario): unsafe rotation") }
            vault.rejectControl = false
            vault.rejectSave = false
            vault.throwAfterSave = false
            defaults.setPersistentDomain(before, forName: suite)
        default:
            try await connect("public-b", using: "no-refresh")
        }
        let fresh = NativeLogins(defaults: defaults, vault: vault)
        let shouldRestore = !["disconnect", "index-unavailable", "lost-reply", "invalid-reply", "uncommitted-rotation"].contains(scenario)
        AccessFixture.run.withLock {
            $0 = .init(scenario: scenario == "rotation" ? "restore-events" : "",
                       clientID: ["lost-defaults", "late-after-commit"].contains(scenario) ? "public-b" : "public")
        }
        var restored = false
        do {
            if let client = try await fresh.restore(profile, policy: .phone, transport: AccessFixture.self) {
                defer { client.close() }
                restored = try await client.snapshot().sessions.map(\.title) == ["North loop"]
            }
        } catch HubError.access, HubError.managedRefused {}
        let run = AccessFixture.run.withLock { $0 }
        if restored != shouldRestore || run.refreshes != (shouldRestore ? 1 : 0) || run.writes != 0 || run.grants != 0 || run.registrations != 0 {
            failures.append(scenario)
        }
        fresh.forget(profile.id)
        precondition(vault.records.isEmpty)
    }
    if !failures.isEmpty { print("FAIL durable login: \(failures)"); exit(1) }
    print("PASS older rotation, late completion, stale defaults, issuer return, access-only replacement and replay prevention")
}

@MainActor private func replacementChecks() async throws -> [String] {
    let suite = "local.synthetic.replace." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    var profiles = try Profiles.load(from: defaults)
    var profile = profiles.active
    profile.origin = try Origin("https://test-work-4317.usw2.devtunnels.ms")
    try profiles.update(profile)
    try profiles.save(to: defaults)
    let tunnel = profile.origin!.tunnel!
    let first = Data(repeating: 4, count: 32)
    let second = Data(repeating: 8, count: 32)
    let bytes = Data("synthetic.fixture.only".utf8)
    var problems = [String]()
    func connect(_ logins: NativeLogins, account: Data) async throws -> Hub {
        let grant = try TunnelGrant(tunnel, data: bytes, account: account)
        let hub = Hub(grant: grant, transport: AccessFixture.self)
        logins.remember(hub, profile: profile)
        _ = try await hub.snapshot()
        return hub
    }
    for scenario in ["restart", "retry", "disconnect", "revoke", "account", "list", "revoked-list"] {
        AccessFixture.run.withLock { $0 = .init(scenario: "tunnel") }
        let logins = NativeLogins(defaults: defaults, vault: vault)
        let initial = try await connect(logins, account: first)
        let old = vault.records
        precondition(old.count == 1)
        if scenario.hasSuffix("list") {
            AccessFixture.run.withLock { state in
                state.denyTunnelList = true
                state.tunnelReads = []
                if scenario == "revoked-list" { state.scenario = "revoked-tunnel" }
            }
            do { _ = try await initial.snapshot(automatic: true); preconditionFailure("denied roster accepted") }
            catch HubError.response(401), HubError.access {}
            let calls = AccessFixture.run.withLock { $0.tunnelReads }
            if calls != ["/api/sessions", "/api/computers"] { problems.append("\(scenario) reads: \(calls)") }
            if logins.hasLogin(profile.id) != (scenario == "list") { problems.append("\(scenario) login state") }
            AccessFixture.run.withLock { $0 = .init(scenario: "tunnel") }
            if scenario == "list", (try? await initial.snapshot(automatic: true).sessions.count) != 1 {
                problems.append("tunnel failed to recover")
            }
            initial.close()
            logins.forget(profile.id)
            continue
        }
        initial.close()
        vault.rejectSave = true
        let replacement = try await connect(logins, account: scenario == "account" ? second : first)
        precondition(logins.warning != nil)
        if scenario != "account", vault.records != old { problems.append("\(scenario) discarded prior login") }
        if scenario == "disconnect" { logins.forget(profile.id) }
        if scenario == "revoke" {
            AccessFixture.run.withLock { $0.scenario = "revoked-tunnel" }
            do { _ = try await replacement.computers(); preconditionFailure("revoked roster accepted") }
            catch HubError.access {}
        }
        replacement.close()
        vault.rejectSave = false
        if ["retry", "disconnect", "revoke"].contains(scenario) { logins.retryStorage() }
        if scenario == "retry", vault.changes.last != "saved" || vault.records.count != 1 {
            problems.append("retry did not replace login")
        }
        let restarted = NativeLogins(defaults: defaults, vault: vault)
        let shouldRestore = ["restart", "retry"].contains(scenario)
        let reopened: Hub?
        do {
            reopened = try await restarted.restore(profile, policy: .desktop, transport: AccessFixture.self) { requested, _, pin in
                guard shouldRestore, requested == tunnel, pin == first else { preconditionFailure("retired identity reached CLI") }
                return try TunnelGrant(requested, data: bytes, account: pin)
            }
        } catch HubError.access { reopened = nil }
        if (reopened != nil) != shouldRestore { problems.append("\(scenario) restart") }
        reopened?.close()
        restarted.forget(profile.id)
        precondition(vault.records.isEmpty)
    }
    return problems
}

@MainActor func relaunchChecks() async throws {
    try await rollbackChecks()
    try await durableReplacementChecks()
    try await managedReplacementChecks()
    var issues = try await replacementChecks()
    for expireFirst in [true, false] {
        var ends = 0
        var expire: (@MainActor () -> Void)?
        let budget = RenewalBudget { expires in
            expire = expires
            return { ends += 1 }
        }
        if expireFirst { expire?(); precondition(ends == 1) }
        budget.end()
        expire?()
        precondition(ends == 1)
    }
    let suite = "local.synthetic.restore." + UUID().uuidString
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let vault = FixtureVault()
    func launch() -> PhoneModel {
        let phone = PhoneModel(store: defaults, transport: AccessFixture.self,
                               logins: NativeLogins(defaults: defaults, vault: vault))
        phone.space.inspector = .none
        phone.managedBrowser = { _ in preconditionFailure("automatic login") }
        return phone
    }
    func login() async -> PhoneModel {
        AccessFixture.run.withLock { $0 = .init() }
        let phone = launch()
        phone.managedBrowser = approve
        phone.connect(hubURL)
        await phone.refreshConnection()
        precondition(phone.space.ready)
        phone.show(Key(computer: "forge", session: "one"))
        return phone
    }
    _ = await login()
    let navigating = launch()
    AccessFixture.run.withLock { $0 = .init(scenario: "slow") }
    let preflight = Task { await navigating.restore() }
    for _ in 0..<200 where AccessFixture.run.withLock({ $0.refreshes == 0 }) { try await Task.sleep(for: .milliseconds(5)) }
    precondition(navigating.reconnecting && !navigating.space.awaitingFocus)
    navigating.chooseTab(changing: true)
    await preflight.value
    AccessFixture.run.withLock { $0.scenario = "late" }
    await navigating.refreshConnection()
    if navigating.sessionsLoaded(first: true, inSettings: true) { issues.append("first roster left Settings") }
    AccessFixture.run.withLock { $0.scenario = "recovered" }
    await navigating.space.refresh(automatic: true)
    if !navigating.path.isEmpty { issues.append("late session covered a tab chosen during renewal") }
    precondition(navigating.space.data.unread.contains("forge:one"))
    AccessFixture.run.withLock { precondition($0.writes == 0) }
    navigating.disconnect()
    _ = await login()
    let oracle = launch()
    oracle.chooseTab(changing: true)
    await oracle.restore()
    await oracle.refreshConnection()
    if oracle.sessionsLoaded(first: true, inSettings: false) || !oracle.path.isEmpty {
        issues.append("immediate roster covered Oracle")
    }
    oracle.disconnect()
    oracle.chooseTab(changing: true)
    oracle.managedBrowser = approve
    oracle.connect(hubURL)
    await oracle.refreshConnection()
    precondition(oracle.space.ready && oracle.sessionsLoaded(first: true, inSettings: true))
    oracle.disconnect()
    let seeded = await login()
    let savedProfile = seeded.profiles.active
    AccessFixture.run.withLock { $0.scenario = "separate" }
    seeded.space.inspector = .oracle
    for _ in 0..<3 { await seeded.space.refresh(automatic: true) }
    if !seeded.space.ready || seeded.space.oracleError == nil || vault.records.isEmpty {
        issues.append("route-specific Bearer denial revoked Sessions")
    }
    AccessFixture.run.withLock { $0.scenario = "separate-list" }
    await seeded.space.refresh(automatic: true)
    if seeded.space.ready || vault.records.isEmpty { issues.append("denied session list allowed access or erased login") }
    AccessFixture.run.withLock { $0.scenario = "" }
    await seeded.space.refresh(automatic: true)
    let rotations = AccessFixture.run.withLock { $0.refreshes }
    if rotations != 0 || !seeded.space.ready { issues.append("separate route caused \(rotations) unnecessary rotations or stopped polling") }
    seeded.disconnect()
    _ = await login()
    let firewall = launch()
    await firewall.restore()
    AccessFixture.run.withLock { $0.scenario = "firewall" }
    await firewall.refreshConnection()
    precondition(!firewall.space.ready)
    AccessFixture.run.withLock { $0.scenario = "" }
    await firewall.refreshConnection()
    if !firewall.space.ready || vault.records.isEmpty { issues.append("firewall 403 discarded login") }
    firewall.disconnect()
    _ = await login()
    let changed = launch()
    AccessFixture.run.withLock { $0 = .init(scenario: "direct") }
    await changed.restore()
    await changed.restore()
    precondition(changed.space.origin == nil && !changed.space.ready)
    if changed.reconnecting || changed.issue == nil || !vault.records.isEmpty { issues.append("gateway change kept retrying") }
    AccessFixture.run.withLock { precondition($0.refreshes == 0 && $0.registrations == 0 && $0.writes == 0) }
    changed.disconnect()
    for leaveList in [false, true] {
        _ = await login()
        let late = launch()
        await late.restore()
        AccessFixture.run.withLock { $0.scenario = "late" }
        await late.refreshConnection()
        precondition(late.space.ready && late.space.selection == nil)
        if leaveList { late.space.returnToList() }
        AccessFixture.run.withLock { $0.scenario = "recovered" }
        await late.space.refresh(automatic: true)
        if (late.space.selection?.key?.session == "one") == leaveList { issues.append("late selection ignored navigation or never restored") }
        precondition(late.space.data.unread.contains("forge:one"))
        AccessFixture.run.withLock { precondition($0.writes == 0) }
        late.disconnect()
    }
    _ = await login()
    let replacing = launch()
    AccessFixture.run.withLock { $0 = .init(scenario: "slow") }
    let renewing = Task { await replacing.restore() }
    for _ in 0..<200 where AccessFixture.run.withLock({ $0.refreshes == 0 }) { try await Task.sleep(for: .milliseconds(5)) }
    AccessFixture.run.withLock { $0.clientID = "public-b" }
    replacing.managedBrowser = { _ in throw CancellationError() }
    replacing.connect(hubURL)
    await replacing.refreshConnection()
    await renewing.value
    let again = launch()
    AccessFixture.run.withLock { $0 = .init(scenario: "restore-events") }
    await again.restore()
    await again.refreshConnection()
    if !again.space.ready { issues.append("cancelled replacement stranded rotation") }
    again.disconnect()
    // A saved login ends only when the roster refuses that login, never after another read failed.
    let direct = NativeLogins(defaults: defaults, vault: vault)
    let seed = Hub(savedProfile.origin!, policy: .phone, transport: AccessFixture.self)
    AccessFixture.run.withLock { $0 = .init(scenario: "direct") }
    direct.remember(seed, profile: savedProfile)
    _ = try await seed.snapshot()
    seed.close()
    let directRecords = vault.records
    let listed = NativeLogins(defaults: defaults, vault: vault)
    if let lister = try await listed.restore(savedProfile, policy: .phone, transport: AccessFixture.self) {
        AccessFixture.run.withLock { $0 = .init(scenario: "direct-list") }
        do { _ = try await lister.snapshot(); issues.append("denied direct list accepted") }
        catch HubError.response(401) {}
        catch { issues.append("denied direct list ended the connection: \(error)") }
        if !listed.hasLogin(savedProfile.id) || vault.records != directRecords { issues.append("list-only 401 erased direct login") }
        AccessFixture.run.withLock { $0.scenario = "direct" }
        if (try? await lister.snapshot().sessions.count) != 1 { issues.append("direct login did not recover") }
        lister.close()
    } else {
        issues.append("direct login did not resume")
    }
    listed.forget(savedProfile.id)
    _ = await login()
    let partial = NativeLogins(defaults: defaults, vault: vault)
    AccessFixture.run.withLock { $0 = .init() }
    if let resumed = try await partial.restore(savedProfile, policy: .phone, transport: AccessFixture.self) {
        AccessFixture.run.withLock { $0.scenario = "order-down" }
        do { _ = try await resumed.snapshot(); issues.append("unavailable session order accepted") }
        catch HubError.response(503) {}
        AccessFixture.run.withLock { $0.scenario = "restore-events" }
        do { _ = try await resumed.snapshot() }
        catch { issues.append("roster expiry after a partial restore did not renew: \(error)") }
        if !partial.hasLogin(savedProfile.id) || vault.records.isEmpty { issues.append("partial restore erased login") }
        resumed.close()
    } else {
        issues.append("partial restore did not resume")
    }
    partial.forget(savedProfile.id)
    // A rotated token counts only once it is saved; until then the reconnect stays
    // incomplete, and the restored Hub keeps its grant instead of refreshing again.
    func releaseUnsaved() async throws {
        for _ in 0..<300 where AccessFixture.heldRenewal.withLock({ $0 == nil }) {
            try await Task.sleep(for: .milliseconds(5))
        }
        guard let release = AccessFixture.heldRenewal.withLock({ held in defer { held = nil }; return held })
        else { throw HubError.stale }
        vault.rejectSave = true
        release()
    }
    func completeAfterSave(_ logins: NativeLogins, _ client: Hub, _ step: String) async {
        let exchanged = AccessFixture.run.withLock { $0.refreshes }
        do { _ = try await client.snapshot(); issues.append("unsaved \(step) completed the reconnect") }
        catch HubError.offline {}
        catch { issues.append("unsaved \(step) ended the reconnect: \(error)") }
        vault.rejectSave = false
        logins.retryStorage()
        if (try? await client.snapshot().sessions.count) != 1 { issues.append("saved \(step) did not reconnect") }
        if AccessFixture.run.withLock({ $0.refreshes }) != exchanged { issues.append("saved \(step) refreshed again") }
        if !logins.hasLogin(savedProfile.id) { issues.append("unsaved \(step) erased login") }
        client.close()
    }
    func diagnose(_ step: String, _ work: () async throws -> Hub?) async -> Hub? {
        do { return try await work() } catch { issues.append("\(step) failed: \(error)"); return nil }
    }
    _ = await login()
    let firstRead = NativeLogins(defaults: defaults, vault: vault)
    AccessFixture.run.withLock { $0 = .init(scenario: "held-restored") }
    if let client = await diagnose("first-read restore", {
        try await firstRead.restore(savedProfile, policy: .phone, transport: AccessFixture.self)
    }) {
        let reading = Task { try await client.snapshot() }
        try await releaseUnsaved()
        do { _ = try await reading.value; issues.append("unsaved first-read renewal completed the reconnect") }
        catch HubError.offline {}
        catch { issues.append("unsaved first-read renewal ended the reconnect: \(error)") }
        await completeAfterSave(firstRead, client, "first-read renewal")
    } else {
        issues.append("first-read renewal did not resume")
    }
    firstRead.forget(savedProfile.id)
    _ = await login()
    let unsaved = NativeLogins(defaults: defaults, vault: vault)
    AccessFixture.run.withLock { $0 = .init(scenario: "held-renewal") }
    let rotating = Task { try await unsaved.restore(savedProfile, policy: .phone, transport: AccessFixture.self) }
    try await releaseUnsaved()
    if let client = try? await rotating.value { await completeAfterSave(unsaved, client, "restore renewal") }
    else { issues.append("unsaved restore renewal closed the reconnect") }
    AccessFixture.run.withLock { $0 = .init(scenario: "restore-events") }
    let relaunched = NativeLogins(defaults: defaults, vault: vault)
    if let saved = try? await relaunched.restore(savedProfile, policy: .phone, transport: AccessFixture.self) {
        if (try? await saved.snapshot().sessions.count) != 1 { issues.append("saved rotation did not reconnect") }
        saved.close()
    } else {
        issues.append("saved rotation required another sign-in")
    }
    relaunched.forget(savedProfile.id)
    for action in [ProfileSession.Action.sample, .openWeb, .signIn] {
        let sessions = NativeLogins(defaults: defaults, vault: vault)
        let mac = ProfileSession(defaults: defaults, transport: AccessFixture.self, logins: sessions)
        let client = Hub(savedProfile.origin!, transport: AccessFixture.self)
        AccessFixture.run.withLock { $0 = .init(scenario: "direct") }
        sessions.remember(client, profile: savedProfile)
        _ = try await client.snapshot()
        client.close()
        try mac.apply(action, from: mac.ticket)
        mac.web?.close()
        if !sessions.hasLogin(savedProfile.id) { issues.append("temporary \(action) erased login") }
        try mac.apply(.disconnect, from: mac.ticket, confirm: { _ in true })
        precondition(vault.records.isEmpty)
    }
    if !issues.isEmpty { print("FAIL \(issues)"); exit(1) }
    print("PASS failed replacement, restart, retry, disconnect, identity change and bounded tunnel roster checks")
    print("PASS separate protection, firewall recovery, changed gateway, late passive session, cancelled replacement and temporary views")
    for scenario in ["redirect", "html"] {
        AccessFixture.run.withLock { $0 = .init(scenario: scenario) }
        let manual = launch()
        manual.connect(hubURL)
        await manual.refreshConnection()
        if manual.space.origin != nil || manual.space.handoffOrigin == nil { issues.append(scenario) }
    }
    _ = await login()
    let logins = NativeLogins(defaults: defaults, vault: vault)
    let prior = vault.records
    let profile = try Profiles.load(from: defaults).active
    AccessFixture.run.withLock { $0.scenario = "bad-code" }
    let retry = Hub(profile.origin!, policy: .phone, transport: AccessFixture.self)
    logins.remember(retry, profile: profile)
    retry.enableLogin(current: { true }, open: approve)
    do { _ = try await retry.snapshot(); preconditionFailure("invalid code accepted") }
    catch HubError.managedRefused {}
    if vault.records != prior { issues.append("failed new sign-in erased old login") }
    AccessFixture.run.withLock { $0 = .init() }
    let client = Hub(profile.origin!, transport: AccessFixture.self)
    logins.remember(client, profile: profile)
    client.enableLogin(current: { true }, open: approve)
    _ = try await client.snapshot()
    _ = try await client.oracle()
    AccessFixture.run.withLock { $0.scenario = "action-denied" }
    do { try await client.ask("Synthetic"); preconditionFailure("refused action succeeded") }
    catch HubError.managedRefused {}
    if vault.records.count != 1 { issues.append("action refusal erased login") }
    AccessFixture.run.withLock { precondition($0.writes == 1 && $0.refreshes == 0) }
    logins.forget(profile.id)
    if !issues.isEmpty { print("FAIL \(issues)"); exit(1) }
    print("PASS manual redirect and HTML handoff, denied action and rejected new code preserve prior login")
    let original = await login()
    let work = original.profiles.active.id
    let personal = original.profiles.items[1].id
    let phone = launch()
    vault.locked = true
    await phone.restore()
    precondition(phone.space.origin == nil && phone.reconnecting)
    vault.locked = false
    for transient in ["offline", "not-sent"] {
        AccessFixture.run.withLock { $0.scenario = transient }
        await phone.restore()
        precondition(!phone.space.ready && phone.reconnecting && vault.records.count == 1)
    }
    AccessFixture.run.withLock { $0.scenario = "" }
    await phone.restore()
    await phone.refreshConnection()
    precondition(phone.space.ready && phone.space.selection?.key?.session == "one")
    AccessFixture.run.withLock { precondition($0.grants == 1 && $0.registrations == 1 && $0.writes == 0) }
    phone.pick(personal)
    AccessFixture.run.withLock { $0.scenario = "direct" }
    phone.connect("https://direct.example")
    await phone.refreshConnection()
    precondition(phone.space.ready && vault.records.count == 2)
    phone.pick(work)
    AccessFixture.run.withLock { $0.scenario = "restore-events" }
    await phone.restore()
    await phone.refreshConnection()
    precondition(phone.space.ready && phone.path.isEmpty && !phone.sessionsLoaded(first: true, inSettings: true))
    phone.disconnect()
    await phone.restore()
    precondition(phone.space.origin == nil && vault.records.count == 1)
    phone.pick(personal)
    AccessFixture.run.withLock { $0.scenario = "direct" }
    await phone.restore()
    await phone.refreshConnection()
    precondition(phone.space.ready && phone.space.selection == nil)
    phone.forget()
    precondition(vault.records.isEmpty)
    for terminal in ["revoked", "changed-team", "refused"] {
        _ = await login()
        AccessFixture.run.withLock { $0.scenario = terminal }
        let fresh = launch()
        await fresh.restore()
        await fresh.refreshConnection()
        precondition(!fresh.space.ready && vault.records.isEmpty && !fresh.reconnecting)
    }
    _ = await login()
    let background = launch()
    AccessFixture.run.withLock { $0.scenario = "background-revocation" }
    let foreground = Task { await background.restore() }
    for _ in 0..<200 where AccessFixture.run.withLock({ $0.refreshes == 0 }) { try await Task.sleep(for: .milliseconds(5)) }
    foreground.cancel()
    await foreground.value
    await background.restore()
    guard !background.reconnecting && background.space.origin == nil && vault.records.isEmpty else {
        print("FAIL background revocation left an endless reconnect")
        exit(1)
    }
    let delayed = await login()
    AccessFixture.run.withLock { $0.scenario = "slow" }
    let other = launch()
    let restoring = Task { await other.restore() }
    for _ in 0..<200 where AccessFixture.run.withLock({ $0.refreshes == 0 }) { try await Task.sleep(for: .milliseconds(5)) }
    other.disconnect()
    await restoring.value
    precondition(other.space.origin == nil && vault.records.isEmpty && delayed.space.ready)
    _ = await login()
    let switching = launch()
    AccessFixture.run.withLock { $0.scenario = "slow" }
    let rotation = Task { await switching.restore() }
    for _ in 0..<200 where AccessFixture.run.withLock({ $0.refreshes == 0 }) { try await Task.sleep(for: .milliseconds(5)) }
    switching.pick(work)
    switching.pick(personal)
    await rotation.value
    precondition(switching.space.origin == nil && vault.records.count == 1)
    AccessFixture.run.withLock { $0.scenario = "restore-events" }
    await switching.restore()
    await switching.refreshConnection()
    precondition(switching.space.ready && switching.profiles.active.id == personal)
    vault.locked = true
    switching.disconnect()
    await switching.restore()
    precondition(switching.space.origin == nil)
    vault.locked = false
    let disconnected = launch()
    await disconnected.restore()
    precondition(disconnected.space.origin == nil && vault.records.isEmpty)
    try await tunnelRelaunchChecks(defaults, vault)
    print("PASS native relaunch, locked and offline recovery, rotated grants, A-B-A, selection, revocation and disconnect")
}

@MainActor private func tunnelRelaunchChecks(_ defaults: UserDefaults, _ vault: FixtureVault) async throws {
    let origin = try Origin("https://test-work-4317.usw2.devtunnels.ms")
    let tunnel = origin.tunnel!
    let bytes = Data("synthetic.fixture.only".utf8)
    let binding = TunnelGrant.PhoneAuthorization.binding(device: "synthetic", issuer: "operator")
    let past = Date.now.addingTimeInterval(-3601)
    let expired = TunnelGrant.PhoneAuthorization(data: bytes, binding: binding, now: past)
    precondition(!expired.valid() && !expired.valid(at: past.addingTimeInterval(-1)))
    let expiredJWT = TunnelGrant.PhoneAuthorization(data: Data("test.eyJleHAiOjF9.signature".utf8), binding: binding)
    precondition(!expiredJWT.valid())
    for scenario in ["paired", "changed", "revoked-tunnel", "firewall"] {
        AccessFixture.run.withLock { $0 = .init(scenario: "tunnel") }
        var items = try Profiles.load(from: defaults)
        var profile = items.active
        profile.origin = origin
        try items.update(profile)
        try items.save(to: defaults)
        let logins = NativeLogins(defaults: defaults, vault: vault)
        let grant = try TunnelGrant(tunnel, data: bytes, pairing: .init(data: bytes, binding: binding))
        let client = Hub(grant: grant, policy: .phone, transport: AccessFixture.self)
        logins.remember(client, profile: profile)
        _ = try await client.snapshot()
        client.close()
        let fresh = PhoneModel(store: defaults, transport: AccessFixture.self, logins: NativeLogins(defaults: defaults, vault: vault),
                               pairing: { id, url in
            precondition(id == profile.id && url == origin.url)
            return scenario == "changed" ? Data() : binding
        })
        if scenario == "revoked-tunnel" { AccessFixture.run.withLock { $0.scenario = scenario } }
        await fresh.restore()
        if scenario == "firewall" {
            AccessFixture.run.withLock { $0.tunnelFirewall = true }
            await fresh.refreshConnection()
            guard !fresh.space.ready, vault.records.count == 1 else {
                print("FAIL unconfirmed tunnel firewall refusal discarded the paired grant")
                exit(1)
            }
            AccessFixture.run.withLock { $0.tunnelFirewall = false }
        }
        await fresh.refreshConnection()
        let accepted = scenario == "paired" || scenario == "firewall"
        precondition(fresh.space.ready == accepted && fresh.safari == nil && vault.records.isEmpty != accepted)
        fresh.disconnect()
    }
    for provider in TunnelProvider.allCases {
        AccessFixture.run.withLock { $0 = .init(scenario: "tunnel") }
        let account = Data(repeating: 5, count: 32)
        let mac = ProfileSession(defaults: defaults, transport: AccessFixture.self, logins: NativeLogins(defaults: defaults, vault: vault))
        mac.space.inspector = .none
        var item = mac.active
        item.origin = origin
        item.tunnelProvider = provider
        try mac.apply(.save(item, connect: true), from: mac.ticket)
        try mac.finishTunnel(TunnelGrant(tunnel, data: bytes, account: account), from: mac.ticket)
        for _ in 0..<300 where !mac.space.ready || mac.space.refreshing { try await Task.sleep(for: .milliseconds(10)) }
        precondition(mac.space.ready && vault.records.count == 1)
        let fresh = ProfileSession(defaults: defaults, transport: AccessFixture.self, logins: NativeLogins(defaults: defaults, vault: vault))
        fresh.space.inspector = .none
        fresh.cachedTunnel = { requested, kind, pin in
            precondition(requested == tunnel && kind == provider && pin == account)
            return try TunnelGrant(requested, data: bytes, account: pin)
        }
        await fresh.restore()
        for _ in 0..<300 where !fresh.space.ready || fresh.space.refreshing { try await Task.sleep(for: .milliseconds(10)) }
        precondition(fresh.space.ready && fresh.guide == nil && fresh.space.data.sessions.count == 1)
        var changed = fresh.active
        changed.tunnelProvider = provider == .github ? .entra : .github
        try fresh.apply(.save(changed), from: fresh.ticket)
        await fresh.restore()
        precondition(fresh.space.address == nil && vault.records.isEmpty)
    }
    print("PASS paired expiry and issuer binding, tunnel denial, cached Mac accounts and provider change")
}

@MainActor func managedChecks() async throws {
    let failures = try await transitionChecks()
    if !failures.isEmpty { print("FAIL login transitions: \(failures)"); exit(1) }
    print("PASS refresh dispatch, returned issuer, rejected registration and Settings profile navigation")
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
                precondition($0.registrations == 1 && $0.grants == 1 && $0.metadata == 2 && $0.refreshes == 1 && $0.writes == 1)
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
