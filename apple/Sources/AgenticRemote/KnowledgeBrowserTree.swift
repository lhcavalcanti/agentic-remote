import AgenticKit
import SwiftUI

struct KnowledgeBrowserTree: View {
    let library: KnowledgeBrowser
    let space: Workspace
    let scope: ReadingScope
    let onOpen: (Directory.Item) -> Void
    @Environment(\.v2Scheme) private var scheme
    @FocusState private var focused: Bool
    @LocalState private var cursor: String?
    @LocalState private var top: String?
    @LocalState private var restoring = true
    @LocalState private var requested: String?
    private var p: Palette { Palette(scheme) }
    private var current: Bool { library.scope == scope && scope.current(space) }

    var body: some View {
        let rows = library.rows
        ScrollViewReader { reader in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 1) {
                    ForEach(rows) { row in
                        if let item = row.item {
                            entry(item, row: row)
                        } else {
                            status(row)
                        }
                    }
                }.scrollTargetLayout()
            }
            .scrollPosition(id: $top, anchor: .top)
            .sampleFrame("tree")
            .onScrollPhaseChange { _, phase in
                if phase == .interacting { restoring = false }
                if phase == .idle, let top, !restoring, current, !top.hasPrefix("/") {
                    library.treeTop = top
                }
            }
            .onChange(of: library.reveal) {
                restoring = false
                requested = library.reveal
            }
            .task(id: scrollTarget(rows)) {
                guard let path = scrollTarget(rows) else { return }
                if restoring { reader.scrollTo(path, anchor: .top) }
                else { reader.scrollTo(path == "." ? rows.first?.id ?? "." : path) }
                requested = nil
                restoring = false
            }
            .focusable().focused($focused).focusEffectDisabled()
            .onChange(of: focused) {
                if focused, cursor == nil { cursor = library.selectedPath ?? rows.first(where: { $0.item != nil })?.path }
            }
            .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow, .home, .end, .return, .space]) { press in
                key(press.key, rows: rows, reader: reader)
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Knowledge file tree")
            .accessibilityHint("Use the arrow keys to move, expand and collapse. Press Return to open.")
        }
    }

    private func scrollTarget(_ rows: [KnowledgeTreeRow]) -> String? {
        guard let path = restoring ? library.treeTop : requested,
              path == "." || rows.contains(where: { $0.id == path }) else { return nil }
        return path
    }

    private func entry(_ item: Directory.Item, row: KnowledgeTreeRow) -> some View {
        let selected = library.selectedPath.map { $0 == row.path } ?? (item.directory && library.folder == row.path)
        let active = focused && cursor == row.path
        return Button {
            focused = true
            cursor = row.path
            perform(item)
        } label: {
            HStack(spacing: 6) {
                Image(systemName: row.expanded ? "chevron.down" : "chevron.right")
                    .font(.caption2).frame(width: 10).opacity(item.directory ? 1 : 0)
                Image(systemName: item.directory ? (row.expanded ? "folder.fill" : "folder") : icon(item.kind))
                    .frame(width: 16).foregroundStyle(selected ? p.green : p.muted)
                Text(verbatim: item.name).font(.callout.weight(selected ? .semibold : .regular))
                    .lineLimit(1).truncationMode(.middle)
            }
            .padding(.leading, inset(row)).padding(.trailing, 5)
            .frame(maxWidth: .infinity, minHeight: 26, alignment: .leading)
            .background(selected ? p.green.opacity(0.12) : active ? p.raised : .clear,
                        in: RoundedRectangle(cornerRadius: 5))
            .overlay(alignment: .leading) {
                if selected { Capsule().fill(p.green).frame(width: 3).padding(.vertical, 3) }
            }
            .overlay(RoundedRectangle(cornerRadius: 5).stroke(active ? p.green : .clear))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain).focusable(false)
        .sampleFrame("tree-\(item.name)")
        .contextMenu {
            if item.directory {
                Button("Refresh folder") { Task { if current { await library.refreshFolder(item.path) } } }
                Button("Show folder") { Task { if current { await library.showFolder(item.path) } } }
            } else { Button("Open file") { onOpen(item) } }
        }
        .help(knowledgePath(library.rootPath, item.path))
        .accessibilityLabel(item.name)
        .accessibilityValue("\(item.directory ? (row.expanded ? "Expanded folder" : "Collapsed folder") : "File"), level \(row.depth + 1)")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func status(_ row: KnowledgeTreeRow) -> some View {
        HStack {
            Text(row.status ?? "").foregroundStyle(row.retry ? p.amber : p.muted).lineLimit(2)
            if row.retry {
                Button("Retry") { Task { if current { await library.refreshFolder(row.path) } } }
                    .buttonStyle(.link).accessibilityLabel("Retry loading \(row.path)")
            }
        }.font(.caption).padding(.leading, inset(row)).padding(.vertical, 3)
    }

    private func inset(_ row: KnowledgeTreeRow) -> CGFloat { CGFloat(min(row.depth, 6) * 13 + 6) }

    private func icon(_ kind: String) -> String {
        switch kind {
        case "image": "photo"
        case "pdf": "doc.richtext"
        case "markdown": "doc.text"
        case "html": "chevron.left.forwardslash.chevron.right"
        default: "doc"
        }
    }

    private func perform(_ item: Directory.Item) {
        guard current else { return }
        if item.directory { Task { if current { await library.toggle(item.path) } } }
        else { onOpen(item) }
    }

    private func key(_ key: KeyEquivalent, rows: [KnowledgeTreeRow], reader: ScrollViewProxy) -> KeyPress.Result {
        guard let row = rows.first(where: { $0.path == cursor && $0.item != nil }) ??
                rows.first(where: { $0.item != nil }), let item = row.item else { return .ignored }
        let move: KnowledgeTreeMove
        switch key {
        case .upArrow: move = .up
        case .downArrow: move = .down
        case .home: move = .home
        case .end: move = .end
        case .leftArrow where !row.expanded: move = .left
        case .rightArrow where row.expanded || !item.directory: move = .right
        default: perform(item); return .handled
        }
        if let path = move.destination(in: rows, from: cursor) {
            restoring = false
            cursor = path
            reader.scrollTo(path)
        }
        return .handled
    }
}
