import AgenticKit
import Foundation

@MainActor
func lifecycleChecks(_ endpoint: Origin, _ mode: String) async throws {
    if mode == "explicitOpen" || mode == "oldNodeRead" {
        let hub = Hub(endpoint)
        defer { hub.close() }
        _ = try await hub.snapshot()
        let key = Key(computer: "forge", session: "s-1")
        if mode == "oldNodeRead" {
            do {
                _ = try await hub.detail(key)
                throw Failure(description: "an older node was read from desktop")
            } catch HubError.passiveUnavailable {}
        } else {
            try check(try await hub.detail(key, opening: true).key == key, "explicit open failed")
        }
        return
    }
    let space = Workspace(sample: false)
    space.inspector = .none
    await space.connect(endpoint)
    defer { space.disconnect() }
    let owner = try space.selection.unwrap()
    let row = try space.detail.unwrap()
    if mode.hasPrefix("history") {
        let entry = try await space.previous(closed: mode != "history").first.unwrap()
        try check(!(await space.deletePrevious(entry, confirmed: false)), "deleted without confirmation")
        let deleted = await space.deletePrevious(entry, confirmed: true)
        try check(deleted == (mode != "historyChanged" && mode != "historyReopened") && space.selection == owner,
                  "history target drift")
        if mode == "historyReopened" {
            try check(!space.actionUncertain && space.actionError != nil, "definite delete refusal became uncertain")
        }
        return
    }
    let choice = RuntimeChoice(model: "model", reasoningEffort: "high", mode: "autopilot")
    let operation: SessionAction
    switch mode {
    case "delete", "wrongAck", "draft":
        try check(await space.execute(.deletePermanently(confirmed: false), in: owner) == nil, "delete without confirmation")
        if mode == "draft" { space.edit("keep", for: owner) }
        operation = .deletePermanently(confirmed: true)
    case "clear", "legacyPairing", "queuedClear", "wrongOwner", "wrongLineage", "sameID", "stale", "switched":
        try check(await space.execute(.clear(confirmed: false), in: owner) == nil, "clear without confirmation")
        space.edit("keep", for: owner)
        operation = .clear(confirmed: true)
    case "restart", "repaired", "archived", "interrupted", "seed": operation = .restart
    case "recover", "error", "stalePrompt", "livePrompt", "claude", "busyTask", "legacy": operation = .recover
    case "pin": operation = .pin(true)
    case "archive", "unlimited":
        try check(await space.execute(.archiveAfter(0), in: owner) == nil, "invalid retention")
        operation = .archiveAfter(mode == "unlimited" ? nil : 30)
    case "tmux", "noTmux", "tmuxTask", "tmuxUnavailable": operation = .moveToTmux
    case "autopilot", "catalog", "runtimeBusy":
        try check(await space.execute(.runtime(choice), in: owner) == nil, "Autopilot without confirmation")
        operation = .runtime(choice, autopilotConfirmed: true)
    case "plan", "planBusy": operation = .runtime(RuntimeChoice(model: "model", reasoningEffort: "high", mode: "plan"))
    case "cancel", "cannotCancel", "replacedTask":
        await space.showPanel(.background)
        operation = .cancelTask(try (space.background?.tasks.first).unwrap().identity)
    case "stop", "streamStop", "streamReplace", "offlineProvider": operation = .stop
    case "edit", "streamEdit", "changedQueue": operation = .edit("item-2", "rewrite")
    case "localCommand": operation = .dispatch("item-2", "  /clear")
    case "bypass": operation = .command("/restart")
    default: operation = .dispatch("item-2", "rewrite")
    }
    if mode == "switched" {
        let task = Task { await space.execute(operation, in: owner, expecting: row) }
        while !space.acting { await Task.yield() }
        space.select(Key(computer: "forge", session: "s-2"))
        try check(await task.value == nil && space.selection?.key?.session == "s-2", "stale target acted")
        return
    }
    let result = await space.execute(operation, in: owner, expecting: row)
    switch mode {
    case "legacyPairing":
        try check(result == nil && !space.actionUncertain && space.actionError?.contains("Update") == true &&
                  space.draft(owner) == "keep", "legacy hub accepted an unbound clear")
    case "recover", "error", "stalePrompt", "clear":
        let next = try space.selection.unwrap()
        try check(result != nil && next.key?.session == "new" && space.detail?.queuedPrompts == row.queuedPrompts,
                  "replacement not followed with its queue")
        if mode == "clear" { try check(space.draft(next) == "keep", "lost draft") }
    case "delete": try check(result != nil && space.selection != owner, "kept deleted session")
    case "restart", "tmux", "pin", "archive", "unlimited", "autopilot", "plan", "cancel", "stop", "edit", "sent", "streamStop", "streamEdit":
        try check(result != nil && space.selection == owner, "not acknowledged: \(mode)")
    case "uncertain", "missingAttempt", "wrongPrompt", "wrongOwner", "wrongLineage", "sameID", "wrongAck", "gateway":
        try check(result == nil && space.actionUncertain, "ambiguous response treated as definitive")
        try check(await space.execute(operation, in: owner) == nil, "retried unconfirmed mutation")
    default:
        try check(result == nil && !space.actionUncertain && space.selection == owner, "unavailable action: \(mode)")
    }
}
