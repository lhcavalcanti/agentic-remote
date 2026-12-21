import AgenticKit
import SwiftUI

struct QueueReview: Identifiable {
    let id = UUID()
    let target: Target
    let row: Session
}

struct QueueRecoverySheet: View {
    let space: Workspace
    let review: QueueReview
    @Environment(\.dismiss) private var dismiss
    @LocalState private var text: String
    @LocalState private var pending: SessionAction?
    @LocalState private var discardEdits = false

    init(space: Workspace, review: QueueReview) {
        self.space = space
        self.review = review
        _text = LocalState(initialValue: review.row.failedPrompt?.content ?? "")
    }

    private var row: Session { review.row }
    private var controls: SessionControls { space.controls(row) }
    private var dispatch: Bool { row.queuedDispatch != nil }
    private var edited: Bool { !dispatch && text != (row.failedPrompt?.content ?? "") }
    private var current: Bool {
        guard space.selection == review.target, let live = space.detail, live.key == row.key else { return false }
        return live.status == row.status && live.queuedDispatch == row.queuedDispatch && live.failedPrompt == row.failedPrompt
    }
    private var unavailable: Bool {
        !current || space.busy || space.refreshing || !space.ready || space.actionUncertain ||
            space.detailError != nil || space.blocked(review.target) || space.voice != nil || !space.data.current(row.computerId)
    }
    private var actionLabel: String {
        if dispatch { return "Discard queue item" }
        let verb = row.status == "running" ? "Queue" : "Send"
        return edited ? "\(verb) replacement" : "\(verb) original"
    }
    private var warning: String {
        if dispatch {
            return "Check the provider first. This message may already have been delivered. Discarding removes this queue item without resending it or cancelling provider work."
        }
        var message = "Review the restored message or replace it. Your separate draft won’t change."
        if row.failedPrompt?.uncertain == true {
            message = "This message may already have been delivered. Check the conversation and provider before submitting another copy."
        } else if row.failedPrompt?.reason == "terminal-start-timeout" {
            message = "The terminal didn’t start in time. " + message
        }
        if row.executionMode == "tmux" && row.status != "running" {
            message += " Sending replaces unsent text in the terminal."
        }
        return message
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(dispatch ? "Unconfirmed Send Now" : "Recover queued message").font(.title2.bold())
            Text(verbatim: "\(row.computerName) · \(row.title)").foregroundStyle(.secondary).lineLimit(2)
            if !current {
                FluidNotice(text: "The session or recovery changed. Close this review and refresh.")
            } else if space.actionUncertain || space.blocked(review.target) {
                FluidNotice(text: "Check the conversation or provider first. Close this review and choose “I checked delivery” before continuing.")
            } else if let issue = space.actionError {
                FluidNotice(text: issue)
            } else if !(dispatch ? controls.canDiscardDispatch : controls.canResolveFailure) {
                FluidNotice(text: "Safe recovery isn’t available. Refresh the session or update the owning computer.")
            }
            Text(verbatim: warning).fixedSize(horizontal: false, vertical: true)
            if let claim = row.queuedDispatch {
                ScrollView {
                    VStack(alignment: .leading, spacing: 8) {
                        if let message = claim.message { Text(verbatim: message).foregroundStyle(.secondary) }
                        Text(verbatim: claim.content ?? "Message text unavailable.").textSelection(.enabled)
                    }.frame(maxWidth: .infinity, alignment: .leading)
                }
            } else {
                TextEditor(text: $text).font(.body).v2Field().accessibilityLabel("Recovered message")
                    .disabled(space.acting)
                if controls.canResolveFailure && !controls.canSubmitRecovery(text) {
                    Text("Enter a nonempty message or a supported provider command within the length limit.").font(.callout)
                }
            }
            Divider()
            HStack {
                Button("Close") { if edited { discardEdits = true } else { dismiss() } }
                    .keyboardShortcut(.cancelAction).disabled(space.acting)
                Spacer()
                if space.acting { ProgressView().controlSize(.small) }
                if let claim = row.queuedDispatch {
                    Button("\(actionLabel)…", role: .destructive) { pending = .discardDispatch(claim, confirmed: true) }
                        .disabled(unavailable || !controls.canDiscardDispatch)
                } else if let failure = row.failedPrompt {
                    Button("\(actionLabel)…") { pending = .resolveFailure(failure, text, confirmed: true) }
                        .disabled(unavailable || !controls.canSubmitRecovery(text))
                }
            }
        }.padding(18).fluidSheet(idealWidth: 560, idealHeight: 440, minHeight: 360)
            .interactiveDismissDisabled(space.acting || edited)
            .v2Confirm("\(actionLabel)?", message: warning, presented: Binding(get: { pending != nil },
                set: { if !$0 { pending = nil } }), action: actionLabel, destructive: dispatch) {
                guard !unavailable, let pending else { return }
                Task {
                    if await space.execute(pending, in: review.target, expecting: row) != nil { dismiss() }
                }
            }
            .v2Confirm("Discard recovery edits?", message: "Only your changes in this window will be lost.",
                       presented: $discardEdits, action: "Discard edits", destructive: true) { dismiss() }
    }
}
