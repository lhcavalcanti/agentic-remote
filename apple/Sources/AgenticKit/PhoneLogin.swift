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
    package static func authorize<Key: HPKEDiffieHellmanPrivateKey>(
        _ tunnel: DevTunnel, device: Key, issuer: String, browser: any PhoneLoginBrowser,
        current: () -> Bool, rememberPhone: @escaping @MainActor @Sendable () -> Bool = { true }
    ) async throws -> TunnelGrant where Key.PublicKey == P256.KeyAgreement.PublicKey {
        let host = try PhoneLoginKeys.decode(issuer)
        let origin = tunnel.origin.url.absoluteString
        let state = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
        func info(_ purpose: String, _ nonce: String) -> Data {
            Data("AgenticRemote.phone.v1|\(purpose)|\(origin)|\(state)|\(nonce)".utf8)
        }
        func exchange(_ path: String, proof: String?, purpose: String, nonce: String) async throws -> Data {
            guard current(), !Task.isCancelled,
                  let url = URL(string: "\(origin)/api/phone-login/\(path)?state=\(state)") else { throw HubError.stale }
            let reply = try await browser.authenticate(url, proof: proof)
            guard current(), !Task.isCancelled else { throw HubError.stale }
            let prefix = "agenticremote-login://phone/\(purpose)#"
            let raw = reply.absoluteString
            guard raw.hasPrefix(prefix), raw.utf8.count <= 24_000 else { throw HubError.malformed }
            let box = try Data(webValue: String(raw.dropFirst(prefix.count)))
            guard box.count > 65 + 16 else { throw HubError.malformed }
            var receiver = try HPKE.Recipient(privateKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
                                              info: info(purpose, nonce), encapsulatedKey: box.prefix(65),
                                              authenticatedBy: host)
            return try receiver.open(box.dropFirst(65))
        }
        let first = try await exchange("start", proof: nil, purpose: "challenge", nonce: "")
        guard let nonce = String(data: first, encoding: .utf8),
              try Data(webValue: nonce).count == 32 else { throw HubError.malformed }
        var sender = try HPKE.Sender(recipientKey: host, ciphersuite: .P256_SHA256_AES_GCM_256,
                                     info: info("proof", nonce), authenticatedBy: device)
        let proof = try sender.encapsulatedKey + sender.seal(Data("connect".utf8))
        let result = try await exchange("confirm", proof: proof.webValue, purpose: "complete", nonce: nonce)
        let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
        return try TunnelGrant(tunnel, data: result, pairing: .init(data: result, binding: binding), rememberPhone: rememberPhone)
    }
}
