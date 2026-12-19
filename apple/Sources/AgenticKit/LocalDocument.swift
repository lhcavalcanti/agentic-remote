import Foundation

package enum LocalDocument: String, Sendable {
    case html, mermaid

    /// Only for whole chat messages. Never promote arbitrary raw HTML runs in Markdown.
    package static func wholeMessage(_ source: String) -> Self? {
        guard source.utf8.count <= 2 * 1024 * 1024 else { return nil }
        let start = source.drop(while: { $0.isWhitespace || $0 == "\u{feff}" })
        if start.first == "<" {
            let prefix = start.prefix(128).lowercased()
            guard prefix.hasPrefix("<!doctype html>") || prefix.hasPrefix("<html>") || prefix.hasPrefix("<html "),
                  start.suffix(128).trimmingCharacters(in: .whitespacesAndNewlines).lowercased().hasSuffix("</html>")
            else { return nil }
            return .html
        }
        guard start.utf8.count <= 50_000, let line = start.prefix(128).firstIndex(where: \.isNewline) else { return nil }
        let header = start[..<line].trimmingCharacters(in: .whitespaces)
        guard header.wholeMatch(of: /(?:flowchart|graph)(?:\s+(?:TD|TB|BT|LR|RL))?;?/) != nil ||
              ["sequenceDiagram", "classDiagram", "stateDiagram", "stateDiagram-v2", "erDiagram",
               "journey", "gantt", "pie", "mindmap", "timeline", "gitGraph"].contains(header),
              start[line...].contains(where: { !$0.isWhitespace }), !start.contains("```"), !start.contains("~~~")
        else { return nil }
        return .mermaid
    }

    package func permits(_ source: String) -> Bool {
        guard source.utf8.count <= (self == .mermaid ? 50_000 : 2 * 1024 * 1024),
              let first = source.firstIndex(where: { !$0.isWhitespace && $0 != "\u{feff}" })
        else { return false }
        // Do not allow the document to reconfigure the renderer via front matter or directives.
        return self == .html || (!source[first...].hasPrefix("---") && !source.contains("%%{"))
    }

    static func fence(_ hint: String?, in markdown: String,
                      position: AttributedString.MarkdownSourcePosition?, text: inout AttributedString) -> Self? {
        guard let name = hint?.split(whereSeparator: \.isWhitespace).first?.lowercased(),
              let kind = Self(rawValue: name == "htm" ? "html" : name),
              let position, let range = Range<String.Index>(position, in: markdown) else { return nil }
        // Foundation also emits .codeBlock for a fence still arriving over the stream.
        let raw = markdown[range]
        guard let mark = raw.first, mark == "`" || mark == "~",
              let first = raw.firstIndex(where: \.isNewline),
              let last = raw.lastIndex(where: \.isNewline), first < last else { return nil }
        let closing = raw[raw.index(after: last)...].drop(while: { $0 == ">" || $0.isWhitespace })
        let length = raw.prefix(while: { $0 == mark }).count
        guard length >= 3, closing.prefix(while: { $0 == mark }).count >= length,
              closing.drop(while: { $0 == mark }).allSatisfy(\.isWhitespace) else { return nil }
        let body = raw[raw.index(after: first)...last]
        // A fence-like line inside unclosed code (e.g. indented four spaces) is part of its text.
        guard body.count(where: \.isNewline) == text.characters.count(where: \.isNewline) else { return nil }
        if body.utf8.contains(13) {
            // Restore original line endings, without putting list/quote markers back into code.
            var ends = body.lazy.filter(\.isNewline).makeIterator()
            text = AttributedString(String(text.characters.map { $0 == "\n" ? (ends.next() ?? $0) : $0 }))
        }
        return kind
    }
}
