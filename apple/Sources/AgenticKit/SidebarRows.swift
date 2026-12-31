/// The sidebar and its digit shortcuts share one projection, including rows that
/// haven't been mounted by the lazy stack yet.
package struct SidebarRows {
    package struct Group: Identifiable {
        package let category: Category
        package let members, shown: [Session]
        package var display: [SessionForkRow] { SessionForkRow.display(shown) }
        package let collapsed: Bool
        package let attention, unread: Int
        package var id: String { category.id }
    }

    package struct Lane: Identifiable {
        package let computer: Computer
        package let rows: [Session]
        package var display: [SessionForkRow] { SessionForkRow.display(rows) }
        package var id: String { computer.id }
    }

    package let groups: [Group]
    package let lanes: [Lane]
    package let numbered: [Session]
    package let noMatches: Bool

    package init(_ data: Snapshot, visible: [Session], filtering: Bool, selected: Key?, revealed: Key?,
                 expanded: Set<String> = []) {
        noMatches = visible.isEmpty && !data.sessions.isEmpty
        let byKey = Dictionary(visible.map { ($0.key.orderID, $0) }, uniquingKeysWith: { first, _ in first })
        let grouped = Set(data.categories.flatMap(\.sessions))
        groups = data.categories.compactMap { category in
            let keys = Set(category.sessions)
            let members = data.manualOrder ? category.sessions.compactMap { byKey[$0] } :
                visible.filter { keys.contains($0.key.orderID) }
            guard !filtering || !members.isEmpty else { return nil }
            let collapsed = category.collapsed && !filtering && !expanded.contains(category.id)
            let attention = members.filter(\.needsYou)
            let unread = members.filter { data.unread.contains($0.key.orderID) }
            let priority = attention + (data.collapsedShows == "attention" ? [] : unread.filter { !$0.needsYou })
            let kept = Set(priority.prefix(3).map(\.key))
            let shown = !collapsed ? members : data.collapsedShows == "none" ? [] : members.filter {
                kept.contains($0.key) || $0.key == selected || $0.key == revealed
            }
            return Group(category: category, members: members, shown: shown, collapsed: collapsed,
                         attention: attention.count, unread: unread.count)
        }
        let remaining = Dictionary(grouping: visible.filter { !grouped.contains($0.key.orderID) }, by: \.computerId)
        lanes = data.computers.compactMap { computer in
            let rows = remaining[computer.id] ?? []
            return filtering && rows.isEmpty ? nil : Lane(computer: computer, rows: rows)
        }
        numbered = Array((groups.flatMap(\.shown) + lanes.flatMap(\.rows)).prefix(9))
    }
}
