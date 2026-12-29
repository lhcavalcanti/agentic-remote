import AgenticKit
import Foundation

private let briefing = "## Trail briefing\n\nBring **water** and a [map](https://example.org/map).\n\nKeep the map offline.\n\n" +
    "- Pack a rain shell.\n- Check the bridge.\n\n| Route | Distance |\n| --- | --- |\n| Cedar | 3.5 km |\n\n" +
    "```sh\ntrail check\ntrail save\n```"
private let diff = "---\n\n```diff\n@@ -1 +1 @@\n-old\n+new\n" + (0..<100).map { "+extra \($0)\n" }.joined() + "```"

private func turn(_ id: String, _ role: String, _ content: String, _ extra: [String: Any] = [:]) -> [String: Any] {
    ["id": id, "role": role, "content": content, "createdAt": "2026-09-04T16:20:00.000Z"].merging(extra) { $1 }
}

private func messages(_ turns: [[String: Any]]) throws -> [Message] {
    try JSONDecoder().decode([Message].self, from: JSONSerialization.data(withJSONObject: turns))
}

private func base(_ changes: [String: [String: Any]] = [:]) throws -> [[String: Any]] {
    [turn("m0", "user", "Check the Cedar Loop route before departure."),
     turn("m1", "assistant", briefing),
     turn("tool:route", "activity", "Read · Route notes",
          ["activityKind": "tool", "activityStatus": "completed", "activityResult": "Bridge checked.\nNo closures."]),
     turn("m3", "assistant", "The northern trail is open. Watch for ice.")].map { $0.merging(changes[$0["id"] as! String] ?? [:]) { $1 } }
}

private func live(_ turns: [[String: Any]], _ presentation: [TranscriptSlot: TranscriptPresentation] = [:]) throws -> TranscriptLive {
    TranscriptLive(try messages(turns), name: "Copilot", stamp: { _ in "4:20 PM" }, presentation: presentation)
}

private func key(_ message: String, _ block: Int = 0, _ path: [Int] = [0], call: TranscriptCall = .primary) -> TranscriptKey {
    TranscriptKey(block: TranscriptBlockID(message: message, block: block), call: call, path: path)
}

private func select(_ live: TranscriptLive, _ from: (TranscriptKey, Int, String), _ to: (TranscriptKey, Int, String)) throws -> TranscriptExcerpt {
    var excerpt = try TranscriptExcerpt(at: from.0, offset: from.1, text: from.2, in: live).unwrap()
    try check(excerpt.extend(to: to.0, offset: to.1, text: to.2, in: live), "extend to \(to.0)")
    return excerpt
}

private func same(_ actual: String, _ expected: String, _ label: String) throws {
    try check(actual == expected, "\(label): \(actual.debugDescription)")
}

func transcriptSelectionChecks() throws {
    let rows = try live(base())
    let bring = (key("m1", 1), 2, "Bring water and a map.")
    let code = (key("m1", 6), 19, "trail check\ntrail save\n")
    let excerpt = "ing water and a map.\n\nKeep the map offline.\n\nPack a rain shell.\nCheck the bridge.\n" +
        "Route\tDistance\nCedar\t3.5 km\ntrail check\ntrail s"
    let forward = try select(rows, bring, code)
    try same(forward.text, excerpt, "cross-block copy matches web v2")
    try same(try select(rows, code, bring).text, excerpt, "reverse drag copies the same text")
    weak var released: TranscriptLive?
    let held = try { () throws -> TranscriptExcerpt in
        let revision = try live(base())
        released = revision
        return try select(revision, bring, code)
    }()
    try check(released == nil && held.text == excerpt, "a frozen row lets go of its transcript once its fields are read")

    try check(TranscriptExcerpt(at: key("m1", 1), offset: 0, text: "Bring water", in: rows) == nil,
              "a stale or preview view cannot start a selection")
    try check(forward.range(for: key("m1", 2), text: "Keep the map offline.") == NSRange(location: 0, length: 21) &&
              forward.range(for: key("m1", 1), text: "Bring water and a map.") == NSRange(location: 2, length: 20) &&
              forward.range(for: key("m1", 6), text: "trail check\ntrail save\n") == NSRange(location: 0, length: 19) &&
              forward.range(for: key("m1", 0), text: "Trail briefing") == nil &&
              forward.range(for: key("m1", 2), text: "Keep the map.") == nil,
              "highlight only fields whose text equals the snapshot")

    var survivor = forward
    try check(survivor.survive(try live(base(["m1": ["deliveryState": "sent"], "tool:route": ["activityStatus": "running"]]))),
              "a same-value revision keeps the selection")
    try check(survivor.survive(try live([turn("older", "user", "Earlier")] + base(["m3": ["content": "Changed."]]) +
                                        [turn("m4", "user", "New turn")])),
              "changes outside the snapshot keep the selection")
    try same(survivor.text, excerpt, "survivor copies the snapshot")
    for (label, turns) in [("changed selected text", try base(["m1": ["content": briefing.replacingOccurrences(of: "offline", with: "local")]])),
                           ("changed unselected block in a selected row", try base(["m1": ["content": briefing + "\n\nMore."]])),
                           ("removed row", try base().filter { $0["id"] as? String != "m1" })] {
        var copy = forward
        try check(!copy.survive(try live(turns)), "\(label) clears the selection")
    }

    let turns = try select(rows, (key("m0"), 6, "Check the Cedar Loop route before departure."),
                           (key("m3"), 33, "The northern trail is open. Watch for ice."))
    try same(turns.text, "the Cedar Loop route before departure.\n\nCopilot\n4:20 PM\nTrail briefing\nBring water and a map." +
             "\n\nKeep the map offline.\n\nPack a rain shell.\nCheck the bridge.\nRoute\tDistance\nCedar\t3.5 km\ntrail check\ntrail save" +
             "\n\nRead · Route notes\n\nCopilot\n4:20 PM\n\nThe northern trail is open. Watch", "selection across prompts, tools and replies")
    for (label, row, index) in [("inserted row", turn("m2", "user", "Between"), 2),
                                ("regrouped tool", turn("tool:other", "activity", "Read · Other", ["activityKind": "tool"]), 3)] {
        var copy = turns
        var changed = try base()
        changed.insert(row, at: index)
        try check(!copy.survive(try live(changed)), "\(label) inside the snapshot clears the selection")
    }
    let open: [TranscriptSlot: TranscriptPresentation] = [TranscriptSlot(block: .init(message: "tool:route", block: 0), call: .primary):
                                                           TranscriptPresentation(expanded: true)]
    var collapsed = turns
    try check(!collapsed.survive(try live(base(), open)), "expanding a selected tool clears the selection")
    var outside = forward
    try check(outside.survive(try live(base(), open)), "expanding a tool outside the snapshot keeps the selection")
    let output = try select(try live(base(), open), (key("tool:route"), 0, "Read · Route notes"),
                            (key("tool:route", 0, [1]), 29, "Bridge checked.\nNo closures."))
    try same(output.text, "Read · Route notes\nBridge checked.\nNo closures.", "expanded tool output")
    let details = TranscriptPresentation(expanded: true, details: .init(arguments: "{\"path\":\"notes\"}", result: "Full output."))
    let loaded = try live(base(), [TranscriptSlot(block: .init(message: "tool:route", block: 0), call: .primary): details])
    try same(try select(loaded, (key("tool:route"), 0, "Read · Route notes"), (key("tool:route", 0, [3]), 12, "Full output.")).text,
             "Read · Route notes\n{\"path\":\"notes\"}\nFull output.", "loaded tool details replace the summary result")

    let history = try live([turn("old", "user", "First line\n" + String(repeating: "earlier\n", count: 340)),
                            turn("control", "user", "Generated context", ["appGenerated": true]),
                            turn("diff", "assistant", diff)] + base())
    try check(TranscriptExcerpt(at: key("control"), offset: 0, text: "Generated context", in: history) == nil &&
              TranscriptExcerpt(at: key("control", 0, [-2]), offset: 0, text: "You", in: history) == nil,
              "app-generated rows are not selectable")
    let preview = "First line\n" + Array(repeating: "earlier", count: 11).joined(separator: "\n") + "…"
    let prompt = try select(history, (key("old"), 0, preview), (key("diff", 1, [0, 102]), 9, "+extra 99"))
    try check(prompt.text.hasPrefix(preview + "\n\nCopilot\n") && !prompt.text.contains("Generated context") &&
              prompt.text.hasSuffix("earlier…\n\nCopilot\n4:20 PM\n@@ -1 +1 @@\n-old\n+new\n" +
                                    (0..<100).map { "+extra \($0)" }.joined(separator: "\n")),
              "a Shift-click across an unmounted diff copies every line: \(prompt.text.suffix(80).debugDescription)")
    let wide = try live([turn("wide", "user", String(repeating: "a", count: 2_500))])
    try check(TranscriptExcerpt(at: key("wide"), offset: 0, text: String(repeating: "a", count: 1_199) + "…", in: wide) != nil,
              "a collapsed prompt freezes the preview it shows, at most 1,200 characters with the ellipsis")
    try check(TranscriptRowSource.label(String(repeating: "x", count: 100), lines: 1).count == 100 &&
              TranscriptRowSource.label(String(repeating: "x", count: 100) + "\nmore", lines: 1).count == 100 &&
              TranscriptRowSource.label(String(repeating: "x", count: 101), lines: 1).count == 100,
              "a label line is at most 100 characters, ellipsis included")

    let reads = [turn("tool:a", "activity", "Read · A", ["activityKind": "tool"]),
                turn("tool:b", "activity", "Read · B", ["activityKind": "tool"])]
    var folded = try select(try live(reads), (key("tool:a", call: .summary), 0, "Read 2 files"),
                           (key("tool:a", call: .summary), 4, "Read 2 files"))
    try check(folded.survive(try live(reads.map { $0.merging(["deliveryState": "sent"]) { $1 } })),
              "a same-value revision keeps a collapsed fold selected")
    try check(!folded.survive(try live([reads[0], turn("tool:c", "activity", "Read · C", ["activityKind": "tool"])])),
              "replacing a collapsed fold's calls under the same label clears the selection")
    let pair = { (a: String, b: String) in
        [turn("tool:a", "activity", "Read · X", ["activityKind": "tool", "activityStatus": a]),
         turn("tool:b", "activity", "Read · X", ["activityKind": "tool", "activityStatus": b])]
    }
    let runningLine = key("tool:a", 0, [1], call: .summary)
    var moving = try select(try live(pair("completed", "running")), (runningLine, 0, "Read · X"), (runningLine, 4, "Read · X"))
    var failing = moving
    try check(moving.survive(try live(pair("running", "completed"))),
              "the running mark moving between calls with the same label keeps the selection")
    try check(!failing.survive(try live(pair("failed", "running"))), "a selected fold turning red clears the selection")

    // What a row shows beside its text is part of the frozen row too.
    let routeLabel = (key("tool:route"), 0, "Read · Route notes")
    for (label, row, change, from) in [
        ("a selected tool's status badge", "tool:route", ["activityStatus": "running"] as [String: Any], routeLabel),
        ("a selected tool's duration", "tool:route", ["activityDurationMs": 1500], routeLabel),
        ("a selected prompt's delivery state", "m0", ["deliveryState": "sent"], (key("m0"), 0, "Check the Cedar Loop route before departure.")),
        ("a selected reply's streaming mark", "m3", ["streaming": true], (key("m3"), 0, "The northern trail is open. Watch for ice.")),
    ] {
        var badge = try select(rows, from, (from.0, 4, from.2))
        try check(!badge.survive(try live(base([row: change]))), "\(label) changing clears the selection")
    }

    // Rule 5: a reply still showing its parsing preview is skipped, in Copy too.
    let previewing = try live(base(), [TranscriptSlot(block: .init(message: "m1", block: 0), call: .primary): TranscriptPresentation(parsing: true)])
    try check(TranscriptExcerpt(at: key("m1", 1), offset: 0, text: "Bring water and a map.", in: previewing) == nil,
              "a parsing preview can't start a selection")
    try same(try select(previewing, (key("m0"), 6, "Check the Cedar Loop route before departure."), (routeLabel.0, 4, routeLabel.2)).text,
             "the Cedar Loop route before departure.\n\nCopilot\n4:20 PM\n\nRead", "a drag across a parsing reply skips its preview")
    try check(try TranscriptExcerpt.all(in: previewing).unwrap().parsing == ["m1"], "Select All records the parsing reply it skipped")
    // A reply shows more than its fields (its styling, its preview while parsing), so it compares by its source.
    let parsingSlot = [TranscriptSlot(block: .init(message: "m1", block: 0), call: .primary): TranscriptPresentation(parsing: true)]
    for (label, content, parsing) in [("an edited parsing preview", "## Trail briefing\n\nBring snacks.", true),
                                      ("a parsing preview replaced by a divider", "---", true),
                                      ("a restyled reply", briefing.replacingOccurrences(of: "**water**", with: "*water*"), false)] {
        var across = try select(parsing ? previewing : rows, (key("m0"), 6, "Check the Cedar Loop route before departure."),
                                (routeLabel.0, 4, routeLabel.2))
        let after = try live(base(["m1": ["content": content]]), parsing ? parsingSlot : [:])
        try check(!across.survive(after), "\(label) inside the snapshot clears the selection")
    }
    // A reply first mounted after the selection shows its preview: a preview of text the snapshot already
    // holds isn't a change, so the frozen row stays as it is and is copied whole.
    var mounted = try TranscriptExcerpt.all(in: rows).unwrap()
    var dragged = try select(rows, (key("m0"), 6, "Check the Cedar Loop route before departure."), (routeLabel.0, 4, routeLabel.2))
    let (all, across) = (mounted.text, dragged.text)
    try check(mounted.survive(previewing) && dragged.survive(previewing) && mounted.text == all && dragged.text == across &&
              mounted.parsing.isEmpty, "a preview of selected text keeps the selection")
    try check(mounted.survive(rows) && dragged.survive(rows) && mounted.text == all &&
              dragged.range(for: key("m1", 1), text: "Bring water and a map.") == NSRange(location: 0, length: 22),
              "the parsed reply keeps the selection and highlights again")
    // Extending the drag after that reply mounts in its preview keeps the frozen reply too.
    var growing = try select(rows, (key("m0"), 6, "Check the Cedar Loop route before departure."), (routeLabel.0, 4, routeLabel.2))
    try check(growing.survive(previewing) && growing.extend(to: key("m3"), offset: 3, text: "The northern trail is open. Watch for ice.", in: previewing) &&
              growing.text.contains("Bring water and a map.") && growing.survive(rows) && growing.text.contains("Bring water and a map."),
              "extending past a reply that started its preview keeps its frozen text")
    for (label, after) in [("an edited reply", try live(base(["m1": ["content": "## Trail briefing\n\nBring snacks."]]), parsingSlot)),
                           ("a streaming mark", try live(base(["m1": ["streaming": true]]), parsingSlot))] {
        var selected = try TranscriptExcerpt.all(in: rows).unwrap()
        try check(!selected.survive(after), "\(label) under a new preview still clears the selection")
    }
    let edited = try live(base(["m1": ["content": "---"]]), parsingSlot)
    var byline = try select(previewing, (key("m1", 0, [-2]), 0, "Copilot"), (key("m1", 0, [-1]), 4, "4:20 PM"))
    var previewAll = try TranscriptExcerpt.all(in: previewing).unwrap()
    try check(!byline.survive(edited) && !previewAll.survive(edited),
              "an edit to a parsing reply clears a selection of its byline and Select All")
    // A divider-only reply has no fields either way, but its preview turning into a divider changes what's shown.
    var divider = try select(try live(base(["m1": ["content": "---"]]), parsingSlot),
                             (key("m0"), 6, "Check the Cedar Loop route before departure."), (routeLabel.0, 4, routeLabel.2))
    try check(!divider.survive(try live(base(["m1": ["content": "---"]]))),
              "a parsing reply's preview turning into its divider clears the selection")
    // A reply that became a document card shows the card, not the preview its stale parsing flag names.
    let card = try live(base(["m1": ["content": "<html>\n<p>Route</p>\n</html>"]]), parsingSlot)
    try check(try TranscriptExcerpt.all(in: card).unwrap().parsing.isEmpty, "Select All keeps a reply that became a document card")
    // A long collapsed HTML prompt shows its text preview, not a card: a hidden line isn't shown.
    let page = { (hidden: String) in "<html>\n" + (1...40).map { $0 == 30 ? hidden : "<p>line \($0)</p>" }.joined(separator: "\n") + "\n</html>" }
    let htmlRows = try live([turn("page", "user", page("<p>line 30</p>"))])
    let htmlPreview = TranscriptRowSource.prompt(page("<p>line 30</p>"))
    var html = try select(htmlRows, (key("page"), 0, htmlPreview), (key("page"), 6, htmlPreview))
    try check(html.survive(try live([turn("page", "user", page("<p>edited</p>"))])),
              "editing a hidden line of a collapsed HTML prompt keeps the selection")

    // Canonically equal text with other code units has other offsets: it isn't the frozen text.
    let composed = try live([turn("cafe", "user", "Caf\u{E9} open")])
    try check(TranscriptExcerpt(at: key("cafe"), offset: 0, text: "Cafe\u{301} open", in: composed) == nil,
              "a view whose text differs in code units can't start a selection")
    var cafe = try select(composed, (key("cafe"), 0, "Caf\u{E9} open"), (key("cafe"), 4, "Caf\u{E9} open"))
    try check(cafe.range(for: key("cafe"), text: "Cafe\u{301} open") == nil, "highlight compares code units")
    try check(!cafe.survive(try live([turn("cafe", "user", "Cafe\u{301} open")])), "a code-unit change in a selected row clears it")
    let named = { (name: String) in try messages([turn("cafe", "user", "Caf\u{E9} open",
                                                       ["attachments": [["id": "f", "name": name, "mimeType": "text/plain", "size": 1]]])]) }
    var attached = try select(TranscriptLive(try named("caf\u{E9}.txt"), name: "Copilot", stamp: { _ in nil }, presentation: [:]),
                              (key("cafe"), 0, "Caf\u{E9} open"), (key("cafe"), 4, "Caf\u{E9} open"))
    try check(!attached.survive(TranscriptLive(try named("cafe\u{301}.txt"), name: "Copilot", stamp: { _ in nil }, presentation: [:])),
              "an attachment name compares by code units")
    let decomposed = try messages([turn("cafe", "user", "Cafe\u{301} open")])[0]
    try check(!TranscriptLive.same(try messages([turn("cafe", "user", "Caf\u{E9} open")])[0], decomposed),
              "a code-unit revision isn't the same message")
    try check([ExactText("Caf\u{E9}"): 1][ExactText("Cafe\u{301}")] == nil, "a text-keyed cache tells code units apart")
    let crlf = try live([turn("crlf", "user", String(repeating: "line\r\n", count: 40))])
    try check(TranscriptExcerpt(at: key("crlf"), offset: 0, text: String(repeating: "line\r\n", count: 11) + "line…", in: crlf) != nil,
              "a collapsed CRLF prompt freezes 12 lines")
    let command = "Bash · " + String(repeating: "x", count: 300)
    let labels = try live([turn("tool:long", "activity", command, ["activityKind": "tool"]), turn("u", "user", "Next"),
                           turn("tool:r1", "activity", "Read · A", ["activityKind": "tool"]),
                           turn("tool:r2", "activity", command, ["activityKind": "tool", "activityStatus": "running"])])
    try check(TranscriptExcerpt(at: key("tool:long"), offset: 0, text: String(command.prefix(99)) + "…", in: labels) != nil &&
              TranscriptExcerpt(at: key("tool:r1", 0, [1], call: .summary), offset: 0, text: String(command.prefix(99)) + "…",
                                in: labels) != nil,
              "a tool label freezes the preview it shows, not a tail hidden by the window edge")
    let twoLines = "Bash · " + String(repeating: "x", count: 150) + "\nsecond line"
    try check(TranscriptExcerpt(at: key("tool:two"), offset: 0, text: String(twoLines.prefix(99)) + "…\nsecond line",
                                in: try live([turn("tool:two", "activity", twoLines, ["activityKind": "tool"])])) != nil,
              "a long first label line doesn't push the second line out")
    let toolSlot = TranscriptSlot(block: .init(message: "tool:route", block: 0), call: .primary)
    let label = (key("tool:route"), 0, "Read · Route notes")
    let bare = try base(["tool:route": ["activityResult": NSNull()]])
    var disclosed = try select(try live(bare, [toolSlot: TranscriptPresentation(loadable: true)]), label, (label.0, 4, label.2))
    try check(!disclosed.survive(try live(bare, [toolSlot: TranscriptPresentation(expanded: true, loadable: true)])),
              "expanding a selected tool that only reveals Load tool details clears the selection")
    for (change, shown) in [("the tool name heading", TranscriptPresentation.Details(name: "view", result: "Full output.")),
                           ("a truncation note", .init(result: "Full output.", truncated: [3]))] {
        let loading = try live(base(), [toolSlot: TranscriptPresentation(expanded: true, details: .init(result: "Full output."))])
        var opened = try select(loading, label, (key("tool:route", 0, [3]), 4, "Full output."))
        try check(!opened.survive(try live(base(), [toolSlot: TranscriptPresentation(expanded: true, details: shown)])),
                  "\(change) appearing in loaded details clears the selection")
    }

    var everything = try TranscriptExcerpt.all(in: rows).unwrap()
    try check(everything.text.hasPrefix("You\n4:20 PM\nCheck the Cedar") && everything.text.hasSuffix("Watch for ice."),
              "Select All snapshots every row: \(everything.text.debugDescription)")
    try check(everything.range(for: key("m3"), text: "The northern trail is open. Watch for ice.") == NSRange(location: 0, length: 42),
              "Select All highlights a whole frozen field")
    try check(everything.survive(try live(base() + [turn("m4", "user", "New turn")])), "Select All ignores a new row after it")
    try check(!everything.survive(try live(base(["m3": ["content": "Changed."]]))), "Select All clears when a selected reply changes")
    var parsed = 0
    let replies = TranscriptLive(try messages((0..<50).map { turn("r\($0)", "assistant", "Reply \($0).") }), name: "Copilot",
                                 stamp: { _ in nil }, presentation: [:]) { parsed += 1; return ReadingDocument(markdown: $0, mode: .conversation) }
    let whole = try TranscriptExcerpt.all(in: replies).unwrap()
    try check(parsed <= 2, "Select All parses only its first and last replies, not all \(parsed)")
    try check(whole.range(for: key("r25"), text: "Reply 25.") == NSRange(location: 0, length: 9) && parsed <= 3,
              "highlighting a mounted reply parses only that reply: \(parsed)")
    var reparsed = 0
    let handed = TranscriptLive(try messages([turn("r1", "assistant", "Reply 1."), turn("r2", "assistant", "Reply 2.")]),
                                name: "Copilot", stamp: { _ in nil }, presentation: [:],
                                documents: ["r1": ("Reply 1.", ReadingDocument(markdown: "Reply 1.", mode: .conversation)),
                                            "r2": ("Reply 2 before.", ReadingDocument(markdown: "Reply 2 before.", mode: .conversation))]) {
        reparsed += 1
        return ReadingDocument(markdown: $0, mode: .conversation)
    }
    let both = try TranscriptExcerpt.all(in: handed).unwrap()
    try check(reparsed == 1 && both.text.contains("Reply 1.") && both.text.hasSuffix("Reply 2."),
              "a reply the transcript already parsed isn't parsed again; a document of older text is: \(reparsed)")

    let caret = try TranscriptExcerpt(at: bring.0, offset: 2, text: bring.2, in: rows).unwrap()
    try check(!TranscriptExcerpt.copyable(nil, all: nil) && !TranscriptExcerpt.copyable(caret, all: nil) &&
              TranscriptExcerpt.copyable(forward, all: nil) && TranscriptExcerpt.copyable(caret, all: try messages(base())) &&
              !TranscriptExcerpt.copyable(forward, all: []),
              "Copy is enabled only with something to copy, so Command-C beeps instead of keeping the old clipboard")

    let bridged = NSString(string: briefing).substring(from: 0)
    try check(exact(briefing, String(briefing)) && exact(briefing, bridged) && exact(bridged, briefing) &&
              !exact(briefing, briefing.replacingOccurrences(of: "water", with: "juice")) && !exact(briefing, briefing + "x") &&
              !exact("café", "cafe\u{301}") && !exact("ab", "ac") && exact("", "") && !exact("", nil) && exact(nil, nil),
              "exact() compares code units, whatever storage holds the text")

    let pane = CGRect(x: 0, y: 0, width: 400, height: 300)
    try check(TranscriptAutoscroll.step(CGPoint(x: 200, y: 150), in: pane) == .zero, "a drag mid-pane doesn't scroll")
    try check(TranscriptAutoscroll.step(CGPoint(x: 200, y: 292), in: pane) == CGPoint(x: 0, y: 8) &&
              TranscriptAutoscroll.step(CGPoint(x: 200, y: 5), in: pane) == CGPoint(x: 0, y: -11),
              "a drag at the visible edge scrolls before the pointer leaves the pane")
    try check(TranscriptAutoscroll.step(CGPoint(x: 450, y: 400), in: pane) == CGPoint(x: 32, y: 32) &&
              TranscriptAutoscroll.step(CGPoint(x: 10, y: 30), in: CGRect(x: 0, y: 0, width: 40, height: 40)) == CGPoint(x: 0, y: 0),
              "autoscroll steps at most 32 points, with a band at most a quarter of a small viewport")

    let fold = try live([turn("tool:a", "activity", "Read · A", ["activityKind": "tool"]),
                         turn("tool:b", "activity", "Read · B", ["activityKind": "tool", "activityStatus": "running"])],
                        [TranscriptSlot(block: .init(message: "tool:a", block: 0), call: .summary): TranscriptPresentation(expanded: true)])
    try same(try select(fold, (key("tool:a", call: .summary), 0, "Read 2 files"),
                        (key("tool:a", call: .member("tool:b")), 8, "Read · B")).text,
             "Read 2 files\nRead · B\n\nRead · A\n\nRead · B", "an expanded fold copies its summary and calls")
}
