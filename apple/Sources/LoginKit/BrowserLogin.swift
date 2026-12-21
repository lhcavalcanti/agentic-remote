import AgenticKit
import AppKit
import Observation

package struct LoginBrowser: Identifiable, Equatable, Sendable {
    package let id: String
    package let url: URL
    package var name: String { url.deletingPathExtension().lastPathComponent }

    @MainActor static func configuration() -> NSWorkspace.OpenConfiguration {
        let config = NSWorkspace.OpenConfiguration()
        config.allowsRunningApplicationSubstitution = false
        config.promptsUserIfNeeded = false
        return config
    }

    package init(id: String, url: URL) {
        self.id = id
        self.url = url
    }
}

package struct LoginBrowsers {
    package let installed: [LoginBrowser]
    package let standard: URL?

    package init(installed: [LoginBrowser], standard: URL?) {
        self.installed = installed
        self.standard = standard
    }

    @MainActor static func discover() -> Self {
        let workspace = NSWorkspace.shared
        let https = TunnelProvider.entra.verificationPage
        let handlers = Set(workspace.urlsForApplications(toOpen: https))
        // Some HTTPS handlers are terminals or link dispatchers, not browsers.
        let ids = ["com.apple.Safari", "com.microsoft.edgemac", "com.google.Chrome", "org.mozilla.firefox",
                   "com.brave.Browser", "company.thebrowser.Browser", "com.vivaldi.Vivaldi", "com.operasoftware.Opera",
                   "com.apple.SafariTechnologyPreview", "com.microsoft.edgemac.Beta", "com.microsoft.edgemac.Dev",
                   "com.microsoft.edgemac.Canary", "com.google.Chrome.beta", "com.google.Chrome.canary"]
        let apps = ids.compactMap { id -> LoginBrowser? in
            guard let url = workspace.urlForApplication(withBundleIdentifier: id), handlers.contains(url),
                  Bundle(url: url)?.bundleIdentifier == id else { return nil }
            return LoginBrowser(id: id, url: url)
        }
        return Self(installed: apps, standard: workspace.urlForApplication(toOpen: https))
    }
}

package enum LoginChoice: Equatable {
    case standard(URL), device(LoginBrowser)
}

package typealias LoginPrompt = @MainActor @Sendable (String) async throws -> Void

/// One profile visit and one Connect action. A retry never inherits a browser or code.
@MainActor @Observable
package final class BrowserLogin {
    package let provider: TunnelProvider
    package private(set) var choices: LoginBrowsers?
    package private(set) var problem: LoginIssue?
    package private(set) var code: String?
    package private(set) var browser: LoginBrowser?
    private let current: () -> Bool
    private let discover: () -> LoginBrowsers
    private let open: @MainActor (URL, URL, NSWorkspace.OpenConfiguration) async throws -> Void
    private var waiting: CheckedContinuation<LoginChoice, Error>?
    private var attempt: UUID?

    package init(provider: TunnelProvider, current: @escaping () -> Bool,
                 discover: @escaping @MainActor () -> LoginBrowsers = { .discover() },
                 open: @escaping @MainActor (URL, URL, NSWorkspace.OpenConfiguration) async throws -> Void = { page, app, config in
                     _ = try await NSWorkspace.shared.open([page], withApplicationAt: app, configuration: config)
                 }) {
        self.provider = provider
        self.current = current
        self.discover = discover
        self.open = open
    }

    private func browsers() -> LoginBrowsers {
        let apps = discover()
        return LoginBrowsers(installed: apps.installed, standard: provider == .entra ? apps.standard : nil)
    }

    package func choose(_ choice: LoginChoice) {
        guard let waiting, let choices, current() else { return }
        switch choice {
        case .standard(let handler): guard choices.standard == handler else { return }
        case .device(let app): guard choices.installed.contains(app) else { return }
        }
        self.choices = nil
        self.waiting = nil
        waiting.resume(returning: choice)
    }

    private func pick() async throws -> LoginChoice {
        try await withTaskCancellationHandler {
            try await withCheckedThrowingContinuation { continuation in
                guard !Task.isCancelled else { continuation.resume(throwing: CancellationError()); return }
                waiting = continuation
                choices = browsers()
            }
        } onCancel: {
            Task { @MainActor in self.cancel() }
        }
    }

    package func cancel() {
        attempt = nil
        choices = nil
        code = nil
        browser = nil
        waiting?.resume(throwing: CancellationError())
        waiting = nil
    }

    private func checkCurrent() throws {
        try Task.checkCancellation()
        guard current() else { throw LoginIssue.cancelled }
    }

    package func connect(chooseAccount: Bool,
                         request: @MainActor (LoginMode, LoginPrompt?) async throws -> TunnelGrant) async throws -> TunnelGrant {
        try await TunnelLoginFlow.connect(chooseAccount: chooseAccount) { interactive in
            try self.checkCurrent()
            guard interactive else { return try await request(.cached, nil) }
            while true {
                let choice = try await self.pick()
                try self.checkCurrent()
                self.problem = nil
                let id = UUID()
                self.attempt = id
                defer { self.attempt = nil; self.code = nil; self.browser = nil }
                do {
                    let grant: TunnelGrant
                    switch choice {
                    case .standard(let handler):
                        guard self.browsers().standard == handler else { throw LoginIssue.browser }
                        grant = try await request(.standard, nil)
                    case .device(let app):
                        guard self.browsers().installed.contains(app) else { throw LoginIssue.browser }
                        self.browser = app
                        grant = try await request(.device) { [weak self] code in
                            guard let self, self.attempt == id else { throw LoginIssue.cancelled }
                            try self.checkCurrent()
                            guard self.code == nil, self.provider.accepts(code: code) else { throw LoginIssue.prompt }
                            guard self.browsers().installed.contains(app) else { throw LoginIssue.browser }
                            self.code = code
                            let config = LoginBrowser.configuration()
                            do { try await self.open(self.provider.verificationPage, app.url, config) }
                            catch { throw LoginIssue.browser }
                            try self.checkCurrent()
                            guard self.attempt == id else { throw LoginIssue.cancelled }
                        }
                        guard self.code != nil else { throw LoginIssue.prompt }
                    }
                    try self.checkCurrent()
                    return grant
                } catch LoginIssue.browser {
                    try self.checkCurrent()
                    self.problem = .browser
                }
            }
        }
    }
}
