import AgenticKit
import Foundation
import Security

package enum LoginIssue: String, LocalizedError {
    case service, invalidCLI, execution, timeout, status, login, ports, grant, cancelled

    package var errorDescription: String? {
        switch self {
        case .service: "The signed login component is unavailable. Open the installed app again."
        case .invalidCLI: "Install Microsoft’s signed Dev Tunnels CLI from Homebrew, then reopen the app."
        case .execution: "macOS couldn’t start Microsoft’s Dev Tunnels CLI."
        case .timeout: "Sign-in timed out. Try again when ready."
        case .status: "Microsoft’s CLI didn’t confirm an active account."
        case .login: "Sign-in didn’t finish. Check your browser and selected account provider."
        case .ports: "Couldn’t verify a single matching HTTP port. Check your account and the private tunnel."
        case .grant: "Microsoft didn’t grant access to this tunnel. Check that you’re using the owner account."
        case .cancelled: "Sign-in cancelled."
        }
    }
}

extension TunnelProvider {
    package static func read(_ data: Data) throws -> TunnelProvider? {
        struct Account: Decodable { let status: String; let provider: String? }
        guard let account = try? JSONDecoder().decode(Account.self, from: data) else { throw LoginIssue.status }
        switch account.status.lowercased() {
        case "not logged in", "login expired", "expired": return nil
        case "logged in":
            switch account.provider?.lowercased() {
            case "github": return .github
            case "aad", "entra", "microsoft", "microsoft entra id", "azure active directory": return .entra
            default: throw LoginIssue.status
            }
        default: throw LoginIssue.status
        }
    }
}

package enum PortCheck {
    private struct Port: Decodable {
        let portNumber: UInt16
        let `protocol`: String
        let tunnelId, clusterId: String?
    }
    private struct Details: Decodable {
        struct Tunnel: Decodable { let tunnelId: String; let ports: [Port] }
        let tunnel: Tunnel
    }
    package static func verify(_ data: Data, tunnel: DevTunnel) throws {
        guard let details = try? JSONDecoder().decode(Details.self, from: data),
              details.tunnel.tunnelId == tunnel.qualifiedID else { throw LoginIssue.ports }
        try validate(details.tunnel.ports, tunnel: tunnel)
    }

    package static func connectGrant(_ data: Data) throws -> Data {
        struct Result: Decodable { let token: String; let scope: String?; let scopes: [String]? }
        guard let value = try? JSONDecoder().decode(Result.self, from: data),
              value.scope == nil || value.scope == "connect",
              value.scopes == nil || value.scopes == ["connect"],
              TunnelGrant.accepts(value.token) else { throw LoginIssue.grant }
        return Data(value.token.utf8)
    }

    private static func validate(_ ports: [Port], tunnel: DevTunnel) throws {
        let parts = tunnel.qualifiedID.split(separator: ".")
        guard ports.count == 1, let only = ports.first, only.portNumber == tunnel.port,
              ["http", "https", "auto"].contains(only.protocol.lowercased()),
              only.tunnelId.map({ $0 == parts[0] || $0 == tunnel.qualifiedID }) ?? true,
              only.clusterId.map({ $0 == parts[1] }) ?? true else { throw LoginIssue.ports }
    }
}

@objc(AgenticTunnelLogin)
package protocol TunnelLoginProtocol {
    func authorize(_ origin: String, provider: String, interactive: Bool,
                   reply: @escaping @Sendable (String, Data?) -> Void)
}

package enum Signature {
    package static func validate(_ url: URL, rule: String) throws -> [String: Any] {
        var code: SecStaticCode?
        var requirement: SecRequirement?
        var info: CFDictionary?
        let flags = SecCSFlags(rawValue: kSecCSStrictValidate | kSecCSCheckAllArchitectures)
        guard SecStaticCodeCreateWithPath(url as CFURL, [], &code) == errSecSuccess, let code,
              SecRequirementCreateWithString(rule as CFString, [], &requirement) == errSecSuccess, let requirement,
              SecStaticCodeCheckValidity(code, flags, requirement) == errSecSuccess,
              SecCodeCopySigningInformation(code, [], &info) == errSecSuccess,
              let values = info as? [String: Any] else { throw LoginIssue.service }
        return values
    }

    package static func peer(_ url: URL, identifier: String) throws -> String {
        let allowed = ["local.lcavalcanti.agentic-remote.mac", "local.lcavalcanti.agentic-remote.preview5"]
        guard allowed.contains(where: { identifier == $0 || identifier == $0 + ".TunnelLogin" }) else {
            throw LoginIssue.service
        }
        let rule = "identifier \"\(identifier)\""
        let info = try validate(url, rule: rule)
        guard let digest = info[kSecCodeInfoUnique as String] as? Data, !digest.isEmpty else { throw LoginIssue.service }
        return rule + " and cdhash H\"" + digest.map { String(format: "%02x", $0) }.joined() + "\""
    }
}
