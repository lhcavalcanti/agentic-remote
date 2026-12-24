import SwiftUI
import AgenticKit

struct Conversation: View {
    let desk: Desk
    let row: Session
    @LocalState private var review: Prompt?
    @LocalState private var recovery: QueueReview?
    @LocalState private var finding = false
    @LocalState private var sentOnly = false
    @LocalState private var localSend = UUID()
    @LocalState private var query = ""
    var focus: FocusState<Focus?>.Binding
    @Environment(\.v2Scheme) private var scheme
    private var space: Workspace { desk.space }

    var body: some View {
        let session = space.detail ?? row
        let visit = TranscriptClipboard.Visit(desk)
        let line = ChatStatusline(session: session, preferences: space.data.settings?.values.statusline,
                                  supportsTasks: space.data.capability(session)?.supportsBackgroundTasks == true,
                                  background: space.background)
        GeometryReader { bounds in
            let compact = bounds.size.height < 480
            let aside = space.selection.map { space.sideThread($0).open } == true
            let inset: CGFloat = bounds.size.width < 400 ? 10 : 18
            VStack(spacing: 0) {
                if finding { search.padding(.horizontal, inset).padding(.vertical, 5) }
                messages
                    .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
                    .layoutPriority(-1)
                VStack(alignment: .leading, spacing: compact ? 4 : 8) {
                    if let issue = space.detailError {
                        ChatNotice(text: issue)
                    } else if !space.data.current(row.computerId) {
                        ChatNotice(text: "No current response from this computer. Sending is disabled.")
                    }
                    if let prompt = session.prompt {
                        request(prompt, compact: compact)
                    } else if let claim = session.queuedDispatch {
                        switch claim.state {
                        case "uncertain": recoveryNotice("Send Now is unconfirmed.", session)
                        case "dispatching": ChatNotice(text: "Sending a queued message. You can keep editing your draft.")
                        default: ChatNotice(text: "Queue status unavailable. Refresh before sending.")
                        }
                    } else if session.terminalQueueDispatchPending == true {
                        ChatNotice(text: "Dispatching a queued message. You can keep editing your draft.")
                    } else if session.recoveryAcknowledgementPending == true {
                        ChatNotice(text: "Delivery accepted. Waiting for the queue to update. Don’t resend.")
                    } else if session.interruption != nil {
                        ChatNotice(text: "This session was interrupted. Review recovery options before sending.")
                    } else if let failure = session.failedPrompt {
                        recoveryNotice(failure.uncertain == true ? "Queued delivery is unconfirmed." : "A queued message failed.", session)
                    } else if session.needsYou && !session.writable {
                        ChatNotice(text: "This session needs review before you can send another message.")
                    } else if !session.writable {
                        ChatNotice(text: "This session is read-only here. Continue in the browser.")
                    }
                    if !line.isEmpty && !aside {
                        ChatStatusView(line: line, tone: session.tone(Palette(scheme))) {
                            desk.showTasks = true
                        }
                        .contextMenu { TranscriptClipboard.SessionValueActions(visit: visit) }
                    }
                    if let target = space.selection {
                        if !aside, let queued = session.queuedPrompts, !queued.isEmpty {
                            QueueStrip(desk: desk, row: session, target: target, queue: queued, compact: compact)
                        }
                        Composer(desk: desk, target: target, focus: focus, compact: compact, availableHeight: bounds.size.height, find: find,
                                 onLocalSend: { localSend = UUID() })
                    }
                }
                .padding(.horizontal, inset).padding(.top, 5).padding(.bottom, compact ? 6 : 10)
                .background(Palette(scheme).page)
            }
            .frame(width: bounds.size.width, height: bounds.size.height)
        }
        .sheet(item: $review) { card in
            if let owner = space.selection { ReviewCard(space: space, target: owner, card: card) }
        }
        .sheet(item: $recovery) { QueueRecoverySheet(space: space, review: $0) }
        #if DEBUG
        .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
            if ConnectedSweep.background, let command = event.object as? String, command.hasPrefix("selectionFind:") {
                query = String(command.dropFirst("selectionFind:".count))
                finding = !query.isEmpty
            }
        }
        #endif
    }

    private func recoveryNotice(_ text: String, _ session: Session) -> some View {
        HStack {
            ChatNotice(text: text)
            if let target = space.selection, !space.isSample {
                Button(session.queuedDispatch == nil ? "Recover…" : "Review…") {
                    recovery = QueueReview(target: target, row: session)
                }
                    .fixedSize().disabled(space.detail?.key != session.key || space.detailError != nil)
            }
        }
    }

    private func find(sent: Bool) {
        finding = !finding || sentOnly != sent
        sentOnly = finding && sent
        query = ""
    }

    private var search: some View {
        HStack(spacing: 6) {
            TextField(sentOnly ? "Search sent messages" : "Find in loaded messages", text: $query)
                .frame(minWidth: 0)
            if !sentOnly, let count = space.detail?.messagesStart, count > 0, let owner = space.selection {
                Button("Load earlier messages", systemImage: "arrow.up.to.line") { Task { await space.earlier(owner) } }
                    .labelStyle(.iconOnly).disabled(space.busy || !space.ready)
                    .help("Load earlier messages · \(count) remaining")
            }
            Toggle("Sent", isOn: $sentOnly).toggleStyle(.button)
            Button("Done") { query = ""; finding = false; sentOnly = false }
        }.controlSize(.small)
    }

    @ViewBuilder private var messages: some View {
        if let detail = space.detail {
            if sentOnly, let owner = space.selection {
                SentHistoryView(space: space, owner: owner, detail: detail, query: query, read: space.sentPage).id(query)
            } else {
                let messages = Transcript.matching(detail.messages, query: query)
                if messages.isEmpty {
                    ScrollView {
                        VStack(spacing: 8) {
                            Text(query.isEmpty ? "Start the conversation" : "No matching messages").font(.headline)
                            if query.isEmpty { Text("Your first message goes to \(row.computerName).") }
                            if !finding, let owner = space.selection, let older = detail.messagesStart, older > 0 {
                                Button("Load earlier messages · \(older) remaining") { Task { await space.earlier(owner) } }
                                    .buttonStyle(.link).disabled(space.busy || !space.ready)
                            }
                        }.padding(14).frame(maxWidth: .infinity)
                    }.defaultScrollAnchor(.center, for: .alignment)
                } else {
                    Transcript(messages: messages, name: detail.engine, older: finding ? 0 : detail.messagesStart ?? 0,
                               space: space, target: space.selection, localSend: localSend, focus: focus,
                               visit: TranscriptClipboard.Visit(desk), query: query)
                }
            }
        } else if space.detailError == nil {
            ProgressView("Loading conversation…").controlSize(.small)
        } else {
            Spacer(minLength: 0)
        }
    }

    private func request(_ prompt: Prompt, compact: Bool) -> some View {
        let p = Palette(scheme)
        return HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 3) {
                Label(prompt.planApproval != nil ? "Plan review" : prompt.options == nil ? "Question" : "Permission needed",
                      systemImage: "exclamationmark.circle.fill").font(.callout.bold()).foregroundStyle(p.amber)
                ScrollView {
                    VStack(alignment: .leading, spacing: 3) {
                        if prompt.stale == true {
                            Text("This request is stale. Refresh before responding.").bold()
                        } else if prompt.answerInTerminal == true || prompt.planApproval?.terminalState != nil {
                            Text("Review this request in the owning terminal.").bold()
                        }
                        MessageText(text: prompt.title ?? prompt.question ?? "", markdown: true, mode: .conversation)
                    }.frame(maxWidth: .infinity, alignment: .leading).fixedSize(horizontal: false, vertical: true)
                }
                .font(.callout).scrollBounceBehavior(.basedOnSize)
                .frame(height: compact ? 18 : 46)
            }
            if prompt.actionable && !space.isSample {
                Button("Review…") { review = prompt }.buttonStyle(V2ButtonStyle()).fixedSize()
                    .disabled(!space.ready || space.busy || space.detailError != nil)
            }
        }.padding(compact ? 6 : 10).background(p.amber.opacity(0.1), in: RoundedRectangle(cornerRadius: 10))
            .sampleFrame("question")
    }
}

struct Transcript: View {
    let messages: [Message]
    let name: String
    var older = 0
    var oracle = false
    var streaming: String?
    var space: Workspace?
    var target: Target?
    var newestFirst = false
    var localSend: UUID?
    var focus: FocusState<Focus?>.Binding?
    var visit: TranscriptClipboard.Visit?
    var query = ""
    @LocalState private var follow = true
    @LocalState private var revealedConfirmation: String?
    @LocalState private var position = ScrollPosition(idType: Item.ID.self)
    @LocalState private var selection = TranscriptSelection()
    @LocalState private var documents = [String: (source: String, role: String, document: ReadingDocument)]()
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density

    static func matching(_ messages: [Message], query: String) -> [Message] {
        query.isEmpty ? messages : messages.filter { $0.content.localizedCaseInsensitiveContains(query) }
    }

    // A single reply can be many screens tall. Give its parsed blocks their own
    // scroll targets in the same lazy stack as the messages, not a nested scroller.
    struct BlockID: Hashable {
        let message: String
        let block: Int
    }
    private struct Item: Identifiable {
        typealias ID = BlockID
        let row: ReadingRow
        var document: ReadingDocument?
        var index = 0
        var id: ID { ID(message: row.id, block: index) }
        var last: Bool { index + 1 == (document?.blocks.count ?? 1) }
    }

    private var items: [Item] {
        ReadingRow.group(messages).flatMap { row -> [Item] in
            guard let parsed = documents[row.id], let message = row.message,
                  parsed.role == message.role, parsed.source == message.content else {
                return [Item(row: row)]
            }
            return parsed.document.blocks.indices.map { Item(row: row, document: parsed.document, index: $0) }
        }
    }

    private func followLatest() {
        revealedConfirmation = nil
        follow = true
        position.scrollTo(edge: .bottom)
    }

    private var pendingConfirmations: [String] {
        oracle ? messages.compactMap { $0.confirmation?.state == "pending" ? $0.id : nil } : []
    }

    private struct Viewport: Equatable {
        let nearEnd: Bool?
        let height: CGFloat
        let content: CGFloat
    }

    private var latest: some View {
        Button("Latest", systemImage: "arrow.down", action: followLatest)
            .buttonStyle(V2ButtonStyle())
            .accessibilityLabel("Scroll to latest")
            #if DEBUG
            .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
                if ConnectedSweep.background && ConnectedSweep.tallReply && !oracle && event.object as? String == "latestReply" {
                    followLatest()
                }
            }
            #endif
    }

    var body: some View {
        let gap = density.spacing(oracle ? 17 : 16)
        let rows = items
        let end = rows.last?.id
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                if older > 0, let space, let target {
                    Button("Load earlier messages · \(older) remaining") { Task { await space.earlier(target) } }
                        .buttonStyle(.link).disabled(space.busy || !space.ready).padding(.bottom, gap)
                }
                ForEach(rows) { item in
                    entry(item)
                        .environment(\.transcriptFragment, !oracle && target != nil ?
                            TranscriptFragment(selection: selection, block: item.id, source: .init(item.row, document: item.document)) : nil)
                        .padding(.bottom, item.last && (oracle || item.id != end) ? gap : 0)
                }
                if let streaming, !streaming.isEmpty {
                    MessageText(text: streaming, markdown: true, oracle: true, mode: .conversation)
                        .padding(.bottom, gap)
                }
            }
            .scrollTargetLayout()
            .padding(.horizontal, oracle ? 16 : 26)
            .padding(.top, oracle ? 14 : 16).padding(.bottom, oracle ? 14 : 24)
            #if DEBUG
            .background {
                if ConnectedSweep.measuringTranscript { WindowProbe(key: oracle ? "oracleDocument" : "chatDocument") }
            }
            #endif
        }
        .background {
            if !oracle, let visit, let focus {
                TranscriptResponder(selection: selection, visit: visit, messages: messages, query: query,
                                    blocks: rows.compactMap { item in
                                        if item.row.message?.appGenerated == true { return nil }
                                        // The first block also owns the selectable byline.
                                        if item.index > 0, let block = item.document?.blocks[item.index],
                                           block.divider || block.preview != nil {
                                            return nil
                                        }
                                        return item.id
                                    }, focus: focus, position: $position)
                    .focused(focus, equals: .transcript)
            }
        }
        .defaultScrollAnchor(newestFirst ? .top : .bottom, for: .initialOffset)
        .defaultScrollAnchor(.top, for: .alignment)
        .defaultScrollAnchor(!newestFirst && follow ? .bottom : nil, for: .sizeChanges)
        .scrollPosition($position)
        .onScrollGeometryChange(for: Viewport.self) { geometry in
            let content = geometry.contentSize.height
            let height = geometry.visibleRect.height
            let remaining = content - geometry.visibleRect.maxY
            // During lazy reflow a new content height may arrive with the old
            // offset. A viewport beyond the document is not a return to Latest.
            let nearEnd: Bool? = content > height && remaining < -1 ? nil : remaining <= 48
            return Viewport(nearEnd: nearEnd, height: height, content: content)
        } action: { before, now in
            guard let nearEnd = now.nearEnd else { return }
            // Lazy reflow must not pull a drag back into the 48pt follow zone.
            if selection.draggingUp { follow = false; return }
            let reflow = before.height != now.height || before.content != now.content
            // Resolving a wrapped decision can move the end several times. Keep
            // that reveal paused through reflow, but allow a manual return later.
            if let id = revealedConfirmation {
                if reflow { return }
                if !nearEnd || messages.last?.id != id { revealedConfirmation = nil }
                else { return }
            }
            if reflow && !nearEnd {
                if follow && !newestFirst { position.scrollTo(edge: .bottom) }
                return
            }
            follow = nearEnd
        }
        .onChange(of: localSend) { followLatest() }
        .onChange(of: pendingConfirmations) { old, current in
            // Reveal a new decision once without treating that scroll as the reader
            // choosing Latest. Later replies must not hide a pending decision.
            if let id = revealedConfirmation, !current.contains(id) { revealedConfirmation = nil }
            if !follow, let id = current.last(where: { !old.contains($0) }) {
                revealedConfirmation = id
                position.scrollTo(id: Item.ID(message: id, block: 0), anchor: .bottom)
            }
        }
        .onChange(of: messages.map(\.id)) { previous, ids in
            let current = Set(ids)
            documents = documents.filter { current.contains($0.key) }
            if previous.last != ids.last && !newestFirst && follow { position.scrollTo(edge: .bottom) }
        }
        .onChange(of: messages.last?.content) {
            if !newestFirst && follow { position.scrollTo(edge: .bottom) }
        }
        .onChange(of: streaming) { if follow { position.scrollTo(edge: .bottom) } }
        .overlay(alignment: oracle ? .bottomTrailing : .bottom) {
            if !follow && !newestFirst {
                latest.sampleFrame(oracle ? "oracleLatest" : "latestReply").padding(12)
            }
        }
    }

    private func metadata(_ message: Message, _ p: Palette) -> some View {
        let user = message.role == "user"
        return HStack(spacing: 7) {
            if oracle && !user { PixelFace(status: "idle", size: 32) }
            TranscriptInline(text: AttributedString(user ? "You" : oracle ? "Oracle" : name),
                             size: density.size(12), path: [-2], bold: true, color: p.muted, height: density.size(15))
                .fontWeight(.semibold).help(user ? "You" : name)
            if user, let state = message.deliveryState ?? message.state { Text(state.capitalized).lineLimit(1) }
            if message.streaming == true { ProgressView().controlSize(.mini) }
            Spacer(minLength: 2)
            if !oracle, target != nil, let date = (try? Date(message.createdAt, strategy: .iso8601.time(includingFractionalSeconds: true))) ??
                (try? Date(message.createdAt, strategy: .iso8601)) {
                let stamp = Calendar.current.isDateInToday(date) ? date.formatted(date: .omitted, time: .shortened) :
                    date.formatted(.dateTime.month(.abbreviated).day())
                TranscriptInline(text: AttributedString(stamp), size: density.size(12), path: [-1], separator: "\n",
                                 color: p.muted, height: density.size(15)).fixedSize()
            } else { TimeLabel(stamp: message.createdAt).monospacedDigit().fixedSize() }
        }.font(.system(size: density.size(12))).foregroundStyle(p.muted)
            #if DEBUG
            .background {
                if ConnectedSweep.measuringTranscript { WindowProbe(key: "row." + message.id) }
            }
            #endif
    }

    private func user(_ message: Message, _ p: Palette) -> some View {
        let bubble = UnevenRoundedRectangle(topLeadingRadius: 16, bottomLeadingRadius: 16,
                                            bottomTrailingRadius: 4, topTrailingRadius: 16)
        return VStack(alignment: .leading, spacing: oracle ? 7 : density.spacing(4)) {
            metadata(message, p)
            MessageText(text: message.content, markdown: false, oracle: oracle, mode: .conversation, collapsible: true)
            ForEach(message.attachments ?? []) { file in
                Label(file.name, systemImage: "paperclip").font(.caption).lineLimit(1).help(file.name)
            }
        }
        .padding(.horizontal, oracle ? 12 : 16).padding(.vertical, oracle ? 10 : density.spacing(8))
        .background(p.raised, in: bubble).overlay(bubble.stroke(p.line))
        .frame(maxWidth: 620)
        .containerRelativeFrame(.horizontal, alignment: .trailing) { width, _ in
            max(0, width - (oracle ? 28 : 48)) * 0.88
        }
        .frame(maxWidth: .infinity, alignment: .trailing)
    }

    private func entry(_ item: Item) -> some View {
        let p = Palette(scheme)
        return VStack(alignment: .leading, spacing: oracle ? 8 : density.spacing(4)) {
            if let message = item.row.message {
                if message.role == "activity" || message.role == "notice" {
                    ActivityRow(message: message, space: space, owner: target)
                } else if message.role == "user" {
                    user(message, p)
                } else {
                    if item.index == 0 { metadata(message, p) }
                    if let document = item.document {
                        ReadingBlocks(document: document, blockIndex: item.index)
                    } else {
                        MessageText(text: message.content, markdown: true, oracle: oracle, mode: .conversation) { document in
                            selection.refreshBody(message, document: document)
                            documents[message.id] = (message.content, message.role, document)
                        }.frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
                if oracle && item.last && message.confirmation?.state == "pending" {
                    // Keep the button's intrinsic height in the decision's scroll target.
                    // Changing the viewport here would also move the follow threshold.
                    latest.hidden().accessibilityHidden(true)
                }
            } else {
                ActivityFold(row: item.row, space: space, owner: target)
            }
        }
    }
}
