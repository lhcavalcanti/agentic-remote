import AgenticKit
import SwiftUI

struct Composer: View {
    let desk: Desk
    let target: Target
    var focus: FocusState<Focus?>.Binding
    var compact = true
    var availableHeight: CGFloat = 480
    var find: ((Bool) -> Void)?
    var onLocalSend: (() -> Void)?
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density
    @LocalState private var caret = ComposerCaret()
    @LocalState private var marked = false
    @LocalState private var choices = false
    @LocalState private var menuTurnId: String?
    @LocalState private var more = false
    @LocalState private var sending = false
    @LocalState private var issue: String?
    @LocalState private var recalling: Int?
    @LocalState private var saved = ""
    @LocalState private var resource: AdminResources.Kind?
    @LocalState private var resourceFilter = ""
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    private var oracle: Bool { target.key == nil }
    private var field: Focus { oracle ? .oracle : .session }
    private var voice: VoiceDraft? { space.voice?.target == target ? space.voice : nil }
    private var active: VoiceDraft? { voice.flatMap { $0.phase == .recording || $0.phase == .transcribing ? $0 : nil } }
    private var text: String { space.draft(target) }
    private var row: Session? { oracle ? nil : space.detail }
    private var delegate: Bool { oracle && !space.isSample && !space.conversation.enabled && desk.oracleMode.delegate }
    private var foreground: Bool {
        !oracle && !space.isSample && space.foregroundTurn &&
            !text.trimmingCharacters(in: .whitespacesAndNewlines).hasPrefix("/")
    }
    private var visible: Bool {
        desk.profilePrompt == nil && !desk.showSettings && !desk.showTasks && !desk.newSession && !desk.showPrevious &&
        (oracle ? desk.oracleShown && target == space.oracleTarget :
            !space.chatCovered && space.selection == target && !space.sideThread(target).open)
    }
    private var enabled: Bool {
        !marked && visible && !sending && (voice?.phase == .recording || space.canSend(target) || sideCommand)
    }
    private var sideCommand: Bool {
        !oracle && voice == nil && !space.sending(target) && !space.blocked(target) &&
            SideThread.command(text) != nil && space.supportsSideQuestions(target)
    }
    private var action: String {
        if space.isSample { return "Add locally" }
        return oracle ? (delegate ? "Delegate to Oracle" : "Ask Oracle") :
            foreground ? "Choose Steer or Queue" : "Send immediately"
    }
    private var prompt: String {
        oracle ? "Ask me anything" : "Message agent on \(row?.computerName ?? "this computer")…"
    }

    var body: some View {
        let thread = space.sideThread(target)
        // Retain each native editor's insertion point, selection and undo history.
        ZStack(alignment: .bottom) {
            messageBar.composerSurface(active: !thread.open)
            if thread.open || !thread.draft.isEmpty || !thread.entries.isEmpty {
                SideComposer(desk: desk, target: target, focus: focus, height: availableHeight)
                    .composerSurface(active: thread.open)
            }
        }
    }

    private var messageBar: some View {
        VStack(alignment: .leading, spacing: 6) {
            if let problem = space.failure(target) ?? issue {
                HStack {
                    ChatNotice(text: problem)
                    if space.blocked(target) {
                        Button("I checked delivery") { space.acknowledge(target) }.controlSize(.small).fixedSize()
                    }
                }
            } else if text.utf16.count > (oracle ? 100_000 : 200_000) {
                ChatNotice(text: "This draft exceeds the hub’s message length limit.")
            } else if row?.offersQueue(space.background) == true, let reason = space.queueIssue {
                ChatNotice(text: reason)
            }
            VStack(alignment: .leading, spacing: compact ? 4 : 9) {
                if let voice, active == nil { DictationBar(voice: voice, space: space) }
                if oracle && !space.oracleFiles.isEmpty { files }
                ZStack(alignment: .topLeading) {
                    if (active?.displayed ?? text).isEmpty && !marked {
                        Text(prompt).font(.system(size: density.size(14))).foregroundStyle(p.muted)
                            .padding(.top, 3).allowsHitTesting(false).accessibilityHidden(true)
                    }
                    ComposerEditor(value: text, voice: active, prompt: prompt, focus: focus, field: field,
                                   maxLines: compact ? 3 : 8, canEdit: visible && !space.sending(target),
                                   caret: caret, marked: $marked, edit: { value in
                        issue = nil
                        recalling = nil
                        if visible { space.edit(value, for: target) }
                    }, submit: { submit($0) }, recall: recall)
                    .id(target).focused(focus, equals: field)
                }.padding(.horizontal, 5).frame(minHeight: compact ? 25 : 72, alignment: .topLeading)
                GeometryReader { geometry in actions(width: geometry.size.width) }.frame(height: compact ? 32 : 36)
                    .sampleFrame(oracle ? "oracleActions" : "composerActions")
            }
            .padding(compact ? 7 : 10).background(p.page, in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(
                focus.wrappedValue == field || active != nil ? p.green : p.strongLine, lineWidth: 1.25))
            .composerAttachments(space: space, owner: target, focused: focus.wrappedValue == field)
        }
        .onChange(of: voice?.phase) {
            if voice?.phase == .recording {
                if focus.wrappedValue == nil || focus.wrappedValue == field { focus.wrappedValue = field }
            } else if oracle && voice?.phase == .failed && !text.isEmpty {
                desk.oracleMode.requireAsk()
            } else if oracle && voice == nil && text.isEmpty {
                desk.oracleMode.finished()
            }
        }
        .onChange(of: space.conversation.enabled) {
            if oracle && space.conversation.enabled { desk.oracleMode.requireAsk() }
            else if oracle && text.isEmpty && voice == nil { desk.oracleMode.finished() }
        }
        .onChange(of: text) { if oracle && text.isEmpty && active == nil { desk.oracleMode.finished() } }
        .onChange(of: space.blocked(target)) {
            if oracle && space.blocked(target) { desk.oracleMode.requireAsk() }
        }
        .onChange(of: visible) { if !visible { more = false; choices = false } }
        .onChange(of: foreground) { if !foreground { choices = false } }
        .sheet(isPresented: Binding(get: { resource != nil }, set: { if !$0 { resource = nil } })) {
            if let resource, let owner = space.resourceOwner(target) {
                ComputerAdminResourceList(space: space, owner: owner, kind: resource, filter: resourceFilter)
                    .modifier(AdminLayoutSheet(idealWidth: 600, idealHeight: 480))
            } else {
                VStack(spacing: 14) {
                    Text("This session’s resources are no longer available.")
                    Button("Close") { resource = nil }.keyboardShortcut(.cancelAction)
                }.padding(20).v2Surface()
            }
        }
    }

    private var files: some View {
        ScrollView(.horizontal) {
            HStack {
                ForEach(space.oracleFiles) { file in
                    Button(file.name, systemImage: "xmark.circle") {
                        Task { await space.removeOracleFile(file, from: target) }
                    }.lineLimit(1).frame(maxWidth: 190).help("Remove \(file.name) from the draft and the hub")
                }
            }
        }.fixedSize(horizontal: false, vertical: true).controlSize(.small)
            .disabled(space.busy || space.blocked(target) || space.actionUncertain)
    }

    private func actions(width: CGFloat) -> some View {
        let tight = width < 440
        let queued = row?.offersQueue(space.background) == true && !space.isSample
        return HStack(spacing: tight ? 4 : 8) {
            if let active {
                ListeningControls(voice: active, space: space, compact: tight,
                                  oracleMode: oracle ? (delegate ? "Delegate" : "Ask") : nil)
            } else {
                if oracle {
                    mode
                    if !tight, let settings = space.oracle?.settings {
                        Text(settings.model ?? settings.defaultModel ?? "Provider default model")
                            .font(.callout).lineLimit(1).truncationMode(.middle).layoutPriority(-1)
                    }
                }
                if !space.isSample && !space.signedIn && (!oracle || space.origin != nil) {
                    AttachmentButton(space: space, owner: target)
                }
                if let row, !space.isSample {
                    icon("Change runtime", "slider.horizontal.3") { desk.sessionTool = .runtime }
                        .disabled(!space.controls(row).canChangeRuntime || space.busy)
                }
                if let find {
                    icon("Sent messages", "clock.arrow.circlepath") { find(true) }
                        .disabled(voice != nil)
                }
                if !oracle && width > 520, let row { ContextGauge(row: row) }
                icon("Dictate locally · \(selectedSpeechName)", "mic") {
                    space.prepareVoice(target, selection: caret.range)
                }.disabled(!space.voiceAvailable || space.busy || space.voice != nil || marked)
                if !oracle { tools(queueInMenu: queued && width <= 315) }
                if let row, let model = row.runtime?.model, !model.isEmpty, width > (queued ? 490 : 345) {
                    Button {
                        desk.sessionTool = .runtime
                    } label: {
                        Label(model, systemImage: "cpu").font(.system(size: 12.5, weight: .medium))
                            .lineLimit(1).truncationMode(.middle)
                    }.help("Change runtime · \(model)").disabled(space.isSample || !space.controls(row).canChangeRuntime)
                        .layoutPriority(-1)
                }

                if space.isSample && width > 350 { Text("Offline sample").font(.caption).foregroundStyle(p.green) }
                if !oracle && !space.isSample && space.webURL == nil {
                    Image(systemName: "lock.open").foregroundStyle(p.amber)
                        .accessibilityLabel("Unencrypted LAN").help("Unencrypted LAN")
                }
            }
            Spacer(minLength: 0)
            if queued && (width > 315 || active != nil) {
                icon("Queue for later (⌘↩)", "text.badge.plus") { submit(true) }.disabled(!enabled || space.queueIssue != nil)
                    .background(p.raised, in: RoundedRectangle(cornerRadius: 8))
            }
            send
            if foreground && !tight && active == nil {
                icon("Send options", "chevron.down") { chooseDelivery() }.disabled(!enabled)
            }
            if let row, active == nil {
                TurnStopButton(space: space, target: target, row: row)
            }
        }.frame(maxWidth: .infinity, maxHeight: .infinity)
            .font(.system(size: 15)).foregroundStyle(p.strongText).controlSize(.small).buttonStyle(.plain)
    }

    private func icon(_ label: String, _ symbol: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: symbol).frame(width: 28, height: 30).contentShape(Rectangle())
        }.accessibilityLabel(label).help(label)
    }

    @ViewBuilder private var mode: some View {
        if space.isSample || space.conversation.enabled {
            Label("Ask only", systemImage: "lock").font(.caption).foregroundStyle(p.green)
        } else {
            V2Tabs(options: [false, true], selection: Binding(get: { delegate }, set: {
                desk.oracleMode.choose(delegate: $0)
            })) { $0 ? "Delegate" : "Ask" }
            .frame(width: 146).disabled(space.busy || voice != nil)
            .help("Ask only answers. Delegate can start or change work on the hub.")
        }
    }

    private func tools(queueInMenu: Bool) -> some View {
        icon("More actions", "ellipsis") { more.toggle() }
            .sampleFrame("composerMore")
            .popover(isPresented: $more, arrowEdge: .top) {
                VStack(alignment: .leading, spacing: 6) {
                    if queueInMenu {
                        Button("Queue for later", systemImage: "text.badge.plus") {
                            more = false
                            submit(true)
                        }.disabled(!enabled || space.queueIssue != nil).help("Queue for later (⌘↩)").sampleFrame("overflowQueue")
                    }
                    Button("Find in conversation", systemImage: "magnifyingglass") { more = false; find?(false) }
                    if !space.isSample {
                        Button("Manage queue", systemImage: "list.bullet") { more = false; desk.sessionTool = .queue }
                            .disabled(row?.queuedPrompts?.isEmpty != false)
                        Button("Open in browser", systemImage: "arrow.up.right.square") { more = false; desk.handoff() }
                            .disabled(space.webURL == nil)
                    }
                    Button("Speech to text", systemImage: "waveform") { more = false; desk.openPreferences("Speech to text") }
                }.buttonStyle(V2ButtonStyle(.quiet)).padding(8).v2Surface()
            }
    }

    private func chooseDelivery() {
        guard foreground else { return }
        if !choices { menuTurnId = space.steeringTurnId }
        choices.toggle()
    }

    private var steeringReason: String? {
        if let reason = space.steeringIssue { return reason }
        return menuTurnId == space.steeringTurnId ? nil : "The turn changed. Reopen Send options to steer it."
    }

    private var send: some View {
        Button {
            if foreground { chooseDelivery() }
            else { submit(false) }
        } label: {
            Group {
                if space.sending(target) { ProgressView().controlSize(.small) }
                else { Image(systemName: "arrow.up").font(.system(size: 16, weight: .bold)) }
            }.foregroundStyle(p.contrast).frame(width: 32, height: 32)
                .background(p.accent.opacity(enabled ? 1 : 0.46), in: RoundedRectangle(cornerRadius: 10))
        }.disabled(!enabled).accessibilityLabel(action).help(action + " (↩)")
            .sampleFrame(oracle ? "oracleSend" : "send")
            .popover(isPresented: $choices, arrowEdge: .top) {
                VStack(alignment: .leading, spacing: 6) {
                    Button("Steer · Guide the active turn", systemImage: "arrow.turn.up.right") {
                        choices = false
                        submit(false, requiresForeground: true)
                    }.disabled(!foreground || steeringReason != nil)
                    if let reason = steeringReason { Text(reason).font(.callout).foregroundStyle(p.muted) }
                    Button("Queue · After this turn", systemImage: "text.badge.plus") {
                        choices = false
                        submit(true, requiresForeground: true)
                    }.disabled(!foreground || space.queueIssue != nil).sampleFrame("queueAfterTurn")
                    if let reason = space.queueIssue { Text(reason).font(.callout).foregroundStyle(p.muted) }
                }.buttonStyle(V2ButtonStyle(.quiet)).padding(10).frame(width: 275).v2Surface()
            }
    }

    private func recall(_ step: Int) -> Bool {
        guard voice == nil, !marked, !sending, !space.blocked(target), let row, visible,
              recalling != nil || text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return false }
        if step == 0 {
            guard recalling != nil else { return false }
            recalling = nil
            space.edit(saved, for: target)
            return true
        }
        let entries = row.sent(matching: "")
        let index = (recalling ?? -1) + step
        if index < 0 { return recall(0) }
        guard index < entries.count else { return false }
        if recalling == nil { saved = text }
        recalling = index
        space.edit(entries[index].content, for: target)
        return true
    }

    private func submit(_ enqueue: Bool, requiresForeground: Bool = false) {
        guard visible, !marked, !sending, !choices, !more, !requiresForeground || foreground else { return }
        if enqueue, !oracle, let reason = space.queueIssue { issue = reason; return }
        let selectedTurn = requiresForeground && !enqueue ? menuTurnId : nil
        let presentation = desk.oraclePresentation
        let files = space.oracleFiles
        let delegation = delegate
        let mode = desk.oracleMode.revision
        if let voice {
            guard voice.phase == .recording else { return }
            voice.transcribe { final in
                guard visible, final == text else { return }
                if oracle && (presentation != desk.oraclePresentation || files != space.oracleFiles ||
                              mode != desk.oracleMode.revision || delegation != delegate) {
                    desk.oracleMode.requireAsk()
                    issue = "Oracle changed during dictation. Review your draft before sending."
                    return
                }
                deliver(enqueue, delegate: delegation, dictated: true, requiresForeground: requiresForeground,
                        selectedTurn: selectedTurn)
            }
        } else {
            deliver(enqueue, delegate: delegation, dictated: false, requiresForeground: requiresForeground,
                    selectedTurn: selectedTurn)
        }
    }

    private func deliver(_ enqueue: Bool, delegate: Bool, dictated: Bool, requiresForeground: Bool, selectedTurn: String?) {
        if sideCommand && !dictated {
            guard space.openSide(target, question: text) else {
                issue = "Finish your unsent side question first. Both drafts were kept."
                return
            }
            issue = nil
            space.edit(recalling == nil ? "" : saved, for: target)
            recalling = nil
            desk.focus = .session
            return
        }
        guard space.canSend(target), !sending else { return }
        let message = text
        if !oracle && routeLocal(message, dictated: dictated) { return }
        let files = space.oracleFiles
        let presentation = desk.oraclePresentation
        let mode = desk.oracleMode.revision
        sending = true
        let wasPreview = recalling != nil
        let ticket = desk.session.ticket
        Task { [space] in
            defer { sending = false }
            guard ticket == desk.session.ticket, visible, text == message else { return }
            guard !dictated || (NSApp.isActive && desk.nativeVisible),
                  !oracle || (presentation == desk.oraclePresentation && files == space.oracleFiles &&
                              mode == desk.oracleMode.revision && delegate == self.delegate) else {
                if oracle && dictated { desk.oracleMode.requireAsk() }
                return
            }
            if !requiresForeground || foreground { onLocalSend?() }
            await space.submit(target, enqueue: !oracle && enqueue, delegate: delegate, requiresForeground: requiresForeground,
                               expectedForegroundTurnId: selectedTurn)
            if wasPreview, ticket == desk.session.ticket, target == space.selection,
               space.failure(target) == nil, space.draft(target).isEmpty {
                recalling = nil
                space.edit(saved, for: target)
            }
        }
    }

    private func routeLocal(_ message: String, dictated: Bool) -> Bool {
        let words = message.split(maxSplits: 1, whereSeparator: \.isWhitespace)
        guard let first = words.first?.lowercased(), first.hasPrefix("/") else { return false }
        if dictated {
            issue = "Dictated commands stay in your draft. Review the command and press Return again."
            return true
        }
        let question = words.count > 1 ? String(words[1]) : ""
        switch first {
        case "/oracle":
            guard space.draft(space.oracleTarget).isEmpty, space.oracleFiles.isEmpty else {
                issue = "Finish the current Oracle draft before asking another question."
                return true
            }
            space.edit(question, for: space.oracleTarget)
            desk.ask()
        case "/ask", "/btw":
            issue = "Side questions aren’t available for this session. Your draft wasn’t sent."
            return true
        case "/clear": desk.sessionTool = .clear
        case "/restart": desk.sessionTool = .restart
        case "/statusline", "/footer":
            routeStatusline(question.trimmingCharacters(in: .whitespacesAndNewlines).lowercased(), message: message)
            return true
        case "/cwd":
            guard question.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                issue = "Use the web app to change the working folder. Use /cwd without a path to browse Knowledge."
                return true
            }
            desk.showFiles()
        case "/skill", "/skills", "/mcp":
            guard space.resourceOwner(target) != nil else {
                issue = "This computer doesn’t expose session resources."
                return true
            }
            resourceFilter = question
            resource = first == "/mcp" ? .mcp : .skills
        default: return false
        }
        space.edit("", for: target)
        return true
    }

    private func routeStatusline(_ argument: String, message: String) {
        func consume() {
            issue = nil
            space.edit(recalling == nil ? "" : saved, for: target)
            recalling = nil
        }
        if argument.isEmpty || argument == "show" {
            desk.openPreferences("Interface")
            if desk.showSettings { consume() }
            return
        }
        guard HubSetting.statusline.options.contains(argument) else {
            issue = "Use /statusline on, /statusline off or /statusline show."
            return
        }
        guard !space.isSample, desk.web == nil, !desk.guided, desk.offers.isEmpty,
              space.address == desk.profile.address, let settings = space.data.settings else {
            issue = "Connect to a hub with shared settings to change the status line."
            return
        }
        let ticket = desk.session.ticket
        let epoch = space.epoch
        sending = true
        Task {
            defer { sending = false }
            guard ticket == desk.session.ticket, visible, !marked, text == message, space.canSend(target) else { return }
            let changed = await space.changeSetting(.value(.statusline, argument), base: settings, epoch: epoch, owner: target)
            guard ticket == desk.session.ticket, visible, !marked, voice == nil, text == message else { return }
            guard changed else {
                issue = space.actionError ?? "The hub didn’t confirm the status line change. Your draft was kept."
                return
            }
            consume()
        }
    }
}

private struct ContextGauge: View {
    let row: Session
    @LocalState private var show = false
    @Environment(\.v2Scheme) private var scheme
    private var fraction: Double? {
        guard let used = row.runtime?.contextTokens, let limit = row.runtime?.contextTokenLimit,
              limit > 0, used >= 0 else { return nil }
        return min(1, Double(used) / Double(limit))
    }
    var body: some View {
        let p = Palette(scheme)
        let title = fraction.map { "\(Int(($0 * 100).rounded()))% context used" } ?? "Context usage unavailable"
        Button { show = true } label: {
            Circle().stroke(p.strongLine, lineWidth: 2.5).overlay {
                if let fraction {
                    Circle().trim(from: 0, to: fraction).stroke(p.green, lineWidth: 2.5).rotationEffect(.degrees(-90))
                }
            }.frame(width: 18, height: 18).frame(width: 28, height: 30)
        }.buttonStyle(.plain).help(title).accessibilityLabel(title)
            .popover(isPresented: $show) {
                VStack(alignment: .leading, spacing: 8) {
                    Text(title).font(.headline)
                    if let runtime = row.runtime, let used = runtime.contextTokens, let max = runtime.contextTokenLimit {
                        Text("\(used) / \(max) tokens\(runtime.contextEstimated == true ? " · estimated" : "")")
                    }
                }.padding(14).v2Surface()
            }
    }
}
