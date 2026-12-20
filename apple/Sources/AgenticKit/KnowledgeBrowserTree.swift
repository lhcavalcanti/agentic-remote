import Foundation

extension Directory.Item {
    package var directory: Bool { kind == "directory" }

    package static func ordered(_ lhs: Self, _ rhs: Self) -> Bool {
        if lhs.directory != rhs.directory { return lhs.directory }
        return lhs.name.localizedStandardCompare(rhs.name) == .orderedAscending
    }
}

struct KnowledgeBranch {
    var entries: [Directory.Item]?
    var request: UUID?
    var failed = false
}

package struct KnowledgeTreeRow: Identifiable {
    package let path: String
    package let depth: Int
    package var item: Directory.Item?
    package var expanded = false
    package var status: String?
    package var retry = false
    package var id: String { item == nil ? "/status/" + path : path }
}

package enum KnowledgeTreeMove {
    case home, end, up, down, left, right

    package func destination(in rows: [KnowledgeTreeRow], from current: String?) -> String? {
        let items = rows.filter { $0.item != nil }
        if self == .end { return items.last?.path }
        guard self != .home, let i = items.firstIndex(where: { $0.path == current }) else {
            return items.first?.path
        }
        let row = items[i]
        switch self {
        case .up: return items[max(0, i - 1)].path
        case .down: return items[min(items.count - 1, i + 1)].path
        case .left: return row.depth > 0 ? KnowledgeTree.parent(row.path) : row.path
        case .right:
            if row.expanded, i + 1 < items.count, items[i+1].depth > row.depth { return items[i+1].path }
            return row.path
        default: return row.path
        }
    }
}

enum KnowledgeTree {
    static func parent(_ path: String) -> String {
        guard let slash = path.lastIndex(of: "/") else { return "." }
        return String(path[..<slash])
    }

    static func chain(_ path: String) -> [String] {
        guard path != "." else { return [] }
        var result = path.indices.filter { path[$0] == "/" }.map { String(path[..<$0]) }
        result.append(path)
        return result
    }

    static func rows(_ branches: [String: KnowledgeBranch], expanded: Set<String>) -> [KnowledgeTreeRow] {
        var rows = [KnowledgeTreeRow]()
        func visit(_ path: String, depth: Int) {
            guard let branch = branches[path] else { return }
            if branch.failed {
                rows.append(.init(path: path, depth: depth, status: "Folder unavailable", retry: true))
            } else if branch.request != nil {
                rows.append(.init(path: path, depth: depth,
                                  status: branch.entries == nil ? "Loading…" : "Refreshing…"))
            } else if branch.entries?.isEmpty == true {
                rows.append(.init(path: path, depth: depth, status: "Empty folder"))
            }
            // ReadingScope accepts unique direct children only, so no branch can reach an ancestor.
            for item in branch.entries ?? [] {
                let open = item.directory && expanded.contains(item.path)
                rows.append(.init(path: item.path, depth: depth, item: item, expanded: open))
                if open { visit(item.path, depth: depth + 1) }
            }
        }
        visit(".", depth: 0)
        return rows
    }
}
