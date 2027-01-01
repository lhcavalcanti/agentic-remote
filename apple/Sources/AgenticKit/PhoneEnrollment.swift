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

    private static let alphabet = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:".utf8)

    private static func base45(_ bytes: [UInt8]) -> String {
        var result = [UInt8]()
        for index in stride(from: 0, to: bytes.count, by: 2) {
            let pair = index + 1 < bytes.count
            let value = pair ? Int(bytes[index]) * 256 + Int(bytes[index + 1]) : Int(bytes[index])
            result += [alphabet[value % 45], alphabet[value / 45 % 45]]
            if pair { result.append(alphabet[value / 2025]) }
        }
        return String(decoding: result, as: UTF8.self)
    }

    private static func decode(_ qr: String) throws -> Invitation {
        let compact = "ARPHONE:"
        if qr.hasPrefix(compact) {
            let text = Array(qr.dropFirst(compact.count).utf8)
            guard !text.isEmpty, text.count <= 270, text.count % 3 != 1 else { throw Failure.invalid }
            var bytes = [UInt8]()
            for index in stride(from: 0, to: text.count, by: 3) {
                let group = Array(text[index..<min(index + 3, text.count)])
                let digits = group.compactMap { alphabet.firstIndex(of: $0) }
                guard digits.count == group.count else { throw Failure.invalid }
                let value = digits[0] + digits[1] * 45 + (digits.count == 3 ? digits[2] * 2025 : 0)
                if digits.count == 3 {
                    guard value <= 65535 else { throw Failure.invalid }
                    bytes += [UInt8(value >> 8), UInt8(value & 255)]
                } else {
                    guard value <= 255 else { throw Failure.invalid }
                    bytes.append(UInt8(value))
                }
            }
            guard base45(bytes) == String(qr.dropFirst(compact.count)) else { throw Failure.invalid }
            var cursor = 0
            func take(_ count: Int) throws -> Data {
                guard cursor + count <= bytes.count else { throw Failure.invalid }
                defer { cursor += count }
                return Data(bytes[cursor..<cursor + count])
            }
            func number(_ count: Int) throws -> Int64 {
                try take(count).reduce(Int64(0)) { ($0 << 8) | Int64($1) }
            }
            guard try number(1) == 1 else { throw Failure.invalid }
            let issued = try number(4) * 1000, ttl = try number(2), port = try number(2), idLength = try number(1)
            guard (1...300).contains(ttl), (1...65535).contains(port), (1...57).contains(idLength),
                  let id = String(data: try take(Int(idLength)), encoding: .utf8),
                  id.range(of: "^[a-z0-9](?:[a-z0-9-]{0,55}[a-z0-9])?$", options: .regularExpression) != nil
            else { throw Failure.invalid }
            let clusterLength = try number(1)
            guard (1...15).contains(clusterLength),
                  let cluster = String(data: try take(Int(clusterLength)), encoding: .utf8),
                  cluster.range(of: "^[a-z][a-z0-9]{0,14}$", options: .regularExpression) != nil,
                  id.utf8.count + String(port).utf8.count + 1 <= 63
            else { throw Failure.invalid }
            let invitationID = try take(32), secret = try take(32), compressed = try take(33)
            guard cursor == bytes.count, let first = compressed.first, first == 2 || first == 3 else { throw Failure.invalid }
            let issuer = try P256.KeyAgreement.PublicKey(compressedRepresentation: compressed)
            guard issuer.compressedRepresentation == compressed else { throw Failure.invalid }
            return Invitation(version: 2, id: invitationID.webValue,
                origin: "https://\(id)-\(port).\(cluster).devtunnels.ms",
                issuer: PhoneLoginKeys.encode(issuer), secret: secret.webValue, issued: issued, expires: issued + ttl * 1000)
        }
        let prefix = "agenticremote-pair://invite#"
        guard qr.hasPrefix(prefix),
              let data = try? Data(webValue: String(qr.dropFirst(prefix.count))),
              data.webValue == String(qr.dropFirst(prefix.count)),
              let fields = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              Set(fields.keys) == ["version", "id", "origin", "issuer", "issued", "expires", "secret"]
        else { throw Failure.invalid }
        return try JSONDecoder().decode(Invitation.self, from: data)
    }

    package init(qr: String, now: Date = .now) throws {
        guard qr.utf8.count <= 4096, let value = try? Self.decode(qr),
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
