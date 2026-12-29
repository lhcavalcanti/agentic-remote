import AgenticKit
import Foundation
import Network
import Observation

/// Each profile owns its live connection. Only verified native sign-ins can resume.
@MainActor @Observable
package final class ProfileSession {
    package enum Action {
        case pick(UUID), add(String), install([ProfileOffer]), remove
        case save(Profile, connect: Bool = false)
        case connect, signIn, openWeb, disconnect, sample
    }

    package struct Ticket: Equatable {
        let id: UUID
        let epoch: UUID
        package let visit: UUID
    }

    private let defaults: UserDefaults?
    private let archiveRoot: URL?
    private let transport: URLProtocol.Type?
    private let logins: NativeLogins?
    package var cachedTunnel: NativeLogins.CachedTunnel?
    package var reconnecting: Bool { current.reconnecting }
    /// The saved login was refused in this run, or Disconnect could not remove it.
    package var needsSignIn: Bool { logins?.needsSignIn(active.id) == true }
    package var restoreError: String? { current.restoreError }
    package var loginWarning: String? { logins?.warning(active.id) }
    package var managedBrowser: ManagedBrowser?
    private let isActive: @MainActor () -> Bool
    private var profiles: Profiles
    private var current: ProfileRuntime
    @ObservationIgnored private var parked = [UUID: ProfileRuntime]()
    private var visit = UUID()
    package var space: Workspace { current.space }
    package var web: WebWorkspace? { current.web }
    package var guide: DevTunnel? { current.guide }
    package private(set) var storageError: String?
    package var items: [Profile] { profiles.items }
    package var active: Profile { profiles.active }
    package var ticket: Ticket { Ticket(id: active.id, epoch: space.epoch, visit: visit) }

    package init(defaults: UserDefaults?, archiveRoot: URL? = nil, transport: URLProtocol.Type? = nil,
                 logins: NativeLogins? = nil,
                 isActive: @escaping @MainActor () -> Bool = { true }) {
        self.defaults = defaults
        self.archiveRoot = archiveRoot
        self.transport = transport
        self.isActive = isActive
        self.logins = logins
        let loaded: Profiles
        do {
            loaded = try defaults.map(Profiles.load) ?? Profiles()
        } catch {
            loaded = Profiles()
            storageError = error.localizedDescription
        }
        profiles = loaded
        current = ProfileRuntime(sample: loaded.active.address == nil)
    }

    package func restore() async {
        guard let logins, storageError == nil else { return }
        logins.retryStorage()
        for item in items where item.id != active.id && logins.hasLogin(item.id) {
            let runtime = parked[item.id] ?? ProfileRuntime(sample: false)
            if parked[item.id] == nil {
                runtime.space.setProfileVisible(false)
                runtime.space.inspector = .none
                parked[item.id] = runtime
            }
            guard runtime.restoring == nil, runtime.space.address == nil else { continue }
            Task { [weak self] in await self?.restore(item, runtime: runtime, logins: logins) }
        }
        await restore(active, runtime: current, logins: logins)
    }

    /// A launch restores only an idle space. An explicit Connect also resumes a space paused for this hub; while
    /// it is still "Reconnecting", the loop retries there only when nothing in it can be lost.
    private func restore(_ item: Profile, runtime: ProfileRuntime, logins: NativeLogins, explicit: Bool = false) async {
        let space = runtime.space
        let epoch = space.epoch
        let idle = space.handoffOrigin == nil && space.lastRefresh == nil
        let paused = space.handoffOrigin != nil && space.handoffOrigin == item.origin &&
            (explicit || (runtime.reconnecting && !space.hasDrafts && !space.hasUnresolvedWork))
        guard items.contains(item), runtime.web == nil, runtime.guide == nil, !space.isSample,
              (item.id == active.id ? current : parked[item.id]) === runtime,
              space.address == nil, idle || paused, logins.hasLogin(item.id), runtime.restoring == nil else { return }
        // A fresh identity per restore: a second Connect in the same epoch can't take this one's answer.
        let token = UUID()
        func ownsRuntime() -> Bool {
            (item.id == active.id ? current : parked[item.id]) === runtime && space.epoch == epoch &&
                runtime.restoring == token
        }
        runtime.restoring = token
        runtime.reconnecting = true
        defer { if runtime.restoring == token { runtime.restoring = nil } }
        do {
            let client = try await logins.restore(item, policy: .desktop, transport: transport, cached: cachedTunnel)
            guard ownsRuntime(), !Task.isCancelled else { client?.close(); return }
            runtime.reconnecting = false
            runtime.restoreError = nil
            if let client {
                let archive = archiveRoot.map { DraftArchive(profile: item.id, origin: client.address, root: $0) }
                space.beginConnection(client: client, archive: archive, profile: item.id)
                runtime.startSync(isActive: isActive, liveEvents: transport == nil)
            }
        } catch {
            guard ownsRuntime() else { return }
            runtime.reconnecting = logins.hasLogin(item.id)
            if error as? HubError == .gatewayChanged { runtime.restoreError = error.localizedDescription }
            else {
                runtime.restoreError = runtime.reconnecting ? "Reconnecting. Check your network and unlock this Mac." :
                    "Sign in again: the saved sign-in was refused. Choose Connect."
            }
        }
    }

    package func enableAlerts(_ authorize: () async throws -> Bool) async throws -> Bool {
        guard storageError == nil else { throw ProfileError.unavailable }
        let owner = active.id, shown = visit
        // A reconnect changes the epoch, not the profile the person enabled alerts for.
        guard try await authorize(), owner == active.id, shown == visit, !Task.isCancelled else { return false }
        var profile = active
        profile.alerts = true
        return try apply(.save(profile), from: ticket)
    }

    /// The confirmation may run a modal event loop. Check the owner and write state again afterwards.
    @discardableResult
    package func apply(_ action: Action, from source: Ticket, discardingEdits: Bool = false,
                       confirm: (String) -> Bool = { _ in false },
                       approveLAN: (String, PrivateLAN) -> Bool = { _, _ in false }) throws -> Bool {
        guard source == ticket else { throw ProfileError.stale }
        let original = profiles
        var next = original
        var connect: Profile.Mode?
        // Connect, or Save and Connect: a saved login that can be read now reopens instead of a new sign-in.
        // Sign In for Native always signs in; a Mac tunnel's page tries the saved CLI login itself.
        var resumes = false
        var reset = true
        var remove = false
        var persist = true
        switch action {
        case .pick(let id):
            if id == active.id { return false }
            try next.pick(id)
        case .add(let name):
            try next.add(name)
        case .install(let offers):
            guard !offers.isEmpty else { throw ProfileError.invalidName }
            var first: UUID?
            for offer in offers {
                try next.add(offer.name)
                var item = next.active
                if first == nil { first = item.id }
                item.mode = offer.mode
                try item.setAddress(offer.url.absoluteString)
                try next.update(item)
            }
            if let first { try next.pick(first) }
        case .remove:
            try next.removeActive()
            remove = true
        case .save(let profile, let start):
            try next.update(profile)
            reset = start || active.address != profile.address || active.mode != profile.mode ||
                active.tunnelProvider != profile.tunnelProvider
            if start { connect = profile.mode }
            resumes = start
        case .connect:
            persist = false
            connect = active.mode
            resumes = true
        case .signIn:
            persist = false
            connect = .signedIn
        case .openWeb:
            persist = false
            connect = .web
        case .disconnect, .sample:
            persist = false
        }
        if persist && storageError != nil { throw ProfileError.unavailable }
        if connect != nil && next.active.address == nil { throw ProfileError.missingOrigin }
        if let connect, next.active.lan != nil && connect != .native { throw ProfileError.privateOnly }
        if let connect, let origin = next.active.origin {
            let alreadyConnected: Bool
            if origin.browserOnly {
                guard let tunnel = origin.tunnel else { throw HubError.unsupportedTunnel }
                alreadyConnected = guide == tunnel || (space.tunnelConnected && space.origin == origin && space.ready)
            } else {
                switch connect {
                case .web: alreadyConnected = web?.origin == origin && web?.isLogin == false
                case .signedIn:
                    alreadyConnected = (web?.origin == origin && web?.isLogin == true) ||
                        (space.origin == origin && space.signedIn && space.ready)
                case .native: alreadyConnected = space.origin == origin && !space.signedIn && space.ready
                }
            }
            if alreadyConnected && active.mode == next.active.mode && active.tunnelProvider == next.active.tunnelProvider {
                reset = false
            }
        }
        let switching = next.active.id != active.id
        if switching { reset = remove }
        if reset && space.busy { throw ProfileError.busy }
        let resumesSaved = resumes && !switching && next.active.origin != nil && next.active.origin?.tunnel == nil &&
            logins?.usable(next.active.id) == true
        let restoresSide = connect == .native && (next.active.lan.map {
            space.canRestoreSideQuestions(at: $0.url, profile: next.active.id)
        } == true || (resumesSaved && next.active.origin.map {
            space.canRestoreSideQuestions(at: $0.url, profile: next.active.id)
        } == true))
        let losesWork = restoresSide ? space.hasUnresolvedSessionWork : space.hasUnresolvedWork
        let losesState = reset && (web != nil || space.signedIn || losesWork || discardingEdits)
        if remove || losesState || (switching && discardingEdits) {
            let question = remove ? "Remove “\(active.name)”, its settings and all saved drafts?" :
                switching ? "Discard unsaved edits for “\(active.name)”?" : "Leave the current workspace for “\(active.name)”?"
            guard confirm(question) else { return false }
            guard source == ticket, original == profiles else { throw ProfileError.stale }
            if reset && space.busy { throw ProfileError.busy }
        }
        var lanClient: Hub?
        if connect == .native, let lan = next.active.lan {
            guard let approval = lan.approval(for: next.active.name, confirm: approveLAN) else { return false }
            guard source == ticket, original == profiles else { throw ProfileError.stale }
            guard !space.busy else { throw ProfileError.busy }
            lanClient = Hub(approved: approval)
        }
        var disconnecting = false
        if case .disconnect = action { disconnecting = true }
        // Only the user removes a saved login. If that fails, keep the profile so Disconnect can retry.
        if remove || disconnecting || (active.id == next.active.id && (active.address != next.active.address ||
            active.mode != next.active.mode || active.tunnelProvider != next.active.tunnelProvider)),
           logins?.forget(active.id) == false, remove || !disconnecting { return false }
        if remove, let archiveRoot { try space.forgetDrafts(profile: active.id, root: archiveRoot) }
        if persist, let defaults { try next.save(to: defaults) }
        if switching {
            if remove {
                current.stop()
                space.disconnect()
            } else {
                space.setProfileVisible(false)
                if let web, web.isLogin {
                    web.close()
                    current.web = nil
                } else {
                    web?.suspendMedia()
                }
                parked[active.id] = current
            }
            current = parked.removeValue(forKey: next.active.id) ?? ProfileRuntime(sample: false)
            space.setProfileVisible(true)
            profiles = next
            visit = UUID()
            return true
        }
        let key = space.handoffOrigin == next.active.origin ? space.handoffKey : nil
        if persist { profiles = next }
        guard reset else { return true }
        current.stop()
        if case .sample = action {
            space.useSample()
        } else if let lanClient {
            startNative(lanClient)
            current.watchNetwork()
        } else if resumesSaved, let logins, logins.usable(active.id) {
            // Switching accounts is Disconnect first, as for the CLI. A space paused for this hub stays, so its
            // side questions and drafts carry into the restored connection.
            if space.address != nil || space.handoffOrigin != active.origin { space.disconnect() }
            let item = active, runtime = current
            Task { [weak self] in await self?.restore(item, runtime: runtime, logins: logins, explicit: true) }
        } else if connect != nil, let tunnel = active.origin?.tunnel {
            space.disconnect()
            current.guide = tunnel
        } else if let connect, let origin = active.origin {
            switch connect {
            case .native:
                startNative(Hub(origin, transport: transport), interactive: true)
            case .web, .signedIn:
                space.disconnect()
                let page = WebWorkspace(origin: origin, key: key, login: connect == .signedIn)
                current.web = page
                page.start()
            }
        } else {
            space.disconnect()
        }
        return true
    }

    private func startNative(_ client: Hub, interactive: Bool = false) {
        logins?.remember(client, profile: active)
        let store = archiveRoot.map { DraftArchive(profile: active.id, origin: client.address, root: $0) }
        space.beginConnection(client: client, archive: store, profile: active.id)
        let owner = ticket
        if interactive, let managedBrowser {
            client.enableLogin(current: { [weak self] in
                self?.ticket == owner && self?.space.origin == self?.active.origin
            }, open: managedBrowser)
        }
        // The WebSocket uses a separate session that cannot honor a custom HTTP transport.
        current.startSync(isActive: isActive, liveEvents: transport == nil)
    }

    package func endLANTrust() {
        current.endLANTrust()
        for runtime in parked.values { runtime.endLANTrust() }
    }

    package func flushDrafts() {
        space.flushDrafts()
        for runtime in parked.values { runtime.space.flushDrafts() }
    }

    package func finishSignIn(_ page: WebWorkspace, from source: Ticket) throws {
        guard source == ticket, page === web, !page.origin.browserOnly, page.origin == active.origin, page.canContinue,
              !space.busy else { throw ProfileError.stale }
        try page.seal()
        let client = Hub(signedIn: page)
        page.invalidated = { [weak space, weak client] in
            if let client { space?.invalidateSignIn(for: client) }
        }
        current.web = nil
        startNative(client)
    }

    package func finishTunnel(_ grant: TunnelGrant, from source: Ticket) throws {
        guard source == ticket, let guide, guide == grant.tunnel, guide.origin == active.origin,
              !space.busy, web == nil else { throw ProfileError.stale }
        current.guide = nil
        startNative(Hub(grant: grant, transport: transport))
    }
}

@MainActor @Observable
private final class ProfileRuntime {
    let space: Workspace
    var reconnecting = false
    var restoreError: String?
    var restoring: UUID?
    var web: WebWorkspace?
    var guide: DevTunnel?
    @ObservationIgnored private var poll: Task<Void, Never>?
    @ObservationIgnored private var events: Task<Void, Never>?
    @ObservationIgnored private var pathMonitor: NWPathMonitor?
    @ObservationIgnored private var receivedPath = false

    init(sample: Bool) { space = Workspace(sample: sample) }

    isolated deinit {
        stop()
        if space.address != nil { space.disconnect() }
    }

    func startSync(isActive: @escaping @MainActor () -> Bool, liveEvents: Bool) {
        poll = Task { [space] in
            guard !Task.isCancelled else { return }
            await space.refresh()
            guard !Task.isCancelled else { return }
            await space.poll(isActive: isActive)
        }
        guard liveEvents else { return }
        events = Task { [space] in
            guard !Task.isCancelled else { return }
            await space.followEvents()
        }
    }

    func watchNetwork() {
        let monitor = NWPathMonitor()
        pathMonitor = monitor
        monitor.pathUpdateHandler = { [weak self, weak monitor] path in
            Task { @MainActor in
                guard let self, let monitor, self.pathMonitor === monitor else { return }
                // The initial satisfied path establishes the baseline. A new route needs fresh consent.
                if self.receivedPath || path.status != .satisfied { self.endLANTrust() }
                else { self.receivedPath = true }
            }
        }
        monitor.start(queue: .main)
    }

    func stop() {
        reconnecting = false
        restoreError = nil
        restoring = nil
        poll?.cancel()
        events?.cancel()
        poll = nil
        events = nil
        web?.close()
        web = nil
        guide = nil
        pathMonitor?.cancel()
        pathMonitor = nil
        receivedPath = false
    }

    func endLANTrust() {
        guard pathMonitor != nil else { return }
        stop()
        space.endLANTrust()
    }
}
