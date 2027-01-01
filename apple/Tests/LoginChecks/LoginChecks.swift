import AgenticKit
import Foundation
import LoginKit
import HubWeb
import PhoneUI
import CryptoKit

@main
struct LoginChecks {
    @MainActor static func main() async throws {
        if CommandLine.arguments.contains("--phone-pair-request") {
            try await phoneEnrollmentRequests()
            return
        }
        if CommandLine.arguments.contains("--phone-pair") {
            let device = P256.KeyAgreement.PrivateKey()
            while let qr = readLine() {
                do {
                    let proposal = try PhoneEnrollment(qr: qr).proposal(device: device.publicKey)
                    FileHandle.standardOutput.write(try JSONEncoder().encode(proposal) + Data([10]))
                } catch let failure as PhoneEnrollment.Failure {
                    FileHandle.standardOutput.write(try JSONEncoder().encode(["error": failure.rawValue]) + Data([10]))
                }
            }
            return
        }
        if CommandLine.arguments.contains("--phone-v2-pipe") {
            try await phoneTunnelPipe(origin: CommandLine.arguments[2], issuer: CommandLine.arguments[3])
            return
        }
        if CommandLine.arguments.contains("--phone-v2") {
            try await phoneTunnelChecks()
            return
        }
        if CommandLine.arguments.contains("--phone-lifetime") {
            try phoneLifetime()
            return
        }
        if CommandLine.arguments.count == 3, CommandLine.arguments[1] == "--cold" {
            try await coldLaunch(CommandLine.arguments[2])
            return
        }
        await savedLoginChecks()
        try phoneLifetime()
        try await managedChecks()
        let origin = try Origin("https://test-work-4317.usw2.devtunnels.ms/")
        guard let tunnel = origin.tunnel else { throw HubError.invalidOrigin }
        let login = Data(#"{"status":"Logged in","provider":"GitHub"}"#.utf8)
        let signedIn = try TunnelProvider.read(login)
        let signedOut = try TunnelProvider.read(Data(#"{"status":"Not logged in"}"#.utf8))
        precondition(signedIn == .github && signedOut == nil)
        precondition((try? TunnelProvider.read(Data(#"{"status":"Logged in","provider":"other"}"#.utf8))) == nil)
        let metadata = Data(#"{"tunnel":{"tunnelId":"test-work.usw2","ports":[{"portNumber":4317,"protocol":"http"}]}}"#.utf8)
        try PortCheck.verify(metadata, tunnel: tunnel)
        for bad in ["test-work.euw", "other.usw2", "test-work"] {
            let data = Data(String(decoding: metadata, as: UTF8.self).replacingOccurrences(of: "test-work.usw2", with: bad).utf8)
            do {
                try PortCheck.verify(data, tunnel: tunnel)
                preconditionFailure("response accepted for another tunnel")
            } catch LoginIssue.ports {}
        }

        @MainActor func phoneLifetime() throws {
            let now = Date(timeIntervalSince1970: 1_800_000_000)
            let binding = Data(repeating: 7, count: 32)
            func token(_ payload: String) -> Data {
                let text = Data(payload.utf8).base64EncodedString()
                    .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
                    .replacingOccurrences(of: "=", with: "")
                return Data("synthetic.\(text).fixture".utf8)
            }
            let full = TunnelGrant.PhoneAuthorization(
                data: token(#"{"exp":1800086400}"#), binding: binding, now: now)
            precondition(full.valid(at: now.addingTimeInterval(3601)), "phone grant must survive one hour until actual expiry")
            precondition(full.valid(at: now.addingTimeInterval(86_399)))
            precondition(!full.valid(at: now.addingTimeInterval(86_400)))
            precondition(!full.valid(at: now.addingTimeInterval(-1)))
            precondition(full.valid(at: now.addingTimeInterval(3599), remember: false))
            precondition(!full.valid(at: now.addingTimeInterval(3600), remember: false))
            let legacyJSON: [String: Any] = [
                "data": token(#"{"exp":1800086400}"#).base64EncodedString(),
                "binding": binding.base64EncodedString(),
                "issued": now.timeIntervalSinceReferenceDate,
                "expires": now.addingTimeInterval(3600).timeIntervalSinceReferenceDate
            ]
            let legacy = try JSONDecoder().decode(TunnelGrant.PhoneAuthorization.self,
                from: JSONSerialization.data(withJSONObject: legacyJSON))
            precondition(legacy.valid(at: now.addingTimeInterval(3601)), "legacy record must recover actual expiry")
            precondition(!legacy.valid(at: now.addingTimeInterval(86_400)), "restoring must not reset original issuance")
            var boundedJSON = legacyJSON
            boundedJSON["issuerExpires"] = now.addingTimeInterval(60).timeIntervalSinceReferenceDate
            let bounded = try JSONDecoder().decode(TunnelGrant.PhoneAuthorization.self,
                from: JSONSerialization.data(withJSONObject: boundedJSON))
            precondition(!bounded.valid(at: now.addingTimeInterval(60)),
                "the sealed issuer's earlier CLI deadline must restrict the JWT deadline")
            boundedJSON["data"] = Data("synthetic.opaque".utf8).base64EncodedString()
            boundedJSON["issuerExpires"] = now.addingTimeInterval(86_400).timeIntervalSinceReferenceDate
            let opaque = try JSONDecoder().decode(TunnelGrant.PhoneAuthorization.self,
                from: JSONSerialization.data(withJSONObject: boundedJSON))
            precondition(opaque.valid(at: now.addingTimeInterval(3601)),
                "an authenticated absolute issuer deadline permits opaque-token retention")
            for payload in ["{}", #"{"exp":"tomorrow"}"#, #"{"exp":1e999}"#, "not json"] {
                let fallback = TunnelGrant.PhoneAuthorization(data: token(payload), binding: binding, now: now)
                precondition(fallback.valid(at: now.addingTimeInterval(3599)))
                precondition(!fallback.valid(at: now.addingTimeInterval(3600)))
            }
            let earlier = TunnelGrant.PhoneAuthorization(data: token(#"{"exp":1800000060}"#), binding: binding, now: now)
            precondition(earlier.valid(at: now.addingTimeInterval(59)))
            precondition(!earlier.valid(at: now.addingTimeInterval(60)))
            let excessive = TunnelGrant.PhoneAuthorization(data: token(#"{"exp":1800691200}"#), binding: binding, now: now)
            precondition(!excessive.valid(at: now.addingTimeInterval(3600)))
            let suite = "local.agenticremote.lifetime.\(UUID())"
            let defaults = UserDefaults(suiteName: suite)!
            defer { defaults.removePersistentDomain(forName: suite) }
            let preferences = PhoneTunnelPreferences(defaults)
            let profile = UUID(), other = UUID()
            precondition(preferences.remembers(profile))
            preferences.remember(false, profile: profile)
            precondition(!PhoneTunnelPreferences(defaults).remembers(profile) && preferences.remembers(other))
            preferences.remember(true, profile: profile)
            let origin = try Origin("https://test-work-4317.usw2.devtunnels.ms")
            let fresh = Date.now
            let actualToken = token(#"{"exp":\#(Int(fresh.addingTimeInterval(3600).timeIntervalSince1970))}"#)
            let pairing = TunnelGrant.PhoneAuthorization(data: actualToken, binding: binding, now: fresh.addingTimeInterval(-7200))
            let grant = try TunnelGrant(origin.tunnel!, data: actualToken, pairing: pairing,
                rememberPhone: { preferences.remembers(profile) })
            var call = URLRequest(url: origin.url.appending(path: "api/computers"))
            try grant.authorize(&call)
            var events = URLRequest(url: URL(string: "wss://test-work-4317.usw2.devtunnels.ms/api/events?patches=1&window=1&tasks=changes&keepalive=1")!)
            try grant.authorizeEvents(&events)
            preferences.remember(false, profile: profile)
            do { try grant.authorize(&call); preconditionFailure("active HTTP ignored remember-off") } catch HubError.access {}
            do { try grant.authorizeEvents(&events); preconditionFailure("active events ignored remember-off") } catch HubError.access {}
            preferences.remember(true, profile: profile)
            try grant.authorize(&call)
            print("PASS actual phone grant expiry and one-hour unreadable fallback")
        }
        // Unreadable CLI output is no answer about the tunnel: not .ports, which refuses a saved login.
        // An answer with no ports names no other port either.
        for garbled in ["", "not json", #"{"status":"ok"}"#, #"{"tunnel":{"tunnelId":"test-work.usw2","ports":[]}}"#] {
            do {
                try PortCheck.verify(Data(garbled.utf8), tunnel: tunnel)
                preconditionFailure("accepted unreadable tunnel details")
            } catch LoginIssue.status {}
        }
        let fixture = Data(#"{"token":"synthetic.fixture.only","scope":"connect"}"#.utf8)
        let data = try PortCheck.connectGrant(fixture)
        var call = URLRequest(url: origin.url.appending(path: "api/computers"))
        let grant = try TunnelGrant(tunnel, data: data)
        try await tunnelRoster(grant)
        var events = URLRequest(url: URL(string: "wss://test-work-4317.usw2.devtunnels.ms/api/events?patches=1&window=1&tasks=changes&keepalive=1")!)
        try grant.authorizeEvents(&events)
        precondition(events.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
        for raw in ["ws://test-work-4317.usw2.devtunnels.ms/api/events", "wss://other-4317.usw2.devtunnels.ms/api/events",
                    "wss://test-work-4317.usw2.devtunnels.ms/api/events?unexpected=1",
                    "wss://test-work-4317.usw2.devtunnels.ms/api/events/other"] {
            var wrong = URLRequest(url: URL(string: raw)!)
            do { try grant.authorizeEvents(&wrong); preconditionFailure("invalid socket received authorization") }
            catch HubError.access {}
        }
        try grant.authorize(&call)
        precondition(call.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
        for url in ["https://test-work-4317.euw.devtunnels.ms/api/computers",
                    "https://test-work-4317.usw2.devtunnels.ms:444/api/session-order",
                    "https://test-work-4317.usw2.devtunnels.ms/",
                    "https://test-work-4317.usw2.devtunnels.ms.untrusted.example/api/"] {
            var wrong = URLRequest(url: URL(string: url)!)
            do {
                try grant.authorize(&wrong)
                preconditionFailure("forwarded grant off origin")
            } catch HubError.access {}
        }
        for malformed in [#"{"token":"abc\r\nHeader: test"}"#, #"{"token":"fake","scope":"host"}"#, #"{"status":"ok"}"#] {
            do {
                _ = try PortCheck.connectGrant(Data(malformed.utf8))
                preconditionFailure("invalid scope or unsafe value")
            } catch LoginIssue.grant {}
        }
        for invalid in [
            #"{"ports":[{"portNumber":4318,"protocol":"http"}]}"#,
            #"{"ports":[{"portNumber":4317,"protocol":"http"},{"portNumber":4318,"protocol":"http"}]}"#,
            #"{"ports":[{"portNumber":4317,"protocol":"ssh"}]}"#,
            #"{"ports":[{"portNumber":4317,"protocol":"http","tunnelId":"other"}]}"#,
            #"{"ports":[{"portNumber":4317,"protocol":"http","clusterId":"euw"}]}"#
        ] {
            do {
                let parsed = invalid.replacingOccurrences(of: "{\"ports\":", with: "{\"tunnelId\":\"test-work.usw2\",\"ports\":")
                try PortCheck.verify(Data("{\"tunnel\":\(parsed)}".utf8), tunnel: tunnel)
                preconditionFailure("accepted wrong tunnel or port")
            } catch LoginIssue.ports {}
        }
        print("PASS provider and exact single-port validation")
        try await accountRetry(tunnel, metadata: metadata, fixture: fixture)
        try await browserChecks(grant)
        let model = ProfileSession(defaults: nil)
        var item = model.active
        item.origin = origin
        for mode in Profile.Mode.allCases {
            item.mode = mode
            try model.apply(.save(item, connect: true), from: model.ticket)
            precondition(model.guide == tunnel && model.space.address == nil && model.web == nil)
            try model.apply(.disconnect, from: model.ticket)
        }
        try model.apply(.connect, from: model.ticket)
        let stale = model.ticket
        try model.apply(.pick(model.items[1].id), from: stale)
        do {
            try model.finishTunnel(grant, from: stale)
            preconditionFailure("late login crossed a profile boundary")
        } catch ProfileError.stale {}
        precondition(model.space.address == nil && model.web == nil)
        var current = model.active
        current.origin = try Origin("https://other-4317.usw2.devtunnels.ms")
        try model.apply(.save(current, connect: true), from: model.ticket)
        do {
            try model.finishTunnel(grant, from: model.ticket)
            preconditionFailure("different tunnel grant accepted")
        } catch ProfileError.stale {}
        // Revoke the synthetic grant before yielding to the first scheduled network read.
        try model.apply(.pick(item.id), from: model.ticket)
        do {
            try model.finishTunnel(grant, from: stale)
            preconditionFailure("late login survived a round trip")
        } catch ProfileError.stale {}
        try model.finishTunnel(grant, from: model.ticket)
        let connected = model.space
        try model.apply(.pick(current.id), from: model.ticket)
        precondition(connected.tunnelConnected && !model.space.tunnelConnected && model.guide != nil)
        try model.apply(.pick(item.id), from: model.ticket)
        precondition(model.space === connected && connected.tunnelConnected && model.guide == nil)
        try model.apply(.disconnect, from: model.ticket)
        precondition(!connected.tunnelConnected && connected.address == nil)
        let client = Hub(grant: grant)
        precondition(client.authenticatedTunnel)
        client.close()
        precondition(!client.authenticatedTunnel)
        print("PASS all profile modes, rejected stale grant and explicit disconnect")
    }

    @MainActor private static func accountRetry(_ tunnel: DevTunnel, metadata: Data, fixture: Data) async throws {
        let status = ["user", "show", "--json"]
        let show = ["show", "test-work.usw2", "--json"]
        let token = ["token", "test-work.usw2", "--scopes", "connect", "--json"]
        for provider in TunnelProvider.allCases {
            let github = provider == .github
            let login = ["user", "login", "--use-device-code-auth", github ? "--github" : "--entra"]
            let signedIn = Data((github ? #"{"status":"Logged in","provider":"GitHub","username":"one"}"# :
                #"{"status":"Logged in","provider":"AAD","username":"one"}"#).utf8)
            let other = Data((github ? #"{"status":"Logged in","provider":"AAD"}"# :
                #"{"status":"Logged in","provider":"GitHub"}"#).utf8)
            var commands = [[String]]()
            var current = signedIn
            var afterLogin = signedIn
            var refuse: [String]?
            func connect(chooseAccount: Bool = false) async throws {
                commands = []
                _ = try await TunnelLoginFlow.connect(chooseAccount: chooseAccount) { interactive in
                    let result = try TunnelLoginFlow.authorize(tunnel, provider: provider, mode: interactive ? .device : .cached) { args, _ in
                        commands.append(args)
                        if args == refuse { return (1, Data()) }
                        switch args {
                        case status: return (0, current)
                        case login: current = afterLogin; return (0, Data())
                        case show: return (0, metadata)
                        case token: return (0, fixture)
                        default: preconditionFailure("unexpected CLI command")
                        }
                    }
                    return try TunnelGrant(tunnel, data: result.token, account: result.account)
                }
            }
            try await connect()
            precondition(commands == [status, show, status, token, status], "Connect must recheck identity after issuance")
            do {
                _ = try TunnelLoginFlow.authorize(tunnel, provider: provider, mode: .cached, expected: Data(repeating: 1, count: 32)) { args, _ in
                    precondition(args == status, "different account was allowed to request access")
                    return (0, current)
                }
                preconditionFailure("silent account switch")
            } catch LoginIssue.accountChanged {}
            // LoginKit:75: only a CLI answer naming another account changes it; one that can't be read is a failed read.
            let name = github ? "GitHub" : "AAD"
            for unreadable in [#"{"status":"Logged in","provider":"\#(name)"}"#,
                               #"{"status":"Logged in","provider":"\#(name)","username":"two words"}"#,
                               #"{"status":"Logged in","provider":"\#(name)","username":7}"#] {
                do {
                    _ = try TunnelLoginFlow.authorize(tunnel, provider: provider, mode: .cached, expected: Data(repeating: 1, count: 32)) { args, _ in
                        precondition(args == status, "unreadable account was allowed to request access")
                        return (0, Data(unreadable.utf8))
                    }
                    preconditionFailure("unreadable account accepted")
                } catch LoginIssue.status {}
            }
            do {
                var issued = false
                _ = try TunnelLoginFlow.authorize(tunnel, provider: provider, mode: .cached) { args, _ in
                    if args == token { issued = true; return (0, fixture) }
                    if args == show { return (0, metadata) }
                    precondition(args == status)
                    return (0, issued ? Data(String(decoding: current, as: UTF8.self).replacingOccurrences(of: "one", with: "two").utf8) : current)
                }
                preconditionFailure("changed CLI identity accepted")
            } catch LoginIssue.accountChanged {}
            for denied in [show, token] {
                refuse = denied
                do {
                    try await connect()
                    preconditionFailure("access refusal ignored")
                } catch let issue as LoginIssue {
                    precondition(issue.offersAccountRetry && commands.last == denied && !commands.contains(login))
                }
                refuse = nil
                try await connect(chooseAccount: true)
                guard commands == [login, status, show, status, token, status] else {
                    print("FAIL explicit retry reused the refused account")
                    exit(1)
                }
            }
            current = other
            do {
                try await connect()
                preconditionFailure("silently changed providers")
            } catch LoginIssue.status { precondition(commands == [status]) }
            current = Data(#"{"status":"Not logged in"}"#.utf8)
            try await connect()
            precondition(commands == [status, login, status, show, status, token, status])
            afterLogin = other
            do {
                try await connect(chooseAccount: true)
                preconditionFailure("wrong provider after browser login")
            } catch LoginIssue.status { precondition(commands == [login, status]) }
            refuse = login
            do {
                try await connect(chooseAccount: true)
                preconditionFailure("failed browser login used a cached grant")
            } catch LoginIssue.deviceLogin { precondition(commands == [login]) }
            commands = []
            do {
                _ = try TunnelLoginFlow.authorize(tunnel, provider: provider, mode: .standard) { args, _ in
                    commands.append(args)
                    return (1, Data())
                }
                preconditionFailure("unexpected direct login")
            } catch LoginIssue.service where github {
                precondition(commands.isEmpty)
            } catch LoginIssue.login where !github {
                precondition(commands == [["user", "login", "--use-browser-auth", "--entra"]])
            }
        }
        let cancelled = Task { @MainActor in
            try await TunnelLoginFlow.connect(chooseAccount: false) { interactive in
                precondition(!interactive, "cancelled account check launched browser login")
                withUnsafeCurrentTask { $0?.cancel() }
                throw LoginIssue.signedOut
            }
        }
        do {
            _ = try await cancelled.value
            preconditionFailure("cancelled account check succeeded")
        } catch is CancellationError {}
        print("PASS cached Connect, explicit same-provider browser retry, refusal handling and cancellation")
    }
}
