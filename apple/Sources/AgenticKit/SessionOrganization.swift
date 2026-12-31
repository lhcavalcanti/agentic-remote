import Foundation

package enum OrganizationEdit: Sendable, Equatable {
    case create(String), rename(String, String), delete(String)
    case collapse(String, Bool), categoryIndex(String, Int), collapsedShows(String)
    case move([Key], category: String?, index: Int?)
    case lane(String, expected: [String], order: [String])
}

package enum OrganizationItem: Hashable, Sendable {
    case session(Key), category(String)
}

package enum OrganizationDestination: Equatable, Sendable {
    case category(String), computer(String), row(Key, after: Bool), categoryOrder(String, after: Bool)
}

package struct OrganizationCapture: Sendable {
    package let snapshot: Snapshot
    package let epoch: UUID

    package init(_ snapshot: Snapshot, epoch: UUID) {
        self.snapshot = snapshot
        self.epoch = epoch
    }

    package func matches(_ current: Snapshot, epoch: UUID) -> Bool {
        guard self.epoch == epoch, snapshot.categoryRevision == current.categoryRevision,
              snapshot.order.order == current.order.order, snapshot.order.hidden == current.order.hidden,
              snapshot.order.showHidden == current.order.showHidden,
              snapshot.canReorderSessions == current.canReorderSessions,
              snapshot.settings?.values.sessionSort == current.settings?.values.sessionSort,
              snapshot.supportsGuardedReorder == current.supportsGuardedReorder,
              snapshot.computers.count == current.computers.count,
              snapshot.sessions.count == current.sessions.count else { return false }
        return snapshot.computers.allSatisfy { old in
            current.computers.contains {
                $0.id == old.id && $0.lifecycleGeneration == old.lifecycleGeneration && $0.registrationId == old.registrationId
            }
        } && snapshot.sessions.allSatisfy { old in
            guard let row = current.session(old.key) else { return false }
            return row.launchId == old.launchId && row.provider == old.provider &&
                row.executionMode == old.executionMode && row.forkedFrom == old.forkedFrom
        }
    }
}

package enum SessionOrganization {
    /// Section membership, not the current filter, determines which forks
    /// travel together. A fork already filed elsewhere stays there.
    static func family(_ key: Key, in snapshot: Snapshot) -> [Session] {
        let members: [Session]
        if let category = snapshot.categories.first(where: { $0.sessions.contains(key.orderID) }) {
            let rows = Dictionary(uniqueKeysWithValues: snapshot.sessions.filter { $0.computerId == key.computer }
                .map { ($0.key.orderID, $0) })
            members = category.sessions.compactMap { rows[$0] }
        } else {
            let categorized = Set(snapshot.categories.flatMap(\.sessions))
            members = snapshot.sessions.filter { $0.computerId == key.computer && !categorized.contains($0.key.orderID) }
        }
        let rows = SessionForkRow.display(members)
        guard let index = rows.firstIndex(where: { $0.id == key }),
              let root = rows[...index].lastIndex(where: { $0.depth == 0 }) else { return [] }
        let end = rows[(index + 1)...].firstIndex { $0.depth == 0 } ?? rows.count
        return rows[root..<end].map(\.session)
    }

    package static func categorize(_ key: Key, into category: String?, in snapshot: Snapshot) -> OrganizationEdit? {
        let source = snapshot.categories.first { $0.sessions.contains(key.orderID) }
        guard source?.id != category, snapshot.categoryRevision >= 0,
              category == nil || snapshot.categories.contains(where: { $0.id == category }) else { return nil }
        let keys = family(key, in: snapshot).map(\.key)
        return keys.isEmpty ? nil : .move(keys, category: category, index: nil)
    }

    package static func placement(_ key: Key, over anchor: Key, after: Bool, in snapshot: Snapshot,
                                  visible: Set<String>) -> (edit: OrganizationEdit, slot: SessionForkRow.Placement)? {
        guard snapshot.categoryRevision >= 0, snapshot.canReorderSessions,
              visible.contains(key.orderID), visible.contains(anchor.orderID) else { return nil }
        let group = snapshot.categories.first { $0.sessions.contains(anchor.orderID) }
        let categorized = Set(snapshot.categories.flatMap(\.sessions))
        if group == nil {
            guard key.computer == anchor.computer, !categorized.contains(key.orderID),
                  snapshot.supportsGuardedReorder else { return nil }
        }
        guard let raw = group?.sessions ?? snapshot.order.order[key.computer] else { return nil }
        let rows = Dictionary(snapshot.sessions.compactMap { row -> (String, Session)? in
            let id = row.key.orderID
            guard visible.contains(id), group != nil || (!categorized.contains(id) && row.computerId == key.computer)
            else { return nil }
            return (id, row)
        }, uniquingKeysWith: { first, _ in first })
        let incoming = group != nil && !raw.contains(key.orderID) ? family(key, in: snapshot) : []
        guard let slot = SessionForkRow.placement(moving: key, over: anchor, after: after,
                                                 order: raw, rows: rows, lane: group == nil, incoming: incoming) else { return nil }
        if let group {
            let keys = incoming.isEmpty ? [key] : incoming.map(\.key)
            return (.move(keys, category: group.id, index: slot.index), slot)
        }
        return (.lane(key.computer, expected: raw, order: slot.order), slot)
    }

    package static func step(_ item: OrganizationItem, by step: Int, in snapshot: Snapshot,
                             visible: Set<String>, display: [SessionForkRow]? = nil) -> OrganizationEdit? {
        let destination: OrganizationDestination
        switch item {
        case .category(let id):
            guard let index = snapshot.categories.firstIndex(where: { $0.id == id }),
                  snapshot.categories.indices.contains(index + step) else { return nil }
            destination = .categoryOrder(snapshot.categories[index + step].id, after: step > 0)
        case .session(let key):
            if let display {
                guard let over = SessionForkRow.neighbor(key, by: step, in: display) else { return nil }
                destination = .row(over, after: step > 0)
                break
            }
            let group = snapshot.categories.first { $0.sessions.contains(key.orderID) }
            let categorized = Set(snapshot.categories.flatMap(\.sessions))
            let raw = group?.sessions ?? (snapshot.order.order[key.computer] ?? []).filter { !categorized.contains($0) }
            let byID = Dictionary(snapshot.sessions.map { ($0.key.orderID, $0) }, uniquingKeysWith: { first, _ in first })
            let rows = raw.filter { visible.contains($0) }.compactMap { byID[$0] }
            guard let over = SessionForkRow.neighbor(key, by: step, in: SessionForkRow.display(rows)) else { return nil }
            destination = .row(over, after: step > 0)
        }
        return drop(item, at: destination, in: snapshot, visible: visible)
    }

    package static func drop(_ item: OrganizationItem, at destination: OrganizationDestination,
                             in snapshot: Snapshot, visible: Set<String>) -> OrganizationEdit? {
        guard snapshot.categoryRevision >= 0 else { return nil }
        if case .category(let id) = item {
            guard case .categoryOrder(let target, let after) = destination, target != id,
                  let from = snapshot.categories.firstIndex(where: { $0.id == id }) else { return nil }
            let rest = snapshot.categories.filter { $0.id != id }
            guard let over = rest.firstIndex(where: { $0.id == target }) else { return nil }
            let index = over + (after ? 1 : 0)
            return index == from ? nil : .categoryIndex(id, index)
        }
        guard case .session(let key) = item, snapshot.canReorderSessions, snapshot.session(key) != nil else { return nil }
        switch destination {
        case .category(let id):
            return categorize(key, into: id, in: snapshot)
        case .computer(let id):
            guard key.computer == id else { return nil }
            return categorize(key, into: nil, in: snapshot)
        case .row(let anchor, let lower):
            if snapshot.categories.contains(where: { $0.sessions.contains(key.orderID) }),
               !snapshot.categories.contains(where: { $0.sessions.contains(anchor.orderID) }) {
                guard key.computer == anchor.computer, snapshot.session(anchor) != nil,
                      visible.contains(anchor.orderID), visible.contains(key.orderID) else { return nil }
                return categorize(key, into: nil, in: snapshot)
            }
            return placement(key, over: anchor, after: lower, in: snapshot, visible: visible)?.edit
        case .categoryOrder: return nil
        }
    }
}

extension Workspace {
    /// The editor names its workspace and category revision, not whichever
    /// profile or newer organization happens to be active after an await.
    @discardableResult
    package func organize(_ edit: OrganizationEdit, epoch: UUID, revision: Int) async -> Bool {
        guard epoch == self.epoch, !busy, !organizationNeedsReview, !reviewingOrganization else { return false }
        let reply: Hub.OrganizationReply? = await action(nil, organization: true) { hub in
            guard self.data.categoryRevision == revision else { throw HubError.response(409) }
            return try await hub.organize(edit, revision: revision)
        }
        guard epoch == self.epoch else { return false }
        guard let reply else {
            if organizationNeedsReview { await refresh() }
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
