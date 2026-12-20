import AgenticKit
import SwiftUI

struct KnowledgeRootEditor: View {
    let space: Workspace
    let target: Target
    @Environment(\.dismiss) private var dismiss
    @LocalState private var revision: Int?
    @LocalState private var cwd = ""
    @LocalState private var roots = [KnowledgeRoot]()
    @LocalState private var choice: Choice = .workspace
    @LocalState private var directory: Directory?
    @LocalState private var folders: Folders?
    @LocalState private var absolute = ""
    @LocalState private var relative = ""
    @LocalState private var create = false
    @LocalState private var problem: String?
    @LocalState private var loading = true
    @LocalState private var saving = false
    @LocalState private var listing: Task<Void, Never>?

    private enum Choice: Hashable {
        case workspace, shared(String), absolute, relative, unlink
    }

    private var selected: KnowledgeRoot? {
        guard case .shared(let id) = choice else { return nil }
        return roots.first { $0.id == id }
    }
    private var computer: String { selected?.computerName ?? space.detail?.computerName ?? "" }
    private var current: Bool { space.selection == target && space.detail?.cwd == cwd }
    private var busy: Bool { loading || saving || space.busy || !space.ready || !current || space.actionUncertain }
    private var canSave: Bool {
        guard !busy, revision != nil, revision == space.knowledge?.revision else { return false }
        switch choice {
        case .unlink: return space.knowledge?.rootId != nil
        case .relative: return !relative.isEmpty
        case .absolute: return !absolute.isEmpty
        case .workspace: return directory != nil
        case .shared: return selected != nil && directory != nil
        }
    }
    private var saveTitle: String {
        switch choice {
        case .unlink: "Unlink this session"
        case .relative: create ? "Create or link folder" : "Link folder"
        case .absolute: "Save & use folder"
        default: "Use for this session"
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Choose a session root").font(.title2.bold())
            if let row = space.detail {
                Text(verbatim: "\(row.title) · \(row.computerName)")
                    .foregroundStyle(.secondary).lineLimit(1).truncationMode(.middle)
            }
            Divider()
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    if let problem { Notice(text: problem) }
                    if revision != space.knowledge?.revision {
                        Text("The saved root changed. Review it before applying your choice.").font(.headline)
                        Text(verbatim: space.knowledge?.knowledgeBasePath ?? "Not linked").textSelection(.enabled)
                        Button("Use latest revision") { revision = space.knowledge?.revision }
                    }
                    Picker("Start from", selection: Binding(get: { choice }, set: change)) {
                        Text("Session folder · \(space.detail?.computerName ?? "")").tag(Choice.workspace)
                        ForEach(roots) { root in
                            Text(verbatim: "\(root.name) · \(root.computerName) · \(root.path)")
                                .tag(Choice.shared(root.id))
                        }
                        Divider()
                        Text("Browse another folder…").tag(Choice.absolute)
                        Text("Link or create a subfolder…").tag(Choice.relative)
                        if space.knowledge?.rootId != nil { Text("No root for this session").tag(Choice.unlink) }
                    }.pickerStyle(.menu).lineLimit(1).truncationMode(.middle)
                    if loading { ProgressView("Loading folders…").controlSize(.small) }
                    else {
                        switch choice {
                        case .workspace, .shared: browser
                        case .absolute: otherFolder
                        case .relative: relativeFolder
                        case .unlink:
                            Text("Unlink this session only. The shared folder and its files will not be deleted.")
                            Text(verbatim: space.knowledge?.knowledgeBasePath ?? "").textSelection(.enabled)
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading).padding(.trailing, 6)
                .disabled(busy)
            }
            Divider()
            VStack(alignment: .trailing, spacing: 7) {
                if let directory, directory.path != ".", choice == .workspace || selected != nil,
                   !roots.contains(where: {
                       $0.computerId == (selected?.computerId ?? target.key?.computer) &&
                       $0.path == knowledgePath(selected?.path ?? cwd, directory.path)
                   }) {
                    Button("Save this root folder") { save(asRoot: true) }
                        .help("Add this subfolder to the shared catalog and select it for this session.")
                        .disabled(!canSave)
                }
                HStack {
                    if saving { ProgressView().controlSize(.small) }
                    Spacer(minLength: 0)
                    Button("Cancel") { dismiss() }.keyboardShortcut(.cancelAction).disabled(saving)
                    Button(saveTitle) { save() }.buttonStyle(V2ButtonStyle(.primary)).disabled(!canSave)
                }
            }
        }
        .padding(18)
        .frame(minWidth: 340, idealWidth: 455, maxWidth: .infinity,
               minHeight: 295, idealHeight: 420, maxHeight: .infinity)
        .v2Surface().interactiveDismissDisabled(saving)
        .task {
            revision = space.knowledge?.revision
            cwd = space.detail?.cwd ?? ""
            absolute = cwd
            guard let result = await space.knowledgeRoots(target), current, !Task.isCancelled else {
                problem = "Unable to load shared folders. Close and retry."
                loading = false
                return
            }
            roots = result.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
            if let root = roots.first(where: { $0.id == space.knowledge?.rootId }) {
                choice = .shared(root.id)
                await browse(space.knowledge?.rootPath ?? ".")
            } else { await browse(".") }
        }
        .onChange(of: space.selection) { if space.selection != target { dismiss() } }
        .onChange(of: space.detail?.cwd) { if !current { dismiss() } }
        .onDisappear { listing?.cancel() }
    }

    @ViewBuilder private var browser: some View {
        if let directory {
            Label("Root this session here", systemImage: "folder").font(.headline)
            Text(verbatim: "\(computer) · \(knowledgePath(selected?.path ?? cwd, directory.path))")
                .font(.callout.monospaced()).textSelection(.enabled).fixedSize(horizontal: false, vertical: true)
            Text(choice == .workspace && workspaceRoot == nil
                 ? "Using this folder adds the session folder to Knowledge. Browsing changes nothing."
                 : "Browsing only changes your pending choice. The session working folder stays the same.")
                .font(.caption).foregroundStyle(.secondary)
            if directory.path != "." {
                let parent = directory.path.split(separator: "/").dropLast().joined(separator: "/")
                folderButton("Parent folder", path: parent.isEmpty ? "." : parent, up: true)
            }
            let children = directory.entries.filter(\.directory).sorted(by: Directory.Item.ordered)
            ForEach(children, id: \.path) { item in folderButton(item.name, path: item.path) }
            if children.isEmpty { Text("No subfolders here.").foregroundStyle(.secondary) }
        } else {
            Button("Browse from the top") { request(".") }
        }
    }

    @ViewBuilder private var otherFolder: some View {
        Text("Add a readable folder on \(computer) to the shared catalog and select it for this session.")
        HStack {
            TextField("Absolute folder path", text: $absolute)
            Button("Browse") { request(absolute) }.disabled(absolute.isEmpty)
        }
        if let folders, folders.path == absolute {
            if let parent = folders.parent { folderButton("Parent folder", path: parent, up: true) }
            ForEach(folders.directories.sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending },
                    id: \.path) { item in folderButton(item.name, path: item.path) }
            if folders.directories.isEmpty { Text("No subfolders here.").foregroundStyle(.secondary) }
        }
    }

    @ViewBuilder private var relativeFolder: some View {
        Text(verbatim: cwd).font(.callout.monospaced()).textSelection(.enabled)
        TextField("Relative folder, e.g. docs/notes", text: $relative)
        Toggle("Create the folder if missing", isOn: $create)
        Text("This creates or links a Knowledge root in the session folder. It does not move the session.")
            .font(.caption).foregroundStyle(.secondary)
    }

    private func folderButton(_ title: String, path: String, up: Bool = false) -> some View {
        Button { request(path) } label: {
            Label(title, systemImage: up ? "arrow.up" : "folder")
                .frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle())
        }.buttonStyle(.link).help(path)
    }

    private func change(_ next: Choice) {
        choice = next
        directory = nil
        problem = nil
        if next == .workspace || selected != nil { request(".") }
    }

    private func request(_ path: String) {
        guard !busy else { return }
        loading = true
        listing = Task { await browse(path) }
    }

    private func browse(_ path: String) async {
        guard current, !saving else { return }
        loading = true
        problem = nil
        defer { loading = false }
        if choice == .absolute {
            folders = await space.knowledgeDirectories(target, path: path)
            if let folders { absolute = folders.path }
            else { problem = "Couldn’t list that folder. Check the absolute path." }
            return
        }
        if let selected { directory = await space.knowledgeFolders(target, root: selected, path: path) }
        else { directory = await ReadingScope(space, target, knowledge: false)?.list(space, path: path) }
        if directory == nil { problem = "Couldn’t list that folder. Choose a different location or try again." }
    }

    private var workspaceRoot: KnowledgeRoot? {
        roots.first { $0.computerId == target.key?.computer && $0.path == cwd }
    }

    private func save(asRoot: Bool = false) {
        guard canSave, let revision else { return }
        saving = true
        problem = nil
        Task {
            defer { saving = false }
            let ok: Bool
            var added: (KnowledgeRoot, String)?
            switch choice {
            case .unlink:
                ok = await space.setKnowledge(target, revision: revision, choice: .unlink)
            case .relative:
                ok = await space.setKnowledge(target, revision: revision, choice: .folder(relative, create: create))
            case .absolute:
                ok = await space.useKnowledgeFolder(target, revision: revision, root: nil, path: ".",
                                                    saveAsRoot: true, absolute: absolute) { added = ($0, $1) }
            case .shared, .workspace:
                guard let directory else { return }
                ok = await space.useKnowledgeFolder(target, revision: revision, root: selected ?? workspaceRoot,
                                                    path: directory.path, saveAsRoot: asRoot) { added = ($0, $1) }
            }
            if ok { dismiss() }
            else if let (root, nested) = added, current {
                roots.removeAll { $0.id == root.id }
                roots.append(root)
                choice = .shared(root.id)
                directory = await space.knowledgeFolders(target, root: root, path: nested)
                problem = "Saved \(root.name) in the shared catalog, but couldn’t confirm the session link. Check the linked folder before trying again."
            }
            else {
                problem = space.actionError ?? "Couldn’t confirm this change. Check the saved root before trying again."
            }
        }
    }
}
