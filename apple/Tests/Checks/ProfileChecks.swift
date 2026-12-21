import Foundation
import AgenticKit

func profileChecks(suite: String, stage: String) throws {
    guard suite.hasPrefix("local.profile-checks."), UUID(uuidString: String(suite.dropFirst(21))) != nil,
          let defaults = UserDefaults(suiteName: suite) else { throw Failure(description: "Not a disposable suite") }
    switch stage {
    case "seed":
        defaults.set("Graphite", forKey: "appearance")
        defaults.set(false, forKey: "showMenu")
        defaults.set(false, forKey: "badge")
        defaults.set(true, forKey: "alerts")
        var profiles = try Profiles.load(from: defaults)
        let work = profiles.active
        try check(work.name == "Work" && work.appearance == .graphite && work.alerts && !work.badge && !work.showMenu,
                  "legacy values missing")
        let personal = profiles.items[1]
        try check(personal.appearance == .system && personal.showMenu && personal.badge && !personal.alerts, "legacy bleed")
        try profiles.pick(personal.id)
        var edited = personal
        edited.name = "  Home  "
        edited.origin = try Origin("https://Home.example:443/")
        edited.mode = .web
        edited.appearance = .light
        try profiles.update(edited)
        try profiles.save(to: defaults)
        defaults.set("Light", forKey: "appearance")
        try check(defaults.synchronize(), "flush preferences for process restart")
    case "restore":
        var profiles = try Profiles.load(from: defaults)
        let home = profiles.active
        try check(home.name == "Home" && home.mode == .web && home.origin?.url.absoluteString == "https://home.example" &&
                  home.appearance == .light && home.badge && home.showMenu && !home.alerts, "lost settings or selection")
        try check(profiles.items[0].appearance == .graphite && profiles.items[0].origin == nil, "migration ran again")
        for name in ["   ", "wORK", "x\ny", String(repeating: "x", count: 51)] {
            do {
                try profiles.add(name)
                throw Failure(description: "accepted ambiguous profile name")
            } catch is ProfileError {}
        }
        try profiles.add("Field")
        try check(profiles.active.origin == nil && profiles.active.id != home.id, "new profile inherited origin")
        try profiles.removeActive()
        try profiles.pick(home.id)
        var cleared = home
        cleared.origin = nil
        try profiles.update(cleared)
        try profiles.save(to: defaults)
        try check(try Profiles.load(from: defaults).active.origin == nil, "could not forget address")
        try profiles.removeActive()
        do {
            try profiles.removeActive()
            throw Failure(description: "removed final profile")
        } catch is ProfileError {}
        let saved = try defaults.data(forKey: "profiles").unwrap()
        let object = try JSONSerialization.jsonObject(with: saved) as? [String: Any]
        let items = try (object?["items"] as? [[String: Any]]).unwrap()
        let allowed: Set<String> = ["id", "name", "origin", "mode", "appearance", "alerts", "badge", "showMenu"]
        try check(items.allSatisfy { Set($0.keys).isSubset(of: allowed) }, "unexpected persisted fields")
        for bad in [Data("unreadable".utf8), Data("{\"version\":99}".utf8),
                    Data(String(decoding: saved, as: UTF8.self).replacingOccurrences(of: "\"Home\"", with: "\"Work\"").utf8)] {
            defaults.set(bad, forKey: "profiles")
            do {
                _ = try Profiles.load(from: defaults)
                throw Failure(description: "corrupt data used")
            } catch is ProfileError {}
            try check(defaults.data(forKey: "profiles") == bad, "overwrote existing catalog")
        }
    case "cleanup":
        defaults.removePersistentDomain(forName: suite)
    default: throw Failure(description: "unknown test stage")
    }
}
