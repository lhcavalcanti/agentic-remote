import CryptoKit
import Foundation

package enum PhoneStart {
    package static let maximumSequence: Int64 = 281_474_976_710_655

    private static func field(_ data: Data) throws -> Data {
        guard data.count <= 65_535 else { throw HubError.malformed }
        return Data([UInt8(data.count >> 8), UInt8(data.count & 255)]) + data
    }
    private static func hash(_ value: String) -> Data { Data(SHA256.hash(data: Data(value.utf8))) }

    package static func encode<Key: HPKEDiffieHellmanPrivateKey>(
        origin: String, device: Key, issuer: String, epoch: String?, generation: String?,
        sequence: Int64, issued: TimeInterval
    ) throws -> String where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard sequence > 0, sequence <= maximumSequence, issued.isFinite, issued.rounded(.down) == issued,
              issued >= 0, issued <= TimeInterval(UInt32.max) else { throw HubError.malformed }
        let host = try PhoneLoginKeys.decode(issuer)
        let deviceHash = hash(PhoneLoginKeys.encode(device.publicKey)), issuerHash = hash(issuer)
        var header = Data(deviceHash.prefix(4))
        for shift in stride(from: 40, through: 0, by: -8) { header.append(UInt8((sequence >> shift) & 255)) }
        let time = UInt32(issued)
        for shift in stride(from: 24, through: 0, by: -8) { header.append(UInt8((time >> shift) & 255)) }
        guard let epoch, let generation else {
            // An opaque legacy state with a device hint permits a fresh nonce
            // challenge after interrupted enrollment; it proves no authority.
            let random = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).prefix(18) }
            return (header + random).webValue
        }
        guard try Data(webValue: epoch).count == 32, try Data(webValue: generation).count == 32 else {
            throw HubError.malformed
        }
        let origin = Data(origin.utf8)
        let info = try [issuerHash, deviceHash, Data(epoch.utf8), Data(generation.utf8), origin]
            .reduce(Data()) { try $0 + field($1) }
        let secret = try device.sharedSecretFromKeyAgreement(with: host)
        guard secret.withUnsafeBytes({ $0.count == 32 && $0.contains(where: { $0 != 0 }) }) else { throw HubError.malformed }
        let key = secret.hkdfDerivedSymmetricKey(using: SHA256.self,
            salt: Data("AgenticRemote.phone.compact-start.v1".utf8), sharedInfo: info, outputByteCount: 32)
        let input = try Data([1]) + field(origin) + issuerHash + deviceHash + header
        return (header + Data(HMAC<SHA256>.authenticationCode(for: input, using: key)).prefix(18)).webValue
    }
}
