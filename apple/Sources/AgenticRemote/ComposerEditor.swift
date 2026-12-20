import AgenticKit
import SwiftUI

/// Return is local to this first responder. A scene shortcut would also fire in search
/// fields, over an IME candidate window or underneath an app-owned dialog.
private final class MessageEditor: NSTextView {
    var submit: ((Bool) -> Void)?
    var recall: ((Int) -> Bool)?
    var editing: ((Bool) -> Void)?
    var previousSpan: NSRange?
    var followTail = true

    private func handleReturn(_ event: NSEvent) -> Bool {
        guard event.type == .keyDown, event.keyCode == 36 || event.keyCode == 76,
              window?.firstResponder === self else { return false }
        if hasMarkedText() { return false }
        guard !event.isARepeat, isEditable, window?.attachedSheet == nil else { return true }
        if event.modifierFlags.contains(.shift) { insertNewlineIgnoringFieldEditor(nil) }
        else { submit?(!event.modifierFlags.intersection([.command, .control]).isEmpty) }
        return true
    }

    override func keyDown(with event: NSEvent) {
        if !hasMarkedText(), isEditable, !event.isARepeat, window?.attachedSheet == nil,
           event.modifierFlags.intersection([.shift, .option, .control, .command]).isEmpty {
            let caret = selectedRange()
            if event.keyCode == 53, recall?(0) == true { return }
            if caret.length == 0, event.keyCode == 126, (caret.location == 0 || !string.contains("\n")),
               recall?(1) == true { return }
            if caret.length == 0, event.keyCode == 125, (caret.location == string.utf16.count || !string.contains("\n")),
               recall?(-1) == true { return }
        }
        if !handleReturn(event) { super.keyDown(with: event) }
    }

    override func performKeyEquivalent(with event: NSEvent) -> Bool {
        handleReturn(event) || super.performKeyEquivalent(with: event)
    }

    override func becomeFirstResponder() -> Bool {
        let accepted = super.becomeFirstResponder()
        if accepted { editing?(true) }
        return accepted
    }

    override func resignFirstResponder() -> Bool {
        let accepted = super.resignFirstResponder()
        if accepted { editing?(false) }
        return accepted
    }
}

@MainActor final class ComposerCaret {
    weak var editor: NSTextView?
    var range: NSRange? { editor?.selectedRange() }
}

struct ComposerEditor: NSViewRepresentable {
    let value: String
    let voice: VoiceDraft?
    let prompt: String
    var focus: FocusState<Focus?>.Binding
    let field: Focus
    let maxLines: Int
    let canEdit: Bool
    let caret: ComposerCaret
    @Binding var marked: Bool
    let edit: (String) -> Void
    let submit: (Bool) -> Void
    let recall: (Int) -> Bool
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density

    @MainActor final class Coordinator: NSObject, NSTextViewDelegate {
        var parent: ComposerEditor
        private let history = UndoManager()
        func undoManager(for view: NSTextView) -> UndoManager? { history }
        var updating = false
        var observer: NSObjectProtocol?
        var requested = false
        init(_ parent: ComposerEditor) { self.parent = parent }
        func textDidChange(_ note: Notification) {
            guard !updating, let editor = note.object as? NSTextView else { return }
            parent.marked = editor.hasMarkedText()
            if !editor.hasMarkedText(), parent.voice == nil { parent.edit(editor.string) }
        }
        func textViewDidChangeSelection(_ note: Notification) {
            guard !updating, let editor = note.object as? NSTextView else { return }
            parent.marked = editor.hasMarkedText()
        }
        func textView(_ editor: NSTextView, shouldChangeTextIn range: NSRange, replacementString: String?) -> Bool {
            guard !updating, let voice = parent.voice, let replacementString else { return true }
            guard !editor.hasMarkedText(), editor.string == voice.displayed else { return false }
            voice.applyEdit(range, replacement: replacementString)
            return true
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeNSView(context: Context) -> NSScrollView {
        let scroll = NSScrollView()
        scroll.drawsBackground = false
        scroll.hasVerticalScroller = true
        scroll.autohidesScrollers = true
        scroll.scrollerStyle = .overlay
        let editor = MessageEditor(frame: .zero)
        caret.editor = editor
        editor.isRichText = false
        editor.isAutomaticQuoteSubstitutionEnabled = false
        editor.isAutomaticDashSubstitutionEnabled = false
        editor.isAutomaticTextReplacementEnabled = false
        editor.isAutomaticSpellingCorrectionEnabled = false
        editor.allowsUndo = true
        editor.drawsBackground = false
        editor.isHorizontallyResizable = false
        editor.isVerticallyResizable = true
        editor.autoresizingMask = [.width]
        editor.textContainerInset = NSSize(width: 0, height: 3)
        editor.textContainer?.widthTracksTextView = true
        editor.textContainer?.lineFragmentPadding = 0
        editor.textContainer?.containerSize = .init(width: 1, height: CGFloat.greatestFiniteMagnitude)
        editor.delegate = context.coordinator
        editor.submit = { [weak coordinator = context.coordinator] in coordinator?.parent.submit($0) }
        editor.recall = { [weak coordinator = context.coordinator] in coordinator?.parent.recall($0) ?? false }
        editor.editing = { [weak coordinator = context.coordinator, weak editor] active in
            Task { @MainActor in
                guard let coordinator, let editor, editor.delegate === coordinator,
                      (editor.window?.firstResponder === editor) == active else { return }
                let parent = coordinator.parent
                if active { parent.focus.wrappedValue = parent.field }
                // SwiftUI may not have committed the new focus yet. Clearing it
                // here would resign the transcript immediately after a drag.
                else if parent.focus.wrappedValue == parent.field, !(editor.window?.firstResponder is TranscriptSelection) {
                    parent.focus.wrappedValue = nil
                }
            }
        }
        scroll.documentView = editor
        context.coordinator.observer = NotificationCenter.default.addObserver(forName: NSScrollView.didLiveScrollNotification,
            object: scroll, queue: .main) { [weak scroll, weak editor] _ in
            MainActor.assumeIsolated {
                guard let editor, let scroll else { return }
                editor.followTail = editor.bounds.maxY - scroll.documentVisibleRect.maxY < 16
            }
        }
        return scroll
    }

    func updateNSView(_ scroll: NSScrollView, context: Context) {
        guard let editor = scroll.documentView as? MessageEditor else { return }
        let coordinator = context.coordinator
        coordinator.parent = self
        coordinator.updating = true
        defer { coordinator.updating = false }
        let p = Palette(scheme)
        let font = NSFont.systemFont(ofSize: density.size(14))
        let desired = voice?.displayed ?? value
        let span = voice?.span
        editor.setAccessibilityLabel(prompt)
        editor.isEditable = canEdit
        editor.allowsUndo = voice == nil
        let changed = editor.string != desired
        if !editor.hasMarkedText(), changed || span != editor.previousSpan || editor.font != font || editor.textColor != NSColor(p.text) {
            let caret = editor.selectedRange()
            let previous = editor.previousSpan
            let len = desired.utf16.count
            let delta = len - editor.string.utf16.count
            if changed {
                editor.undoManager?.removeAllActions(withTarget: editor)
                editor.string = desired
            }
            editor.font = font
            editor.textColor = NSColor(p.text)
            editor.insertionPointColor = NSColor(p.green)
            editor.previousSpan = span
            if let span, let voice, !voice.preview.isEmpty, NSMaxRange(span) <= len {
                let tentative = min(span.length, voice.tentativeLength)
                editor.textStorage?.addAttribute(.foregroundColor, value: NSColor(p.muted),
                    range: NSRange(location: NSMaxRange(span) - tentative, length: tentative))
            }
            if changed {
                let cursor: NSRange
                if let previous, caret.location >= NSMaxRange(previous) {
                    cursor = NSRange(location: max(0, min(len, caret.location + delta)), length: 0)
                } else if let span, previous == nil || caret.location >= span.location {
                    cursor = NSRange(location: NSMaxRange(span), length: 0)
                } else {
                    cursor = NSRange(location: min(len, caret.location), length: 0)
                }
                editor.setSelectedRange(cursor)
                if editor.followTail { editor.scrollRangeToVisible(cursor) }
            }
            if voice == nil { editor.followTail = true }
        }
        let wants = focus.wrappedValue == field
        if wants && !coordinator.requested {
            Task { @MainActor [weak editor, weak coordinator] in
                guard let editor, let window = editor.window, let coordinator, editor.delegate === coordinator,
                      coordinator.parent.focus.wrappedValue == field,
                      window.attachedSheet == nil, window.firstResponder !== editor else { return }
                window.makeFirstResponder(editor)
            }
        } else if !wants && coordinator.requested && editor.window?.firstResponder === editor {
            editor.window?.makeFirstResponder(nil)
        }
        coordinator.requested = wants
    }

    func sizeThatFits(_ proposal: ProposedViewSize, nsView: NSScrollView, context: Context) -> CGSize? {
        guard let width = proposal.width, width > 0 else { return nil }
        let font = NSFont.systemFont(ofSize: density.size(14))
        let lines = max(1, maxLines)
        let height = ceil(NSLayoutManager().defaultLineHeight(for: font))
        let text = voice?.displayed ?? value
        let measured = text.isEmpty ? height : text.utf16.count > 4_096 ? height * CGFloat(lines) :
            ceil((text as NSString).boundingRect(with: .init(width: width, height: height * CGFloat(lines)),
                options: [.usesLineFragmentOrigin, .usesFontLeading], attributes: [.font: font]).height)
        return CGSize(width: width, height: min(CGFloat(lines) * height, max(height, measured)) + 7)
    }

    static func dismantleNSView(_ view: NSScrollView, coordinator: Coordinator) {
        if let observer = coordinator.observer { NotificationCenter.default.removeObserver(observer) }
        (view.documentView as? NSTextView)?.delegate = nil
    }
}
