import AgenticKit
import CryptoKit
import Foundation
import Observation

package struct AttentionTracker {
    private var epoch: UUID?
    private var prior = Set<Key>()
    package init() {}

    package mutating func observe(_ current: Set<Key>, epoch: UUID) -> Bool {
        defer { self.epoch = epoch; prior = current }
        return self.epoch == epoch && !current.isSubset(of: prior)
    }
}

@Observable @MainActor
package final class PhoneModel {
    package struct Group: Identifiable {
        package let computer: Computer
        package let rows: [Session]
        package var id: String { computer.id }
    }

    package let space = Workspace(sample: false)
    package private(set) var profiles = Profiles() {
        didSet { remembersTunnel = tunnelPreferences.remembers(profiles.active.id) }
    }
    package private(set) var storageError: String?
    private var problem: String?
    /// "Sign in again" is derived from the refusal, so switching profiles away and back keeps it.
    package var issue: String? {
        problem ?? (logins?.needsSignIn(profiles.active.id) == true && space.origin == nil ?
            "Sign in to resume: the saved sign-in expired or was refused." : nil)
    }
    package struct SafariPage: Identifiable {
        package let id = UUID()
        package let url: URL
        fileprivate let profile: UUID
        fileprivate let epoch: UUID
    }
    package var safari: SafariPage?
    package struct TunnelEntry: Equatable {
        let tunnel: DevTunnel
        fileprivate let profile: UUID
        fileprivate let epoch: UUID
    }
    private(set) var checkingSessions = false
    private var loginAttempt: UUID?
    private var browser: (any PhoneLoginBrowser)?
    var loggingIn: Bool { loginAttempt != nil }
    private let transport: URLProtocol.Type?
    package var managedBrowser: ManagedBrowser?
    private let removePairing: (UUID, URL) throws -> Void
    private let store: UserDefaults
    private let tunnelPreferences: PhoneTunnelPreferences
    package private(set) var remembersTunnel = true
    package func rememberTunnel(_ value: Bool) {
        tunnelPreferences.remember(value, profile: profiles.active.id)
        remembersTunnel = value
        if value { logins?.resumePhoneRetention(profiles.active.id) }
    }
    private let logins: NativeLogins?
    private let pairing: NativeLogins.Pairing
    private var restoring: UUID?
    private var tabChosen = false
    package private(set) var reconnecting = false
    var loginWarning: String? { logins?.warning(profiles.active.id) }
    package var canDisconnect: Bool {
        // A saved login stays until Disconnect removes it, whether refused, paused or not connected.
        space.origin != nil || reconnecting || logins?.saved(profiles.active.id) == true
    }
    var tunnelSignInTitle: String {
        canDisconnect || space.lastRefresh != nil || loginRequired != nil ? "Sign in to resume" : "Connect"
    }
    private enum Change {
        case disconnect, pick(UUID), forget, connect(Origin, web: Bool), reconnect, clearDrafts
    }
    private var pendingChange: Change?
    var confirmingChange: Bool { pendingChange != nil }
    var changeMessage: String {
        if case .clearDrafts = pendingChange {
            return "Delete drafts for \(profiles.active.name), including unconfirmed deliveries? Check the hub before repeating a request."
        }
        return "This will close the current workspace. Unsaved drafts and pending responses in memory will be lost. Check the hub before repeating an unconfirmed request."
    }

    package var launchChoices: [Computer] {
        space.choices.filter { space.isSample || space.data.canReadPassively($0.id) }
    }

    func setAlerts(_ value: Bool) {
        guard storageError == nil else { return }
        do {
            var updated = profiles
            var active = updated.active
            active.alerts = value
            try updated.update(active)
            try updated.save(to: store)
            profiles = updated
        } catch { problem = error.localizedDescription }
    }

    var usesEncryptedDrafts: Bool {
        #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
        !space.isSample
        #else
        false
        #endif
    }

    package init(store: UserDefaults = .standard, transport: URLProtocol.Type? = nil,
                 logins: NativeLogins? = nil, pairing: NativeLogins.Pairing? = nil,
                 removePairing: ((UUID, URL) throws -> Void)? = nil) {
        self.store = store
        tunnelPreferences = PhoneTunnelPreferences(store)
        self.transport = transport
        self.logins = logins
        self.pairing = pairing ?? { profile, origin in
            #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
            guard let keys = try await PhonePairing(profile: profile, origin: origin).load() else { return nil }
            return TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(keys.device.publicKey), issuer: keys.issuer)
            #else
            return nil
            #endif
        }
        self.removePairing = removePairing ?? { profile, origin in
            #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
            try PhonePairing(profile: profile, origin: origin).remove()
            #endif
        }
        space.inspector = [.oracle, .knowledge]
        do { profiles = try Profiles.load(from: store) }
        catch { storageError = error.localizedDescription }
        remembersTunnel = tunnelPreferences.remembers(profiles.active.id)
    }

    /// A launch, a return to the foreground and the 15 s loop reopen the saved login into an idle space and stay
    /// where the app is. Connect, Reconnect and Login always start a sign-in.
    package func restore() async {
        guard let logins, storageError == nil else { return }
        logins.retryStorage()
        guard !space.isSample, space.address == nil, space.lastRefresh == nil || space.handoffOrigin != nil,
              safari == nil, !loggingIn, pendingChange == nil, !space.busy, restoring == nil,
              logins.hasLogin(profiles.active.id) else { return }
        // A fresh identity per restore: an earlier restore in the same epoch can't take this one's answer.
        let token = UUID()
        let epoch = space.epoch
        restoring = token
        reconnecting = true
        defer { if restoring == token { restoring = nil } }
        func current() -> Bool {
            restoring == token && space.epoch == epoch && !loggingIn &&
                safari == nil && pendingChange == nil && !space.busy
        }
        do {
            let profile = profiles.active.id
            remembersTunnel = tunnelPreferences.remembers(profile)
            let client = try await logins.restore(profiles.active, policy: .phone, transport: transport, pairing: pairing,
                rememberPhone: { [tunnelPreferences] in tunnelPreferences.remembers(profile) })
            if restoring == token && space.epoch == epoch { reconnecting = false }
            guard current(), !Task.isCancelled else { client?.close(); return }
            problem = nil
            if let client, let origin = client.origin {
                beginNative(origin, afterLogin: false, restored: client)
            }
        } catch {
            // A confirmation or Safari may be open; "Reconnecting" still follows this answer.
            if restoring == token && space.epoch == epoch { reconnecting = logins.hasLogin(profiles.active.id) }
            guard current() else { return }
            if error as? HubError == .gatewayChanged { problem = error.localizedDescription }
            else { problem = reconnecting ? "Reconnecting. Check your network and unlock this iPhone." : nil }
        }
    }

    /// The pairing's own save or removal runs first. Only once it succeeded, and only when the binding really
    /// changed, the grant bound to the old pairing goes. If that removal fails, nothing else changes and the
    /// error says so; Disconnect can retry.
    package func changePairing(_ entry: TunnelEntry, changed: Bool,
                               _ change: @MainActor () async throws -> Void) async throws {
        guard tunnelEntry == entry else { throw ProfileError.stale }
        // While the pairing changes, no restore attaches: this holds the restore slot. A new restore returns at
        // its guard, and a running one fails current().
        let hold = UUID()
        restoring = hold
        defer {
            if restoring == hold {
                restoring = nil
                reconnecting = false
            }
        }
        try await change()
        guard changed else { return }
        if logins?.forget(entry.profile) == false { throw RemovalFailed() }
    }

    package var browserURL: URL? {
        guard !space.isSample, let origin = profiles.active.origin, origin.url.scheme == "https" else { return nil }
        return origin.link(space.handoffOrigin == origin ? space.handoffKey : nil)
    }

    var loginRequired: Origin? {
        guard space.origin == nil, let challenge = space.handoffOrigin, challenge == profiles.active.origin else { return nil }
        return challenge
    }

    package var deliveryWarning: String? {
        space.deliveryCheckRequired ? space.error : nil
    }

    var usesSafari: Bool {
        profiles.active.origin?.browserOnly == true || profiles.active.mode == .web
    }

    package var tunnelEntry: TunnelEntry? {
        guard storageError == nil, safari == nil, !space.isSample, space.origin == nil,
              let tunnel = profiles.active.origin?.tunnel else { return nil }
        return TunnelEntry(tunnel: tunnel, profile: profiles.active.id, epoch: space.epoch)
    }

    func openSafari() {
        cancelLogin()
        restoring = nil
        reconnecting = false
        guard let url = browserURL else { problem = "Set a trusted HTTPS hub address first."; return }
        space.interruptVoice()
        problem = nil
        safari = SafariPage(url: url, profile: profiles.active.id, epoch: space.epoch)
    }

    // Safari does not issue a native credential. Check only the original HTTPS
    // endpoint, once, without transferring web state or replaying any action.
    package func finishSafari(_ page: SafariPage) {
        guard safari?.id == page.id else { return }
        safari = nil
        guard page.profile == profiles.active.id, page.epoch == space.epoch,
              storageError == nil, !space.busy, space.origin == nil,
              let origin = profiles.active.origin, origin.url.scheme == "https", !origin.browserOnly else { return }
        beginNative(origin)
    }

    package func cancelLogin() {
        guard loggingIn else { return }
        loginAttempt = nil
        let active = browser
        browser = nil
        active?.cancel()
    }

    package func login<Key: HPKEDiffieHellmanPrivateKey>(
        device: Key, issuer: String, browser: any PhoneLoginBrowser
    ) async where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !loggingIn, !space.busy, pendingChange == nil, let entry = tunnelEntry else {
            problem = ProfileError.stale.localizedDescription
            return
        }
        let attempt = UUID()
        let deadline = ContinuousClock.now + .seconds(180)
        loginAttempt = attempt
        self.browser = browser
        problem = nil
        let timer = Task { [weak self] in
            do { try await Task.sleep(until: deadline, clock: .continuous) } catch { return }
            guard let self, self.loginAttempt == attempt else { return }
            self.cancelLogin()
            self.problem = "Login expired. Check that the hub supports phone pairing, then try again."
        }
        defer {
            timer.cancel()
            if loginAttempt == attempt {
                loginAttempt = nil
                self.browser = nil
            }
        }
        func current() -> Bool {
            loginAttempt == attempt && tunnelEntry == entry && !space.busy &&
                pendingChange == nil && ContinuousClock.now < deadline
        }
        do {
            let grant = try await PhoneLogin.authorize(entry.tunnel, device: device, issuer: issuer,
                browser: browser, current: current,
                rememberPhone: { [tunnelPreferences] in tunnelPreferences.remembers(entry.profile) })
            guard current(), !Task.isCancelled else { throw HubError.stale }
            beginNative(entry.tunnel.origin, grant: grant)
        } catch is CancellationError {
            if loginAttempt == attempt { problem = "Login cancelled. No session was opened." }
        } catch {
            if loginAttempt == attempt {
                problem = "Login could not be verified. Check that the hub supports native login and this phone is paired."
            }
        }
    }

    package func saveTunnel(_ address: String) {
        guard let origin = try? Origin(address), origin.tunnel != nil else {
            problem = "Enter the exact HTTPS Dev Tunnel address, including its port and region."
            return
        }
        if profiles.active.origin != origin || space.isSample { request(.connect(origin, web: false)) }
    }

    package func chooseTab(changing: Bool) {
        tabChosen = true
        if space.selection != nil || space.awaitingFocus { path = [] }
        else if changing { space.interruptVoice() }
    }

    package func sessionsLoaded(first: Bool, inSettings: Bool) -> Bool {
        defer { checkingSessions = false }
        return checkingSessions || (first && inSettings && !tabChosen)
    }

    package func refreshConnection() async {
        let checking = checkingSessions && !space.tunnelConnected
        guard !space.tunnelConnected, space.lastRefresh == nil || checking else {
            await space.refresh(checkingAccess: checking)
            return
        }
        // A scene can go into the background to approve MFA. The Hub owns
        // cancellation of the initial sign-in, not the foreground poll.
        let epoch = space.epoch
        await Task {
            guard space.epoch == epoch else { return }
            await space.refresh(checkingAccess: checking)
        }.value
    }

    package func disconnect() { request(.disconnect) }
    package func pick(_ id: UUID) { request(.pick(id)) }
    package func forget() { request(.forget) }
    package func reconnect() {
        if let origin = loginRequired, !origin.browserOnly { connect(origin.url.absoluteString) }
        else { request(.reconnect) }
    }
    package func cancelChange() { pendingChange = nil }
    package func forgetDrafts() { request(.clearDrafts) }

    package func connect(_ input: String, inSafari: Bool = false) {
        guard let origin = try? Origin(input), origin.url.scheme == "https" else {
            problem = "Use a trusted HTTPS hub origin without a path, login, query or fragment. HTTP home hubs need a trusted HTTPS endpoint."
            return
        }
        if origin.tunnel != nil && !inSafari { saveTunnel(input); return }
        let web = inSafari || origin.browserOnly
        if web && profiles.active.origin == origin && !space.isSample {
            openSafari()
        } else if !web && origin == loginRequired && !space.busy && storageError == nil && pendingChange == nil {
            beginNative(origin, interactive: true)
        } else {
            request(.connect(origin, web: web))
        }
    }

    package func confirmChange() {
        guard let change = pendingChange else { return }
        pendingChange = nil
        request(change, confirmed: true)
    }

    private func request(_ change: Change, confirmed: Bool = false) {
        cancelLogin()
        guard !space.busy else { problem = ProfileError.busy.localizedDescription; return }
        if !confirmed {
            if case .clearDrafts = change { pendingChange = change; return }
            if space.hasDrafts || space.hasUnresolvedWork { pendingChange = change; return }
        }
        problem = nil
        do {
            var next = profiles
            switch change {
            case .disconnect:
                let removed = logins?.forget(profiles.active.id) != false
                tabChosen = false
                restoring = nil
                reconnecting = false
                safari = nil
                checkingSessions = false
                space.disconnect()
                if !removed { problem = NativeLogins.removeFailed }
                return
            case .pick(let id): try next.pick(id)
            case .forget:
                var profile = next.active
                try profile.setAddress("")
                profile.mode = .native
                try next.update(profile)
            case .connect(let origin, let web):
                if next.active.origin?.tunnel != nil, origin.tunnel == nil {
                    // A direct hub must never retire a paired Dev Tunnel's device key.
                    let name = String((origin.url.host ?? "Hub").prefix(42))
                    var candidate = name
                    var index = 1
                    while next.items.contains(where: { $0.name.caseInsensitiveCompare(candidate) == .orderedSame }) {
                        index += 1
                        candidate = "\(name) \(index)"
                    }
                    try next.add(candidate)
                }
                var profile = next.active
                try profile.setAddress(origin.url.absoluteString)
                profile.mode = web ? .web : .native
                try next.update(profile)
            case .reconnect: break
            case .clearDrafts:
                try space.forgetDrafts(profile: next.active.id)
                return
            }
            guard storageError == nil else { throw ProfileError.unavailable }
            space.flushDrafts()
            if space.draftWarning != nil && !confirmed { pendingChange = change; return }
            // The login first: it costs one sign-in to get back; pairing keys don't come back.
            if next.active.id == profiles.active.id,
               next.active.origin != profiles.active.origin || next.active.mode != profiles.active.mode,
               logins?.forget(profiles.active.id) == false {
                // Keep the profile, so Disconnect can retry removing its saved login.
                problem = NativeLogins.removeFailed
                return
            }
            if next.active.id == profiles.active.id, let tunnel = profiles.active.origin?.tunnel,
               next.active.origin != tunnel.origin {
                // Delete before saving so an interrupted replacement can't resurrect an old enrollment.
                try removePairing(profiles.active.id, tunnel.origin.url)
            }
            try next.save(to: store)
            restoring = nil
            // Picking a saved profile is a Settings action, not a request to open Sessions.
            tabChosen = if case .pick = change { true } else { false }
            reconnecting = false
            safari = nil
            checkingSessions = false
            space.disconnect()
            profiles = next
            switch change {
            case .connect(let origin, true) where origin.tunnel != nil: openSafari()
            case .connect, .reconnect: beginConnection()
            default: break
            }
        } catch {
            problem = error.localizedDescription
        }
    }

    private func beginConnection() {
        guard storageError == nil, let origin = profiles.active.origin, origin.url.scheme == "https" else {
            problem = "Set a trusted HTTPS hub address first."
            return
        }
        if origin.tunnel != nil { return }
        if usesSafari { openSafari(); return }
        beginNative(origin, afterLogin: false, interactive: true)
    }

    private func beginNative(_ origin: Origin, grant: TunnelGrant? = nil, afterLogin: Bool = true,
                             interactive: Bool = false, restored: Hub? = nil) {
        restoring = nil
        reconnecting = false
        problem = nil
        checkingSessions = afterLogin
        if restored == nil { tabChosen = false }
        let archive = usesEncryptedDrafts ? DraftArchive(profile: profiles.active.id, origin: origin.url) : nil
        let client = restored ?? grant.map { Hub(grant: $0, policy: .phone, transport: transport) } ??
            Hub(origin, policy: .phone, transport: transport)
        if interactive || grant != nil { logins?.remember(client, profile: profiles.active) }
        space.beginConnection(client: client, archive: archive, profile: profiles.active.id,
                              restoreFocus: !tabChosen)
        if interactive, let managedBrowser {
            let profile = profiles.active.id
            let epoch = space.epoch
            client.enableLogin(current: { [weak self] in
                guard let self else { return false }
                return profiles.active.id == profile && space.epoch == epoch && space.origin == origin &&
                    profiles.active.origin == origin && safari == nil && pendingChange == nil
            }, open: managedBrowser)
        }
    }

    package func groups(_ filter: AgenticKit.Filter, _ search: String) -> [Group] {
        let rows = Dictionary(grouping: space.filtered(filter, search), by: \.computerId)
        return space.data.computers.compactMap { computer in
            guard let matches = rows[computer.id] else { return nil }
            return Group(computer: computer, rows: matches)
        }
    }

    package func today(_ filter: AgenticKit.Filter) -> [Session] {
        guard space.ready else { return [] }
        return space.filtered(filter, "").filter { space.data.current($0.computerId) }
    }

    package func show(_ key: Key) {
        guard space.data.session(key) != nil else { return }
        if !space.actionUncertain { space.acknowledgeAction() }
        space.select(key)
    }

    package var transcriptID: Target? {
        guard let selection = space.selection, let key = selection.key, space.detail?.key == key else { return nil }
        return selection
    }

    // Hub disconnects and pairing changes can remove a route without a back button tap.
    package var path: [Target] {
        get { space.selection.map { [$0] } ?? [] }
        set {
            if newValue.isEmpty {
                space.interruptVoice()
                space.returnToList()
            }
        }
    }
}

extension Workspace {
    package func resolveDelivery(_ target: Target, accepted: Bool) {
        guard blocked(target), target == selection || target == oracleTarget else { return }
        acknowledge(target, clearDraft: accepted)
    }
}

private struct RemovalFailed: LocalizedError {
    var errorDescription: String? { NativeLogins.removeFailed }
}
