#if DEBUG
import SwiftUI
import AgenticKit
import Speech
import AVFoundation

// No microphone, output device, asset download or hub request in this signed-bundle check.
@MainActor func checkInstalledAnalyzer() async {
    let locales = await SpeechTranscriber.installedLocales
    var installed: SpeechTranscriber?
    for locale in locales {
        let module = SpeechTranscriber(locale: locale, preset: .progressiveTranscription)
        if await AssetInventory.status(forModules: [module]) == .installed { installed = module; break }
    }
    guard let transcriber = installed else {
        FileHandle.standardOutput.write(Data("SKIP no installed progressive model among \(locales.count) listed locales\n".utf8))
        exit(50)
    }
    guard let format = await SpeechAnalyzer.bestAvailableAudioFormat(compatibleWith: [transcriber]),
          let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(format.sampleRate))
    else { exit(51) }
    do {
        let analyzer = SpeechAnalyzer(modules: [transcriber])
        try await analyzer.prepareToAnalyze(in: format)
        let (stream, feed) = AsyncStream<AnalyzerInput>.makeStream()
        let results = Task {
            for try await _ in transcriber.results { }
        }
        try await analyzer.start(inputSequence: stream)
        buffer.frameLength = buffer.frameCapacity
        for channel in UnsafeMutableAudioBufferListPointer(buffer.mutableAudioBufferList) {
            if let bytes = channel.mData { memset(bytes, 0, Int(channel.mDataByteSize)) }
        }
        feed.yield(AnalyzerInput(buffer: buffer))
        feed.finish()
        try await analyzer.finalizeAndFinishThroughEndOfInput()
        try await results.value
        FileHandle.standardOutput.write(Data("PASS signed on-device analyzer: 1 s synthetic silence; \(locales.count) installed locales\n".utf8))
        exit(0)
    } catch {
        FileHandle.standardError.write(Data("Analyzer stopped: \((error as NSError).code)\n".utf8))
        exit(52)
    }
}

@MainActor func checkDraftRestart(_ stage: String, id: UUID) {
    let archive = DraftArchive(profile: id, origin: URL(string: "https://offline.example.com")!,
                               root: URL.applicationSupportDirectory.appending(path: "Synthetic-Checks"))
    let entry = DraftArchive.Entry(key: nil, generation: nil, text: "Synthetic restart · \(id)")
    do {
        let previous = try archive.load()
        switch stage {
        case "save":
            guard previous.isEmpty else { exit(41) }
            try archive.save([entry])
            guard try Data(contentsOf: archive.file).range(of: Data(entry.text.utf8)) == nil else { exit(42) }
        case "restore":
            guard previous.count == 1, previous[0].text == entry.text else { exit(43) }
            try archive.save([])
            guard try archive.load().isEmpty else { exit(44) }
        default: exit(45)
        }
        FileHandle.standardOutput.write(Data("PASS signed draft \(stage)\n".utf8))
        exit(0)
    } catch {
        FileHandle.standardError.write(Data("Encrypted archive unavailable: \((error as NSError).code)\n".utf8))
        exit(46)
    }
}

/// Render only our own offline sample window, without screen-recording permission.
@MainActor func captureSample(_ desk: Desk) {
    let space = desk.space
    let epoch = space.epoch
    let settings = ProcessInfo.processInfo.environment["SAMPLE_PROFILES"] == "1"
    let switchProfile = ProcessInfo.processInfo.environment["SAMPLE_SWITCH"] == "1"
    let voice = ProcessInfo.processInfo.environment["SAMPLE_LOCAL_VOICE"] == "1"
    if voice, space.isSample {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) {
            guard space.isSample, space.epoch == epoch else { exit(8) }
            space.conversation.enable()
            space.prepareVoice(space.oracleTarget)
        }
    }
    if switchProfile {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            guard space.isSample, space.epoch == epoch, !space.hasDrafts, !settings else { exit(5) }
            desk.preference(\.showMenu).wrappedValue = false
            desk.request(.pick(desk.session.items[1].id), from: desk.session.ticket)
            desk.preference(\.appearance).wrappedValue = .light
            desk.request(.sample, from: desk.session.ticket)
        }
    }
    if ProcessInfo.processInfo.environment["SAMPLE_COMPACT"] == "1" {
        NSApp.windows.first(where: { $0.frame.width >= 740 })?.setContentSize(NSSize(width: 920, height: 565))
    }
    NSApp.activate(ignoringOtherApps: true)
    DispatchQueue.main.asyncAfter(deadline: .now() + (voice ? 5 : 2)) {
        if voice {
            guard let active = space.voice else { exit(9) }
            FileHandle.standardError.write(Data("Local speech state: \(active.phase) · \(active.model)\n".utf8))
        }
        let windows = NSApp.windows.filter {
            $0.isVisible && $0.frame.width >= 540 && (!settings || desk.showSettings)
        }
        FileHandle.standardError.write(Data("Visible workspace windows: \(windows.map(\.frame))\n".utf8))
        if switchProfile {
            guard desk.profile.name == "Personal", space.epoch != epoch, desk.profile.showMenu,
                  !desk.session.items[0].showMenu, windows.first?.effectiveAppearance.bestMatch(from: [.aqua, .darkAqua]) == .aqua
            else { exit(6) }
        }
        let demoTunnel = desk.session.guide?.qualifiedID == "example-dev-hub.usw2" && space.address == nil
        guard space.isSample || demoTunnel, (switchProfile || space.epoch == epoch), desk.web == nil, !desk.form.dirty(desk.profile),
              windows.count == 1,
              let content = windows.first?.contentView?.superview,
              let bitmap = content.bitmapImageRepForCachingDisplay(in: content.bounds) else { exit(2) }
        content.cacheDisplay(in: content.bounds, to: bitmap)
        guard let bytes = bitmap.representation(using: .png, properties: [:]) else { exit(3) }
        FileHandle.standardOutput.write(bytes)
        exit(0)
    }
}
#endif
