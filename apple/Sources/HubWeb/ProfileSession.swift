import AgenticKit
import Foundation
import Network
import Observation

/// Owns the one live connection. A profile is configuration, never a cached workspace.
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
    }

    private let defaults: UserDefaults?
    private let archiveRoot: URL?
    private let transport: URLProtocol.Type?
    private let logins: NativeLogins?
    package var cachedTunnel: NativeLogins.CachedTunnel?
    package private(set) var reconnecting = false
    package private(set) var restoreError: String?
    package var loginWarning: String? { logins?.warning }
    private var restoring: Ticket?
    package var managedBrowser: ManagedBrowser?
    private var profiles: Profiles
    @ObservationIgnored private var pathMonitor: NWPathMonitor?
    @ObservationIgnored private var receivedPath = false
    package let space: Workspace
    package private(set) var web: WebWorkspace?
    package private(set) var guide: DevTunnel?
    package private(set) var storageError: String?
    package var items: [Profile] { profiles.items }
    package var active: Profile { profiles.active }
    package var ticket: Ticket { Ticket(id: active.id, epoch: space.epoch) }

    package init(defaults: UserDefaults?, archiveRoot: URL? = nil, transport: URLProtocol.Type? = nil,
                 logins: NativeLogins? = nil) {
        self.defaults = defaults
        self.archiveRoot = archiveRoot
        self.transport = transport
        self.logins = logins
        let loaded: Profiles
        do {
            loaded = try defaults.map(Profiles.load) ?? Profiles()
        } catch {
            loaded = Profiles()
            storageError = error.localizedDescription
        }
        profiles = loaded
        space = Workspace(sample: loaded.active.address == nil)
    }

    package func restore() async {
        guard let logins, storageError == nil else { return }
        logins.retryStorage()
        guard web == nil, guide == nil, !space.isSample, space.address == nil, space.handoffOrigin == nil,
              space.lastRefresh == nil, logins.hasLogin(active.id), restoring != ticket else { return }
        let owner = ticket
        restoring = owner
        reconnecting = true
        defer { if restoring == owner { restoring = nil } }
        do {
            let client = try await logins.restore(active, policy: .desktop, transport: transport, cached: cachedTunnel)
            guard ticket == owner, !Task.isCancelled else { client?.close(); return }
            reconnecting = false
            restoreError = nil
            if let client { startNative(client) }
        } catch {
            guard ticket == owner else { return }
            reconnecting = logins.hasLogin(active.id)
            if error as? HubError == .gatewayChanged { restoreError = error.localizedDescription }
            else {
                restoreError = reconnecting ? "Reconnecting. Check your network and unlock this Mac." :
                    "Native sign-in is no longer available. Check your account and choose Connect."
            }
        }
    }

    package func enableAlerts(_ authorize: () async throws -> Bool) async throws -> Bool {
        guard storageError == nil else { throw ProfileError.unavailable }
        let owner = ticket
        guard try await authorize(), owner == ticket, !Task.isCancelled else { return false }
        var profile = active
        profile.alerts = true
        return try apply(.save(profile), from: owner)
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
        case .connect:
            persist = false
            connect = active.mode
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
                alreadyConnected = active.tunnelProvider == next.active.tunnelProvider &&
                    (guide == tunnel || (space.tunnelConnected && space.origin == origin && space.ready))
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
        if reset && space.busy { throw ProfileError.busy }
        let restoresSide = connect == .native && next.active.lan.map {
            space.canRestoreSideQuestions(at: $0.url, profile: next.active.id)
        } == true
        let losesWork = restoresSide ? space.hasUnresolvedSessionWork : space.hasUnresolvedWork
        let losesState = reset && (web != nil || space.signedIn || losesWork || discardingEdits)
        if remove || losesState {
            let question = remove ? "Remove “\(active.name)”, its settings and all saved drafts?" : "Leave the current workspace for “\(active.name)”?"
            guard confirm(question) else { return false }
            guard source == ticket, original == profiles else { throw ProfileError.stale }
            guard !space.busy else { throw ProfileError.busy }
        }
        var lanClient: Hub?
        if connect == .native, let lan = next.active.lan {
            guard let approval = lan.approval(for: next.active.name, confirm: approveLAN) else { return false }
            guard source == ticket, original == profiles else { throw ProfileError.stale }
            guard !space.busy else { throw ProfileError.busy }
            lanClient = Hub(approved: approval)
        }
        if remove, let archiveRoot { try space.forgetDrafts(profile: active.id, root: archiveRoot) }
        if persist, let defaults { try next.save(to: defaults) }
        if remove || (active.id == next.active.id && (active.address != next.active.address ||
            active.mode != next.active.mode || active.tunnelProvider != next.active.tunnelProvider)) {
            logins?.forget(active.id)
        }
        if reset {
            reconnecting = false
            restoreError = nil
            restoring = nil
            if case .disconnect = action { logins?.forget(active.id) }
        }
        let key = active.id == next.active.id && space.handoffOrigin == next.active.origin ? space.handoffKey : nil
        if persist { profiles = next }
        guard reset else { return true }
        stopPathMonitor()
        web?.close()
        web = nil
        guide = nil
        if case .sample = action {
            space.useSample()
        } else if let lanClient {
            startNative(lanClient)
            watchNetwork()
        } else if connect != nil, let tunnel = active.origin?.tunnel {
            space.disconnect()
            guide = tunnel
        } else if let connect, let origin = active.origin {
            switch connect {
            case .native:
                startNative(Hub(origin, transport: transport), interactive: true)
            case .web, .signedIn:
                space.disconnect()
                let page = WebWorkspace(origin: origin, key: key, login: connect == .signedIn)
                web = page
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
        Task {
            guard self.ticket == owner, self.space.address == client.address else { return }
            await self.space.refresh()
        }
    }

    private func watchNetwork() {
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

    private func stopPathMonitor() {
        pathMonitor?.cancel()
        pathMonitor = nil
        receivedPath = false
    }

    package func endLANTrust() {
        stopPathMonitor()
        space.endLANTrust()
    }

    package func finishSignIn(_ page: WebWorkspace, from source: Ticket) throws {
        guard source == ticket, page === web, !page.origin.browserOnly, page.origin == active.origin, page.canContinue,
              !space.busy else { throw ProfileError.stale }
        try page.seal()
        let client = Hub(signedIn: page)
        page.invalidated = { [weak space, weak client] in
            if let client { space?.invalidateSignIn(for: client) }
        }
        web = nil
        startNative(client)
    }

    package func finishTunnel(_ grant: TunnelGrant, from source: Ticket) throws {
        guard source == ticket, let guide, guide == grant.tunnel, guide.origin == active.origin,
              !space.busy, web == nil else { throw ProfileError.stale }
        self.guide = nil
        startNative(Hub(grant: grant, transport: transport))
    }
}
