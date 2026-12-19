import Foundation
import Observation

package struct LocalSpeechReply: Equatable {
    private let target: Target
    private let questionID, id: String
    package let text: String

    package init?(_ oracle: Oracle, for target: Target) {
        guard target.key == nil, oracle.available, oracle.status == "idle", oracle.streaming == nil,
              let reply = oracle.messages.last, reply.role == "assistant", !reply.id.isEmpty,
              reply.streaming != true, reply.confirmation == nil, reply.appGenerated != true,
              reply.activityStatus != "failed", reply.activityStatus != "pending",
              let question = oracle.messages.dropLast().last(where: { $0.role == "user" }),
              question.answerOnly == true, !question.id.isEmpty, question.state != "queued",
              question.appGenerated != true, question.streaming != true, question.activityStatus != "pending",
              !reply.content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return nil }
        self.target = target
        questionID = question.id
        id = reply.id
        text = reply.content
    }
}

@MainActor package protocol LocalSpeechOutput: AnyObject {
    func speak(_ text: String, finished: @escaping @MainActor () -> Void) -> Bool
    func stop()
}

@MainActor @Observable
package final class OracleConversation {
    package private(set) var enabled = false
    package private(set) var issue: String?
    package var speaking: Bool { playback != nil }
    private var playback: UUID?
    private var output: (any LocalSpeechOutput)?

    package init() {}

    package func enable() { enabled = true }

    package func speak(_ reply: LocalSpeechReply, current: LocalSpeechReply?, using speaker: any LocalSpeechOutput) {
        guard enabled, !speaking, reply == current else { return }
        issue = nil
        let token = UUID()
        playback = token
        output = speaker
        let started = speaker.speak(reply.text) { [weak self] in
            guard let self, playback == token else { return }
            playback = nil
            output = nil
        }
        if !started {
            stop()
            issue = "No installed Mac voice is available for this language."
        }
    }

    package func stop() {
        output?.stop()
        output = nil
        playback = nil
        issue = nil
    }

    package func reset() {
        stop()
        enabled = false
    }
}
