import Foundation

package struct AdminComputer: Hashable, Sendable, Identifiable {
    let epoch: UUID
    package let id, name: String
    package let version: String?
    let generation: String
    let registration: String?
    package let isLocal, online, copilot: Bool
    package var label: String { "\(name) (\(id))" }
    var path: String { "computers/\(Origin.encode(id))" }

    init?(_ machine: Computer, epoch: UUID) {
        guard let generation = machine.lifecycleGeneration, generation != "pending",
              Hub.validID(generation), Hub.validID(machine.id), Self.safeLabel(machine.id), Self.safeLabel(machine.name),
              machine.registrationId.map(Hub.validID) ?? !machine.online else { return nil }
        self.epoch = epoch
        id = machine.id
        name = machine.name
        version = machine.version.flatMap { $0.wholeMatch(of: /[a-zA-Z0-9.+_-]{1,64}/) != nil ? $0 : nil }
        self.generation = generation
        registration = machine.registrationId
        isLocal = machine.isLocal
        online = machine.online
        copilot = machine.capability("copilot") != nil
    }

    static func safeLabel(_ text: String) -> Bool {
        Hub.valid(text, limit: 256) && text.rangeOfCharacter(from: .controlCharacters) == nil &&
        !text.contains("://") && !text.contains("@") && !text.contains("=") &&
        text.firstMatch(of: /(?i)(?:authorization|cookie|password|secret|token|api[-_ ]?key)\s*:|\bbearer\s+/) == nil
    }
}

package enum AdminChange: Sendable {
    case reconnect(AdminComputer), remove(AdminComputer)
    case skill(AdminSkills, AdminSkills.Group)
    case model(AdminOracle, String?, String?)
    case owner(AdminVoice, AdminVoice.Key, AdminComputer)
    case speech(AdminSpeech, AdminSpeech.Model, SpeechAction)

    package var computer: AdminComputer {
        switch self {
        case .reconnect(let target), .remove(let target), .owner(_, _, let target): target
        case .skill(let book, _): book.computer
        case .model(let catalog, _, _): catalog.computer
        case .speech(let catalog, _, _): catalog.computer
        }
    }
}

extension Workspace {
    package var canAdminister: Bool { ready && !isSample && !busy && !refreshing && !actionUncertain }

    package func adminComputer(_ id: String) -> AdminComputer? {
        guard !isSample, let machine = data.computers.first(where: { $0.id == id }) else { return nil }
        return AdminComputer(machine, epoch: epoch)
    }

    func validateAdmin(_ target: AdminComputer, hub: Hub, pairedOnly: Bool = false) throws {
        guard !refreshing, ready, hub.fresh, adminComputer(target.id) == target,
              !target.isLocal || data.computers.filter(\.isLocal).count == 1,
              pairedOnly || data.current(target.id) else { throw HubError.changed }
    }

    // A cached session listing is not authority for configuration edits. Reconnect and
    // removal instead require a live roster match, even when the node is offline.
    func verifyAdmin(_ target: AdminComputer, hub: Hub, pairedOnly: Bool = false) async throws {
        try validateAdmin(target, hub: hub, pairedOnly: pairedOnly)
        let roster = try await hub.computers()
        guard roster.filter({ $0.id == target.id }).count == 1,
              let machine = roster.first(where: { $0.id == target.id }),
              AdminComputer(machine, epoch: epoch) == target,
              !target.isLocal || roster.filter(\.isLocal).count == 1 else { throw HubError.changed }
        try validateAdmin(target, hub: hub, pairedOnly: pairedOnly)
    }

    package func confirmAdminChange(_ change: AdminChange) async -> Bool {
        let target = change.computer
        guard canAdminister, target.epoch == epoch else { return false }
        let result = await action(nil) { hub in
            switch change {
            case .remove, .reconnect:
                guard !target.isLocal else { throw HubError.invalidInput }
                try await verifyAdmin(target, hub: hub, pairedOnly: true)
                if case .remove = change {
                    guard !hasUnresolvedWork else { throw HubError.invalidInput }
                    let _: Hub.NoContent = try await hub.request(target.path, generation: target.generation, method: "DELETE")
                } else {
                    struct Reply: Decodable { let computer: Computer }
                    let reply: Reply = try await hub.request(target.path + "/reconnect", body: Data("{}".utf8),
                                                             generation: target.generation)
                    guard reply.computer.id == target.id, !reply.computer.isLocal,
                          reply.computer.lifecycleGeneration == target.generation else { throw HubError.uncertain }
                }
            case .skill(let book, let group):
                try await toggleSkill(book, group: group, hub: hub)
            case .model(let catalog, let model, let effort):
                try await setOracleModel(catalog, model: model, effort: effort, hub: hub)
            case .owner(let voice, let key, _):
                try await setWebOwner(voice, key: key, computer: target, hub: hub)
            case .speech(let catalog, let model, let action):
                try await manageSpeech(catalog, model: model, action: action, hub: hub)
            }
            return true
        }
        guard result == true, epoch == target.epoch else { return false }
        await refresh()
        return epoch == target.epoch
    }
}
