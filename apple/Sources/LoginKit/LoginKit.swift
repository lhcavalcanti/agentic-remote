import AgenticKit
import CryptoKit
import Foundation
import Security

package enum LoginIssue: String, LocalizedError {
    case service, invalidCLI, execution, timeout, signedOut, status, login, access, ports, grant, cancelled, connection
    case browser, prompt, deviceLogin, accountChanged

    package var offersAccountRetry: Bool { [.access, .status, .login, .deviceLogin, .prompt, .timeout].contains(self) }

    package var errorDescription: String? {
        switch self {
        case .service: "The signed login component is unavailable. Open the installed app again."
        case .invalidCLI: "Install Microsoft’s signed Dev Tunnels CLI from Homebrew, then reopen the app."
        case .execution: "macOS couldn’t start Microsoft’s Dev Tunnels CLI."
        case .timeout: "Sign-in timed out. Try again when ready."
        case .signedOut: "Sign in to Microsoft’s Dev Tunnels CLI."
        case .accountChanged: "The Dev Tunnels account changed. Check your account and choose Connect again."
        case .status: "Microsoft’s CLI didn’t confirm an account for the selected provider."
        case .login: "Sign-in didn’t finish. Check your browser and selected account provider."
        case .browser: "The browser changed or couldn’t open. Choose a browser again."
        case .prompt: "Couldn’t get a valid sign-in code from Dev Tunnels. Check your connection and try again."
        case .deviceLogin: "Code sign-in didn’t finish. Your organization may restrict device codes."
        case .access: "Couldn’t access this private tunnel. Check the URL and that your account has access."
        case .ports: "Couldn’t verify a single matching HTTP port. Check your account and the private tunnel."
        case .grant: "Microsoft didn’t grant access to this tunnel. Check that you’re using the owner account."
        case .cancelled: "Sign-in cancelled."
        case .connection: "Sign-in failed. Verify the account and hub URL."
        }
    }
}

package enum LoginMode: String, Sendable {
    case cached, standard, device
}

package enum TunnelLoginFlow {
    package struct Result: Codable, Sendable {
        package let token: Data
        package let account: Data?
    }

    @MainActor package static func connect(chooseAccount: Bool,
                                           request: @MainActor (_ interactive: Bool) async throws -> TunnelGrant) async throws -> TunnelGrant {
        try Task.checkCancellation()
        // Each signed XPC request is single-use. Only an explicitly signed-out CLI
        // may advance from the cached attempt to browser login without another click.
        if !chooseAccount {
            do { return try await request(false) }
            catch LoginIssue.signedOut { try Task.checkCancellation() }
        }
        return try await request(true)
    }

    package static func authorize(_ tunnel: DevTunnel, provider: TunnelProvider, mode: LoginMode,
                                  expected: Data? = nil,
                                  run: ([String], TimeInterval) throws -> (Int32, Data)) throws -> Result {
        guard mode != .standard || provider == .entra, expected == nil || mode == .cached else { throw LoginIssue.service }
        if mode != .cached {
            let (login, _) = try run(["user", "login", mode == .standard ? "--use-browser-auth" : "--use-device-code-auth",
                                      provider == .github ? "--github" : "--entra"], 150)
            guard login == 0 else { throw mode == .device ? LoginIssue.deviceLogin : LoginIssue.login }
        }
        func identity() throws -> Data? {
            struct Identity: Decodable { let username: String? }
            let (exitCode, data) = try run(["user", "show", "--json"], 12)
            guard let active = try TunnelProvider.read(data) else {
                throw mode == .cached ? LoginIssue.signedOut : LoginIssue.status
            }
            guard exitCode == 0 else { throw LoginIssue.status }
            guard active == provider else { throw expected == nil ? LoginIssue.status : LoginIssue.accountChanged }
            // Only an answer naming another account changes it; one that can't be read is a failed read.
            guard let answer = try? JSONDecoder().decode(Identity.self, from: data) else { throw LoginIssue.status }
            guard let user = answer.username,
                  (1...320).contains(user.utf8.count), !user.contains(where: \.isWhitespace) else {
                guard expected == nil else { throw LoginIssue.status }
                return nil
            }
            let scope = "shared-cli-v1|\(provider.rawValue)|\(tunnel.origin.url.absoluteString)|\(user)"
            let account = Data(SHA256.hash(data: Data(scope.utf8)))
            guard expected == nil || expected == account else { throw LoginIssue.accountChanged }
            return account
        }
        let account = try identity()
        let (showCode, summary) = try run(["show", tunnel.qualifiedID, "--json"], 12)
        guard showCode == 0 else { throw LoginIssue.access }
        try PortCheck.verify(summary, tunnel: tunnel)
        guard try identity() == account else { throw LoginIssue.accountChanged }
        let (code, output) = try run(["token", tunnel.qualifiedID, "--scopes", "connect", "--json"], 12)
        guard code == 0 else { throw LoginIssue.access }
        guard try identity() == account else { throw LoginIssue.accountChanged }
        return Result(token: try PortCheck.connectGrant(output), account: account)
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
        guard let details = try? JSONDecoder().decode(Details.self, from: data) else { throw LoginIssue.status }
        guard details.tunnel.tunnelId == tunnel.qualifiedID else { throw LoginIssue.ports }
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
        // No ports names no other port: an incomplete answer, retried.
        guard !ports.isEmpty else { throw LoginIssue.status }
        let parts = tunnel.qualifiedID.split(separator: ".")
        guard ports.count == 1, let only = ports.first, only.portNumber == tunnel.port,
              ["http", "https", "auto"].contains(only.protocol.lowercased()),
              only.tunnelId.map({ $0 == parts[0] || $0 == tunnel.qualifiedID }) ?? true,
              only.clusterId.map({ $0 == parts[1] }) ?? true else { throw LoginIssue.ports }
    }
}

@objc(AgenticTunnelLogin)
package protocol TunnelLoginProtocol {
    func authorize(_ origin: String, provider: String, mode: String, expected: Data?,
                   reply: @escaping @Sendable (String, Data?) -> Void)
}

@objc(AgenticDevicePrompt)
package protocol DevicePromptProtocol: Sendable {
    func present(_ code: String, reply: @escaping @Sendable (Bool) -> Void)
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
