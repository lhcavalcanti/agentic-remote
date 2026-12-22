#if os(iOS)
import AgenticKit
import CryptoKit
import Foundation
import LocalAuthentication
import Security

struct PhonePairing: Hashable, Sendable {
    typealias DeviceKey = SecureEnclave.P256.KeyAgreement.PrivateKey

    struct Keys: Sendable {
        let device: DeviceKey
        let issuer: String
    }

    // One add-only item: a failed or interrupted enrollment never leaves half a pairing.
    private struct Record: Codable {
        let representation: Data
        let issuer: String
    }

    enum Failure: LocalizedError {
        case unsupported, storage, invalidIssuer, existing

        var errorDescription: String? {
            switch self {
            case .unsupported: "Pairing needs an iPhone with a Secure Enclave and a device passcode. You can still use Open web."
            case .storage: "Couldn’t access the device pairing. Unlock this iPhone and check its passcode before trying again."
            case .invalidIssuer: "Enter the full 87-character issuer public key from your trusted Linux operator."
            case .existing: "A pairing already exists. Close and reopen Device pairing to review it."
            }
        }
    }

    let profile: UUID
    let origin: URL

    static var supported: Bool {
        #if targetEnvironment(simulator) || targetEnvironment(macCatalyst)
        false
        #else
        SecureEnclave.isAvailable
        #endif
    }

    private var query: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: "local.agenticremote.phone-pairing",
            kSecAttrAccount as String: profile.uuidString + "|" + origin.absoluteString,
            kSecAttrSynchronizable as String: false
        ]
    }

    @concurrent static func makeDeviceKey() async throws -> DeviceKey {
        guard supported, let access = SecAccessControlCreateWithFlags(
            nil, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .privateKeyUsage, nil
        ), let device = try? DeviceKey(accessControl: access) else { throw Failure.unsupported }
        return device
    }

    static func validIssuer(_ text: String) -> Bool {
        guard text.utf8.count == 87, let key = try? PhoneLoginKeys.decode(text) else { return false }
        return PhoneLoginKeys.encode(key) == text
    }

    @concurrent func load() async throws -> Keys? {
        guard Self.supported else { throw Failure.unsupported }
        var lookup = query
        let auth = LAContext()
        auth.interactionNotAllowed = true
        lookup[kSecUseAuthenticationContext as String] = auth
        lookup[kSecReturnData as String] = true
        lookup[kSecMatchLimit as String] = kSecMatchLimitOne
        var value: CFTypeRef?
        let status = SecItemCopyMatching(lookup as CFDictionary, &value)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = value as? Data,
              let record = try? PropertyListDecoder().decode(Record.self, from: data),
              Self.validIssuer(record.issuer),
              let device = try? DeviceKey(dataRepresentation: record.representation, authenticationContext: auth)
        else { throw Failure.storage }
        return Keys(device: device, issuer: record.issuer)
    }

    @concurrent func save(_ keys: Keys) async throws {
        guard Self.supported else { throw Failure.unsupported }
        guard Self.validIssuer(keys.issuer), keys.issuer != PhoneLoginKeys.encode(keys.device.publicKey)
        else { throw Failure.invalidIssuer }
        let record = Record(representation: keys.device.dataRepresentation, issuer: keys.issuer)
        guard let data = try? PropertyListEncoder().encode(record) else { throw Failure.storage }
        var item = query
        item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly
        item[kSecValueData as String] = data
        switch SecItemAdd(item as CFDictionary, nil) {
        case errSecSuccess: return
        case errSecDuplicateItem: throw Failure.existing
        default: throw Failure.storage
        }
    }

    @concurrent func forget() async throws { try remove() }

    func remove() throws {
        let status = SecItemDelete(query as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else { throw Failure.storage }
    }
}
#endif
