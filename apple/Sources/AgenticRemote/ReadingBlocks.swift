import AgenticKit
import SwiftUI

struct ReadingBlocks: View {
    let document: ReadingDocument
    var blockIndex: Int?
    var article = false
    var edition: UUID?
    var loadPictures = false
    var image: (@MainActor (String) async -> CGImage?)?
    var navigate: ((URL) -> Void)?
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density
    private var size: CGFloat { density.size(article ? 15 : 14) }

    var body: some View {
        let p = Palette(scheme)
        // Chat already virtualizes messages. A second lazy stack estimates its height
        // from the visible blocks, which can leave the outer scroll view past its last row.
        Group {
            if article {
                LazyVStack(alignment: .leading, spacing: 0) { blocks }
                    .scrollTargetLayout()
            } else {
                VStack(alignment: .leading, spacing: 0) { blocks }
            }
        }
        .font(.system(size: size)).lineHeight(.multiple(factor: 1.55))
        .textSelection(.enabled).tint(p.green)
        .environment(\.openURL, OpenURLAction { url in
            if document.mode == .conversation {
                guard !article, document.mode.allows(url) else { return .discarded }
                return .systemAction(url, prefersInApp: false)
            }
            guard article, let navigate, url.scheme == nil, url.host == nil else { return .discarded }
            navigate(url)
            return .handled
        })
    }

    @ViewBuilder private var blocks: some View {
        let p = Palette(scheme)
        let indices = blockIndex.map { $0..<($0 + 1) } ?? document.blocks.indices
        ForEach(document.blocks[indices]) { block in
            HStack(alignment: .top, spacing: density.spacing(6)) {
                if block.depth > 0 {
                    marker(block.marker)
                        .frame(minWidth: density.spacing(16), alignment: .trailing)
                        .foregroundStyle(p.strongText)
                }
                if article, document.mode == .document, !block.pictures.isEmpty, let image {
                    VStack(alignment: .leading, spacing: 6) {
                        content(block)
                        ForEach(Array(block.pictures.enumerated()), id: \.offset) { _, picture in
                            DocumentPicture(picture: picture, active: loadPictures, load: image)
                        }
                    }.id(edition)
                } else { content(block) }
            }
            .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
            .foregroundStyle(block.quote ? p.strongText : p.text)
            .padding(.leading, block.quote ? density.spacing(14) : 0)
            .overlay(alignment: .leading) {
                if block.quote { Rectangle().fill(p.strongLine).frame(width: 2) }
            }
            .padding(.leading, CGFloat(min(8, max(0, block.depth - 1))) * density.spacing(22))
            #if DEBUG
            .background {
                if ConnectedSweep.measuringSpacing && blockIndex != nil { WindowProbe(key: "prose.\(block.id)") }
            }
            #endif
            .padding(.top, density.spacing(gap(before: block)))
            .id(block.id)
        }
    }

    private func gap(before block: ReadingDocument.Block) -> CGFloat {
        guard block.id > 0 else { return 0 }
        let previous = document.blocks[block.id - 1]
        if block.heading != nil || block.divider || previous.divider { return 20 }
        if previous.heading != nil { return 8 }
        if block.depth > 0 && previous.depth > 0 { return 4 }
        if !previous.table.isEmpty { return 12 }
        return 14
    }

    @ViewBuilder private func marker(_ value: String?) -> some View {
        if value == "☐" || value == "☑" {
            Image(systemName: value == "☐" ? "square" : "checkmark.square.fill")
                .frame(height: size * 1.55)
                .accessibilityLabel(value == "☐" ? "Unchecked" : "Checked")
        } else {
            Text(verbatim: value ?? "").monospacedDigit().fixedSize()
        }
    }

    @ViewBuilder private func content(_ block: ReadingDocument.Block) -> some View {
        if block.divider { Divider() }
        else if let level = block.heading {
            let factor: CGFloat = level == 1 ? 1.5 : level == 2 ? 1.25 : level == 3 ? 1.1 : 1
            let points = article ? density.size(level == 1 ? 26 : level == 2 ? 19 : 16) : size * factor
            TranscriptInline(text: block.text, size: points, separator: "\n", bold: true, height: points * 1.3).fontWeight(.bold)
                .lineHeight(.multiple(factor: 1.3)).accessibilityAddTraits(.isHeader)
                #if DEBUG
                .background {
                    if ConnectedSweep.measuringTables && !article {
                        WindowProbe(key: "heading." + String(block.text.characters))
                    }
                }
                #endif
        } else if let kind = block.preview {
            LocalDocumentPreview(source: String(block.text.characters), kind: kind)
        } else if let language = block.language {
            ReadingCode(text: String(block.text.characters), language: language)
        } else if !block.table.isEmpty {
            TranscriptTable(block: block, size: size, article: article)
        } else {
            TranscriptInline(text: block.text, size: size, separator: document.transcriptSeparator(for: block),
                             color: block.quote ? Palette(scheme).strongText : nil)
                #if DEBUG
                .background {
                    if ConnectedSweep.measuringTranscript && !article &&
                        String(block.text.characters) == ConnectedSweep.closeQuestion {
                        WindowProbe(key: "decisionText")
                    }
                }
                #endif
        }
    }
}

struct ReadingCode: View {
    let text: String
    let language: String
    var part = 0
    @Environment(\.transcriptFragment) private var fragment
    @LocalState private var copyStatus = "Copy"
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density

    var body: some View {
        let p = Palette(scheme)
        let shape = RoundedRectangle(cornerRadius: 10)
        VStack(alignment: .leading, spacing: 5) {
            HStack {
                Text(verbatim: language.isEmpty ? "Code" : language).lineLimit(1)
                Spacer(minLength: 0)
                Button(copyStatus, systemImage: "doc.on.doc") {
                    copyStatus = TranscriptClipboard.write(text) ? "Copied" : "Copy failed"
                }.buttonStyle(.link).onChange(of: text) { copyStatus = "Copy" }
            }.font(.caption).foregroundStyle(p.strongText)
            if ["patch", "diff"].contains(language.lowercased()) || text.hasPrefix("diff --git ") ||
                (text.hasPrefix("--- ") && text.contains("\n+++ ")) {
                ReadingDiff(text: text, part: part)
            } else {
                ScrollView([.horizontal, .vertical]) {
                    if let fragment {
                        TranscriptText(fragment: fragment, text: AttributedString(text), size: density.size(12.5),
                                       path: [part], separator: "\n", mono: true, height: density.size(20)).fixedSize()
                    } else {
                        Text(verbatim: text).fixedSize().textSelection(.enabled)
                            .font(.system(size: density.size(12.5), design: .monospaced))
                            .lineHeight(.exact(points: density.size(20)))
                    }
                }.defaultScrollAnchor(.topLeading, for: .alignment)
                    .scrollBounceBehavior(.basedOnSize)
                    .frame(height: CGFloat(min(16, 1 + text.prefix(8_000).count(where: \.isNewline))) * density.size(20))
            }
        }
        .lineHeight(.normal).foregroundStyle(p.text).tint(p.green)
        .padding(density.spacing(12))
        .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
        .background(p.rail, in: shape).overlay(shape.strokeBorder(p.line))
    }
}

private struct DocumentPicture: View {
    let picture: ReadingDocument.Picture
    let active: Bool
    let load: @MainActor (String) async -> CGImage?
    @LocalState private var preview: CGImage?
    @LocalState private var failed = false

    var body: some View {
        Group {
            if let preview {
                Image(decorative: preview, scale: 1).resizable().scaledToFit()
                    .frame(maxWidth: CGFloat(preview.width), maxHeight: 440, alignment: .leading)
                    .accessibilityLabel(picture.label)
            } else if failed {
                Label("Image unavailable", systemImage: "photo").font(.caption).foregroundStyle(.secondary)
            } else { ProgressView().controlSize(.small) }
        }.task(id: active) {
            guard active, preview == nil else { return }
            failed = false
            let result = await load(picture.path)
            guard !Task.isCancelled else { return }
            preview = result
            failed = result == nil
        }
    }
}

struct ReadingDiff: View {
    let text: String
    var part = 0
    @Environment(\.transcriptFragment) private var fragment
    private struct Source: Equatable {
        let text: String
        let activity: TranscriptActivity?
    }

    @LocalState private var parsed: (source: Source, lines: [ReadingPatch.Line])?
    @LocalState private var toolPatch: UUID?
    @Environment(\.v2Density) private var density

    var body: some View {
        let activity: TranscriptActivity? = if case .activity(let owner) = fragment?.source { owner } else { nil }
        let source = Source(text: text, activity: activity)
        // Reusing a tool view must not label the previous result's lines
        // with the new result's identity during the asynchronous parse.
        let lines = activity == nil || parsed?.source == source ? parsed?.lines ?? [] : []
        ScrollView([.horizontal, .vertical]) {
            LazyVStack(alignment: .leading, spacing: 0) {
                ForEach(lines) { line in
                    HStack(spacing: 6) {
                        Text(verbatim: line.old.map(String.init) ?? "").frame(minWidth: 36, alignment: .trailing)
                        Text(verbatim: line.new.map(String.init) ?? "").frame(minWidth: 36, alignment: .trailing)
                        if let fragment {
                            TranscriptText(fragment: fragment, text: AttributedString(line.text), size: density.size(12.5),
                                           path: [part, line.id], separator: "\n", mono: true, height: density.size(18),
                                           patch: lines).fixedSize()
                        } else {
                            Text(verbatim: line.text).fixedSize().textSelection(.enabled)
                        }
                    }.padding(.horizontal, 6).padding(.vertical, 2)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(color(line.kind).opacity(0.15))
                }
            }.font(.system(size: density.size(12.5), design: .monospaced))
                .lineHeight(.exact(points: density.size(18)))
        }.defaultScrollAnchor(.topLeading, for: .alignment)
            .scrollBounceBehavior(.basedOnSize)
            .frame(height: CGFloat(min(16, max(2, lines.count))) * (density.size(18) + 4))
            .onDisappear {
                if let toolPatch { fragment?.selection.removeToolPatch(toolPatch) }
                toolPatch = nil
            }
            .task(id: source) {
                if let toolPatch { fragment?.selection.removeToolPatch(toolPatch) }
                let token = fragment.flatMap { $0.selection.registerToolPatch($0, part: part) }
                toolPatch = token
                if let token, !lines.isEmpty {
                    fragment?.selection.finishToolPatch(token, lines: lines)
                    return
                }
                let finish = token == nil && lines.isEmpty ? fragment.map { $0.selection.loadingPatch($0) } : nil
                defer { finish?() }
                #if DEBUG
                if ConnectedSweep.background, let id = fragment?.block.message, ConnectedSweep.holdPatch,
                   id == "pending-middle" || id.hasPrefix("tool:waiting-") {
                    ConnectedSweep.heldDiff = id
                    defer { ConnectedSweep.heldDiff = nil }
                    await ConnectedSweep.waitFor("release delayed patch") { Task.isCancelled || !ConnectedSweep.holdPatch }
                    guard !Task.isCancelled else { return }
                }
                #endif
                let next = await Self.parse(text)
                guard !Task.isCancelled else { return }
                parsed = (source, next)
                if let token { fragment?.selection.finishToolPatch(token, lines: next) }
            }
    }

    @concurrent private static func parse(_ text: String) async -> [ReadingPatch.Line] { ReadingPatch.lines(text) }

    private func color(_ kind: ReadingPatch.Kind) -> Color {
        switch kind {
        case .header: .secondary
        case .hunk: .blue
        case .deletion: .red
        case .addition: .green
        case .context: .clear
        }
    }
}
