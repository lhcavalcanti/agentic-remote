import Foundation

package struct SpeechModelPin: Codable, Equatable, Sendable {
    let computerId, lifecycleGeneration: String

    func supports(path: String, method: String?) -> Bool {
        Hub.validID(computerId) && Hub.validID(lifecycleGeneration) && lifecycleGeneration != "pending" &&
        SpeechAction.allCases.contains { action in
            method == action.method && SpeechAction.ids.contains { path == action.path($0) }
        }
    }
}

package enum SpeechAction: String, CaseIterable, Sendable {
    case download = "Download", cancel = "Cancel download", use = "Use", delete = "Delete"
    static let ids = ["parakeet-ultra", "nemotron-streaming", "zipformer-en"]
    var method: String { self == .download || self == .use ? "POST" : "DELETE" }
    func path(_ id: String) -> String {
        let suffix = self == .delete ? "" : self == .use ? "/use" : "/download"
        return "transcription/pinned-models/\(id)" + suffix
    }
}

package struct AdminSpeech: Sendable {
    package struct Model: Decodable, Identifiable, Equatable, Sendable {
        package let id, name, version, state, languages, licence: String
        package let downloadBytes, diskBytes, usedBytes: Int64?
        package let installedBy: String?
        package let removable, oracleVoice: Bool?

        var compatible: Bool {
            SpeechAction.ids.contains(id) && [name, version, languages, licence].allSatisfy(AdminComputer.safeLabel) &&
            ["unknown", "not-installed", "in-use", "installed"].contains(state) &&
            (downloadBytes ?? 1) > 0 && (diskBytes ?? 1) > 0 && (usedBytes ?? 0) >= 0 &&
            (installedBy.map { ["setup", "voice-install", "settings", "configured"].contains($0) } ?? true)
        }
    }
    package struct Progress: Decodable, Sendable {
        package let modelId, phase, startedAt: String
        package let receivedBytes, totalBytes: Int64?
    }
    struct Engine: Decodable, Sendable { let name: String; let model: String?; let available: Bool? }
    struct Failure: Decodable, Sendable { let modelId, action: String }
    struct Report: Decodable, Sendable {
        let owner: SpeechModelPin
        let models: [Model]
        let engine: Engine?
        let manageable: Bool?
        let download, switching: Progress?
        let lastFailure: Failure?
    }

    package let computer: AdminComputer
    let report: Report
    package let editable: Bool
    package var models: [Model] { report.models }
    package var progress: Progress? { report.download ?? report.switching }
    package var active: String? { report.engine?.available == false ? nil : report.engine?.model }
    package var failedModel: String? { report.lastFailure?.modelId }

    package func allows(_ action: SpeechAction, model: Model) -> Bool {
        guard editable, models.contains(model), report.switching == nil else { return false }
        if let download = report.download {
            return action == .cancel && download.modelId == model.id && ["downloading", "verifying"].contains(download.phase)
        }
        guard report.engine?.model != model.id else { return false }
        switch action {
        case .cancel: return false
        case .download: return model.state == "not-installed" && model.downloadBytes != nil && model.diskBytes != nil
        case .use:
            return ["installed", "in-use"].contains(model.state) &&
                ["setup", "settings", "voice-install"].contains(model.installedBy ?? "")
        case .delete:
            return model.state == "installed" && model.installedBy == "settings" &&
                model.removable == true && model.oracleVoice != true
        }
    }
}

extension Workspace {
    private func readSpeech(hub: Hub) async throws -> AdminSpeech {
        let report: AdminSpeech.Report = try await hub.request("transcription/models")
        guard let computer = adminComputer(report.owner.computerId),
              report.owner.lifecycleGeneration == computer.generation else { throw HubError.changed }
        let ids = Set(report.models.map(\.id))
        guard !ids.isEmpty, ids.count == report.models.count, report.models.allSatisfy(\.compatible),
              report.engine == nil || report.engine?.name == "parakeet",
              report.engine?.model.map(ids.contains) ?? true,
              report.download.map({ ids.contains($0.modelId) && ["downloading", "verifying", "installing"].contains($0.phase) }) ?? true,
              report.switching.map({ ids.contains($0.modelId) && ["loading", "waiting"].contains($0.phase) }) ?? true
        else { throw HubError.malformed }
        try await verifyAdmin(computer, hub: hub)
        return AdminSpeech(computer: computer, report: report,
                           editable: report.manageable == true && hub.origin != nil && !hub.signedIn)
    }

    package func webSpeech(_ local: AdminComputer) async -> AdminSpeech? {
        guard canAdminister, local.isLocal else { return nil }
        return await action(nil) { hub in
            try validateAdmin(local, hub: hub)
            return try await readSpeech(hub: hub)
        }
    }

    func manageSpeech(_ catalog: AdminSpeech, model: AdminSpeech.Model, action: SpeechAction, hub: Hub) async throws {
        guard catalog.allows(action, model: model) else { throw HubError.invalidInput }
        let current = try await readSpeech(hub: hub)
        guard current.computer == catalog.computer, current.allows(action, model: model),
              current.progress?.startedAt == catalog.progress?.startedAt,
              current.active == catalog.active else { throw HubError.changed }
        let result: AdminSpeech.Report = try await hub.request(action.path(model.id), method: action.method,
                                                               speechPin: current.report.owner)
        guard result.owner == current.report.owner, result.models.filter({ $0.id == model.id }).count == 1,
              let updated = result.models.first(where: { $0.id == model.id }), updated.compatible else { throw HubError.uncertain }
        let accepted = switch action {
        case .cancel: result.download == nil
        case .delete: updated.state == "not-installed"
        case .download: result.download?.modelId == model.id || updated.state == "installed"
        case .use: result.switching?.modelId == model.id || result.engine?.model == model.id
        }
        guard accepted else { throw HubError.uncertain }
    }
}
