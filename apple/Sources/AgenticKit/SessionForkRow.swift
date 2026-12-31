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

    /// Within a section only the root's position changes. Across sections
    /// preview the same complete family that the hub will insert atomically.
    static func placement(moving key: Key, over target: Key, after lower: Bool,
                                  order: [String], rows: [String: Session], lane: Bool,
                                  incoming: [Session]) -> Placement? {
        let stored = Set(order)
        // A roster update can precede the lane snapshot. Never plan against a
        // smaller family than the user sees or submit an incomplete lane.
        guard key != target, stored.count == order.count,
              !lane || rows.keys.allSatisfy(stored.contains) else { return nil }
        let source = order.firstIndex(of: key.orderID)
        guard !lane || source != nil else { return nil }
        let members = order.compactMap { rows[$0] }
        let joining = incoming.filter { rows[$0.key.orderID] != nil }
        let before = display(source == nil ? members + joining : members)
        guard let start = before.firstIndex(where: { $0.id == (joining.first?.key ?? key) }),
              let hover = before.firstIndex(where: { $0.id == target }) else { return nil }
        func end(_ index: Int) -> Int {
            before[(index + 1)...].firstIndex { $0.depth <= before[index].depth } ?? before.count
        }
        var stop = end(start)
        if source == nil {
            // Hidden ancestors can leave several visible roots. Each root may
            // also pick up children already filed in the destination.
            let arriving = Set(joining.map(\.key))
            while stop < before.count, arriving.contains(before[stop].id) { stop = end(stop) }
            guard !arriving.isEmpty, arriving.isSubset(of: before[start..<stop].map(\.id)) else { return nil }
        }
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
        guard gap <= start || gap >= stop else { return nil }
        let insertion = gap > start ? gap - (stop - start) : gap
        guard source == nil || insertion != start else { return nil }

        var next = order
        var block = incoming.map(\.key.orderID)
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
        // Rejoining children may change sibling order inside the block, but
        // its visible bounds and all unrelated rows must match the marker.
        var projected = display(next.compactMap { rows[$0] }).map(\.id)
        guard projected.count == before.count else { return nil }
        let placed = insertion..<(insertion + stop - start)
        if source != nil, !projected[placed].elementsEqual(before[start..<stop].map(\.id)) { return nil }
        projected.removeSubrange(placed)
        var remaining = before.map(\.id)
        remaining.removeSubrange(start..<stop)
        guard projected == remaining else { return nil }
        return Placement(marker: before[marker].id, after: after, order: next, index: index)
    }
}
