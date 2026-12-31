import SwiftUI
import AgenticKit
#if os(iOS)
import UIKit
#endif

extension Session {
    var phoneRuntime: String? {
        guard let runtime else { return nil }
        let parts = [runtime.model, runtime.mode?.capitalized].compactMap { $0 }.filter { !$0.isEmpty }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }
}

struct PhoneComposer: View {
    let space: Workspace
    let target: Target
    let current: () -> Bool
    @Theme private var theme
    #if os(iOS)
    @PhoneState private var input = ComposerInput()
    private var editing: Bool { input.editing }
    #else
    @FocusState private var editing: Bool
    @PhoneState private var selection: TextSelection?
    #endif
    @Environment(\.dynamicTypeSize) private var type
    @PhoneState private var deliveryCheck = false
    private var oracle: Bool { target.key == nil }
    private var queue: Bool { !oracle && (space.detail?.status == "running" || space.detail?.executionMode == "tmux") }
    private var action: String { oracle ? "Ask" : queue ? "Queue" : "Send" }

    var body: some View {
        let voice = space.voice?.target == target ? space.voice : nil
        let draft = Binding(get: { [space, target] in voice?.displayText ?? space.draft(target) }, set: { [space, target] text in
            guard current(), voice == nil && space.voice?.target != target && !space.blocked(target) else { return }
            space.edit(text, for: target)
        })
        VStack(alignment: .leading, spacing: 6) {
            if let problem = space.draftWarning ?? space.failure(target) { Notice(text: problem) }
            if space.blocked(target) {
                Button("Resolve delivery…") {
                    // A read-only text selection can still own first responder.
                    // Resign before the dialog can turn editing back on.
                    endEditing()
                    deliveryCheck = true
                }
                    .foregroundStyle(theme.amber).frame(minHeight: 44)
                    .confirmationDialog("Check the session and its queue before deciding.", isPresented: $deliveryCheck,
                                        titleVisibility: .visible) {
                        Button("Already received · Clear draft") { if current() { space.resolveDelivery(target, accepted: true) } }
                        Button("Not received · Keep draft") { if current() { space.resolveDelivery(target, accepted: false) } }
                        Button("Cancel", role: .cancel) {}
                    }
            }
            if space.actionUncertain {
                Notice(text: "Check the hub before repeating your last response.")
                Button("I checked the request") { space.acknowledgeAction() }.frame(minHeight: 44)
            }
            if let voice {
                if type.isAccessibilitySize {
                    ScrollView { DictationPanel(voice: voice, space: space) }.frame(maxHeight: 210)
                } else { DictationPanel(voice: voice, space: space) }
            }
            Group {
                if !oracle && !editing && voice == nil, let runtime = space.detail?.phoneRuntime,
                   !type.isAccessibilitySize || space.detail?.runtime?.allowAllPermissions == true {
                    HStack(spacing: 5) {
                        Image(systemName: "cpu")
                        Text(verbatim: runtime).lineLimit(1).truncationMode(.middle)
                        Spacer()
                        if space.detail?.runtime?.allowAllPermissions == true {
                            Text("Allow all").foregroundStyle(theme.amber)
                        }
                    }.font(.caption).foregroundStyle(theme.muted).padding(.horizontal, 10)
                }
                HStack(alignment: .bottom, spacing: 5) {
                    let placeholder = type.isAccessibilitySize ? (oracle ? "Ask" : "Draft") : (oracle ? "Ask Oracle" : "Message this session")
                    let disabled = voice != nil || space.sending(target) || space.archiveLocked
                    let blocked = space.blocked(target)
                    let lines = type.isAccessibilitySize ? 2 : 5
                    Group {
                        #if os(iOS)
                        DraftEditor(input: input, text: draft, editable: !disabled && !blocked, selectable: !disabled,
                                    color: voice == nil ? theme.ink : theme.accent, lines: lines)
                            .overlay(alignment: .leading) {
                                if draft.wrappedValue.isEmpty {
                                    Text(placeholder).font(.body).lineLimit(1).foregroundStyle(.tertiary)
                                        .allowsHitTesting(false).accessibilityHidden(true)
                                }
                            }
                        #else
                        TextField(placeholder, text: draft, selection: $selection, axis: .vertical)
                            .lineLimit(1...lines).font(.body).textFieldStyle(.plain).focused($editing)
                            .disabled(blocked)
                        #endif
                    }
                    .padding(.leading, 10).padding(.vertical, 10).frame(minHeight: 44)
                    .accessibilityLabel(oracle ? "Ask Oracle" : "Message this session")
                    .accessibilityIdentifier(oracle ? "oracle-composer" : "session-composer")
                    .disabled(disabled)
                    .foregroundStyle(voice == nil ? theme.ink : theme.accent)
                    if editing && type.isAccessibilitySize {
                        Button(action: endEditing) {
                            Image(systemName: "keyboard.chevron.compact.down").font(.system(size: 22))
                                .frame(width: 46, height: 46)
                        }.accessibilityLabel("Dismiss keyboard")
                    } else if voice == nil && space.voiceAvailable && !space.busy && !space.blocked(target) && !space.archiveLocked {
                        Button {
                            let original = space.draft(target)
                            let range: Range<String.Index>?
                            #if os(iOS)
                            range = input.selection(in: original)
                            #else
                            if case .selection(let current) = selection?.indices { range = current } else { range = nil }
                            #endif
                            endEditing()
                            space.prepareVoice(target, insertion: original.utf8.elementsEqual(space.draft(target).utf8) ? range : nil)
                        } label: {
                            Image(systemName: "mic").font(.system(size: type.isAccessibilitySize ? 25 : 19)).frame(width: 44, height: 44)
                        }.accessibilityLabel("Dictate into draft")
                    }
                    Button {
                        endEditing()
                        Task { if current() { await space.submit(target) } }
                    } label: {
                        Group {
                            if space.sending(target) { ProgressView() }
                            else if queue { Text("Queue").font(.subheadline.bold()).fixedSize().padding(.horizontal, 12) }
                            else { Image(systemName: "arrow.up").font(.system(size: type.isAccessibilitySize ? 25 : 19, weight: .bold)) }
                        }
                        .foregroundStyle(Graphite.black).frame(minWidth: 44, minHeight: 44)
                        .background(theme.fill, in: Capsule())
                    }
                    .accessibilityLabel(action).disabled(!space.canSend(target)).opacity(space.canSend(target) ? 1 : 0.45)
                }
                .padding(5).background(theme.panel, in: RoundedRectangle(cornerRadius: 24))
                .overlay(RoundedRectangle(cornerRadius: 24).strokeBorder(editing ? theme.accent : theme.line, lineWidth: editing ? 1.5 : 1))
                .shadow(color: .black.opacity(0.07), radius: 6, y: 2)
                if !space.isSample && (queue || !space.ready || space.detail?.writable == false && !oracle || unsupported) {
                    Text(hint).font(.caption).foregroundStyle(theme.muted).padding(.horizontal, 8)
                }
            }
        }
        .buttonStyle(Press()).padding(.horizontal, 12).padding(.vertical, 6)
        .background(theme.page)
        #if os(iOS)
        .onChange(of: space.chatCovered) {
            // The Knowledge sheet can insert text without asking the composer to resign.
            if !oracle && space.chatCovered && input.view?.markedTextRange != nil { endEditing() }
        }
        #endif
        .onDisappear {
            if current(), space.voice?.target == target { space.interruptVoice() }
        }
    }

    private var unsupported: Bool {
        !oracle && !space.isSample && space.detail.map { !space.data.supportsPhoneMessages($0) } == true
    }

    private func endEditing() {
        #if os(iOS)
        guard let editor = input.view else { return }
        // Resigning alone can leave a marked range blocking the next draft or voice preview.
        if editor.markedTextRange != nil { editor.unmarkText() }
        editor.resignFirstResponder()
        #else
        editing = false
        #endif
    }

    private var hint: String {
        if !space.ready { return "Not connected. Draft only." }
        if unsupported { return "Safe delivery unavailable for this session. Use the browser." }
        if space.detail?.writable != true { return "Session unavailable for messages. You can still draft." }
        if space.detail?.executionMode == "tmux" { return "Queue only · terminal drafts won’t be replaced." }
        return "Running · your message will join the queue."
    }
}

#if os(iOS)
@MainActor @Observable private final class ComposerInput: NSObject, UITextViewDelegate {
    @ObservationIgnored weak var view: UITextView?
    @ObservationIgnored var binding: Binding<String>?
    @ObservationIgnored var synchronized = ""
    private(set) var editing = false

    func textViewDidBeginEditing(_ textView: UITextView) { editing = true }

    func textViewDidChange(_ textView: UITextView) {
        guard textView === view, textView.isEditable else { return }
        let value = textView.text ?? ""
        // Workspace observation can re-enter updateUIView in willSet, before the new draft is readable.
        binding?.wrappedValue = value
        synchronized = value
        textView.invalidateIntrinsicContentSize()
    }

    func textViewDidEndEditing(_ textView: UITextView) {
        guard textView === view else { return }
        if textView.text != synchronized { textViewDidChange(textView) }
        editing = false
    }

    func selection(in draft: String) -> Range<String.Index>? {
        guard let view, view.text.utf8.elementsEqual(draft.utf8) else { return nil }
        return Range(view.selectedRange, in: draft)
    }
}

private struct DraftEditor: UIViewRepresentable {
    let input: ComposerInput
    @Binding var text: String
    let editable: Bool
    let selectable: Bool
    let color: Color
    let lines: Int

    func makeUIView(context: Context) -> UITextView {
        let view = UITextView()
        view.backgroundColor = .clear
        view.font = .preferredFont(forTextStyle: .body)
        view.adjustsFontForContentSizeCategory = true
        view.textContainerInset = .zero
        view.textContainer.lineFragmentPadding = 0
        view.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        view.delegate = input
        input.view = view
        return view
    }

    func updateUIView(_ view: UITextView, context: Context) {
        input.binding = $text
        if view.isEditable != editable || view.isSelectable != selectable {
            view.isEditable = editable
            view.isSelectable = selectable
            if selectable { view.accessibilityTraits.remove(.notEnabled) }
            else { view.accessibilityTraits.insert(.notEnabled) }
        }
        let ink = UIColor(color)
        if view.textColor != ink { view.textColor = ink }
        // UIKit can have a newer edit in storage before its delegate publishes it. A keyboard
        // layout pass must not restore the previous binding over that edit or marked text.
        guard view.markedTextRange == nil, !input.editing || view.text == input.synchronized else { return }
        if view.text != text {
            view.text = text
            view.invalidateIntrinsicContentSize()
        }
        input.synchronized = text
    }

    func sizeThatFits(_ proposal: ProposedViewSize, uiView: UITextView, context: Context) -> CGSize? {
        guard let width = proposal.width, width.isFinite, width > 0, let font = uiView.font else { return nil }
        let height = uiView.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude)).height
        return CGSize(width: width, height: ceil(min(max(font.lineHeight, height), font.lineHeight * CGFloat(lines))))
    }
}
#endif

struct PhoneQuestion: View {
    let space: Workspace
    let target: Target
    let prompt: Prompt
    let issue: String?
    let current: () -> Bool
    let rejected: (String) -> Void
    @PhoneState private var selected = [String]()
    @PhoneState private var text = ""
    @Theme private var theme
    private var answer: Decision {
        text.isEmpty ? .choices(selected) : .freeform(text)
    }
    private var valid: Bool {
        space.ready && !space.busy && !space.actionUncertain && space.selection == target &&
            space.detail?.phoneQuestion == prompt && space.detailError == nil &&
            (try? prompt.encode(answer)) != nil
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            Label("Question", systemImage: "questionmark.bubble").font(.headline).foregroundStyle(theme.amber)
            PhoneDocument(source: prompt.question ?? "")
            ForEach(Array((prompt.choices ?? []).enumerated()), id: \.offset) { _, choice in
                let picked = selected.contains(choice)
                Button {
                    text = ""
                    if picked { selected.removeAll { $0 == choice } }
                    else if prompt.multiSelect == true { selected.append(choice) }
                    else { selected = [choice] }
                } label: {
                    Label(choice, systemImage: picked ? "checkmark.circle.fill" : "circle")
                        .foregroundStyle(picked ? theme.accent : theme.ink)
                        .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                }.disabled(space.acting)
            }
            if prompt.allowFreeform == true {
                TextField("Your answer", text: $text, axis: .vertical).lineLimit(1...6)
                    .padding(12).background(theme.page, in: RoundedRectangle(cornerRadius: 10))
                    .onChange(of: text) { if !text.isEmpty { selected = [] } }.disabled(space.acting)
            }
            if let issue { Notice(text: issue) }
            Button {
                let decision = answer
                Task {
                    guard current(), valid else { return }
                    if !(await space.respond(decision, to: prompt, in: target)), current(), let issue = space.actionError {
                        rejected(issue)
                    }
                }
            } label: {
                ActionLabel(title: "Send answer", symbol: "paperplane", primary: true)
            }.disabled(!valid).opacity(valid ? 1 : 0.5)
        }
        .modifier(Panel())
    }
}
