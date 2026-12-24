import Foundation
import LocalAuthentication
import Security

@MainActor package protocol LoginVault {
    func load(_ id: UUID) throws -> Data?
    func save(_ data: Data, id: UUID, paired: Bool) throws
    func remove(_ id: UUID) throws
    func loadControl(_ profile: UUID) throws -> Data?
    func saveControl(_ data: Data, profile: UUID) throws
}

// Only a stable slot ID, a scoped identity digest and deletion intent go
// here. Unlike preferences this file is replaced before the call returns.
extension LoginVault {
    private func controlFile(_ profile: UUID) -> URL {
        URL.applicationSupportDirectory.appending(path: "NativeLogins-v1/\(profile.uuidString).index")
    }

    package func loadControl(_ profile: UUID) throws -> Data? {
        do { return try Data(contentsOf: controlFile(profile)) }
        catch CocoaError.fileReadNoSuchFile { return nil }
    }

    package func saveControl(_ data: Data, profile: UUID) throws {
        let file = controlFile(profile)
        var directory = file.deletingLastPathComponent()
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                                                attributes: [.posixPermissions: 0o700])
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try directory.setResourceValues(flags)
        #if os(iOS)
        try data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        #else
        try data.write(to: file, options: .atomic)
        #endif
    }
}

struct DeviceLoginVault: LoginVault {
    #if os(macOS)
    // Ad hoc sandbox builds have no data-protection Keychain entitlement.
    // Classic Keychain ACLs may prompt again when the app's cdhash changes.
    private func file(_ id: UUID) -> URL {
        URL.applicationSupportDirectory.appending(path: "NativeLogins-v1/\(id.uuidString).sealed")
    }

    private func seal(_ id: UUID) -> DeviceSeal {
        DeviceSeal(context: Data("AgenticRemote/login/v1/\(id.uuidString)".utf8))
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
            kSecAttrService as String: Bundle.main.bundleIdentifier! + ".native-login.v1",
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
