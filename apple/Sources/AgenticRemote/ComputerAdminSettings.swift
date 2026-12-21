import SwiftUI
import AgenticKit

struct ComputerAdminOracle: View {
    let space: Workspace
    let hub: AdminComputer
    @Environment(SettingsPresentation.self) private var presentation
    @LocalState private var catalog: AdminOracle?
    @LocalState private var request = UUID()

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if let catalog, catalog.computer == hub {
                let current = catalog.settings
                SettingsChoice(title: "Oracle model", selection: Binding(get: { current.model }, set: {
                    change(.model(catalog, $0, nil))
                }), options: [nil] + catalog.models.map { Optional($0.id) }) { id in
                    guard let id else { return current.defaultModel.map { "Hub default · \($0)" } ?? "Hub default" }
                    return catalog.models.first { $0.id == id }.map { "\($0.name) · \(id)" } ?? id
                }
                if let model = catalog.models.first(where: { $0.id == current.model }), !model.reasoningEfforts.isEmpty {
                    SettingsChoice(title: "Reasoning effort", selection: Binding(get: { current.reasoningEffort }, set: {
                        change(.model(catalog, model.id, $0))
                    }), options: [nil] + model.reasoningEfforts.map { Optional($0) }) {
                        $0?.capitalized ?? current.defaultReasoningEffort.map { "Default · \($0)" } ?? "Default"
                    }
                }
                if current.modelUnavailable == true {
                    Text("The selected model couldn’t start. Copilot’s default is answering.").font(.caption)
                }
            } else if space.acting { ProgressView().controlSize(.small) }
            Button("Refresh Oracle models", systemImage: "arrow.clockwise") { request = UUID() }.controlSize(.small)
        }.disabled(!space.canAdminister || !hub.copilot || !space.data.current(hub.id))
            .task(id: request) {
                guard !Task.isCancelled, space.adminComputer(hub.id) == hub else { return }
                let result = await space.oracleModels(hub)
                guard !Task.isCancelled, space.adminComputer(hub.id) == hub else { return }
                catalog = result
            }
    }

    private func change(_ edit: AdminChange) {
        presentation.confirmAdmin(edit, in: space) { ok in
            catalog = nil
            if ok { request = UUID() }
        }
    }
}

struct ComputerAdminVoice: View {
    let space: Workspace
    let hub: AdminComputer
    @Environment(SettingsPresentation.self) private var presentation
    @LocalState private var voice: AdminVoice?
    @LocalState private var request = UUID()

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            if let voice, voice.revision == space.data.settings?.revision {
                let computers = space.data.computers.compactMap { space.adminComputer($0.id) }
                let available = computers.filter { space.data.current($0.id) }
                ForEach(AdminVoice.Key.allCases, id: \.self) { key in
                    let current = computers.first { voice.selected(key, $0) }
                    let selection = Binding<AdminComputer?>(get: { current }, set: { machine in
                        guard let machine, machine != current, space.data.current(machine.id),
                              voice.revision == space.data.settings?.revision else { return }
                        presentation.confirmAdmin(.owner(voice, key, machine), in: space) { ok in
                            self.voice = nil
                            if ok { request = UUID() }
                        }
                    })
                    SettingsChoice(title: key == .conversationOwner ? "Oracle conversation" : "Web dictation and recordings",
                        selection: selection, options: available.map { Optional($0) }) { $0?.label ?? "Choose a computer" }
                }
                Text(voice.available ? "Oracle voice: \(voice.voice ?? "Available") · \(voice.recognizer ?? "Default recognition")" :
                     "Oracle voice unavailable. A selected computer may need voice setup.").font(.caption)
            } else if space.acting { ProgressView().controlSize(.small) }
            Button("Refresh audio computers", systemImage: "arrow.clockwise") { request = UUID() }.controlSize(.small)
        }.disabled(!space.canAdminister)
            .task(id: request) {
                guard !Task.isCancelled, space.adminComputer(hub.id) == hub else { return }
                let result = await space.webVoice(hub)
                guard !Task.isCancelled, space.adminComputer(hub.id) == hub else { return }
                voice = result
            }
    }
}

struct ComputerAdminSpeech: View {
    let space: Workspace
    let hub: AdminComputer
    @Environment(SettingsPresentation.self) private var presentation
    @Environment(\.settingsPageVisible) private var visible
    @LocalState private var report: AdminSpeech?
    @LocalState private var request = UUID()

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Button("Refresh speech models", systemImage: "arrow.clockwise") { request = UUID() }.controlSize(.small)
            if let report, space.adminComputer(report.computer.id) == report.computer {
                Text("Web transcription on \(report.computer.label)").fontWeight(.medium)
                Text("Active model: \(report.active ?? "Unavailable")").font(.callout)
                if !report.editable {
                    Text("Model changes aren’t supported here. Use the trusted hub in your browser.").font(.caption)
                }
                ForEach(report.models) { model in
                    Divider()
                    Text("\(model.name) · \(model.state)").fontWeight(.medium)
                    Text([model.languages, model.licence, model.installedBy, model.oracleVoice == true ? "Oracle voice" : nil]
                        .compactMap { $0 }.joined(separator: " · ")).font(.caption)
                    if let size = model.usedBytes ?? model.diskBytes {
                        Text("Disk: \(bytes(size)) · Download: \(model.downloadBytes.map(bytes) ?? "Unknown")").font(.caption)
                    }
                    if let progress = report.progress, progress.modelId == model.id {
                        Text(progress.phase.capitalized)
                        if let received = progress.receivedBytes, let total = progress.totalBytes, total > 0 {
                            ProgressView(value: Double(received), total: Double(total)) { Text("\(bytes(received)) of \(bytes(total))") }
                        }
                    }
                    if report.failedModel == model.id {
                        Text("Last model operation failed. Check the web app for details.").font(.caption)
                    }
                    HStack {
                        ForEach(SpeechAction.allCases, id: \.self) { action in
                            if report.allows(action, model: model) {
                                Button(action.rawValue + "…", role: action == .delete ? .destructive : nil) {
                                    presentation.confirmAdmin(.speech(report, model, action), in: space) { ok in
                                        self.report = nil
                                        if ok { request = UUID() }
                                    }
                                }
                            }
                        }
                    }.controlSize(.small)
                }
            }
        }
        .disabled(!space.canAdminister)
        .task(id: request) {
            let revision = space.data.settings?.revision
            guard visible, !Task.isCancelled, space.adminComputer(hub.id) == hub else { return }
            let result = await space.webSpeech(hub)
            guard !Task.isCancelled, space.adminComputer(hub.id) == hub, revision == space.data.settings?.revision else { return }
            report = result
        }
        .onChange(of: space.data.settings?.revision) { report = nil }
        .task(id: visible ? report?.progress?.startedAt : nil) {
            guard visible else { return }
            while let previous = report, previous.progress != nil, !Task.isCancelled {
                do { try await Task.sleep(for: .seconds(4)) } catch { return }
                guard space.adminComputer(previous.computer.id) == previous.computer else { return }
                guard presentation.pending == nil, space.canAdminister else { continue }
                if let next = await space.webSpeech(hub), !Task.isCancelled { report = next }
                else { return }
            }
        }
    }

    private func bytes(_ size: Int64) -> String {
        ByteCountFormatter.string(fromByteCount: size, countStyle: .file)
    }
}
