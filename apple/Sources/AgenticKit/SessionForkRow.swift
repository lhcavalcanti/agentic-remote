/// A display-only projection of one already filtered, expanded or collapsed section.
package struct SessionForkRow: Identifiable {
    package let session: Session
    package let depth: Int
    package let parentTitle: String?
    package var id: Key { session.key }
    package var indent: Int { min(depth, 2) }
    package var relationship: String? {
        guard session.forkedFrom != nil else { return nil }
        return parentTitle.map { "Forked from \($0)" } ?? "Forked session"
    }

    package static func display(_ sessions: [Session]) -> [Self] {
        guard sessions.contains(where: { $0.forkedFrom != nil }) else {
            return sessions.map { Self(session: $0, depth: 0, parentTitle: nil) }
        }
        var keys = Set<Key>()
        let rows = sessions.filter { keys.insert($0.key).inserted }
        var parents = [Key: Key]()
        for row in rows {
            guard let fork = row.forkedFrom, Hub.validID(fork.sessionId) else { continue }
            let parent = Key(computer: row.computerId, session: fork.sessionId)
            if parent != row.key && keys.contains(parent) { parents[row.key] = parent }
        }

        // Break only the cycle. A valid child leading into it stays attached.
        var checked = Set<Key>()
        for row in rows where !checked.contains(row.key) {
            var path = Set<Key>()
            var current = row.key
            while !checked.contains(current), let parent = parents[current] {
                if !path.insert(current).inserted {
                    while let next = parents.removeValue(forKey: current) { current = next }
                    break
                }
                current = parent
            }
            checked.formUnion(path)
        }

        var children = [Key: [Int]]()
        var pending = [(index: Int, depth: Int, parent: String?)]()
        for index in rows.indices.reversed() {
            if let parent = parents[rows[index].key] { children[parent, default: []].append(index) }
            else { pending.append((index, 0, nil)) }
        }
        var result = [Self]()
        while let item = pending.popLast() {
            let row = rows[item.index]
            result.append(Self(session: row, depth: item.depth, parentTitle: item.parent))
            for child in children[row.key] ?? [] { pending.append((child, item.depth + 1, row.title)) }
        }
        return result
    }

    package struct Placement {
        package let marker: Key
        package let after: Bool
        package let order: [String]
        package let index: Int
    }

    package static func neighbor(_ key: Key, by step: Int, in rows: [Self]) -> Key? {
        guard let index = rows.firstIndex(where: { $0.id == key }) else { return nil }
        if step == -1 { return index > 0 ? rows[index - 1].id : nil }
        guard step == 1 else { return nil }
        return rows[(index + 1)...].first { $0.depth <= rows[index].depth }?.id
    }

    /// Translate a visible gap into a single stored move. A parent and its visible
    /// descendants move together on screen; only its root changes saved slots.
    package static func placement(moving row: Session, over target: Key, after lower: Bool,
                                  order: [String], rows: [String: Session], lane: Bool) -> Placement? {
        let key = row.key
        let stored = Set(order)
        // A roster update can precede the lane snapshot. Never plan against a
        // smaller family than the user sees or submit an incomplete lane.
        guard key != target, stored.count == order.count,
              !lane || rows.keys.allSatisfy(stored.contains) else { return nil }
        let source = order.firstIndex(of: key.orderID)
        guard !lane || source != nil else { return nil }
        let members = order.compactMap { rows[$0] }
        let before = display(source == nil ? members + [row] : members)
        guard let start = before.firstIndex(where: { $0.id == key }),
              let hover = before.firstIndex(where: { $0.id == target }) else { return nil }
        func end(_ index: Int) -> Int {
            before[(index + 1)...].firstIndex { $0.depth <= before[index].depth } ?? before.count
        }
        let stop = end(start)
        guard !(start..<stop).contains(hover) else { return nil }
        let after = source == nil ? lower : hover > start
        var peer = hover
        while peer > 0 && before[peer].depth > before[start].depth { peer -= 1 }
        let sibling = before[peer].depth == before[start].depth &&
            !before[min(start, peer)...max(start, peer)].contains { $0.depth < before[start].depth }
        guard sibling || source == nil else { return nil }
        if !sibling { peer = hover }
        let marker = after && sibling ? end(peer) - 1 : peer
        let gap = marker + (after ? 1 : 0)
        var expected = before.map(\.id)
        let family = Array(expected[start..<stop])
        expected.removeSubrange(start..<stop)
        expected.insert(contentsOf: family, at: gap > start ? gap - family.count : gap)
        guard source == nil || expected != before.map(\.id) else { return nil }

        var next = order
        var block = [key.orderID]
        if let source {
            var limit = source + 1
            if lane {
                // In a lane only, hidden and unlisted followers travel with the row.
                while limit < order.count && rows[order[limit]] == nil { limit += 1 }
            }
            block = Array(order[source..<limit])
            next.removeSubrange(source..<limit)
        }
        guard var index = next.firstIndex(of: before[peer].id.orderID) else { return nil }
        if after {
            index += 1
            if lane { while index < next.count && rows[next[index]] == nil { index += 1 } }
        }
        next.insert(contentsOf: block, at: index)
        // A cross-section move can introduce previously absent parentage.
        // Refuse an edit that the destination cannot actually display at the marker.
        guard display(next.compactMap { $0 == key.orderID ? row : rows[$0] }).map(\.id) == expected else { return nil }
        return Placement(marker: before[marker].id, after: after, order: next, index: index)
    }
}
