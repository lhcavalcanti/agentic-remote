import AgenticKit
import SwiftUI

struct HubAdminScheduleEditor: View {
    let space: Workspace
    let access: HubAdminAccess
    let item: HubSchedule?
    @LocalState var form: HubScheduleForm
    let close: @MainActor () -> Void
    let reload: @MainActor () async -> Void
    @Environment(SettingsPresentation.self) private var presentation
    @Environment(\.settingsPageVisible) private var visible
    @LocalState private var history = false
    @LocalState private var page: HubRunPage?
    @LocalState private var offset = 0
    @LocalState private var manual: HubScheduleRun?

    private var available: Bool {
        space.ready && !space.busy && !space.actionUncertain && space.epoch == access.epoch
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(item?.name ?? "New schedule").font(.title2.bold()).lineLimit(1)
                    .help(item?.name ?? "New schedule")
                    .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                if let item {
                    Text(item.archived ? "Archived" : item.enabled ? "Enabled" : "Paused").fixedSize()
                    Text("Revision \(item.revision)").foregroundStyle(.secondary).fixedSize()
                }
                Button("Back", systemImage: "chevron.left") {
                    guard editable, changed else { close(); return }
                    presentation.pending = HubAdminConfirmation(title: "Discard schedule changes?",
                        message: "Return to the schedule list without saving your edits.",
                        button: "Discard", destructive: true, requiresHub: false) { close() }
                }.fixedSize()
            }
            if item != nil {
                V2Tabs(options: [false, true], selection: $history) { $0 ? "Run history" : "Details" }
                    .disabled(space.busy)
            }
            if history, let item {
                runList(item)
            } else {
                details
                HStack {
                    if let item {
                        if item.archived {
                            Button("Delete…", role: .destructive) { confirm(item, .delete, "Delete") }
                            Button("Restore Paused…") { confirm(item, .restore, "Restore Paused") }
                        } else {
                            Button("Archive…") { confirm(item, .archive, "Archive") }.disabled(editable && changed)
                            if item.enabled {
                                Button("Pause…") { confirm(item, .pause, "Pause") }
                            } else if item.canLaunch {
                                Button("Resume…") { confirm(item, .resume, "Resume") }
                                    .disabled(changed || !item.canResume)
                            }
                            if item.canLaunch {
                                Button("Run Now…") { confirmManual(item) }.disabled(changed)
                            }
                        }
                    }
                    Spacer()
                    if editable {
                        Button(item == nil ? "Create Paused…" : "Save Changes…") { confirmSave(form) }
                            .disabled(!form.validForSave(editing: item) || !changed)
                    }
                }.controlSize(.small).disabled(!available)
            }
        }.preference(key: SettingsEdits.self, value: editable && changed)
        #if DEBUG
        .background {
            if ConnectedSweep.background { ConnectedSweep.ScheduleDraftProbe(form: $form) }
        }
        #endif
    }

    private var editable: Bool {
        guard let item else { return true }
        return !item.enabled && !item.archived && item.supportsEditing
    }

    private var changed: Bool {
        guard let item else { return true }
        return form.changed(from: item)
    }

    private var details: some View {
        VStack(alignment: .leading, spacing: 14) {
            V2Card(title: "Target", badge: "This hub") {
                detail("Computer", form.computerId)
                if let item {
                    detail("Folder", item.target.folder)
                    detail("Runtime", "\(item.target.provider) · \(item.target.mode) · \(item.workspace)")
                    detail("Permissions / trust", "\(item.target.permissionPolicy) / \(item.target.folderTrust)")
                    detail("Runtime limit", "\(item.maxRuntimeMin) minutes")
                    detail("Catch-up / overlap / notify", "\(item.catchUp) / \(item.overlap) / \(item.notify)")
                } else {
                    field("Folder", $form.folder)
                    Text("Copilot · Interactive · Checkout · Ask for permissions and folder trust · 60 minute limit. Skips missed and overlapping runs. Notifies on attention.")
                        .font(.caption).foregroundStyle(.secondary)
                }
            }
            if editable {
                V2Card(title: "Schedule") {
                    field("Name", $form.name)
                    recurrenceFields.controlSize(.small)
                    VStack(alignment: .leading, spacing: 5) {
                        Text("Prompt").font(.callout.weight(.medium))
                        TextField("Prompt", text: $form.prompt, axis: .vertical).lineLimit(3...8)
                    }
                }
                Text("Saving keeps this schedule paused. Resume separately to run it on the hub.")
                    .font(.callout).foregroundStyle(.secondary)
            } else if let item {
                V2Card(title: "Schedule") {
                    detail("Repeat", item.recurrence.summary(in: item.timezone))
                    Text(verbatim: item.prompt).textSelection(.enabled).fixedSize(horizontal: false, vertical: true)
                }
                if !item.supportsEditing {
                    Text("Editing requires a verified computer pairing, a supported recurrence and a Copilot checkout in Interactive or Plan mode with Ask permissions and folder trust.")
                } else if item.enabled {
                    Text("Pause before editing. Pausing does not stop a run in progress.")
                }
            }
            if item?.overlap == "replace" {
                Text("Run Now and Resume are unavailable because this policy can stop other runs.")
            }
        }.frame(maxWidth: .infinity, alignment: .leading).disabled(space.busy)
    }

    private func field(_ title: String, _ value: Binding<String>, example: String? = nil) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(title).font(.callout.weight(.medium))
            TextField(title, text: value, prompt: Text(example ?? title))
        }
    }

    private func detail(_ label: String, _ value: String) -> some View {
        ViewThatFits(in: .horizontal) {
            LabeledContent(label, value: value)
            VStack(alignment: .leading, spacing: 4) {
                Text(label).font(.caption).foregroundStyle(.secondary)
                Text(verbatim: value).fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    @ViewBuilder private var recurrenceFields: some View {
        SettingsChoice(title: "Repeat", selection: $form.frequency,
                       options: ["once", "hourly", "daily", "weekdays", "weekly", "cron"]) {
            $0 == "hourly" ? "Hourly window" : $0.capitalized
        }
        field("IANA time zone", $form.timezone, example: "America/Los_Angeles")
        switch form.frequency {
        case "once":
            let zone = TimeZone(identifier: form.timezone)
            DatePicker(zone == nil ? "Run at (UTC)" : "Run at", selection: $form.onceAt)
                .datePickerStyle(.compact)
                .environment(\.timeZone, zone ?? .gmt)
            if form.onceAt <= .now, form.timingError(editing: item) == nil {
                Text("This occurrence has passed. Set a future date to resume.")
            }
        case "hourly":
            field("Interval (minutes)", $form.intervalMinutes)
            HStack {
                field("Window start", $form.windowStart, example: "00:00")
                field("Window end", $form.windowEnd, example: "24:00")
            }
            Text("Blank means all day. An earlier end crosses midnight; the end is excluded.")
                .font(.caption).foregroundStyle(.secondary)
        case "cron":
            field("Cron expression", $form.expression, example: "0 9 * * MON-FRI")
            Text("Minute · Hour · Day of month · Month · Day of week").font(.caption).foregroundStyle(.secondary)
        default:
            field("Time (HH:mm)", $form.time)
            if form.frequency == "weekly" {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 65), alignment: .leading)], spacing: 8) {
                    ForEach(HubSchedule.Recurrence.dayLabels.indices, id: \.self) { day in
                        Toggle(HubSchedule.Recurrence.dayLabels[day], isOn: Binding(
                            get: { form.days.contains(day) },
                            set: { selected in
                                form.days.removeAll { $0 == day }
                                if selected { form.days.append(day); form.days.sort() }
                            }))
                    }
                }
            }
        }
        if let error = form.timingError(editing: item) {
            Text(verbatim: error).foregroundStyle(.orange).font(.callout)
        } else if ["hourly", "cron"].contains(form.frequency) {
            Text("The hub checks calendar dates and 15-minute spacing, including daylight-saving changes.")
                .font(.caption).foregroundStyle(.secondary)
        }
    }

    private func confirmSave(_ draft: HubScheduleForm) {
        presentation.pending = HubAdminConfirmation(title: item == nil ? "Create a paused schedule?" : "Save this paused schedule?",
            message: "\(draft.name) · \(draft.computerId) · \(draft.folder)\n\(draft.recurrence.summary(in: draft.timezone))\nThis stores the prompt on the hub without starting work.",
            button: item == nil ? "Create Paused" : "Save Changes") {
                if await space.saveSchedule(draft, editing: item, access: access) { await finish() }
            }
    }

    private func confirm(_ item: HubSchedule, _ control: HubScheduleControl, _ verb: String) {
        let note = switch control {
        case .resume: "The hub will start sessions even when this Mac is closed. Permissions and trust stay set to Ask. Catch-up: \(item.catchUp). Overlap: \(item.overlap)."
        case .restore: "This will restore the schedule in a paused state."
        case .pause, .archive: "This prevents future runs. Work already in progress may continue."
        case .delete: "Permanently delete this archived schedule and its entire run history? This cannot be undone."
        }
        presentation.pending = HubAdminConfirmation(title: "\(verb) “\(item.name)”?",
            message: "\(item.target.computerId) · \(item.target.folder)\n\(item.recurrence.summary(in: item.timezone))\n\(note)",
            button: verb, destructive: control == .delete) {
                if await space.controlSchedule(item, control, access: access) { await finish() }
            }
    }

    private func confirmManual(_ item: HubSchedule) {
        let overlap = item.overlap == "queue" ? "It may queue behind an existing run." : "If another run is active, this run may be skipped."
        presentation.pending = HubAdminConfirmation(title: "Run “\(item.name)” now?",
            message: """
            \(item.target.computerId) · \(item.target.folder)
            Mode: \(item.target.mode) · Model: \(item.target.model ?? "default") · Effort: \(item.target.effort ?? "default") · Context: \(item.target.context ?? "default")
            Submit the saved prompt once to Copilot without changing the schedule. Permissions and trust: Ask. \(overlap)
            The hub will only run revision \(item.revision). If the schedule changes first, review it again.
            """, button: "Run Now") {
                if let run = await space.runScheduleNow(item, access: access) {
                    manual = run
                    history = true
                }
            }
    }

    private func finish() async {
        guard space.epoch == access.epoch else { return }
        close()
        await reload()
    }

    @ViewBuilder private func runList(_ item: HubSchedule) -> some View {
        V2Card(title: "Run history", badge: "This hub") {
            if let manual {
                Text("Manual run \(manual.id) · Initial status: \(manual.status)").textSelection(.enabled)
            }
            if page?.runs.isEmpty == true { Text("No runs reported.") }
            ForEach(page?.runs ?? []) { run in
                Divider()
                VStack(alignment: .leading, spacing: 6) {
                    Text("\(run.status) · \(run.trigger) · \(run.computerId)").font(.headline)
                    Text(verbatim: run.occurrenceAt).font(.caption.monospaced())
                    if let session = run.sessionId { Text("Session: \(session)").textSelection(.enabled) }
                    if let note = run.error ?? run.summary { Text(verbatim: note).textSelection(.enabled) }
                    if run.outcomeUnknown == true { Text("Outcome unknown. Work may still be running.").foregroundStyle(.orange) }
                    HStack {
                        if run.canStop { Button("Request Stop…") { confirmRun(item, run, .stop) } }
                        if run.canAbandon { Button("Abandon…", role: .destructive) { confirmRun(item, run, .abandon) } }
                    }
                }
            }
        }.disabled(!available).task { if visible { await load(item, offset: 0) } }
        HStack {
            Button("Reload") { Task { await load(item, offset: 0) } }
            if space.acting { ProgressView().controlSize(.small) }
            Spacer()
            if let page, page.total > 0 { Text("\(offset + 1)–\(offset + page.runs.count) of \(page.total)") }
            Button("Previous") { Task { await load(item, offset: max(0, offset - 25)) } }.disabled(offset == 0)
            Button("Next") {
                if let next = page?.nextOffset { Task { await load(item, offset: next) } }
            }.disabled(page?.nextOffset == nil)
        }.controlSize(.small).disabled(!available)
    }

    private func load(_ item: HubSchedule, offset: Int) async {
        let scope = presentation.scope
        if visible, !Task.isCancelled, available, let result = await space.scheduleHistory(item, offset: offset, access: access),
           !Task.isCancelled, scope == presentation.scope, access.epoch == space.epoch {
            self.offset = offset
            page = result
        }
    }

    private func confirmRun(_ item: HubSchedule, _ run: HubScheduleRun, _ control: HubRunControl) {
        let verb = control == .stop ? "Request Stop" : "Abandon Run"
        let note = control == .stop ? "A stop request does not prove that work has ended." :
            "This releases the slot permanently without stopping the work. Inspect the computer; other runs may start."
        let scope = presentation.scope
        presentation.pending = HubAdminConfirmation(title: "\(verb) for “\(item.name)”?",
            message: "\(run.computerId) · \(run.occurrenceAt)\n\(note)", button: verb, destructive: true) {
                if await space.controlRun(run, control, access: access), presentation.scope == scope { await load(item, offset: offset) }
            }
    }
}
