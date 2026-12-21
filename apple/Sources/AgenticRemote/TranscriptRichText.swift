import AgenticKit
import SwiftUI

struct TranscriptInline: View {
    let text: AttributedString
    let size: CGFloat
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        Text(styled).font(.system(size: size)).fixedSize(horizontal: false, vertical: true)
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
                        TranscriptInline(text: block.table[row][column], size: size)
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
