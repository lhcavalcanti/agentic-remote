import SwiftUI
import AgenticKit

struct Inspector: View {
    let desk: Desk
    var focus: FocusState<Focus?>.Binding
    let compact: Bool
    @Environment(\.v2Scheme) private var scheme
    private var p: Palette { Palette(scheme) }
    private var layout: PanelLayout { desk.layout }

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 6) {
                if compact {
                    Button { desk.reveal(.session) } label: {
                        Label("Back to chat", systemImage: "chevron.left").frame(minHeight: 32).contentShape(Rectangle())
                    }.help("Back to chat").sampleFrame("backChat")
                }
                tab(.oracle, name: "Oracle", icon: "sparkles", action: desk.openOracle)
                    .sampleFrame("oracleTab")
                tab(.knowledge, name: "Knowledge", icon: "book", action: desk.selectKnowledge)
                    .sampleFrame("knowledgeTab")
                Spacer(minLength: 0)
                if !compact {
                    if layout.tab == .knowledge {
                        let expanded = layout.mode == .expanded
                        Button(expanded ? "Restore inspector" : "Expand Knowledge",
                               systemImage: expanded ? "arrow.down.right.and.arrow.up.left" : "arrow.up.right.and.arrow.down.left",
                               action: desk.expandKnowledge).labelStyle(.iconOnly).help("Expand or restore (⌥⇧K)")
                    }
                    Button { desk.hideInspector() } label: {
                        Image(systemName: "sidebar.right").frame(width: 28, height: 32).contentShape(Rectangle())
                    }.accessibilityLabel("Hide inspector").help("Hide inspector (⌃⌘I)").sampleFrame("hideInspector")
                }
            }.buttonStyle(.plain).foregroundStyle(p.strongText).padding(.horizontal, 12).frame(height: 48)
            Divider()
            GeometryReader { bounds in
                let size = bounds.size
                let knowledge = layout.tab == .knowledge
                let target = desk.space.selection
                let catalog = KnowledgeCatalogKey(desk.space, profile: desk.profile.id)
                let scope = desk.library.scope
                let current = (target != nil || catalog != nil) && catalog == desk.library.catalog &&
                    (scope == nil || scope?.owner.target == target)
                let file = current && scope?.canDisplay(desk.space) == true &&
                    (desk.library.file != nil || desk.library.loading || desk.library.selectedPath != nil)
                let reading = knowledge && file && !layout.browsingFiles
                ZStack(alignment: .topLeading) {
                    OraclePane(desk: desk, focus: focus)
                        .pane(visible: !knowledge, width: size.width, height: size.height)
                    VStack(spacing: 0) {
                        if file && layout.browsingFiles {
                            Button("Return to document", systemImage: "doc.text") { layout.browsingFiles = false }
                                .buttonStyle(V2ButtonStyle(.quiet)).padding(.top, 6)
                        }
                        if current {
                            ReadingFiles(library: desk.library, space: desk.space, target: target,
                                         catalog: catalog, scope: scope) {
                                layout.browsingFiles = false
                            }.id(target).sampleFrame("files")
                        } else if desk.space.isSample && target == nil {
                            ContentUnavailableView("Select a sample session", systemImage: "book")
                        } else if desk.space.ready || desk.space.refreshing {
                            ProgressView("Loading Knowledge…")
                        } else {
                            ContentUnavailableView("Connect to a hub to browse Knowledge", systemImage: "book")
                        }
                    }.pane(visible: knowledge && !reading, width: size.width, height: size.height)
                    if current {
                        InlineReader(desk: desk, shown: reading && desk.knowledgeShown)
                            .pane(visible: reading, width: size.width, height: size.height)
                    }
                }
            }
        }.background(p.panel).overlay(alignment: .leading) { Divider() }
            .accessibilityElement(children: .contain).accessibilityLabel("Inspector")
            .sampleFrame("inspector")
    }

    private func tab(_ tab: PanelLayout.Tab, name: String, icon: String, action: @escaping () -> Void) -> some View {
        let selected = layout.tab == tab
        return Button(action: action) {
            HStack(spacing: 6) {
                if tab == .oracle { OracleNavIcon(status: desk.space.oracle?.status ?? "idle", compact: true) }
                else { Image(systemName: icon) }
                Text(name).font(.system(size: 13, weight: selected ? .semibold : .regular))
            }.padding(.horizontal, 10).frame(height: 32)
                .foregroundStyle(selected ? p.text : p.muted)
                .background(selected ? p.soft : .clear, in: RoundedRectangle(cornerRadius: 8))
                .contentShape(Rectangle())
        }.accessibilityLabel(name).accessibilityAddTraits(selected ? .isSelected : [])
    }
}

private struct OraclePane: View {
    @Bindable var desk: Desk
    var focus: FocusState<Focus?>.Binding
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var manager = false
    @LocalState private var talking = false
    @LocalState private var localSend = UUID()
    private var space: Workspace { desk.space }
    private var p: Palette { Palette(scheme) }

    var body: some View {
        VStack(spacing: 0) {
            oracle
        }.frame(minWidth: 320, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity).foregroundStyle(p.text).background(p.panel)
            .v2Surface()
    }

    @ViewBuilder private var oracle: some View {
        let state = space.oracle?.status ?? "offline"
        HStack(spacing: 10) {
            PixelFace(status: state)
            VStack(alignment: .leading, spacing: 4) {
                Text("Oracle").font(.system(size: 16, weight: .semibold)).foregroundStyle(p.text)
                Text(space.isSample ? "Sample · Local answers" : state == "idle" ?
                     "Keeping track of \(space.data.sessions.count) open sessions" : state.capitalized)
                    .font(.callout).foregroundStyle(p.muted).lineLimit(2)
            }
            Spacer()
            if !space.isSample, space.oracle?.available == true {
                Button("Oracle activity", systemImage: "list.bullet.rectangle") { manager = true }
                    .labelStyle(.iconOnly).help("Queue, confirmations and Oracle settings")
                    .sheet(isPresented: $manager) { OracleControls(space: space).id(space.epoch) }
            }
            Button("Voice conversation", systemImage: "waveform") { talking.toggle() }
                .foregroundStyle(talking ? p.green : p.strongText).help("Ask-only voice conversation")
                .disabled(space.voice != nil || space.conversation.enabled)
        }.labelStyle(.iconOnly).buttonStyle(.plain).font(.system(size: 16)).padding(12)
        p.line.frame(height: 1)
        if let problem = space.oracleError { Notice(text: problem).padding(14) }
        if let oracle = space.oracle, oracle.available {
            if oracle.messages.isEmpty && oracle.streaming == nil {
                ContentUnavailableView("Ask about your sessions", systemImage: "text.bubble",
                                       description: Text("Ask only answers. Delegate can start or change work on the hub."))
            } else {
                Transcript(messages: oracle.messages, name: "Oracle", oracle: true, streaming: oracle.streaming?.content,
                           localSend: localSend)
            }
            if talking { OracleVoiceControls(space: space).padding(.horizontal, 14) }
            Composer(desk: desk, target: space.oracleTarget, focus: focus, onLocalSend: { localSend = UUID() })
                .id(space.epoch).padding(14)
        } else if space.refreshing {
            ProgressView().frame(maxHeight: .infinity)
        } else {
            ContentUnavailableView("Oracle unavailable", systemImage: "bubble.left",
                                   description: Text(space.oracle?.unavailableReason ?? "Connect to a hub with Oracle enabled."))
        }
    }

}

struct TaskPanel: View {
    let desk: Desk
    let target: Target
    @Environment(\.v2Scheme) private var scheme
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    var body: some View {
        ZStack {
            Color.black.opacity(0.28).onTapGesture { desk.showTasks = false }
            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    Text("Background tasks").font(.title3.bold())
                    Spacer()
                    Button("Close tasks", systemImage: "xmark") { desk.showTasks = false }
                        .keyboardShortcut(.cancelAction).labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon))
                }
                if let row = space.detail, space.selection == target {
                    Text(row.title).foregroundStyle(p.muted).lineLimit(1)
                    ViewThatFits(in: .vertical) {
                        taskRows.fixedSize(horizontal: false, vertical: true)
                        ScrollView { taskRows }
                    }
                }
            }.padding(18).frame(maxWidth: 510).v2Surface()
                .clipShape(RoundedRectangle(cornerRadius: 16))
                .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(p.strongLine))
                .shadow(color: .black.opacity(0.25), radius: 22).padding(20).sampleFrame("taskPanel")
        }
    }

    private var taskRows: some View {
        VStack(alignment: .leading, spacing: 9) { jobs }
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    @ViewBuilder private var jobs: some View {
        if let problem = space.backgroundError { Notice(text: problem) }
        else if let snapshot = space.background {
            if snapshot.supported {
                Text(snapshot.runningLabel).foregroundStyle(p.blue)
                if snapshot.tasks.isEmpty { Text("No background tasks.") }
                ForEach(snapshot.tasks) { task in
                    VStack(alignment: .leading, spacing: 7) {
                        Text(verbatim: task.description).font(.headline)
                        Text([task.status.capitalized, task.model].compactMap { $0 }.joined(separator: " · ")).foregroundStyle(p.muted)
                        if let text = task.error ?? task.latestResponse { Text(verbatim: text).textSelection(.enabled) }
                        if !space.isSample {
                            JobActions(space: space, target: target, job: task).id(task.identity)
                        }
                    }.padding(13).frame(maxWidth: .infinity, alignment: .leading)
                        .background(p.page, in: RoundedRectangle(cornerRadius: 10))
                }
            } else { Text("This session doesn’t expose background tasks.") }
        } else { ProgressView() }
    }
}
