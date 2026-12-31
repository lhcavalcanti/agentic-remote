import AgenticKit
import SwiftUI

struct Conversation: View {
    let phone: PhoneModel
    let visit: UUID
    let target: Target
    let dock: PhoneDock
    @PhoneState private var files = false
    @PhoneState private var rejectedReply: (prompt: Prompt, issue: String)?
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme

    var body: some View {
        let space = phone.space
        if phone.visit == visit, space.selection == target, let key = target.key, let row = space.data.session(key) {
            VStack(spacing: 0) {
                if type.isAccessibilitySize {
                    VStack(spacing: 2) {
                        SourceTag(phone: phone, switchable: true)
                        if !space.data.current(key.computer) {
                            Text("Computer offline").font(.caption.weight(.semibold)).foregroundStyle(theme.amber)
                        }
                    }.padding(.horizontal, 16).padding(.bottom, 4)
                } else {
                    let metadata = HStack(spacing: 7) {
                        Circle().fill(row.needsYou ? theme.amber : row.status == "running" ? theme.blue : theme.accent)
                            .frame(width: 7, height: 7).accessibilityLabel(row.status)
                        Text("\(row.computerName) · \(row.engine)").font(.caption.weight(.semibold))
                            .foregroundStyle(theme.muted).lineLimit(1).truncationMode(.middle)
                    }
                    ViewThatFits(in: .horizontal) {
                        if phone.profiles.items.count <= 2 {
                            HStack {
                                metadata.fixedSize()
                                Spacer(minLength: 4)
                                SourceTag(phone: phone, switchable: true).fixedSize()
                            }
                        }
                        VStack(alignment: .leading, spacing: 2) {
                            metadata
                            SourceTag(phone: phone, switchable: true)
                        }.frame(maxWidth: .infinity, alignment: .leading)
                    }.padding(.horizontal, 16).padding(.bottom, 6)
                    if !space.data.current(key.computer) {
                        Notice(text: "This computer is not responding. The session may be out of date.")
                            .padding(.horizontal)
                    }
                }
                ScrollViewReader { scroll in
                  ScrollView {
                    LazyVStack(alignment: .leading, spacing: 19) {
                        if type.isAccessibilitySize {
                            Text("\(row.computerName) · \(row.engine) · \(row.status.capitalized)")
                                .font(.caption.weight(.semibold)).foregroundStyle(theme.muted)
                            if let runtime = space.detail?.phoneRuntime {
                                Label(runtime, systemImage: "cpu").font(.caption).foregroundStyle(theme.muted)
                            }
                        }
                        if phone.pausedTunnel == nil, let issue = space.error ?? space.detailError { Notice(text: issue) }
                        if let session = space.detail, session.key == key {
                            if (session.messagesStart ?? 0) > 0 {
                                Button {
                                    rejectedReply = nil
                                    Task { await space.earlier(target) }
                                } label: { ActionLabel(title: "Load earlier messages", symbol: "arrow.up") }
                                .disabled(space.acting || !space.ready)
                            }
                            let replyIssue = rejectedReply.flatMap {
                                $0.prompt == session.phoneQuestion && $0.issue == space.actionError ? $0.issue : nil
                            }
                            if let issue = space.actionError, replyIssue == nil { Notice(text: issue) }
                            if session.messages.isEmpty {
                                VStack(alignment: .leading, spacing: 10) {
                                    Image(systemName: "text.bubble").font(.title).foregroundStyle(theme.accent)
                                    Text("What should we work on?").font(.title2.bold())
                                    Label((session.cwd as NSString).lastPathComponent, systemImage: "folder")
                                        .font(.callout).foregroundStyle(theme.muted)
                                    if space.draft(target).isEmpty && space.voice?.target != target {
                                        ForEach(["Summarize this project", "Help me plan a change"], id: \.self) { suggestion in
                                            Button { space.edit(suggestion, for: target) } label: {
                                                Label(suggestion, systemImage: "arrow.down.left")
                                                    .font(.callout.weight(.medium)).padding(.horizontal, 14)
                                                    .frame(minHeight: 44).background(theme.raised, in: Capsule())
                                            }
                                        }
                                    } else { Text("Your draft is ready to review.").foregroundStyle(theme.muted) }
                                }.padding(.top, 22)
                            }
                            ForEach(ReadingRow.group(session.messages)) { item in
                                if let message = item.message { Turn(message: message, assistant: session.engine) }
                                else {
                                    DisclosureGroup(item.summary) {
                                        if let parent = item.parent { Turn(message: parent, assistant: session.engine) }
                                        ForEach(item.calls) { Turn(message: $0, assistant: session.engine) }
                                    }.disclosureGroupStyle(ActivityDisclosure())
                                }
                            }
                            let queued = max(session.queuedCount ?? 0, session.queuedPrompts?.count ?? 0)
                            if queued > 0 {
                                VStack(alignment: .leading, spacing: 8) {
                                    Label("Queued · \(queued)", systemImage: "clock").font(.subheadline.bold())
                                        .foregroundStyle(theme.blue).accessibilityLabel("Queued · \(queued)")
                                    ForEach(session.queuedPrompts ?? []) { prompt in
                                        Divider()
                                        Text(verbatim: prompt.content).font(.callout).textSelection(.enabled)
                                    }
                                }.modifier(Panel())
                            }
                            if let question = session.phoneQuestion {
                                PhoneQuestion(space: space, target: target, prompt: question, issue: replyIssue,
                                              current: { phone.visit == visit }) { issue in
                                    rejectedReply = (question, issue)
                                }.id(question)
                            } else if session.needsYou {
                                VStack(alignment: .leading, spacing: 8) {
                                    Label("Needs you", systemImage: "exclamationmark.circle").foregroundStyle(theme.amber)
                                    if let prompt = session.prompt?.question ?? session.prompt?.title ?? session.failedPrompt?.content {
                                        PhoneDocument(source: prompt)
                                    }
                                    Text("Review this request in an authorized client. This iPhone cannot grant permissions or approve plans.")
                                        .font(.footnote).foregroundStyle(theme.muted)
                                }.modifier(Panel())
                            }
                            if session.status == "running" {
                                Label(session.activity ?? "Working", systemImage: "waveform")
                                    .font(.footnote.weight(.medium)).foregroundStyle(theme.blue).lineLimit(2)
                            }
                        } else if space.detailError == nil && space.error == nil {
                            ProgressView("Reading conversation…").frame(maxWidth: .infinity)
                        }
                        if space.detailError != nil || space.detail?.needsYou == true {
                            BrowserLink(phone: phone, title: "Open session in Safari")
                        }
                        if !space.ready, space.error != nil || space.detailError != nil,
                           space.detail?.key != key, !space.draft(target).isEmpty {
                            VStack(alignment: .leading, spacing: 8) {
                                Label(space.blocked(target) ? "Unconfirmed send" : "Draft on this iPhone",
                                      systemImage: "pencil").font(.subheadline.bold()).foregroundStyle(theme.amber)
                                Text(space.blocked(target)
                                     ? "Read-only until the hub is available. Delivery is not confirmed. Reconnect and check before sending again."
                                     : "Read-only until the hub is available. Your draft is still saved on this iPhone.")
                                    .font(.footnote).foregroundStyle(theme.muted)
                                Text(verbatim: space.draft(target)).font(.callout).textSelection(.enabled)
                            }.modifier(Panel())
                        }
                        Color.clear.frame(height: 1).id("latest")
                    }
                    .padding(16)
                  }
                  .defaultScrollAnchor(.bottom, for: .initialOffset)
                  .id(phone.transcriptID)
                  .scrollDismissesKeyboard(.interactively)
                  .refreshable { await space.refresh() }
                  .modifier(FollowLatest(scroll: scroll))
                }
                if space.detail?.key == key {
                    PhoneComposer(space: space, target: target, current: { phone.visit == visit }).id(target)
                }
            }
            .background(theme.page.ignoresSafeArea())
            .navigationTitle(row.title)
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar(.visible, for: .navigationBar)
            #endif
            .toolbar {
                Button("Knowledge", systemImage: "book") { files = true }
                    .disabled(space.detail?.key != key)
                if phone.browserURL != nil {
                    Button("Open in Safari", systemImage: "safari", action: phone.openSafari)
                }
            }
            .task(id: target) {
                guard !Task.isCancelled, phone.visit == visit, space.selection == target, !space.isSample,
                      space.detail?.key != key else { return }
                if !space.ready { await space.refresh() }
                else { await space.loadSelection() }
            }
            .onAppear {
                guard phone.visit == visit, space.selection == target else { return }
                space.chatCovered = files
                space.readerVisible = true
            }
            .onDisappear { phone.endReading(target, visit: visit) }
            .onChange(of: files) {
                guard phone.visit == visit, space.selection == target else { return }
                space.chatCovered = files
                if files { space.interruptVoice() }
            }
            .accessibilityHidden(files)
            .sheet(isPresented: $files) {
                VStack(spacing: 0) {
                    SessionFiles(phone: phone, target: target)
                    dock
                }
                .background(theme.page).presentationDragIndicator(.visible)
            }
        }
    }
}

private struct ActivityDisclosure: DisclosureGroupStyle {
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme

    func makeBody(configuration: Configuration) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Button {
                configuration.isExpanded.toggle()
            } label: {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Image(systemName: configuration.isExpanded ? "chevron.down" : "chevron.forward")
                        .font(.caption2.weight(.semibold)).frame(minWidth: 12)
                        .accessibilityHidden(true)
                    configuration.label.font(.footnote.weight(.medium))
                        .multilineTextAlignment(.leading)
                        .lineLimit(type.isAccessibilitySize ? nil : 1).truncationMode(.middle)
                }
                .foregroundStyle(theme.muted)
                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityValue(configuration.isExpanded ? Text("Expanded") : Text("Collapsed"))
            if configuration.isExpanded {
                VStack(alignment: .leading, spacing: 12) { configuration.content }
                    .padding(.leading, type.isAccessibilitySize ? 0 : 18)
            }
        }
    }
}

struct FollowLatest: ViewModifier {
    let scroll: ScrollViewProxy
    var destination = "latest"
    @PhoneState private var following = true
    @PhoneState private var interacting = false
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme

    func body(content: Content) -> some View {
        let reader = content
            .onScrollPhaseChange { _, phase, context in
                if phase == .tracking || phase == .interacting || phase == .decelerating {
                    interacting = true
                } else if phase == .idle, interacting {
                    following = context.geometry.contentSize.height - context.geometry.visibleRect.maxY < 48
                    interacting = false
                }
            }
            .onScrollGeometryChange(for: CGFloat.self) { $0.contentSize.height } action: { old, new in
                if new > 0 && old != new && following && !interacting {
                    scroll.scrollTo(destination, anchor: .bottom)
                }
            }
        VStack(spacing: 0) {
            reader.overlay(alignment: .bottom) {
                if !type.isAccessibilitySize { latest }
            }
            if type.isAccessibilitySize { latest }
        }
    }

    @ViewBuilder private var latest: some View {
        if !following {
            Button {
                following = true
                withAnimation(still ? nil : .snappy) { scroll.scrollTo(destination, anchor: .bottom) }
            } label: {
                Label("Latest", systemImage: "arrow.down").font(.subheadline.bold())
                    .padding(.horizontal, 14).frame(minHeight: 44)
                    .background(theme.panel, in: Capsule()).shadow(color: .black.opacity(0.16), radius: 6)
            }
            .padding(.bottom, 6)
        }
    }
}

struct Turn: View {
    let message: Message
    let assistant: String
    @Theme private var theme
    private var author: String {
        switch message.role {
        case "user": "You"
        case "assistant": assistant
        default: message.role.capitalized
        }
    }
    var body: some View {
        let mine = message.role == "user"
        VStack(alignment: mine ? .trailing : .leading, spacing: 7) {
            HStack(spacing: 6) {
                if mine { Spacer() }
                if mine, let state = message.deliveryState ?? message.state {
                    Text(state.capitalized).font(.caption.weight(.medium)).foregroundStyle(theme.muted)
                }
                if !mine {
                    Image(systemName: message.role == "activity" ? "terminal" : "sparkle")
                        .font(.caption).foregroundStyle(theme.accent)
                    Text(verbatim: author).font(.caption.bold()).foregroundStyle(theme.accent)
                }
                if let source = message.source { Text(source).font(.caption).foregroundStyle(theme.muted) }
                if let date = (try? Date(message.createdAt, strategy: .iso8601.time(includingFractionalSeconds: true)))
                    ?? (try? Date(message.createdAt, strategy: .iso8601)) {
                    Text(date, style: .time).font(.caption2).foregroundStyle(theme.muted)
                }
            }
            if message.role == "assistant" || message.role == "user" {
                if let kind = LocalDocument.wholeMessage(message.content), message.streaming != true {
                    OfflinePreview(kind: kind, source: message.content).id(message.content)
                } else {
                    PhoneDocument(source: message.content, streaming: message.streaming == true)
                        .padding(mine ? 13 : 0)
                        .background(mine ? theme.blue.opacity(0.12) : Color.clear, in: RoundedRectangle(cornerRadius: 18))
                }
            } else {
                Text(verbatim: message.content)
                    .font(message.role == "activity" ? .footnote.monospaced() : .body)
                    .textSelection(.enabled).fixedSize(horizontal: false, vertical: true)
                    .padding(mine ? 13 : 0)
                    .background(mine ? theme.blue.opacity(0.12) : Color.clear, in: RoundedRectangle(cornerRadius: 18))
            }
            ForEach(message.attachments ?? []) { file in
                Label(file.name, systemImage: "paperclip").font(.caption).foregroundStyle(theme.muted)
            }
        }
        .frame(maxWidth: .infinity, alignment: mine ? .trailing : .leading)
        .padding(.leading, mine ? 24 : 0)
    }
}
