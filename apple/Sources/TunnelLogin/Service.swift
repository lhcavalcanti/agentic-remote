import AgenticKit
import Foundation
import LoginKit
import Security
import Synchronization
import OSLog

private final class Service: NSObject, TunnelLoginProtocol, Sendable {
    private let used = Mutex(false)
    private let cancelled = Mutex(false)
    private let child = Mutex<Process?>(nil)

    func cancel() {
        cancelled.withLock { $0 = true }
        child.withLock { if let task = $0, task.isRunning { task.terminate() } }
    }

    private func cli() throws -> URL {
        let url = URL(fileURLWithPath: "/opt/homebrew/bin/devtunnel").resolvingSymlinksInPath()
        let rule = "anchor apple generic and certificate leaf[subject.OU] = \"UBF8T346G9\" and certificate leaf[field.1.2.840.113635.100.6.1.13] exists"
        guard url.path.hasPrefix("/opt/homebrew/Caskroom/devtunnel/"), url.lastPathComponent == "osx-arm64-devtunnel",
              let info = try? Signature.validate(url, rule: rule),
              let name = info[kSecCodeInfoIdentifier as String] as? String, name.hasPrefix("devtunnel-")
        else { throw LoginIssue.invalidCLI }
        return url
    }

    private func present(_ code: String, to receiver: any DevicePromptProtocol) throws {
        guard !cancelled.withLock({ $0 }) else { throw LoginIssue.cancelled }
        let finished = DispatchSemaphore(value: 0)
        let accepted = Mutex(false)
        receiver.present(code) { success in
            accepted.withLock { $0 = success }
            finished.signal()
        }
        // Never advance to account and access checks before the app acknowledges the launch.
        guard finished.wait(timeout: .now() + 15) == .success, accepted.withLock({ $0 }) else {
            throw LoginIssue.browser
        }
    }

    private func run(_ arguments: [String], deadline: TimeInterval, provider: TunnelProvider,
                     receiver: (any DevicePromptProtocol)?) throws -> (Int32, Data) {
        let task = Process()
        task.executableURL = try cli()
        task.arguments = arguments
        task.environment = ["PATH": "/usr/bin:/bin", "HOME": NSHomeDirectory(), "TMPDIR": NSTemporaryDirectory(),
                            "LANG": "en_US.UTF-8", "NO_COLOR": "1", "DOTNET_EnableDiagnostics": "0"]
        let pipe = Pipe()
        task.standardInput = FileHandle.nullDevice
        task.standardOutput = pipe
        task.standardError = receiver != nil || arguments == ["user", "show", "--json"] ? pipe : FileHandle.nullDevice
        try child.withLock { child in
            guard !cancelled.withLock({ $0 }) else { throw LoginIssue.cancelled }
            do { try task.run() } catch { throw LoginIssue.execution }
            child = task
        }
        defer {
            if task.isRunning { task.terminate() }
            child.withLock { $0 = nil }
        }
        pipe.fileHandleForWriting.closeFile()
        let timeout = DispatchWorkItem { if task.isRunning { task.terminate() } }
        DispatchQueue.global().asyncAfter(deadline: .now() + deadline, execute: timeout)
        defer { timeout.cancel(); pipe.fileHandleForReading.closeFile() }
        var prompt = DevicePrompt(provider: provider)
        var data = Data()
        if let receiver {
            try prompt.read(from: pipe.fileHandleForReading) { try present($0, to: receiver) }
        } else {
            while let block = try pipe.fileHandleForReading.read(upToCount: 8192), !block.isEmpty {
                guard data.count + block.count <= 256 * 1024 else { throw LoginIssue.execution }
                data.append(block)
            }
        }
        task.waitUntilExit()
        if task.terminationStatus == 0, receiver != nil, !prompt.delivered { throw LoginIssue.prompt }
        return (task.terminationStatus, data)
    }

    func authorize(_ origin: String, provider: String, mode: String,
                   reply: @escaping @Sendable (String, Data?) -> Void) {
        guard used.withLock({ if $0 { return false }; $0 = true; return true }) else {
            reply(LoginIssue.service.rawValue, nil)
            return
        }
        let receiver: (any DevicePromptProtocol)?
        if mode == LoginMode.device.rawValue {
            let proxy = NSXPCConnection.current()?.remoteObjectProxyWithErrorHandler { [weak self] _ in self?.cancel() }
            guard let prompt = proxy as? DevicePromptProtocol else { reply(LoginIssue.service.rawValue, nil); return }
            receiver = prompt
        } else { receiver = nil }
        DispatchQueue.global(qos: .userInitiated).async {
            self.request(origin, provider: provider, mode: mode, receiver: receiver, reply: reply)
        }
    }

    private func request(_ origin: String, provider: String, mode: String, receiver: (any DevicePromptProtocol)?,
                         reply: @escaping @Sendable (String, Data?) -> Void) {
        do {
            guard let tunnel = try Origin(origin).tunnel, let account = TunnelProvider(rawValue: provider),
                  let mode = LoginMode(rawValue: mode)
            else { throw LoginIssue.service }
            let grant = try TunnelLoginFlow.authorize(tunnel, provider: account, mode: mode) { arguments, deadline in
                try self.run(arguments, deadline: deadline, provider: account,
                             receiver: arguments.contains("--use-device-code-auth") ? receiver : nil)
            }
            guard !cancelled.withLock({ $0 }) else { throw LoginIssue.cancelled }
            reply("ok", grant)
        } catch let issue as LoginIssue { reply(issue.rawValue, nil) }
        catch { reply(LoginIssue.execution.rawValue, nil) }
    }
}

private final class Listener: NSObject, NSXPCListenerDelegate {
    func listener(_ listener: NSXPCListener, shouldAcceptNewConnection connection: NSXPCConnection) -> Bool {
        let app = Bundle.main.bundleURL.deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
        let log = Logger(subsystem: "local.agentic.login", category: "validation")
        guard connection.effectiveUserIdentifier == geteuid() else { log.error("Rejected user"); return false }
        guard let serviceID = Bundle.main.bundleIdentifier, serviceID.hasSuffix(".TunnelLogin"),
              app.pathExtension == "app" else { log.error("Rejected service layout"); return false }
        let name = String(serviceID.dropLast(".TunnelLogin".count))
        guard let requirement = try? Signature.peer(app, identifier: name)
        else { log.error("Rejected signature"); return false }
        connection.setCodeSigningRequirement(requirement)
        connection.exportedInterface = NSXPCInterface(with: TunnelLoginProtocol.self)
        connection.remoteObjectInterface = NSXPCInterface(with: DevicePromptProtocol.self)
        let service = Service()
        connection.exportedObject = service
        connection.invalidationHandler = { @Sendable in service.cancel() }
        connection.interruptionHandler = { @Sendable in service.cancel() }
        connection.activate()
        return true
    }
}

@main
struct LoginService {
    static func main() {
        let delegate = Listener()
        let listener = NSXPCListener.service()
        listener.delegate = delegate
        withExtendedLifetime(delegate) { listener.resume() }
    }
}
