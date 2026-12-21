import AgenticKit
import SwiftUI
#if os(iOS)
import UIKit
#endif

enum Page: String, CaseIterable {
    case settings = "Settings", sessions = "Sessions", oracle = "Oracle"
    var glyph: String {
        switch self {
        case .oracle: "bubble.left.and.bubble.right"
        case .sessions: "list.bullet"
        case .settings: "slider.horizontal.3"
        }
    }
}

public struct PhoneRoot: View {
    @PhoneState private var phone = PhoneModel()
    #if os(iOS)
    @PhoneState private var loginAnchor = LoginAnchor.Reference()
    #endif
    @PhoneState private var page = Page.sessions
    @PhoneState private var foreground = false
    @PhoneState private var sessionChanged = false
    @PhoneState private var attention = AttentionTracker()
    @PhoneState private var attentionBanner = false
    @PhoneState private var showingConnectionError = false
    @AppStorage("phoneAppearance") private var appearance = Profile.Appearance.system
    @PhoneState private var typing = false
    @Environment(\.scenePhase) private var phase
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme

    public init() {
        #if DEBUG && targetEnvironment(simulator)
        if let pageName = ProcessInfo.processInfo.environment["AGENTIC_OFFLINE_SCREEN"],
           let page = Page(rawValue: pageName) {
            let model = PhoneModel(store: UserDefaults(suiteName: "local.agenticremote.synthetic")!)
            model.space.useSample(phone: true)
            model.space.returnToList()
            _phone = PhoneState(initialValue: model)
            _page = PhoneState(initialValue: page)
        } else if let value = ProcessInfo.processInfo.environment["AGENTIC_FIXTURE_PORT"],
                  let port = UInt16(value), port != 0, let origin = try? Origin("http://127.0.0.1:\(port)") {
            let model = PhoneModel(store: UserDefaults(suiteName: "local.agenticremote.synthetic.\(UUID())")!)
            model.space.beginConnection(client: Hub(origin, policy: .phone))
            _phone = PhoneState(initialValue: model)
        }
        #endif
    }

    private var scrollHeader: Bool {
        type.isAccessibilitySize && !(page == .oracle && (phone.space.isSample || phone.space.lastRefresh != nil))
    }

    private func showRequests() {
        attentionBanner = false
        if phone.space.selection != nil { phone.path = [] }
        page = .sessions
    }

    private var requestBanner: some View {
        HStack {
            Button(action: showRequests) {
                ViewThatFits(in: .horizontal) {
                    Label("New requests in Sessions", systemImage: "bell.badge").fixedSize()
                    Text("New requests").font(.caption.bold()).fixedSize()
                    Image(systemName: "bell.badge.fill").font(.system(size: 24))
                }
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
            }.accessibilityLabel("New requests in Sessions")
            Button { attentionBanner = false } label: {
                Image(systemName: "xmark").font(.system(size: 19)).frame(width: 44, height: 44)
            }.accessibilityLabel("Dismiss")
        }.foregroundStyle(theme.amber)
    }

    @ViewBuilder private var heading: some View {
        let space = phone.space
        VStack(spacing: 6) {
            ViewThatFits(in: .horizontal) {
                HStack {
                    title.fixedSize()
                    Spacer(minLength: 4)
                    SourceTag(phone: phone).fixedSize()
                }
                VStack(alignment: .leading, spacing: 4) {
                    title
                    SourceTag(phone: phone)
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
            if attentionBanner && !(type.isAccessibilitySize && page == .oracle) {
                requestBanner
            }
            if page != .settings, space.lastRefresh != nil, space.error != nil,
               !(type.isAccessibilitySize && page == .oracle) {
                connectionStatus()
            }
        }
        .padding(.horizontal, 16).padding(.vertical, type.isAccessibilitySize ? 4 : 10)
    }

    private var connectionTitle: String {
        if phone.deliveryWarning != nil { return "Check delivery" }
        if phone.space.origin == nil { return "Reconnect needed" }
        return "Updates paused"
    }

    private var connectionSymbol: String {
        if phone.deliveryWarning != nil { return "exclamationmark.triangle.fill" }
        return phone.space.origin == nil ? "wifi.exclamationmark" : "pause.circle"
    }

    private func connectionStatus(iconOnly: Bool = false) -> some View {
        Button { showingConnectionError = true } label: {
            HStack(spacing: 8) {
                Image(systemName: connectionSymbol).foregroundStyle(theme.amber)
                if !iconOnly {
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 8) {
                            Text(connectionTitle).fontWeight(.semibold).fixedSize()
                            Spacer(minLength: 0)
                            if let updated = phone.space.lastRefresh {
                                let timestamp = updated.formatted(
                                    date: Calendar.current.isDateInToday(updated) ? .omitted : .abbreviated,
                                    time: .shortened
                                )
                                Text("As of \(timestamp)").fixedSize()
                            }
                        }
                        Text(connectionTitle).fontWeight(.semibold)
                            .fixedSize(horizontal: false, vertical: true)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    Image(systemName: "chevron.right").font(.caption2.weight(.semibold))
                }
            }
            .font(iconOnly ? .system(size: 24) : .caption)
            .foregroundStyle(theme.muted)
            .padding(.horizontal, iconOnly ? 0 : 10)
            .frame(minWidth: 44, minHeight: 44)
            .background(iconOnly ? Color.clear : theme.raised.opacity(0.5),
                        in: RoundedRectangle(cornerRadius: 10))
            .contentShape(Rectangle())
        }
        .accessibilityIdentifier("connection-status")
        .accessibilityLabel(connectionTitle + ". Showing saved content.")
        .accessibilityValue(phone.space.lastRefresh.map {
            "Last successful update: " + $0.formatted(date: .abbreviated, time: .standard)
        } ?? "")
        .accessibilityHint("Shows connection details")
        .accessibilityShowsLargeContentViewer()
    }

    private var title: some View {
        HStack(spacing: 8) {
            if page == .oracle {
                Robot(size: 32, working: phone.space.oracle?.status == "working")
            } else { OrbitTile() }
            Text(page.rawValue).font(.title.bold()).accessibilityAddTraits(.isHeader)
            if page == .sessions, phone.space.ready, !type.isAccessibilitySize {
                Text("\(phone.space.filtered(.all, "").count)")
                    .font(.subheadline.monospacedDigit().weight(.semibold)).foregroundStyle(theme.muted)
            }
            if type.isAccessibilitySize && page == .oracle && phone.space.lastRefresh != nil,
               phone.space.error != nil {
                connectionStatus(iconOnly: true)
            } else if type.isAccessibilitySize && page == .oracle && attentionBanner {
                Button(action: showRequests) {
                    Image(systemName: "bell.badge.fill").font(.system(size: 24))
                        .foregroundStyle(theme.amber).frame(width: 44, height: 44)
                }.accessibilityLabel("New requests in Sessions")
            }
        }
    }

    @ViewBuilder private var scrollingHeading: some View {
        if scrollHeader { heading }
    }

    private var dock: PhoneDock { PhoneDock(phone: phone, page: $page, typing: typing) }

    private var workspace: some View {
        @Bindable var navigation = phone
        let space = phone.space
        return NavigationStack(path: $navigation.path) {
            VStack(spacing: 0) {
                if !scrollHeader {
                    if typing && type.isAccessibilitySize {
                        SourceTag(phone: phone).padding(.vertical, 4)
                    } else { heading }
                }
                if page == .settings {
                    PhoneSettings(phone: phone, header: scrollingHeading)
                } else if space.isSample || space.lastRefresh != nil {
                    if page == .sessions {
                        SessionList(phone: phone, header: scrollingHeading)
                    } else {
                        OraclePage(phone: phone, typing: typing) { key in
                            page = .sessions
                            phone.show(key)
                        }
                    }
                } else {
                    Welcome(phone: phone, header: scrollingHeading) { page = .settings }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .background(theme.page.ignoresSafeArea())
            .id(space.epoch)
            #if os(iOS)
            .toolbar(.hidden, for: .navigationBar)
            #endif
            .navigationDestination(for: Target.self) { target in
                VStack(spacing: 0) {
                    if attentionBanner { requestBanner.padding(.horizontal, 16) }
                    Conversation(phone: phone, target: target, dock: dock)
                }.background(theme.page.ignoresSafeArea()).id(target)
            }
        }
    }

    public var body: some View {
        @Bindable var navigation = phone
        let space = phone.space
        let connection = foreground && space.origin != nil ? space.epoch : nil
        VStack(spacing: 0) {
            workspace
            if !space.chatCovered { dock }
        }
        .background(theme.page.ignoresSafeArea())
        .foregroundStyle(theme.ink).tint(theme.accent).buttonStyle(Press())
        .preferredColorScheme(appearance == .system ? nil : appearance == .graphite ? .dark : .light)
        .alert(connectionTitle, isPresented: $showingConnectionError, presenting: space.error) { _ in
            Button("OK", role: .cancel) {}
        } message: { error in
            Text("Showing saved content. It may be out of date.\n\n" + error +
                 (space.lastRefresh.map {
                     "\n\nLast successful update: " + $0.formatted(date: .abbreviated, time: .standard)
                 } ?? ""))
        }
        #if DEBUG && targetEnvironment(simulator)
        .task(id: space.selection) {
            guard space.isSample, let sample = ProcessInfo.processInfo.environment["AGENTIC_SAMPLE_BURST"] else { return }
            await space.sampleBurst(oracleMode: sample == "Oracle")
        }
        #endif
        #if os(iOS)
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in typing = true }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillHideNotification)) { _ in typing = false }
        .background(LoginAnchor(reference: loginAnchor))
        .onAppear { [loginAnchor] in
            phone.managedBrowser = { [weak loginAnchor] attempt in
                guard let window = loginAnchor?.view?.window, window.isKeyWindow else { throw HubError.managedBrowser }
                return try await PhoneSystemBrowser(anchor: window).authenticate(attempt)
            }
        }
        .fullScreenCover(item: $navigation.safari) { page in
            HubSafari(url: page.url) { phone.finishSafari(page) }.ignoresSafeArea()
        }
        #endif
        .alert("Close current workspace?", isPresented: Binding(
            get: { phone.confirmingChange }, set: { if !$0 { phone.cancelChange() } }
        )) {
            Button("Continue", role: .destructive, action: phone.confirmChange)
            Button("Cancel", role: .cancel, action: phone.cancelChange)
        } message: { Text(phone.changeMessage) }
        .onChange(of: space.epoch) {
            attentionBanner = false
            showingConnectionError = false
        }
        .onChange(of: space.error) { if space.error == nil { showingConnectionError = false } }
        .onChange(of: space.lastRefresh) {
            guard space.ready else { return }
            let keys = Set(phone.today(.needs).map(\.key))
            if attention.observe(keys, epoch: space.epoch), phone.profiles.active.alerts, foreground {
                attentionBanner = true
            } else if keys.isEmpty { attentionBanner = false }
        }
        .onChange(of: phone.profiles.active.alerts) { if !phone.profiles.active.alerts { attentionBanner = false } }
        .onChange(of: space.lastRefresh) { previous, current in
            guard current != nil && space.ready else { return }
            if phone.checkingSessions || (previous == nil && page == .settings) { page = .sessions }
            phone.sessionsLoaded()
        }
        .onChange(of: space.selection) { old, current in
            if let old, current == nil, space.origin != nil, !space.stillPresent(old) {
                sessionChanged = true
            }
        }
        .alert("This session is no longer available", isPresented: $sessionChanged) {
            Button("OK", role: .cancel) {}
        } message: { Text("The session or computer changed. Choose a session from the current list.") }
        .onChange(of: phase, initial: true) { _, next in
            if next != .active {
                space.voice?.interrupt(allowPermissionPrompt: next == .inactive)
                space.flushDrafts()
                space.conversation.stop()
            }
            if next != .inactive { foreground = next == .active }
        }
        .task(id: connection) {
            guard foreground, space.origin != nil else { return }
            await space.followEvents()
        }
        .task(id: connection) {
            guard foreground, space.origin != nil else { return }
            let epoch = space.epoch
            await phone.refreshConnection()
            while !Task.isCancelled, space.epoch == epoch, space.origin != nil {
                do { try await Task.sleep(for: .seconds(15)) } catch { return }
                guard space.epoch == epoch else { return }
                if !space.refreshing && !space.busy { await space.refresh(automatic: true) }
            }
        }
    }
}

struct PhoneDock: View {
    private enum Launch: Identifiable {
        case session, disconnected, unavailable, stale
        var id: Self { self }
    }

    let phone: PhoneModel
    @Binding var page: Page
    let typing: Bool
    @PhoneState private var launch: Launch?
    @PhoneState private var openSettings = false
    @Environment(\.accessibilityReduceTransparency) private var solid
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme

    private func select(_ tab: Page) {
        if phone.space.selection != nil { phone.path = [] }
        else if page != tab { phone.space.interruptVoice() }
        page = tab
    }

    var body: some View {
        let space = phone.space
        VStack(spacing: 0) {
            if !typing {
                HStack(spacing: 8) {
                    tabs
                    Button {
                        space.interruptVoice()
                        if space.ready { launch = phone.launchChoices.isEmpty ? .unavailable : .session }
                        else { launch = space.origin == nil ? .disconnected : .stale }
                    } label: {
                        Image(systemName: "plus").font(.system(size: 24, weight: .medium))
                            .frame(width: 62, height: 62)
                            .background(theme.panel, in: Circle())
                            .overlay(Circle().strokeBorder(theme.line))
                            .contentShape(Circle())
                    }
                    .accessibilityLabel("New session")
                    #if os(iOS)
                    .accessibilityShowsLargeContentViewer { Label("New session", systemImage: "plus") }
                    #endif
                }
                .padding(.horizontal, 12).padding(.vertical, 6)
            }
        }
        .layoutPriority(1)
        .background(theme.page)
        .sheet(item: $launch, onDismiss: {
            if openSettings { openSettings = false; select(.settings) }
        }) { route in
            if route == .session {
                NewPhoneSession(phone: phone) { page = .sessions; launch = nil }
                    .presentationDetents(type.isAccessibilitySize ? [.large] : [.height(550), .large])
                    .presentationDragIndicator(.visible)
            } else {
                NavigationStack {
                    ScrollView {
                        VStack(spacing: 16) {
                            SourceTag(phone: phone)
                            Group {
                                if route == .unavailable {
                                    Text("No compatible computers").font(.title2.bold())
                                    Text("An online computer with a supported agent is required. Check the computer and refresh Sessions.")
                                } else if route == .stale {
                                    Text("Waiting for the hub").font(.title2.bold())
                                    Text("Refresh Sessions or check the connection in Settings before starting a session.")
                                } else {
                                    Text("Connect to start a session").font(.title2.bold())
                                    if phone.profiles.active.origin?.tunnel != nil {
                                        Text("Choose Login in Settings to connect this iPhone to your tunnel.")
                                    } else {
                                        Text(phone.usesSafari ? "Open the hub in Safari from Settings." :
                                             "Choose a profile and connect to its HTTPS hub in Settings.")
                                    }
                                }
                            }
                            Button { openSettings = true; launch = nil } label: {
                                ActionLabel(title: "Open Settings", symbol: "slider.horizontal.3", primary: true)
                            }
                        }.multilineTextAlignment(.center).padding(22)
                    }
                    .background(theme.page).navigationTitle("New session")
                    #if os(iOS)
                    .navigationBarTitleDisplayMode(.inline)
                    #endif
                    .toolbar { Button("Close") { launch = nil } }
                }
                .presentationDetents(type.isAccessibilitySize ? [.large] : [.medium, .large])
            }
        }
        .onChange(of: space.epoch) { openSettings = false; launch = nil }
    }

    private var tabs: some View {
        let count = phone.today(.needs).count
        return HStack(spacing: 2) {
            ForEach(Page.allCases, id: \.self) { tab in
                let picked = (phone.space.selection == nil ? page : .sessions) == tab
                let badge = tab == .sessions && count > 0
                Button { select(tab) } label: {
                    VStack(spacing: 3) {
                        Image(systemName: tab.glyph).font(.system(size: type.isAccessibilitySize ? 26 : 21, weight: .medium))
                            .overlay(alignment: .topTrailing) {
                                if badge {
                                    Text(count > 99 ? "99+" : String(count)).font(.system(size: 11, weight: .bold))
                                        .padding(.horizontal, 4).frame(minWidth: 17, minHeight: 17)
                                        .background(theme.amber, in: Capsule()).foregroundStyle(theme.page)
                                        .offset(x: 13, y: -6)
                                }
                            }
                        if !type.isAccessibilitySize {
                            Text(tab.rawValue).font(.caption.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.8)
                        }
                    }
                    .foregroundStyle(picked ? theme.accent : theme.muted)
                    .frame(maxWidth: .infinity, minHeight: 52)
                    .background(picked ? theme.accent.opacity(0.13) : Color.clear, in: Capsule())
                }
                .accessibilityLabel(tab.rawValue)
                .accessibilityValue(badge ? "\(count) need you" : "")
                .accessibilityAddTraits(picked ? .isSelected : [])
                #if os(iOS)
                .accessibilityShowsLargeContentViewer { Label(tab.rawValue, systemImage: tab.glyph) }
                #endif
            }
        }
        .padding(5).frame(maxWidth: 440)
        .background {
            if solid { Capsule().fill(theme.panel) }
            else { Capsule().fill(.regularMaterial) }
        }
        .overlay(Capsule().strokeBorder(theme.line))
        .shadow(color: .black.opacity(0.12), radius: 10, y: 4)
    }
}

private struct Welcome<Header: View>: View {
    let phone: PhoneModel
    let header: Header
    let settings: () -> Void
    @Theme private var theme
    var body: some View {
        ScrollView {
            header
            VStack(spacing: 16) {
                OrbitTile(size: 76).padding(.top, 22)
                Text("Agentic Remote").font(.title.bold())
                Text("Start a session, send a message or see what needs you across your computers.")
                    .foregroundStyle(theme.muted).multilineTextAlignment(.center)
                if phone.space.refreshing {
                    ProgressView("Reading hub…")
                    Button("Disconnect", action: phone.disconnect).frame(minHeight: 44)
                } else {
                    ConnectionIssue(phone: phone)
                    if let saved = phone.profiles.active.origin, saved.url.scheme == "https" {
                        Text(verbatim: saved.url.absoluteString).font(.footnote).foregroundStyle(theme.muted)
                        if saved.tunnel != nil {
                            SavedTunnel(phone: phone, settings: false)
                        } else if saved.browserOnly {
                            BrowserLink(phone: phone, title: "Open web", primary: true)
                            SafariNote(browserOnly: true)
                        } else {
                            Button { phone.connect(saved.url.absoluteString) } label: {
                                ActionLabel(title: "Connect to \(phone.profiles.active.name)", symbol: "network", primary: true)
                            }
                            BrowserLink(phone: phone, title: "Open web")
                        }
                    }
                    Button(action: settings) {
                        let configured = phone.profiles.active.origin != nil
                        ActionLabel(title: configured ? "Change hub or profile" : "Set up a hub",
                                    symbol: "slider.horizontal.3", primary: !configured)
                    }
                }
            }
            .frame(maxWidth: 450).padding(22)
        }
    }
}

private struct ConnectionIssue: View {
    let phone: PhoneModel
    var body: some View {
        if let issue = phone.storageError ?? phone.issue { Notice(text: issue) }
        if let error = phone.space.error { Notice(text: error) }
        if phone.loginRequired?.browserOnly == false {
            Text("Open web stays in Safari. It doesn’t sign in to native Sessions.").font(.footnote)
        }
    }
}

private struct SafariNote: View {
    let browserOnly: Bool
    @Theme private var theme
    var body: some View {
        Text(browserOnly ? "Open web uses Safari only. For native Login, save the full HTTPS Dev Tunnel URL including its port and region." :
             "Connect uses system sign-in for Cloudflare Access. Open web keeps your Safari login separate.")
            .font(.footnote).foregroundStyle(theme.muted)
    }
}

private struct SavedTunnel: View {
    let phone: PhoneModel
    let settings: Bool

    var body: some View {
        #if os(iOS)
        if phone.loggingIn {
            ProgressView("Signing in…")
            Button("Cancel login", role: .cancel, action: phone.cancelLogin).frame(minHeight: 44)
        } else if let entry = phone.tunnelEntry {
            let pairing = PhonePairing(profile: phone.profiles.active.id, origin: entry.tunnel.origin.url)
            TunnelAccess(phone: phone, entry: entry, pairing: pairing, settings: settings).id(pairing)
        } else {
            BrowserLink(phone: phone, title: "Open web")
            if settings, phone.space.tunnelConnected {
                Text("Disconnect to manage this iPhone’s pairing.").font(.footnote)
            }
        }
        #else
        BrowserLink(phone: phone, title: "Open web")
        #endif
    }
}

private struct PhoneSettings<Header: View>: View {
    let phone: PhoneModel
    let header: Header
    @Environment(\.dynamicTypeSize) private var type
    @PhoneState private var draft = ""
    @FocusState private var editingAddress: Bool
    @PhoneState private var confirmingForget = false
    @AppStorage("phoneAppearance") private var appearance = Profile.Appearance.system
    @AppStorage("phoneAccent") private var accent = Accent.agentic
    @Theme private var theme

    private func connect(web: Bool) {
        editingAddress = false
        phone.connect(draft, inSafari: web)
    }

    private func saveTunnel() {
        editingAddress = false
        phone.saveTunnel(draft)
    }

    private func forget() {
        #if os(iOS)
        if phone.profiles.active.origin?.tunnel != nil, PhonePairing.supported {
            confirmingForget = true
            return
        }
        #endif
        phone.forget()
    }

    var body: some View {
        let options = type.isAccessibilitySize ? AnyLayout(VStackLayout(spacing: 6)) : AnyLayout(HStackLayout(spacing: 6))
        let entered = try? Origin(draft)
        let preferSafari = entered?.browserOnly == true
        ScrollView {
            header
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Hub profile").font(.headline)
                    options {
                        ForEach(phone.profiles.items) { profile in
                            let selected = profile.id == phone.profiles.active.id
                            Button { if !selected { phone.pick(profile.id) } } label: {
                                Text(profile.name).font(.callout.weight(.semibold))
                                    .frame(maxWidth: .infinity, minHeight: 44)
                                    .background(selected ? theme.raised : Color.clear, in: Capsule())
                                    .foregroundStyle(selected ? theme.accent : theme.muted)
                            }
                            .accessibilityAddTraits(selected ? .isSelected : [])
                        }
                    }
                    Text("HTTPS hub URL").font(.subheadline.weight(.semibold))
                    TextField("Hub address", text: $draft, prompt: Text(verbatim: "https://hub.example"))
                        .font(.body).textFieldStyle(.plain).autocorrectionDisabled()
                        #if os(iOS)
                        .textInputAutocapitalization(.never).keyboardType(.URL)
                        #endif
                        .disabled(phone.loggingIn)
                        .focused($editingAddress).submitLabel(entered?.browserOnly == true ? .done : .go)
                        .onSubmit {
                            if entered?.tunnel != nil { saveTunnel() }
                            else if entered?.browserOnly == true { editingAddress = false }
                            else { connect(web: preferSafari) }
                        }
                        .padding(.horizontal, 12).frame(minHeight: 48)
                        .background(theme.page, in: RoundedRectangle(cornerRadius: 12))
                        .accessibilityLabel("HTTPS hub URL")
                    if let entered, entered.url.scheme == "https", let saved = phone.profiles.active.origin,
                       saved.tunnel != nil, entered != saved {
                        Text(entered.tunnel == nil ? "This hub will use a separate profile. Your tunnel pairing stays on this iPhone." :
                             "Saving a new tunnel removes this profile’s old tunnel pairing from this iPhone.")
                            .font(.footnote).foregroundStyle(theme.amber)
                    }
                    ConnectionIssue(phone: phone)
                    if phone.space.refreshing { ProgressView("Reading hub…") }
                    if entered?.tunnel != nil {
                        if entered == phone.profiles.active.origin && !phone.space.isSample {
                            SavedTunnel(phone: phone, settings: true)
                        } else {
                            Button(action: saveTunnel) {
                                ActionLabel(title: "Save tunnel", symbol: "checkmark", primary: true)
                            }
                        }
                    } else {
                        if !preferSafari {
                            Button { connect(web: false) } label: {
                                ActionLabel(title: "Save and connect", symbol: "arrow.right", primary: true)
                            }.disabled(phone.space.refreshing)
                        }
                        Button { connect(web: true) } label: {
                            ActionLabel(title: "Open web", symbol: "safari", primary: preferSafari)
                        }.disabled(phone.space.refreshing)
                        SafariNote(browserOnly: entered?.browserOnly == true)
                    }
                    if phone.space.origin != nil {
                        Button(action: phone.disconnect) {
                            ActionLabel(title: "Disconnect", symbol: "power")
                        }
                    }
                    if entered?.browserOnly == false, entered == phone.profiles.active.origin, let url = phone.browserURL {
                        Link("Open in default browser app", destination: url).frame(minHeight: 44)
                    }
                    if phone.profiles.active.address != nil {
                        Button("Forget saved address", action: forget)
                            .foregroundStyle(theme.amber).frame(minHeight: 44).disabled(phone.loggingIn)
                            .alert("Forget this tunnel and its pairing?", isPresented: $confirmingForget) {
                                Button("Forget", role: .destructive, action: phone.forget)
                                Button("Cancel", role: .cancel) {}
                            } message: {
                                Text("This removes the device key and trusted issuer for this profile. Remove the iPhone public key on Linux too.")
                            }
                    }
                }
                .modifier(Panel()).disabled(phone.storageError != nil)
                VStack(alignment: .leading, spacing: 12) {
                    options {
                        Label("Appearance", systemImage: "circle.lefthalf.filled").font(.headline)
                        if !type.isAccessibilitySize { Spacer() }
                        Text("This iPhone").font(.caption).foregroundStyle(theme.muted)
                    }
                    options {
                        ForEach(Profile.Appearance.allCases, id: \.self) { style in
                            Button { appearance = style } label: {
                                Text(style.rawValue).font(.subheadline.weight(.semibold))
                                    .frame(maxWidth: .infinity, minHeight: 44)
                                    .background(appearance == style ? theme.raised : Color.clear, in: RoundedRectangle(cornerRadius: 12))
                            }.accessibilityAddTraits(appearance == style ? .isSelected : [])
                        }
                    }
                    HStack(spacing: 4) {
                        ForEach(Accent.allCases, id: \.self) { item in
                            Button { accent = item } label: {
                                Circle().fill(Color(hex: item.colors.bright)).frame(width: 30, height: 30)
                                    .overlay { if item == accent { Image(systemName: "checkmark").font(.system(size: 16, weight: .bold)).foregroundStyle(Graphite.black) } }
                                    .frame(maxWidth: .infinity, minHeight: 44)
                            }
                            .accessibilityLabel(item.rawValue).accessibilityAddTraits(item == accent ? .isSelected : [])
                        }
                    }
                }.modifier(Panel())
                VStack(alignment: .leading, spacing: 10) {
                    Label("Notifications", systemImage: "bell").font(.headline)
                    Toggle("Show new requests in the app", isOn: Binding(
                        get: { phone.profiles.active.alerts }, set: phone.setAlerts
                    )).disabled(phone.storageError != nil)
                    Text("While open only. No background push or lock-screen content.")
                        .font(.callout).foregroundStyle(theme.muted)
                    if phone.space.origin != nil {
                        Label(phone.space.eventsLive ? "Live updates" : "Refreshing every 15 seconds",
                              systemImage: "arrow.triangle.2.circlepath")
                    }
                    Divider()
                    Label("Drafts & privacy", systemImage: "lock.shield").font(.headline)
                    ForEach(phone.space.recoveredDrafts, id: \.self) { target in
                        DisclosureGroup("Recovered draft · \(target.key?.computer ?? "Oracle")") {
                            Text("This session changed. Select the text to copy it before discarding.")
                                .font(.footnote).foregroundStyle(theme.muted)
                            ExactSource(text: phone.space.draft(target))
                            Button("Discard recovered draft", role: .destructive) {
                                phone.space.discardRecovered(target)
                            }.frame(minHeight: 44)
                        }
                    }
                    Text(phone.usesEncryptedDrafts ? "Drafts are encrypted on this device and scoped to the profile, hub and session." :
                         "Drafts are in memory only. Leaving this workspace or quitting the app discards them.")
                        .font(.callout).foregroundStyle(theme.muted)
                    if phone.usesEncryptedDrafts {
                        Button("Forget drafts for \(phone.profiles.active.name)", action: phone.forgetDrafts)
                            .frame(minHeight: 44).foregroundStyle(theme.amber)
                    }
                    Text("Profiles do not switch browser accounts. Approvals require an authorized client.")
                        .font(.footnote).foregroundStyle(theme.muted)
                }.modifier(Panel())
            }
            .frame(maxWidth: 560).padding(.horizontal, 16).padding(.bottom, 16)
        }
        .scrollDismissesKeyboard(.interactively)
        .onChange(of: phone.profiles.active.origin, initial: true) { _, origin in
            draft = origin?.url.absoluteString ?? ""
        }
        .onChange(of: phone.profiles.active.id) {
            draft = phone.profiles.active.origin?.url.absoluteString ?? ""
        }
    }
}
