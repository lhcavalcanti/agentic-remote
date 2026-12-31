import Foundation

@MainActor
package final class PhoneTunnelPreferences {
    private let defaults: UserDefaults

    package init(_ defaults: UserDefaults) { self.defaults = defaults }

    package func remembers(_ profile: UUID) -> Bool {
        defaults.object(forKey: key(profile)) == nil || defaults.bool(forKey: key(profile))
    }

    package func remember(_ value: Bool, profile: UUID) {
        defaults.set(value, forKey: key(profile))
    }

    private func key(_ profile: UUID) -> String { "phone.rememberTunnel.\(profile)" }
}
