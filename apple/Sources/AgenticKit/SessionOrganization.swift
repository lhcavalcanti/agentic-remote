import Foundation

package enum OrganizationEdit: Sendable {
    case create(String), rename(String, String), delete(String)
    case collapse(String, Bool), categoryIndex(String, Int), collapsedShows(String)
    case move(Key, category: String?, index: Int?)
    case lane(String, expected: [String], order: [String])
}

package enum SessionOrganization {
    /// Matches web v2: invisible entries follow their preceding visible row,
    /// while an invisible prefix stays in place. Never submit a filtered lane.
    package static func reorder(_ order: [String], active: String, over: String, visible: Set<String>) -> [String] {
        var prefix = [String](), blocks = [[String]]()
        for key in order {
            if visible.contains(key) { blocks.append([key]) }
            else if !blocks.isEmpty { blocks[blocks.count - 1].append(key) }
            else { prefix.append(key) }
        }
        guard let from = blocks.firstIndex(where: { $0.first == active }),
              let to = blocks.firstIndex(where: { $0.first == over }), from != to else { return order }
        let moved = blocks.remove(at: from)
        blocks.insert(moved, at: to)
        return prefix + blocks.flatMap { $0 }
    }
}

extension Workspace {
    /// The editor names its workspace and category revision, not whichever
    /// profile or newer organization happens to be active after an await.
    @discardableResult
    package func organize(_ edit: OrganizationEdit, epoch: UUID, revision: Int) async -> Bool {
        guard epoch == self.epoch else { return false }
        let reply: Hub.OrganizationReply? = await action(nil) { hub in
            guard self.data.categoryRevision == revision else { throw HubError.response(409) }
            return try await hub.organize(edit, revision: revision)
        }
        guard epoch == self.epoch else { return false }
        guard let reply else {
            if actionUncertain { await refresh() }
            return false
        }
        if let groups = reply.groups, groups.revision >= data.categoryRevision {
            data.categories = groups.categories
            data.categoryRevision = groups.revision
            data.collapsedShows = groups.collapsedShows ?? "attention-unread"
        }
        if let order = reply.order { data.apply(order) }
        return true
    }
}
