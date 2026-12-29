import AgenticKit
import Foundation
import HubWeb
import LoginKit

@MainActor
func browserChecks(_ grant: TunnelGrant) async throws {
    let edge = LoginBrowser(id: "com.microsoft.edgemac", url: URL(filePath: "/Fixture/Microsoft Edge.app"))
    let safari = LoginBrowser(id: "com.apple.Safari", url: URL(filePath: "/Fixture/Safari.app"))
    let chrome = LoginBrowser(id: "com.google.Chrome", url: URL(filePath: "/Fixture/Google Chrome.app"))
    let apps = [edge, safari, chrome]
    let catalog = LoginBrowsers(installed: apps, standard: edge.url)
    let model = ProfileSession(defaults: nil)
    var profile = model.active
    profile.origin = grant.tunnel.origin
    let github = "https://github.com/login/device"
    let microsoft = "https://microsoft.com/devicelogin"
    let pipe = Pipe()
    let writer = pipe.fileHandleForWriting
    let ready = DispatchSemaphore(value: 0)
    DispatchQueue.global().async {
        writer.write(Data("Open https://github.com/login/device and enter code ABCD-2345 to continue.\n".utf8))
        guard ready.wait(timeout: .now() + 3) == .success else {
            print("FAIL helper waited for CLI exit before delivering the device prompt")
            exit(1)
        }
        writer.closeFile()
    }
    var streamed = DevicePrompt(provider: .github)
    try streamed.read(from: pipe.fileHandleForReading) { code in
        precondition(code == "ABCD-2345")
        ready.signal()
    }
    precondition(streamed.delivered)
    print("PASS live device prompt before CLI exit")
    for (provider, page, code) in [(TunnelProvider.github, github, "ABCD-2345"), (.entra, microsoft, "ABCD12345")] {
        let line = "To sign in, use a web browser to open the page \(page) and enter the code \(code) to authenticate.\r\n"
        var prompt = DevicePrompt(provider: provider)
        var received = [String]()
        for byte in (line + line).utf8 {
            if let value = try prompt.consume(Data([byte])) { received.append(value) }
        }
        precondition(received == [code])
        let banner = "CLI update: https://example.org/news\n"
        let warning = "Warning: open https://example.org/help for details.\n"
        let codeFirst = warning + "Your one-time code: \(code)\n"
        var split = DevicePrompt(provider: provider)
        let partial: String?
        do { partial = try split.consume(Data(codeFirst.utf8)) }
        catch LoginIssue.prompt {
            print("FAIL rejected a code-first prompt before its verification page arrived")
            exit(1)
        }
        let verified = try split.consume(Data("Open \(page)\n".utf8))
        precondition(partial == nil && verified == code)
        var partialURL = DevicePrompt(provider: provider)
        let pending = try partialURL.consume(Data("Enter code \(code) at \(page.dropLast())".utf8))
        let complete = try partialURL.consume(Data("\(page.suffix(1))\n".utf8))
        precondition(pending == nil && complete == code)
        for instruction in [banner + line, "Open \(page). Enter the code: \(code).\n",
                            "Open \(page)\nEnter the code \(code) to continue.\n",
                            "Open \(page)\nEnter the code: \(code)\n" + banner,
                            "Browse to \(page)\nand enter the code: \(code)\n" + banner,
                            codeFirst + "Open \(page)\n",
                            "Your one-time code: \(code)\nOpen \(page)\n"] {
            var parser = DevicePrompt(provider: provider)
            guard (try? parser.consume(Data(instruction.utf8))) == code else {
                print("FAIL missed a valid prompt after a banner, punctuation or line break")
                exit(1)
            }
        }
        for invalid in [line.replacingOccurrences(of: page, with: provider == .github ? microsoft : github),
                        "Open https://example.org/login and enter the code \(code) to continue.\nOpen \(page)\n",
                        "Help: \(page)\nOpen https://example.org/login and enter the code \(code) to continue.\n",
                        line.replacingOccurrences(of: page, with: page + "?next=other"),
                        line.replacingOccurrences(of: page, with: "https://example.org/\(page)")] {
            var wrong = DevicePrompt(provider: provider)
            do {
                _ = try wrong.consume(Data(invalid.utf8))
                print("FAIL complete unsupported verification destination did not fail immediately")
                exit(1)
            } catch LoginIssue.prompt {}
        }
        for invalid in [codeFirst + "Open https://example.org/login\n",
                        line.replacingOccurrences(of: code, with: code + "0123456789012345"),
                        line.replacingOccurrences(of: code, with: "invalid.private.value")] {
            var wrong = DevicePrompt(provider: provider)
            let value = try? wrong.consume(Data(invalid.utf8))
            precondition(value == nil)
        }
        for app in apps {
            var routes = [(URL, URL)]()
            let login = BrowserLogin(provider: provider, current: { true }, discover: { catalog }) { page, browser, config in
                guard !config.allowsRunningApplicationSubstitution, !config.promptsUserIfNeeded else {
                    print("FAIL macOS may substitute a different application for the chosen browser")
                    exit(1)
                }
                routes.append((page, browser))
            }
            var modes = [LoginMode]()
            let task = Task {
                try await login.connect(chooseAccount: app == edge) { mode, show in
                    modes.append(mode)
                    if mode == .cached { throw LoginIssue.signedOut }
                    guard mode == .device, let show else { preconditionFailure("missing prompt") }
                    try await show(code)
                    precondition(login.code == code)
                    return grant
                }
            }
            await waitForChoices(login)
            precondition(routes.isEmpty && modes == (app == edge ? [] : [.cached]))
            precondition(login.choices?.standard == (provider == .entra ? edge.url : nil))
            login.choose(.device(app))
            login.choose(.device(edge))
            let result = try await task.value
            precondition(result.tunnel == grant.tunnel && login.code == nil && login.choices == nil)
            precondition(routes.count == 1 && routes[0].0.absoluteString == page && routes[0].1 == app.url)
            profile.tunnelProvider = provider
            try model.apply(.save(profile, connect: true), from: model.ticket)
            try model.finishTunnel(result, from: model.ticket)
            precondition(model.web == nil && model.guide == nil && model.space.tunnelConnected)
            // Disconnect synchronously, before the queued native refresh can make any request.
            try model.apply(.disconnect, from: model.ticket)
            precondition(!model.space.tunnelConnected)
        }
    }
    let silent = BrowserLogin(provider: .github, current: { true }, discover: { preconditionFailure("silent picker") },
                              open: { _, _, _ in preconditionFailure("silent launch") })
    _ = try await silent.connect(chooseAccount: false) { mode, show in
        precondition(mode == .cached && show == nil)
        return grant
    }
    var available = catalog
    let chromium = URL(filePath: "/Fixture/Chromium.app")
    let direct = BrowserLogin(provider: .entra, current: { true }, discover: { available },
                              open: { _, _, _ in preconditionFailure("direct login opened verification") })
    let standard = Task {
        try await direct.connect(chooseAccount: true) { mode, show in
            precondition(mode == .standard && show == nil && available.standard == chromium)
            return grant
        }
    }
    await waitForChoices(direct)
    available = LoginBrowsers(installed: [], standard: chromium)
    direct.choose(.standard(edge.url))
    await waitForChoices(direct)
    guard direct.problem == .browser, direct.choices?.standard == chromium, direct.choices?.installed.isEmpty == true else {
        print("FAIL an unlisted default handler lost standard Microsoft sign-in")
        exit(1)
    }
    direct.choose(.standard(chromium))
    _ = try await standard.value
    available = catalog

    var current = true
    var attempts = 0
    var launches = 0
    var oldPrompt: LoginPrompt?
    let retry = BrowserLogin(provider: .github, current: { current }, discover: { available }) { _, _, _ in
        launches += 1
        throw LoginIssue.browser
    }
    let failed = Task {
        try await retry.connect(chooseAccount: true) { mode, show in
            guard mode == .device, let show else { preconditionFailure("unexpected fallback") }
            attempts += 1
            oldPrompt = show
            try await show("ABCD-2345")
            return grant
        }
    }
    await waitForChoices(retry)
    retry.choose(.standard(safari.url))
    precondition(attempts == 0)
    available = LoginBrowsers(installed: [chrome], standard: chrome.url)
    retry.choose(.device(safari))
    await waitForChoices(retry)
    precondition(retry.problem == .browser && retry.choices?.installed == [chrome] && attempts == 0)
    retry.choose(.device(chrome))
    await waitForChoices(retry)
    precondition(retry.problem == .browser && retry.code == nil && attempts == 1 && launches == 1)
    failed.cancel()
    do { _ = try await failed.value; preconditionFailure("picker did not cancel") }
    catch is CancellationError {}
    guard let oldPrompt else { preconditionFailure("missing callback") }
    do { try await oldPrompt("ABCD-2345"); preconditionFailure("late code accepted") }
    catch LoginIssue.cancelled {}
    precondition(launches == 1 && retry.code == nil)

    let stale = BrowserLogin(provider: .github, current: { current }, discover: { catalog },
                             open: { _, _, _ in preconditionFailure("stale visit launched") })
    let staleTask = Task {
        try await stale.connect(chooseAccount: true) { _, show in
            current = false
            try await show?("ABCD-2345")
            return grant
        }
    }
    await waitForChoices(stale)
    stale.choose(.device(chrome))
    do { _ = try await staleTask.value; preconditionFailure("stale visit completed") }
    catch LoginIssue.cancelled {}
    precondition(stale.code == nil)
    let aborted = BrowserLogin(provider: .github, current: { true }, discover: { catalog },
                               open: { _, _, _ in preconditionFailure("unexpected launch") })
    let cancelled = Task {
        try await aborted.connect(chooseAccount: true) { _, _ in preconditionFailure("cancel started a request") }
    }
    await waitForChoices(aborted)
    aborted.cancel()
    aborted.choose(.device(chrome))
    do { _ = try await cancelled.value; preconditionFailure("accepted cancelled picker") }
    catch is CancellationError {}
    let missing = BrowserLogin(provider: .github, current: { true }, discover: { catalog },
                               open: { _, _, _ in preconditionFailure("invalid prompt launched") })
    let noPrompt = Task {
        try await missing.connect(chooseAccount: true) { _, _ in grant }
    }
    await waitForChoices(missing)
    missing.choose(.device(edge))
    do { _ = try await noPrompt.value; preconditionFailure("accepted missing prompt") }
    catch LoginIssue.prompt {}
    try await XPCChecks.promptRoundTrip()
    print("PASS device prompts, explicit browser routing, standard Microsoft, silent, stale and cancelled login")
}

@MainActor private func waitForChoices(_ login: BrowserLogin) async {
    for _ in 0..<1_000 {
        if login.choices != nil { return }
        await Task.yield()
    }
    preconditionFailure("browser choices did not appear")
}

private enum XPCChecks {
    private final class PromptLoopback: NSObject, NSXPCListenerDelegate, TunnelLoginProtocol {
        func listener(_ listener: NSXPCListener, shouldAcceptNewConnection connection: NSXPCConnection) -> Bool {
            connection.exportedInterface = NSXPCInterface(with: TunnelLoginProtocol.self)
            connection.exportedObject = self
            connection.remoteObjectInterface = NSXPCInterface(with: DevicePromptProtocol.self)
            connection.activate()
            return true
        }

        func authorize(_ origin: String, provider: String, mode: String, expected: Data?, reply: @escaping @Sendable (String, Data?) -> Void) {
            guard mode == "device", provider == "github",
                  let receiver = NSXPCConnection.current()?.remoteObjectProxy as? DevicePromptProtocol else {
                reply("service", nil)
                return
            }
            receiver.present("ABCD-2345") { ok in reply(ok ? "ok" : "cancelled", nil) }
        }
    }

    @MainActor static func promptRoundTrip() async throws {
        let listener = NSXPCListener.anonymous()
        let service = PromptLoopback()
        listener.delegate = service
        listener.activate()
        let client = NSXPCConnection(listenerEndpoint: listener.endpoint)
        defer { client.invalidate(); listener.invalidate(); withExtendedLifetime(service) {} }
        client.remoteObjectInterface = NSXPCInterface(with: TunnelLoginProtocol.self)
        client.exportedInterface = NSXPCInterface(with: DevicePromptProtocol.self)
        var count = 0
        client.exportedObject = PromptReceiver { code in
            count += 1
            return code == "ABCD-2345" && count == 1
        }
        client.activate()
        for expected in ["ok", "cancelled"] {
            let status: String = try await withCheckedThrowingContinuation { continuation in
                let proxy = client.remoteObjectProxyWithErrorHandler { error in continuation.resume(throwing: error) }
                guard let remote = proxy as? TunnelLoginProtocol else { preconditionFailure("missing service proxy") }
                remote.authorize("https://fixture.invalid", provider: "github", mode: "device", expected: nil) { value, _ in
                    continuation.resume(returning: value)
                }
            }
            precondition(status == expected)
        }
        print("PASS anonymous XPC prompt round trip and rejected acknowledgement")
    }
}
