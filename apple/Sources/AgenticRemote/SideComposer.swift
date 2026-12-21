import AgenticKit
import SwiftUI

extension View {
    func composerSurface(active: Bool) -> some View {
        frame(height: active ? nil : 0).clipped().opacity(active ? 1 : 0)
            .disabled(!active).allowsHitTesting(active).accessibilityHidden(!active)
            #if DEBUG
            .transformEnvironment(\.previewPaneVisible) { $0 = $0 && active }
            #endif
    }
}

/// Reuse the native editor but give the side draft its own responder, undo history
/// and submit path. No session transfer, command or dictation handlers are active.
struct SideComposer: View {
    let desk: Desk
    let target: Target
    var focus: FocusState<Focus?>.Binding
    let height: CGFloat
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density
    @LocalState private var caret = ComposerCaret()
    @LocalState private var marked = false
    @LocalState private var listHeight: CGFloat = 72
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    private var thread: SideThread { space.sideThread(target) }
    private var compact: Bool { height < 480 }
    private var visible: Bool {
        space.selection == target && thread.open && !space.chatCovered && !desk.showSettings &&
            !desk.showTasks && !desk.newSession && !desk.showPrevious && desk.profilePrompt == nil
    }
    private var prompt: String { thread.entries.isEmpty ? "Ask about this conversation…" : "Ask a follow-up…" }
    private var canAsk: Bool { visible && !marked && space.canAskSide(target) }

    var body: some View {
        VStack(alignment: .leading, spacing: compact ? 5 : 9) {
            HStack(spacing: 8) {
                Image(systemName: "questionmark.bubble").foregroundStyle(p.green)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Side questions").font(.system(size: 13, weight: .semibold))
                    Text("Answered from this conversation. Nothing is sent to the session.")
                        .font(.caption).foregroundStyle(p.muted).fixedSize(horizontal: false, vertical: true)
                }.frame(maxWidth: .infinity, alignment: .leading)
                if !thread.entries.isEmpty && !thread.pending {
                    Button("Clear") {
                        guard visible, !thread.pending else { return }
                        space.clearSide(target)
                        focus.wrappedValue = .side
                    }.buttonStyle(V2ButtonStyle(.quiet)).sampleFrame("clearSide")
                }
                Button("Back to message", systemImage: "xmark", action: close)
                    .buttonStyle(V2ButtonStyle(.icon)).labelStyle(.iconOnly)
                    .help("Back to message (Esc)").sampleFrame("backMessage")
            }
            if thread.open && !thread.entries.isEmpty { history }
            if let reason = space.sideUnavailable(target) {
                Text(reason).foregroundStyle(p.amber).font(.caption)
            } else if thread.draft.utf16.count > SideThread.questionLimit {
                Text("Shorten your question to 4,000 characters.").foregroundStyle(p.amber).font(.caption)
            }
            Divider()
            HStack(alignment: .bottom, spacing: 8) {
                ZStack(alignment: .topLeading) {
                    if thread.draft.isEmpty && !marked {
                        Text(prompt).font(.system(size: density.size(14))).foregroundStyle(p.muted)
                            .padding(.top, 3).allowsHitTesting(false).accessibilityHidden(true)
                    }
                    ComposerEditor(value: thread.draft, voice: nil, prompt: "Side question", focus: focus, field: .side,
                                   maxLines: compact ? 2 : 5, canEdit: visible, caret: caret, marked: $marked,
                                   edit: { if visible { space.editSide($0, for: target) } },
                                   submit: { _ in ask() }, recall: { step in
                        guard step == 0, visible, !marked else { return false }
                        close()
                        return true
                    }).focused(focus, equals: .side)
                }.frame(minWidth: 0, maxWidth: .infinity, minHeight: 29, alignment: .topLeading)
                if let row = space.detail { TurnStopButton(space: space, target: target, row: row) }
                Button("Ask", action: ask).buttonStyle(V2ButtonStyle(.primary))
                    .disabled(!canAsk).help("Ask on the side (↩)").sampleFrame("askButton")
            }
            if !compact {
                Text(thread.pending ? "Answering… You can type your follow-up." : "Return asks · ⇧Return adds a line · Esc back to message")
                    .font(.caption).foregroundStyle(p.muted)
            }
        }.padding(compact ? 8 : 12)
            .foregroundStyle(p.text).background(p.panel, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(p.green.opacity(0.74),
                style: StrokeStyle(lineWidth: 1.3, dash: [5, 4])).allowsHitTesting(false))
            .accessibilityElement(children: .contain).accessibilityLabel("Side questions")
            .onKeyPress(.escape) {
                guard visible, !marked else { return .ignored }
                close()
                return .handled
            }
            .sampleFrame("askInline")
    }

    private var history: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                ForEach(thread.entries) { entry in
                    VStack(alignment: .leading, spacing: 5) {
                        Text(verbatim: entry.question).font(.callout.weight(.semibold))
                            .textSelection(.enabled).fixedSize(horizontal: false, vertical: true)
                        if let answer = entry.answer {
                            MessageText(text: answer, markdown: true, mode: .conversation).sampleFrame("sideAnswer")
                        } else if let error = entry.error {
                            Text(verbatim: error).font(.callout).foregroundStyle(p.danger)
                            Button("Try again") {
                                if visible { space.retrySide(entry.id, in: target) }
                            }.disabled(thread.pending || space.sideUnavailable(target) != nil)
                                .sampleFrame("sideRetry")
                        } else {
                            HStack {
                                ProgressView().controlSize(.mini)
                                Text("Thinking…").font(.callout).foregroundStyle(p.muted)
                            }.sampleFrame("sidePending")
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(.leading, 10)
                        .overlay(alignment: .leading) { Capsule().fill(p.green.opacity(0.5)).frame(width: 2) }
                }
            }.padding(.vertical, 4)
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { listHeight = $0 }
        }.frame(height: min(listHeight, max(54, min(265, height * 0.45 - 62))))
            .defaultScrollAnchor(.bottom).scrollBounceBehavior(.basedOnSize)
            .accessibilityLabel("Side question thread")
    }

    private func ask() {
        guard canAsk else { return }
        space.submitSide(target)
        focus.wrappedValue = .side
    }
    private func close() {
        guard visible, !marked else { return }
        desk.toggleSide(target)
    }
}

struct TurnStopButton: View {
    let space: Workspace
    let target: Target
    let row: Session
    var body: some View {
        if !space.isSample && space.controls(row).canStop {
            Button {
                Task { await space.execute(.stop, in: target, expecting: row) }
            } label: {
                Image(systemName: "stop.fill").frame(width: 28, height: 30).contentShape(Rectangle())
            }.buttonStyle(.plain).accessibilityLabel("Stop current turn").help("Stop current turn")
                .disabled(!space.ready || space.busy || space.refreshing || space.actionUncertain ||
                    !space.data.current(row.computerId) || space.blocked(target) ||
                    space.voice?.target == target || space.detailError != nil)
        }
    }
}
