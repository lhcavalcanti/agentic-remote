import AgenticKit
import SwiftUI

struct ReadingFiles: View {
    let library: KnowledgeBrowser
    let space: Workspace
    let target: Target?
    let catalog: KnowledgeCatalogKey?
    let scope: ReadingScope?
    let onOpen: () -> Void
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var editing = false
    @LocalState private var searching = false
    @LocalState private var choosing = false
    @LocalState private var text = ""
    @FocusState private var focusSearch: Bool
    private var p: Palette { Palette(scheme) }
    private var linked: Bool { scope?.knowledge == true }
    private var current: Bool {
        library.scope == scope && space.selection == target && library.catalog == catalog
    }
    private var online: Bool { current && scope?.current(space) == true }
    private var path: String { "\(library.computerName) · \(library.rootPath)" }
    private var canEdit: Bool {
        target != nil && !space.isSample && current && space.ready && space.knowledge?.revision != nil
    }

    var body: some View {
        GeometryReader { bounds in
            let compact = bounds.size.height < 275
            VStack(alignment: .leading, spacing: compact ? 3 : 7) {
                HStack(spacing: 6) {
                    Label("Knowledge", systemImage: "book").font(.headline).lineLimit(1)
                    Spacer(minLength: 0)
                    Text("Read-only").font(.caption2)
                        .padding(.horizontal, 5).padding(.vertical, 2)
                        .overlay(RoundedRectangle(cornerRadius: 4).stroke(p.line))
                        .foregroundStyle(p.muted).fixedSize()
                    if let catalog {
                        tool("Refresh saved roots", "arrow.clockwise") { refresh(catalog) }
                            .disabled(library.loadingRoots)
                    } else if !space.isSample {
                        tool("Choose a Knowledge root", "plus") { editing = true }.disabled(!canEdit)
                    }
                }
                if current, !library.rootName.isEmpty {
                    selector(compact)
                        .disabled(catalog == nil && space.knowledge == nil)
                    if let scope, scope.canDisplay(space), scope.owner.target == target {
                        let online = scope.current(space)
                        if online { toolbar }
                        else { Text("Offline · cached folder").font(.caption).foregroundStyle(p.amber) }
                        if let issue = library.issue, online && library.file == nil {
                            Text(verbatim: issue).lineLimit(2).font(.caption).foregroundStyle(p.amber)
                        }
                        if searching && online { results }
                        else {
                            KnowledgeBrowserTree(library: library, space: space, scope: scope, onOpen: open)
                                .id(scope)
                                .disabled(!online)
                        }
                    } else {
                        ScrollView {
                            if let issue = library.issue {
                                Text(verbatim: issue).foregroundStyle(p.amber)
                                Button("Retry saved root") { Task { await space.refresh() } }
                            } else {
                                Button("Choose Knowledge folder", systemImage: "folder") { editing = true }
                                    .disabled(!canEdit)
                            }
                        }.font(.callout).frame(maxWidth: .infinity)
                    }
                } else if let catalog {
                    if let issue = library.issue {
                        ScrollView {
                            Text(verbatim: issue).font(.callout).foregroundStyle(p.muted)
                            Button("Retry saved roots") { refresh(catalog) }
                        }
                    } else {
                        ProgressView("Loading saved roots…").controlSize(.small)
                    }
                } else if let error = space.knowledgeError ?? space.detailError {
                    ScrollView {
                        Text(verbatim: error).font(.callout).foregroundStyle(p.amber)
                        Button("Retry") { Task { await space.refresh() } }
                    }
                } else {
                    ProgressView("Loading session folder…").controlSize(.small)
                }
            }
            .padding(.horizontal, compact ? 9 : 12).padding(.vertical, compact ? 4 : 8)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .foregroundStyle(p.text)
        }
        .background(p.rail)
        .sheet(isPresented: $editing) {
            if let target { KnowledgeRootEditor(space: space, target: target) }
        }
        .onChange(of: target) { editing = false }
        .onChange(of: scope) { choosing = false; closeSearch() }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Knowledge files")
    }

    @ViewBuilder private func selector(_ compact: Bool) -> some View {
        Button { choosing.toggle() } label: {
            HStack(spacing: 7) {
                Image(systemName: "folder")
                    .foregroundStyle(p.green).frame(width: 21)
                VStack(alignment: .leading, spacing: 1) {
                    Text(verbatim: library.rootName).font(.callout.weight(.semibold))
                    Text(verbatim: path).font(.caption).foregroundStyle(p.muted).truncationMode(.middle)
                }.lineLimit(1).frame(maxWidth: .infinity, alignment: .leading)
                Image(systemName: "chevron.down").font(.caption)
            }
            .padding(.horizontal, 7).padding(.vertical, compact ? 3 : 7)
            .background(p.panel, in: RoundedRectangle(cornerRadius: 7))
            .overlay(RoundedRectangle(cornerRadius: 7).stroke(p.line))
        }
        .buttonStyle(.plain)
        .help(path).accessibilityLabel("Choose Knowledge root")
        .accessibilityValue("\(library.rootName), \(path)")
        .popover(isPresented: $choosing) {
            VStack(alignment: .leading, spacing: 12) {
                if let catalog {
                    ScrollView {
                        LazyVStack(alignment: .leading, spacing: 12) {
                            ForEach(library.roots) { root in
                                location(root.name, root.computerName, root.path, selected: scope?.catalogRootID == root.id) {
                                    await library.choose(root, in: catalog)
                                }
                            }
                        }
                    }.frame(maxHeight: 300)
                } else if let target {
                    if let binding = space.knowledge, let root = binding.root {
                        location(root.name, root.computerName, binding.knowledgeBasePath ?? root.path, selected: linked) {
                            await library.choose(knowledge: true)
                        }.disabled(ReadingScope(space, target, knowledge: true) == nil)
                    }
                    if !space.isSample {
                        Divider()
                        Button("Choose a session root…") { choosing = false; editing = true }.disabled(!canEdit)
                    }
                }
            }.frame(width: 290).padding(14)
        }
        if linked && target != nil && !compact {
            Label("Saved for this session", systemImage: "link")
                .font(.caption).foregroundStyle(p.muted).padding(.leading, 4)
        }
    }

    private func location(_ title: String, _ machine: String, _ folder: String, selected: Bool,
                          choose: @escaping @MainActor () async -> Void) -> some View {
        Button {
            choosing = false
            Task { if current { await choose() } }
        } label: {
            HStack {
                Image(systemName: selected ? "checkmark.circle.fill" : "folder")
                VStack(alignment: .leading) {
                    Text(verbatim: "\(title) · \(machine)").font(.headline).lineLimit(2)
                    Text(verbatim: folder).font(.callout).foregroundStyle(.secondary).lineLimit(3)
                }.frame(maxWidth: .infinity, alignment: .leading)
            }.contentShape(Rectangle())
        }.buttonStyle(.plain).help(folder)
    }

    private func refresh(_ key: KnowledgeCatalogKey) {
        Task { if current { await library.refreshRoots(in: key) } }
    }

    @ViewBuilder private var toolbar: some View {
        HStack(spacing: 4) {
            if searching {
                TextField(linked ? "Filter this folder" : "Search under this folder", text: $text)
                    .textFieldStyle(.roundedBorder).focused($focusSearch)
                    .onSubmit { search() }
                    .onChange(of: text) {
                        guard online else { return }
                        library.clearSearch()
                        if linked { search() }
                    }
                    .onExitCommand { closeSearch() }
                tool("Back to tree", "xmark") { closeSearch() }
            } else {
                Menu {
                    Button(library.rootName) { show(".") }
                    let parts = library.folder == "." ? [] : library.folder.split(separator: "/")
                    ForEach(parts.indices, id: \.self) { index in
                        let path = parts[...index].joined(separator: "/")
                        Button(path) { show(path) }
                    }
                } label: {
                    Text(verbatim: library.folder == "." ? library.rootName : "\(library.rootName) / \(library.folder)")
                        .lineLimit(1).truncationMode(.middle).font(.caption)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }.menuStyle(.borderlessButton).accessibilityLabel("Knowledge folder")
                    .help(knowledgePath(library.rootPath, library.folder))
                tool(linked ? "Filter folder" : "Search folder", "magnifyingglass") {
                    searching = true
                    focusSearch = true
                }
                tool("Refresh current folder", "arrow.clockwise") {
                    let folder = library.folder
                    Task { if online { await library.refreshFolder(folder) } }
                }
                tool("Collapse all folders", "chevron.up.chevron.down") { if online { library.collapse() } }
                    .disabled(library.expanded.isEmpty)
            }
        }.frame(minHeight: 22)
    }

    private var results: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 5) {
                if library.searching { ProgressView().controlSize(.small) }
                else if let issue = library.searchIssue { Text(issue).foregroundStyle(p.amber) }
                else if let results = library.matches {
                    if results.truncated == true { Text("Some matches omitted. Narrow your search.") }
                    if results.entries.isEmpty { Text("No matches.") }
                    ForEach(Array(results.entries.enumerated()), id: \.offset) { _, item in
                        Button {
                            if item.directory { show(item.path) } else { open(item) }
                        } label: {
                            VStack(alignment: .leading, spacing: 3) {
                                Label(item.path + (item.line.map { ":\($0)" } ?? ""),
                                      systemImage: item.directory ? "folder" : "doc")
                                    .font(.callout).lineLimit(2).truncationMode(.middle)
                                if let snippet = item.snippet { Text(verbatim: snippet).lineLimit(2).foregroundStyle(p.muted) }
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .contentShape(Rectangle())
                        }.buttonStyle(.plain).help(item.path)
                    }
                } else { Text(verbatim: "Search in \(library.folder == "." ? library.rootName : library.folder)") }
            }.font(.caption).frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func tool(_ label: String, _ symbol: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: symbol).frame(width: 22, height: 22).contentShape(Rectangle())
        }.buttonStyle(.plain).help(label).accessibilityLabel(label)
    }

    private func search() {
        let term = text
        Task { if online && searching && text == term { await library.search(term) } }
    }

    private func closeSearch() {
        searching = false
        text = ""
        if current { library.clearSearch() }
    }

    private func show(_ path: String) {
        guard online else { return }
        closeSearch()
        Task { if online { await library.showFolder(path) } }
    }

    private func open(_ item: Directory.Item) {
        guard online else { return }
        closeSearch()
        library.select(item)
        onOpen()
    }
}
