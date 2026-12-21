import CryptoKit
import Foundation
import Observation

struct Renewal: Codable {
    let issuer, client, refresh: String
}

enum NativeAuthorization: Codable {
    case direct
    case managed(Renewal)
    case cli(Data)
    case phone(TunnelGrant.PhoneAuthorization)

    // Dynamic registration identifies a client, not an account. Only the
    // original vault record supplies the client ID and its paired refresh token.
    func recoveryBinding(for id: UUID, legacy: Bool = false) -> Data {
        let identity: String = switch self {
        case .direct: "direct"
        case .managed(let renewal):
            legacy ? "managed|\(renewal.issuer)|\(renewal.client)" : "managed|\(renewal.issuer)"
        case .cli(let account): "cli|\(account.base64EncodedString())"
        case .phone(let grant): "phone|\(grant.binding.base64EncodedString())"
        }
        return Data(SHA256.hash(data: Data("\(id)|\(identity)".utf8)))
    }
}

private struct LoginScope: Equatable, Codable {
    let profile: UUID
    let origin: Origin
    let mode: Profile.Mode
    let provider: TunnelProvider?
    let phone: Bool

    init?(_ item: Profile, phone: Bool) {
        guard let origin = item.origin, origin.url.scheme == "https", item.lan == nil,
              origin.browserOnly ? origin.tunnel != nil : item.mode == .native else { return nil }
        profile = item.id
        self.origin = origin
        mode = item.mode
        provider = item.tunnelProvider
        self.phone = phone
    }
}

private struct LoginRecord: Codable {
    let scope: LoginScope
    let authorization: NativeAuthorization
}

/// One lifetime per successful sign-in, independent of the current profile visit.
@MainActor final class LoginLease {
    fileprivate weak var owner: NativeLogins?
    fileprivate let scope: LoginScope
    fileprivate let id: UUID
    fileprivate var pending: NativeAuthorization?
    var renewal: Task<ManagedAccess.Grant, Error>?
    var verified = false

    fileprivate init(owner: NativeLogins, scope: LoginScope, id: UUID) {
        self.owner = owner
        self.scope = scope
        self.id = id
    }

    var current: Bool { owner?.leases[scope.profile] === self || owner?.candidates[scope.profile] === self }
    var hasFocus: Bool { current && owner?.defaults.data(forKey: "focus.\(id)") != nil }

    func cancelCandidate() {
        if owner?.candidates[scope.profile] === self { owner?.candidates[scope.profile] = nil }
    }

    func revoke() {
        // A rejected authorization code is not a rejection of the prior sign-in.
        guard let owner, owner.leases[scope.profile] === self else { return }
        owner.clearSaved(scope.profile)
    }

    func commit(_ authorization: NativeAuthorization?) {
        guard current, let owner else { return }
        if owner.candidates[scope.profile] === self {
            guard verified else { return }
            owner.candidates[scope.profile] = nil
            owner.leases[scope.profile] = self
        }
        guard let authorization else {
            revoke()
            owner.warning = "This sign-in can’t be renewed. Connect again after quitting."
            return
        }
        owner.save(authorization, for: self)
    }

    func rotating(_ value: Bool) {
        guard verified, current, let owner else { return }
        if value { owner.defaults.set(true, forKey: "renewing.\(id)") }
        else { owner.defaults.removeObject(forKey: "renewing.\(id)") }
    }

    private func fingerprint(_ key: Key, _ generation: String) -> Data {
        let value = "\(id)\n\(key.computer)\n\(key.session)\n\(generation)"
        return Data(SHA256.hash(data: Data(value.utf8)))
    }

    func select(_ target: Target?) {
        guard current else { return }
        let digest = target.flatMap { target in
            target.key.flatMap { key in target.generation.map { fingerprint(key, $0) } }
        }
        owner?.defaults.set(digest, forKey: "focus.\(id)")
    }

    func selected(_ rows: [Session], in snapshot: Snapshot) -> Key? {
        guard current, let digest = owner?.defaults.data(forKey: "focus.\(id)") else { return nil }
        return rows.first { row in
            guard snapshot.canReadPassively(row.computerId), let generation = snapshot.generation(row.computerId) else { return false }
            return fingerprint(row.key, generation) == digest
        }?.key
    }
}

@MainActor @Observable package final class NativeLogins {
    package typealias CachedTunnel = @MainActor (DevTunnel, TunnelProvider, Data) async throws -> TunnelGrant
    package typealias Pairing = @MainActor (UUID, URL) async throws -> Data?
    fileprivate let defaults: UserDefaults
    private let vault: any LoginVault
    @ObservationIgnored fileprivate var leases = [UUID: LoginLease]()
    @ObservationIgnored fileprivate var candidates = [UUID: LoginLease]()
    package fileprivate(set) var warning: String?
    private let retired = "retiredNativeLogins.v1"

    package init(defaults: UserDefaults, vault: (any LoginVault)? = nil) {
        self.defaults = defaults
        self.vault = vault ?? DeviceLoginVault()
        clean()
    }

    private func identifier(_ profile: UUID) -> UUID? {
        defaults.string(forKey: "nativeLogin.v1.\(profile)").flatMap(UUID.init(uuidString:))
    }

    package func hasLogin(_ profile: UUID) -> Bool { identifier(profile) != nil || leases[profile]?.pending != nil }

    private func clean() {
        guard let queued = defaults.stringArray(forKey: retired), !queued.isEmpty else { return }
        let remaining = queued.filter { value in
            guard let id = UUID(uuidString: value) else { return false }
            do { try vault.remove(id); return false }
            catch { return true }
        }
        if remaining != queued { defaults.set(remaining, forKey: retired) }
        let message = "Unlock this device to finish removing saved sign-ins."
        if !remaining.isEmpty { warning = message }
        else if warning == message { warning = nil }
    }

    private func retire(_ id: UUID) {
        defaults.removeObject(forKey: "focus.\(id)")
        defaults.removeObject(forKey: "renewing.\(id)")
        clearBindings(id)
        defaults.set((defaults.stringArray(forKey: retired) ?? []) + [id.uuidString], forKey: retired)
        clean()
    }

    private func clearBindings(_ id: UUID) {
        defaults.removeObject(forKey: "replacement.\(id)")
        defaults.removeObject(forKey: "replacement.v2.\(id)")
    }

    package func forget(_ profile: UUID) {
        candidates[profile] = nil
        clearSaved(profile)
    }

    fileprivate func clearSaved(_ profile: UUID) {
        let lease = leases.removeValue(forKey: profile)
        let old = identifier(profile)
        defaults.removeObject(forKey: "nativeLogin.v1.\(profile)")
        if let lease, lease.pending != nil {
            warning = nil
            if lease.id != old { retire(lease.id) }
        }
        if let old { retire(old) }
    }

    fileprivate func save(_ authorization: NativeAuthorization, for lease: LoginLease) {
        let profile = lease.scope.profile
        let previous = identifier(profile)
        do {
            let record = LoginRecord(scope: lease.scope, authorization: authorization)
            let data = try PropertyListEncoder().encode(record)
            try vault.save(data, id: lease.id, paired: lease.scope.phone && lease.scope.origin.tunnel != nil)
            defaults.set(lease.id.uuidString, forKey: "nativeLogin.v1.\(profile)")
            lease.pending = nil
            lease.rotating(false)
            warning = nil
            if let previous, previous != lease.id { retire(previous) }
        } catch {
            if let previous, previous != lease.id {
                let key = "replacement.v2.\(previous)"
                let binding = authorization.recoveryBinding(for: previous)
                if defaults.object(forKey: key) != nil, defaults.data(forKey: key) != binding {
                    defaults.removeObject(forKey: "nativeLogin.v1.\(profile)")
                    retire(previous)
                } else {
                    defaults.set(binding, forKey: key)
                }
            }
            lease.pending = authorization
            if let saved = identifier(profile), saved != lease.id {
                warning = "Couldn’t save this sign-in. Unlock this device before quitting. The previous login may reopen next time. Disconnect before switching accounts."
            } else {
                warning = "Couldn’t save sign-in securely. Unlock this device before quitting. Otherwise, connect again next time."
            }
        }
    }

    package func retryStorage() {
        for lease in leases.values {
            if let pending = lease.pending { save(pending, for: lease) }
        }
        clean()
    }

    package func remember(_ client: Hub, profile: Profile) {
        guard client.lease == nil, !client.signedIn, let scope = LoginScope(profile, phone: client.policy == .phone),
              scope.origin == client.origin else { return }
        let lease = LoginLease(owner: self, scope: scope, id: UUID())
        // Keep an already approved rotation alive until the replacement has
        // completed its own authenticated roster, even if its browser is cancelled.
        candidates[profile.id] = lease
        client.lease = lease
    }

    package func restore(_ profile: Profile, policy: Hub.Policy, transport: URLProtocol.Type?,
                         cached: CachedTunnel? = nil, pairing: Pairing? = nil) async throws -> Hub? {
        guard leases[profile.id]?.pending == nil else { throw HubError.offline }
        guard let id = identifier(profile.id), let scope = LoginScope(profile, phone: policy == .phone) else { return nil }
        let lease: LoginLease
        if let existing = leases[profile.id], existing.id == id {
            lease = existing
        } else {
            lease = LoginLease(owner: self, scope: scope, id: id)
            leases[profile.id] = lease
        }
        if let pending = lease.renewal { _ = try await pending.value }
        guard lease.current, !Task.isCancelled else { throw HubError.stale }
        guard lease.pending == nil else { throw HubError.offline }
        guard !defaults.bool(forKey: "renewing.\(id)"),
              let data = try vault.load(id),
              let record = try? PropertyListDecoder().decode(LoginRecord.self, from: data),
              record.scope == scope, lease.scope == scope else {
            lease.revoke()
            throw HubError.access
        }
        // A legacy digest cannot be decomposed to prove issuer continuity.
        // Require its exact match too, even after another failed replacement.
        for (key, legacy) in [("replacement.\(id)", true), ("replacement.v2.\(id)", false)] {
            if defaults.object(forKey: key) != nil,
               defaults.data(forKey: key) != record.authorization.recoveryBinding(for: id, legacy: legacy) {
                lease.revoke()
                throw HubError.access
            }
        }
        clearBindings(id)
        let client: Hub
        lease.verified = true
        do {
            switch record.authorization {
            case .direct where !scope.origin.browserOnly:
                client = Hub(scope.origin, policy: policy, transport: transport)
            case .managed(let renewal) where !scope.origin.browserOnly:
                client = Hub(scope.origin, policy: policy, transport: transport)
                try await client.resume(renewal, lease: lease)
            case .cli(let account) where policy == .desktop:
                guard let tunnel = scope.origin.tunnel, let cached else { throw HubError.access }
                let grant = try await cached(tunnel, scope.provider ?? .entra, account)
                guard grant.tunnel == tunnel, grant.account == account else { throw HubError.access }
                client = Hub(grant: grant, transport: transport)
            case .phone(let authorization) where policy == .phone:
                guard let tunnel = scope.origin.tunnel, authorization.valid(), let pairing,
                      try await pairing(scope.profile, scope.origin.url) == authorization.binding,
                      authorization.valid() else { throw HubError.access }
                let grant = try TunnelGrant(tunnel, data: authorization.data, pairing: authorization)
                client = Hub(grant: grant, policy: .phone, transport: transport)
            default: throw HubError.access
            }
        } catch HubError.access {
            lease.revoke()
            throw HubError.access
        }
        guard lease.current, !Task.isCancelled else { client.close(); throw HubError.stale }
        client.lease = lease
        client.restoring = true
        return client
    }
}
