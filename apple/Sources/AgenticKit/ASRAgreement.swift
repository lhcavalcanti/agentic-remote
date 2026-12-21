#if os(macOS)
import Foundation

// LocalAgreement-2 over Parakeet's timed sentencepiece tokens. The rolling
// window carries one second of context before the last confirmed word.
struct ASRAgreement {
    private struct Pass: Decodable {
        let tokens: [String]
        let timestamps: [Double]
        let durations: [Double]?
    }

    private struct Word {
        var text: String
        let start: Double
        var end: Double
        var key: String { text.lowercased().filter { $0.isLetter || $0.isNumber || $0 == "'" } }
    }

    private var offset = 0
    private var confirmedTo = 0.0
    private var anchor: Word?
    private var tentative: [Word] = []
    private var hasText = false
    private var audio: [Float] = []
    private var newFrames = 0
    private var end: Double { Double(offset + audio.count) / 16_000 }
    var padded: [Float] { audio + Array(repeating: 0, count: 16_000) }

    mutating func append(_ block: [Float]) -> Bool {
        audio.append(contentsOf: block)
        newFrames += block.count
        return newFrames >= 12_000 && end - confirmedTo >= 0.4
    }

    private func words(_ json: String) throws -> [Word] {
        let pass = try JSONDecoder().decode(Pass.self, from: Data(json.utf8))
        guard pass.timestamps.count == pass.tokens.count else { throw ASRFault.interrupted }
        var words = [Word]()
        for (i, token) in pass.tokens.enumerated() {
            let text = String(token.drop { $0 == " " || $0 == "▁" })
            guard !text.isEmpty else { continue }
            let start = Double(offset) / 16_000 + pass.timestamps[i]
            let duration = pass.durations.flatMap { $0.indices.contains(i) ? $0[i] : nil } ?? 0
            let stop = min(end, start + max(0.04, duration))
            if !words.isEmpty && (text == token || text.allSatisfy({ $0.isPunctuation || $0.isSymbol })) {
                let last = words.count - 1
                words[last].text += text
                words[last].end = max(words[last].end, stop)
            } else {
                words.append(Word(text: text, start: start, end: stop))
            }
        }
        let candidates = words.filter { $0.start < end }
        if let anchor, let match = candidates.indices
            .filter({ abs(candidates[$0].start - anchor.start) <= 0.30 && candidates[$0].key == anchor.key })
            .min(by: { abs(candidates[$0].start - anchor.start) < abs(candidates[$1].start - anchor.start) }) {
            return Array(candidates.dropFirst(match + 1))
        }
        return candidates.filter { $0.start >= confirmedTo - 0.12 }
    }

    private func format(_ words: [Word]) -> String {
        words.isEmpty ? "" : (hasText ? " " : "") + words.map(\.text).joined(separator: " ")
    }

    mutating func pass(_ json: String) throws -> [ASRDecoder.Update] {
        newFrames = 0
        let fresh = try words(json)
        let common = zip(fresh, tentative).prefix { a, b in a.key == b.key }.count
        var count = common
        if end - confirmedTo > 15 {
            count = max(count, fresh.prefix { $0.end <= end - 5 }.count)
        }
        var updates = [ASRDecoder.Update]()
        if count > 0 {
            let agreed = Array(fresh.prefix(count))
            let last = agreed[count - 1]
            let boundary = count == common ? min(last.end, tentative[count - 1].end) : last.end
            confirmedTo = max(confirmedTo, boundary)
            anchor = last
            updates.append(.init(text: format(agreed), final: true))
            hasText = true
        }
        let old = format(tentative)
        tentative = Array(fresh.dropFirst(count))
        let partial = format(tentative)
        if count > 0 ? !partial.isEmpty : partial != old {
            updates.append(.init(text: partial, final: false))
        }
        if tentative.isEmpty && end - confirmedTo >= 2 {
            confirmedTo = end - 0.5
            anchor = nil
        }
        let context = max(0, (anchor?.start ?? confirmedTo) - 1)
        let drop = min(audio.count, max(0, Int(context * 16_000) - offset))
        audio.removeFirst(drop)
        offset += drop
        return updates
    }

    func finish(_ json: String) throws -> String {
        try format(words(json))
    }
}
#endif
