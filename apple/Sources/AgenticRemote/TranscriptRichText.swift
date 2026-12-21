import AgenticKit
import SwiftUI

struct TranscriptText: NSViewRepresentable {
    let fragment: TranscriptFragment
    let text: AttributedString
    let size: CGFloat
    var path = [0]
    var separator = "\n\n"
    var bold = false
    var mono = false
    var color: Color?
    var height: CGFloat?
    var lines = 0
    var alignment: NSTextAlignment = .natural
    var tap: (() -> Void)?
    var patch: [ReadingPatch.Line]?
    @Environment(\.openURL) private var openURL
    @Environment(\.v2Scheme) private var scheme

    func makeNSView(context: Context) -> TranscriptTextView {
        let view = TranscriptTextView(frame: .zero)
        view.isEditable = false
        view.isSelectable = true
        view.drawsBackground = false
        view.isVerticallyResizable = false
        view.textContainerInset = .zero
        view.textContainer?.lineFragmentPadding = 0
        view.textContainer?.widthTracksTextView = true
        view.linkTextAttributes = [:]
        return view
    }

    func updateNSView(_ view: TranscriptTextView, context: Context) {
        let group = fragment.selection
        if view.selection !== group {
            view.selection?.views.remove(view)
            view.selection = group
            group.views.add(view)
        }
        view.key = TranscriptKey(block: fragment.block, path: [fragment.call] + path)
        view.source = fragment.source
        view.activity = fragment.activity
        view.patch = patch
        view.separator = separator
        view.tap = tap
        view.open = { [openURL] url in openURL(url) }
        view.textContainer?.maximumNumberOfLines = lines
        view.textContainer?.lineBreakMode = lines == 0 ? .byWordWrapping : .byTruncatingTail
        let value = rendered
        if !view.attributedString().isEqual(to: value) {
            view.highlight(nil)
            view.textStorage?.setAttributedString(value)
            view.invalidateIntrinsicContentSize()
        }
        group.restore(view)
    }

    func sizeThatFits(_ proposal: ProposedViewSize, nsView: TranscriptTextView, context: Context) -> CGSize? {
        let width = max(1, proposal.width ?? .greatestFiniteMagnitude)
        let line = height ?? size * 1.55
        let bounds = nsView.attributedString().boundingRect(with: CGSize(width: width, height: .greatestFiniteMagnitude),
            options: [.usesLineFragmentOrigin, .usesFontLeading])
        let measured = max(line, bounds.height)
        return CGSize(width: min(width, ceil(bounds.width)), height: ceil(lines > 0 ? min(line * CGFloat(lines), measured) : measured))
    }

    private var rendered: NSAttributedString {
        let p = Palette(scheme)
        let paragraph = NSMutableParagraphStyle()
        paragraph.minimumLineHeight = height ?? size * 1.55
        paragraph.maximumLineHeight = paragraph.minimumLineHeight
        paragraph.alignment = alignment
        let result = NSMutableAttributedString()
        for run in text.runs {
            let intent = run.inlinePresentationIntent ?? []
            let weight: NSFont.Weight = bold || intent.contains(.stronglyEmphasized) ? .bold : .regular
            let code = intent.contains(.code)
            var font = mono || code ? NSFont.monospacedSystemFont(ofSize: code ? size * 0.88 : size, weight: weight) :
                NSFont.systemFont(ofSize: size, weight: weight)
            if intent.contains(.emphasized) { font = NSFontManager.shared.convert(font, toHaveTrait: .italicFontMask) }
            var attrs: [NSAttributedString.Key: Any] = [
                .font: font, .paragraphStyle: paragraph,
                .foregroundColor: NSColor(code || run.link != nil ? p.green : color ?? p.text),
                .baselineOffset: (paragraph.minimumLineHeight - font.ascender + font.descender) / 2
            ]
            if code { attrs[.backgroundColor] = NSColor(p.raised) }
            if intent.contains(.strikethrough) { attrs[.strikethroughStyle] = NSUnderlineStyle.single.rawValue }
            if let link = run.link {
                attrs[.link] = link
                attrs[.underlineStyle] = NSUnderlineStyle.single.rawValue
            }
            result.append(NSAttributedString(string: String(text[run.range].characters), attributes: attrs))
        }
        return result
    }
}

struct TranscriptInline: View {
    let text: AttributedString
    let size: CGFloat
    var path = [0]
    var separator = "\n\n"
    var bold = false
    var color: Color?
    var height: CGFloat?
    var alignment: NSTextAlignment = .natural
    @Environment(\.transcriptFragment) private var fragment
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        if let fragment {
            TranscriptText(fragment: fragment, text: text, size: size, path: path, separator: separator,
                           bold: bold, color: color, height: height, alignment: alignment)
                .fixedSize(horizontal: false, vertical: true)
        } else {
            Text(styled).font(.system(size: size)).fixedSize(horizontal: false, vertical: true)
        }
    }

    private var styled: AttributedString {
        let p = Palette(scheme)
        var value = text
        for run in text.runs {
            if run.inlinePresentationIntent?.contains(.code) == true {
                value[run.range].font = .system(size: size * 0.88, design: .monospaced)
                value[run.range].foregroundColor = p.green
                value[run.range].backgroundColor = p.raised
            }
            if run.link != nil {
                value[run.range].foregroundColor = p.green
                value[run.range].underlineStyle = .single
            }
        }
        return value
    }
}

// A horizontal scroll view proposes no width. Resolve columns first, then measure
// the actual wrapped text at those widths before assigning a height to each row.
private struct TableGrid: Layout {
    let columns: Int
    let viewport, columnLimit: CGFloat

    struct Metrics {
        var widths: [CGFloat]
        var heights: [CGFloat]
    }

    func makeCache(subviews: Subviews) -> Metrics {
        var widths = Array(repeating: CGFloat.zero, count: columns)
        for (index, cell) in subviews.enumerated() {
            let column = index % columns
            widths[column] = max(widths[column], min(columnLimit, ceil(cell.sizeThatFits(.unspecified).width)))
        }
        // Let a long description fit next to short labels. Wide tables still scroll.
        if viewport > 0, let widest = widths.indices.max(by: { widths[$0] < widths[$1] }) {
            let other = widths.reduce(0, +) - widths[widest] + CGFloat(columns + 1)
            let available = floor(viewport - other)
            if available >= viewport / 2 { widths[widest] = min(widths[widest], available) }
        }
        var heights = Array(repeating: CGFloat.zero, count: (subviews.count + columns - 1) / columns)
        for (index, cell) in subviews.enumerated() {
            let row = index / columns
            let proposal = ProposedViewSize(width: widths[index % columns], height: nil)
            heights[row] = max(heights[row], ceil(cell.sizeThatFits(proposal).height))
        }
        return Metrics(widths: widths, heights: heights)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout Metrics) -> CGSize {
        CGSize(width: cache.widths.reduce(0, +) + CGFloat(columns - 1),
               height: cache.heights.reduce(0, +) + CGFloat(cache.heights.count - 1))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout Metrics) {
        var y = bounds.minY
        for (row, height) in cache.heights.enumerated() {
            var x = bounds.minX
            for (column, width) in cache.widths.enumerated() {
                let index = row * columns + column
                guard index < subviews.count else { return }
                let cell = subviews[index]
                cell.place(at: CGPoint(x: x, y: y), anchor: .topLeading,
                           proposal: ProposedViewSize(width: width, height: height))
                x += width + 1
            }
            y += height + 1
        }
    }
}

struct TranscriptTable: View {
    let block: ReadingDocument.Block
    let size: CGFloat
    let article: Bool
    @Environment(\.v2Density) private var density
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var viewport: CGFloat = 0

    var body: some View {
        let p = Palette(scheme)
        let inset = density.spacing(article ? 12 : 8)
        let columnLimit = viewport > 0 ? min(size * 34, max(60, viewport - 2 * inset - 4)) : size * 34
        ScrollView(.horizontal) {
            TableGrid(columns: block.tableAlignments.count, viewport: viewport, columnLimit: columnLimit + 2 * inset) {
                ForEach(block.table.indices, id: \.self) { row in
                    let header = block.tableHasHeader && row == 0
                    ForEach(block.table[row].indices, id: \.self) { column in
                        let alignment = block.tableAlignments[column]
                        let placement: Alignment = alignment == .right ? .trailing : alignment == .center ? .center : .leading
                        TranscriptInline(text: block.table[row][column], size: size, path: [row, column],
                                         separator: column == 0 ? "\n" : "\t", bold: header,
                                         alignment: alignment == .right ? .right : alignment == .center ? .center : .left)
                            .fontWeight(header ? .bold : nil)
                            .monospacedDigit()
                            .multilineTextAlignment(alignment == .right ? .trailing : alignment == .center ? .center : .leading)
                            #if DEBUG
                            .background { tableProbe("text", row, column) }
                            #endif
                            .padding(.horizontal, inset)
                            .padding(.vertical, density.spacing(article ? 8 : 6))
                            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: placement)
                            .background(article && header ? p.soft : p.page)
                            .accessibilityAddTraits(header ? .isHeader : [])
                            #if DEBUG
                            .background {
                                tableProbe("cell", row, column)
                                if article && row == 0 && column == block.table[row].count - 1 && ConnectedSweep.endpoint != nil {
                                    WindowProbe(key: "articleLastColumn")
                                }
                            }
                            #endif
                    }
                }
            }
            // A single shared rule between cells, including empty and multi-line cells.
            .fixedSize().padding(1).background(p.line).sampleFrame(article ? "articleGrid" : "chatGrid")
        }
        .defaultScrollAnchor(.topLeading, for: .alignment)
        .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
        .fixedSize(horizontal: false, vertical: true)
        .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { viewport = $0 }
    }

    #if DEBUG
    @ViewBuilder private func tableProbe(_ kind: String, _ row: Int, _ column: Int) -> some View {
        if ConnectedSweep.measuringTables, let label = block.table.first?.first {
            WindowProbe(key: "\(String(label.characters)).\(kind).\(row).\(column)")
        }
    }
    #endif
}
