import AgenticKit
import AVFoundation
import SwiftUI

struct DictationPanel: View {
    let voice: VoiceDraft
    let space: Workspace
    @Theme private var theme
    @PhoneState private var confirmInstall = false

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                #if DEBUG && targetEnvironment(simulator)
                if voice.synthetic { Text("Synthetic speech · No microphone").font(.callout.bold()) }
                else { Label("On-device dictation", systemImage: "waveform").font(.headline) }
                #else
                Label("On-device dictation", systemImage: "waveform").font(.headline)
                #endif
                Spacer()
                Button(voice.phase == .failed ? "Dismiss" : "Cancel", action: space.cancelVoice).frame(minHeight: 44)
            }
            switch voice.phase {
            case .checking: ProgressView("Checking speech models…")
            case .starting: ProgressView("Preparing microphone…")
            case .installing: ProgressView("Installing speech model…")
            case .transcribing: ProgressView("Finishing draft…")
            case .failed: Notice(text: voice.issue)
            case .confirm:
                if let locale = voice.locale {
                    Picker("Language", selection: Binding(get: { locale }, set: { voice.select($0) })) {
                        ForEach(voice.languages, id: \.identifier) { language in
                            Text(Locale.current.localizedString(forIdentifier: language.identifier) ?? language.identifier)
                                .tag(language)
                        }
                    }.pickerStyle(.menu)
                    switch voice.model {
                    case .installed:
                        Text(voice.issue.isEmpty ? "Two-minute limit. Review the text before sending." : voice.issue).font(.footnote)
                        Button(action: voice.start) { ActionLabel(title: "Start recording", symbol: "mic", primary: true) }
                    case .missing:
                        Button { confirmInstall = true } label: { ActionLabel(title: "Install speech model…", symbol: "arrow.down.circle") }
                    case .downloading:
                        Button("Downloading · Check again") { voice.select(locale) }.frame(minHeight: 44)
                    case .unsupported: Notice(text: "Choose another language, or use keyboard dictation.")
                    }
                }
            case .recording:
                TimelineView(.periodic(from: .now, by: 0.2)) { tick in
                    HStack {
                        Label("Recording", systemImage: "record.circle").foregroundStyle(theme.amber)
                        ProgressView(value: voice.level).accessibilityLabel("Input level")
                        Text("\(max(0, 120 - Int(tick.date.timeIntervalSince(voice.started))))s").monospacedDigit()
                    }
                }
                Button { voice.transcribe() } label: {
                    ActionLabel(title: "Stop and add to draft", symbol: "stop.fill", primary: true)
                }
            }
        }
        .confirmationDialog("Download a speech model from Apple?", isPresented: $confirmInstall, titleVisibility: .visible) {
            Button("Download and install") { if let language = voice.locale { voice.install(language) } }
            Button("Cancel", role: .cancel) {}
        }
        .onReceive(NotificationCenter.default.publisher(for: .AVAudioEngineConfigurationChange).receive(on: RunLoop.main)) { _ in
            if voice.phase == .recording { voice.interrupt() }
        }
        #if os(iOS)
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification).receive(on: RunLoop.main)) { note in
            if let kind = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
               kind == AVAudioSession.InterruptionType.began.rawValue { voice.interrupt() }
        }
        #endif
    }
}
