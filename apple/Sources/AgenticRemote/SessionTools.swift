import AgenticKit
import SwiftUI

struct SessionField<Value: Hashable>: View {
    let title: String
    @Binding var selection: Value
    let options: [Value]
    var height: CGFloat = 34
    let display: (Value) -> String
    var body: some View {
        SettingsChoice(title: title, selection: $selection, options: options, display: display)
            .frame(minHeight: height + 20)
    }
}

struct SessionTabs: View {
    @Binding var second: Bool
    let firstTab, secondTab: (title: String, icon: String)
    var height: CGFloat = 36
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        HStack(spacing: 4) {
            ForEach([false, true], id: \.self) { right in
                let item = right ? secondTab : firstTab
                let selected = right == second
                Button { second = right } label: {
                    HStack(spacing: 7) {
                        Image(systemName: item.icon).accessibilityHidden(true)
                        Text(verbatim: item.title)
                    }.font(.system(size: 13, weight: .medium))
                        .foregroundStyle(selected ? p.text : p.muted)
                        .frame(minWidth: 0, maxWidth: .infinity, minHeight: height - 8)
                        .background(selected ? p.soft : .clear, in: RoundedRectangle(cornerRadius: 8))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityAddTraits(selected ? .isSelected : [])
            }
        }.padding(4).background(p.page, in: RoundedRectangle(cornerRadius: 11))
            .overlay(RoundedRectangle(cornerRadius: 11).strokeBorder(p.line))
    }
}

struct RuntimeFields: View {
    let models: [RuntimeModel]
    @Binding var choice: RuntimeChoice
    var allowAutopilot = true

    private var modelSelection: Binding<String?> {
        Binding(get: { choice.model }, set: { next in
            let model = models.first { $0.id == next }
            if model?.reasoningEfforts.contains(choice.reasoningEffort ?? "") != true { choice.reasoningEffort = nil }
            if model?.contextTiers.contains(choice.contextTier) != true { choice.contextTier = "default" }
            choice.model = next
        })
    }

    var body: some View {
        let modes = allowAutopilot ? ["interactive", "plan", "autopilot"] : ["interactive", "plan"]
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 10) {
                SessionField(title: "Mode", selection: $choice.mode, options: modes) {
                    modes.contains($0) ? $0.capitalized : "Choose a mode"
                }
                SessionField(title: "Model", selection: modelSelection, options: [nil] + models.map { Optional($0.id) }) { id in
                    models.first { $0.id == id }?.name ?? id ?? "Provider default"
                }.disabled(models.isEmpty)
            }
            if let model = models.first(where: { $0.id == choice.model }) {
                HStack(spacing: 10) {
                    if !model.reasoningEfforts.isEmpty {
                        SessionField(title: "Reasoning", selection: $choice.reasoningEffort,
                                     options: [nil] + model.reasoningEfforts.map { Optional($0) }) {
                            $0?.capitalized ?? "Default"
                        }
                    }
                    if model.contextTiers.contains("long_context") {
                        SessionField(title: "Context", selection: $choice.contextTier, options: ["default", "long_context"]) {
                            $0 == "long_context" ? "Long" : "Default"
                        }
                    }
                }
            }
        }
    }
}

struct SessionTools: View {
    enum Tool: String, Identifiable {
        case command = "Run command", queue = "Manage queue", rename = "Rename session"
        case fork = "Fork session", runtime = "Change runtime", stop = "Stop turn", close = "Close session"
        case restart = "Restart session", recover = "Recover conversation", clear = "Clear conversation"
        case tmux = "Move to tmux", delete = "Delete permanently", archive = "Session retention"
        var id: String { rawValue }
    }
    private struct Request: Identifiable {
        let kind: Tool
        let target: Target
        let row: Session
        let id = UUID()
    }

    let space: Workspace
    let row: Session
    let target: Target
    let desk: Desk
    @LocalState private var request: Request?
    @LocalState private var expanded = false

    private func present(_ kind: Tool) {
        expanded = false
        request = Request(kind: kind, target: target, row: row)
    }

    var body: some View {
        let capability = space.data.capability(row)
        let controls = space.controls(row)
        Button { expanded.toggle() } label: {
            Image(systemName: "ellipsis").frame(width: 28, height: 32).contentShape(Rectangle())
        }.buttonStyle(.plain).help("Session actions").accessibilityLabel("Session actions")
        .sampleFrame("sessionMenu")
        .disabled(!space.ready || space.busy || space.actionUncertain || !space.data.current(row.computerId) ||
                  capability == nil || space.blocked(target) || space.voice?.target == target || space.detailError != nil)
        .popover(isPresented: $expanded) {
          ScrollView {
           VStack(alignment: .leading, spacing: 2) {
            if space.supportsSideQuestions(target) {
                Button(space.sideThread(target).open ? "Back to message" : "Ask on the side") {
                    expanded = false
                    desk.toggleSide(target)
                }.sampleFrame("askMenu").disabled(space.voice != nil && !space.sideThread(target).open)
            }
            Button("Run command…") { present(.command) }.disabled(!row.writable || row.retained || space.sideThread(target).open)
                .sampleFrame("runCommand")
            Button("Manage queue…") { present(.queue) }.disabled(row.queuedPrompts?.isEmpty != false)
            if controls.canStop {
                Button("Stop turn") {
                    expanded = false
                    Task { await space.execute(.stop, in: target, expecting: row) }
                }
            }
            if space.resourceOwner(target) != nil {
                Divider()
                ComputerAdminSessionTools(space: space, target: target)
            }
            Divider()
            Button("Rename…") { present(.rename) }
            Button("Change runtime…") { present(.runtime) }.disabled(!controls.canChangeRuntime)
            if capability?.supportsSessionFork == true { Button("Fork…") { present(.fork) } }
            if capability?.supportsSessionRetention == true {
                Button(row.retention?.pinned == true ? "Unpin from review" : "Pin for review") {
                    Task { await space.execute(.pin(row.retention?.pinned != true), in: target, expecting: row) }
                }
                Button("Session retention…") { present(.archive) }
            }
            Divider()
            if controls.offersTmux { Button("Move to tmux…") { present(.tmux) }.disabled(!controls.canMoveToTmux) }
            Button("Restart session…") { present(.restart) }.disabled(!controls.canRestart)
            if controls.offersRecovery {
                Button("Recover conversation…") { present(.recover) }.disabled(!controls.canRecover)
            }
            Divider()
            Button(row.queueSize > 0 ? "Clear conversation (empty queue first)" : "Clear conversation…",
                   role: .destructive) { present(.clear) }.disabled(!controls.canClear)
            if capability?.supportsRecoverableClose == true {
                Button("Close session…", role: .destructive) { present(.close) }.disabled(space.hasDraft(row.key))
            } else if !row.retained {
                Button("Delete permanently…", role: .destructive) { present(.delete) }.disabled(space.hasDraft(row.key))
            }
           }.buttonStyle(V2ButtonStyle(.quiet)).frame(maxWidth: .infinity, alignment: .leading).padding(8)
          }.frame(width: 275, height: min(435, max(230, (NSScreen.main?.visibleFrame.height ?? 650) * 0.6)))
              .v2Surface()
        }
        .onChange(of: desk.sessionTool) {
            guard let kind = desk.sessionTool, target == space.selection, !desk.showSettings else { return }
            desk.sessionTool = nil
            present(kind)
        }
        .onChange(of: target) { request = nil; expanded = false }
        .sheet(item: $request, onDismiss: {
            if space.selection == target && space.sideThread(target).open { desk.focus = .session }
        }) { item in
            SessionSheet(space: space, target: item.target, session: item.row, kind: item.kind, queuedEdit: desk.queuedEdit)
                .onDisappear { desk.queuedEdit = nil }
        }
    }
}

private struct SessionSheet: View {
    let space: Workspace
    let target: Target
    let session: Session
    let kind: SessionTools.Tool
    let queuedEdit: String?
    @Environment(\.dismiss) private var dismiss
    @LocalState private var text = ""
    @LocalState private var issue: String?
    @LocalState private var worktree = true
    @LocalState private var options: SessionRuntimeOptions?
    @LocalState private var runtime = RuntimeChoice()
    @LocalState private var rewrite: (id: String, content: String)?
    @LocalState private var confirmDelete = false
    @LocalState private var confirmAutopilot = false
    @LocalState private var discard = false

    private var unavailable: Bool {
        space.busy || space.refreshing || !space.ready || space.actionUncertain || space.selection != target ||
            space.detail?.key != session.key || space.detailError != nil || !space.data.current(session.computerId)
    }

    private var action: SessionAction? {
        switch kind {
        case .command: return text.hasPrefix("/") ? .command(text) : nil
        case .fork: return text.isEmpty ? nil : .fork(title: text, worktree: worktree)
        case .rename: return text.isEmpty || text == session.title ? nil : .rename(text)
        case .runtime: return options?.supports(runtime) == true ? .runtime(runtime) : nil
        case .restart: return .restart
        case .recover: return .recover
        case .tmux: return .moveToTmux
        case .archive:
            let days = Int(text)
            guard text.isEmpty || (1...3650).contains(days ?? 0), days != session.retention?.idleDays else { return nil }
            return .archiveAfter(days)
        case .clear: return .clear(confirmed: true)
        case .delete: return .deletePermanently(confirmed: true)
        case .close: return .close
        case .stop: return .stop
        case .queue: return nil
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(kind.rawValue).font(.title2.bold())
            let name = "\(session.computerName) · \(session.title)"
            Text(verbatim: name).foregroundStyle(.secondary).lineLimit(2).truncationMode(.middle).help(name)
            ScrollViewReader { reader in
                let problems = [issue, space.actionError].compactMap { $0 }
                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        if !problems.isEmpty { Notice(text: problems.joined(separator: "\n")) }
                        if let rewrite, space.actionUncertain {
                            Notice(text: "Delivery is unconfirmed. Copy your rewrite before dismissing and check the provider before sending again.")
                            Text(verbatim: rewrite.content).textSelection(.enabled)
                        }
                        toolContent.disabled(unavailable)
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(3).id("tool-body")
                }.scrollBounceBehavior(.basedOnSize)
                    .onChange(of: problems) {
                        if !problems.isEmpty { reader.scrollTo("tool-body", anchor: .top) }
                    }
            }
            Divider()
            HStack {
                if space.acting { ProgressView().controlSize(.small) }
                Spacer()
                Button("Dismiss") {
                    if rewrite == nil { dismiss() } else { discard = true }
                }.keyboardShortcut(.cancelAction).disabled(space.acting)
                if kind != .queue {
                    Button(kind == .archive ? "Save retention" : kind == .command && SideThread.command(text) != nil ? "Ask on the side" : kind.rawValue,
                           role: [.delete, .clear].contains(kind) ? .destructive : nil) {
                        if kind == .delete { confirmDelete = true }
                        else if kind == .runtime && runtime.mode == "autopilot" { confirmAutopilot = true }
                        else if let action { run(action) }
                    }.buttonStyle(V2ButtonStyle(.primary)).disabled(action == nil || unavailable)
                        .sampleFrame("confirmTool")
                }
            }
            if kind == .close {
                Divider()
                Button("Delete permanently…", role: .destructive) { confirmDelete = true }.disabled(unavailable)
            }
        }.padding(18).v2Surface()
            .fluidSheet(idealWidth: kind == .queue ? 600 : 520,
                        idealHeight: kind == .queue ? 440 : kind == .runtime ? 360 : 280,
                        minHeight: kind == .queue ? 340 : 260)
            .interactiveDismissDisabled(space.acting || rewrite != nil)
            .v2Confirm("Delete \(session.title) on \(session.computerName) permanently?",
                       message: "This removes all history, uploads and queued work. You can’t undo this.",
                       presented: $confirmDelete, action: "Delete permanently", destructive: true) {
                run(.deletePermanently(confirmed: true))
            }
            .v2Confirm("Switch \(session.title) to Autopilot?",
                       message: "The agent may continue working and taking actions without asking at each step.",
                       presented: $confirmAutopilot, action: "Enable Autopilot") {
                run(.runtime(runtime, autopilotConfirmed: true))
            }
            .v2Confirm("Discard this unsaved rewrite?", message: "The original queued message won’t change.",
                       presented: $discard, action: "Discard rewrite", destructive: true) { dismiss() }
            .task {
                if kind == .queue, let queuedEdit, let item = session.queuedPrompts?.first(where: { $0.id == queuedEdit }),
                   item.folderTrustRequestId == nil { rewrite = (item.id, item.content) }
                if kind == .rename { text = session.title }
                if kind == .fork { text = String(session.title.prefix(140)) + " (fork)" }
                if kind == .archive { text = session.retention?.idleDays.map { String($0) } ?? "" }
                if kind == .runtime, let latest = await space.runtimeOptions(target) {
                    let current = latest.current
                    runtime = RuntimeChoice(model: current.model, reasoningEffort: current.reasoningEffort,
                                            contextTier: current.contextTier ?? "default",
                                            mode: current.mode == "autopilot" ? "" : current.mode ?? "")
                    options = latest
                }
            }
    }

    @ViewBuilder private var toolContent: some View {
        switch kind {
        case .close:
            Text("Stop this session and discard its requests and \(session.queueSize) queued messages? You can reopen the saved session from Recently Closed for 14 days.")
        case .delete: Text("This computer does not offer recoverable close. Deleting removes the session, history, uploads and \(session.queueSize) queued messages.")
        case .restart: Text("Restart the provider with the same conversation, settings and queue?")
        case .recover: Text("Start a new conversation with a summary of the previous one? Earlier messages stay readable. Queued work waits for the summary.")
        case .tmux: Text("Move this Copilot SDK session to tmux on \(session.computerName)? The conversation, queue and runtime settings stay with it.")
        case .clear: Text("Permanently erase conversation history and uploads? Your unsent draft moves to a new session in the same folder. This can’t be undone.")
        case .archive:
            Text("Archive idle sessions after 1–3650 days. Leave blank for unlimited retention. Pinned sessions aren’t archived.")
            TextField("Idle days", text: $text)
        case .stop: Text("Stop the current foreground turn? Work already performed won’t be undone.")
        case .queue: queue
        case .runtime:
            RuntimeFields(models: options?.models ?? [], choice: $runtime)
            if !space.acting && options?.models.isEmpty != false { Text("No available models for this session.") }
        case .fork, .rename:
            TextField("Session title", text: $text)
            if kind == .fork { Toggle("Create a separate worktree", isOn: $worktree) }
        case .command:
            TextField("/command", text: $text)
            if SideThread.command(text) != nil {
                Text("Opens Side questions without sending a command to the session.")
            } else if session.status == "running" { Text("Commands that can’t run during this turn will be queued.") }
        }
    }

    private var queue: some View {
        let rows = session.queuedPrompts ?? []
        let controls = space.controls(session)
        let movable = rewrite == nil && rows.allSatisfy { $0.folderTrustRequestId == nil }
        return LazyVStack(alignment: .leading) {
            if !controls.canEditQueue {
                Notice(text: session.retained ? "Reopen the session to edit the queue." : "A dispatch or recovery is pending or uncertain. Check it before editing.")
            }
            ForEach(Array(rows.enumerated()), id: \.element.id) { index, prompt in
                let content = Binding(get: { rewrite?.id == prompt.id ? rewrite?.content ?? "" : prompt.content },
                                      set: { rewrite = $0 == prompt.content ? nil : (prompt.id, $0) })
                let blank = content.wrappedValue.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                VStack {
                    TextField("Prompt", text: content, axis: .vertical).lineLimit(2...6)
                    let moveActions = HStack {
                        Button("Move up", systemImage: "arrow.up") { move(rows, index, -1) }.labelStyle(.iconOnly).disabled(!movable || index == 0)
                        Button("Move down", systemImage: "arrow.down") { move(rows, index, 1) }.labelStyle(.iconOnly).disabled(!movable || index + 1 == rows.count)
                    }
                    let editActions = HStack {
                        Button("Save to queue") { run(.edit(prompt.id, content.wrappedValue)) }.disabled(rewrite == nil || blank)
                        if controls.offersDispatch {
                            Button("Send Now") { run(.dispatch(prompt.id, content.wrappedValue)) }.disabled(!controls.canDispatch || blank)
                        }
                        Button("Remove", role: .destructive) { run(.remove(prompt.id)) }.disabled(rewrite != nil)
                    }
                    ViewThatFits(in: .horizontal) {
                        HStack { moveActions; Spacer(); editActions }
                        VStack(alignment: .leading) { moveActions; editActions }
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }.padding(10).disabled(prompt.folderTrustRequestId != nil || !controls.canEditQueue ||
                                      (rewrite != nil && rewrite?.id != prompt.id))
                Divider()
            }
        }
    }
    private func move(_ rows: [Session.Queued], _ index: Int, _ delta: Int) {
        var ids = rows.map(\.id)
        ids.swapAt(index, index + delta)
        run(.reorder(ids))
    }
    private func run(_ operation: SessionAction) {
        if case .command(let command) = operation, SideThread.command(command) != nil {
            guard space.voice == nil, space.openSide(target, question: command) else {
                issue = space.sideThread(target).draft.isEmpty ? "Side questions aren’t available right now. Nothing was sent." :
                    "Finish your unsent side question first. Both drafts were kept."
                return
            }
            dismiss()
            return
        }
        guard space.detail?.queuedPrompts == session.queuedPrompts, space.detail?.status == session.status else {
            issue = "The session changed. Close and reopen this sheet."
            return
        }
        Task {
            if await space.execute(operation, in: target, expecting: session) != nil { dismiss() }
        }
    }
}

struct PreviousSessions: View {
    let desk: Desk
    let epoch: UUID
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Open previous").font(.system(size: 17, weight: .semibold))
            PreviousSessionList(desk: desk, epoch: epoch).id(epoch)
            Button("Done") { dismiss() }.keyboardShortcut(.cancelAction)
                .frame(maxWidth: .infinity, alignment: .trailing)
        }.padding(18).fluidSheet(idealWidth: 650, idealHeight: 430)
    }
}

struct PreviousSessionList: View {
    let desk: Desk
    private var space: Workspace { desk.space }
    let epoch: UUID
    @Environment(\.dismiss) private var dismiss
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var history = false
    @LocalState private var rows = [PreviousSession]()
    @LocalState private var deletion: PreviousSession?
    @LocalState private var search = ""

    private var unavailable: Bool {
        space.busy || space.actionUncertain || !space.ready || epoch != space.epoch
    }

    var body: some View {
        let p = Palette(scheme)
        let matches = rows.filter { search.isEmpty || $0.row.title.localizedCaseInsensitiveContains(search) }
        VStack(spacing: 10) {
            SessionTabs(second: $history, firstTab: ("Recently Closed", "clock"), secondTab: ("History", "list.bullet"))
                .disabled(unavailable)
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass").foregroundStyle(p.muted)
                TextField("Search previous sessions", text: $search).textFieldStyle(.plain)
            }.v2Field()
            if let error = space.actionError { FluidNotice(text: error) }
            List(matches) { entry in
                let row = entry.row
                let details = VStack(alignment: .leading) {
                    Text(verbatim: row.title).fontWeight(.medium)
                    Text(verbatim: "\(row.computerName) · \(row.cwd)").font(.callout).foregroundStyle(p.muted)
                }.fixedSize(horizontal: false, vertical: true)
                let actions = HStack {
                    Button("Reopen") {
                        Task {
                            guard !unavailable else { return }
                            await space.reopen(entry)
                            if epoch == space.epoch, space.selection == entry.target, space.actionError == nil {
                                desk.showChat()
                                dismiss()
                            }
                        }
                    }.buttonStyle(V2ButtonStyle(.secondary)).disabled(unavailable)
                    if row.closedAt?.isEmpty == false {
                        Button("Delete permanently…", role: .destructive) { deletion = entry }
                            .buttonStyle(V2ButtonStyle(.quiet)).disabled(!space.canDeletePrevious(entry))
                    }
                }.controlSize(.small)
                ViewThatFits(in: .horizontal) {
                    HStack { details; Spacer(); actions }
                    VStack(alignment: .leading, spacing: 8) { details; actions }
                }.padding(.vertical, 6).listRowBackground(p.page)
            }.listStyle(.plain).background(p.page)
                .clipShape(RoundedRectangle(cornerRadius: 10))
                .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.line))
                .overlay {
                    if space.acting { ProgressView().controlSize(.small) }
                    else if matches.isEmpty, space.actionError == nil {
                        Text(search.isEmpty ? "No previous sessions on responding computers." : "No matching sessions.")
                            .font(.callout).foregroundStyle(p.muted)
                    }
                }
        }.task(id: history) {
            rows = []
            guard !Task.isCancelled, epoch == space.epoch else { return }
            let result = await space.previous(closed: !history)
            if !Task.isCancelled && epoch == space.epoch { rows = result }
        }
        .v2Confirm("Delete this session permanently?", message: deletion.map {
            "\($0.row.title) on \($0.row.computerName) will be removed, including all history and uploads. This can’t be undone."
        } ?? "", presented: Binding(get: { deletion != nil }, set: { if !$0 { deletion = nil } }),
                   action: "Delete permanently", destructive: true) {
            guard let entry = deletion else { return }
            let tab = history
            Task {
                let deleted = await space.deletePrevious(entry, confirmed: true) { refreshed in
                    if epoch == space.epoch && history == tab { rows = refreshed }
                }
                if deleted && epoch == space.epoch && history == tab { rows.removeAll { $0.id == entry.id } }
            }
        }
    }
}
