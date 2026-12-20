#if os(macOS)
import CNativeASR
import Foundation

// One serial decoder per recording. No model/file work runs on the main actor
// or audio tap. End-of-input is explicit: a cancellation never flushes text.
package actor ASRDecoder {
    package struct Update: Sendable {
        package let text: String
        package let final: Bool
    }

    private final class Session {
        let handle: OpaquePointer
        init(_ model: ASRAsset, in store: ASRStore) throws {
            guard asr_available() != 0 else { throw ASRFault.unavailable }
            try store.verify(model)
            try Task.checkCancellation()
            func path(_ file: ASRAsset.File) -> String {
                store.directory(model).appending(path: file.name).path
            }
            guard let handle = asr_create(path(model.encoder), path(model.decoder), path(model.joiner),
                                          path(model.tokens), model.streaming ? 1 : 0,
                                          model.english ? 80 : 128, model.english ? 1 : 4)
            else { throw ASRFault.unavailable }
            self.handle = handle
        }
        deinit { asr_destroy(handle) }
    }

    private let model: ASRAsset
    private var session: Session?
    private var previous = ""
    private var agreement = ASRAgreement()

    package init(model: ASRAsset, store: ASRStore) async throws {
        self.model = model
        try load(store)
    }

    private func load(_ store: ASRStore) throws {
        session = try Session(model, in: store)
        // Web's Zipformer preset needs one second of silence before speech.
        if model.english { _ = try decode(Array(repeating: 0, count: 16_000)) }
    }

    private func decode(_ block: [Float], final: Bool = false) throws -> String {
        try Task.checkCancellation()
        guard let session, let count = Int32(exactly: block.count), count > 0,
              let result = asr_decode(session.handle, block, count, final ? 1 : 0),
              var text = String(validatingCString: result) else { throw ASRFault.interrupted }
        try Task.checkCancellation()
        text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if model.english {
            text = text.lowercased().replacingOccurrences(of: #"(^|\s)i(?=$|\s|['’])"#,
                                                         with: "$1I", options: .regularExpression)
        }
        return text
    }

    package func accept(_ block: [Float]) throws -> [Update] {
        try Task.checkCancellation()
        guard session != nil else { throw ASRFault.interrupted }
        guard !block.isEmpty else { return [] }
        if !model.streaming {
            guard agreement.append(block) else { return [] }
            let json = try decode(agreement.padded)
            return try agreement.pass(json)
        }
        let text = try decode(block)
        guard text != previous else { return [] }
        previous = text
        return [Update(text: text, final: false)]
    }

    package func finish() throws -> Update {
        guard session != nil else { throw ASRFault.interrupted }
        defer { session = nil; agreement = ASRAgreement() }
        let text: String
        if model.streaming {
            text = try decode(Array(repeating: 0, count: 6400), final: true)
        } else {
            text = try agreement.finish(decode(agreement.padded))
        }
        return Update(text: text, final: true)
    }
}
#endif
