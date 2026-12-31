import CryptoKit
import Foundation
import Observation

@MainActor @Observable package final class PhoneTunnelRuntime {
    private let helper: PhoneTunnelMaintenance
    private let pairing: PhoneEnrollmentSession
    private let profileID: UUID
    private weak var client: Hub?
    private var pending: TunnelGrant.PhoneAuthorization?
    private var closed = false
    private var checking = false
    private var lastChecked: ContinuousClock.Instant?
    private var attempted: Data?
    package private(set) var issue: PhoneTunnelIssue?

    package init(profile: UUID, transport: URLProtocol.Type? = nil, storage: (any LoginVault)? = nil,
                 enrollmentStorage: (any LoginVault)? = nil) {
        profileID = profile
        helper = PhoneTunnelMaintenance(profile: profile, transport: transport, storage: storage)
        pairing = PhoneEnrollmentSession(profile: profile, storage: enrollmentStorage)
    }

    package func close() { closed = true; client = nil; pending = nil; helper.close() }
    package func forget() throws { try helper.forget(); try pairing.forget() }
    package func cannotReadPairing() { issue = PhoneTunnelIssue(code: "pairing-unavailable", command: nil) }
    package func attach(_ client: Hub) throws {
        guard !closed, client.phoneGrant != nil else { throw HubError.stale }
        self.client = client
        lastChecked = nil
    }

    package func authorize<Key: HPKEDiffieHellmanPrivateKey>(
        _ tunnel: DevTunnel, device: Key, issuer: String, browser: any PhoneLoginBrowser, current: () -> Bool,
        rememberPhone: @escaping @MainActor @Sendable () -> Bool, enrollment: PhoneEnrollment? = nil
    ) async throws -> TunnelGrant where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !closed else { throw HubError.stale }
        pending = nil
        let grant: TunnelGrant
        if let enrollment {
            let request = try pairing.begin(enrollment, tunnel: tunnel, device: device, existingIssuer: issuer)
            let reply = try await browser.authenticate(request.url, proof: nil)
            guard !closed, current(), !Task.isCancelled else { throw HubError.stale }
            let data = try pairing.open(reply, request: request, device: device)
            grant = try helper.receivedEnrollment(data, tunnel: tunnel, device: PhoneLoginKeys.encode(device.publicKey),
                issuer: issuer, failure: reply.absoluteString.hasPrefix("agenticremote-login://phone/v2-failure#"), remember: rememberPhone)
        } else {
            let floor = try pairing.sequence(tunnel: tunnel, device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
            grant = try await helper.authorize(tunnel, device: device, issuer: issuer, browser: browser,
                current: current, rememberPhone: rememberPhone, sequenceFloor: floor)
        }
        guard !closed, current(), !Task.isCancelled, case .phone(let received) = grant.saved else { throw HubError.stale }
        pending = received
        return grant
    }

    package func settle(profile: Profile, logins: NativeLogins, device: P256.KeyAgreement.PublicKey,
                        issuer: String) throws -> Bool {
        guard !closed, profile.id == profileID else { throw HubError.stale }
        guard let pending, let client, client.lease?.held == true, client.acceptedPhoneGrant,
              let grant = client.phoneGrant, case .phone(let current) = grant.saved,
              current == pending, try logins.phoneGrantSaved(client: client, profile: profile) else { return false }
        try helper.signedIn(grant, device: device, issuer: issuer)
        try pairing.completed(tunnel: grant.tunnel, device: PhoneLoginKeys.encode(device), issuer: issuer)
        self.pending = nil
        issue = nil
        return true
    }

    package func poll<Key: HPKEDiffieHellmanPrivateKey>(
        profile: Profile, logins: NativeLogins, device: Key, issuer: String, current: () -> Bool,
        rememberPhone: @escaping @MainActor @Sendable () -> Bool
    ) async where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !closed, !checking, current(), !Task.isCancelled, profile.id == profileID,
              let client, client.origin == profile.origin, let grant = client.phoneGrant,
              !grant.expired, client.lease?.held == true, logins.hasLogin(profileID),
              case .phone(let authorization) = grant.saved else { return }
        checking = true
        defer { checking = false }
        guard authorization.binding == TunnelGrant.PhoneAuthorization.binding(
            device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer
        ) else {
            issue = PhoneTunnelIssue(code: "pairing-changed", command: nil)
            return
        }
        var renewing = false, submitted = false
        do {
            if client.lease?.unsaved != nil { logins.retryStorage() }
            _ = try settle(profile: profile, logins: logins, device: device.publicKey, issuer: issuer)
            let now = ContinuousClock.now
            guard lastChecked.map({ $0.duration(to: now) >= .seconds(300) }) ?? true else { return }
            lastChecked = now
            let status = try await helper.inspect(grant, device: device, issuer: issuer, current: current)
            guard !closed, current(), !Task.isCancelled else { return }
            issue = status
            guard status == nil, helper.mayRenew, rememberPhone(), client.lease?.unsaved == nil,
                  !authorization.valid(at: .now.addingTimeInterval(900), remember: true) else { return }
            let identity = Data(SHA256.hash(data: authorization.data + authorization.binding +
                Data("|\(authorization.expires.timeIntervalSince1970)|\(authorization.issuerExpires?.timeIntervalSince1970 ?? 0)".utf8)))
            guard attempted != identity else { return }
            renewing = true
            attempted = identity
            _ = try await helper.renew(grant, device: device, issuer: issuer, current: current,
                                       rememberPhone: rememberPhone, willSubmit: { submitted = true }) { next in
                if case .phone(let received) = next.saved { pending = received }
                let saved = try logins.persistPhone(next, client: client, profile: profile)
                return saved
            }
            pending = nil
            issue = nil
        } catch let problem as PhoneTunnelIssue {
            guard !closed, current(), !Task.isCancelled else { return }
            issue = problem.code == "unsupported" ? nil : problem
            if renewing && (!submitted || problem.attempted == false) { attempted = nil }
        } catch {
            guard !closed, current(), !Task.isCancelled else { return }
            if renewing && !submitted { attempted = nil }
            issue = PhoneTunnelIssue(code: "maintenance-offline", command: nil)
        }
    }
}
