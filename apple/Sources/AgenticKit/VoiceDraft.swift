import Foundation
import Observation

package enum LocalSpeechModel { case unsupported, missing, downloading, installed }
package enum LocalSpeechEvent { case text(String, final: Bool), failed }

@MainActor package protocol LocalSpeechSource: AnyObject {
    var level: Float { get }
    var streamingOnly: Bool { get }
    var needsPermission: Bool { get }
    func languages() async -> [Locale]
    func status(_ locale: Locale) async -> LocalSpeechModel
    func install(_ locale: Locale) async throws
    func authorize() async -> Bool
    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws
    func finish() async throws
    func cancel()
}

extension LocalSpeechSource {
    package var streamingOnly: Bool { false }
    package var needsPermission: Bool { false }
}

// The only write capabilities available to a dictation session.
@MainActor package protocol VoiceWorkspace: AnyObject {
    var voice: VoiceDraft? { get }
    var voiceAvailable: Bool { get }
    var conversation: OracleConversation { get }
    var selection: Target? { get }
    var oracleTarget: Target { get }
    func draft(_ target: Target) -> String
    func edit(_ text: String, for target: Target)
    func commitVoice(_ text: String, for target: Target)
    func cancelVoice()
}

extension VoiceWorkspace {
    package func commitVoice(_ text: String, for target: Target) { edit(text, for: target) }
}

extension Workspace: VoiceWorkspace {}

extension VoiceWorkspace {
    package func interruptVoice() {
        voice?.interrupt()
        cancelVoice()
    }
}

@MainActor @Observable
package final class VoiceDraft {
    package enum Phase { case checking, confirm, installing, starting, recording, transcribing, failed }
    package let target: Target
    package private(set) var phase: Phase = .checking
    package private(set) var languages = [Locale]()
    package private(set) var locale: Locale?
    package private(set) var model: LocalSpeechModel = .unsupported
    package private(set) var issue = ""
    package private(set) var started = Date.now
    package private(set) var preview = ""
    package var level: Float { source.level }
    #if DEBUG && targetEnvironment(simulator)
    package var synthetic: Bool { source is SampleSpeech }
    #endif
    @ObservationIgnored package private(set) var operation: Task<Void, Never>?
    private weak var space: (any VoiceWorkspace)?
    private let source: any LocalSpeechSource
    private let recordingLimit: Duration
    private var transcript = ""
    private var insertion: NSRange?
    private var original = ""
    private var detached = false
    private var delivery: (@MainActor (String) -> Void)?
    private var timeout: Task<Void, Never>?
    private var cancelled = false
    private var awaitingConsent = false

    package init(target: Target, space: any VoiceWorkspace, source: any LocalSpeechSource,
                 recordingLimit: Duration? = nil) {
        self.target = target
        self.space = space
        self.source = source
        #if os(iOS)
        self.recordingLimit = recordingLimit ?? .seconds(120)
        #else
        self.recordingLimit = recordingLimit ?? .seconds(900)
        #endif
    }

    private func current() -> Bool {
        guard !cancelled else { return false }
        guard let space, space.voice === self, !space.conversation.speaking,
              target == space.selection || target == space.oracleTarget || detached else {
            fail("Dictation is no longer available for this draft.")
            return false
        }
        return true
    }

    /// Only the original text and adjacent user edits enter draft storage until finalization.
    package func place(at range: NSRange) {
        guard phase != .recording, phase != .transcribing, let space,
              Range(range, in: space.draft(target)) != nil else { return }
        original = space.draft(target)
        insertion = range
    }

    private func insert(_ text: String) -> (text: String, range: NSRange) {
        let draft = space?.draft(target) ?? ""
        let end = NSRange(location: draft.utf16.count, length: 0)
        let at = draft.utf8.elementsEqual(original.utf8) ? insertion ?? end : end
        guard !text.isEmpty, let range = Range(at, in: draft) else { return (draft, at) }
        let left = draft[..<range.lowerBound], right = draft[range.upperBound...]
        let before = left.last?.isWhitespace == false && text.first?.isPunctuation != true ? " " : ""
        let after = right.first?.isWhitespace == false && right.first?.isPunctuation != true ? " " : ""
        let words = before + text + after
        return (String(left) + words + String(right), NSRange(location: at.location, length: words.utf16.count))
    }

    package var displayed: String { insert(preview.trimmingCharacters(in: .whitespacesAndNewlines)).text }
    package var span: NSRange { insert(preview.trimmingCharacters(in: .whitespacesAndNewlines)).range }
    package var tentativeLength: Int { max(0, preview.utf16.count - transcript.utf16.count) }

    package func applyEdit(_ range: NSRange, replacement: String) {
        guard !detached, let space, current(), phase == .recording || phase == .transcribing,
              let changed = Range(range, in: displayed) else { return }
        delivery = nil
        let text = displayed.replacingCharacters(in: changed, with: replacement)
        let draft = space.draft(target)
        var base = draft == original ? insertion ?? NSRange(location: draft.utf16.count, length: 0) :
            NSRange(location: draft.utf16.count, length: 0)
        var mapped = range
        if NSMaxRange(range) <= span.location {
            base.location += replacement.utf16.count - range.length
        } else if range.location >= NSMaxRange(span) {
            mapped.location += base.length - span.length
        } else {
            space.edit(text, for: target)
            space.cancelVoice()
            return
        }
        guard let adjacent = Range(mapped, in: draft) else { return }
        original = draft.replacingCharacters(in: adjacent, with: replacement)
        insertion = base
        space.edit(original, for: target)
    }

    package func prepare() {
        guard operation == nil, current() else { return }
        operation = Task {
            let available = await source.languages()
            guard current() else { return }
            languages = available
            guard let first = available.first else {
                fail("On-device transcription isn’t supported on this device.")
                return
            }
            await checkModel(first)
        }
    }

    package func select(_ language: Locale) {
        guard phase == .confirm, languages.contains(language), current() else { return }
        phase = .checking
        operation = Task { await checkModel(language) }
    }

    private func checkModel(_ language: Locale) async {
        let status = await source.status(language)
        guard current() else { return }
        locale = language
        model = status
        phase = .confirm
    }

    package func install(_ language: Locale) {
        guard phase == .confirm, model == .missing, language == locale, current() else { return }
        phase = .installing
        operation = Task {
            guard current() else { return }
            do {
                try await source.install(language)
                guard current() else { return }
                await checkModel(language)
            } catch { fail("Couldn’t install this speech model. Check your connection and storage, then try again.") }
        }
    }

    package func start() {
        guard phase == .confirm, let locale, model == .installed, space?.voiceAvailable == true, current() else { return }
        phase = .starting
        issue = ""
        operation = Task { [self] in
            guard current() else { return }
            let status = await source.status(locale)
            guard current() else { return }
            guard status == .installed else { model = status; phase = .confirm; return }
            let prompted = source.needsPermission
            awaitingConsent = prompted
            let allowed = await source.authorize()
            awaitingConsent = false
            guard current() else { return }
            guard allowed else {
                fail("Enable microphone access in Settings → Privacy & Security.")
                return
            }
            // A system alert can temporarily deactivate the scene. Consent alone never starts capture.
            if prompted {
                issue = "Microphone allowed. Tap Start recording when ready."
                phase = .confirm
                return
            }
            do {
                try await source.start(locale) { [weak self] event in self?.receive(event) }
                // An input provider can finish opening the device after cancellation.
                guard current(), !Task.isCancelled else { source.cancel(); return }
                started = .now
                phase = .recording
                timeout = Task { [weak self, recordingLimit] in
                    do { try await Task.sleep(for: recordingLimit) } catch { return }
                    self?.transcribe()
                }
            } catch {
                if cancelled { source.cancel() }
                else { fail("Couldn’t start the microphone or local speech model. Check your input and try again.") }
            }
        }
    }

    private func receive(_ event: LocalSpeechEvent) {
        guard current() else { return }
        switch event {
        case .failed: fail("Local transcription was interrupted. Check the microphone and try again.")
        case .text(let text, let final):
            if final { transcript += text }
            preview = final ? transcript : transcript + text
        }
    }

    package func transcribe(then completion: (@MainActor (String) -> Void)? = nil) {
        guard phase == .recording, current() else { return }
        delivery = completion
        phase = .transcribing
        limit(30, "Local transcription timed out.")
        operation = Task {
            guard current() else { return }
            do {
                try await source.finish()
                guard current(), let space else { return }
                let text = transcript.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !text.isEmpty else { fail("No speech detected. Try again."); return }
                let final = insert(text).text
                let send = detached ? nil : delivery
                space.commitVoice(final, for: target)
                space.cancelVoice()
                if space.draft(target) == final { send?(final) }
            } catch { fail("Couldn’t finish local transcription.") }
        }
    }

    package var displayText: String {
        guard let space, space.voice === self, target == space.selection || target == space.oracleTarget else { return "" }
        return displayed
    }

    package func leave() {
        guard !cancelled, !detached else { return }
        detached = true
        delivery = nil
        if phase == .recording { transcribe() }
        else if phase != .transcribing { space?.cancelVoice() }
    }

    private func limit(_ seconds: Int, _ message: String) {
        timeout?.cancel()
        timeout = Task { [weak self] in
            do { try await Task.sleep(for: .seconds(seconds)) } catch { return }
            self?.fail(message)
        }
    }

    package func cancel() {
        cancelled = true
        delivery = nil
        operation?.cancel()
        timeout?.cancel()
        source.cancel()
        transcript = ""
        preview = ""
    }

    package func interrupt(allowPermissionPrompt: Bool = false) {
        if phase == .starting {
            guard !(allowPermissionPrompt && awaitingConsent) else { return }
            fail("Dictation didn’t start. Return to the app and start recording again.")
        } else if phase == .recording || phase == .transcribing {
            fail("Dictation interrupted.")
        }
    }

    private func fail(_ message: String) {
        guard !cancelled else { return }
        let partial = source.streamingOnly && transcript.isEmpty
        let words = (partial ? preview : transcript).trimmingCharacters(in: .whitespacesAndNewlines)
        var note = message
        if !words.isEmpty, let space, space.voice === self {
            let recovered = insert(words).text
            space.commitVoice(recovered, for: target)
            if space.draft(target) == recovered {
                note += partial ? " Review the unfinished transcript in your draft." : " Confirmed words were kept."
            }
        }
        cancel()
        phase = .failed
        issue = note
        if detached, space?.voice === self { space?.cancelVoice() }
    }
}
