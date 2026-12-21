import AgenticKit
import Foundation
import PhoneUI
import Synchronization

private final class DeliveryStatusFixture: URLProtocol, @unchecked Sendable {
    struct State {
        var readStatus = 200
        var writeStatus = 502
        var question = false
        var receipts = [String: String]()
        var deliveries = [String: String]()
        var writes = [String]()
        var holdWrite = false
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
        let url = request.url!
        precondition(url.absoluteString.hasPrefix(Self.address + "/api/"))
        precondition(request.value(forHTTPHeaderField: "Origin") == Self.address)
        precondition(request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
        precondition(request.value(forHTTPHeaderField: "Cookie") == nil)
        let value = Self.state.withLock { $0 }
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
        case "/api/session-order": reply(#"{"sessionOrder":{"revision":1,"order":{}}}"#)
        case "/api/settings": reply(#"{"settings":{"profileId":"fixture","revision":1,"values":{}}}"#)
        case "/api/session-categories": reply(#"{"sessionCategories":{"revision":1,"categories":[]}}"#)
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
    await outage()
    expect(phone.deliveryWarning != nil, "Refresh outage hid in-flight send")
    space.resolveDelivery(pending, accepted: true)
    expect(space.sending(pending), "Status change resolved a still-pending send")
    let release = DeliveryStatusFixture.state.withLock { let release = $0.release; $0.release = nil; return release! }
    release()
    await sending.value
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
    await outage(401)
    expect(phone.deliveryWarning == nil && space.origin == nil, "Read-only access refusal falsely reported delivery uncertainty")
    space.disconnect()
    if !failures.isEmpty {
        FileHandle.standardOutput.write(Data(failures.map { "FAIL delivery status: \($0)\n" }.joined().utf8))
        throw HubError.changed
    }
    print("PASS delivery status: resolved sends, receipts, multiple items, action, launch, pending, restore and ordinary outages; no replay")
}
