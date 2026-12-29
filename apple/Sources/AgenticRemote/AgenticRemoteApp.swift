import SwiftUI
import UserNotifications
import AgenticKit
import HubWeb
import LoginKit

enum Focus: Hashable { case search, session, transcript, side, oracle }

@Observable @MainActor
final class Desk {
    static let shared = Desk()
    let session: ProfileSession
    let layout = PanelLayout()
    let appearance = AppearancePreferences()
    let oracleMode = OracleMode()
    let library = KnowledgeBrowser()
    let layoutDefaults: UserDefaults?
    var shellWidth: CGFloat = 1296
    var form: ProfileForm
    var offers = [ProfileOffer]()
    var space: Workspace { session.space }
    var web: WebWorkspace? { session.web }
    var guided: Bool { session.guide != nil }
    var profile: Profile { session.active }
    var scheme: ColorScheme? {
        switch profile.appearance {
        case .system: nil
        case .graphite: .dark
        case .light: .light
        }
    }

    private init() {
        #if DEBUG
        let preview = CommandLine.arguments.contains("--sample-preview")
        layoutDefaults = preview ? nil : .standard
        let model = ProfileSession(defaults: preview ? nil : .standard, archiveRoot: preview ? nil : DraftArchive.directory,
                                   logins: preview ? nil : NativeLogins(defaults: .standard), isActive: { NSApp.isActive })
        if preview {
            do {
                let light = ProcessInfo.processInfo.environment["SAMPLE_LIGHT"] == "1"
                let tunnel = ProcessInfo.processInfo.environment["SAMPLE_TUNNEL"] == "1"
                if light { try model.apply(.pick(model.items[1].id), from: model.ticket) }
                var item = model.active
                if let endpoint = ConnectedSweep.endpoint {
                    item.origin = try Origin(endpoint)
                    item.mode = .native
                } else {
                    item.origin = try Origin(tunnel ? "https://example-dev-hub-4317.usw2.devtunnels.ms/" :
                                             light ? "https://home.example.com" : "https://work.example.com")
                    item.mode = light ? .native : .signedIn
                }
                item.appearance = light ? .light : .graphite
                try model.apply(.save(item), from: model.ticket)
                if ConnectedSweep.endpoint == nil {
                    try model.apply(tunnel ? .connect : .sample, from: model.ticket)
                }
            } catch { exit(4) }
        }
        #else
        layoutDefaults = .standard
        let model = ProfileSession(defaults: .standard, archiveRoot: DraftArchive.directory,
                                   logins: NativeLogins(defaults: .standard), isActive: { NSApp.isActive })
        #endif
        session = model
        model.space.inspector = .none
        layout.activate(profile: model.active.id, address: model.active.address, defaults: layoutDefaults)
        appearance.activate(profile: model.active.id, address: model.active.address, defaults: layoutDefaults)
        oracleMode.activate(profile: model.active.id, address: model.active.address, defaults: layoutDefaults, restored: false)
        form = ProfileForm(model.active)
        model.cachedTunnel = { tunnel, provider, pin in
            do { return try await LoginClient().request(tunnel, provider: provider, mode: .cached, prompt: nil, expected: pin) }
            catch LoginIssue.signedOut { throw HubError.access }
            catch LoginIssue.accountChanged { throw HubError.access }
            catch LoginIssue.ports { throw HubError.access }
        }
        model.managedBrowser = { [weak self] attempt in
            guard let self, accessLogin == nil else { throw CancellationError() }
            let login = AccessBrowser(attempt: attempt)
            accessLogin = login
            defer { if accessLogin === login { accessLogin = nil } }
            return try await login.authenticate()
        }
        do {
            #if DEBUG
            if preview {
                if ProcessInfo.processInfo.environment["SAMPLE_OFFERS"] == "1" {
                    let samples = ["--offer-hub=Development,https://dev.example.com",
                                   "--offer-hub=Studio,http://192.168.1.20:4317"]
                    guard samples.allSatisfy(CommandLine.arguments.contains) else { exit(7) }
                    offers = try ProfileOffer.parse(samples)
                }
                return
            }
            #endif
            offers = try ProfileOffer.parse(CommandLine.arguments)
        } catch { alertError = "Invalid suggested profiles. No connection was made." }
    }

    var nativeVisible = false
    var count: Int { nativeVisible ? space.systemCount : 0 }
    var inspectorShown: Bool { layout.presentsInspector(shellWidth) }
    var oracleShown: Bool { inspectorShown && layout.tab == .oracle }
    var knowledgeShown: Bool { inspectorShown && layout.tab == .knowledge }
    var oraclePresentation = UUID()
    var oracleFocusRequest = UUID()
    var showTasks = false
    var showSettings = false
    var settingsRoute: String?
    var sessionTool: SessionTools.Tool?
    var queuedEdit: String?
    var compact: Bool { layout.geometry(shellWidth).compact }
    var newSession = false
    var showPrevious = false
    var search = ""
    var revealed: Key?
    var scrollToSession: Key?
    var filter = Filter.all
    var sidebarRows: SidebarRows {
        SidebarRows(space.data, visible: space.filtered(filter, search), filtering: !search.isEmpty || filter != .all,
                    selected: space.selection?.key, revealed: revealed)
    }
    var focus: Focus?
    var messageField: Focus {
        space.selection.map { space.sideThread($0).open } == true ? .side : .session
    }
    var alertError: String?
    struct ProfilePrompt: Identifiable {
        let id = UUID()
        let title, message, button: String
        let approve: @MainActor () -> Void
    }
    var profilePrompt: ProfilePrompt?
    var openMain: (() -> Void)?
    var notificationMessage: String?
    private(set) var signInTask: Task<Void, Never>?
    private(set) var signIn: BrowserLogin?
    private(set) var accessLogin: AccessBrowser?
    private(set) var signInError: LoginIssue?
    private var known = Set<Key>()
    private var notificationEpoch: UUID?
    private var notificationTask: Task<Void, Never>?
    private var notificationID: String?
    private(set) var permissionTask: Task<Void, Never>?

    func toggleSidebar() {
        if !layout.canDockSidebar(shellWidth) {
            layout.page = layout.page == .sessions ? .chat : .sessions
        } else {
            layout.railShown.toggle()
            if layout.page == .sessions { layout.page = .chat }
        }
    }
    func leaveOracle() {
        oraclePresentation = UUID()
        if space.voice?.target == space.oracleTarget {
            oracleMode.requireAsk()
            space.voice?.leave()
        }
    }
    func hideInspector() {
        if oracleShown { leaveOracle() }
        layout.show(.hidden)
        focus = .session
    }
    func toggleInspector() {
        if inspectorShown { hideInspector() }
        else if layout.tab == .oracle { openOracle() }
        else { layout.select(.knowledge) }
    }
    func toggleKnowledge() {
        if knowledgeShown { hideInspector() }
        else { selectKnowledge() }
    }
    func selectKnowledge() {
        if oracleShown { leaveOracle() }
        layout.select(.knowledge)
    }
    func expandKnowledge() {
        if oracleShown { leaveOracle() }
        layout.expand()
    }
    func showFiles() {
        selectKnowledge()
        layout.browsingFiles = true
    }
    func openPreferences(_ route: String? = nil) {
        guard offers.isEmpty, !newSession, !showPrevious, profilePrompt == nil else { return }
        reveal()
        settingsRoute = route
        leaveOracle()
        showTasks = false
        showSettings = true
        space.voice?.leave()
    }
    func closeSettings() {
        showSettings = false
        settingsRoute = nil
    }
    func toggleOracle() {
        if !oracleShown { openOracle() }
        else if compact { reveal(.session) }
        else { oracleFocusRequest = UUID() }
    }
    func showChat() {
        if compact && oracleShown { leaveOracle() }
        if layout.mode == .expanded { layout.show(.docked) }
        layout.page = .chat
    }
    func adjust(_ edge: PanelLayout.Edge, by step: CGFloat?) {
        let current = layout.geometry(shellWidth)
        guard !current.compact, edge == .sidebar ? current.sidebar > 0 : layout.mode == .docked else { return }
        guard let step else { layout.resize(edge, to: nil); return }
        let isRail = edge == .sidebar
        let next = layout.geometry(shellWidth, sidebar: isRail ? current.sidebar + step : nil,
                                   reader: isRail ? nil : current.reader - step)
        let proposed = isRail ? next.sidebar : next.reader
        if proposed != (isRail ? current.sidebar : current.reader) { layout.resize(edge, to: proposed) }
    }
    func reveal(_ target: Focus? = nil) {
        if !backgroundPreview {
            NSApp.activate(ignoringOtherApps: true)
            openMain?()
        }
        switch target {
        case .search: layout.railShown = true; layout.page = .sessions
        case .session, .side, .transcript: showChat()
        case .oracle: layout.select(.oracle)
        default: break
        }
        focus = target
    }
    var backgroundPreview: Bool {
        #if DEBUG
        ConnectedSweep.background || LoginPreview.provider != nil
        #else
        false
        #endif
    }
    func start() { guard !showSettings, !showPrevious, profilePrompt == nil else { return }; reveal(); newSession = true }
    func showNeeds() { search = ""; filter = .needs; reveal(.search) }
    func markUnread() {
        guard space.canMarkUnread, let target = space.selection else { return }
        let ticket = session.ticket
        Task.immediate { [space] in
            if ticket == session.ticket, await space.markUnread(target), ticket == session.ticket {
                search = ""
                filter = .all
                layout.railShown = true
                layout.page = .sessions
                revealed = target.key
            }
        }
    }
    func openOracle() { guard !showSettings else { return }; reveal(.oracle) }
    func toggleSide(_ target: Target) {
        guard space.selection == target, !space.chatCovered, !showTasks, !showSettings, profilePrompt == nil,
              (NSApp.keyWindow?.firstResponder as? NSTextView)?.hasMarkedText() != true else { return }
        if space.sideThread(target).open { space.closeSide(target) }
        else {
            guard space.voice == nil, !space.sending(target), space.openSide(target) else { return }
        }
        focus = .session
    }
    func ask() {
        guard !showSettings else { return }
        oracleMode.requireAsk()
        openOracle()
    }
    func dictate(using source: any LocalSpeechSource) {
        guard !showSettings, !showTasks, profilePrompt == nil else { return }
        openOracle()
        let ticket = session.ticket
        let presentation = oraclePresentation
        Task { [space] in
            guard session.ticket == ticket else { return }
            await space.showPanel(space.inspector.union(.oracle))
            guard session.ticket == ticket, presentation == oraclePresentation, oracleShown, !showSettings, !showTasks,
                  space.oracle?.available == true else { return }
            space.prepareVoice(space.oracleTarget, selection: nil, source: source)
        }
    }
    func interruptVoice() {
        if space.voice?.target == space.oracleTarget && space.voice?.preview.isEmpty == false { oracleMode.requireAsk() }
        space.voice?.interrupt()
    }
    var browserURL: URL? { web?.home ?? space.webURL ?? profile.origin?.tunnel?.origin.url }
    var edge: URL? { NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.microsoft.edgemac") }
    func handoff() {
        guard let url = browserURL else { return }
        openBrowser(url)
    }
    func openBrowser(_ url: URL) {
        if let edge, profile.origin?.tunnel != nil {
            let owner = session.ticket
            Task {
                guard session.ticket == owner else { return }
                do {
                    _ = try await NSWorkspace.shared.open([url], withApplicationAt: edge, configuration: .init())
                } catch {
                    if session.ticket == owner { alertError = "Microsoft Edge couldn’t open the hub. Open the HTTPS URL manually." }
                }
            }
        } else if !NSWorkspace.shared.open(url) {
            alertError = "The browser could not open the hub."
        }
    }
    func request(_ action: ProfileSession.Action, from ticket: ProfileSession.Ticket) {
        guard ticket == session.ticket, profilePrompt == nil else { return }
        applyProfile(action, from: ticket, confirmed: nil, approvedLAN: nil)
    }

    private func applyProfile(_ action: ProfileSession.Action, from ticket: ProfileSession.Ticket,
                              confirmed: String?, approvedLAN: PrivateLAN?) {
        let original = session.items
        let originalForm = (form.name, form.address, form.mode, form.provider)
        // Decline the synchronous gate first. A click revalidates the original action and
        // authorizes only that question or that exact address, never a later connection.
        func prompt(_ title: String, _ message: String, _ button: String, answer: String?, lan: PrivateLAN?) {
            profilePrompt = ProfilePrompt(title: title, message: message, button: button) { [weak self] in
                guard let self else { return }
                self.profilePrompt = nil
                guard self.session.ticket == ticket, self.session.items == original,
                      (self.form.name, self.form.address, self.form.mode, self.form.provider) == originalForm else {
                    self.showError(ProfileError.stale)
                    return
                }
                self.applyProfile(action, from: ticket, confirmed: answer, approvedLAN: lan)
            }
        }
        let oldProfile = profile.id
        let switchesProfile: Bool
        let retainsWorkspace: Bool
        switch action {
        case .add, .pick, .install: switchesProfile = true; retainsWorkspace = true
        case .remove: switchesProfile = true; retainsWorkspace = false
        default: switchesProfile = false; retainsWorkspace = false
        }
        let losesEdits = switchesProfile && form.dirty(profile)
        do {
            let changed = try session.apply(action, from: ticket,
                discardingEdits: newSession || losesEdits, confirm: { question in
                if confirmed == question { return true }
                if retainsWorkspace {
                    prompt(question, "Only your unsaved edits will be lost. The workspace stays open.",
                           "Discard Edits", answer: question, lan: nil)
                    return false
                }
                space.flushDrafts()
                var message = (space.isSample || space.draftWarning != nil
                    ? "Unsaved text will be lost. "
                    : "Saved text stays encrypted on this Mac unless you remove the profile. ") +
                    "Recording, pending warnings and private web sign-in will be cleared. Uploaded files remain on the hub."
                if losesEdits { message += " Unsaved profile edits will also be lost." }
                if space.hasUnfinishedSideQuestions {
                    message += " Side drafts are kept only when renewing LAN trust for the same profile and address."
                }
                prompt(question, message, "Continue", answer: question, lan: nil)
                return false
            }, approveLAN: { name, lan in
                if approvedLAN == lan { return true }
                prompt("Connect “\(name)” over unencrypted HTTP?",
                       "\(lan.url.absoluteString)\n\nOnly continue on a network you trust. Other LAN clients can read or modify messages, code and commands in transit. This connection uses no sign-in or cookies. You’ll be asked again next time.",
                       "Connect Once", answer: confirmed, lan: lan)
                return false
            })
            guard changed else { return }
        } catch {
            showError(error)
            return
        }
        if switchesProfile { form = ProfileForm(profile) }
        if case .remove = action {
            library.forget(profile: oldProfile, defaults: layoutDefaults)
            PanelLayout.forget(profile: oldProfile, defaults: layoutDefaults)
            AppearancePreferences.forget(profile: oldProfile, defaults: layoutDefaults)
            OracleMode.forget(profile: oldProfile, defaults: layoutDefaults)
        }
        if case .install = action { offers = [] }
        if case .save = action { form = ProfileForm(profile) }
        if session.ticket != ticket { clearWorkspaceUI() }
        switch action {
        case .connect, .signIn, .openWeb, .save(_, connect: true):
            closeSettings()
            reveal()
            if guided { connectTunnel() }
        default: break
        }
    }

    func connectTunnel(from source: ProfileSession.Ticket? = nil, chooseAccount: Bool = false) {
        let ticket = session.ticket
        guard let tunnel = session.guide, signInTask == nil, source == nil || source == ticket,
              !chooseAccount || (source != nil && signInError?.offersAccountRetry == true) else { return }
        let provider = profile.tunnelProvider ?? .entra
        let login = BrowserLogin(provider: provider, current: { [weak self] in
            guard let self else { return false }
            return session.ticket == ticket && session.guide == tunnel && (profile.tunnelProvider ?? .entra) == provider
        })
        signIn = login
        signInTask = Task {
            defer { if signIn === login { signInTask = nil; signIn = nil } }
            do {
                let grant = try await login.connect(chooseAccount: chooseAccount) { mode, prompt in
                    guard self.session.ticket == ticket, self.signIn === login else { throw ProfileError.stale }
                    return try await LoginClient().request(tunnel, provider: provider, mode: mode, prompt: prompt)
                }
                try Task.checkCancellation()
                guard signIn === login else { return }
                try session.finishTunnel(grant, from: ticket)
                signInTask = nil
                clearWorkspaceUI()
            } catch {
                if signIn === login, session.ticket == ticket, !Task.isCancelled {
                    signInError = (error as? LoginIssue) ?? .connection
                }
            }
        }
    }

    func cancelSignIn(_ login: BrowserLogin) {
        guard signIn === login else { return }
        login.cancel()
        signInTask?.cancel()
        signInTask = nil
        signIn = nil
    }

    func finishSignIn(_ page: WebWorkspace, from ticket: ProfileSession.Ticket) {
        guard ticket == session.ticket else { return }
        do {
            try session.finishSignIn(page, from: ticket)
            clearWorkspaceUI()
            reveal()
        } catch { showError(error) }
    }

    func showError(_ error: Error) {
        alertError = error.localizedDescription
    }

    func preference<Value: Equatable>(_ path: WritableKeyPath<Profile, Value>) -> Binding<Value> {
        let ticket = session.ticket
        return Binding(get: { self.profile[keyPath: path] }, set: { value in
            // MenuBarExtra echoes its insertion state while SwiftUI updates the scene.
            guard ticket == self.session.ticket, self.profile[keyPath: path] != value else { return }
            var updated = self.profile
            updated[keyPath: path] = value
            do { try self.session.apply(.save(updated), from: ticket) }
            catch { self.showError(error) }
        })
    }

    func setAlerts(_ enabled: Bool, from ticket: ProfileSession.Ticket) {
        guard ticket == session.ticket else { return }
        notificationMessage = nil
        guard enabled else {
            preference(\.alerts).wrappedValue = false
            clearNotifications()
            return
        }
        permissionTask = Task {
            guard ticket == session.ticket, !Task.isCancelled else { return }
            defer { if ticket == session.ticket { permissionTask = nil } }
            do {
                let allowed = try await session.enableAlerts {
                    try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert])
                }
                guard ticket == session.ticket, !Task.isCancelled else { return }
                if !allowed { notificationMessage = "Allow notifications for Agentic Remote in System Settings." }
            } catch {
                if ticket == session.ticket { notificationMessage = "macOS couldn’t enable alerts for this local build." }
            }
        }
    }

    func clearWorkspaceUI() {
        if guided || web != nil { nativeVisible = false }
        accessLogin?.cancel()
        accessLogin = nil
        if let signIn { cancelSignIn(signIn) }
        signInError = nil
        search = ""
        revealed = nil
        scrollToSession = nil
        filter = .all
        newSession = false
        showPrevious = false
        showTasks = false
        sessionTool = nil
        queuedEdit = nil
        profilePrompt = nil
        alertError = nil
        focus = nil
        oraclePresentation = UUID()
        library.reset()
        layout.activate(profile: profile.id, address: profile.address, defaults: layoutDefaults)
        appearance.activate(profile: profile.id, address: profile.address, defaults: layoutDefaults)
        oracleMode.activate(profile: profile.id, address: profile.address, defaults: layoutDefaults,
                            restored: !space.draft(space.oracleTarget).isEmpty)
        layout.page = .automatic
        layout.browsingFiles = false
        known = []
        notificationEpoch = nil
        notificationMessage = nil
        clearNotifications()
        NSApp.dockTile.badgeLabel = nil
    }
    private func clearNotifications() {
        permissionTask?.cancel()
        permissionTask = nil
        notificationTask?.cancel()
        notificationTask = nil
        if let notificationID {
            Self.withdraw(notificationID)
            self.notificationID = nil
        }
    }
    private static func withdraw(_ id: String) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [id])
        center.removeDeliveredNotifications(withIdentifiers: [id])
    }
    func updated(notify: Bool = false) {
        let now = Set(space.needs.map(\.key))
        let added = now.subtracting(known)
        NSApp.dockTile.badgeLabel = profile.badge && count > 0 ? String(count) : nil
        defer { known = now; notificationEpoch = space.epoch }
        guard notify, profile.alerts, space.data.sessionAlerts, space.ready, !space.isSample, !NSApp.isActive,
              notificationEpoch == space.epoch, !added.isEmpty else { return }
        let content = UNMutableNotificationContent()
        content.title = "Agentic Remote"
        content.body = "A session needs your attention. Open the app to review."
        let ticket = session.ticket
        let epoch = space.epoch
        let id = "attention-\(space.epoch)"
        notificationID = id
        let request = UNNotificationRequest(identifier: id, content: content, trigger: nil)
        notificationTask = Task {
            guard ticket == session.ticket, profile.alerts, space.data.sessionAlerts, !Task.isCancelled,
                  await space.allowsSessionNotification(added, epoch: epoch),
                  ticket == session.ticket, profile.alerts, !NSApp.isActive, !Task.isCancelled else { return }
            do {
                try await UNUserNotificationCenter.current().add(request)
                if ticket != session.ticket || !profile.alerts || !space.data.sessionAlerts || Task.isCancelled { Self.withdraw(id) }
            } catch {
                if ticket == session.ticket && profile.alerts { notificationMessage = "Notification delivery failed. Check System Settings." }
            }
        }
    }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate {
    func application(_ application: NSApplication, open urls: [URL]) {
        guard urls.count == 1, Desk.shared.accessLogin?.receive(urls[0]) == true else { return }
        Desk.shared.reveal()
    }

    #if DEBUG
    func applicationWillFinishLaunching(_ notification: Notification) {
        if Desk.shared.backgroundPreview && !NSApp.setActivationPolicy(.prohibited) { exit(89) }
    }
    #endif

    func applicationDidFinishLaunching(_ notification: Notification) {
        let center = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.willSleepNotification, NSWorkspace.didWakeNotification] {
            center.addObserver(self, selector: #selector(networkMayHaveChanged), name: name, object: nil)
        }
        center.addObserver(self, selector: #selector(stopVoice), name: NSWorkspace.sessionDidResignActiveNotification, object: nil)
        center.addObserver(self, selector: #selector(stopVoice), name: NSWorkspace.screensDidSleepNotification, object: nil)
        #if DEBUG
        if let provider = LoginPreview.provider {
            Task { await LoginPreview.capture(Desk.shared, provider: provider) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 15) { exit(88) }
            return
        }
        if ConnectedSweep.endpoint != nil {
            Task { await ConnectedSweep.run(Desk.shared) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 90) { exit(88) }
            return
        }
        if CommandLine.arguments.contains("--sample-preview"), ProcessInfo.processInfo.environment["SAMPLE_RESIZE"] == "1" {
            Task { await ResizeSweep.run(Desk.shared) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 80) { exit(88) }
            return
        }
        if CommandLine.arguments.contains("--sample-preview"), ProcessInfo.processInfo.environment["SYNTHETIC_ANALYZER"] == "1" {
            Task { await checkInstalledAnalyzer() }
            DispatchQueue.main.asyncAfter(deadline: .now() + 25) { exit(53) }
            return
        }
        if let stage = ProcessInfo.processInfo.environment["SYNTHETIC_DRAFT_STAGE"],
           let value = ProcessInfo.processInfo.environment["SYNTHETIC_DRAFT_ID"], let id = UUID(uuidString: value),
           CommandLine.arguments.contains("--sample-preview") { checkDraftRestart(stage, id: id) }
        if CommandLine.arguments.contains("--sample-preview") {
            captureSample(Desk.shared)
        }
        #endif
    }

    @objc private func stopVoice() {
        let space = Desk.shared.space
        Desk.shared.library.flush()
        space.conversation.reset()
        Desk.shared.interruptVoice()
        if space.voice?.phase != .failed { space.cancelVoice() }
        Desk.shared.session.flushDrafts()
    }
    @objc private func networkMayHaveChanged() {
        stopVoice()
        Desk.shared.profilePrompt = nil
        Desk.shared.session.endLANTrust()
    }
    func applicationWillTerminate(_ notification: Notification) { stopVoice(); Desk.shared.space.cancelVoice() }
    func applicationDidResignActive(_ notification: Notification) {
        Desk.shared.space.conversation.stop()
        Desk.shared.interruptVoice()
        Desk.shared.session.flushDrafts()
    }

    func applicationDockMenu(_ sender: NSApplication) -> NSMenu? {
        let menu = NSMenu()
        if Desk.shared.web != nil || Desk.shared.guided || !Desk.shared.offers.isEmpty {
            menu.addItem(withTitle: "Open Agentic Remote", action: #selector(show), keyEquivalent: "").target = self
            return menu
        }
        let count = Desk.shared.count
        let needsLabel = count > 0 ? "Needs You (\(count))" : "Needs You"
        for (label, action) in [("Open Sessions", #selector(show)), (needsLabel, #selector(needs)),
                                ("New Session…", #selector(start)), ("Ask Oracle", #selector(ask))] {
            menu.addItem(withTitle: label, action: action, keyEquivalent: "").target = self
        }
        return menu
    }
    @objc private func show() { Desk.shared.reveal() }
    @objc private func needs() { Desk.shared.showNeeds() }
    @objc private func start() { Desk.shared.start() }
    @objc private func ask() { Desk.shared.ask() }
}

@main
struct AgenticRemoteApp: App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) private var delegate
    private let desk = Desk.shared

    var body: some Scene {
        Window("Agentic Remote", id: "sessions") {
            MainWindow(desk: desk).v2Appearance(desk).preferredColorScheme(desk.scheme)
        }
        .defaultSize(width: 1440, height: 900)
        .defaultLaunchBehavior(desk.backgroundPreview ? .suppressed : .presented)
        .windowResizability(.contentMinSize)
        .restorationBehavior(.disabled)
        .commands {
            CommandGroup(replacing: .appSettings) {
                Button("Settings…") { desk.openPreferences() }.keyboardShortcut(",")
                    .disabled(!desk.offers.isEmpty || desk.newSession || desk.showPrevious)
            }
            CommandGroup(replacing: .newItem) {
                Button("New Session…", action: desk.start).keyboardShortcut("n")
                    .disabled(!desk.space.ready || !desk.offers.isEmpty || desk.showSettings)
            }
            CommandMenu("Workspace") {
                Button("Open in Browser", action: desk.handoff).keyboardShortcut("o", modifiers: [.shift, .command])
                    .disabled(desk.browserURL == nil || !desk.offers.isEmpty)
                if desk.web == nil && !desk.guided && desk.offers.isEmpty && !desk.showSettings && desk.profilePrompt == nil {
                    Button("Mark Unread and Return to List", action: desk.markUnread).keyboardShortcut("u", modifiers: [.shift, .command])
                        .disabled(!desk.space.canMarkUnread)
                    Button("Search Sessions") { desk.reveal(.search) }.keyboardShortcut("f")
                    Button("Needs You", action: desk.showNeeds)
                    Button("Focus Message") { desk.reveal(.session) }.keyboardShortcut("l")
                    Button("Refresh") { Task { [space = desk.space] in await space.refresh() } }.keyboardShortcut("r")
                        .disabled(desk.space.address == nil || desk.space.refreshing)
                    Divider()
                    Button("Toggle Sessions", action: desk.toggleSidebar).keyboardShortcut("s", modifiers: [.control, .command])
                    Button("Toggle Knowledge", action: desk.toggleKnowledge).keyboardShortcut("k", modifiers: [.option])
                    Button("Expand or Dock Knowledge", action: desk.expandKnowledge).keyboardShortcut("k", modifiers: [.option, .shift])
                    Menu("Resize Panes") {
                        Button("Widen Inspector") { desk.adjust(.reader, by: -32) }
                        Button("Narrow Inspector") { desk.adjust(.reader, by: 32) }
                        Button("Reset Inspector Width") { desk.adjust(.reader, by: nil) }
                        Button("Widen Sidebar") { desk.adjust(.sidebar, by: 32) }
                        Button("Narrow Sidebar") { desk.adjust(.sidebar, by: -32) }
                        Button("Reset Sidebar Width") { desk.adjust(.sidebar, by: nil) }
                    }
                    Button("Focus Oracle or Chat", action: desk.toggleOracle).keyboardShortcut("o", modifiers: [.option, .command])
                    Button("Toggle Inspector", action: desk.toggleInspector).keyboardShortcut("i", modifiers: [.control, .command])
                    Button("View Background Tasks") { desk.showTasks.toggle() }
                        .keyboardShortcut("t", modifiers: [.option]).disabled(desk.space.detail == nil)
                    Button("Show Oracle", action: desk.openOracle).keyboardShortcut("o", modifiers: [.option])
                    Button("Dictate Oracle Draft") { desk.dictate(using: selectedSpeechSource()) }
                        .keyboardShortcut(.space, modifiers: [.command, .shift])
                        .disabled(!desk.space.voiceAvailable || desk.space.busy || desk.space.voice != nil)
                    Button("Toggle Session List", action: desk.toggleSidebar).keyboardShortcut("s", modifiers: [.option])
                    Button("Toggle Side Panel", action: desk.toggleInspector).keyboardShortcut("b", modifiers: [.option])
                }
            }
        }
        MenuBarExtra(isInserted: desk.preference(\.showMenu)) {
            RemoteMenu(desk: desk)
        } label: {
            Orbit(size: 17)
            if desk.count > 0 { Text("\(desk.count)") }
        }.menuBarExtraStyle(.menu)
    }
}

struct RemoteMenu: View {
    let desk: Desk
    @Environment(\.openWindow) private var openWindow
    var body: some View {
        let space = desk.space
        Text("Profile · \(desk.profile.name)")
        if desk.web != nil || desk.guided || !desk.offers.isEmpty {
            Button("Open Agentic Remote") { desk.reveal() }
        } else {
            Text(space.isSample ? "Sample workspace · Offline" :
                  space.ready ? "Oracle · \(space.oracle?.status.capitalized ?? "Unavailable")" : "Hub disconnected")
            Button(desk.count > 0 ? "Needs You (\(desk.count))" : "Needs You", action: desk.showNeeds)
            Button("Open Sessions") { openWindow(id: "sessions"); NSApp.activate(ignoringOtherApps: true) }
            Button("Ask Oracle", action: desk.ask)
            Button("New Session…", action: desk.start).disabled(!space.ready)
        }
        Divider()
        Button("Settings…") { desk.openPreferences() }
        Button("Quit Agentic Remote") { NSApp.terminate(nil) }.keyboardShortcut("q")
    }
}
