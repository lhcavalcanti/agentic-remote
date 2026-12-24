import AgenticKit
import HubWeb
import SwiftUI

extension ReadingDocument {
    func transcriptSeparator(for block: Block) -> String {
        if block.heading != nil || block.language != nil { return "\n" }
        guard block.id > 0 else { return "\n\n" }
        let previous = blocks[block.id - 1]
        return previous.heading != nil || (block.depth > 0 && previous.depth > 0) ? "\n" : "\n\n"
    }
}

enum TranscriptCall: Hashable {
    case primary, summary, member(String)
}

struct TranscriptFragment {
    let selection: TranscriptSelection
    let block: Transcript.BlockID
    var source: TranscriptSource
    var call = TranscriptCall.primary

    func nested(_ call: TranscriptCall) -> Self {
        var result = self
        result.call = call
        return result
    }

    func parsing(_ text: String) -> Self {
        var result = self
        result.source = .parsing(text)
        return result
    }

    func forActivity(_ message: Message, output: Bool) -> Self {
        var result = self
        let slot: TranscriptCall? = if case .summary = source { call } else { nil }
        result.source = message.appGenerated == true ? .excluded :
            .activity(TranscriptActivity(message, output: output, row: block.message, slot: slot))
        return result
    }
}

// Paths order the views, but cannot identify which content still owns them.
enum TranscriptSource {
    case excluded
    case message(String, ReadingDocument?)
    case parsing(String)
    case activity(TranscriptActivity)
    case summary(TranscriptSummary)

    init(_ row: ReadingRow, document: ReadingDocument?) {
        if let message = row.message {
            self = message.appGenerated == true ? .excluded : .message(message.content, document)
        } else {
            self = .summary(TranscriptSummary(row))
        }
    }

    var excluded: Bool {
        if case .excluded = self { return true }
        return false
    }

    // The clicked character can sit just outside a reverse selection.
    static func keepsClick(_ offset: Int, from original: String, to current: String) -> Bool {
        guard let click = Range(NSRange(location: offset, length: 0), in: original)?.lowerBound else { return false }
        let end = click == original.endIndex ? click : original.index(after: click)
        return current.utf8.starts(with: original[..<end].utf8)
    }

    // A removed paragraph can leave its old prefix at the same offset in
    // its successor. Validate the block before validating the selected bytes.
    func retains(_ index: Int, in next: ReadingDocument?, anchor: (offset: Int, source: String)? = nil) -> Bool {
        guard case .message(let source, let previous?) = self, let next else { return true }
        guard previous.blocks.indices.contains(index), next.blocks.indices.contains(index) else { return false }
        let before = previous.blocks[index], after = next.blocks[index]
        guard before.language == after.language, before.heading == after.heading,
              before.table.isEmpty == after.table.isEmpty else { return false }
        let unchanged = before.text.characters.elementsEqual(after.text.characters)
        if let anchor, before.language == nil {
            guard Self.keepsParagraph(before, at: anchor.offset, unchanged: unchanged, previous: previous, next: next,
                                      appended: anchor.source.utf8.starts(with: source.utf8)) else { return false }
        }
        if unchanged { return true }
        if let anchor {
            guard Self.keepsClick(anchor.offset, from: String(before.text.characters), to: String(after.text.characters)) else { return false }
        } else if next.blocks.count < previous.blocks.count { return false }
        return !previous.blocks.dropFirst(index + 1).contains { $0.text.characters.elementsEqual(after.text.characters) }
    }

    // An identical replacement passes the ordinary selected-byte check.
    // Check its owner too, without claiming the character past the drag end.
    func retainsParagraphEnd(_ index: Int, offset: Int, in next: ReadingDocument, content: String) -> Bool {
        guard case .message(let source, let previous?) = self, source != content else { return true }
        guard previous.blocks.indices.contains(index), next.blocks.indices.contains(index) else { return false }
        let before = previous.blocks[index], after = next.blocks[index]
        guard before.language == nil, before.text.characters.elementsEqual(after.text.characters) else { return true }
        return Self.keepsParagraph(before, at: offset, unchanged: true, previous: previous, next: next,
                                   appended: content.utf8.starts(with: source.utf8))
    }

    // Neither block indices nor list markers survive renumbering. Distinct
    // structures can have the same text, or no text at all for a table.
    private struct Boundary: Hashable {
        let heading: Int?
        let language: String?
        let preview: LocalDocument?
        let depth: Int
        let quote, divider, header: Bool
        private(set) var text: String
        let rows: [[String]]

        init(_ block: ReadingDocument.Block) {
            heading = block.heading
            language = block.language
            preview = block.preview
            depth = block.depth
            quote = block.quote
            divider = block.divider
            header = block.tableHasHeader
            text = String(block.text.characters)
            rows = block.displayedRows
        }

        func continues(_ earlier: Self) -> Bool {
            guard !earlier.text.isEmpty, text.utf8.starts(with: earlier.text.utf8) else { return false }
            var prefix = self
            prefix.text = earlier.text
            return prefix == earlier
        }
    }

    // Validate the clicked paragraph and preceding context before using
    // the ordered suffix to distinguish later possible owners.
    private static func keepsParagraph(_ original: ReadingDocument.Block, at offset: Int, unchanged: Bool,
                                       previous: ReadingDocument, next: ReadingDocument, appended: @autoclosure () -> Bool) -> Bool {
        func peer(_ block: ReadingDocument.Block) -> Bool {
            block.language == nil && block.heading == original.heading &&
                block.depth == original.depth && block.quote == original.quote &&
                block.table.isEmpty && !block.divider && block.preview == nil
        }
        let replacement = next.blocks[original.id]
        guard peer(replacement) else { return false }
        func sameText(_ block: ReadingDocument.Block) -> Bool {
            block.text.characters.elementsEqual(original.text.characters)
        }
        let clicked = String(original.text.characters)
        let rendered = String(replacement.text.characters)
        let sourceGrew = appended()
        let continuesClick = rendered.utf8.starts(with: clicked.utf8)
        let following = previous.blocks.dropFirst(original.id + 1)
        // Appending a Markdown definition can change earlier labels
        // without displacing the paragraphs that produced them.
        if !sourceGrew {
            let distinguishing = continuesClick || clicked.hasPrefix(rendered) ? nil :
                rendered.prefix(clicked.commonPrefix(with: rendered).count + 1)
            func matchesEdit(_ block: ReadingDocument.Block) -> Bool {
                guard let distinguishing, peer(block) else { return false }
                return block.text.characters.starts(with: distinguishing)
            }
            func matchesClick(_ block: ReadingDocument.Block) -> Bool {
                guard peer(block) else { return false }
                let text = String(block.text.characters)
                if text == clicked || text == rendered { return true }
                return continuesClick && text.utf8.starts(with: clicked.utf8) && rendered.utf8.starts(with: text.utf8)
            }
            // A stable boundary separates identical copies, but can't
            // explain a missing paragraph that better matches the edit.
            var adjacent = true
            for i in (0..<original.id).reversed() {
                let old = previous.blocks[i], new = next.blocks[i]
                // A distinct paragraph can be copied without moving. It must
                // match past the edit and appear in full, not just share a prefix.
                let suppliesEdit = matchesEdit(old)
                if suppliesEdit && rendered.utf8.starts(with: String(old.text.characters).utf8) { return false }
                if matchesClick(old) {
                    if !adjacent && sameText(old) { continue }
                } else {
                    if adjacent && matchesClick(new) { return false }
                    if adjacent && Boundary(old) == Boundary(new) {
                        if unchanged { break }
                        adjacent = false
                        continue
                    }
                    if !suppliesEdit { continue }
                }
                guard peer(new), String(new.text.characters).utf8.starts(with: String(old.text.characters).utf8)
                else { return false }
            }
            // A later owner can slide up and be repeated by an append.
            if distinguishing != nil && following.contains(where: matchesEdit) { return false }
        }
        func possibleOwner(_ block: ReadingDocument.Block) -> Bool {
            peer(block) && (!unchanged || sameText(block))
        }
        guard let alternative = following.firstIndex(where: possibleOwner) else { return true }
        let current = next.blocks.dropFirst(original.id + 1)
        func sharesClick(_ block: ReadingDocument.Block) -> Bool {
            guard peer(block) else { return false }
            let text = String(block.text.characters)
            // A competing insertion point may be exactly at the end of a field.
            return keepsClick(offset, from: clicked, to: text) || keepsClick(offset, from: text, to: rendered)
        }
        // The click must survive (checked by retains), not every character
        // after it. A disjoint rewrite is not a competing insertion point.
        if !unchanged, !following.contains(where: sharesClick), !current.contains(where: sharesClick) {
            return true
        }
        guard !current.isEmpty else { return false }
        // An append can finish formatting a later paragraph without
        // moving any displayed text. A rewrite has no such source proof.
        if unchanged, previous.blocks.count <= next.blocks.count, sourceGrew,
           zip(previous.blocks, next.blocks).allSatisfy({
               $0.text.characters.elementsEqual($1.text.characters) && $0.displayedRows == $1.displayedRows
           }) {
            return true
        }
        let oldKeys = following.map(Boundary.init), newKeys = current.map(Boundary.init)

        // A repeated suffix alone is not evidence of insertion. Require
        // the whole clicked text and its position among earlier copies.
        if continuesClick {
            var cursor = 0
            for (key, block) in zip(newKeys, current) {
                let growing = peer(following[following.startIndex + cursor]) && peer(block) &&
                    key.text.hasPrefix(oldKeys[cursor].text)
                if key == oldKeys[cursor] || growing {
                    cursor += 1
                    if cursor == oldKeys.count { return true }
                }
            }
        }

        // Intern once: skipping many inserted blocks must not repeatedly
        // hash the same large fence or table on the other side.
        var symbols = [Boundary: Int]()
        func symbol(_ key: Boundary) -> Int {
            if let id = symbols[key] { return id }
            let id = symbols.count
            symbols[key] = id
            return id
        }
        let old = oldKeys.map(symbol)
        var new = newKeys.map(symbol)
        // Before scoring edits, rule out deleting up to a later owner
        // and appending after its surviving context. A source append
        // or a proven ordered insertion takes precedence.
        if !sourceGrew, let tail = oldKeys.last {
            let shifted = hasShiftedOwner(old, new, ownsClick: { i in
                let block = following[following.startIndex + i]
                if unchanged { return possibleOwner(block) }
                return peer(block) && keepsClick(offset, from: oldKeys[i].text, to: rendered)
            }, extendsTail: { i in
                newKeys[i].continues(tail)
            })
            if shifted { return false }
        }
        if !unchanged {
            // Coalesced updates can also grow or shorten a neighboring
            // paragraph. Never credit such an edit if it could own the click.
            let common = Set(old).intersection(new)
            for i in 0..<min(old.count, new.count) where !common.contains(old[i]) && !common.contains(new[i]) {
                let index = following.startIndex + i
                guard peer(previous.blocks[index]), peer(next.blocks[index]) else { continue }
                let a = oldKeys[i].text, b = newKeys[i].text
                guard a.hasPrefix(b) || b.hasPrefix(a),
                      !keepsClick(offset, from: clicked, to: a), !keepsClick(offset, from: clicked, to: b) else { continue }
                new[i] = old[i]
            }
        }
        return preservesOrder(old, new, through: alternative - following.startIndex)
    }

    // A duplicate alone proves nothing. Its entire nonempty trailing run
    // must be a prefix of the new context. Leave the last block out of the
    // exact match because the append can continue its text.
    private static func hasShiftedOwner(_ old: [Int], _ new: [Int], ownsClick: (Int) -> Bool,
                                        extendsTail: (Int) -> Bool) -> Bool {
        guard old.count >= 2, let last = old.last, !new.isEmpty else { return false }
        let width = min(old.count - 1, new.count)
        // KMP failure links enumerate all suffix/prefix overlaps in linear
        // time, even if thousands of paragraphs repeat the clicked text.
        var fallback = [Int](repeating: 0, count: width)
        func advance(_ length: Int, _ symbol: Int) -> Int {
            var n = length
            while n > 0 && new[n] != symbol { n = fallback[n - 1] }
            return new[n] == symbol ? n + 1 : n
        }
        for i in 1..<width { fallback[i] = advance(fallback[i - 1], new[i]) }
        var length = 0
        for symbol in old.dropLast().suffix(width - 1) { length = advance(length, symbol) }
        while true {
            let owner = old.count - length - 2
            if (new[length] == last || extendsTail(length)) && ownsClick(owner) { return true }
            guard length > 0 else { return false }
            length = fallback[length - 1]
        }
    }

    // The original must explain strictly more ordered context than a
    // shifted owner. Every later candidate has an even shorter suffix.
    private static func preservesOrder(_ old: [Int], _ new: [Int], through alternative: Int) -> Bool {
        func support(_ candidate: ArraySlice<Int>) -> (ordered: Bool, limit: Int) {
            var left = candidate, right = new[...]
            // Consume occurrences, not just symbols. Replacing a final B
            // with C must not spend a B or C from the unchanged context.
            while let key = left.first, key == right.first {
                left = left.dropFirst()
                right = right.dropFirst()
            }
            while let key = left.last, key == right.last {
                left = left.dropLast()
                right = right.dropLast()
            }
            let fixed = candidate.count - left.count
            guard !left.isEmpty, !right.isEmpty else { return (true, fixed) }

            // Only shared symbols can match in the middle. Embedding the
            // shorter side reaches the upper bound; otherwise it is at
            // least one too high. Don't compute an edit matrix to break ties.
            let common = Set(left).intersection(right)
            let a = left.filter(common.contains), b = right.filter(common.contains)
            let (required, available) = a.count <= b.count ? (a, b) : (b, a)
            let maximum = fixed + required.count
            var start = available.startIndex
            for key in required {
                guard let match = available[start...].firstIndex(of: key) else { return (false, maximum - 1) }
                start = match + 1
            }
            return (true, maximum)
        }
        // Matching ends alone cannot prove ownership across a reordered middle.
        let retained = support(old[...])
        return retained.ordered && retained.limit > support(old[(alternative + 1)...]).limit
    }
}

private extension ReadingDocument.Block {
    var displayedRows: [[String]] { table.map { row in row.map { String($0.characters) } } }
}

struct TranscriptSummary: Equatable {
    let id, label: String
    let calls: [String]

    init(_ row: ReadingRow) {
        id = row.id
        label = row.summary
        calls = row.calls.map(\.id)
    }
}

// A folded row's ID and call index describe position, not the call whose
// text the user saw. Keep that identity even after the view is recycled.
struct TranscriptActivity: Equatable {
    let row: String
    let slot: TranscriptCall?
    let id: String
    let role: String
    let kind: String?
    let group: String?
    let label: String
    let result: String?
    let output: Bool

    init(_ message: Message, output: Bool, row: String, slot: TranscriptCall?) {
        self.row = row
        self.slot = slot
        id = message.id
        role = message.role
        kind = message.activityKind
        group = message.activityGroupId
        label = message.content
        self.output = output
        result = output ? message.activityResult : nil
    }

    func matches(_ current: ReadingRow?) -> Bool {
        guard let current else { return false }
        // A standalone row can become a collapsed fold without a disclosure
        // click. Its previous output no longer occupies the same visible slot.
        let message: Message?
        if let slot {
            guard current.message == nil else { return false }
            switch slot {
            case .primary: message = current.parent
            case .summary: message = current.running
            case .member(let id): message = current.calls.first { $0.id == id }
            }
        } else { message = current.message }
        guard let message, message.appGenerated != true else { return false }
        return self == TranscriptActivity(message, output: output, row: current.id, slot: slot)
    }
}

struct TranscriptKey: Hashable {
    let block: Transcript.BlockID
    var call = TranscriptCall.primary
    let path: [Int]

    var isBody: Bool { (path.first ?? -1) >= 0 }

    func shiftedRow(by offset: Int) -> Self {
        Self(block: block, call: call, path: [path[0] + offset, path[1]])
    }

    var patchParent: Self { Self(block: block, call: call, path: Array(path.dropLast())) }

    func samePatch(as other: Self?) -> Bool {
        other?.block == block && other?.call == call && other?.path.dropLast() == path.dropLast()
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

        init?(_ desk: Desk) {
            guard let owner = desk.space.selection else { return nil }
            profiles = desk.session
            ticket = profiles.ticket
            space = profiles.space
            self.owner = owner
        }

        var current: Bool {
            profiles.ticket == ticket && profiles.space === space && !space.chatCovered &&
                space.selection == owner && space.stillPresent(owner)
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
    let visit: TranscriptClipboard.Visit
    let messages: [Message]
    let query: String
    let blocks: [Transcript.BlockID]
    let focus: FocusState<Focus?>.Binding
    @Binding var position: ScrollPosition

    func makeNSView(context: Context) -> TranscriptSelection { selection }
    func updateNSView(_ view: TranscriptSelection, context: Context) {
        view.visit = visit
        view.validateActivityLayout(messages)
        view.messages = messages
        view.query = query
        view.updateOrder(blocks)
        view.focus = focus
        view.position = $position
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
final class TranscriptSelection: NSView {
    var visit: TranscriptClipboard.Visit?
    var messages = [Message]() {
        didSet { memberOrder = nil }
    }
    var query = ""
    var focus: FocusState<Focus?>.Binding?
    var position: Binding<ScrollPosition>?
    private var selectedAll = false
    private var export: Task<Void, Never>?
    private var scrolling: Task<Void, Never>?
    private weak var viewport: NSScrollView?
    private weak var startingScroll: NSScrollView?
    private(set) var draggingUp = false
    let views = NSHashTable<TranscriptTextView>.weakObjects()
    // IDs survive earlier pages and lazy Markdown parsing. Only the ordering
    // changes when another message expands from one row to many blocks.
    private var order = [Transcript.BlockID: Int]()
    private var blocks = [Transcript.BlockID]()
    private var memberOrder: [String: Int]?
    func updateOrder(_ next: [Transcript.BlockID]) {
        guard next != blocks else { return }
        if let span, !span.containsSameRows(next.lazy.filter { $0.block == 0 }.map(\.message)) { clear() }
        blocks = next
        order = Dictionary(next.enumerated().map { ($1, $0) }, uniquingKeysWith: min)
    }
    // ReadingRow preserves input order within a fold, even when unrelated
    // siblings are inserted or removed without changing the outer block IDs.
    private func position(_ call: TranscriptCall) -> Int {
        switch call {
        case .primary: return -2
        case .summary: return -1
        case .member(let id): return messagePosition(id) ?? Int.max
        }
    }
    private func messagePosition(_ id: String) -> Int? {
        if memberOrder == nil {
            memberOrder = Dictionary(messages.enumerated().map { ($0.element.id, $0.offset) }, uniquingKeysWith: min)
        }
        return memberOrder?[id]
    }

    // A lazy stack can keep retired rows attached to the window while
    // only the replacement's byline and four-line preview are interactive.
    private func currentField(_ view: TranscriptTextView) -> Bool {
        guard view.window === window, order[view.key.block] != nil, !view.source.excluded else { return false }
        switch view.source {
        case .message(let text, let document):
            guard let index = messagePosition(view.key.block.message) else { return false }
            return messages[index].content == text && (!view.key.isBody || document != nil || messages[index].role == "user")
        case .parsing(let text):
            guard let index = messagePosition(view.key.block.message) else { return false }
            return messages[index].content == text
        case .activity(let activity) where view.patch != nil:
            // The old lazy rows can remain attached while the replacement
            // parses. They must not stand in for the current tool result.
            guard let index = messagePosition(activity.id) else { return false }
            return activity == TranscriptActivity(messages[index], output: true, row: activity.row, slot: activity.slot)
        default: return true
        }
    }
    private func before(_ a: TranscriptKey, _ b: TranscriptKey) -> Bool {
        if a.block == b.block {
            if a.call != b.call { return position(a.call) < position(b.call) }
            return a.path.lexicographicallyPrecedes(b.path)
        }
        if a.block.message == b.block.message { return a.block.block < b.block.block }
        return (messageIndex(a) ?? -1) < (messageIndex(b) ?? -1)
    }
    // While an offscreen reply is being reparsed, only block zero is mounted.
    private func messageIndex(_ key: TranscriptKey) -> Int? {
        order[.init(message: key.block.message, block: 0)]
    }
    private struct Endpoint {
        let key: TranscriptKey
        let offset: Int

        func retained(by field: Slice, in document: ReadingDocument, message: String, content: String) -> Bool {
            guard key.block.message == message, key.isBody, case .message(let old, _?) = field.source,
                  old != content else { return true }
            let index = key.block.block
            if field.patch != nil, let line = key.path.last {
                guard field.source.retains(index, in: document) else { return false }
                let block = document.blocks[index]
                guard block.language != nil, block.preview == nil else { return false }
                let lines = String(block.text.characters).split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
                return lines.indices.contains(line) &&
                    TranscriptSource.keepsClick(offset, from: field.text, to: String(lines[line]))
            }
            return key.path.count != 1 || field.source.retains(index, in: document, anchor: (offset, content))
        }
    }
    private struct Span {
        let first, last: Endpoint
        let rows: [String]

        func containsSameRows(_ current: some Sequence<String>) -> Bool {
            guard let start = rows.first else { return false }
            return current.drop(while: { $0 != start }).prefix(rows.count).elementsEqual(rows)
        }

        func range(for key: TranscriptKey, length: Int) -> NSRange {
            let lower = key == first.key ? min(length, first.offset) : 0
            let upper = key == last.key ? min(length, last.offset) : length
            return NSRange(location: lower, length: max(0, upper - lower))
        }

        func containsWholeBlock(_ block: Transcript.BlockID) -> Bool {
            !(first.key.isBody && block == first.key.block) && block != last.key.block
        }

        func blocks(in document: ReadingDocument, message id: String) -> ArraySlice<ReadingDocument.Block>? {
            let start = first.key.block.message == id ? first.key.block.block : 0
            let end = last.key.block.message == id ? (last.key.isBody ? last.key.block.block + 1 : 0) : document.blocks.count
            guard start <= end, end <= document.blocks.count else { return nil }
            return document.blocks[start..<end]
        }

        func members(in row: ReadingRow) -> ArraySlice<Message>? {
            var start = row.calls.startIndex, end = row.calls.endIndex
            if first.key.block.message == row.id, case .member(let id) = first.key.call {
                guard let index = row.calls.firstIndex(where: { $0.id == id }) else { return nil }
                start = index
            }
            if last.key.block.message == row.id {
                guard case .member(let id) = last.key.call,
                      let index = row.calls.firstIndex(where: { $0.id == id }) else { return nil }
                end = index + 1
            }
            guard start < end else { return nil }
            return row.calls[start..<end]
        }

        // Markdown rows have no ID. Only transfer a contiguous run when its
        // complete rows are unique on both sides, never by a selected prefix.
        func tableOffset(_ id: Transcript.BlockID, from source: TranscriptSource, to document: ReadingDocument) -> Int? {
            guard case .message(_, let old?) = source, old.blocks.indices.contains(id.block),
                  document.blocks.indices.contains(id.block) else { return nil }
            let before = old.blocks[id.block], after = document.blocks[id.block]
            let rows = before.displayedRows, next = after.displayedRows
            guard !rows.isEmpty, !next.isEmpty, before.tableHasHeader == after.tableHasHeader,
                  !before.tableHasHeader || rows.first == next.first else { return nil }
            let startsHere = first.key.block == id && first.key.isBody
            let endsHere = last.key.block == id
            // Long tables are split into lazy blocks. An unchanged first
            // block doesn't prove the same text follows its last row.
            func continues(in value: ReadingDocument) -> Bool {
                guard value.blocks.indices.contains(id.block + 1) else { return false }
                let following = value.blocks[id.block + 1]
                return !following.table.isEmpty && !following.tableHasHeader
            }
            let continued = continues(in: old)
            guard endsHere || continued == continues(in: document) else { return nil }
            if rows == next { return 0 }
            // A row may have moved across a chunk boundary. A local match
            // alone cannot disambiguate that row from an identical sibling.
            guard before.tableHasHeader, !continued, !continues(in: document) else { return nil }
            let start = startsHere ? first.key.path[0] : 0
            let end = endsHere ? last.key.path[0] + 1 : rows.count
            guard start < end, end <= rows.count, let moved = next.firstIndex(of: rows[start]) else { return nil }
            let offset = moved - start
            guard (startsHere || moved == 0), (endsHere || end + offset == next.count),
                  end + offset <= next.count else { return nil }
            for index in start..<end {
                let row = rows[index]
                guard next[index + offset] == row, rows.firstIndex(of: row) == rows.lastIndex(of: row),
                      next.firstIndex(of: row) == next.lastIndex(of: row) else { return nil }
            }
            return offset
        }
    }
    private struct Slice {
        let text, separator: String
        let patch: [ReadingPatch.Line]?
        var source: TranscriptSource
        let range: NSRange
        var pendingTool: UUID?

        @MainActor static func captured(_ view: TranscriptTextView, range: NSRange? = nil) -> Self {
            let selection = range ?? NSRange(location: 0, length: view.visibleLength)
            return Self(text: (view.string as NSString).substring(with: selection), separator: view.separator,
                        patch: view.patch, source: view.source, range: selection)
        }

        @MainActor func stillSelected(in view: TranscriptTextView) -> Bool {
            switch (source, view.source) {
            case let (.activity(a), .activity(b)): return a == b
            case let (.summary(a), .summary(b)):
                if a == b { return true }
                guard a.id == b.id, b.calls.starts(with: a.calls), view.window != nil,
                      !view.visibleRect.isEmpty else { return false }
            case let (.message(old, _), .message(new, document)):
                // SwiftUI may give an old cell the new message and no
                // document. Only refreshBody can transfer row ownership.
                if view.key.path.count == 2, patch == nil {
                    return document != nil && old == new && matches(view.string)
                }
                guard old != new else { return true }
                if view.key.isBody, document == nil { return false }
                guard source.retains(view.key.block.block, in: document) else { return false }
            case let (.parsing(old), .parsing(new)): return old == new && matches(view.string)
            default: return false
            }
            return matches(view.string)
        }

        // An explicit extension can include edits to the anchored paragraph,
        // but cannot start over in a different paragraph at its old index.
        @MainActor func ownsAnchor(in view: TranscriptTextView, at offset: Int) -> Bool {
            if case .summary(let old) = source, case .summary(let new) = view.source, old != new {
                return TranscriptSource.keepsClick(offset, from: old.label, to: new.label) && stillSelected(in: view)
            }
            if case .message(let old, _?) = source, case .message(let current, let document?) = view.source,
               view.key.isBody, view.key.path.count == 1 {
                return old == current || source.retains(view.key.block.block, in: document, anchor: (offset, current))
            }
            return stillSelected(in: view)
        }

        func matches(_ value: String) -> Bool {
            guard let selected = Range(range, in: value) else { return false }
            return value[selected].utf8.elementsEqual(text.utf8)
        }

        @MainActor func ownsPatch(_ view: TranscriptTextView, from first: Endpoint, to last: Endpoint) -> Bool {
            guard let lines = view.patch else { return false }
            if case .activity(let old) = source, case .activity(let current) = view.source {
                return patch != nil && old == current
            }
            guard case .message(let old, _) = source, case .message(let current, let document) = view.source else { return false }
            if patch != nil, old == current { return true }
            let key = view.key, index = key.block.block
            guard let document, document.blocks.indices.contains(index), source.retains(index, in: document) else { return false }
            let block = document.blocks[index]
            guard block.language != nil, block.preview == nil else { return false }
            let code = String(block.text.characters)
            // The line parser is asynchronous too. A new document can still
            // be displaying rows from the previous version of the fence.
            guard code.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
                .elementsEqual(lines, by: { $0.utf8.elementsEqual($1.text.utf8) }) else { return false }
            guard let patch else { return matches(code) }

            // Every selected line borrows this patch's unmounted rows at copy
            // time. Check the entire selected interval before adopting a revision.
            let start = key.samePatch(as: first.key) ? first.key.path.last : nil
            let end = key.samePatch(as: last.key) ? last.key.path.last : nil
            let lower = start ?? 0, upper = end ?? (patch.count - 1)
            guard lower <= upper, patch.indices.contains(upper), lines.indices.contains(upper) else { return false }
            for row in lower...upper {
                let before = patch[row].text, after = lines[row].text
                if before.utf8.elementsEqual(after.utf8) { continue }
                let from = row == start ? first.offset : 0
                let to = row == end ? last.offset : before.utf16.count
                guard from <= to, to <= before.utf16.count, to <= after.utf16.count else { return false }
                let range = NSRange(location: from, length: to - from)
                guard let a = Range(range, in: before), let b = Range(range, in: after),
                      before[a].utf8.elementsEqual(after[b].utf8) else { return false }
            }
            return true
        }
    }

    // Record exactly the rendered ranges we serialize. A whole line between
    // lazy diff endpoints has no partial range, but is still selected text.
    private struct Excerpt {
        let key: TranscriptKey
        let source: TranscriptSource
        let separator: String
        let text: String
        let range: NSRange?
        let line: Int?

        func resolved(_ document: ReadingDocument, next: Excerpt?, patches: inout [Int: [Substring]],
                      span: Span, tableOffsets: inout [Int: Int]) -> String? {
            let index = key.block.block
            guard document.blocks.indices.contains(index), source.retains(index, in: document) else { return nil }
            let block = document.blocks[index]
            guard !block.divider, block.preview == nil else { return nil }
            let value: String
            if let line {
                guard block.language != nil else { return nil }
                if patches[index] == nil {
                    patches[index] = String(block.text.characters).split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
                }
                guard let lines = patches[index], lines.indices.contains(line) else { return nil }
                // A cached row may have been the tail of an earlier version.
                // Only extend once, where the ordered selection leaves the diff.
                if let next, !key.samePatch(as: next.key) {
                    value = lines[line...].joined(separator: "\n")
                } else { value = String(lines[line]) }
            } else if key.path.count == 2 {
                guard let offset = tableOffsets[index] ?? span.tableOffset(key.block, from: source, to: document) else { return nil }
                tableOffsets[index] = offset
                let row = key.path[0] + offset, column = key.path[1]
                guard block.table.indices.contains(row), block.table[row].indices.contains(column) else { return nil }
                value = String(block.table[row][column].characters)
            } else { value = String(block.text.characters) }
            let original = range ?? NSRange(location: 0, length: text.utf16.count)
            guard let selected = Range(original, in: value), value[selected].utf8.elementsEqual(text.utf8) else { return nil }
            // As in select(_:from:to:), only the upper endpoint has a fixed
            // end. Every intervening line is selected through its current end.
            return next == nil ? text : String(value[selected.lowerBound...])
        }
    }
    private var anchor: (point: Endpoint, field: Slice)?
    private var paragraphEnd: (point: Endpoint, source: TranscriptSource)?
    private var span: Span?
    private var slices = [TranscriptKey: Slice]()
    private var pendingBodies = [String: Task<Void, Never>]()
    private var loadingPatches = [UUID: (Transcript.BlockID, TranscriptSource)]()
    private var toolPatches = [UUID: (key: TranscriptKey, owner: TranscriptActivity, lines: [ReadingPatch.Line]?)]()
    private var deferredCopy: (() -> Void)?

    // A tool's label and its expanded output share a block, but not a
    // selection key. Keep the registration until the view leaves so there
    // is no gap between parsing the lines and mounting the first one.
    func registerToolPatch(_ fragment: TranscriptFragment, part: Int) -> UUID? {
        guard case .activity(let owner) = fragment.source, owner.output else { return nil }
        let token = UUID()
        toolPatches[token] = (TranscriptKey(block: fragment.block, call: fragment.call, path: [part, 0]), owner, nil)
        return token
    }

    func removeToolPatch(_ token: UUID) {
        guard let patch = toolPatches.removeValue(forKey: token) else { return }
        if slices[patch.key]?.pendingTool == token { clear() }
    }

    func finishToolPatch(_ token: UUID, lines: [ReadingPatch.Line]) {
        guard let patch = toolPatches[token] else { return }
        toolPatches[token]?.lines = lines
        guard slices[patch.key]?.pendingTool == token else { return }
        guard let first = lines.first, patch.owner.matches(Self.rowsByID(messages)[patch.key.block.message]) else {
            clear()
            return
        }
        slices[patch.key] = Slice(text: first.text, separator: "\n", patch: lines, source: .activity(patch.owner),
                                  range: NSRange(location: 0, length: first.text.utf16.count))
        let resume = deferredCopy
        deferredCopy = nil
        resume?()
    }

    // Register the mounted fence, not a selection. Only an explicit gesture
    // crossing it can claim the code before its lazy line views are ready.
    func loadingPatch(_ fragment: TranscriptFragment) -> () -> Void {
        let token = UUID()
        loadingPatches[token] = (fragment.block, fragment.source)
        return { [weak self] in self?.loadingPatches.removeValue(forKey: token) }
    }
    private var session: Session? {
        guard let visit, visit.current, visit.space.detail?.key == visit.owner.key else { return nil }
        return visit.space.detail
    }
    override var acceptsFirstResponder: Bool { true }
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
    override func resignFirstResponder() -> Bool {
        guard super.resignFirstResponder() else { return false }
        clear()
        return true
    }
    fileprivate func clear() {
        stopScrolling()
        viewport = nil
        startingScroll = nil
        deferredCopy = nil
        export?.cancel()
        selectedAll = false
        anchor = nil
        paragraphEnd = nil
        span = nil
        slices.removeAll()
        for task in pendingBodies.values { task.cancel() }
        pendingBodies.removeAll()
        for view in views.allObjects { view.highlight(nil) }
    }

    func collapse(_ fragment: TranscriptFragment, group: Bool) {
        func hides(_ key: TranscriptKey) -> Bool {
            guard key.block == fragment.block else { return false }
            if group {
                if case .member = key.call { return true }
                return false
            }
            return key.call == fragment.call && key.path.first != 0
        }
        if anchor.map({ hides($0.point.key) }) == true || slices.keys.contains(where: hides) { clear() }
    }

    private var selectedActivities: [TranscriptActivity] {
        var result = slices.values.compactMap { slice -> TranscriptActivity? in
            if case .activity(let activity) = slice.source { return activity }
            return nil
        }
        if let anchor, slices[anchor.point.key] == nil, case .activity(let activity) = anchor.field.source {
            result.append(activity)
        }
        return result
    }

    private static func rowsByID(_ messages: [Message]) -> [String: ReadingRow] {
        Dictionary(ReadingRow.group(messages).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
    }

    private func matchesActivities(_ activities: [TranscriptActivity], in rows: [String: ReadingRow]) -> Bool {
        var members = [String: Set<String>]()
        for activity in activities {
            guard activity.matches(rows[activity.row]) else { return false }
            if case .member(let id) = activity.slot { members[activity.row, default: []].insert(id) }
        }
        guard let span else { return true }
        // A sibling can move the selected run without changing it. When a
        // gesture crosses a fold boundary, the run includes that edge too.
        for (id, ids) in members {
            let selected = ids.sorted { position(.member($0)) < position(.member($1)) }
            guard let row = rows[id], let current = span.members(in: row),
                  current.elementsEqual(selected, by: { $0.id == $1 }) else { return false }
        }
        return true
    }

    fileprivate func validateActivityLayout(_ next: [Message]) {
        let activities = selectedActivities
        guard !activities.isEmpty else { return }
        // Regrouping tears down the disclosure. Returning to the original
        // layout later does not reopen it or restore its loaded output.
        if !matchesActivities(activities, in: Self.rowsByID(next)) { clear() }
    }

    // A preview has one text field; the renderer gives each paragraph its
    // own field. Map only the prefix through the selection, including the
    // actual separators. A range crossing the reply must reach its real end.
    private func adoptPreview(_ saved: Slice, key: TranscriptKey, source: String, document: ReadingDocument) -> Bool {
        guard let anchor else { return false }
        let limit = span == nil ? min(saved.range.length, anchor.point.offset + 1) : NSMaxRange(saved.range)
        let owner = TranscriptSource.message(source, document)
        var fields = [(key: TranscriptKey, start: Int, field: Slice)]()
        var prefix = [UInt16]()
        for block in document.blocks {
            guard block.language == nil, block.table.isEmpty, block.preview == nil, !block.divider else { return false }
            let separator = document.transcriptSeparator(for: block)
            if !fields.isEmpty { prefix.append(contentsOf: separator.utf16) }
            guard prefix.count <= limit else { return false }
            let text = String(block.text.characters)
            let id = Transcript.BlockID(message: key.block.message, block: block.id)
            let field = Slice(text: text, separator: separator, patch: nil, source: owner,
                              range: NSRange(location: 0, length: text.utf16.count))
            fields.append((TranscriptKey(block: id, path: [0]), prefix.count, field))
            prefix.append(contentsOf: text.utf16.prefix(limit - prefix.count))
            if prefix.count == limit { break }
        }
        guard prefix.count == limit, prefix.elementsEqual(source.utf16.prefix(limit)),
              saved.matches(source), let tail = fields.last else { return false }
        if let span, span.last.key != key,
           fields.count != document.blocks.count || tail.start + tail.field.range.length != limit { return false }

        func mapped(_ point: Endpoint) -> Endpoint? {
            guard point.key == key else { return point }
            guard let part = fields.last(where: { $0.start <= point.offset }),
                  point.offset - part.start <= part.field.range.length else { return nil }
            return Endpoint(key: part.key, offset: point.offset - part.start)
        }
        if anchor.point.key == key {
            guard let point = mapped(anchor.point), let part = fields.first(where: { $0.key == point.key }) else { return false }
            self.anchor = (point, part.field)
        }
        guard let span else { return true }
        guard let first = mapped(span.first), let last = mapped(span.last) else { return false }
        let updated = Span(first: first, last: last, rows: span.rows)
        self.span = updated
        if let origin = self.anchor?.point {
            let end = first.key == origin.key && first.offset == origin.offset ? last : first
            if end.key != origin.key, end.key.block.message == key.block.message {
                paragraphEnd = (end, owner)
            }
        }
        slices.removeValue(forKey: key)
        for part in fields where !before(part.key, first.key) && !before(last.key, part.key) {
            let range = updated.range(for: part.key, length: part.field.range.length)
            guard let selected = Range(range, in: part.field.text) else { return false }
            slices[part.key] = Slice(text: String(part.field.text[selected]), separator: part.field.separator,
                                     patch: nil, source: owner, range: range)
        }
        return true
    }

    func refreshBody(_ message: Message, document: ReadingDocument) {
        guard let anchor, message.role == "assistant" else { return }
        let key = anchor.point.key
        guard anchor.point.retained(by: anchor.field, in: document, message: message.id, content: message.content)
        else { clear(); return }
        if let end = paragraphEnd, end.point.key.block.message == message.id {
            guard end.source.retainsParagraphEnd(end.point.key.block.block, offset: end.point.offset,
                                                 in: document, content: message.content)
            else { clear(); return }
            paragraphEnd = (end.point, .message(message.content, document))
        }
        if key.block.message == message.id, key.isBody, key.path.count == 1, case .message(_, _?) = anchor.field.source,
           document.blocks[key.block.block].language == nil {
            // Compare the next refresh against the verified revision, not
            // the original click. Keep the selected slices independently.
            let block = document.blocks[key.block.block]
            let text = String(block.text.characters)
            self.anchor?.field = Slice(text: text, separator: document.transcriptSeparator(for: block), patch: nil,
                                       source: .message(message.content, document), range: NSRange(location: 0, length: text.utf16.count))
        }
        let prefix = TranscriptKey(block: .init(message: message.id, block: 0), path: [0])
        if let saved = slices[prefix] ?? (key == prefix ? anchor.field : nil), case .parsing(let source) = saved.source {
            guard source == message.content, adoptPreview(saved, key: prefix, source: source, document: document)
            else { clear(); return }
            return
        }
        // Move all selected cells and endpoints before SwiftUI reuses their
        // positional views. Moving one at a time could overwrite an adjacent row.
        var cells = slices.filter { key, slice in
            key.block.message == message.id && key.path.count == 2 && slice.patch == nil
        }
        // A click without a drag has a row owner but no selected bytes.
        if span == nil, key.block.message == message.id, key.path.count == 2, anchor.field.patch == nil {
            cells[key] = anchor.field
        }
        guard !cells.isEmpty else { return }
        let interval = span ?? Span(first: anchor.point, last: anchor.point, rows: [message.id])
        var offsets = [Transcript.BlockID: Int]()
        for (key, slice) in cells where offsets[key.block] == nil {
            guard let offset = interval.tableOffset(key.block, from: slice.source, to: document) else { clear(); return }
            offsets[key.block] = offset
        }
        func moved(_ point: Endpoint) -> Endpoint {
            guard cells[point.key] != nil, let offset = offsets[point.key.block] else { return point }
            return Endpoint(key: point.key.shiftedRow(by: offset), offset: point.offset)
        }
        let owner = TranscriptSource.message(message.content, document)
        if cells[anchor.point.key] != nil {
            self.anchor?.point = moved(anchor.point)
            self.anchor?.field.source = owner
        }
        guard let span else { return }
        for key in cells.keys { slices.removeValue(forKey: key) }
        for (key, var slice) in cells {
            guard let offset = offsets[key.block] else { clear(); return }
            slice.source = owner
            slices[key.shiftedRow(by: offset)] = slice
        }
        self.span = Span(first: moved(span.first), last: moved(span.last), rows: span.rows)
    }

    // The gesture owns the original reply even if its view is recycled or
    // refreshed before the user first presses Copy.
    private func captureBody(_ id: String, source: String) {
        guard let visit else { return }
        pendingBodies[id] = Task { [weak self] in
            let document = await ReadingDocument.parse(source, mode: .conversation)
            guard let self, !Task.isCancelled else { return }
            guard visit.current else { clear(); return }
            pendingBodies.removeValue(forKey: id)
            let represented = Set(slices.keys.filter(\.isBody).map(\.block))
            includeBody(id, source: source, document: document, represented: represented)
            for view in views.allObjects where view.window === window && view.key.block.message == id {
                restore(view)
            }
        }
    }

    private func includeBody(_ id: String, source: String, document: ReadingDocument,
                             represented: Set<Transcript.BlockID>) {
        guard let span, let selected = span.blocks(in: document, message: id) else { return }
        for block in selected where !block.divider && block.preview == nil {
            let blockID = Transcript.BlockID(message: id, block: block.id)
            guard span.containsWholeBlock(blockID), !represented.contains(blockID) else { continue }
            func record(_ value: AttributedString, path: [Int], separator: String) {
                let key = TranscriptKey(block: blockID, path: path)
                let text = String(value.characters)
                slices[key] = Slice(text: text, separator: separator, patch: nil, source: .message(source, document),
                                    range: NSRange(location: 0, length: text.utf16.count))
            }
            if block.table.isEmpty {
                record(block.text, path: [0], separator: document.transcriptSeparator(for: block))
            } else {
                for (row, cells) in block.table.enumerated() {
                    for (column, cell) in cells.enumerated() {
                        record(cell, path: [row, column], separator: column == 0 ? "\n" : "\t")
                    }
                }
            }
        }
    }

    func restore(_ view: TranscriptTextView) {
        guard !view.source.excluded else { view.highlight(nil); return }
        if selectedAll {
            view.highlight(NSRange(location: 0, length: view.visibleLength))
            return
        }
        guard let span else { view.highlight(nil); return }
        let key = view.key
        if view.patch != nil {
            guard !before(key, span.first.key), !before(span.last.key, key),
                  let owner = slices[key] ?? slices[key.patchParent] ?? slices.first(where: {
                      $0.value.patch != nil && key.samePatch(as: $0.key)
                  })?.value, owner.ownsPatch(view, from: span.first, to: span.last) else {
                view.highlight(nil)
                return
            }
        } else if let old = slices[key] {
            guard old.stillSelected(in: view) else { view.highlight(nil); return }
            // Keep the selected byline's source even when the original reply
            // had no native body text to carry its revision.
            if !key.isBody, case .message(_, nil) = view.source, old.matches(view.string) {
                view.highlight(old.range)
                return
            }
        } else {
            view.highlight(nil)
            return
        }
        select(view, in: span)
    }

    private func select(_ view: TranscriptTextView, in span: Span) {
        guard !view.source.excluded else { view.highlight(nil); return }
        let key = view.key
        if view.patch != nil, case .message = view.source {
            // A replacement may mount before the original body has even
            // supplied a slice. Its position alone cannot grant selection.
            guard pendingBodies[key.block.message] == nil else { view.highlight(nil); return }
            slices.removeValue(forKey: key.patchParent)
        }
        let range = span.range(for: key, length: view.visibleLength)
        view.highlight(range)
        slices[key] = .captured(view, range: range)
        if let point = anchor?.point, point.key == key, view.patch != nil {
            if let field = anchor?.field, TranscriptSource.keepsClick(point.offset, from: field.text, to: view.string) {
                anchor = (point, .captured(view))
            }
        }
    }

    func begin(_ view: TranscriptTextView, offset: Int, clicks: Int, extending: Bool) {
        guard currentField(view) else { clear(); return }
        guard session != nil, window?.makeFirstResponder(self) == true else { return }
        // Move SwiftUI focus too, before the composer's deferred resignation can clear it.
        focus?.wrappedValue = .transcript
        if extending, anchor != nil {
            extend(to: view, offset: offset)
            return
        }
        clear()
        startingScroll = view.enclosingScrollView
        var range = NSRange(location: offset, length: 0)
        if clicks >= 2 {
            range = view.selectionRange(forProposedRange: range, granularity: clicks == 2 ? .selectByWord : .selectByParagraph)
            range = NSIntersectionRange(range, NSRange(location: 0, length: view.visibleLength))
        }
        // A single click has no selected slice yet. Keep the field that
        // supplied the insertion point, not a reference to its lazy view.
        anchor = (Endpoint(key: view.key, offset: range.location), .captured(view))
        if range.length > 0 { extend(to: view, offset: NSMaxRange(range)) }
    }

    func drag(_ event: NSEvent, within scroll: NSScrollView? = nil) {
        guard anchor != nil, session != nil else { return }
        let point = event.locationInWindow
        var nearest: TranscriptTextView?
        var distance = CGFloat.infinity
        for view in views.allObjects where currentField(view) {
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
        guard anchor != nil else { return }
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
        guard !inside || inner != nil else { return }
        draggingUp = point.y > outer.convert(outer.bounds, to: nil).maxY
        let scroll = inner ?? outer
        scrolling = Task { [weak self] in
            defer { if !Task.isCancelled { self?.draggingUp = false } }
            while !Task.isCancelled {
                do { try await Task.sleep(for: .milliseconds(35)) } catch { return }
                guard let self, let window, window.firstResponder === self, session != nil else { return }
                guard scroll.window === window else { return }
                let clip = scroll.contentView
                let p = clip.convert(point, from: nil)
                var next = clip.bounds
                func step(_ coordinate: CGFloat, _ start: CGFloat, _ end: CGFloat) -> CGFloat {
                    let edge = scroll === outer ? 0 : min(16, (end - start) / 4)
                    return max(-32, min(32, coordinate - min(end - edge, max(start + edge, coordinate))))
                }
                next.origin.x += step(p.x, next.minX, next.maxX)
                next.origin.y += step(p.y, next.minY, next.maxY)
                let destination = clip.constrainBoundsRect(next).origin
                guard destination != clip.bounds.origin else { return }
                if scroll === outer {
                    position?.wrappedValue.scrollTo(y: destination.y)
                } else {
                    clip.scroll(to: destination)
                    scroll.reflectScrolledClipView(clip)
                }
                drag(event, within: inner)
            }
        }
    }

    private func extend(to endpoint: TranscriptTextView, offset: Int) {
        guard let (anchor, field) = anchor else { return }
        // A table index is not usable until refreshBody has reconciled it.
        if anchor.key.path.count == 2, field.patch == nil, case .message(let source, _) = field.source {
            guard let index = messagePosition(anchor.key.block.message), messages[index].content == source else { return }
        }
        let end = Endpoint(key: endpoint.key, offset: offset)
        let forward = anchor.key == end.key ? anchor.offset <= end.offset : before(anchor.key, end.key)
        let (first, last) = forward ? (anchor, end) : (end, anchor)
        guard let start = order[first.key.block], let finish = order[last.key.block], start <= finish else { return }
        let mounted = views.allObjects.filter { currentField($0) }
        let loading = loadingPatches.values.filter { block, owner in
            guard case .message(let source, _?) = owner else { return false }
            return messages.contains { $0.id == block.message && $0.content == source && $0.appGenerated != true }
        }
        if start != finish {
            // Never silently skip a lazy gap (for example Shift-click after a
            // distant scroll). Keep the previous range until the gap is covered.
            let known = Set(mounted.map(\.key.block)).union(slices.keys.map(\.block)).union(loading.map(\.0))
            guard blocks[start...finish].allSatisfy(known.contains) else { return }
        }
        func includes(_ key: TranscriptKey) -> Bool {
            !before(key, first.key) && !before(last.key, key)
        }
        // Keep selected text when scrolling retires a lazy row. Moving back
        // across the anchor must discard the old side of the drag.
        deferredCopy = nil
        export?.cancel()
        let rows = blocks[start...finish].compactMap { $0.block == 0 || $0 == first.key.block ? $0.message : nil }
        let span = Span(first: first, last: last, rows: rows)
        self.span = span
        paragraphEnd = nil
        if end.key != anchor.key, end.key.isBody, end.key.path.count == 1,
           case .message(_, _?) = endpoint.source {
            paragraphEnd = (end, endpoint.source)
        }
        slices = slices.filter { key, slice in
            // Narrowing into a preview replaces the entire provisional body,
            // including later blocks captured while it was an interior reply.
            if case .parsing = endpoint.source, key.isBody, key.block.message == end.key.block.message { return false }
            if case .parsing = slice.source { return key == first.key || key == last.key }
            return includes(key)
        }
        // Recompute the anchor from the original field on every extension,
        // including a reversal over a previously selected partial line.
        let range = span.range(for: anchor.key, length: field.range.length)
        let anchored = Slice(text: (field.text as NSString).substring(with: range),
                             separator: field.separator, patch: field.patch, source: field.source, range: range)
        slices[anchor.key] = anchored
        // A deliberate extension can reach a line appended since the click.
        // Only the anchored part must come from the earlier revision.
        let anchorStart = Endpoint(key: anchor.key, offset: range.location)
        let anchorEnd = Endpoint(key: anchor.key, offset: NSMaxRange(range))
        for (id, task) in pendingBodies where id == last.key.block.message ||
            !slices.keys.contains(where: { $0.block.message == id && !$0.isBody }) {
            task.cancel()
            pendingBodies.removeValue(forKey: id)
        }
        for view in mounted {
            guard includes(view.key) else { view.highlight(nil); continue }
            if case .parsing = view.source {
                // An existing rendered anchor can share this temporary
                // field's key. Keep its owner until the new parse resolves.
                if view.key == anchor.key, case .message = field.source {
                    view.highlight(nil)
                    continue
                }
                if view.key != first.key && view.key != last.key {
                    view.highlight(nil)
                    continue
                }
            }
            if view.key == anchor.key, field.patch == nil, !anchored.ownsAnchor(in: view, at: anchor.offset) {
                clear()
                return
            }
            if field.patch != nil, view.key.samePatch(as: anchor.key),
               !field.ownsPatch(view, from: anchorStart, to: anchorEnd) {
                view.highlight(nil)
                continue
            }
            select(view, in: span)
        }
        for (token, patch) in toolPatches where includes(patch.key) && slices[patch.key] == nil {
            let text = patch.lines?.first?.text ?? ""
            slices[patch.key] = Slice(text: text, separator: "\n", patch: patch.lines, source: .activity(patch.owner),
                                     range: NSRange(location: 0, length: text.utf16.count),
                                     pendingTool: patch.lines == nil ? token : nil)
        }
        // Later prose can be selectable while a different block in the
        // same reply is still waiting for its first line.
        let represented = Set(slices.keys.filter(\.isBody).map(\.block))
        var captured = Set<String>()
        for (block, owner) in loading {
            let id = block.message
            guard let index = order[block], (start...finish).contains(index), !represented.contains(block),
                  pendingBodies[id] == nil, case .message(let source, let document?) = owner,
                  captured.insert(id).inserted else { continue }
            includeBody(id, source: source, document: document, represented: represented)
        }
        for (key, slice) in slices where !key.isBody {
            let id = key.block.message
            guard pendingBodies[id] == nil, !represented.contains(key.block), captured.insert(id).inserted,
                  case .message(let source, let document) = slice.source,
                  messages.first(where: { $0.id == id })?.role == "assistant",
                  !source.isEmpty, LocalDocument.wholeMessage(source) == nil else { continue }
            if let document {
                includeBody(id, source: source, document: document, represented: represented)
            } else if id != last.key.block.message { captureBody(id, source: source) }
        }
    }

    @objc func copy(_ sender: Any?) {
        guard session != nil else { return }
        if let visit = (sender as? NSMenuItem)?.representedObject as? TranscriptClipboard.Visit, !visit.current { return }
        if selectedAll { copySource(messages); return }
        copyExcerpt { await ReadingDocument.parse($0, mode: .conversation) }
    }

    func copyExcerpt(parse: @escaping @MainActor (String) async -> ReadingDocument) {
        guard let session, let span, !slices.isEmpty else { return }
        if slices.values.contains(where: { $0.pendingTool != nil }), let visit {
            let revision = TranscriptClipboard.board.changeCount
            export?.cancel()
            deferredCopy = { [weak self] in
                guard visit.current, TranscriptClipboard.board.changeCount == revision else { return }
                self?.copyExcerpt(parse: parse)
            }
            return
        }
        if !pendingBodies.isEmpty, let visit {
            let revision = TranscriptClipboard.board.changeCount
            export?.cancel()
            export = Task { [weak self, pendingBodies] in
                for task in pendingBodies.values {
                    await task.value
                    guard !Task.isCancelled, visit.current, TranscriptClipboard.board.changeCount == revision else { return }
                }
                guard let self, self.pendingBodies.isEmpty else { return }
                self.copyExcerpt(parse: parse)
            }
            return
        }
        let activities = selectedActivities
        let summaries = slices.values.compactMap { slice -> TranscriptSummary? in
            if case .summary(let summary) = slice.source { return summary }
            return nil
        }
        let excluded = Set(session.messages.filter { $0.appGenerated == true }.map(\.id))
        let keys = slices.keys.filter { !excluded.contains($0.block.message) }.sorted { before($0, $1) }
        guard keys.first == span.first.key, keys.last == span.last.key,
              keys.allSatisfy({ messageIndex($0) != nil }) else { return }
        let bodyBlocks = Set(keys.filter(\.isBody).map(\.block))
        let selectedKeys = Set(keys)
        let origin = anchor
        let destination = paragraphEnd
        // Validate only the selected interval, not the rest of either reply.
        // A divider or preview needs no native slice, but a new diff does.
        func covered(_ document: ReadingDocument, id: String, source: String) -> Bool {
            // On a reverse extension the clicked character is just beyond
            // the selected bytes. Verify it even before the new views mount.
            if let origin, !origin.point.retained(by: origin.field, in: document, message: id, content: source) { return false }
            if let end = destination, end.point.key.block.message == id,
               !end.source.retainsParagraphEnd(end.point.key.block.block, offset: end.point.offset,
                                              in: document, content: source) { return false }
            guard let selected = span.blocks(in: document, message: id) else { return false }
            return selected.allSatisfy { block in
                let blockID = Transcript.BlockID(message: id, block: block.id)
                if !block.table.isEmpty, span.containsWholeBlock(blockID) {
                    return block.table.indices.allSatisfy { row in
                        block.table[row].indices.allSatisfy { column in
                            selectedKeys.contains(TranscriptKey(block: blockID, path: [row, column]))
                        }
                    }
                }
                return block.divider || block.preview != nil || bodyBlocks.contains(blockID)
            }
        }
        let selectedIDs = Set(keys.map(\.block.message)).union(activities.map(\.id))
        let previews = slices.compactMap { key, slice -> (id: String, source: String)? in
            if case .parsing(let source) = slice.source { return (key.block.message, source) }
            return nil
        }
        for preview in previews {
            guard keys.count(where: { $0.block.message == preview.id && $0.isBody }) == 1 else { return }
        }
        func selectedMessages(_ session: Session) -> [String: Message] {
            var result = [String: Message]()
            if span.rows.count > 1 {
                let rows = ReadingRow.group(Transcript.matching(session.messages, query: query))
                guard span.rows.allSatisfy(selectedIDs.contains),
                      span.containsSameRows(rows.lazy.filter { $0.message?.appGenerated != true }.map(\.id)) else { return [:] }
            }
            for message in session.messages where selectedIDs.contains(message.id) && message.appGenerated != true {
                result[message.id] = message
            }
            guard previews.allSatisfy({ result[$0.id]?.content == $0.source && result[$0.id]?.role == "assistant" }) else { return [:] }
            if !summaries.isEmpty || !activities.isEmpty {
                let rows = Self.rowsByID(Transcript.matching(session.messages, query: query))
                guard matchesActivities(activities, in: rows) else { return [:] }
                for summary in summaries {
                    guard let row = rows[summary.id], TranscriptSummary(row) == summary else { return [:] }
                }
            }
            return result
        }
        let live = selectedMessages(session)
        guard live.count == selectedIDs.count else { return }
        var changed = Set<String>()
        var checked = Set<String>()
        var excerpts = [Excerpt]()
        var positions = [String: [Int]]()
        for (index, key) in keys.enumerated() {
            guard let slice = slices[key] else { continue }
            let id = key.block.message
            if case .message(let source, let document) = slice.source {
                if live[id]?.content != source {
                    if key.isBody || (id != span.last.key.block.message && live[id]?.role == "assistant") {
                        changed.insert(id)
                    }
                } else if let document, checked.insert(id).inserted, !covered(document, id: id, source: source) { return }
            }
            func append(_ text: String, range: NSRange?, line: Int? = nil) {
                if case .message = slice.source, key.isBody {
                    positions[id, default: []].append(excerpts.count)
                }
                excerpts.append(Excerpt(key: key, source: slice.source, separator: slice.separator, text: text, range: range, line: line))
            }
            // A diff uses a nested lazy stack. Its selected interior is the
            // patch, not just the lines mounted in the 16-line viewport.
            if let patch = slice.patch, let line = key.path.last {
                let prior = index > 0 ? keys[index - 1] : nil
                let next = index + 1 < keys.count ? keys[index + 1] : nil
                let lower = prior == nil ? line : key.samePatch(as: prior) ? (prior?.path.last ?? -1) + 1 : 0
                if lower < line {
                    for row in patch[lower..<line] { append(row.text, range: nil, line: row.id) }
                }
                append(slice.text, range: slice.range, line: line)
                if next != nil, !key.samePatch(as: next) {
                    for row in patch.dropFirst(line + 1) { append(row.text, range: nil, line: row.id) }
                }
            } else { append(slice.text, range: slice.range) }
        }
        func joined(_ replacements: [Int: String]) -> String {
            var text = ""
            for (index, excerpt) in excerpts.enumerated() {
                if index > 0 {
                    let separator = excerpt.separator
                    text += excerpt.line == nil && text.hasSuffix("\n") && separator.hasPrefix("\n") ?
                        String(separator.dropFirst()) : separator
                }
                text += replacements[index] ?? excerpt.text
            }
            return text
        }
        guard !changed.isEmpty else { TranscriptClipboard.copy(joined([:])); return }
        // A different selected reply may change while the parser is suspended.
        // Publish only when every range agrees with one live session snapshot.
        publish { [weak self] in
            var snapshot = live
            var pending = changed
            var replacements = [Int: String]()
            while !Task.isCancelled {
                for id in pending {
                    guard let message = snapshot[id], message.role == "assistant" else { return nil }
                    if LocalDocument.wholeMessage(message.content) != nil {
                        guard positions[id] == nil else { return nil }
                        continue
                    }
                    let document = await parse(message.content)
                    guard covered(document, id: id, source: message.content) else { return nil }
                    var patches = [Int: [Substring]]()
                    var tableOffsets = [Int: Int]()
                    for index in positions[id] ?? [] {
                        let next = index + 1 < excerpts.count ? excerpts[index + 1] : nil
                        guard !Task.isCancelled,
                              let value = excerpts[index].resolved(document, next: next, patches: &patches,
                                                                   span: span, tableOffsets: &tableOffsets) else { return nil }
                        replacements[index] = value
                    }
                }
                guard let current = self?.session else { return nil }
                let latest = selectedMessages(current)
                guard latest.count == selectedIDs.count else { return nil }
                pending = selectedIDs.filter { id in
                    latest[id]?.role != snapshot[id]?.role || latest[id]?.content != snapshot[id]?.content
                }
                if pending.isEmpty { return joined(replacements) }
                snapshot = latest
            }
            return nil
        }
    }

    override func selectAll(_ sender: Any?) {
        guard session != nil else { return }
        if let visit = (sender as? NSMenuItem)?.representedObject as? TranscriptClipboard.Visit, !visit.current { return }
        clear()
        selectedAll = true
        for view in views.allObjects { restore(view) }
    }

    private func copySource(_ rows: [Message]) {
        publish { await TranscriptClipboard.source(rows) }
    }

    private func publish(_ prepare: @escaping @MainActor () async -> String?) {
        guard let visit, visit.current else { return }
        deferredCopy = nil
        export?.cancel()
        let revision = TranscriptClipboard.board.changeCount
        export = Task { [weak self] in
            guard let text = await prepare(), !Task.isCancelled, visit.current, self?.session != nil,
                  TranscriptClipboard.board.changeCount == revision else { return }
            TranscriptClipboard.copy(text)
        }
    }

    #if DEBUG
    func finishBodyCaptures() async {
        for task in pendingBodies.values { await task.value }
    }

    func finishCopy() async {
        while let task = export {
            await task.value
            if export == task { return }
        }
    }
    #endif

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
        add("Copy", #selector(copy(_:)), key: "c")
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
    var source = TranscriptSource.excluded
    var patch: [ReadingPatch.Line]?
    var separator = "\n"
    var tap: (() -> Void)?
    var open: ((URL) -> Void)?
    private var highlightRange: NSRange?
    private var origin: NSPoint?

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
    override func mouseDown(with event: NSEvent) {
        selection?.stopScrolling()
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
        selection?.track(event, in: enclosingScrollView)
    }
    override func mouseUp(with event: NSEvent) {
        selection?.stopScrolling()
        defer { origin = nil }
        guard let origin, event.clickCount == 1, !event.modifierFlags.contains(.shift) else { return }
        if let tap { tap(); return }
        if let index = character(at: origin),
           let url = textStorage?.attribute(.link, at: index, effectiveRange: nil) as? URL {
            open?(url)
            return
        }
        selection?.begin(self, offset: offset(origin), clicks: 1, extending: false)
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
        guard let selection, !source.excluded else { return nil }
        let index = character(at: event.locationInWindow) ?? offset(event.locationInWindow)
        if highlightRange.map({ NSLocationInRange(index, $0) }) != true {
            selection.begin(self, offset: index, clicks: 2, extending: false)
        }
        return selection.contextMenu(for: key.block.message)
    }
}
