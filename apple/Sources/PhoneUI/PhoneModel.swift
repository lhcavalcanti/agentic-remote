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

@Observable @MainActor
package final class PhoneModel {
    package struct Group: Identifiable {
        package let computer: Computer
        package let rows: [Session]
        package var id: String { computer.id }
    }

    package let space = Workspace(sample: false)
    package private(set) var profiles = Profiles()
    package private(set) var storageError: String?
    package private(set) var issue: String?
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
        } catch { issue = error.localizedDescription }
    }

    var usesEncryptedDrafts: Bool {
        #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
        !space.isSample
        #else
        false
        #endif
    }

    package init(store: UserDefaults = .standard, transport: URLProtocol.Type? = nil,
                 removePairing: ((UUID, URL) throws -> Void)? = nil) {
        self.store = store
        self.transport = transport
        self.removePairing = removePairing ?? { profile, origin in
            #if os(iOS) && !targetEnvironment(simulator) && !targetEnvironment(macCatalyst)
            try PhonePairing(profile: profile, origin: origin).remove()
            #endif
        }
        space.inspector = [.oracle, .knowledge]
        do { profiles = try Profiles.load(from: store) }
        catch { storageError = error.localizedDescription }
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
        guard let url = browserURL else { issue = "Set a trusted HTTPS hub address first."; return }
        space.interruptVoice()
        issue = nil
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
            issue = ProfileError.stale.localizedDescription
            return
        }
        let attempt = UUID()
        let deadline = ContinuousClock.now + .seconds(180)
        loginAttempt = attempt
        self.browser = browser
        issue = nil
        let timer = Task { [weak self] in
            do { try await Task.sleep(until: deadline, clock: .continuous) } catch { return }
            guard let self, self.loginAttempt == attempt else { return }
            self.cancelLogin()
            self.issue = "Login expired. Check that the hub supports phone pairing, then try again."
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
                                                       browser: browser, current: current)
            guard current(), !Task.isCancelled else { throw HubError.stale }
            beginNative(entry.tunnel.origin, grant: grant)
        } catch is CancellationError {
            if loginAttempt == attempt { issue = "Login cancelled. No session was opened." }
        } catch {
            if loginAttempt == attempt {
                issue = "Login could not be verified. Check that the hub supports native login and this phone is paired."
            }
        }
    }

    package func saveTunnel(_ address: String) {
        guard let origin = try? Origin(address), origin.tunnel != nil else {
            issue = "Enter the exact HTTPS Dev Tunnel address, including its port and region."
            return
        }
        if profiles.active.origin != origin || space.isSample { request(.connect(origin, web: false)) }
    }

    func sessionsLoaded() {
        checkingSessions = false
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
    func forgetDrafts() { request(.clearDrafts) }

    package func connect(_ input: String, inSafari: Bool = false) {
        guard let origin = try? Origin(input), origin.url.scheme == "https" else {
            issue = "Use a trusted HTTPS hub origin without a path, login, query or fragment. HTTP home hubs need a trusted HTTPS endpoint."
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

    func confirmChange() {
        guard let change = pendingChange else { return }
        pendingChange = nil
        request(change, confirmed: true)
    }

    private func request(_ change: Change, confirmed: Bool = false) {
        cancelLogin()
        guard !space.busy else { issue = ProfileError.busy.localizedDescription; return }
        if !confirmed {
            if case .clearDrafts = change { pendingChange = change; return }
            if space.hasDrafts || space.hasUnresolvedWork { pendingChange = change; return }
        }
        issue = nil
        do {
            var next = profiles
            switch change {
            case .disconnect: safari = nil; checkingSessions = false; space.disconnect(); return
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
            if next.active.id == profiles.active.id, let tunnel = profiles.active.origin?.tunnel,
               next.active.origin != tunnel.origin {
                // Delete before saving so an interrupted replacement can't resurrect an old enrollment.
                try removePairing(profiles.active.id, tunnel.origin.url)
            }
            try next.save(to: store)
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
            issue = error.localizedDescription
        }
    }

    private func beginConnection() {
        guard storageError == nil, let origin = profiles.active.origin, origin.url.scheme == "https" else {
            issue = "Set a trusted HTTPS hub address first."
            return
        }
        if origin.tunnel != nil { return }
        if usesSafari { openSafari(); return }
        beginNative(origin, afterLogin: false, interactive: true)
    }

    private func beginNative(_ origin: Origin, grant: TunnelGrant? = nil, afterLogin: Bool = true, interactive: Bool = false) {
        issue = nil
        checkingSessions = afterLogin
        let archive = usesEncryptedDrafts ? DraftArchive(profile: profiles.active.id, origin: origin.url) : nil
        let client = grant.map { Hub(grant: $0, policy: .phone, transport: transport) } ?? Hub(origin, policy: .phone, transport: transport)
        space.beginConnection(client: client, archive: archive, profile: profiles.active.id)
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
