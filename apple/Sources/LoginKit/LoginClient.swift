import AgenticKit
import Foundation

package final class PromptReceiver: NSObject, DevicePromptProtocol, Sendable {
    private let receive: @MainActor @Sendable (String) async -> Bool

    package init(_ receive: @escaping @MainActor @Sendable (String) async -> Bool) { self.receive = receive }

    package func present(_ code: String, reply: @escaping @Sendable (Bool) -> Void) {
        Task { @MainActor in reply(await receive(code)) }
    }
}

@MainActor
package final class LoginClient {
    private var channel: NSXPCConnection?
    private var waiting: CheckedContinuation<Data, Error>?
    private var timer: Task<Void, Never>?

    package init() {}

    package func request(_ tunnel: DevTunnel, provider: TunnelProvider, mode: LoginMode,
                         prompt: LoginPrompt?, expected: Data? = nil) async throws -> TunnelGrant {
        guard waiting == nil, let id = Bundle.main.bundleIdentifier,
              (mode == .device) == (prompt != nil) else { throw LoginIssue.service }
        let url = Bundle.main.bundleURL.appending(path: "Contents/XPCServices/TunnelLogin.xpc")
        let name = id + ".TunnelLogin"
        let requirement = try Signature.peer(url, identifier: name)
        let client = NSXPCConnection(serviceName: name)
        client.setCodeSigningRequirement(requirement)
        client.remoteObjectInterface = NSXPCInterface(with: TunnelLoginProtocol.self)
        if let prompt {
            client.exportedInterface = NSXPCInterface(with: DevicePromptProtocol.self)
            client.exportedObject = PromptReceiver { [weak self] code in
                guard let self, self.waiting != nil else { return false }
                self.timer?.cancel()
                self.startTimer(seconds: 210, issue: .timeout)
                do { try await prompt(code); return self.waiting != nil }
                catch { self.finish(.failure(error)); return false }
            }
        }
        client.interruptionHandler = { @Sendable [weak self] in Task { @MainActor in self?.finish(.failure(LoginIssue.service)) } }
        client.invalidationHandler = { @Sendable [weak self] in Task { @MainActor in self?.finish(.failure(LoginIssue.service)) } }
        channel = client
        client.activate()
        let value: Data = try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { continuation in
                waiting = continuation
                guard !Task.isCancelled else { cancel(); return }
                startTimer(seconds: mode == .device ? 30 : mode == .cached ? 45 : 210,
                           issue: mode == .device ? .prompt : .timeout)
                let proxy = client.remoteObjectProxyWithErrorHandler { @Sendable [weak self] _ in
                    Task { @MainActor in self?.finish(.failure(LoginIssue.service)) }
                }
                guard let service = proxy as? TunnelLoginProtocol else { finish(.failure(LoginIssue.service)); return }
                service.authorize(tunnel.origin.url.absoluteString, provider: provider.rawValue, mode: mode.rawValue, expected: expected) {
                    [weak self] status, data in
                    Task { @MainActor in
                        if let issue = LoginIssue(rawValue: status) { self?.finish(.failure(issue)) }
                        else if status == "ok", let data { self?.finish(.success(data)) }
                        else { self?.finish(.failure(LoginIssue.service)) }
                    }
                }
            }
        } onCancel: {
            Task { @MainActor in self.cancel() }
        }
        try Task.checkCancellation()
        let result = try PropertyListDecoder().decode(TunnelLoginFlow.Result.self, from: value)
        guard expected == nil || result.account == expected else { throw LoginIssue.accountChanged }
        return try TunnelGrant(tunnel, data: result.token, account: result.account)
    }

    package func cancel() { finish(.failure(LoginIssue.cancelled)) }

    private func startTimer(seconds: Int, issue: LoginIssue) {
        timer = Task {
            do { try await Task.sleep(for: .seconds(seconds)) } catch { return }
            finish(.failure(issue))
        }
    }

    private func finish(_ result: Result<Data, Error>) {
        guard let continuation = waiting else { return }
        waiting = nil
        timer?.cancel()
        timer = nil
        channel?.invalidate()
        channel = nil
        continuation.resume(with: result)
    }
}
