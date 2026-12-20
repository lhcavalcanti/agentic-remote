import Foundation

extension Origin: Codable {
    package init(from decoder: Decoder) throws {
        try self.init(decoder.singleValueContainer().decode(String.self))
    }

    package func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(url.absoluteString)
    }
}

package enum ProfileError: LocalizedError {
    case invalidName, duplicate, last, stale, busy, missingOrigin, unavailable, privateOnly

    package var errorDescription: String? {
        switch self {
        case .invalidName: "Use a profile name between 1 and 50 characters, on one line."
        case .duplicate: "That profile name is already in use."
        case .last: "Keep at least one profile."
        case .stale: "The workspace changed. Check the current profile and try again."
        case .busy: "Wait for the current message or session creation to finish before changing workspaces."
        case .missingOrigin: "Save a trusted hub address for this profile first."
        case .unavailable: "Saved profiles could not be read. They were left unchanged. Profile editing is disabled."
        case .privateOnly: "Private HTTP supports direct Native only. Use HTTPS for sign-in or Hub Web."
        }
    }
}

package struct Profile: Codable, Identifiable, Equatable {
    package enum Mode: String, Codable, CaseIterable {
        case native = "Native", signedIn = "Native + Sign In", web = "Hub Web"

        package var connectTitle: String {
            switch self {
            case .native: "Connect Native"
            case .signedIn: "Sign In for Native"
            case .web: "Open Hub Web"
            }
        }
    }
    package enum Appearance: String, Codable, CaseIterable {
        case system = "System", graphite = "Graphite", light = "Light"
    }
    package let id: UUID
    package var name: String
    package var origin: Origin?
    package var lan: PrivateLAN?
    package var address: URL? { origin?.url ?? lan?.url }
    package var mode: Mode = .native
    package var tunnelProvider: TunnelProvider?
    package var appearance: Appearance = .system
    package var alerts = false
    package var badge = true
    package var showMenu = true

    package mutating func setAddress(_ text: String) throws {
        let address = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if address.isEmpty {
            origin = nil
            lan = nil
        } else if let local = try? PrivateLAN(address) {
            guard mode == .native else { throw ProfileError.privateOnly }
            lan = local
            origin = nil
        } else {
            origin = try Origin(address)
            lan = nil
        }
    }

    fileprivate init(_ name: String) {
        id = UUID()
        self.name = name
    }
}

/// Launch arguments may propose profiles, never activate a connection or overwrite a saved name.
package struct ProfileOffer: Identifiable {
    package let id = UUID()
    package let name: String
    package let url: URL
    package let mode: Profile.Mode

    package static func parse(_ arguments: [String]) throws -> [ProfileOffer] {
        var result = [ProfileOffer]()
        // AppKit treats positional arguments as documents and suppresses the launch window.
        let flag = "--offer-hub="
        for argument in arguments where argument.hasPrefix(flag) {
            let pair = argument.dropFirst(flag.count).split(separator: ",", maxSplits: 1, omittingEmptySubsequences: false)
            guard pair.count == 2, result.count < 5 else { throw ProfileError.invalidName }
            let name = pair[0].trimmingCharacters(in: .whitespacesAndNewlines)
            guard (1...50).contains(name.count), name.rangeOfCharacter(from: .controlCharacters.union(.newlines)) == nil
            else { throw ProfileError.invalidName }
            guard !result.contains(where: { $0.name.caseInsensitiveCompare(name) == .orderedSame })
            else { throw ProfileError.duplicate }
            let value = String(pair[1])
            if let address = try? PrivateLAN(value) {
                result.append(ProfileOffer(name: name, url: address.url, mode: .native))
            } else {
                let address = try Origin(value)
                guard address.url.scheme == "https" else { throw HubError.invalidOrigin }
                result.append(ProfileOffer(name: name, url: address.url, mode: .signedIn))
            }
        }
        return result
    }
}

/// Only configuration belongs in this record. Runtime state belongs to a connection.
package struct Profiles: Codable, Equatable {
    private let version: Int
    private var selected: UUID
    package private(set) var items: [Profile]
    package var active: Profile { items.first { $0.id == selected }! }

    package init() {
        let work = Profile("Work")
        version = 1
        selected = work.id
        items = [work, Profile("Personal")]
    }

    package static func load(from defaults: UserDefaults) throws -> Profiles {
        if defaults.object(forKey: "profiles") != nil {
            guard let bytes = defaults.data(forKey: "profiles"),
                  let saved = try? JSONDecoder().decode(Self.self, from: bytes),
                  saved.version == 1, saved.items.contains(where: { $0.id == saved.selected }),
                  Set(saved.items.map(\.id)).count == saved.items.count,
                  saved.items.allSatisfy({ (try? saved.normalized($0)) == $0 })
            else { throw ProfileError.unavailable }
            return saved
        }
        var initial = Profiles()
        var work = initial.active
        if let name = defaults.string(forKey: "appearance"), let value = Profile.Appearance(rawValue: name) {
            work.appearance = value
        }
        for (key, path) in [("showMenu", \Profile.showMenu), ("badge", \.badge), ("alerts", \.alerts)] {
            if defaults.object(forKey: key) != nil { work[keyPath: path] = defaults.bool(forKey: key) }
        }
        try initial.update(work)
        try initial.save(to: defaults)
        return initial
    }

    package func save(to defaults: UserDefaults) throws {
        defaults.set(try JSONEncoder().encode(self), forKey: "profiles")
    }

    private func normalized(_ input: Profile) throws -> Profile {
        var profile = input
        guard profile.lan == nil || (profile.origin == nil && profile.mode == .native)
        else { throw ProfileError.privateOnly }
        profile.name = profile.name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (1...50).contains(profile.name.count),
              profile.name.rangeOfCharacter(from: .controlCharacters.union(.newlines)) == nil
        else { throw ProfileError.invalidName }
        guard !items.contains(where: {
            $0.id != profile.id && $0.name.caseInsensitiveCompare(profile.name) == .orderedSame
        }) else { throw ProfileError.duplicate }
        return profile
    }

    package mutating func update(_ profile: Profile) throws {
        guard profile.id == selected, let index = items.firstIndex(where: { $0.id == selected })
        else { throw ProfileError.stale }
        items[index] = try normalized(profile)
    }

    package mutating func pick(_ id: UUID) throws {
        guard items.contains(where: { $0.id == id }) else { throw ProfileError.stale }
        selected = id
    }

    package mutating func add(_ name: String) throws {
        let profile = try normalized(Profile(name))
        items.append(profile)
        selected = profile.id
    }

    package mutating func removeActive() throws {
        guard items.count > 1 else { throw ProfileError.last }
        items.removeAll { $0.id == selected }
        selected = items[0].id
    }
}
