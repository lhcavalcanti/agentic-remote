import Foundation

package struct AdminVoice: Sendable {
    package enum Key: String, CaseIterable, Sendable { case transcriptionOwner, conversationOwner }
    struct Binding: Codable, Equatable {
        let computerId, lifecycleGeneration, computerName: String?
        let unavailable: Bool?
    }
    struct Profile: Decodable, Equatable {
        struct Values: Decodable, Equatable {
            let transcriptionOwner, conversationOwner: Binding
            subscript(key: Key) -> Binding { key == .transcriptionOwner ? transcriptionOwner : conversationOwner }
        }
        let profileId: String
        let revision: Int
        let values: Values
    }
    struct Reply: Decodable { let settings: Profile; let conflicts: [String]? }
    let profile: Profile
    package let computer: AdminComputer
    package let available: Bool
    package let voice, recognizer: String?
    package var revision: Int { profile.revision }

    package func selected(_ key: Key, _ target: AdminComputer) -> Bool {
        let binding = profile.values[key]
        return binding.unavailable != true && binding.computerId == target.id && binding.lifecycleGeneration == target.generation
    }
}

extension Workspace {
    package func webVoice(_ local: AdminComputer) async -> AdminVoice? {
        struct Capability: Decodable {
            let `protocol`: Int
            let available: Bool
            let computerId, ttsVoice, sttProfile: String
        }
        guard canAdminister, local.isLocal else { return nil }
        return await action(nil) { hub in
            try await verifyAdmin(local, hub: hub)
            let reply: AdminVoice.Reply = try await hub.request("settings")
            let profile = reply.settings
            guard profile.profileId == data.settings?.profileId, profile.revision == data.settings?.revision else {
                throw HubError.settingsConflict
            }
            var capability: Capability?
            do { capability = try await hub.request("oracle-voice/capabilities") }
            catch HubError.response(404) { capability = nil }
            try validateAdmin(local, hub: hub)
            let binding = profile.values.conversationOwner
            let supported = capability?.protocol == 2 && capability?.available == true &&
                capability?.computerId == binding.computerId && binding.unavailable != true &&
                binding.lifecycleGeneration == data.generation(binding.computerId ?? "") &&
                data.current(binding.computerId ?? "")
            return AdminVoice(profile: profile, computer: local, available: supported,
                voice: supported ? capability?.ttsVoice.filterLabel : nil,
                recognizer: supported ? capability?.sttProfile.filterLabel : nil)
        }
    }

    func setWebOwner(_ voice: AdminVoice, key: AdminVoice.Key, computer: AdminComputer, hub: Hub) async throws {
        struct Change: Encodable { let value: AdminVoice.Binding; let baseRevision: Int }
        try validateAdmin(voice.computer, hub: hub)
        guard !voice.selected(key, computer), computer.name.utf16.count <= 200 else { throw HubError.invalidInput }
        let fresh: AdminVoice.Reply = try await hub.request("settings")
        guard fresh.settings == voice.profile else { throw HubError.settingsConflict }
        try await verifyAdmin(computer, hub: hub)
        let binding = AdminVoice.Binding(computerId: computer.id, lifecycleGeneration: computer.generation,
                                        computerName: computer.name, unavailable: nil)
        let change = Change(value: binding, baseRevision: voice.revision)
        let body = try JSONEncoder().encode(["changes": [key.rawValue: change]])
        let result: AdminVoice.Reply = try await hub.request("settings", body: body, method: "PATCH")
        guard result.conflicts == [], result.settings.profileId == voice.profile.profileId,
              result.settings.revision > voice.revision else { throw HubError.settingsConflict }
        guard result.settings.values[key] == binding else { throw HubError.uncertain }
    }
}

private extension String {
    var filterLabel: String? { AdminComputer.safeLabel(self) ? self : nil }
}
