import Foundation
import AgenticKit

@MainActor func workspaceLayoutChecks() async throws {
    let suite = "local.apple.layout.tests.\(UUID())"
    let defaults = try UserDefaults(suiteName: suite).unwrap()
    defer { defaults.removePersistentDomain(forName: suite) }
    let profile = UUID()
    let hub = URL(string: "https://fixture.invalid")!
    let mode = OracleMode()
    mode.activate(profile: profile, address: hub, defaults: defaults, restored: false)
    try check(mode.delegate, "typed Oracle did not default to Delegate")
    mode.choose(delegate: false)
    mode.activate(profile: UUID(), address: hub, defaults: defaults, restored: false)
    try check(mode.delegate, "different profile inherited Ask")
    mode.activate(profile: profile, address: hub, defaults: defaults, restored: false)
    try check(!mode.delegate, "lost explicit Ask preference")
    mode.choose(delegate: true)
    mode.activate(profile: profile, address: hub, defaults: defaults, restored: true)
    try check(!mode.delegate, "restored draft escalated to a delegation")
    mode.finished()
    try check(mode.delegate, "temporary Ask overwrote the typed preference")
    let visits = Workspace()
    let opened = try visits.selection.unwrap()
    let elsewhere = try visits.data.sessions.first { $0.key != opened.key }.unwrap().key
    let visit = visits.visits
    visits.select(elsewhere)
    visits.select(try opened.key.unwrap())
    try check(visits.selection == opened && visits.visits != visit, "reopening a session is a new visit")
    let layout = PanelLayout()
    layout.activate(profile: profile, address: hub, defaults: defaults)
    let base = layout.geometry(1440)
    try check(base.navigation == 52 && base.sidebar == 320 && base.chat == 680 && base.reader == 388,
              "the right inspector must open by default with a 388pt column")
    try check(layout.geometry(961).sidebar == 0 && layout.geometry(961).chat == 521,
              "collapse Sessions before crowding the inspector")
    try check(layout.geometry(752).reader == 340 && layout.geometry(752).chat == 360,
              "minimum docked columns overlap")
    try check(layout.tab == .oracle && layout.presentsInspector(1440) && !layout.presentsInspector(540),
              "new workspace should start on chat with Oracle beside it when space permits")
    layout.select(.knowledge)
    try check(layout.presentsInspector(540) && layout.tab == .knowledge, "compact Knowledge navigation")
    layout.resize(.sidebar, to: 416)
    layout.resize(.reader, to: 660)
    layout.select(.oracle)
    try check(layout.geometry(1600).reader == 660, "inspector width was specific to Knowledge")
    layout.select(.knowledge)
    layout.page = .chat
    try check(!layout.presentsInspector(540) && layout.presentsInspector(1440), "compact Back hid the desktop inspector")
    let saved = defaults.persistentDomain(forName: suite) as NSDictionary?
    for width: CGFloat in [540,600,751,752,780,959,960,961,971,972,1000,1060,1280,1440,1920,2400] {
        let sizes = layout.geometry(width)
        if width < 752 {
            try check(sizes.compact && sizes.navigation == 0 && sizes.reader == width && sizes.chat == width, "narrow surfaces should fill viewport")
        } else {
            try check(!sizes.compact && (width < 972 ? sizes.sidebar == 0 : sizes.sidebar >= 220) && sizes.chat >= 360 &&
                      sizes.reader >= 340 && sizes.reader <= 960 &&
                      sizes.navigation + sizes.reader + sizes.chat + sizes.sidebar == width, "lost desktop column at \(width)")
        }
    }
    try check(defaults.persistentDomain(forName: suite) as NSDictionary? == saved, "passive resize wrote a preference")
    layout.show(.expanded)
    layout.toggle()
    let other = PanelLayout()
    other.activate(profile: profile, address: hub, defaults: defaults)
    try check(other.mode == .hidden && other.last == .expanded, "hiding forgot expanded state")
    other.toggle()
    try check(other.mode == .expanded && other.geometry(1440).chat >= 360, "expanding covered the conversation")
    other.expand()
    try check(other.mode == .docked && other.geometry(1440).reader == 612 &&
              other.geometry(1600).reader == 660, "clamping overwrote saved reader width")
    other.resize(.reader, to: nil)
    try check(other.geometry(1440).reader == 388, "reset did not restore inspector width")
    other.railShown = false
    try check(other.geometry(1440).navigation == 52 && other.geometry(1440).reader == 388,
              "collapsing Sessions lost the navigation rail")
    other.activate(profile: UUID(), address: hub, defaults: defaults)
    try check(other.geometry(1440).sidebar == 320 && other.mode == .docked, "profile leaked")
    PanelLayout.forget(profile: profile, defaults: defaults)
    other.activate(profile: profile, address: hub, defaults: defaults)
    try check(other.geometry(1440).sidebar == 320, "forgotten widths restored")

    let space = Workspace()
    try await sidebarChecks(space)
    let owner = try space.selection.unwrap()
    let scope = try ReadingScope(space, owner, knowledge: true).unwrap()
    let tree = try await scope.list(space, path: ".").unwrap()
    try check(tree.entries.contains { $0.path == "handbook" }, "missing offline tree")
    let file = try await scope.read(space, path: "handbook/agent-workspace.md").unwrap()
    let browser = KnowledgeBrowser()
    await browser.activate(space: space, profile: profile, defaults: nil, visible: true)
    await browser.choose(knowledge: false)
    browser.reset()
    await browser.activate(space: space, profile: profile, defaults: nil, visible: true)
    try check(browser.scope?.knowledge == true && browser.rows.contains { $0.path == "handbook" },
              "an obsolete workspace selection hid the linked Knowledge tree")
    space.edit("Already typed", for: owner)
    try check(space.appendReference(file, in: scope, ask: true), "draft action failed")
    try check(space.draft(owner).hasPrefix("Already typed\n\nPlease review `/") &&
              space.draft(owner).hasSuffix("/handbook/agent-workspace.md` and help me with it."), "unqualified draft")
    space.select(space.data.sessions[1].key)
    try check(!space.appendReference(file, in: scope, ask: true), "old reader edited another session")
    try check(ReadingLink("../release.md#ready", from: "guide/sub/test.md")?.path == "guide/release.md", "inside-root link blocked")
    try check(ReadingLink("../../escape.md", from: "guide/file.md") == nil, "link traversed above the scope")
    let markdown = ReadingDocument(markdown: "- [x] Done\n- [ ] Pending\n\n[Read](../guide.md#next)", from: "child/start.md")
    try check(markdown.blocks.compactMap(\.marker) == ["☑", "☐"] && markdown.blocks.last?.text.runs.first?.link != nil,
              "lost task list or same-root parent link")
    let article = ReadingDocument(markdown: """
        ![Trail](images/trail.png)

        ![Secret](../../../secret.png)

        ![Website](https://invalid.example.com/pixel.png)

        ![Vector](diagram.svg)

        ![Relative](../images/water.jpg?raw)
        """, from: "field/start.md")
    try check(article.blocks.flatMap(\.pictures).map(\.path) == ["field/images/trail.png", "images/water.jpg"],
              "external, vector or out-of-root asset accepted")
}

@MainActor private func sidebarChecks(_ space: Workspace) async throws {
    try forkChecks(space.data)
    let rows = space.data.sessions
    let keys = rows.map(\.key)
    let handles = [4, 5, 1, 2, 3].map { keys[$0].orderID }
    let category = try JSONSerialization.data(withJSONObject: [
        "id": "walks", "name": "Walks", "collapsed": true, "sessions": handles
    ])
    var snapshot = space.data
    snapshot.categories = [try JSONDecoder().decode(AgenticKit.Category.self, from: category)]
    func shown(_ mode: String, filtering: Bool = false, revealing: Key? = nil) -> [Key] {
        snapshot.collapsedShows = mode
        return SidebarRows(snapshot, visible: rows, filtering: filtering, selected: keys[2],
                           revealed: revealing).numbered.map(\.key)
    }
    try check(shown("none") == [keys[0]], "counts-only category stole a keyboard slot")
    try check(shown("attention") == [keys[1],keys[2],keys[0]], "attention and selection were not kept")
    try check(shown("attention-unread", revealing: keys[4]) == [4,5,1,2,3,0].map { keys[$0] },
              "collapsed group priority changed custom order or lost a revealed row")
    try check(shown("none", filtering: true) == [4,5,1,2,3,0].map { keys[$0] }, "filter did not expand members")
    snapshot.settings = try JSONDecoder().decode(HubSettings.self, from: Data(
        #"{"profileId":"work","revision":2,"values":{"sessionSort":"recent"}}"#.utf8))
    try check(shown("none", filtering: true) == [1,2,3,4,5,0].map { keys[$0] },
              "category overrode the non-manual session sort")
    await space.visibility(keys[2], hidden: true)
    await space.visibility(keys[1], hidden: true)
    try check(!space.filtered(.all, "").contains { $0.key == keys[2] } &&
              space.filtered(.needs, "").first?.key == keys[1], "hidden/attention visibility mismatch")
    await space.showHidden(true)
    try check(space.filtered(.working, "").contains { $0.key == keys[2] }, "show hidden lost a running session")
    space.useSample()
}

private func forkChecks(_ original: Snapshot) throws {
    var snapshot = original
    let host = snapshot.computers[0].id
    func session(_ id: String, _ parent: String? = nil, computer: String? = nil) throws -> Session {
        var fields: [String: Any] = ["computerId": computer ?? host, "computerName": "Lab", "id": id,
                                     "title": id, "cwd": "/notes", "status": "idle", "updatedAt": "now", "messages": []]
        if let parent { fields["forkedFrom"] = ["sessionId": parent, "title": "Old title"] }
        return try JSONDecoder().decode(Session.self, from: JSONSerialization.data(withJSONObject: fields))
    }
    let rows = try [session("renamed", "parent"), session("parent", computer: "other"),
                    session("sibling", "parent"), session("grand", "renamed"), session("parent"),
                    session("separate", "parent"), session("lane-child", "lane"), session("lane")]
    let category = try JSONSerialization.data(withJSONObject: [
        "id": "lab", "name": "Lab", "collapsed": true, "sessions": rows.prefix(5).map(\.key.orderID)
    ])
    snapshot.categories = [try JSONDecoder().decode(AgenticKit.Category.self, from: category)]
    snapshot.settings = nil
    snapshot.sessions = rows
    snapshot.unread = [rows[0].key.orderID]
    func list(_ visible: [Session], filtering: Bool = true) -> SidebarRows {
        SidebarRows(snapshot, visible: visible, filtering: filtering, selected: nil, revealed: nil)
    }
    let all = list(rows)
    try check((all.groups.flatMap(\.display) + all.lanes.flatMap(\.display)).map(\.id) == [1,4,0,3,2,5,7,6].map { rows[$0].key },
              "wrong section-local parent-first fork display order")
    try check(all.numbered.map(\.key) == rows.map(\.key), "phone-only overlay changed the companion Mac shortcuts")
    try check(all.groups[0].members.map(\.key) == rows.prefix(5).map(\.key) && all.groups[0].unread == 1,
              "display grouping rewrote membership or counts")
    try check(list(rows.filter { $0.key != rows[4].key }).groups.first?.display.first?.id == rows[0].key,
              "filtered parent was resurrected or resolved on another computer")
    try check(all.groups[0].display.map(\.depth) == [0, 0, 1, 2, 1] &&
              all.groups[0].display[3].parentTitle == "renamed" && all.lanes[0].display[0].parentTitle == nil,
              "resolved parent outside the displayed group or used a stale title")
    let collapsed = list(rows, filtering: false).groups[0]
    try check(collapsed.display.map(\.id) == [rows[0].key] && collapsed.display.first?.parentTitle == nil,
              "unread fork exposed its collapsed parent")
    let broken = try [session("leaf", "a"), session("a", "b"), session("b", "a"),
                      session("self", "self"), session("bad", "../outside")]
    let repaired = SessionForkRow.display(broken)
    try check(repaired.map(\.session.id) == ["a", "leaf", "b", "self", "bad"] &&
              repaired.map(\.depth) == [0, 1, 0, 0, 0], "cycle dropped rows or detached a valid child")
    let deep = try (0..<4096).reversed().map { try session("r\($0)", $0 == 0 ? nil : "r\($0 - 1)") }
    let tree = SessionForkRow.display(deep)
    try check(tree.count == deep.count && tree.last?.depth == 4095 && tree.last?.indent == 2,
              "deep fork traversal lost rows or grew indentation without bound")
    let lane = try [session("base"), session("peer"), session("child", "base")]
    snapshot.categories = []
    snapshot.sessions = lane
    snapshot.categoryRevision = 1
    snapshot.order.order[host] = lane.map(\.key.orderID)
    snapshot.supportsGuardedReorder = true
    let display = SessionForkRow.display(lane)
    let visible = Set(lane.map(\.key.orderID))
    try check(SessionOrganization.step(.session(lane[1].key), by: 1, in: snapshot, visible: visible, display: display) == nil &&
              SessionOrganization.step(.session(lane[2].key), by: -1, in: snapshot, visible: visible, display: display) == nil,
              "VoiceOver offered a move past the displayed end or onto a parent")
}
