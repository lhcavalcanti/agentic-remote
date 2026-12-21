import AgenticKit
import Darwin
import Foundation

extension TunnelProvider {
    package var verificationPage: URL {
        switch self {
        case .github: URL(string: "https://github.com/login/device")!
        case .entra: URL(string: "https://microsoft.com/devicelogin")!
        }
    }

    func accepts(code: String) -> Bool {
        switch self {
        case .github: code.wholeMatch(of: /[A-Z0-9]{4}-[A-Z0-9]{4}/) != nil
        case .entra: code.wholeMatch(of: /[A-Z0-9]{6,12}/) != nil
        }
    }
}

/// Parse only the user-facing instruction from the signed CLI, never a URL to launch.
package struct DevicePrompt {
    package let provider: TunnelProvider
    private var buffer = Data()
    package private(set) var delivered = false

    package init(provider: TunnelProvider) { self.provider = provider }

    package mutating func read(from handle: FileHandle, present: (String) throws -> Void) throws {
        var bytes = [UInt8](repeating: 0, count: 8192)
        var total = 0
        // FileHandle.read(upToCount:) can wait for a full buffer or EOF while the CLI waits for sign-in.
        while true {
            let count = Darwin.read(handle.fileDescriptor, &bytes, bytes.count)
            if count == 0 { return }
            if count < 0 && errno == EINTR { continue }
            guard count > 0, total + count <= 256 * 1024 else { throw LoginIssue.execution }
            total += count
            if let code = try consume(Data(bytes.prefix(count))) { try present(code) }
        }
    }

    package mutating func consume(_ bytes: Data) throws -> String? {
        guard !delivered else { return nil }
        guard buffer.count + bytes.count <= 16_384 else { throw LoginIssue.prompt }
        buffer.append(bytes)
        let text = String(decoding: buffer, as: UTF8.self)
        // A warning on stderr may contain its own URL. Only pair a code with its instruction.
        let lines = text.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline)
        for (index, line) in lines.enumerated() {
            let instruction = String(line) + (index + 1 < lines.count ? "\n" : "")
            guard let match = instruction.firstMatch(of: /\b[Cc]ode(?: is)?[: ]+\s*([A-Z0-9-]+)(?:\s|\.\s)/),
                  provider.accepts(code: String(match.1)) else { continue }
            var context = instruction
            if !line.contains("://") {
                if index > 0, lines[index - 1].contains("://"),
                   lines[index - 1].localizedCaseInsensitiveContains("open") ||
                   lines[index - 1].localizedCaseInsensitiveContains("browse to") {
                    context = String(lines[index - 1]) + "\n"
                } else if index + 1 < lines.count, lines[index + 1].contains("://") {
                    context = String(lines[index + 1]) + (index + 2 < lines.count ? "\n" : "")
                }
            }
            guard let page = context.firstMatch(of: /(?:^|\s|\()(https:\/\/[^\s]+)\s/) else { continue }
            let url = page.1.trimmingCharacters(in: CharacterSet(charactersIn: ".,:)"))
            guard url == provider.verificationPage.absoluteString ||
                    (provider == .entra && url == "https://www.microsoft.com/devicelogin") else { throw LoginIssue.prompt }
            delivered = true
            buffer = Data()
            return String(match.1)
        }
        return nil
    }
}
