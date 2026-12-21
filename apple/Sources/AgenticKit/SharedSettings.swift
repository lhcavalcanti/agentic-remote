import Foundation
import OSLog

package enum HubSetting: String, CaseIterable, Identifiable, Sendable {
    case appearance, oracleResponseStyle, notificationScope, sessionSort, statusline
    package var id: String { rawValue }
    package var options: [String] {
        switch self {
        case .appearance: ["system", "light", "graphite"]
        case .oracleResponseStyle: ["balanced", "concise", "detailed"]
        case .notificationScope: ["all", "oracle", "off"]
        case .sessionSort: ["custom", "recent", "attention", "name"]
        case .statusline: ["on", "off"]
        }
    }
    package func current(_ values: HubSettings.Values) -> String {
        let value: String? = switch self {
        case .appearance: values.appearance
        case .oracleResponseStyle: values.oracleResponseStyle
        case .notificationScope: values.notificationScope
        case .sessionSort: values.sessionSort
        case .statusline: values.statusline?["enabled"] == false ? "off" : "on"
        }
        return value ?? options[0]
    }
}

package enum SharedEdit: Sendable {
    case value(HubSetting, String), folder(Computer, String), runtime(Computer, String, RuntimeChoice)
    case feature(String, Bool)
    case accent(V2Accent)
}

package struct HubSettings: Decodable, Sendable {
    package struct Runtime: Codable, Sendable, Equatable {
        package let model, reasoningEffort, contextTier, mode: String
    }
    package struct Values: Decodable, Sendable {
        // An omitted key means Agentic on the web. A newer, unrecognized value must
        // not invalidate other settings or be mistaken for an acknowledged write.
        fileprivate struct Accent: Decodable, Sendable {
            let choice: V2Accent?
            init(from decoder: any Decoder) { choice = try? V2Accent(from: decoder) }
        }
        fileprivate let accent: Accent?
        package var syncedAccent: V2Accent? {
            if let accent { accent.choice } else { .agentic }
        }
        package var previewFeatures: [String: Bool]?
        package var statusline: [String: Bool]?
        package let appearance, oracleResponseStyle, notificationScope, sessionSort: String?
        package let newSessionFolders: [String: String]?
        package let newSessionRuntimes: [String: Runtime]?
    }
    package let profileId: String
    package let revision: Int
    package let values: Values

    package func runtime(_ provider: String, available: [RuntimeModel]) -> RuntimeChoice {
        guard let saved = values.newSessionRuntimes?[provider] else { return RuntimeChoice() }
        var choice = RuntimeChoice(mode: saved.mode == "plan" ? "plan" : "interactive")
        if let model = available.first(where: { $0.id == saved.model }) {
            choice.model = model.id
            if model.reasoningEfforts.contains(saved.reasoningEffort) { choice.reasoningEffort = saved.reasoningEffort }
            if model.contextTiers.contains(saved.contextTier) { choice.contextTier = saved.contextTier }
        }
        return choice
    }
}

extension Hub {
    private struct Change<Value: Encodable>: Encodable {
        let value: Value
        let baseRevision: Int
    }
    private struct Reply: Decodable { let settings: HubSettings; var conflicts: [String]? }

    func settings() async throws -> HubSettings? {
        try await readSettings().settings
    }

    func readSettings() async throws -> (settings: HubSettings?, temporarilyUnavailable: Bool) {
        do {
            let response: Reply = try await request("settings")
            guard !response.settings.profileId.isEmpty, response.settings.revision >= 0 else { throw HubError.malformed }
            return (response.settings, false)
        } catch let error as HubError where [.response(404), .response(503), .malformed].contains(error) {
            Logger().notice("Compatible revisioned hub preferences are unavailable. Shared edits are disabled.")
            return (nil, error == .response(503))
        }
    }

    func update(_ edit: SharedEdit, base: HubSettings) async throws -> HubSettings {
        func patch<Value: Encodable>(_ key: String, _ value: Value,
                                     matches: (HubSettings.Values) -> Bool) async throws -> HubSettings {
            let change = Change(value: value, baseRevision: base.revision)
            let reply: Reply = try await request("settings", body: JSONEncoder().encode(["changes": [key: change]]), method: "PATCH")
            let result = reply.settings
            guard result.profileId == base.profileId, result.revision >= base.revision,
                  reply.conflicts == [] else { throw HubError.settingsConflict }
            guard matches(result.values) else { throw HubError.uncertain }
            return result
        }
        switch edit {
        case .accent(let choice):
            guard base.values.syncedAccent != nil else { throw HubError.invalidInput }
            return try await patch("accent", choice) { $0.accent?.choice == choice }
        case .feature(let key, let enabled):
            struct Health: Decodable { let hub: Overview.Info; let hubFlags: Overview.Flags }
            guard ["notificationPanel","schedulerView","hostMonitorView"].contains(key) else { throw HubError.invalidInput }
            let health: Health = try await request("diagnostics/health")
            let flags = health.hubFlags
            let allowed = key == "notificationPanel" ? flags.notificationCenter : key == "schedulerView" ? flags.scheduler : flags.hostMonitor
            guard health.hub.role == "hub", allowed else { throw HubError.changed }
            var previews = base.values.previewFeatures ?? [:]
            previews[key] = enabled
            return try await patch("previewFeatures", previews) { $0.previewFeatures == previews }
        case .value(let key, let value):
            guard key.options.contains(value) else { throw HubError.invalidInput }
            if key == .statusline {
                // PATCH replaces the whole map, including items only the web client displays.
                let items: Set<String> = ["enabled", "computer", "provider", "path", "status", "queue",
                    "backgroundTasks", "sessionId", "model", "effort", "contextTier", "contextUsage",
                    "mode", "permissions", "update"]
                var line = base.values.statusline ?? [:]
                guard items.isSuperset(of: line.keys) else { throw HubError.invalidInput }
                line["enabled"] = value == "on"
                let result = try await patch(key.rawValue, line) { $0.statusline == line }
                guard line == base.values.statusline || result.revision > base.revision else { throw HubError.uncertain }
                return result
            }
            return try await patch(key.rawValue, value) { key.current($0) == value }
        case .folder(let computer, let path):
            guard try authorize(computer.id) == computer.lifecycleGeneration, Self.valid(path, limit: 4096),
                  path.rangeOfCharacter(from: .controlCharacters) == nil else { throw HubError.invalidInput }
            var folders = base.values.newSessionFolders ?? [:]
            folders[computer.id] = path
            return try await patch("newSessionFolders", folders) { $0.newSessionFolders == folders }
        case .runtime(let computer, let provider, let runtime):
            let options = try await models(computer, provider: provider)
            guard try authorize(computer.id) == computer.lifecycleGeneration,
                  let model = options.first(where: { $0.id == runtime.model }),
                  runtime.reasoningEffort.map(model.reasoningEfforts.contains) ?? true,
                  runtime.contextTier == "default" || model.contextTiers.contains(runtime.contextTier),
                  ["plan","interactive"].contains(runtime.mode) else { throw HubError.invalidInput }
            var runtimes = base.values.newSessionRuntimes ?? [:]
            runtimes[provider] = .init(model: model.id, reasoningEffort: runtime.reasoningEffort ?? "",
                                       contextTier: runtime.contextTier, mode: runtime.mode == "plan" ? "plan" : "")
            return try await patch("newSessionRuntimes", runtimes) { $0.newSessionRuntimes == runtimes }
        }
    }
}

extension Workspace {
    package var accentSettings: HubSettings? {
        guard ready, !isSample, address != nil, let settings = data.settings,
              settings.values.syncedAccent != nil else { return nil }
        return settings
    }

    package func changeSetting(_ edit: SharedEdit, base: HubSettings, epoch: UUID, owner: Target? = nil) async -> Bool {
        guard self.epoch == epoch, !busy else { return false }
        let result = await action(owner) { hub in
            // Omit deviceId so even a newer edit from another Mac window wins a conflict.
            guard let current = try await hub.settings(), self.epoch == epoch else { throw HubError.settingsConflict }
            if let owner {
                guard self.selection == owner, self.stillPresent(owner) else { throw HubError.changed }
                guard self.data.settings?.profileId == base.profileId, self.data.settings?.revision == base.revision
                else { throw HubError.settingsConflict }
            }
            guard current.profileId == base.profileId, current.revision == base.revision else {
                self.data.settings = current
                throw HubError.settingsConflict
            }
            if case .value(.statusline, _) = edit, current.values.statusline != base.values.statusline {
                throw HubError.settingsConflict
            }
            do { return try await hub.update(edit, base: base) }
            catch HubError.settingsConflict {
                let updated = try await hub.settings()
                if self.epoch == epoch { self.data.settings = updated }
                throw HubError.settingsConflict
            }
        }
        guard let result, self.epoch == epoch else { return false }
        if owner != nil {
            guard let latest = data.settings, latest.profileId == result.profileId,
                  latest.revision <= result.revision else { return false }
        }
        data.settings = result
        return true
    }
}
