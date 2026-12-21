import AgenticKit
import SwiftUI

package enum FileExcerpt {
    @concurrent package static func chunks(_ text: String) async -> [String] {
        var start = text.startIndex
        var pages = [String]()
        while start < text.endIndex && !Task.isCancelled {
            let limit = text.index(start, offsetBy: 4096, limitedBy: text.endIndex) ?? text.endIndex
            let end: String.Index
            if limit < text.endIndex, let line = text[start..<limit].lastIndex(where: \.isNewline) {
                end = text.index(after: line)
            } else { end = limit }
            pages.append(String(text[start..<end]))
            start = end
        }
        return pages
    }
}

struct SessionFiles: View {
    let phone: PhoneModel
    let target: Target
    @PhoneState private var knowledge = true
    @PhoneState private var stack = [Entry]()
    @PhoneState private var stackOwner: ReadingScope?
    @PhoneState private var suspended = false
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.dismiss) private var dismiss
    @Theme private var theme

    private enum Entry: Hashable {
        case folder(String, String), file(String, String, String? = nil)
    }

    private func retainedOwner(_ space: Workspace) -> ReadingScope? {
        guard let stackOwner, stackOwner.knowledge == knowledge, stackOwner.owner.target == target,
              space.selection == target, space.stillPresent(target),
              stackOwner.canDisplay(space) || (knowledge && space.knowledgeError != nil) else { return nil }
        return stackOwner
    }

    var body: some View {
        let space = phone.space
        // A recovered roster can briefly coexist with the last session detail and Knowledge binding.
        let unavailable = space.detailError != nil || (suspended && space.refreshing)
        let scope = unavailable ? nil : ReadingScope(space, target, knowledge: knowledge)
        let owner = scope ?? retainedOwner(space)
        // Keep only the route during a refresh failure. Reopen it through a fresh, matching scope.
        NavigationStack(path: scope != nil && scope == stackOwner ? $stack : .constant([])) {
            VStack(alignment: .leading, spacing: 12) {
                if type.isAccessibilitySize {
                    SourceTag(phone: phone)
                } else {
                    HStack {
                        Text(space.detail?.title ?? "Session").lineLimit(1).font(.subheadline.weight(.medium))
                        Spacer()
                        SourceTag(phone: phone)
                    }
                }
                Picker("Files", selection: $knowledge) {
                    Text("Knowledge").tag(true)
                    Text("Workspace").tag(false)
                }.pickerStyle(.segmented)
                if let scope {
                    Text(knowledge ? space.knowledge?.root?.name ?? "Knowledge" : space.detail?.cwd ?? "Workspace")
                        .font(.footnote).foregroundStyle(theme.muted).lineLimit(2)
                    FolderView(space: space, scope: scope, path: ".")
                        .navigationDestination(for: Entry.self) { entry in
                            switch entry {
                            case .folder(let path, let name):
                                FolderView(space: space, scope: scope, path: path).padding(.horizontal)
                                    .background(theme.page).navigationTitle(name)
                            case .file(let path, let name, let section):
                                FileView(phone: phone, scope: scope, path: path, section: section) { link in
                                    stack.append(.file(link.path, (link.path as NSString).lastPathComponent, link.section))
                                }.navigationTitle(name)
                            }
                        }
                } else {
                    let reason = space.error ?? space.detailError ?? (knowledge ? space.knowledgeError : nil)
                    ContentUnavailableView(knowledge ? "Knowledge unavailable" : "Workspace unavailable",
                                           systemImage: "folder.badge.questionmark",
                                           description: Text(reason ?? "No current folder is available for this session."))
                    Button { Task { await space.refresh() } } label: {
                        ActionLabel(title: "Refresh session", symbol: "arrow.clockwise")
                    }
                }
            }
            .padding(16).frame(maxHeight: .infinity, alignment: .top)
            .background(theme.page).navigationTitle(knowledge ? "Knowledge" : "Workspace")
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            #endif
            .toolbar { Button("Done") { dismiss() } }
        }
        .id(scope)
        .onChange(of: scope, initial: true) { suspended = scope == nil }
        .onChange(of: owner, initial: true) {
            guard owner != stackOwner else { return }
            stack.removeAll()
            stackOwner = owner
        }
        .tint(theme.accent)
    }

    private struct FolderView: View {
        let space: Workspace
        let scope: ReadingScope
        let path: String
        @PhoneState private var listing: Directory?
        @PhoneState private var failed = false
        @Theme private var theme

        var body: some View {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    if let listing, scope.current(space) {
                        if listing.entries.isEmpty { Text("This folder is empty.").foregroundStyle(theme.muted) }
                        ForEach(listing.entries, id: \.path) { item in
                            let folder = item.kind == "directory"
                            let next = folder ? Entry.folder(item.path, item.name) : Entry.file(item.path, item.name)
                            NavigationLink(value: next) {
                                HStack(spacing: 10) {
                                    Image(systemName: folder ? "folder.fill" : "doc.text").foregroundStyle(theme.accent)
                                    Text(verbatim: item.name).foregroundStyle(theme.ink).multilineTextAlignment(.leading)
                                    Spacer()
                                    Image(systemName: "chevron.right").font(.caption).foregroundStyle(theme.muted)
                                }
                                .padding(.vertical, 8).frame(minHeight: 48).contentShape(Rectangle())
                            }
                            Divider()
                        }
                        if listing.truncated == true {
                            Text("Only part of this folder was returned.").font(.footnote)
                        }
                    } else if failed {
                        Notice(text: "Could not read this folder. Pull down to retry.")
                    } else { ProgressView("Reading folder…") }
                }
            }
            .task(id: path) { await load() }
            .refreshable { await load() }
        }

        private func load() async {
            let result = await scope.list(space, path: path)
            guard !Task.isCancelled else { return }
            listing = result
            failed = result == nil
        }
    }
}

private struct FileView: View {
    private enum ReadState: Equatable {
        case loading(UUID), ready, failed
    }

    let phone: PhoneModel
    let scope: ReadingScope
    let path: String
    let section: String?
    let follow: (ReadingLink) -> Void
    @PhoneState private var file: AgenticKit.Preview?
    @PhoneState private var readState: ReadState?
    @PhoneState private var edition = UUID()
    @PhoneState private var source = false
    @PhoneState private var outline = [ReadingDocument.Heading]()
    @PhoneState private var issue: String?
    @PhoneState private var anchor: Int?
    @PhoneState private var feedback: String?
    @Theme private var theme
    private var canToggle: Bool { file?.kind == "markdown" || file?.kind == "html" }
    private var canAdd: Bool { readState == .ready && feedback == nil }

    var body: some View {
        ScrollViewReader { proxy in
          ScrollView {
            LazyVStack(alignment: .leading, spacing: 12) {
                Label(path, systemImage: "folder").font(.caption).foregroundStyle(theme.muted)
                Divider()
                if readState == .failed {
                    Notice(text: "Could not read this file. Go back or pull down to retry.")
                } else if let issue { Notice(text: issue) }
                if let file, file.path == path, scope.current(phone.space) {
                    if let text = file.content {
                        if !source && file.kind == "markdown" {
                            PhoneDocument(source: text, path: path, loadPicture: { [edition] picture in
                                guard current(edition), let asset = await scope.read(phone.space, path: picture.path),
                                      current(edition) else { return nil }
                                let image = await asset.rasterThumbnail()
                                return current(edition) ? image : nil
                            }, follow: { link in
                                guard scope.current(phone.space) else { issue = "Refresh this folder first."; return }
                                if link.path == path { jump(link.section, using: proxy) }
                                else { follow(link) }
                            }, position: { headings in
                                outline = headings
                                if let section, anchor == nil { jump(section, using: proxy) }
                            }).id(edition)
                        } else if !source && file.kind == "html" {
                            OfflinePreview(kind: .html, source: text, standalone: true).id(text)
                        } else {
                            ExactSource(text: text)
                        }
                    } else if file.kind == "image" || file.kind == "pdf" {
                        BinaryPage(file: file).id(edition)
                    } else {
                        Notice(text: "Preview unavailable for this file type.")
                    }
                } else if readState != .failed && issue == nil { ProgressView("Reading file…") }
            }.frame(maxWidth: .infinity, alignment: .leading).padding(16)
          }
          .toolbar {
              if !source && !outline.isEmpty {
                  Menu("Outline", systemImage: "list.bullet.indent") {
                      ForEach(outline) { heading in
                          Button(heading.title) { jump(heading.anchor, using: proxy) }
                      }
                  }
              }
              if canToggle {
                  Button(source ? "Show preview" : "Show source",
                         systemImage: source ? "doc.richtext" : "chevron.left.forwardslash.chevron.right") {
                      source.toggle()
                  }
              }
          }
        }
        .background(theme.page).task(id: path) { await load() }.refreshable { await load() }
        .safeAreaInset(edge: .bottom) {
            if let file, file.path == path, scope.current(phone.space) {
                let problem = phone.space.referenceProblem(file, in: scope)
                VStack(spacing: 0) {
                    if let problem {
                        Text(verbatim: problem).font(.footnote).foregroundStyle(theme.muted).padding(.top, 8)
                    } else if let feedback {
                        Label(feedback, systemImage: "checkmark.circle.fill").font(.footnote.weight(.medium))
                            .foregroundStyle(theme.accent).padding(.top, 8)
                            .accessibilityElement(children: .combine)
                            .accessibilityLabel(feedback)
                    }
                    HStack {
                        Button { [edition] in add(edition, ask: false) } label: {
                            ViewThatFits(in: .horizontal) {
                                Label("Insert path", systemImage: "link").fixedSize()
                                Text("Insert")
                            }.frame(minWidth: 46, minHeight: 46)
                        }.accessibilityLabel("Insert path")
                        Spacer()
                        Button { [edition] in add(edition, ask: true) } label: {
                            ViewThatFits(in: .horizontal) {
                                Label("Ask about file", systemImage: "text.bubble").fixedSize()
                                Text("Ask")
                            }.frame(minWidth: 46, minHeight: 46)
                        }.accessibilityLabel("Ask about file")
                    }.disabled(!canAdd || problem != nil).font(.callout.weight(.semibold))
                }.padding(.horizontal, 20).background(theme.panel)
            }
        }
        .task(id: feedback) {
            guard let feedback else { return }
            AccessibilityNotification.Announcement(feedback + ". Nothing was sent.").post()
            do { try await Task.sleep(for: .seconds(2)) } catch { return }
            self.feedback = nil
        }
        .onChange(of: path) { feedback = nil }
    }

    private func current(_ edition: UUID) -> Bool {
        readState == .ready && edition == self.edition && file?.path == path && scope.current(phone.space)
    }

    private func add(_ edition: UUID, ask: Bool) {
        guard current(edition), feedback == nil, let file else { return }
        if phone.space.appendReference(file, in: scope, ask: ask) {
            issue = nil
            feedback = ask ? "Question added to draft" : "Path added to draft"
        }
        else { issue = phone.space.referenceProblem(file, in: scope) ?? "The draft is too long." }
    }

    private func jump(_ section: String?, using proxy: ScrollViewProxy) {
        guard let section, let heading = outline.first(where: { $0.anchor == section }) else {
            issue = "Could not find this section."
            return
        }
        issue = nil
        anchor = heading.id
        Task { @MainActor in
            await Task.yield()
            proxy.scrollTo(heading.id, anchor: .top)
        }
    }

    private func load() async {
        guard !Task.isCancelled, scope.current(phone.space) else { return }
        let request = UUID()
        readState = .loading(request)
        let result = await scope.read(phone.space, path: path)
        guard readState == .loading(request), scope.current(phone.space) else { return }
        guard !Task.isCancelled, let result else { readState = .failed; return }
        file = result
        edition = request
        readState = .ready
        issue = nil
    }
}

struct ExactSource: View {
    let text: String
    @PhoneState private var pages = [String]()
    var body: some View {
        LazyVStack(alignment: .leading, spacing: 0) {
            ForEach(pages.indices, id: \.self) { index in
                Text(verbatim: pages[index]).font(.callout.monospaced()).textSelection(.enabled)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
        .task(id: text) { pages = await FileExcerpt.chunks(text) }
    }
}

private struct BinaryPage: View {
    let file: AgenticKit.Preview
    @PhoneState private var image: CGImage?
    @PhoneState private var index = 0
    @PhoneState private var pages = 1
    @PhoneState private var zoom: CGFloat = 1
    @PhoneState private var failed = false
    var body: some View {
        VStack {
            if pages > 1 || image != nil {
                HStack {
                    if pages > 1 {
                        Button("Previous", systemImage: "chevron.left") { index -= 1 }.disabled(index == 0)
                        Text("\(index + 1) / \(pages)")
                        Button("Next", systemImage: "chevron.right") { index += 1 }.disabled(index + 1 == pages)
                    }
                    if image != nil {
                        Spacer()
                        Button("Zoom out", systemImage: "minus.magnifyingglass") { zoom -= 0.5 }.disabled(zoom <= 1)
                        Button("Zoom in", systemImage: "plus.magnifyingglass") { zoom += 0.5 }.disabled(zoom >= 4)
                    }
                }.labelStyle(.iconOnly).buttonStyle(.bordered).controlSize(.large)
            }
            if let image {
                ScrollView(.horizontal) {
                    Image(decorative: image, scale: 1).resizable().aspectRatio(contentMode: .fit)
                        .containerRelativeFrame(.horizontal) { size, _ in size * zoom }
                        .accessibilityLabel(file.name)
                }
            } else if failed {
                Notice(text: "No preview. The file may be encrypted, unsupported, oversized or damaged.")
            } else { ProgressView("Rendering…") }
        }
        .task(id: index) {
            failed = false
            image = nil
            if file.kind == "pdf" {
                let result = await file.renderPage(index)
                guard !Task.isCancelled else { return }
                if let result { pages = result.pages }
                image = result?.image
            } else {
                let result = await file.rasterThumbnail()
                guard !Task.isCancelled else { return }
                image = result
            }
            failed = image == nil
        }
    }
}
