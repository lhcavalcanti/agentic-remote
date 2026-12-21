import AgenticKit
import Foundation

func localDocumentChecks() throws {
    let sequence = "sequenceDiagram\n    Reader->>App: Show & copy <br>\n"
    let html = "<article class='wide'>  Café &amp; 🏔️</article>\r\n\r\n"
    try check(LocalDocument.wholeMessage(sequence) == .mermaid &&
              LocalDocument.wholeMessage("<!doctype html>\n<html>\(html)</html>") == .html &&
              LocalDocument.wholeMessage("In prose <b>bold</b>") == nil &&
              LocalDocument.wholeMessage("graph showing the projected costs\n\n**Next step**") == nil &&
              LocalDocument.wholeMessage("pie recipes\n\n- Apples\n- Cinnamon") == nil &&
              LocalDocument.wholeMessage("<html>partial") == nil &&
              LocalDocument.wholeMessage("```html\n\(html)```") == nil,
              "only complete standalone documents qualify outside a labeled fence")
    for mode in [ReadingDocument.Mode.conversation, .document] {
        let markdown = "## Before\n\n````Mermaid title\n\(sequence)````\n\n~~~html\r\n\(html)~~~~\r\n\n## After"
        let document = ReadingDocument(markdown: markdown, mode: mode)
        let previews = document.blocks.filter { $0.preview != nil }
        try check(previews.map(\.preview) == [.mermaid, .html] && document.outline.map(\.title) == ["Before", "After"],
                  "preview fences must stay in their own blocks, in both readers")
        try check(String(previews[0].text.characters) == sequence && String(previews[1].text.characters) == html,
                  "preview source must retain indentation, literal tags, entities, blank lines and line endings")
        for source in ["````mermaid\n\(sequence)```", "```html\n<body>unfinished", "~~~mermaid\n\(sequence)```",
                       "```mermaid-lite\n\(sequence)```", "`<html>`\n\n<b>raw</b>", "    <h2>Indented code</h2>"] {
            try check(ReadingDocument(markdown: source, mode: mode).blocks.allSatisfy { $0.preview == nil },
                      "partial fences, unrecognized languages and raw Markdown HTML must stay text")
        }
        let quote = ReadingDocument(markdown: "> ```mermaid\n> graph LR\n> A --> B\n> ```", mode: mode)
        try check(quote.blocks.first?.preview == .mermaid &&
                  quote.blocks.first.map { String($0.text.characters) } == "graph LR\nA --> B\n",
                  "nested fences must not include Markdown quote markers")
    }
    try check(LocalDocument.mermaid.permits("flowchart LR\nA --> B\n") && LocalDocument.mermaid.permits(sequence),
              "ordinary diagrams should be submitted to Mermaid")
    for text in ["\u{feff}---\nconfig:\n  securityLevel: loose\n---\n\(sequence)",
                 "%%{init: {\"securityLevel\": \"loose\"}}%%\n\(sequence)",
                 " \n", String(repeating: "🚲", count: 13_000)] {
        try check(!LocalDocument.mermaid.permits(text), "do not allow changing renderer policy or overflowing the byte budget")
    }
    try check(!LocalDocument.html.permits(String(repeating: "é", count: 1_048_577)), "HTML byte limit")
}
