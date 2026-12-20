import SwiftUI
import AgenticKit

struct JobActions: View {
    let space: Workspace
    let target: Target
    let job: Background.Job
    @LocalState private var expanded: Background.Job?
    @LocalState private var confirm = false
    var body: some View {
        HStack {
            if let row = space.detail, space.data.capability(row)?.supportsBackgroundTaskDetails == true {
                Button("Details") {
                    Task {
                        guard let result = await space.job(target, id: job.id),
                              result.startedAt == job.startedAt, result.status == job.status,
                              space.background?.tasks.contains(where: { $0.identity == job.identity }) == true else { return }
                        expanded = result
                    }
                }
                    .sampleFrame("details-" + job.id)
            }
            if job.cancellable {
                Button("Stop task…", role: .destructive) { confirm = true }
                    .sampleFrame("stop-" + job.id)
                    .popover(isPresented: $confirm) {
                        VStack(alignment: .leading, spacing: 12) {
                            Text("Stop this task?").font(.headline)
                            Text(verbatim: job.description).lineLimit(5).sampleFrame("confirm-" + job.id)
                            HStack {
                                Button("Keep running") { confirm = false }.keyboardShortcut(.cancelAction)
                                Button("Stop task", role: .destructive) {
                                    confirm = false
                                    Task { await space.execute(.cancelTask(job.identity), in: target) }
                                }
                            }
                        }.padding(14).frame(width: 320).v2Surface()
                    }
            }
        }.controlSize(.small).disabled(!space.ready || space.busy || space.refreshing || space.actionUncertain)
        if let expanded {
            MessageText(text: expanded.result ?? expanded.error ?? expanded.latestResponse ?? expanded.description, markdown: false)
                .sampleFrame("expanded-" + job.id)
        }
    }
}

struct SharedConfirmation {
    let title: String
    let edit: SharedEdit
    let base: HubSettings
    let epoch: UUID
}

extension HubSetting {
    var label: String {
        switch self {
        case .appearance: "Web appearance"
        case .notificationScope: "Notification scope"
        case .oracleResponseStyle: "Oracle response style"
        case .sessionSort: "Session order"
        case .statusline: "Status line"
        }
    }
}

struct HubReportSettings: View {
    let space: Workspace
    let page: SettingPage
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.settingsPageVisible) private var visible
    @Environment(SettingsPresentation.self) private var presentation
    @LocalState private var snapshot: (epoch: UUID, report: Overview)?
    @LocalState private var request = UUID()
    @LocalState private var editing = false

    private struct Read: Equatable {
        let epoch: UUID
        let revision: Int?
        let request: UUID
        let visible: Bool
    }

    private var report: Overview? { snapshot?.epoch == space.epoch ? snapshot?.report : nil }
    private var stale: Bool { report != nil && report?.settings?.revision != space.data.settings?.revision }
    private var title: String {
        switch page {
        case .alerts: "Hub notifications"
        case .schedules: "Scheduler"
        case .appearance: "Panel availability"
        default: "Hub health"
        }
    }

    var body: some View {
        let read = Read(epoch: space.epoch, revision: space.data.settings?.revision, request: request, visible: visible)
        VStack(alignment: .leading, spacing: 12) {
            V2Card(title: title, badge: "This hub") {
                HStack {
                    if let report {
                        Text("\(report.hub.name) · v\(report.hub.version)")
                            .lineLimit(2).truncationMode(.middle).sampleFrame("settingsHealth")
                    } else if space.acting {
                        ProgressView().controlSize(.small)
                        Text("Checking hub…")
                    } else {
                        Text("Reload to check this hub.").foregroundStyle(Palette(scheme).muted)
                    }
                    Spacer(minLength: 4)
                    Button("Reload", systemImage: "arrow.clockwise") { reload() }
                        .controlSize(.small).fixedSize().sampleFrame("settingsReload")
                }
                if let report {
                    if page == .app { health(report) }
                    if stale {
                        Notice(text: "Hub settings changed. Review any unsaved edits, then refresh the workspace and reload.")
                    } else if let settings = report.settings {
                        switch page {
                        case .appearance:
                            preview("Notification panel", "notificationPanel", settings, report.flags.notificationCenter)
                            preview("Scheduler", "schedulerView", settings, report.flags.scheduler)
                            preview("Host monitor", "hostMonitorView", settings, report.flags.hostMonitor)
                            Text("These choices sync across devices. They change panel visibility, not permissions or running work.")
                                .font(.caption).foregroundStyle(.secondary)
                        case .schedules:
                            Text("Running or resuming a schedule always needs your confirmation.").foregroundStyle(.secondary)
                        default: EmptyView()
                        }
                    } else { Text("Shared settings aren’t available on this hub.").foregroundStyle(.secondary) }
                }
            }
            if page != .appearance, let report, let access = HubAdminAccess(report, epoch: read.epoch), !stale || editing {
                HubAdminSections(space: space, page: page, report: report, access: access) {
                    editing = false
                    request = UUID()
                }
                    .id(report.settings?.revision)
                    .disabled(stale)
                    .onPreferenceChange(SettingsEdits.self) { [editing = $editing] in editing.wrappedValue = $0 }
            }
        }
        .task(id: read) {
            guard [.app, .alerts, .schedules, .appearance].contains(page), read.visible, !editing, !Task.isCancelled,
                  space.ready, !space.busy, !space.actionUncertain, read.epoch == space.epoch else { return }
            let value = await space.dashboard()
            guard read.epoch == space.epoch, !Task.isCancelled, read.request == request else { return }
            snapshot = value.map { (read.epoch, $0) }
            if let value { presentation.schedulerSupported = value.flags.scheduler }
        }
    }

    private func reload() {
        if editing {
            presentation.pending = HubAdminConfirmation(title: "Reload and discard edits?",
                message: "Reloading replaces the unsaved changes on this page with the latest hub data.",
                button: "Discard & reload", destructive: true) {
                    snapshot = nil
                    editing = false
                    request = UUID()
                }
        } else { request = UUID() }
    }

    @ViewBuilder private func health(_ report: Overview) -> some View {
        ForEach(space.data.computers) { machine in
            let online = space.data.current(machine.id)
            LabeledContent {
                Label(online ? "Online" : "Offline", systemImage: online ? "checkmark.circle" : "network.slash")
                    .foregroundStyle(online ? Palette(scheme).green : Palette(scheme).muted)
            } label: { Text(verbatim: machine.name).lineLimit(2) }
        }
        SettingsDisclosure(title: "Connection & access") {
            if let address = space.address { Text(verbatim: address.absoluteString).textSelection(.enabled) }
            if let settings = report.settings { Text("Synced settings · Revision \(settings.revision)") }
            Text("The hub controls availability. Showing a panel doesn’t grant access, start a schedule or grant permissions.")
                .foregroundStyle(.secondary)
        }
    }

    @ViewBuilder private func preview(_ name: String, _ key: String, _ base: HubSettings, _ supported: Bool) -> some View {
        let epoch = space.epoch
        if supported {
            Divider()
            Toggle(name, isOn: Binding(get: { base.values.previewFeatures?[key] == true }, set: { value in
                let scope = presentation.scope
                Task {
                    guard scope == presentation.scope, epoch == space.epoch, base.revision == space.data.settings?.revision,
                          !space.busy, space.ready, !space.actionUncertain, !editing else { return }
                    _ = await space.changeSetting(.feature(key, value), base: base, epoch: epoch)
                }
            })).disabled(editing).sampleFrame("setting." + key)
        } else { LabeledContent(name, value: "Unavailable on this hub").foregroundStyle(.secondary) }
    }
}
