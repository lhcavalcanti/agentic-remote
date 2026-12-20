import SwiftUI
import AgenticKit

struct ComputerManagement: View {
    let space: Workspace
    @Environment(SettingsPresentation.self) private var presentation

    var body: some View {
        ForEach(space.data.computers) { row in
            if let computer = space.adminComputer(row.id) {
                V2Card(title: computer.name, badge: computer.isLocal ? "Hub" : "Paired") {
                    HStack {
                        Label(computer.online ? "Online" : "Offline", systemImage: computer.online ? "desktopcomputer" : "network.slash")
                        Spacer()
                        Text(computer.version.map { "v\($0)" } ?? "Version unavailable").foregroundStyle(.secondary)
                    }
                    Text(verbatim: computer.id).font(.caption.monospaced()).textSelection(.enabled)
                    if !computer.isLocal {
                        HStack {
                            Button("Reconnect…") { presentation.confirmAdmin(.reconnect(computer), in: space) }
                            Button("Unpair…", role: .destructive) { presentation.confirmAdmin(.remove(computer), in: space) }
                                .disabled(space.hasUnresolvedWork)
                        }.controlSize(.small).disabled(!space.canAdminister)
                        if space.hasUnresolvedWork {
                            Text("Resolve unsent work before unpairing. Check Privacy & security for drafts.").font(.caption)
                        }
                    }
                }
            } else {
                Text("\(row.name): management unavailable. Refresh the hub or update this computer.").foregroundStyle(.secondary)
            }
        }
        V2Card(title: "Pairing", badge: "This hub") {
            SettingsDisclosure(title: "Pair or replace a computer") {
                Text("Open the trusted hub in your browser → App settings → Remote machines. Verify the endpoint and identity there. Never paste pairing credentials into this app.")
                Text("Replace retires the old pairing. Drafts, Knowledge and schedules don’t move. Refresh this Mac after pairing.")
                if let origin = space.origin {
                    Link("Pair or Replace in Browser ↗", destination: origin.url).buttonStyle(V2ButtonStyle())
                }
                else { Text("Use your trusted HTTPS hub for pairing.") }
            }.font(.callout)
        }
    }
}

struct ComputerSkillsSettings: View {
    let space: Workspace
    @LocalState private var selected: AdminComputer?

    var body: some View {
        let machines = space.data.computers.compactMap { space.adminComputer($0.id) }
            .filter { $0.copilot && space.data.current($0.id) }
        V2Card(title: "Copilot skills", badge: "Computer-wide") {
            if machines.isEmpty { Text("No responding Copilot computer.").foregroundStyle(.secondary) }
            else {
                SettingsChoice(title: "Skills computer", selection: $selected, options: machines.map { Optional($0) }) {
                    $0?.label ?? "Choose a computer"
                }
                if let selected, machines.contains(selected) {
                    ComputerSkills(space: space, computer: selected).id(selected)
                }
            }
        }.onChange(of: machines, initial: true) {
            if selected.map(machines.contains) != true { selected = machines.count == 1 ? machines.first : nil }
        }.disabled(!space.canAdminister)
    }
}

private struct ComputerSkills: View {
    let space: Workspace
    let computer: AdminComputer
    @Environment(SettingsPresentation.self) private var presentation
    @LocalState private var skills: AdminSkills?
    @LocalState private var filter = ""
    @LocalState private var request = UUID()

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Button("Refresh skills", systemImage: "arrow.clockwise") { request = UUID() }
                if space.acting { ProgressView() }
            }.controlSize(.small)
            if let skills, skills.computer == computer, space.data.current(computer.id) {
                Text("Computer-wide CLI settings. Multiple copies, aliases and restricted skills are read-only.")
                    .font(.caption)
                if skills.warningCount > 0 {
                    Text("Discovery reported \(skills.warningCount) warnings. The list may be incomplete.").font(.caption)
                }
                TextField("Search \(skills.groups.count) skills", text: $filter)
                let matches = skills.groups.filter { filter.isEmpty || $0.name.localizedCaseInsensitiveContains(filter) }
                if matches.isEmpty { Text(filter.isEmpty ? "No skills reported." : "No matching skills.").foregroundStyle(.secondary) }
                LazyVStack(alignment: .leading, spacing: 8) {
                    ForEach(matches) { group in
                        HStack {
                            VStack(alignment: .leading) {
                                Text(verbatim: group.name)
                                Text(group.count == 1 ? "\(group.source) · \(group.enabled ? "Enabled" : "Disabled")" :
                                     "\(group.count) matching entries").font(.caption).foregroundStyle(.secondary)
                            }.fixedSize(horizontal: false, vertical: true)
                                .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                            if group.canToggle {
                                Button(group.enabled ? "Disable…" : "Enable…") {
                                    presentation.confirmAdmin(.skill(skills, group), in: space) { ok in
                                        self.skills = nil
                                        if ok { request = UUID() }
                                    }
                                }.fixedSize()
                            } else { Text("Read-only").font(.caption).fixedSize() }
                        }
                    }
                }
            }
        }
        .task(id: request) {
            guard !Task.isCancelled, space.canAdminister, space.adminComputer(computer.id) == computer else { return }
            let result = await space.computerSkills(computer)
            guard !Task.isCancelled, space.adminComputer(computer.id) == computer else { return }
            skills = result
        }
    }
}

private extension AdminChange {
    var prompt: (button: String, question: String, message: String, destructive: Bool) {
        let target = computer.label
        switch self {
        case .reconnect:
            return ("Reconnect", "Reconnect \(target)?", "Ask the hub to verify the stored pairing and reconnect. This does not replace the computer.", false)
        case .remove:
            return ("Unpair", "Unpair \(target) from this hub?", "Retire this route for every device and remove its Knowledge bindings. Re-pairing won’t restore session links, categories or schedules.", true)
        case .skill(_, let group):
            let verb = group.enabled ? "Disable" : "Enable"
            return (verb, "\(verb) “\(group.name)” on \(target)?", "Changes Copilot CLI settings computer-wide, not just this session. Source: \(group.source). Existing sessions may need a restart.", false)
        case .model(_, let model, let effort):
            let selection = model.map { "\($0) · \(effort ?? "default effort")" } ?? "the hub default"
            return ("Set model", "Use \(selection) for Oracle on \(target)?", "Changes Oracle’s model for everyone on this hub. It does not change session defaults.", false)
        case .owner(_, let key, _):
            let use = key == .conversationOwner ? "Oracle conversation" : "dictation and transcription"
            return ("Change computer", "Send web \(use) audio to \(target)?", "Applies to all devices using this hub’s web app. Verify the computer before routing audio to it. Mac dictation is unaffected.", false)
        case .speech(_, let model, let action):
            let size = model.downloadBytes.map { ByteCountFormatter.string(fromByteCount: $0, countStyle: .file) } ?? ""
            let effect = switch action {
            case .download: "Download \(size) and install the model on this computer."
            case .cancel: "Stop the download and discard the partial copy."
            case .use: "Switch web recordings and dictation to this model after current transcriptions finish."
            case .delete: "Delete this downloaded model from the computer’s disk."
            }
            return (action.rawValue, "\(action.rawValue) \(model.name) (\(model.id)) on \(target)?",
                    "\(effect) Web-only speech; Mac dictation is unaffected.", action == .delete || action == .cancel)
        }
    }
}

extension SettingsPresentation {
    func confirmAdmin(_ change: AdminChange, in space: Workspace,
                      finished: @escaping @MainActor (Bool) async -> Void = { _ in }) {
        let prompt = change.prompt
        let owner = scope
        pending = HubAdminConfirmation(title: prompt.question, message: prompt.message,
            button: prompt.button, destructive: prompt.destructive) {
                guard owner == self.scope, space.adminComputer(change.computer.id) == change.computer else { return }
                let ok = await space.confirmAdminChange(change)
                guard owner == self.scope else { return }
                await finished(ok)
            }
    }
}
