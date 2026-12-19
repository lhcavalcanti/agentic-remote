import AgenticKit
import Foundation

@MainActor func appearanceChecks() async throws {
    let suite = "local.apple.appearance.tests.\(UUID())"
    let defaults = try UserDefaults(suiteName: suite).unwrap()
    defer { defaults.removePersistentDomain(forName: suite) }
    let profile = UUID(), other = UUID()
    let hub = try Origin("https://Forge.example:443/").url
    let second = try Origin("https://forge.example:8443").url
    let style = AppearancePreferences()
    style.activate(profile: profile, address: hub, defaults: defaults)
    style.accent = .violet
    style.avatar = .orbit
    style.density = .large
    let saved = try defaults.persistentDomain(forName: suite).unwrap()
    let key = try saved.keys.first.unwrap()
    try check(saved.count == 1 && !key.contains("forge") && saved["profiles"] == nil,
              "appearance wrote a profile or exposed the hub address")

    let restored = AppearancePreferences()
    restored.activate(profile: profile, address: try Origin("https://forge.example").url, defaults: defaults)
    try check(restored.accent == .violet && restored.avatar == .orbit && restored.density.size(14) > 14,
              "a canonical hub alias lost the saved appearance")
    restored.activate(profile: other, address: hub, defaults: defaults)
    try check(restored.accent == .agentic && restored.avatar == .pixel && restored.density.size(14) == 14,
              "appearance leaked between profiles on one hub")
    restored.accent = .teal
    restored.activate(profile: profile, address: second, defaults: defaults)
    try check(restored.accent == .agentic && restored.density == .standard, "appearance leaked across ports")
    restored.density = .compact
    try check(restored.density.size(11.5) >= 11.5 && restored.density.spacing(16) < 16,
              "compact text sacrificed captions or failed to tighten message gaps")

    defaults.set(["accent": "unknown", "avatar": "orbit", "density": "large"], forKey: key)
    restored.activate(profile: profile, address: hub, defaults: defaults)
    try check(restored.accent == .agentic && restored.avatar == .orbit && restored.density == .large,
              "unknown accent discarded other valid preferences")
    restored.activate(profile: profile, address: hub, defaults: nil)
    try check(restored.avatar == .pixel && restored.density == .standard, "preview read persisted choices")
    restored.accent = .ocean
    try check(defaults.dictionary(forKey: key)?["accent"] as? String == "unknown", "preview persisted an edit")

    AppearancePreferences.forget(profile: profile, defaults: defaults)
    restored.activate(profile: profile, address: second, defaults: defaults)
    try check(restored.density == .standard && defaults.object(forKey: key) == nil,
              "forget did not clear every hub for a profile")
    restored.activate(profile: other, address: hub, defaults: defaults)
    try check(restored.accent == .teal, "forget removed another profile's preferences")
    try await checkAccentSync()
}

@MainActor private func checkAccentSync() async throws {
    let channel = try AccentChannel()
    let space = Workspace(sample: false)
    space.inspector = .none
    space.beginConnection(client: Hub(signedIn: channel))
    defer { space.disconnect() }
    await space.refresh()
    let initial = try space.accentSettings.unwrap()
    try check(initial.values.syncedAccent == .agentic, "unset shared accent did not use the web default")
    let saved = await space.changeSetting(.accent(.ocean), base: initial, epoch: space.epoch)
    let body = try JSONSerialization.jsonObject(with: channel.patches.first.unwrap()) as? NSDictionary
    let expected: NSDictionary = ["changes": ["accent": ["value": "ocean", "baseRevision": 1]]]
    try check(saved && body == expected && space.accentSettings?.values.syncedAccent == .ocean,
              "accent patch included unrelated fields or failed to adopt the hub reply")
    let stale = await space.changeSetting(.accent(.rose), base: initial, epoch: space.epoch)
    try check(!stale && channel.patches.count == 1, "an old appearance card overwrote newer hub settings")
    let latest = try space.accentSettings.unwrap()
    channel.omitAccent = true
    let missing = await space.changeSetting(.accent(.agentic), base: latest, epoch: space.epoch)
    try check(!missing && space.actionUncertain, "a missing accent was accepted as a confirmed write")
    channel.snapshot = #"{"profileId":"test","revision":4,"values":{"accent":"future","appearance":"light"}}"#
    await space.refresh()
    try check(space.accentSettings == nil && space.data.settings?.values.appearance == "light",
              "an unknown accent disabled unrelated preferences or allowed a shared overwrite")
}

@MainActor private final class AccentChannel: SignedChannel {
    let origin: Origin
    var snapshot = #"{"profileId":"test","revision":1,"values":{}}"#
    var patches: [Data] = []
    var omitAccent = false

    init() throws { origin = try Origin("https://accent.invalid") }
    func close() {}

    func perform(_ call: HubCall) async throws -> (Data, HTTPURLResponse) {
        let url = try call.request.url.unwrap()
        let payload: String
        switch (call.request.httpMethod, url.path) {
        case ("GET", "/api/computers"): payload = #"{"computers":[]}"#
        case ("GET", "/api/sessions"): payload = #"{"sessions":[]}"#
        case ("GET", "/api/session-order"): payload = #"{"sessionOrder":{"revision":1,"order":{}}}"#
        case ("GET", "/api/settings"): payload = #"{"settings":\#(snapshot)}"#
        case ("PATCH", "/api/settings"):
            patches.append(try call.request.httpBody.unwrap())
            snapshot = omitAccent ? #"{"profileId":"test","revision":3,"values":{}}"#
                : #"{"profileId":"test","revision":2,"values":{"accent":"ocean"}}"#
            payload = #"{"settings":\#(snapshot),"conflicts":[]}"#
        default: throw HubError.response(404)
        }
        let reply = try HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil,
                                        headerFields: ["Content-Type": "application/json"]).unwrap()
        return (Data(payload.utf8), reply)
    }
}
