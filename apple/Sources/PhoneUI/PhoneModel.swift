import AgenticKit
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
    package private(set) var profiles = Profiles()
    package private(set) var storageError: String?
    package private(set) var issue: String?
    package struct SafariPage: Identifiable {
        package let id = UUID()
        package let url: URL
    }
    package var safari: SafariPage?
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

    package init(store: UserDefaults = .standard) {
        self.store = store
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

    var usesSafari: Bool {
        profiles.active.origin?.browserOnly == true || profiles.active.mode == .web || loginRequired != nil
    }

    func openSafari() {
        guard let url = browserURL else { issue = "Set a trusted HTTPS hub address first."; return }
        space.interruptVoice()
        issue = nil
        safari = SafariPage(url: url)
    }

    package func disconnect() { request(.disconnect) }
    package func pick(_ id: UUID) { request(.pick(id)) }
    package func forget() { request(.forget) }
    package func reconnect() { request(.reconnect) }
    package func cancelChange() { pendingChange = nil }
    func forgetDrafts() { request(.clearDrafts) }

    package func connect(_ input: String, inSafari: Bool = false) {
        guard let origin = try? Origin(input), origin.url.scheme == "https" else {
            issue = "Use a trusted HTTPS hub origin without a path, login, query or fragment. HTTP home hubs need a trusted HTTPS endpoint."
            return
        }
        let web = inSafari || origin.browserOnly
        if web && profiles.active.origin == origin && !space.isSample {
            openSafari()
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
        guard !space.busy else { issue = ProfileError.busy.localizedDescription; return }
        if !confirmed {
            if case .clearDrafts = change { pendingChange = change; return }
            if space.hasDrafts || space.hasUnresolvedWork { pendingChange = change; return }
        }
        issue = nil
        do {
            var next = profiles
            switch change {
            case .disconnect: safari = nil; space.disconnect(); return
            case .pick(let id): try next.pick(id)
            case .forget:
                var profile = next.active
                try profile.setAddress("")
                profile.mode = .native
                try next.update(profile)
            case .connect(let origin, let web):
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
            try next.save(to: store)
            safari = nil
            space.disconnect()
            profiles = next
            switch change {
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
        if usesSafari { openSafari(); return }
        issue = nil
        let archive = usesEncryptedDrafts ? DraftArchive(profile: profiles.active.id, origin: origin.url) : nil
        space.beginConnection(client: Hub(origin, policy: .phone), archive: archive)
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
