import Foundation
import AgenticKit
import HubWeb

@MainActor private final class HeldDetail: SignedChannel {
    let origin: Origin
    private let session = URLSession(configuration: .ephemeral)
    var response: CheckedContinuation<Void, Never>?

    init(_ origin: Origin) { self.origin = origin }
    func close() { session.invalidateAndCancel() }

    func perform(_ call: HubCall) async throws -> (Data, HTTPURLResponse) {
        guard let url = call.request.url, url.host == "127.0.0.1", call.request.httpMethod == "GET"
        else { throw HubError.invalidOrigin }
        let (data, reply) = try await session.data(for: call.request)
        if url.path.hasSuffix("/sessions/s-1") {
            await withCheckedContinuation { response = $0 }
        }
        guard let http = reply as? HTTPURLResponse else { throw HubError.malformed }
        return (data, http)
    }
}

@MainActor func suspendedProfileRead(_ endpoint: Origin) async throws {
    let space = Workspace(sample: false)
    let old = HeldDetail(endpoint)
    space.inspector = .none
    space.beginConnection(client: Hub(signedIn: old))
    let refresh = Task { await space.refresh() }
    defer { old.response?.resume(); space.disconnect() }
    for _ in 0..<500 where old.response == nil { try await Task.sleep(for: .milliseconds(10)) }
    guard let response = old.response else { throw Failure(description: "initial read did not suspend") }
    await space.connect(endpoint)
    guard let key = space.selection?.key else { throw Failure(description: "no selection after profile switch") }
    await space.open(key)
    await space.refresh(automatic: true)
    try check(space.data.unread.contains(key.orderID), "missing unread mark from another device")
    space.readerVisible = true
    old.response = nil
    response.resume()
    await refresh.value
    try check(space.data.unread.contains(key.orderID), "previous profile cleared the new hub’s unread mark")
}

@MainActor
func privateNetworkChecks() throws {
    let offered = try ProfileOffer.parse(["--offer-hub=Field,https://field.example.com",
                                         "--offer-hub=Studio,http://192.168.42.7:4317"])
    try check(offered.count == 2, "launch-safe flags not parsed")
    let session = ProfileSession(defaults: nil)
    let originals = session.items
    try check(session.space.isSample && session.items.count == 2, "offer mutated profiles")
    try session.apply(.install(offered), from: session.ticket)
    try check(session.items.prefix(2).elementsEqual(originals) && session.active.name == "Field" &&
              session.active.mode == .signedIn && session.items.last?.lan != nil &&
              session.items.last?.mode == .native && session.space.address == nil && session.web == nil,
              "offer overwrote profiles or automatically connected")
    do {
        let duplicate = try ProfileOffer.parse(["--offer-hub=Third,https://hub.example.com",
                                                "--offer-hub=work,https://other.example.com"])
        try session.apply(.install(duplicate), from: session.ticket)
        throw Failure(description: "conflicting names accepted")
    } catch ProfileError.duplicate {}
    try check(session.items.count == 4, "partial profile addition")
    for address in ["https://user:pw@invalid.example", "https://bad.example/test", "http://public.example:4317"] {
        try check((try? ProfileOffer.parse(["--offer-hub=New,\(address)"])) == nil, "unsafe profile prefill")
    }
    for bad in ["192.168.2.9", "172.15.1.1:80", "172.32.0.1:90", "10.0.0.09:30", "010.1.2.3:80",
                "10.0.1:443", "10.2.3.4:0", "10.1.2.3:65536", "10.2.3.4:22/secret", "x@10.1.2.3:22",
                "10.2.3.4:123?q", "10.2.3.4:22#", "10.2.3.4.example:2", "10.1.2.3:80@site",
                "127.0.0.1:4321", "169.254.1.1:80", "192.169.1.1:80", "10.2.3.4:080"] {
        try check((try? PrivateLAN("http://" + bad)) == nil, "non-canonical or public IPv4")
    }
    for address in ["http://10.1.2.3:4317", "http://172.16.10.1:42", "http://172.31.1.2:81", "http://192.168.0.2:8000"] {
        let lan = try PrivateLAN(address)
        try check((try? Origin(address)) == nil, "general origin allowed private HTTP")
        try check(try JSONDecoder().decode(PrivateLAN.self, from: JSONEncoder().encode(lan)) == lan, "private address restart")
        let model = ProfileSession(defaults: nil)
        var item = model.active
        item.lan = lan
        try model.apply(.save(item), from: model.ticket)
        try check(model.space.address == nil && model.space.webURL == nil, "implicit LAN access")
        var questions = 0
        for _ in 0..<2 {
            let opened = try model.apply(.connect, from: model.ticket, approveLAN: { name, asked in
                questions += 1
                return name != item.name || asked != lan
            })
            try check(!opened && model.space.address == nil, "LAN started without exact grant")
        }
        try check(questions == 2, "LAN consent was reused")
        // End trust synchronously, before yielding to the first scheduled read.
        try model.apply(.connect, from: model.ticket, approveLAN: { _, asked in asked == lan })
        try check(model.space.address == lan.url && model.space.webURL == nil, "LAN delegated to browser")
        let privateSpace = model.space
        try model.apply(.pick(model.items[1].id), from: model.ticket)
        try check(privateSpace.address == lan.url && model.space.address == nil, "LAN grant moved or ended on switch")
        model.endLANTrust()
        try model.apply(.pick(item.id), from: model.ticket)
        try check(model.space.address == nil && !model.space.ready && model.space.error != nil,
                  "private connection survived sleep or network change")
        let reopened = try model.apply(.connect, from: model.ticket)
        try check(!reopened && model.space.address == nil, "reconnected to LAN without consent")
        do {
            try model.apply(.openWeb, from: model.ticket)
            throw Failure(description: "LAN web handoff")
        } catch ProfileError.privateOnly {}
        item.mode = .web
        do {
            try model.apply(.save(item), from: model.ticket)
            throw Failure(description: "LAN web profile")
        } catch ProfileError.privateOnly {}
    }
    do {
        _ = try ProfileOffer.parse(["--offer-hub=Test,https://dev.example.com",
                                    "--offer-hub=test,https://other.example.com"])
        throw Failure(description: "ambiguous duplicate offer")
    } catch ProfileError.duplicate {}
}

@MainActor
func profileSwitches(_ endpoint: Origin, _ scenario: String) async throws {
    let suite = "local.profile-switch.\(UUID().uuidString)"
    let defaults = try UserDefaults(suiteName: suite).unwrap()
    defer { defaults.removePersistentDomain(forName: suite) }
    let session = ProfileSession(defaults: defaults)
    let space = session.space
    var work = session.active
    let home = session.items[1]
    work.origin = endpoint
    try session.apply(.save(work), from: session.ticket)
    try check(space.origin == nil, "saving must not connect")
    let reload = ProfileSession(defaults: defaults)
    try check(!reload.space.isSample && reload.active == work && reload.space.origin == nil && reload.web == nil,
              "launch connected automatically")
    try session.apply(.connect, from: session.ticket)
    let ticket = session.ticket
    for _ in 0..<120 {
        if space.selection != nil && (scenario == "profileSlow" || !space.refreshing) { break }
        try await Task.sleep(for: .milliseconds(10))
    }
    let old = try space.selection.unwrap()
    if ["profileReadLater", "profileBlockedLater", "profilePanel"].contains(scenario) {
        let key = Key(computer: "forge", session: "s-2")
        space.readerVisible = true
        let blocked = scenario == "profileBlockedLater"
        if blocked {
            let _: Void? = await space.action(nil) { _ in throw HubError.uncertain }
            try check(space.actionUncertain, "missing unresolved action")
        }
        let opening = Task { await space.open(key) }
        if scenario != "profilePanel" {
            for _ in 0..<100 where space.selection?.key != key { try await Task.sleep(for: .milliseconds(5)) }
            let target = try space.selection.unwrap()
            try check(target.key == key && space.detail == nil, "transcript finished before Read Later")
            try check(await space.markUnread(target) != blocked, "incorrect Read Later admission")
            await opening.value
            if blocked {
                try check(space.selection == target && space.detail?.key == key && space.actionUncertain,
                          "blocked Read Later discarded the open or the delivery warning")
            } else {
                try check(space.selection == nil && space.data.unread.contains(key.orderID), "opening undid Read Later")
            }
        } else {
            await opening.value
            try check(space.detail?.key == key && space.knowledge != nil && space.background != nil &&
                      space.actionError == nil, "inspector did not load independently of the read receipt")
        }
        return
    }
    if scenario == "profilePolling" {
        let key = Key(computer: "forge", session: "s-2")
        space.readerVisible = true
        let opening = Task { await space.open(key) }
        for _ in 0..<100 where space.selection?.key != key { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.selection?.key == key && space.detail == nil, "initial transcript did not suspend")
        await space.refresh(automatic: true)
        await opening.value
        try check(space.detail?.messages.last?.content == "newest" && space.actionError == nil,
                  "superseded open replaced the transcript accepted from polling")
        return
    }
    if scenario == "profileAutoOpen" || scenario == "profileRepeatOpen" {
        let key = try old.key.unwrap()
        space.readerVisible = true
        let automatic = scenario == "profileAutoOpen"
        if automatic { await space.open(key) }
        let first = Task {
            if automatic { await space.refresh(automatic: true) }
            else { await space.open(key) }
        }
        for _ in 0..<100 where !space.recordingRead { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.recordingRead, "reading position update did not suspend")
        await space.open(key)
        await first.value
        try check(!space.recordingRead && !space.data.unread.contains(key.orderID) && space.actionError == nil,
                  "reopen interrupted the previous read")
        return
    }
    if scenario == "profileReopen" {
        let key = try old.key.unwrap()
        space.readerVisible = true
        let first = Task { await space.open(key) }
        for _ in 0..<100 where !space.recordingRead { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.recordingRead, "first read did not suspend")
        try session.apply(.pick(home.id), from: ticket)
        try session.apply(.pick(work.id), from: session.ticket)
        space.readerVisible = true
        space.chatCovered = false
        await space.open(key)
        await first.value
        try check(!space.recordingRead && !space.data.unread.contains(key.orderID) && space.actionError == nil,
                  "stale unread write blocked a fresh open")
        return
    }
    if scenario == "profileReading" {
        guard let key = space.data.sessions.first(where: { $0.id == "s-2" })?.key else {
            throw Failure(description: "missing second session")
        }
        space.readerVisible = true
        let opening = Task { await space.open(key) }
        for _ in 0..<100 where space.selection?.key != key { try await Task.sleep(for: .milliseconds(5)) }
        try check(space.selection?.key == key && space.detail == nil, "detail did not suspend")
        try session.apply(.pick(home.id), from: ticket)
        try session.apply(.pick(work.id), from: session.ticket)
        await opening.value
        try check(space.detail?.key == key && space.data.unread.contains(key.orderID) && space.actionError == nil,
                  "a stale opening marked the session read on return")
        return
    }
    space.edit("Hello", for: old)
    if scenario == "profileWarning" {
        await space.submit(old)
        space.edit("", for: old)
        try check(space.blocked(old) && !space.hasDrafts, "missing uncertain outcome")
        try session.apply(.pick(home.id), from: ticket)
        try check(session.active == home && !session.space.hasUnresolvedWork, "delivery warning crossed profiles")
        try session.apply(.pick(work.id), from: session.ticket)
        try check(session.space === space && space.blocked(old), "unconfirmed delivery state was discarded")
        try check(try !session.apply(.disconnect, from: session.ticket), "disconnect discarded warning")
        return
    }
    if scenario == "profileBusy" {
        let send = Task { await space.submit(old) }
        try await Task.sleep(for: .milliseconds(50))
        for action in [ProfileSession.Action.disconnect, .remove, .sample] {
            do {
                try session.apply(action, from: ticket) { _ in true }
                throw Failure(description: "switched during mutation")
            } catch ProfileError.busy {}
        }
        try session.apply(.pick(home.id), from: ticket)
        await send.value
        try check(session.active == home && !session.space.ready && space.ready && space.draft(old).isEmpty,
                  "switch interrupted send or applied result to another profile")
        return
    }
    space.edit("Do not store this draft", for: space.oracleTarget)
    space.readerVisible = true
    space.oracleVisible = true
    try check(try session.apply(.pick(home.id), from: ticket), "switch asked to discard retained work")
    let other = session.space
    try check(other !== space && other.origin == nil && other.detail == nil && !other.hasDrafts && other.oracle == nil &&
              other.data.sessions.isEmpty && other.handoffOrigin == nil && session.active == home, "switch residue")
    try check(!space.readerVisible && !space.oracleVisible && space.selection == old && space.origin == endpoint,
              "hidden workspace disconnected or still visible")
    try check(try Profiles.load(from: defaults).active == home, "selection not saved")
    let persisted = try defaults.data(forKey: "profiles").unwrap()
    let text = String(decoding: persisted, as: UTF8.self)
    try check(!text.contains("Do not store") && !text.contains("Hello") && !text.contains("Index the trails"),
              "draft or transcript persisted")
    if scenario == "profileSlow" {
        try check(space.refreshing && space.detail == nil, "detail completed before the switch")
        let signals = URLSession(configuration: .ephemeral)
        defer { signals.invalidateAndCancel() }
        let (_, reply) = try await signals.data(from: endpoint.url.appending(path: "fixture/release-detail"))
        try check((reply as? HTTPURLResponse)?.statusCode == 200, "parked detail did not start")
        let deadline = ContinuousClock.now + .seconds(5)
        while space.refreshing && .now < deadline { try await Task.sleep(for: .milliseconds(10)) }
        try check(!space.refreshing && space.ready && space.selection == old && space.detail?.id == "s-1" &&
                  space.detail?.messages.last?.content == "s-1", "parked profile lost the late detail")
        try check(session.active == home && session.space === other && other.detail == nil &&
                  other.selection == nil && other.data.sessions.isEmpty && !other.ready, "late read crossed profiles")
        return
    }
    var personal = home
    personal.origin = endpoint
    try session.apply(.save(personal, connect: true), from: session.ticket)
    for _ in 0..<120 {
        if other.detail != nil { break }
        try await Task.sleep(for: .milliseconds(10))
    }
    let next = try other.selection.unwrap()
    try check(next.key == old.key && next != old && other.draft(next).isEmpty, "equal IDs carried draft")
    other.edit("Stale edit", for: old)
    await other.submit(old)
    try check(other.draft(next).isEmpty, "stale target edit")
    other.edit("Personal", for: next)
    try session.apply(.pick(work.id), from: session.ticket)
    do {
        try session.apply(.connect, from: ticket)
        throw Failure(description: "accepted stale command after round trip")
    } catch ProfileError.stale {}
    try check(session.space === space && space.ready && space.selection == old && space.draft(old) == "Hello" &&
              space.draft(space.oracleTarget) == "Do not store this draft", "lost connection or draft on return")
    let granted = try await session.enableAlerts {
        try session.apply(.pick(home.id), from: session.ticket)
        try session.apply(.pick(work.id), from: session.ticket)
        return true
    }
    try check(!granted && session.items.allSatisfy { !$0.alerts }, "late notification grant applied")
    let stored = try await session.enableAlerts { true }
    try check(stored && session.active.alerts && !session.items[1].alerts, "notification selection not scoped")
    try session.apply(.sample, from: session.ticket) { _ in true }
    let cancelEdit = try session.apply(.pick(home.id), from: session.ticket, discardingEdits: true) { _ in false }
    try check(!cancelEdit && space.isSample && session.active.id == work.id, "lost settings edits")
    let removed = try session.apply(.remove, from: session.ticket) { _ in false }
    try check(!removed && session.items.count == 2, "unconfirmed deletion")
    let owner = session.ticket
    var changed = session.active
    changed.badge = false
    do {
        try session.apply(.remove, from: owner) { _ in
            guard (try? session.apply(.save(changed), from: owner)) == true else { return false }
            return true
        }
        throw Failure(description: "modal confirmation overwrote intervening preference")
    } catch ProfileError.stale {}
    try check(session.active == changed && session.items.count == 2, "stale confirmation changed settings")
    try session.apply(.remove, from: session.ticket) { _ in true }
    try check(session.space === other && other.ready && other.draft(next) == "Personal" && !space.isSample,
              "removal reset the surviving profile or retained the removed one")
    personal.mode = .signedIn
    try check(try !session.apply(.save(personal), from: session.ticket), "mode change skipped confirmation")
    try session.apply(.save(personal), from: session.ticket) { _ in true }
    try check(!other.ready && other.address == nil && other.selection == nil, "mode change kept old connection")
}
