@testable import AgenticKit
import Foundation
@testable import PhoneUI
import Synchronization

private final class DeliveryStatusFixture: URLProtocol, @unchecked Sendable {
    struct State {
        var requests = 0
        var readStatus = 200
        var writeStatus = 502
        var question = false
        var receipts = [String: String]()
        var deliveries = [String: String]()
        var writes = [String]()
        var holdWrite = false
        var holdCategories = false
        var settingsFailure: Int?
        var categoryConflict = false
        var categoryPosts = 0
        var categoryRevision = 1
        var lane = ["forge:one", "forge:two"]
        var orderRevision = 1
        var release: (@Sendable () -> Void)?
    }
    static let state = Mutex(State())
    static let address = "https://delivery-4317.usw2.devtunnels.ms"

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}

    private var body: Data {
        if let data = request.httpBody { return data }
        guard let stream = request.httpBodyStream else { return Data() }
        stream.open()
        defer { stream.close() }
        var buffer = [UInt8](repeating: 0, count: 8192)
        let count = stream.read(&buffer, maxLength: buffer.count)
        precondition(count > 0 && count < buffer.count)
        return Data(buffer.prefix(count))
    }

    override func startLoading() {
        Self.state.withLock { $0.requests += 1 }
        let url = request.url!
        precondition(url.absoluteString.hasPrefix(Self.address + "/api/"))
        precondition(request.value(forHTTPHeaderField: "Origin") == Self.address)
        precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
        precondition(request.value(forHTTPHeaderField: "Cookie") == nil)
        let value = Self.state.withLock { $0 }
        if url.path == "/api/session-order" || url.path == "/api/session-order/forge" {
            if request.httpMethod == "PATCH" {
                let change = try! JSONDecoder().decode([String: [String]].self, from: body)
                Self.state.withLock {
                    precondition(change["expected"] == $0.lane)
                    $0.lane = change["order"]!
                    $0.orderRevision += 1
                }
            }
            let saved = Self.state.withLock { $0 }
            let order = String(decoding: try! JSONEncoder().encode(saved.lane), as: UTF8.self)
            return reply(#"{"supportsGuardedReorder":true,"sessionOrder":{"revision":\#(saved.orderRevision),"order":{"forge":\#(order)}}}"#)
        }
        if url.path == "/api/session-categories" {
            if request.httpMethod == "POST" {
                Self.state.withLock { $0.categoryPosts += 1 }
                if value.categoryConflict { return reply("{}", status: 409) }
            }
            let revision = Self.state.withLock { state in
                if request.httpMethod == "POST" { state.categoryRevision += 1 }
                return state.categoryRevision
            }
            let json = #"{"sessionCategories":{"revision":\#(revision),"categories":[{"id":"field","name":"Field","collapsed":false,"sessions":[]}]}}"#
            if request.httpMethod == "GET" && value.holdCategories {
                Self.state.withLock { $0.release = { self.reply(json) } }
            } else { reply(json) }
            return
        }
        if request.httpMethod != "GET" {
            let fields = try! JSONSerialization.jsonObject(with: body) as! [String: Any]
            Self.state.withLock {
                $0.writes.append(url.path)
                if let id = fields["deliveryId"] as? String {
                    $0.deliveries[url.path] = id
                }
            }
            if value.holdWrite {
                Self.state.withLock {
                    $0.release = { self.reply("{}", status: value.writeStatus) }
                }
            } else { reply("{}", status: value.writeStatus) }
            return
        }
        func row(_ id: String) -> String {
            let prompt = value.question
                ? #","pendingUserInput":{"requestId":"q","question":"Which route?","allowFreeform":true,"choices":["North","South"]}"#
                : ""
            let receipt = value.receipts[id].map {
                #","promptReceipts":[{"deliveryId":"\#($0)","sessionId":"\#(id)","state":"accepted"}]"#
            } ?? ""
            return #"{"id":"\#(id)","title":"Trail \#(id)","cwd":"/fixture","computerId":"forge","computerName":"Forge","provider":"copilot","executionMode":"tmux","status":"\#(value.question ? "waiting" : "idle")","updatedAt":"2026-12-17T18:31:00Z","messages":[]\#(prompt)\#(receipt)}"#
        }
        switch url.path {
        case "/api/computers":
            reply(#"{"supportsPairedSessionWrites":true,"computers":[{"id":"forge","name":"Forge","isLocal":false,"online":true,"version":"1.15.1","lifecycleGeneration":"g","providers":[{"id":"copilot","available":true,"supportsLaunchIdentity":true}]}]}"#,
                  status: value.readStatus == 401 ? 401 : 200)
        case "/api/sessions":
            reply(#"{"sessions":[\#(row("one")),\#(row("two"))],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#,
                  status: value.readStatus)
        case "/api/settings":
            if let status = value.settingsFailure { reply("{}", status: status) }
            else { reply(#"{"settings":{"profileId":"fixture","revision":1,"values":{}}}"#) }
        case "/api/last-opened-session": reply(#"{"lastOpened":null}"#)
        case "/api/computers/forge/sessions/one": reply(#"{"session":\#(row("one"))}"#)
        case "/api/computers/forge/sessions/two": reply(#"{"session":\#(row("two"))}"#)
        default: preconditionFailure("Unexpected synthetic delivery endpoint: \(url.path)")
        }
    }

    private func reply(_ body: String, status: Int = 200) {
        let response = HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil,
                                       headerFields: ["Content-Type": "application/json"])!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(body.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
}

@MainActor func deliveryStatusChecks() async throws {
    let suite = "local.synthetic.delivery-status." + UUID().uuidString
    let store = UserDefaults(suiteName: suite)!
    defer { store.removePersistentDomain(forName: suite) }
    let phone = PhoneModel(store: store)
    let space = phone.space
    let origin = try Origin(DeliveryStatusFixture.address)
    let grant = try TunnelGrant(origin.tunnel!, data: Data("synthetic.fixture.only".utf8))
    let one = Key(computer: "forge", session: "one")
    let two = Key(computer: "forge", session: "two")
    var failures = [String]()
    func expect(_ condition: Bool, _ message: String) {
        if !condition { failures.append(message) }
    }
    func connect(archive: DraftArchive? = nil) async {
        space.inspector = .none
        space.beginConnection(client: Hub(grant: grant, policy: .phone, transport: DeliveryStatusFixture.self),
                              archive: archive)
        await space.refresh()
        precondition(space.ready, "Synthetic signed roster did not load")
    }
    func reset(question: Bool = false) async {
        space.disconnect()
        DeliveryStatusFixture.state.withLock { $0 = .init(question: question) }
        await connect()
        space.select(one)
        await space.loadSelection()
    }
    func send(_ key: Key) async -> Target {
        space.select(key)
        await space.loadSelection()
        let target = space.selection!
        space.edit("Synthetic delivery", for: target)
        await space.submit(target)
        precondition(space.blocked(target), "Synthetic POST did not become unconfirmed")
        return target
    }
    func outage(_ status: Int = 503) async {
        DeliveryStatusFixture.state.withLock { $0.readStatus = status }
        await space.refresh(automatic: true)
        precondition(!space.ready && space.error != nil)
    }
    func resume() async {
        DeliveryStatusFixture.state.withLock { $0.readStatus = 200 }
        await connect()
    }

    await reset()
    DeliveryStatusFixture.state.withLock { $0.holdCategories = true }
    let poll = Task { await space.refresh(automatic: true) }
    for _ in 0..<300 where DeliveryStatusFixture.state.withLock({ $0.release == nil }) {
        try await Task.sleep(for: .milliseconds(10))
    }
    let finishPoll = DeliveryStatusFixture.state.withLock { state in
        defer { state.holdCategories = false; state.release = nil }
        return state.release
    }
    precondition(finishPoll != nil)
    let lane = [one.orderID, two.orderID]
    let reversed = Array(lane.reversed())
    let firstMove = await space.organize(.lane("forge", expected: lane, order: reversed), epoch: space.epoch, revision: 1)
    let firstSave = await space.organize(.create("First"), epoch: space.epoch, revision: 1)
    finishPoll?()
    await poll.value
    let secondSave = await space.organize(.create("Second"), epoch: space.epoch, revision: 2)
    expect(firstSave && secondSave && space.data.categoryRevision == 3,
           "An overlapping poll rolled back the verified category revision")
    let secondMove = await space.organize(.lane("forge", expected: reversed, order: lane), epoch: space.epoch, revision: 3)
    expect(firstMove && secondMove && space.data.order.order["forge"] == lane,
           "An overlapping poll rolled back the verified lane order")

    DeliveryStatusFixture.state.withLock { $0.categoryConflict = true }
    let conflict = await space.organize(.create("Conflict"), epoch: space.epoch, revision: 3)
    DeliveryStatusFixture.state.withLock { $0.categoryConflict = false }
    let attempted = await space.organize(.create("Too soon"), epoch: space.epoch, revision: 3)
    expect(!conflict && !attempted && space.organizationError == Workspace.organizationConflictMessage &&
           DeliveryStatusFixture.state.withLock { $0.categoryPosts } == 3,
           "A second edit bypassed review after 409")
    DeliveryStatusFixture.state.withLock {
        $0.categoryRevision = 1
        $0.orderRevision = 1
        $0.lane = reversed
        $0.readStatus = 503
    }
    let failedReview = await space.reviewOrganization(epoch: space.epoch)
    expect(!failedReview && space.organizationError != nil, "A failed review unlocked the editor")
    DeliveryStatusFixture.state.withLock { $0.readStatus = 200; $0.holdCategories = true }
    let stalePoll = Task { await space.refresh(automatic: true) }
    for _ in 0..<300 where DeliveryStatusFixture.state.withLock({ $0.release == nil }) {
        try await Task.sleep(for: .milliseconds(10))
    }
    let review = Task { await space.reviewOrganization(epoch: space.epoch) }
    await Task.yield()
    let releaseReview = DeliveryStatusFixture.state.withLock { state in
        defer { state.holdCategories = false; state.release = nil }
        state.categoryRevision = 2
        return state.release
    }
    precondition(releaseReview != nil)
    releaseReview?()
    await stalePoll.value
    let reviewedBackup = await review.value
    expect(reviewedBackup && space.organizationError == nil && space.data.categoryRevision == 2 &&
           space.data.order.revision == 1 && space.data.order.order["forge"] == reversed,
           "Review failed to apply the restored hub's lower category and lane revisions")
    let afterReview = await space.organize(.create("After review"), epoch: space.epoch, revision: 2)
    expect(afterReview && space.data.categoryRevision == 3, "Review left organization stuck on 409")

    for status in [503, 404, 200] {
        DeliveryStatusFixture.state.withLock { $0 = .init(settingsFailure: status) }
        let client = Hub(grant: grant, policy: .phone, transport: DeliveryStatusFixture.self)
        let snapshot = try await client.snapshot()
        let before = DeliveryStatusFixture.state.withLock { $0.requests }
        let edits: [OrganizationEdit] = [.lane("forge", expected: lane, order: reversed),
                                         .move([one], category: "field", index: 0)]
        for edit in edits {
            do {
                _ = try await client.organize(edit, revision: snapshot.categoryRevision)
                expect(false, "Hub accepted a reorder without settings (\(status))")
            } catch HubError.response(409) {}
            catch { expect(false, "Unexpected unavailable-sort error: \(error)") }
        }
        expect(DeliveryStatusFixture.state.withLock { $0.requests } == before,
               "An indexed edit reached the hub with unavailable settings (\(status))")
        client.close()
    }

    await reset()
    let work = phone.profiles.active.id
    let personal = phone.profiles.items[1].id
    let selected = space.selection!
    let loaded = space.lastRefresh
    let visit = phone.visit
    let epoch = space.epoch
    let requests = DeliveryStatusFixture.state.withLock { $0.requests }
    let editing = phone.beginProfileRename(from: visit)
    expect(editing?.id == work && !phone.sessionsLoaded(first: true, inSettings: true),
           "A first roster load interrupted the profile editor")
    phone.pick(work, from: visit)
    expect(phone.visit == visit, "Picking the active profile restarted the visit")
    let original = store.data(forKey: "profiles")
    for input in ["  ", "one\ntwo", String(repeating: "a", count: 51), " pERsonal "] {
        do {
            try phone.renameProfile(input, id: work, from: visit)
            failures.append("Invalid profile name accepted")
        } catch ProfileError.invalidName, ProfileError.duplicate {}
        expect(store.data(forKey: "profiles") == original && phone.profiles.active.name == "Work",
               "Rejected name modified a profile")
    }
    phone.setAlerts(true)
    let longName = String(repeating: "A", count: 50)
    try phone.renameProfile(" \(longName) ", id: work, from: visit)
    expect(phone.space === space && phone.visit == visit && space.epoch == epoch && phone.profiles.active.alerts,
           "A label edit discarded the current runtime or a newer setting")
    phone.pick(personal, from: visit)
    let other = phone.space
    expect(other !== space && other.address == nil, "Personal reused Work's workspace")
    phone.pick(work)
    phone.pick(personal, from: visit)
    expect(phone.beginProfileRename(from: visit) == nil, "Stale action opened the editor")
    let saved = store.data(forKey: "profiles")
    do {
        try phone.renameProfile("Wrong visit", id: work, from: visit)
        failures.append("Stale rename accepted after returning")
    } catch ProfileError.stale {}
    do {
        try phone.renameProfile("Wrong profile", id: personal, from: phone.visit)
        failures.append("Rename accepted another profile's identity")
    } catch ProfileError.stale {}
    let reopened = PhoneModel(store: store)
    expect(saved == store.data(forKey: "profiles") && reopened.profiles.active.id == work &&
           reopened.profiles.active.name == longName && reopened.profiles.items.map(\.id) == [work, personal],
           "Relaunch lost the saved label, order or selection")
    expect(DeliveryStatusFixture.state.withLock { $0.requests } == requests,
           "Switching or editing a label issued a request")
    expect(phone.space === space && space.ready && space.lastRefresh == loaded && phone.path == [selected],
           "Work lost its live roster or selection on Work-Personal-Work")

    for accepted in [false, true] {
        await reset()
        let target = await send(one)
        await outage(401)
        expect(phone.deliveryWarning != nil && space.origin == nil, "Access pause hid unconfirmed send")
        await resume()
        space.resolveDelivery(target, accepted: accepted)
        expect(!space.blocked(target), "Explicit delivery resolution did not unblock")
        await outage()
        expect(phone.deliveryWarning == nil, "Resolved send (\(accepted)) contaminated later refresh outage")
        expect(space.origin == origin, "Ordinary outage was mistaken for access refusal")
        expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 1, "Resolution replayed a send")
    }

    await reset()
    let receiptTarget = await send(one)
    let delivery = DeliveryStatusFixture.state.withLock { $0.deliveries["/api/computers/forge/sessions/one/messages"]! }
    await outage(401)
    await resume()
    DeliveryStatusFixture.state.withLock { $0.receipts["one"] = delivery }
    await space.loadSelection()
    expect(!space.blocked(receiptTarget) && space.draft(receiptTarget).isEmpty, "Receipt did not reconcile delivery")
    await outage()
    expect(phone.deliveryWarning == nil, "Accepted receipt left a stale global delivery warning")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 1, "Receipt reconciliation replayed a send")

    await reset()
    let first = await send(one)
    let second = await send(two)
    await outage(401)
    await resume()
    space.select(one)
    space.resolveDelivery(first, accepted: true)
    await outage()
    expect(phone.deliveryWarning != nil && space.blocked(second), "Resolving one send hid another unresolved send")
    space.select(two)
    space.resolveDelivery(second, accepted: false)
    expect(phone.deliveryWarning == nil, "Resolving the final send did not retire delivery status")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 2, "Multiple-send resolution replayed a request")

    await reset(question: true)
    let actionTarget = space.selection!
    let prompt = space.detail!.phoneQuestion!
    DeliveryStatusFixture.state.withLock { $0.writeStatus = 401 }
    _ = await space.respond(.choices(["North"]), to: prompt, in: actionTarget)
    precondition(space.actionUncertain && space.origin == nil)
    await resume()
    let reviewed = await space.reviewOrganization(epoch: space.epoch)
    expect(reviewed && !space.organizationNeedsReview, "The organization review must actually succeed")
    expect(space.actionUncertain, "Reviewing organization acknowledged a pending answer")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 1, "Order review replayed an answer")
    await outage()
    expect(phone.deliveryWarning != nil, "Refresh outage hid unresolved action")
    space.acknowledgeAction()
    expect(phone.deliveryWarning == nil, "Acknowledged action contaminated refresh status")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 1, "Action status replayed a response")

    await reset()
    DeliveryStatusFixture.state.withLock { $0.writeStatus = 401 }
    _ = await space.create(space.choices[0], cwd: "/fixture", provider: "copilot", in: space.epoch)
    precondition(space.creationBlocked && space.origin == nil)
    await resume()
    let outstanding = await send(one)
    await outage()
    expect(phone.deliveryWarning != nil, "Refresh outage hid unresolved launch")
    space.acknowledgeCreation()
    expect(phone.deliveryWarning != nil && space.blocked(outstanding), "Acknowledging launch hid outstanding send")
    space.resolveDelivery(outstanding, accepted: true)
    expect(phone.deliveryWarning == nil, "Resolved launch/send combination contaminated refresh status")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 2, "Launch status replayed a request")

    await reset()
    let pending = space.selection!
    space.edit("Synthetic pending request", for: pending)
    DeliveryStatusFixture.state.withLock { $0.holdWrite = true }
    let sending = Task { await space.submit(pending) }
    for _ in 0..<300 {
        if DeliveryStatusFixture.state.withLock({ $0.release != nil }) { break }
        try await Task.sleep(for: .milliseconds(10))
    }
    precondition(space.sending(pending) && DeliveryStatusFixture.state.withLock { $0.release != nil })
    let inFlight = DeliveryStatusFixture.state.withLock { $0.requests }
    try phone.renameProfile("Studio", id: work, from: phone.visit)
    expect(space.sending(pending) && space.selection == pending && !phone.confirmingChange &&
           DeliveryStatusFixture.state.withLock { $0.requests } == inFlight,
           "A rename interrupted or repeated a pending delivery")
    phone.pick(personal)
    expect(phone.profiles.active.id == personal && phone.space === other && !phone.confirmingChange,
           "An in-flight delivery blocked switching profiles")
    if other !== space {
        other.inspector = .none
        other.beginConnection(client: Hub(grant: grant, policy: .phone, transport: DeliveryStatusFixture.self))
        await other.refresh()
        phone.show(one)
        await other.loadSelection()
        other.edit("Personal draft", for: other.selection!)
    }
    await outage()
    expect(space.hasOutstandingDelivery, "Refresh outage hid in-flight send")
    space.resolveDelivery(pending, accepted: true)
    expect(space.sending(pending), "Status change resolved a still-pending send")
    let release = DeliveryStatusFixture.state.withLock { let release = $0.release; $0.release = nil; return release! }
    release()
    await sending.value
    if other !== space {
        expect(phone.deliveryWarning == nil && other.ready && other.draft(other.selection!) == "Personal draft",
               "A late Work delivery reached Personal's identical session")
        phone.pick(work)
        expect(phone.space === space && phone.deliveryWarning != nil && !phone.confirmingChange,
               "Returning to Work lost its delivery warning")
    }
    expect(space.blocked(pending), "Unconfirmed completion lost the pending delivery")
    space.resolveDelivery(pending, accepted: true)
    expect(phone.deliveryWarning == nil, "Resolved pending send left stale delivery status")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.count } == 1, "Pending status replayed a send")

    let root = FileManager.default.temporaryDirectory.appending(path: "DeliveryStatus-" + UUID().uuidString)
    defer {
        do { try FileManager.default.removeItem(at: root) }
        catch { preconditionFailure("Could not remove synthetic delivery archive: \(error)") }
    }
    let archive = DraftArchive(profile: UUID(), origin: origin.url, root: root)
    await reset()
    space.disconnect()
    _ = try archive.load()
    try archive.save([.init(key: one, generation: "g", text: "Restored unconfirmed send",
                            delivery: UUID(), unconfirmed: true)])
    await connect(archive: archive)
    space.select(one)
    let restored = space.selection!
    expect(space.blocked(restored) && !space.canSend(restored), "Restore lost unconfirmed delivery guard")
    await outage()
    expect(phone.deliveryWarning != nil, "Restored unresolved send was hidden by a fresh historical flag")
    space.resolveDelivery(restored, accepted: false)
    expect(phone.deliveryWarning == nil, "Resolved restored draft left stale delivery status")
    expect(DeliveryStatusFixture.state.withLock { $0.writes.isEmpty }, "Restore/status replayed an archived send")

    await reset()
    await outage()
    expect(phone.deliveryWarning == nil && space.origin != nil, "Read-only outage falsely reported delivery uncertainty")
    await resume()
    phone.current.tunnel = PhoneTunnelRuntime(profile: phone.profiles.active.id)
    phone.current.tunnel?.cannotReadPairing()
    expect(phone.issue?.contains("pairing") == true, "A live tunnel warning was hidden")
    await outage(401)
    expect(phone.issue == nil && phone.tunnelNoticeTitle == "Sign-in expired",
           "An old tunnel warning obscured the refused connection's resume prompt")
    expect(phone.deliveryWarning == nil && space.origin == nil, "Read-only access refusal falsely reported delivery uncertainty")
    space.disconnect()
    if !failures.isEmpty {
        FileHandle.standardOutput.write(Data(failures.map { "FAIL delivery status: \($0)\n" }.joined().utf8))
        throw HubError.changed
    }
    print("PASS delivery status: resolved sends, receipts, multiple items, action, launch, pending, restore and ordinary outages; no replay")
}
