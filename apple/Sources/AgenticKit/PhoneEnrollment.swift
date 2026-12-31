import CryptoKit
import Foundation

package struct PhoneEnrollment: Sendable {
    package enum Failure: String, LocalizedError {
        case invalid = "invalid-qr", expired = "expired-qr"
        package var errorDescription: String? {
            switch self {
            case .invalid: "This isn't a valid private hub pairing code. Ask the hub owner for a new code."
            case .expired: "This pairing code expired. Ask the hub owner for a new code."
            }
        }
    }

    private struct Invitation: Decodable {
        let version: Int
        let id, origin, issuer, secret: String
        let issued, expires: Int64
    }

    package struct Proposal: Codable, Sendable {
        package let version: Int
        package let id, origin, issuer, deviceKey, mac, comparison: String

        package func digest() throws -> String {
            let array: [Any] = [version, id, origin, issuer, deviceKey, mac, comparison]
            let bytes = try JSONSerialization.data(withJSONObject: array, options: .withoutEscapingSlashes)
            return SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
        }
    }

    package let origin: Origin
    package let issuer: String
    package let expires: Date
    private let invitation: Invitation
    private let secret: Data

    package init(qr: String, now: Date = .now) throws {
        let prefix = "agenticremote-pair://invite#"
        guard qr.utf8.count <= 4096, qr.hasPrefix(prefix),
              let data = try? Data(webValue: String(qr.dropFirst(prefix.count))),
              data.webValue == String(qr.dropFirst(prefix.count)),
              let fields = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              Set(fields.keys) == ["version", "id", "origin", "issuer", "issued", "expires", "secret"],
              let value = try? JSONDecoder().decode(Invitation.self, from: data),
              value.version == 2, value.issued >= 0, value.expires >= value.issued,
              value.expires <= 9_007_199_254_740_991, value.expires - value.issued > 0,
              value.expires - value.issued <= 300_000,
              let origin = try? Origin(value.origin), origin.tunnel != nil,
              origin.url.absoluteString == value.origin,
              let key = try? PhoneLoginKeys.decode(value.issuer), PhoneLoginKeys.encode(key) == value.issuer,
              let id = try? Data(webValue: value.id), id.count == 32, id.webValue == value.id,
              let secret = try? Data(webValue: value.secret), secret.count == 32, secret.webValue == value.secret
        else { throw Failure.invalid }
        let milliseconds = now.timeIntervalSince1970 * 1000
        guard milliseconds.isFinite, milliseconds >= 0, milliseconds <= 9_007_199_254_740_991,
              Double(value.issued) <= milliseconds + 60_000 else { throw Failure.invalid }
        guard Double(value.expires) > milliseconds else { throw Failure.expired }
        self.origin = origin
        issuer = value.issuer
        expires = Date(timeIntervalSince1970: Double(value.expires) / 1000)
        invitation = value
        self.secret = secret
    }

    package func proposal(device: P256.KeyAgreement.PublicKey) throws -> Proposal {
        let key = PhoneLoginKeys.encode(device)
        guard key != issuer else { throw Failure.invalid }
        let transcript: [Any] = [
            invitation.version, invitation.id, invitation.origin, issuer, key, invitation.issued, invitation.expires
        ]
        let data = try JSONSerialization.data(withJSONObject: transcript, options: .withoutEscapingSlashes)
        func authenticate(_ purpose: String) -> Data {
            Data(HMAC<SHA256>.authenticationCode(
                for: Data("AgenticRemote.phone.pair.v2|\(purpose)|".utf8) + data, using: SymmetricKey(data: secret)))
        }
        let code = authenticate("comparison").prefix(6).map { String(format: "%02X", $0) }.joined()
        let comparison = "\(code.prefix(4))-\(code.dropFirst(4).prefix(4))-\(code.dropFirst(8))"
        return Proposal(version: 2, id: invitation.id, origin: invitation.origin, issuer: issuer,
                        deviceKey: key, mac: authenticate("proposal").webValue, comparison: comparison)
    }
}
