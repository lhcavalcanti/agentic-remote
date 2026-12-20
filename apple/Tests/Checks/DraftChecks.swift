import AgenticKit
import Foundation

@MainActor func draftChecks(_ endpoint: Origin, mode: String) async throws {
    let directory = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    defer { try? FileManager.default.removeItem(at: directory) }
    let profile = UUID()
    func start() async -> Workspace {
        let client = Workspace(sample: false)
        client.beginConnection(client: Hub(endpoint), archive: DraftArchive(profile: profile, origin: endpoint.url, root: directory))
        await client.refresh()
        return client
    }
    let space = await start()
    let target = try space.selection.unwrap()
    if mode == "archiveDefaults" {
        let machine = try space.choices.first.unwrap()
        let initial = await space.launchDefaults(machine, provider: "copilot")
        try check(await space.create(machine, cwd: "/workspace", provider: "copilot", in: space.epoch, runtime: initial.runtime),
                  "could not launch with saved defaults")
        return
    }
    if mode == "archiveSidePause" {
        space.edit("Main draft", for: target)
        try check(space.openSide(target, question: "What changed?"), "side question unavailable")
        space.editSide("Follow-up draft", for: target)
        try check(space.sideThread(target).pending, "question not pending")
        space.pauseConnection("Simulated network change")
        await Task.yield()
        let paused = space.sideThread(target)
        try check(!space.ready && !paused.pending && paused.entries.first?.question == "What changed?" &&
                  paused.entries.first?.error != nil, "paused question still pending or lost")
        try check(paused.open && paused.draft == "Follow-up draft" && space.draft(target) == "Main draft",
                  "network pause lost an unsent draft")
        space.beginConnection(client: Hub(endpoint), archive: DraftArchive(profile: profile, origin: endpoint.url, root: directory))
        await space.refresh()
        let renewed = try space.selection.unwrap()
        let thread = space.sideThread(renewed)
        try check(thread.draft == "Follow-up draft" && thread.open && !thread.pending &&
                  space.draft(renewed) == "Main draft", "renewing trust discarded the paused drafts")
        space.pauseConnection("Simulated network change")
        space.beginConnection(client: Hub(endpoint), archive: DraftArchive(profile: UUID(), origin: endpoint.url, root: directory))
        await space.refresh()
        try check(space.sideThread(try space.selection.unwrap()).draft.isEmpty, "side draft leaked across profiles")
        return
    }
    if mode.hasPrefix("archiveEarly") || ["archiveLaunch", "archiveConflict", "archiveLegacy", "archiveLegacyTmux"].contains(mode) {
        let machine = try space.choices.first.unwrap()
        let launch = try space.launchTarget(machine).unwrap()
        if mode.hasPrefix("archiveLegacy") {
            space.edit("Hello", for: target)
            await space.submit(target, enqueue: true)
            if mode == "archiveLegacyTmux" {
                try check(space.queueIssue != nil && space.draft(target) == "Hello" && !space.blocked(target) &&
                          space.failure(target) == space.queueIssue, "unsafe anonymous terminal Queue")
                let hub = Hub(endpoint)
                defer { hub.close() }
                _ = try await hub.snapshot()
                try await refused("legacy terminal queue bypassed admission") {
                    try await hub.send(target.key.unwrap(), content: "Hello", enqueue: true)
                }
                return
            }
            try check(space.draft(target).isEmpty && !space.blocked(target), "legacy SDK queue failed")
        }
        space.editLaunch("Only for the first session", for: launch)
        let creating = Task { await space.create(machine, cwd: "/workspace", provider: "copilot", in: space.epoch) }
        let deadline = ContinuousClock.now + .seconds(5)
        if mode.hasPrefix("archiveEarly") || mode == "archiveConflict" {
            while !space.creating && .now < deadline { await Task.yield() }
            try check(space.creating, "create never started")
            await space.refresh()
        } else if mode == "archiveLaunch" {
            while !space.refreshing && .now < deadline { await Task.yield() }
            try check(space.refreshing && space.draft(launch) == "Only for the first session", "launch editor lost its owner")
            space.editLaunch("Still typing during refresh", for: launch)
        }
        let created = await creating.value
        if mode == "archiveConflict" {
            try check(!created && space.creationBlocked && !space.draft(launch).isEmpty,
                      "an unrelated polled session took the first draft")
            return
        }
        if mode == "archiveLaunch" {
            try check(!created && space.creationBlocked && space.draft(launch).isEmpty,
                      "acknowledged session left its draft in the next launch")
            space.disconnect()
            let next = await start()
            let owner = try next.choices.first.unwrap()
            let fresh = try next.launchTarget(owner).unwrap()
            try check(next.draft(fresh).isEmpty, "restart restored acknowledged draft into the next launch")
            try check(await next.create(owner, cwd: "/workspace", provider: "copilot", in: next.epoch), "second launch failed")
            try check(next.selection?.key?.session == "next" && next.draft(try next.selection.unwrap()).isEmpty,
                      "second session inherited the first draft")
            next.select(Key(computer: "forge", session: "new"))
            try check(next.draft(try next.selection.unwrap()) == "Still typing during refresh",
                      "acknowledged draft not recovered on the intended session")
            return
        }
        try check(created && space.selection?.key?.session == "new" && space.draft(launch).isEmpty,
                  "valid creation not accepted")
        if mode == "archiveEarlyMoved" {
            try check(space.data.session(try space.selection.unwrap().key.unwrap())?.cwd == "/workspace/subfolder",
                      "the Create reply replaced the newer working directory")
        }
        try check(space.draft(try space.selection.unwrap()) == "Only for the first session", "missing first draft")
        return
    }
    space.edit("Hello", for: target)
    space.edit("Secret synthetic text", for: space.oracleTarget)
    space.flushDrafts()
    try check(space.draftWarning == nil, "encrypted archive unavailable")
    let archive = DraftArchive(profile: profile, origin: endpoint.url, root: directory)
    let bytes = try Data(contentsOf: archive.file)
    try check(bytes.range(of: Data("Secret synthetic text".utf8)) == nil && bytes.range(of: Data("forge".utf8)) == nil,
              "plaintext in archive")
    let unrelated = DraftArchive(profile: UUID(), origin: endpoint.url, root: directory)
    try check(try unrelated.load().isEmpty, "draft crossed profile")
    let changed = DraftArchive(profile: profile, origin: try Origin("https://demo.invalid").url, root: directory)
    try check(try changed.load().isEmpty, "draft crossed hub")
    try bytes.write(to: changed.file)
    try check((try? changed.load()) == nil, "ciphertext could be moved between hubs")
    if mode == "archiveOrphan" {
        space.edit("", for: space.oracleTarget)
        await space.refresh()
        let old = try space.recoveredDrafts.first.unwrap()
        try check(!space.hasUnresolvedWork && space.draft(old) == "Hello", "stranded inactive draft")
        space.discardRecovered(old)
        try check(space.recoveredDrafts.isEmpty && (try archive.load()).isEmpty, "discard did not persist")
        space.disconnect()
        return
    }
    if mode == "archiveDamaged" {
        space.disconnect()
        let damage = Data([0,1,2])
        try damage.write(to: archive.file)
        let locked = await start()
        let item = try locked.selection.unwrap()
        locked.edit("Do not lose", for: item)
        try check(!locked.canSend(item) && locked.draftWarning != nil && locked.archiveLocked,
                  "send or retry enabled with damaged storage")
        locked.flushDrafts()
        try check(try Data(contentsOf: archive.file) == damage, "corrupt archive overwritten")
        try locked.forgetDrafts(profile: profile, root: directory)
        return
    }
    if mode != "archiveOnly" { await space.submit(target) }
    if mode == "archiveErased" {
        try check(space.blocked(target), "missing initial uncertainty")
        space.edit("", for: target)
    }
    space.disconnect()
    let next = await start()
    let current = try next.selection.unwrap()
    try check(next.draft(current) == (["archiveDelivered", "archiveErased"].contains(mode) ? "" : "Hello"),
              "incorrect delivery restoration")
    try check(next.draft(next.oracleTarget) == "Secret synthetic text", "Oracle draft lost on reconnect")
    if mode == "archiveErased" {
        next.edit("New prompt", for: current)
        try check(next.blocked(current) && next.failure(current) != nil && !next.canSend(current),
                  "erasing the draft erased its unresolved delivery warning")
        next.acknowledge(current, clearDraft: true)
        next.disconnect()
        let resolved = await start()
        try check(!resolved.blocked(try resolved.selection.unwrap()), "acknowledged warning persisted")
        return
    }
    if mode == "archiveUncertain" {
        try check(next.blocked(current) && !next.canSend(current), "uncertain send unlocked")
        await next.submit(current)
    }
    next.edit("Do not recreate", for: next.oracleTarget)
    try next.forgetDrafts(profile: profile, root: directory)
    next.disconnect()
    try check(try archive.load().isEmpty && !FileManager.default.fileExists(atPath: changed.file.path), "forget did not persist")
}
