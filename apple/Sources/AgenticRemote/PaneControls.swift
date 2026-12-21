import SwiftUI
import AgenticKit
import HubWeb

struct RailFooter: View {
    let desk: Desk
    let condensed: Bool
    let compact: Bool
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        let space = desk.space
        HStack(spacing: 9) {
            if compact {
                Button { desk.openPreferences() } label: { Image(systemName: "slider.horizontal.3").font(.title3) }
                    .buttonStyle(.plain).accessibilityLabel("Profile settings").help("Settings (⌘,)")
            } else {
                ProfilePicker(desk: desk, compact: true).sampleFrame("profileSwitcher")
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(space.isSample ? "Sample workspace" : space.address?.host ?? "No hub connected")
                    .font(.callout.weight(.medium)).lineLimit(1).truncationMode(.middle)
                if !condensed {
                    if let last = space.lastRefresh {
                        Text(space.ready ? "\(space.eventsLive ? "Live" : "Updated") · \(last, style: .time)" : "Showing last snapshot")
                    } else { Text(space.isSample ? "Offline · No network" : "Connection · \(desk.profile.connectionName)") }
                }
            }.font(.caption).lineLimit(1).foregroundStyle(p.muted)
            Spacer(minLength: 2)
            if compact && space.ready && !space.isSample {
                Button("Remote machines", systemImage: "desktopcomputer") { desk.openPreferences("Remote machines") }
                    .buttonStyle(.plain).labelStyle(.iconOnly).help("Remote machines")
            }
            Image(systemName: space.isSample ? "shippingbox" : space.ready ? "network" : "network.slash")
                .foregroundStyle(space.ready ? p.green : p.amber)
        }.padding(.horizontal, 14).frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(p.rail).overlay(alignment: .top) { Divider() }
    }
}

extension View {
    func pane(visible: Bool, width: CGFloat, height: CGFloat) -> some View {
        frame(width: max(0, width), height: max(0, height), alignment: .topLeading)
            .clipped()
            .opacity(visible ? 1 : 0)
            .disabled(!visible)
            .allowsHitTesting(visible)
            .accessibilityHidden(!visible)
            #if DEBUG
            .transformEnvironment(\.previewPaneVisible) { $0 = $0 && visible }
            #endif
    }
}

extension MainWindow {
    func splitter(_ edge: PanelLayout.Edge, width: CGFloat, value: CGFloat, drag: GestureState<CGFloat>) -> some View {
        let ticket = desk.session.ticket
        let base = desk.layout.geometry(width)
        return PaneEdge(edge: edge, value: value, adjust: { desk.adjust(edge, by: $0) })
            .gesture(DragGesture(minimumDistance: 2, coordinateSpace: .global)
                .updating(drag) { move, offset, _ in offset = move.translation.width }
                .onEnded { move in
                    guard desk.session.ticket == ticket, !desk.compact else { return }
                    let delta = move.translation.width
                    let rail = edge == .sidebar
                    let bounded = desk.layout.geometry(width, sidebar: rail ? base.sidebar + delta : nil,
                                                       reader: rail ? nil : base.reader - delta)
                    let next = rail ? bounded.sidebar : bounded.reader
                    if next != (rail ? base.sidebar : base.reader) { desk.layout.resize(edge, to: next) }
                })
    }
}

private struct PaneEdge: View {
    let edge: PanelLayout.Edge
    let value: CGFloat
    let adjust: (CGFloat?) -> Void
    @LocalState private var hovering = false
    @FocusState private var focused: Bool
    @Environment(\.v2Scheme) private var scheme
    var body: some View {
        let palette = Palette(scheme)
        let name = edge == .reader ? "Resize inspector" : "Resize sidebar"
        Rectangle().fill(hovering ? palette.green : focused ? palette.muted : palette.line)
            .frame(width: hovering ? 3 : 1)
            .frame(width: 8)
            .contentShape(Rectangle())
            .focusable().focused($focused).focusEffectDisabled()
            .onTapGesture(count: 2) { adjust(nil) }
            .onTapGesture { focused = true }
            .onHover { inside in
                hovering = inside
                if inside { NSCursor.resizeLeftRight.set() } else { NSCursor.arrow.set() }
            }
            .onKeyPress(keys: [.leftArrow, .rightArrow, .home]) { event in
                let step: CGFloat = event.modifiers.contains(.shift) ? 32 : 8
                adjust(event.key == .home ? nil : event.key == .leftArrow ? -step : step)
                return .handled
            }
            .accessibilityElement()
            .accessibilityLabel(name)
            .accessibilityValue("\(Int(value)) points")
            .accessibilityAdjustableAction { direction in
                adjust((direction == .increment) == (edge == .sidebar) ? 8 : -8)
            }
            .help("\(name) · Drag or use arrow keys, Shift for larger steps. Double-click or Home to reset.")
    }
}
