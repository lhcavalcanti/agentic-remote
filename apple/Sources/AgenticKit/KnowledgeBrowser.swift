import Foundation
import Observation

@MainActor @Observable
package final class KnowledgeBrowser {
    package private(set) var scope: ReadingScope?
    package private(set) var catalog: KnowledgeCatalogKey?
    package private(set) var roots = [KnowledgeRoot]()
    package private(set) var loadingRoots = false
    package private(set) var file: Preview?
    package private(set) var edition = UUID()
    package private(set) var navigation = UUID()
    package private(set) var issue: String?
    package private(set) var rootName = ""
    package private(set) var rootPath = ""
    package private(set) var computerName = ""
    package private(set) var loading = false
    package private(set) var matches: Directory?
    package private(set) var searchIssue: String?
    package private(set) var searching = false
    package private(set) var reveal: String?

    private var position = KnowledgePosition()
    private var branches = [String: KnowledgeBranch]() {
        didSet { rowCache = nil }
    }
    @ObservationIgnored private var rowCache: (expanded: Set<String>, rows: [KnowledgeTreeRow])?
    @ObservationIgnored private var scrollTop: String?
    @ObservationIgnored private var scrollOffset = 0.0
    @ObservationIgnored private var scrollLine: Int?
    private var context: KnowledgeContext?
    @ObservationIgnored private weak var space: Workspace?
    @ObservationIgnored private var visible = false
    @ObservationIgnored private var needsRevalidation = false
    @ObservationIgnored private var openingSelection = false
    @ObservationIgnored private let bookmarks: KnowledgeBookmarks
    @ObservationIgnored private var defaults: UserDefaults?
    @ObservationIgnored private var session = KnowledgeBookmarks.Session()
    @ObservationIgnored private var pendingSave: Task<Void, Never>?
    @ObservationIgnored private var reads = [String: Task<Void, Never>]()
    @ObservationIgnored private var searchTask: Task<Void, Never>?
    @ObservationIgnored private var document: (task: Task<Void, Never>, request: DocumentRequest)?
    @ObservationIgnored private var parked = [UUID: DocumentRequest]()
    @ObservationIgnored private var episode = UUID()

    package init(bookmarks: KnowledgeBookmarks = .init()) { self.bookmarks = bookmarks }

    package var folder: String { position.place.folder }
    package var selectedPath: String? { position.place.path }
    package var canGoBack: Bool { !position.history.isEmpty }
    package var line: Int? { position.place.line }
    package var sourceLine: Int? {
        get { scrollLine }
        set { if newValue != scrollLine { scrollLine = newValue; scheduleSave() } }
    }
    package var source: Bool {
        get { position.place.source }
        set { if newValue != source { position.place.source = newValue; save() } }
    }
    package var anchor: String? {
        get { position.place.anchor }
        set { if newValue != anchor { position.place.anchor = newValue; save() } }
    }
    package var offset: Double {
        get { scrollOffset }
        set {
            guard newValue.isFinite, newValue >= 0, newValue != scrollOffset else { return }
            scrollOffset = newValue
            scheduleSave()
        }
    }
    package var treeTop: String? {
        get { scrollTop }
        set { if newValue != scrollTop { scrollTop = newValue; scheduleSave() } }
    }
    package var rows: [KnowledgeTreeRow] {
        let tree = branches, open = position.expanded
        if let rowCache, rowCache.expanded == open { return rowCache.rows }
        let rows = KnowledgeTree.rows(tree, expanded: open)
        rowCache = (open, rows)
        return rows
    }
    package var expanded: Set<String> { position.expanded }

    private func scheduleSave() {
        guard pendingSave == nil else { return }
        pendingSave = Task { [weak self] in
            do { try await Task.sleep(for: .milliseconds(250)) } catch { return }
            self?.save()
        }
    }

    // Scroll state is deliberately outside observation; fold it in only for history or persistence.
    private var snapshot: KnowledgePosition {
        var value = position
        value.place.offset = scrollOffset
        value.place.sourceLine = scrollLine
        value.treeTop = scrollTop
        return value
    }

    private func move(to place: ReadingPlace, remember: Bool) {
        if remember {
            position = snapshot
            position.remember()
        }
        position.place = place
        scrollOffset = place.offset
        scrollLine = place.sourceLine
        navigation = UUID()
    }

    private func save() {
        pendingSave?.cancel()
        pendingSave = nil
        guard let record = context?.session ?? catalog?.bookmark, let key = session.selected, scope != nil else { return }
        session.positions[key] = snapshot
        bookmarks.save(session, key: record, defaults: defaults)
    }

    private func clearScope() {
        save()
        episode = UUID()
        cancelDocument()
        clearSearch()
        reads.values.forEach { $0.cancel() }
        reads.removeAll()
        branches.removeAll()
        file = nil
        openingSelection = false
        needsRevalidation = false
        scope = nil
        reveal = nil
        position = KnowledgePosition()
        scrollTop = nil
        scrollOffset = 0
        scrollLine = nil
        rootName = ""
        rootPath = ""
        computerName = ""
    }

    package func reset() {
        // Keep only the requested location. A parked response must never supply
        // preview bytes to a different visit, even after a quick round trip.
        if let space, space.readingVisit == nil, let profile = context?.profile ?? catalog?.profile,
           let request = document?.request, request.intent != .refresh,
           request.selectionVisit == space.selectionVisit, request.scope.current(space) {
            parked[profile] = request
        }
        clearScope()
        context = nil
        catalog = nil
        roots = []
        loadingRoots = false
        session = .init()
        space = nil
        defaults = nil
        visible = false
    }

    package func flush() { save() }

    package func forget(profile: UUID, defaults: UserDefaults?) {
        reset()
        parked[profile] = nil
        guard let defaults else { return }
        for key in defaults.dictionaryRepresentation().keys where key.hasPrefix("Knowledge.1.\(profile).") {
            defaults.removeObject(forKey: key)
        }
    }

    package func activate(space: Workspace, profile: UUID, defaults: UserDefaults?, visible: Bool,
                          preferWorkspace: Bool = false) async {
        guard !Task.isCancelled else { return }
        let defaults = space.isSample ? nil : defaults
        if let key = KnowledgeCatalogKey(space, profile: profile) {
            guard visible else { reset(); return }
            if catalog != key || self.space !== space || self.defaults !== defaults {
                reset()
                catalog = key
                self.space = space
                self.defaults = defaults
                self.visible = true
                session = bookmarks.load(key.bookmark, defaults: defaults) ?? .init()
            }
            if scope == nil { await refreshRoots(in: key) }
            return
        }
        let next = KnowledgeContext(space, profile: profile)
        if self.space === space, context?.profile == profile, let scope, !(preferWorkspace && scope.knowledge && next != nil),
           !scope.current(space), scope.canDisplay(space) {
            cancelDocument()
            self.visible = visible
            needsRevalidation = true
            issue = "Computer offline. Showing the last loaded copy."
            return
        }
        guard let next else {
            reset()
            issue = space.knowledgeError ?? space.detailError
            return
        }
        if context == next, self.space === space, self.defaults === defaults {
            let reopening = visible && !self.visible
            let reconnected = needsRevalidation
            if reconnected {
                needsRevalidation = false
                issue = nil
            }
            if self.visible && !visible {
                if loading { cancelDocument() }
                save()
            }
            self.visible = visible
            if preferWorkspace, scope?.knowledge != false { await choose(knowledge: false); return }
            if reopening && openingSelection { openingSelection = false; return }
            if visible, !loading, reopening || reconnected {
                let refresh = resumeOrRefresh()
                if reopening, let path = selectedPath { await expand(KnowledgeTree.parent(path)) }
                await refresh?.value
            }
            return
        }
        reset()
        self.space = space
        self.defaults = defaults
        self.visible = visible
        context = next
        // Prefer the recipient's own record; inherit only from a removed, same-pairing ancestor.
        for key in [next.session] + next.ancestors {
            if let record = bookmarks.load(key, defaults: defaults) {
                session = record
                break
            }
        }
        // Older versions saved a second Workspace tab. Re-enter through the linked root.
        await choose(knowledge: !preferWorkspace)
    }

    package func refreshRoots(in key: KnowledgeCatalogKey) async {
        guard let space, catalog == key, key == KnowledgeCatalogKey(space, profile: key.profile),
              !Task.isCancelled else { return }
        clearScope()
        roots = []
        loadingRoots = true
        let current = episode
        let result = await space.standaloneRoots(key)
        guard current == episode else { return }
        loadingRoots = false
        guard !Task.isCancelled, key == KnowledgeCatalogKey(space, profile: key.profile) else { return }
        guard let result else { issue = "Couldn’t load saved Knowledge roots."; return }
        roots = result
        guard let root = result.first(where: { key.position($0) == session.selected }) ?? result.first else {
            issue = "No saved roots are available. Check your computers or add a root from a session."
            return
        }
        await choose(root, in: key)
    }

    package func choose(_ root: KnowledgeRoot, in key: KnowledgeCatalogKey) async {
        guard let space, catalog == key, key == KnowledgeCatalogKey(space, profile: key.profile),
              roots.contains(root), root.current(in: space.data), !Task.isCancelled else { return }
        clearScope()
        rootName = root.name
        rootPath = root.path
        computerName = root.computerName
        await restore(ReadingScope(root, catalog: key, browser: self), key: key.position(root))
    }

    package func choose(knowledge: Bool) async {
        guard let space, let context, let row = space.detail,
              context == KnowledgeContext(space, profile: context.profile) else { return }
        clearScope()
        if knowledge {
            guard let binding = space.knowledge else { issue = space.knowledgeError; return }
            rootName = binding.root?.name ?? "Choose a root"
            computerName = binding.root?.computerName ?? row.computerName
            rootPath = binding.knowledgeBasePath ?? binding.root.map {
                knowledgePath($0.path, binding.rootPath ?? ".")
            } ?? row.cwd
        } else {
            rootName = "Workspace"
            rootPath = row.cwd
            computerName = row.computerName
        }
        guard let scope = ReadingScope(space, context.target, knowledge: knowledge),
              let key = knowledge ? context.linked : "workspace" else {
            if space.knowledge?.rootId != nil { issue = "Saved root unavailable. Check its computer or choose another folder." }
            return
        }
        session.binding = context.binding
        await restore(scope, key: key)
    }

    private func restore(_ scope: ReadingScope, key: String) async {
        self.scope = scope
        session.selected = key
        position = session.positions[key] ?? .init()
        let note = position.place
        scrollTop = position.treeTop
        scrollOffset = note.offset
        scrollLine = note.sourceLine
        if let path = note.path, ReadingLink.valid(path) {
            position.expanded.formUnion(KnowledgeTree.chain(KnowledgeTree.parent(path)))
        }
        save()
        let current = episode
        let restore = visible ? resumeOrRefresh() : nil
        await load(".")
        await restoreBranches(under: ".", episode: current)
        await restore?.value
    }

    private func restoreBranches(under parent: String, episode current: UUID) async {
        for path in position.expanded.sorted(by: { $0.count < $1.count }) {
            guard current == episode else { return }
            if parent == "." || path.hasPrefix(parent + "/"), position.expanded.contains(path),
               branches[path] == nil,
               branches[KnowledgeTree.parent(path)]?.entries?.contains(where: { $0.directory && $0.path == path }) == true {
                await load(path)
            }
        }
    }

    private func load(_ path: String, force: Bool = false) async {
        guard let scope, let space, scope.current(space) else { return }
        if !force {
            if let read = reads[path] { await read.value; return }
            if branches[path]?.entries != nil { return }
        }
        reads[path]?.cancel()
        let id = UUID()
        branches[path, default: .init()].request = id
        branches[path]?.failed = false
        let task = Task { [weak self] in
            let result = await scope.list(space, path: path)
            guard let self, self.branches[path]?.request == id else { return }
            self.reads[path] = nil
            self.branches[path]?.request = nil
            guard !Task.isCancelled, scope.current(space) else { return }
            if let result { self.branches[path]?.entries = result.entries.sorted(by: Directory.Item.ordered) }
            else { self.branches[path]?.failed = true }
        }
        reads[path] = task
        await task.value
    }

    package func refreshFolder(_ path: String) async {
        let current = episode
        await load(path, force: true)
        await restoreBranches(under: path, episode: current)
    }

    private func expand(_ path: String) async {
        let chain = KnowledgeTree.chain(path)
        let current = episode
        position.expanded.formUnion(chain)
        save()
        for folder in ["."] + chain {
            guard current == episode, folder == "." || position.expanded.contains(folder) else { return }
            await load(folder)
            if branches[folder]?.entries == nil { return }
        }
    }

    package func toggle(_ path: String) async {
        guard let space, scope?.current(space) == true, ReadingLink.valid(path) else { return }
        clearSearch()
        if expanded.contains(path) {
            position.expanded = expanded.filter { $0 != path && !$0.hasPrefix(path + "/") }
            if folder == path || folder.hasPrefix(path + "/") { position.place.folder = KnowledgeTree.parent(path) }
            save()
        } else {
            position.place.folder = path
            await expand(path)
        }
    }

    package func collapse() {
        guard let space, scope?.current(space) == true else { return }
        clearSearch()
        position.expanded.removeAll()
        position.place.folder = "."
        scrollTop = nil
        save()
    }

    package func showFolder(_ path: String) async {
        guard let space, scope?.current(space) == true, path == "." || ReadingLink.valid(path) else { return }
        cancelDocument()
        clearSearch()
        file = nil
        move(to: ReadingPlace(folder: path), remember: true)
        reveal = path
        await expand(path)
    }

    private func cancelDocument() {
        document?.task.cancel()
        document = nil
        loading = false
        issue = nil
    }

    package func open(_ path: String, anchor: String? = nil) async {
        await start(ReadingPlace(folder: KnowledgeTree.parent(path), path: path, anchor: anchor), .open)?.value
    }

    /// Reserve the read before revealing a hidden panel, so restoration cannot replace a click.
    package func select(_ item: Directory.Item) {
        guard let space, scope?.current(space) == true else { return }
        openingSelection = !visible
        if position.place.path == item.path, item.line == nil {
            clearSearch()
            _ = start(position.place, .refresh)
            return
        }
        let place = ReadingPlace(folder: KnowledgeTree.parent(item.path), path: item.path,
                                 source: item.line != nil, line: item.line)
        _ = start(place, .open)
    }

    package func back() async {
        if let place = position.history.last { await start(place, .back)?.value }
    }

    package var canGoBackLocally: Bool {
        file != nil && position.history.last?.path == file?.path
    }

    package func refreshFile() async {
        if position.place.path != nil { await start(position.place, .refresh)?.value }
    }

    private enum Intent { case open, back, refresh }

    private struct DocumentRequest {
        let scope: ReadingScope
        let selectionVisit: UUID
        let place: ReadingPlace
        let intent: Intent

        @MainActor func matches(_ next: ReadingScope) -> Bool {
            // Catalog choices get a fresh identity on each activation.
            if case .catalog(let old) = scope.owner, case .catalog(let new) = next.owner {
                return old.key == new.key && old.root == new.root
            }
            return scope == next
        }
    }

    private func resumeOrRefresh() -> Task<Void, Never>? {
        if let profile = context?.profile ?? catalog?.profile, let request = parked.removeValue(forKey: profile),
           let space, request.selectionVisit == space.selectionVisit, let scope, request.matches(scope) {
            return start(request.place, request.intent)
        }
        return start(position.place, .refresh)
    }

    private func start(_ place: ReadingPlace, _ intent: Intent) -> Task<Void, Never>? {
        guard let scope, let space, let path = place.path else { return nil }
        cancelDocument()
        guard ReadingLink.valid(path) else { issue = "This link is outside the current folder."; return nil }
        if intent != .refresh, file?.path == path, place.line == nil || intent == .back,
           scope.canDisplay(space) {
            if intent == .back { _ = position.history.popLast() }
            move(to: place, remember: intent == .open && anchor != place.anchor)
            clearSearch()
            save()
            return nil
        }
        guard scope.current(space) else { issue = "Reconnect before opening another file."; return nil }
        if let profile = context?.profile ?? catalog?.profile { parked[profile] = nil }
        loading = true
        // Read Later retires the selection even if the hub refuses it and the scope stays identical.
        let visit = space.selectionVisit
        let task = Task { [weak self] in
            let next = visit == space.selectionVisit ? await scope.read(space, path: path) : nil
            guard let self, !Task.isCancelled else { return }
            self.loading = false
            self.document = nil
            guard visit == space.selectionVisit, scope.current(space) else { return }
            guard let next else { self.issue = "Couldn’t open \(path)."; return }
            self.edition = UUID()
            self.file = next
            if intent == .refresh { return }
            if intent == .back { _ = self.position.history.popLast() }
            self.clearSearch()
            self.move(to: place, remember: intent == .open && (self.selectedPath != path || self.anchor != place.anchor))
            self.reveal = path
            await self.expand(KnowledgeTree.parent(path))
        }
        document = (task, DocumentRequest(scope: scope, selectionVisit: visit, place: place, intent: intent))
        return task
    }

    package func clearSearch() {
        searchTask?.cancel()
        searchTask = nil
        searching = false
        matches = nil
        searchIssue = nil
    }

    package func search(_ value: String) async {
        clearSearch()
        let term = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let scope, let space, scope.current(space), !term.isEmpty else { return }
        let path = folder
        if scope.knowledge {
            if let entries = branches[path]?.entries {
                matches = Directory(path: path, entries: entries.filter { $0.name.localizedStandardContains(term) })
            } else { searchIssue = "Load the folder before filtering." }
            return
        }
        searching = true
        let task = Task { [weak self] in
            let result = await scope.list(space, path: path, query: term)
            guard let self, !Task.isCancelled else { return }
            self.searching = false
            self.searchTask = nil
            guard scope.current(space) else { return }
            self.matches = result
            if result == nil { self.searchIssue = "Search unavailable. Try again." }
        }
        searchTask = task
        await task.value
    }
}
