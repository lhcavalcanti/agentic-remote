import CryptoKit
import Foundation
import Observation

@MainActor @Observable
package final class OracleMode {
    @ObservationIgnored private var defaults: UserDefaults?
    @ObservationIgnored private var key = ""
    private var preferred = true
    private var askOnly = false
    package private(set) var revision = UUID()
    package var delegate: Bool { preferred && !askOnly }

    package init() {}

    package func activate(profile: UUID, address: URL?, defaults: UserDefaults?, restored: Bool) {
        let hash = SHA256.hash(data: Data((address?.absoluteString ?? "sample").utf8))
        key = "oracle.delegate.\(profile)." + Data(hash).base64EncodedString()
        self.defaults = defaults
        preferred = defaults?.object(forKey: key) as? Bool ?? true
        askOnly = restored
        revision = UUID()
    }

    package func choose(delegate: Bool) {
        preferred = delegate
        askOnly = false
        revision = UUID()
        defaults?.set(delegate, forKey: key)
    }

    package func requireAsk() { askOnly = true; revision = UUID() }
    package func finished() {
        if askOnly { askOnly = false; revision = UUID() }
    }

    package static func forget(profile: UUID, defaults: UserDefaults?) {
        guard let defaults else { return }
        for key in defaults.dictionaryRepresentation().keys where key.hasPrefix("oracle.delegate.\(profile).") {
            defaults.removeObject(forKey: key)
        }
    }
}
