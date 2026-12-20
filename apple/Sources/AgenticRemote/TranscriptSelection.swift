import AgenticKit
import SwiftUI

struct TranscriptFragment {
    let selection: TranscriptSelection
    let block: Transcript.BlockID
    var call = 0

    func nested(_ index: Int) -> Self {
        var result = self
        result.call = index
        return result
    }
}

struct TranscriptKey: Hashable {
    let block: Transcript.BlockID
    let path: [Int]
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
    let blocks: [Transcript.BlockID]
    let focus: FocusState<Focus?>.Binding

    func makeNSView(context: Context) -> TranscriptSelection { selection }
    func updateNSView(_ view: TranscriptSelection, context: Context) {
        view.space = space
        view.owner = target
        view.messages = messages
        view.updateOrder(blocks)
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
    private var selectedAll = false
    private var export: Task<Void, Never>?
    let views = NSHashTable<TranscriptTextView>.weakObjects()
    // IDs survive earlier pages and lazy Markdown parsing. Only the ordering
    // changes when another message expands from one row to many blocks.
    private var order = [Transcript.BlockID: Int]()
    private var blocks = [Transcript.BlockID]()
    func updateOrder(_ next: [Transcript.BlockID]) {
        guard next != blocks else { return }
        blocks = next
        order = Dictionary(next.enumerated().map { ($1, $0) }, uniquingKeysWith: min)
    }
    private func before(_ a: TranscriptKey, _ b: TranscriptKey) -> Bool {
        if a.block == b.block { return a.path.lexicographicallyPrecedes(b.path) }
        return (order[a.block] ?? -1) < (order[b.block] ?? -1)
    }
    private struct Endpoint {
        let key: TranscriptKey
        let offset: Int
    }
    private struct Slice {
        let range: NSRange
        let text, separator: String
        let patch: [ReadingPatch.Line]?
    }
    private var anchor: Endpoint?
    private var slices = [TranscriptKey: Slice]()
    private var session: Session? {
        guard let owner, let space, !space.chatCovered, space.selection == owner, space.detail?.key == owner.key,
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
        selectedAll = false
        anchor = nil
        slices.removeAll()
        for view in views.allObjects { view.highlight(nil) }
    }

    func restore(_ view: TranscriptTextView) {
        if selectedAll {
            view.highlight(NSRange(location: 0, length: view.visibleLength))
            return
        }
        guard let slice = slices[view.key],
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
            extend(to: Endpoint(key: view.key, offset: offset))
            return
        }
        clear()
        var range = NSRange(location: offset, length: 0)
        if clicks >= 2 {
            range = view.selectionRange(forProposedRange: range, granularity: clicks == 2 ? .selectByWord : .selectByParagraph)
        }
        anchor = Endpoint(key: view.key, offset: range.location)
        if range.length > 0 { extend(to: Endpoint(key: view.key, offset: NSMaxRange(range))) }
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
            extend(to: Endpoint(key: nearest.key, offset: nearest.offset(point)))
        }
    }

    private func extend(to end: Endpoint) {
        guard let anchor else { return }
        let forward = anchor.key == end.key ? anchor.offset <= end.offset : before(anchor.key, end.key)
        let (first, last) = forward ? (anchor, end) : (end, anchor)
        guard let start = order[first.key.block], let finish = order[last.key.block] else { return }
        let mounted = views.allObjects.filter { $0.window === window }
        if start != finish {
            // Never silently skip a lazy gap (for example Shift-click after a
            // distant scroll). Keep the previous range until the gap is covered.
            let known = Set(mounted.map(\.key.block)).union(slices.keys.map(\.block))
            guard blocks[start...finish].allSatisfy(known.contains) else { return }
        }
        func includes(_ key: TranscriptKey) -> Bool {
            !before(key, first.key) && !before(last.key, key)
        }
        // Keep selected text when scrolling retires a lazy row. Moving back
        // across the anchor must discard the old side of the drag.
        slices = slices.filter { includes($0.key) }
        for view in mounted {
            let key = view.key
            guard includes(key) else { view.highlight(nil); continue }
            let length = view.visibleLength
            let lower = key == first.key ? min(length, first.offset) : 0
            let upper = key == last.key ? min(length, last.offset) : length
            let range = NSRange(location: lower, length: max(0, upper - lower))
            view.highlight(range)
            if let old = slices[key], old.range == range { continue }
            let part = (view.string as NSString).substring(with: range)
            slices[key] = Slice(range: range, text: part, separator: view.separator, patch: view.patch)
        }
    }

    @objc func copy(_ sender: Any?) {
        guard session != nil else { return }
        if selectedAll { copySource(messages); return }
        guard !slices.isEmpty, slices.keys.allSatisfy({ order[$0.block] != nil }) else { return }
        var text = ""
        let keys = slices.keys.sorted { before($0, $1) }
        for (index, key) in keys.enumerated() {
            guard let slice = slices[key] else { continue }
            // A diff uses a nested lazy stack. Its selected interior is the
            // patch, not just the lines mounted in the 16-line viewport.
            if let patch = slice.patch, let line = key.path.last {
                let prior = index > 0 ? keys[index - 1] : nil
                let next = index + 1 < keys.count ? keys[index + 1] : nil
                func samePatch(_ other: TranscriptKey?) -> Bool {
                    other?.block == key.block && other?.path.dropLast() == key.path.dropLast()
                }
                let lower = prior == nil ? line : samePatch(prior) ? (prior?.path.last ?? -1) + 1 : 0
                if lower < line {
                    for row in patch[lower..<line] { text += "\n" + row.text }
                }
                if !text.isEmpty { text += "\n" }
                text += slice.text
                if next != nil, !samePatch(next) {
                    for row in patch.dropFirst(line + 1) { text += "\n" + row.text }
                }
                continue
            }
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
        selectedAll = true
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
    var key = TranscriptKey(block: .init(message: "", block: 0), path: [])
    var patch: [ReadingPatch.Line]?
    var separator = "\n"
    var tap: (() -> Void)?
    var open: ((URL) -> Void)?
    private var highlightRange: NSRange?
    private var origin: NSPoint?
    private var scrolling: Task<Void, Never>?

    override var acceptsFirstResponder: Bool { false }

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
        scrolling?.cancel()
        origin = event.locationInWindow
        let extend = event.modifierFlags.contains(.shift)
        if event.clickCount > 1 || extend {
            origin = nil
            selection?.begin(self, offset: offset(event.locationInWindow), clicks: event.clickCount, extending: extend)
        }
    }
    override func mouseDragged(with event: NSEvent) {
        if let origin {
            let point = event.locationInWindow
            guard hypot(point.x - origin.x, point.y - origin.y) >= 3 else { return }
            selection?.begin(self, offset: offset(origin), clicks: 1, extending: false)
            self.origin = nil
        }
        selection?.drag(event)
        scrolling?.cancel()
        guard let scroll = enclosingScrollView,
              !scroll.bounds.contains(scroll.convert(event.locationInWindow, from: nil)) else { return }
        scrolling = Task { [weak self, weak scroll] in
            while !Task.isCancelled {
                do { try await Task.sleep(for: .milliseconds(35)) } catch { return }
                guard let self, let window, let selection, window.firstResponder === selection else { return }
                var parent = scroll
                while let current = parent, !current.contentView.autoscroll(with: event) {
                    parent = current.superview?.enclosingScrollView
                }
                guard parent != nil else { return }
                selection.drag(event)
            }
        }
    }
    override func mouseUp(with event: NSEvent) {
        scrolling?.cancel()
        defer { origin = nil }
        guard let origin, event.clickCount == 1, !event.modifierFlags.contains(.shift) else { return }
        if let tap { tap(); return }
        if let layoutManager, let textContainer, !string.isEmpty {
            let point = convert(origin, from: nil)
            let glyph = layoutManager.glyphIndex(for: point, in: textContainer)
            if glyph < layoutManager.numberOfGlyphs,
               layoutManager.boundingRect(forGlyphRange: NSRange(location: glyph, length: 1), in: textContainer).contains(point),
               let url = textStorage?.attribute(.link, at: layoutManager.characterIndexForGlyph(at: glyph),
                                                effectiveRange: nil) as? URL {
                open?(url)
                return
            }
        }
        selection?.begin(self, offset: offset(origin), clicks: 1, extending: false)
    }
    override func menu(for event: NSEvent) -> NSMenu? {
        guard let selection else { return nil }
        let index = offset(event.locationInWindow)
        if highlightRange.map({ NSLocationInRange(index, $0) }) != true {
            selection.begin(self, offset: index, clicks: 2, extending: false)
        }
        return selection.contextMenu(for: key.block.message)
    }
}
