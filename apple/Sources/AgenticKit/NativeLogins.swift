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

// Older clients must be able to retire the slot, but cannot safely interpret
// a rotation in progress or a suspended issuer. Their decoder rejects this envelope.
private struct StoredLogin: Codable {
    let login: LoginRecord
}

private struct LoginControl: Codable {
    var version: Int? = 2
    var profile: UUID?
    var slot: UUID?
    var binding: Data?
    var managed: Bool?
    var suspended: Bool?
    var retiring: UUID?
    var migrating: Bool?
    var cleanup: [UUID]?
}

private struct OwnershipLost: Error {}

private struct RollbackSlot {
    let id: UUID
    let original: SHA256.Digest
    var attempted: SHA256.Digest?
}

/// One lifetime per successful sign-in, independent of the current profile visit.
@MainActor final class LoginLease {
    fileprivate weak var owner: NativeLogins?
    fileprivate let scope: LoginScope
    fileprivate let id: UUID
    fileprivate var pending: NativeAuthorization?
    // Evidence for retaining a prior slot during a lock, never authority to restore it.
    fileprivate var prior: (slot: UUID, binding: Data, client: String?)?
    fileprivate var rollback: RollbackSlot?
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
        else if verified, owner.candidates[scope.profile] === self { owner.rejectCandidate(self) }
    }

    func commit(_ authorization: NativeAuthorization?, issuer: String? = nil) {
        guard verified, current, let owner else { return }
        if let authorization { owner.save(authorization, for: self) }
        else { owner.sessionOnly(self, issuer: issuer) }
    }

    func beginRotation(_ saved: Renewal) throws {
        guard verified, let owner, current else { return }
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
    private var known = [UUID: LoginControl]()
    @ObservationIgnored private var blocked = Set<UUID>()
    @ObservationIgnored private var pendingCleanup: [String: [String]]
    @ObservationIgnored private var uncheckedIndexes = Set<UUID>()
    package fileprivate(set) var warning: String?
    private let retired = "retiredNativeLogins.v1"
    private let pendingRemoval = "pendingNativeLogout.v1"
    private let cleanupKey = "pendingNativeCleanup.v1"
    private let cleanupMessage = "Unlock this device to finish removing the previous sign-in."

    package init(defaults: UserDefaults, vault: (any LoginVault)? = nil) {
        self.defaults = defaults
        self.vault = vault ?? DeviceLoginVault()
        pendingCleanup = defaults.dictionary(forKey: cleanupKey) as? [String: [String]] ?? [:]
        blocked = Set((defaults.stringArray(forKey: pendingRemoval) ?? []).compactMap(UUID.init(uuidString:)))
        // A rollback client can save a new pointer while an old cleanup index still exists.
        if defaults.data(forKey: "profiles") != nil, let profiles = try? Profiles.load(from: defaults) {
            uncheckedIndexes = Set(profiles.items.map(\.id))
        }
        clean()
    }

    private func pointer(_ profile: UUID) -> UUID? {
        defaults.string(forKey: "nativeLogin.v1.\(profile)").flatMap(UUID.init(uuidString:))
    }

    private func unverified(_ profile: UUID) -> String { "unverifiedNativeLogin.v1.\(profile)" }

    private func readIndex(_ profile: UUID) throws -> LoginControl? {
        guard let data = try vault.loadControl(profile) else { return nil }
        guard let state = try? PropertyListDecoder().decode(LoginControl.self, from: data),
              state.version == 2, state.profile == profile,
              (state.slot == nil) == (state.binding == nil),
              !((state.cleanup ?? []).contains { $0 == state.slot }),
              state.retiring == nil || state.slot == nil else { throw OwnershipLost() }
        return state
    }

    private func control(_ profile: UUID) throws -> LoginControl {
        let visible = pointer(profile)
        if defaults.object(forKey: "nativeLogin.v1.\(profile)") != nil && visible == nil { throw OwnershipLost() }
        if let visible, defaults.stringArray(forKey: retired)?.contains(visible.uuidString) == true {
            throw OwnershipLost()
        }
        if var state = try readIndex(profile) {
            if let current = state.slot, current != visible {
                // A rollback client can replace an indexed login while cleanup is pending.
                // Retire the stale index, without adopting or deleting the new credential.
                guard let visible, let data = try vault.load(visible),
                      let record = readRecord(data, legacy: true), record.generation == nil,
                      record.scope.profile == profile else { throw OwnershipLost() }
                state = LoginControl(profile: profile, cleanup: state.cleanup)
                try publish(state, profile: profile)
            }
            // A tombstone never authorizes a login, even with a visible pointer.
            known[profile] = state
            return state
        }
        known[profile] = nil
        return LoginControl(version: nil, slot: visible)
    }

    private func publish(_ control: LoginControl, profile: UUID) throws {
        var control = control
        control.profile = profile
        try vault.saveControl(PropertyListEncoder().encode(control), profile: profile)
        known[profile] = control
    }

    private func readRecord(_ data: Data, legacy: Bool) -> LoginRecord? {
        let decoder = PropertyListDecoder()
        if let stored = try? decoder.decode(StoredLogin.self, from: data) {
            return stored.login.generation == nil ? nil : stored.login
        }
        guard legacy, let old = try? decoder.decode(LoginRecord.self, from: data),
              old.generation == nil, old.rotating == nil else { return nil }
        return old
    }

    private func validateMarkers(_ slot: UUID, record: LoginRecord) throws {
        guard !defaults.bool(forKey: "renewing.\(slot)") else { throw OwnershipLost() }
        for (key, legacy) in [("replacement.\(slot)", true), ("replacement.v2.\(slot)", false)] {
            if defaults.object(forKey: key) != nil,
               defaults.data(forKey: key) != record.authorization.recoveryBinding(for: slot, legacy: legacy) {
                throw OwnershipLost()
            }
        }
        clearBindings(slot)
    }

    private func hasLegacyMarkers(_ slot: UUID) -> Bool {
        defaults.object(forKey: "replacement.\(slot)") != nil ||
            defaults.object(forKey: "replacement.v2.\(slot)") != nil || defaults.bool(forKey: "renewing.\(slot)")
    }

    private func verifySlot(_ slot: UUID, profile: UUID) throws {
        guard try control(profile).slot == slot else { throw OwnershipLost() }
        if hasLegacyMarkers(slot) {
            guard let data = try vault.load(slot), let record = readRecord(data, legacy: true),
                  record.scope.profile == profile else { throw OwnershipLost() }
            try validateMarkers(slot, record: record)
        }
    }

    private func ownedRecord(_ data: Data, state: LoginControl, profile: UUID) throws -> LoginRecord {
        guard let record = readRecord(data, legacy: state.version == nil || state.migrating == true),
              state.version != nil || record.generation == nil,
              record.scope.profile == profile else { throw OwnershipLost() }
        return record
    }

    package func hasSuspendedLogin(_ profile: UUID) -> Bool {
        guard !blocked.contains(profile), let state = known[profile], let visible = pointer(profile) else { return false }
        return state.slot == nil || (state.suspended == true && state.slot == visible)
    }

    package func retainsLogin(_ profile: UUID) -> Bool {
        guard !blocked.contains(profile) else { return false }
        if leases[profile] != nil || candidates[profile]?.pending != nil { return true }
        guard let slot = known[profile]?.slot else { return false }
        return pointer(profile) == slot
    }

    package func hasLogin(_ profile: UUID) -> Bool {
        guard !blocked.contains(profile) else { return false }
        if let candidate = candidates[profile], candidate.pending != nil, candidate.rollback == nil { return true }
        do {
            let state = try control(profile)
            return state.slot != nil && state.suspended != true
        }
        catch { return true } // Reconcile before trying any provider, including after rollback.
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

    private func removeOwned(_ slots: [UUID], profile: UUID, owned: UUID? = nil) -> [UUID] {
        slots.filter { slot in
            guard slot != pointer(profile) else { return false }
            do {
                guard let data = try vault.load(slot) else { return false }
                // A divergent preference is not authority to delete another profile's grant.
                let decoder = PropertyListDecoder()
                let record = (try? decoder.decode(StoredLogin.self, from: data))?.login ??
                    (try? decoder.decode(LoginRecord.self, from: data))
                guard record?.scope.profile == profile else { return false }
                retire(slot)
                return false
            } catch {
                // A matching index owns this slot even if its sealed file is
                // unreadable. A divergent pointer alone never confers ownership.
                guard slot == owned else { return true }
                retire(slot)
                return false
            }
        }
    }

    private func requireReconnect(_ profile: UUID) {
        forget(profile)
        warning = "Saved sign-in changed in another version. Verify the account and choose Connect again."
    }

    private func trackCleanup(_ slots: [UUID], profile: UUID) {
        let ids = slots.isEmpty ? nil : slots.map(\.uuidString)
        guard pendingCleanup[profile.uuidString] != ids else { return }
        pendingCleanup[profile.uuidString] = ids
        defaults.set(pendingCleanup, forKey: cleanupKey)
    }

    fileprivate func clearSaved(_ profile: UUID) {
        if let lease = leases.removeValue(forKey: profile) { defaults.removeObject(forKey: "focus.\(lease.id)") }
        blocked.insert(profile)
        defer { defaults.set(blocked.map(\.uuidString), forKey: pendingRemoval) }
        var slots = Set([known[profile]?.slot, pointer(profile)].compactMap { $0 })
        slots.formUnion((pendingCleanup[profile.uuidString] ?? []).compactMap(UUID.init(uuidString:)))
        var owned = known[profile]?.migrating == true ? nil : known[profile]?.slot
        defaults.removeObject(forKey: "nativeLogin.v1.\(profile)")
        defaults.removeObject(forKey: unverified(profile))
        do {
            if let data = try vault.loadControl(profile),
               let previous = try? PropertyListDecoder().decode(LoginControl.self, from: data) {
                slots.formUnion([previous.slot, previous.retiring].compactMap { $0 })
                slots.formUnion(previous.cleanup ?? [])
                if previous.version == 2, previous.profile == profile, previous.migrating != true {
                    owned = previous.slot
                }
            }
            try publish(LoginControl(cleanup: Array(slots)), profile: profile)
            let pending = removeOwned(Array(slots), profile: profile, owned: owned)
            if !slots.isEmpty { try publish(LoginControl(cleanup: pending), profile: profile) }
            trackCleanup(pending, profile: profile)
            blocked.remove(profile)
            warning = pending.isEmpty ? nil : cleanupMessage
        } catch {
            // If the index cannot be written, still remove the known secure
            // record and keep the profile blocked until the tombstone lands.
            // A legacy pointer may be the only reference if even the first index write failed.
            trackCleanup(Array(slots), profile: profile)
            _ = removeOwned(Array(slots), profile: profile, owned: owned)
            warning = "Couldn’t finish removing this sign-in. Unlock this device before quitting."
        }
    }

    private func prepare(_ lease: LoginLease, managed: Bool, binding: (UUID) -> Data) throws -> UUID {
        let profile = lease.scope.profile
        guard !blocked.contains(profile) else { throw HubError.offline }
        let previous = try control(profile)
        // A legacy pointer appearing after preflight cannot own this replacement.
        guard previous.slot == nil || (previous.version != nil && previous.migrating != true) else {
            throw OwnershipLost()
        }
        guard previous.slot != nil || pointer(profile) == nil else { throw HubError.stale }
        let pending = removeOwned(previous.cleanup ?? [], profile: profile)
        let slot = previous.slot ?? UUID()
        if previous.slot != nil { try verifySlot(slot, profile: profile) }
        let expected = binding(slot)
        if previous.binding != expected || previous.suspended == true {
            try publish(LoginControl(slot: slot, binding: expected, managed: managed,
                                     cleanup: pending), profile: profile)
            trackCleanup(pending, profile: profile)
            // This is a veto, not the source of truth. Never repair a missing
            // pointer on restore or rotation: a legacy Disconnect removes it.
            if previous.slot == nil { defaults.set(slot.uuidString, forKey: "nativeLogin.v1.\(profile)") }
        }
        defaults.removeObject(forKey: unverified(profile))
        return slot
    }

    private func observePrior(_ data: Data?, slot: UUID, lease: LoginLease) {
        lease.prior = nil
        guard let data, let record = readRecord(data, legacy: true), record.scope == lease.scope else { return }
        let client: String? = if case .managed(let saved) = record.authorization { saved.client } else { nil }
        lease.prior = (slot, record.authorization.recoveryBinding(for: slot), client)
    }

    private func deferReplacement(_ lease: LoginLease, managed: Bool, binding: (UUID) -> Data) {
        let profile = lease.scope.profile
        guard let slot = pointer(profile), !blocked.contains(profile) else { return }
        let state = known[profile]
        if let state, state.slot == nil { return }
        let expected = binding(slot)
        // The index can name an attempted issuer, not the actual registration.
        // A failed read at Connect is not evidence that this login was lost.
        if lease.prior?.slot != slot {
            do {
                guard let data = try vault.load(slot) else { return }
                observePrior(data, slot: slot, lease: lease)
            } catch {
                // A pointer alone cannot authorize use or deletion of the slot.
                defaults.set(expected, forKey: unverified(profile))
                return
            }
        }
        guard let prior = lease.prior, prior.slot == slot else { requireReconnect(profile); return }
        if managed, prior.client != nil, prior.binding != expected,
           let state, state.slot == slot, state.binding == prior.binding, state.migrating != true {
            // The index still matches the old issuer. Veto restore until suspension can be published.
            defaults.set(expected, forKey: unverified(profile))
            return
        }
        defaults.removeObject(forKey: unverified(profile))
        if state?.slot == slot, state?.suspended == true || state?.binding == expected { return }
        if prior.binding == expected || (state?.slot == slot && state?.binding.map { $0 != prior.binding } == true) { return }
        clearSaved(profile)
    }

    fileprivate func rejectCandidate(_ lease: LoginLease) {
        let profile = lease.scope.profile
        if lease.rollback != nil {
            abandonReplacement(lease)
            return
        }
        guard case .managed(let attempted) = lease.pending,
              let prior = lease.prior, prior.slot == pointer(profile), let client = prior.client,
              prior.binding != NativeAuthorization.managedBinding(attempted.issuer, slot: prior.slot) ||
                client != attempted.client else {
            forget(profile)
            return
        }
        candidates[profile] = nil
        lease.pending = nil
        defaults.removeObject(forKey: "focus.\(lease.id)")
        warning = "The replacement sign-in was refused. The previously saved login may reopen next time."
    }

    fileprivate func sessionOnly(_ lease: LoginLease, issuer: String?) {
        let profile = lease.scope.profile
        if lease.rollback != nil {
            warning = "This sign-in can’t be renewed. Connect again after quitting."
            return
        }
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
        } catch is OwnershipLost {
            requireReconnect(profile)
        } catch {
            warning = "This sign-in can’t be renewed. Unlock this device to check the previous login."
            deferReplacement(lease, managed: true, binding: binding)
        }
    }

    private func committed(_ lease: LoginLease) throws -> (UUID, LoginRecord) {
        let profile = lease.scope.profile
        guard leases[profile] === lease, let slot = try control(profile).slot,
              let data = try vault.load(slot) else { throw HubError.stale }
        guard let record = readRecord(data, legacy: false) else { throw OwnershipLost() }
        try validateMarkers(slot, record: record)
        guard (record.generation ?? slot) == lease.id, record.scope == lease.scope else { throw HubError.stale }
        return (slot, record)
    }

    fileprivate func beginRotation(_ saved: Renewal, for lease: LoginLease) throws {
        if candidates[lease.scope.profile] === lease {
            // Never rotate a possibly committed candidate without a durable intent.
            guard case .managed(let attempted) = lease.pending, attempted == saved else { throw HubError.offline }
            if let rollback = lease.rollback {
                let (state, digest) = try rollbackState(rollback, for: lease)
                guard state.slot == nil, digest == rollback.original, lease.prior?.client != saved.client else {
                    throw HubError.offline
                }
                return
            }
            if let slot = try control(lease.scope.profile).slot {
                let data = try vault.load(slot)
                observePrior(data, slot: slot, lease: lease)
                if data != nil && lease.prior == nil { throw OwnershipLost() }
                if lease.prior?.client == saved.client,
                   lease.prior?.binding == NativeAuthorization.managedBinding(saved.issuer, slot: slot) {
                    throw HubError.offline
                }
            }
            return
        }
        guard lease.pending == nil, defaults.object(forKey: unverified(lease.scope.profile)) == nil else {
            throw HubError.offline
        }
        let (slot, record) = try committed(lease)
        guard case .managed(let stored) = record.authorization, stored == saved, record.rotating != true else {
            throw HubError.managedRefused
        }
        var intent = record
        intent.rotating = true
        try verifySlot(slot, profile: lease.scope.profile)
        try vault.save(PropertyListEncoder().encode(StoredLogin(login: intent)), id: slot, paired: false)
    }

    private func abandonReplacement(_ lease: LoginLease) {
        let profile = lease.scope.profile
        guard candidates[profile] === lease else { return }
        candidates[profile] = nil
        lease.pending = nil
        defaults.removeObject(forKey: "focus.\(lease.id)")
        warning = "The replacement sign-in could not be saved. Verify the account and choose Connect again."
    }

    private func rollbackState(_ slot: RollbackSlot, for lease: LoginLease) throws -> (LoginControl, SHA256.Digest) {
        let profile = lease.scope.profile
        guard candidates[profile] === lease, pointer(profile) == slot.id,
              !(defaults.stringArray(forKey: retired) ?? []).contains(slot.id.uuidString),
              !hasLegacyMarkers(slot.id),
              let state = try readIndex(profile), let data = try vault.load(slot.id) else { throw OwnershipLost() }
        let digest = SHA256.hash(data: data)
        guard digest == slot.original || digest == slot.attempted else { throw OwnershipLost() }
        // An earlier logout can still be waiting for its index write. Keep this
        // verified candidate in memory, but recheck ownership on every retry.
        guard !blocked.contains(profile) else { throw HubError.offline }
        return (state, digest)
    }

    private func write(_ data: Data, to slot: UUID, for lease: LoginLease) throws {
        do {
            try vault.save(data, id: slot, paired: lease.scope.phone && lease.scope.origin.tunnel != nil)
        } catch {
            // A file replacement may have committed before a later metadata update failed.
            let stored = try vault.load(slot)
            guard stored == data else {
                if lease.rollback == nil { observePrior(stored, slot: slot, lease: lease) }
                throw error
            }
        }
    }

    private func replaceRollback(_ slot: RollbackSlot, data: Data, binding: Data, managed: Bool,
                                 for lease: LoginLease) throws {
        let profile = lease.scope.profile
        let (state, digest) = try rollbackState(slot, for: lease)
        // Keep the tombstone and pointer in place across the atomic vault update.
        // A restart before publication leaves either credential suspended, never orphaned.
        if digest == slot.original {
            guard state.slot == nil else { throw OwnershipLost() }
            lease.rollback?.attempted = SHA256.hash(data: data)
            try write(data, to: slot.id, for: lease)
        }
        guard let attempt = lease.rollback else { throw OwnershipLost() }
        let (current, saved) = try rollbackState(attempt, for: lease)
        guard saved == attempt.attempted else { throw OwnershipLost() }
        if current.slot != nil {
            guard current.slot == slot.id, current.binding == binding, current.suspended != true,
                  current.migrating != true else { throw OwnershipLost() }
        } else {
            let pending = current.cleanup?.filter { $0 != slot.id } ?? []
            try publish(LoginControl(slot: slot.id, binding: binding, managed: managed, cleanup: pending), profile: profile)
            trackCleanup(pending, profile: profile)
        }
        defaults.removeObject(forKey: unverified(profile))
        lease.rollback = nil
        lease.prior = nil
    }

    fileprivate func save(_ authorization: NativeAuthorization, for lease: LoginLease) {
        let profile = lease.scope.profile
        let replacement = candidates[profile] === lease
        let managed = if case .managed = authorization { true } else { false }
        let slot: UUID
        do {
            if let rollback = lease.rollback {
                slot = rollback.id
            } else if replacement {
                slot = try prepare(lease, managed: managed) { authorization.recoveryBinding(for: $0) }
            } else {
                let (current, record) = try committed(lease)
                guard record.rotating == true else { return }
                slot = current
            }
        } catch is OwnershipLost {
            requireReconnect(profile)
            return
        } catch {
            warning = "Couldn’t verify secure storage. Unlock this device before quitting."
            if replacement { deferReplacement(lease, managed: managed) { authorization.recoveryBinding(for: $0) } }
            if lease.current { lease.pending = authorization }
            return
        }

        do {
            let record = LoginRecord(scope: lease.scope, authorization: authorization, generation: lease.id)
            let data = try PropertyListEncoder().encode(StoredLogin(login: record))
            if let rollback = lease.rollback {
                try replaceRollback(rollback, data: data, binding: authorization.recoveryBinding(for: slot),
                                    managed: managed, for: lease)
            } else {
                try verifySlot(slot, profile: profile)
                lease.prior = nil
                try write(data, to: slot, for: lease)
            }
            if replacement {
                candidates[profile] = nil
                if let old = leases[profile] { defaults.removeObject(forKey: "focus.\(old.id)") }
                leases[profile] = lease
            }
            lease.pending = nil
            if candidates[profile]?.pending == nil { warning = nil }
        } catch is OwnershipLost {
            if lease.rollback != nil { abandonReplacement(lease) }
            else { requireReconnect(profile) }
        } catch {
            lease.pending = authorization
            if lease.rollback != nil {
                warning = "Couldn’t finish saving this sign-in. Unlock this device before quitting or connect again next time."
            } else if replacement {
                warning = "Couldn’t save this sign-in. Unlock this device before quitting. The previous login may reopen next time. Disconnect before switching accounts."
            } else {
                warning = "Couldn’t save sign-in securely. Unlock this device before quitting. Otherwise, connect again next time."
            }
        }
    }

    private func retryCleanup(_ profile: UUID) throws {
        let logout = blocked.contains(profile)
        let index: LoginControl?
        do { index = try readIndex(profile) }
        catch is OwnershipLost where logout {
            // Retry the failed tombstone using only the original logout targets.
            // A storage read failure must still defer the write.
            index = nil
        }
        var state = index ?? LoginControl()
        var slots = Set(state.cleanup ?? [])
        if logout {
            // The logout owns only the original targets, not the pointer or
            // a different live index written in the meantime.
            let original = (pendingCleanup[profile.uuidString] ?? []).compactMap(UUID.init(uuidString:))
            slots.formUnion(original)
            if let current = state.slot, original.contains(current) || current != pointer(profile) {
                // Older versions did not track targets they had already removed.
                // Retire the stale index, not an unproven credential at its slot.
                state = LoginControl()
            }
        }
        if let current = state.slot { slots.remove(current) }
        let pending = removeOwned(Array(slots), profile: profile)
        if (logout && state.slot == nil) || Set(pending) != Set(index?.cleanup ?? []) {
            state.cleanup = pending
            try publish(state, profile: profile)
        }
        trackCleanup(pending, profile: profile)
        if blocked.remove(profile) != nil {
            defaults.set(blocked.map(\.uuidString), forKey: pendingRemoval)
            warning = pending.isEmpty ? nil : cleanupMessage
        } else if pending.isEmpty, pendingCleanup.isEmpty, warning == cleanupMessage {
            warning = nil
        }
    }

    package func retryStorage() {
        let profiles = uncheckedIndexes.union(blocked).union(pendingCleanup.keys.compactMap(UUID.init(uuidString:)))
        for profile in profiles {
            do {
                try retryCleanup(profile)
                uncheckedIndexes.remove(profile)
            } catch is OwnershipLost {
                // Only normal login reconciliation can resolve a conflicting pointer.
                uncheckedIndexes.remove(profile)
            } catch {
                if pendingCleanup[profile.uuidString] != nil, warning == nil { warning = cleanupMessage }
            }
        }
        for lease in Array(leases.values) + Array(candidates.values) {
            if lease.current, lease.renewal == nil, let pending = lease.pending { save(pending, for: lease) }
        }
        clean()
    }

    // A downgraded reader can still use a legacy record. Protect it before
    // a new sign-in rather than relying on an asynchronous preferences write.
    private func migrate(_ record: LoginRecord, slot: UUID, state: LoginControl) throws {
        guard record.generation == nil || state.migrating == true else { return }
        var index = state
        let profile = record.scope.profile
        if index.binding == nil {
            index = LoginControl(slot: slot, binding: record.authorization.recoveryBinding(for: slot), migrating: true)
            try publish(index, profile: profile)
        }
        if record.generation == nil {
            var migrated = record
            migrated.generation = slot
            try verifySlot(slot, profile: profile)
            try vault.save(PropertyListEncoder().encode(StoredLogin(login: migrated)), id: slot,
                           paired: record.scope.phone && record.scope.origin.tunnel != nil)
        }
        index.migrating = nil
        try publish(index, profile: profile)
    }

    @discardableResult
    package func remember(_ client: Hub, profile: Profile) -> Bool {
        guard client.lease == nil, !client.signedIn, let scope = LoginScope(profile, phone: client.policy == .phone),
              scope.origin == client.origin else { return true }
        let lease = LoginLease(owner: self, scope: scope, id: UUID())
        var needsMigration = pointer(profile.id) != nil
        do {
            let state = try control(profile.id)
            if let slot = state.slot {
                needsMigration = state.version == nil || state.migrating == true
                guard let prior = try vault.load(slot) else { throw OwnershipLost() }
                let record = try ownedRecord(prior, state: state, profile: profile.id)
                try verifySlot(slot, profile: profile.id)
                try migrate(record, slot: slot, state: state)
                observePrior(prior, slot: slot, lease: lease)
            } else if let displaced = pointer(profile.id) {
                guard let prior = try vault.load(displaced),
                      let record = readRecord(prior, legacy: true), record.scope.profile == profile.id else {
                    throw OwnershipLost()
                }
                guard record.scope == scope, record.rotating != true, !hasLegacyMarkers(displaced) else {
                    warning = "The saved sign-in changed. Choose Disconnect before connecting again."
                    client.close()
                    return false
                }
                observePrior(prior, slot: displaced, lease: lease)
                lease.rollback = RollbackSlot(id: displaced, original: SHA256.hash(data: prior))
            }
        } catch is OwnershipLost where blocked.contains(profile.id) {
            // Repeating logout here could capture a rollback client's newer pointer.
            if pointer(profile.id) != nil {
                warning = "Finish removing the previous sign-in, then choose Connect again."
                client.close()
                return false
            }
        } catch is OwnershipLost {
            requireReconnect(profile.id)
        } catch {
            if needsMigration {
                warning = "Unlock this device to protect the previous sign-in, then choose Connect again."
                client.close()
                return false
            }
            warning = "Couldn’t verify secure storage. Unlock this device before quitting."
        }
        // Keep an already approved rotation alive until the replacement has
        // completed its own authenticated roster, even if its browser is cancelled.
        candidates[profile.id] = lease
        client.lease = lease
        return true
    }

    package func restore(_ profile: Profile, policy: Hub.Policy, transport: URLProtocol.Type?,
                         cached: CachedTunnel? = nil, pairing: Pairing? = nil) async throws -> Hub? {
        do {
            return try await resume(profile, policy: policy, transport: transport, cached: cached, pairing: pairing)
        } catch is OwnershipLost {
            requireReconnect(profile.id)
            throw HubError.access
        }
    }

    private func resume(_ profile: Profile, policy: Hub.Policy, transport: URLProtocol.Type?,
                        cached: CachedTunnel?, pairing: Pairing?) async throws -> Hub? {
        guard !blocked.contains(profile.id), let scope = LoginScope(profile, phone: policy == .phone) else { return nil }
        if let pending = leases[profile.id]?.renewal { _ = try await pending.value }
        try Task.checkCancellation()
        guard leases[profile.id]?.pending == nil, candidates[profile.id]?.pending == nil else { throw HubError.offline }
        var state = try control(profile.id)
        guard state.suspended != true else { return nil }
        guard let slot = state.slot else { return nil }
        guard let data = try vault.load(slot), let record = readRecord(data, legacy: state.version == nil || state.migrating == true),
              state.version != nil || record.generation == nil,
              record.scope == scope, record.rotating != true else {
            clearSaved(profile.id)
            throw HubError.access
        }
        try validateMarkers(slot, record: record)
        let actual = record.authorization.recoveryBinding(for: slot)
        let marker = unverified(profile.id)
        let hasMarker = defaults.object(forKey: marker) != nil
        let indexMismatch = state.binding != nil && state.binding != actual
        let attemptedMismatch = hasMarker && defaults.data(forKey: marker) != actual
        if indexMismatch || attemptedMismatch {
            if indexMismatch {
                guard state.managed == true, case .managed = record.authorization else {
                    clearSaved(profile.id)
                    throw HubError.access
                }
            } else if state.version != 2 || state.migrating == true {
                throw OwnershipLost()
            }
            // A failed attempt can veto restore, but cannot revoke the saved
            // registration. Keep the veto until suspension is durable.
            state.suspended = true
            try publish(state, profile: profile.id)
            if hasMarker { defaults.removeObject(forKey: marker) }
            throw HubError.access
        }
        if hasMarker { defaults.removeObject(forKey: marker) }
        let id = record.generation ?? slot
        try migrate(record, slot: slot, state: state)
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
        if lease.pending != nil {
            // A rotated token counts only once it is saved. retryStorage saves it before the next attempt.
            client.close()
            throw HubError.offline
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
