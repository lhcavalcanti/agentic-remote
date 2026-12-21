import AgenticKit
import Foundation

@MainActor
func lifecycleChecks(_ endpoint: Origin, _ mode: String) async throws {
    if mode == "lateOpen" || mode == "pollOpen" {
        let space = Workspace(sample: false)
        space.inspector = .none
        defer { space.disconnect() }
        await space.connect(endpoint)
        let original = try space.selection.unwrap()
        let second = Key(computer: "forge", session: "s-2")
        let opening = Task { await space.open(second) }
        for _ in 0..<100 where space.selection?.key != second { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.selection?.key == second && space.detail == nil, "explicit read did not suspend")
        if mode == "lateOpen" { space.select(try original.key.unwrap()) }
        else { await space.refresh(automatic: true) }
        await opening.value
        if mode == "lateOpen" {
            try check(space.selection == original && space.actionError == nil, "late open changed the selection")
        } else {
            try check(space.detail?.messages.last?.content == "newest" && space.actionError == nil,
                      "superseded open replaced the accepted transcript")
        }
        return
    }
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
    if mode.hasPrefix("early") {
        space.edit("Keep me", for: owner)
        let operation: SessionAction = mode == "earlyRecover" ? .recover : .clear(confirmed: true)
        let write = Task { await space.execute(operation, in: owner, expecting: row) }
        let (_, started) = try await URLSession.shared.data(from: endpoint.url.appending(path: "fixture/started"))
        try check((started as? HTTPURLResponse)?.statusCode == 200, "replacement did not reach owner")
        await space.refresh()
        _ = try await URLSession.shared.data(from: endpoint.url.appending(path: "fixture/release"))
        let result = await write.value
        if mode == "earlyConflict" {
            try check(result == nil && space.actionUncertain && space.draft(owner) == "Keep me",
                      "unrelated listing claimed this replacement")
        } else {
            let next = try space.selection.unwrap()
            try check(result != nil && !space.actionUncertain && next.key?.session == "new" &&
                      space.draft(next) == "Keep me" && space.draft(owner).isEmpty,
                      "a valid polled replacement was treated as uncertain")
        }
        return
    }
    if mode.hasPrefix("history") {
        let entry = try await space.previous(closed: mode != "history").first.unwrap()
        try check(!(await space.deletePrevious(entry, confirmed: false)), "deleted without confirmation")
        if mode == "historyArchived" || mode == "historyInterrupted" {
            try check(!space.canDeletePrevious(entry), "non-closed history offered a guarded delete")
        }
        var refreshed: [PreviousSession]?
        let deleted = await space.deletePrevious(entry, confirmed: true) { refreshed = $0 }
        try check(deleted == (mode == "history" || mode == "historyClosed") && space.selection == owner,
                  "history target drift")
        if mode == "historyReopened" {
            try check(!space.actionUncertain && space.actionError != nil, "definite delete refusal became uncertain")
            try check(refreshed?.isEmpty == true && space.actionError?.contains("Nothing was deleted") == true,
                      "reopened session remained in history without a clear refusal")
        } else if mode == "historyLegacy" || mode == "historyOldOwner" {
            try check(!space.actionUncertain && space.actionError?.contains("Update") == true,
                      "unavailable retained delete did not explain the required update")
        } else if mode == "historyUncertain" {
            try check(space.actionUncertain && refreshed == nil, "ignored explicit uncertainty on delete")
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
    case "dispatchOldOwner":
        try check(result == nil && !space.actionUncertain && space.actionError?.contains("Update") == true,
                  "the old owner was reported as an edited prompt")
    case "dispatchChanged", "dispatchLegacy":
        try check(result == nil && !space.actionUncertain && space.actionError != nil &&
                  space.detail?.queuedPrompts == row.queuedPrompts, "changed queue was dispatched or retried")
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
