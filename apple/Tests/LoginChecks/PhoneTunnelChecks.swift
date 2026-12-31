@testable import AgenticKit
import CryptoKit
import Foundation

@MainActor private final class TunnelStateFixture: LoginVault {
    enum Failure: Error { case clear }
    var data: Data?
    var saves = 0
    var failClear = false
    var afterSave: (() -> Void)?
    func load(_ id: UUID) throws -> Data? { data }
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
        let purpose = rounds == 1 ? "challenge" : "complete"
        var sender = try HPKE.Sender(recipientKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
            info: info(purpose, rounds == 1 ? "" : nonce), authenticatedBy: host)
        let box = try sender.encapsulatedKey + sender.seal(Data((rounds == 1 ? nonce : "synthetic.fixture.only").utf8))
        return URL(string: "agenticremote-login://phone/\(purpose)#\(box.webValue)")!
    }
}

@MainActor func phoneTunnelChecks() async throws {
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
    let runtime = PhoneTunnelRuntime(profile: profile.id, storage: runtimeVault)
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
    let afterRoster = try runtime.settle(profile: profile, logins: logins, device: device.publicKey, issuer: issuer)
    precondition(afterRoster, "a saved accepted runtime grant must finish sign-in")
    let runtimeState = try PropertyListSerialization.propertyList(from: runtimeVault.data!, format: nil) as! [String: Any]
    precondition(runtimeState["uncertain"] as? Bool == false)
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
