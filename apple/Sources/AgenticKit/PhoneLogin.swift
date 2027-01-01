import CryptoKit
import Foundation

@MainActor package protocol PhoneLoginBrowser: AnyObject {
    func authenticate(_ url: URL, proof: String?) async throws -> URL
    func cancel()
}

extension Data {
    var webValue: String {
        base64EncodedString().replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }

    init(webValue: String) throws {
        let padded = webValue.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/") +
            String(repeating: "=", count: (4 - webValue.utf8.count % 4) % 4)
        guard let decoded = Data(base64Encoded: padded), decoded.webValue == webValue else { throw HubError.malformed }
        self = decoded
    }
}

package enum PhoneLoginKeys {
    package static func encode(_ key: P256.KeyAgreement.PublicKey) -> String {
        key.x963Representation.webValue
    }

    package static func decode(_ text: String) throws -> P256.KeyAgreement.PublicKey {
        guard text.utf8.count == 87 else { throw HubError.malformed }
        return try P256.KeyAgreement.PublicKey(x963Representation: Data(webValue: text))
    }
}

// RFC 9180 authenticated mode in both directions. The browser never chooses
// either public key, the return destination, or the scope of the grant.
@MainActor package enum PhoneLogin {
    package static func open<Key: HPKEDiffieHellmanPrivateKey>(
        _ reply: URL, tunnel: DevTunnel, device: Key, issuer: String, purpose: String, state: String, nonce: String = ""
    ) throws -> Data where Key.PublicKey == P256.KeyAgreement.PublicKey {
        let prefix = "agenticremote-login://phone/\(purpose)#"
        let raw = reply.absoluteString
        guard raw.hasPrefix(prefix), raw.utf8.count <= 24_000 else { throw HubError.malformed }
        let box = try Data(webValue: String(raw.dropFirst(prefix.count)))
        guard box.count > 81 else { throw HubError.malformed }
        var receiver = try HPKE.Recipient(privateKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
            info: Data("AgenticRemote.phone.v1|\(purpose)|\(tunnel.origin.url.absoluteString)|\(state)|\(nonce)".utf8),
            encapsulatedKey: box.prefix(65), authenticatedBy: PhoneLoginKeys.decode(issuer))
        return try receiver.open(box.dropFirst(65))
    }

    /// The proof, and that this app can read why the hub could not finish. An older hub ignores the second.
    package static func headers(proof: String) -> [String: String] {
        ["X-Agentic-Phone-Proof": proof, "X-Agentic-Phone-Failure": "1"]
    }

    package static func finish<Key: HPKEDiffieHellmanPrivateKey>(
        _ tunnel: DevTunnel, device: Key, issuer: String, browser: any PhoneLoginBrowser, current: () -> Bool,
        state: String, challenge: Data, rememberPhone: @escaping @MainActor @Sendable () -> Bool = { true }
    ) async throws -> TunnelGrant where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard let nonce = String(data: challenge, encoding: .utf8),
              try Data(webValue: state).count == 32, try Data(webValue: nonce).count == 32 else {
            throw HubError.malformed
        }
        guard current(), !Task.isCancelled,
              let url = URL(string: "\(tunnel.origin.url.absoluteString)/api/phone-login/confirm?state=\(state)") else {
            throw HubError.stale
        }
        var sender = try HPKE.Sender(recipientKey: PhoneLoginKeys.decode(issuer), ciphersuite: .P256_SHA256_AES_GCM_256,
            info: Data("AgenticRemote.phone.v1|proof|\(tunnel.origin.url.absoluteString)|\(state)|\(nonce)".utf8),
            authenticatedBy: device)
        let proof = try sender.encapsulatedKey + sender.seal(Data("connect".utf8))
        let reply = try await browser.authenticate(url, proof: proof.webValue)
        guard current(), !Task.isCancelled else { throw HubError.stale }
        if reply.absoluteString.hasPrefix("agenticremote-login://phone/failure#") {
            throw try PhoneTunnelIssue(report: open(reply, tunnel: tunnel, device: device, issuer: issuer,
                                                    purpose: "failure", state: state, nonce: nonce))
        }
        let result = try open(reply, tunnel: tunnel, device: device, issuer: issuer, purpose: "complete", state: state, nonce: nonce)
        let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
        return try TunnelGrant(tunnel, data: result, pairing: .init(data: result, binding: binding), rememberPhone: rememberPhone)
    }

    package static func authorize<Key: HPKEDiffieHellmanPrivateKey>(
        _ tunnel: DevTunnel, device: Key, issuer: String, browser: any PhoneLoginBrowser,
        current: () -> Bool, rememberPhone: @escaping @MainActor @Sendable () -> Bool = { true }
    ) async throws -> TunnelGrant where Key.PublicKey == P256.KeyAgreement.PublicKey {
        let origin = tunnel.origin.url.absoluteString
        let state = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
        guard current(), !Task.isCancelled, let url = URL(string: "\(origin)/api/phone-login/start?state=\(state)") else {
            throw HubError.stale
        }
        _ = try PhoneLoginKeys.decode(issuer)
        let reply = try await browser.authenticate(url, proof: nil)
        guard current(), !Task.isCancelled else { throw HubError.stale }
        let first = try open(reply, tunnel: tunnel, device: device, issuer: issuer, purpose: "challenge", state: state)
        return try await finish(tunnel, device: device, issuer: issuer, browser: browser, current: current,
            state: state, challenge: first, rememberPhone: rememberPhone)
    }
}
