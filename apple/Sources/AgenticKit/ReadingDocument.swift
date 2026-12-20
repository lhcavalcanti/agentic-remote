import Foundation

package struct ReadingLink {
    package let path: String
    package let section: String?

    package init?(_ href: String, from file: String) {
        guard let url = URLComponents(string: href), url.scheme == nil, url.host == nil,
              !url.path.hasPrefix("/"), !href.hasPrefix("//") else { return nil }
        var parts = file.split(separator: "/").dropLast().map(String.init)
        for segment in url.path.split(separator: "/") where segment != "." {
            if segment == ".." {
                guard !parts.isEmpty else { return nil }
                parts.removeLast()
            } else { parts.append(String(segment)) }
        }
        path = url.path.isEmpty ? file : parts.joined(separator: "/")
        section = url.fragment
        guard Self.valid(path), !url.path.isEmpty || section?.isEmpty == false else { return nil }
    }

    static func valid(_ path: String) -> Bool {
        Hub.valid(path, limit: 4096) && !path.contains("\\") && !path.contains(":") &&
        path.rangeOfCharacter(from: .controlCharacters) == nil &&
        path.split(separator: "/", omittingEmptySubsequences: false).allSatisfy { !$0.isEmpty && !$0.hasPrefix(".") }
    }
}

/// Foundation parses the entire document once so references, code fences and nested lists agree.
package struct ReadingDocument: Sendable {
    package enum Mode: Hashable, Sendable {
        case document, conversation

        package func allows(_ url: URL, from file: String = "file") -> Bool {
            switch self {
            case .document:
                return ReadingLink(url.absoluteString, from: file) != nil
            case .conversation:
                guard url.baseURL == nil, let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
                      parts.scheme?.lowercased() == "https", parts.user == nil, parts.password == nil,
                      let host = parts.host, !host.isEmpty,
                      host.allSatisfy({ $0.isLetter || $0.isNumber || ".-_:[]".contains($0) }),
                      (1...65535).contains(parts.port ?? 443) else { return false }
                return !host.contains(":") || (host.hasPrefix("[") && host.hasSuffix("]"))
            }
        }
    }

    package struct Picture: Sendable, Hashable {
        package let path, label: String
    }
    package struct Heading: Identifiable, Sendable {
        package let id: Int
        package let title: String
        package let level: Int
        package let anchor: String
    }

    package struct Block: Identifiable, Sendable {
        package let id: Int
        package var text: AttributedString
        package var pictures: [Picture] = []
        package var heading: Int?
        package var language: String?
        package var preview: LocalDocument?
        package var divider = false
        package var marker: String?
        package var depth = 0
        package var quote = false
        package var table = [[AttributedString]]()
        package var tableAlignments = [PresentationIntent.TableColumn.Alignment]()
        package var tableHasHeader = false
    }

    package let mode: Mode
    package private(set) var blocks = [Block]()
    package private(set) var outline = [Heading]()
    package private(set) var refusedLinks = false

    @concurrent package static func parse(_ text: String, from file: String = "file",
                                         mode: Mode = .document) async -> ReadingDocument {
        ReadingDocument(markdown: text, from: file, mode: mode)
    }

    package init(markdown: String, from file: String = "file", mode: Mode = .document) {
        self.mode = mode
        let conversationPositions = mode == .conversation &&
            (markdown.contains("|") || markdown.contains("$$") || markdown.contains(#"\["#))
        let positions = conversationPositions || markdown.contains("```") || markdown.contains("~~~")
        guard let rich = try? AttributedString(markdown: markdown, options: .init(appliesSourcePositionAttributes: positions)) else {
            blocks = [Block(id: 0, text: AttributedString(markdown))]
            return
        }
        var anchors = Set<String>(), suffixes = [String: Int]()
        var previousTable: Int?, previousRow: Int?, layout: TableLayout?
        var markedItems = Set<Int>()
        var remainingImages = 12
        for (intent, range) in rich.runs[\.presentationIntent] {
            if Task.isCancelled { break }
            var value = AttributedString(rich[range])
            let first = value.runs.first?.markdownSourcePosition
            let last = value.runs.last?.markdownSourcePosition
            if positions { value.markdownSourcePosition = nil }
            value.presentationIntent = nil
            var pictures = [Picture]()
            for run in value.runs where mode == .document && remainingImages > 0 {
                guard let image = run.imageURL,
                      let link = ReadingLink(image.absoluteString, from: file),
                      Attachment.imageFiles[(link.path as NSString).pathExtension.lowercased()] != nil else { continue }
                pictures.append(.init(path: link.path, label: String(value[run.range].characters)))
                remainingImages -= 1
            }
            value.imageURL = nil
            for run in value.runs.reversed() {
                if let link = run.link, !mode.allows(link, from: file) {
                    value[run.range].link = nil
                    refusedLinks = true
                }
                if run.inlinePresentationIntent?.contains(.inlineHTML) == true,
                   ["<br>", "<br/>", "<br />"].contains(String(value[run.range].characters).lowercased()) {
                    value.replaceSubrange(run.range, with: AttributedString("\n"))
                }
            }
            var block = Block(id: blocks.count, text: value, pictures: pictures)
            var table: Int?, row: Int?, cell: Int?, columns = [PresentationIntent.TableColumn]()
            for item in (intent?.components ?? []).reversed() {
                switch item.kind {
                case .paragraph:
                    if conversationPositions, intent?.count == 1, let first, let last,
                       let math = Self.displayMath(value, in: markdown, first: first, last: last) {
                        block.text = AttributedString(math)
                        block.language = "math"
                    }
                case .header(let level):
                    let title = String(value.characters)
                    let base = title.lowercased().filter { $0.isLetter || $0.isNumber || "_- ".contains($0) }
                        .replacingOccurrences(of: " ", with: "-")
                    var anchor = base.isEmpty ? "section" : base
                    let key = anchor
                    while !anchors.insert(anchor).inserted {
                        suffixes[key, default: 0] += 1
                        anchor = "\(key)-\(suffixes[key, default: 0])"
                    }
                    outline.append(Heading(id: block.id, title: title, level: level, anchor: anchor))
                    block.heading = level
                case .codeBlock(let hint):
                    block.language = hint ?? ""
                    block.preview = LocalDocument.fence(hint, in: markdown, position: first, text: &block.text)
                case .thematicBreak: block.divider = true
                case .blockQuote: block.quote = true
                case .listItem(let ordinal):
                    block.depth += 1
                    if markedItems.insert(item.identity).inserted {
                        block.marker = value.runs.first?.listItemDelimiter == "." ||
                            value.runs.first?.listItemDelimiter == ")" ? "\(ordinal)." : "•"
                        let prefix = String(block.text.characters.prefix(4)).lowercased()
                        if prefix == "[ ] " || prefix == "[x] " {
                            block.marker = prefix == "[x] " ? "☑" : "☐"
                            block.text = AttributedString(block.text[block.text.characters.dropFirst(4).startIndex...])
                        }
                    }
                case .table(let specs):
                    table = item.identity
                    columns = specs
                case .tableHeaderRow:
                    block.tableHasHeader = true
                    row = item.identity
                case .tableRow: row = item.identity
                case .tableCell(let index): cell = index
                default: break
                }
            }
            if previousTable != table {
                layout?.commit(to: &blocks)
                layout = nil
                previousTable = table
                previousRow = nil
            }
            if table != nil, let row, let cell, columns.indices.contains(cell), columns.count <= 64 {
                if layout == nil {
                    layout = TableLayout(start: blocks.count, columns: columns, markdown: markdown,
                                         header: conversationPositions && block.tableHasHeader ? first : nil)
                }
                if previousRow == nil || (row != previousRow && blocks.last?.table.count == 64) {
                    blocks.append(Block(id: block.id, text: AttributedString(), tableHasHeader: block.tableHasHeader))
                }
                if !block.tableHasHeader { layout?.observe(value, column: cell) }
                let index = blocks.count - 1
                if previousRow != row {
                    blocks[index].table.append(Array(repeating: AttributedString(), count: columns.count))
                    previousRow = row
                }
                let rowIndex = blocks[index].table.count - 1
                blocks[index].table[rowIndex][cell] = value
            } else {
                blocks.append(block)
            }
        }
        layout?.commit(to: &blocks)
    }

    private static func displayMath(_ text: AttributedString, in markdown: String,
                                    first: AttributedString.MarkdownSourcePosition,
                                    last: AttributedString.MarkdownSourcePosition) -> String? {
        guard text.characters.starts(with: "$$") || text.characters.first == "[",
              let start = Range<String.Index>(first, in: markdown)?.lowerBound,
              let end = Range<String.Index>(last, in: markdown)?.upperBound, start < end else { return nil }
        let source = markdown[start..<end]
        guard (source.hasPrefix("$$") && source.hasSuffix("$$")) ||
              (source.hasPrefix(#"\["#) && source.hasSuffix(#"\]"#)) else { return nil }
        let math = source.dropFirst(2).dropLast(2).trimmingCharacters(in: .whitespacesAndNewlines)
        return math.isEmpty ? nil : math
    }

    private struct TableLayout {
        let start: Int
        var alignments: [PresentationIntent.TableColumn.Alignment]
        var infer = Set<Int>()

        init(start: Int, columns: [PresentationIntent.TableColumn], markdown: String,
             header: AttributedString.MarkdownSourcePosition?) {
            self.start = start
            alignments = columns.map(\.alignment)
            // Foundation reports .left for both an explicit :--- and an unspecified ---.
            guard let header, let index = Range<String.Index>(header, in: markdown)?.lowerBound else { return }
            let divider = markdown[index...].drop(while: { !$0.isNewline }).dropFirst().prefix(while: { !$0.isNewline })
                .trimmingCharacters(in: CharacterSet(charactersIn: " \t>|")).split(separator: "|")
            guard divider.count == columns.count else { return }
            for i in divider.indices where alignments[i] == .left && !divider[i].contains(":") {
                infer.insert(i)
            }
        }

        mutating func observe(_ value: AttributedString, column: Int) {
            guard infer.contains(column) else { return }
            let text = String(value.characters)
            guard !["", "-", "—", "–", "N/A"].contains(text) else { return }
            if text.contains(where: \.isNumber) &&
                text.allSatisfy({ $0.isNumber || "+-−.,%$€£¥→↑↓<>≈~() /kKMBT".contains($0) }) {
                alignments[column] = .right
            } else {
                alignments[column] = .left
                infer.remove(column)
            }
        }

        func commit(to blocks: inout [Block]) {
            for index in start..<blocks.count { blocks[index].tableAlignments = alignments }
        }
    }
}

package enum ReadingPatch {
    package enum Kind: Sendable { case header, hunk, deletion, addition, context }

    package struct Line: Identifiable, Sendable {
        package let id: Int
        package let text: String
        package var kind: Kind = .context
        package var old, new: Int?
    }

    package static func lines(_ text: String) -> [Line] {
        var old = 0, new = 0, deletions = 0, additions = 0
        return text.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline).enumerated().map { id, source in
            var line = Line(id: id, text: String(source))
            if source.hasPrefix("@@ ") {
                line.kind = .hunk
                deletions = 0
                additions = 0
                if let match = source.prefixMatch(of: /^@@ -([0-9]+)(?:,([0-9]+))? \+([0-9]+)(?:,([0-9]+))? @@/),
                   let left = Int32(match.1), let right = Int32(match.3),
                   let lhs = Int32(match.2 ?? "1"), let rhs = Int32(match.4 ?? "1") {
                    old = Int(left); deletions = Int(lhs)
                    new = Int(right); additions = Int(rhs)
                }
            } else if (deletions > 0 && source.first == "-") || (additions > 0 && source.first == "+") ||
                      (deletions > 0 && additions > 0 && source.first == " ") {
                if source.first != "+" { line.old = old; old += 1; deletions -= 1 }
                if source.first != "-" { line.new = new; new += 1; additions -= 1 }
                if source.first == "+" { line.kind = .addition }
                if source.first == "-" { line.kind = .deletion }
            } else if source.first != "\\" {
                deletions = 0
                additions = 0
                line.kind = .header
            }
            return line
        }
    }
}
