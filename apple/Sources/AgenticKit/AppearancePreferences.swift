import CryptoKit
import Foundation
import Observation

package enum V2Accent: String, CaseIterable, Codable, Sendable {
    case agentic, ocean, violet, ember, rose, teal
}

package enum OracleAvatar: String, CaseIterable, Sendable {
    case pixel, orbit
}

package enum TextDensity: String, CaseIterable, Sendable {
    case compact, standard, large

    package func size(_ points: CGFloat) -> CGFloat {
        switch self {
        case .compact: min(points, max(11.5, points - 1))
        case .standard: points
        case .large: points + 2
        }
    }

    package func spacing(_ points: CGFloat) -> CGFloat {
        switch self {
        case .compact: points * 0.75
        case .standard: points
        case .large: points * 1.25
        }
    }
}

/// Local to the native app. Profile.address is already canonicalized by Origin or PrivateLAN.
@MainActor @Observable
package final class AppearancePreferences {
    @ObservationIgnored private var defaults: UserDefaults?
    @ObservationIgnored private var storeKey = ""
    package var accent: V2Accent = .agentic { didSet { save() } }
    package var avatar: OracleAvatar = .pixel { didSet { save() } }
    package var density: TextDensity = .standard { didSet { save() } }

    package init() {}

    package func activate(profile: UUID, address: URL?, defaults: UserDefaults?) {
        let digest = SHA256.hash(data: Data((address?.absoluteString ?? "offline").utf8))
        let key = "appearance.v1.\(profile)." + digest.map { String(format: "%02x", $0) }.joined()
        guard key != storeKey || self.defaults !== defaults else { return }
        // Loading a profile must not write partially restored values to either profile.
        self.defaults = nil
        storeKey = key
        let choices = defaults?.dictionary(forKey: key)
        accent = V2Accent(rawValue: choices?["accent"] as? String ?? "") ?? .agentic
        avatar = OracleAvatar(rawValue: choices?["avatar"] as? String ?? "") ?? .pixel
        density = TextDensity(rawValue: choices?["density"] as? String ?? "") ?? .standard
        self.defaults = defaults
    }

    private func save() {
        defaults?.set(["accent": accent.rawValue, "avatar": avatar.rawValue, "density": density.rawValue],
                      forKey: storeKey)
    }

    package static func forget(profile: UUID, defaults: UserDefaults?) {
        guard let defaults else { return }
        for key in defaults.dictionaryRepresentation().keys where key.hasPrefix("appearance.v1.\(profile).") {
            defaults.removeObject(forKey: key)
        }
    }
}
