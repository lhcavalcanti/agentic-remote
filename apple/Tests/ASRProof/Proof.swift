import AgenticKit
import AVFoundation
import Foundation

// A CLI-only check. No microphone, profile, hub or application is involved.
@main enum Proof {
    enum Failure: Error { case unexpected(String) }

    static func main() async {
        do { try await run() }
        catch {
            FileHandle.standardError.write(Data("ASR proof failed: \(error)\n".utf8))
            exit(1)
        }
    }

    static func run() async throws {
        let work = URL(filePath: FileManager.default.currentDirectoryPath).appending(path: ".build/asr-proof")
        let file = try AVAudioFile(forReading: work.appending(path: "sample.wav"))
        guard file.processingFormat.sampleRate == 16_000, file.processingFormat.channelCount == 1,
              let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length))
        else { throw Failure.unexpected("Expected mono 16kHz synthetic speech") }
        try file.read(into: buffer)
        let phrase = Array(UnsafeBufferPointer(start: buffer.floatChannelData![0], count: Int(buffer.frameLength)))
        let store = ASRStore(root: work.appending(path: "models"))
        for model in ASRAsset.all {
            let offline = model.id == "parakeet-ultra"
            let repeats = offline && CommandLine.arguments.contains("--long") ? 3 : 1
            let samples = Array(repeating: phrase, count: repeats).flatMap { $0 }
            let directory = store.directory(model)
            let archive = work.appending(path: model.archiveName)
            if !store.present(model) {
                if FileManager.default.fileExists(atPath: archive.path) {
                    try store.install(model, archive: archive)
                } else if CommandLine.arguments.contains("--download") {
                    try await store.download(model) { _ in }
                } else {
                    throw Failure.unexpected("Missing \(model.name) — use --download to fetch pinned model data")
                }
            }
            guard store.present(model) else { throw Failure.unexpected("Missing installed model") }
            let installed = try FileManager.default.contentsOfDirectory(atPath: directory.path)
            guard installed.count == 4, installed.allSatisfy({ $0 == "tokens.txt" || $0.hasSuffix(".onnx") })
            else { throw Failure.unexpected("Only recognizer data files may be installed") }
            let decoder = try await ASRDecoder(model: model, store: store)
            var partials = [String]()
            var committed = ""
            for start in stride(from: 0, to: samples.count, by: 1600) {
                let block = Array(samples[start ..< min(samples.count, start + 1600)])
                for event in try await decoder.accept(block) {
                    if event.final { committed += event.text }
                    else { partials.append(event.text) }
                }
            }
            if offline, committed.isEmpty {
                throw Failure.unexpected("Two matching Parakeet passes must commit a prefix before stop")
            }
            let final = try await decoder.finish()
            let text = committed + final.text
            print("\(model.name): \(partials.count) live partials, first: \(partials.first ?? "none"); committed: \(committed); final: \(text)")
            let words = text.lowercased().split { !$0.isLetter }
            let expected = "the quick brown fox jumps over the lazy dog please open the window and turn on the light".split(separator: " ")
            guard final.final, Set(partials).count >= 2, partials.first != text,
                  words == Array(repeating: expected, count: repeats).flatMap({ $0 })
            else { throw Failure.unexpected("Expected live recognition and the synthetic phrase") }
            do {
                _ = try await decoder.finish()
                throw Failure.unexpected("Flushing twice must not emit duplicate final text")
            } catch is Failure { throw Failure.unexpected("Duplicate final") } catch {}
        }
        try await negativeChecks(work)
    }

    private static func negativeChecks(_ work: URL) async throws {
        let fm = FileManager.default
        let root = work.appending(path: "guards-\(UUID())")
        let store = ASRStore(root: root)
        let model = ASRAsset.all[0]
        let dir = store.directory(model)
        try fm.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: root) }
        let original = ASRStore(root: work.appending(path: "models")).directory(model)
        for file in try fm.contentsOfDirectory(at: original, includingPropertiesForKeys: nil) {
            try fm.copyItem(at: file, to: dir.appending(path: file.lastPathComponent))
        }
        let tokens = dir.appending(path: "tokens.txt")
        var data = try Data(contentsOf: tokens)
        data[0] ^= 1
        try data.write(to: tokens)
        guard store.present(model) else { throw Failure.unexpected("Tamper fixture is invalid") }
        do {
            _ = try await ASRDecoder(model: model, store: store)
            throw Failure.unexpected("Same-size modification was loaded")
        } catch let error as Failure { throw error } catch {}
        try fm.removeItem(at: tokens)
        try fm.createSymbolicLink(at: tokens, withDestinationURL: original.appending(path: "tokens.txt"))
        guard !store.present(model) else { throw Failure.unexpected("Symlink accepted as model data") }
        let cancelled = Task {
            withUnsafeCurrentTask { $0?.cancel() }
            try store.install(model, archive: work.appending(path: "absent"))
        }
        do { try await cancelled.value; throw Failure.unexpected("Cancelled installation continued") }
        catch is CancellationError {}
        if CommandLine.arguments.contains("--transfer") {
            let isolated = ASRStore(root: root.appending(path: "transfer"))
            try await isolated.download(model) { _ in }
            guard isolated.present(model) else { throw Failure.unexpected("Transfer did not install") }
            print("PASS native HTTPS transfer and checked installation")
        }
        print("PASS tamper, symlink, cancellation and duplicate-final guards")
    }
}
