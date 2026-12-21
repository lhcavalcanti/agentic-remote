import AgenticKit
import AppKit
import Observation

/// The URL handler is app-wide, but only the active attempt can consume a callback.
@MainActor @Observable
package final class AccessBrowser {
    private let attempt: ManagedAuthorization
    private let discover: () -> [LoginBrowser]
    private let open: @MainActor (URL, URL, NSWorkspace.OpenConfiguration) async throws -> Void
    private var pending: CheckedContinuation<URL, Error>?
    package let installed: [LoginBrowser]
    package private(set) var browser: LoginBrowser?
    package var waiting: Bool { pending != nil }

    package init(attempt: ManagedAuthorization,
                 discover: @escaping @MainActor () -> [LoginBrowser] = { LoginBrowsers.discover().installed },
                 open: @escaping @MainActor (URL, URL, NSWorkspace.OpenConfiguration) async throws -> Void = { page, app, config in
                     _ = try await NSWorkspace.shared.open([page], withApplicationAt: app, configuration: config)
                 }) {
        self.attempt = attempt
        self.discover = discover
        self.installed = discover()
        self.open = open
    }

    package func authenticate() async throws -> URL {
        guard !installed.isEmpty, pending == nil, browser == nil else { throw HubError.managedBrowser }
        return try await withTaskCancellationHandler {
            try Task.checkCancellation()
            return try await withCheckedThrowingContinuation { pending = $0 }
        } onCancel: {
            Task { @MainActor [weak self] in self?.cancel() }
        }
    }

    package func choose(_ app: LoginBrowser) async {
        guard waiting, browser == nil, installed.contains(app) else { return }
        guard discover().contains(app) else { finish(.failure(HubError.managedBrowser)); return }
        browser = app
        do { try await open(attempt.url, app.url, LoginBrowser.configuration()) }
        catch { finish(.failure(HubError.managedBrowser)) }
    }

    @discardableResult package func receive(_ url: URL) -> Bool {
        guard waiting, browser != nil, attempt.matches(url) else { return false }
        finish(.success(url))
        return true
    }

    package func cancel() { finish(.failure(CancellationError())) }

    private func finish(_ result: Result<URL, Error>) {
        let continuation = pending
        pending = nil
        continuation?.resume(with: result)
    }
}
