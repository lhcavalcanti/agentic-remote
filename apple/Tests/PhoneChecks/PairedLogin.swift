import AgenticKit
import CryptoKit
import Foundation
import PhoneUI
import Synchronization

private let address = "https://test-work-4317.usw2.devtunnels.ms"

// Only the browser is substituted. Exchange real Fastify requests via the
// test runner's pipes; no DNS, tunnel, application cookies or operator keys.
@MainActor private final class FixtureBrowser: PhoneLoginBrowser {
    private struct Request: Encodable {
        let url: String
        let headers: [String: String]
    }
    var cancelCount = 0
    var onReturn: (() -> Void)?
    var onOpen: (() -> Void)?
    var replay: URL?
    var last: URL?
    var closed = false

    func cancel() { cancelCount += 1 }

    func authenticate(_ url: URL, proof: String?) async throws -> URL {
        precondition(url.absoluteString.hasPrefix(address + "/api/phone-login/"))
        if closed { throw CancellationError() }
        if let replay { return replay }
        onOpen?()
        let request = Request(url: url.absoluteString, headers: proof.map { PhoneLogin.headers(proof: $0) } ?? [:])
        FileHandle.standardOutput.write(try JSONEncoder().encode(request) + Data([10]))
        guard let line = readLine(), let callback = URL(string: line) else { throw HubError.malformed }
        last = callback
        onReturn?()
        return callback
    }
}

@MainActor private final class ConnectionState: LoginVault {
    var records = [UUID: Data]()
    func load(_ id: UUID) throws -> Data? { records[id] }
    func save(_ data: Data, id: UUID, paired: Bool) throws { records[id] = data }
    func remove(_ id: UUID) throws { records[id] = nil }
}

private final class Roster: URLProtocol, @unchecked Sendable {
    static let refused = Mutex(false)
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        guard let url = request.url, url.absoluteString.hasPrefix(address + "/api/"),
              request.httpMethod == "GET", request.value(forHTTPHeaderField: "Origin") == address,
              request.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only",
              request.value(forHTTPHeaderField: "Cookie") == nil else { fatalError("Unexpected native request") }
        let json = switch url.path {
        case "/api/computers":
            #"{"computers":[{"id":"forge","name":"Forge","isLocal":false,"online":true,"lifecycleGeneration":"g","providers":[]}]}"#
        case "/api/sessions":
            #"{"sessions":[{"id":"one","title":"North loop","cwd":"/fixture","provider":"copilot","computerId":"forge","computerName":"Forge","status":"idle","updatedAt":"2026-12-17T18:31:00Z","messages":[]}],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#
        case "/api/session-order": #"{"sessionOrder":{"revision":1,"order":{}}}"#
        case "/api/settings": #"{"settings":{"profileId":"fixture","revision":1,"values":{}}}"#
        case "/api/session-categories": #"{"sessionCategories":{"revision":1,"categories":[]}}"#
        case "/api/last-opened-session": #"{"lastOpened":null}"#
        case "/api/manager": #"{"available":false,"status":"offline","messages":[],"queued":0,"managedSessions":[]}"#
        default: fatalError("Unexpected native endpoint")
        }
        let response = HTTPURLResponse(url: url, statusCode: Self.refused.withLock { $0 } ? 401 : 200, httpVersion: nil,
                                       headerFields: ["Content-Type": "application/json"])!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(json.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
}

@MainActor func pairedLoginChecks(issuer: String) async throws {
    let suite = "local.phone-pairing." + UUID().uuidString
    let store = UserDefaults(suiteName: suite)!
    defer { store.removePersistentDomain(forName: suite) }
    let connectionState = ConnectionState()
    let device = P256.KeyAgreement.PrivateKey()
    let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
    let saved = ConnectionState()
    func launch() -> PhoneModel {
        PhoneModel(store: store, transport: Roster.self, logins: NativeLogins(defaults: store, vault: saved),
                   pairing: { _, _ in binding }, phoneTunnelStorage: connectionState)
    }
    let phone = launch()
    let first = phone.profiles.active.id
    let second = phone.profiles.items[1].id
    let other = P256.KeyAgreement.PrivateKey()
    FileHandle.standardOutput.write(Data((PhoneLoginKeys.encode(device.publicKey) + "\n").utf8))
    phone.saveTunnel(address)
    let cancelled = FixtureBrowser()
    cancelled.closed = true
    await phone.login(device: device, issuer: issuer, browser: cancelled)
    precondition(phone.space.address == nil && phone.issue != nil)
    let swapped = FixtureBrowser()
    swapped.onReturn = { phone.pick(second) }
    await phone.login(device: device, issuer: issuer, browser: swapped)
    precondition(swapped.cancelCount == 1 && phone.profiles.active.id == second && phone.space.address == nil)
    phone.pick(first)
    let replay = FixtureBrowser()
    replay.replay = swapped.last!
    await phone.login(device: device, issuer: issuer, browser: replay)
    precondition(phone.space.address == nil && phone.issue != nil)
    let malformed = FixtureBrowser()
    malformed.replay = URL(string: swapped.last!.absoluteString.replacingOccurrences(of: "phone/", with: "other/"))
    await phone.login(device: device, issuer: issuer, browser: malformed)
    precondition(phone.space.address == nil && phone.issue != nil)
    await phone.login(device: other, issuer: issuer, browser: FixtureBrowser())
    precondition(phone.space.address == nil && phone.issue != nil)
    await phone.login(device: device, issuer: PhoneLoginKeys.encode(other.publicKey), browser: FixtureBrowser())
    precondition(phone.space.address == nil && phone.issue != nil)

    let before = store.data(forKey: "profiles")
    // The hub lost its owner's Dev Tunnels sign-in. The phone says who must do what, and offers the web.
    await phone.login(device: device, issuer: issuer, browser: FixtureBrowser())
    precondition(phone.space.address == nil && phone.needsHubOwner && phone.browserURL != nil)
    precondition(phone.issue?.contains("must run /usr/local/bin/devtunnel user login -d on that computer") == true)
    precondition(store.data(forKey: "profiles") == before && connectionState.records[first] != nil)
    // Safari signs in nobody here, so the hub still needs its owner when the person comes back.
    phone.openSafari()
    precondition(phone.needsHubOwner && phone.safari != nil)
    phone.finishSafari(phone.safari!)
    precondition(phone.safari == nil && phone.space.address == nil && phone.needsHubOwner)
    precondition(phone.issue?.contains("must run /usr/local/bin/devtunnel user login -d on that computer") == true)
    phone.pick(second)
    precondition(!phone.needsHubOwner && phone.issue == nil)
    phone.pick(first)
    precondition(phone.needsHubOwner)
    // Each switch saves the profiles again, with their JSON keys in any order.
    let switched = store.data(forKey: "profiles")
    let browser = FixtureBrowser()
    browser.onOpen = {
        precondition(connectionState.records[first] != nil, "the phone must save its attempt before opening system sign-in")
    }
    await phone.login(device: device, issuer: issuer, browser: browser)
    precondition(phone.space.tunnelConnected && phone.safari == nil && phone.issue == nil && !phone.needsHubOwner)
    await phone.space.refresh()
    precondition(phone.space.ready && phone.space.data.sessions.map(\.title) == ["North loop"])
    let events = try await phone.space.eventRequest()
    precondition(events.url?.host == URL(string: address)?.host && events.url?.scheme == "wss" && events.url?.path == "/api/events")
    precondition(events.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
    precondition(events.value(forHTTPHeaderField: "Authorization") == nil)
    precondition(store.data(forKey: "profiles") == switched && PhoneModel(store: store).space.address == nil)

    // Lost again once the phone's own sign-in has ended: what is on the phone stays, and it resumes in place.
    phone.space.select(Key(computer: "forge", session: "one"))
    let target = phone.space.selection!
    phone.space.edit("Not sent yet", for: target)
    Roster.refused.withLock { $0 = true }
    await phone.space.refresh()
    precondition(phone.space.origin == nil && !phone.needsHubOwner)
    await phone.login(device: device, issuer: issuer, browser: FixtureBrowser(), resumeInPlace: true)
    precondition(phone.needsHubOwner && phone.space.origin == nil && phone.space.selection == target)
    precondition(phone.space.draft(target) == "Not sent yet" && phone.space.data.sessions.map(\.title) == ["North loop"])
    Roster.refused.withLock { $0 = false }
    await phone.login(device: device, issuer: issuer, browser: FixtureBrowser(), resumeInPlace: true)
    precondition(phone.space.tunnelConnected && !phone.needsHubOwner && phone.issue == nil)
    precondition(phone.space.selection == target && phone.space.draft(target) == "Not sent yet")
    phone.space.edit("", for: target)

    // A reason the hub gave before the phone reconnected by itself is old news when that sign-in ends later.
    await phone.space.refresh()
    precondition(saved.records[first] != nil)
    let relaunched = launch()
    await relaunched.login(device: device, issuer: issuer, browser: FixtureBrowser())
    precondition(relaunched.needsHubOwner)
    await relaunched.restore()
    precondition(relaunched.space.tunnelConnected && !relaunched.needsHubOwner && relaunched.issue == nil)
    await relaunched.space.refresh()
    Roster.refused.withLock { $0 = true }
    await relaunched.space.refresh()
    precondition(relaunched.space.origin == nil && !relaunched.needsHubOwner)
    precondition(relaunched.issue?.hasPrefix("Sign in to resume.") == true)
    // A reconnection that the tunnel refuses settles nothing: the hub still needs its owner.
    let rejected = launch()
    await rejected.login(device: device, issuer: issuer, browser: FixtureBrowser())
    await rejected.restore()
    precondition(rejected.space.tunnelConnected)
    await rejected.space.refresh()
    precondition(rejected.space.origin == nil && rejected.needsHubOwner)
    precondition(rejected.issue?.contains("must run /usr/local/bin/devtunnel user login -d on that computer") == true)
    phone.disconnect()
    precondition(!phone.space.tunnelConnected)
}
