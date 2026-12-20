import AgenticKit
import HubWeb
import SwiftUI

enum SettingPage: String, CaseIterable, Identifiable {
    case models = "Models", folders = "Folders", machines = "Remote machines", oracle = "Oracle"
    case alerts = "Notifications", schedules = "Scheduler", appearance = "Interface", skills = "Skills", app = "App"
    var id: Self { self }
    var icon: String {
        switch self {
        case .app: "gearshape"
        case .appearance: "slider.horizontal.3"
        case .models: "cpu"
        case .folders: "folder"
        case .machines: "desktopcomputer"
        case .skills: "book"
        case .oracle: "sparkles"
        case .alerts: "bell"
        case .schedules: "calendar"
        }
    }
    var hubOnly: Bool { [.folders, .machines, .skills, .oracle, .schedules].contains(self) }
    var scope: String {
        switch self {
        case .appearance, .alerts, .models, .app: "This Mac & hub"
        default: "Hub · every device"
        }
    }

    func fields(connected: Bool) -> [(SettingAnchor, [String])] {
        switch self {
        case .models:
            [(.top, connected ? ["Sessions & models", "Session order", "Sort", "New sessions", "Provider defaults", "GitHub Copilot", "Claude Agent", "Runtime", "Reasoning effort", "Context size", "Agent mode"] : []),
             (.voice, ["Apple Speech", "Voice & dictation", "On-device recognizers", "Speech to text", "Microphone", "Language", "Transcription", "ASR models", "Download", "Install", "Remove model"] + ASRAsset.all.map(\.name)),
             (.webSpeech, connected ? ["Web speech models", "Web transcription"] : [])]
        case .folders: [(.top, ["Starting folders", "New session directory", "Workspace path"])]
        case .machines: [(.top, ["Add computer", "Pair or replace a computer", "Reconnect", "Unpair", "Remove computer", "Connection status", "Version"])]
        case .skills: [(.top, ["Copilot skills", "Skills computer", "Search skills", "Enable or disable skills", "Refresh skills"])]
        case .oracle:
            [(.top, ["Oracle response style", "Model & reasoning effort", "Oracle model"]),
             (.audio, ["Audio computers", "Oracle conversation", "Web dictation and recordings"])]
        case .alerts:
            [(.top, ["Mac alerts", "Notify me when a session needs attention", "Notification permission", "Session mutes"] + (connected ? ["Notification scope"] : [])),
             (.devices, connected ? ["Web Push devices", "Device label", "Rename", "Revoke push", "Generic text", "Show details", "Notification panel", "Delivery", "Mark read", "Dismiss"] : [])]
        case .schedules: [(.top, ["Schedules", "Run history", "New schedule", "Recurrence", "Cron", "Time zone", "Permissions", "Pause or resume", "Run now"])]
        case .appearance:
            [(.top, ["Appearance", "System, Graphite or Light", "Dark theme", "Accent color: Agentic, Ocean, Violet, Ember, Rose, Teal", "Oracle avatar: Pixel or Orbit", "Text density: compact or large", "Menu bar & Dock", "Badge the Dock"] + (connected ? ["Synced accent"] : [])),
             (.webAppearance, connected ? ["Web appearance"] : []),
             (.shortcuts, ["Keyboard shortcuts", "Search sessions", "Open numbered session", "Switch profile", "Send focused draft", "Dictate Oracle draft"]),
             (.previews, connected ? ["Preview features", "Optional panels", "Scheduler", "Schedules", "Notification panel", "Host monitor"] : [])]
        case .app:
            [(.top, ["Profiles", "Active profile", "Add profile", "Remove profile", "Profile name", "Connection", "Hub address", "Dev Tunnel account", "Sign in for native", "Hub web", "Offline sample", "Disconnect"]),
             (.health, ["About this app", "Version"] + (connected ? ["About & health", "Hub health", "Diagnostics", "Hub connection", "Settings sync", "Host monitor", "Host snapshots", "Host history", "CPU & memory", "Connection & access"] : [])),
             (.privacy, ["Privacy & security", "Encrypted drafts", "Forget drafts", "Recover unlisted drafts", "Connections & consent", "Sign-in & browser access", "Uploads"])]
        }
    }
}

enum SettingAnchor: Hashable { case top, health, privacy, voice, webSpeech, audio, shortcuts, webAppearance, previews, devices }

private struct SettingsComputer: Identifiable {
    let id: Target
    let machine: Computer
}

struct Preferences: View {
    let desk: Desk
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var selected = SettingPage.models
    @LocalState private var anchor = SettingAnchor.top
    @LocalState private var jump = UUID()
    @LocalState private var mounted = false
    @LocalState private var query = ""
    @LocalState private var browsing = false
    @LocalState private var presentation = SettingsPresentation()
    @LocalState private var dirty = false
    @FocusState private var searchFocus: Bool
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    private struct HubOwner: Hashable {
        let profile, epoch: UUID
        let address: URL
        let computer, generation: String?
    }
    private struct EditorCatalog {
        let owner: HubOwner
        let settingsProfile: String?
        let settings: HubSettings?
        let computers: [Computer]
        let choices: [SettingsComputer]
    }
    @LocalState private var lastCatalog: EditorCatalog?

    // A mixed roster clears the workspace's authority. Keep only the mounted
    // editors' display inputs until this connection gets a coherent roster.
    private var missingRoster: Bool { !space.ready && space.data.computers.isEmpty }
    private var hubOwner: HubOwner? {
        guard let address = space.address, address == desk.profile.address, space.lastRefresh != nil,
              !space.isSample, desk.web == nil, !desk.guided, desk.offers.isEmpty else { return nil }
        if missingRoster {
            guard let owner = lastCatalog?.owner, owner.profile == desk.profile.id,
                  owner.epoch == space.epoch, owner.address == address else { return nil }
            return owner
        }
        let local = space.data.computers.first(where: \.isLocal)
        return HubOwner(profile: desk.profile.id, epoch: space.epoch, address: address,
                        computer: local?.id, generation: local?.lifecycleGeneration)
    }
    private var editorCatalog: EditorCatalog? {
        guard let owner = hubOwner else { return nil }
        if missingRoster { return lastCatalog }
        let choices = space.choices.compactMap { machine in
            space.launchTarget(machine).map { SettingsComputer(id: $0, machine: machine) }
        }
        // A settings-only 503 leaves the roster live. Retain display values, not
        // computer targets. A missing profile isn't evidence of a replacement.
        let previous = lastCatalog?.owner == owner ? lastCatalog : nil
        let settings = space.data.settings ?? (space.data.settingsTemporarilyUnavailable ? previous?.settings : nil)
        return EditorCatalog(owner: owner, settingsProfile: settings?.profileId ?? previous?.settingsProfile,
                             settings: settings, computers: space.data.computers, choices: choices)
    }
    private var hasHub: Bool { hubOwner != nil }
    private var scheduler: Bool {
        let settings = missingRoster ? lastCatalog?.settings : space.data.settings
        return hasHub && settings?.values.previewFeatures?["schedulerView"] == true && presentation.schedulerSupported != false
    }
    private var search: String { query.trimmingCharacters(in: .whitespacesAndNewlines) }
    private func matches(_ page: SettingPage) -> [String] {
        var labels = page.fields(connected: hasHub).flatMap(\.1)
        if hasHub, [.folders, .machines, .skills].contains(page) {
            labels += space.data.computers.filter { page != .skills || $0.options.contains("copilot") }.map(\.name)
        }
        if page.rawValue.localizedCaseInsensitiveContains(search) { return labels }
        return labels.filter { $0.localizedCaseInsensitiveContains(search) }
    }
    private var pages: [SettingPage] {
        SettingPage.allCases.filter {
            (hasHub || !$0.hubOnly) && ($0 != .schedules || scheduler) && (search.isEmpty || !matches($0).isEmpty)
        }
    }
    private func searchAnchor(_ page: SettingPage) -> SettingAnchor {
        guard !search.isEmpty, !page.rawValue.localizedCaseInsensitiveContains(search) else { return .top }
        return page.fields(connected: hasHub).first { group in
            group.1.contains { $0.localizedCaseInsensitiveContains(search) }
        }?.0 ?? .top
    }
    private func choose(_ page: SettingPage, at destination: SettingAnchor? = nil) {
        guard !page.hubOnly || hasHub else { return }
        let target = destination ?? searchAnchor(page)
        if page == .schedules && !scheduler { choose(.appearance, at: .previews); return }
        if dirty && page != selected {
            presentation.pending = HubAdminConfirmation(title: "Discard unsaved changes?",
                message: "Changes on \(selected.rawValue) haven’t been saved. Leave this page and open \(page.rawValue)?",
                button: "Discard changes", destructive: true, requiresHub: false) {
                    guard !page.hubOnly || hasHub else { return }
                    show(page, at: target)
                }
        } else { show(page, at: target) }
    }
    private func show(_ page: SettingPage, at target: SettingAnchor = .top) {
        presentation.reset()
        searchFocus = false
        query = ""
        if selected != page { dirty = false }
        selected = page
        anchor = target
        jump = UUID()
        browsing = false
    }
    private func route() {
        guard let name = desk.settingsRoute else { return }
        desk.settingsRoute = nil
        navigate(name)
    }
    private func navigate(_ name: String) {
        guard desk.offers.isEmpty else { return }
        switch name {
        case "Close": close()
        case "Profiles": choose(.app, at: .top)
        case "About & health", "overview", "Host monitor": choose(.app, at: .health)
        case "Privacy & security": choose(.app, at: .privacy)
        case "Sessions & models": choose(.models, at: .top)
        case "Voice & shortcuts", "Voice", "Speech to text": choose(.models, at: .voice)
        case "Web Push devices": choose(.alerts, at: hasHub ? .devices : .top)
        case "Keyboard shortcuts": choose(.appearance, at: .shortcuts)
        case "Schedules", "Scheduler": choose(hasHub ? .schedules : .app, at: .top)
        case "Preview features": choose(.appearance, at: hasHub ? .previews : .top)
        default:
            guard let page = SettingPage(rawValue: name) else { return }
            choose(page.hubOnly && !hasHub ? .app : page, at: .top)
        }
    }
    private func close() {
        guard presentation.pending == nil, desk.profilePrompt == nil else { return }
        if dirty {
            presentation.pending = HubAdminConfirmation(title: "Discard unsaved changes?",
                message: "Leave \(selected.rawValue) without saving the edits on this page?",
                button: "Discard & close", destructive: true, requiresHub: false) { desk.closeSettings() }
        } else { desk.closeSettings() }
    }

    var body: some View {
        GeometryReader { bounds in
            let size = bounds.size
            let width = min(size.width, max(740, min(1040, size.width - 64)))
            let height = min(size.height, max(480, min(760, size.height - 64)))
            let radius: CGFloat = width == size.width ? 0 : 16
            ZStack {
                Color.black.opacity(scheme.colorScheme == .dark ? 0.48 : 0.34)
                    .contentShape(Rectangle()).onTapGesture(perform: close)
                    .accessibilityHidden(true)
                surface
                    .frame(width: width, height: height)
                    .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: radius, style: .continuous)
                        .strokeBorder(p.strongLine).allowsHitTesting(false))
                    .shadow(color: .black.opacity(0.24), radius: 22, y: 8)
                    .accessibilityElement(children: .contain).accessibilityAddTraits(.isModal)
                    .sampleFrame("settingsSurface")
            }.frame(width: size.width, height: size.height)
        }
    }

    private var surface: some View {
        GeometryReader { bounds in
            let compact = bounds.size.width < 740
            let concealed = !search.isEmpty || (compact && browsing)
            HStack(spacing: 0) {
                if !compact {
                    sidebar.frame(width: min(268, max(222, bounds.size.width * 0.26)))
                        .background(p.rail).overlay(alignment: .trailing) { p.line.frame(width: 1) }
                }
                ZStack(alignment: .topLeading) {
                    // Keep an edited form alive behind search; never mount a page just to index it.
                    if mounted && (!concealed || dirty) {
                        VStack(alignment: .leading, spacing: 0) {
                            heading(compact)
                            if let error = desk.session.storageError { FluidNotice(text: error).padding(.horizontal, 20) }
                            detail
                        }.environment(\.settingsPageVisible, !concealed && space.ready)
                            .opacity(concealed ? 0 : 1).disabled(concealed)
                            .accessibilityHidden(concealed).allowsHitTesting(!concealed)
                    }
                    if compact && browsing { sidebar.background(p.rail) }
                    else if !search.isEmpty { results }
                }.frame(minWidth: 0, maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .background(p.page)
            }.disabled(presentation.pending != nil).accessibilityHidden(presentation.pending != nil)
            .onChange(of: compact) { if !compact { browsing = false } }
            .onAppear { searchFocus = !compact }
            .onChange(of: concealed) { presentation.reset() }
            .onKeyPress(keys: ["f"]) { press in
                guard presentation.pending == nil, press.modifiers == .command else { return .ignored }
                if compact { browsing = true }
                Task { @MainActor in await Task.yield(); searchFocus = true }
                return .handled
            }
            .overlay {
                if let change = presentation.pending {
                    SettingsConfirmation(change: change, space: space).id(change.id).sampleFrame("settingsConfirmation")
                }
            }
        }
        .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
        .v2Surface()
        .disabled(!desk.offers.isEmpty)
        .environment(presentation)
        .onPreferenceChange(SettingsEdits.self) { [dirty = $dirty] in dirty.wrappedValue = $0 }
        .onAppear {
            if desk.settingsRoute != nil { route() }
            else if !mounted { show(hasHub && space.ready ? .models : .app) }
            mounted = true
        }
        .onChange(of: desk.settingsRoute) { route() }
        .onDisappear { presentation.reset() }
        .onChange(of: desk.session.ticket) {
            presentation.schedulerSupported = nil
            show(.app)
        }
        .onChange(of: space.lastRefresh, initial: true) {
            let catalog = editorCatalog
            if let target = presentation.pending?.folderTarget,
               catalog?.settingsProfile != lastCatalog?.settingsProfile ||
               catalog?.choices.contains(where: { $0.id == target }) != true {
                presentation.reset()
            }
            lastCatalog = catalog
        }
        .onChange(of: space.data.settings?.revision) {
            lastCatalog = editorCatalog
            if presentation.pending?.requiresHub == true { presentation.reset() }
        }
        .onChange(of: scheduler) {
            if hasHub && !scheduler && selected == .schedules && !dirty { show(.appearance, at: .previews) }
        }
        .onChange(of: hubOwner) { previous, _ in
            lastCatalog = editorCatalog
            guard previous != nil else { return }
            presentation.schedulerSupported = nil
            if selected.hubOnly { show(.app) }
            else { presentation.reset() }
        }
        .onChange(of: space.ready) {
            if !space.ready && presentation.pending?.requiresHub != false { presentation.reset() }
        }
        #if DEBUG
        .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
            guard ConnectedSweep.endpoint != nil, let route = event.object as? String else { return }
            if route == "search" { browsing = desk.shellWidth < 740; query = "model" }
            else { navigate(route) }
        }
        #endif
    }

    private var results: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    Text("Search results").font(.title2.weight(.semibold))
                    Spacer()
                    Button("Close settings", systemImage: "xmark", action: close)
                        .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon))
                }.sampleFrame("settingsTitle")
                if pages.isEmpty { Text("Try another category or field label.").foregroundStyle(p.muted) }
                ForEach(pages) { page in
                    Button { choose(page) } label: {
                        V2Card(title: page.rawValue, badge: hasHub ? page.scope : "This Mac") {
                            Text(verbatim: matches(page).joined(separator: " · "))
                                .font(.callout).foregroundStyle(p.muted)
                        }.contentShape(Rectangle())
                    }.buttonStyle(.plain)
                }
            }.frame(maxWidth: 880, alignment: .leading).padding(20)
        }
    }

    private var sidebar: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                Text("Settings").font(.system(size: 18, weight: .semibold)).padding(.leading, 6)
                Spacer()
                if browsing {
                    Button("Close settings", systemImage: "xmark", action: close)
                        .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon))
                        .keyboardShortcut(query.isEmpty ? .cancelAction : nil)
                }
            }
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass").foregroundStyle(p.muted)
                TextField("Search settings", text: $query).textFieldStyle(.plain).focused($searchFocus)
                    .onSubmit { if let page = pages.first { choose(page) } }
                    .onExitCommand {
                        if !query.isEmpty { query = "" }
                        else { close() }
                    }
                if !query.isEmpty {
                    Button("Clear search", systemImage: "xmark.circle.fill") { query = "" }
                        .labelStyle(.iconOnly).buttonStyle(.plain)
                        .keyboardShortcut(.cancelAction).sampleFrame("settingsClearSearch")
                }
            }.v2Field().sampleFrame("settingsSearch")
            ScrollView {
                VStack(spacing: 3) {
                    ForEach(pages) { page in
                        let active = page == selected && search.isEmpty
                        Button { choose(page) } label: {
                            HStack(spacing: 10) {
                                Image(systemName: page.icon).font(.system(size: 15))
                                    .frame(width: 22).foregroundStyle(active ? p.text : p.strongText)
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(page.rawValue).font(.system(size: 13, weight: .semibold))
                                    Text(hasHub ? page.scope : "This Mac").font(.caption).foregroundStyle(p.muted)
                                }
                                Spacer(minLength: 0)
                                if browsing { Image(systemName: "chevron.right").foregroundStyle(p.muted) }
                                else if active { Circle().fill(p.green).frame(width: 6, height: 6) }
                            }.padding(.horizontal, 9).padding(.vertical, 8)
                                .background(active ? p.soft : .clear, in: RoundedRectangle(cornerRadius: 8))
                                .contentShape(Rectangle())
                        }.buttonStyle(.plain).accessibilityAddTraits(active ? .isSelected : [])
                    }
                    if pages.isEmpty {
                        Text("No matching settings").foregroundStyle(p.muted).padding(.vertical)
                        Button("Clear search") { query = "" }
                    }
                }
            }
            HStack(spacing: 7) {
                Circle().fill(hasHub && space.ready ? p.green : p.muted).frame(width: 7, height: 7)
                Text(verbatim: desk.profile.name).fontWeight(.medium).lineLimit(1)
                Text(hasHub ? (space.ready ? "Connected" : "Offline") : "Local").foregroundStyle(p.muted)
            }.font(.callout).padding(.horizontal, 6)
        }.padding(.horizontal, 12).padding(.vertical, 18)
    }

    private func heading(_ compact: Bool) -> some View {
        HStack(spacing: 10) {
            if compact {
                Button("All settings", systemImage: "chevron.left") { browsing = true }
                    .keyboardShortcut(.cancelAction)
                    .controlSize(.small).sampleFrame("allSettings")
            }
            VStack(alignment: .leading, spacing: 5) {
                if !compact { Text("Settings  /  \(selected.rawValue)").font(.caption).foregroundStyle(p.muted) }
                Text(selected.rawValue).font(.system(size: compact ? 18 : 21, weight: .semibold))
                    .lineLimit(1).minimumScaleFactor(0.85)
                Text(hasHub ? selected.scope : "This Mac").font(.caption).foregroundStyle(p.muted)
            }
            Spacer()
            Button("Close settings", systemImage: "xmark", action: close)
                .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon)).help("Close settings")
                .keyboardShortcut(compact || !query.isEmpty ? nil : .cancelAction)
                .sampleFrame("settingsClose")
        }.sampleFrame("settingsTitle").padding(.horizontal, 20).padding(.vertical, compact ? 12 : 18)
    }

    private var detail: some View {
        ScrollViewReader { reader in
            Group {
                if selected == .app {
                    ProfileSettings(desk: desk, form: desk.form) {
                        appDetails
                    }.id(ObjectIdentifier(desk.form))
                } else {
                    ScrollView {
                        VStack(alignment: .leading, spacing: 10) {
                            Color.clear.frame(height: 0).id(SettingAnchor.top)
                            if selected != .models { localCards.disabled(desk.session.storageError != nil) }
                            hubPreferences
                            if selected == .models { localCards }
                        }
                        .padding(.horizontal, 20).padding(.bottom, 20)
                        .frame(minWidth: 0, maxWidth: 880, alignment: .leading)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    }.id(selected)
                }
            }
            .task(id: jump) {
                await Task.yield()
                guard !Task.isCancelled else { return }
                reader.scrollTo(anchor, anchor: .top)
            }
        }
    }

    @ViewBuilder private var hubPreferences: some View {
        if let catalog = editorCatalog {
            let defaults = selected == .models || selected == .folders
            if !space.ready {
                FluidNotice(text: "Hub unavailable. Shared settings are read-only until the connection recovers.")
            } else if defaults && space.data.settings == nil && catalog.settings != nil {
                FluidNotice(text: "Shared settings are temporarily unavailable. Your edits are read-only until settings refresh.")
            }
            HubPreferences(desk: desk, page: selected, anchor: anchor,
                           settings: defaults || missingRoster ? catalog.settings : space.data.settings,
                           computers: catalog.computers, choices: catalog.choices).id(catalog.settingsProfile).id(catalog.owner)
        }
    }

    @ViewBuilder private var appDetails: some View {
        VStack(alignment: .leading, spacing: 10) {
            hubPreferences
            V2Card(title: "About this app", badge: "This Mac") {
                HStack {
                    BrandTile(size: 32)
                    Text("Agentic Remote").fontWeight(.medium)
                    Spacer(minLength: 4)
                    if let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String {
                        Text(verbatim: version).foregroundStyle(p.muted)
                    }
                }
                if !hasHub { Text("Connect to a native hub to see its health and host history.").foregroundStyle(p.muted) }
            }
        }.id(SettingAnchor.health)
        localCards
    }

    private var shortcuts: some View {
        V2Card(title: "Keyboard shortcuts", badge: "This Mac") {
            ForEach([("Search sessions", "⌘F"), ("New session", "⌘N"), ("Sessions / tasks", "⌃⌘S / ⌥T"),
                     ("Open session in sidebar order", "⌘1–9"), ("Switch saved profile", "⌥⌘1–9"),
                     ("Knowledge / expand or dock", "⌥K / ⌥⇧K"), ("Refresh / focus message", "⌘R / ⌘L"),
                     ("Send / new line", "Return / ⇧Return"), ("Queue session message", "⌘Return"),
                     ("Oracle / inspector", "⌥⌘O / ⌃⌘I"), ("Dictate Oracle draft", "⇧⌘Space")], id: \.0) { item in
                LabeledContent(item.0) { Text(item.1).monospaced().foregroundStyle(p.strongText) }
            }
        }
    }

    @ViewBuilder private var localCards: some View {
        let ticket = desk.session.ticket
        let profile = desk.profile
        switch selected {
        case .appearance:
            V2Card(title: "Appearance", badge: "Profile") {
                HStack(spacing: 8) {
                    ForEach(Profile.Appearance.allCases, id: \.self) { option in
                        let active = option == profile.appearance
                        Button {
                            desk.preference(\.appearance).wrappedValue = option
                        } label: {
                            HStack(spacing: 7) {
                                Image(systemName: active ? "checkmark.circle.fill" : "circle").foregroundStyle(active ? p.green : p.muted)
                                RoundedRectangle(cornerRadius: 4)
                                    .fill(LinearGradient(colors: option == .system ? [Color(rgb: 0x202731), .white] :
                                        [option == .light ? .white : Color(rgb: 0x202731)], startPoint: .topLeading, endPoint: .bottomTrailing))
                                    .frame(width: 22, height: 19)
                                    .overlay(RoundedRectangle(cornerRadius: 4).strokeBorder(p.strongLine))
                                Text(option.rawValue).fontWeight(.medium).lineLimit(1)
                            }.frame(maxWidth: .infinity, minHeight: 40)
                                .background(active ? p.green.opacity(0.08) : p.page, in: RoundedRectangle(cornerRadius: 7))
                                .overlay(RoundedRectangle(cornerRadius: 7).strokeBorder(active ? p.green : p.line))
                                .contentShape(Rectangle())
                        }.buttonStyle(.plain).accessibilityAddTraits(active ? .isSelected : [])
                    }
                }.sampleFrame("profileAppearance")
                Text("System follows macOS. This selection applies only to \(profile.name).").foregroundStyle(p.muted)
            }
            AppearanceSettings(desk: desk)
            V2Card(title: "Menu bar & Dock", badge: "Profile") {
                Toggle("Show Agentic Remote in the menu bar", isOn: desk.preference(\.showMenu))
                Toggle("Badge the Dock for sessions that need you", isOn: desk.preference(\.badge))
            }
            shortcuts.id(SettingAnchor.shortcuts)
        case .alerts:
            V2Card(title: "Mac alerts", badge: "Profile") {
                Toggle("Notify me when a session needs attention", isOn: Binding(get: { desk.profile.alerts }, set: {
                    desk.setAlerts($0, from: ticket)
                })).disabled(desk.permissionTask != nil)
                Text("macOS permission applies to the app. Alerts need an open window and respect session mutes and the hub’s notification scope. For alerts after quitting, set up Safari Web Push on this hub.").foregroundStyle(p.muted)
                if let message = desk.notificationMessage { Notice(text: message) }
            }
        case .models:
            ASRSettings(space: space).id(space.epoch).sampleFrame("settingsASR").id(SettingAnchor.voice)
            V2Card(title: "Dictation", badge: "On device") {
                Text("For Apple dictation, choose a language at the microphone and install its speech model if needed. Audio stays on this Mac. Stop recording to edit the text before sending.")
            }
        case .app:
            V2Card(title: "Encrypted drafts", badge: "This Mac") {
                if !space.recoveredDrafts.isEmpty { RecoveredDrafts(space: space).id(space.epoch) }
                Text("Draft text is encrypted on this Mac per profile and hub. Credentials, transcripts, partial dictation and audio aren’t saved with it. Don’t include secrets in drafts.")
                Button("Forget drafts for \(profile.name)…", role: .destructive) {
                    presentation.pending = HubAdminConfirmation(title: "Forget drafts for \(profile.name)?",
                        message: "This deletes all saved drafts in this profile, including pending text across hubs.",
                        button: "Forget Drafts", destructive: true, requiresHub: false) {
                            guard profile.id == desk.profile.id, ticket == desk.session.ticket, !space.busy else { return }
                            do { try space.forgetDrafts(profile: profile.id) } catch { desk.showError(error) }
                    }
                }.disabled(space.busy)
            }.id(SettingAnchor.privacy)
            V2Card(title: "Connections & consent") {
                Text("Confirming an upload stores a copy on the selected computer or Oracle hub. Sending the draft is separate. Decisions require confirmation and use the hub API, not biometric signatures.")
                SettingsDisclosure(title: "Sign-in & browser access") {
                    Text("Dev Tunnels uses Microsoft’s signed CLI and your external browser. The app keeps its grant in memory. Other gateways can use a private WebKit session. Browser handoff includes hub and session identifiers, never a credential.")
                }
            }
        default: EmptyView()
        }
    }
}

private struct HubPreferences: View {
    let desk: Desk
    let page: SettingPage
    let anchor: SettingAnchor
    let settings: HubSettings?
    let computers: [Computer]
    let choices: [SettingsComputer]
    @Environment(SettingsPresentation.self) private var presentation
    @LocalState private var savedRevision: Int?
    @Environment(\.v2Scheme) private var scheme
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    private var local: AdminComputer? {
        let locals = space.data.computers.filter(\.isLocal)
        guard locals.count == 1, let row = locals.first, space.data.current(row.id) else { return nil }
        return space.adminComputer(row.id)
    }

    var body: some View {
        let epoch = space.epoch
        VStack(alignment: .leading, spacing: 12) {
            if let error = space.actionError { Notice(text: error) }
            if let savedRevision, savedRevision == space.data.settings?.revision {
                Label("Saved to hub", systemImage: "checkmark.circle").foregroundStyle(p.green)
            }
            if let settings {
                switch page {
                case .appearance:
                    preference(.appearance, settings, epoch, explanation: "Shared by web clients. This Mac uses the appearance selected above.")
                        .id(SettingAnchor.webAppearance)
                case .models:
                    preference(.sessionSort, settings, epoch, explanation: "Apply this order to the session list across the hub.")
                        .disabled(space.data.settings == nil)
                    NewSessionDefaults(space: space, settings: settings, choices: choices, confirm: confirm)
                        .disabled(space.data.settings == nil)
                case .folders:
                    V2Card(title: "Starting folders", badge: "Synced") {
                        Text("Choose the initial path for new sessions on each computer. Existing sessions keep their working folders.")
                            .foregroundStyle(p.muted)
                        // A listing timeout removes launch authority, not the pairing that owns an edit.
                        ForEach(computers) { machine in
                            let available = space.launchTarget(machine) != nil && !machine.options.isEmpty
                            FolderDefault(computer: machine, available: available, settings: settings, epoch: epoch, confirm: confirm)
                                .id(machine.lifecycleGeneration).disabled(!available)
                        }
                    }.disabled(space.data.settings == nil)
                case .oracle:
                    preference(.oracleResponseStyle, settings, epoch, explanation: "How Oracle responds across this hub.")
                case .alerts:
                    preference(.notificationScope, settings, epoch, explanation: "Choose which events can trigger notifications on your devices.")
                default: EmptyView()
                }
            } else if [.appearance, .models, .folders, .oracle, .alerts].contains(page) {
                Notice(text: "This hub didn’t return compatible shared settings. Editing is unavailable.")
            }
            switch page {
            case .machines:
                ComputerManagement(space: space)
            case .skills:
                ComputerSkillsSettings(space: space)
            case .oracle:
                if let local, local.copilot {
                    V2Card(title: "Model & reasoning", badge: "This hub") {
                        ComputerAdminOracle(space: space, hub: local).id(local)
                    }
                }
                if let local, space.data.settings != nil {
                    V2Card(title: "Audio computers", badge: "Web only") {
                        Text("Choose where the web app sends audio. Mac dictation stays on this device.").foregroundStyle(p.muted)
                        SettingsDisclosure(title: "Conversation & web dictation", reveal: anchor == .audio) {
                            ComputerAdminVoice(space: space, hub: local)
                        }
                    }.id(local).id(SettingAnchor.audio)
                }
            case .models:
                if let local {
                    V2Card(title: "Web speech", badge: "Web only") {
                        Text("These transcription models are separate from dictation on this Mac.").foregroundStyle(p.muted)
                        SettingsDisclosure(title: "Speech to text models", reveal: anchor == .webSpeech) {
                            ComputerAdminSpeech(space: space, hub: local)
                        }
                    }.id(local).id(SettingAnchor.webSpeech)
                }
            case .appearance:
                V2Card(title: "Preview features", badge: "Synced") {
                    SettingsDisclosure(title: "Optional panels", reveal: anchor == .previews) {
                        HubReportSettings(space: space, page: page, revision: settings?.revision)
                    }
                }.id(SettingAnchor.previews)
            case .app, .alerts, .schedules:
                HubReportSettings(space: space, page: page, revision: settings?.revision).id(SettingAnchor.devices)
            case .folders: EmptyView()
            }
        }.disabled(space.busy || !space.ready || space.actionUncertain)
    }

    private func confirm(_ value: SharedConfirmation) {
        var folderTarget: Target?
        if case .folder(let machine, _) = value.edit {
            guard let target = space.launchTarget(machine) else { return }
            folderTarget = target
        }
        presentation.pending = HubAdminConfirmation(title: "Update shared defaults?",
            message: value.title, button: "Apply to hub", folderTarget: folderTarget) {
                await apply(value.edit, settings: value.base, epoch: value.epoch)
            }
    }

    private func apply(_ edit: SharedEdit, settings: HubSettings, epoch: UUID) async {
        guard space.epoch == epoch, space.ready, !space.busy, !space.actionUncertain,
              settings.profileId == space.data.settings?.profileId, settings.revision == space.data.settings?.revision else { return }
        if case .folder(let machine, _) = edit, space.launchTarget(machine) == nil { return }
        savedRevision = nil
        if await space.changeSetting(edit, base: settings, epoch: epoch), epoch == space.epoch {
            savedRevision = space.data.settings?.revision
        }
    }

    private func preference(_ key: HubSetting, _ settings: HubSettings, _ epoch: UUID,
                            explanation: String) -> some View {
        let current = key.current(settings.values)
        return V2Card(title: key.label, badge: "Synced") {
            Text(explanation).font(.callout).foregroundStyle(p.muted)
            HStack(spacing: 6) {
                ForEach(key.options, id: \.self) { value in
                    let chosen = current == value
                    Button {
                        guard !chosen else { return }
                        let scope = presentation.scope
                        Task {
                            guard scope == presentation.scope else { return }
                            await apply(.value(key, value), settings: settings, epoch: epoch)
                        }
                    } label: {
                        Text(value.capitalized).font(.system(size: 12.5, weight: .medium)).lineLimit(1)
                            .minimumScaleFactor(0.86).frame(minWidth: 0, maxWidth: .infinity, minHeight: 32)
                            .foregroundStyle(chosen ? p.green : p.strongText)
                            .background(chosen ? p.green.opacity(0.09) : p.page, in: RoundedRectangle(cornerRadius: 8))
                            .overlay(RoundedRectangle(cornerRadius: 8).strokeBorder(chosen ? p.green : p.line))
                            .contentShape(Rectangle())
                    }.buttonStyle(.plain).accessibilityAddTraits(chosen ? .isSelected : [])
                }
            }.sampleFrame("setting." + key.rawValue)
        }
    }
}

private struct FolderDefault: View {
    let computer: Computer
    let available: Bool
    let settings: HubSettings
    let epoch: UUID
    let confirm: (SharedConfirmation) -> Void
    @LocalState private var edit: String?
    @LocalState private var original: HubSettings?
    private var saved: String { settings.values.newSessionFolders?[computer.id] ?? "" }
    #if DEBUG
    @Environment(\.isEnabled) private var enabled
    #endif
    private func review(_ path: String) {
        guard available else { return }
        confirm(SharedConfirmation(title: "Start new sessions in \(path) on \(computer.name) across this hub?",
            edit: .folder(computer, path), base: original ?? settings, epoch: epoch))
    }
    var body: some View {
        if available || edit != nil { fields }
    }
    private var fields: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(verbatim: computer.name).fontWeight(.medium)
            if !available {
                Text("Waiting for this computer. Your edit is read-only.").font(.caption)
            }
            HStack {
                TextField("Path on \(computer.name)", text: Binding(get: { edit ?? saved }, set: {
                    if original == nil { original = settings }
                    edit = $0
                }))
                let path = (edit ?? saved).trimmingCharacters(in: .whitespacesAndNewlines)
                Button("Save…") { review(path) }
                    .disabled(path == saved || path.isEmpty || original?.revision != settings.revision)
            }
            if let original, original.revision != settings.revision, edit != saved {
                Text("Hub settings changed. Review the current folder before saving.").font(.caption)
                Button("Reload folder") { edit = nil; self.original = nil }
            }
        }.onChange(of: saved) {
            if edit?.trimmingCharacters(in: .whitespacesAndNewlines) == saved { edit = nil; original = nil }
        }.preference(key: SettingsEdits.self, value: edit != nil && edit != saved)
        #if DEBUG
        .background {
            if ConnectedSweep.background {
                WindowProbe(key: "folder.\(computer.id).\(edit == nil ? "saved" : enabled ? "edited" : "disabled")")
                    .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
                        if event.object as? String == "reviewFolder.\(computer.id)", let edit, enabled {
                            review(edit)
                        }
                        guard event.object as? String == "editFolder" else { return }
                        original = settings
                        edit = "/field-notes/unsaved"
                    }
            }
        }
        #endif
    }
}

private struct NewSessionDefaults: View {
    let space: Workspace
    let settings: HubSettings
    let choices: [SettingsComputer]
    let confirm: (SharedConfirmation) -> Void
    @Environment(\.settingsPageVisible) private var visible

    private struct Catalog: Hashable {
        let provider: String
        let target: Target
    }
    @LocalState private var models = [Catalog: [RuntimeModel]]()
    @LocalState private var loading = false

    var body: some View {
        let available = ["copilot", "claude"].compactMap { provider -> Catalog? in
            guard let choice = choices.first(where: { $0.machine.options.contains(provider) }) else { return nil }
            return Catalog(provider: provider, target: choice.id)
        }
        V2Card(title: "New sessions", badge: "Synced") {
            Text("These defaults apply to new sessions. Current sessions don’t change.").foregroundStyle(.secondary)
            if available.isEmpty { Text("No responding provider.").foregroundStyle(.secondary) }
            ForEach(available, id: \.self) { catalog in
                if let machine = choices.first(where: { $0.id == catalog.target })?.machine {
                    Divider()
                    RuntimeDefaults(space: space, machine: machine, provider: catalog.provider, settings: settings,
                                    initialModels: models[catalog], confirm: confirm)
                }
            }
        }.disabled(loading)
            .task(id: visible && space.data.settings != nil ? available : []) {
                // Workspace serializes actions. Read the two catalogs in sequence, only on this page.
                guard visible, space.data.settings != nil, !available.isEmpty else { return }
                loading = true
                defer { loading = false }
                for catalog in available where models[catalog] == nil {
                    guard !Task.isCancelled, !space.busy, space.ready, !space.actionUncertain,
                          let machine = space.choices.first(where: { space.launchTarget($0) == catalog.target }) else { return }
                    let result = await space.models(machine, provider: catalog.provider)
                    guard !Task.isCancelled, space.launchTarget(machine) == catalog.target else { return }
                    models[catalog] = result
                    if space.actionError != nil { return }
                }
            }
    }
}

private struct RuntimeDefaults: View {
    let space: Workspace
    let machine: Computer
    let provider: String
    let settings: HubSettings
    let initialModels: [RuntimeModel]?
    let confirm: (SharedConfirmation) -> Void
    @LocalState private var models = [RuntimeModel]()
    @LocalState private var runtime = RuntimeChoice()
    @LocalState private var loaded = false
    @LocalState private var base: HubSettings?
    @Environment(SettingsPresentation.self) private var presentation

    private func differs(from settings: HubSettings) -> Bool {
        let original = settings.runtime(provider, available: models)
        return runtime.model != original.model || runtime.reasoningEffort != original.reasoningEffort ||
            runtime.contextTier != original.contextTier || runtime.mode != original.mode
    }
    private var changed: Bool { loaded && differs(from: base ?? settings) }

    private func install(_ catalog: [RuntimeModel]) {
        models = catalog
        runtime = settings.runtime(provider, available: catalog)
        base = settings
        loaded = true
    }

    private func reload() async {
        let scope = presentation.scope
        guard let target = space.launchTarget(machine) else { return }
        let catalog = await space.models(machine, provider: provider)
        guard scope == presentation.scope, space.launchTarget(machine) == target else { return }
        install(catalog)
    }

    var body: some View {
        let saved = settings.values.newSessionRuntimes?[provider]
        let epoch = space.epoch
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(provider == "copilot" ? "GitHub Copilot" : "Claude Agent").fontWeight(.semibold)
                Spacer()
                Button(loaded ? "Reload models" : "Load models", systemImage: "arrow.clockwise") {
                    if changed {
                        presentation.pending = HubAdminConfirmation(title: "Reload models for \(provider)?",
                            message: "Discard your unsaved runtime choices and reload the current defaults.",
                            button: "Discard & reload", destructive: true) { await reload() }
                    } else {
                        let scope = presentation.scope
                        Task {
                            guard scope == presentation.scope, epoch == space.epoch else { return }
                            await reload()
                        }
                    }
                }.controlSize(.small)
            }
            if models.isEmpty {
                HStack {
                    Image(systemName: "cpu")
                    Text(verbatim: saved?.model ?? "Provider default").lineLimit(1).truncationMode(.middle)
                    Spacer()
                    Text(saved?.mode == "plan" ? "Plan" : "Interactive").font(.callout)
                }.v2Field()
                Text(loaded ? "No compatible models returned by \(machine.name)." : "Model catalog on \(machine.name)")
                    .font(.caption).foregroundStyle(.secondary)
            } else {
                runtimeFields
                Button("Save runtime…") {
                    confirm(SharedConfirmation(title: "Save \(runtime.model ?? "") · \(runtime.reasoningEffort ?? "default") effort · \(runtime.contextTier) context · \(runtime.mode) mode for \(provider) on this hub?",
                        edit: .runtime(machine, provider, runtime), base: base ?? settings, epoch: epoch))
                }.disabled((!changed && saved?.mode != "autopilot") || runtime.model == nil ||
                           runtime.mode == "autopilot" || base?.revision != settings.revision)
                if base?.revision != settings.revision {
                    Text("Hub settings changed. Reload models to review the new defaults.").font(.caption)
                }
            }
            if saved?.mode == "autopilot" || runtime.mode == "autopilot" {
                Text("Autopilot requires confirmation at launch. It isn’t applied from shared settings.")
                    .font(.caption).foregroundStyle(.secondary)
            }
        }.preference(key: SettingsEdits.self, value: changed)
            .onChange(of: initialModels != nil, initial: true) {
                if !loaded, let initialModels { install(initialModels) }
            }
            .onChange(of: settings.revision) {
                if loaded && (!changed || !differs(from: settings)) { install(models) }
            }
    }

    @ViewBuilder private var runtimeFields: some View {
        let selection = Binding<String?>(get: { runtime.model }, set: { next in
            let model = models.first { $0.id == next }
            if model?.reasoningEfforts.contains(runtime.reasoningEffort ?? "") != true { runtime.reasoningEffort = nil }
            if model?.contextTiers.contains(runtime.contextTier) != true { runtime.contextTier = "default" }
            runtime.model = next
        })
        SettingsChoice(title: "Model", selection: selection, options: models.map { Optional($0.id) }) { id in
            models.first { $0.id == id }?.name ?? "Provider default"
        }
        if let model = models.first(where: { $0.id == runtime.model }) {
            if !model.reasoningEfforts.isEmpty {
                SettingsChoice(title: "Reasoning effort", selection: $runtime.reasoningEffort,
                               options: [nil] + model.reasoningEfforts.map { Optional($0) }) { $0?.capitalized ?? "Default" }
            }
            if model.contextTiers.contains("long_context") {
                SettingsChoice(title: "Context size", selection: $runtime.contextTier, options: ["default", "long_context"]) {
                    $0 == "long_context" ? "Long" : "Default"
                }
            }
        }
        SettingsChoice(title: "Agent mode", selection: $runtime.mode, options: ["interactive", "plan"]) { $0.capitalized }
    }
}

private struct RecoveredDrafts: View {
    let space: Workspace
    @Environment(SettingsPresentation.self) private var presentation
    @LocalState private var clipboardError = false
    var body: some View {
        SettingsDisclosure(title: "Unlisted drafts (\(space.recoveredDrafts.count))") {
            Text("These sessions or pairings are not currently listed. Nothing is sent or moved automatically.").font(.caption)
            ForEach(space.recoveredDrafts, id: \.self) { target in
                let text = space.draft(target)
                VStack(alignment: .leading, spacing: 4) {
                    Text(verbatim: target.key?.orderID ?? "Oracle").font(.caption.monospaced()).textSelection(.enabled)
                    Text(verbatim: String(text.prefix(180))).lineLimit(3)
                    HStack {
                        Button("Copy Text") {
                            guard space.recoveredDrafts.contains(target) else { return }
                            let board = NSPasteboard.general
                            board.clearContents()
                            clipboardError = !board.setString(text, forType: .string)
                        }
                        Button("Discard…", role: .destructive) {
                            presentation.pending = HubAdminConfirmation(title: "Delete this unlisted draft?",
                                message: "This removes the draft from this Mac. It can’t be undone.",
                                button: "Delete Draft", destructive: true, requiresHub: false) {
                                    guard !space.busy, space.recoveredDrafts.contains(target), space.draft(target) == text else { return }
                                    space.discardRecovered(target)
                                }
                        }
                    }.disabled(space.busy)
                }
            }
            if clipboardError { Text("Couldn’t copy draft text.") }
        }
    }
}
