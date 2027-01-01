import AgenticKit
import CryptoKit
import Foundation
import Observation

/// Presentation only: a new connection or successful snapshot ends the reveal.
@MainActor
package struct OfflineCategories {
    private var epoch: UUID?
    private var snapshot: Date?
    private var categories = Set<String>()
    package init() {}

    package func expanded(in space: Workspace) -> Set<String> {
        guard !space.ready, epoch == space.epoch, snapshot == space.lastRefresh else { return [] }
        return categories
    }

    package mutating func toggle(_ id: String, in space: Workspace) {
        guard !space.ready, space.data.categories.contains(where: { $0.id == id }) else { return }
        categories = expanded(in: space)
        epoch = space.epoch
        snapshot = space.lastRefresh
        if !categories.insert(id).inserted { categories.remove(id) }
    }
}

package struct AttentionTracker {
    private var epoch: UUID?
    private var prior = Set<Key>()
    package init() {}

    package mutating func observe(_ current: Set<Key>, epoch: UUID) -> Bool {
        defer { self.epoch = epoch; prior = current }
        return self.epoch == epoch && !current.isSubset(of: prior)
    }
}

/// A profile owns its connection for longer than a visit to its views.
@Observable @MainActor
final class PhoneRuntime: Identifiable {
    let id = UUID()
    let space = Workspace(sample: false)
    var problem: String?
    /// Why the hub could not finish the last sign-in, until another one starts.
    fileprivate var refusal: PhoneTunnelIssue?
    private var loadedBeforeRefusal: Date?
    /// A refusal only the hub's owner can settle. Content that loaded since shows that it is settled:
    /// trying to reconnect with the saved sign-in does not.
    var hubProblem: PhoneTunnelIssue? {
        guard let refusal, refusal.needsOwner,
              space.lastRefresh == nil || space.lastRefresh == loadedBeforeRefusal else { return nil }
        return refusal
    }
    var changingPairing = false
    var retryRetention = false
    var checkingSessions = false
    var search = ""
    var filter = AgenticKit.Filter.all
    var offline = OfflineCategories()
    var attention = AttentionTracker()
    var attentionBanner = false
    var tunnel: PhoneTunnelRuntime?
    var maintainTunnel: (@MainActor () async -> Void)?

    init() { space.inspector = [.oracle, .knowledge] }

    isolated deinit {
        tunnel?.close()
        if space.address != nil { space.disconnect() }
    }

    func refused(_ issue: PhoneTunnelIssue) {
        problem = issue.localizedDescription
        refusal = issue
        loadedBeforeRefusal = space.lastRefresh
    }

    func resetPresentation() {
        tunnel?.close()
        tunnel = nil
        refusal = nil
        maintainTunnel = nil
        retryRetention = false
        search = ""
        filter = .all
        offline = OfflineCategories()
        attention = AttentionTracker()
        attentionBanner = false
    }

    func refreshConnection() async {
        let checking = checkingSessions && !space.tunnelConnected
        guard !space.tunnelConnected, space.lastRefresh == nil || checking else {
            await space.refresh(checkingAccess: checking)
            guard !Task.isCancelled else { return }
            Task { await maintainTunnel?() }
            return
        }
        // MFA may temporarily background the app. The hub owns the initial
        // request; resuming the poll must not start a second sign-in.
        let epoch = space.epoch
        await Task { [space] in
            guard space.epoch == epoch, !space.refreshing else { return }
            await space.refresh(checkingAccess: checking)
        }.value
        guard !Task.isCancelled else { return }
        Task { await maintainTunnel?() }
    }
}

@Observable @MainActor
package final class PhoneModel {
    package struct Group: Identifiable {
        package let computer: Computer
        package let rows: [Session]
        package var id: String { computer.id }
    }

    private(set) var current = PhoneRuntime()
    private(set) var runtimes = [UUID: PhoneRuntime]()
    private(set) var visit = UUID()
    package var space: Workspace { current.space }
    package private(set) var profiles = Profiles() {
        didSet { remembersTunnel = tunnelPreferences.remembers(profiles.active.id) }
    }
    package private(set) var storageError: String?
    private var problem: String? {
        get { current.problem }
        set { current.problem = newValue }
    }
    /// Derive the resume prompt from the refusal so a profile switch cannot erase it.
    package var issue: String? {
        problem ?? (needsHubOwner ? current.hubProblem?.localizedDescription : nil) ??
            (space.origin != nil ? current.tunnel?.issue?.localizedDescription : nil) ??
            (logins?.needsSignIn(profiles.active.id) == true && space.origin == nil ?
            "Sign in to resume. Your saved sign-in is no longer valid." : nil)
    }
    /// The last sign-in failed for a reason on the hub computer. Until its owner acts, Open web is the way in.
    package var needsHubOwner: Bool { space.origin == nil && current.hubProblem != nil }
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
        fileprivate let visit: UUID
    }
    private var checkingSessions: Bool {
        get { current.checkingSessions }
        set { current.checkingSessions = newValue }
    }
    private var loginAttempt: UUID?
    private var browser: (any PhoneLoginBrowser)?
    var loggingIn: Bool { loginAttempt != nil }
    private let transport: URLProtocol.Type?
    private let phoneTunnelStorage: (any LoginVault)?
    package var managedBrowser: ManagedBrowser?
    private let removePairing: (UUID, URL) throws -> Void
    private let store: UserDefaults
    private let tunnelPreferences: PhoneTunnelPreferences
    package private(set) var remembersTunnel = true
    package func rememberTunnel(_ value: Bool) {
        tunnelPreferences.remember(value, profile: profiles.active.id)
        remembersTunnel = value
        if !value { current.retryRetention = false }
        else if logins?.resumePhoneRetention(profiles.active.id) == true {
            current.retryRetention = loginRequired?.tunnel != nil
        }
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

    func beginProfileRename(from owner: UUID) -> Profile? {
        guard visit == owner, storageError == nil else { return nil }
        // A late first roster must not navigate away from an active editor.
        tabChosen = true
        return profiles.active
    }

    func renameProfile(_ name: String, id: UUID, from owner: UUID) throws {
        guard storageError == nil else { throw ProfileError.unavailable }
        guard visit == owner, profiles.active.id == id else { throw ProfileError.stale }
        var updated = profiles
        var active = updated.active
        active.name = name
        try updated.update(active)
        guard updated != profiles else { return }
        try updated.save(to: store)
        profiles = updated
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
                 phoneTunnelStorage: (any LoginVault)? = nil,
                 removePairing: ((UUID, URL) throws -> Void)? = nil) {
        self.store = store
        tunnelPreferences = PhoneTunnelPreferences(store)
        self.transport = transport
        self.phoneTunnelStorage = phoneTunnelStorage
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
        do { profiles = try Profiles.load(from: store) }
        catch { storageError = error.localizedDescription }
        runtimes[profiles.active.id] = current
        remembersTunnel = tunnelPreferences.remembers(profiles.active.id)
    }

    /// A launch, a return to the foreground and the 15 s loop reopen the saved login into an idle space and stay
    /// where the app is. Connect, Reconnect and Login always start a sign-in.
    package func restore() async {
        guard let logins, storageError == nil else { return }
        logins.retryStorage()
        guard profiles.active.origin != nil, !self.current.changingPairing, !space.isSample, space.address == nil,
              (space.lastRefresh == nil && space.handoffOrigin == nil) || self.current.retryRetention,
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
        let runtime = current
        guard tunnelEntry == entry, !runtime.changingPairing else { throw ProfileError.stale }
        runtime.changingPairing = true
        // While the pairing changes, no restore attaches: this holds the restore slot. A new restore returns at
        // its guard, and a running one fails current().
        let hold = UUID()
        restoring = hold
        defer {
            runtime.changingPairing = false
            if restoring == hold {
                restoring = nil
                reconnecting = false
            }
        }
        try await change()
        guard changed else { return }
        if logins?.forget(entry.profile) == false { throw RemovalFailed() }
        try tunnelRuntime(runtime, profile: entry.profile).forget()
        runtime.tunnel?.close()
        runtime.tunnel = nil
        runtime.maintainTunnel = nil
    }

    package var browserURL: URL? {
        guard !space.isSample, let origin = profiles.active.origin, origin.url.scheme == "https" else { return nil }
        return origin.link(space.handoffOrigin == origin ? space.handoffKey : nil)
    }

    var loginRequired: Origin? {
        guard space.origin == nil, let challenge = space.handoffOrigin, challenge == profiles.active.origin else { return nil }
        return challenge
    }

    var pausedTunnel: TunnelEntry? {
        guard space.lastRefresh != nil else { return nil }
        if loginRequired?.tunnel != nil { return tunnelEntry }
        guard current.tunnel?.issue != nil, let tunnel = profiles.active.origin?.tunnel else { return nil }
        return TunnelEntry(tunnel: tunnel, profile: profiles.active.id, epoch: space.epoch, visit: visit)
    }

    package var deliveryWarning: String? {
        space.hasOutstandingDelivery ? space.error : nil
    }

    var usesSafari: Bool {
        profiles.active.origin?.browserOnly == true || profiles.active.mode == .web
    }

    package var tunnelEntry: TunnelEntry? {
        guard storageError == nil, safari == nil, !space.isSample, space.origin == nil,
              let tunnel = profiles.active.origin?.tunnel else { return nil }
        return TunnelEntry(tunnel: tunnel, profile: profiles.active.id, epoch: space.epoch, visit: visit)
    }

    package func openSafari() {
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
        device: Key, issuer: String, browser: any PhoneLoginBrowser, resumeInPlace: Bool = false,
        enrollment: PhoneEnrollment? = nil
    ) async where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !loggingIn, !space.busy, pendingChange == nil, let entry = tunnelEntry else {
            problem = ProfileError.stale.localizedDescription
            return
        }
        let attempt = UUID()
        let deadline = ContinuousClock.now + .seconds(enrollment == nil ? 180 : 420)
        loginAttempt = attempt
        self.browser = browser
        problem = nil
        self.current.refusal = nil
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
            let grant = try await tunnelRuntime(self.current, profile: entry.profile).authorize(entry.tunnel, device: device, issuer: issuer,
                browser: browser, current: current,
                rememberPhone: { [tunnelPreferences] in tunnelPreferences.remembers(entry.profile) }, enrollment: enrollment)
            guard current(), !Task.isCancelled else { throw HubError.stale }
            beginNative(entry.tunnel.origin, grant: grant, afterLogin: !resumeInPlace)
        } catch is CancellationError {
            if loginAttempt == attempt { problem = "Login cancelled. No session was opened." }
        } catch let issue as PhoneTunnelIssue {
            if loginAttempt == attempt { self.current.refused(issue) }
        } catch let issue as PhoneEnrollmentSession.Failure {
            if loginAttempt == attempt { problem = issue.localizedDescription }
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

    package func chooseTab(changing: Bool, keepSelection: Bool = false) {
        tabChosen = true
        if space.awaitingFocus || (!keepSelection && space.selection != nil) { path = [] }
        else if changing {
            space.interruptVoice()
            space.chatCovered = false
            space.readerVisible = false
        }
    }

    package func sessionsLoaded(first: Bool, inSettings: Bool) -> Bool {
        defer { checkingSessions = false }
        return !tabChosen && (checkingSessions || (first && inSettings))
    }

    package func refreshConnection() async {
        await current.refreshConnection()
    }

    package func disconnect() { request(.disconnect) }
    package func pick(_ id: UUID) { request(.pick(id)) }

    func pick(_ id: UUID, from owner: UUID) {
        guard owner == visit, id != profiles.active.id else { return }
        pick(id)
    }

    private func switchProfile(to next: Profiles) throws {
        guard storageError == nil else { throw ProfileError.unavailable }
        try next.save(to: store)
        cancelLogin()
        safari = nil
        pendingChange = nil
        restoring = nil
        reconnecting = false
        space.interruptVoice()
        space.conversation.stop()
        space.readerVisible = false
        space.oracleVisible = false
        space.chatCovered = false
        space.flushDrafts()
        let runtime = runtimes[next.active.id] ?? PhoneRuntime()
        if runtimes[next.active.id] == nil { runtimes[next.active.id] = runtime }
        current = runtime
        profiles = next
        visit = UUID()
        tabChosen = true
    }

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
        } else if !web && profiles.active.mode == .native && origin == loginRequired &&
                    !space.busy && storageError == nil && pendingChange == nil {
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
        do {
            var next = profiles
            switch change {
            case .pick(let id):
                guard id != profiles.active.id else { return }
                try next.pick(id)
            case .forget:
                var profile = next.active
                try profile.setAddress("")
                profile.mode = .native
                try next.update(profile)
            case .connect(let origin, let web):
                if (next.active.origin?.tunnel != nil && origin.tunnel == nil) ||
                    (next.active.origin?.tunnel == nil && origin.tunnel != nil && logins?.saved(next.active.id) == true) {
                    // Switching hub types must not retire the other sign-in or pairing.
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
            case .reconnect, .disconnect, .clearDrafts: break
            }
            // A pick or a new profile leaves the old workspace and its writes intact.
            if next.active.id != profiles.active.id {
                try switchProfile(to: next)
                if case .connect(_, let web) = change {
                    if web { openSafari() } else { beginConnection() }
                }
                return
            }
            cancelLogin()
            guard !space.busy else { throw ProfileError.busy }
            if !confirmed {
                if case .clearDrafts = change { pendingChange = change; return }
                if space.hasDrafts || space.hasUnresolvedWork { pendingChange = change; return }
            }
            problem = nil
            if case .disconnect = change {
                let removed = logins?.forget(profiles.active.id) != false
                var stateError: String?
                if removed, profiles.active.origin?.tunnel != nil {
                    do { try tunnelRuntime(current, profile: profiles.active.id).forget() }
                    catch { stateError = error.localizedDescription }
                }
                tabChosen = false
                restoring = nil
                reconnecting = false
                safari = nil
                checkingSessions = false
                current.resetPresentation()
                space.disconnect()
                if !removed { problem = NativeLogins.removeFailed }
                else if let stateError { problem = stateError }
                return
            }
            if case .clearDrafts = change {
                try space.forgetDrafts(profile: next.active.id)
                return
            }
            guard storageError == nil else { throw ProfileError.unavailable }
            space.flushDrafts()
            if space.draftWarning != nil && !confirmed { pendingChange = change; return }
            // The login first: it costs one sign-in to get back; pairing keys don't come back.
            if next.active.origin != profiles.active.origin || next.active.mode != profiles.active.mode,
               logins?.forget(profiles.active.id) == false {
                // Keep the profile, so Disconnect can retry removing its saved login.
                problem = NativeLogins.removeFailed
                return
            }
            if profiles.active.origin?.tunnel != nil,
               next.active.origin != profiles.active.origin || next.active.mode != profiles.active.mode {
                try tunnelRuntime(current, profile: profiles.active.id).forget()
            }
            if let tunnel = profiles.active.origin?.tunnel, next.active.origin != tunnel.origin {
                // Delete before saving so an interrupted replacement can't resurrect an old enrollment.
                try removePairing(profiles.active.id, tunnel.origin.url)
            }
            try next.save(to: store)
            restoring = nil
            tabChosen = false
            reconnecting = false
            safari = nil
            checkingSessions = false
            current.resetPresentation()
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

    private func tunnelRuntime(_ runtime: PhoneRuntime, profile: UUID) -> PhoneTunnelRuntime {
        if let tunnel = runtime.tunnel { return tunnel }
        let tunnel = PhoneTunnelRuntime(profile: profile, transport: transport, storage: phoneTunnelStorage)
        runtime.tunnel = tunnel
        return tunnel
    }

    private func beginNative(_ origin: Origin, grant: TunnelGrant? = nil, afterLogin: Bool = true,
                             interactive: Bool = false, restored: Hub? = nil) {
        current.retryRetention = false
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
        if client.phoneGrant != nil {
            do {
                let runtime = current, profile = profiles.active, epoch = space.epoch
                let service = tunnelRuntime(runtime, profile: profile.id)
                try service.attach(client)
                PhoneMaintenance.install(service, runtime: runtime, profile: profile, logins: logins,
                    remember: { [tunnelPreferences] in tunnelPreferences.remembers(profile.id) },
                    current: { [weak self, weak runtime] in
                        guard let self, let runtime else { return false }
                        return runtimes[profile.id] === runtime && runtime.space.epoch == epoch &&
                            profiles.items.contains { $0.id == profile.id && $0.origin == profile.origin && $0.mode == profile.mode } &&
                            !runtime.changingPairing
                    })
            }
            catch { problem = error.localizedDescription }
        }
        if interactive, let managedBrowser {
            let profile = profiles.active.id
            let epoch = space.epoch
            let owner = visit
            client.enableLogin(current: { [weak self] in
                guard let self else { return false }
                return visit == owner && profiles.active.id == profile && space.epoch == epoch && space.origin == origin &&
                    profiles.active.origin == origin && safari == nil && pendingChange == nil
            }, open: managedBrowser)
        }
    }

    package func groups(_ filter: AgenticKit.Filter, _ search: String) -> [Group] {
        navigation(filter, search).lanes.filter { !$0.rows.isEmpty }.map { Group(computer: $0.computer, rows: $0.rows) }
    }

    package func navigation(_ filter: AgenticKit.Filter, _ search: String,
                            offline: OfflineCategories = .init()) -> SidebarRows {
        SidebarRows(space.data, visible: space.filtered(filter, search),
                    filtering: filter != .all || !search.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                    selected: space.selection?.key, revealed: nil, expanded: offline.expanded(in: space))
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

    func pop(_ target: Target?, visit owner: UUID) {
        guard visit == owner, let target, space.selection == target else { return }
        path = []
    }

    func endReading(_ target: Target, visit owner: UUID) {
        guard visit == owner, space.selection == nil || space.selection == target else { return }
        space.readerVisible = false
        space.chatCovered = false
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
