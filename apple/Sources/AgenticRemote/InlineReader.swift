import AgenticKit
import SwiftUI

struct InlineReader: View {
    let desk: Desk
    let shown: Bool
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var rootEditor = false
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    private var library: KnowledgeBrowser { desk.library }

    var body: some View {
        let reader = library.scope
        VStack(spacing: 0) {
            header
            Divider()
            if let issue = library.issue ?? (library.scope?.knowledge == false ? nil : space.knowledgeError) {
                HStack {
                    Text(verbatim: issue).lineLimit(2).font(.callout).foregroundStyle(p.amber)
                    Spacer()
                    Button("Retry") {
                        Task {
                            guard let reader, reader == library.scope, reader.canDisplay(space) else { return }
                            if !reader.current(space) { await space.refresh() }
                            else if library.selectedPath != nil { await library.refreshFile() }
                            else if reader.owner.target != nil { await space.loadSelection() }
                        }
                    }.controlSize(.small)
                }.padding(10)
            }
            if let scope = library.scope, scope.canDisplay(space), let file = library.file {
                DocumentPane(desk: desk, scope: scope, file: file, shown: shown)
                    .id(ReaderIdentity(scope: scope, path: file.path))
            } else if library.loading || space.selection != nil && space.detail == nil && space.detailError == nil {
                ProgressView("Opening document…").frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                VStack(spacing: 14) {
                    Image(systemName: "book").font(.largeTitle).foregroundStyle(p.green)
                    Text("Open a document").font(.title3.bold())
                    if library.canGoBack {
                        Button("Previous document") { Task { if reader == library.scope { await library.back() } } }
                    }
                    Button("Show files", action: desk.showFiles)
                    if space.knowledge?.revision != nil && !space.isSample {
                        Button("Choose a session root…") { rootEditor = true }
                    }
                }.padding(24).frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
        .foregroundStyle(p.text).background(p.panel)
        .sheet(isPresented: $rootEditor) {
            if let owner = space.selection { KnowledgeRootEditor(space: space, target: owner).id(owner) }
        }
        .onChange(of: space.selection) { rootEditor = false }
    }

    private var header: some View {
        HStack(spacing: 12) {
            Button("Back to files", systemImage: "chevron.left", action: desk.showFiles)
                .fixedSize().sampleFrame("backFiles")
            Text(verbatim: "\(library.rootName) · \(library.computerName)")
                .font(.callout).foregroundStyle(p.muted).truncationMode(.middle).help(library.rootPath)
                .lineLimit(1).frame(minWidth: 0, maxWidth: .infinity, alignment: .trailing)
            if library.loading { ProgressView().controlSize(.mini) }
        }.font(.system(size: 13)).buttonStyle(.plain)
            .padding(.horizontal, 14).frame(height: 40)
            .sampleFrame("readerHeader")
    }
}

private struct ReaderIdentity: Hashable {
    let scope: ReadingScope
    let path: String
}

private struct DocumentPane: View {
    let desk: Desk
    let scope: ReadingScope
    let file: AgenticKit.Preview
    let shown: Bool
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var document: ReadingDocument?
    @LocalState private var issue: String?
    @LocalState private var editing = false
    @LocalState private var passage = ""
    @LocalState private var images = ArticleImages()
    private var p: Palette { Palette(scheme) }
    private var space: Workspace { desk.space }
    private var library: KnowledgeBrowser { desk.library }
    private var markdown: Bool { file.kind == "markdown" || file.name.lowercased().hasSuffix(".md") }
    private var patch: Bool { file.name.hasSuffix(".diff") || file.name.hasSuffix(".patch") }
    private var localDocument: LocalDocument? {
        guard file.content != nil else { return nil }
        switch (file.name as NSString).pathExtension.lowercased() {
        case "html", "htm": return .html
        case "mmd", "mermaid": return .mermaid
        default: return nil
        }
    }
    private var valid: Bool { scope.current(space) && library.scope == scope && library.file?.path == file.path }
    private var displayable: Bool { scope.canDisplay(space) && library.scope == scope && library.file?.path == file.path }
    private var unavailable: String? { space.referenceProblem(file, in: scope) }

    var body: some View {
        VStack(spacing: 0) {
            toolbar.padding(.horizontal, 13).padding(.vertical, 8)
            Divider()
            crumbs
            Divider()
            if let issue {
                HStack {
                    Text(verbatim: issue).font(.caption).lineLimit(2)
                    Spacer()
                    Button("Dismiss", systemImage: "xmark") { self.issue = nil }.labelStyle(.iconOnly)
                }.padding(6).foregroundStyle(p.amber)
            }
            Group {
                if let text = file.content {
                    if let localDocument, !library.source {
                        LocalDocumentPreview(source: text, kind: localDocument, standalone: true)
                    } else if markdown && !library.source {
                        if let document { rendering(document) } else { ProgressView() }
                    } else if patch && !library.source {
                        ScrollView { ReadingDiff(text: text).padding() }
                    } else {
                        ReadingSource(text: text, library: library, current: { displayable })
                    }
                } else { BinaryPreview(file: file).id(library.edition).padding(12) }
            }.frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
            Divider()
            footer
        }
        .task(id: file.content) {
            document = nil
            guard markdown, let text = file.content else { return }
            let parsed = await ReadingDocument.parse(text, from: file.path)
            guard !Task.isCancelled, displayable else { return }
            document = parsed
        }
        .sheet(isPresented: $editing) {
            VStack(alignment: .leading, spacing: 12) {
                Text(verbatim: file.name).font(.headline).lineLimit(1)
                Text("Edit the passage before adding it. Nothing is sent.").font(.callout)
                TextEditor(text: $passage).font(.body.monospaced())
                HStack {
                    Button("Cancel") { editing = false }.keyboardShortcut(.cancelAction)
                    Spacer()
                    Button("Add passage to draft") { handoff(ask: false, passage: passage) }
                        .disabled(!valid || unavailable != nil || passage.isEmpty)
                }
            }.padding(16).frame(minWidth: 380, idealWidth: 510, maxWidth: .infinity,
                                minHeight: 220, idealHeight: 330, maxHeight: .infinity)
        }
    }

    private var toolbar: some View {
        HStack(spacing: 8) {
            if library.canGoBack {
                Button("Back", systemImage: "arrow.left") { Task { if displayable { await library.back() } } }
                    .labelStyle(.iconOnly).help("Previous document")
                    .disabled(!valid && !library.canGoBackLocally)
            } else { Image(systemName: "doc.text").foregroundStyle(p.muted) }
            Text(verbatim: file.name).font(.headline).lineLimit(1).truncationMode(.middle)
                .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading).help(file.path)
            if markdown || patch || localDocument != nil {
                V2Tabs(options: [false, true], selection: Binding(get: { library.source }, set: {
                    if displayable { library.source = $0 }
                })) {
                    $0 ? "Source" : "Preview"
                }.frame(width: 144).accessibilityLabel("Document view")
            }
            if let document, !document.outline.isEmpty {
                Menu {
                    ForEach(document.outline) { item in
                        Button { jump(item) } label: {
                            Text(verbatim: String(repeating: "  ", count: max(0, item.level - 1)) + item.title)
                        }
                    }
                } label: { Image(systemName: "list.bullet.indent") }
                    .menuStyle(.borderlessButton).menuIndicator(.hidden).fixedSize()
                    .accessibilityLabel("Outline").help("Document outline")
            }
            Menu {
                Button("Refresh file", systemImage: "arrow.clockwise") { Task { if valid { await library.refreshFile() } } }
                    .disabled(!valid)
                if let text = file.content {
                    Button("Copy contents", systemImage: "doc.on.doc") {
                        guard displayable else { return }
                        let board = NSPasteboard.general
                        board.clearContents()
                        if !board.setString(text, forType: .string) { issue = "Could not copy text." }
                    }
                    Button("Choose passage…") { passage = String(text.prefix(8_000)); editing = true }
                        .disabled(unavailable != nil)
                }
                Button("Insert path into draft") { handoff(ask: false) }.disabled(unavailable != nil)
            } label: { Image(systemName: "ellipsis") }
                .menuStyle(.borderlessButton).menuIndicator(.hidden).fixedSize().accessibilityLabel("Document actions")
        }.buttonStyle(.plain).controlSize(.small).disabled(!displayable)
    }

    private var crumbs: some View {
        let parts = file.path.split(separator: "/")
        return ViewThatFits(in: .horizontal) {
            HStack(spacing: 6) {
                Button(library.rootName) { show(".") }.help(library.rootPath)
                ForEach(parts.dropLast().indices, id: \.self) { index in
                    Text("/").foregroundStyle(p.muted)
                    Button(String(parts[index])) { show(parts[...index].joined(separator: "/")) }
                }
                Text("/").foregroundStyle(p.muted)
                Text(verbatim: file.name).fontWeight(.semibold)
            }.fixedSize()
            HStack(spacing: 6) {
                Menu {
                    Button(library.rootName) { show(".") }
                    ForEach(parts.dropLast().indices, id: \.self) { index in
                        Button(parts[...index].joined(separator: "/")) { show(parts[...index].joined(separator: "/")) }
                    }
                } label: { Image(systemName: "folder") }
                    .menuStyle(.borderlessButton).accessibilityLabel("Parent folders").fixedSize()
                Text(verbatim: file.path).fontWeight(.semibold)
            }
        }.lineLimit(1).truncationMode(.middle).buttonStyle(.plain).font(.caption)
            .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 16).padding(.vertical, 10)
            .help(knowledgePath(library.rootPath, file.path))
            .disabled(!valid)
    }

    private func show(_ path: String) {
        guard valid else { return }
        desk.showFiles()
        Task { if valid { await library.showFolder(path) } }
    }

    private func jump(_ heading: ReadingDocument.Heading) {
        guard displayable else { return }
        library.source = false
        library.offset = Double(heading.id)
        library.anchor = heading.anchor
        jumpID = UUID()
    }

    @LocalState private var jumpID = UUID()
    @LocalState private var top: Int?
    @LocalState private var viewportHeight: CGFloat = 0
    private func rendering(_ document: ReadingDocument) -> some View {
        let edition = library.edition
        return ScrollViewReader { proxy in
            ScrollView {
                ReadingBlocks(document: document, article: true, edition: edition, loadPictures: shown && valid, image: { path in
                    guard library.edition == edition, displayable else { return nil }
                    if let cached = images.get(path, edition: edition) { return cached }
                    guard valid, shown, let asset = await scope.read(space, path: path),
                          valid, !Task.isCancelled, library.edition == edition else { return nil }
                    let result = await asset.rasterThumbnail()
                    guard valid, !Task.isCancelled, library.edition == edition else { return nil }
                    images.store(result, path: path, edition: edition)
                    return result
                }) { url in
                    guard let link = ReadingLink(url.absoluteString, from: file.path) else {
                        issue = "This link is outside the current folder."
                        return
                    }
                    guard displayable, valid || link.path == file.path else {
                        issue = "Reconnect before opening another file."
                        return
                    }
                    issue = nil
                    Task {
                        guard displayable, library.edition == edition else { return }
                        await library.open(link.path, anchor: link.section)
                    }
                }
                .frame(maxWidth: 815, alignment: .leading).frame(maxWidth: .infinity)
                .environment(\.documentViewport, viewportHeight)
                .padding(.horizontal, 20).padding(.top, 21).padding(.bottom, 42)
            }
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { viewportHeight = $0 }
            .scrollPosition(id: $top, anchor: .top)
            .onScrollPhaseChange { old, new in
                if new == .idle, old != .animating, displayable, let top {
                    library.offset = Double(top)
                    library.anchor = nil
                }
            }
            .task(id: jumpID) { await restore(document, proxy) }
            .onChange(of: library.navigation) { jumpID = UUID() }
        }
    }

    private func restore(_ doc: ReadingDocument, _ proxy: ScrollViewProxy) async {
        let requested = library.anchor
        let destination = doc.outline.first { $0.anchor == requested }?.id
        if requested != nil && destination == nil { issue = "Section not found in \(file.name)." }
        let index = destination ?? Int(exactly: library.offset) ?? 0
        await Task.yield()
        guard !Task.isCancelled, displayable, library.anchor == requested, doc.blocks.indices.contains(index) else { return }
        if index > 0 || top != nil {
            top = index
            proxy.scrollTo(index, anchor: .top)
        }
    }

    private var footer: some View {
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 3) {
                Text(verbatim: "Read-only on \(library.computerName)").lineLimit(1)
                Text(unavailable ?? (document?.refusedLinks == true ? "External and out-of-folder links are disabled." :
                                      "Adds to your draft. You choose when to send."))
                    .lineLimit(2).foregroundStyle(p.muted)
            }.font(.caption).frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
            Button("Add to draft", systemImage: "message") { handoff(ask: true) }
                .sampleFrame("reference")
                .disabled(!valid || library.loading || unavailable != nil)
                .help(unavailable ?? "Ask about this file without sending")
        }.padding(.horizontal, 14).padding(.vertical, 12)
    }

    private func handoff(ask: Bool, passage: String? = nil) {
        guard valid, space.appendReference(file, in: scope, ask: ask, passage: passage) else {
            issue = unavailable ?? "The draft or document changed, or the draft is too long."
            return
        }
        editing = false
        desk.reveal(.session)
    }
}

@MainActor private final class ArticleImages {
    private var edition: UUID?
    private var thumbnails = [String: CGImage]()

    func get(_ path: String, edition: UUID) -> CGImage? {
        self.edition == edition ? thumbnails[path] : nil
    }

    func store(_ image: CGImage?, path: String, edition: UUID) {
        if self.edition != edition {
            thumbnails.removeAll()
            self.edition = edition
        }
        thumbnails[path] = image
    }
}

private struct ReadingSource: View {
    let text: String
    let library: KnowledgeBrowser
    let current: () -> Bool
    @LocalState private var query = ""
    @LocalState private var lines = [Substring]()
    @LocalState private var matches = [Int]()
    @LocalState private var index = 0
    @LocalState private var top: Int?
    @LocalState private var revision = UUID()
    private struct Location: Equatable { let text: String; let navigation: UUID }
    private struct Search: Equatable { let query: String; let revision: UUID }
    var body: some View {
        ScrollViewReader { proxy in
            VStack(spacing: 7) {
                HStack {
                    TextField("Find in source", text: $query).onSubmit { move(1, proxy) }
                    if !query.isEmpty {
                        Text(matches.isEmpty ? "No matches" : "\(index + 1) of \(matches.count)").font(.caption)
                        Button("Previous", systemImage: "chevron.up") { move(-1, proxy) }.disabled(matches.isEmpty)
                        Button("Next", systemImage: "chevron.down") { move(1, proxy) }.disabled(matches.isEmpty)
                    }
                }.labelStyle(.iconOnly)
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 1) {
                        ForEach(lines.indices, id: \.self) { line in
                            HStack(alignment: .firstTextBaseline, spacing: 10) {
                                Text("\(line + 1)").foregroundStyle(.secondary).frame(minWidth: 32, alignment: .trailing)
                                Text(verbatim: String(lines[line])).textSelection(.enabled)
                            }.font(.callout.monospaced()).frame(maxWidth: .infinity, alignment: .leading)
                                .background(matches.indices.contains(index) && matches[index] == line ? Color.accentColor.opacity(0.15) : .clear)
                                .id(line)
                        }
                    }.scrollTargetLayout()
                }.scrollPosition(id: $top, anchor: .top)
                    .onScrollPhaseChange { _, phase in
                        if phase == .idle, let top, current() { library.sourceLine = top }
                    }
            }.padding(12)
                .task(id: Location(text: text, navigation: library.navigation)) {
                    matches = []
                    let result = await Self.split(text)
                    guard !Task.isCancelled else { return }
                    lines = result
                    revision = UUID()
                    let initial = library.sourceLine ?? max(0, (library.line ?? 1) - 1)
                    await Task.yield()
                    if !Task.isCancelled, lines.indices.contains(initial) { top = initial; proxy.scrollTo(initial, anchor: .top) }
                }.task(id: Search(query: query, revision: revision)) {
                    matches = []
                    index = 0
                    guard !query.isEmpty else { return }
                    do { try await Task.sleep(for: .milliseconds(160)) } catch { return }
                    let result = await Self.find(query, in: lines)
                    guard !Task.isCancelled else { return }
                    matches = result
                    move(0, proxy)
                }
        }
    }
    private func move(_ step: Int, _ proxy: ScrollViewProxy) {
        guard current(), !matches.isEmpty else { return }
        index = step == 0 ? 0 : (index + step + matches.count) % matches.count
        library.sourceLine = matches[index]
        proxy.scrollTo(matches[index], anchor: .center)
    }
    @concurrent private static func split(_ text: String) async -> [Substring] {
        text.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
    }
    @concurrent private static func find(_ query: String, in lines: [Substring]) async -> [Int] {
        lines.indices.filter { lines[$0].localizedCaseInsensitiveContains(query) }
    }
}
