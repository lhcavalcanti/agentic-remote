import CryptoKit
import Foundation

package struct PhoneTunnelIssue: Error, LocalizedError, Sendable {
    package let code: String
    package let command: String?
    package let attempted: Bool?
    package init(code: String, command: String?, attempted: Bool? = nil) {
        self.code = code
        self.command = command
        self.attempted = attempted
    }

    private struct Report: Decodable {
        let code: String
        let command: String?
        let attempted: Bool?
    }

    /// What the hub sealed for this iPhone about a check or sign-in it could not finish.
    package init(report data: Data) throws {
        let value = try JSONDecoder().decode(Report.self, from: data)
        if let command = value.command {
            let suffix = command.hasSuffix(" user login -d -g") ? " user login -d -g" : " user login -d"
            guard command.hasSuffix(suffix) else { throw HubError.malformed }
            let executable = String(command.dropLast(suffix.count))
            let bare = executable.range(of: #"^/[A-Za-z0-9/._-]+$"#, options: .regularExpression) != nil
            let quoted = executable.range(of: #"^'/(?:[^'\x00-\x1f\x7f]|'\\'')*'$"#, options: .regularExpression) != nil
            guard bare || quoted else { throw HubError.malformed }
        }
        let known = ["busy", "state", "owner-login", "pairing-changed", "sign-in-needed", "sign-in-incomplete",
                     "executable", "tunnel-policy", "unavailable"]
        self.init(code: value.code, command: value.command,
                  attempted: known.contains(value.code) ? value.attempted : nil)
    }

    /// The cause is on the hub computer, so signing in again from here would fail the same way.
    package var needsOwner: Bool {
        ["owner-login", "executable", "tunnel-policy", "state"].contains(code)
    }

    package var errorDescription: String? {
        switch code {
        case "owner-login": "The hub computer is no longer signed in to Dev Tunnels as this tunnel's owner. Its owner must run \(command ?? "/usr/local/bin/devtunnel user login -d") on that computer. This iPhone stays paired."
        case "pairing-changed": "This iPhone's pairing changed. Ask the hub owner to check it."
        case "executable": "The hub's trusted Dev Tunnels executable changed. Its owner must check the setup. This iPhone stays paired."
        case "tunnel-policy": "The hub's private tunnel or port settings changed. Its owner must check them. This iPhone stays paired."
        case "sign-in-needed": "Sign in to resume."
        case "sign-in-incomplete": "Sign-in didn't finish. Tap to try again."
        case "uncertain": "Couldn't confirm the last sign-in. Sign in again."
        case "unsupported": "This hub needs the earlier sign-in flow."
        case "busy": "The hub is connecting another phone. Try a new sign-in shortly."
        case "state": "The hub's sign-in state needs repair. Ask its owner to check the hub. This iPhone stays paired."
        case "maintenance-offline": "Couldn't check the connection. It will try again by itself."
        case "renewal-limited": "Connection renewal will try again later. Your current sign-in is still available."
        case "pairing-unavailable": "Couldn't read this iPhone's pairing. Unlock it and check its passcode. If the pairing was removed, disconnect before reviewing Device pairing."
        case "unavailable": "The hub couldn't check its Dev Tunnels sign-in and tunnel. Try again in a moment. If it keeps happening, ask its owner to check the hub. This iPhone stays paired."
        default: "The hub could not complete sign-in. Try a new sign-in when the connection is stable."
        }
    }
}

// One instance per profile/runtime. No background timer, browser presentation,
// or replay of an uncertain POST is performed by this layer.
@MainActor package final class PhoneTunnelMaintenance {
    private struct State: Codable {
        let origin: String
        let binding: Data
        var generation: String?
        var epoch: String?
        var sequence: Int64
        var uncertain: Bool
        var renewalAttempts: [Date]? = nil
    }
    private struct Sealed: Decodable { let sealed: String }
    private struct Challenge: Decodable {
        let nonce: String
        let generation: String?
        let sequence: Int64
        let renewal: Bool
        let epoch: String?
    }
    private struct Grant: Decodable {
        let token: String
        let expires: Double?
        let generation, epoch: String?
        let sequence: Int64?
    }
    private struct Status: Decodable {
        let code: String
        let command: String?
        let attempted: Bool?
        let generation, epoch: String?
        let sequence: Int64?
    }
    private let profile: UUID
    private let storage: any LoginVault
    private let session: URLSession
    private var exchanging = false
    private var closed = false
    package private(set) var mayRenew = false
    private static let base = "/api/phone-login/v2"
    private static let maxSequence = PhoneStart.maximumSequence

    package init(profile: UUID, transport: URLProtocol.Type? = nil, storage: (any LoginVault)? = nil) {
        self.profile = profile
        self.storage = storage ?? DeviceLoginVault(phoneTunnel: true)
        session = Hub.directSession(transport: transport)
    }

    package func close() { closed = true; session.invalidateAndCancel() }
    package func forget() throws { try storage.remove(profile) }

    private static func random() -> String {
        SymmetricKey(size: .bits256).withUnsafeBytes { Data($0).webValue }
    }
    private static func digest(_ value: String) -> String {
        SHA256.hash(data: Data(value.utf8)).map { String(format: "%02x", $0) }.joined()
    }
    private static func validGeneration(_ value: String?) throws -> Bool {
        guard let value else { return true }
        return try Data(webValue: value).count == 32
    }
    private func load(_ tunnel: DevTunnel, binding: Data) throws -> State? {
        guard let data = try storage.load(profile) else { return nil }
        var state = try PropertyListDecoder().decode(State.self, from: data)
        guard state.sequence >= 0, state.sequence <= Self.maxSequence,
              try Self.validGeneration(state.generation), try Self.validGeneration(state.epoch) else { throw HubError.malformed }
        guard (state.renewalAttempts?.count ?? 0) <= 3 else { throw HubError.malformed }
        let now = Date.now
        state.renewalAttempts = state.renewalAttempts?.filter {
            $0.timeIntervalSince1970.isFinite && $0 <= now && now.timeIntervalSince($0) < 3600
        }
        return state.origin == tunnel.origin.url.absoluteString && state.binding == binding ? state : nil
    }
    private func save(_ state: State) throws {
        try storage.save(PropertyListEncoder().encode(state), id: profile, paired: true)
    }
    private static func info(_ tunnel: DevTunnel, device: String, issuer: String, purpose: String,
                             state: String, nonce: String = "") -> Data {
        Data("AgenticRemote.phone.v2|\(purpose)|\(tunnel.origin.url.absoluteString)|\(digest(device))|\(digest(issuer))|\(state)|\(nonce)".utf8)
    }
    private func open<Key: HPKEDiffieHellmanPrivateKey>(
        _ box: String, tunnel: DevTunnel, device: Key, issuer: String, purpose: String, state: String, nonce: String = ""
    ) throws -> Data where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard box.utf8.count <= 24_000 else { throw HubError.malformed }
        let data = try Data(webValue: box)
        guard data.count > 81 else { throw HubError.malformed }
        var receiver = try HPKE.Recipient(privateKey: device, ciphersuite: .P256_SHA256_AES_GCM_256,
            info: Self.info(tunnel, device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer,
                            purpose: purpose, state: state, nonce: nonce),
            encapsulatedKey: data.prefix(65), authenticatedBy: PhoneLoginKeys.decode(issuer))
        return try receiver.open(data.dropFirst(65))
    }
    private func seal<Key: HPKEDiffieHellmanPrivateKey>(
        _ data: Data, tunnel: DevTunnel, device: Key, issuer: String, purpose: String, state: String, nonce: String = ""
    ) throws -> String where Key.PublicKey == P256.KeyAgreement.PublicKey {
        var sender = try HPKE.Sender(recipientKey: PhoneLoginKeys.decode(issuer), ciphersuite: .P256_SHA256_AES_GCM_256,
            info: Self.info(tunnel, device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer,
                            purpose: purpose, state: state, nonce: nonce), authenticatedBy: device)
        return try (sender.encapsulatedKey + sender.seal(data)).webValue
    }
    private func call(_ grant: TunnelGrant, path: String, body: Data? = nil,
                      current: () -> Bool) async throws -> (Data, Int) {
        guard !closed, current(), !Task.isCancelled, !grant.expired,
              let url = URL(string: grant.tunnel.origin.url.absoluteString + Self.base + path) else { throw HubError.stale }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 70)
        request.httpMethod = body == nil ? "GET" : "POST"
        request.httpBody = body
        request.setValue(grant.tunnel.origin.url.absoluteString, forHTTPHeaderField: "Origin")
        request.setValue("XMLHttpRequest", forHTTPHeaderField: "X-Requested-With")
        if body != nil { request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
        try grant.authorize(&request)
        let (bytes, response) = try await session.bytes(for: request)
        guard !closed, current(), !Task.isCancelled, let http = response as? HTTPURLResponse, http.url == url else { throw HubError.stale }
        if http.statusCode == 404 { throw PhoneTunnelIssue(code: "unsupported", command: nil) }
        guard http.statusCode == 200 || http.statusCode == 503 else { throw HubError.access }
        var data = Data()
        for try await byte in bytes {
            guard data.count < 24_000 else { throw HubError.malformed }
            data.append(byte)
        }
        guard !closed, current(), !Task.isCancelled else { throw HubError.stale }
        return (data, http.statusCode)
    }
    private func challenge<Key: HPKEDiffieHellmanPrivateKey>(
        _ grant: TunnelGrant, device: Key, issuer: String, state: String, current: () -> Bool
    ) async throws -> Challenge where Key.PublicKey == P256.KeyAgreement.PublicKey {
        let id = Self.digest(PhoneLoginKeys.encode(device.publicKey))
        let (data, status) = try await call(grant, path: "/challenge?device=\(id)&state=\(state)", current: current)
        guard status == 200 else { throw HubError.access }
        let sealed = try JSONDecoder().decode(Sealed.self, from: data)
        let value = try JSONDecoder().decode(Challenge.self, from: open(sealed.sealed, tunnel: grant.tunnel,
            device: device, issuer: issuer, purpose: "challenge", state: state))
        guard try Data(webValue: value.nonce).count == 32, value.sequence >= 0, value.sequence <= Self.maxSequence,
              try Self.validGeneration(value.generation), try Self.validGeneration(value.epoch) else { throw HubError.malformed }
        return value
    }
    private func received(_ data: Data, tunnel: DevTunnel,
                          binding: Data, remember: @escaping @MainActor @Sendable () -> Bool,
                          saveMetadata: Bool = true) throws -> TunnelGrant {
        let value = try JSONDecoder().decode(Grant.self, from: data)
        if let generation = value.generation, let epoch = value.epoch, let sequence = value.sequence {
            guard sequence >= 0, sequence <= Self.maxSequence,
                  try Self.validGeneration(generation), try Self.validGeneration(epoch) else { throw HubError.malformed }
            if saveMetadata {
                let prior = try load(tunnel, binding: binding)
                try save(State(origin: tunnel.origin.url.absoluteString, binding: binding, generation: generation, epoch: epoch,
                    sequence: prior?.generation == generation ? max(prior?.sequence ?? 0, sequence) : sequence,
                    uncertain: prior?.uncertain ?? true, renewalAttempts: prior?.renewalAttempts))
            }
        }
        let token = Data(value.token.utf8)
        let pairing: TunnelGrant.PhoneAuthorization
        if let expires = value.expires {
            pairing = try .init(data: token, binding: binding, issuerExpires: Date(timeIntervalSince1970: expires / 1000))
        } else {
            pairing = .init(data: token, binding: binding)
        }
        return try TunnelGrant(tunnel, data: token, pairing: pairing, rememberPhone: remember)
    }
    package func receivedEnrollment(_ data: Data, tunnel: DevTunnel, device: String, issuer: String,
                                     failure: Bool, remember: @escaping @MainActor @Sendable () -> Bool) throws -> TunnelGrant {
        if failure { throw try PhoneTunnelIssue(report: data) }
        return try received(data, tunnel: tunnel,
            binding: TunnelGrant.PhoneAuthorization.binding(device: device, issuer: issuer), remember: remember)
    }
    private func failed(_ data: Data, state: inout State) throws -> PhoneTunnelIssue {
        let problem = try PhoneTunnelIssue(report: data)
        if problem.code == "sign-in-incomplete" {
            let value = try JSONDecoder().decode(Status.self, from: data)
            guard problem.attempted == true, let generation = value.generation, let epoch = value.epoch,
                  let sequence = value.sequence, sequence >= 0, sequence <= Self.maxSequence,
                  try Self.validGeneration(generation), try Self.validGeneration(epoch) else { throw HubError.malformed }
            state.generation = generation
            state.epoch = epoch
            state.sequence = max(state.sequence, sequence)
            state.uncertain = true
            try save(state)
        } else if problem.attempted == false {
            state.uncertain = false
            try save(state)
        }
        return problem
    }

    package func inspect<Key: HPKEDiffieHellmanPrivateKey>(
        _ grant: TunnelGrant, device: Key, issuer: String, current: () -> Bool
    ) async throws -> PhoneTunnelIssue? where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !closed, !exchanging else { throw HubError.stale }
        let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
        guard case let .phone(pairing) = grant.saved, pairing.binding == binding else { throw HubError.access }
        exchanging = true
        defer { exchanging = false }
        let state = Self.random()
        let value = try await challenge(grant, device: device, issuer: issuer, state: state, current: current)
        let prior = try load(grant.tunnel, binding: binding)
        var next = State(origin: grant.tunnel.origin.url.absoluteString, binding: binding, generation: value.generation, epoch: value.epoch,
            sequence: prior?.generation == value.generation ? max(prior?.sequence ?? 0, value.sequence) : value.sequence,
            uncertain: prior?.uncertain ?? false, renewalAttempts: prior?.renewalAttempts)
        try save(next)
        let proof = try seal(JSONEncoder().encode(["nonce": value.nonce]), tunnel: grant.tunnel, device: device,
            issuer: issuer, purpose: "status-proof", state: state, nonce: value.nonce)
        let body = try JSONEncoder().encode(["device": Self.digest(PhoneLoginKeys.encode(device.publicKey)), "state": state, "proof": proof])
        let (data, status) = try await call(grant, path: "/status", body: body, current: current)
        guard status == 200 else { throw HubError.access }
        let sealed = try JSONDecoder().decode(Sealed.self, from: data)
        let result = try PhoneTunnelIssue(report: open(sealed.sealed, tunnel: grant.tunnel, device: device, issuer: issuer,
            purpose: "status", state: state, nonce: value.nonce))
        mayRenew = value.renewal
        if result.code == "ok", value.renewal, value.generation != nil {
            next.uncertain = false
            try save(next)
        }
        return result.code == "ok" ? nil : result
    }

    package func renew<Key: HPKEDiffieHellmanPrivateKey>(
        _ grant: TunnelGrant, device: Key, issuer: String, current: () -> Bool,
        rememberPhone: @escaping @MainActor @Sendable () -> Bool,
        foreground: () -> Bool = { true },
        willSubmit: () -> Void = {},
        persist: (TunnelGrant) async throws -> Bool
    ) async throws -> TunnelGrant where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !closed, !exchanging, rememberPhone(), !grant.expired else { throw HubError.access }
        exchanging = true
        defer { exchanging = false }
        let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device.publicKey), issuer: issuer)
        guard case let .phone(pairing) = grant.saved, pairing.binding == binding else { throw HubError.access }
        let prior = try load(grant.tunnel, binding: binding)
        guard prior?.uncertain != true else { throw PhoneTunnelIssue(code: "uncertain", command: nil) }
        guard (prior?.renewalAttempts?.count ?? 0) < 3 else {
            throw PhoneTunnelIssue(code: "renewal-limited", command: nil, attempted: false)
        }
        let state = Self.random()
        let value = try await challenge(grant, device: device, issuer: issuer, state: state, current: current)
        guard value.renewal, let generation = value.generation, value.sequence < Self.maxSequence else {
            throw PhoneTunnelIssue(code: "sign-in-needed", command: nil)
        }
        var next = State(origin: grant.tunnel.origin.url.absoluteString, binding: binding, generation: generation, epoch: value.epoch,
            sequence: prior?.generation == generation ? max(prior?.sequence ?? 0, value.sequence + 1) : value.sequence + 1,
            uncertain: true, renewalAttempts: (prior?.renewalAttempts ?? []) + [.now])
        let proof = try seal(JSONEncoder().encode(["nonce": value.nonce]), tunnel: grant.tunnel, device: device,
            issuer: issuer, purpose: "renew-proof", state: state, nonce: value.nonce)
        let body = try JSONEncoder().encode(["device": Self.digest(PhoneLoginKeys.encode(device.publicKey)), "state": state, "proof": proof])
        guard !closed, current(), !Task.isCancelled, rememberPhone(), foreground(), !grant.expired else { throw HubError.stale }
        try save(next)
        willSubmit()
        let (data, status) = try await call(grant, path: "/renew", body: body, current: current)
        let sealed = try JSONDecoder().decode(Sealed.self, from: data)
        let result = try open(sealed.sealed, tunnel: grant.tunnel, device: device, issuer: issuer,
            purpose: status == 200 ? "complete" : "failure", state: state, nonce: value.nonce)
        if status != 200 {
            throw try failed(result, state: &next)
        }
        let receipt = try JSONDecoder().decode(Grant.self, from: result)
        guard receipt.generation == generation, receipt.epoch == value.epoch,
              let sequence = receipt.sequence, sequence >= value.sequence + 1 else { throw HubError.malformed }
        let rotated = try received(result, tunnel: grant.tunnel, binding: binding, remember: rememberPhone, saveMetadata: false)
        guard !closed, current(), !Task.isCancelled, try await persist(rotated) else { throw HubError.offline }
        next.sequence = max(next.sequence, sequence)
        next.uncertain = false
        try save(next)
        return rotated
    }

    package func authorize<Key: HPKEDiffieHellmanPrivateKey>(
        _ tunnel: DevTunnel, device: Key, issuer: String, browser: any PhoneLoginBrowser, current: () -> Bool,
        rememberPhone: @escaping @MainActor @Sendable () -> Bool = { true }, sequenceFloor: Int64 = 0
    ) async throws -> TunnelGrant where Key.PublicKey == P256.KeyAgreement.PublicKey {
        guard !closed, !exchanging, current(), !Task.isCancelled else { throw HubError.stale }
        exchanging = true
        defer { exchanging = false }
        let deviceKey = PhoneLoginKeys.encode(device.publicKey)
        let binding = TunnelGrant.PhoneAuthorization.binding(device: deviceKey, issuer: issuer)
        var stored = try load(tunnel, binding: binding) ??
            State(origin: tunnel.origin.url.absoluteString, binding: binding, generation: nil, epoch: nil, sequence: 0, uncertain: false)
        guard sequenceFloor >= 0, sequenceFloor <= Self.maxSequence else { throw HubError.malformed }
        stored.sequence = max(stored.sequence, sequenceFloor)
        guard stored.sequence < Self.maxSequence else { throw HubError.access }
        stored.sequence += 1
        stored.uncertain = true
        let state = try PhoneStart.encode(origin: tunnel.origin.url.absoluteString, device: device, issuer: issuer,
            epoch: stored.epoch, generation: stored.generation, sequence: stored.sequence,
            issued: Date.now.timeIntervalSince1970.rounded(.down))
        guard let url = URL(string: tunnel.origin.url.absoluteString + "/api/phone-login/start?state=\(state)") else {
            throw HubError.malformed
        }
        try save(stored)
        var reply = try await browser.authenticate(url, proof: nil)
        guard !closed, current(), !Task.isCancelled, reply.absoluteString.utf8.count <= 24_000 else { throw HubError.stale }
        if reply.absoluteString.hasPrefix("agenticremote-login://phone/challenge#") {
            let challenge = try PhoneLogin.open(reply, tunnel: tunnel, device: device, issuer: issuer, purpose: "challenge", state: state)
            return try await PhoneLogin.finish(tunnel, device: device, issuer: issuer, browser: browser,
                current: { !self.closed && current() },
                state: state, challenge: challenge, rememberPhone: rememberPhone)
        }
        var nonce = ""
        if reply.absoluteString.hasPrefix("agenticremote-login://phone/v2-challenge#") {
            let box = String(reply.absoluteString.dropFirst("agenticremote-login://phone/v2-challenge#".count))
            let challenge = try JSONDecoder().decode(Challenge.self, from:
                open(box, tunnel: tunnel, device: device, issuer: issuer, purpose: "challenge", state: state))
            guard try Data(webValue: challenge.nonce).count == 32, challenge.sequence >= 0,
                  challenge.sequence <= Self.maxSequence, try Self.validGeneration(challenge.generation),
                  try Self.validGeneration(challenge.epoch) else { throw HubError.malformed }
            nonce = challenge.nonce
            stored.generation = challenge.generation
            stored.epoch = challenge.epoch
            stored.sequence = max(stored.sequence, challenge.sequence)
            try save(stored)
            let proof = try seal(JSONEncoder().encode(["nonce": nonce]), tunnel: tunnel, device: device, issuer: issuer,
                purpose: "confirm-proof", state: state, nonce: nonce)
            guard !closed, current(), !Task.isCancelled,
                  let confirm = URL(string: tunnel.origin.url.absoluteString + Self.base +
                    "/confirm?device=\(Self.digest(deviceKey))&state=\(state)") else { throw HubError.stale }
            reply = try await browser.authenticate(confirm, proof: proof)
            guard !closed, current(), !Task.isCancelled, reply.absoluteString.utf8.count <= 24_000 else { throw HubError.stale }
        }
        let prefixes = ["complete", "failure"]
        guard let purpose = prefixes.first(where: { reply.absoluteString.hasPrefix("agenticremote-login://phone/v2-\($0)#") }) else {
            throw HubError.malformed
        }
        let box = String(reply.absoluteString.dropFirst("agenticremote-login://phone/v2-\(purpose)#".count))
        let opened = try open(box, tunnel: tunnel, device: device, issuer: issuer, purpose: purpose, state: state, nonce: nonce)
        if purpose == "failure" {
            throw try failed(opened, state: &stored)
        }
        return try received(opened, tunnel: tunnel, binding: binding, remember: rememberPhone)
    }

    // Call only after an explicit sign-in's grant is saved and its roster accepted.
    package func signedIn(_ grant: TunnelGrant, device: P256.KeyAgreement.PublicKey, issuer: String) throws {
        guard !closed else { throw HubError.stale }
        let binding = TunnelGrant.PhoneAuthorization.binding(device: PhoneLoginKeys.encode(device), issuer: issuer)
        guard case let .phone(pairing) = grant.saved, pairing.binding == binding else { throw HubError.access }
        guard var state = try load(grant.tunnel, binding: binding) else { return }
        state.uncertain = false
        try save(state)
    }
}
