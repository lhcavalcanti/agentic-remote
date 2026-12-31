import Foundation
import Observation
import OSLog

package enum Filter: String, CaseIterable {
    case all = "All", needs = "Needs you", working = "Working", unread = "Unread"
}

package struct InspectorScope: OptionSet, Sendable, Hashable {
    package let rawValue: Int
    package init(rawValue: Int) { self.rawValue = rawValue }
    package static let none: Self = []
    package static let oracle = Self(rawValue: 1)
    package static let knowledge = Self(rawValue: 2)
    package static let background = Self(rawValue: 4)
    package static let taskSummary = Self(rawValue: 8)
    package static let all: Self = [.oracle, .knowledge, .background]
}

/// The editor and each async response retain the identity they started with.
package struct Target: Hashable {
    let epoch: UUID
    package let key: Key?
    let generation: String?
}

@MainActor package protocol HandoffClock {
    var now: ContinuousClock.Instant { get }
    func sleep(until deadline: ContinuousClock.Instant, tolerance: Duration?) async throws
}

extension ContinuousClock: HandoffClock {}

@Observable @MainActor
package final class Workspace {
    package internal(set) var data = Snapshot()
    package private(set) var isSample = false
    private(set) var phoneSample = false
    package private(set) var selection: Target? {
        didSet { if selection != oldValue { visits &+= 1 } }
    }
    /// Counts selection changes, so work started in one visit can tell a later visit of the same session apart.
    package private(set) var visits = 0
    package internal(set) var detail: Session?
    package private(set) var oracle: Oracle?
    package internal(set) var oracleFiles = [OracleFile]()
    package private(set) var knowledge: Knowledge?
    package private(set) var background: Background?
    package private(set) var error: String?
    package private(set) var deliveryCheckRequired = false
    package var hasOutstandingDelivery: Bool {
        busy || !uncertain.isEmpty || creationBlocked || actionUncertain
    }
    package private(set) var detailError: String?
    package private(set) var knowledgeError: String?
    package private(set) var backgroundError: String?
    package private(set) var oracleError: String?
    package private(set) var createError: String?
    package private(set) var actionError: String?
    package private(set) var acting = false
    package private(set) var actionUncertain = false
    package static let organizationConflictMessage = "Organization changed elsewhere. Review the latest list before editing."
    package private(set) var organizationError: String?
    package private(set) var organizationNeedsReview = false
    package private(set) var reviewingOrganization = false
    @ObservationIgnored private var organizing = false
    package var inspector: InspectorScope = .all
    package private(set) var lastRefresh: Date?
    package private(set) var refreshing = false
    package private(set) var creating = false
    package private(set) var creationBlocked = false
    package private(set) var epoch = UUID()
    package private(set) var voice: VoiceDraft?
    package let conversation = OracleConversation()
    private var challengedOrigin: Origin?
    private var challengedKey: Key?
    @ObservationIgnored private weak var pausedPhoneLease: LoginLease?
    private var connectionProfile: UUID?
    private var pausedDesktopAddress: URL?
    private var hub: Hub?
    package private(set) var eventsLive = false
    @ObservationIgnored private var eventRun = UUID()
    @ObservationIgnored private var resumeFocus: (UUID, URL, Key, String?)?
    @ObservationIgnored package private(set) var awaitingFocus = false
    private var reading = UUID()
    @ObservationIgnored private(set) var selectionVisit = UUID()
    @ObservationIgnored private(set) var readingVisit: UUID? = UUID()
    private struct AcceptedTurn {
        let revision: Int?
        let foregroundTurnId: String?
        let deadline: ContinuousClock.Instant
        let expiry: Task<Void, Never>
    }
    private let handoffClock: any HandoffClock
    private var acceptedTurn: AcceptedTurn?
    private var oracleReading = UUID()
    private var explicitlyOpened: Target?
    private var pendingOpen = false
    private var activeOpens = 0
    private var clearingUnread = false
    private var readUntil: ContinuousClock.Instant?
    @ObservationIgnored private var tasksUpdated: ContinuousClock.Instant?
    package var oracleVisible = false
    package var chatCovered = false {
        didSet { if chatCovered != oldValue { updateReadingIntent() } }
    }
    package var readerVisible = false {
        didSet { if readerVisible != oldValue { updateReadingIntent() } }
    }
    private func updateReadingIntent() {
        readUntil = readerVisible && !chatCovered && explicitlyOpened != nil ? .now + .seconds(15) : nil
    }

    func resetReading() {
        selectionVisit = UUID()
        resetReadingIntent()
    }

    private func resetReadingIntent() {
        if readingVisit != nil { readingVisit = UUID() }
        explicitlyOpened = nil
        pendingOpen = false
        activeOpens = 0
        clearingUnread = false
        readUntil = nil
    }

    #if os(macOS)
    package func setProfileVisible(_ visible: Bool) {
        readingVisit = visible ? UUID() : nil
        guard !visible else { return }
        // Parking revokes read intent, not the selected session's resources or send handoff.
        resetReadingIntent()
        readerVisible = false
        oracleVisible = false
        chatCovered = true
        conversation.reset()
        voice?.interrupt()
        cancelVoice()
        flushDrafts()
    }
    #endif
    func invalidateTasks() {
        tasksUpdated = nil
    }
    package var recordingRead: Bool { activeOpens > 0 || clearingUnread }
    var sideThreads = [Target: SideThread]()
    private var drafts = [Target: String]()
    private var deliveries = [Target: UUID]()
    private var launchedDraft: (editor: Target, session: Target)?
    @ObservationIgnored private var archive: DraftArchive?
    @ObservationIgnored private var draftSave: Task<Void, Never>?
    @ObservationIgnored private var draftDirty = false
    package private(set) var draftWarning: String?
    package private(set) var archiveLocked = false
    private var pending = Set<Target>()
    private var failures = [Target: String]()
    private var uncertain = Set<Target>()
    private var refreshAgain = false
    @ObservationIgnored private var waiting = [CheckedContinuation<Void, Never>]()
    @ObservationIgnored private var expiryWatch: Task<Void, Never>?

    package init(sample: Bool = true, handoffClock: any HandoffClock = ContinuousClock()) {
        self.handoffClock = handoffClock
        #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
        if sample { useSample() }
        #endif
    }

    package var origin: Origin? { hub?.origin }
    package var address: URL? { hub?.address }
    package var signedIn: Bool { hub?.signedIn == true }
    package var tunnelConnected: Bool { hub?.authenticatedTunnel == true }
    package var resuming: Bool { hub?.restoring == true && lastRefresh == nil }
    package var oracleTarget: Target { Target(epoch: epoch, key: nil, generation: nil) }
    package var ready: Bool { isSample || (lastRefresh != nil && error == nil && hub?.fresh == true) }
    package var needs: [Session] { data.sessions.filter(\.needsYou) }
    package var systemCount: Int { isSample || !ready ? 0 : needs.count }
    package var busy: Bool { acting || creating || !pending.isEmpty }
    package var hasDrafts: Bool { !oracleFiles.isEmpty || drafts.values.contains { !$0.isEmpty } }
    package var hasUnfinishedSideQuestions: Bool {
        sideThreads.values.contains { !$0.draft.isEmpty || $0.pending }
    }
    package var hasUnresolvedWork: Bool {
        hasUnfinishedSideQuestions || hasUnresolvedSessionWork
    }
    package var hasUnresolvedSessionWork: Bool {
        !oracleFiles.isEmpty || voice != nil || creationBlocked || actionUncertain || draftWarning != nil ||
            drafts.contains { !$0.value.isEmpty && reachable($0.key) } ||
            failures.keys.contains(where: { reachable($0) }) || uncertain.contains(where: { reachable($0) })
    }
    private func reachable(_ target: Target) -> Bool {
        guard let key = target.key else { return target == oracleTarget }
        return target.epoch == epoch && target.generation == data.generation(key.computer) &&
            (key.session.isEmpty ? data.current(key.computer) : data.session(key) != nil)
    }

    package var recoveredDrafts: [Target] {
        guard ready, !isSample else { return [] }
        return drafts.compactMap { target, text in !text.isEmpty && !reachable(target) ? target : nil }
    }
    package func discardRecovered(_ target: Target) {
        guard !busy, recoveredDrafts.contains(target) else { return }
        drafts[target] = nil
        uncertain.remove(target)
        deliveries[target] = nil
        failures[target] = nil
        changedDraft(immediate: true)
    }

    func notificationSettings() async -> PushSettings? {
        guard let hub, ready else { return nil }
        do { return try await hub.request("push/settings") }
        catch {
            if self.hub === hub, !reportAccess(error) { Logger().notice("Notification scope unavailable; alert suppressed.") }
            return nil
        }
    }
    package var choices: [Computer] { data.computers.filter { data.current($0.id) && !$0.options.isEmpty } }
    package var handoffOrigin: Origin? { origin ?? challengedOrigin }
    package var handoffKey: Key? { selection?.key ?? challengedKey }
    package var webURL: URL? { handoffOrigin?.link(handoffKey) }

    package func filtered(_ filter: Filter, _ search: String) -> [Session] {
        let query = search.trimmingCharacters(in: .whitespacesAndNewlines)
        let rows = data.sessions.filter { row in
            if !row.needsYou && data.order.showHidden != true && data.order.hidden?.contains(row.key.orderID) == true { return false }
            guard query.isEmpty || [row.title, row.cwd, row.computerName, row.engine].contains(where: {
                $0.localizedCaseInsensitiveContains(query)
            }) else { return false }
            switch filter {
            case .all: return true
            case .needs: return row.needsYou
            case .working: return row.status == "running"
            case .unread: return data.unread.contains(row.key.orderID)
            }
        }
        switch data.settings?.values.sessionSort {
        case "name": return rows.sorted { $0.title.localizedStandardCompare($1.title) == .orderedAscending }
        case "recent": return rows.sorted { $0.updatedAt > $1.updatedAt }
        case "attention":
            func rank(_ row: Session) -> Int { row.needsYou ? 0 : row.status == "running" ? 1 : 2 }
            return rows.sorted { rank($0) == rank($1) ? $0.updatedAt > $1.updatedAt : rank($0) < rank($1) }
        default: return rows
        }
    }

    package func disconnect() {
        awaitingFocus = false
        pausedPhoneLease = nil
        discardSideThreads()
        voice?.interrupt()
        conversation.reset()
        eventRun = UUID()
        eventsLive = false
        if let archive, let address, let selection, let key = selection.key {
            resumeFocus = (archive.profile, address, key, selection.generation)
        }
        flushDrafts()
        archive = nil
        archiveLocked = false
        draftDirty = false
        deliveries = [:]
        draftWarning = nil
        cancelVoice()
        expiryWatch?.cancel()
        expiryWatch = nil
        hub?.close()
        hub = nil
        isSample = false
        phoneSample = false
        epoch = UUID()
        data = Snapshot()
        selection = nil
        clearDetail()
        oracle = nil
        lastRefresh = nil
        challengedOrigin = nil
        challengedKey = nil
        connectionProfile = nil
        pausedDesktopAddress = nil
        drafts = [:]
        launchedDraft = nil
        oracleFiles = []
        pending = []
        failures = [:]
        uncertain = []
        error = nil
        deliveryCheckRequired = false
        oracleError = nil
        acting = false
        organizing = false
        organizationError = nil
        organizationNeedsReview = false
        reviewingOrganization = false
        acknowledgeAction()
        createError = nil
        endRefresh()
        refreshAgain = false
        creating = false
        creationBlocked = false
    }

    #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
    package func useSample(phone: Bool = false) {
        disconnect()
        isSample = true
        phoneSample = phone
        data = Sample.workspace(phone: phone)
        oracle = phone ? Sample.phoneOracle : Sample.oracle
        if let first = data.sessions.first { select(first.key) }
    }
    #endif

    #if DEBUG && targetEnvironment(simulator)
    package func sampleBurst(oracleMode: Bool) async {
        guard phoneSample, hub == nil, oracleMode || selection != nil else { return }
        let owner = selection
        let stamp = epoch
        let initial = String(repeating: "Offline trail notes from the north ridge. ", count: 260)
        let ending = "\n\n## Trail summary\n\n```mermaid\nflowchart LR\nStart --> Ridge\n```"
        var text = initial
        for tick in 0...180 {
            guard !Task.isCancelled, epoch == stamp, selection == owner, phoneSample else { return }
            let done = tick == 180
            if tick == 60 { text = initial.replacingOccurrences(of: "north", with: "south") }
            if tick % 20 == 0 { text += "\n\n" }
            text += done ? ending : "Live trail update \(tick). "
            let message = Message(id: "sample-stream", role: "assistant", content: text,
                                  createdAt: Date.now.ISO8601Format(), streaming: !done)
            if oracleMode {
                oracle?.streaming = done ? nil : .init(messageId: message.id, content: text)
                if done { oracle?.messages.append(message) }
            } else {
                if detail?.messages.last?.id == message.id { detail?.messages.removeLast() }
                detail?.messages.append(message)
            }
            if !done {
                do { try await Task.sleep(for: .milliseconds(50)) } catch { return }
            }
        }
    }
    #endif

    package func connect(_ origin: Origin) async {
        beginConnection(origin)
        await refresh()
    }

    package func beginConnection(_ origin: Origin) {
        beginConnection(client: Hub(origin))
    }

    package func canRestoreSideQuestions(at address: URL, profile: UUID) -> Bool {
        hub == nil && pausedDesktopAddress == address && connectionProfile == profile
    }

    package func beginConnection(client: Hub, archive: DraftArchive? = nil, profile: UUID? = nil,
                                 restoreFocus: Bool = true) {
        let identity = archive?.profile ?? profile
        // Resume only a paused phone connection to the exact same origin. Its draft
        // targets and delivery checks still belong to the current workspace epoch.
        if client.policy == .phone, hub == nil, let origin = client.origin,
           challengedOrigin == origin, connectionProfile == identity {
            challengedOrigin = nil
            challengedKey = nil
            hub = client
            return
        }
        // A newly approved desktop connection gets a fresh epoch. Carry only
        // paused threads for this profile and address, never the old client.
        let renewing = client.policy == .desktop && !client.signedIn && !client.authenticatedTunnel &&
            identity.map { canRestoreSideQuestions(at: client.address, profile: $0) } == true
        let paused = renewing ? sideThreads : [:]
        disconnect()
        for (target, thread) in paused where !thread.pending {
            sideThreads[Target(epoch: epoch, key: target.key, generation: target.generation)] = thread
        }
        hub = client
        connectionProfile = identity
        awaitingFocus = restoreFocus && (client.restoring || client.reopeningFocus) && client.lease?.hasFocus == true
        self.archive = archive
        do {
            for entry in try archive?.load() ?? [] {
                let target = Target(epoch: epoch, key: entry.key, generation: entry.generation)
                drafts[target] = entry.text
                deliveries[target] = entry.delivery
                // Legacy archives used the delivery ID itself as the pending-write marker.
                if entry.unconfirmed ?? (entry.delivery != nil) {
                    uncertain.insert(target)
                    failures[target] = "Delivery was not confirmed. Check the hub before sending again."
                }
            }
        } catch {
            archiveLocked = true
            draftWarning = "Send is disabled: encrypted drafts are locked or unreadable. Copy any unsaved text before disconnecting. Reconnect to retry, or use Settings → App → Forget drafts."
        }
    }

    package func poll(isActive: () -> Bool) async {
        let connection = epoch
        while hub != nil && connection == epoch && !Task.isCancelled {
            do { try await Task.sleep(for: .seconds(isActive() ? 10 : 25)) }
            catch { return }
            if connection == epoch, !refreshing, !acting { await refresh(automatic: true) }
        }
    }

    package func eventRequest() async throws -> URLRequest {
        guard let hub, ready else { throw HubError.stale }
        let request = try await hub.eventRequest()
        guard hub === self.hub, !Task.isCancelled else { throw HubError.stale }
        return request
    }

    package func observeEvents(_ observe: (URLRequest) async throws -> Void) async throws {
        guard let client = hub else { throw HubError.stale }
        let retrying = client.awaitingEventRenewal
        let request = try await eventRequest()
        do { try await observe(request) }
        catch EventUpgradeError.unauthorized {
            guard hub === client, !Task.isCancelled,
                  let rejected = request.value(forHTTPHeaderField: "Authorization")
            else { throw EventUpgradeError.unauthorized }
            if retrying {
                // A delayed renewal gets the same single upgrade attempt as an immediate one.
                client.refuseEvents(for: request)
                throw EventUpgradeError.unauthorized
            }
            let renewed = try await client.eventRequest(replacing: rejected)
            guard hub === client, !Task.isCancelled else { throw HubError.stale }
            do { try await observe(renewed) }
            catch EventUpgradeError.unauthorized {
                client.refuseEvents(for: renewed)
                throw EventUpgradeError.unauthorized
            }
        }
    }

    package func followEvents() async {
        // URLProtocol can intercept HTTP, but not URLSession's WebSocket transport.
        guard let client = hub, !client.signedIn, client.transport == nil else { return }
        await followEvents { request in try await client.feed.observe(request, space: self) }
    }

    package func followEvents(_ observe: (URLRequest) async throws -> Void) async {
        guard let client = hub, !client.signedIn else { return }
        let run = UUID()
        eventRun = run
        var backoff = 2
        while eventRun == run, hub === client, !Task.isCancelled {
            if !ready {
                do { try await Task.sleep(for: .seconds(1)) } catch { return }
                continue
            }
            let started = ContinuousClock.now
            do {
                try await observeEvents { request in
                    guard eventRun == run, hub === client, !Task.isCancelled else { throw HubError.stale }
                    try await observe(request)
                }
            }
            catch {
                if !Task.isCancelled, hub === client {
                    if reportAccess(error) { return }
                    Logger().notice("Live updates unavailable. Continuing passive refreshes.")
                }
            }
            guard eventRun == run, hub === client else { return }
            eventsLive = false
            if Task.isCancelled { return }
            if started.duration(to: .now) > .seconds(45) { backoff = 2 }
            do { try await Task.sleep(for: .seconds(backoff)) } catch { return }
            backoff = min(30, backoff * 2)
        }
    }

    func reconcile(_ signal: HubSignal, from feed: EventFeed) async {
        guard let hub, hub.feed === feed, !Task.isCancelled else { return }
        if signal == .opened { eventsLive = true }
        if signal == .oracle, ready {
            if (readerVisible || oracleVisible) && inspector.contains(.oracle) { await loadOracle(hub) }
        } else if signal == .tasks, ready, let key = selection?.key {
            await reloadTasks(hub, key: key)
        } else if signal == .tail, let selected = activityTarget(oracle: false) {
            _ = await refreshActivity(selected)
        } else {
            await refresh(automatic: signal < .catalog, resync: signal == .opened)
        }
    }

    package func activityTarget(oracle manager: Bool) -> Target? {
        guard ready, !isSample else { return nil }
        if manager {
            guard readerVisible || oracleVisible, inspector.contains(.oracle), oracle?.available == true,
                  oracle?.status == "working" || oracle?.streaming != nil else { return nil }
            return oracleTarget
        }
        guard readerVisible, !chatCovered, let selection, let key = selection.key, detail?.key == key, detail?.status == "running",
              data.current(key.computer), detailError == nil else { return nil }
        return selection
    }

    package func followActivity(_ target: Target?) async {
        guard let target else { return }
        let cadence = target.key == nil ? 4 : 2
        var delay = cadence
        while activityTarget(oracle: target.key == nil) == target {
            do { try await Task.sleep(for: .seconds(delay)) } catch { return }
            if let lastRefresh, lastRefresh.timeIntervalSinceNow > -1 { continue }
            let changed = await refreshActivity(target)
            delay = changed ? cadence : min(8, delay * 2)
        }
    }

    // A tail read must never replace paged history or invalidate a pending inspector read.
    package func refreshActivity(_ target: Target) async -> Bool {
        let manager = target.key == nil
        guard let hub, !Task.isCancelled, !refreshing, !busy, activityTarget(oracle: manager) == target else { return false }
        let token = manager ? oracleReading : reading
        do {
            guard let key = target.key else {
                let next: Oracle = try await hub.request("manager")
                guard !Task.isCancelled, oracleReading == token, !refreshing, !busy,
                      activityTarget(oracle: true) == target else { return false }
                let changed = next.streaming?.content != oracle?.streaming?.content || next.messages.last?.id != oracle?.messages.last?.id
                oracle = next
                return changed
            }
            let next = try await hub.detail(key, tail: true)
            guard !Task.isCancelled, reading == token, !refreshing, !busy,
                  activityTarget(oracle: false) == target, let current = detail else { return false }
            if let latest = current.revision, let incoming = next.revision, incoming < latest { return false }
            if next.status != "running" {
                // Finish the authoritative refresh even when its result retires the SwiftUI activity task.
                await Task {
                    guard self.hub === hub, selection == target, !refreshing, !busy else { return }
                    await refresh(automatic: true)
                }.value
                return true
            }
            guard next.revision != current.revision || next.updatedAt != current.updatedAt ||
                  next.messages.last?.id != current.messages.last?.id ||
                  next.messages.last?.content != current.messages.last?.content else { return false }
            return applyWindow(next, tail: true)
        } catch {
            guard self.hub === hub, !reportAccess(error), !Task.isCancelled else { return false }
            Logger().notice("Active update unavailable; retaining the regular refresh interval.")
            return false
        }
    }

    private func watchExpiry(_ client: Hub) {
        expiryWatch?.cancel()
        guard let expiry = client.expiry else { return }
        expiryWatch = Task { [weak self, weak client] in
            do { try await Task.sleep(until: expiry, clock: .continuous) }
            catch { return }
            guard let self, let client, self.hub === client, !client.fresh, self.error == nil else { return }
            self.error = HubError.stale.localizedDescription
        }
    }

    package func invalidateSignIn(for client: Hub) {
        guard client === hub && signedIn else { return }
        _ = reportAccess(HubError.access)
    }

    package func endLANTrust() {
        guard let hub, hub.origin == nil else { return }
        pauseConnection("Private HTTP paused after sleep or a network change. Verify the network and connect again.")
    }

    private func reportAccess(_ failure: Error) -> Bool {
        guard let refusal = failure as? HubError, refusal.endsConnection else { return false }
        if hub?.policy == .phone {
            for target in pending where deliveries[target] != nil {
                uncertain.insert(target)
                failures[target] = HubError.uncertain.localizedDescription
            }
            if creating {
                creationBlocked = true
                createError = "Check the session list before starting another session."
            }
            if organizing {
                markOrganizationUncertain()
            } else if acting {
                actionUncertain = true
                actionError = "Check the hub before repeating your last response."
            }
            flushDrafts()
            pauseConnection(refusal.managedFailure ? refusal.localizedDescription :
                            origin?.tunnel == nil ? "This hub refused native access." :
                            "Your sign-in expired. Sign in again to get updates.")
            return true
        }
        if refusal.managedFailure {
            pauseConnection(refusal.localizedDescription)
            return true
        }
        if origin?.tunnel != nil {
            pauseConnection("Dev Tunnel access expired or was refused. Connect again to sign in.")
            return true
        }
        let endpoint = origin
        let target = selection?.key
        let unknown = hasOutstandingDelivery
        disconnect()
        deliveryCheckRequired = unknown
        challengedOrigin = endpoint
        challengedKey = target
        error = failure.localizedDescription + (unknown ? " Check delivery before repeating any outstanding requests." : "")
        return true
    }

    // Preserve the snapshot and unsent work for copying, but revoke every request.
    package func pauseConnection(_ reason: String, challenge: Bool = true) {
        // Closing the transport can race a POST. The pending flag disappears when
        // its task unwinds, but the warning must survive edits and reconnection.
        if hub?.policy == .desktop, !pending.isEmpty {
            for target in pending {
                uncertain.insert(target)
                failures[target] = HubError.uncertain.localizedDescription
            }
            changedDraft(immediate: true)
        }
        pausedDesktopAddress = hub?.policy == .desktop && !signedIn && !tunnelConnected ? address : nil
        if let profile = connectionProfile, let address = pausedDesktopAddress, let selection, let key = selection.key {
            resumeFocus = (profile, address, key, selection.generation)
        }
        if origin?.tunnel != nil { discardSideThreads() }
        else { pauseSideQuestions() }
        conversation.reset()
        eventsLive = false
        voice?.interrupt()
        cancelVoice()
        challengedOrigin = challenge ? origin : nil
        challengedKey = challenge ? selection?.key : nil
        // A retry can pause again before its first roster replaces the saved login.
        if hub?.policy == .phone, let lease = hub?.lease, lease.held { pausedPhoneLease = lease }
        endHandoff()
        hub?.close()
        hub = nil
        expiryWatch?.cancel()
        reading = UUID()
        resetReading()
        refreshAgain = false
        endRefresh()
        deliveryCheckRequired = hasOutstandingDelivery
        error = reason + (deliveryCheckRequired
                           ? " Check delivery before repeating outstanding requests." : "")
    }

    package func refresh(automatic: Bool = false, resync: Bool = false, checkingAccess: Bool = false) async {
        guard let hub else { return }
        if refreshing {
            refreshAgain = true
            await withCheckedContinuation { waiting.append($0) }
            return
        }
        refreshing = true
        var periodic = automatic
        repeat {
            refreshAgain = false
            do {
                var snapshot = try await hub.snapshot(automatic: periodic)
                guard self.hub === hub else { return }
                let old = selection
                let previous = old?.key.flatMap(data.session)
                let initial = lastRefresh == nil
                if !resync, let current = data.settings, snapshot.settings?.profileId == current.profileId,
                   (snapshot.settings?.revision ?? -1) < current.revision { snapshot.settings = current }
                if !resync, snapshot.order.revision < data.order.revision { snapshot.apply(data.order) }
                if !resync, snapshot.categoryRevision >= 0 && snapshot.categoryRevision < data.categoryRevision {
                    snapshot.categories = data.categories
                    snapshot.categoryRevision = data.categoryRevision
                    snapshot.collapsedShows = data.collapsedShows
                }
                data = snapshot
                lastRefresh = .now
                error = nil
                watchExpiry(hub)
                if hub.policy == .desktop {
                    reconcileSideThreads()
                    reconcileDrafts()
                }
                if let old, old == selection, !stillPresent(old) {
                    returnToList()
                } else if old == nil && (awaitingFocus || (initial && hub.policy == .desktop && !hub.restoring)) {
                    let eligible = filtered(.all, "").filter { data.current($0.computerId) && $0.launchStopping != true }
                    let prior = resumeFocus.flatMap { profile, address, key, pairing in
                        profile == connectionProfile && address == hub.address && pairing == data.generation(key.computer) ? key : nil
                    }
                    resumeFocus = nil
                    if hub.restoring || hub.reopeningFocus {
                        if let key = hub.lease?.selected(eligible, in: data) { select(key) }
                    } else if hub.policy == .desktop {
                        let first = eligible.first { $0.key == prior } ?? eligible.first { $0.key == snapshot.lastOpened } ??
                            eligible.max { $0.updatedAt < $1.updatedAt }
                        if let first { select(first.key) }
                    }
                }
                let latest = selection?.key.flatMap(data.session)
                if let latest { reconcileHandoff(latest) }
                if resync || (!eventsLive && (!periodic || previous?.status != latest?.status)) { invalidateTasks() }
                if readerVisible, !chatCovered, selection == explicitlyOpened, selection == old,
                   let previous, let latest, latest.endedTurn(after: previous.status) {
                    readUntil = .now + .seconds(15)
                }
                let reload = !periodic || initial || detail == nil || detailError != nil || latest?.status != "idle" ||
                    previous?.updatedAt != latest?.updatedAt || previous?.status != latest?.status ||
                    previous?.revision != latest?.revision || latest?.needsYou == true
                async let read: Void = refreshSelection(hub, reload: reload)
                if inspector.contains(.oracle) { await loadOracle(hub) }
                await read
                guard self.hub === hub else { return }
                if readerVisible, !chatCovered, let readUntil, readUntil > .now, let selection, selection == explicitlyOpened,
                   detailError == nil, detail?.key == selection.key { await recordReading(selection, opening: false) }
            } catch {
                guard self.hub === hub, !reportAccess(error) else { return }
                if checkingAccess && hub.policy == .phone && lastRefresh == nil {
                    // Returning from Safari permits one check, not a new polling loop.
                    pauseConnection(error.localizedDescription, challenge: false)
                    return
                }
                self.error = error.localizedDescription
                if (error as? HubError) == .changed {
                    // A mismatched roster cannot identify which pairing changed.
                    // Stop outstanding reads; reconcile drafts on the next coherent snapshot.
                    pauseSideQuestions()
                    selection = nil
                    data = Snapshot()
                    clearDetail()
                }
            }
            guard self.hub === hub else { return }
            periodic = false
        } while refreshAgain
        endRefresh()
    }

    private func endRefresh() {
        refreshing = false
        let requests = waiting
        waiting.removeAll()
        for request in requests { request.resume() }
    }

    package func stillPresent(_ target: Target) -> Bool {
        guard epoch == target.epoch else { return false }
        guard let key = target.key else { return true }
        return target.generation == data.generation(key.computer) && data.session(key) != nil
    }

    private func refreshSelection(_ client: Hub, reload: Bool) async {
        guard hub === client else { return }
        if reload { await loadSelection() }
        else { await reloadSessionPanel() }
    }

    private func loadOracle(_ client: Hub) async {
        let token = UUID()
        oracleReading = token
        do {
            let next = try await client.oracle()
            guard hub === client, token == oracleReading else { return }
            oracle = next
            oracleError = nil
        } catch {
            guard hub === client, !reportAccess(error), token == oracleReading else { return }
            oracle = nil
            oracleError = error.localizedDescription
        }
    }

    private func clearDetail() {
        resetReading()
        endHandoff()
        if voice?.target.key != nil { voice?.leave() }
        reading = UUID()
        detail = nil
        detailError = nil
        knowledge = nil
        knowledgeError = nil
        background = nil
        invalidateTasks()
        backgroundError = nil
    }

    package func returnToList() {
        awaitingFocus = false
        challengedKey = nil
        if let lease = hub?.lease, lease.held { lease.select(nil) }
        else { pausedPhoneLease?.select(nil) }
        selection = nil
        clearDetail()
    }

    private func recordReading(_ target: Target, opening: Bool) async {
        guard let visit = readingVisit, let hub, let key = target.key, selection == target, ready,
              opening || (!acting && !recordingRead) else { return }
        func current() -> Bool {
            self.hub === hub && visit == readingVisit && selection == target && stillPresent(target)
        }
        // A pending automatic clear already owns the unread PUT, not a later explicit open.
        let clear = !clearingUnread && data.unread.contains(key.orderID)
        guard opening || clear else { return }
        if opening {
            activeOpens += 1
            explicitlyOpened = target
        }
        if clear { clearingUnread = true }
        defer {
            if visit == readingVisit {
                if opening { activeOpens -= 1 }
                if clear { clearingUnread = false }
            }
        }
        // Consume a read intent once. A later mark can be deliberate on another device.
        readUntil = opening && readerVisible && !chatCovered && !clearingUnread ? .now + .seconds(15) : nil
        do {
            if clear {
                let order = try await hub.changeOrder(key, field: "unread", value: false, canDispatch: current)
                guard current() else { return }
                if order.revision >= data.order.revision { data.apply(order) }
            }
            if opening { try await hub.recordOpen(key, canDispatch: current) }
        } catch {
            guard self.hub === hub, !reportAccess(error), visit == readingVisit, selection == target else { return }
            if opening { actionError = "The hub couldn’t save the reading position. \(error.localizedDescription)" }
            else { Logger().notice("The hub did not acknowledge an automatic read.") }
        }
        guard opening, hub.policy == .desktop, current(), detail?.key == key else { return }
        do { try await hub.acknowledgeNotifications(target, canDispatch: current) }
        catch {
            guard self.hub === hub, !reportAccess(error), visit == readingVisit, selection == target else { return }
            actionError = "The hub couldn’t mark session notifications read. \(error.localizedDescription)"
        }
    }

    package func acknowledgeAction() {
        actionError = nil
        actionUncertain = false
    }

    private func markOrganizationUncertain() {
        organizationNeedsReview = true
        organizationError = "Organization change not confirmed. Review the latest organization before editing again."
    }

    package func reviewOrganization(epoch: UUID) async -> Bool {
        guard self.epoch == epoch, let hub, !busy, !reviewingOrganization else { return false }
        reviewingOrganization = true
        defer { if self.epoch == epoch { reviewingOrganization = false } }
        // Joining an older poll loses resync. Start a new authoritative read
        // after it drains: a restored hub can legitimately have lower revisions.
        while refreshing {
            await withCheckedContinuation { waiting.append($0) }
            guard self.hub === hub, !busy, !Task.isCancelled else { return false }
        }
        await refresh(resync: true)
        guard self.hub === hub, ready, !busy, !Task.isCancelled, data.categoryRevision >= 0 else { return false }
        organizationError = nil
        organizationNeedsReview = false
        return true
    }

    @discardableResult
    package func action<Value: Sendable>(_ owner: Target?, organization: Bool = false,
                                         operation: (Hub) async throws -> Value) async -> Value? {
        guard let hub, ready, !acting, !actionUncertain,
              !organization || (!organizationNeedsReview && !reviewingOrganization),
              owner == nil || owner == selection || owner == oracleTarget else { return nil }
        let start = epoch
        acting = true
        organizing = organization
        if organization { organizationError = nil } else { actionError = nil }
        defer { if start == epoch { acting = false; organizing = false } }
        do {
            let result = try await operation(hub)
            guard self.hub === hub, owner == nil || owner == selection || owner == oracleTarget else { return nil }
            return result
        } catch {
            guard self.hub === hub, !reportAccess(error) else { return nil }
            if organization {
                switch error as? HubError {
                case .uncertain: markOrganizationUncertain()
                case .response(409):
                    organizationNeedsReview = true
                    organizationError = Self.organizationConflictMessage
                default: organizationError = error.localizedDescription
                }
                return nil
            }
            actionError = error.localizedDescription
            actionUncertain = error as? HubError == .uncertain
            if error as? HubError == .response(409) {
                actionError = "The hub rejected an out-of-date change. Refreshing the latest state."
                await refresh()
            }
            return nil
        }
    }

    package func select(_ key: Key) {
        guard let row = data.session(key) else { return }
        awaitingFocus = false
        let next = Target(epoch: epoch, key: key, generation: data.generation(key.computer))
        guard selection != next else { return }
        clearDetail()
        selection = next
        hub?.lease?.select(next)
        #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
        if isSample {
            detail = row
            data.unread.remove(key.orderID)
            let base = "/Users/sample/field-notes"
            knowledge = Knowledge(computerId: key.computer, sessionId: key.session, rootId: "sample", rootPath: ".",
                                  knowledgeBasePath: base, root: .init(id: "sample", computerId: key.computer,
                                  lifecycleGeneration: "sample", name: "Field notes", path: base,
                                  computerName: row.computerName), revision: 1, available: true)
            let active = row.status == "running"
            background = Background(supported: true, runningCount: active ? 1 : 0, tasks: [
                .init(id: "sample-task", description: active ? "Check workspace consistency" : "Run focused tests",
                      status: active ? "running" : "completed")
            ])
        }
        #endif
    }

    func applyWindow(_ next: Session, tail: Bool) -> Bool {
        if let current = detail, let start = current.messagesStart, let nextStart = next.messagesStart,
           start >= 0, start < nextStart, nextStart - start < current.messages.count,
           current.messages[nextStart - start].id == next.messages.first?.id {
            var merged = next
            merged.messages = Array(current.messages.prefix(nextStart - start)) + next.messages
            merged.messagesStart = start
            detail = merged
        } else if tail && (next.messagesStart != 0 || (detail?.messagesStart ?? 0) != 0) {
            return false
        } else { detail = next }
        reconcileHandoff(next)
        return true
    }

    package func loadSelection(opening: Bool = false) async {
        guard let hub, let selection, let key = selection.key else { return }
        if opening { pendingOpen = true }
        let token = UUID()
        reading = token
        do {
            let next = try await hub.detail(key)
            guard self.hub === hub, reading == token, self.selection == selection else { return }
            if uncertain.contains(selection), let id = deliveries[selection],
               let receipt = next.promptReceipts?.first(where: { $0.deliveryId == id.uuidString && $0.sessionId == key.session }),
               ["accepted","queued","delivered"].contains(receipt.state) {
                drafts[selection] = nil
                deliveries[selection] = nil
                uncertain.remove(selection)
                failures[selection] = nil
                changedDraft(immediate: true)
            }
            _ = applyWindow(next, tail: false)
            detailError = nil
        } catch {
            guard self.hub === hub, !reportAccess(error), reading == token else { return }
            pendingOpen = false
            detailError = error.localizedDescription
            return
        }
        // A poll can supersede an open's fetch. Only the response that actually
        // displays this selection consumes the visit's explicit reading intent.
        if pendingOpen {
            pendingOpen = false
            async let panel: Void = reloadSessionPanel(ifReading: token)
            await recordReading(selection, opening: true)
            await panel
        } else {
            await reloadSessionPanel()
        }
    }

    package func showPanel(_ value: InspectorScope) async {
        guard inspector != value else { return }
        let added = value.subtracting(inspector)
        if !value.contains(.oracle) { conversation.reset() }
        if !value.contains(.oracle), voice?.target == oracleTarget { voice?.leave() }
        inspector = value
        guard let hub, ready else { return }
        if added.contains(.oracle) { await loadOracle(hub) }
        if !added.intersection([.knowledge, .background, .taskSummary]).isEmpty {
            await reloadSessionPanel(force: added)
        }
    }

    private func reloadSessionPanel(force: InspectorScope = .none, ifReading expected: UUID? = nil) async {
        guard expected == nil || expected == reading, let hub, let key = selection?.key else { return }
        let token = reading
        if inspector.contains(.knowledge) && (force.contains(.knowledge) || knowledge == nil || refreshing) {
          do {
            let next = try await hub.knowledge(key)
            guard reading == token else { return }
            knowledge = next
            knowledgeError = nil
          } catch {
            guard self.hub === hub, !reportAccess(error), reading == token else { return }
            knowledge = nil
            knowledgeError = error.localizedDescription
          }
        }
        await reloadTasks(hub, key: key, force: force.contains(.background))
    }

    private func reloadTasks(_ hub: Hub, key: Key, force: Bool = false) async {
        guard self.hub === hub, selection?.key == key, !inspector.intersection([.background, .taskSummary]).isEmpty else { return }
        if let tasksUpdated, !force,
           eventsLive || tasksUpdated.duration(to: .now) < .seconds(30) { return }
        let start = ContinuousClock.now
        tasksUpdated = start
        do {
            let next = try await hub.background(key)
            guard self.hub === hub, selection?.key == key, tasksUpdated == start else { return }
            background = next
            backgroundError = nil
        } catch {
            guard self.hub === hub, !reportAccess(error), selection?.key == key, tasksUpdated == start else { return }
            invalidateTasks()
            background = nil
            backgroundError = error.localizedDescription
        }
    }

    private func draftOwner(_ target: Target) -> Target {
        if let launchedDraft, launchedDraft.editor == target { return launchedDraft.session }
        return target
    }

    package func draft(_ target: Target) -> String { drafts[draftOwner(target)] ?? "" }

    func readSide(_ question: String, earlier: [SideExchange], row: Session, target: Target) async throws -> String {
        guard let hub, target.epoch == epoch else { throw HubError.stale }
        let operation = SessionAction.ask(question, earlier: earlier)
        do {
            let controls = try await hub.preflight(operation, row: row, owner: target)
            guard !Task.isCancelled, self.hub === hub, supportsSideQuestions(target),
                  try hub.authorize(row.computerId) == target.generation,
                  voice?.target != target, !sending(target), !blocked(target) else { throw HubError.changed }
            return try await hub.execute(operation, controls: controls).0
        } catch {
            if self.hub === hub { _ = reportAccess(error) }
            throw error
        }
    }

    func readResource<Value: Sendable>(_ owner: Target?, operation: (Hub) async throws -> Value) async -> Value? {
        guard let hub, ready, selection == owner, !Task.isCancelled else { return nil }
        let start = epoch, visit = selectionVisit
        do {
            let value = try await operation(hub)
            guard self.hub === hub, epoch == start, selectionVisit == visit, selection == owner,
                  ready, !Task.isCancelled else { return nil }
            return value
        } catch {
            if self.hub === hub, !reportAccess(error), !Task.isCancelled {
                Logger().notice("File or directory request failed. The previous branch remains available.")
            }
            return nil
        }
    }
    package func sentPage(_ cursor: SentCursor) async throws -> SentPage {
        guard let hub else { throw HubError.stale }
        do { return try await cursor.read(using: hub) }
        catch {
            if self.hub === hub { _ = reportAccess(error) }
            throw error
        }
    }

    private func changedDraft(immediate: Bool = false) {
        guard archive != nil else { return }
        draftDirty = true
        draftSave?.cancel()
        if immediate { flushDrafts(); return }
        draftSave = Task { [weak self] in
            do { try await Task.sleep(for: .milliseconds(450)) } catch { return }
            self?.flushDrafts()
        }
    }

    package func flushDrafts() {
        draftSave?.cancel()
        draftSave = nil
        guard let archive, draftDirty, !archiveLocked else { return }
        do {
            let entries: [DraftArchive.Entry] = drafts.compactMap { target, text in
                let unconfirmed = uncertain.contains(target) || pending.contains(target)
                guard unconfirmed || !text.isEmpty, target.key == nil || target.generation != nil else { return nil }
                return .init(key: target.key, generation: target.generation, text: text, delivery: deliveries[target],
                             unconfirmed: unconfirmed)
            }
            try archive.save(entries)
            draftDirty = false
            draftWarning = nil
        } catch {
            draftWarning = "Send is disabled: could not save encrypted drafts. Copy text before leaving or use Settings → App → Forget drafts."
        }
    }

    package func forgetDrafts(profile: UUID, root: URL = DraftArchive.directory) throws {
        guard !busy else { throw HubError.stale }
        try DraftArchive.forget(profile: profile, root: root)
        guard archive?.profile == profile else { return }
        cancelVoice()
        draftSave?.cancel()
        draftDirty = false
        draftWarning = nil
        drafts = [:]
        failures = [:]
        deliveries = [:]
        uncertain = []
        oracleFiles = []
        _ = try archive?.load()
        archiveLocked = false
    }

    private func reconcileDrafts() {
        for row in data.sessions where data.current(row.computerId) {
            let destination = Target(epoch: epoch, key: row.key, generation: data.generation(row.computerId))
            for ancestor in (row.replacedSessionIds ?? []).reversed() {
                let key = Key(computer: row.computerId, session: ancestor)
                let old = Target(epoch: epoch, key: key, generation: destination.generation)
                guard !pending.contains(old), data.session(key) == nil else { continue }
                moveDraft(old, to: destination)
                if selection == old { select(row.key) }
            }
        }
    }

    private func moveDraft(_ previous: Target, to next: Target) {
        guard previous != next, !draft(previous).isEmpty || blocked(previous), draft(next).isEmpty, !blocked(next) else { return }
        drafts[next] = drafts.removeValue(forKey: previous)
        if let error = failures.removeValue(forKey: previous) { failures[next] = error }
        if let id = deliveries.removeValue(forKey: previous) { deliveries[next] = id }
        if uncertain.remove(previous) != nil { uncertain.insert(next) }
        changedDraft(immediate: true)
    }

    package func followReplacement(_ previous: Target, key: Key, removed: Bool = false) async {
        guard previous.epoch == epoch, previous.key?.computer == key.computer, !pending.contains(previous) else { return }
        discardSide(previous)
        if removed {
            drafts[previous] = nil
            deliveries[previous] = nil
            uncertain.remove(previous)
            failures[previous] = nil
            changedDraft(immediate: true)
            if selection == previous { returnToList() }
        }
        let follow = selection == previous
        await refresh()
        guard !removed, previous.epoch == epoch, data.current(key.computer), data.session(key) != nil,
              data.generation(key.computer) == previous.generation else { return }
        moveDraft(previous, to: Target(epoch: epoch, key: key, generation: previous.generation))
        if follow && (selection == nil || selection == previous) { select(key); await loadSelection() }
    }
    package var voiceAvailable: Bool { readingVisit != nil && ready && !conversation.speaking }

    package func prepareVoice(_ target: Target, selection range: NSRange? = nil) {
        #if os(macOS)
        prepareVoice(target, selection: range, source: selectedSpeechSource())
        #else
        prepareVoice(target, selection: range, source: DeviceSpeech())
        #endif
    }

    package func prepareVoice(_ target: Target, insertion: Range<String.Index>?) {
        let range = insertion.map { NSRange($0, in: draft(target)) }
        #if DEBUG && targetEnvironment(simulator)
        if phoneSample, hub == nil, ProcessInfo.processInfo.environment["AGENTIC_SAMPLE_VOICE"] == "1" {
            prepareVoice(target, selection: range, source: SampleSpeech())
            return
        }
        #endif
        prepareVoice(target, selection: range, source: DeviceSpeech())
    }

    package func prepareVoice(_ target: Target, selection range: NSRange?, source: any LocalSpeechSource) {
        guard voiceAvailable, !busy, voice == nil, target == selection || target == oracleTarget else { return }
        let draft = VoiceDraft(target: target, space: self, source: source)
        voice = draft
        if let range { draft.place(at: range) }
        draft.prepare()
    }

    package func commitVoice(_ text: String, for target: Target) {
        guard target.epoch == epoch, target == voice?.target, !sending(target),
              target == oracleTarget || target.generation == target.key.flatMap({ data.generation($0.computer) }) else { return }
        drafts[target] = text
        deliveries[target] = nil
        changedDraft(immediate: true)
    }

    package func cancelVoice() {
        voice?.cancel()
        voice = nil
    }

    func uploadAlreadySent() {
        actionError = "Removed the reference from this draft. The file still belongs to an Oracle message."
    }

    package func edit(_ text: String, for target: Target) {
        guard !pending.contains(target), target == selection || target == oracleTarget else { return }
        if draft(target) != text {
            deliveries[target] = nil
            if !blocked(target) { failures[target] = nil }
        }
        drafts[target] = text
        changedDraft(immediate: text.isEmpty)
    }
    package func hasDraft(_ key: Key) -> Bool {
        let target = Target(epoch: epoch, key: key, generation: data.generation(key.computer))
        let side = sideThreads[target]
        return drafts[target]?.isEmpty == false || side?.draft.isEmpty == false || side?.pending == true
    }
    package func sending(_ target: Target) -> Bool { pending.contains(target) }
    package func failure(_ target: Target) -> String? { failures[target] }
    package func blocked(_ target: Target) -> Bool { uncertain.contains(target) }

    package var queueIssue: String? {
        guard hub?.policy == .desktop, let selection, let detail else { return nil }
        if let provider = data.capability(detail),
           provider.supportsLaunchIdentity == true || detail.executionMode == "sdk" { return nil }
        if draft(selection).trimmingCharacters(in: .whitespacesAndNewlines).hasPrefix("/") { return nil }
        return "Update this computer to use Queue safely."
    }

    package func acknowledge(_ target: Target, clearDraft: Bool = false) {
        guard !pending.contains(target) else { return }
        uncertain.remove(target)
        if clearDraft { drafts[target] = nil }
        if clearDraft || hub?.policy != .phone { deliveries[target] = nil }
        failures[target] = nil
        changedDraft(immediate: true)
    }
    package func canSend(_ target: Target) -> Bool {
        guard ready, draftWarning == nil, !conversation.speaking, voice?.target != target, !acting, !actionUncertain, !sending(target), !blocked(target), stillPresent(target),
              Hub.valid(draft(target), limit: target.key == nil ? 100_000 : 200_000) else { return false }
        guard let key = target.key else { return oracle?.available == true && oracle?.status != "offline" }
        if hub?.policy == .phone {
            guard let detail, let row = data.session(key), data.supportsPhoneMessages(detail),
                  detail.executionMode == row.executionMode, detail.provider == row.provider, detail.cwd == row.cwd else { return false }
        }
        return target == selection && !sideThread(target).open && data.current(key.computer) && data.session(key)?.writable == true &&
            detailError == nil && detail?.key == key && detail?.writable == true
    }

    // The main actor can process a click before a due cleanup task runs.
    private var activeHandoff: AcceptedTurn? {
        guard let acceptedTurn, handoffClock.now < acceptedTurn.deadline else { return nil }
        return acceptedTurn
    }

    package var foregroundTurn: Bool { activeHandoff != nil || detail?.foreground(background) == true }

    private func endHandoff() {
        acceptedTurn?.expiry.cancel()
        acceptedTurn = nil
    }

    // Presentation only: a duplicate accepted revision is not evidence of completion.
    private func beginHandoff(_ response: Session, replacing previous: Session?, text: String) {
        if let held = activeHandoff?.revision, let revision = response.revision, revision < held { return }
        let queued = Set(previous?.queuedPrompts?.map(\.id) ?? [])
        let normalized = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if response.queuedPrompts?.contains(where: {
            !queued.contains($0.id) && $0.content.trimmingCharacters(in: .whitespacesAndNewlines) == normalized
        }) == true { return }
        endHandoff()
        guard response.status == "running", response.writable else { return }
        let deadline = handoffClock.now + .seconds(10)
        let expiry = Task { [weak self, handoffClock] in
            do { try await handoffClock.sleep(until: deadline, tolerance: .zero) } catch { return }
            guard !Task.isCancelled else { return }
            self?.acceptedTurn = nil
        }
        let confirmed = response.foregroundTurnActive == true && response.provider == "copilot" && response.executionMode == "sdk"
        acceptedTurn = AcceptedTurn(revision: response.revision, foregroundTurnId: confirmed ? response.foregroundTurnId : nil,
                                    deadline: deadline, expiry: expiry)
        if let detail, let current = detail.revision, let accepted = response.revision, current > accepted {
            endHandoff()
        }
    }

    private func reconcileHandoff(_ row: Session) {
        guard acceptedTurn != nil, row.key == selection?.key else { return }
        if let revision = row.revision, let accepted = acceptedTurn?.revision {
            if revision < accepted { return }
            if revision > accepted { endHandoff(); return }
        }
        if row.status != "running" || !row.writable || row.foregroundTurnActive == true { endHandoff() }
    }

    func observeSessionEvent(_ key: Key, revision: Int?, status: String?) {
        guard key == selection?.key, let held = acceptedTurn else { return }
        if let accepted = held.revision, let revision {
            if revision < accepted || (revision == accepted && (status == nil || status == "running")) { return }
        }
        endHandoff()
    }

    // A lagging detail can still name the preceding turn. Never borrow that
    // identity when a newer acceptance has no confirmed steering target.
    package var steeringTurnId: String? {
        if let handoff = activeHandoff { return handoff.foregroundTurnId }
        return detail?.foregroundTurnActive == true && detail?.status == "running" ? detail?.foregroundTurnId : nil
    }

    private var immediateIssue: String? {
        guard let detail, foregroundTurn else { return nil }
        if detail.provider == "claude" { return "Claude doesn’t support steering. Use Queue instead." }
        guard let supported = data.capability(detail)?.supportsSteering else {
            return "This computer hasn’t advertised steering. Use Queue instead."
        }
        return supported ? nil : "Steering isn’t supported. Use Queue instead."
    }

    package var steeringIssue: String? {
        guard let detail, foregroundTurn else { return nil }
        if detail.executionMode == "tmux" { return "Terminal sessions can’t target a specific turn." }
        if let immediateIssue { return immediateIssue }
        guard detail.provider == "copilot", detail.executionMode == "sdk" else {
            return "This provider can’t target a specific turn."
        }
        guard data.computers.first(where: { $0.id == detail.computerId })?.supportsSteerRoute == true else {
            return "This hub doesn’t support targeted steering. Use Queue instead."
        }
        guard let steeringTurnId, Hub.validID(steeringTurnId) else {
            return "This Copilot SDK can’t target a specific turn. Use Queue instead."
        }
        return nil
    }

    package func submit(_ target: Target, enqueue: Bool = false, delegate: Bool = false, requiresForeground: Bool = false,
                        expectedForegroundTurnId: String? = nil) async {
        if target == selection, detail?.queuedDispatch != nil || detail?.terminalQueueDispatchPending == true {
            failures[target] = "Wait for the current queued message to finish dispatching."
            return
        }
        guard canSend(target), !(delegate && target == oracleTarget && conversation.enabled) else { return }
        if requiresForeground && !foregroundTurn {
            failures[target] = "The foreground turn ended. Review your draft before sending."
            return
        }
        let text = draft(target)
        let command = text.trimmingCharacters(in: .whitespacesAndNewlines).hasPrefix("/")
        let phone = hub?.policy == .phone
        if requiresForeground && !enqueue {
            guard target.key != nil, !phone, !command, let expectedForegroundTurnId,
                  expectedForegroundTurnId == steeringTurnId, steeringIssue == nil else {
                failures[target] = steeringIssue ?? "The foreground turn changed. Review your draft before sending."
                return
            }
        }
        if target.key != nil, !phone, !enqueue, !command, detail?.foreground(background) == true, let immediateIssue {
            endHandoff()
            failures[target] = immediateIssue
            return
        }
        failures[target] = nil
        #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
        if isSample {
            let message = Sample.message("user", text)
            if let key = target.key, let index = data.sessions.firstIndex(where: { $0.key == key }) {
                data.sessions[index].messages.append(message)
                detail = data.sessions[index]
            } else if target.key == nil {
                oracle?.messages.append(message)
                oracle?.messages.append(Sample.message("assistant",
                    "Sample only · \(needs.count) waiting for you, \(filtered(.working, "").count) working. Connect a hub to ask Oracle."))
            }
            drafts[target] = nil
            return
        }
        #endif
        guard let hub else { return }
        if target.key != nil, enqueue, let queueIssue {
            failures[target] = queueIssue
            return
        }
        // A failed preflight says nothing about an earlier unconfirmed POST.
        let retry = phone ? deliveries[target] : nil
        let delivery = retry ?? UUID()
        let visit = selectionVisit
        let identifiedQueue = target.key != nil && !command && enqueue &&
            detail.flatMap(data.capability)?.supportsLaunchIdentity == true
        deliveries[target] = phone || identifiedQueue ? delivery : nil
        pending.insert(target)
        changedDraft(immediate: true)
        guard draftWarning == nil else { pending.remove(target); return }
        do {
            if let key = target.key {
                let token = reading
                let before = detail
                let accepted = try await hub.send(key, content: text, enqueue: phone || enqueue, delivery: delivery,
                                                  detail: before, background: background, requiresForeground: requiresForeground,
                                                  expectedForegroundTurnId: expectedForegroundTurnId,
                                                  bridgingTurn: { self.activeHandoff != nil }) {
                    self.hub === hub && self.selection == target && self.reading == token &&
                        (expectedForegroundTurnId == nil || self.steeringTurnId == expectedForegroundTurnId)
                }
                if !phone, !command, !enqueue, self.hub === hub, visit == selectionVisit, selection == target {
                    beginHandoff(accepted, replacing: before, text: text)
                }
            }
            else { try await hub.ask(text, delegate: delegate, files: oracleFiles) }
            pending.remove(target)
            guard self.hub === hub, target.epoch == epoch else { return }
            if target == oracleTarget { oracleFiles = [] }
            if draft(target) == text { drafts[target] = nil }
            deliveries[target] = nil
            changedDraft(immediate: true)
            await refresh()
        } catch {
            guard self.hub === hub, !reportAccess(error), target.epoch == epoch else {
                pending.remove(target)
                return
            }
            if target == selection, visit == selectionVisit { endHandoff() }
            failures[target] = error.localizedDescription
            if expectedForegroundTurnId != nil {
                switch error as? HubError {
                case .response(409): failures[target] = "The selected turn is no longer available. Review your draft before sending."
                case .response(404), .response(405): failures[target] = "Targeted steering is unavailable. Use Queue instead."
                default: break
                }
            }
            pending.remove(target)
            if error as? HubError == .uncertain { uncertain.insert(target) }
            else { deliveries[target] = retry }
            changedDraft(immediate: true)
        }
    }

    package func acknowledgeCreation() {
        creationBlocked = false
        createError = nil
    }

    package func launchTarget(_ machine: Computer) -> Target? {
        guard data.generation(machine.id) == machine.lifecycleGeneration, data.current(machine.id) else { return nil }
        // The API forbids an empty session ID, so only a not-yet-created session uses this slot.
        return Target(epoch: epoch, key: Key(computer: machine.id, session: ""), generation: machine.lifecycleGeneration)
    }

    package func launchDefaults(_ machine: Computer, provider: String) async -> (runtime: RuntimeChoice, models: [RuntimeModel]) {
        guard hub?.policy == .desktop, let settings = data.settings,
              let saved = settings.values.newSessionRuntimes?[provider] else { return (.init(), []) }
        let available = saved.model.isEmpty ? [] : await models(machine, provider: provider)
        return (settings.runtime(provider, available: available), available)
    }

    package func editLaunch(_ text: String, for target: Target) {
        guard target.epoch == epoch, let key = target.key, key.session.isEmpty,
              data.generation(key.computer) == target.generation else { return }
        drafts[draftOwner(target)] = text
        changedDraft(immediate: text.isEmpty)
    }

    package func create(_ computer: Computer, cwd: String, provider: String, in workspace: UUID,
                        runtime: RuntimeChoice = .init(), terminal: Bool = false, autopilotConfirmed: Bool = false,
                        onSelected: ((Key) -> Void)? = nil) async -> Bool {
        guard epoch == workspace, ready, !creating, !creationBlocked,
              runtime.mode != "autopilot" || (autopilotConfirmed && !terminal), let launch = launchTarget(computer),
              choices.contains(where: { $0.id == computer.id && $0.lifecycleGeneration == computer.lifecycleGeneration }),
              computer.options.contains(provider), Hub.valid(cwd, limit: 4096) else { return false }
        let previous = selection
        creating = true
        createError = nil
        defer {
            if epoch == workspace {
                launchedDraft = nil
                creating = false
            }
        }
        do {
            let row: Session
            if let hub {
                row = try await hub.create(computer: computer, cwd: cwd, provider: provider, runtime: runtime,
                                           terminal: terminal, autopilotConfirmed: autopilotConfirmed)
            } else if isSample {
                #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
                row = Session(id: UUID().uuidString, title: "New session", cwd: cwd, computerId: computer.id,
                              computerName: computer.name, status: "idle", updatedAt: Date.now.ISO8601Format(),
                              messages: [], provider: provider, executionMode: "sdk",
                              runtime: .init(mode: "interactive", allowAllPermissions: false))
                data.sessions.insert(row, at: 0)
                #else
                return false
                #endif
            } else { return false }
            guard epoch == workspace else { return false }
            // The POST, not the next roster read, owns this draft. Keep the open
            // launch editor writing to that same session while the list catches up.
            let destination = Target(epoch: epoch, key: row.key, generation: computer.lifecycleGeneration)
            moveDraft(launch, to: destination)
            launchedDraft = (launch, destination)
            if !isSample { await refresh() }
            guard epoch == workspace else { return false }
            guard ready, data.current(computer.id), data.generation(computer.id) == computer.lifecycleGeneration,
                  data.session(row.key) != nil else {
                createError = "Created, but not yet visible. Refresh the session list before starting another."
                creationBlocked = true
                return false
            }
            if selection == previous {
                select(row.key)
                onSelected?(row.key)
            }
            return true
        } catch {
            guard epoch == workspace, !reportAccess(error) else { return false }
            createError = error.localizedDescription
            creationBlocked = error as? HubError == .uncertain
            return false
        }
    }
}
