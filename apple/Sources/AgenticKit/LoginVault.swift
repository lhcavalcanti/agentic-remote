import Foundation
import LocalAuthentication
import Security

/// One record per profile, keyed by the profile ID.
@MainActor package protocol LoginVault {
    func load(_ id: UUID) throws -> Data?
    func save(_ data: Data, id: UUID, paired: Bool) throws
    func remove(_ id: UUID) throws
}

struct DeviceLoginVault: LoginVault {
    enum Purpose { case login, phoneTunnel, phoneEnrollment }
    private let directory, scope: String
    init(phoneTunnel: Bool = false) { self.init(purpose: phoneTunnel ? .phoneTunnel : .login) }
    init(purpose: Purpose) {
        switch purpose {
        case .login: directory = "NativeLogins-v2"; scope = "login"
        case .phoneTunnel: directory = "PhoneTunnel-v2"; scope = "phone-tunnel"
        case .phoneEnrollment: directory = "PhoneEnrollment-v2"; scope = "phone-enrollment"
        }
    }
    #if os(macOS)
    // Ad hoc sandbox builds have no data-protection Keychain entitlement.
    // Classic Keychain ACLs may prompt again when the app's cdhash changes.
    private func file(_ id: UUID) -> URL {
        URL.applicationSupportDirectory.appending(path: "\(directory)/\(id.uuidString).sealed")
    }

    private func seal(_ id: UUID) -> DeviceSeal {
        DeviceSeal(context: Data("AgenticRemote/\(scope)/v2/\(id.uuidString)".utf8))
    }

    func load(_ id: UUID) throws -> Data? {
        do { return try seal(id).open(Data(contentsOf: file(id))) }
        catch CocoaError.fileReadNoSuchFile { return nil }
    }

    func save(_ data: Data, id: UUID, paired: Bool) throws {
        try seal(id).save(data, to: file(id))
    }

    func remove(_ id: UUID) throws {
        do { try FileManager.default.removeItem(at: file(id)) }
        catch CocoaError.fileNoSuchFile {}
    }
    #else
    private func query(_ id: UUID) -> [String: Any] {
        let context = LAContext()
        context.interactionNotAllowed = true
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Bundle.main.bundleIdentifier! + (scope == "login" ? ".native-login.v2" : ".\(scope).v2"),
            kSecAttrAccount as String: id.uuidString,
            kSecAttrSynchronizable as String: false,
            kSecUseAuthenticationContext as String: context
        ]
    }

    func load(_ id: UUID) throws -> Data? {
        var read = query(id)
        read[kSecReturnData as String] = true
        read[kSecMatchLimit as String] = kSecMatchLimitOne
        var value: CFTypeRef?
        let status = SecItemCopyMatching(read as CFDictionary, &value)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = value as? Data else { throw ProfileError.unavailable }
        return data
    }

    func save(_ data: Data, id: UUID, paired: Bool) throws {
        let match = query(id)
        let fields: [String: Any] = [
            kSecValueData as String: data,
            kSecAttrAccessible as String: paired ? kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly :
                kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        var status = SecItemUpdate(match as CFDictionary, fields as CFDictionary)
        if status == errSecItemNotFound {
            status = SecItemAdd(match.merging(fields) { _, new in new } as CFDictionary, nil)
        }
        guard status == errSecSuccess else { throw ProfileError.unavailable }
    }

    func remove(_ id: UUID) throws {
        let status = SecItemDelete(query(id) as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else { throw ProfileError.unavailable }
    }
    #endif
}
