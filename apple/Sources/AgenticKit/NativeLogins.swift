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

/// The one saved login of a profile. A rotation keeps its ID; a new sign-in gets a new one.
private struct LoginRecord: Codable {
    let scope: LoginScope
    let authorization: NativeAuthorization
    let id: UUID
}

/// One sign-in, from its first accepted roster until another sign-in or Disconnect replaces it.
@MainActor final class LoginLease {
    fileprivate weak var owner: NativeLogins?
    fileprivate let scope: LoginScope
    fileprivate let id: UUID
    /// A rotated or new token that could not be saved yet. Nothing rotates it again until it is.
    var unsaved: NativeAuthorization? { owner?.unsaved[id]?.authorization }
    var renewal: Task<ManagedAccess.Grant, Error>?
    fileprivate(set) var verified = false

    fileprivate init(owner: NativeLogins, scope: LoginScope, id: UUID, verified: Bool) {
        self.owner = owner
        self.scope = scope
        self.id = id
        self.verified = verified
    }

    private var current: Bool { owner?.leases[scope.profile] === self }
    /// Another sign-in or Disconnect replaced this one.
    var superseded: Bool { verified && !current }
    var hasFocus: Bool { current && owner?.defaults.data(forKey: "focus.\(id)") != nil }

    /// The server refused this login, or a local check did. Only the current login can stop the profile.
    func refuse() {
        if current { owner?.refused.insert(scope.profile) }
    }

    /// The first accepted roster completes a new sign-in, which replaces the saved one.
    func adopt(_ authorization: NativeAuthorization?) {
        guard !verified, let owner else { return }
        verified = true
        owner.adopt(self, authorization)
    }

    func commit(_ authorization: NativeAuthorization) {
        if current { owner?.write(authorization, for: self) }
    }

    fileprivate func keep(_ authorization: NativeAuthorization?, newSignIn: Bool = false) {
        owner?.unsaved[id] = authorization.map { NativeLogins.Unsaved(authorization: $0, newSignIn: newSignIn) }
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

/// Saved native logins. The app never deletes one by itself: only Disconnect, removing the
/// profile or a completed new sign-in replaces it. A refusal stops it for this run only.
@MainActor @Observable package final class NativeLogins {
    package typealias CachedTunnel = @MainActor (DevTunnel, TunnelProvider, Data) async throws -> TunnelGrant
    package typealias Pairing = @MainActor (UUID, URL) async throws -> Data?
    @ObservationIgnored fileprivate let defaults: UserDefaults
    @ObservationIgnored private let vault: any LoginVault
    @ObservationIgnored fileprivate var leases = [UUID: LoginLease]()
    fileprivate var refused = Set<UUID>()
    fileprivate struct Unsaved {
        let authorization: NativeAuthorization
        /// Until a new sign-in's first save, the previous login is what reopens next time.
        let newSignIn: Bool
    }
    /// Unsaved tokens by lease. The warning is derived from them, so no order of saves can lose or overwrite it.
    fileprivate var unsaved = [UUID: Unsaved]()
    /// The last explicit message: a failed removal, or a sign-in that can't be renewed.
    private var note: String?
    package var warning: String? {
        if unsaved.values.contains(where: \.newSignIn) { return Self.unsavedSignIn }
        return unsaved.isEmpty ? note : Self.unsavedRotation
    }
    package static let removeFailed = "Couldn’t remove the saved sign-in. Unlock this device and try again."
    private static let unsavedRotation = "Couldn’t save the renewed sign-in. Unlock this device before quitting, or sign in again next time."
    private static let unsavedSignIn = "Couldn’t save this sign-in. Unlock this device before quitting. The previous login may reopen next time."

    package init(defaults: UserDefaults, vault: (any LoginVault)? = nil) {
        self.defaults = defaults
        self.vault = vault ?? DeviceLoginVault()
    }

    /// A saved login exists and was not refused in this run. An unreadable vault still counts.
    package func hasLogin(_ profile: UUID) -> Bool {
        !refused.contains(profile) && saved(profile)
    }

    /// Whether Disconnect has anything to remove, refused or not.
    package func saved(_ profile: UUID) -> Bool {
        if leases[profile]?.unsaved != nil { return true }
        do { return try vault.load(profile) != nil } catch { return true }
    }

    /// The saved login was refused in this run: the profile says "Sign in again".
    package func needsSignIn(_ profile: UUID) -> Bool { refused.contains(profile) }

    @discardableResult
    package func forget(_ profile: UUID) -> Bool {
        if let lease = leases.removeValue(forKey: profile) {
            lease.keep(nil)
            defaults.removeObject(forKey: "focus.\(lease.id)")
        }
        do {
            try vault.remove(profile)
        } catch {
            refused.insert(profile)
            note = Self.removeFailed
            return false
        }
        refused.remove(profile)
        note = nil
        return true
    }

    package func retryStorage() {
        for lease in leases.values where lease.renewal == nil {
            if let value = unsaved[lease.id] { write(value.authorization, for: lease, newSignIn: value.newSignIn) }
        }
    }

    @discardableResult
    fileprivate func write(_ authorization: NativeAuthorization, for lease: LoginLease, newSignIn: Bool = false) -> Bool {
        let record = LoginRecord(scope: lease.scope, authorization: authorization, id: lease.id)
        do {
            try vault.save(PropertyListEncoder().encode(record), id: lease.scope.profile,
                           paired: lease.scope.phone && lease.scope.origin.tunnel != nil)
        } catch {
            lease.keep(authorization, newSignIn: newSignIn)
            return false
        }
        lease.keep(nil)
        return true
    }

    fileprivate func adopt(_ lease: LoginLease, _ authorization: NativeAuthorization?) {
        let profile = lease.scope.profile
        guard let authorization else {
            // Nothing to save: the previous login, if any, stays.
            note = saved(profile) ? "This sign-in can’t be renewed. The previous login may reopen next time." :
                "This sign-in can’t be renewed. Connect again after quitting."
            return
        }
        if let previous = leases[profile] {
            previous.keep(nil)
            defaults.removeObject(forKey: "focus.\(previous.id)")
        }
        leases[profile] = lease
        refused.remove(profile)
        write(authorization, for: lease, newSignIn: true)
    }

    package func remember(_ client: Hub, profile: Profile) {
        guard client.lease == nil, !client.signedIn, let scope = LoginScope(profile, phone: client.policy == .phone),
              scope.origin == client.origin else { return }
        client.lease = LoginLease(owner: self, scope: scope, id: UUID(), verified: false)
    }

    package func restore(_ profile: Profile, policy: Hub.Policy, transport: URLProtocol.Type?,
                         cached: CachedTunnel? = nil, pairing: Pairing? = nil) async throws -> Hub? {
        let id = profile.id
        guard !refused.contains(id), let scope = LoginScope(profile, phone: policy == .phone) else { return nil }
        if let pending = leases[id]?.renewal { _ = try? await pending.value }
        try Task.checkCancellation()
        guard !refused.contains(id) else { return nil }
        // Rotate, save, then go on: an unsaved token is never exchanged again.
        guard leases[id]?.unsaved == nil else { throw HubError.offline }
        guard let data = try vault.load(id) else { return nil }
        guard let record = try? PropertyListDecoder().decode(LoginRecord.self, from: data), record.scope == scope else {
            refused.insert(id)
            throw HubError.access
        }
        let lease: LoginLease
        if let existing = leases[id], existing.id == record.id {
            lease = existing
        } else {
            lease = LoginLease(owner: self, scope: scope, id: record.id, verified: true)
            leases[id] = lease
        }
        func refuse() -> HubError {
            lease.refuse()
            return HubError.access
        }
        let client: Hub
        switch record.authorization {
        case .direct where !scope.origin.browserOnly:
            client = Hub(scope.origin, policy: policy, transport: transport)
        case .managed(let renewal) where !scope.origin.browserOnly:
            client = Hub(scope.origin, policy: policy, transport: transport)
            try await client.resume(renewal, lease: lease)
        case .cli(let account) where policy == .desktop:
            guard let tunnel = scope.origin.tunnel, let cached else { throw refuse() }
            let grant: TunnelGrant
            do { grant = try await cached(tunnel, scope.provider ?? .entra, account) }
            catch HubError.access { throw refuse() }
            // Another CLI account is another login.
            guard grant.tunnel == tunnel, grant.account == account else { throw refuse() }
            client = Hub(grant: grant, transport: transport)
        case .phone(let authorization) where policy == .phone:
            guard let tunnel = scope.origin.tunnel, authorization.valid(), let pairing else { throw refuse() }
            let binding = try await pairing(scope.profile, scope.origin.url)
            guard binding == authorization.binding, authorization.valid() else { throw refuse() }
            client = Hub(grant: try TunnelGrant(tunnel, data: authorization.data, pairing: authorization),
                         policy: .phone, transport: transport)
        default: throw refuse()
        }
        guard leases[id] === lease, !refused.contains(id), !Task.isCancelled else {
            client.close()
            throw HubError.stale
        }
        client.lease = lease
        client.restoring = true
        return client
    }
}
