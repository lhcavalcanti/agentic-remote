#if os(macOS)
import AppKit
#else
import UIKit
#endif
import AVFoundation
import Speech
import Synchronization

@MainActor final class DeviceSpeech: LocalSpeechSource {
    private enum Fault: Error { case unavailable, interrupted }
    private typealias Input = AsyncThrowingStream<AnalyzerInput, Error>
    private let microphone = SpeechMicrophone()
    private var analyzer: SpeechAnalyzer?
    private var feed: Input.Continuation?
    private var results: Task<Void, Never>?
    private var installation: AssetInstallationRequest?
    private var finishing = false

    var level: Float { microphone.level }

    func languages() async -> [Locale] {
        guard SpeechTranscriber.isAvailable else { return [] }
        let current = await SpeechTranscriber.supportedLocale(equivalentTo: .current)
        let languages = await SpeechTranscriber.supportedLocales
        return languages.sorted {
            if ($0 == current) != ($1 == current) { return $0 == current }
            return $0.identifier < $1.identifier
        }
    }

    private func module(_ locale: Locale) -> SpeechTranscriber {
        SpeechTranscriber(locale: locale, preset: .progressiveTranscription)
    }

    func status(_ locale: Locale) async -> LocalSpeechModel {
        guard SpeechTranscriber.isAvailable else { return .unsupported }
        switch await AssetInventory.status(forModules: [module(locale)]) {
        case .installed: return .installed
        case .supported: return .missing
        case .downloading: return .downloading
        default: return .unsupported
        }
    }

    func install(_ locale: Locale) async throws {
        guard await status(locale) == .missing else { return }
        try Task.checkCancellation()
        guard let request = try await AssetInventory.assetInstallationRequest(supporting: [module(locale)]) else { return }
        try Task.checkCancellation()
        installation = request
        defer { installation = nil }
        try await request.downloadAndInstall()
    }

    var needsPermission: Bool {
        #if os(iOS)
        AVAudioApplication.shared.recordPermission == .undetermined
        #else
        false
        #endif
    }

    func authorize() async -> Bool {
        await microphone.authorize()
    }

    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws {
        guard await status(locale) == .installed else { throw Fault.unavailable }
        try Task.checkCancellation()
        let transcriber = module(locale)
        guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [transcriber])
        else { throw Fault.unavailable }
        try Task.checkCancellation()
        let analyzer = SpeechAnalyzer(modules: [transcriber])
        self.analyzer = analyzer
        try await analyzer.prepareToAnalyze(in: format)
        try Task.checkCancellation()
        let (stream, feed) = Input.makeStream(bufferingPolicy: .bufferingOldest(32))
        self.feed = feed
        results = Task { [weak self] in
            do {
                for try await result in transcriber.results {
                    try Task.checkCancellation()
                    report(.text(String(result.text.characters), final: result.isFinal))
                }
                if !Task.isCancelled, self?.finishing == false { report(.failed) }
            } catch { if !Task.isCancelled { report(.failed) } }
        }
        try await analyzer.start(inputSequence: stream)
        try Task.checkCancellation()
        try microphone.start(format, feed: feed) { AnalyzerInput(buffer: $0) }
    }

    func finish() async throws {
        guard microphone.running, let analyzer, let results else { throw Fault.interrupted }
        finishing = true
        stopInput()
        try await analyzer.finalizeAndFinishThroughEndOfInput()
        await results.value
        try Task.checkCancellation()
        self.analyzer = nil
        self.results = nil
    }

    func cancel() {
        installation?.progress.cancel()
        results?.cancel()
        results = nil
        stopInput()
        if let analyzer { Task { await analyzer.cancelAndFinishNow() } }
        analyzer = nil
    }

    private func stopInput() {
        microphone.stop()
        feed?.finish()
        feed = nil
    }
}

@MainActor final class SpeechMicrophone {
    private enum Fault: Error { case unavailable, interrupted }
    private nonisolated let meter = Mutex<Float>(0)
    private var engine: AVAudioEngine?
    #if os(iOS)
    private var ownsSession = false
    #endif
    var level: Float { meter.withLock { $0 } }
    var running: Bool { engine?.isRunning == true }

    func authorize() async -> Bool {
        #if os(iOS)
        guard UIApplication.shared.applicationState == .active, !Task.isCancelled else { return false }
        return await AVAudioApplication.requestRecordPermission()
        #else
        guard NSApplication.shared.isActive, !Task.isCancelled else { return false }
        return await AVCaptureDevice.requestAccess(for: .audio)
        #endif
    }

    func start<T: Sendable>(_ format: AVAudioFormat, feed: AsyncThrowingStream<T, Error>.Continuation,
                            transform: @escaping @Sendable (AVAudioPCMBuffer) -> T?) throws {
        try Task.checkCancellation()
        #if os(iOS)
        guard UIApplication.shared.applicationState == .active, AVAudioApplication.shared.recordPermission == .granted
        else { throw Fault.unavailable }
        let audio = AVAudioSession.sharedInstance()
        try audio.setCategory(.record, mode: .measurement)
        try audio.setActive(true)
        ownsSession = true
        #else
        guard NSApplication.shared.isActive, AVCaptureDevice.authorizationStatus(for: .audio) == .authorized
        else { throw Fault.unavailable }
        #endif
        let engine = AVAudioEngine()
        let input = engine.inputNode
        let hardware = input.outputFormat(forBus: 0)
        guard hardware.sampleRate > 0, hardware.channelCount > 0,
              let frames = AVAudioFrameCount(exactly: ceil(hardware.sampleRate / 10)),
              let converter = AVAudioConverter(from: hardware, to: format) else { throw Fault.unavailable }
        converter.primeMethod = .none
        let receive = tap(converter, feed, transform)
        #if compiler(>=6.4)
        if #available(macOS 27, iOS 27, *) {
            try input.installAudioTap(onBus: 0, bufferSize: frames, format: nil) { buffer, time in
                receive(AVAudioPCMBuffer(copying: buffer), time)
            }
        } else { input.installTap(onBus: 0, bufferSize: frames, format: nil, block: receive) }
        #else
        input.installTap(onBus: 0, bufferSize: frames, format: nil, block: receive)
        #endif
        self.engine = engine
        try engine.start()
    }

    // The audio callback runs off the UI actor. Hand off only independently owned buffers.
    nonisolated private func tap<T: Sendable>(_ converter: AVAudioConverter,
                                             _ feed: AsyncThrowingStream<T, Error>.Continuation,
                                             _ transform: @escaping @Sendable (AVAudioPCMBuffer) -> T?)
        -> @Sendable (AVAudioPCMBuffer, AVAudioTime) -> Void {
        { [weak self] input, _ in
            guard let self, input.frameLength > 0 else { return }
            let format = converter.outputFormat
            let frames = ceil(Double(input.frameLength) * format.sampleRate / input.format.sampleRate)
            guard input.format == converter.inputFormat,
                  let capacity = AVAudioFrameCount(exactly: frames + 64),
                  let output = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: capacity)
            else { feed.finish(throwing: Fault.interrupted); return }
            var consumed = false
            var error: NSError?
            let status = converter.convert(to: output, error: &error) { _, status in
                if consumed { status.pointee = .noDataNow; return nil }
                consumed = true
                status.pointee = .haveData
                return input
            }
            guard status != .error else { feed.finish(throwing: Fault.interrupted); return }
            if let samples = input.floatChannelData?[0] {
                let values = UnsafeBufferPointer(start: samples, count: Int(input.frameLength))
                let peak = values.reduce(Float.zero) { max($0, abs($1)) }
                meter.withLock { $0 = sqrt(min(1, peak)) }
            }
            guard output.frameLength > 0 else { return }
            guard let value = transform(output) else { feed.finish(throwing: Fault.interrupted); return }
            if case .dropped = feed.yield(value) {
                feed.finish(throwing: Fault.interrupted)
            }
        }
    }

    func stop() {
        if let engine {
            engine.stop()
            engine.inputNode.removeTap(onBus: 0)
            self.engine = nil
        }
        meter.withLock { $0 = 0 }
        #if os(iOS)
        if ownsSession {
            ownsSession = false
            do { try AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
            catch { NSLog("Could not release the dictation audio session.") }
        }
        #endif
    }
}
