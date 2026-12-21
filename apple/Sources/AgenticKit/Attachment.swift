import Foundation
import Darwin

struct Multipart: Sendable {
    let body: Data
    let contentType: String

    init(name: String, bytes: Data, tunnel: Bool) throws {
        let boundary = "Agentic-\(UUID().uuidString)"
        let prefix = Data(("--\(boundary)\r\nContent-Disposition: form-data; name=\"file\"; filename=\"\(name)\"\r\n" +
                           "Content-Type: application/octet-stream\r\n\r\n").utf8)
        let suffix = Data("\r\n--\(boundary)--\r\n".utf8)
        guard !tunnel || prefix.count + bytes.count + suffix.count <= 16_000_000 else { throw HubError.invalidAttachment }
        contentType = "multipart/form-data; boundary=\(boundary)"
        body = prefix + bytes + suffix
    }
}

package struct OracleFile: Decodable, Sendable, Equatable, Identifiable {
    package let id, name, mimeType: String
    package let size: Int
}

package struct Attachment: Sendable {
    private static let media = ["pdf", "png", "jpg", "jpeg", "gif", "webp"]
    package static let oracleExtensions = media + [
        "txt", "md", "markdown", "json", "yaml", "yml", "csv", "tsv", "js", "jsx", "ts", "tsx", "mjs", "cjs",
        "py", "rb", "go", "rs", "java", "c", "h", "cpp", "hpp", "cs", "css", "scss", "html", "xml", "svg", "sql",
        "sh", "bash", "zsh", "fish", "ps1", "php", "swift", "kt", "kql", "toml", "ini", "conf", "log", "vue",
        "svelte", "r", "ex", "exs", "erl", "lua"
    ]
    package static let extensions = ["csv", "doc", "docx", "gif", "jpeg", "jpg", "json", "kql", "md", "ofx",
                                     "pdf", "png", "qfx", "tsv", "txt", "webp", "xls", "xlsx", "yaml", "yml"]
    package let name: String
    package let size: Int
    private let form: Multipart
    fileprivate let oracle: Bool

    private static func validateName(_ name: String, oracle: Bool) throws {
        let ext = (name as NSString).pathExtension.lowercased()
        let forbidden = CharacterSet(charactersIn: "\"`/\\").union(.controlCharacters).union(.newlines)
        guard name.utf8.first != UInt8(ascii: "."), name.utf8.count <= 255, name.rangeOfCharacter(from: forbidden) == nil,
              (oracle ? Self.oracleExtensions : Self.extensions).contains(ext)
        else { throw HubError.invalidAttachment }
    }

    package init(name: String, bytes: Data, tunnel: Bool, oracle: Bool = false) throws {
        try Self.validateName(name, oracle: oracle)
        let ext = (name as NSString).pathExtension.lowercased()
        guard !bytes.isEmpty, bytes.count <= 25 * 1024 * 1024 else { throw HubError.invalidAttachment }
        if oracle && !Self.media.contains(ext) {
            guard bytes.count <= 1_048_576, !bytes.contains(0), String(data: bytes, encoding: .utf8) != nil
            else { throw HubError.invalidAttachment }
        }
        self.oracle = oracle
        self.name = name
        size = bytes.count
        form = try Multipart(name: name, bytes: bytes, tunnel: tunnel)
    }

    package static func localFile(_ url: URL) -> Bool {
        let path = url.path(percentEncoded: false)
        return url.isFileURL && (url.host ?? "").isEmpty && url.port == nil && url.user == nil &&
            url.password == nil && url.query == nil && url.fragment == nil &&
            path.hasPrefix("/") && !path.hasPrefix("//") && !path.utf8.contains(0)
    }

    @concurrent package static func selected(_ url: URL, tunnel: Bool, oracle: Bool = false) async throws -> Self {
        guard localFile(url) else { throw HubError.invalidAttachment }
        try validateName(url.lastPathComponent, oracle: oracle)
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        try Task.checkCancellation()
        let fd = url.withUnsafeFileSystemRepresentation { path in
            path.map { open($0, O_RDONLY | O_CLOEXEC | O_NOFOLLOW | O_NONBLOCK) } ?? -1
        }
        guard fd >= 0 else { throw HubError.invalidAttachment }
        let handle = FileHandle(fileDescriptor: fd, closeOnDealloc: true)
        defer { try? handle.close() }
        var info = stat()
        let limit = tunnel ? 16_000_000 : 25 * 1024 * 1024
        guard fstat(fd, &info) == 0, info.st_mode & S_IFMT == S_IFREG,
              info.st_size > 0, info.st_size <= limit else { throw HubError.invalidAttachment }
        let size = Int(info.st_size)
        guard let bytes = try handle.read(upToCount: size + 1), bytes.count == size else { throw HubError.invalidAttachment }
        try Task.checkCancellation()
        return try imported(name: url.lastPathComponent, bytes: bytes, tunnel: tunnel, oracle: oracle)
    }

    @MainActor fileprivate func uploadForOracle(_ hub: Hub) async throws -> OracleFile {
        struct Reply: Decodable { let file: OracleFile }
        guard oracle, hub.origin != nil, !hub.signedIn, !hub.authenticatedTunnel || form.body.count <= 16_000_000
        else { throw HubError.invalidAttachment }
        let reply: Reply = try await hub.request("manager/files", body: form.body, contentType: form.contentType)
        let file = reply.file
        guard UUID(uuidString: file.id)?.uuidString.lowercased() == file.id, file.size == size,
              !file.name.isEmpty, file.name.count <= 120, file.name.rangeOfCharacter(from: .controlCharacters) == nil,
              !file.mimeType.isEmpty else { throw HubError.uncertain }
        return file
    }

    @MainActor fileprivate func upload(_ hub: Hub, key: Key, expected: String?) async throws -> String {
        struct Reply: Decodable {
            struct File: Decodable { let path: String; let size: Int }
            let file: File
        }
        guard !hub.signedIn, hub.origin?.tunnel == nil || form.body.count <= 16_000_000,
              try hub.authorize(key.computer) == expected, let expected else { throw HubError.changed }
        let machines = try await hub.computers()
        guard machines.contains(where: { $0.id == key.computer && $0.online && $0.lifecycleGeneration == expected }),
              try hub.authorize(key.computer) == expected else { throw HubError.changed }
        let reply: Reply = try await hub.request(hub.route(key) + "/files", body: form.body,
                                                generation: expected, contentType: form.contentType)
        let path = reply.file.path
        guard reply.file.size == size, !path.isEmpty, !path.contains("`"),
              path.rangeOfCharacter(from: .controlCharacters.union(.newlines)) == nil else { throw HubError.uncertain }
        return "Attached file: `\(path)`"
    }
}

extension Workspace {
    package func upload(_ attachment: Attachment, target: Target) async {
        guard !busy, !signedIn, !blocked(target), attachment.oracle == (target.key == nil) else { return }
        if target == oracleTarget {
            guard oracle?.available == true, oracleFiles.count < 20 else { return }
            let uploaded = await action(target) { hub in
                let file = try await attachment.uploadForOracle(hub)
                guard !self.oracleFiles.contains(where: { $0.id == file.id }) else { throw HubError.uncertain }
                return file
            }
            if let uploaded, target == oracleTarget { oracleFiles.append(uploaded) }
            return
        }
        guard let key = target.key, selection == target,
              let line = await action(target, operation: { try await attachment.upload($0, key: key, expected: target.generation) }),
              selection == target else { return }
        let existing = draft(target)
        edit(existing + (existing.isEmpty ? "" : "\n\n") + line, for: target)
    }

    package func removeOracleFile(_ file: OracleFile, from target: Target) async {
        guard target == oracleTarget, !busy, !blocked(target), oracleFiles.contains(file) else { return }
        let removed = await action(target) { hub in
            do {
                let _: Hub.NoContent = try await hub.request("manager/files/" + file.id, method: "DELETE")
            } catch HubError.response(404) {
                // An expired draft upload is already gone.
            } catch HubError.response(409) {
                if target == self.oracleTarget { self.uploadAlreadySent() }
            }
            return true
        }
        if removed == true, target == oracleTarget { oracleFiles.removeAll { $0.id == file.id } }
    }
}
