import CryptoKit
import Foundation
import Observation

struct Renewal: Codable, Equatable {
    let issuer, client, refresh: String
}

enum NativeAuthorization: Codable {
    case direct
    case managed(Renewal)
    case cli(Data)
    case phone(TunnelGrant.PhoneAuthorization)

    static func managedBinding(_ issuer: String, slot: UUID) -> Data {
        Data(SHA256.hash(data: Data("\(slot)|managed|\(issuer)".utf8)))
    }

    // Dynamic registration identifies a client, not an account. Only the
    // original vault record supplies the client ID and its paired refresh token.
    func recoveryBinding(for id: UUID, legacy: Bool = false) -> Data {
        let identity: String
        switch self {
        case .direct: identity = "direct"
        case .managed(let renewal):
            if !legacy { return Self.managedBinding(renewal.issuer, slot: id) }
            identity = "managed|\(renewal.issuer)|\(renewal.client)"
        case .cli(let account): identity = "cli|\(account.base64EncodedString())"
        case .phone(let grant): identity = "phone|\(grant.binding.base64EncodedString())"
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
    var generation: UUID?
    var rotating: Bool?
}

private struct LoginControl: Codable {
    var slot: UUID?
    var binding: Data?
    var managed: Bool?
    var suspended: Bool?
    var retiring: UUID?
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
        if pending == nil, owner?.candidates[scope.profile] === self { owner?.candidates[scope.profile] = nil }
    }

    func revoke() {
        // A rejected authorization code is not a rejection of the prior sign-in.
        guard let owner else { return }
        if owner.leases[scope.profile] === self { owner.clearSaved(scope.profile) }
        else if verified, owner.candidates[scope.profile] === self { owner.forget(scope.profile) }
    }

    func commit(_ authorization: NativeAuthorization?, issuer: String? = nil) {
        guard verified, current, let owner else { return }
        if let authorization { owner.save(authorization, for: self) }
        else { owner.sessionOnly(self, issuer: issuer) }
    }

    func beginRotation(_ saved: Renewal) throws {
        guard verified, let owner, owner.leases[scope.profile] === self else { return }
        try owner.beginRotation(saved, for: self)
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
    @ObservationIgnored private var known = [UUID: LoginControl]()
    @ObservationIgnored private var blocked = Set<UUID>()
    package fileprivate(set) var warning: String?
    private let retired = "retiredNativeLogins.v1"
    private let pendingRemoval = "pendingNativeLogout.v1"

    package init(defaults: UserDefaults, vault: (any LoginVault)? = nil) {
        self.defaults = defaults
        self.vault = vault ?? DeviceLoginVault()
        blocked = Set((defaults.stringArray(forKey: pendingRemoval) ?? []).compactMap(UUID.init(uuidString:)))
        clean()
    }

    private func control(_ profile: UUID) throws -> LoginControl {
        if let data = try vault.loadControl(profile) {
            let state = try PropertyListDecoder().decode(LoginControl.self, from: data)
            guard (state.slot == nil) == (state.binding == nil),
                  state.retiring == nil || state.slot == nil else { throw ProfileError.unavailable }
            known[profile] = state
            return state
        }
        let old = defaults.string(forKey: "nativeLogin.v1.\(profile)").flatMap(UUID.init(uuidString:))
        return LoginControl(slot: old)
    }

    private func publish(_ control: LoginControl, profile: UUID) throws {
        try vault.saveControl(PropertyListEncoder().encode(control), profile: profile)
        known[profile] = control
        defaults.removeObject(forKey: "nativeLogin.v1.\(profile)")
    }

    package func hasLogin(_ profile: UUID) -> Bool {
        guard !blocked.contains(profile) else { return false }
        if candidates[profile]?.pending != nil { return true }
        do {
            let state = try control(profile)
            return state.slot != nil && state.suspended != true
        }
        catch { return true } // Unreadable is not signed out. Retry without opening a browser.
    }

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
        if let lease = leases.removeValue(forKey: profile) { defaults.removeObject(forKey: "focus.\(lease.id)") }
        blocked.insert(profile)
        defer { defaults.set(blocked.map(\.uuidString), forKey: pendingRemoval) }
        var old = known[profile]?.slot ?? defaults.string(forKey: "nativeLogin.v1.\(profile)").flatMap(UUID.init(uuidString:))
        do {
            let previous = try control(profile)
            old = previous.slot ?? previous.retiring
            try publish(LoginControl(retiring: old), profile: profile)
            blocked.remove(profile)
            warning = nil
            if let old { retire(old) }
        } catch {
            // If the index cannot be written, still remove the known secure
            // record and keep the profile blocked until the tombstone lands.
            if let old { retire(old) }
            warning = "Couldn’t finish removing this sign-in. Unlock this device before quitting."
        }
    }

    private func prepare(_ lease: LoginLease, managed: Bool, binding: (UUID) -> Data) throws -> UUID {
        let profile = lease.scope.profile
        guard !blocked.contains(profile) else { throw HubError.offline }
        let previous = try control(profile)
        if let retiring = previous.retiring { retire(retiring) }
        let slot = previous.slot ?? UUID()
        let expected = binding(slot)
        if previous.binding != expected || previous.suspended == true {
            try publish(LoginControl(slot: slot, binding: expected, managed: managed), profile: profile)
        }
        return slot
    }

    private func matchesKnownIdentity(_ profile: UUID, binding: (UUID) -> Data) -> Bool {
        guard let state = known[profile], let slot = state.slot else { return false }
        return state.binding == binding(slot)
    }

    fileprivate func sessionOnly(_ lease: LoginLease, issuer: String?) {
        let profile = lease.scope.profile
        guard let issuer else {
            clearSaved(profile)
            warning = "This sign-in can’t be renewed. Connect again after quitting."
            return
        }
        func binding(_ slot: UUID) -> Data { NativeAuthorization.managedBinding(issuer, slot: slot) }
        do {
            if try control(profile).slot != nil {
                _ = try prepare(lease, managed: true, binding: binding)
                warning = "This sign-in can’t be renewed. The previous login may reopen next time."
            } else { warning = "This sign-in can’t be renewed. Connect again after quitting." }
        } catch {
            if !matchesKnownIdentity(profile, binding: binding) { clearSaved(profile) }
            warning = "This sign-in can’t be renewed. Unlock this device to check the previous login."
        }
    }

    private func committed(_ lease: LoginLease) throws -> (UUID, LoginRecord) {
        let profile = lease.scope.profile
        guard leases[profile] === lease, let slot = try control(profile).slot,
              let data = try vault.load(slot) else { throw HubError.stale }
        let record = try PropertyListDecoder().decode(LoginRecord.self, from: data)
        guard (record.generation ?? slot) == lease.id, record.scope == lease.scope else { throw HubError.stale }
        return (slot, record)
    }

    fileprivate func beginRotation(_ saved: Renewal, for lease: LoginLease) throws {
        guard lease.pending == nil else { throw HubError.offline }
        let (slot, record) = try committed(lease)
        guard case .managed(let stored) = record.authorization, stored == saved, record.rotating != true else {
            throw HubError.managedRefused
        }
        var intent = record
        intent.rotating = true
        try vault.save(PropertyListEncoder().encode(intent), id: slot, paired: false)
    }

    fileprivate func save(_ authorization: NativeAuthorization, for lease: LoginLease) {
        let profile = lease.scope.profile
        let replacement = candidates[profile] === lease
        let slot: UUID
        do {
            if replacement {
                let managed = if case .managed = authorization { true } else { false }
                slot = try prepare(lease, managed: managed) { authorization.recoveryBinding(for: $0) }
            } else {
                let (current, record) = try committed(lease)
                guard record.rotating == true else { return }
                slot = current
            }
        } catch {
            if replacement, !matchesKnownIdentity(profile, binding: { authorization.recoveryBinding(for: $0) }) {
                clearSaved(profile)
            }
            lease.pending = authorization
            warning = "Couldn’t verify secure storage. Unlock this device before quitting."
            return
        }

        do {
            let record = LoginRecord(scope: lease.scope, authorization: authorization, generation: lease.id)
            let data = try PropertyListEncoder().encode(record)
            do {
                try vault.save(data, id: slot, paired: lease.scope.phone && lease.scope.origin.tunnel != nil)
            } catch {
                // A file replacement may have committed before a later metadata update failed.
                guard try vault.load(slot) == data else { throw error }
            }
            if replacement {
                candidates[profile] = nil
                if let old = leases[profile] { defaults.removeObject(forKey: "focus.\(old.id)") }
                leases[profile] = lease
            }
            lease.pending = nil
            if candidates[profile]?.pending == nil { warning = nil }
        } catch {
            lease.pending = authorization
            if replacement {
                warning = "Couldn’t save this sign-in. Unlock this device before quitting. The previous login may reopen next time. Disconnect before switching accounts."
            } else {
                warning = "Couldn’t save sign-in securely. Unlock this device before quitting. Otherwise, connect again next time."
            }
        }
    }

    package func retryStorage() {
        for profile in blocked { clearSaved(profile) }
        for lease in Array(leases.values) + Array(candidates.values) {
            if lease.current, lease.renewal == nil, let pending = lease.pending { save(pending, for: lease) }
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
        guard !blocked.contains(profile.id), let scope = LoginScope(profile, phone: policy == .phone) else { return nil }
        if let pending = leases[profile.id]?.renewal { _ = try await pending.value }
        try Task.checkCancellation()
        guard leases[profile.id]?.pending == nil, candidates[profile.id]?.pending == nil else { throw HubError.offline }
        var state = try control(profile.id)
        guard state.suspended != true else { return nil }
        guard let slot = state.slot else {
            if let retiring = state.retiring { retire(retiring) }
            return nil
        }
        guard let data = try vault.load(slot), let record = try? PropertyListDecoder().decode(LoginRecord.self, from: data),
              record.scope == scope, record.rotating != true else {
            clearSaved(profile.id)
            throw HubError.access
        }
        if let binding = state.binding, binding != record.authorization.recoveryBinding(for: slot) {
            if state.managed == true, case .managed = record.authorization {
                // Never send a grant to a different issuer. Only a new verified
                // sign-in can make the original issuer eligible again.
                state.suspended = true
                try publish(state, profile: profile.id)
            } else { clearSaved(profile.id) }
            throw HubError.access
        }
        let id = record.generation ?? slot
        if record.generation == nil {
            guard !defaults.bool(forKey: "renewing.\(slot)") else {
                clearSaved(profile.id)
                throw HubError.access
            }
            for (key, legacy) in [("replacement.\(slot)", true), ("replacement.v2.\(slot)", false)] {
                if defaults.object(forKey: key) != nil,
                   defaults.data(forKey: key) != record.authorization.recoveryBinding(for: slot, legacy: legacy) {
                    clearSaved(profile.id)
                    throw HubError.access
                }
            }
            if state.binding == nil {
                try publish(LoginControl(slot: slot, binding: record.authorization.recoveryBinding(for: slot)), profile: profile.id)
            }
        }
        let lease: LoginLease
        if let existing = leases[profile.id], existing.id == id {
            lease = existing
        } else {
            lease = LoginLease(owner: self, scope: scope, id: id)
            leases[profile.id] = lease
        }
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
        guard lease.current, candidates[profile.id]?.verified != true, !Task.isCancelled else {
            client.close()
            throw HubError.stale
        }
        client.lease = lease
        client.restoring = true
        return client
    }
}
