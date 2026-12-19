import Foundation

package struct AdminOracle: Sendable {
    package struct Settings: Decodable, Sendable, Equatable {
        package let model, reasoningEffort, defaultModel, defaultReasoningEffort: String?
        package let modelUnavailable: Bool?
    }
    package let computer: AdminComputer
    package let settings: Settings
    package let models: [RuntimeModel]

    func offers(_ id: String?, _ effort: String?) -> Bool {
        guard id != settings.model || effort != settings.reasoningEffort else { return false }
        guard let id else { return effort == nil }
        guard let model = models.first(where: { $0.id == id }) else { return false }
        return effort.map(model.reasoningEfforts.contains) ?? true
    }
}

extension Workspace {
    private func readOracleModels(_ target: AdminComputer, hub: Hub) async throws -> AdminOracle {
        struct Reply: Decodable { let available: Bool; let status: String; let settings: AdminOracle.Settings? }
        guard target.isLocal, target.copilot else { throw HubError.invalidInput }
        try await verifyAdmin(target, hub: hub)
        guard let machine = data.computers.first(where: { $0.id == target.id }) else { throw HubError.changed }
        let models = try await hub.models(machine, provider: "copilot")
        let reply: Reply = try await hub.request("manager")
        try validateAdmin(target, hub: hub)
        let efforts = ["low", "medium", "high", "xhigh", "max"]
        guard reply.available, reply.status != "offline", let settings = reply.settings,
              [settings.model, settings.defaultModel].compactMap({ $0 }).allSatisfy({ Hub.validID($0) && AdminComputer.safeLabel($0) }),
              [settings.reasoningEffort, settings.defaultReasoningEffort].compactMap({ $0 }).allSatisfy(efforts.contains),
              !models.isEmpty, Set(models.map(\.id)).count == models.count,
              models.allSatisfy({ Hub.validID($0.id) && AdminComputer.safeLabel($0.id) && AdminComputer.safeLabel($0.name) &&
                  $0.reasoningEfforts.allSatisfy(efforts.contains) && Set($0.reasoningEfforts).count == $0.reasoningEfforts.count })
        else { throw HubError.malformed }
        return AdminOracle(computer: target, settings: settings, models: models)
    }

    package func oracleModels(_ target: AdminComputer) async -> AdminOracle? {
        guard canAdminister else { return nil }
        return await action(nil) { try await readOracleModels(target, hub: $0) }
    }

    func setOracleModel(_ catalog: AdminOracle, model: String?, effort: String?, hub: Hub) async throws {
        struct Reply: Decodable { let settings: AdminOracle.Settings }
        guard catalog.offers(model, effort) else { throw HubError.invalidInput }
        let current = try await readOracleModels(catalog.computer, hub: hub)
        guard current.settings == catalog.settings, current.offers(model, effort) else { throw HubError.changed }
        var update: [String: String?] = ["model": model]
        if let effort { update["reasoningEffort"] = effort }
        let result: Reply = try await hub.request("manager/settings", body: JSONEncoder().encode(update), method: "PUT")
        guard result.settings.model == model, result.settings.reasoningEffort == effort else { throw HubError.uncertain }
    }
}
