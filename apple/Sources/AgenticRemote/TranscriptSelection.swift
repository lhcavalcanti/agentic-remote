import AgenticKit
import SwiftUI

struct TranscriptFragment {
    let selection: TranscriptSelection
    let row: Int
    let id: String
    var call = 0

    func nested(_ index: Int) -> Self {
        var result = self
        result.call = index
        return result
    }
}

private enum FragmentKey: EnvironmentKey {
    static let defaultValue: TranscriptFragment? = nil
}

extension EnvironmentValues {
    var transcriptFragment: TranscriptFragment? {
        get { self[FragmentKey.self] }
        set { self[FragmentKey.self] = newValue }
    }
}

@MainActor enum TranscriptClipboard {
    static var board: NSPasteboard {
        #if DEBUG
        if ConnectedSweep.background { return ConnectedSweep.testBoard }
        #endif
        return .general
    }

    static func write(_ text: String) -> Bool {
        guard !text.isEmpty else { return false }
        let board = Self.board
        board.clearContents()
        return board.setString(text, forType: .string)
    }

    enum SessionValue: String, CaseIterable {
        case title = "Copy title", path = "Copy path", id = "Copy session ID"

        @MainActor func copy(from space: Workspace, owner: Target) {
            guard space.selection == owner, space.stillPresent(owner), let key = owner.key,
                  let row = space.data.session(key) else { return }
            switch self {
            case .title: TranscriptClipboard.copy(row.title)
            case .path: TranscriptClipboard.copy(row.cwd)
            case .id: TranscriptClipboard.copy(row.id)
            }
        }
    }

    struct SessionValueActions: View {
        let space: Workspace
        let owner: Target?

        var body: some View {
            if let owner {
                ForEach(SessionValue.allCases, id: \.self) { value in
                    Button(value.rawValue) { value.copy(from: space, owner: owner) }
                }
            }
        }
    }

    static func copy(_ text: String) {
        if !write(text) { NSSound.beep() }
    }

    // A transcript export is a projection of the session snapshot only, never
    // the workspace, activity detail endpoint, prompt queue or composer.
    @concurrent static func source(_ messages: [Message]) async -> String {
        var seen = Set<String>()
        var text = ""
        for message in messages {
            if Task.isCancelled { return "" }
            guard message.appGenerated != true, seen.insert(message.id).inserted else { continue }
            let role: String
            switch message.role {
            case "user": role = "You"
            case "assistant": role = "Assistant"
            case "notice": role = "Notice"
            case "activity": role = "Activity"
            default: continue
            }
            if !text.isEmpty { text += "\n\n" }
            text += role + ":\n" + message.content
            if message.role == "activity", let result = message.activityResult, !result.isEmpty, result != message.content {
                text += "\n" + result
            }
        }
        return text
    }
}

struct TranscriptResponder: NSViewRepresentable {
    let selection: TranscriptSelection
    let space: Workspace
    let target: Target
    let messages: [Message]
    let focus: FocusState<Focus?>.Binding

    func makeNSView(context: Context) -> TranscriptSelection { selection }
    func updateNSView(_ view: TranscriptSelection, context: Context) {
        view.space = space
        view.owner = target
        view.messages = messages
        view.focus = focus
    }
    static func dismantleNSView(_ view: TranscriptSelection, coordinator: Void) {
        view.owner = nil
        view.focus = nil
        view.clear()
    }
}

// One responder per transcript, outside the lazy stack. SwiftUI's selectable Text
// otherwise installs a separate field editor for each paragraph and table cell.
final class TranscriptSelection: NSView {
    weak var space: Workspace?
    var owner: Target?
    var messages = [Message]()
    var focus: FocusState<Focus?>.Binding?
    private var selectedAll: [Message]?
    private var export: Task<Void, Never>?
    let views = NSHashTable<TranscriptTextView>.weakObjects()
    // Keys follow visual order: lazy block, folded call, then field/row/column.
    // The message ID and selected bytes validate a remounted view before repaint.
    private struct Endpoint {
        let order: [Int]
        let offset: Int
    }
    private struct Slice {
        let id: String
        let range: NSRange
        let text, separator: String
    }
    private var anchor: Endpoint?
    private var slices = [[Int]: Slice]()
    private var session: Session? {
        guard let owner, let space, space.selection == owner, space.detail?.key == owner.key,
              space.stillPresent(owner) else { return nil }
        return space.detail
    }
    override var acceptsFirstResponder: Bool { true }
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
    override func resignFirstResponder() -> Bool {
        guard super.resignFirstResponder() else { return false }
        clear()
        return true
    }
    fileprivate func clear() {
        export?.cancel()
        selectedAll = nil
        anchor = nil
        slices.removeAll()
        for view in views.allObjects { view.highlight(nil) }
    }

    func restore(_ view: TranscriptTextView) {
        if selectedAll != nil {
            view.highlight(NSRange(location: 0, length: view.visibleLength))
            return
        }
        guard let slice = slices[view.order], slice.id == view.messageID,
              NSMaxRange(slice.range) <= view.string.utf16.count,
              (view.string as NSString).substring(with: slice.range) == slice.text else {
            view.highlight(nil)
            return
        }
        view.highlight(slice.range)
    }

    func begin(_ view: TranscriptTextView, offset: Int, clicks: Int, extending: Bool) {
        guard session != nil, window?.makeFirstResponder(self) == true else { return }
        // Move SwiftUI focus too, before the composer's deferred resignation can clear it.
        focus?.wrappedValue = .transcript
        if extending, anchor != nil {
            extend(to: Endpoint(order: view.order, offset: offset))
            return
        }
        clear()
        var range = NSRange(location: offset, length: 0)
        if clicks >= 2 {
            range = view.selectionRange(forProposedRange: range, granularity: clicks == 2 ? .selectByWord : .selectByParagraph)
        }
        anchor = Endpoint(order: view.order, offset: range.location)
        if range.length > 0 { extend(to: Endpoint(order: view.order, offset: NSMaxRange(range))) }
    }

    func drag(_ event: NSEvent) {
        guard anchor != nil, session != nil else { return }
        let point = event.locationInWindow
        var nearest: TranscriptTextView?
        var distance = CGFloat.infinity
        for view in views.allObjects where view.window === window {
            let visible = view.bounds.intersection(view.visibleRect)
            guard !visible.isEmpty else { continue }
            let rect = view.convert(visible, to: nil)
            let dx = max(rect.minX - point.x, point.x - rect.maxX, 0)
            let dy = max(rect.minY - point.y, point.y - rect.maxY, 0)
            // Follow the line under the pointer, even beyond its last glyph.
            let score = dy * (window?.frame.width ?? 1) + dx
            if score < distance { nearest = view; distance = score }
        }
        if let nearest {
            extend(to: Endpoint(order: nearest.order, offset: nearest.offset(point)))
        }
    }

    private func extend(to end: Endpoint) {
        guard let anchor else { return }
        let forward = anchor.order == end.order ? anchor.offset <= end.offset : anchor.order.lexicographicallyPrecedes(end.order)
        let (first, last) = forward ? (anchor, end) : (end, anchor)
        func includes(_ key: [Int]) -> Bool {
            !key.lexicographicallyPrecedes(first.order) && !last.order.lexicographicallyPrecedes(key)
        }
        // Keep selected text when scrolling retires a lazy row. Moving back
        // across the anchor must discard the old side of the drag.
        slices = slices.filter { includes($0.key) }
        for view in views.allObjects where view.window === window {
            let key = view.order
            guard includes(key) else { view.highlight(nil); continue }
            let length = view.visibleLength
            let lower = key == first.order ? min(length, first.offset) : 0
            let upper = key == last.order ? min(length, last.offset) : length
            let range = NSRange(location: lower, length: max(0, upper - lower))
            view.highlight(range)
            if let old = slices[key], old.id == view.messageID && old.range == range { continue }
            let part = (view.string as NSString).substring(with: range)
            slices[key] = Slice(id: view.messageID, range: range, text: part, separator: view.separator)
        }
    }

    @objc func copy(_ sender: Any?) {
        guard session != nil else { return }
        if let selectedAll { copySource(selectedAll); return }
        guard !slices.isEmpty else { return }
        var text = ""
        for key in slices.keys.sorted(by: { $0.lexicographicallyPrecedes($1) }) {
            guard let slice = slices[key] else { continue }
            if !text.isEmpty {
                text += text.hasSuffix("\n") && slice.separator.hasPrefix("\n") ?
                    String(slice.separator.dropFirst()) : slice.separator
            }
            text += slice.text
        }
        TranscriptClipboard.copy(text)
    }

    override func selectAll(_ sender: Any?) {
        guard session != nil else { return }
        clear()
        selectedAll = messages
        for view in views.allObjects { restore(view) }
    }

    private func copySource(_ rows: [Message]) {
        export?.cancel()
        let revision = TranscriptClipboard.board.changeCount
        export = Task { [weak self] in
            let text = await TranscriptClipboard.source(rows)
            guard !Task.isCancelled, self?.session != nil, TranscriptClipboard.board.changeCount == revision else { return }
            TranscriptClipboard.copy(text)
        }
    }

    func contextMenu(for id: String) -> NSMenu? {
        guard let session else { return nil }
        let menu = NSMenu()
        menu.autoenablesItems = false
        @discardableResult func add(_ title: String, _ action: Selector, key: String = "") -> NSMenuItem {
            let item = menu.addItem(withTitle: title, action: action, keyEquivalent: key)
            item.target = self
            return item
        }
        add("Copy", #selector(copy(_:)), key: "c")
        add("Select All", #selector(selectAll(_:)), key: "a")
        menu.addItem(.separator())
        if let message = session.messages.first(where: { $0.id == id }), message.appGenerated != true,
           message.role == "user" || message.role == "assistant" {
            add("Copy message", #selector(copyMessage(_:))).representedObject = id
        }
        let earlier = session.messagesStart ?? 0
        let partial = earlier != 0 || space?.detailError != nil ||
            (session.messagesTotal ?? session.messages.count) != session.messages.count
        add(partial ? "Copy loaded messages only" : "Copy conversation", #selector(copyConversation(_:)))
        if earlier > 0, let space {
            let load = add("Load earlier messages (\(earlier) remaining)", #selector(loadEarlier(_:)))
            load.isEnabled = space.ready && !space.busy
        }
        let info = NSMenu()
        for value in TranscriptClipboard.SessionValue.allCases {
            info.addItem(withTitle: value.rawValue, action: #selector(copyValue(_:)), keyEquivalent: "").target = self
        }
        menu.addItem(withTitle: "Session", action: nil, keyEquivalent: "").submenu = info
        return menu
    }

    @objc private func copyValue(_ item: NSMenuItem) {
        guard item.target === self, let space, let owner else { return }
        TranscriptClipboard.SessionValue(rawValue: item.title)?.copy(from: space, owner: owner)
    }

    @objc private func copyMessage(_ item: NSMenuItem) {
        guard item.target === self, let id = item.representedObject as? String,
              let row = session?.messages.first(where: { $0.id == id }),
              row.appGenerated != true, row.role == "user" || row.role == "assistant" else { return }
        TranscriptClipboard.copy(row.content)
    }

    @objc private func copyConversation(_ item: NSMenuItem) {
        guard item.target === self, let session else { return }
        copySource(session.messages)
    }

    @objc private func loadEarlier(_ item: NSMenuItem) {
        guard item.target === self else { return }
        Task { [weak self] in
            guard let self, session != nil, let owner, let space, space.ready, !space.busy else { return }
            await space.earlier(owner)
        }
    }
}

final class TranscriptTextView: NSTextView {
    weak var selection: TranscriptSelection?
    var order = [Int]()
    var messageID = ""
    var separator = "\n"
    var tap: (() -> Void)?
    var open: ((URL) -> Void)?
    private var highlightRange: NSRange?
    private var origin: NSPoint?

    var visibleLength: Int {
        guard let container = textContainer, container.maximumNumberOfLines > 0,
              let layoutManager else { return string.utf16.count }
        let glyphs = layoutManager.glyphRange(for: container)
        return NSMaxRange(layoutManager.characterRange(forGlyphRange: glyphs, actualGlyphRange: nil))
    }
    func offset(_ point: NSPoint) -> Int {
        let local = convert(point, from: nil)
        if local.y < 0 { return 0 }
        if local.y >= bounds.height { return visibleLength }
        return min(visibleLength, characterIndexForInsertion(at: local))
    }
    func highlight(_ range: NSRange?) {
        guard range != highlightRange else { return }
        if let old = highlightRange, NSMaxRange(old) <= string.utf16.count {
            layoutManager?.removeTemporaryAttribute(.backgroundColor, forCharacterRange: old)
        }
        highlightRange = range
        setSelectedRange(range ?? NSRange(location: 0, length: 0))
        if let range, range.length > 0 {
            layoutManager?.addTemporaryAttribute(.backgroundColor, value: NSColor.selectedTextBackgroundColor,
                                                  forCharacterRange: range)
        }
    }
    override func mouseDown(with event: NSEvent) {
        origin = event.locationInWindow
        selection?.begin(self, offset: offset(event.locationInWindow), clicks: event.clickCount,
                         extending: event.modifierFlags.contains(.shift))
    }
    override func mouseDragged(with event: NSEvent) {
        origin = nil
        autoscroll(with: event)
        selection?.drag(event)
    }
    override func mouseUp(with event: NSEvent) {
        defer { origin = nil }
        guard let origin, event.clickCount == 1, !event.modifierFlags.contains(.shift) else { return }
        let index = offset(origin)
        if index < string.utf16.count, let url = textStorage?.attribute(.link, at: index, effectiveRange: nil) as? URL {
            open?(url)
        } else { tap?() }
    }
    override func menu(for event: NSEvent) -> NSMenu? {
        guard let selection else { return nil }
        let index = offset(event.locationInWindow)
        if highlightRange.map({ NSLocationInRange(index, $0) }) != true {
            selection.begin(self, offset: index, clicks: 2, extending: false)
        }
        return selection.contextMenu(for: messageID)
    }
}
