import Foundation

package struct SideThread {
    package struct Entry: Identifiable {
        package let id = UUID()
        package let question: String
        package fileprivate(set) var answer, error: String?
    }

    package fileprivate(set) var open = false
    package fileprivate(set) var draft = ""
    package fileprivate(set) var entries: [Entry] = []
    package var pending: Bool { request != nil }
    fileprivate var request: Task<String?, Never>?
    fileprivate var launchID: String?

    package static let questionLimit = 4_000

    /// A bare command opens the thread; nil means this isn't a side command.
    package static func command(_ text: String) -> String? {
        let text = text.trimmingCharacters(in: .whitespacesAndNewlines)
        let name = text.prefix { !$0.isWhitespace }
        guard ["/ask", "/btw"].contains(name.lowercased()) else { return nil }
        return text.dropFirst(name.count).trimmingCharacters(in: .whitespacesAndNewlines)
    }

    fileprivate static func question(_ text: String) -> String {
        command(text) ?? text.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

extension Workspace {
    package func sideThread(_ target: Target) -> SideThread { sideThreads[target] ?? SideThread() }

    package func supportsSideQuestions(_ target: Target) -> Bool {
        guard !isSample, target.epoch == epoch, let key = target.key, let generation = target.generation,
              generation == data.generation(key.computer), generation != "pending", Hub.validID(generation),
              let row = data.session(key), row.provider == "copilot", !row.retained,
              data.capability(row)?.supportsSideQuestions == true else { return false }
        if let detail, detail.key == key {
            return detail.provider == row.provider && !detail.retained &&
                (row.launchId == nil || row.launchId == detail.launchId)
        }
        return true
    }

    package func sideUnavailable(_ target: Target) -> String? {
        guard selection == target, supportsSideQuestions(target), let key = target.key else {
            return "Side questions aren’t available for this session."
        }
        guard ready, data.current(key.computer) else { return "Computer offline. Ask when it reconnects." }
        guard detailError == nil, detail?.key == key, detail?.launchStopping != true else {
            return "Refresh the session before asking."
        }
        if voice?.target == target { return "Finish dictation before asking." }
        if sending(target) || blocked(target) { return "Finish sending your message before asking." }
        return nil
    }

    package func canAskSide(_ target: Target) -> Bool {
        let thread = sideThread(target)
        return thread.open && !thread.pending && sideUnavailable(target) == nil &&
            Hub.valid(SideThread.question(thread.draft), limit: SideThread.questionLimit)
    }

    @discardableResult
    package func openSide(_ target: Target, question: String = "") -> Bool {
        guard selection == target, supportsSideQuestions(target) else { return false }
        let text = SideThread.question(question)
        if !text.isEmpty, startSide(text, in: target) == nil {
            // If both editors contain unsent text, leave each draft in its owner.
            if let draft = sideThreads[target]?.draft, !draft.isEmpty, draft != text { return false }
            sideThreads[target, default: SideThread(launchID: detail?.launchId)].draft = text
        }
        sideThreads[target, default: SideThread(launchID: detail?.launchId)].open = true
        return true
    }

    package func closeSide(_ target: Target) {
        sideThreads[target]?.open = false
    }

    package func editSide(_ text: String, for target: Target) {
        guard selection == target, sideThreads[target]?.open == true else { return }
        sideThreads[target]?.draft = text
    }

    package func submitSide(_ target: Target) {
        guard let thread = sideThreads[target], thread.open,
              startSide(SideThread.question(thread.draft), in: target) != nil else { return }
        sideThreads[target]?.draft = ""
    }

    package func retrySide(_ id: UUID, in target: Target) {
        guard let thread = sideThreads[target], thread.open,
              let entry = thread.entries.first(where: { $0.id == id }), entry.error != nil else { return }
        _ = startSide(entry.question, in: target, retry: id)
    }

    package func clearSide(_ target: Target) {
        guard let thread = sideThreads[target] else { return }
        thread.request?.cancel()
        sideThreads[target] = SideThread(open: thread.open, draft: thread.draft, launchID: thread.launchID)
    }

    // Admission is synchronous. Once admitted, a question belongs to the original
    // target and entry, not to the current selection or its message delivery.
    func startSide(_ question: String, in target: Target, earlier: [SideExchange]? = nil,
                   retry: UUID? = nil) -> Task<String?, Never>? {
        guard sideUnavailable(target) == nil, let row = detail, sideThreads[target]?.pending != true,
              Hub.valid(question, limit: SideThread.questionLimit) else { return nil }
        var thread = sideThreads[target] ?? SideThread(launchID: row.launchId)
        let index: Int
        if let retry {
            guard let i = thread.entries.firstIndex(where: { $0.id == retry && $0.error != nil }) else { return nil }
            index = i
            thread.entries[index].error = nil
        } else {
            index = thread.entries.count
            thread.entries.append(.init(question: question))
        }
        let id = thread.entries[index].id
        let context = earlier ?? thread.entries[..<index].compactMap { entry in
            entry.answer.map { SideExchange(question: entry.question, answer: $0) }
        }
        let task = Task { [weak self] () -> String? in
            guard let self, !Task.isCancelled else { return nil }
            let answer: String?, issue: String?
            do {
                answer = try await self.readSide(question, earlier: context, row: row, target: target)
                issue = nil
            } catch {
                answer = nil
                issue = error as? HubError == .uncertain ? "No side answer received. Try again." : error.localizedDescription
            }
            guard !Task.isCancelled, var current = self.sideThreads[target],
                  current.entries.indices.contains(index), current.entries[index].id == id else { return nil }
            current.entries[index].answer = answer
            current.entries[index].error = issue
            current.request = nil
            self.sideThreads[target] = current
            return answer
        }
        thread.request = task
        sideThreads[target] = thread
        return task
    }

    func discardSide(_ target: Target) {
        sideThreads.removeValue(forKey: target)?.request?.cancel()
    }

    func pauseSideQuestions() {
        for (target, var thread) in sideThreads where thread.pending {
            thread.request?.cancel()
            thread.request = nil
            if let index = thread.entries.firstIndex(where: { $0.answer == nil && $0.error == nil }) {
                thread.entries[index].error = "Connection paused before an answer arrived."
            }
            sideThreads[target] = thread
        }
    }

    func discardSideThreads() {
        for thread in sideThreads.values { thread.request?.cancel() }
        sideThreads.removeAll()
    }

    func reconcileSideThreads() {
        for (target, thread) in sideThreads {
            guard let key = target.key, data.generation(key.computer) == target.generation else {
                discardSide(target)
                continue
            }
            // A cached listing from an offline computer cannot establish removal.
            guard data.current(key.computer) else { continue }
            guard let row = data.session(key), row.provider == "copilot", !row.retained,
                  data.capability(row)?.supportsSideQuestions == true,
                  thread.launchID == nil || row.launchId == nil || thread.launchID == row.launchId
            else { discardSide(target); continue }
        }
    }
}
