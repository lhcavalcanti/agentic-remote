import Foundation
import AgenticKit

@MainActor
func computerAdminChecks(_ endpoint: Origin, _ mode: String) async throws {
    let space = Workspace(sample: false)
    defer { space.disconnect() }
    await space.connect(endpoint)
    let local = try space.adminComputer("hub").unwrap()
    let peer = try space.adminComputer("forge").unwrap()
    var change: AdminChange
    switch mode {
    case "reconnect", "wrongReconnect":
        change = .reconnect(peer)
    case "remove", "repaired", "draft", "oldEpoch":
        change = .remove(peer)
        if mode == "draft" { space.edit("Unsent", for: try space.selection.unwrap()) }
        if mode == "oldEpoch" { await space.connect(endpoint) }
    case "local":
        try check(!(await space.confirmAdminChange(.remove(local))), "unpaired the hub itself")
        try check(!(await space.confirmAdminChange(.reconnect(local))), "reconnected the hub itself")
        return
    case "skills", "group", "revision", "wrongSkill", "unsafe", "cached", "differentLocation":
        let result = await space.computerSkills(peer)
        if mode == "cached" {
            try check(result == nil, "offered cached machine edits")
            return
        }
        let book = try result.unwrap()
        if mode == "unsafe" {
            try check(book.groups.allSatisfy { !$0.canToggle }, "offered a broad or unsupported toggle")
            return
        }
        let skill = try book.groups.first.unwrap()
        try check(skill.name == "Review" && !skill.enabled && skill.canToggle, "wrong CLI skill")
        change = .skill(book, skill)
    case "mcp", "resourceSkills", "wrongProvider", "unsafeMcp", "unsupported", "late", "unavailable", "staleResource":
        let target = try space.selection.unwrap()
        let selected = space.resourceOwner(target)
        if mode == "unsupported" {
            try check(selected == nil, "inspection without provider support")
            return
        }
        let owner = try selected.unwrap()
        if mode == "late" {
            let loading = Task { await space.sessionResources(owner, .mcp) }
            try await Task.sleep(for: .milliseconds(40))
            space.returnToList()
            try check(await loading.value == nil, "late read survived selection change")
            return
        }
        let result = await space.sessionResources(owner, mode == "resourceSkills" ? .skills : .mcp)
        if mode == "wrongProvider" || mode == "unsafeMcp" {
            try check(result == nil, "displayed unrelated or unsafe resources")
        } else if mode == "staleResource" {
            await space.refresh()
            try check(space.resourceOwner(target) != owner, "old registration retained resources")
        } else if mode == "unavailable" {
            try check(result?.scope == "unavailable" && result?.items.isEmpty == true, "reported an empty catalog")
        } else {
            let catalog = try result.unwrap()
            try check(catalog.scope == "last-known" && catalog.capturedAt == "2026-12-17T18:31:00Z", "lost capture metadata")
            try check(catalog.items.first?.name == "Review" && !String(reflecting: catalog).contains("NOT_FOR_DISPLAY"),
                      "unsafe resource fields")
            if mode == "mcp" { try check(catalog.items.first?.toolCount == 3, "lost server tool count") }
        }
        return
    case "model", "effort", "modelRace", "reset", "wrongModel":
        let catalog = try await space.oracleModels(local).unwrap()
        change = mode == "reset" ? .model(catalog, nil, nil) :
            .model(catalog, "test", mode == "effort" ? "low" : "high")
    case "voice", "dictation", "profileRace":
        let settings = try await space.webVoice(local).unwrap()
        try check(settings.available, "wrong Oracle web capability")
        change = .owner(settings, mode == "dictation" ? .transcriptionOwner : .conversationOwner, peer)
    case "download", "cancel", "use", "delete", "inUse", "pinRace", "wrongPin", "unmanaged", "switching", "cancelRace", "implicitPin":
        if mode == "implicitPin" {
            try check(await space.webSpeech(local) == nil, "unguarded legacy catalog")
            return
        }
        let catalog = try await space.webSpeech(local).unwrap()
        let model = try catalog.models.first.unwrap()
        let action: SpeechAction = switch mode {
        case "cancel", "cancelRace": .cancel
        case "use": .use
        case "delete", "inUse", "switching": .delete
        default: .download
        }
        change = .speech(catalog, model, action)
    default: throw Failure(description: mode)
    }
    let accepted = await space.confirmAdminChange(change)
    let successes = ["reconnect", "remove", "skills", "model", "reset", "voice", "dictation", "download", "cancel", "use", "delete"]
    try check(accepted == successes.contains(mode), "incorrect outcome: \(mode)")
    if mode.hasPrefix("wrong") { try check(space.actionUncertain, "unverified write allowed retry") }
    if mode == "draft" { try check(space.hasDrafts, "unpair discarded draft") }
    if mode == "remove" { try check(space.adminComputer("forge") == nil, "retired pairing still offered") }
}
