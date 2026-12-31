#if DEBUG && targetEnvironment(simulator)
import AgenticKit
import Foundation
import Synchronization

/// Serve a real phone workspace entirely in memory. Refuse the first roster
/// poll after the conversation opens, not a timer racing simulator startup.
final class TunnelExpiryFixture: URLProtocol, @unchecked Sendable {
    private static let address = "https://fixture-4317.usw2.devtunnels.ms"
    private static let opened = Mutex(false)

    @MainActor static func phone() -> PhoneModel {
        let store = UserDefaults(suiteName: "local.agenticremote.expiry.\(UUID())")!
        let phone = PhoneModel(store: store, transport: TunnelExpiryFixture.self)
        phone.saveTunnel(address)
        let grant = try! TunnelGrant(phone.tunnelEntry!.tunnel, data: Data("synthetic.fixture.only".utf8))
        phone.space.beginConnection(client: Hub(grant: grant, policy: .phone, transport: TunnelExpiryFixture.self),
                                    profile: phone.profiles.active.id)
        return phone
    }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}

    override func startLoading() {
        guard let url = request.url, url.absoluteString.hasPrefix(Self.address + "/api/"), request.httpMethod == "GET" else {
            client?.urlProtocol(self, didFailWithError: URLError(.unsupportedURL))
            return
        }
        let stamp = Date.now.ISO8601Format()
        func row(_ id: String, _ title: String, _ status: String, messages: String = "[]") -> String {
            #"{"id":"\#(id)","title":"\#(title)","cwd":"/trail-guide","computerId":"forge","computerName":"Forge","provider":"copilot","executionMode":"sdk","status":"\#(status)","updatedAt":"\#(stamp)","messages":\#(messages)}"#
        }
        let title = "Plan the trail guide"
        var status = 200
        let body: String
        switch url.path {
        case "/api/computers":
            if Self.opened.withLock({ $0 }) { status = 401 }
            body = #"{"computers":[{"id":"forge","name":"Forge","isLocal":false,"online":true,"version":"1.15.1","lifecycleGeneration":"g","providers":[{"id":"copilot","available":true}]}]}"#
        case "/api/sessions":
            let rows = [row("one", title, "idle"), row("two", "Review trail maps", "running"),
                        row("three", "Check accessible routes", "idle"), row("four", "Update the packing list", "idle")]
            body = #"{"sessions":[\#(rows.joined(separator: ","))],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#
        case "/api/computers/forge/sessions/one":
            Self.opened.withLock { $0 = true }
            let messages = #"[{"id":"q","role":"user","content":"What is left for the field guide?","createdAt":"\#(stamp)"},{"id":"a","role":"assistant","content":"The maps and packing list are ready. The north trail still needs a final review.","createdAt":"\#(stamp)"}]"#
            body = #"{"session":\#(row("one", title, "idle", messages: messages))}"#
        case "/api/session-order": body = #"{"sessionOrder":{"revision":1,"order":{}}}"#
        case "/api/session-categories":
            body = #"{"sessionCategories":{"revision":1,"categories":[{"id":"field","name":"Fieldwork","collapsed":false,"sessions":["forge:one","forge:two"]}]}}"#
        case "/api/manager": body = #"{"available":true,"status":"idle","messages":[],"queued":0,"managedSessions":[]}"#
        default: status = 404; body = "{}"
        }
        let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: nil,
                                       headerFields: ["Content-Type": "application/json"])!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(body.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
}
#endif
