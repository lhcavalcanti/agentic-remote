import AgenticKit
import Foundation

@MainActor func eventChecks(_ endpoint: Origin, mode: String) async throws {
    let space = Workspace(sample: false)
    space.inspector = mode == "taskEvents" ? .taskSummary : .none
    await space.connect(endpoint)
    let owner = try space.selection.unwrap()
    try check(owner.key?.session == "s-1", "wrong fallback or last-open")
    space.edit("stay here", for: owner)
    let watcher = Task { await space.followEvents() }
    if mode == "taskEvents" {
        for _ in 0..<80 {
            if space.background?.runningCount == 2 { break }
            try await Task.sleep(for: .milliseconds(50))
        }
        try check(space.background?.runningCount == 2, "task event did not invalidate the status line")
        await space.refresh(automatic: true)
        await space.refresh(automatic: true)
    } else if mode == "otherStream" {
        try await Task.sleep(for: .milliseconds(2350))
        try check(space.eventsLive && space.selection == owner, "unrelated stream changed focus")
    } else if mode == "auth" || mode == "redirect" {
        try await Task.sleep(for: .milliseconds(850))
        try check(space.ready && !space.eventsLive, "failed upgrade blocked normal reads")
    } else {
        for _ in 0..<80 {
            if space.detail?.messages.last?.content == "updated" { break }
            try await Task.sleep(for: .milliseconds(50))
        }
        let target = try space.selection.unwrap()
        try check(space.eventsLive && space.detail?.messages.last?.content == "updated" &&
                  space.data.categories.first?.name == "Updated" && space.data.collapsedShows == "none" &&
                  !space.data.sessionAlerts && space.data.unread.contains("forge:s-1"), "event did not reconcile")
        try check(space.draft(target) == "stay here" && target.key?.session == (mode == "replacement" ? "s-3" : "s-1"),
                  "lost focus or draft")
    }
    space.disconnect()
    watcher.cancel()
    await watcher.value
    try check(!space.eventsLive && space.detail == nil, "live task remained after disconnect")
}
