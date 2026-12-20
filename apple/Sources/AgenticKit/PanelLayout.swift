import CryptoKit
import Foundation
import Observation

@MainActor @Observable
package final class PanelLayout {
    package enum Mode: String, Codable { case hidden, docked, expanded }
    package enum Edge { case sidebar, reader }
    package enum Page { case automatic, sessions, chat, inspector }
    package enum Tab: String, Codable { case oracle, knowledge }
    package struct Geometry {
        package let compact: Bool
        package let navigation, sidebar, chat, reader: CGFloat
    }

    private struct Preferences: Codable, Equatable {
        var mode: Mode = .docked
        var last: Mode = .docked
        var sidebar, reader: CGFloat?
        var tab: Tab?
    }
    private var values = Preferences()
    @ObservationIgnored private var defaults: UserDefaults?
    @ObservationIgnored private var storeKey = ""
    package private(set) var profile: UUID?
    package var page: Page = .automatic
    package var railShown = true
    package var browsingFiles = false
    package var tab: Tab { values.tab ?? .oracle }
    package var mode: Mode { values.mode }
    package var last: Mode { values.last }
    package var visible: Bool { mode != .hidden }

    package init() {}

    package func activate(profile: UUID, address: URL?, defaults: UserDefaults?) {
        let digest = SHA256.hash(data: Data((address?.absoluteString ?? "offline").utf8))
        let key = "layout.v1.\(profile)." + digest.map { String(format: "%02x", $0) }.joined()
        guard key != storeKey || self.defaults !== defaults else { return }
        self.profile = profile
        self.defaults = defaults
        storeKey = key
        values = defaults?.data(forKey: key).flatMap { try? JSONDecoder().decode(Preferences.self, from: $0) } ?? Preferences()
        // Previously the saved visibility and width belonged to Knowledge alone.
        if values.tab == nil {
            values.tab = .oracle
            values.mode = .docked
            values.last = .docked
            values.reader = nil
        }
        railShown = true
        browsingFiles = false
        page = .automatic
    }

    package static func forget(profile: UUID, defaults: UserDefaults?) {
        guard let defaults else { return }
        for key in defaults.dictionaryRepresentation().keys where key.hasPrefix("layout.v1.\(profile).") {
            defaults.removeObject(forKey: key)
        }
    }

    package func select(_ tab: Tab) {
        if tab != self.tab {
            values.tab = tab
            values.last = .docked
        }
        show(last)
    }

    package func show(_ mode: Mode) {
        page = mode == .hidden ? .chat : .inspector
        values.mode = mode
        if mode != .hidden { values.last = mode }
        save()
    }

    package func toggle() { show(visible ? .hidden : last) }
    package func expand() {
        let expanded = tab == .knowledge && mode == .expanded
        values.tab = .knowledge
        show(expanded ? .docked : .expanded)
    }

    package func resize(_ edge: Edge, to width: CGFloat?) {
        guard width?.isFinite != false else { return }
        let before = values
        switch edge {
        case .sidebar: values.sidebar = width.map { min(560, max(220, $0.rounded())) }
        case .reader: values.reader = width.map { min(960, max(340, $0.rounded())) }
        }
        if values != before { save() }
    }

    private func save() {
        guard let defaults, !storeKey.isEmpty, let bytes = try? JSONEncoder().encode(values) else { return }
        defaults.set(bytes, forKey: storeKey)
    }

    // Geometry is derived, never saved. A smaller window must not erase a preferred width.
    package func canDockSidebar(_ width: CGFloat) -> Bool {
        width >= 52 + 360 + (visible ? 340 + 220 : 340)
    }

    package func geometry(_ width: CGFloat, sidebar dragRail: CGFloat? = nil, reader dragReader: CGFloat? = nil) -> Geometry {
        let navigation: CGFloat = 52
        if width < navigation + 360 + 340 {
            return Geometry(compact: true, navigation: 0, sidebar: width, chat: width, reader: width)
        }
        let maxRail = min(560, width - navigation - 360 - (visible ? 340 : 0))
        let rail = railShown && canDockSidebar(width) ? min(maxRail, max(220, dragRail ?? values.sidebar ?? 320)) : 0
        let rest = width - navigation - rail
        let desired: CGFloat = mode == .expanded ? 960 : (dragReader ?? values.reader ?? 388)
        let dock = visible ? min(960, rest - 360, max(340, desired)) : 0
        return Geometry(compact: false, navigation: navigation, sidebar: rail, chat: rest - dock, reader: dock)
    }

    package func presentsInspector(_ width: CGFloat) -> Bool {
        guard visible else { return false }
        let panes = geometry(width)
        if panes.compact { return page == .inspector }
        return page != .sessions || panes.sidebar > 0
    }
}
