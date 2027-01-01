@testable import AgenticKit
@testable import PhoneUI
import CryptoKit
import Foundation

@MainActor private final class TunnelStateFixture: LoginVault {
    enum Failure: Error { case clear }
    var data: Data?
    var saves = 0
    var failClear = false
    var failNextLoad = false
    var afterSave: (() -> Void)?
    func load(_ id: UUID) throws -> Data? {
        if failNextLoad { failNextLoad = false; throw Failure.clear }
        return data
    }
    func save(_ data: Data, id: UUID, paired: Bool) throws {
        precondition(paired)
        if failClear, let state = try PropertyListSerialization.propertyList(from: data, format: nil) as? [String: Any],
           state["uncertain"] as? Bool == false {
            failClear = false
            throw Failure.clear
        }
        self.data = data
        saves += 1
        afterSave?()
    }
    func remove(_ id: UUID) throws { data = nil }
}

@MainActor private final class OneRoundFixture: PhoneLoginBrowser {
    let host: P256.KeyAgreement.PrivateKey
    let device: P256.KeyAgreement.PublicKey
    let vault: TunnelStateFixture
    var rounds = 0
    var fail = false
    var notAttempted = false
    var unfinished = false
    var expectedSequence: UInt64 = 8
    var expectedSaves = 1
    init(host: P256.KeyAgreement.PrivateKey, device: P256.KeyAgreement.PublicKey, vault: TunnelStateFixture) {
        self.host = host
        self.device = device
        self.vault = vault
    }
    func cancel() {}
    func authenticate(_ url: URL, proof: String?) async throws -> URL {
        rounds += 1
        precondition(proof == nil)
        let parts = URLComponents(url: url, resolvingAgainstBaseURL: false)!
        precondition(parts.path == "/api/phone-login/start")
        let query = Dictionary(uniqueKeysWithValues: parts.queryItems!.map { ($0.name, $0.value!) })
        precondition(Set(query.keys) == ["state"])
        let origin = "https://fixture-4318.usw2.devtunnels.ms"
        let issuer = PhoneLoginKeys.encode(host.publicKey)
        let issuerID = SHA256.hash(data: Data(issuer.utf8)).map { String(format: "%02x", $0) }.joined()
        let deviceID = SHA256.hash(data: Data(PhoneLoginKeys.encode(device).utf8)).map { String(format: "%02x", $0) }.joined()
        let state = query["state"]!
        func info(_ purpose: String) -> Data {
            Data("AgenticRemote.phone.v2|\(purpose)|\(origin)|\(deviceID)|\(issuerID)|\(state)|".utf8)
        }
        let bytes = try Data(webValue: state)
        precondition(bytes.count == 32)
        precondition(bytes.prefix(4) == Data(SHA256.hash(data: Data(PhoneLoginKeys.encode(device).utf8))).prefix(4))
        precondition(bytes[4..<10].reduce(UInt64(0)) { ($0 << 8) | UInt64($1) } == expectedSequence)
        precondition(vault.saves == expectedSaves, "counter must be durable before opening the browser")
        let saved = try PropertyListSerialization.propertyList(from: vault.data!, format: nil) as! [String: Any]
        precondition(saved["uncertain"] as? Bool == true)
        if fail { throw CancellationError() }
        let expiry = Date.now.addingTimeInterval(86_400).timeIntervalSince1970 * 1000
        let purpose = notAttempted || unfinished ? "failure" : "complete"
        var sender = try HPKE.Sender(recipientKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
            info: info(purpose), authenticatedBy: host)
        let payload: [String: Any] = unfinished ?
            ["code": "sign-in-incomplete", "attempted": true, "generation": saved["generation"]!,
             "epoch": saved["epoch"]!, "sequence": 20] : notAttempted ?
            ["code": "busy", "attempted": false] :
            ["token": "synthetic.fixture.only", "expires": expiry,
             "generation": saved["generation"]!, "epoch": saved["epoch"]!, "sequence": expectedSequence]
        let data = try JSONSerialization.data(withJSONObject: payload)
        let sealed = try sender.encapsulatedKey + sender.seal(data)
        return URL(string: "agenticremote-login://phone/v2-\(purpose)#\(sealed.webValue)")!
    }
}

@MainActor private final class LegacyRoundFixture: PhoneLoginBrowser {
    let host: P256.KeyAgreement.PrivateKey
    let device: P256.KeyAgreement.PublicKey
    var rounds = 0
    var state: String?
    var failure: String?
    let nonce = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
    init(host: P256.KeyAgreement.PrivateKey, device: P256.KeyAgreement.PublicKey) {
        self.host = host
        self.device = device
    }
    func cancel() {}
    func authenticate(_ url: URL, proof: String?) async throws -> URL {
        rounds += 1
        let parts = URLComponents(url: url, resolvingAgainstBaseURL: false)!
        let incoming = parts.queryItems!.first(where: { $0.name == "state" })!.value!
        let origin = "https://fixture-4318.usw2.devtunnels.ms"
        func info(_ purpose: String, _ nonce: String) -> Data {
            Data("AgenticRemote.phone.v1|\(purpose)|\(origin)|\(incoming)|\(nonce)".utf8)
        }
        if rounds == 1 {
            precondition(parts.path == "/api/phone-login/start" && proof == nil)
            state = incoming
        } else {
            precondition(rounds == 2 && parts.path == "/api/phone-login/confirm" && incoming == state)
            let box = try Data(webValue: proof!)
            precondition(proof!.utf8.count == 118)
            var recipient = try HPKE.Recipient(privateKey: host, ciphersuite: .P256_SHA256_AES_GCM_256,
                info: info("proof", nonce), encapsulatedKey: box.prefix(65), authenticatedBy: device)
            let decoded = try recipient.open(box.dropFirst(65))
            precondition(decoded == Data("connect".utf8))
        }
        let purpose = rounds == 1 ? "challenge" : failure == nil ? "complete" : "failure"
        var sender = try HPKE.Sender(recipientKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
            info: info(purpose, rounds == 1 ? "" : nonce), authenticatedBy: host)
        let box = try sender.encapsulatedKey + sender.seal(Data((rounds == 1 ? nonce : failure ?? "synthetic.fixture.only").utf8))
        return URL(string: "agenticremote-login://phone/\(purpose)#\(box.webValue)")!
    }
}

@MainActor func phoneTunnelChecks() async throws {
    let refreshRuntime = PhoneRuntime()
    let maintenanceWait = AsyncStream<Void>.makeStream()
    var refreshed = false
    refreshRuntime.maintainTunnel = {
        precondition(refreshed, "maintenance must not block or precede normal foreground refresh")
        var events = maintenanceWait.stream.makeAsyncIterator()
        _ = await events.next()
    }
    await refreshRuntime.refreshConnection()
    refreshed = true
    maintenanceWait.continuation.finish()
    try await ordinaryRenewalVisits()
    let origin = try Origin("https://fixture-4318.usw2.devtunnels.ms")
    let host = P256.KeyAgreement.PrivateKey(), device = P256.KeyAgreement.PrivateKey()
    let issuer = PhoneLoginKeys.encode(host.publicKey)
    let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
    let vault = TunnelStateFixture()
    let generation = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
    let epoch = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
    vault.data = try PropertyListSerialization.data(fromPropertyList: [
        "origin": origin.url.absoluteString, "binding": binding, "generation": generation, "epoch": epoch,
        "sequence": 7, "uncertain": false,
    ], format: .binary, options: 0)
    let initialState = vault.data
    let maintenance = PhoneTunnelMaintenance(profile: UUID(), storage: vault)
    let browser = OneRoundFixture(host: host, device: device.publicKey, vault: vault)
    let grant = try await maintenance.authorize(origin.tunnel!, device: device, issuer: issuer, browser: browser, current: { true })
    precondition(browser.rounds == 1)
    var request = URLRequest(url: URL(string: origin.url.absoluteString + "/api/computers")!)
    try grant.authorize(&request)
    precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
    precondition(!grant.expired)
    try maintenance.signedIn(grant, device: device.publicKey, issuer: issuer)
    let saved = try PropertyListSerialization.propertyList(from: vault.data!, format: nil) as! [String: Any]
    precondition(saved["uncertain"] as? Bool == false)
    precondition(saved["sequence"] as? Int == 8)
    let refusedVault = TunnelStateFixture()
    refusedVault.data = initialState
    let refused = PhoneTunnelMaintenance(profile: UUID(), storage: refusedVault)
    let refusedBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: refusedVault)
    refusedBrowser.notAttempted = true
    do {
        _ = try await refused.authorize(origin.tunnel!, device: device, issuer: issuer, browser: refusedBrowser, current: { true })
        preconditionFailure("a not-attempted failure must not return a grant")
    } catch let issue as PhoneTunnelIssue {
        precondition(issue.code == "busy")
    }

    final class RenewalServer: @unchecked Sendable {
        let host = P256.KeyAgreement.PrivateKey(), device = P256.KeyAgreement.PrivateKey()
        let generation = Data(repeating: 5, count: 32).webValue
        let epoch = Data(repeating: 6, count: 32).webValue
        let lock = NSLock()
        var sequence: Int64 = 7
        var challenges = [String: String]()
        var renewals = [String]()
        var lostReplies = 0
        var submitted: (@Sendable () -> Void)?
        var delay = false
        var delayRoster = false
        var rosterSubmitted: (@Sendable () -> Void)?
        var rejectRotation = false
        var ownerCommand: String?
        var delayChallenge = false
        var challengeSubmitted: (@Sendable () -> Void)?
        var rosterStatus = 200
        var responseDelay = 0.0
        var receivedWrites = 0
        var receivedRequests = 0

        func reply(_ request: URLRequest, body: Data?) throws -> Data {
            try lock.withLock {
                receivedRequests += 1
                let url = request.url!
                if url.path == "/api/receipt" {
                    receivedWrites += 1
                    return Data("{\"accepted\":true}".utf8)
                }
                if url.path == "/api/computers" {
                    rosterSubmitted?()
                    if rejectRotation, request.value(forHTTPHeaderField: "X-Tunnel-Authorization")?.contains("synthetic.renewed.") == true {
                        throw HubError.access
                    }
                    return Data(#"{"computers":[]}"#.utf8)
                }
                let query = URLComponents(url: url, resolvingAgainstBaseURL: false)!.queryItems ?? []
                let fields = try body.map { try JSONSerialization.jsonObject(with: $0) as! [String: String] } ?? [:]
                let state = query.first { $0.name == "state" }?.value ?? fields["state"]!
                let deviceID = SHA256.hash(data: Data(PhoneLoginKeys.encode(device.publicKey).utf8)).map { String(format: "%02x", $0) }.joined()
                let issuerID = SHA256.hash(data: Data(PhoneLoginKeys.encode(host.publicKey).utf8)).map { String(format: "%02x", $0) }.joined()
                func info(_ purpose: String, _ nonce: String) -> Data {
                    Data("AgenticRemote.phone.v2|\(purpose)|\(url.scheme!)://\(url.host!)|\(deviceID)|\(issuerID)|\(state)|\(nonce)".utf8)
                }
                var payload: [String: Any], purpose: String, nonce = ""
                if url.path.hasSuffix("/challenge") {
                    challengeSubmitted?()
                    let value = Data(repeating: UInt8(challenges.count % 250 + 1), count: 32).webValue
                    challenges[state] = value
                    purpose = "challenge"
                    payload = ["nonce": value, "generation": generation, "epoch": epoch, "sequence": sequence, "renewal": true]
                } else {
                    nonce = challenges.removeValue(forKey: state)!
                    let proof = try Data(webValue: fields["proof"]!)
                    var receiver = try HPKE.Recipient(privateKey: host, ciphersuite: .P256_SHA256_AES_GCM_256,
                        info: info(url.path.hasSuffix("/status") ? "status-proof" : "renew-proof", nonce),
                        encapsulatedKey: proof.prefix(65), authenticatedBy: device.publicKey)
                    let decoded = try JSONSerialization.jsonObject(with: receiver.open(proof.dropFirst(65))) as! [String: String]
                    precondition(decoded["nonce"] == nonce)
                    if url.path.hasSuffix("/status") {
                        purpose = "status"
                        payload = ownerCommand.map { ["code": "owner-login", "command": $0] } ?? ["code": "ok"]
                    } else {
                        precondition(!renewals.contains(state), "no spent request may be replayed")
                        renewals.append(state)
                        sequence += 1
                        submitted?()
                        if lostReplies > 0 { lostReplies -= 1; throw URLError(.networkConnectionLost) }
                        purpose = "complete"
                        payload = ["token": "synthetic.renewed.\(sequence)", "expires": Date.now.addingTimeInterval(86400).timeIntervalSince1970 * 1000,
                                   "generation": generation, "epoch": epoch, "sequence": sequence]
                    }
                }
                var sender = try HPKE.Sender(recipientKey: device.publicKey, ciphersuite: .P256_SHA256_AES_GCM_256,
                    info: info(purpose, nonce), authenticatedBy: host)
                let sealed = try (sender.encapsulatedKey + sender.seal(JSONSerialization.data(withJSONObject: payload))).webValue
                return try JSONEncoder().encode(["sealed": sealed])
            }
        }
    }

    final class RenewalTransport: URLProtocol, @unchecked Sendable {
        nonisolated(unsafe) static var server: RenewalServer!
        override class func canInit(with request: URLRequest) -> Bool { true }
        override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
        override func stopLoading() {}
        override func startLoading() {
            do {
                var body = request.httpBody
                if body == nil, let stream = request.httpBodyStream {
                    stream.open()
                    defer { stream.close() }
                    var bytes = Data(), buffer = [UInt8](repeating: 0, count: 4096)
                    while true {
                        let count = stream.read(&buffer, maxLength: buffer.count)
                        if count == 0 { break }
                        guard count > 0 else { throw HubError.malformed }
                        bytes.append(contentsOf: buffer.prefix(count))
                    }
                    body = bytes
                }
                let delayedRoster = (request.url!.path == "/api/computers" && Self.server.delayRoster) ||
                    (request.url!.path.hasSuffix("/challenge") && Self.server.delayChallenge)
                let status = request.url!.path == "/api/computers" ? Self.server.rosterStatus : 200
                let data = try Self.server.reply(request, body: body)
                let finish: @Sendable () -> Void = { [self] in
                    let response = HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil,
                                                   headerFields: ["Content-Type": "application/json"])!
                    client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
                    client?.urlProtocol(self, didLoad: data)
                    client?.urlProtocolDidFinishLoading(self)
                }
                if Self.server.responseDelay > 0 || delayedRoster || (request.url!.path.hasSuffix("/renew") && Self.server.delay) {
                    DispatchQueue.global().asyncAfter(deadline: .now() + max(0.05, Self.server.responseDelay), execute: finish)
                } else { finish() }
            } catch { client?.urlProtocol(self, didFailWithError: error) }
        }
    }

    @MainActor func ordinaryRenewalVisits() async throws {
        let server = RenewalServer()
        RenewalTransport.server = server
        defer { RenewalTransport.server = nil }
        let origin = try Origin("https://visits-4318.usw2.devtunnels.ms")
        let issuer = PhoneLoginKeys.encode(server.host.publicKey)
        let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(server.device.publicKey), issuer: issuer)
        let vault = TunnelStateFixture()
        let suite = "local.synthetic.renewal-visits.\(UUID())", defaults = UserDefaults(suiteName: suite)!
        defer { defaults.removePersistentDomain(forName: suite) }
        var profile = Profiles().active
        profile.origin = origin
        var token = Data("synthetic.initial.only".utf8), renewedAt = 0.0, previousVisit = 0.0
        for hour in [0.0, 4, 12, 18, 23, 27, 35, 44, 51, 62, 68, 78, 90, 104] {
            // Move persisted synthetic dates with the simulated wall clock, not real sleeps.
            if let bytes = vault.data {
                var state = try PropertyListSerialization.propertyList(from: bytes, format: nil) as! [String: Any]
                if let dates = state["renewalAttempts"] as? [Date] {
                    state["renewalAttempts"] = dates.map { $0.addingTimeInterval(-(hour - previousVisit) * 3600) }
                    vault.data = try PropertyListSerialization.data(fromPropertyList: state, format: .binary, options: 0)
                }
            }
            let now = Date.now, age = (hour - renewedAt) * 3600
            let authorization = try TunnelGrant.PhoneAuthorization(data: token, binding: binding,
                issuerExpires: now.addingTimeInterval(86400 - age), now: now.addingTimeInterval(-age))
            let grant = try TunnelGrant(origin.tunnel!, data: token, pairing: authorization)
            precondition(!grant.expired, "ordinary short visits must keep a 24-hour grant alive over several days")
            let logins = NativeLogins(defaults: defaults, vault: TunnelStateFixture())
            let client = Hub(grant: grant, policy: .phone, transport: RenewalTransport.self)
            logins.remember(client, profile: profile)
            _ = try await client.computers()
            let runtime = PhoneTunnelRuntime(profile: profile.id, transport: RenewalTransport.self, storage: vault)
            try runtime.attach(client)
            server.lostReplies = hour == 12 || hour == 51 ? 1 : 0
            server.delay = hour == 35
            let stream = AsyncStream<Void>.makeStream()
            server.submitted = { stream.continuation.yield(()) }
            let task = Task {
                await runtime.poll(profile: profile, logins: logins, device: server.device, issuer: issuer,
                                   current: { true }, rememberPhone: { true })
            }
            if hour == 35 {
                var events = stream.stream.makeAsyncIterator()
                await events.next()
                task.cancel()
            }
            await task.value
            if case .phone(let next) = client.phoneGrant?.saved, next.data != token {
                token = next.data
                renewedAt = hour
            }
            if hour == 4 { precondition(renewedAt == hour, "renew during ordinary visits, not only the final 15 minutes") }
            if hour == 18 || hour == 62 { precondition(renewedAt == hour, "a lost reply must recover with a fresh request") }
            if hour == 35 { precondition(renewedAt == hour, "view cancellation must not abandon a started exchange") }
            precondition(logins.hasLogin(profile.id) && !client.phoneGrant!.expired)
            stream.continuation.finish()
            server.submitted = nil
            runtime.close()
            client.close()
            previousVisit = hour
        }
        precondition(Set(server.renewals).count == server.renewals.count && server.renewals.count >= 10)
        let oldData = Data("synthetic.previous.accepted".utf8)
        let oldGrant = try TunnelGrant(origin.tunnel!, data: oldData, pairing: .init(data: oldData, binding: binding,
            issuerExpires: .now.addingTimeInterval(22 * 3600), now: .now.addingTimeInterval(-2 * 3600)))
        let rotationVault = TunnelStateFixture()
        let rotationLogins = NativeLogins(defaults: defaults, vault: rotationVault)
        let rotationClient = Hub(grant: oldGrant, policy: .phone, transport: RenewalTransport.self)
        rotationLogins.remember(rotationClient, profile: profile)
        _ = try await rotationClient.computers()
        let previousRecord = rotationVault.data
        let refusedRuntime = PhoneTunnelRuntime(profile: profile.id, transport: RenewalTransport.self, storage: TunnelStateFixture())
        try refusedRuntime.attach(rotationClient)
        server.rejectRotation = true
        await refusedRuntime.poll(profile: profile, logins: rotationLogins, device: server.device, issuer: issuer,
                                  current: { true }, rememberPhone: { true })
        guard case .phone(let kept) = rotationClient.phoneGrant?.saved, case .phone(let original) = oldGrant.saved else {
            throw HubError.malformed
        }
        precondition(kept == original && rotationVault.data == previousRecord,
                     "a refused replacement must not overwrite the accepted grant or its saved login")
        precondition(rotationLogins.hasLogin(profile.id))
        refusedRuntime.close()
        server.rejectRotation = false
        let metadataVault = TunnelStateFixture()
        metadataVault.afterSave = {
            if let bytes = metadataVault.data,
               let state = try? PropertyListSerialization.propertyList(from: bytes, format: nil) as? [String: Any],
               state["uncertain"] as? Bool == true {
                metadataVault.failNextLoad = true
                metadataVault.afterSave = nil
            }
        }
        let metadataRuntime = PhoneTunnelRuntime(profile: profile.id, transport: RenewalTransport.self, storage: metadataVault)
        try metadataRuntime.attach(rotationClient)
        await metadataRuntime.poll(profile: profile, logins: rotationLogins, device: server.device, issuer: issuer,
                                   current: { true }, rememberPhone: { true })
        guard case .phone(let retained) = rotationClient.phoneGrant?.saved else { throw HubError.malformed }
        precondition(retained.data != oldData, "receipt metadata failure must not discard a conclusively received grant")
        metadataRuntime.close()
        @MainActor final class RenewalChoice { var enabled = true }
        let choice = RenewalChoice(), stoppedVault = TunnelStateFixture()
        let stopped = PhoneTunnelMaintenance(profile: profile.id, transport: RenewalTransport.self, storage: stoppedVault)
        let accepted = rotationClient.phoneGrant!
        _ = try await stopped.inspect(accepted, device: server.device, issuer: issuer, current: { true })
        let beforeStop = stoppedVault.data, beforeSubmissions = server.renewals.count
        server.delayChallenge = true
        server.challengeSubmitted = { Task { @MainActor in choice.enabled = false } }
        do {
            _ = try await stopped.renew(accepted, device: server.device, issuer: issuer, current: { true },
                                       rememberPhone: { choice.enabled }) { _ in
                preconditionFailure("Remember-off must not submit or persist a renewal")
            }
            preconditionFailure("Remember-off must stop the exchange")
        } catch { precondition(error as? HubError == .stale) }
        precondition(stoppedVault.data == beforeStop && server.renewals.count == beforeSubmissions,
                     "turning Remember off during challenge must not leave false uncertainty or submit")
        server.delayChallenge = false
        server.challengeSubmitted = nil
        stopped.close()
        let foreground = RenewalChoice(), foregroundVault = TunnelStateFixture()
        let foregroundHelper = PhoneTunnelMaintenance(profile: profile.id, transport: RenewalTransport.self,
                                                       storage: foregroundVault)
        _ = try await foregroundHelper.inspect(accepted, device: server.device, issuer: issuer, current: { true })
        let beforeBackground = foregroundVault.data, beforeBackgroundSubmissions = server.renewals.count
        server.delayChallenge = true
        server.challengeSubmitted = { Task { @MainActor in foreground.enabled = false } }
        do {
            _ = try await foregroundHelper.renew(accepted, device: server.device, issuer: issuer, current: { true },
                rememberPhone: { true }, foreground: { foreground.enabled }) { _ in
                preconditionFailure("backgrounding during challenge must not submit or persist a new renewal")
            }
            preconditionFailure("backgrounding must stop an unsubmitted renewal")
        } catch { precondition(error as? HubError == .stale) }
        precondition(foregroundVault.data == beforeBackground && server.renewals.count == beforeBackgroundSubmissions,
                     "backgrounding must not spend a renewal attempt or leave false uncertainty")
        server.delayChallenge = false
        server.challengeSubmitted = nil
        foreground.enabled = true
        server.delay = true
        server.submitted = { Task { @MainActor in foreground.enabled = false } }
        let completed = try await foregroundHelper.renew(accepted, device: server.device, issuer: issuer, current: { true },
            rememberPhone: { true }, foreground: { foreground.enabled }) { _ in
            precondition(!foreground.enabled, "the submitted renewal must finish in the background")
            return true
        }
        precondition(!completed.expired && server.renewals.count == beforeBackgroundSubmissions + 1)
        server.submitted = nil
        server.delay = false
        foregroundHelper.close()
        let foregroundSuite = "local.synthetic.foreground.\(UUID())"
        let foregroundDefaults = UserDefaults(suiteName: foregroundSuite)!
        defer { foregroundDefaults.removePersistentDomain(forName: foregroundSuite) }
        let foregroundLogins = NativeLogins(defaults: foregroundDefaults, vault: TunnelStateFixture())
        let foregroundClient = Hub(grant: oldGrant, policy: .phone, transport: RenewalTransport.self)
        foregroundLogins.remember(foregroundClient, profile: profile)
        _ = try await foregroundClient.computers()
        foreground.enabled = true
        let foregroundRuntime = PhoneTunnelRuntime(profile: profile.id, transport: RenewalTransport.self,
            storage: TunnelStateFixture(), foreground: { foreground.enabled })
        try foregroundRuntime.attach(foregroundClient)
        foreground.enabled = false
        let beforeInactiveVisit = server.receivedRequests
        for _ in 0..<5 {
            await foregroundRuntime.poll(profile: profile, logins: foregroundLogins, device: server.device, issuer: issuer,
                                         current: { true }, rememberPhone: { true })
        }
        precondition(server.receivedRequests == beforeInactiveVisit && foregroundRuntime.issue == nil,
                     "inactive visits must not send checks or consume unanswered challenges")
        foreground.enabled = true
        let beforeSkippedVisit = server.renewals.count
        server.delayChallenge = true
        server.challengeSubmitted = { Task { @MainActor in foreground.enabled = false } }
        await foregroundRuntime.poll(profile: profile, logins: foregroundLogins, device: server.device, issuer: issuer,
                                     current: { true }, rememberPhone: { true })
        precondition(foregroundRuntime.issue == nil, "a foreground-skipped renewal must not become an offline warning")
        precondition(server.renewals.count == beforeSkippedVisit)
        server.delayChallenge = false
        server.challengeSubmitted = nil
        foreground.enabled = true
        await foregroundRuntime.poll(profile: profile, logins: foregroundLogins, device: server.device, issuer: issuer,
                                     current: { true }, rememberPhone: { true })
        precondition(foregroundRuntime.issue == nil && server.renewals.count == beforeSkippedVisit + 1,
                     "returning to the foreground must retry immediately, not wait for the five-minute throttle")
        foregroundRuntime.close()
        foregroundClient.close()
        let diagnostics = PhoneTunnelMaintenance(profile: profile.id, transport: RenewalTransport.self, storage: TunnelStateFixture())
        server.ownerCommand = "/opt/private/devtunnel-current user login -d -g"
        let diagnostic = try await diagnostics.inspect(rotationClient.phoneGrant!, device: server.device, issuer: issuer, current: { true })
        precondition(diagnostic?.command == server.ownerCommand, "a safe pinned executable must not be replaced by a default path")
        server.ownerCommand = "'/opt/private/dev tunnel' user login -d"
        let quotedDiagnostic = try await diagnostics.inspect(rotationClient.phoneGrant!, device: server.device, issuer: issuer, current: { true })
        precondition(quotedDiagnostic?.command == server.ownerCommand, "a shell-quoted executable path must remain usable")
        server.ownerCommand = "/opt/devtunnel;rm user login -d"
        do {
            _ = try await diagnostics.inspect(rotationClient.phoneGrant!, device: server.device, issuer: issuer, current: { true })
            preconditionFailure("unsafe owner command must be refused")
        } catch {}
        server.ownerCommand = nil
        diagnostics.close()
        struct WriteReceipt: Decodable, Sendable { let accepted: Bool }
        for status in [200, 401] {
            server.rosterStatus = 200
            server.responseDelay = 0
            let data = Data("synthetic.expiring.\(status)".utf8)
            let expiring = try TunnelGrant(origin.tunnel!, data: data,
                pairing: .init(data: data, binding: binding, issuerExpires: .now.addingTimeInterval(2)))
            let expiringClient = Hub(grant: expiring, policy: status == 200 ? .desktop : .phone,
                                     transport: RenewalTransport.self)
            let expiringLogins = NativeLogins(defaults: defaults, vault: TunnelStateFixture())
            expiringLogins.remember(expiringClient, profile: profile)
            _ = try await expiringClient.computers()
            precondition(expiringClient.lease?.held == true && !expiringLogins.needsSignIn(profile.id),
                         "the expiry check must begin with a verified, held login")
            server.rosterStatus = status
            server.responseDelay = 2.1
            if status == 200 {
                let beforeWrites = server.receivedWrites
                do {
                    let receipt: WriteReceipt = try await expiringClient.request("receipt", body: Data("{}".utf8))
                    precondition(receipt.accepted)
                } catch {
                    preconditionFailure("a successful write receipt must survive in-flight grant expiry: \(error)")
                }
                precondition(expiring.expired && server.receivedWrites == beforeWrites + 1)
                do {
                    let _: WriteReceipt = try await expiringClient.request("receipt", body: Data("{}".utf8))
                    preconditionFailure("the next expired write must require sign-in")
                } catch { precondition(error as? HubError == .response(401)) }
                precondition(server.receivedWrites == beforeWrites + 1, "an accepted write must not be replayed")
            } else {
                do {
                    _ = try await expiringClient.computers()
                    preconditionFailure("the expired grant's roster denial must still refuse sign-in")
                } catch {
                    precondition(error as? HubError == .access && expiring.expired &&
                                 expiringClient.lease?.held == true && expiringLogins.needsSignIn(profile.id),
                                 "the expired roster denial must refuse the verified saved login for this run")
                    precondition(expiringLogins.saved(profile.id), "refusal must not delete the saved login")
                }
            }
            expiringClient.close()
        }
        server.responseDelay = 0
        server.delayRoster = true
        let replacementData = Data("synthetic.replacement".utf8)
        let replacement = try TunnelGrant(origin.tunnel!, data: replacementData,
            pairing: .init(data: replacementData, binding: binding, issuerExpires: .now.addingTimeInterval(86400)))
        for status in [200, 401] {
            let roster = AsyncStream<Void>.makeStream()
            server.rosterStatus = status
            server.rosterSubmitted = { roster.continuation.yield(()) }
            let staleRead = Task { try await rotationClient.computers() }
            var rosterEvents = roster.stream.makeAsyncIterator()
            await rosterEvents.next()
            let data = Data("synthetic.replacement.\(status)".utf8)
            rotationClient.replacePhoneGrant(try TunnelGrant(origin.tunnel!, data: data,
                pairing: .init(data: data, binding: binding, issuerExpires: .now.addingTimeInterval(86400))))
            do {
                _ = try await staleRead.value
                preconditionFailure("a stale roster must not accept or refuse a newer phone grant")
            } catch {
                precondition(!rotationClient.acceptedPhoneGrant && rotationClient.lease?.held == true &&
                             rotationLogins.hasLogin(profile.id))
            }
            roster.continuation.finish()
        }
        rotationClient.replacePhoneGrant(replacement)
        server.rosterStatus = 200
        server.rosterSubmitted = nil
        server.delayRoster = false
        rotationClient.close()
        let idle = TunnelGrant.PhoneAuthorization(data: token, binding: binding, now: .now.addingTimeInterval(-25 * 3600))
        precondition(!idle.valid(), "more than 24 hours unused after renewal really needs sign-in")
        let cappedVault = TunnelStateFixture()
        let current = try TunnelGrant(origin.tunnel!, data: token,
            pairing: .init(data: token, binding: binding, issuerExpires: .now.addingTimeInterval(86400)))
        let before = server.renewals.count
        server.lostReplies = 4
        for attempt in 0..<4 {
            let helper = PhoneTunnelMaintenance(profile: profile.id, transport: RenewalTransport.self, storage: cappedVault)
            _ = try await helper.inspect(current, device: server.device, issuer: issuer, current: { true })
            do {
                _ = try await helper.renew(current, device: server.device, issuer: issuer,
                    current: { true }, rememberPhone: { true }) { _ in true }
                preconditionFailure("synthetic lost replies must not return a grant")
            } catch let issue as PhoneTunnelIssue {
                precondition(attempt == 3 && issue.code == "renewal-limited")
            } catch { precondition(attempt < 3) }
            helper.close()
        }
        precondition(server.renewals.count == before + 3, "the fresh-attempt budget must survive helper relaunch")
        var cappedState = try PropertyListSerialization.propertyList(from: cappedVault.data!, format: nil) as! [String: Any]
        cappedState["renewalAttempts"] = Array(repeating: Date.now.addingTimeInterval(3600), count: 3)
        cappedVault.data = try PropertyListSerialization.data(fromPropertyList: cappedState, format: .binary, options: 0)
        let rolledClock = PhoneTunnelMaintenance(profile: profile.id, transport: RenewalTransport.self, storage: cappedVault)
        _ = try await rolledClock.inspect(current, device: server.device, issuer: issuer, current: { true })
        do {
            _ = try await rolledClock.renew(current, device: server.device, issuer: issuer,
                current: { true }, rememberPhone: { true }) { _ in true }
            preconditionFailure("synthetic lost reply must not return a grant")
        } catch is PhoneTunnelIssue { preconditionFailure("clock rollback must not strand the attempt budget") }
        catch {}
        precondition(server.renewals.count == before + 4)
        rolledClock.close()
        print("PASS several-day short visits, lost replies, view cancellation and network changes without replay")
    }
    let refusalState = try PropertyListSerialization.propertyList(from: refusedVault.data!, format: nil) as! [String: Any]
    precondition(refusalState["uncertain"] as? Bool == false, "only an authenticated no-mint result clears uncertainty")
    refused.close()
    let legacyVault = TunnelStateFixture()
    legacyVault.data = initialState
    let legacy = PhoneTunnelMaintenance(profile: UUID(), storage: legacyVault)
    let legacyBrowser = LegacyRoundFixture(host: host, device: device.publicKey)
    let legacyGrant = try await legacy.authorize(origin.tunnel!, device: device, issuer: issuer,
        browser: legacyBrowser, current: { true })
    precondition(legacyBrowser.rounds == 2 && !legacyGrant.expired)
    try legacy.signedIn(legacyGrant, device: device.publicKey, issuer: issuer)
    precondition(PhoneLogin.headers(proof: "proof") == ["X-Agentic-Phone-Proof": "proof", "X-Agentic-Phone-Failure": "1"])
    let ownerBrowser = LegacyRoundFixture(host: host, device: device.publicKey)
    ownerBrowser.failure = #"{"code":"owner-login","command":"/usr/local/bin/devtunnel user login -d"}"#
    do {
        _ = try await legacy.authorize(origin.tunnel!, device: device, issuer: issuer, browser: ownerBrowser, current: { true })
        preconditionFailure("a hub without its owner's sign-in must not return a grant")
    } catch let issue as PhoneTunnelIssue {
        precondition(issue.code == "owner-login" && issue.needsOwner &&
                     issue.localizedDescription.contains("must run /usr/local/bin/devtunnel user login -d on that computer"))
    }
    let hostileBrowser = LegacyRoundFixture(host: host, device: device.publicKey)
    hostileBrowser.failure = #"{"code":"owner-login","command":"/bin/sh -c evil"}"#
    do {
        _ = try await legacy.authorize(origin.tunnel!, device: device, issuer: issuer, browser: hostileBrowser, current: { true })
        preconditionFailure("only the CLI's own sign-in command may be shown")
    } catch HubError.malformed {}
    for code in ["owner-login", "executable", "tunnel-policy", "state"] {
        let issue = PhoneTunnelIssue(code: code, command: nil)
        precondition(issue.needsOwner && issue.localizedDescription.contains("This iPhone stays paired."))
    }
    // A check that only timed out is worth another try before anyone goes to the hub computer.
    for code in ["busy", "sign-in-needed", "unavailable"] { precondition(!PhoneTunnelIssue(code: code, command: nil).needsOwner) }
    legacy.close()
    let interruptedVault = TunnelStateFixture()
    interruptedVault.data = initialState
    let interrupted = PhoneTunnelMaintenance(profile: UUID(), storage: interruptedVault)
    let interruptedBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: interruptedVault)
    interruptedBrowser.fail = true
    do {
        _ = try await interrupted.authorize(origin.tunnel!, device: device, issuer: issuer, browser: interruptedBrowser, current: { true })
        preconditionFailure("a browser with no callback must not return a grant")
    } catch is CancellationError {}
    let interruptedState = try PropertyListSerialization.propertyList(from: interruptedVault.data!, format: nil) as! [String: Any]
    precondition(interruptedState["uncertain"] as? Bool == true && interruptedState["sequence"] as? Int == 8)
    interrupted.close()
    let nextTap = PhoneTunnelMaintenance(profile: UUID(), storage: interruptedVault)
    let nextBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: interruptedVault)
    nextBrowser.expectedSequence = 9
    nextBrowser.expectedSaves = 2
    _ = try await nextTap.authorize(origin.tunnel!, device: device, issuer: issuer, browser: nextBrowser, current: { true })
    precondition(nextBrowser.rounds == 1)
    nextTap.close()
    let lostVault = TunnelStateFixture()
    lostVault.data = initialState
    let lost = PhoneTunnelMaintenance(profile: UUID(), storage: lostVault)
    let lostBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: lostVault)
    lostBrowser.unfinished = true
    do {
        _ = try await lost.authorize(origin.tunnel!, device: device, issuer: issuer, browser: lostBrowser, current: { true })
        preconditionFailure("a possibly spent request must not return a grant")
    } catch let issue as PhoneTunnelIssue {
        precondition(issue.localizedDescription == "Sign-in didn't finish. Tap to try again.")
    }
    let lostState = try PropertyListSerialization.propertyList(from: lostVault.data!, format: nil) as! [String: Any]
    precondition(lostState["sequence"] as? Int == 20 && lostState["uncertain"] as? Bool == true)
    let recoveredBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: lostVault)
    recoveredBrowser.expectedSequence = 21
    recoveredBrowser.expectedSaves = 3
    _ = try await lost.authorize(origin.tunnel!, device: device, issuer: issuer, browser: recoveredBrowser, current: { true })
    precondition(recoveredBrowser.rounds == 1)
    lost.close()
    maintenance.close()
    let runtimeVault = TunnelStateFixture()
    runtimeVault.data = initialState
    let suite = "local.synthetic.phone-runtime.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    var profile = Profiles().active
    profile.origin = origin
    let logins = NativeLogins(defaults: defaults, vault: TunnelStateFixture())
    var runtimeActive = false
    let runtime = PhoneTunnelRuntime(profile: profile.id, storage: runtimeVault, foreground: { runtimeActive })
    let runtimeBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: runtimeVault)
    let runtimeGrant = try await runtime.authorize(origin.tunnel!, device: device, issuer: issuer,
        browser: runtimeBrowser, current: { true }, rememberPhone: { true })
    let client = Hub(grant: runtimeGrant, policy: .phone, transport: TunnelRoster.self)
    defer { client.close() }
    logins.remember(client, profile: profile)
    try runtime.attach(client)
    let beforeRoster = try runtime.settle(profile: profile, logins: logins, device: device.publicKey, issuer: issuer)
    precondition(!beforeRoster, "a browser callback alone must not clear uncertainty")
    _ = try await client.computers()
    await runtime.poll(profile: profile, logins: logins, device: device, issuer: issuer,
                       current: { true }, rememberPhone: { true })
    let afterRoster = try runtime.settle(profile: profile, logins: logins, device: device.publicKey, issuer: issuer)
    precondition(!afterRoster, "an inactive poll must already settle a saved accepted sign-in")
    let runtimeState = try PropertyListSerialization.propertyList(from: runtimeVault.data!, format: nil) as! [String: Any]
    precondition(runtimeState["uncertain"] as? Bool == false)
    runtimeActive = true
    await runtime.poll(profile: profile, logins: logins, device: P256.KeyAgreement.PrivateKey(), issuer: issuer,
                       current: { true }, rememberPhone: { true })
    guard case .phone(let held) = client.phoneGrant?.saved, case .phone(let received) = runtimeGrant.saved else {
        throw HubError.malformed
    }
    precondition(runtime.issue?.code == "pairing-changed" && held == received,
                 "a changed local pairing must be diagnosed without rotating or discarding its current grant")
    runtime.close()
    let unclear = PhoneTunnelRuntime(profile: profile.id, storage: runtimeVault)
    let unclearBrowser = OneRoundFixture(host: host, device: device.publicKey, vault: runtimeVault)
    unclearBrowser.fail = true
    unclearBrowser.expectedSequence = 9
    unclearBrowser.expectedSaves = runtimeVault.saves + 1
    do {
        _ = try await unclear.authorize(origin.tunnel!, device: device, issuer: issuer,
            browser: unclearBrowser, current: { true }, rememberPhone: { true })
        preconditionFailure("an interrupted runtime must not return a grant")
    } catch is CancellationError {}
    try unclear.attach(client)
    let oldSaved = try unclear.settle(profile: profile, logins: logins, device: device.publicKey, issuer: issuer)
    precondition(!oldSaved, "an earlier saved grant must not settle an unclear exchange")
    let unclearState = try PropertyListSerialization.propertyList(from: runtimeVault.data!, format: nil) as! [String: Any]
    precondition(unclearState["uncertain"] as? Bool == true)
    try unclear.forget()
    precondition(runtimeVault.data == nil && logins.hasLogin(profile.id),
                 "forgetting exchange metadata must not remove the separately saved login")
    unclear.close()
    print("PASS compact native browser, same-state legacy fallback, durable counter and no replay")
}

private final class TunnelRoster: URLProtocol, @unchecked Sendable {
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        guard request.url?.path == "/api/computers",
              request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only" else {
            client?.urlProtocol(self, didFailWithError: HubError.access)
            return
        }
        let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil,
                                       headerFields: ["Content-Type": "application/json"])!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(#"{"computers":[]}"#.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
}

private struct PipeCall: Encodable {
    let url: String
    let method: String
    let headers: [String: String]
    let body: String?
}
private struct PipeReply: Decodable { let status: Int; let body: String }
private final class TunnelPipe: URLProtocol, @unchecked Sendable {
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        do {
            var body = request.httpBody
            if body == nil, let stream = request.httpBodyStream {
                stream.open()
                defer { stream.close() }
                var data = Data(), buffer = [UInt8](repeating: 0, count: 4096)
                while true {
                    let count = stream.read(&buffer, maxLength: buffer.count)
                    if count == 0 { break }
                    guard count > 0, data.count + count <= 18000 else { throw HubError.malformed }
                    data.append(contentsOf: buffer.prefix(count))
                }
                body = data
            }
            let call = PipeCall(url: request.url!.absoluteString, method: request.httpMethod ?? "GET",
                headers: request.allHTTPHeaderFields ?? [:], body: body.map { String(decoding: $0, as: UTF8.self) })
            FileHandle.standardOutput.write(try JSONEncoder().encode(call) + Data([10]))
            guard let line = readLine() else { throw HubError.offline }
            let reply = try JSONDecoder().decode(PipeReply.self, from: Data(line.utf8))
            let response = HTTPURLResponse(url: request.url!, statusCode: reply.status, httpVersion: nil,
                headerFields: ["Content-Type": "application/json"])!
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: Data(reply.body.utf8))
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }
}
@MainActor private final class BrowserPipe: PhoneLoginBrowser {
    func cancel() {}
    func authenticate(_ url: URL, proof: String?) async throws -> URL {
        precondition(proof == nil)
        FileHandle.standardOutput.write(try JSONEncoder().encode(["url": url.absoluteString, "method": "BROWSER"]) + Data([10]))
        guard let line = readLine(), let reply = URL(string: line) else { throw HubError.offline }
        return reply
    }
}

@MainActor func phoneTunnelPipe(origin: String, issuer: String) async throws {
    let tunnel = try Origin(origin).tunnel!
    let device = P256.KeyAgreement.PrivateKey()
    let publicKey = PhoneLoginKeys.encode(device.publicKey)
    FileHandle.standardOutput.write(Data((publicKey + "\n").utf8))
    var item = Profiles().active
    item.origin = tunnel.origin
    let profile = item.id, vault = TunnelStateFixture()
    let binding = TunnelGrant.PhoneAuthorization.binding(device: publicKey, issuer: issuer)
    let token = Data("synthetic.fixture.only".utf8)
    let initial = try TunnelGrant(tunnel, data: token, pairing: .init(data: token, binding: binding))
    let maintenance = PhoneTunnelMaintenance(profile: profile, transport: TunnelPipe.self, storage: vault)
    let status = try await maintenance.inspect(initial, device: device, issuer: issuer, current: { true })
    precondition(status == nil)
    let runtime = PhoneTunnelRuntime(profile: profile, transport: TunnelPipe.self, storage: vault)
    let authorized = try await runtime.authorize(tunnel, device: device, issuer: issuer,
        browser: BrowserPipe(), current: { true }, rememberPhone: { true })
    let suite = "local.synthetic.phone-pipe.\(UUID())"
    let defaults = UserDefaults(suiteName: suite)!
    defer { defaults.removePersistentDomain(forName: suite) }
    let savedVault = TunnelStateFixture()
    let logins = NativeLogins(defaults: defaults, vault: savedVault)
    let client = Hub(grant: authorized, policy: .phone, transport: TunnelPipe.self)
    defer { client.close() }
    logins.remember(client, profile: item)
    try runtime.attach(client)
    _ = try await client.computers()
    let optedOut = PhoneTunnelRuntime(profile: profile, transport: TunnelPipe.self, storage: vault)
    try optedOut.attach(client)
    await optedOut.poll(profile: item, logins: logins, device: device, issuer: issuer,
                        current: { true }, rememberPhone: { false })
    guard case .phone(let untouched) = client.phoneGrant?.saved, case .phone(let original) = authorized.saved else {
        throw HubError.malformed
    }
    precondition(untouched == original, "remember-off maintenance must not rotate a grant")
    optedOut.close()
    let settled = try runtime.settle(profile: item, logins: logins, device: device.publicKey, issuer: issuer)
    precondition(settled)
    let eligible = try TunnelGrant(tunnel, data: original.data, pairing: .init(
        data: original.data, binding: binding, issuerExpires: original.expires,
        now: .now.addingTimeInterval(-2 * 3600)))
    _ = try logins.persistPhone(eligible, client: client, profile: item)
    _ = try await client.computers()
    savedVault.afterSave = { vault.failClear = true }
    await runtime.poll(profile: item, logins: logins, device: device, issuer: issuer,
                       current: { true }, rememberPhone: { true })
    precondition(runtime.issue?.code == "maintenance-offline" && !client.phoneGrant!.expired)
    try runtime.attach(client)
    await runtime.poll(profile: item, logins: logins, device: device, issuer: issuer,
                             current: { true }, rememberPhone: { true })
    guard let rotated = client.phoneGrant, case .phone(let before) = authorized.saved,
          case .phone(let after) = rotated.saved else { throw HubError.malformed }
    precondition(after.expires > before.expires, "foreground runtime must rotate the expiring grant")
    let durable = try logins.phoneGrantSaved(client: client, profile: item)
    precondition(durable && !rotated.expired && runtime.issue?.code == "maintenance-offline",
                 "a metadata save failure must retain the conclusively saved rotated grant")
    savedVault.afterSave = nil
    _ = try await client.computers()
    await runtime.poll(profile: item, logins: logins, device: device, issuer: issuer,
                       current: { true }, rememberPhone: { true })
    precondition(runtime.issue == nil, "the next foreground tick must not repeat a grant exchange")
    _ = try await client.computers()
    let ownerWarning = PhoneTunnelRuntime(profile: profile, transport: TunnelPipe.self, storage: vault)
    try ownerWarning.attach(client)
    await ownerWarning.poll(profile: item, logins: logins, device: device, issuer: issuer,
                            current: { true }, rememberPhone: { true })
    precondition(ownerWarning.issue?.code == "owner-login" && logins.hasLogin(item.id) && !rotated.expired,
                 "the owner-login warning must arrive while the phone grant still works")
    ownerWarning.close()
    do {
        _ = try await maintenance.renew(rotated, device: device, issuer: issuer, current: { true }, rememberPhone: { true }) { _ in
            preconditionFailure("failed renewal must not persist a token")
        }
        preconditionFailure("the server fixture must refuse the next renewal")
    } catch let issue as PhoneTunnelIssue {
        precondition(issue.code == "owner-login")
    }
    let relaunched = PhoneTunnelMaintenance(profile: profile, transport: TunnelPipe.self, storage: vault)
    do {
        _ = try await relaunched.renew(rotated, device: device, issuer: issuer, current: { true }, rememberPhone: { true }) { _ in true }
        preconditionFailure("an uncertain renewal must not be repeated after relaunch")
    } catch let issue as PhoneTunnelIssue {
        precondition(issue.code == "uncertain")
    }
    maintenance.close()
    relaunched.close()
    runtime.close()
}
