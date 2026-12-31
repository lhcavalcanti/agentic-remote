import CryptoKit
import Foundation

@MainActor package final class PhoneEnrollmentSession {
    package enum Failure: String, LocalizedError {
        case issuerChanged = "issuer-changed", pairingChanged = "pairing-changed", storage, incomplete
        package var errorDescription: String? {
            switch self {
            case .issuerChanged: "The computer's pairing key has changed. Forget the old pairing first, then scan again."
            case .pairingChanged: "This pairing code doesn't match the selected profile and device. Keep the existing pairing or forget it before scanning again."
            case .storage: "Couldn't save this pairing attempt securely. Unlock this iPhone and check its passcode."
            case .incomplete: "Pairing didn't finish. Tap Connect to try a new sign-in; this attempt won't be repeated."
            }
        }
    }

    package struct Request: Codable, Sendable {
        package let url: URL
        package let state: String
        package let sequence: Int64
        package let proposal: PhoneEnrollment.Proposal
    }
    private struct Pending: Codable {
        let request: Request
        let uncertain: Bool
        let received: String?
    }
    private struct Proof: Encodable {
        let issued: Int64
        let sequence: Int64
        let proposal: String
    }
    private struct Floor: Decodable { let sequence: Int64? }
    private let profile: UUID
    private let storage: any LoginVault
    private var receivedState: String?

    package init(profile: UUID, storage: (any LoginVault)? = nil) {
        self.profile = profile
        self.storage = storage ?? DeviceLoginVault(purpose: .phoneEnrollment)
    }
    private func load() throws -> Pending? {
        guard let data = try storage.load(profile) else { return nil }
        guard data.count <= 16_384 else { throw Failure.storage }
        let value = try PropertyListDecoder().decode(Pending.self, from: data)
        guard value.request.sequence > 0, value.request.sequence <= PhoneStart.maximumSequence,
              try Data(webValue: value.request.state).count == 32 else { throw Failure.storage }
        return value
    }
    package func isPending() throws -> Bool { try load()?.uncertain == true }
    package func forget() throws { try storage.remove(profile) }

    package func sequence(tunnel: DevTunnel, device: String, issuer: String) throws -> Int64 {
        guard let pending = try load() else { return 0 }
        guard pending.request.proposal.origin == tunnel.origin.url.absoluteString,
              pending.request.proposal.deviceKey == device else { throw Failure.pairingChanged }
        guard pending.request.proposal.issuer == issuer else { throw Failure.issuerChanged }
        return pending.request.sequence
    }

    package func completed(tunnel: DevTunnel, device: String, issuer: String) throws {
        _ = try sequence(tunnel: tunnel, device: device, issuer: issuer)
        try forget()
    }

    package func open<Key: HPKEDiffieHellmanPrivateKey>(
        _ reply: URL, request: Request, device: Key
    ) throws -> Data where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard let pending = try load(), pending.request.state == request.state,
              pending.request.proposal.id == request.proposal.id,
              pending.request.url == request.url,
              try pending.request.proposal.digest() == request.proposal.digest(),
              pending.request.sequence == request.sequence, pending.received == nil,
              receivedState != request.state, PhoneLoginKeys.encode(device.publicKey) == request.proposal.deviceKey,
              reply.absoluteString.utf8.count <= 24_000 else { throw Failure.incomplete }
        let purposes = ["complete", "failure"]
        guard let purpose = purposes.first(where: {
            reply.absoluteString.hasPrefix("agenticremote-login://phone/v2-\($0)#")
        }) else { throw Failure.incomplete }
        let box = String(reply.absoluteString.dropFirst("agenticremote-login://phone/v2-\(purpose)#".count))
        let bytes = try Data(webValue: box)
        guard bytes.webValue == box, bytes.count > 81 else { throw Failure.incomplete }
        var receiver = try HPKE.Recipient(privateKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
            info: Self.info(request.proposal, state: request.state, purpose: purpose), encapsulatedKey: bytes.prefix(65),
            authenticatedBy: PhoneLoginKeys.decode(request.proposal.issuer))
        let data = try receiver.open(bytes.dropFirst(65))
        if purpose == "complete" {
            receivedState = request.state
            let digest = SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
            try storage.save(PropertyListEncoder().encode(Pending(request: request, uncertain: true, received: digest)),
                             id: profile, paired: true)
        }
        if purpose == "failure" {
            if let floor = try JSONDecoder().decode(Floor.self, from: data).sequence {
                guard floor >= 0, floor <= PhoneStart.maximumSequence else { throw Failure.incomplete }
                let updated = Request(url: request.url, state: request.state, sequence: max(request.sequence, floor),
                                      proposal: request.proposal)
                try storage.save(PropertyListEncoder().encode(Pending(request: updated, uncertain: true, received: nil)),
                                 id: profile, paired: true)
            }
        }
        return data
    }

    private static func digest(_ value: String) -> String {
        SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
    }
    private static func info(_ proposal: PhoneEnrollment.Proposal, state: String, purpose: String) -> Data {
        Data("AgenticRemote.phone.v2|\(purpose)|\(proposal.origin)|\(digest(proposal.deviceKey))|\(digest(proposal.issuer))|\(state)|\(proposal.id)".utf8)
    }

    // Called only by a fresh explicit scan/sign-in, never to retry a saved request.
    package func begin<Key: HPKEDiffieHellmanPrivateKey>(
        _ invitation: PhoneEnrollment, tunnel: DevTunnel, device: Key, existingIssuer: String?,
        now: Date = .now
    ) throws -> Request where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard invitation.origin.url == tunnel.origin.url else { throw Failure.pairingChanged }
        if let existingIssuer, existingIssuer != invitation.issuer { throw Failure.issuerChanged }
        let proposal = try invitation.proposal(device: device.publicKey)
        let prior = try load()
        if let prior {
            if prior.request.proposal.issuer != proposal.issuer { throw Failure.issuerChanged }
            guard prior.request.proposal.origin == proposal.origin,
                  prior.request.proposal.deviceKey == proposal.deviceKey else { throw Failure.pairingChanged }
        }
        let milliseconds = now.timeIntervalSince1970 * 1000
        guard milliseconds.isFinite, milliseconds >= 0, milliseconds <= 9_007_199_254_740_991,
              invitation.expires > now else { throw PhoneEnrollment.Failure.expired }
        let sequence = (prior?.request.sequence ?? 0) + 1
        guard sequence <= PhoneStart.maximumSequence else { throw Failure.storage }
        let state = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
        let bytes = try JSONEncoder().encode(Proof(issued: Int64(milliseconds), sequence: sequence, proposal: proposal.digest()))
        var sender = try HPKE.Sender(recipientKey: PhoneLoginKeys.decode(proposal.issuer),
            ciphersuite: .P256_SHA256_AES_GCM_256, info: Self.info(proposal, state: state, purpose: "pair-start"),
            authenticatedBy: device)
        let proof = try (sender.encapsulatedKey + sender.seal(bytes)).webValue
        let encoded = try JSONEncoder().encode(proposal).webValue
        guard let url = URL(string: "\(proposal.origin)/api/phone-login/pair/\(encoded)/\(proof)/start?state=\(state)") else {
            throw Failure.incomplete
        }
        let request = Request(url: url, state: state, sequence: sequence, proposal: proposal)
        try storage.save(PropertyListEncoder().encode(Pending(request: request, uncertain: true, received: nil)), id: profile, paired: true)
        receivedState = nil
        return request
    }
}
