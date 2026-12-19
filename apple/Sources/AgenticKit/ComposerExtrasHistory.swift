import Foundation

// An assistant response can attest (or reject) the user turn at the end of the
// next older page. Keep that evidence, not the page of assistant/activity text.
private struct SentFilter: Sendable {
    private let unfinished: Bool
    private let failedContent: String?
    private let query: String
    private var latest = true, replied = false, failed = false
    private static let failures = ["Not sent:", "Provider start outcome is uncertain:",
                                   "Follow-up delivery is uncertain:", "Unable to complete the response:"]

    init(_ session: Session, query: String) {
        unfinished = ["running", "waiting", "error"].contains(session.status) ||
            session.queuedDispatch != nil || session.terminalQueueDispatchPending == true
        failedContent = session.failedPrompt?.content
        self.query = query.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    mutating func matches(_ messages: [Message]) -> [Message] {
        var sent = [Message]()
        for message in messages.reversed() {
            if message.role == "assistant" {
                let text = message.content.trimmingCharacters(in: .whitespacesAndNewlines)
                if message.activityStatus == "failed" ||
                    Self.failures.contains(where: { text.prefix($0.count).caseInsensitiveCompare($0) == .orderedSame }) {
                    failed = true
                } else if !text.isEmpty { replied = true }
                else if message.streaming == true { failed = true }
                continue
            }
            guard message.role == "user" else { continue }
            defer { latest = false; replied = false; failed = false }
            guard message.appGenerated != true, message.streaming != true, message.activityStatus != "pending",
                  !message.content.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  query.isEmpty || message.content.localizedCaseInsensitiveContains(query) else { continue }
            let trailing = latest && (unfinished || message.content == failedContent)
            if message.deliveryConfirmed == true || (message.deliveryState == nil && (replied || (!failed && !trailing))) {
                sent.append(message)
            }
        }
        return sent.sorted { $0.createdAt > $1.createdAt }
    }
}

extension Session {
    package func sentAcrossPages(matching query: String) -> [Message] {
        var filter = SentFilter(self, query: query)
        return filter.matches(messages)
    }
}

package struct SentPage: Decodable, Sendable {
    fileprivate let messages: [Message]
    fileprivate let messagesStart, messagesTotal: Int
}

package struct SentCursor: Sendable {
    fileprivate let owner: Target
    fileprivate var offset: Int
    fileprivate var id: String
    fileprivate var total: Int
    fileprivate static let limit = 100

    @MainActor package func read(using hub: Hub) async throws -> SentPage {
        guard let key = owner.key, offset > 0, offset < total, !id.isEmpty, id.utf16.count <= 1024,
              id.rangeOfCharacter(from: .controlCharacters) == nil,
              try hub.authorize(key.computer) == owner.generation else { throw HubError.changed }
        let path = try hub.route(key) + "/messages?before=\(offset)&beforeId=\(Origin.encode(id))&limit=\(Self.limit)"
        let page: SentPage = try await hub.request(path)
        guard try hub.authorize(key.computer) == owner.generation, hub.verified.session(key) != nil,
              page.messagesTotal >= total, page.messagesStart == max(0, offset - Self.limit),
              page.messages.count == offset - page.messagesStart else { throw HubError.changed }
        return page
    }
}

package struct SentHistory: Sendable {
    package let loaded: [Message]
    package private(set) var older = [Message]()
    package var remaining: Int { cursor.offset }
    private var filter: SentFilter
    private var cursor: SentCursor
    private let start: Int
    private let firstID, launchID: String?
    private let loadedIDs: Set<String>
    private var previousIDs = Set<String>()

    @concurrent package static func start(_ detail: Session, owner: Target, query: String) async throws -> Self {
        try Task.checkCancellation()
        let offset = detail.messagesStart ?? 0
        let count = detail.messages.count
        let ids = Set(detail.messages.map(\.id))
        guard detail.key == owner.key, offset >= 0, offset <= Int.max - count, offset == 0 || count > 0,
              detail.messagesTotal == nil || detail.messagesTotal == offset + count,
              ids.count == count, !ids.contains("") else { throw HubError.changed }
        var filter = SentFilter(detail, query: query)
        let loaded = filter.matches(detail.messages)
        let cursor = SentCursor(owner: owner, offset: offset, id: detail.messages.first?.id ?? "", total: offset + count)
        return Self(loaded: loaded, filter: filter, cursor: cursor, start: offset, firstID: detail.messages.first?.id,
                    launchID: detail.launchId, loadedIDs: ids)
    }

    @MainActor private func validate(_ space: Workspace) throws {
        try Task.checkCancellation()
        let owner = cursor.owner
        guard space.ready, space.selection == owner, let key = owner.key,
              space.data.current(key.computer), space.data.generation(key.computer) == owner.generation,
              let detail = space.detail, detail.key == key, space.detailError == nil,
              detail.launchId == launchID, detail.messagesStart == start,
              detail.messages.first?.id == firstID else { throw HubError.changed }
    }

    // Each explicit request scans at most 20 pages. Finish the current page
    // before pausing so that the next cursor never skips a match.
    @MainActor package func next(in space: Workspace, read: @MainActor (SentCursor) async throws -> SentPage,
                                 progress: (Int) -> Void = { _ in }) async throws -> Self {
        var result = self
        result.older = []
        var seen = previousIDs
        var bytes = 0
        for _ in 0..<20 {
            guard result.remaining > 0 else { break }
            try validate(space)
            let page = try await read(result.cursor)
            try validate(space)
            let ids = Set(page.messages.map(\.id))
            guard let first = page.messages.first, ids.count == page.messages.count,
                  ids.allSatisfy({ !$0.isEmpty && $0.utf16.count <= 1024 && $0.rangeOfCharacter(from: .controlCharacters) == nil }),
                  ids.isDisjoint(with: loadedIDs), ids.isDisjoint(with: seen)
            else { throw HubError.changed }
            seen.formUnion(ids)
            result.previousIDs = ids
            result.cursor.offset = page.messagesStart
            result.cursor.id = first.id
            result.cursor.total = page.messagesTotal
            let (filter, matches) = await result.filtering(page.messages)
            try validate(space)
            result.filter = filter
            result.older.append(contentsOf: matches)
            bytes += matches.reduce(0) { $0 + $1.content.utf8.count }
            progress(result.remaining)
            if result.older.count >= 100 || bytes >= 4 * 1024 * 1024 { break }
        }
        if result.older.isEmpty { result.older = older }
        return result
    }

    @concurrent private func filtering(_ messages: [Message]) async -> (SentFilter, [Message]) {
        var updated = filter
        let matches = updated.matches(messages)
        return (updated, matches)
    }
}
