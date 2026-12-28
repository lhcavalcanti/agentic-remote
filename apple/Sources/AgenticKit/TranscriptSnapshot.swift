import Foundation

package struct TranscriptBlockID: Hashable, Sendable {
    package let message: String
    package let block: Int
    package init(message: String, block: Int) { self.message = message; self.block = block }
}

package enum TranscriptCall: Hashable, Sendable { case primary, summary, member(String) }

package struct TranscriptKey: Hashable, Sendable {
    package let block: TranscriptBlockID
    package var call: TranscriptCall
    package let path: [Int]
    package init(block: TranscriptBlockID, call: TranscriptCall = .primary, path: [Int] = [0]) {
        self.block = block; self.call = call; self.path = path
    }
}

package struct TranscriptSlot: Hashable, Sendable {
    package let block: TranscriptBlockID
    package let call: TranscriptCall
    package init(block: TranscriptBlockID, call: TranscriptCall) { self.block = block; self.call = call }
}

package struct TranscriptPresentation: Hashable, Sendable {
    package struct Details: Hashable, Sendable {
        package var arguments, result, error: String?
        package init(arguments: String? = nil, result: String? = nil, error: String? = nil) {
            self.arguments = arguments; self.result = result; self.error = error
        }
    }
    package var expanded, loadable: Bool
    package var details: Details?
    package init(expanded: Bool = false, loadable: Bool = false, details: Details? = nil) {
        self.expanded = expanded; self.loadable = loadable; self.details = details
    }
}

package struct TranscriptField: Equatable, Sendable {
    package let key: TranscriptKey
    package let text: String
    package let separator: String
    package var line = false
}

extension ReadingDocument {
    package func transcriptSeparator(for block: Block) -> String {
        if block.heading != nil || block.language != nil { return "\n" }
        guard block.id > 0 else { return "\n\n" }
        let previous = blocks[block.id - 1]
        return previous.heading != nil || (block.depth > 0 && previous.depth > 0) ? "\n" : "\n\n"
    }
}

extension ReadingPatch {
    package static func matches(_ text: String, language: String) -> Bool {
        ["patch", "diff"].contains(language.lowercased()) || text.hasPrefix("diff --git ") ||
            (text.hasPrefix("--- ") && text.contains("\n+++ "))
    }
}

/// Every input that decides a transcript row's selectable text. Equal sources render equal fields.
package struct TranscriptRowSource: Hashable, Sendable {
    struct Call: Hashable, Sendable {
        let id, role, content: String
        let result: String?
        let generated: Bool
        init(_ message: Message) {
            id = message.id; role = message.role; content = message.content
            result = message.activityResult; generated = message.appGenerated == true
        }
    }
    package let id: String
    let message: Call?
    let parent: Call?
    let calls: [Call]
    let summary: String
    let running: Call?
    let name: String
    let stamp: String?
    let presentation: [TranscriptCall: TranscriptPresentation]

    init(_ row: ReadingRow, name: String, stamp: (Message) -> String?, presentation: [TranscriptCall: TranscriptPresentation]) {
        id = row.id
        message = row.message.map(Call.init)
        parent = row.parent.map(Call.init)
        calls = row.message == nil ? row.calls.map(Call.init) : []
        summary = row.message == nil ? row.summary : ""
        running = row.message == nil ? row.running.map(Call.init) : nil
        self.name = name
        self.stamp = row.message.flatMap(stamp)
        self.presentation = presentation
    }

    /// Which messages the row shows, in order. Rule 2 treats a regrouped row as changed.
    var grouping: [String?] { [message?.id, parent?.id] + calls.map(\.id) }
    /// Which of its parts are expanded. A disclosure can change what's shown without changing a field.
    var disclosure: Set<TranscriptCall> { Set(presentation.filter(\.value.expanded).keys) }

    /// What a collapsed prompt shows, whatever the width: its first 12 lines, at most 1,200 characters,
    /// and "…" when anything was cut.
    package static func prompt(_ text: String) -> String {
        var end = text.endIndex
        var breaks = 0
        for index in text.indices where text[index].isNewline {
            breaks += 1
            if breaks == 12 { end = index; break }
        }
        let shown = text[..<end].prefix(1_200)
        return shown.endIndex == text.endIndex ? text : shown + "…"
    }

    /// What a tool label shows, whatever the width: its first `lines` lines, each cut at 100 characters,
    /// and "…" where anything was cut.
    package static func label(_ text: String, lines: Int) -> String {
        var out = "", line = 1, width = 0
        for character in text {
            if character.isNewline {
                guard line < lines else { return out.hasSuffix("…") ? out : out + "…" }
                line += 1
                width = 0
                out.append(character)
            } else if width < 100 {
                out.append(character)
                width += 1
            } else if width == 100 {
                out += "…"
                width += 1
            }
        }
        return out
    }

    func fields(_ parse: (String) -> ReadingDocument) -> [TranscriptField] {
        var out = [TranscriptField]()
        let first = TranscriptBlockID(message: id, block: 0)
        func add(_ block: TranscriptBlockID, _ call: TranscriptCall, _ path: [Int], _ text: String,
                 _ separator: String, line: Bool = false) {
            out.append(TranscriptField(key: TranscriptKey(block: block, call: call, path: path), text: text, separator: separator, line: line))
        }
        func code(_ block: TranscriptBlockID, _ call: TranscriptCall, _ part: Int, _ text: String, _ language: String) {
            if ReadingPatch.matches(text, language: language) {
                for line in ReadingPatch.lines(text) { add(block, call, [part, line.id], line.text, "\n", line: true) }
            } else { add(block, call, [part], text, "\n") }
        }
        func byline(_ name: String) {
            add(first, .primary, [-2], name, "\n\n")
            if let stamp { add(first, .primary, [-1], stamp, "\n") }
        }
        func activity(_ call: Call, _ slot: TranscriptCall) {
            guard !call.generated else { return }
            add(first, slot, [0], Self.label(call.content, lines: 2), "\n\n")
            let shown = presentation[slot] ?? TranscriptPresentation()
            guard shown.expanded else { return }
            if let result = call.result, shown.details?.result == nil { code(first, slot, 1, result, "Result") }
            if let details = shown.details {
                for (part, text, title) in [(2, details.arguments, "Arguments"), (3, details.result, "Output"), (4, details.error, "Error")] {
                    if let text { code(first, slot, part, text, title) }
                }
            } else if !shown.loadable && call.result == nil { code(first, slot, 1, call.content, call.role.capitalized) }
        }

        guard let message else {
            if let parent { activity(parent, .primary) }
            add(first, .summary, [0], Self.label(summary, lines: 1), "\n\n")
            if let running, !running.generated { add(first, .summary, [1], Self.label(running.content, lines: 1), "\n") }
            if presentation[.summary]?.expanded == true {
                for call in calls { activity(call, .member(call.id)) }
            }
            return out
        }
        guard !message.generated else { return out }
        switch message.role {
        case "activity", "notice":
            activity(message, .primary)
        case "user":
            byline("You")
            let text = message.content
            let long = text.prefix(2_001).count > 2_000 || text.prefix(2_000).count(where: \.isNewline) >= 30
            let expanded = presentation[.primary]?.expanded == true
            if (!long || expanded) && LocalDocument.wholeMessage(text) != nil { break }
            add(first, .primary, [0], long && !expanded ? Self.prompt(text) : text, "\n")
        default:
            byline(name)
            guard LocalDocument.wholeMessage(message.content) == nil else { break }
            let document = parse(message.content)
            for block in document.blocks where !block.divider && block.preview == nil {
                let key = TranscriptBlockID(message: id, block: block.id)
                let text = String(block.text.characters)
                if block.heading != nil { add(key, .primary, [0], text, "\n") }
                else if let language = block.language { code(key, .primary, 0, text, language) }
                else if !block.table.isEmpty {
                    for (r, row) in block.table.enumerated() {
                        for (c, cell) in row.enumerated() { add(key, .primary, [r, c], String(cell.characters), c == 0 ? "\n" : "\t") }
                    }
                } else { add(key, .primary, [0], text, document.transcriptSeparator(for: block)) }
            }
        }
        return out
    }
}

/// The transcript as currently shown. Fields are derived on demand, once per row.
package final class TranscriptLive {
    package let rows: [TranscriptRowSource]
    private let index: [String: Int]
    private let parse: (String) -> ReadingDocument
    private var cache = [Int: [TranscriptField]]()

    package init(_ messages: [Message], name: String, stamp: (Message) -> String?,
                 presentation: [TranscriptSlot: TranscriptPresentation],
                 parse: @escaping (String) -> ReadingDocument = { ReadingDocument(markdown: $0, mode: .conversation) }) {
        var slots = [String: [TranscriptCall: TranscriptPresentation]]()
        for (slot, value) in presentation where slot.block.block == 0 { slots[slot.block.message, default: [:]][slot.call] = value }
        rows = ReadingRow.group(messages).map { TranscriptRowSource($0, name: name, stamp: stamp, presentation: slots[$0.id] ?? [:]) }
        index = Dictionary(rows.enumerated().map { ($1.id, $0) }) { first, _ in first }
        self.parse = parse
    }

    func row(_ id: String) -> Int? { index[id] }

    func fields(_ row: Int) -> [TranscriptField] {
        if let fields = cache[row] { return fields }
        let fields = rows[row].fields(parse)
        cache[row] = fields
        return fields
    }
}

/// A selection: two endpoints and a frozen snapshot of every row between them (rules 1 and 3).
package struct TranscriptExcerpt {
    private struct Point: Equatable { var key: TranscriptKey; var offset: Int }
    private typealias Spot = (row: Int, field: Int, offset: Int)
    /// A frozen row. Its fields are a pure function of its source, so they're derived on first use
    /// from the immutable transcript it was frozen from: Select All never parses rows nobody reads.
    /// Once read, the row lets go of that transcript.
    private final class Frozen {
        let source: TranscriptRowSource
        private var live: TranscriptLive?
        private let row: Int
        private var derived: [TranscriptField]?
        lazy var order = Dictionary(fields.enumerated().map { ($1.key, $0) }) { first, _ in first }
        init(_ live: TranscriptLive, _ row: Int) {
            source = live.rows[row]
            self.live = live
            self.row = row
        }
        var fields: [TranscriptField] {
            if let derived { return derived }
            let fields = live?.fields(row) ?? []
            derived = fields
            live = nil
            return fields
        }
    }
    private var anchor, end: Point
    private var rows: [Frozen]
    private var position = [String: Int]()

    package init?(at key: TranscriptKey, offset: Int, text: String, in live: TranscriptLive) {
        guard let row = live.row(key.block.message) else { return nil }
        anchor = Point(key: key, offset: offset)
        end = anchor
        rows = [Frozen(live, row)]
        index()
        guard field(key)?.text == text else { return nil }
    }

    /// Select All: every row from the first field to the end of the last (rule 1).
    package static func all(in live: TranscriptLive) -> TranscriptExcerpt? {
        guard let first = live.rows.indices.lazy.compactMap({ live.fields($0).first }).first,
              let last = live.rows.indices.reversed().lazy.compactMap({ live.fields($0).last }).first,
              var excerpt = TranscriptExcerpt(at: first.key, offset: 0, text: first.text, in: live),
              excerpt.extend(to: last.key, offset: (last.text as NSString).length, text: last.text, in: live) else { return nil }
        return excerpt
    }

    /// Re-freezes from the live rows. Keeps the old selection when the new end isn't the text shown.
    package mutating func extend(to key: TranscriptKey, offset: Int, text: String, in live: TranscriptLive) -> Bool {
        guard let from = live.row(anchor.key.block.message), let to = live.row(key.block.message) else { return false }
        var next = self
        next.rows = (min(from, to)...max(from, to)).map { row in
            if let kept = position[live.rows[row].id].map({ rows[$0] }), kept.source == live.rows[row] { return kept }
            return Frozen(live, row)
        }
        next.end = Point(key: key, offset: offset)
        next.index()
        guard next.field(key)?.text == text, next.field(anchor.key)?.text == field(anchor.key)?.text else { return false }
        self = next
        return true
    }

    /// Rule 2: any change to what a snapshot row shows ends the selection; other rows never touch it.
    package mutating func survive(_ live: TranscriptLive) -> Bool {
        guard let start = live.row(rows[0].source.id), start + rows.count <= live.rows.count else { return false }
        for (offset, frozen) in rows.enumerated() {
            let row = start + offset
            let source = live.rows[row]
            guard source.id == frozen.source.id else { return false }
            if source != frozen.source {
                guard source.grouping == frozen.source.grouping, source.disclosure == frozen.source.disclosure,
                      live.fields(row) == frozen.fields else { return false }
                let kept = Frozen(live, row)
                _ = kept.fields // already derived above; reading it lets go of this revision
                rows[offset] = kept
            }
        }
        return true
    }

    /// Rule 4: the range a view highlights, only when its text is the frozen text.
    package func range(for key: TranscriptKey, text: String) -> NSRange? {
        guard let at = locate(key), rows[at.row].fields[at.field].text == text else { return nil }
        let (first, last) = bounds
        guard (at.row, at.field) >= (first.row, first.field), (at.row, at.field) <= (last.row, last.field) else { return nil }
        let length = (text as NSString).length
        let lower = (at.row, at.field) == (first.row, first.field) ? min(first.offset, length) : 0
        let upper = (at.row, at.field) == (last.row, last.field) ? min(last.offset, length) : length
        return NSRange(location: lower, length: max(0, upper - lower))
    }

    package var isEmpty: Bool {
        let (first, last) = bounds
        return (first.row, first.field, first.offset) == (last.row, last.field, last.offset)
    }

    package var text: String {
        let (first, last) = bounds
        var out = ""
        var started = false
        for row in first.row...last.row {
            let fields = rows[row].fields
            let from = row == first.row ? first.field : 0
            let to = row == last.row ? last.field : fields.count - 1
            guard from <= to else { continue }
            for index in from...to {
                let field = fields[index]
                let string = field.text as NSString
                let lower = (row, index) == (first.row, first.field) ? min(first.offset, string.length) : 0
                let upper = (row, index) == (last.row, last.field) ? min(last.offset, string.length) : string.length
                if started {
                    var separator = field.separator
                    if out.hasSuffix("\n") && separator.hasPrefix("\n") && !field.line { separator.removeFirst() }
                    out += separator
                }
                started = true
                out += string.substring(with: NSRange(location: lower, length: max(0, upper - lower)))
            }
        }
        return out
    }

    private var bounds: (Spot, Spot) {
        let a = spot(anchor), b = spot(end)
        return (a.row, a.field, a.offset) <= (b.row, b.field, b.offset) ? (a, b) : (b, a)
    }

    private func spot(_ point: Point) -> Spot {
        let at = locate(point.key) ?? (0, 0)
        return (at.row, at.field, max(0, point.offset))
    }

    private func locate(_ key: TranscriptKey) -> (row: Int, field: Int)? {
        guard let row = position[key.block.message], let field = rows[row].order[key] else { return nil }
        return (row, field)
    }

    private func field(_ key: TranscriptKey) -> TranscriptField? { locate(key).map { rows[$0.row].fields[$0.field] } }

    private mutating func index() {
        position = Dictionary(rows.enumerated().map { ($1.source.id, $0) }) { first, _ in first }
    }
}
