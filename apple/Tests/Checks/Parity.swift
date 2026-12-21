import Foundation
import AgenticKit

@MainActor private final class NoAudio: LocalSpeechSource {
    var level: Float { 0 }
    func languages() async -> [Locale] { [] }
    func status(_ locale: Locale) async -> LocalSpeechModel { .unsupported }
    func install(_ locale: Locale) async throws { throw HubError.invalidInput }
    func authorize() async -> Bool { false }
    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws { throw HubError.invalidInput }
    func finish() async throws {}
    func cancel() {}
}

@MainActor private func answer(_ space: Workspace, _ target: Target) async throws -> SideThread.Entry {
    for _ in 0..<500 where space.sideThread(target).pending { try await Task.sleep(for: .milliseconds(10)) }
    try check(!space.sideThread(target).pending, "side question did not settle")
    return try space.sideThread(target).entries.last.unwrap()
}

// Advance time separately from waking the main-actor timer, including a wake
// that was already queued when its owner was superseded.
@MainActor private final class HeldHandoffClock: HandoffClock {
    var now = ContinuousClock.now
    private var pending: [(ContinuousClock.Instant, CheckedContinuation<Void, Never>)] = []
    private var resumed: CheckedContinuation<Bool, Never>?

    func sleep(until deadline: ContinuousClock.Instant, tolerance: Duration?) async {
        await withCheckedContinuation { pending.append((deadline, $0)) }
        resumed?.resume(returning: Task.isCancelled)
        resumed = nil
    }

    func wake() async throws -> Bool {
        let (deadline, timer) = try pending.first.unwrap()
        try check(deadline == now, "handoff cleanup was not scheduled at acceptance + 10s")
        pending.removeFirst()
        return await withCheckedContinuation { resumed = $0; timer.resume() }
    }
}

@MainActor
func parity(_ endpoint: Origin, _ mode: String) async throws {
    if mode == "profileUnread" { try await suspendedProfileRead(endpoint); return }
    let clock = HeldHandoffClock()
    let space = ["handoffDeadline", "handoffForeground"].contains(mode) ? Workspace(handoffClock: clock) : Workspace()
    await space.connect(endpoint)
    defer { space.disconnect() }
    let key = Key(computer: "forge", session: "s-1")
    if mode == "cachedOpen" {
        try check(space.selection == nil, "auto-opened a cached target")
        space.select(key)
    }
    try check(space.selection?.key == key && space.data.sessions.first?.id == "s-2", "lost hub order or explicit last open")
    let target = try space.selection.unwrap()
    if mode.hasPrefix("recovery") || mode == "legacyPairing" {
        try await queueRecoveryChecks(space, target, mode)
        return
    }
    var operations: [String: SessionAction] = [
        "stop": .stop, "edit": .edit("a","revised"), "remove": .remove("b"), "order": .reorder(["b","a"]),
        "command": .command("/help"), "commandLive": .command("/usage"),
        "ask": .ask("What changed?"), "rename": .rename("Renamed"),
        "close": .close, "fork": .fork(title: "Fork", worktree: true),
        "runtime": .runtime(RuntimeChoice(model: "test", reasoningEffort: "high", mode: "plan"))
    ]
    if mode == "cancelTask" { operations[mode] = .cancelTask(try (space.background?.tasks.first).unwrap().identity) }
    if let operation = operations[mode] {
        let result = await space.execute(operation, in: target)
        try check(result != nil && (mode != "ask" || result == "The index."), "operation not acknowledged")
        return
    }
    switch mode {
    case "composerLive", "composerQueue":
        space.edit("/cost", for: target)
        await space.submit(target, enqueue: mode == "composerQueue")
        try check(space.draft(target).isEmpty && space.failure(target) == nil, "command failed")
    case "alertRead":
        _ = await space.execute(.command("/clear"), in: target)
        let previous = try space.actionError.unwrap()
        let permitted = await space.allowsSessionNotification([key], epoch: space.epoch)
        try check(!permitted && space.actionError == previous && !space.busy, "notification lookup overwrote action")
    case "previewSetting":
        let base = try space.data.settings.unwrap()
        let invalid = await space.changeSetting(.feature("schedulerAllowAllForOracle", true), base: base, epoch: space.epoch)
        try check(!invalid, "unrelated grant written")
        let changed = await space.changeSetting(.feature("schedulerView", true), base: base, epoch: space.epoch)
        try check(changed && space.data.settings?.values.previewFeatures?["desktopRail"] == true, "lost sibling preview")
    case "creationDraft", "creationSelection":
        let machine = try space.choices.first.unwrap()
        let launch = try space.launchTarget(machine).unwrap()
        let runtime = RuntimeChoice(mode: "autopilot")
        try check(!(await space.create(machine, cwd: "/src",provider: "copilot", in: space.epoch,
                                       runtime: runtime)), "implicit autopilot allowed")
        space.editLaunch("First", for: launch)
        var selected: Key?
        let creation = Task { await space.create(machine, cwd: "/src",provider: "copilot", in: space.epoch,
                                                runtime: runtime, autopilotConfirmed: true, onSelected: { selected = $0 }) }
        while !space.creating { await Task.yield() }
        space.editLaunch("Still typing", for: launch)
        if mode == "creationSelection" { space.select(Key(computer: "forge", session: "s-2")) }
        try check(await creation.value, "launch failed")
        if mode == "creationSelection" {
            try check(selected == nil && space.selection?.key?.session == "s-2" && space.draft(launch).isEmpty,
                      "a late launch reopened a different selection")
            return
        }
        let created = try space.selection.unwrap()
        try check(selected == created.key && created.key?.session == "prev" && space.draft(created) == "Still typing" && space.draft(launch).isEmpty,
                  "startup draft did not move exactly once")
    case "collapseMode":
        await space.setCollapsedShows("none", revision: 5)
        try check(space.data.collapsedShows == "none" && space.data.categoryRevision == 6, "wrong collapsed setting")
        await space.setCollapsedShows("attention", revision: 5)
        try check(space.data.collapsedShows == "none", "stale collapse preference changed")
    case "activeWindow", "activeDelay", "activeGap", "activeHidden", "activeOracle", "activeDone", "activeAccess":
        space.readerVisible = mode != "activeHidden"
        switch mode {
        case "activeHidden":
            try check(space.activityTarget(oracle: false) == nil, "extra request while inactive")
            space.inspector = .none
            space.readerVisible = true
            try check(space.activityTarget(oracle: true) == nil, "hidden Oracle requested")
        case "activeWindow":
            let loop = Task { await space.followActivity(target) }
            for _ in 0..<80 {
                if space.detail?.messages.last?.content == "A new streamed answer" { break }
                try await Task.sleep(for: .milliseconds(50))
            }
            loop.cancel()
            await loop.value
            try check(space.detail?.messages.count == 500 && space.detail?.messages.first?.id == "item0" &&
                      space.detail?.messages.last?.content == "A new streamed answer" && space.knowledge != nil,
                      "tail refresh lost history, panel or latest text")
        case "activeDelay":
            let updating = Task { await space.refreshActivity(target) }
            try await Task.sleep(for: .milliseconds(50))
            space.select(Key(computer:"forge",session:"s-2"))
            _ = await updating.value
            try check(space.detail == nil, "stale tail replaced selection")
        case "activeOracle":
            space.readerVisible = false
            space.oracleVisible = true
            _ = await space.refreshActivity(space.oracleTarget)
            try check(space.oracle?.streaming?.content == "reply 2", "stale Oracle text")
        case "activeAccess":
            _ = await space.refreshActivity(target)
            try check(space.address == nil && !space.ready, "expired access remained active")
        case "activeDone":
            _ = await space.refreshActivity(target)
            try check(space.data.session(key)?.status == "idle" && space.activityTarget(oracle:false) == nil, "missed turn end")
        default:
            _ = await space.refreshActivity(target)
            try check(space.detail?.messages.count == 500 && space.detail?.messages.last?.content == "Sample reply 499",
                      "merged an incompatible tail")
        }
    case "changedDefaults":
        let initial = try space.data.settings.unwrap()
        let saved = await space.changeSetting(.value(.notificationScope,"off"), base: initial, epoch: space.epoch)
        try check(!saved && space.data.settings?.revision == 9 && space.data.settings?.values.notificationScope == "oracle",
                  "preflight conflict did not refresh the displayed revision")
    case "sharedMissing", "sharedLegacy":
        try check(space.ready && space.data.settings == nil, "an unsupported preference blocked the hub")
    case "sharedStyle", "sharedScope", "sharedSort", "sharedFolder", "sharedModel", "changedHub", "staleDefaults", "autoDefaults":
        let initial = try space.data.settings.unwrap()
        let machine = try space.choices.first.unwrap()
        try check(space.filtered(.all, "").first?.key == key && initial.values.newSessionFolders?["forge"] == "/project",
                  "shared sort or folder ignored")
        await space.moveInLane(key, by: -1)
        let operation: SharedEdit
        switch mode {
        case "sharedStyle": operation = .value(.oracleResponseStyle, "concise")
        case "sharedScope": operation = .value(.notificationScope, "off")
        case "sharedFolder": operation = .folder(machine, "/next")
        case "sharedModel": operation = .runtime(machine, "copilot", RuntimeChoice(model: "test", reasoningEffort: "high"))
        case "autoDefaults":
            let options = await space.models(machine, provider: "copilot")
            let choice = initial.runtime("copilot", available: options)
            try check(choice.model == "test" && choice.reasoningEffort == "high" && choice.mode == "interactive" &&
                      choice.contextTier == "default" && initial.runtime("copilot", available: []).model == nil,
                      "imported autopilot, unsupported context or unknown model")
            return
        default: operation = .value(.sessionSort, "custom")
        }
        let epoch = space.epoch
        if mode == "staleDefaults" { space.disconnect() }
        let saved = await space.changeSetting(operation, base: initial, epoch: epoch)
        try check(saved == (mode != "changedHub" && mode != "staleDefaults"), "wrong hub or stale change")
        if mode == "sharedScope" { try check(!space.data.sessionAlerts, "scope ignored") }
        if mode == "sharedSort" { try check(space.filtered(.all, "").first?.id == "s-2", "custom order lost") }
        if saved { try check(space.data.settings?.revision == 9, "missing updated settings revision") }
    case "oracleFile", "oracleRemove", "oracleExpired", "oracleSwitch", "oracleReceipt", "oracleBadId", "oracleOwned":
        let owner = space.oracleTarget
        try check((try? Attachment(name: "no.docx", bytes: Data([1]), tunnel: false, oracle: true)) == nil, "Office upload")
        try check((try? Attachment(name: "no.swift", bytes: Data([0]), tunnel: false, oracle: true)) == nil, "binary text")
        try check((try? Attachment(name: "no.txt", bytes: Data(repeating: 65, count: 1_048_577), tunnel: false, oracle: true)) == nil,
                  "oversize text")
        let file = try Attachment(name: "sample.swift", bytes: Data("abc".utf8), tunnel: false, oracle: true)
        await space.upload(file, target: owner)
        if mode == "oracleBadId" {
            try check(space.oracleFiles.isEmpty && space.actionUncertain, "bad ID accepted")
            return
        }
        let uploaded = try space.oracleFiles.first.unwrap()
        try check(space.draft(owner).isEmpty && space.hasUnresolvedWork && !space.canSend(owner), "attachment sent automatically")
        if mode == "oracleSwitch" {
            space.disconnect()
            await space.removeOracleFile(uploaded, from: owner)
            try check(space.oracleFiles.isEmpty, "file transferred to new profile")
        } else if mode == "oracleRemove" || mode == "oracleExpired" {
            await space.removeOracleFile(uploaded, from: owner)
            try check(space.oracleFiles.isEmpty && !space.actionUncertain, "removed upload retained")
        } else {
            space.edit("Describe", for: owner)
            await space.submit(owner)
            let ok = mode == "oracleFile"
            try check(space.oracleFiles.isEmpty == ok && space.draft(owner).isEmpty == ok && space.blocked(owner) != ok,
                      "Oracle send did not verify attachments")
            if mode == "oracleOwned" {
                space.acknowledge(owner)
                await space.removeOracleFile(uploaded, from: owner)
                try check(!space.actionUncertain && space.oracleFiles.isEmpty, "owned reference trapped the next send")
            }
        }
    case "categories":
        await space.editCategory(.create("Urgent"), revision: 5)
        try check(space.data.categories.first?.name == "Urgent", "create category")
        await space.editCategory(.rename("group", "Review"), revision: 6)
        try check(space.data.categories.first?.name == "Review", "rename category")
        await space.editCategory(.delete("group"), revision: 7)
        try check(space.data.categories.isEmpty, "delete category")
    case "followup":
        let earlier = [SideExchange(question: "What changed?", answer: "  The index.\n")] +
            Array(repeating: SideExchange(question: "Any other changes?", answer: "\t \n"), count: 6)
        try check(await space.execute(.ask("Why?", earlier: earlier), in: target) == "To search.", "side followup")
    case "sideClaude", "sideUnsupported":
        try check(!space.supportsSideQuestions(target) && !space.openSide(target, question: "No"),
                  "offered a side thread without an advertised Copilot provider")
        try check(await space.execute(.ask("No"), in: target) == nil && space.actionError == nil,
                  "unsupported Ask reached a provider or changed the global action error")
    case "sideOwners":
        let oracle = space.oracleTarget
        space.edit("  session\n", for: target)
        space.edit("Oracle", for: oracle)
        try check(!space.sideThread(target).open && !space.openSide(oracle), "thread leaked into Oracle")
        try check(space.openSide(target, question: "  /AsK\nWhat\nchanged? "), "could not ask on tmux")
        let pending = try space.sideThread(target).entries.first.unwrap()
        try check(pending.answer == nil && pending.error == nil && space.sideThread(target).pending &&
                  space.sideUnavailable(target) == nil && !space.busy && !space.acting, "side Ask took a global lock")
        space.closeSide(target)
        try check(space.openSide(target, question: "Why?") && !space.canAskSide(target), "second question was not held")
        space.closeSide(target)
        try check(!space.openSide(target, question: "/btw Another?") && !space.sideThread(target).open &&
                  space.sideThread(target).draft == "Why?", "another slash question replaced an unsent side draft")
        try check(space.openSide(target), "existing follow-up could not be reopened")
        space.submitSide(target)
        space.closeSide(target)
        space.select(Key(computer: "forge", session: "s-2"))
        await space.loadSelection()
        let other = try space.selection.unwrap()
        try check(space.openSide(other, question: "Second?"), "second owner blocked")
        space.editSide("still typing", for: other)
        space.returnToList()
        try check(try await answer(space, other).answer == "Two" && space.sideThread(other).open &&
                  space.sideThread(other).draft == "still typing", "navigation lost a different owner's state")
        try check(try await answer(space, target).answer == "One" && !space.sideThread(target).open &&
                  space.sideThread(target).draft == "Why?", "close dropped the pending answer or queued question")
        space.select(key)
        await space.loadSelection()
        try check(space.openSide(target) && space.canAskSide(target), "follow-up not available on return")
        space.submitSide(target)
        try check(try await answer(space, target).answer == "Because" && space.sideThread(target).draft.isEmpty &&
                  space.draft(target) == "  session\n" && space.draft(oracle) == "Oracle", "crossed draft ownership")
        space.disconnect()
        try check(space.sideThread(target).entries.isEmpty && !space.sideThread(other).open, "disconnect retained questions")
    case "sideRetry", "sideRevoked":
        try check(space.openSide(target, question: "Broken?"), "could not begin side question")
        space.editSide("keep me", for: target)
        let failed = try await answer(space, target)
        try check(failed.error != nil && failed.answer == nil && space.actionError == nil && !space.actionUncertain &&
                  !space.blocked(target) && !space.busy, "side failure contaminated the session")
        if mode == "sideRevoked" { return }
        space.retrySide(failed.id, in: target)
        space.retrySide(failed.id, in: target)
        try check(try await answer(space, target).answer == "Fixed" && space.sideThread(target).draft == "keep me",
                  "explicit retry consumed the follow-up")
        space.retrySide(failed.id, in: target)
        try check(!space.sideThread(target).pending, "retried a settled answer")
        space.clearSide(target)
        try check(space.sideThread(target).open && space.sideThread(target).entries.isEmpty &&
                  space.sideThread(target).draft == "keep me" && !space.hasDrafts, "Clear lost the unsent side draft")
    case "sideContext":
        let limit = String(repeating: "😀", count: 2_000)
        try check(SideThread.command("/askmore") == nil && SideThread.command(" /BtW ") == "" &&
                  space.openSide(target), "slash command boundary")
        for text in [" /aSk  ", limit + "!"] {
            space.editSide(text, for: target)
            try check(!space.canAskSide(target), "invalid question enabled Ask")
            space.submitSide(target)
            try check(space.sideThread(target).draft == text && !space.sideThread(target).pending, "invalid question lost")
        }
        for n in 0...7 {
            space.editSide(n == 0 ? limit : " /BtW  Q\(n)\nline  ", for: target)
            space.submitSide(target)
            try check(try await answer(space, target).answer != nil, "follow-up failed")
        }
    case "sideRosterRace", "sideClose":
        try check(space.openSide(target), "side draft unavailable")
        space.editSide("Keep my side question", for: target)
        space.closeSide(target)
        if mode == "sideClose" {
            try check(await space.execute(.close, in: target) == nil && space.selection == target,
                      "recoverable close discarded an unsent side question")
        } else {
            await space.refresh()
            try check(!space.ready && space.selection == nil, "mixed roster was displayed")
            await space.refresh()
            space.select(key)
            await space.loadSelection()
            try check(space.ready && space.selection == target, "unaffected computer did not recover")
        }
        try check(space.openSide(target) && space.sideThread(target).draft == "Keep my side question",
                  "unaffected side question was lost")
    case "sideOffline":
        await space.refresh()
        try check(space.supportsSideQuestions(target) && space.openSide(target, question: "Wait") &&
                  space.sideUnavailable(target) != nil && !space.canAskSide(target), "offline question rejected or sent")
        space.submitSide(target)
        space.closeSide(target)
        await space.refresh()
        try check(space.openSide(target) && space.sideThread(target).draft == "Wait" &&
                  space.sideThread(target).entries.isEmpty && space.canAskSide(target), "reconnect lost or replayed draft")
        space.submitSide(target)
        try check(try await answer(space, target).answer == "Ready", "explicit post-reconnect Ask failed")
    case "sideBusy":
        space.prepareVoice(target, selection: nil, source: NoAudio())
        try check(space.openSide(target, question: "Wait") && space.sideUnavailable(target) != nil &&
                  !space.canAskSide(target), "submitted during dictation")
        space.cancelVoice()
        space.closeSide(target)
        space.edit("Next", for: target)
        let post = Task { await space.submit(target) }
        for _ in 0..<100 where !space.sending(target) { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.sending(target) && space.openSide(target) && !space.canAskSide(target), "submitted during Send")
        space.submitSide(target)
        await post.value
        try check(space.sideThread(target).draft == "Wait" && space.canAskSide(target), "Send consumed the side draft")
    case "sideRepaired", "sideRemoved", "sideComputerGone", "sideReplaced":
        try check(space.openSide(target), "could not open original thread")
        space.editSide("private", for: target)
        await space.refresh()
        try check(!space.sideThread(target).open && space.sideThread(target).draft.isEmpty && !space.openSide(target),
                  "detached owner kept its thread")
        if let next = space.selection { try check(space.sideThread(next).draft.isEmpty, "old thread transferred") }
    case "sideClearPending":
        try check(space.openSide(target, question: "Old"), "could not ask")
        space.select(Key(computer: "forge", session: "s-2"))
        await space.loadSelection() // The fixture waits here until the first POST is in flight.
        space.select(key)
        await space.loadSelection()
        space.clearSide(target)
        try check(space.openSide(target, question: "New"), "could not ask after clearing")
        try check(try await answer(space, target).answer == "New answer" && space.sideThread(target).entries.count == 1,
                  "late answer repopulated a cleared thread")
    case "search":
        for query in [" index ", ""] {
            try check(space.detail?.sent(matching: query).map(\.id) == ["last","first"], "sent-only query leaked undelivered or non-user rows")
        }
    case "largePDF":
        let result = await space.file(target, path: "large.pdf", knowledge: false)
        try check(result?.binary?.count == 25 * 1024 * 1024, "full-size PDF not decoded")
    case "binary":
        let result = await space.file(target, path: "photo.png", knowledge: false)
        try check(result?.binary == Data([1,2,3]), "binary preview data")
    case "attach","attachStale","attachBlocked":
        space.edit("Keep me", for: target)
        try check((try? Attachment(name: "unsafe\r\nx.png", bytes: Data([0]), tunnel: false)) == nil, "header injection")
        try check((try? Attachment(name: "x.txt", bytes: Data(repeating: 0, count: 16_000_000), tunnel: true)) == nil,
                  "tunnel upload overhead")
        let file = try Attachment(name: "fixture.png", bytes: Data([0,1,2]), tunnel: false)
        if mode == "attachBlocked" { space.select(Key(computer: "forge", session: "s-2")) }
        await space.upload(file, target: target)
        try check(space.draft(target) == (mode == "attach" ? "Keep me\n\nAttached file: `/remote/fixture.png`" : "Keep me"),
                  "upload draft or scope")
    case "attention":
        try check(space.filtered(.needs, "").first?.key == key && space.needs.count == 1, "hidden attention lost")
        await space.refresh()
        try check(space.selection == target, "hidden attention closed")
    case "unavailable":
        try check(space.ready && space.detail != nil, "optional catalog broke connection")
    case "cachedOpen":
        await space.open(key)
        try check(space.detail != nil && !space.data.unread.contains(key.orderID) && !space.actionUncertain,
                  "cached session could not record explicit read")
    case "otherDevice", "watchedTurn", "backgroundTurn", "autoReadFailure", "coveredTurn":
        space.readerVisible = true
        await space.open(key)
        try check(!space.data.unread.contains(key.orderID), "explicit read not saved")
        if mode == "backgroundTurn" { space.readerVisible = false }
        if mode == "coveredTurn" { space.chatCovered = true }
        await space.refresh(automatic: true)
        try check(space.data.unread.contains(key.orderID) == (mode != "watchedTurn"), "wrong automatic read")
        try check(space.actionError == nil && space.ready, "passive read blocked actions")
        if mode == "coveredTurn" {
            space.chatCovered = false
            await space.refresh(automatic: true)
            try check(!space.data.unread.contains(key.orderID), "uncovered conversation stayed unread")
        } else if mode == "otherDevice" {
            space.readerVisible = false
            space.readerVisible = true
            await space.refresh(automatic: true)
            try check(!space.data.unread.contains(key.orderID), "return to active session did not mark it read")
        } else if mode == "autoReadFailure" {
            await space.refresh(automatic: true)
            try check(space.data.unread.contains(key.orderID), "automatic read retried")
        }
    case "terminalPlan", "feedback":
        let card = try (space.detail?.prompt).unwrap()
        try check(await space.respond(.feedback(""), to: card, in: target) == (mode == "feedback"), "plan feedback handling")
    case "organize":
        let other = Key(computer: "forge", session: "s-2")
        await space.moveInLane(other, by: 1)
        await space.moveToCategory(other, category: "group")
        try check(space.data.sessions.first?.key == key && space.data.categories.first?.sessions.contains(other.orderID) == true,
                  "lane change or cross-category move lost")
    case "hubActions", "settingsConflict":
        let report = try await space.dashboard().unwrap()
        let applied = await space.changeSetting(.value(.appearance, "light"), base: try report.settings.unwrap(), epoch: space.epoch)
        try check(applied == (mode == "hubActions"), "revision conflict not reported")
    case "resources":
        await space.earlier(target)
        try check(space.detail?.messages.first?.id == "prior", "history anchor")
        for knowledge in [false,true] {
            let entries = await space.files(target, path: ".", knowledge: knowledge)
            try check(entries?.entries.first?.name == "README", "folder")
            let file = await space.file(target, path: "README", knowledge: knowledge)
            try check(file?.content == "sample passage", "file preview")
        }
        let matches = await space.files(target, path: ".", knowledge: false, query: "sample")
        try check(matches?.entries.first?.line == 3, "search")
        try check(await space.activity(target, id: "tool:job-1")?.result?.text == "Passed", "tool detail")
        try check(await space.job(target, id: "t1")?.latestResponse == "Running", "task detail")
    case "hub":
        let report = try await space.dashboard().unwrap()
        try check(report.hub.name == "Lab" && report.schedules.count == 1 && report.notifications.count == 1 &&
                  report.settings?.revision == 3, "gated dashboard")
    case "delegate":
        space.edit("Check explicitly", for: space.oracleTarget)
        await space.submit(space.oracleTarget, delegate: true)
        try check(space.draft(space.oracleTarget).isEmpty, "Oracle deliberate delegate")
    case "oracleQueue", "oracleConfirm":
        let current = try space.oracle.unwrap()
        let action: OracleAction = mode == "oracleQueue" ? .edit(current.messages[0], "Revised") : .confirm(current.messages[1], false)
        try check(await space.manageOracle(action), "Oracle queue and confirmation")
    case "handoff", "handoffFailed", "handoffLate", "handoffTimeout", "handoffQueued", "handoffDone", "handoffIdle",
         "handoffDeadline", "handoffForeground":
        try check(!space.foregroundTurn, "idle session began in handoff")
        space.edit("Next", for: target)
        let direct = Task { await space.submit(target) }
        if mode == "handoffLate" {
            for _ in 0..<100 where !space.sending(target) { try await Task.sleep(for: .milliseconds(5)) }
            try check(space.sending(target), "request missing before selection change")
            space.select(Key(computer: "forge", session: "s-2"))
            space.select(key)
        }
        await direct.value
        try check(space.draft(target).isEmpty, "acceptance did not release the draft")
        if mode == "handoffLate" || mode == "handoffQueued" {
            try check(!space.foregroundTurn, "late or queued response started a handoff")
            return
        }
        try check(space.foregroundTurn, "accepted turn lost on stale idle poll")
        if mode == "handoff" {
            await space.refresh()
            try check(space.foregroundTurn, "second stale idle poll dropped accepted turn")
            await space.refresh()
            try check(space.foregroundTurn, "duplicate accepted revision dropped the foreground menu")
            await space.refresh()
            try check(!space.foregroundTurn, "newer background-only revision did not retire handoff")
            await space.refresh()
            try check(!space.foregroundTurn, "stale duplicate resurrected the menu")
        } else if mode == "handoffIdle" {
            await space.refresh()
            try check(!space.foregroundTurn, "confirmed idle did not clear the handoff")
        } else if mode == "handoffFailed" {
            space.edit("Next", for: target)
            await space.submit(target)
            try check(!space.foregroundTurn && space.draft(target) == "Next", "failed follow-up kept the handoff or lost draft")
        } else if mode == "handoffTimeout" {
            try await Task.sleep(for: .milliseconds(10_300))
            try check(!space.foregroundTurn, "local handoff outlived its deadline")
        } else if mode == "handoffDeadline" {
            clock.now += .milliseconds(9_999)
            try check(space.foregroundTurn && space.detail?.foreground(space.background) == false, "early handoff expiry")
            clock.now += .milliseconds(1)
            try check(!space.foregroundTurn, "expired handoff waited for cleanup")
            // A direct Return must use idle tmux policy and own a new ten seconds,
            // even when the hub repeats the previous acceptance revision.
            space.edit("Next", for: target)
            await space.submit(target)
            try check(try await clock.wake(), "old handoff was not cancelled")
            try check(space.foregroundTurn, "old cleanup erased the replacement")
            clock.now += .seconds(10)
            try check(!space.foregroundTurn, "replacement inherited the wrong deadline")
            space.edit("Next", for: target)
            for enqueue in [true, false] {
                await space.submit(target, enqueue: enqueue, requiresForeground: true)
                try check(space.draft(target) == "Next" && space.failure(target) != nil && !space.blocked(target),
                          "stale turn menu sent or lost the draft")
            }
            try check(!(try await clock.wake()), "replacement timer cancelled before cleanup")
        } else if mode == "handoffForeground" {
            clock.now += .seconds(10)
            try check(space.detail?.foreground(space.background) == true && space.foregroundTurn,
                      "local expiry hid authoritative foreground activity")
            try check(!(try await clock.wake()), "live timer was unexpectedly cancelled")
            try check(space.foregroundTurn, "timer cleanup erased actual foreground activity")
        } else {
            space.select(Key(computer: "forge", session: "s-2"))
            space.select(key)
            await space.loadSelection()
            try check(!space.foregroundTurn, "handoff followed a selection round trip")
        }
    case "handoffRecheck":
        let hub = Hub(endpoint)
        defer { hub.close() }
        _ = try await hub.snapshot()
        let row = try space.detail.unwrap()
        for enqueue in [false, true] {
            // The roster disagrees with detail. Expire the bridge exactly when
            // the passive read returns, before the request can be encoded.
            var rechecked = false
            do {
                try await hub.send(key, content: "Next", enqueue: enqueue, detail: row,
                                   requiresForeground: true, bridgingTurn: { !rechecked }) {
                    rechecked = true
                    return true
                }
                throw Failure(description: "expired choice survived a passive status recheck")
            } catch HubError.changed {
                try check(rechecked, "turn choice rejected before rechecking")
            }
        }
    case "rosterSwitch":
        space.edit("Next", for: target)
        let send = Task { await space.submit(target) }
        for _ in 0..<100 where !space.sending(target) { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.sending(target), "did not begin status reconciliation")
        space.select(Key(computer: "forge", session: "s-2"))
        space.select(key)
        await send.value
        try check(space.draft(target) == "Next" && space.failure(target) != nil && !space.blocked(target),
                  "switching away and back during status reconciliation did not stop the write")
    case "steer", "steerMenuChanged", "steerStale", "steerLegacy", "steerOldHub", "steerLegacyHub", "steerUnknown",
         "steerBridge", "steerBridgeMissing", "tmuxSteer":
        if mode.hasPrefix("steerBridge") {
            space.edit("Next", for: target)
            await space.submit(target)
            try check(space.foregroundTurn && space.detail?.status == "idle", "missing lagging handoff")
        }
        let selected = space.steeringTurnId
        if ["steerLegacy", "steerOldHub", "tmuxSteer", "steerBridgeMissing"].contains(mode) {
            try check(space.steeringIssue != nil, "offered unsafe steering without explaining why")
            if mode == "steerLegacy" || mode == "steerOldHub" {
                let guidance = space.steeringIssue ?? ""
                try check(guidance.contains("Queue") && !guidance.contains("Refresh") && !guidance.contains("Update"),
                          "a refresh or update cannot enable targeted steering on this SDK")
            }
        } else {
            try check(selected == "active-turn" && space.steeringIssue == nil, "did not capture the owner’s turn")
        }
        if mode == "steerMenuChanged" {
            await space.refresh()
            try check(space.steeringTurnId == "successor-turn", "test did not replace the turn while the menu was open")
        }
        space.edit("Next", for: target)
        await space.submit(target, requiresForeground: true, expectedForegroundTurnId: selected)
        if mode == "steer" || mode == "steerBridge" {
            try check(space.draft(target).isEmpty, "guarded steering failed")
        } else {
            try check(space.draft(target) == "Next" && space.failure(target) != nil &&
                      space.blocked(target) == (mode == "steerUnknown"), "unsafe steering or incorrect recovery")
            if mode == "steerLegacyHub" {
                let guidance = space.failure(target) ?? ""
                try check(guidance.contains("Queue") && !guidance.contains("Update"),
                          "a missing Steer route should not promise support after an update")
            }
            if mode == "steerUnknown" { await space.submit(target) }
        }
    case "rosterLag", "noSteer", "blockedDispatch", "backgroundOnly", "queueIdle", "queueRun",
         "tmuxDirect", "tmuxCommand", "tmuxQueue", "queueMissingReceipt", "queueWrongReceipt":
        space.edit(mode == "tmuxCommand" ? "/help" : "Next", for: target)
        let enqueue = mode.hasPrefix("queue") || mode == "tmuxQueue"
        await space.submit(target, enqueue: enqueue)
        if mode == "noSteer" || mode == "blockedDispatch" {
            try check(space.draft(target) == "Next" && space.failure(target) != nil, "lost or silently queued a refused message")
            space.edit("Revised", for: target)
            try check(space.failure(target) == nil, "stale rejection after editing")
        } else if ["queueMissingReceipt", "queueWrongReceipt"].contains(mode) {
            await space.submit(target)
            try check(space.blocked(target) && space.draft(target) == "Next", "replayed uncertain steering")
        } else { try check(space.draft(target).isEmpty, "delivery failed") }
    case "previous":
        let previous = try await space.history(closed: true).first.unwrap()
        await space.reopen(previous, from: space.epoch)
        try check(space.selection?.key?.session == "prev", "previous not opened")
    case "configure":
        let computer = try space.choices.first.unwrap()
        let folders = try await space.directories(computer, path: "~").unwrap()
        let models = await space.models(computer, provider: "copilot")
        try check(models.first?.id == "test" && folders.directories.first?.path == "/src", "provider options unavailable")
        let created = await space.create(computer, cwd: "/src", provider: "copilot", in: space.epoch,
                                         runtime: RuntimeChoice(model: "test", mode: "plan"), terminal: true)
        try check(created, "configured session not started")
    case "unsafe":
        try check(await space.execute(.reorder(["a","a"]), in: target) == nil, "invalid queue")
        try check(await space.execute(.remove("missing"), in: target) == nil, "stale queue ID")
    case "permit", "multi", "form", "plan", "terminal", "stale", "replaced", "pagedAnswer":
        if mode == "pagedAnswer" {
            await space.earlier(target)
            try check(space.detail?.messages.first?.id == "prior", "no history before reply")
        }
        let card = try space.detail?.prompt.unwrap()
        guard let card else { throw Failure(description: "missing request") }
        let choice: Decision
        switch mode {
        case "multi", "pagedAnswer": choice = .choices(["A","B"])
        case "form":
            try check((try? card.encode(.form(["limit": ["4.5"], "local": ["true"]]))) == nil, "fractional integer")
            choice = .form(["limit": ["4"], "local": ["false"]])
        case "plan":
            try check((try? card.encode(.plan("autopilot"))) == nil, "offered only interactive")
            choice = .plan("interactive")
        default:
            try check((try? card.encode(.permission("always"))) == nil, "unoffered permission")
            choice = .permission("once")
        }
        let saved = await space.respond(choice, to: card, in: target)
        try check(saved == !["terminal", "stale", "replaced"].contains(mode), "unsafe or missing reply")
        if mode == "pagedAnswer" {
            try check(space.detail?.messagesStart == 0 && space.detail?.messages.map(\.id) == ["prior", "m-1", "reply"] &&
                      space.detail?.prompt == nil, "answer dropped loaded transcript history")
        }
    case "unread", "refusal":
        space.edit("Unsaved", for: target)
        let saved = await space.markUnread(target)
        if mode == "refusal" {
            try check(!saved && space.selection == target && space.detail != nil && space.actionError != nil && !space.actionUncertain,
                      "returned to list after refusal")
        } else {
            try check(saved && space.selection == nil && space.data.unread.contains(key.orderID), "did not return to list")
            await space.refresh()
            try check(space.selection == nil && space.detail == nil && space.draft(target) == "Unsaved", "poll reopened or lost draft")
            await space.open(key)
            try check(space.selection == target && !space.data.unread.contains(key.orderID), "explicit open left unread")
        }
    case "visibility":
        let group = try space.data.categories.first.unwrap()
        await space.collapse(group)
        try check(space.data.categories.first?.collapsed == true, "collapsed category did not persist")
        await space.visibility(key, hidden: true)
        try check(space.selection == target && !space.filtered(.all, "").contains(where: { $0.key == key }), "hiding changed the open conversation")
        await space.showHidden(true)
        try check(space.filtered(.all, "").contains { $0.key == key }, "show hidden did not update")
    case "idle", "idleHidden":
        space.inspector = mode == "idleHidden" ? .none : .oracle
        space.readerVisible = true
        try check(space.activityTarget(oracle:false) == nil && space.activityTarget(oracle:true) == nil, "burst while idle")
        await space.refresh(automatic: true)
        try check(space.ready && space.selection == target && space.detail != nil, "idle refresh lost state")
    default: throw Failure(description: mode)
    }
}
