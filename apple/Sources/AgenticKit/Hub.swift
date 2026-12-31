import Foundation

private final class Transport: NSObject, URLSessionWebSocketDelegate {
    private let opened: (@MainActor @Sendable () -> Void)?
    init(_ opened: (@MainActor @Sendable () -> Void)?) { self.opened = opened }

    func urlSession(_ session: URLSession, webSocketTask: URLSessionWebSocketTask, didOpenWithProtocol protocolName: String?) {
        guard let response = webSocketTask.response as? HTTPURLResponse, response.statusCode == 101,
              let url = webSocketTask.originalRequest?.url, let actual = response.url,
              url.host == actual.host, url.port == actual.port, url.path == actual.path, url.query == actual.query,
              actual.scheme == url.scheme || actual.scheme == (url.scheme == "wss" ? "https" : "http") else {
            webSocketTask.cancel(with: .policyViolation, reason: nil)
            return
        }
        Task { @MainActor in opened?() }
    }

    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
        completionHandler(nil)
    }

    func urlSession(_ session: URLSession, task: URLSessionTask, didReceive challenge: URLAuthenticationChallenge,
                    completionHandler: @escaping @Sendable (URLSession.AuthChallengeDisposition, URLCredential?) -> Void) {
        completionHandler(challenge.protectionSpace.authenticationMethod == NSURLAuthenticationMethodServerTrust
                          ? .performDefaultHandling : .rejectProtectionSpace, nil)
    }
}

/// Only Hub can construct a request. Transports cannot extend the set of native actions.
package struct HubCall: Sendable {
    package let request: URLRequest
    package let responseLimit: Int
    fileprivate init(_ request: URLRequest, preview: Bool) {
        self.request = request
        responseLimit = (preview ? 36 : 32) * 1024 * 1024
    }
}

@MainActor package protocol SignedChannel: AnyObject {
    var origin: Origin { get }
    func perform(_ call: HubCall) async throws -> (Data, HTTPURLResponse)
    func close()
}

@MainActor
package final class Hub {
    package let origin: Origin?
    package let address: URL
    private enum Connection {
        case direct(URLSession)
        case signed(any SignedChannel)
    }
    private let connection: Connection
    package enum Policy { case desktop, reader, phone }
    let policy: Policy
    private var grant: TunnelGrant?
    private var login: (current: () -> Bool, open: ManagedBrowser)?
    private var access: ManagedAccess?
    private(set) var transport: URLProtocol.Type?
    var lease: LoginLease?
    var restoring = false
    var reopeningFocus = false
    let feed = EventFeed()
    package var authenticatedTunnel: Bool { grant != nil }
    package var phoneGrant: TunnelGrant? {
        guard !closed, policy == .phone, let grant, case .phone = grant.saved else { return nil }
        return grant
    }
    var acceptedPhoneGrant: Bool { phoneGrant != nil && rosterAccepted }

    func replacePhoneGrant(_ next: TunnelGrant) {
        grant = next
        acceptedBearer = nil
        rosterAccepted = false
    }

    var signedIn: Bool {
        if case .signed = connection { return true }
        return false
    }
    private(set) var verified = Snapshot()
    private(set) var supportsPairedSessionWrites = false
    private var catalogDate: Date?
    // A roster challenge refuses a saved login only for a bearer the roster never accepted.
    private var acceptedBearer: String?
    private var rosterAccepted = false
    @TaskLocal private static var readingSnapshot = false
    private(set) var expiry: ContinuousClock.Instant?
    private var closed = false
    private var oracleAvailable = false

    package init(_ origin: Origin, policy: Policy = .desktop, transport: URLProtocol.Type? = nil) {
        self.origin = origin
        self.policy = policy
        self.transport = transport
        address = origin.url
        connection = .direct(Self.directSession(transport: transport))
    }

    package convenience init(grant: TunnelGrant, policy: Policy = .desktop, transport: URLProtocol.Type? = nil) {
        self.init(grant.tunnel.origin, policy: policy, transport: transport)
        self.grant = grant
    }

    package init(signedIn channel: any SignedChannel) {
        policy = .desktop
        origin = channel.origin
        address = channel.origin.url
        connection = .signed(channel)
    }

    package init(approved: consuming PrivateLAN.Approval) {
        policy = .desktop
        origin = nil
        address = approved.address
        connection = .direct(Self.directSession())
    }

    static func directSession(transport: URLProtocol.Type? = nil, opened: (@MainActor @Sendable () -> Void)? = nil) -> URLSession {
        let config = URLSessionConfiguration.ephemeral
        if let transport { config.protocolClasses = [transport] }
        config.timeoutIntervalForRequest = opened == nil ? 12 : 75
        config.timeoutIntervalForResource = opened == nil ? 255 : 86_400
        config.urlCache = nil
        config.httpShouldSetCookies = false
        config.httpCookieStorage = nil
        config.urlCredentialStorage = nil
        return URLSession(configuration: config, delegate: Transport(opened), delegateQueue: nil)
    }

    package func enableLogin(current: @escaping () -> Bool, open: @escaping ManagedBrowser) {
        guard !closed, !signedIn, origin?.browserOnly == false, address.scheme == "https",
              grant == nil, access == nil, catalogDate == nil else { return }
        login = (current, open)
    }

    func resume(_ saved: Renewal, lease: LoginLease) async throws {
        guard let origin else { throw HubError.invalidOrigin }
        let manager = ManagedAccess(origin: origin, transport: transport, lease: lease)
        access = manager
        do { try await manager.restore(saved) }
        catch { close(); throw error }
    }

    package func eventRequest(replacing rejected: String? = nil) async throws -> URLRequest {
        guard !closed, !signedIn, origin?.browserOnly != true || authenticatedTunnel,
              var parts = URLComponents(url: address, resolvingAgainstBaseURL: false) else { throw HubError.stale }
        parts.scheme = address.scheme == "https" ? "wss" : "ws"
        guard let base = parts.string, let url = URL(string: base + EventFeed.suffix) else { throw HubError.invalidOrigin }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 75)
        request.setValue(address.absoluteString, forHTTPHeaderField: "Origin")
        request.setValue("XMLHttpRequest", forHTTPHeaderField: "X-Requested-With")
        do { try grant?.authorizeEvents(&request) }
        catch {
            if grant?.retentionLimited == true { lease?.pausePhoneRetention() }
            else if grant?.expired == true { lease?.refuse() }
            throw error
        }
        try await access?.authorize(&request, replacing: rejected)
        return request
    }

    var awaitingEventRenewal: Bool { access?.awaitingEventRenewal == true }

    func refuseEvents(for request: URLRequest) {
        access?.refuseEvents(for: request)
    }

    package func close() {
        closed = true
        feed.close()
        grant = nil
        login = nil
        access?.close()
        access = nil
        expiry = nil
        verified = Snapshot()
        oracleAvailable = false
        switch connection {
        case .direct(let network): network.invalidateAndCancel()
        case .signed(let channel): channel.close()
        }
    }

    private struct Refusal: Decodable { let uncertainDelivery: Bool?; let error: String? }
    package struct NoContent: Decodable, Sendable {}

    private func perform(_ call: HubCall, canDispatch: () -> Bool) async throws -> (Data, HTTPURLResponse) {
        switch connection {
        case .direct(let network):
            var request = call.request
            // Keep the one timeout retry inside Connect. A later poll must never open a browser.
            let roster = request.httpMethod == "GET" && request.url?.absoluteString == address.absoluteString + "/api/computers"
            let invitation = roster ? login : nil
            login = nil
            // A write whose authorization failed before it left was not sent: that request is refused.
            let write = request.httpMethod != "GET"
            do { try grant?.authorize(&request) }
            catch {
                if grant?.retentionLimited == true { lease?.pausePhoneRetention() }
                else if grant?.expired == true { lease?.refuse() }
                if write && error as? HubError != .stale { throw HubError.response(401) }
                throw error
            }
            do { try await access?.authorize(&request) }
            catch where write && error as? HubError != .stale && !(error is CancellationError) { throw HubError.response(401) }
            let tunnelAuthorization = request.value(forHTTPHeaderField: "X-Tunnel-Authorization")
            func send(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
                // Renewal can outlive the visit that authorized a read receipt.
                guard !closed, !Task.isCancelled, canDispatch() else { throw HubError.stale }
                let (data, response) = try await network.data(for: request)
                guard let http = response as? HTTPURLResponse, http.url == request.url else { throw HubError.malformed }
                // Only the roster speaks for or against a login, so a roster answer for a bearer that a newer
                // renewal replaced is a route error and the next read decides. Any other answer stands; a denial
                // fails only that request. Logins without a bearer compare nil to nil.
                var currentTunnel = request
                currentTunnel.setValue(nil, forHTTPHeaderField: "X-Tunnel-Authorization")
                try grant?.authorize(&currentTunnel)
                if request.value(forHTTPHeaderField: "Authorization") != access?.authorization ||
                    tunnelAuthorization != currentTunnel.value(forHTTPHeaderField: "X-Tunnel-Authorization") {
                    if roster { throw HubError.offline }
                    // Only a real denial: 401, 403 or Access's own redirect. Another redirect or an HTML page goes on
                    // to exchange's captive-portal rule, so a write stays "not confirmed".
                    if [401, 403].contains(http.statusCode) || ManagedAccess.accessRedirect(http) {
                        throw HubError.response(http.statusCode)
                    }
                }
                return (data, http)
            }
            var response: (Data, HTTPURLResponse)
            do { response = try await send(request) }
            catch let error as URLError where error.code == .timedOut && invitation?.current() == true {
                response = try await send(request)
            }
            guard !closed, !Task.isCancelled, request.httpMethod == "GET" else { return response }
            if let invitation, let origin, response.1.statusCode == 401 || ManagedAccess.accessRedirect(response.1) {
                let manager = ManagedAccess(origin: origin, transport: transport, lease: lease)
                access = manager
                try await manager.signIn(response.1, current: invitation.current, open: invitation.open)
                try await manager.authorize(&request)
                guard invitation.current() else { throw HubError.managedCancelled }
                response = try await send(request)
            } else if grant != nil || (access == nil && lease?.held == true), response.1.statusCode == 401,
                      request.url?.absoluteString == address.absoluteString + "/api/sessions" {
                // The list may have its own policy. Confirm the saved login
                // once on the roster; never replay the denied request.
                _ = try await computers()
                throw HubError.response(401)
            } else if !roster, let access, ManagedAccess.bearerChallenge(response.1) {
                // A list poll may have skipped computers. Only that roster can
                // confirm the rejection; other GETs can acknowledge notifications.
                guard request.url?.absoluteString == address.absoluteString + "/api/sessions" else { return response }
                let rejected = request.value(forHTTPHeaderField: "Authorization")
                _ = try await computers()
                try await access.authorize(&request)
                guard request.value(forHTTPHeaderField: "Authorization") != rejected else { throw HubError.response(401) }
                return try await send(request)
            }
            var renewed = false
            while roster, let access, !closed, ManagedAccess.bearerChallenge(response.1) {
                // Renew once if the roster accepted this bearer before; a fresh one refused means the login is.
                guard !renewed, request.value(forHTTPHeaderField: "Authorization") == acceptedBearer else {
                    lease?.refuse()
                    throw HubError.managedRefused
                }
                renewed = true
                try await access.authorize(&request, replacing: request.value(forHTTPHeaderField: "Authorization"),
                                           challenge: response.1)
                response = try await send(request)
            }
            // Accepted means the roster itself, a valid JSON roster, for the bearer that is current now.
            if roster, !closed, response.1.statusCode == 200, response.1.mimeType == "application/json",
               response.0.count < call.responseLimit,
               (try? JSONDecoder().decode(Computers.self, from: response.0)).map(Self.validRoster) == true,
               request.value(forHTTPHeaderField: "Authorization") == access?.authorization {
                acceptedBearer = request.value(forHTTPHeaderField: "Authorization")
                rosterAccepted = true
            }
            return response
        case .signed(let channel):
            guard canDispatch() else { throw HubError.stale }
            return try await channel.perform(call)
        }
    }

    package func request<Value: Decodable & Sendable>(_ path: String, body: Data? = nil,
                                                     generation: String? = nil, method: String? = nil,
                                                     contentType: String = "application/json",
                                                     speechPin: SpeechModelPin? = nil, conflictIsRefusal: Bool = false,
                                                     canDispatch: () -> Bool = { true }) async throws -> Value {
        try await exchange(path, body: body, generation: generation, method: method,
                           contentType: contentType, speechPin: speechPin, phoneAction: false,
                           conflictIsRefusal: conflictIsRefusal, canDispatch: canDispatch)
    }

    // Only the typed message, launch, ordinary question and organization methods opt into phone writes.
    private func exchange<Value: Decodable & Sendable>(_ path: String, body: Data?,
                                                       generation: String? = nil, method: String? = nil,
                                                       contentType: String = "application/json",
                                                       speechPin: SpeechModelPin? = nil, phoneAction: Bool,
                                                       conflictIsRefusal: Bool = false,
                                                       canDispatch: () -> Bool = { true }) async throws -> Value {
        guard !closed, !Task.isCancelled, let url = URL(string: address.absoluteString + "/api/" + path)
        else { throw HubError.stale }
        guard origin?.browserOnly != true || authenticatedTunnel else { throw HubError.unsupportedTunnel }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
        request.setValue(address.absoluteString, forHTTPHeaderField: "Origin")
        request.setValue("XMLHttpRequest", forHTTPHeaderField: "X-Requested-With")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("500", forHTTPHeaderField: "X-Transcript-Window")
        request.setValue(generation, forHTTPHeaderField: "X-Agentic-Remote-Pairing-Generation")
        let write = body != nil || method != nil
        let organization = (method == "PATCH" && path.hasPrefix("session-order/") && verified.supportsGuardedReorder) ||
            ((method == "PATCH" || method == "DELETE") && (path == "session-categories" || path.hasPrefix("session-categories/")))
        guard !write || policy == .desktop || (policy == .phone && phoneAction && (method == nil || organization)) else {
            throw HubError.readOnly
        }
        if let speechPin {
            guard speechPin.supports(path: path, method: method), body == nil, !signedIn, origin != nil
            else { throw HubError.invalidInput }
            let json = try JSONEncoder().encode(speechPin)
            request.setValue(Origin.encode(String(decoding: json, as: UTF8.self)),
                             forHTTPHeaderField: "X-Agentic-Remote-Transcription-Owner")
        }
        let preference = path == "last-opened-session" || path.hasPrefix("session-order") ||
            path.hasPrefix("session-categories") || path == "settings" || path.hasPrefix("schedules/")
        let deleteUpload = method == "DELETE" && path.hasPrefix("manager/files/") && Value.self == NoContent.self
        let delivery = write && !preference && !deleteUpload
        if write {
            // Both starting and stopping a run wait for the remote owner.
            let ownerControl = method == "POST" && path.hasPrefix("schedules/") &&
                (path.hasSuffix("/run") || (path.hasPrefix("schedules/runs/") && path.hasSuffix("/stop")))
            request.timeoutInterval = preference && !ownerControl ? 12 : 240
            request.httpMethod = method ?? "POST"
            request.httpBody = body
            if body != nil { request.setValue(contentType, forHTTPHeaderField: "Content-Type") }
        }
        do {
            let call = HubCall(request, preview: Value.self == Preview.self)
            let (bytes, http) = try await perform(call, canDispatch: canDispatch)
            guard !closed, !Task.isCancelled else { throw HubError.stale }
            guard http.url == url else { throw HubError.malformed }
            // A confined file read can be refused by the owning computer, not the login gateway.
            if http.statusCode == 403, !write, http.mimeType == "application/json",
               path.hasPrefix("knowledge/roots/") || path.contains("/workspace"),
               let reason = (try? JSONDecoder().decode(Refusal.self, from: bytes))?.error,
               reason.hasPrefix("Workspace ") || reason.hasPrefix("Knowledge ") {
                throw HubError.response(403)
            }
            if [401, 403].contains(http.statusCode) || (300...399).contains(http.statusCode) ||
                ((200...299).contains(http.statusCode) && http.mimeType == "text/html") {
                // With a login the app holds (saved, or waiting to be saved), a 403 anywhere but the roster refuses
                // that request alone, read or write, and so does a write's 401: the hub stays and the roster decides
                // about the login. Without one (no refresh token), a gateway 403 still asks for sign-in, as before.
                if lease?.held == true && path != "computers" && (http.statusCode == 403 || (http.statusCode == 401 && write)) {
                    throw HubError.response(http.statusCode)
                }
                let denied = [401, 403].contains(http.statusCode)
                // A direct hub whose roster now sends to Access no longer fits the saved login, on any snapshot.
                let accessGate = !write && origin?.url.scheme == "https" && access == nil && grant == nil &&
                    ManagedAccess.accessRedirect(http)
                if accessGate && path == "computers" {
                    lease?.refuse()
                    throw HubError.access
                }
                // With a login the app holds, a redirect or page that isn't Access's own is a captive portal (hotel
                // Wi-Fi): offline at any time, on any route. Polling goes on; nothing is paused or cleared.
                if !denied, lease?.held == true, !ManagedAccess.accessRedirect(http) { throw HubError.offline }
                // Access's own redirect to an OAuth hub is a refusal from the first read on.
                if restoring && catalogDate == nil && !denied && !(access != nil && ManagedAccess.accessRedirect(http)) {
                    // Another route of it asking for sign-in ends this connection; only the roster speaks for the login.
                    if accessGate && Self.readingSnapshot { throw HubError.access }
                    throw HubError.offline
                }
                if !write, lease?.held == true, denied {
                    // Refusal on a separately protected route says nothing about
                    // the roster. Never return the denied data or repeat an action.
                    if path != "computers" && (path != "sessions" || access != nil) {
                        throw HubError.response(http.statusCode)
                    }
                    if http.statusCode == 403 { throw HubError.offline }
                    // The desktop can mint a fresh CLI grant. The phone would
                    // just present the same refused grant again.
                    if path == "computers" && !(policy == .desktop && grant != nil && rosterAccepted) { lease?.refuse() }
                }
                if access != nil { throw HubError.managedRefused }
                throw origin == nil ? HubError.lanAccess : HubError.access
            }
            guard (200...299).contains(http.statusCode) else {
                if delivery {
                    let refusal = try? JSONDecoder().decode(Refusal.self, from: bytes)
                    let explicit = refusal?.uncertainDelivery
                    let refused = [400, 404, 405, 410, 413, 415, 422, 429].contains(http.statusCode) ||
                        (http.statusCode == 409 && conflictIsRefusal)
                    guard explicit == false || (explicit == nil && refused) else { throw HubError.uncertain }
                    // Current hubs translate an older node's missing guarded route to 409.
                    if conflictIsRefusal && ([404, 405].contains(http.statusCode) ||
                        (http.statusCode == 409 && (refusal?.error?.hasPrefix("Update the owning runtime") == true ||
                                                    refusal?.error?.hasPrefix("This computer must be updated") == true))) {
                        throw HubError.guardedActionUnavailable
                    }
                }
                throw HubError.response(http.statusCode)
            }
            if Value.self == NoContent.self {
                guard http.statusCode == 204, bytes.isEmpty else { throw HubError.uncertain }
                return try JSONDecoder().decode(Value.self, from: Data("{}".utf8))
            }
            guard http.mimeType == "application/json", bytes.count < call.responseLimit else { throw HubError.malformed }
            let value = try await Self.decode(Value.self, from: bytes)
            guard !closed, !Task.isCancelled else { throw HubError.stale }
            return value
        } catch let error as HubError {
            if error.endsConnection { close(); throw error }
            if error == .guardedActionUnavailable { throw error }
            if case .response = error { throw error }
            if delivery { throw HubError.uncertain }
            throw error
        } catch is DecodingError {
            throw delivery ? HubError.uncertain : HubError.malformed
        } catch {
            // A failed WebKit callback, cancellation or network error cannot prove a POST was refused.
            throw delivery ? HubError.uncertain : (origin == nil ? HubError.lanOffline : HubError.offline)
        }
    }

    @concurrent private static func decode<T: Decodable & Sendable>(_ type: T.Type, from data: Data) async throws -> T {
        try JSONDecoder().decode(type, from: data)
    }

    struct Computers: Decodable {
        let computers: [Computer]
        let supportsPairedSessionWrites: Bool?
    }
    private struct Listing: Decodable {
        let sessions: [Session]
        let answeredComputerIds: Set<String>?
        let pairingGenerations: [String: String]?
    }
    struct Order: Decodable {
        let sessionOrder: SessionOrder
        var supportsGuardedReorder: Bool?
    }

    package func computers() async throws -> [Computer] {
        let machines: Computers = try await request("computers")
        // A malformed roster accepts nothing, so it never completes a sign-in.
        guard Self.validRoster(machines) else { throw HubError.malformed }
        // The first accepted roster completes a new sign-in, whatever later reads do.
        if let lease, !lease.verified, !closed {
            let authorization: NativeAuthorization?
            if let access { authorization = access.renewal.map { .managed($0) } }
            else if let grant { authorization = grant.saved }
            else { authorization = .direct }
            lease.adopt(authorization)
        }
        supportsPairedSessionWrites = machines.supportsPairedSessionWrites == true
        return machines.computers
    }

    package func snapshot(automatic: Bool = false) async throws -> Snapshot {
        // Only reads required by this snapshot can pause restore, not concurrent activity.
        try await Self.$readingSnapshot.withValue(true) { try await readSnapshot(automatic: automatic) }
    }

    private func readSnapshot(automatic: Bool) async throws -> Snapshot {
        do {
            let startingCategories = verified.categoryRevision
            let startingOrder = verified.order.revision
            let catalog = policy == .phone || !automatic || (catalogDate?.timeIntervalSinceNow ?? -61) < -60
            var computers = catalog ? try await self.computers() : verified.computers
            let list: Listing = try await request("sessions")
            let order: Order = try await request("session-order")
            if !catalog && (list.pairingGenerations != Dictionary(uniqueKeysWithValues: computers.compactMap { computer in
                computer.lifecycleGeneration.map { (computer.id, $0) }
            }) || computers.contains { !$0.online && list.answeredComputerIds?.contains($0.id) == true }) {
                computers = try await self.computers()
            }
            let ids = Set(computers.map(\.id))
            guard Set(list.sessions.map(\.key)).count == list.sessions.count,
                  list.sessions.allSatisfy({ ids.contains($0.computerId) && Self.validID($0.id) })
            else { throw HubError.malformed }
            var authority = Set<String>()
            for machine in computers {
                let generation = list.pairingGenerations?[machine.id]
                guard machine.lifecycleGeneration == generation else { throw HubError.changed }
                if let generation, Self.validID(generation), generation != "pending",
                   list.answeredComputerIds?.contains(machine.id) == true {
                    authority.insert(machine.id)
                }
            }
            var next = Snapshot(computers: computers, sessions: list.sessions.filter { $0.isOpen != false }, authority: authority)
            if catalog {
                (next.settings, next.settingsTemporarilyUnavailable) = try await readSettings()
                let groups = try await categories()
                next.categories = groups.categories
                next.categoryRevision = groups.revision
                next.collapsedShows = groups.collapsedShows ?? "attention-unread"
                if catalogDate == nil {
                    next.lastOpened = try await Self.$readingSnapshot.withValue(false) { try await lastOpened() }
                }
            } else {
                next.settings = verified.settings
                next.settingsTemporarilyUnavailable = verified.settingsTemporarilyUnavailable
                next.categories = verified.categories
                next.categoryRevision = verified.categoryRevision
                next.collapsedShows = verified.collapsedShows
            }
            next.supportsGuardedReorder = order.supportsGuardedReorder == true
            guard !closed, !Task.isCancelled else { throw HubError.stale }
            // An organization edit can commit while this poll is waiting on the hub.
            // A later independent resync may still accept a reset revision.
            let newerOrder = verified.order.revision > startingOrder && verified.order.revision > order.sessionOrder.revision
            next.apply(newerOrder ? verified.order : order.sessionOrder)
            if verified.categoryRevision > startingCategories && next.categoryRevision < verified.categoryRevision {
                next.categories = verified.categories
                next.categoryRevision = verified.categoryRevision
                next.collapsedShows = verified.collapsedShows
            }
            if catalog { catalogDate = .now }
            verified = next
            expiry = .now + .seconds(45)
            return verified
        } catch {
            expiry = nil
            throw error
        }
    }

    /// One rule for every roster: unique, valid computer IDs.
    nonisolated static func validRoster(_ machines: Computers) -> Bool {
        let ids = Set(machines.computers.map(\.id))
        return ids.count == machines.computers.count && ids.allSatisfy(validID)
    }

    struct OrganizationReply: Sendable {
        var groups: Groups?
        var order: SessionOrder?
    }

    func organize(_ edit: OrganizationEdit, revision: Int) async throws -> OrganizationReply {
        guard policy != .reader else { throw HubError.readOnly }
        guard fresh else { throw HubError.stale }
        struct Fields: Encodable {
            let revision: Int
            var name: String?
            var collapsed: Bool?
            var index: Int?
            var collapsedShows: String?
        }
        struct Catalog: Decodable { let sessionCategories: Groups }
        struct Reference: Encodable { let computerId, sessionId: String }
        struct Move: Encodable {
            let revision: Int
            let categoryId: String?
            let index: Int?
            let sessions: [Reference]
            enum CodingKeys: CodingKey { case revision, categoryId, index, sessions }
            func encode(to encoder: any Encoder) throws {
                var box = encoder.container(keyedBy: CodingKeys.self)
                try box.encode(revision, forKey: .revision)
                try box.encode(categoryId, forKey: .categoryId)
                try box.encodeIfPresent(index, forKey: .index)
                try box.encode(sessions, forKey: .sessions)
            }
        }
        let encoder = JSONEncoder()
        var path = "session-categories", method: String? = "PATCH"
        var fields = Fields(revision: revision)
        var body: Data?
        func category(_ id: String) throws -> String {
            guard Self.validID(id), verified.categories.contains(where: { $0.id == id }) else {
                throw HubError.response(409)
            }
            return "session-categories/" + Origin.encode(id)
        }
        do {
            switch edit {
            case .lane(let computer, let expected, let order):
                struct Lane: Encodable { let expected, order: [String] }
                guard verified.supportsGuardedReorder else { throw HubError.organizationUnavailable }
                guard verified.canReorderSessions, Self.validID(computer),
                      verified.order.order[computer] == expected, Set(expected).count == expected.count,
                      order.count == expected.count, Set(order) == Set(expected) else { throw HubError.response(409) }
                let reply: Order = try await exchange("session-order/" + Origin.encode(computer),
                    body: encoder.encode(Lane(expected: expected, order: order)), method: "PATCH", phoneAction: true)
                guard reply.sessionOrder.order[computer] == order else { throw HubError.uncertain }
                verified.apply(reply.sessionOrder)
                return OrganizationReply(order: reply.sessionOrder)
            case .create(let name), .rename(_, let name):
                guard revision >= 0, revision == verified.categoryRevision else { throw HubError.response(409) }
                let normalized = name.split(whereSeparator: \.isWhitespace).joined(separator: " ")
                guard !normalized.isEmpty, normalized.unicodeScalars.count <= 60 else { throw HubError.invalidInput }
                let except: String? = if case .rename(let id, _) = edit { id } else { nil }
                guard !verified.categories.contains(where: {
                    $0.id != except && $0.name.lowercased() == normalized.lowercased()
                }) else { throw HubError.organizationNameTaken }
                if except == nil, verified.categories.count >= 100 { throw HubError.organizationLimit }
                fields.name = normalized
                if case .rename(let id, _) = edit { path = try category(id) }
                else { method = nil }
            case .delete(let id):
                path = try category(id) + "?revision=\(revision)"
                method = "DELETE"
            case .collapse(let id, let collapsed):
                path = try category(id)
                fields.collapsed = collapsed
            case .categoryIndex(let id, let index):
                guard verified.categories.indices.contains(index) else { throw HubError.invalidInput }
                path = try category(id)
                fields.index = index
            case .collapsedShows(let value):
                guard ["attention-unread", "attention", "none"].contains(value) else { throw HubError.invalidInput }
                fields.collapsedShows = value
            case .move(let keys, let id, let index):
                guard let key = keys.first, keys.count <= 2000, verified.session(key) != nil,
                      index == nil || verified.canReorderSessions else { throw HubError.response(409) }
                let source = verified.categories.first { $0.sessions.contains(key.orderID) }
                let expected = source?.id == id ? [key] : SessionOrganization.family(key, in: verified).map(\.key)
                guard keys == expected else { throw HubError.response(409) }
                if let id { _ = try category(id) }
                if let index, !(0...10_000).contains(index) { throw HubError.invalidInput }
                path += "/move"
                method = nil
                body = try encoder.encode(Move(revision: revision, categoryId: id, index: index,
                    sessions: keys.map { Reference(computerId: $0.computer, sessionId: $0.session) }))
            }
            guard revision >= 0, revision == verified.categoryRevision else { throw HubError.response(409) }
            if body == nil, method != "DELETE" { body = try encoder.encode(fields) }
            let reply: Catalog = try await exchange(path, body: body, method: method, phoneAction: true)
            guard reply.sessionCategories.revision >= revision,
                  Set(reply.sessionCategories.categories.map(\.id)).count == reply.sessionCategories.categories.count
            else { throw HubError.uncertain }
            if reply.sessionCategories.revision >= verified.categoryRevision {
                verified.categories = reply.sessionCategories.categories
                verified.categoryRevision = reply.sessionCategories.revision
                verified.collapsedShows = reply.sessionCategories.collapsedShows ?? "attention-unread"
            }
            return OrganizationReply(groups: reply.sessionCategories)
        } catch HubError.response(404), HubError.response(405) {
            throw HubError.organizationUnavailable
        } catch let error as HubError {
            if case .response(let status) = error, status >= 500 { throw HubError.uncertain }
            if [.offline, .lanOffline, .malformed].contains(error) { throw HubError.uncertain }
            throw error
        }
    }

    nonisolated static func validID(_ value: String) -> Bool {
        !value.isEmpty && value.utf8.count <= 200 && value != "." && value != ".." &&
        value.utf8.allSatisfy { $0 > 32 && $0 < 127 } && !value.contains(where: { "/\\%?#".contains($0) })
    }

    var fresh: Bool { !closed && expiry.map { $0 > .now } == true }

    func authorize(_ computer: String) throws -> String {
        guard fresh, verified.current(computer),
              let generation = verified.generation(computer) else { throw HubError.stale }
        return generation
    }

    func route(_ key: Key) throws -> String {
        guard verified.session(key) != nil else { throw HubError.changed }
        return "computers/\(Origin.encode(key.computer))/sessions/\(Origin.encode(key.session))"
    }

    struct Envelope: Decodable {
        struct Receipt: Decodable { let deliveryId, sessionId, state: String }
        let session: Session
        let receipt: Receipt?
    }
    package func detail(_ key: Key, tail: Bool = false, opening: Bool = false) async throws -> Session {
        // Desktop can show cached sessions, but old nodes ignore passive=1 and resume providers.
        guard fresh, verified.supportsPassiveReads(key.computer), policy == .desktop || verified.current(key.computer)
        else { throw HubError.passiveUnavailable }
        if opening && policy == .desktop && !tail {
            guard let generation = verified.generation(key.computer), Self.validID(generation), generation != "pending"
            else { throw HubError.changed }
            return try await readDetail(key, window: 500, opening: generation)
        }
        return try await readDetail(key, window: tail ? 32 : 500)
    }

    func acknowledgeNotifications(_ target: Target, canDispatch: () -> Bool) async throws {
        guard policy == .desktop, fresh, let key = target.key, let generation = target.generation,
              Self.validID(generation), generation != "pending", verified.generation(key.computer) == generation,
              verified.supportsPassiveReads(key.computer) else { throw HubError.changed }
        _ = try await readDetail(key, window: 1, opening: generation, canDispatch: canDispatch)
    }

    private func readDetail(_ key: Key, window: Int, opening generation: String? = nil,
                            canDispatch: () -> Bool = { true }) async throws -> Session {
        let mark = generation == nil ? "" : "&opened=1"
        let response: Envelope = try await request(route(key) + "?passive=1&window=\(window)" + mark,
                                                   generation: generation, canDispatch: canDispatch)
        guard response.session.key == key else { throw HubError.changed }
        return response.session
    }

    package func knowledge(_ key: Key) async throws -> Knowledge {
        struct Reply: Decodable { let binding: Knowledge }
        let response: Reply = try await request(route(key) + "/knowledge-root")
        guard response.binding.computerId == key.computer, response.binding.sessionId == key.session
        else { throw HubError.changed }
        return response.binding
    }

    package func background(_ key: Key) async throws -> Background {
        let snapshot: Background = try await request(route(key) + "/tasks?summary=1")
        guard Set(snapshot.tasks.map(\.id)).count == snapshot.tasks.count else { throw HubError.malformed }
        return snapshot
    }

    package func oracle() async throws -> Oracle {
        do {
            let response: Oracle = try await request("manager")
            oracleAvailable = response.available && response.status != "offline"
            return response
        } catch {
            oracleAvailable = false
            throw error
        }
    }

    package func ask(_ text: String, delegate: Bool = false, files: [OracleFile] = []) async throws {
        struct Ask: Encodable { let content: String; let answerOnly: Bool?; let attachmentIds: [String]? }
        struct Reply: Decodable { let message: Message }
        guard fresh, oracleAvailable else { throw HubError.stale }
        guard Self.valid(text, limit: 100_000) else { throw HubError.invalidInput }
        let ids = files.map(\.id)
        guard ids.count <= 20, Set(ids).count == ids.count else { throw HubError.invalidInput }
        let body = Ask(content: text, answerOnly: delegate ? nil : true, attachmentIds: ids.isEmpty ? nil : ids)
        let reply: Reply = try await exchange("manager/messages", body: JSONEncoder().encode(body),
                                               phoneAction: !delegate && files.isEmpty)
        guard (reply.message.answerOnly == true) == !delegate, reply.message.role == "user",
              (reply.message.attachments ?? []) == files else { throw HubError.uncertain }
    }

    nonisolated static func valid(_ text: String, limit: Int) -> Bool {
        text.utf16.count <= limit && !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    package func create(computer: Computer, cwd: String, provider: String,
                        runtime: RuntimeChoice = .init(), terminal: Bool = false,
                        autopilotConfirmed: Bool = false) async throws -> Session {
        struct Create: Encodable {
            let cwd, provider: String
            let mode: String
            let launchId: String?
            let allowAllPermissions = false
            let terminalBacked: Bool
            let model, reasoningEffort, contextTier: String?
        }
        let generation = try authorize(computer.id)
        guard generation == computer.lifecycleGeneration, computer.options.contains(provider),
              let capability = verified.computers.first(where: { $0.id == computer.id })?.capability(provider),
              Self.valid(cwd, limit: 4096), cwd.rangeOfCharacter(from: .controlCharacters) == nil
        else { throw HubError.invalidInput }
        guard ["interactive", "plan"].contains(runtime.mode) ||
                (runtime.mode == "autopilot" && autopilotConfirmed && !terminal),
              !terminal || (provider == "copilot" && capability.terminalBacked == true)
        else { throw HubError.invalidInput }
        let identified = capability.supportsLaunchIdentity == true
        let input = Create(cwd: cwd, provider: provider, mode: runtime.mode,
                           launchId: identified ? UUID().uuidString : nil, terminalBacked: terminal,
                           model: runtime.model, reasoningEffort: runtime.reasoningEffort,
                           contextTier: runtime.model == nil ? nil : runtime.contextTier)
        if policy == .phone, !verified.canReadPassively(computer.id) { throw HubError.passiveUnavailable }
        let prior = verified.sessions
        let result: Envelope = try await exchange("computers/\(Origin.encode(computer.id))/sessions",
                                                  body: JSONEncoder().encode(input), generation: generation,
                                                  phoneAction: !terminal && runtime.mode == "interactive")
        let created = result.session
        guard created.computerId == computer.id, Self.validID(created.id),
              created.provider == nil || created.provider == provider,
              verified.generation(computer.id) == generation, !prior.contains(where: { $0.key == created.key }),
              runtime.mode != "autopilot" || created.runtime?.mode == "autopilot",
              created.launchId == nil || created.launchId == input.launchId
        else { throw HubError.uncertain }
        // The roster may already reflect a later folder or execution mode.
        // Match the new key on this pairing and reject conflicting launch IDs.
        if let polled = verified.session(created.key) {
            guard polled.launchId == nil || polled.launchId == input.launchId,
                  polled.provider == nil || polled.provider == provider else { throw HubError.uncertain }
        }
        return created
    }

    @discardableResult
    package func send(_ key: Key, content: String, enqueue: Bool = false, delivery: UUID = UUID(),
                      detail: Session? = nil, background: Background? = nil,
                      requiresForeground: Bool = false, expectedForegroundTurnId: String? = nil,
                      bridgingTurn: () -> Bool = { false },
                      stillSelected: () -> Bool = { false }) async throws -> Session {
        struct Send: Encodable {
            let content, command: String?
            let enqueue: Bool
            let deliveryId: String?
            let replaceTerminalDraft: Bool?
        }
        let generation = try authorize(key.computer)
        guard let listing = verified.session(key), listing.writable, Self.valid(content, limit: 200_000)
        else { throw HubError.invalidInput }
        guard expectedForegroundTurnId == nil || (requiresForeground && !enqueue) else { throw HubError.changed }
        if policy == .phone {
            guard enqueue, !requiresForeground else { throw HubError.readOnly }
            guard verified.supportsPhoneMessages(listing) else { throw HubError.changed }
            let current = try await self.detail(key)
            guard stillSelected(), try authorize(key.computer) == generation, verified.session(key)?.writable == true,
                  current.writable, current.provider == listing.provider, current.executionMode == listing.executionMode,
                  current.cwd == listing.cwd, verified.supportsPhoneMessages(current) else { throw HubError.changed }
            // Never steer, interpret commands or replace terminal drafts from the phone.
            // Only tmux needs an identified FIFO prompt; SDK sends queue if busy at admission.
            let token = listing.executionMode == "tmux" ? delivery.uuidString : nil
            let input = Send(content: content, command: nil, enqueue: true, deliveryId: token, replaceTerminalDraft: nil)
            let result: Envelope = try await exchange(route(key) + "/messages", body: JSONEncoder().encode(input),
                                                      generation: generation, phoneAction: true)
            guard result.session.key == key, token == nil || result.receipt != nil else { throw HubError.uncertain }
            if let receipt = result.receipt {
                guard receipt.deliveryId == token, receipt.sessionId == key.session,
                      ["queued", "accepted", "delivered"].contains(receipt.state) else { throw HubError.uncertain }
            }
            return result.session
        }
        var session = detail ?? listing
        guard session.key == key, session.writable, listing.provider == session.provider,
              listing.executionMode == session.executionMode else { throw HubError.changed }
        if listing.status != session.status {
            // The passive transcript can be newer than the roster. Recheck before applying
            // steering or terminal replacement policy; never repeat a message POST.
            let latest = try await self.detail(key)
            guard stillSelected(), try authorize(key.computer) == generation, latest.writable, latest.status == session.status,
                  latest.provider == session.provider, latest.executionMode == session.executionMode,
                  latest.launchId == session.launchId else { throw HubError.changed }
            session = latest
        }
        let trimmed = content.trimmingCharacters(in: .whitespacesAndNewlines)
        let command = trimmed.hasPrefix("/")
        guard !command || Self.validProviderInput(trimmed) else { throw HubError.invalidInput }
        var queued = enqueue
        if command, !enqueue, session.status == "running" {
            queued = try await !allowsLiveCommand(trimmed, in: key)
            guard stillSelected(), try authorize(key.computer) == generation else { throw HubError.changed }
        }
        // A passive status recheck can outlast the accepted turn. Never reinterpret
        // an expired menu choice as an ordinary Return or explicit keyboard Queue.
        let bridging = bridgingTurn()
        let foreground = session.foreground(background)
        guard !requiresForeground || bridging || foreground else { throw HubError.changed }
        if requiresForeground && !enqueue {
            struct Steer: Encodable { let content, expectedForegroundTurnId: String }
            guard let expectedForegroundTurnId, Self.validID(expectedForegroundTurnId), !command,
                  session.provider == "copilot", session.executionMode == "sdk",
                  verified.capability(session)?.supportsSteering == true,
                  verified.computers.first(where: { $0.id == key.computer })?.supportsSteerRoute == true,
                  bridging || (session.foregroundTurnActive == true && session.foregroundTurnId == expectedForegroundTurnId),
                  stillSelected()
            else { throw HubError.changed }
            let input = Steer(content: content, expectedForegroundTurnId: expectedForegroundTurnId)
            let result: Envelope = try await request(route(key) + "/steer", body: JSONEncoder().encode(input),
                                                      generation: generation)
            guard result.session.key == key else { throw HubError.uncertain }
            return result.session
        }
        guard command || queued || !foreground ||
              (session.provider == "copilot" && verified.capability(session)?.supportsSteering == true)
        else { throw HubError.changed }
        // Legacy SDK enqueue is safe. A terminal without identified FIFO can
        // instead deliver to the pane, so never fall back there.
        let provider = verified.capability(session)
        let identified = provider?.supportsLaunchIdentity == true
        guard command || !queued || identified || (provider != nil && session.executionMode == "sdk")
        else { throw HubError.changed }
        let token = !command && queued && identified ? delivery.uuidString : nil
        let input = Send(content: command ? nil : content, command: command ? trimmed : nil, enqueue: queued,
                         deliveryId: token, replaceTerminalDraft: bridging ? nil : session.replaceTerminalDraft(enqueue: queued))
        let result: Envelope = try await request(route(key) + (command ? "/commands" : "/messages"), body: JSONEncoder().encode(input),
                                                generation: generation)
        guard result.session.key == key else { throw HubError.uncertain }
        if let token {
            guard let receipt = result.receipt, receipt.deliveryId == token, receipt.sessionId == key.session,
                  ["queued", "accepted", "delivered"].contains(receipt.state) else { throw HubError.uncertain }
        }
        return result.session
    }

    func reply(_ decision: Decision, prompt: Prompt, latest: Session, owner: Target) async throws -> Session {
        guard supportsPairedSessionWrites else { throw HubError.pairingGuardUnavailable }
        guard let id = prompt.requestId, latest.prompt == prompt else { throw HubError.changed }
        let kind = prompt.options == nil ? "user-input" : "permissions"
        let key = latest.key
        guard owner.key == key, let generation = owner.generation, try authorize(key.computer) == generation
        else { throw HubError.changed }
        let result: Envelope = try await exchange(route(key) + "/\(kind)/" + Origin.encode(id),
            body: prompt.encode(decision), generation: generation,
            phoneAction: latest.phoneQuestion == prompt && decision.isPhoneAnswer)
        guard result.session.key == key else { throw HubError.uncertain }
        return result.session
    }
}
