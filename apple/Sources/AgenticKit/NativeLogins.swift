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

/// The origin is enough: changing a profile's address, mode or provider forgets its login first.
private struct LoginScope: Equatable, Codable {
    let profile: UUID
    let origin: Origin

    init?(_ item: Profile) {
        guard let origin = item.origin, origin.url.scheme == "https", item.lan == nil,
              origin.browserOnly ? origin.tunnel != nil : item.mode == .native else { return nil }
        profile = item.id
        self.origin = origin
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
    var unsaved: NativeAuthorization? { owner?.unsaved[id] }
    /// The newest refresh token of this login, from the vault or the last rotation. Every renewal spends this one,
    /// so two restores of one profile never spend the same token.
    fileprivate(set) var latest: Renewal?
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
    /// A login the app holds for this connection: saved, or waiting to be saved. A sign-in without a refresh
    /// token holds nothing.
    var held: Bool { verified && current }
    /// The focus is kept by profile; its fingerprint contains this login's ID, so another login's never matches.
    private var focusKey: String { "focus.\(scope.profile)" }
    var hasFocus: Bool {
        (current || (!verified && owner?.leases[scope.profile]?.id == id)) &&
            owner?.defaults.data(forKey: focusKey) != nil
    }

    /// The server refused this login, or a local check did. Only the current login can stop the profile.
    func refuse() {
        if current { owner?.refused.insert(scope.profile) }
    }

    func pausePhoneRetention() {
        if current { owner?.retentionPaused.insert(scope.profile) }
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

    fileprivate func keep(_ authorization: NativeAuthorization?) {
        owner?.unsaved[id] = authorization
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
        owner?.defaults.set(digest, forKey: focusKey)
    }

    func selected(_ rows: [Session], in snapshot: Snapshot) -> Key? {
        guard current, let digest = owner?.defaults.data(forKey: focusKey) else { return nil }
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
    fileprivate var retentionPaused = Set<UUID>()

    package func resumePhoneRetention(_ profile: UUID) -> Bool {
        retentionPaused.remove(profile) != nil
    }
    /// Unsaved tokens by lease. The warning is derived from them, so no order of saves can lose or overwrite it.
    fileprivate var unsaved = [UUID: NativeAuthorization]()
    /// Explicit messages by profile: a failed removal, or a sign-in that can't be renewed. A removal that
    /// succeeds, or a sign-in saved for that profile, clears its message.
    private var notes = [UUID: String]()
    /// Any unsaved token is lost on quitting, whichever profile it belongs to; otherwise this profile's message.
    package func warning(_ profile: UUID) -> String? {
        unsaved.isEmpty ? notes[profile] : Self.unsavedText
    }
    package nonisolated static let removeFailed = "Couldn’t remove the saved sign-in. Unlock this device and try again."
    private static let unsavedText = "Couldn’t save this sign-in. Unlock this device before quitting, or you’ll need to sign in again."

    package init(defaults: UserDefaults, vault: (any LoginVault)? = nil) {
        self.defaults = defaults
        self.vault = vault ?? DeviceLoginVault()
    }

    /// A saved login exists and was not refused in this run. An unreadable vault still counts.
    package func hasLogin(_ profile: UUID) -> Bool {
        !refused.contains(profile) && !retentionPaused.contains(profile) && saved(profile)
    }

    /// Whether Disconnect has anything to remove, refused or not.
    package func saved(_ profile: UUID) -> Bool {
        if leases[profile]?.unsaved != nil { return true }
        do { return try vault.load(profile) != nil } catch { return true }
    }

    /// The saved login was refused in this run: the profile says "Sign in again".
    package func needsSignIn(_ profile: UUID) -> Bool { refused.contains(profile) || retentionPaused.contains(profile) }

    /// Deletes first: a failed delete keeps the open connection and stops the login for this run only.
    @discardableResult
    package func forget(_ profile: UUID) -> Bool {
        do {
            try vault.remove(profile)
        } catch {
            refused.insert(profile)
            notes[profile] = Self.removeFailed
            return false
        }
        leases.removeValue(forKey: profile)?.keep(nil)
        defaults.removeObject(forKey: "focus.\(profile)")
        refused.remove(profile)
        retentionPaused.remove(profile)
        notes[profile] = nil
        return true
    }

    package func retryStorage() {
        for lease in leases.values where lease.renewal == nil {
            if let value = unsaved[lease.id] { write(value, for: lease) }
        }
    }

    @discardableResult
    fileprivate func write(_ authorization: NativeAuthorization, for lease: LoginLease) -> Bool {
        if case .managed(let renewal) = authorization { lease.latest = renewal }
        let record = LoginRecord(scope: lease.scope, authorization: authorization, id: lease.id)
        let paired = if case .phone = authorization { true } else { false }
        do {
            try vault.save(PropertyListEncoder().encode(record), id: lease.scope.profile, paired: paired)
        } catch {
            lease.keep(authorization)
            return false
        }
        lease.keep(nil)
        // A rotation of a login whose removal failed keeps that message; a saved sign-in clears it.
        if !refused.contains(lease.scope.profile) { notes[lease.scope.profile] = nil }
        return true
    }

    fileprivate func adopt(_ lease: LoginLease, _ authorization: NativeAuthorization?) {
        let profile = lease.scope.profile
        guard let authorization else {
            // Nothing to save: the previous login, if any, stays.
            notes[profile] = saved(profile) ? "This sign-in can’t be renewed. The previous login may reopen next time." :
                "This sign-in can’t be renewed. Connect again after quitting."
            return
        }
        leases[profile]?.keep(nil)
        leases[profile] = lease
        refused.remove(profile)
        retentionPaused.remove(profile)
        write(authorization, for: lease)
    }

    package func remember(_ client: Hub, profile: Profile) {
        guard client.lease == nil, !client.signedIn, let scope = LoginScope(profile),
              scope.origin == client.origin else { return }
        let prior = client.policy == .phone && client.authenticatedTunnel ? leases[scope.profile] : nil
        let identity = prior.flatMap { $0.scope == scope ? $0.id : nil }
        client.lease = LoginLease(owner: self, scope: scope, id: identity ?? UUID(), verified: false)
        client.reopeningFocus = identity != nil
    }

    package func persistPhone(_ grant: TunnelGrant, client: Hub, profile: Profile) throws -> Bool {
        guard let scope = LoginScope(profile), client.origin == scope.origin,
              let lease = client.lease, lease.owner === self, lease.scope == scope, lease.held, lease.unsaved == nil,
              !refused.contains(profile.id), !retentionPaused.contains(profile.id),
              !Task.isCancelled else { throw HubError.stale }
        guard let previous = client.phoneGrant else { throw HubError.access }
        let replacement = try previous.rotatedPhone(grant)
        guard case .phone(let next) = replacement.saved else { throw HubError.access }
        let saved = write(.phone(next), for: lease)
        // Keep a conclusively received rotation usable even if the vault is locked.
        // The failed save remains on this lease and blocks another exchange.
        client.replacePhoneGrant(replacement)
        return saved
    }

    package func phoneGrantSaved(client: Hub, profile: Profile) throws -> Bool {
        guard let scope = LoginScope(profile), client.origin == scope.origin,
              let lease = client.lease, lease.owner === self, lease.scope == scope, lease.held,
              let grant = client.phoneGrant, case .phone(let current) = grant.saved else { throw HubError.stale }
        guard lease.unsaved == nil, let data = try vault.load(profile.id) else { return false }
        let record = try PropertyListDecoder().decode(LoginRecord.self, from: data)
        guard record.scope == scope, record.id == lease.id,
              case .phone(let saved) = record.authorization else { return false }
        return saved == current
    }

    package func restore(_ profile: Profile, policy: Hub.Policy, transport: URLProtocol.Type?,
                         cached: CachedTunnel? = nil, pairing: Pairing? = nil,
                         rememberPhone: @escaping @MainActor @Sendable () -> Bool = { true }) async throws -> Hub? {
        let id = profile.id
        guard !refused.contains(id), let scope = LoginScope(profile) else { return nil }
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
        if case .managed(let renewal) = record.authorization { lease.latest = renewal }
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
            do { grant = try await cached(tunnel, profile.tunnelProvider ?? .entra, account) }
            catch HubError.access { throw refuse() }
            // Another CLI account is another login.
            guard grant.tunnel == tunnel, grant.account == account else { throw refuse() }
            client = Hub(grant: grant, transport: transport)
        case .phone(let authorization) where policy == .phone:
            guard let tunnel = scope.origin.tunnel, authorization.valid(), let pairing else { throw refuse() }
            guard authorization.valid(remember: rememberPhone()) else {
                lease.pausePhoneRetention()
                throw HubError.access
            }
            let binding = try await pairing(scope.profile, scope.origin.url)
            guard binding == authorization.binding, authorization.valid() else { throw refuse() }
            guard authorization.valid(remember: rememberPhone()) else {
                lease.pausePhoneRetention()
                throw HubError.access
            }
            client = Hub(grant: try TunnelGrant(tunnel, data: authorization.data, pairing: authorization, rememberPhone: rememberPhone),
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
