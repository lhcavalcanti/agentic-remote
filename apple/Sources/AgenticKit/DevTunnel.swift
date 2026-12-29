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
    package var description: String { "<private tunnel authorization>" }
    package var debugDescription: String { description }

    package static func accepts(_ text: String) -> Bool {
        (1...16384).contains(text.utf8.count) && text.wholeMatch(of: /[A-Za-z0-9._~+\/-]+=*/) != nil
    }

    package init(_ tunnel: DevTunnel, data: Data, account: Data? = nil, pairing: PhoneAuthorization? = nil) throws {
        guard let text = String(data: data, encoding: .utf8), Self.accepts(text) else { throw HubError.access }
        self.tunnel = tunnel
        value = data
        self.account = account
        self.pairing = pairing
    }

    var saved: NativeAuthorization? {
        if let pairing { return .phone(pairing) }
        if let account { return .cli(account) }
        return nil
    }

    @MainActor package func authorizeEvents(_ request: inout URLRequest) throws {
        guard pairing?.valid() != false, let host = tunnel.origin.url.host, request.httpMethod == "GET",
              request.url?.absoluteString == "wss://" + host + EventFeed.suffix else { throw HubError.access }
        request.setValue("tunnel " + String(decoding: value, as: UTF8.self), forHTTPHeaderField: "X-Tunnel-Authorization")
    }

    /// Only an expired pairing refuses the saved grant itself.
    var expired: Bool { pairing?.valid() == false }

    package func authorize(_ request: inout URLRequest) throws {
        guard pairing?.valid() != false, let url = request.url, url.scheme == "https", url.user == nil, url.password == nil,
              url.port == nil, url.host == tunnel.origin.url.host, url.path.hasPrefix("/api/"),
              url.fragment == nil else { throw HubError.access }
        request.setValue("tunnel " + String(decoding: value, as: UTF8.self), forHTTPHeaderField: "X-Tunnel-Authorization")
    }

    package struct PhoneAuthorization: Codable, Sendable {
        let data: Data
        let binding: Data
        let issued, expires: Date

        package static func binding(device: String, issuer: String) -> Data {
            Data(SHA256.hash(data: Data("\(device)|\(issuer)".utf8)))
        }

        // Only the paired issuer can supply this grant. A provider expiry can
        // shorten local retention, never extend it or establish authorization.
        package init(data: Data, binding: Data, now: Date = .now) {
            self.data = data
            self.binding = binding
            issued = now
            let limit = now.addingTimeInterval(3600)
            let parts = String(decoding: data, as: UTF8.self).split(separator: ".")
            struct Lifetime: Decodable { let exp: TimeInterval }
            if parts.count == 3, let payload = try? Data(webValue: String(parts[1])),
               let lifetime = try? JSONDecoder().decode(Lifetime.self, from: payload) {
                expires = min(limit, Date(timeIntervalSince1970: lifetime.exp))
            } else {
                expires = limit
            }
        }

        package func valid(at now: Date = .now) -> Bool { issued <= now && now < expires }
    }
}
