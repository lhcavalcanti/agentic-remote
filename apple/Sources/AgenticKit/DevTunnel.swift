import CryptoKit
import Foundation

extension Origin {
    package var tunnel: DevTunnel? { DevTunnel(self) }

    package var browserOnly: Bool {
        guard let host = url.host?.lowercased().trimmingCharacters(in: CharacterSet(charactersIn: ".")) else { return false }
        return host == "devtunnels.ms" || host.hasSuffix(".devtunnels.ms") ||
            host == "tunnels.api.visualstudio.com" || host.hasSuffix(".tunnels.api.visualstudio.com")
    }
}

package enum TunnelProvider: String, Codable, CaseIterable, Sendable {
    case entra, github
    package var name: String { self == .github ? "GitHub" : "Microsoft / Entra" }
}

package struct DevTunnel: Equatable, Sendable {
    package let origin: Origin
    package let qualifiedID: String
    package let port: UInt16

    fileprivate init?(_ origin: Origin) {
        guard origin.url.scheme == "https", origin.url.port == nil, let host = origin.url.host,
              let match = host.wholeMatch(of: /([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)-([1-9][0-9]{0,4})\.([a-z][a-z0-9]{1,14})\.devtunnels\.ms/),
              match.1.count + match.2.count < 63, let port = UInt16(match.2) else { return nil }
        self.origin = origin
        self.qualifiedID = "\(match.1).\(match.3)"
        self.port = port
    }
}

package struct TunnelGrant: Sendable, CustomStringConvertible, CustomDebugStringConvertible {
    package let tunnel: DevTunnel
    private let value: Data
    let account: Data?
    private let pairing: PhoneAuthorization?
    private let rememberPhone: @MainActor @Sendable () -> Bool
    package var description: String { "<private tunnel authorization>" }
    package var debugDescription: String { description }

    package static func accepts(_ text: String) -> Bool {
        (1...16384).contains(text.utf8.count) && text.wholeMatch(of: /[A-Za-z0-9._~+\/-]+=*/) != nil
    }

    package init(_ tunnel: DevTunnel, data: Data, account: Data? = nil, pairing: PhoneAuthorization? = nil,
                 rememberPhone: @escaping @MainActor @Sendable () -> Bool = { true }) throws {
        guard let text = String(data: data, encoding: .utf8), Self.accepts(text),
              pairing.map({ $0.data == data }) ?? true else { throw HubError.access }
        self.tunnel = tunnel
        value = data
        self.account = account
        self.pairing = pairing
        self.rememberPhone = rememberPhone
    }

    var saved: NativeAuthorization? {
        if let pairing { return .phone(pairing) }
        if let account { return .cli(account) }
        return nil
    }

    var authorization: String { "tunnel " + String(decoding: value, as: UTF8.self) }

    @MainActor func rotatedPhone(_ next: TunnelGrant) throws -> TunnelGrant {
        guard rememberPhone(), tunnel == next.tunnel, let pairing, let replacement = next.pairing,
              pairing.binding == replacement.binding, replacement.valid(remember: rememberPhone()) else { throw HubError.access }
        return try TunnelGrant(tunnel, data: next.value, pairing: replacement, rememberPhone: rememberPhone)
    }

    @MainActor package func authorizeEvents(_ request: inout URLRequest) throws {
        guard !expired, let host = tunnel.origin.url.host, request.httpMethod == "GET",
              request.url?.absoluteString == "wss://" + host + EventFeed.suffix else { throw HubError.access }
        request.setValue(authorization, forHTTPHeaderField: "X-Tunnel-Authorization")
    }

    /// Only an expired pairing refuses the saved grant itself.
    @MainActor var expired: Bool { pairing?.valid(remember: rememberPhone()) == false }
    @MainActor var retentionLimited: Bool {
        expired && pairing?.valid(remember: true) == true
    }

    @MainActor package func authorize(_ request: inout URLRequest) throws {
        guard !expired, let url = request.url, url.scheme == "https", url.user == nil, url.password == nil,
              url.port == nil, url.host == tunnel.origin.url.host, url.path.hasPrefix("/api/"),
              url.fragment == nil else { throw HubError.access }
        request.setValue(authorization, forHTTPHeaderField: "X-Tunnel-Authorization")
    }

    package struct PhoneAuthorization: Codable, Equatable, Sendable {
        let data: Data
        let binding: Data
        let issued, expires: Date
        let issuerExpires: Date?

        package static func binding(device: String, issuer: String) -> Data {
            Data(SHA256.hash(data: Data("\(device)|\(issuer)".utf8)))
        }

        // Expiry is only a retention hint from a paired issuer, not proof of authorization.
        package init(data: Data, binding: Data, now: Date = .now) {
            self.data = data
            self.binding = binding
            issued = now
            expires = Self.providerExpiry(data, issued: now) ?? now.addingTimeInterval(3600)
            issuerExpires = nil
        }

        package init(data: Data, binding: Data, issuerExpires: Date, now: Date = .now) throws {
            guard issuerExpires.timeIntervalSince1970.isFinite,
                  now < issuerExpires, issuerExpires <= now.addingTimeInterval(7 * 86_400) else { throw HubError.access }
            self.data = data
            self.binding = binding
            issued = now
            self.issuerExpires = issuerExpires
            expires = min(Self.providerExpiry(data, issued: now) ?? issuerExpires, issuerExpires)
        }

        private static func providerExpiry(_ data: Data, issued: Date) -> Date? {
            let parts = String(decoding: data, as: UTF8.self).split(separator: ".")
            struct Lifetime: Decodable { let exp: TimeInterval }
            if parts.count == 3, let payload = try? Data(webValue: String(parts[1])),
               let lifetime = try? JSONDecoder().decode(Lifetime.self, from: payload),
               lifetime.exp.isFinite, lifetime.exp <= issued.addingTimeInterval(7 * 86_400).timeIntervalSince1970 {
                return Date(timeIntervalSince1970: lifetime.exp)
            }
            return nil
        }

        package func valid(at now: Date = .now, remember: Bool = true) -> Bool {
            let hour = issued.addingTimeInterval(3600)
            // Old records kept a one-hour cap. Recover only the token's expiry, never a new issue time.
            let tokenExpiry = Self.providerExpiry(data, issued: issued)
            let actual: Date
            if let issuerExpires {
                guard issuerExpires.timeIntervalSince1970.isFinite,
                      issuerExpires <= issued.addingTimeInterval(7 * 86_400) else { return false }
                actual = min(tokenExpiry ?? issuerExpires, issuerExpires)
            } else {
                actual = tokenExpiry ?? min(expires, hour)
            }
            return issued <= now && now < (remember ? actual : min(actual, hour))
        }
    }
}
