import AgenticKit
import CryptoKit
import Foundation
import PhoneUI

private let address = "https://test-work-4317.usw2.devtunnels.ms"

// Only the browser is substituted. Exchange real Fastify requests via the
// test runner's pipes; no DNS, tunnel, application cookies or operator keys.
@MainActor private final class FixtureBrowser: PhoneLoginBrowser {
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
        let request = ["url": url.absoluteString, "proof": proof ?? ""]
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
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil,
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
    let phone = PhoneModel(store: store, transport: Roster.self, phoneTunnelStorage: connectionState)
    let first = phone.profiles.active.id
    let second = phone.profiles.items[1].id
    let device = P256.KeyAgreement.PrivateKey()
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
    let browser = FixtureBrowser()
    browser.onOpen = {
        precondition(connectionState.records[first] != nil, "the phone must save its attempt before opening system sign-in")
    }
    await phone.login(device: device, issuer: issuer, browser: browser)
    precondition(phone.space.tunnelConnected && phone.safari == nil && phone.issue == nil)
    await phone.space.refresh()
    precondition(phone.space.ready && phone.space.data.sessions.map(\.title) == ["North loop"])
    let events = try await phone.space.eventRequest()
    precondition(events.url?.host == URL(string: address)?.host && events.url?.scheme == "wss" && events.url?.path == "/api/events")
    precondition(events.value(forHTTPHeaderField: "X-Tunnel-Authorization") == "tunnel synthetic.fixture.only")
    precondition(events.value(forHTTPHeaderField: "Authorization") == nil)
    precondition(store.data(forKey: "profiles") == before && PhoneModel(store: store).space.address == nil)
    phone.disconnect()
    precondition(!phone.space.tunnelConnected)
}
