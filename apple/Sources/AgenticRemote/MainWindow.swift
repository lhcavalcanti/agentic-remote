import SwiftUI
import AgenticKit

struct MainWindow: View {
    @Bindable var desk: Desk
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.openWindow) private var openWindow
    @Environment(\.scenePhase) private var phase
    @FocusState private var focus: Focus?
    private var space: Workspace { desk.space }
    @GestureState private var railChange: CGFloat = 0
    @GestureState private var readerChange: CGFloat = 0
    @LocalState private var restoreFocus: Focus?
    @LocalState private var settingsFocus: Focus?
    private var layout: PanelLayout { desk.layout }

    var body: some View {
        let prompt = desk.profilePrompt
        GeometryReader { geometry in
            Group {
            if !desk.offers.isEmpty {
                ConnectionOffers(desk: desk)
            } else if let login = desk.accessLogin, let origin = desk.profile.origin {
                AccessSignIn(origin: origin.url.absoluteString, installed: login.installed, selected: login.browser,
                             choose: { app in Task { await login.choose(app) } }, cancel: login.cancel)
            } else if let tunnel = desk.session.guide {
                TunnelSignIn(desk: desk, tunnel: tunnel).id(space.epoch)
            } else if let web = desk.web {
                HubWebView(desk: desk, web: web)
            } else {
                workspace(geometry.size)
            }
            }.id(desk.session.ticket.visit)
                .disabled(desk.showSettings).accessibilityHidden(desk.showSettings)
                .allowsHitTesting(!desk.showSettings)
                .overlay {
                    if desk.showSettings {
                        Preferences(desk: desk)
                    }
                }
        }
        .frame(minWidth: 540, minHeight: 360)
        .background { WorkspaceNumberKeys(desk: desk, ticket: desk.session.ticket) }
        .onChange(of: desk.session.ticket.visit) {
            focus = nil
            restoreFocus = nil
            settingsFocus = nil
        }
        .task(id: phase == .active && desk.offers.isEmpty ? space.epoch : nil) {
            guard phase == .active, desk.offers.isEmpty else { return }
            while !Task.isCancelled {
                await desk.session.restore()
                do { try await Task.sleep(for: .seconds(15)) } catch { return }
            }
        }
        #if DEBUG
        .onReceive(NotificationCenter.default.publisher(for: ResizeSweep.settingsRequested)) { _ in
            if desk.layoutDefaults == nil && (space.isSample || ConnectedSweep.endpoint != nil) { desk.openPreferences("Profiles") }
        }
        #endif
        .onAppear {
            desk.openMain = { openWindow(id: "sessions") }
            #if DEBUG
            if CommandLine.arguments.contains("--sample-preview"), ProcessInfo.processInfo.environment["SAMPLE_PROFILES"] == "1" {
                desk.openPreferences("Profiles")
            }
            #endif
        }
        .overlay(alignment: .top) {
            if let message = desk.alertError {
                HStack(spacing: 12) {
                    Notice(text: message)
                    Button("Dismiss", systemImage: "xmark") { desk.alertError = nil }
                        .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon))
                }.padding(10).frame(maxWidth: 540).v2Surface()
                    .clipShape(RoundedRectangle(cornerRadius: 12)).shadow(radius: 8).padding(14)
            }
        }
        .v2Confirm(prompt?.title ?? "", message: prompt?.message ?? "", presented: Binding(
            get: { prompt != nil && desk.profilePrompt?.id == prompt?.id },
            set: { if !$0 && desk.profilePrompt?.id == prompt?.id { desk.profilePrompt = nil } }
        ), action: prompt?.button ?? "", destructive: true) { prompt?.approve() }
        .onDisappear {
            desk.accessLogin?.cancel()
            desk.profilePrompt = nil
        }
    }

    private var scope: InspectorScope {
        var result: InspectorScope = []
        if desk.showSettings { return result }
        if desk.knowledgeShown { result.insert(.knowledge) }
        if desk.oracleShown { result.insert(.oracle) }
        if desk.showTasks { result.insert(.background) }
        if space.data.settings?.values.statusline?["enabled"] != false,
           space.data.settings?.values.statusline?["backgroundTasks"] != false,
           let detail = space.detail, detail.provider != "claude", space.data.capability(detail)?.supportsBackgroundTasks == true {
            result.insert(.taskSummary)
        }
        return result
    }

    private struct ReaderKey: Equatable {
        let profile: UUID
        let catalog: KnowledgeCatalogKey?
        let target: Target?
        let root: ReadingScope?
        let workspace: ReadingScope?
        let shown: Bool
        let binding: Int?
        let bindingFailed: Bool
    }

    private var readerKey: ReaderKey {
        let target = space.selection
        let profile = desk.profile.id
        return ReaderKey(profile: profile, catalog: KnowledgeCatalogKey(space, profile: profile),
                         target: target, root: target.flatMap { ReadingScope(space, $0, knowledge: true) },
                         workspace: target.flatMap { ReadingScope(space, $0, knowledge: false) },
                         shown: desk.knowledgeShown, binding: space.knowledge?.revision, bindingFailed: space.knowledgeError != nil)
    }

    private func workspace(_ size: CGSize) -> some View {
        let p = Palette(scheme)
        let space = desk.space
        let ticket = desk.session.ticket
        let profile = desk.profile
        let reader = readerKey
        let base = layout.geometry(size.width)
        let panes = layout.geometry(size.width, sidebar: railChange == 0 ? nil : base.sidebar + railChange,
                                    reader: readerChange == 0 ? nil : base.reader - readerChange)
        let compact = panes.compact
        let singleList = (compact || panes.sidebar == 0) && layout.page == .sessions
        let sessions = singleList || (!compact && panes.sidebar > 0)
        let inspector = layout.presentsInspector(size.width)
        let chat = !singleList && !(compact && inspector)
        let oracle = inspector && layout.tab == .oracle
        let top = compact ? 0 : panes.navigation + panes.sidebar
        let rail = singleList ? size.width : panes.sidebar > 0 ? panes.sidebar : 320
        let footerHeight: CGFloat = size.height < 600 ? 38 : 52
        let contentHeight = size.height - footerHeight
        return ZStack(alignment: .topLeading) {
            p.page
            if !compact && !singleList {
                NavigationRail(desk: desk, short: size.height < 445)
                    .frame(width: panes.navigation, height: size.height)
            }
            Sidebar(desk: desk, focus: $focus, compact: singleList, short: contentHeight < 360)
                .pane(visible: sessions, width: rail, height: contentHeight)
                .offset(x: singleList ? 0 : panes.navigation)
            RailFooter(desk: desk, condensed: size.height < 600, compact: singleList)
                .pane(visible: sessions, width: rail, height: footerHeight)
                .offset(x: singleList ? 0 : panes.navigation, y: contentHeight)
            VStack(spacing: 0) {
                chatHeader(compact: compact, width: panes.chat)
                conversation
            }.background(p.page).sampleFrame("chatColumn")
                .pane(visible: chat, width: panes.chat, height: size.height)
                .offset(x: top)
            Inspector(desk: desk, focus: $focus, compact: compact)
                .pane(visible: inspector, width: panes.reader > 0 ? panes.reader : 388, height: size.height)
                .offset(x: max(0, size.width - panes.reader))
            if !compact && !singleList && panes.sidebar > 0 {
                splitter(.sidebar, width: size.width, value: panes.sidebar, drag: $railChange)
                    .offset(x: top - 4)
            }
            if !compact && inspector && layout.mode == .docked {
                splitter(.reader, width: size.width, value: panes.reader, drag: $readerChange)
                    .offset(x: size.width - panes.reader - 4)
            }
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
        .clipped()
        .disabled(desk.showTasks)
        .accessibilityHidden(desk.showTasks)
        .overlay {
            if desk.showTasks, let target = space.selection {
                TaskPanel(desk: desk, target: target).id(target)
            }
        }
        .navigationTitle("Agentic Remote")
        .tint(p.green)
        .sheet(isPresented: $desk.newSession) { NewSession(desk: desk).id(space.epoch) }
        .sheet(isPresented: $desk.showPrevious) { PreviousSessions(desk: desk, epoch: space.epoch).id(space.epoch) }
        .onChange(of: space.selection) {
            desk.showTasks = false
            desk.sessionTool = nil
            layout.browsingFiles = false
            settingsFocus = nil
        }
        .onAppear {
            guard ticket == desk.session.ticket else { return }
            desk.nativeVisible = true
            desk.updated()
        }
        .onDisappear {
            guard ticket.visit == desk.session.ticket.visit else { return }
            desk.nativeVisible = false
            space.readerVisible = false
            space.oracleVisible = false
            desk.interruptVoice()
            space.cancelVoice()
            space.flushDrafts()
            desk.library.flush()
            NSApp.dockTile.badgeLabel = nil
        }
        .onChange(of: size.width, initial: true) { desk.shellWidth = size.width }
        #if DEBUG
        .onChange(of: focus, initial: true) { ResizeSweep.focus = focus }
        #endif
        .onChange(of: phase, initial: true) {
            if ticket == desk.session.ticket { space.readerVisible = phase == .active }
        }
        .onChange(of: desk.showSettings) { _, shown in
            if shown {
                settingsFocus = focus
                focus = nil
            } else if let saved = settingsFocus {
                settingsFocus = nil
                if saved == .oracle && oracle || saved == .search && sessions ||
                    chat && saved == desk.messageField {
                    desk.focus = saved
                }
            }
        }
        .onChange(of: oracle && phase == .active && !desk.showSettings && !desk.showTasks && !desk.newSession && !desk.showPrevious, initial: true) { _, shown in
            if ticket == desk.session.ticket { space.oracleVisible = shown }
        }
        .onChange(of: oracle && !desk.showSettings && !desk.showTasks && !desk.newSession && !desk.showPrevious) { _, shown in
            if !shown {
                desk.leaveOracle()
                if focus == .oracle { focus = chat && !oracle ? desk.messageField : nil }
            }
        }
        .onChange(of: chat && !desk.showSettings && !desk.showTasks && !desk.newSession && !desk.showPrevious, initial: true) { _, shown in
            guard ticket == desk.session.ticket else { return }
            space.chatCovered = !shown
            if !shown {
                if focus == .transcript { focus = nil }
                if focus == .session || focus == .side { restoreFocus = .session; focus = nil }
                if space.voice?.target.key != nil { space.voice?.leave() }
            } else if shown, restoreFocus == .session, desk.focus == nil, focus != .oracle {
                focus = desk.messageField
                restoreFocus = nil
            }
        }
        .onChange(of: desk.oracleFocusRequest) {
            guard oracle, chat, !desk.showSettings, !desk.showTasks else { return }
            focus = focus == .oracle ? desk.messageField : .oracle
        }
        .onChange(of: desk.focus) { _, requested in
            guard let requested else { return }
            Task { @MainActor in
                await Task.yield()
                guard ticket == desk.session.ticket, desk.focus == requested else { return }
                defer { desk.focus = nil }
                guard !desk.showSettings, !desk.showTasks,
                      requested != .oracle || desk.oracleShown, requested != .session || !space.chatCovered else { return }
                focus = requested == .session ? desk.messageField : requested
            }
        }
        .onChange(of: space.epoch) {
            focus = nil
            restoreFocus = nil
            settingsFocus = nil
            desk.clearWorkspaceUI()
            desk.updated()
        }
        .onChange(of: space.lastRefresh) { desk.updated(notify: true) }
        .onChange(of: space.error) { if space.error != nil { NSApp.dockTile.badgeLabel = nil } }
        .onReceive(NSWorkspace.shared.notificationCenter.publisher(for: NSWorkspace.didWakeNotification)) { _ in
            if space.origin != nil, !space.refreshing { Task { await space.refresh() } }
        }
        .onChange(of: profile.badge) { desk.updated() }
        .task(id: scope) {
            guard !Task.isCancelled, ticket == desk.session.ticket else { return }
            await space.showPanel(scope)
        }
        .task(id: reader) {
            guard !Task.isCancelled, ticket == desk.session.ticket, readerKey == reader else { return }
            if reader.target == nil {
                guard reader.catalog != nil, reader.shown else { desk.library.reset(); return }
            } else {
                if desk.library.scope?.owner.target != reader.target && space.detail == nil { desk.library.reset() }
                guard space.ready || desk.library.scope?.canDisplay(space) == true,
                      !reader.shown || space.isSample || space.knowledge != nil || space.knowledgeError != nil else { return }
            }
            await desk.library.activate(space: space, profile: reader.profile, defaults: space.isSample ? nil : desk.layoutDefaults,
                                        visible: reader.shown)
        }
        .task(id: space.eventsLive ? nil : space.activityTarget(oracle: false)) {
            if !space.eventsLive { await space.followActivity(space.activityTarget(oracle: false)) }
        }
        .task(id: space.eventsLive ? nil : space.activityTarget(oracle: true)) {
            if !space.eventsLive { await space.followActivity(space.activityTarget(oracle: true)) }
        }
    }

    private var conversation: some View {
        let ticket = desk.session.ticket
        let profile = desk.profile
        return VStack(spacing: 0) {
                if let error = desk.session.storageError { Notice(text: error).padding(12) }
                if let warning = desk.session.loginWarning { Notice(text: warning).padding(12) }
                if let problem = desk.session.restoreError { Notice(text: problem).padding(12) }
                if let warning = space.draftWarning {
                    HStack {
                        Notice(text: warning)
                        if space.archiveLocked {
                            Button("Disconnect…") { desk.request(.disconnect, from: ticket) }
                        } else { Button("Retry Save") { space.flushDrafts() } }
                        Button("Settings") { desk.openPreferences("App") }
                    }.padding(12)
                }
                if let problem = space.error { Notice(text: problem).padding(12) }
                if let problem = space.actionError {
                    HStack {
                        Notice(text: problem)
                        Button(space.actionUncertain ? "I checked delivery" : "Dismiss") { space.acknowledgeAction() }
                    }.padding(10)
                }
                if let key = space.selection?.key, let session = space.data.session(key) {
                    Conversation(desk: desk, row: session, focus: $focus)
                        .id(space.selection)
                } else if desk.session.reconnecting || space.resuming {
                    VStack {
                        ProgressView("Reconnecting to the hub…")
                        Button("Disconnect") { desk.request(.disconnect, from: ticket) }
                    }.frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if space.refreshing {
                    ProgressView("Connecting to the hub…").frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    ScrollView {
                      VStack(alignment: .leading, spacing: 16) {
                        HStack(spacing: 12) {
                            BrandTile(size: 42)
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Agentic Remote").font(.title2.bold())
                                Text(space.ready ? (space.data.sessions.isEmpty ? "No open sessions" : "Select a session") : profile.name)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        if space.ready {
                            Text(desk.revealed == nil ? "Open a conversation from the sidebar or start a new session." :
                                "Marked unread. Open the session again when you’re ready.")
                        }
                        else if let address = profile.address { Text(verbatim: address.absoluteString).textSelection(.enabled) }
                        else { Text("Save a hub in Settings → App, or explore the offline sample.") }
                        if space.ready { Button("New Session…", action: desk.start).buttonStyle(V2ButtonStyle(.primary)) }
                        else {
                            if profile.address != nil {
                                Button(profile.connectionTitle) {
                                    desk.request(.connect, from: ticket)
                                }.buttonStyle(V2ButtonStyle(.primary)).disabled(space.busy)
                            }
                            Button("Open Settings") { desk.openPreferences("Profiles") }
                            if profile.origin?.browserOnly == true {
                                Button("Open Web App", action: desk.handoff).disabled(desk.browserURL == nil)
                            } else if space.handoffOrigin != nil && profile.mode == .native {
                                Button("Sign In for Native") { desk.request(.signIn, from: ticket) }.disabled(space.busy)
                            }
                            if space.handoffOrigin != nil && profile.mode != .web && profile.origin?.browserOnly != true {
                                Button("Open Hub Web") { desk.request(.openWeb, from: ticket) }.disabled(space.busy)
                            }
                            if space.webURL != nil && profile.origin?.browserOnly != true { Button("Continue in Browser", action: desk.handoff) }
                            Button("Try Sample") { desk.request(.sample, from: ticket) }.disabled(space.busy)
                        }
                      }.padding(22).frame(maxWidth: 440, alignment: .leading).v2Surface()
                          .clipShape(RoundedRectangle(cornerRadius: 14)).padding(22)
                          .frame(maxWidth: .infinity)
                    }.defaultScrollAnchor(.center, for: .alignment)
                }
            }
            .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
    }

    private func chatHeader(compact: Bool, width: CGFloat) -> some View {
        let p = Palette(scheme)
        let row = space.selection?.key.flatMap(space.data.session)
        let visit = TranscriptClipboard.Visit(desk)
        return HStack(spacing: width < 490 ? 7 : 14) {
            if compact {
                Button("Sessions", systemImage: "sidebar.left", action: desk.toggleSidebar)
                    .labelStyle(.iconOnly).help("Toggle sessions (⌃⌘S)").sampleFrame("showSessions")
            }
            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 7) {
                    Text(verbatim: row?.title ?? "Agentic Remote").font(.system(size: 16, weight: .semibold))
                    if let row {
                        Circle().fill(row.tone(p)).frame(width: 7, height: 7)
                        if width > 515 { Text(row.stateName).font(.callout).foregroundStyle(row.tone(p)).fixedSize() }
                    }
                }
                Text(verbatim: subtitle).font(.system(size: 12)).foregroundStyle(p.muted).truncationMode(.middle)
            }.lineLimit(1).frame(minWidth: 0, maxWidth: .infinity, alignment: .leading).help(subtitle)
                .contextMenu { TranscriptClipboard.SessionValueActions(visit: visit) }
            if !desk.inspectorShown || compact {
                headerAction("Show inspector", "sidebar.right", wide: false, action: desk.toggleInspector)
                    .sampleFrame("showInspector")
            }
            if let row, let owner = space.selection {
                if space.supportsSideQuestions(owner) {
                    let asking = space.sideThread(owner).open
                    headerAction("Ask", "questionmark.bubble", wide: width >= 460, active: asking) { desk.toggleSide(owner) }
                        .disabled(!asking && (space.voice != nil || space.sending(owner)))
                        .accessibilityAddTraits(asking ? .isSelected : [])
                        .sampleFrame("askHeader")
                }
                if !space.isSample {
                    headerAction("Read later", "bookmark", wide: width >= 760, action: desk.markUnread)
                        .disabled(!space.canMarkUnread)
                }
                headerAction("New session", "plus", wide: false, action: desk.start).disabled(!space.ready)
                if !space.isSample {
                    SessionTools(space: space, row: space.detail ?? row, target: owner, desk: desk)
                }
            } else {
                headerAction("New session", "plus", wide: false, action: desk.start).disabled(!space.ready)
            }
        }.padding(.horizontal, width < 440 ? 10 : 18).frame(height: compact ? 61 : 72)
            .buttonStyle(.plain).foregroundStyle(p.strongText)
            .overlay(alignment: .bottom) { Divider() }
            .sampleFrame("header")
    }

    private func headerAction(_ title: String, _ icon: String, wide: Bool, active: Bool = false,
                              action: @escaping () -> Void) -> some View {
        let p = Palette(scheme)
        return Button(action: action) {
            HStack(spacing: 7) {
                Image(systemName: icon).font(.system(size: 16))
                if wide { Text(title).font(.system(size: 13)) }
            }.frame(minWidth: 27, minHeight: 32).fixedSize()
                .foregroundStyle(active ? p.green : p.strongText)
                .contentShape(Rectangle())
        }.accessibilityLabel(title).help(title)
    }

    private var subtitle: String {
        let mode = space.isSample ? "Offline sample" : desk.profile.name
        guard let row = space.selection?.key.flatMap(space.data.session) else { return "\(mode) · Sessions" }
        return "\(row.engine) · \(row.computerName) · \(row.cwd)"
    }
}

struct Sidebar: View {
    @Bindable var desk: Desk
    var focus: FocusState<Focus?>.Binding
    let compact: Bool
    let short: Bool
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var mute: HubSessionMute?
    private var space: Workspace { desk.space }
    private var filtering: Bool { !desk.search.isEmpty || desk.filter != .all }

    var body: some View {
        let p = Palette(scheme)
        let ticket = desk.session.ticket
        let list = desk.sidebarRows
        VStack(spacing: 0) {
            if compact {
                HStack(spacing: 8) {
                    if desk.session.items.count > 1 {
                        ProfilePicker(desk: desk, compact: true)
                        ProfileStrip(desk: desk)
                    } else {
                        BrandTile(size: 28)
                        ProfilePicker(desk: desk).frame(minWidth: 0)
                    }
                    Button("Back to chat", systemImage: "xmark") { desk.showChat() }
                        .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon)).help("Back to chat")
                }.padding(.bottom, short ? 2 : 8)
            } else if desk.session.items.count > 1 {
                ProfileStrip(desk: desk).padding(.bottom, short ? 4 : 10)
            }
            HStack(spacing: 8) {
                VStack(alignment: .leading, spacing: 1) {
                    HStack(alignment: .firstTextBaseline, spacing: 7) {
                        Text("Sessions").font(.system(size: 16, weight: .semibold))
                        Text("\(space.data.sessions.count)").font(.caption.monospacedDigit()).foregroundStyle(p.muted)
                    }.lineLimit(1).minimumScaleFactor(0.84)
                    if !short { Text("\(space.data.computers.filter(\.online).count)/\(space.data.computers.count) online").font(.caption).foregroundStyle(p.muted) }
                }
                Spacer()
                if space.ready {
                    if !space.isSample {
                        if space.data.categoryRevision >= 0 { CategoryMenu(desk: desk) }
                    }
                    Button(space.data.order.showHidden == true ? "Hide hidden sessions" : "Show hidden sessions",
                           systemImage: space.data.order.showHidden == true ? "eye" : "eye.slash") {
                        let next = space.data.order.showHidden != true
                        Task { if ticket == desk.session.ticket { await space.showHidden(next) } }
                    }.buttonStyle(.plain).labelStyle(.iconOnly).disabled(space.busy)
                        .help("Toggle hidden sessions for this hub")
                }
                if space.refreshing { ProgressView().controlSize(.small) }
                if space.address != nil {
                    Button("Refresh", systemImage: "arrow.clockwise") {
                        Task { if ticket == desk.session.ticket { await space.refresh() } }
                    }
                        .labelStyle(.iconOnly).buttonStyle(.plain).disabled(space.refreshing).help("Refresh (⌘R)")
                } else if desk.profile.address != nil {
                    Button("Connect") { desk.request(.connect, from: ticket) }
                        .controlSize(.small).disabled(space.busy)
                } else {
                    Button("Set Up Hub") { desk.openPreferences("Profiles") }.controlSize(.small)
                }
                if space.ready {
                    Button("New session", systemImage: "plus", action: desk.start)
                        .labelStyle(.iconOnly).buttonStyle(.plain).font(.system(size: 16))
                        .help("New session or open previous (⌘N)")
                }
            }.padding(.bottom, short ? 5 : 9)
            HStack(spacing: 6) {
                Image(systemName: "magnifyingglass").foregroundStyle(p.muted)
                TextField("Search sessions", text: $desk.search).textFieldStyle(.plain).focused(focus, equals: .search)
                if desk.search.isEmpty { Text("⌘F").font(.caption).foregroundStyle(p.muted) }
                else {
                    Button("Clear", systemImage: "xmark.circle.fill") { desk.search = "" }.buttonStyle(.plain).labelStyle(.iconOnly)
                }
            }.padding(short ? 5 : 8).background(p.page, in: RoundedRectangle(cornerRadius: 7))
                .overlay(RoundedRectangle(cornerRadius: 7).stroke(p.line))
            SessionFilters(desk: desk).padding(.vertical, short ? 4 : 8)
            Divider()
            ScrollViewReader { reader in
              ScrollView {
                LazyVStack(alignment: .leading, spacing: 4) {
                    ForEach(list.groups) { section in
                        categorySection(section, p, list)
                    }
                    ForEach(list.lanes) { lane in
                        let computer = lane.computer
                        let items = lane.rows
                        HStack(spacing: 5) {
                            Circle().fill(p.tone(for: computer.id)).frame(width: 8, height: 8)
                            Image(systemName: computer.isLocal ? "laptopcomputer" : "desktopcomputer")
                            Text(computer.name).fontWeight(.semibold).foregroundStyle(p.text).lineLimit(1)
                            Text(computer.isLocal ? "This hub" : "Paired").font(.caption).lineLimit(1).layoutPriority(-1)
                            Spacer(minLength: 0)
                            let available = space.data.current(computer.id)
                            Text(available ? "Online" : "Offline").font(.caption.weight(.medium))
                                .foregroundStyle(available ? p.green : p.muted).fixedSize()
                            Text("\(items.count)").font(.caption.monospacedDigit())
                        }.foregroundStyle(p.muted).padding(.top, 12).padding(.bottom, 3).padding(.horizontal, 6)
                        ForEach(items, id: \.key) { row in
                            sessionButton(row, p, list).id(row.key)
                        }
                    }
                    if list.noMatches {
                        Text("No matching sessions").foregroundStyle(p.muted).padding(.top, 20)
                        Button("Clear filters") { desk.search = ""; desk.filter = .all }
                    }
                  }.onChange(of: desk.revealed, initial: true) {
                      if let key = desk.revealed { reader.scrollTo(key, anchor: .center) }
                  }
                  .onChange(of: desk.scrollToSession) {
                      guard let key = desk.scrollToSession else { return }
                      reader.scrollTo(key, anchor: .center)
                      desk.scrollToSession = nil
                  }
                }
            }
        }.padding(.horizontal, 12).padding(.top, short ? 4 : 9).background(p.rail)
            .sheet(item: $mute) { HubAdminMuteSheet(space: space, mute: $0) }
    }

    @ViewBuilder private func categorySection(_ section: SidebarRows.Group, _ p: Palette, _ list: SidebarRows) -> some View {
        let category = section.category
        let members = section.members
        let shown = section.shown
        let ticket = desk.session.ticket
        let collapsed = section.collapsed
        let countsOnly = space.data.collapsedShows == "none"
        let selected = space.selection?.key
        let containsOpen = selected.map { category.sessions.contains($0.orderID) } == true
        let toggle = {
            Task { if ticket == desk.session.ticket { await space.collapse(category) } }
        }
        Button { _ = toggle() } label: {
            HStack(spacing: 5) {
                Image(systemName: collapsed ? "chevron.right" : "chevron.down")
                Text(category.name).fontWeight(.semibold).lineLimit(1)
                Spacer()
                if collapsed {
                    if section.attention > 0 { Text("◆ \(section.attention)").foregroundStyle(p.amber) }
                    if section.unread > 0 { Text("● \(section.unread)").foregroundStyle(p.blue) }
                    if members.contains(where: { $0.status == "running" }) { Image(systemName: "circle.dotted") }
                }
                if !collapsed || countsOnly { Text("\(members.count)").font(.caption) }
            }.foregroundStyle(containsOpen && collapsed ? p.green : p.muted).padding(.horizontal, 7).padding(.top, 15)
        }.buttonStyle(.plain).disabled(space.busy || filtering)
            .accessibilityLabel("\(category.name), \(members.count) sessions, \(section.attention) need you, \(section.unread) unread\(containsOpen ? ", open session inside" : "")")
        ForEach(shown, id: \.key) { row in sessionButton(row, p, list).id(row.key) }
        if !countsOnly && shown.count < members.count {
            Button("\(members.count - shown.count) more") { _ = toggle() }.buttonStyle(.link).disabled(space.busy)
        }
    }

    private func sessionButton(_ row: Session, _ p: Palette, _ list: SidebarRows) -> some View {
        let selected = space.selection?.key == row.key
        let unread = space.data.unread.contains(row.key.orderID)
        let ticket = desk.session.ticket
        let shortcut = list.numbered.firstIndex { $0.key == row.key }.map { " · ⌘\($0 + 1)" } ?? ""
        return Button {
            desk.openSidebarRow(row, from: ticket)
        } label: {
            SessionCard(row: row, space: space, selected: selected, unread: unread)
        }.buttonStyle(.plain).sampleFrame("sessionRow-\(row.id)")
            .contextMenu {
                if !filtering, space.data.manualOrder, let lane = space.data.order.order[row.computerId], let index = lane.firstIndex(of: row.key.orderID) {
                    Button("Move up on \(row.computerName)") {
                        Task { if ticket == desk.session.ticket { await space.moveInLane(row.key, by: -1) } }
                    }.disabled(index == 0 || space.busy)
                    Button("Move down on \(row.computerName)") {
                        Task { if ticket == desk.session.ticket { await space.moveInLane(row.key, by: 1) } }
                    }.disabled(index + 1 == lane.count || space.busy)
                }
                if !filtering && !space.data.categories.isEmpty {
                    Menu("Move to Category") {
                        ForEach(space.data.categories) { group in
                            Button(group.name) {
                                Task { if ticket == desk.session.ticket { await space.moveToCategory(row.key, category: group.id) } }
                            }.disabled(group.sessions.contains(row.key.orderID))
                        }
                        Button("No category") {
                            Task { if ticket == desk.session.ticket { await space.moveToCategory(row.key, category: nil) } }
                        }
                    }
                }
                if !space.isSample, space.data.settings != nil {
                    Button("Session notifications…") {
                        let origin = space.epoch
                        Task {
                            if ticket == desk.session.ticket, let item = await space.sessionMute(row, epoch: origin),
                               ticket == desk.session.ticket { mute = item }
                        }
                    }
                }
                if selected {
                    Button("Mark Unread and Return to List", systemImage: "envelope.badge", action: desk.markUnread)
                        .disabled(!space.canMarkUnread)
                }
                let hidden = space.data.order.hidden?.contains(row.key.orderID) == true
                Button(hidden ? "Unhide Session" : "Hide Session", systemImage: hidden ? "eye" : "eye.slash") {
                    Task { if ticket == desk.session.ticket { await space.visibility(row.key, hidden: !hidden) } }
                }.disabled(space.busy || !space.ready)
            }
            .disabled(space.acting)
            .accessibilityLabel("\(row.title), \(row.stateName), \(row.cwd)\(unread ? ", unread" : "")")
            .accessibilityAddTraits(selected ? .isSelected : [])
            .help("\(row.stateName) · \(row.engine) · \(row.cwd)\(shortcut)")
    }
}
