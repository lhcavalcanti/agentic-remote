import Foundation

package enum OrganizationEdit: Sendable, Equatable {
    case create(String), rename(String, String), delete(String)
    case collapse(String, Bool), categoryIndex(String, Int), collapsedShows(String)
    case move(Key, category: String?, index: Int?)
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
    package static func placement(_ key: Key, over anchor: Key, after: Bool, in snapshot: Snapshot,
                                  visible: Set<String>) -> (edit: OrganizationEdit, slot: SessionForkRow.Placement)? {
        guard snapshot.categoryRevision >= 0, snapshot.manualOrder,
              visible.contains(key.orderID), visible.contains(anchor.orderID),
              let moving = snapshot.session(key) else { return nil }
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
        guard let slot = SessionForkRow.placement(moving: moving, over: anchor, after: after,
                                                 order: raw, rows: rows, lane: group == nil) else { return nil }
        if let group { return (.move(key, category: group.id, index: slot.index), slot) }
        return (.lane(key.computer, expected: raw, order: slot.order), slot)
    }

    package static func step(_ item: OrganizationItem, by step: Int, in snapshot: Snapshot,
                             visible: Set<String>, display: [SessionForkRow]? = nil, projected: Bool = true) -> OrganizationEdit? {
        let destination: OrganizationDestination
        switch item {
        case .category(let id):
            guard let index = snapshot.categories.firstIndex(where: { $0.id == id }),
                  snapshot.categories.indices.contains(index + step) else { return nil }
            destination = .categoryOrder(snapshot.categories[index + step].id, after: step > 0)
        case .session(let key):
            if projected, let display {
                guard let over = SessionForkRow.neighbor(key, by: step, in: display) else { return nil }
                destination = .row(over, after: step > 0)
                break
            }
            let group = snapshot.categories.first { $0.sessions.contains(key.orderID) }
            let categorized = Set(snapshot.categories.flatMap(\.sessions))
            let raw = group?.sessions ?? (snapshot.order.order[key.computer] ?? []).filter { !categorized.contains($0) }
            let byID = Dictionary(snapshot.sessions.map { ($0.key.orderID, $0) }, uniquingKeysWith: { first, _ in first })
            let rows = raw.filter { visible.contains($0) }.compactMap { byID[$0] }
            if projected {
                guard let over = SessionForkRow.neighbor(key, by: step, in: SessionForkRow.display(rows)) else { return nil }
                return placement(key, over: over, after: step > 0, in: snapshot, visible: visible)?.edit
            }
            let members = rows.map(\.key)
            guard let index = members.firstIndex(of: key), members.indices.contains(index + step) else { return nil }
            destination = .row(members[index + step], after: step > 0)
        }
        return drop(item, at: destination, in: snapshot, visible: visible, projected: projected)
    }

    package static func drop(_ item: OrganizationItem, at destination: OrganizationDestination,
                             in snapshot: Snapshot, visible: Set<String>, projected: Bool = true) -> OrganizationEdit? {
        guard snapshot.categoryRevision >= 0 else { return nil }
        if case .category(let id) = item {
            guard case .categoryOrder(let target, let after) = destination, target != id,
                  let from = snapshot.categories.firstIndex(where: { $0.id == id }) else { return nil }
            let rest = snapshot.categories.filter { $0.id != id }
            guard let over = rest.firstIndex(where: { $0.id == target }) else { return nil }
            let index = over + (after ? 1 : 0)
            return index == from ? nil : .categoryIndex(id, index)
        }
        guard case .session(let key) = item, snapshot.manualOrder, snapshot.session(key) != nil else { return nil }
        let from = snapshot.categories.first { $0.sessions.contains(key.orderID) }
        let categorized = Set(snapshot.categories.flatMap(\.sessions))
        var target: Category?
        var over: Key?
        var after = false
        var computer: String?
        switch destination {
        case .category(let id):
            guard let category = snapshot.categories.first(where: { $0.id == id }) else { return nil }
            target = category
        case .computer(let id): computer = id
        case .row(let anchor, let lower):
            if projected {
                if from != nil && !categorized.contains(anchor.orderID) {
                    guard key.computer == anchor.computer, snapshot.session(anchor) != nil,
                          visible.contains(anchor.orderID), visible.contains(key.orderID) else { return nil }
                    return .move(key, category: nil, index: nil)
                }
                return placement(key, over: anchor, after: lower, in: snapshot, visible: visible)?.edit
            }
            // Organize shows the ungrouped stored order, including hidden rows.
            let members = Set(from?.sessions ?? snapshot.sessions.filter {
                $0.computerId == key.computer && !categorized.contains($0.key.orderID)
            }.map(\.key.orderID)).intersection(visible)
            guard anchor != key, snapshot.session(anchor) != nil,
                  !forkRelated(key, anchor, in: snapshot, members: members) else { return nil }
            over = anchor
            after = lower
            target = snapshot.categories.first { $0.sessions.contains(anchor.orderID) }
            computer = anchor.computer
        case .categoryOrder: return nil
        }
        if let target {
            let rest = target.sessions.filter { $0 != key.orderID }
            guard let over, let at = rest.firstIndex(of: over.orderID) else {
                return from?.id == target.id ? nil : .move(key, category: target.id, index: nil)
            }
            // Web v2 takes the target's slot within a category, and uses the
            // dropped half when entering from elsewhere.
            if from?.id == target.id {
                guard let source = target.sessions.firstIndex(of: key.orderID),
                      let anchor = target.sessions.firstIndex(of: over.orderID) else { return nil }
                after = source < anchor
            }
            let index = at + (after ? 1 : 0)
            var result = rest
            result.insert(key.orderID, at: index)
            return result == target.sessions ? nil : .move(key, category: target.id, index: index)
        }
        guard computer == key.computer else { return nil }
        if from != nil { return .move(key, category: nil, index: nil) }
        guard let over, snapshot.supportsGuardedReorder, let lane = snapshot.order.order[key.computer] else { return nil }
        let order = reorder(lane, active: key.orderID, over: over.orderID, visible: visible.subtracting(categorized))
        return order == lane ? nil : .lane(key.computer, expected: lane, order: order)
    }

    private static func forkRelated(_ a: Key, _ b: Key, in snapshot: Snapshot, members: Set<String>) -> Bool {
        func ancestor(_ parent: Key, of child: Key) -> Bool {
            var row = members.contains(child.orderID) ? snapshot.session(child) : nil, seen: Set<Key> = [child]
            while let current = row, let fork = current.forkedFrom {
                let key = Key(computer: current.computerId, session: fork.sessionId)
                guard members.contains(key.orderID), seen.insert(key).inserted,
                      let next = snapshot.session(key) else { return false }
                if key == parent { return true }
                row = next
            }
            return false
        }
        return ancestor(a, of: b) || ancestor(b, of: a)
    }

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
        guard epoch == self.epoch, !busy, !organizationUncertain else { return false }
        let reply: Hub.OrganizationReply? = await action(nil, organization: true) { hub in
            guard self.data.categoryRevision == revision else { throw HubError.response(409) }
            return try await hub.organize(edit, revision: revision)
        }
        guard epoch == self.epoch else { return false }
        guard let reply else {
            if organizationUncertain { await refresh() }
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
