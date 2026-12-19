#if os(macOS)
import CNativeASR
import CryptoKit
import Foundation

enum ASRFault: Error { case unavailable, invalid, capacity, interrupted }

package struct ASRStore: Sendable {
    private let root: URL
    private var fm: FileManager { .default }
    package init(root: URL) { self.root = root }
    package func directory(_ model: ASRAsset) -> URL { root.appending(path: model.build) }

    private func isDirectory(_ path: URL) -> Bool {
        (try? fm.attributesOfItem(atPath: path.path)[.type] as? FileAttributeType) == .typeDirectory
    }

    private func regular(_ url: URL, bytes: Int64) -> Bool {
        guard let attrs = try? fm.attributesOfItem(atPath: url.path),
              attrs[.type] as? FileAttributeType == .typeRegular,
              (attrs[.referenceCount] as? NSNumber)?.intValue == 1 else { return false }
        return (attrs[.size] as? NSNumber)?.int64Value == bytes
    }

    package func present(_ model: ASRAsset) -> Bool {
        let folder = directory(model)
        return isDirectory(root) && isDirectory(folder)
            && model.files.allSatisfy { regular(folder.appending(path: $0.name), bytes: $0.bytes) }
    }

    private func verify(_ url: URL, bytes: Int64, hash: String) throws {
        guard regular(url, bytes: bytes) else { throw ASRFault.invalid }
        let handle = try FileHandle(forReadingFrom: url)
        defer { try? handle.close() }
        var digest = SHA256()
        var size: Int64 = 0
        while let chunk = try handle.read(upToCount: 1 << 20), !chunk.isEmpty {
            try Task.checkCancellation()
            size += Int64(chunk.count)
            guard size <= bytes else { throw ASRFault.invalid }
            digest.update(data: chunk)
        }
        guard size == bytes, digest.finalize().map({ String(format: "%02x", $0) }).joined() == hash
        else { throw ASRFault.invalid }
    }

    func verify(_ model: ASRAsset) throws {
        guard present(model) else { throw ASRFault.unavailable }
        try verifyFiles(model, in: directory(model))
    }

    private func verifyFiles(_ model: ASRAsset, in folder: URL) throws {
        for file in model.files {
            try verify(folder.appending(path: file.name), bytes: file.bytes, hash: file.hash)
        }
    }

    private func prepare(_ model: ASRAsset) throws {
        try fm.createDirectory(at: root, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        guard isDirectory(root) else { throw ASRFault.invalid }
        if let free = try root.resourceValues(forKeys: [.volumeAvailableCapacityKey]).volumeAvailableCapacity,
           Int64(free) < model.bytes + model.expanded + 100_000_000 { throw ASRFault.capacity }
    }

    @concurrent package func download(_ model: ASRAsset,
                                      progress: @escaping @MainActor @Sendable (Int) -> Void) async throws {
        try Task.checkCancellation()
        try prepare(model)
        let file = root.appending(path: ".download-\(UUID())")
        guard fm.createFile(atPath: file.path, contents: nil, attributes: [.posixPermissions: 0o600])
        else { throw ASRFault.unavailable }
        defer { try? fm.removeItem(at: file) }
        let output = try FileHandle(forWritingTo: file)
        let (chunks, sink) = AsyncThrowingStream<Data, Error>.makeStream(bufferingPolicy: .bufferingOldest(256))
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.urlCredentialStorage = nil
        config.urlCache = nil
        config.timeoutIntervalForResource = 1800
        let delegate = ASRTransfer(model.bytes, sink)
        let session = URLSession(configuration: config, delegate: delegate, delegateQueue: nil)
        defer { session.invalidateAndCancel() }
        session.dataTask(with: model.url).resume()
        var received: Int64 = 0
        var percent = 0
        for try await chunk in chunks {
            try Task.checkCancellation()
            received += Int64(chunk.count)
            guard received <= model.bytes else { throw ASRFault.invalid }
            try output.write(contentsOf: chunk)
            let next = Int(100 * received / model.bytes)
            if next > percent { percent = next; await progress(next) }
        }
        try output.close()
        try Task.checkCancellation()
        try install(model, archive: file)
    }

    func remove(_ model: ASRAsset) throws {
        guard isDirectory(root), isDirectory(directory(model)) else { throw ASRFault.invalid }
        try fm.removeItem(at: directory(model))
    }

    private final class ASRTransfer: NSObject, URLSessionDataDelegate {
        private let bytes: Int64
        private let sink: AsyncThrowingStream<Data, Error>.Continuation

        init(_ bytes: Int64, _ sink: AsyncThrowingStream<Data, Error>.Continuation) {
            self.bytes = bytes
            self.sink = sink
        }

        private func allowed(_ url: URL?) -> Bool {
            guard let url, url.scheme == "https", url.user == nil, url.password == nil,
                  url.port == nil || url.port == 443, let host = url.host?.lowercased() else { return false }
            return ["github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com"].contains(host)
        }

        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                        newRequest request: URLRequest) async -> URLRequest? {
            allowed(request.url) ? request : nil
        }

        func urlSession(_ session: URLSession, dataTask: URLSessionDataTask,
                        didReceive response: URLResponse) async -> URLSession.ResponseDisposition {
            guard let http = response as? HTTPURLResponse, allowed(http.url), http.statusCode == 200,
                  http.expectedContentLength == bytes || http.expectedContentLength == -1 else {
                sink.finish(throwing: ASRFault.invalid)
                return .cancel
            }
            return .allow
        }

        func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
            guard dataTask.countOfBytesReceived <= bytes, case .enqueued = sink.yield(data) else {
                sink.finish(throwing: ASRFault.interrupted)
                dataTask.cancel()
                return
            }
        }

        func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
            sink.finish(throwing: error)
        }
    }

    package func install(_ model: ASRAsset, archive file: URL) throws {
        try Task.checkCancellation()
        try verify(file, bytes: model.bytes, hash: model.hash)
        try fm.createDirectory(at: root, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        guard isDirectory(root) else { throw ASRFault.invalid }
        let staging = root.appending(path: ".stage-\(UUID())")
        try fm.createDirectory(at: staging, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
        defer { try? fm.removeItem(at: staging) }
        try extract(model, from: file, into: staging)
        try verifyFiles(model, in: staging)
        try Task.checkCancellation()
        if isDirectory(directory(model)) {
            _ = try fm.replaceItemAt(directory(model), withItemAt: staging)
        } else {
            try fm.moveItem(at: staging, to: directory(model))
        }
    }

    private func extract(_ model: ASRAsset, from file: URL, into staging: URL) throws {
        guard let reader = archive_read_new() else { throw ASRFault.invalid }
        defer { archive_read_free(reader) }
        guard archive_read_support_filter_bzip2(reader) == 0, archive_read_support_format_tar(reader) == 0,
              archive_read_open_filename(reader, file.path, 1 << 16) == 0 else { throw ASRFault.invalid }
        var seen = Set<String>()
        var expanded: Int64 = 0
        var buffer = [UInt8](repeating: 0, count: 1 << 18)
        while true {
            try Task.checkCancellation()
            var entry: OpaquePointer?
            let result = archive_read_next_header(reader, &entry)
            if result == 1 { break } // ARCHIVE_EOF
            guard result == 0, let entry, archive_entry_hardlink(entry) == nil, archive_entry_symlink(entry) == nil,
                  let name = archive_entry_pathname(entry), let path = String(validatingCString: name)
            else { throw ASRFault.invalid }
            let kind = archive_entry_filetype(entry)
            let size = archive_entry_size(entry)
            let clean = kind == S_IFDIR && path.hasSuffix("/") ? String(path.dropLast()) : path
            let parts = clean.split(separator: "/", omittingEmptySubsequences: false)
            guard (kind == S_IFDIR && size == 0) || kind == S_IFREG,
                  parts.first == Substring(model.build), !clean.contains("\\"),
                  parts.allSatisfy({ !$0.isEmpty && $0 != "." && $0 != ".." }),
                  seen.insert(clean).inserted, seen.count <= model.entries,
                  size >= 0, size <= model.expanded - expanded else { throw ASRFault.invalid }
            expanded += size
            // Drain even ignored entries in chunks so cancellation stays responsive.
            var output: FileHandle?
            if let wanted = model.files.first(where: { clean == model.build + "/" + $0.name }) {
                let path = staging.appending(path: wanted.name)
                guard kind == S_IFREG, size == wanted.bytes,
                      fm.createFile(atPath: path.path, contents: nil, attributes: [.posixPermissions: 0o600])
                else { throw ASRFault.invalid }
                output = try FileHandle(forWritingTo: path)
            }
            var remaining = size
            while remaining > 0 {
                try Task.checkCancellation()
                let count = archive_read_data(reader, &buffer, buffer.count)
                guard count > 0, count <= remaining else { throw ASRFault.invalid }
                try output?.write(contentsOf: buffer.prefix(count))
                remaining -= Int64(count)
            }
            try output?.close()
        }
        guard seen.count == model.entries, expanded == model.expanded else { throw ASRFault.invalid }
    }
}
#endif
