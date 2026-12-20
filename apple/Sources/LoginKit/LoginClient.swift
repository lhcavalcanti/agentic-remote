import AgenticKit
import Foundation

@MainActor
package final class LoginClient {
    private var channel: NSXPCConnection?
    private var waiting: CheckedContinuation<Data, Error>?
    private var timer: Task<Void, Never>?

    package init() {}

    package func request(_ tunnel: DevTunnel, provider: TunnelProvider, interactive: Bool) async throws -> TunnelGrant {
        guard waiting == nil, let id = Bundle.main.bundleIdentifier else { throw LoginIssue.service }
        let url = Bundle.main.bundleURL.appending(path: "Contents/XPCServices/TunnelLogin.xpc")
        let name = id + ".TunnelLogin"
        let requirement = try Signature.peer(url, identifier: name)
        let client = NSXPCConnection(serviceName: name)
        client.setCodeSigningRequirement(requirement)
        client.remoteObjectInterface = NSXPCInterface(with: TunnelLoginProtocol.self)
        client.interruptionHandler = { @Sendable [weak self] in Task { @MainActor in self?.finish(.failure(LoginIssue.service)) } }
        client.invalidationHandler = { @Sendable [weak self] in Task { @MainActor in self?.finish(.failure(LoginIssue.service)) } }
        channel = client
        client.activate()
        let value: Data = try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { continuation in
                waiting = continuation
                guard !Task.isCancelled else { cancel(); return }
                timer = Task {
                    do { try await Task.sleep(for: .seconds(interactive ? 210 : 45)) } catch { return }
                    finish(.failure(LoginIssue.timeout))
                }
                let proxy = client.remoteObjectProxyWithErrorHandler { @Sendable [weak self] _ in
                    Task { @MainActor in self?.finish(.failure(LoginIssue.service)) }
                }
                guard let service = proxy as? TunnelLoginProtocol else { finish(.failure(LoginIssue.service)); return }
                service.authorize(tunnel.origin.url.absoluteString, provider: provider.rawValue, interactive: interactive) {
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
        return try TunnelGrant(tunnel, data: value)
    }

    package func cancel() { finish(.failure(LoginIssue.cancelled)) }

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
