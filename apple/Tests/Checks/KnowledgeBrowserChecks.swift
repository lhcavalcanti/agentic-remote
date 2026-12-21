import AgenticKit
import Foundation
import HubWeb

@MainActor
func knowledgeBrowserChecks(_ endpoint: Origin, _ mode: String) async throws {
    let profiles = mode.hasPrefix("park") ? ProfileSession(defaults: nil) : nil
    let space = profiles?.space ?? Workspace(sample: false)
    if mode == "no-sessions" { space.inspector = .knowledge }
    await space.connect(endpoint)
    defer { space.disconnect() }
    if mode == "no-sessions" {
        try check(space.ready && space.data.sessions.isEmpty && space.selection == nil && space.detail == nil,
                  "Fixture must have an online hub and no selected session")
        let browser = KnowledgeBrowser()
        let profile = UUID()
        await browser.activate(space: space, profile: profile, defaults: nil, visible: true)
        try check(browser.rootName == "Library" && browser.rows.contains { $0.item?.path == "docs2" },
                  "Saved Knowledge root cannot be browsed with zero sessions")
        await browser.toggle("docs2")
        try check(browser.rows.contains { $0.item?.path == "docs2/note.md" },
                  "Saved Knowledge subfolder cannot be expanded without a session")
        await browser.open("docs2/note.md")
        try check(browser.file?.content == "preview-private-1" && space.selection == nil,
                  "Saved Knowledge file cannot be opened independently of sessions")
        let before = try browser.scope.unwrap()
        let priorCatalog = try browser.catalog.unwrap()
        let root = try browser.roots.first.unwrap()
        space.disconnect()
        await space.connect(endpoint)
        try check(!before.current(space), "Old reader accepted a new workspace epoch")
        await browser.activate(space: space, profile: profile, defaults: nil, visible: true)
        let after = try browser.scope.unwrap()
        await browser.choose(root, in: priorCatalog)
        try check(!before.canDisplay(space) && after.current(space) && after == browser.scope &&
                  browser.file?.content == "preview-private-2", "Reconnecting revived a stale catalog interaction")
        return
    }

    if let profiles {
        let pairingChanged = mode == "parkPairing"
        let first = profiles.active.id
        let second = profiles.items[1].id
        let a = space
        let original = try a.selection.unwrap()
        if mode == "parkCatalog" { a.returnToList() }
        let browser = KnowledgeBrowser()
        func activate(_ visible: Bool = true) async {
            await browser.activate(space: profiles.space, profile: profiles.active.id, defaults: nil, visible: visible)
        }
        let signals = URLSession(configuration: .ephemeral)
        defer { signals.invalidateAndCancel() }
        func signal(_ name: String) async throws {
            let (_, response) = try await signals.data(from: endpoint.url.appending(path: "fixture/" + name))
            try check((response as? HTTPURLResponse)?.statusCode == 200, "missing \(name) barrier")
        }
        await activate()
        await browser.open("ref10.md", anchor: "previous")
        let late = Task { await browser.open("slow.md", anchor: "requested") }
        try await signal("waiting")
        if mode == "parkRefused" {
            try check(!(await a.markUnread(original)) && a.actionError != nil && a.selection == original &&
                      browser.scope?.current(a) == true && browser.loading, "Read Later did not fail in the same scope")
        }
        try profiles.apply(.pick(second), from: profiles.ticket)
        browser.reset()
        let b = profiles.space
        await b.connect(endpoint)
        defer { b.disconnect() }
        if mode == "parkCatalog" { b.returnToList() }
        await activate()
        try check(b.selection?.key == a.selection?.key && browser.file == nil && browser.selectedPath == nil,
                  "parked document crossed identical session IDs")
        await browser.open("ref2.md")
        if pairingChanged {
            try await signal("replace")
            await a.refresh()
            a.select(try original.key.unwrap())
            await a.loadSelection()
            try check(a.selection != original, "pairing did not change")
        }
        if mode == "parkReselected" {
            a.select(Key(computer: "forge", session: "s-2"))
            try check(a.selection != original, "selection did not change while parked")
            a.select(try original.key.unwrap())
            await a.loadSelection()
            try check(a.selection == original, "original target was not restored")
        }
        let retired = mode == "parkRefused" || mode == "parkReselected"
        if !retired {
            try await signal("release")
            await late.value
        }
        try check(browser.file?.path == "ref2.md", "retired response replaced profile B's file")
        try profiles.apply(.pick(first), from: profiles.ticket)
        browser.reset()
        await activate(false)
        try check(browser.file == nil, "old bytes surfaced before revalidation")
        await activate()
        if retired {
            try await signal("release")
            await late.value
            try check(browser.file?.path == "ref10.md" && browser.selectedPath == "ref10.md" &&
                      browser.anchor == "previous" && browser.file?.content != "obsolete response" && !browser.loading,
                      "a retired Knowledge open replaced the valid bookmark")
        } else if pairingChanged {
            try check(browser.file == nil && browser.selectedPath == nil, "old path retargeted a new pairing")
        } else {
            try check(browser.file?.content == "fresh requested file" && browser.selectedPath == "slow.md" &&
                      browser.anchor == "requested", "return restored the old file rather than the requested path")
            await browser.back()
            try check(browser.file?.path == "ref10.md" && browser.anchor == "previous", "lost previous bookmark")
        }
        return
    }
    let owner = try space.selection.unwrap()
    if mode == "invalid" {
        let scope = try ReadingScope(space, owner, knowledge: true).unwrap()
        let listing = try await scope.list(space, path: "docs2").unwrap()
        try check(listing.entries.isEmpty, "recursive listing accepted its own ancestor")
        return
    }
    let profile = UUID()
    let memory = KnowledgeBookmarks()
    let browser = KnowledgeBrowser(bookmarks: memory)
    func activate(_ visible: Bool = true) async {
        await browser.activate(space: space, profile: profile, defaults: nil, visible: visible)
    }
    await activate(false)
    if mode == "legacy" {
        await browser.activate(space: space, profile: profile, defaults: nil, visible: true, preferWorkspace: true)
        await browser.open("ref2.md")
        try check(browser.file?.path == "ref2.md" && browser.scope?.knowledge == false, "no workspace without Knowledge API")
        return
    }
    if mode == "unavailable" {
        try check(browser.scope == nil && browser.rootName == "Library" && browser.issue != nil,
                  "unavailable root silently fell back to workspace")
        await browser.choose(knowledge: false)
        try check(browser.scope?.knowledge == false, "explicit workspace choice blocked")
        return
    }
    let scope = try ReadingScope(space, owner, knowledge: true).unwrap()
    try check(browser.scope == scope && browser.rootPath == "/library/docs", "authoritative root not selected")
    switch mode {
    case "catalog":
        await browser.open("ref10.md")
        space.returnToList()
        await activate()
        let catalog = try browser.catalog.unwrap()
        let standalone = try browser.scope.unwrap()
        try check(!space.data.sessions.isEmpty && space.selection == nil && browser.file == nil &&
                  browser.rootPath == "/library" && browser.roots.map(\.id) == ["r", "saved"],
                  "Unselected browser inherited a session position or offered an invalid root")
        let root = try browser.roots.first.unwrap()
        let other = try browser.roots.last.unwrap()
        await browser.toggle("docs2")
        await browser.search("note")
        try check(browser.matches?.entries.map(\.path) == ["docs2/note.md"], "Catalog filter missed the open folder")
        await browser.open("docs2/note.md")
        let preview = try browser.file.unwrap()
        try check(space.referenceProblem(preview, in: standalone) != nil &&
                  !space.appendReference(preview, in: standalone, ask: true), "Catalog file targeted a draft")
        let late = Task { await browser.open("slow.md") }
        while !browser.loading { await Task.yield() }
        await browser.choose(other, in: catalog)
        await late.value
        try check(browser.rootPath == "/library/canonical" && browser.file == nil && browser.expanded.isEmpty &&
                  browser.rows.first?.item?.path == "other.md" && !standalone.current(space),
                  "Root switch leaked old rows or a pending file")
        await browser.open("other.md")
        try check(browser.file?.content == "another-private-preview", "File request followed the wrong root")
        await browser.choose(root, in: catalog)
        try check(browser.file?.path == "docs2/note.md" && browser.expanded.contains("docs2") &&
                  !standalone.current(space), "Returning to a root lost position or revived a retired scope")
        let previous = try browser.scope.unwrap()
        await browser.activate(space: space, profile: UUID(), defaults: nil, visible: true)
        await browser.choose(other, in: catalog)
        try check(browser.file == nil && browser.rootPath == "/library" && !previous.canDisplay(space),
                  "Catalog state or a pending root choice crossed profiles")
        await activate()
        let oldPairing = try browser.scope.unwrap()
        await space.refresh()
        await activate()
        await browser.choose(other, in: catalog)
        try check(!oldPairing.canDisplay(space) && browser.scope?.current(space) == true &&
                  browser.file == nil && browser.rootPath == "/library" && space.selection == nil,
                  "A new pairing inherited an old document or root choice")
    case "aliases":
        let root = try await space.knowledgeRoots(owner).unwrap().first.unwrap()
        let picker = await space.knowledgeFolders(owner, root: root, path: ".")
        try check(picker?.entries.map(\.name) == ["docs"], "folder aliases broke the root picker")
        for knowledge in [true, false] {
            if !knowledge { await browser.choose(knowledge: false) }
            let reader = try browser.scope.unwrap()
            let filtered = try await reader.list(space, path: "aliases-only").unwrap()
            try check(filtered.entries.isEmpty, "an alias-only folder exposed a cross-branch target")
            await browser.toggle("docs")
            try check(browser.rows.compactMap(\.item?.name) == ["docs", "sub", "note.md"],
                      "alias hid a sibling, replaced its canonical name or made a tree cycle")
            await browser.open("docs/note.md")
            try check(browser.file?.content != nil && browser.file?.path == "docs/note.md", "canonical read failed")
            for path in ["unsafe", "hidden"] {
                try check(await reader.list(space, path: path) == nil, "unconfined canonical path accepted")
            }
        }
    case "offline":
        await browser.open("ref2.md")
        let before = browser.file?.content
        await space.refresh()
        await activate()
        try check(before != nil && browser.file?.content == before && !browser.rows.isEmpty &&
                  !scope.current(space) && scope.canDisplay(space), "transient owner outage lost cached reader")
        await browser.open("ref2.md", anchor: "intro")
        try check(browser.anchor == "intro" && browser.file?.content == before, "local anchor blocked offline")
        await space.refresh()
        await activate()
        try check(browser.file?.content != before && browser.anchor == "intro" && scope.current(space),
                  "recovery did not revalidate the cached copy")
    case "localAnchor":
        await browser.open("ref2.md")
        await browser.open("ref2.md", anchor: "intro")
        try check(browser.anchor == "intro" && browser.canGoBackLocally, "local anchor did not retain history")
        await browser.back()
        try check(browser.anchor == nil && browser.file?.path == "ref2.md", "anchor back lost document")
    case "partial":
        let root = try await space.knowledgeRoots(owner).unwrap().first.unwrap()
        var created: KnowledgeRoot?
        let saved = await space.useKnowledgeFolder(owner, revision: 1, root: root, path: "canonical",
                                                    saveAsRoot: true) { added, _ in created = added }
        let retry = try created.unwrap()
        try check(!saved && retry.id == "saved", "failed link lost newly created catalog entry")
        try check(await space.useKnowledgeFolder(owner, revision: 1, root: retry, path: ".", saveAsRoot: false),
                  "could not explicitly retry linking existing root")
    case "root":
        let external = try await space.knowledgeDirectories(owner, path: "/outside/home").unwrap()
        try check(external.directories.first?.path == "/outside/home/notes", "restricted to home folder")
        let root = try await space.knowledgeRoots(owner).unwrap().first.unwrap()
        let candidate = try await space.knowledgeFolders(owner, root: root, path: "alias").unwrap()
        try check(candidate.path == "canonical", "picker replaced owner’s canonical folder")
        try check(!(await space.useKnowledgeFolder(owner, revision: 0, root: root, path: candidate.path,
                                                 saveAsRoot: true)), "stale revision added to shared catalog")
        try check(await space.useKnowledgeFolder(owner, revision: 1, root: root, path: candidate.path,
                                                saveAsRoot: true), "explicit save failed to select new root")
        try check(!scope.current(space) && space.knowledge?.rootId == "saved", "old binding remained live")
    case "click":
        await browser.open("ref10.md")
        let item = try browser.rows.first { $0.item?.path == "ref2.md" }.unwrap().item.unwrap()
        browser.select(item)
        await activate()
        while browser.loading { await Task.yield() }
        try check(browser.file?.path == "ref2.md", "opening hidden reader replaced click with restored file")
        await browser.open("ref2.md", anchor: "title")
        browser.offset = 41
        browser.source = true
        browser.select(item)
        while browser.loading { await Task.yield() }
        try check(browser.anchor == "title" && browser.offset == 41 && browser.source,
                  "same-file selection lost handoff position")
    case "tree":
        try check(browser.rows.compactMap(\.item?.path) == ["docs2", "docs10", "ref2.md", "ref10.md"],
                  "directories first, numeric sort")
        await browser.toggle("docs2")
        try check(browser.rows[1].depth == 1 && browser.rows[1].item?.path == "docs2/sub", "in-place expansion")
        let entries = browser.rows
        try check(KnowledgeTreeMove.left.destination(in: entries, from: "docs2/sub") == "docs2" &&
                  KnowledgeTreeMove.right.destination(in: entries, from: "docs2") == "docs2/sub" &&
                  KnowledgeTreeMove.end.destination(in: entries, from: nil) == "ref10.md", "tree traversal")
        await browser.toggle("docs2")
        await browser.toggle("docs2")
        await browser.open("docs2/note.md")
        await browser.refreshFolder("docs2")
        try check(browser.rows.contains { $0.path == "docs2" && $0.retry } &&
                  browser.rows.contains { $0.item?.path == "docs2/note.md" }, "lost retry or cached siblings")
        try check(KnowledgeTreeMove.down.destination(in: browser.rows, from: "docs2") == "docs2/sub",
                  "arrow key focused status row")
        await browser.refreshFolder("docs2")
        try check(!browser.rows.contains(where: \.retry) && browser.file?.path == "docs2/note.md",
                  "refresh erased document or retained stale error")
        await browser.open("missing.md")
        try check(browser.issue != nil && browser.file?.path == "docs2/note.md", "missing link erased document")
    case "restore":
        await activate()
        await browser.open("docs2/sub/book.md", anchor: "intro")
        try check(browser.rows.contains { $0.item?.path == "docs2/sub/book.md" }, "ancestors not revealed")
        browser.offset = 82
        browser.source = true
        browser.treeTop = "docs2/sub"
        await browser.open("ref2.md")
        let old = browser.file?.content
        await activate(false)
        await activate()
        try check(browser.file?.content != old && browser.canGoBack, "reopening failed to re-read in place")
        browser.reset()
        let restored = KnowledgeBrowser(bookmarks: memory)
        await restored.activate(space: space, profile: profile, defaults: nil, visible: true)
        try check(restored.file?.path == "ref2.md" && restored.treeTop == "docs2/sub" &&
                  restored.rows.contains { $0.item?.path == "docs2/sub/book.md" }, "tree not restored")
        await restored.back()
        try check(restored.file?.path == "docs2/sub/book.md" && restored.offset == 82 &&
                  restored.anchor == "intro" && restored.source, "lost reading history")
        await restored.activate(space: space, profile: UUID(), defaults: nil, visible: true)
        try check(restored.file == nil && restored.treeTop == nil && !restored.canGoBack, "foreign profile")
    case "reopen":
        await activate()
        await browser.open("docs2/sub/book.md", anchor: "intro")
        browser.collapse()
        await activate(false)
        await activate()
        try check(browser.rows.contains { $0.item?.path == "docs2/sub/book.md" } && browser.anchor == "intro",
                  "reopening an unchanged document did not reveal its ancestors")
        let previous = browser.file?.content
        await browser.refreshFile()
        try check(browser.file?.content != previous && browser.folder == ".", "refresh changed focused folder")
        space.select(Key(computer: "forge", session: "s-2"))
        await space.loadSelection()
        await activate()
        try check(browser.file == nil && browser.anchor == nil && browser.expanded.isEmpty,
                  "unrelated session inherited reading state")
        space.select(try owner.key.unwrap())
        await space.loadSelection()
        await activate()
        try check(browser.file?.path == "docs2/sub/book.md" && browser.anchor == "intro", "switch lost document")
    case "race":
        await browser.open("ref10.md")
        let slow = Task { await browser.open("slow.md") }
        while !browser.loading { await Task.yield() }
        await activate()
        await browser.open("ref2.md")
        await slow.value
        try check(browser.file?.path == "ref2.md" && !browser.loading && browser.issue == nil, "superseded read won")
        let interrupted = Task { await browser.open("slow.md") }
        while !browser.loading { await Task.yield() }
        await browser.showFolder("docs2")
        await interrupted.value
        try check(browser.file == nil && browser.folder == "docs2" && !browser.loading, "late read reopened file")
    case "replacement", "pairing", "binding":
        await browser.open("ref10.md", anchor: "install")
        browser.offset = 50
        let late = Task { await browser.open("slow.md") }
        while !browser.loading { await Task.yield() }
        await space.refresh()
        if mode == "pairing" { space.select(try owner.key.unwrap()); await space.loadSelection() }
        await activate()
        await late.value
        if mode == "replacement" {
            try check(browser.scope?.owner.key?.session == "s-2" && browser.file?.path == "ref10.md" &&
                      browser.anchor == "install" && browser.offset == 50, "replacement lost position")
        } else {
            try check(browser.scope != nil && browser.scope != scope && !scope.canDisplay(space) && browser.file == nil &&
                      browser.offset == 0 && !browser.loading, "stale binding or generation recovered content")
        }
    case "search":
        await browser.toggle("docs2")
        await browser.search("note")
        try check(browser.matches?.entries.map(\.path) == ["docs2/note.md"], "Knowledge filter out of scope")
        await browser.choose(knowledge: false)
        try check(browser.matches == nil, "matches crossed root boundary")
        await browser.showFolder("docs2")
        await browser.search("a & b")
        try check(browser.matches?.entries.first?.line == 2 && browser.matches?.truncated == true,
                  "workspace match metadata")
        browser.select(try browser.matches.unwrap().entries.first.unwrap())
        while browser.loading { await Task.yield() }
        try check(browser.line == 2 && browser.source && browser.matches == nil, "search result lost its line")
        await browser.choose(knowledge: true)
        try check(browser.file == nil && browser.folder == "docs2", "workspace leaked into linked root")
    default: throw Failure(description: mode)
    }
    browser.reset()
    try check(!memory.records.values.contains {
        String(decoding: $0, as: UTF8.self).contains("-private")
    }, "file content or snippets persisted")
}
