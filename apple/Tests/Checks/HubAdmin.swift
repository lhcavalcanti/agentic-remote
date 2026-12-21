import Foundation
import AgenticKit

@MainActor private final class RunControlChannel: SignedChannel {
    let origin: Origin
    let network = URLSession(configuration: .ephemeral)
    var stopTimeout: TimeInterval?

    init(_ origin: Origin) { self.origin = origin }
    func close() { network.invalidateAndCancel() }
    func perform(_ call: HubCall) async throws -> (Data, HTTPURLResponse) {
        let url = try call.request.url.unwrap()
        guard url.host == "127.0.0.1", url.port == origin.url.port else { throw HubError.invalidOrigin }
        if url.path.hasSuffix("/stop") { stopTimeout = call.request.timeoutInterval }
        let (data, reply) = try await network.data(for: call.request)
        return (data, try (reply as? HTTPURLResponse).unwrap())
    }
}

@MainActor
func hubAdminChecks(_ endpoint: Origin, _ mode: String) async throws {
    let space = Workspace(sample: false)
    let channel = mode == "stopTimeout" ? RunControlChannel(endpoint) : nil
    if let channel {
        space.beginConnection(client: Hub(signedIn: channel))
        await space.refresh()
    } else {
        await space.connect(endpoint)
    }
    defer { space.disconnect() }
    let epoch = space.epoch
    let report = try await space.dashboard().unwrap()
    let access = try HubAdminAccess(report, epoch: epoch).unwrap()
    switch mode {
    case "mute", "unmute", "muteChanged", "sessionChanged", "repaired", "muteOldHub", "muteReplaced":
        let row = try space.data.sessions.first.unwrap()
        let before = try await space.sessionMute(row, epoch: epoch).unwrap()
        try check(before.muted == (mode == "unmute"), "wrong session or computer in mute key")
        let applied = await space.changeSessionMute(before)
        try check(applied == ["mute", "unmute"].contains(mode), "changed stale mute state")
        if mode == "muteOldHub" || mode == "muteReplaced" {
            try check(!space.actionUncertain && space.actionError != nil, "missing definite mute refusal")
            if mode == "muteOldHub" {
                try check(space.actionError?.contains("Update") == true, "old hub mute did not explain the required update")
            }
        }
        if applied {
            let allowed = await space.allowsSessionNotification([row.key], epoch: epoch)
            try check(allowed == before.muted, "local alert ignored hub mute")
        }
    case "rename", "generic", "revoke", "deviceChanged", "badAck", "newHub":
        let device = try await space.pushDevices(access).unwrap().first.unwrap()
        if mode == "newHub" { await space.connect(endpoint) }
        let edit: HubDeviceEdit = mode == "rename" ? .rename("Study") : mode == "generic" ? .generic(true) : .revoke
        let applied = await space.changePushDevice(device, edit, access: access)
        try check(applied == ["rename", "generic", "revoke"].contains(mode), "unexpected device mutation")
        try check(space.actionUncertain == (mode == "badAck"), "unconfirmed revoke treated as success")
    case "read", "dismiss", "noticeChanged", "flagChanged", "profileChanged":
        let notice = try report.notifications.first.unwrap()
        let applied = await space.changeNotification(notice, mode == "read" ? .read : .dismiss, access: access)
        try check(applied == ["read", "dismiss"].contains(mode), "notification identity or flag changed")
    case "optOut", "disabled":
        let machine = try space.choices.first.unwrap()
        try check(!access.notifications && !access.scheduler && !access.hosts, "previews defaulted on")
        try check(await space.hostHistory(machine, access: access) == nil, "unauthorized host history")
        var form = HubScheduleForm(machine)
        form.folder = "/workspace"
        form.name = "Morning"
        form.prompt = "Review the index."
        form.timezone = "UTC"
        try check(await !space.saveSchedule(form, editing: nil, access: access), "unauthorized create")
    case "history", "unsupportedHost", "badHistory":
        let machine = try space.choices.first.unwrap()
        let minutes = await space.hostHistory(machine, access: access)
        if mode == "history" {
            try check(minutes?.count == 2 && minutes?.first?.cpuPercent?.avg == 42 &&
                      minutes?.last?.cpuPercent == nil, "missing samples became zeroes")
        } else { try check(minutes == nil, "accepted unsupported telemetry") }
    case "create", "badCreate", "badTime", "newPairing", "once", "hourly", "weekly", "cron", "weekdays", "invalidRecurrences":
        var form = try HubScheduleForm(space.choices.first.unwrap())
        form.folder = "/workspace"
        form.name = "Morning"
        form.prompt = "Review the index."
        form.timezone = "UTC"
        form.time = mode == "badTime" ? "24:00" : "08:30"
        switch mode {
        case "once":
            form.frequency = "once"
            form.onceAt = try Date("2099-05-01T15:00:00Z", strategy: .iso8601)
            try check(form.recurrence.summary(in: "Asia/Kolkata").contains("20:30"), "confirmation not in requested zone")
            form.timezone = "Asia/Kolkata"
        case "weekly":
            form.frequency = "weekly"
            form.days = [0, 2, 6]
        case "weekdays": form.frequency = "weekdays"
        case "hourly":
            form.frequency = "hourly"
            form.intervalMinutes = "45"
            form.windowStart = "21:00"
            form.windowEnd = "04:30"
        case "cron":
            form.frequency = "cron"
            form.expression = "0,30 8-17 * JAN-MAR MON-FRI"
        case "invalidRecurrences":
            form.frequency = "weekly"
            for days in [[], [1, 1], [-1], [7]] {
                form.days = days
                try check(!form.valid, "invalid weekday list")
            }
            form.frequency = "hourly"
            for minutes in ["", "1.5", "0", "14", "1439", "1441"] {
                form.intervalMinutes = minutes
                try check(!form.valid, "invalid interval or midnight spacing")
            }
            form.intervalMinutes = "45"
            form.windowStart = "24:00"
            try check(!form.valid, "invalid window start")
            form.windowStart = "10:00"
            form.windowEnd = "24:00"
            try check(form.valid, "24:00 window end rejected")
            form.frequency = "once"
            form.onceAt = .distantPast
            try check(!form.valid, "past schedule")
            form.frequency = "cron"
            for text in ["* * * * *", "60 0 * * *", "0 0 * *", "*/0 * * * *", "0 9 * * FRI-MON", "0 9 * BAD 5"] {
                form.expression = text
                try check(!form.valid, "invalid cron \(text)")
            }
            form.expression = "*/15 * * * *"
            try check(form.valid, "valid cron step rejected")
            form.timezone = "+04:00"
            try check(!form.valid, "non-IANA timezone")
            return
        default: break
        }
        let applied = await space.saveSchedule(form, editing: nil, access: access)
        try check(applied == !["badTime", "badCreate", "newPairing"].contains(mode), "unsafe schedule creation")
        try check(space.actionUncertain == (mode == "badCreate"), "unconfirmed target accepted")
    default:
        let summary = try report.schedules.first.unwrap()
        let item = try await space.scheduleDetails(summary, access: access).unwrap()
        switch mode {
        case "editWeekly", "editHourly", "editCron", "pastOnce", "preserveWeekly", "preserveWindow", "pastOnceZone":
            var form = HubScheduleForm(item)
            try check(!form.changed(from: item), "unchanged recurrence would be rewritten")
            if mode == "pastOnce" {
                try check(form.recurrence.summary(in: "America/Los_Angeles").contains("09:30"),
                          "fractional one-time date lost local time")
            }
            switch mode {
            case "editWeekly": form.days = [2, 4]
            case "editHourly": form.windowEnd = "24:00"
            case "editCron": form.expression = "0 8 * * MON"
            case "pastOnceZone": form.timezone = "UTC"
            default: form.prompt = "New prompt."
            }
            try check(form.changed(from: item), "recurrence change not detected")
            let applied = await space.saveSchedule(form, editing: item, access: access)
            try check(applied == (mode != "pastOnceZone"), "schedule fields lost or invalid past trigger written")
        case "manual", "manualEnabled", "manualStale", "manualRace", "manualOlder", "manualUnsafe", "manualTrust", "manualClaude", "manualArchived",
             "manualOwner", "manualWrong", "manualLost", "manualReplace", "manualExpired", "manualOptOut":
            let run = await space.runScheduleNow(item, access: access)
            if ["manual", "manualEnabled"].contains(mode) {
                try check(run?.status == "missed", "manual run misreported")
            } else { try check(run == nil, "accepted an unconfirmed manual run") }
            if ["manualRace", "manualOlder"].contains(mode) {
                try check(space.actionError != nil, "failed to surface a refused conditional run")
            }
            try check(space.actionUncertain == ["manualWrong", "manualLost"].contains(mode), "unsafe manual retry")
            if space.actionUncertain {
                try check(await space.runScheduleNow(item, access: access) == nil, "uncertain manual run replayed")
            }
        case "delete", "deleteActive", "deleteStale", "deleteUnknown", "deleteConflict":
            let applied = await space.controlSchedule(item, .delete, access: access)
            try check(applied == (mode == "delete"), "unexpected schedule deletion")
            try check(space.actionUncertain == (mode == "deleteUnknown"), "invalid delete receipt")
        case "update", "staleRevision", "unsafe", "wrongTarget", "badUpdate", "changedOptIn":
            var form = HubScheduleForm(item)
            form.prompt = "New prompt."
            let applied = await space.saveSchedule(form, editing: item, access: access)
            try check(applied == (mode == "update"), "schedule edit escaped revision or permission fence")
            try check(space.actionUncertain == (mode == "badUpdate"), "unconfirmed edit accepted")
        case "resume", "pause", "archive", "restore", "unsafeResume", "pastOnceResume", "resumeAlias":
            let operation: HubScheduleControl = switch mode {
            case "pause": .pause
            case "archive": .archive
            case "restore": .restore
            default: .resume
            }
            let applied = await space.controlSchedule(item, operation, access: access)
            try check(applied == !["unsafeResume", "pastOnceResume"].contains(mode), "unsafe or failed schedule control")
        case "runs", "stop", "stopTimeout", "stopOffline", "abandon", "abandonOffline", "abandonAbsent", "abandonChanged",
             "abandonWrong", "changedRun", "wrongPage", "knownOutcome":
            let page = await space.scheduleHistory(item, offset: 0, access: access)
            if mode == "wrongPage" {
                try check(page == nil, "mixed schedule history")
                return
            }
            let run = try page.unwrap().runs.first.unwrap()
            if mode == "runs" {
                let offset = try page.unwrap().nextOffset.unwrap()
                let next = await space.scheduleHistory(item, offset: offset, access: access)
                try check(next?.runs.first?.id == "last" && next?.nextOffset == nil, "missed next page")
            } else {
                let abandon = mode.hasPrefix("abandon") || mode == "knownOutcome"
                let applied = await space.controlRun(run, abandon ? .abandon : .stop, access: access)
                if let channel {
                    try check((channel.stopTimeout ?? 0) > 15, "Stop timed out before the remote cancellation budget")
                }
                try check(applied == ["stop", "stopTimeout", "abandon", "abandonOffline", "abandonAbsent"].contains(mode),
                          "wrong run control result for \(mode)")
                try check(space.actionUncertain == (mode == "abandonWrong"), "unconfirmed abandonment accepted")
            }
        default: throw Failure(description: mode)
        }
    }
}
