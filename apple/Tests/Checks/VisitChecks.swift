import AgenticKit
import Foundation
import HubWeb

@MainActor
func visitChecks(_ endpoint: Origin, _ scenario: String) async throws {
    try check(endpoint.url.host == "127.0.0.1", "loopback only")
    let signals = URLSession(configuration: .ephemeral)
    defer { signals.invalidateAndCancel() }
    func signal(_ name: String) async throws {
        let (_, response) = try await signals.data(from: endpoint.url.appending(path: "fixture/" + name))
        try check((response as? HTTPURLResponse)?.statusCode == 200, "failed barrier \(name)")
    }
    let profiles = ProfileSession(defaults: nil)
    let a = profiles.space
    let first = profiles.active.id
    let second = profiles.items[1].id
    await a.connect(endpoint)
    let owner = try a.selection.unwrap()
    let key = try owner.key.unwrap()
    let other = Key(computer: "forge", session: "s-2")
    try check(a.ready && a.detail?.id == "s-1" && !a.foregroundTurn, "missing idle owner")
    if scenario == "hiddenOpen" {
        a.readerVisible = true
        let opening = Task { await a.open(other) }
        try await signal("wait-open")
        try profiles.apply(.pick(second), from: profiles.ticket)
        await a.open(key)
        try check(a.selection?.key == other && !a.canMarkUnread, "hidden profile accepted reading intent")
        try profiles.apply(.pick(first), from: profiles.ticket)
        a.readerVisible = true
        a.chatCovered = false
        try await signal("release-open")
        await opening.value
        try check(a.detail?.key == other && a.actionError == nil && !a.recordingRead,
                  "late transcript crossed visits or acknowledged the old open")
        return
    }
    let resource = Task { await a.file(owner, path: "README", knowledge: false) }
    try await signal("wait-file")
    switch scenario {
    case "park", "roundTrip":
        a.edit("Hello", for: owner)
        let send = Task { await a.submit(owner) }
        try await signal("wait-send")
        try profiles.apply(.pick(second), from: profiles.ticket)
        let b = profiles.space
        await b.connect(endpoint)
        let bOwner = try b.selection.unwrap()
        try check(bOwner.key == key && bOwner != owner && b !== a && a.selection == owner && !a.canMarkUnread,
                  "profiles do not own distinct matching sessions")
        b.edit("B unsent", for: bOwner)
        if scenario == "roundTrip" { try profiles.apply(.pick(first), from: profiles.ticket) }
        try await signal("release-file")
        let file = await resource.value
        try await signal("release-send")
        await send.value
        let foreign = await b.file(owner, path: "README", knowledge: false)
        try check(!b.foregroundTurn && b.draft(bOwner) == "B unsent" && b.selection == bOwner && foreign == nil,
                  "result crossed into profile B")
        if scenario == "park" { try profiles.apply(.pick(first), from: profiles.ticket) }
        try check(profiles.space === a && a.ready && a.draft(owner).isEmpty && a.failure(owner) == nil &&
                  a.detail?.status == "idle", "send was not accepted against lagging detail")
        print("OBS \(scenario) handoff=\(a.foregroundTurn) resource=\(file?.content == "A content") B-draft=\(b.draft(bOwner) == "B unsent")")
        try check(a.foregroundTurn && file?.content == "A content", "parking invalidated accepted handoff or owned resource")
        return
    case "held", "refused":
        try check(a.canMarkUnread, "Read Later unavailable")
        let mark = Task { await a.markUnread(owner) }
        try await signal("wait-order")
        try check(a.busy && a.selection == owner, "Read Later did not suspend")
        if scenario == "refused" { try await signal("release-order") }
        if scenario == "refused" { try check(!(await mark.value) && a.actionError != nil, "missing Read Later refusal") }
        try await signal("release-file")
        let file = await resource.value
        if scenario == "held" {
            try check(a.busy && a.selection == owner, "Read Later completed before file")
            try await signal("release-order")
            try check(await mark.value, "Read Later did not complete")
        } else {
            try check(a.selection == owner && a.ready, "refusal lost the session")
            let fresh = await a.file(owner, path: "fresh", knowledge: false)
            try check(fresh?.content == "fresh content", "refusal prevented a new read")
        }
        print("OBS \(scenario) stale-file=\(file != nil)")
        try check(file == nil, "Read Later admitted a stale resource")
        return
    case "selection":
        a.select(other)
        try check(a.selection?.key == other, "selection did not change")
        a.select(key)
        try check(a.selection == owner, "same session was not restored")
    case "replacement":
        try await signal("replace")
        await a.refresh()
        try check(a.selection != owner && !a.stillPresent(owner), "old pairing still present")
    case "pause":
        a.pauseConnection("Synthetic pause")
        try check(!a.ready, "pause did not suspend access")
    case "disconnect":
        a.disconnect()
        try check(!a.ready && a.selection == nil, "disconnect did not reset")
    default:
        throw Failure(description: "unexpected visit scenario")
    }
    try await signal("release-file")
    try check(await resource.value == nil, "stale resource returned after \(scenario)")
}
