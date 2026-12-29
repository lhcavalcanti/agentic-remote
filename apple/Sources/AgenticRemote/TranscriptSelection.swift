import AgenticKit
import HubWeb
import SwiftUI

// Selection rules (see apple/README.md):
// 1. A selection is two endpoints plus a frozen snapshot of every row between them.
// 2. A snapshot row that shows anything different clears it; same-value revisions and other rows don't.
// 3. Copy is a pure function of the snapshot.
// 4. A view highlights only when its text equals the frozen field for its key.
// 5. A reply's parsing preview is not selectable.
struct TranscriptFragment {
    let selection: TranscriptSelection
    let block: Transcript.BlockID
    var call = TranscriptCall.primary
    var selectable = true

    func nested(_ call: TranscriptCall) -> Self {
        var result = self
        result.call = call
        return result
    }

    func parsing() -> Self {
        var result = self
        result.selectable = false
        return result
    }

    func forActivity(_ message: Message) -> Self {
        var result = self
        result.selectable = selectable && message.appGenerated != true
        return result
    }

    @MainActor func present(_ value: TranscriptPresentation, at call: TranscriptCall? = nil) {
        selection.present(value, at: TranscriptSlot(block: block, call: call ?? self.call))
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
    // A parked workspace can still have exactly the same selected session.
    // Capture the profile ticket when presenting the controls, not on click.
    @MainActor struct Visit {
        let profiles: ProfileSession
        let ticket: ProfileSession.Ticket
        let space: Workspace
        let owner: Target
        let visit: Int

        init?(_ desk: Desk) {
            guard let owner = desk.space.selection else { return nil }
            profiles = desk.session
            ticket = profiles.ticket
            space = profiles.space
            self.owner = owner
            visit = space.visits
        }

        // Leaving and reopening the same session is a later visit; a panel over the chat isn't leaving.
        var ongoing: Bool {
            profiles.ticket == ticket && profiles.space === space &&
                space.selection == owner && space.visits == visit && space.stillPresent(owner)
        }

        var current: Bool { ongoing && !space.chatCovered }

        var session: Session? {
            guard current, space.detail?.key == owner.key else { return nil }
            return space.detail
        }
    }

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

        @MainActor func copy(from visit: Visit) {
            guard visit.current, let key = visit.owner.key, let row = visit.space.data.session(key) else { return }
            switch self {
            case .title: TranscriptClipboard.copy(row.title)
            case .path: TranscriptClipboard.copy(row.cwd)
            case .id: TranscriptClipboard.copy(row.id)
            }
        }
    }

    struct SessionValueActions: View {
        let visit: Visit?

        var body: some View {
            if let visit {
                ForEach(SessionValue.allCases, id: \.self) { value in
                    Button(value.rawValue) { value.copy(from: visit) }
                }
            }
        }
    }

    static func copy(_ text: String) {
        export?.cancel()
        if !write(text) { NSSound.beep() }
    }

    // One pending copy for the app. A requested copy owns its snapshot: whatever happens to the
    // selection or the responder that asked (Sent history replaces the transcript, a panel covers
    // the chat), it finishes
    // unless another copy replaces it (here or on the board) or its visit ends.
    private static var export: Task<Void, Never>?

    static func publish(_ visit: Visit, _ prepare: @escaping @MainActor () async -> String?) {
        guard visit.current else { return }
        export?.cancel()
        let revision = board.changeCount
        export = Task {
            guard let text = await prepare(), !Task.isCancelled, visit.ongoing, board.changeCount == revision,
                  !write(text) else { return }
            NSSound.beep()
        }
    }

    #if DEBUG
    static func finishCopy() async {
        while let task = export {
            await task.value
            if export == task { return }
        }
    }
    #endif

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
    let visit: TranscriptClipboard.Visit
    let messages: [Message]
    let name: String
    let documents: [String: TranscriptLive.Parsed]
    let focus: FocusState<Focus?>.Binding
    @Binding var position: ScrollPosition

    func makeNSView(context: Context) -> TranscriptSelection { selection }
    func updateNSView(_ view: TranscriptSelection, context: Context) {
        view.visit = visit
        view.focus = focus
        view.position = $position
        view.update(messages, name: name, documents: documents)
    }
    static func dismantleNSView(_ view: TranscriptSelection, coordinator: Void) {
        view.visit = nil
        view.focus = nil
        view.position = nil
        view.clear()
    }
}

// One responder per transcript, outside the lazy stack. SwiftUI's selectable Text
// otherwise installs a separate field editor for each paragraph and table cell.
final class TranscriptSelection: NSView, NSMenuItemValidation {
    var visit: TranscriptClipboard.Visit?
    private(set) var messages = [Message]()
    private var name = ""
    var focus: FocusState<Focus?>.Binding?
    var position: Binding<ScrollPosition>?
    private var selectedAll: [Message]?
    private var excerpt: TranscriptExcerpt?
    private var presentation = [TranscriptSlot: TranscriptPresentation]()
    private var current: TranscriptLive?
    // The replies the transcript parsed for its own blocks; the selection doesn't parse them again.
    private var documents = [String: TranscriptLive.Parsed]()
    private var scrolling: Task<Void, Never>?
    private weak var viewport: NSScrollView?
    private weak var startingScroll: NSScrollView?
    private(set) var draggingUp = false
    let views = NSHashTable<TranscriptTextView>.weakObjects()

    private static var stamps = [String: String?]()
    private static var stampsDay = Date.distantPast

    static func stamp(_ message: Message) -> String? {
        let today = Calendar.current.startOfDay(for: .now)
        if today != stampsDay { (stamps, stampsDay) = ([:], today) }
        if let stamp = stamps[message.createdAt] { return stamp }
        let stamp = format(message)
        stamps[message.createdAt] = stamp
        return stamp
    }

    private static func format(_ message: Message) -> String? {
        guard let date = (try? Date(message.createdAt, strategy: .iso8601.time(includingFractionalSeconds: true))) ??
            (try? Date(message.createdAt, strategy: .iso8601)) else { return nil }
        return Calendar.current.isDateInToday(date) ? date.formatted(date: .omitted, time: .shortened) :
            date.formatted(.dateTime.month(.abbreviated).day())
    }

    private var live: TranscriptLive {
        if let current { return current }
        let live = TranscriptLive(messages, name: name, stamp: Self.stamp, presentation: presentation, documents: documents)
        current = live
        return live
    }

    func update(_ messages: [Message], name: String, documents: [String: TranscriptLive.Parsed]) {
        if documents.count != self.documents.count ||
            documents.contains(where: { id, new in self.documents[id].map { !exact($0.source, new.source) } ?? true }) {
            // The same text parses to the same fields: the next read uses the new documents, nothing is compared.
            self.documents = documents
            current = nil
        }
        guard !exact(name, self.name) || !messages.elementsEqual(self.messages, by: TranscriptLive.same) else { return }
        self.messages = messages
        self.name = name
        refresh()
    }

    // Views report what they show. The last value outlives the view, so a
    // lazy row that scrolls away leaves its fields, and the selection, alone.
    // Only a reply's parsing preview takes its mark with it (rule 5).
    func present(_ value: TranscriptPresentation, at slot: TranscriptSlot) {
        guard presentation[slot, default: TranscriptPresentation()] != value else { return }
        presentation[slot] = value
        refresh()
    }

    private func refresh() {
        current = nil
        guard var next = excerpt else { return }
        if next.survive(live) { excerpt = next } else { clear() }
    }

    private var session: Session? { visit?.session }
    override var acceptsFirstResponder: Bool { true }
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
    override func resignFirstResponder() -> Bool {
        guard super.resignFirstResponder() else { return false }
        clear()
        return true
    }
    func clear() {
        stopScrolling()
        viewport = nil
        startingScroll = nil
        selectedAll = nil
        excerpt = nil
        for view in views.allObjects { view.highlight(nil) }
    }

    func restore(_ view: TranscriptTextView) {
        guard view.participates, view.window != nil, view.window === window else { view.highlight(nil); return }
        let visible = NSRange(location: 0, length: view.visibleLength)
        view.highlight(excerpt?.range(for: view.key, text: view.string).map { NSIntersectionRange($0, visible) })
    }

    /// Returns whether a selection started or extended, so a rejected press never drags the old one.
    @discardableResult
    func begin(_ view: TranscriptTextView, offset: Int, clicks: Int, extending: Bool) -> Bool {
        guard view.participates, session != nil, window?.makeFirstResponder(self) == true else { return false }
        // Move SwiftUI focus too, before the composer's deferred resignation can clear it.
        focus?.wrappedValue = .transcript
        if extending, excerpt != nil { return extend(to: view, offset: offset) }
        clear()
        startingScroll = view.enclosingScrollView
        var range = NSRange(location: offset, length: 0)
        if clicks >= 2 {
            range = view.selectionRange(forProposedRange: range, granularity: clicks == 2 ? .selectByWord : .selectByParagraph)
            range = NSIntersectionRange(range, NSRange(location: 0, length: view.visibleLength))
        }
        // A recycled or stale view whose text isn't the live field can't start a selection.
        excerpt = TranscriptExcerpt(at: view.key, offset: range.location, text: view.string, in: live)
        if range.length > 0 { extend(to: view, offset: NSMaxRange(range)) }
        return excerpt != nil
    }

    func drag(_ event: NSEvent, within scroll: NSScrollView? = nil) {
        guard excerpt != nil, session != nil else { return }
        let point = event.locationInWindow
        var nearest: TranscriptTextView?
        var distance = CGFloat.infinity
        for view in views.allObjects where view.participates && view.window === window {
            if let scroll, view.enclosingScrollView !== scroll { continue }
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
            extend(to: nearest, offset: nearest.offset(point))
        }
    }

    func stopScrolling() {
        scrolling?.cancel()
        scrolling = nil
        draggingUp = false
    }

    // The originating text view can be recycled while the mouse is still
    // down. Track the viewport chain on the persistent transcript responder.
    func track(_ event: NSEvent, in origin: NSScrollView?) {
        stopScrolling()
        guard excerpt != nil else { return }
        if var origin {
            while let parent = origin.superview?.enclosingScrollView { origin = parent }
            viewport = origin
        }
        guard let outer = viewport else { return }
        let point = event.locationInWindow
        let inside = outer.bounds.contains(outer.convert(point, from: nil))
        // The mouse events keep going to the original text view, even when
        // the pointer crosses into a diff or a scrollable result.
        let nested = inside ? views.allObjects.lazy.compactMap { view -> NSScrollView? in
            guard view.window === outer.window, let scroll = view.enclosingScrollView, scroll !== outer,
                  scroll.isDescendant(of: outer), scroll.bounds.contains(scroll.convert(point, from: nil)) else { return nil }
            return scroll
        }.first : nil
        // Dragging just past the originating result must still reveal later
        // lines. Leaving the transcript itself hands scrolling to the chat.
        let start = startingScroll.flatMap { view -> NSScrollView? in
            guard view !== outer, view.window === window,
                  view.bounds.insetBy(dx: -16, dy: -16).contains(view.convert(point, from: nil)) else { return nil }
            return view
        }
        let inner = inside ? nested ?? start : nil
        drag(event, within: inner)
        let pane = outer.convert(outer.visibleRect, to: nil)
        draggingUp = point.y > pane.maxY - min(16, pane.height / 4)
        // Each viewport scrolls toward its visible edge, so a diff clipped by the chat
        // hands over to the chat once it can't move, before the pointer leaves the pane.
        scrolling = Task { [weak self] in
            defer { if !Task.isCancelled { self?.draggingUp = false } }
            var scope = inner
            while !Task.isCancelled {
                do { try await Task.sleep(for: .milliseconds(35)) } catch { return }
                guard let self, let window, window.firstResponder === self, session != nil else { return }
                var moved: NSScrollView?
                for scroll in [scope, outer].compactMap({ $0 }) where scroll.window === window {
                    let clip = scroll.contentView
                    let step = TranscriptAutoscroll.step(clip.convert(point, from: nil), in: clip.visibleRect)
                    guard step != .zero else { continue }
                    var next = clip.bounds
                    next.origin.x += step.x
                    next.origin.y += step.y
                    let destination = clip.constrainBoundsRect(next).origin
                    guard destination != clip.bounds.origin else { continue }
                    if scroll === outer {
                        position?.wrappedValue.scrollTo(y: destination.y)
                    } else {
                        clip.scroll(to: destination)
                        scroll.reflectScrolledClipView(clip)
                    }
                    moved = scroll
                    break
                }
                // The last scroll's text is laid out only now: extend to it once more before stopping.
                guard let moved else { drag(event, within: scope); return }
                // Once the chat scrolls, the diff moves away from the pointer: the chat keeps
                // the drag and hit-testing searches the whole transcript.
                if moved === outer { scope = nil }
                drag(event, within: scope)
            }
        }
    }

    // Rows in an unmounted gap come from the live transcript, not from views.
    /// Returns whether the selection moved; a stale view's text can't end it.
    @discardableResult
    private func extend(to view: TranscriptTextView, offset: Int) -> Bool {
        guard var next = excerpt, next.extend(to: view.key, offset: offset, text: view.string, in: live) else { return false }
        excerpt = next
        selectedAll = nil
        for view in views.allObjects { restore(view) }
        return true
    }

    @objc func copy(_ sender: Any?) {
        guard session != nil else { return }
        if let visit = (sender as? NSMenuItem)?.representedObject as? TranscriptClipboard.Visit, !visit.current { return }
        guard TranscriptExcerpt.copyable(excerpt, all: selectedAll) else { return }
        if let all = selectedAll { copySource(all); return }
        if let excerpt { TranscriptClipboard.copy(excerpt.text) }
    }

    // With nothing to copy, Edit > Copy is grey and Command-C beeps instead of keeping the old clipboard.
    func validateMenuItem(_ item: NSMenuItem) -> Bool {
        guard item.action == #selector(copy(_:)) else { return true }
        return session != nil && TranscriptExcerpt.copyable(excerpt, all: selectedAll)
    }

    override func selectAll(_ sender: Any?) {
        guard session != nil else { return }
        if let visit = (sender as? NSMenuItem)?.representedObject as? TranscriptClipboard.Visit, !visit.current { return }
        clear()
        // A snapshot like any other (rules 1-4); Copy still exports the frozen messages' Markdown,
        // without the replies it skipped while they parsed (rule 5).
        excerpt = TranscriptExcerpt.all(in: live)
        let skipped = excerpt?.parsing ?? []
        selectedAll = excerpt == nil ? nil : messages.filter { !skipped.contains($0.id) }
        for view in views.allObjects { restore(view) }
    }

    private func copySource(_ rows: [Message]) {
        publish { await TranscriptClipboard.source(rows) }
    }

    private func publish(_ prepare: @escaping @MainActor () async -> String?) {
        guard let visit else { return }
        TranscriptClipboard.publish(visit, prepare)
    }

    func contextMenu(for id: String) -> NSMenu? {
        guard let session, let visit else { return nil }
        let menu = NSMenu()
        menu.autoenablesItems = false
        @discardableResult func add(_ title: String, _ action: Selector, key: String = "") -> NSMenuItem {
            let item = menu.addItem(withTitle: title, action: action, keyEquivalent: key)
            item.target = self
            item.representedObject = visit
            return item
        }
        add("Copy", #selector(copy(_:)), key: "c").isEnabled = TranscriptExcerpt.copyable(excerpt, all: selectedAll)
        add("Select All", #selector(selectAll(_:)), key: "a")
        menu.addItem(.separator())
        if let message = session.messages.first(where: { $0.id == id }), message.appGenerated != true,
           message.role == "user" || message.role == "assistant" {
            add("Copy message", #selector(copyMessage(_:))).identifier = .init(id)
        }
        let earlier = session.messagesStart ?? 0
        let partial = earlier != 0 || visit.space.detailError != nil ||
            (session.messagesTotal ?? session.messages.count) != session.messages.count
        add(partial ? "Copy loaded messages only" : "Copy conversation", #selector(copyConversation(_:)))
        if earlier > 0 {
            let load = add("Load earlier messages (\(earlier) remaining)", #selector(loadEarlier(_:)))
            load.isEnabled = visit.space.ready && !visit.space.busy
        }
        let info = NSMenu()
        for value in TranscriptClipboard.SessionValue.allCases {
            let item = info.addItem(withTitle: value.rawValue, action: #selector(copyValue(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = visit
        }
        menu.addItem(withTitle: "Session", action: nil, keyEquivalent: "").submenu = info
        return menu
    }

    @objc private func copyValue(_ item: NSMenuItem) {
        guard item.target === self, let visit = item.representedObject as? TranscriptClipboard.Visit else { return }
        TranscriptClipboard.SessionValue(rawValue: item.title)?.copy(from: visit)
    }

    @objc private func copyMessage(_ item: NSMenuItem) {
        guard item.target === self, let id = item.identifier?.rawValue,
              (item.representedObject as? TranscriptClipboard.Visit)?.current == true,
              let row = session?.messages.first(where: { $0.id == id }),
              row.appGenerated != true, row.role == "user" || row.role == "assistant" else { return }
        TranscriptClipboard.copy(row.content)
    }

    @objc private func copyConversation(_ item: NSMenuItem) {
        guard item.target === self, let session, (item.representedObject as? TranscriptClipboard.Visit)?.current == true else { return }
        copySource(session.messages)
    }

    @objc private func loadEarlier(_ item: NSMenuItem) {
        guard item.target === self, let visit = item.representedObject as? TranscriptClipboard.Visit else { return }
        Task { [weak self] in
            guard self?.session != nil, visit.current, visit.space.ready, !visit.space.busy else { return }
            await visit.space.earlier(visit.owner)
        }
    }
}

final class TranscriptTextView: NSTextView {
    weak var selection: TranscriptSelection?
    var key = TranscriptKey(block: .init(message: "", block: 0), path: [])
    var participates = true
    // A label that folds on click is a button: the arrow, not the I-beam.
    var tap: (() -> Void)? {
        didSet { if (oldValue == nil) != (tap == nil) { window?.invalidateCursorRects(for: self) } }
    }
    var open: ((URL) -> Void)?
    private var highlightRange: NSRange?
    private var origin: NSPoint?
    // What the press landed on, resolved at mouse-down: a live row can change or scroll before the
    // first drag event or the release, and the old window point would then name another character.
    private var pressed: (key: TranscriptKey, text: String, offset: Int, character: Int?)?
    private var tracking = false

    override var acceptsFirstResponder: Bool { false }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        // SwiftUI can register a field before attachment. A pending capture
        // which finished in between only restored fields already in the window.
        if let window, selection?.window === window { selection?.restore(self) }
    }

    var visibleLength: Int {
        guard let container = textContainer, container.maximumNumberOfLines > 0,
              let layoutManager else { return string.utf16.count }
        let glyphs = layoutManager.glyphRange(for: container)
        var end = NSMaxRange(glyphs)
        if end > 0 {
            let hidden = layoutManager.truncatedGlyphRange(inLineFragmentForGlyphAt: end - 1)
            if hidden.location != NSNotFound { end = min(end, hidden.location) }
        }
        let length = layoutManager.characterRange(forGlyphRange: NSRange(location: 0, length: end), actualGlyphRange: nil).length
        // TextKit includes the break into a fifth, undisplayed line.
        if length > 0, length < string.utf16.count, (string as NSString).character(at: length - 1) == 10 {
            return length - 1
        }
        return length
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
    override func resetCursorRects() {
        if tap == nil { super.resetCursorRects() } else { addCursorRect(visibleRect, cursor: .arrow) }
    }
    override func cursorUpdate(with event: NSEvent) {
        if tap == nil { super.cursorUpdate(with: event) } else { NSCursor.arrow.set() }
    }
    override func mouseMoved(with event: NSEvent) {
        if tap == nil { super.mouseMoved(with: event) } else { NSCursor.arrow.set() }
    }
    // VoiceOver activates links here: through the app's opener, like a click.
    override func clicked(onLink link: Any, at charIndex: Int) {
        if let url = link as? URL ?? (link as? String).flatMap(URL.init(string:)) { open?(url) }
    }
    override func mouseDown(with event: NSEvent) {
        selection?.stopScrolling()
        tracking = false
        // The first click folded the label; the rest of a double click selects nothing.
        if tap != nil, event.clickCount > 1 { origin = nil; pressed = nil; return }
        origin = event.locationInWindow
        pressed = (key, string, offset(event.locationInWindow), character(at: event.locationInWindow))
        let extend = event.modifierFlags.contains(.shift)
        if event.clickCount > 1 || extend {
            origin = nil
            tracking = selection?.begin(self, offset: offset(event.locationInWindow), clicks: event.clickCount, extending: extend) == true
        }
    }
    override func mouseDragged(with event: NSEvent) {
        if let origin {
            let point = event.locationInWindow
            guard hypot(point.x - origin.x, point.y - origin.y) >= 3 else { return }
            self.origin = nil
            guard unchanged, let pressed else { return }
            tracking = selection?.begin(self, offset: pressed.offset, clicks: 1, extending: false) == true
        }
        guard tracking else { return }
        selection?.track(event, in: enclosingScrollView)
    }
    override func mouseUp(with event: NSEvent) {
        selection?.stopScrolling()
        defer { origin = nil; pressed = nil; tracking = false }
        guard origin != nil, event.clickCount == 1, !event.modifierFlags.contains(.shift) else { return }
        if let tap { tap(); return }
        guard unchanged, let pressed else { return }
        if let index = pressed.character,
           let url = textStorage?.attribute(.link, at: index, effectiveRange: nil) as? URL {
            open?(url)
            return
        }
        selection?.begin(self, offset: pressed.offset, clicks: 1, extending: false)
    }
    private var unchanged: Bool {
        guard let pressed else { return false }
        return pressed.key == key && exact(pressed.text, string)
    }
    private func character(at location: NSPoint) -> Int? {
        guard let layoutManager, let textContainer, !string.isEmpty else { return nil }
        let point = convert(location, from: nil)
        let glyph = layoutManager.glyphIndex(for: point, in: textContainer)
        guard glyph < layoutManager.numberOfGlyphs,
              layoutManager.boundingRect(forGlyphRange: NSRange(location: glyph, length: 1), in: textContainer).contains(point)
        else { return nil }
        return layoutManager.characterIndexForGlyph(at: glyph)
    }
    override func menu(for event: NSEvent) -> NSMenu? {
        guard let selection, participates else { return nil }
        let index = character(at: event.locationInWindow) ?? offset(event.locationInWindow)
        if highlightRange.map({ NSLocationInRange(index, $0) }) != true {
            selection.begin(self, offset: index, clicks: 2, extending: false)
        }
        return selection.contextMenu(for: key.block.message)
    }
}
