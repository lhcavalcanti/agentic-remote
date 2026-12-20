import Foundation

package struct AdminResourceOwner: Hashable, Sendable {
    let target: Target
    let computer: AdminComputer
    package let provider: String
    let cwd, mode: String
    let launch: String?
}

package struct AdminResources: Sendable {
    package enum Kind: String, Sendable { case skills, mcp }

    package struct Item: Decodable, Sendable {
        package let name: String
        package let source, status, transport, commandName: String?
        package let enabled, userInvocable: Bool?
        package let toolCount: Int?

        func valid(_ kind: Kind) -> Bool {
            guard AdminComputer.safeLabel(name), !name.contains("/"), !name.contains("\\"),
                  source.map({ ["project", "inherited", "user", "plugin", "builtin", "custom", "unknown"].contains($0) }) ?? true
            else { return false }
            switch kind {
            case .skills:
                return status == nil && transport == nil && toolCount == nil &&
                    (commandName.map { AdminComputer.safeLabel($0) && $0.wholeMatch(of: /\/?[A-Za-z0-9_.:-]{1,255}/) != nil } ?? true)
            case .mcp:
                return commandName == nil && userInvocable == nil && (toolCount ?? 0) >= 0 &&
                    ["connected", "failed", "needs-auth", "pending", "disabled", "stopped", "not_configured", "unknown"].contains(status ?? "") &&
                    (transport.map { ["stdio", "http", "sse", "memory"].contains($0) } ?? true)
            }
        }
    }

    package let scope, capturedAt: String
    package let total: Int
    package let items: [Item]
}

extension Workspace {
    package func resourceOwner(_ target: Target) -> AdminResourceOwner? {
        guard ready, selection == target, let key = target.key, data.current(key.computer),
              let computer = adminComputer(key.computer), computer.generation == target.generation,
              let row = data.session(key), row.isOpen != false, row.launchStopping != true,
              let detail, detail.key == key, detailError == nil, detail.isOpen != false, detail.launchStopping != true,
              detail.cwd == row.cwd, detail.provider == row.provider, detail.executionMode == row.executionMode,
              detail.launchId == row.launchId, let provider = row.provider, ["copilot", "claude"].contains(provider),
              let mode = row.executionMode, ["sdk", "tmux"].contains(mode),
              data.capability(row)?.supportsSessionResources == true else { return nil }
        return .init(target: target, computer: computer, provider: provider, cwd: row.cwd, mode: mode, launch: row.launchId)
    }

    package func sessionResources(_ owner: AdminResourceOwner, _ kind: AdminResources.Kind) async -> AdminResources? {
        struct Reply: Decodable {
            let computerId, sessionId, provider, scope, capturedAt: String
            let totalCount: Int?
            let truncated: Bool?
            let skills, servers: [AdminResources.Item]?
        }
        guard canAdminister, let key = owner.target.key, resourceOwner(owner.target) == owner else { return nil }
        return await action(owner.target) { hub in
            let result: Reply = try await hub.request(hub.route(key) + "/" + kind.rawValue)
            guard resourceOwner(owner.target) == owner, result.computerId == key.computer,
                  result.sessionId == key.session, result.provider == owner.provider else { throw HubError.changed }
            guard let rows = kind == .skills ? result.skills : result.servers,
                  (kind == .skills ? result.servers : result.skills) == nil,
                  rows.count <= 2000, rows.allSatisfy({ $0.valid(kind) }),
                  ["session", "workspace", "last-known", "unavailable"].contains(result.scope),
                  (try? Date(result.capturedAt, strategy: .iso8601)) != nil ||
                  (try? Date(result.capturedAt, strategy: .iso8601.time(includingFractionalSeconds: true))) != nil
            else { throw HubError.malformed }
            let total = result.totalCount ?? rows.count
            guard total >= rows.count, (total > rows.count) == (result.truncated == true),
                  result.scope != "unavailable" || total == 0 else { throw HubError.malformed }
            return AdminResources(scope: result.scope, capturedAt: result.capturedAt, total: total, items: rows)
        }
    }
}
