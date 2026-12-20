import AgenticKit
import SwiftUI

struct HubAdminConfirmation: Identifiable {
    let id = UUID()
    let title: String
    let message: String
    let button: String
    var destructive = false
    var requiresHub = true
    var folderTarget: Target?
    let perform: @MainActor () async -> Void
}

struct HubAdminMuteSheet: View {
    let space: Workspace
    let mute: HubSessionMute
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(mute.muted ? "Unmute session notifications?" : "Mute session notifications?").font(.headline)
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("\(mute.row.computerName) · \(mute.row.title)")
                    Text("This changes push delivery on all devices for this session. It won’t change your notification scope or dismiss items in the hub.")
                        .foregroundStyle(.secondary)
                    if let error = space.actionError { Notice(text: error) }
                }.frame(maxWidth: .infinity, alignment: .leading)
            }
            HStack {
                Spacer()
                Button("Cancel") { dismiss() }.keyboardShortcut(.cancelAction)
                Button(mute.muted ? "Unmute on Hub" : "Mute on Hub") {
                    Task { if await space.changeSessionMute(mute) { dismiss() } }
                }.disabled(!space.ready || space.busy || space.actionUncertain || space.epoch != mute.epoch)
            }
        }.modifier(AdminLayoutSheet(idealWidth: 540, idealHeight: 400))
    }
}

struct HubAdminSections: View {
    let space: Workspace
    let page: SettingPage
    let report: Overview
    let access: HubAdminAccess
    let reload: @MainActor () async -> Void
    @Environment(SettingsPresentation.self) private var presentation

    private struct Editor: Identifiable {
        let id = UUID()
        let form: HubScheduleForm
        let item: HubSchedule?
    }
    @LocalState private var editor: Editor?
    @LocalState private var computerID: String?

    var body: some View {
        switch page {
        case .alerts:
            HubAdminDevices(space: space, access: access)
            if access.notifications { notices }
        case .schedules where access.scheduler:
            if let editor {
                HubAdminScheduleEditor(space: space, access: access, item: editor.item, form: editor.form,
                                       close: { self.editor = nil }, reload: reload).id(editor.id)
            } else { schedules }
        case .app where access.hosts:
            hosts
        default: EmptyView()
        }
    }

    private var notices: some View {
        V2Card(title: "Notification panel", badge: "This hub") {
            if report.notifications.isEmpty { Text("No notifications.").foregroundStyle(.secondary) }
            ForEach(report.notifications) { notice in
                VStack(alignment: .leading, spacing: 6) {
                    Text(verbatim: notice.title).fontWeight(notice.readAt == nil ? .semibold : .regular)
                    Text(verbatim: notice.body).foregroundStyle(.secondary)
                    HStack {
                        if notice.readAt == nil {
                            Button("Mark Read") {
                                let scope = presentation.scope
                                Task {
                                    guard presentation.scope == scope else { return }
                                    await update(notice, .read)
                                }
                            }
                        }
                        Button("Dismiss…", role: .destructive) {
                            presentation.pending = HubAdminConfirmation(title: "Dismiss this notification on all devices?",
                                message: notice.title, button: "Dismiss", destructive: true) { await update(notice, .dismiss) }
                        }
                    }.controlSize(.small)
                }
            }
        }
    }

    private func update(_ notice: Overview.Notification, _ edit: HubNoticeEdit) async {
        if await space.changeNotification(notice, edit, access: access), access.epoch == space.epoch { await reload() }
    }

    private var schedules: some View {
        let machines = space.choices.filter { $0.options.contains("copilot") }
        return V2Card(title: "Schedules", badge: "This hub") {
            if machines.isEmpty { Text("No responding Copilot computer.").foregroundStyle(.secondary) }
            else {
                HStack(alignment: .bottom) {
                    SettingsChoice(title: "Computer", selection: $computerID, options: machines.map { Optional($0.id) }) { id in
                        machines.first { $0.id == id }?.name ?? "Choose a computer"
                    }
                    Button("New schedule", systemImage: "calendar.badge.plus") {
                        guard let machine = machines.first(where: { $0.id == computerID }) else { return }
                        editor = Editor(form: HubScheduleForm(machine), item: nil)
                    }.fixedSize().disabled(!machines.contains { $0.id == computerID })
                }
                Text("New schedules start paused and ask for permissions and folder trust.").font(.callout).foregroundStyle(.secondary)
            }
            if report.schedules.isEmpty { Text("No schedules on this hub.").foregroundStyle(.secondary) }
            ForEach(report.schedules) { summary in
                Divider()
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(verbatim: summary.name).fontWeight(.medium)
                        Text("\(summary.enabled ? "Enabled" : "Not running") · \(summary.timezone)").foregroundStyle(.secondary)
                    }.frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                    Button("Details & runs") {
                        let scope = presentation.scope
                        Task {
                            guard scope == presentation.scope, let item = await space.scheduleDetails(summary, access: access),
                                  presentation.scope == scope, access.epoch == space.epoch else { return }
                            editor = Editor(form: HubScheduleForm(item), item: item)
                        }
                    }.fixedSize()
                }
            }
        }
        #if DEBUG
        .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
            guard ConnectedSweep.background, event.object as? String == "newSchedule",
                  let machine = machines.first else { return }
            editor = Editor(form: HubScheduleForm(machine), item: nil)
        }
        #endif
    }

    private var hosts: some View {
        let machines = space.data.computers.filter { $0.supportsHostHistory && space.data.current($0.id) }
        return V2Card(title: "Host monitor", badge: "This hub") {
            if report.hosts.isEmpty { Text("No host snapshots reported.").foregroundStyle(.secondary) }
            ForEach(Array(report.hosts.enumerated()), id: \.offset) { _, host in
                VStack(alignment: .leading, spacing: 5) {
                    Text(host.info?.hostname ?? "Host").fontWeight(.semibold)
                    if let cpu = host.latest?.cpuPercent { Text("CPU \(cpu, specifier: "%.1f")%") }
                    if let bytes = host.latest?.memoryUsedBytes {
                        Text("Memory \(ByteCountFormatter.string(fromByteCount: bytes, countStyle: .memory))")
                    }
                }
            }
            ForEach(machines) { machine in
                SettingsDisclosure(title: "\(machine.name) · Last 24 hours") {
                    HubAdminHistory(space: space, access: access, machine: machine)
                }.id(space.launchTarget(machine))
            }
        }
    }
}

private struct HubAdminDevices: View {
    let space: Workspace
    let access: HubAdminAccess
    @Environment(SettingsPresentation.self) private var presentation
    @Environment(\.settingsPageVisible) private var visible
    @LocalState private var devices: [HubPushDevice]?
    @LocalState private var edits = [String: String]()
    @LocalState private var request = UUID()

    var body: some View {
        V2Card(title: "Web Push devices", badge: "This hub") {
            Text("Enroll devices in their browser. Revoking push doesn’t sign out the device or remove its hub access.")
                .font(.callout).foregroundStyle(.secondary)
            if devices?.isEmpty == true { Text("No enrolled devices.") }
            ForEach(devices ?? []) { device in
                let label = edits[device.id] ?? device.label
                Divider()
                VStack(alignment: .leading, spacing: 8) {
                    Text(verbatim: device.id).font(.caption.monospaced()).textSelection(.enabled)
                    HStack {
                        TextField("Device label", text: Binding(get: { edits[device.id] ?? device.label },
                            set: { edits[device.id] = $0 == device.label ? nil : $0 }))
                        Button("Rename…") { confirm(device, .rename(label), "Rename to “\(label)”") }
                            .fixedSize().disabled(!HubPushDevice.validLabel(label) || label == device.label)
                    }
                    HStack {
                        Text(device.generic ? "Generic text" : "Detailed text")
                        Spacer()
                        let verb = device.generic ? "Show Details" : "Use Generic Text"
                        Button(verb + "…") { confirm(device, .generic(!device.generic), verb) }
                        Button("Revoke…", role: .destructive) { confirm(device, .revoke, "Revoke Push", revoke: true) }
                    }.disabled(edits[device.id] != nil)
                }.controlSize(.small)
            }
            HStack {
                Button("Reload devices", systemImage: "arrow.clockwise") { request = UUID() }.disabled(!edits.isEmpty)
                if !edits.isEmpty {
                    Button("Revert labels") { edits.removeAll() }
                }
                if space.acting { ProgressView().controlSize(.small) }
            }.controlSize(.small)
        }.disabled(!space.ready || space.busy || space.actionUncertain || space.epoch != access.epoch)
            .preference(key: SettingsEdits.self, value: !edits.isEmpty)
            .task(id: request) {
                guard visible, !Task.isCancelled, space.epoch == access.epoch else { return }
                let result = await space.pushDevices(access)
                guard !Task.isCancelled, space.epoch == access.epoch else { return }
                devices = result
            }
    }

    private func confirm(_ device: HubPushDevice, _ edit: HubDeviceEdit, _ verb: String, revoke: Bool = false) {
        let note = revoke ? "Push will stop. Browser and hub access stay unchanged." :
            "This affects only this browser’s notifications."
        presentation.pending = HubAdminConfirmation(title: "\(verb) for “\(device.label)”?", message: "\(device.id)\n\(note)",
                                       button: revoke ? "Revoke Push" : "Apply", destructive: revoke) {
            if await space.changePushDevice(device, edit, access: access), access.epoch == space.epoch {
                edits[device.id] = nil
                request = UUID()
            }
        }
    }
}

private struct HubAdminHistory: View {
    let space: Workspace
    let access: HubAdminAccess
    let machine: Computer
    @Environment(\.settingsPageVisible) private var visible
    @LocalState private var minutes: [HubMinute]?
    @LocalState private var request = UUID()
    @LocalState private var offset = 0

    var body: some View {
        let rows = (minutes ?? []).reversed().dropFirst(offset).prefix(20)
        VStack(alignment: .leading, spacing: 12) {
            Text("Minute averages · Local time · Missing readings are shown as —")
                .font(.caption).foregroundStyle(.secondary)
            HStack {
                Button("Reload") { request = UUID() }
                if space.acting { ProgressView() }
                Spacer()
                if let minutes, !minutes.isEmpty {
                    Text("\(offset + 1)–\(offset + rows.count) of \(minutes.count)")
                    Button("Newer") { offset = max(0, offset - 20) }.disabled(offset == 0)
                    Button("Older") { offset += 20 }.disabled(offset + 20 >= minutes.count)
                }
            }.controlSize(.small)
            if minutes?.isEmpty == true { Text("No history reported.") }
            ForEach(Array(rows)) { row in
                Divider()
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        if let date = row.date { Text(date, format: .dateTime.month().day().hour().minute()) }
                        Text("· Samples: \(row.samples)").foregroundStyle(.secondary)
                    }
                    Text("CPU: \(cpu(row)) · Memory: \(bytes(row.memoryUsedBytes))")
                    Text("In/s: \(bytes(row.netRxBytesPerSec)) · Out/s: \(bytes(row.netTxBytesPerSec))")
                }.monospacedDigit()
            }
        }.task(id: request) {
            guard visible, !Task.isCancelled, access.epoch == space.epoch, space.data.current(machine.id) else { return }
            let result = await space.hostHistory(machine, access: access)
            guard !Task.isCancelled, access.epoch == space.epoch else { return }
            minutes = result
            offset = 0
        }
    }

    private func cpu(_ row: HubMinute) -> String {
        row.cpuPercent.map { String(format: "%.1f%%", $0.avg) } ?? "—"
    }

    private func bytes(_ metric: HubMinute.Metric?) -> String {
        guard let metric, let value = Int64(exactly: metric.avg.rounded()) else { return "—" }
        return ByteCountFormatter.string(fromByteCount: value, countStyle: .memory)
    }
}
