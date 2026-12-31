@testable import AgenticKit
import CryptoKit
import Foundation

@MainActor private final class TunnelStateFixture: LoginVault {
    var data: Data?
    var saves = 0
    func load(_ id: UUID) throws -> Data? { data }
    func save(_ data: Data, id: UUID, paired: Bool) throws {
        precondition(paired)
        self.data = data
        saves += 1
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
    print("PASS compact native browser, same-state legacy fallback, durable counter and no replay")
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
    let profile = UUID(), vault = TunnelStateFixture()
    let binding = TunnelGrant.PhoneAuthorization.binding(device: publicKey, issuer: issuer)
    let token = Data("synthetic.fixture.only".utf8)
    let initial = try TunnelGrant(tunnel, data: token, pairing: .init(data: token, binding: binding))
    let maintenance = PhoneTunnelMaintenance(profile: profile, transport: TunnelPipe.self, storage: vault)
    let status = try await maintenance.inspect(initial, device: device, issuer: issuer, current: { true })
    precondition(status == nil)
    let authorized = try await maintenance.authorize(tunnel, device: device, issuer: issuer,
        browser: BrowserPipe(), current: { true })
    try maintenance.signedIn(authorized, device: device.publicKey, issuer: issuer)
    var persisted = 0
    let rotated = try await maintenance.renew(authorized, device: device, issuer: issuer, current: { true }, rememberPhone: { true }) { grant in
        precondition(grant.saved != nil)
        persisted += 1
        return true
    }
    precondition(persisted == 1 && !rotated.expired)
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
}
