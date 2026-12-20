import AgenticKit
import Foundation

private func transcriptChecks() throws {
    let source = """
        ### **Summary**

        | Code | Status | Change | Rate | More |
        | :--- | :---: | --- | ---: | --- |
        | `123` | OK | **−4.5%** | 3 → 4 | [Details](https://example.org/chart?q=1#top) |
        | 456 | — | — | 12 | [Other](http://example.org/) |

        [Read](https://example.org/read) <https://example.org/faq> [Local](notes.md)
        ![Local](photo.png) ![Remote](https://example.org/pixel.png) `https://example.org/code`
        """
    let chat = ReadingDocument(markdown: source, mode: .conversation)
    let table = try chat.blocks.first { !$0.table.isEmpty }.unwrap()
    try check(table.tableAlignments == [.left, .center, .right, .right, .left] && table.tableHasHeader,
              "preserve declared alignment including explicit left, infer numeric columns with missing values")
    try check(table.table[1][0].runs.first?.inlinePresentationIntent?.contains(.code) == true &&
              table.table[1][2].runs.first?.inlinePresentationIntent?.contains(.stronglyEmphasized) == true &&
              table.table[1][4].runs.first?.link?.absoluteString == "https://example.org/chart?q=1#top" &&
              table.table[2][4].runs.first?.link == nil, "cell formatting or HTTPS policy")
    let paragraph = try chat.blocks.last.unwrap().text
    try check(paragraph.runs.compactMap { $0.link?.absoluteString } == ["https://example.org/read", "https://example.org/faq"] &&
              paragraph.runs.allSatisfy { $0.imageURL == nil } && chat.blocks.flatMap(\.pictures).isEmpty,
              "chat must keep HTTPS anchors, not relative links, inline code links or images")
    let article = ReadingDocument(markdown: source, from: "folder/page.md")
    try check(article.blocks.last?.text.runs.compactMap { $0.link?.absoluteString } == ["notes.md"] &&
              article.blocks.flatMap(\.pictures).map(\.path) == ["folder/photo.png"] &&
              article.blocks.first { !$0.table.isEmpty }?.table[1][4].runs.first?.link == nil,
              "document defaults must stay confined in tables and prose")
    for href in ["javascript:alert", "data:text/plain,test", "file:///a", "http://example.org", "mailto:a@example.org",
                 "//example.org", "https:/missing", "https://@example.org", "https://user:pass@example.org",
                 "https://a%40example.org", "https://example.org:65536", "https://%5Cexample.org"] {
        let url = try URL(string: href).unwrap()
        let refused = ReadingDocument(markdown: "[bad](\(href))", mode: .conversation)
        try check(!ReadingDocument.Mode.conversation.allows(url) && refused.blocks.first?.text.runs.first?.link == nil,
                  "refuse invalid chat destinations both when parsing and opening")
    }
    let many = "| A | B |\n|---|---:|\n" + String(repeating: "| same | **1** |\n", count: 67)
    let chunks = ReadingDocument(markdown: many, mode: .conversation).blocks
    try check(chunks.flatMap(\.table).count == 68 && chunks.filter(\.tableHasHeader).count == 1 &&
              chunks.allSatisfy { $0.tableAlignments == [.left, .right] }, "table chunks lost alignment or repeated a header")
    let list = ReadingDocument(markdown: "- Start\n  1. Child\n\n  Continued\n- Next", mode: .conversation)
    try check(list.blocks.compactMap(\.marker) == ["•", "1.", "•"], "repeated list marker after a nested list")
    let math = ReadingDocument(markdown: "$$\na_b * x * y\n$$", mode: .conversation)
    try check(math.blocks.first?.language == "math" && math.blocks.first.map { String($0.text.characters) } == "a_b * x * y",
              "math source must not become Markdown emphasis")
}

private func documentChecks() throws {
    try transcriptChecks()
    let document = ReadingDocument(markdown: """
        # **Notes**
        ## Notes
        # Notes-1

        - first
          - second

        | Name | Value |
        | --- | --- |
        | | a\\|b |

        ```swift
        # not a heading
        let x = "<br>"

        ```
        line<br>two `<br>` [local](sub/guide.md#one) [bad](javascript:evil) ![image](https://invalid.example/img)
        """)
    try check(document.outline.map(\.anchor) == ["notes", "notes-1", "notes-1-1"], "heading collisions or fence heading")
    try check(document.blocks.filter { $0.marker != nil }.count == 2, "nested lists")
    let ordered = ReadingDocument(markdown: "1. Start\n2. Finish")
    try check(ordered.blocks.compactMap(\.marker) == ["1.", "2."], "ordered list markers")
    let table = try document.blocks.first { !$0.table.isEmpty }.unwrap().table
    try check(table.count == 2 && table[1].count == 2 && String(table[1][1].characters) == "a|b", "escaped and empty cells")
    let fence = try document.blocks.first { $0.language == "swift" }.unwrap()
    try check(String(fence.text.characters) == "# not a heading\nlet x = \"<br>\"\n\n", "code copy fidelity")
    let paragraph = try document.blocks.last.unwrap().text
    try check(String(paragraph.characters).contains("line\ntwo <br>"), "only actual break tags convert")
    try check(paragraph.runs.allSatisfy { $0.imageURL == nil } &&
              paragraph.runs.compactMap { $0.link?.absoluteString } == ["sub/guide.md#one"], "unsafe media or link")
    try check(ReadingLink("sub/guide.md#one", from: "dir/a.md")?.path == "dir/sub/guide.md", "owner relative link")
    for bad in ["https://example.org", "file:///x", "//host/name", "data:text/html,x", ".env", "%2e%2e/x", "x%5Cy"] {
        try check(ReadingLink(bad, from: "a.md") == nil, "bad relative link \(bad)")
    }
    let patch = ReadingPatch.lines("--- a/x\n+++ b/x\n@@ -8,2 +12,2 @@\n same\n-deleted\n+added\n\\ No newline at end of file")
    try check(patch[0].kind == .header && patch[3].old == 8 && patch[3].new == 12 &&
              patch[4].old == 9 && patch[4].new == nil && patch[5].old == nil && patch[5].new == 13,
              "hunk numbering")
    let multi = ReadingPatch.lines("@@ -1 +1 @@\n--- old text\n+++ new text\n--- a/next\n+++ b/next")
    try check(multi[1].kind == .deletion && multi[2].kind == .addition && multi[3].kind == .header,
              "multiple file headers versus lines that start with dashes")
    let input = """
        [{"id":"1","role":"activity","content":"Bash","activityDurationMs":300,"createdAt":"2026-01-01T01:01:00Z"},
         {"id":"2","role":"activity","content":"Read","activityStatus":"failed","activityDurationMs":500,"createdAt":"2026-01-01T01:01:01Z"},
         {"id":"3","role":"notice","content":"Pause","createdAt":""},
         {"id":"tool:a","role":"activity","activityKind":"agent","content":"Agent","createdAt":""},
         {"id":"tool:b","role":"activity","activityGroupId":"tool:a","content":"Inspect","activityStatus":"running","createdAt":""},
         {"id":"6","role":"activity","content":"Check","createdAt":""}]
        """
    let items = try JSONDecoder().decode([Message].self, from: Data(input.utf8))
    let rows = ReadingRow.group(items)
    try check(rows.map(\.id) == ["1", "3", "tool:a", "6"] && rows[0].calls.count == 2 &&
              rows[0].failed == 1 && rows[0].duration == 1.5, "fold runs only between messages")
    try check(rows[2].parent?.id == "tool:a" && rows[2].running?.id == "tool:b" &&
              rows[3].message?.id == "6", "nested activity and standalone call")
}

@MainActor
func readingChecks(_ endpoint: Origin, _ mode: String) async throws {
    if mode == "document" { try documentChecks(); return }
    let space = Workspace(sample: false)
    await space.connect(endpoint)
    defer { space.disconnect() }
    let owner = try space.selection.unwrap()
    let scope = try ReadingScope(space, owner, knowledge: true).unwrap()
    switch mode {
    case "resourceDenied":
        space.edit("Preserve me", for: owner)
        for knowledge in [false, true] {
            try check(await space.file(owner, path: "outside.md", knowledge: knowledge) == nil, "refused file opened")
            try check(space.ready && space.selection == owner && space.draft(owner) == "Preserve me",
                      "file refusal invalidated the connection or draft")
        }
        try check(try await scope.read(space, path: "a & b.md").unwrap().content == "hello", "subsequent read failed")
    case "roots":
        let roots = try await space.knowledgeRoots(owner).unwrap()
        try check(roots.map(\.id) == ["r"], "reject saved root on an obsolete pairing")
        let folder = try await space.knowledgeFolders(owner, root: roots[0], path: ".").unwrap()
        try check(folder.entries.first?.path == "my notes", "browse before link")
        let root = try await space.addKnowledgeRoot(owner, path: "/workspace/notes").unwrap()
        try check(root.path == "/canonical/notes", "catalog path must use owner spelling")
        let linked = await space.setKnowledge(owner, revision: 1, choice: .saved(root, "my notes"))
        try check(linked && space.knowledge?.rootPath == "my notes", "checked root acknowledgement")
        try check(!scope.current(space), "old file reader survived a binding change")
        try check(!(await space.setKnowledge(owner, revision: 1, choice: .unlink)), "stale revision sent")
        try check(await space.setKnowledge(owner, revision: 2, choice: .unlink), "explicit null unlink")
        try check(await space.setKnowledge(owner, revision: 3, choice: .folder("notes/new", create: true)), "relative path")
    case "read":
        let folder = try await scope.list(space, path: ".").unwrap()
        try check(folder.entries.first?.path == "a & b.md", "Knowledge scope")
        let file = try await scope.read(space, path: "a & b.md").unwrap()
        try check(file.content == "hello", "encoded nested Knowledge read")
        let workspace = try ReadingScope(space, owner, knowledge: false).unwrap()
        let search = try await workspace.list(space, path: "src", query: "a + b").unwrap()
        try check(search.entries.first?.line == 7 && search.truncated == true, "workspace search metadata")
        try check(await workspace.read(space, path: "../x") == nil, "traversal")
        try check(await space.addKnowledgeRoot(owner, path: "relative") == nil, "relative catalog root")
        try check(!(await space.setKnowledge(owner, revision: 1, choice: .folder("../x", create: true))), "bad path")
    case "switch":
        let result = Task { await scope.read(space, path: "a & b.md") }
        try await Task.sleep(for: .milliseconds(60))
        space.select(Key(computer: "forge", session: "s-2"))
        try check(await result.value == nil, "late Knowledge read changed selection")
    case "scope":
        let workspace = try ReadingScope(space, owner, knowledge: false).unwrap()
        try check(await workspace.list(space, path: "src", query: "a + b") == nil, "out-of-folder workspace result")
    case "wrong", "conflict":
        let saved = await space.setKnowledge(owner, revision: 1, choice: .unlink)
        try check(!saved && space.knowledge?.rootId == "r", "bad binding accepted")
        if mode == "wrong" { try check(space.actionUncertain, "malformed write cannot be retried automatically") }
    default: throw Failure(description: mode)
    }
}
