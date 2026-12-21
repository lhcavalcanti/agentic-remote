import CryptoKit
import Foundation
import LocalAuthentication

/// A device-bound archive. Neither the private key nor the derived AES key is exported.
@MainActor package final class DraftArchive {
    package struct Entry: Codable {
        package let key: Key?
        package let generation: String?
        package let text: String
        package let delivery: UUID?
        package let unconfirmed: Bool?
        package init(key: Key?, generation: String?, text: String, delivery: UUID? = nil, unconfirmed: Bool? = nil) {
            self.key = key
            self.generation = generation
            self.text = text
            self.delivery = delivery
            self.unconfirmed = unconfirmed
        }
    }

    private struct Envelope: Codable {
        let wrapped, peer, ciphertext: Data
    }
    private struct Keys {
        let wrapped, peer: Data
        let aes: SymmetricKey
    }

    private let context: Data
    private var keys: Keys?
    private var loaded = false
    package let profile: UUID
    package let file: URL
    package static var directory: URL { URL.applicationSupportDirectory.appending(path: "Drafts-v1") }

    package init(profile: UUID, origin: URL, root: URL = DraftArchive.directory) {
        self.profile = profile
        context = Data("AgenticRemote/draft/v1/\(profile.uuidString)/\(origin.absoluteString)".utf8)
        let name = SHA256.hash(data: context).map { String(format: "%02x", $0) }.joined()
        file = root.appending(path: profile.uuidString).appending(path: name + ".sealed")
    }

    private func key(for envelope: Envelope?) throws -> Keys {
        let auth = LAContext()
        auth.interactionNotAllowed = true
        let device: SecureEnclave.P256.KeyAgreement.PrivateKey
        let peer: P256.KeyAgreement.PublicKey
        if let envelope {
            device = try .init(dataRepresentation: envelope.wrapped, authenticationContext: auth)
            peer = try .init(rawRepresentation: envelope.peer)
        } else {
            device = try .init(authenticationContext: auth)
            peer = P256.KeyAgreement.PrivateKey().publicKey
        }
        let secret = try device.sharedSecretFromKeyAgreement(with: peer)
        let aes = secret.hkdfDerivedSymmetricKey(using: SHA256.self, salt: device.publicKey.rawRepresentation,
                                                  sharedInfo: context, outputByteCount: 32)
        return Keys(wrapped: device.dataRepresentation, peer: peer.rawRepresentation, aes: aes)
    }

    package func load() throws -> [Entry] {
        loaded = false
        keys = nil
        guard FileManager.default.fileExists(atPath: file.path) else { loaded = true; return [] }
        let data = try Data(contentsOf: file)
        let envelope = try PropertyListDecoder().decode(Envelope.self, from: data)
        let material = try key(for: envelope)
        let plain = try AES.GCM.open(.init(combined: envelope.ciphertext), using: material.aes, authenticating: context)
        let entries = try JSONDecoder().decode([Entry].self, from: plain)
        keys = material
        loaded = true
        return entries
    }

    package func save(_ entries: [Entry]) throws {
        guard loaded else { throw HubError.stale }
        let fs = FileManager.default
        if entries.isEmpty {
            if fs.fileExists(atPath: file.path) { try fs.removeItem(at: file) }
            keys = nil
            return
        }
        let material = try keys ?? key(for: nil)
        let box = try AES.GCM.seal(JSONEncoder().encode(entries), using: material.aes, authenticating: context)
        guard let ciphertext = box.combined else { throw HubError.malformed }
        let envelope = Envelope(wrapped: material.wrapped, peer: material.peer, ciphertext: ciphertext)
        var directory = file.deletingLastPathComponent()
        try fs.createDirectory(at: directory, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        var flags = URLResourceValues()
        flags.isExcludedFromBackup = true
        try directory.setResourceValues(flags)
        let encoder = PropertyListEncoder()
        encoder.outputFormat = .binary
        try encoder.encode(envelope).write(to: file, options: .atomic)
        try fs.setAttributes([.posixPermissions: 0o600], ofItemAtPath: file.path)
        keys = material
    }

    static func forget(profile: UUID, root: URL) throws {
        let directory = root.appending(path: profile.uuidString)
        let fs = FileManager.default
        guard fs.fileExists(atPath: directory.path) else { return }
        guard try directory.resourceValues(forKeys: [.isSymbolicLinkKey]).isSymbolicLink != true else { throw HubError.invalidInput }
        for file in try fs.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil)
            where file.lastPathComponent.wholeMatch(of: /[0-9a-f]{64}\.sealed/) != nil {
            try fs.removeItem(at: file)
        }
    }
}
