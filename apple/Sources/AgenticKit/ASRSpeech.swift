#if os(macOS)
import AVFoundation
import Foundation

@MainActor final class ASRSpeech: LocalSpeechSource {
    private typealias Input = AsyncThrowingStream<[Float], Error>
    private let microphone = SpeechMicrophone()
    private let inventory = ASRInventory.shared
    private let model: ASRAsset?
    private var feed: Input.Continuation?
    private var results: Task<Void, Error>?
    private var installing = false
    var level: Float { microphone.level }
    var streamingOnly: Bool { model?.streaming == true }

    init(model: ASRAsset?) { self.model = model }

    func languages() async -> [Locale] { model.map { [$0.locale] } ?? [] }

    func status(_ locale: Locale) async -> LocalSpeechModel {
        guard let model, inventory.available, locale == model.locale else { return .unsupported }
        if inventory.downloading == model.id { return .downloading }
        return inventory.store.present(model) ? .installed : .missing
    }

    func install(_ locale: Locale) async throws {
        guard let model, await status(locale) == .missing else { throw ASRFault.unavailable }
        try Task.checkCancellation()
        installing = true
        defer { installing = false }
        try await inventory.install(model)
    }

    func authorize() async -> Bool { await microphone.authorize() }

    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws {
        guard let model, await status(locale) == .installed, results == nil,
              let format = AVAudioFormat(standardFormatWithSampleRate: 16_000, channels: 1)
        else { throw ASRFault.unavailable }
        let decoder = try await ASRDecoder(model: model, store: inventory.store)
        try Task.checkCancellation()
        let (stream, feed) = Input.makeStream(bufferingPolicy: .bufferingOldest(40))
        self.feed = feed
        results = Task {
            do {
                for try await block in stream {
                    try Task.checkCancellation()
                    for update in try await decoder.accept(block) {
                        try Task.checkCancellation()
                        report(.text(update.text, final: update.final))
                    }
                }
                try Task.checkCancellation()
                let last = try await decoder.finish()
                try Task.checkCancellation()
                report(.text(last.text, final: true))
            } catch {
                if !Task.isCancelled { report(.failed) }
                throw error
            }
        }
        do {
            try microphone.start(format, feed: feed) { buffer in
                guard let channel = buffer.floatChannelData?[0] else { return nil }
                return Array(UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength)))
            }
        } catch { cancel(); throw error }
    }

    func finish() async throws {
        guard microphone.running, let results else { throw ASRFault.interrupted }
        stop()
        try await results.value
        try Task.checkCancellation()
        self.results = nil
    }

    func cancel() {
        if installing { inventory.cancel() }
        results?.cancel()
        results = nil
        stop()
    }

    private func stop() {
        microphone.stop()
        feed?.finish()
        feed = nil
    }
}
#endif
