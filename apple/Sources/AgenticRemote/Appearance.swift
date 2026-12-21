import AgenticKit
import SwiftUI

struct V2Scheme: Equatable {
    let colorScheme: ColorScheme
    let accent: V2Accent
}

private struct AppearanceValues: EnvironmentKey, Equatable, Sendable {
    static let defaultValue = Self(accent: .agentic, avatar: .pixel, density: .standard)
    let accent: V2Accent
    let avatar: OracleAvatar
    let density: TextDensity
}

extension EnvironmentValues {
    fileprivate var appearanceValues: AppearanceValues {
        get { self[AppearanceValues.self] }
        set { self[AppearanceValues.self] = newValue }
    }

    var v2Scheme: V2Scheme { V2Scheme(colorScheme: colorScheme, accent: appearanceValues.accent) }
    var v2Avatar: OracleAvatar { appearanceValues.avatar }
    var v2Density: TextDensity { appearanceValues.density }
}

extension Desk {
    var sharedAccentSettings: HubSettings? {
        guard web == nil, !guided, offers.isEmpty, space.address == profile.address else { return nil }
        return space.accentSettings
    }
}

private struct AppearanceScope: ViewModifier {
    let desk: Desk
    @Environment(\.colorScheme) private var scheme

    func body(content: Content) -> some View {
        let preferences = desk.appearance
        let accent = desk.sharedAccentSettings?.values.syncedAccent ?? preferences.accent
        let values = AppearanceValues(accent: accent, avatar: preferences.avatar, density: preferences.density)
        content.environment(\.appearanceValues, values)
            .tint(Palette(scheme, accent: values.accent).green)
    }
}

extension View {
    func v2Appearance(_ desk: Desk) -> some View {
        modifier(AppearanceScope(desk: desk))
    }
}
