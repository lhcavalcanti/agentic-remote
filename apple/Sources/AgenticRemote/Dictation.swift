import AgenticKit
import AVFoundation
import SwiftUI

struct DictationBar: View {
    let voice: VoiceDraft
    let space: Workspace
    @LocalState private var requested: Locale?
    private var apple: Bool { ASRInventory.shared.selected == ASRInventory.apple }

    private func name(_ locale: Locale) -> String {
        locale.identifier == "mul" ? "Automatic" : Locale.current.localizedString(forIdentifier: locale.identifier) ?? locale.identifier
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            switch voice.phase {
            case .checking: Label("Checking on-device speech…", systemImage: "desktopcomputer")
            case .confirm:
                if let language = voice.locale {
                    HStack(spacing: 6) {
                        Text(selectedSpeechName).fontWeight(.medium)
                        if apple {
                            SettingsChoice(title: "Language", selection: Binding(get: { language }, set: { voice.select($0) }),
                                           options: voice.languages, display: name)
                        }
                    }
                    switch voice.model {
                    case .installed:
                        Text("Audio stays on this Mac. Stop to edit, Return to send.")
                            .foregroundStyle(.secondary).fixedSize(horizontal: false, vertical: true)
                    case .missing: Text("Install the speech model to dictate on this Mac.")
                    case .downloading: Text("macOS is downloading this speech model.")
                    case .unsupported: Text("Not supported on this Mac. Choose another language.")
                    }
                }
            case .installing: Label("Installing the speech model…", systemImage: "arrow.down.circle")
            case .starting: Label("Preparing microphone and local model…", systemImage: "mic")
            case .recording, .transcribing: EmptyView()
            case .failed: ChatNotice(text: voice.issue)
            }
            HStack {
                if voice.phase == .confirm, let language = voice.locale {
                    switch voice.model {
                    case .installed:
                        Button("Start Recording", action: voice.start).buttonStyle(V2ButtonStyle(.primary))
                    case .missing:
                        Button("Install model…") { requested = language }
                            .popover(isPresented: Binding(get: { requested != nil }, set: { if !$0 { requested = nil } })) {
                                VStack(alignment: .leading, spacing: 12) {
                                    Text("Install \(selectedSpeechName)?").font(.headline)
                                    Text(apple ? "macOS will download the \(name(language)) model from Apple. Recording won’t start." :
                                        "This downloads and verifies model data from GitHub. Recording won’t start.")
                                    HStack {
                                        Button("Cancel") { requested = nil }.keyboardShortcut(.cancelAction)
                                        Button("Download & Install") {
                                            guard requested == language else { return }
                                            requested = nil
                                            voice.install(language)
                                        }.buttonStyle(V2ButtonStyle(.primary))
                                    }
                                }.padding(14).frame(width: 320).v2Surface()
                            }
                    case .downloading:
                        Button("Check Again") { voice.select(language) }
                    case .unsupported: EmptyView()
                    }
                }
                Button(voice.phase == .failed ? "Dismiss" : "Cancel") {
                    if space.voice === voice { space.cancelVoice() }
                }
            }
        }.font(.caption).controlSize(.small)
        .onReceive(NotificationCenter.default.publisher(for: .AVAudioEngineConfigurationChange).receive(on: RunLoop.main)) { _ in
            if space.voice === voice, voice.phase == .recording { voice.interrupt() }
        }
    }
}

struct ListeningControls: View {
    let voice: VoiceDraft
    let space: Workspace
    let compact: Bool
    let oracleMode: String?
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var levels = Array(repeating: Float.zero, count: 8)
    var body: some View {
        let p = Palette(scheme)
        HStack(spacing: compact ? 5 : 9) {
            if voice.phase == .recording {
                Button { voice.transcribe() } label: {
                    Image(systemName: "stop.fill").foregroundStyle(p.contrast)
                        .frame(width: 32, height: 32).background(p.accent, in: RoundedRectangle(cornerRadius: 9))
                }.accessibilityLabel("Stop dictation").help("Stop and keep the draft")
            }
            Button("Cancel dictation", systemImage: "xmark") { space.cancelVoice() }
                .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon)).help("Cancel dictation")
            if voice.phase == .recording {
                HStack(spacing: 3) {
                    ForEach(levels.indices, id: \.self) { index in
                        Capsule().fill(p.green).frame(width: 2.5, height: 3 + 20 * CGFloat(min(1, levels[index])))
                    }
                }.accessibilityLabel("Microphone levels").task {
                    while !Task.isCancelled {
                        levels.removeFirst()
                        levels.append(max(0, voice.level))
                        do { try await Task.sleep(for: .milliseconds(90)) } catch { break }
                    }
                }
                if oracleMode == nil { Text("Listening").font(.callout).lineLimit(1) }
                Text(voice.started, style: .timer).font(.callout.monospacedDigit()).frame(width: 42)
            } else {
                ProgressView().controlSize(.small)
                Text("Finishing…").font(.callout)
            }
            if let oracleMode {
                Text(verbatim: oracleMode).font(.callout.weight(.semibold)).foregroundStyle(p.green)
                    .fixedSize().accessibilityLabel("Oracle mode: \(oracleMode)").sampleFrame("listening" + oracleMode)
            }
        }.buttonStyle(.plain).sampleFrame("listening")
            .onReceive(NotificationCenter.default.publisher(for: .AVAudioEngineConfigurationChange).receive(on: RunLoop.main)) { note in
                if space.voice === voice, voice.phase == .recording, note.object is AVAudioEngine { voice.interrupt() }
            }
    }
}

struct OracleVoiceControls: View {
    let space: Workspace
    @LocalState private var showHelp = false
    private var conversation: OracleConversation { space.conversation }
    private var reply: LocalSpeechReply? {
        guard space.ready, !space.busy, space.voice == nil, space.oracleError == nil,
              !space.blocked(space.oracleTarget), space.failure(space.oracleTarget) == nil,
              let oracle = space.oracle else { return nil }
        return LocalSpeechReply(oracle, for: space.oracleTarget)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Toggle("Voice conversation · Ask only", isOn: Binding(get: { conversation.enabled }, set: {
                    if $0 { conversation.enable() } else { conversation.reset() }
                })).toggleStyle(.switch).disabled(space.voice != nil || space.busy)
                Button("About voice conversation", systemImage: "info.circle") { showHelp = true }
                    .labelStyle(.iconOnly).buttonStyle(.plain)
                    .popover(isPresented: $showHelp) {
                        Text("Dictate, review, then press Ask Oracle. Audio stays on this Mac. Choose Speak Reply to hear the answer.")
                            .fixedSize(horizontal: false, vertical: true).padding(12).frame(width: 240)
                    }
            }
            if conversation.enabled {
                if conversation.speaking {
                    Button("Stop Speaking", systemImage: "stop.fill", action: conversation.stop)
                } else if let reply {
                    Button("Speak Reply", systemImage: "speaker.wave.2") {
                        conversation.speak(reply, current: self.reply, using: MacReplySpeaker())
                    }.help("Read the latest completed Ask reply aloud")
                }
                if let issue = conversation.issue { ChatNotice(text: issue) }
            }
        }
        .font(.callout).controlSize(.small).frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
        .onChange(of: reply) { conversation.stop() }
        .onDisappear { conversation.reset() }
    }
}

@MainActor private final class MacReplySpeaker: NSObject, LocalSpeechOutput, AVSpeechSynthesizerDelegate {
    private let synthesizer = AVSpeechSynthesizer()
    private var completion: (@MainActor () -> Void)?

    func speak(_ text: String, finished: @escaping @MainActor () -> Void) -> Bool {
        let language = AVSpeechSynthesisVoice.currentLanguageCode()
        guard let voice = AVSpeechSynthesisVoice.speechVoices().first(where: {
            $0.language == language && $0.identifier.hasPrefix("com.apple.") &&
                !$0.voiceTraits.contains(.isPersonalVoice) && !$0.voiceTraits.contains(.isNoveltyVoice)
        }), let installed = AVSpeechSynthesisVoice(identifier: voice.identifier) else { return false }
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = installed
        completion = finished
        synthesizer.delegate = self
        synthesizer.speak(utterance)
        return true
    }

    func stop() {
        completion = nil
        synthesizer.stopSpeaking(at: .immediate)
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        Task { @MainActor [weak self] in self?.completion?() }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        Task { @MainActor [weak self] in self?.completion?() }
    }
}
