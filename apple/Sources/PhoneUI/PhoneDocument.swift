import AgenticKit
import SwiftUI

struct PhoneDocument: View {
    let source: String
    var path: String?
    var streaming = false
    var loadPicture: (@MainActor (ReadingDocument.Picture) async -> CGImage?)?
    var follow: ((ReadingLink) -> Void)?
    var position: (([ReadingDocument.Heading]) -> Void)?
    @PhoneState private var rendered: (source: String, document: ReadingDocument)?
    @PhoneState private var issue: String?
    @PhoneState private var external: URL?
    @Environment(\.openURL) private var openURL
    @Theme private var theme

    @ViewBuilder private var blocks: some View {
            if !streaming, let rendered, rendered.source.utf8.elementsEqual(source.utf8), !rendered.document.blocks.isEmpty {
                let document = rendered.document
                ForEach(document.blocks) { block in
                    if block.divider {
                        Divider()
                    } else if !block.table.isEmpty {
                        MarkdownTable(block: block)
                    } else if let language = block.language {
                        let value = String(block.text.characters)
                        if let kind = block.preview, kind.permits(value), !streaming {
                            OfflinePreview(kind: kind, source: value).id(value)
                        } else { CodePanel(title: language.isEmpty ? "Code" : language, source: value) }
                    } else if let level = block.heading {
                        Text(block.text).font(level == 1 ? .title2.bold() : .headline)
                            .padding(.top, block.id == 0 ? 0 : 6).accessibilityAddTraits(.isHeader)
                            .id(block.id)
                    } else {
                        HStack(alignment: .firstTextBaseline, spacing: 8) {
                            if let marker = block.marker { Text(verbatim: marker).foregroundStyle(theme.accent) }
                            Text(block.text).lineSpacing(3).fixedSize(horizontal: false, vertical: true)
                        }
                        .padding(.leading, CGFloat(min(max(block.depth - 1, 0), 5)) * 12 + (block.quote ? 14 : 0))
                        .overlay(alignment: .leading) {
                            if block.quote { Capsule().fill(theme.accent).frame(width: 3) }
                        }
                    }
                    if document.mode == .document, !block.pictures.isEmpty, let loadPicture {
                        ForEach(block.pictures.indices, id: \.self) { index in
                            MarkdownPicture(picture: block.pictures[index], load: loadPicture)
                        }
                    }
                }
                if document.refusedLinks { Notice(text: "Links outside the allowed scope were disabled.") }
            } else {
                Text(verbatim: Self.liveText(source)).lineSpacing(3)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityIdentifier(streaming ? "stream-text" : "document-text")
            }
            if let issue { Notice(text: issue) }
    }

    var body: some View {
        Group {
            // The transcript is already lazy. A second estimated height inside a turn can leave
            // the viewport empty when a streamed excerpt becomes a much longer final message.
            if path == nil {
                VStack(alignment: .leading, spacing: 12) { blocks }
            } else {
                LazyVStack(alignment: .leading, spacing: 12) { blocks }
            }
        }
        .textSelection(.enabled)
        .environment(\.openURL, OpenURLAction { url in
            if let path, let follow, let link = ReadingLink(url.absoluteString, from: path) {
                follow(link)
            } else if path == nil && ReadingDocument.Mode.conversation.allows(url) {
                external = url
            } else { issue = "This link is unavailable." }
            return .handled
        })
        .alert("Open in browser?", isPresented: Binding(get: { external != nil }, set: { if !$0 { external = nil } }),
               presenting: external) { url in
            Button("Open") { openURL(url) { if !$0 { issue = "Could not open the browser." } } }
            Button("Cancel", role: .cancel) {}
        } message: { url in Text(verbatim: url.absoluteString) }
        .task(id: RenderInput(source: source, streaming: streaming, path: path)) {
            issue = nil
            guard !streaming else { rendered = nil; return }
            let parsed = await ReadingDocument.parse(source, from: path ?? "message", mode: path == nil ? .conversation : .document)
            guard !Task.isCancelled else { return }
            rendered = (source, parsed)
            position?(parsed.outline)
        }
    }

    private static func liveText(_ source: String) -> String {
        let head = source.prefix(2048)
        let tail = source[head.endIndex...].suffix(2048)
        guard tail.startIndex != head.endIndex else { return source }
        return String(head) + "\n\n…\n\n" + String(tail)
    }

    private struct RenderInput: Hashable {
        let source: String
        let streaming: Bool
        let path: String?
    }
}

private struct MarkdownPicture: View {
    let picture: ReadingDocument.Picture
    let load: @MainActor (ReadingDocument.Picture) async -> CGImage?
    @PhoneState private var image: CGImage?
    @PhoneState private var failed = false

    var body: some View {
        Group {
            if let image {
                Image(image, scale: 1, label: Text(verbatim: picture.label.isEmpty ? picture.path : picture.label))
                    .resizable().scaledToFit()
                    .frame(maxWidth: CGFloat(image.width), maxHeight: 440, alignment: .leading)
            } else if failed {
                Label("Image unavailable", systemImage: "photo").font(.caption).foregroundStyle(.secondary)
            } else { ProgressView().controlSize(.small) }
        }
        .task {
            guard image == nil, !failed, !Task.isCancelled else { return }
            let thumbnail = await load(picture)
            guard !Task.isCancelled else { return }
            image = thumbnail
            failed = thumbnail == nil
        }
    }
}

private struct MarkdownTable: View {
    let block: ReadingDocument.Block
    @Theme private var theme
    @PhoneState private var columnLimit: CGFloat = 420
    private let inset: CGFloat = 12

    var body: some View {
        ScrollView(.horizontal) {
            Grid(alignment: .topLeading, horizontalSpacing: 18, verticalSpacing: 10) {
                ForEach(block.table.indices, id: \.self) { index in
                    let header = block.tableHasHeader && index == 0
                    GridRow {
                        ForEach(block.table[index].indices, id: \.self) { column in
                            let align = block.tableAlignments[column]
                            TableCell(limit: columnLimit) {
                                Text(block.table[index][column])
                                    .fontWeight(header ? .bold : .regular)
                                    .accessibilityAddTraits(header ? .isHeader : [])
                                    .multilineTextAlignment(align == .right ? .trailing : align == .center ? .center : .leading)
                                    .lineLimit(nil)
                            }
                            .gridColumnAlignment(align == .right ? .trailing : align == .center ? .center : .leading)
                        }
                    }
                    Divider()
                }
            }
            .font(.callout).padding(inset)
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width in
            if width > 2 * inset { columnLimit = min(420, width - 2 * inset) }
        }
        .background(theme.raised, in: RoundedRectangle(cornerRadius: 12))
        .accessibilityIdentifier("Markdown table")
    }
}

// A horizontal scroll view gives Grid an unspecified width. Measure and place the text
// with the same finite proposal so each row reserves its full wrapped height.
private struct TableCell: Layout {
    let limit: CGFloat
    private var measure: ProposedViewSize { ProposedViewSize(width: limit, height: nil) }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews[0].sizeThatFits(measure)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews[0].place(at: bounds.origin, proposal: measure)
    }
}
