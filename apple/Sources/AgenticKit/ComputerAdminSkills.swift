import CryptoKit
import Foundation

package struct AdminSkills: Sendable {
    struct Entry: Decodable, Equatable {
        let name, source: String
        let enabled, manageable: Bool
        let fingerprint: Data

        init(from decoder: Decoder) throws {
            // Detect a replaced skill even when the CLI settings revision hasn't
            // changed. Keep no paths, frontmatter descriptions or provider errors.
            struct Row: Decodable {
                let name, source, location, description: String
                let enabled: Bool
                let manageable: Bool?
                let reason: String?
            }
            let row = try Row(from: decoder)
            guard AdminComputer.safeLabel(row.name), row.name.wholeMatch(of: /[A-Za-z0-9][A-Za-z0-9._: -]{0,128}/) != nil,
                  ["user", "configured", "repository", "plugin", "builtin"].contains(row.source),
                  Hub.valid(row.location, limit: 4096), row.description.utf16.count <= 4096
            else { throw HubError.malformed }
            name = row.name
            source = row.source
            enabled = row.enabled
            manageable = row.manageable == true && row.reason == nil
            fingerprint = Data(SHA256.hash(data: try JSONEncoder().encode([row.location, row.description])))
        }
    }

    package struct Group: Identifiable, Sendable, Equatable {
        let entry: Entry
        package var id: String { entry.name.lowercased() }
        package var name: String { entry.name }
        package var enabled: Bool { entry.enabled }
        package var source: String { entry.source }
        package let count: Int
        package let canToggle: Bool
    }

    package let computer: AdminComputer
    let revision: String
    package let groups: [Group]
    package let warningCount: Int
}

extension Workspace {
    private func readSkills(_ target: AdminComputer, hub: Hub, body: Data? = nil) async throws -> AdminSkills {
        struct Reply: Decodable { let revision: String; let skills: [AdminSkills.Entry]; let warnings: [String] }
        let reply: Reply = try await hub.request(target.path + "/skills", body: body,
            generation: body == nil ? nil : target.generation, method: body == nil ? nil : "PATCH")
        guard reply.revision.wholeMatch(of: /[a-f0-9]{64}/) != nil, reply.skills.count <= 1000,
              reply.warnings.count <= 100 else { throw body == nil ? HubError.malformed : HubError.uncertain }
        let names = Dictionary(grouping: reply.skills) { $0.name.lowercased() }
        // Disabled bare names can also change plugin-qualified skills. Never offer
        // a broad change when multiple copies or a plugin alias might be affected.
        let aliases = Set(names.keys.flatMap { name in
            name.indices.filter { name[$0] == ":" }.map { String(name[name.index(after: $0)...]) }
        })
        let groups = names.compactMap { name, entries -> AdminSkills.Group? in
            guard let first = entries.first else { return nil }
            return .init(entry: first, count: entries.count, canToggle: entries.count == 1 && first.manageable &&
                         !aliases.contains(name) && reply.skills.count < 1000)
        }.sorted { $0.id < $1.id }
        return AdminSkills(computer: target, revision: reply.revision, groups: groups, warningCount: reply.warnings.count)
    }

    package func computerSkills(_ target: AdminComputer) async -> AdminSkills? {
        guard canAdminister, target.copilot else { return nil }
        return await action(nil) { hub in
            try await verifyAdmin(target, hub: hub)
            let book = try await readSkills(target, hub: hub)
            try validateAdmin(target, hub: hub)
            return book
        }
    }

    func toggleSkill(_ book: AdminSkills, group: AdminSkills.Group, hub: Hub) async throws {
        struct Toggle: Encodable { let name, revision: String; let enabled: Bool; let confirmed = true }
        guard book.computer.copilot, group.canToggle, book.groups.contains(group) else { throw HubError.invalidInput }
        try await verifyAdmin(book.computer, hub: hub)
        let current = try await readSkills(book.computer, hub: hub)
        try validateAdmin(book.computer, hub: hub)
        guard current.revision == book.revision, current.groups.contains(group) else { throw HubError.changed }
        let toggle = Toggle(name: group.name, revision: book.revision, enabled: !group.enabled)
        let result = try await readSkills(book.computer, hub: hub, body: JSONEncoder().encode(toggle))
        guard result.revision != book.revision, let updated = result.groups.first(where: { $0.id == group.id }),
              updated.canToggle, updated.enabled == toggle.enabled, updated.name == group.name,
              updated.entry.fingerprint == group.entry.fingerprint, updated.source == group.source
        else { throw HubError.uncertain }
    }
}
