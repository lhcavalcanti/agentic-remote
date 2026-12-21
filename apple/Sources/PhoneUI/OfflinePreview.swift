import AgenticKit
import SwiftUI
#if os(iOS)
import UIKit
import WebKit
#endif

struct CodePanel: View {
    let title: String
    let source: String
    @Theme private var theme
    @PhoneState private var status: String?

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Text(verbatim: title).font(.caption.bold()).foregroundStyle(theme.muted).layoutPriority(1)
                Spacer()
                #if os(iOS)
                Button {
                    let board = UIPasteboard.general
                    let old = board.changeCount
                    board.setItems([["public.utf8-plain-text": Data(source.utf8)]], options: [.localOnly: true])
                    status = board.changeCount != old ? "Copied" : "Copy failed"
                } label: {
                    let symbol = status == "Copied" ? "checkmark" : status == nil ? "doc.on.doc" : "exclamationmark.triangle"
                    ViewThatFits(in: .horizontal) {
                        Label(status ?? "Copy", systemImage: symbol)
                        Text(status ?? "Copy")
                        Image(systemName: symbol)
                    }
                    .font(.caption.weight(.semibold)).frame(minWidth: 44, minHeight: 44)
                }.accessibilityLabel("Copy code")
                #endif
            }.padding(.horizontal, 12)
            Divider()
            if source.utf8.count > 8192 {
                ScrollView { ExactSource(text: source).padding(12) }.frame(height: 260)
            } else {
                ScrollView(.horizontal) {
                    Text(verbatim: source).font(.callout.monospaced()).fixedSize().textSelection(.enabled).padding(12)
                }.accessibilityIdentifier("Code")
            }
        }
        .background(theme.raised, in: RoundedRectangle(cornerRadius: 14))
        .task(id: status) {
            guard status != nil else { return }
            do { try await Task.sleep(for: .seconds(2)) } catch { return }
            status = nil
        }
    }
}

struct OfflinePreview: View {
    let kind: LocalDocument
    let source: String
    var standalone = false
    @Theme private var theme
    @PhoneState private var ready = false
    @PhoneState private var failed = false
    @PhoneState private var visible = false
    @PhoneState private var expanded = false
    @PhoneState private var code = false
    @PhoneState private var zoom: CGFloat = 1
    @PhoneState private var natural = CGSize(width: 0, height: 258)
    @PhoneState private var available: CGFloat = 0
    private var name: String { kind == .mermaid ? "Mermaid" : "HTML" }
    private var height: CGFloat { kind == .mermaid ? min(620, max(110, ceil(natural.height) + 26)) : 340 }

    #if os(iOS)
    private var title: some View {
        Label(kind == .mermaid ? "Mermaid" : "Static HTML",
              systemImage: kind == .mermaid ? "point.3.connected.trianglepath.dotted" : "safari")
            .font(.caption.bold()).foregroundStyle(theme.muted)
    }

    @ViewBuilder private var actions: some View {
        if failed || !standalone {
            Button {
                if failed { ready = false; failed = false; code = false }
                else { code.toggle() }
            } label: {
                Text(failed ? "Retry" : code ? "Preview" : "Source")
                    .font(.caption.bold()).padding(.horizontal, failed ? 10 : 0)
                    .frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle())
            }
        }
        if ready && !code {
            Button { zoom = 1; expanded = true } label: {
                Label("Expand", systemImage: "arrow.up.left.and.arrow.down.right")
                    .font(.caption.bold()).padding(.horizontal, 10).frame(minWidth: 44, minHeight: 44)
            }.accessibilityLabel("Expand \(name)").accessibilityIdentifier("expand-\(kind.rawValue)")
        }
    }

    private struct CompactZoom: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View {
            configuration.label.font(.body).frame(minWidth: 44, minHeight: 44)
                .contentShape(Rectangle()).opacity(configuration.isPressed ? 0.7 : 1)
        }
    }

    @ViewBuilder private var zoomButtons: some View {
        Button("Zoom out", systemImage: "minus.magnifyingglass") { zoom -= 0.25 }.disabled(zoom <= 0.5)
        Button("\(Int(zoom * 100))%") { zoom = 1 }.monospacedDigit().labelStyle(.titleOnly)
        Button("Zoom in", systemImage: "plus.magnifyingglass") { zoom += 0.25 }.disabled(zoom >= 3)
    }
    #endif

    var body: some View {
        #if os(iOS)
        VStack(spacing: 0) {
            ViewThatFits(in: .horizontal) {
                HStack { title; Spacer(); actions }
                VStack(alignment: .leading, spacing: 6) {
                    title
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 12) { actions }.labelStyle(.titleOnly)
                        VStack(alignment: .leading, spacing: 6) { actions }
                    }
                }.padding(.vertical, 8).frame(maxWidth: .infinity, alignment: .leading)
            }.padding(.leading, 12)
            Divider()
            if code || failed {
                CodePanel(title: failed ? (kind == .mermaid ? "Diagram unavailable · Source" : "HTML unavailable · Source") : name,
                          source: source)
            } else {
                ZStack {
                    if visible && !expanded {
                        DocumentSurface(kind: kind, source: source, dark: theme.dark, zoom: 1,
                                        ready: $ready, failed: $failed, measured: { natural = $0 })
                            .id(theme.dark).opacity(ready ? 1 : 0)
                    }
                    if !ready { ProgressView("Preparing \(name)…").font(.callout) }
                }
                .frame(height: height)
                .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { available = $0 }
                if kind == .mermaid, ready, available > 0,
                   natural.width * min(1, (height - 26) / natural.height) > available - 24 {
                    Label("Swipe sideways to see the full diagram", systemImage: "arrow.left.and.right")
                        .font(.caption).foregroundStyle(theme.muted).padding(8)
                }
            }
        }
        .background(theme.panel).clipShape(RoundedRectangle(cornerRadius: 16))
        .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(theme.line))
        .onScrollVisibilityChange(threshold: 0.01) { visible = $0 }
        .accessibilityHidden(expanded)
        .sheet(isPresented: $expanded) {
            NavigationStack {
                VStack {
                    if failed { CodePanel(title: "Preview unavailable", source: source) }
                    else {
                        DocumentSurface(kind: kind, source: source, dark: theme.dark, zoom: zoom,
                                        ready: $ready, failed: $failed)
                    }
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 16) { zoomButtons }.buttonStyle(.bordered).controlSize(.large)
                        HStack(spacing: 20) { zoomButtons }.buttonStyle(CompactZoom())
                    }.labelStyle(.iconOnly).padding(.bottom, 8)
                }
                .navigationTitle(name).navigationBarTitleDisplayMode(.inline)
                .toolbar { Button("Done") { expanded = false } }
            }.tint(theme.accent).presentationDetents([.large])
        }
        #else
        CodePanel(title: name, source: source)
        #endif
    }
}

#if os(iOS)
private struct DocumentSurface: UIViewRepresentable {
    let kind: LocalDocument
    let source: String
    let dark: Bool
    let zoom: CGFloat
    @Binding var ready: Bool
    @Binding var failed: Bool
    var measured: ((CGSize) -> Void)?

    func makeCoordinator() -> LocalDocumentRenderer {
        LocalDocumentRenderer(source: source, kind: kind, dark: dark, inline: measured != nil)
    }

    func makeUIView(context: Context) -> WKWebView {
        let renderer = context.coordinator
        renderer.diagramSize = measured
        renderer.terminated = { failed = true; ready = false }
        renderer.start { success in
            ready = success
            failed = !success
        }
        return renderer.view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {
        if ready { context.coordinator.zoom(zoom) }
    }

    static func dismantleUIView(_ uiView: WKWebView, coordinator: LocalDocumentRenderer) {
        coordinator.stop()
    }
}
#endif
