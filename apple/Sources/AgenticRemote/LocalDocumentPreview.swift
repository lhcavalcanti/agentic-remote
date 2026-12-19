import AgenticKit
import SwiftUI
import WebKit

private enum PreviewViewport: EnvironmentKey { static let defaultValue: CGFloat = 0 }

extension EnvironmentValues {
    var documentViewport: CGFloat {
        get { self[PreviewViewport.self] }
        set { self[PreviewViewport.self] = newValue }
    }
}

struct LocalDocumentPreview: View {
    let source: String
    let kind: LocalDocument
    // A standalone file reader already has a Preview / Source switch and a full source viewer.
    var standalone = false
    var sourceFirst = false
    @LocalState private var expanded = false

    var body: some View {
        LocalDocumentPanel(source: source, kind: kind, standalone: standalone, sourceFirst: sourceFirst,
                           expanded: false, toggleSize: { expanded = true })
            .id(source)
            .sheet(isPresented: $expanded) {
                LocalDocumentPanel(source: source, kind: kind, standalone: false, sourceFirst: false,
                                   expanded: true, toggleSize: { expanded = false })
                    .id(source)
                    .frame(minWidth: 320, idealWidth: 920, maxWidth: .infinity,
                           minHeight: 240, idealHeight: 680, maxHeight: .infinity)
                    .v2Surface()
            }
    }
}

private struct LocalDocumentPanel: View {
    let source: String
    let kind: LocalDocument
    let standalone, sourceFirst, expanded: Bool
    let toggleSize: () -> Void
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var toggled = false
    @LocalState private var zoom = 100
    @LocalState private var drawing: CGSize?
    @LocalState private var width: CGFloat = 0
    @Environment(\.documentViewport) private var viewport
    @LocalState private var copyStatus: String?
    private var showingSource: Bool { sourceFirst != toggled }
    private var label: String { kind == .mermaid ? "Mermaid" : "HTML" }
    private var p: Palette { Palette(scheme) }
    private var height: CGFloat? {
        if standalone || expanded { return nil }
        guard kind == .mermaid, !showingSource else { return 320 }
        guard let drawing, width > 24 else { return 200 }
        let available = viewport > 0 ? max(110, min(480, viewport - 80)) : 480
        return min(available, max(85, ceil(drawing.height * min(1, (width - 24) / drawing.width)) + 26))
    }

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: standalone ? 0 : 10)
        VStack(spacing: 0) {
            ViewThatFits(in: .horizontal) {
                toolbar(compact: false).fixedSize(horizontal: true, vertical: false)
                toolbar(compact: true)
            }.frame(maxWidth: .infinity, alignment: .leading).padding(6)
            if let copyStatus {
                Text(verbatim: copyStatus).font(.caption).foregroundStyle(p.strongText).padding(.bottom, 5)
            }
            Divider()
            Group {
                if showingSource {
                    LocalSource(source: source).sampleFrame(kind.rawValue + "Source")
                } else {
                    LocalDocumentSurface(source: source, kind: kind, dark: p.dark, zoom: CGFloat(zoom) / 100, drawing: $drawing)
                        .id(p.dark)
                }
            }
            .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
            .frame(height: height)
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = $0 }
        .lineHeight(.normal).foregroundStyle(p.text).tint(p.green)
        .background(p.rail).clipShape(shape).overlay(shape.strokeBorder(p.line))
        .accessibilityElement(children: .contain)
        .accessibilityLabel("\(label) · Offline preview")
    }

    private func toolbar(compact: Bool) -> some View {
        HStack(spacing: 3) {
            if !compact {
                Text(verbatim: label).font(.caption.weight(.semibold)).padding(.horizontal, 5)
                    .help("Static offline preview. Links and interactive controls are disabled.")
            }
            if !standalone {
                if compact {
                    icon(showingSource ? "Preview" : "Source", showingSource ? "eye" : "chevron.left.forwardslash.chevron.right") {
                        toggled.toggle()
                    }
                } else {
                    V2Tabs(options: [false, true], selection: Binding(get: { showingSource }, set: { toggled = $0 != sourceFirst })) {
                        $0 ? "Source" : "Preview"
                    }.frame(width: 140).accessibilityLabel("\(label) view")
                }
            }
            if !showingSource {
                icon("Zoom out", "minus.magnifyingglass") { zoom -= 25 }.disabled(zoom <= 50)
                if !compact {
                    Button("\(zoom)%") { zoom = 100 }.monospacedDigit().buttonStyle(V2ButtonStyle(.quiet))
                        .help("Reset zoom")
                }
                icon("Zoom in", "plus.magnifyingglass") { zoom += 25 }.disabled(zoom >= 300)
            }
            icon("Copy source", "doc.on.doc") {
                let board = NSPasteboard.general
                board.clearContents()
                copyStatus = board.setString(source, forType: .string) ? "Copied" : "Copy failed"
            }
            if expanded {
                icon("Close", "xmark", toggleSize).keyboardShortcut(.cancelAction)
            } else {
                icon("Expand", "arrow.up.left.and.arrow.down.right", toggleSize)
            }
        }.controlSize(.small)
    }

    private func icon(_ label: String, _ image: String, _ action: @escaping () -> Void) -> some View {
        Button(label, systemImage: image, action: action).labelStyle(.iconOnly)
            .buttonStyle(V2ButtonStyle(.icon)).help(label)
    }
}

private struct LocalDocumentSurface: View {
    let source: String
    let kind: LocalDocument
    let dark: Bool
    let zoom: CGFloat
    enum Phase { case waiting, drawing, ready, fallback }
    @Binding var drawing: CGSize?
    @LocalState private var phase = Phase.waiting

    var body: some View {
        ZStack {
            if phase == .drawing || phase == .ready {
                LocalDocumentWebView(source: source, kind: kind, dark: dark, zoom: zoom, phase: $phase, drawing: $drawing)
                    .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
                    .opacity(phase == .ready ? 1 : 0)
                    .background {
                        if phase == .ready { Color.clear.sampleFrame(kind.rawValue + "Ready") }
                    }
            }
            if phase == .fallback {
                VStack(alignment: .leading, spacing: 6) {
                    Label("Preview unavailable · Showing source", systemImage: "doc.plaintext")
                        .font(.caption).padding(.horizontal, 8).padding(.top, 6)
                    LocalSource(source: source)
                }.sampleFrame(kind.rawValue + "Fallback")
            } else if phase != .ready {
                ProgressView("Rendering locally…").controlSize(.small)
            }
        }
        .task {
            guard phase == .waiting else { return }
            do { try await Task.sleep(for: .milliseconds(140)) } catch { return }
            if !Task.isCancelled { phase = kind.permits(source) ? .drawing : .fallback }
        }
        .onDisappear { phase = .waiting }
    }
}

private struct LocalDocumentWebView: NSViewRepresentable {
    let source: String
    let kind: LocalDocument
    let dark: Bool
    let zoom: CGFloat
    @Binding var phase: LocalDocumentSurface.Phase
    @Binding var drawing: CGSize?

    func makeCoordinator() -> LocalDocumentRenderer { LocalDocumentRenderer(source: source, kind: kind, dark: dark) }

    func makeNSView(context: Context) -> WKWebView {
        let renderer = context.coordinator
        renderer.terminated = { phase = .fallback }
        renderer.diagramSize = { drawing = $0 }
        renderer.start { ready in phase = ready ? .ready : .fallback }
        return renderer.view
    }

    func updateNSView(_ view: WKWebView, context: Context) {
        if phase == .ready { context.coordinator.zoom(zoom) }
    }

    static func dismantleNSView(_ view: WKWebView, coordinator: LocalDocumentRenderer) { coordinator.stop() }
}

private struct LocalSource: NSViewRepresentable {
    let source: String

    func makeNSView(context: Context) -> NSScrollView {
        let scroll = NSTextView.scrollableTextView()
        if let text = scroll.documentView as? NSTextView {
            text.isEditable = false
            text.isRichText = false
            text.isAutomaticLinkDetectionEnabled = false
            text.font = .monospacedSystemFont(ofSize: 13, weight: .regular)
            text.textContainerInset = NSSize(width: 8, height: 8)
            text.string = source
        }
        return scroll
    }

    func updateNSView(_ scroll: NSScrollView, context: Context) {}
}
