import Foundation

package enum HubError: LocalizedError, Equatable {
    case invalidOrigin, access, malformed, changed, stale, offline, invalidInput, uncertain, response(Int), lanAccess, lanOffline
    case unsupportedTunnel, invalidAttachment, settingsConflict
    case readOnly, passiveUnavailable
    case organizationUnavailable, organizationNameTaken, organizationLimit
    case pairingGuardUnavailable, guardedActionUnavailable
    case managedSetup, managedCancelled, managedRefused, managedBrowser, managedOffline, gatewayChanged

    package var errorDescription: String? {
        switch self {
        case .gatewayChanged: "This hub now responds without sign-in. Verify its access policy before choosing Connect."
        case .managedSetup: "Cloudflare Access isn’t ready for native sign-in. Ask the hub owner to enable Managed OAuth and allow the app callback for public clients."
        case .managedCancelled: "Sign-in cancelled or expired. Choose Connect to try again."
        case .managedRefused: "Cloudflare Access expired or refused the request. Check your account and choose Connect again."
        case .managedBrowser: "Couldn’t open the sign-in browser. Check your browser and choose Connect again."
        case .managedOffline: "Can’t reach the sign-in service. Check your connection and choose Connect again."
        case .readOnly: "This connection is read-only."
        case .organizationUnavailable: "Update the hub to save this organization change safely. Nothing was retried."
        case .organizationNameTaken: "A category with this name already exists. Choose a different name."
        case .organizationLimit: "This hub already has 100 categories. Delete a category before creating another."
        case .pairingGuardUnavailable: "Update the hub to confirm this action against the selected computer pairing."
        case .guardedActionUnavailable: "This action is unavailable. Update the hub and owning computer, then refresh before trying again."
        case .passiveUnavailable: "This computer must be online, current and support passive reading. Update remote nodes to 1.15.1 or later."
        case .settingsConflict: "Hub settings changed. Review the latest defaults before applying your edit again."
        case .invalidAttachment: "Choose a supported non-empty file up to 25 MiB. Dev Tunnels allows 16 MB including upload framing."
        case .invalidOrigin: "Enter an HTTPS hub origin or an explicit localhost URL, without a path, login or query."
        case .access: "Sign-in required or access expired. Sign in for native access, or open Hub Web."
        case .unsupportedTunnel: "Use the complete HTTPS Dev Tunnels web URL with its port and region. Sign in in your browser, never in the app."
        case .lanAccess: "This private HTTP address requires access or redirects. Use the trusted HTTPS hub instead."
        case .lanOffline: "The local hub is unreachable. Check the address, network and macOS Local Network permission."
        case .malformed: "This is not a compatible Agentic Remote hub response."
        case .changed: "The computer pairing or session changed. Refresh before continuing."
        case .stale: "No current, verified hub snapshot. Refresh before sending."
        case .offline: "Could not reach the hub securely. Check the address and connection."
        case .invalidInput: "Check the selection, folder or message length."
        case .uncertain: "The hub did not confirm this request. Check the web app before sending again."
        case .response(let status): "The hub returned HTTP \(status)."
        }
    }

    var endsConnection: Bool {
        self == .access || self == .lanAccess || managedFailure
    }

    var managedFailure: Bool {
        [.managedSetup, .managedCancelled, .managedRefused, .managedBrowser, .managedOffline].contains(self)
    }
}

/// Unlike Origin, this type cannot be used for a web view, credentials or a browser link.
package struct PrivateLAN: Codable, Hashable, Sendable {
    package let url: URL

    package init(_ address: String) throws {
        let parts = address.dropFirst("http://".count).split(separator: ":", omittingEmptySubsequences: false)
        guard address.hasPrefix("http://"), parts.count == 2,
              let port = UInt16(parts[1]), port != 0, String(port) == parts[1] else { throw HubError.invalidOrigin }
        let octets = parts[0].split(separator: ".", omittingEmptySubsequences: false).compactMap { UInt8($0) }
        guard octets.count == 4, octets.map(String.init).joined(separator: ".") == parts[0],
              octets[0] == 10 || (octets[0] == 172 && (16...31).contains(octets[1])) ||
              (octets[0] == 192 && octets[1] == 168),
              let url = URL(string: address), url.absoluteString == address else { throw HubError.invalidOrigin }
        self.url = url
    }

    package init(from decoder: Decoder) throws {
        try self.init(decoder.singleValueContainer().decode(String.self))
    }

    package func encode(to encoder: Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(url.absoluteString)
    }

    package struct Approval: ~Copyable {
        let address: URL
        fileprivate init(address: URL) { self.address = address }
    }

    package func approval(for name: String, confirm: (String, PrivateLAN) -> Bool) -> Approval? {
        guard confirm(name, self) else { return nil }
        return Approval(address: url)
    }
}

package struct Origin: Hashable, Sendable {
    package let url: URL
    package init(_ input: String) throws {
        let value = input.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !value.contains(where: { $0.isWhitespace || $0.isNewline || "\\%".contains($0) }),
              var parts = URLComponents(string: value),
              let scheme = parts.scheme?.lowercased(), let host = parts.host?.lowercased(),
              !host.isEmpty, parts.user == nil, parts.password == nil,
              parts.query == nil, parts.fragment == nil, ["", "/"].contains(parts.path),
              scheme == "https" || (scheme == "http" && ["localhost", "127.0.0.1", "[::1]"].contains(host)),
              (1...65535).contains(parts.port ?? 1) else { throw HubError.invalidOrigin }
        parts.scheme = scheme
        parts.host = host
        parts.path = ""
        if parts.port == (scheme == "https" ? 443 : 80) { parts.port = nil }
        guard let url = parts.url, url.host == host else { throw HubError.invalidOrigin }
        self.url = url
    }

    package func link(_ key: Key? = nil) -> URL {
        guard let key else { return url }
        // URLSearchParams on the web interprets a literal + as a space.
        let query = "computer=\(Self.encode(key.computer))&session=\(Self.encode(key.session))"
        return URL(string: "\(url.absoluteString)/?\(query)")!
    }

    static func encode(_ value: String) -> String {
        value.addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "-._~"))) ?? ""
    }
}
