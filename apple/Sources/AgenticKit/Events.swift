import Foundation

package enum EventUpgradeError: Error { case unauthorized }

enum HubSignal: Int, Comparable {
    case oracle, tail, tasks, roster, catalog, opened
    static func < (lhs: Self, rhs: Self) -> Bool { lhs.rawValue < rhs.rawValue }
}

private struct EventHeader: Decodable {
    struct Row: Decodable { let id, computerId: String; let status: String?; let revision: Int? }
    let type: String
    let session: Row?
    let computerId, sessionId: String?
    let lifecycleGeneration: String?

    @MainActor func signal(_ space: Workspace) -> HubSignal? {
        switch type {
        case "session.upserted", "session.patched":
            if let session {
                let key = Key(computer: session.computerId, session: session.id)
                if let lifecycleGeneration, lifecycleGeneration != space.data.generation(key.computer) { return .catalog }
                space.observeSessionEvent(key, revision: session.revision, status: session.status)
                if session.status == "running", space.data.session(key)?.status == "running" {
                    return key == space.selection?.key && space.readerVisible && !space.chatCovered ? .tail : nil
                }
            }
            return .roster
        case "session.tasks.updated", "session.tasks.patched":
            guard let key = space.selection?.key, key.computer == computerId, key.session == sessionId,
                  !space.inspector.intersection([.background, .taskSummary]).isEmpty else { return nil }
            if let lifecycleGeneration, lifecycleGeneration != space.data.generation(key.computer) { return .catalog }
            space.invalidateTasks()
            return .tasks
        case "session.order.updated",
             "session.knowledge.updated", "error": return .roster
        case "session.removed", "session.categories.updated", "settings.updated",
             "computer.updated", "computer.removed": return .catalog
        case "manager.status", "manager.message", "manager.delta", "manager.sessions",
             "manager.reset", "manager.settings":
            return (space.readerVisible || space.oracleVisible) && space.inspector.contains(.oracle) ? .oracle : nil
        default: return nil
        }
    }
}

@MainActor final class EventFeed {
    static let suffix = "/api/events?patches=1&window=1&tasks=changes&keepalive=1"
    private var socket: URLSessionWebSocketTask?
    private var network: URLSession?
    private var flush: Task<Void, Never>?
    private var pending: HubSignal?
    private var attempt = UUID()

    func close() {
        attempt = UUID()
        flush?.cancel()
        flush = nil
        pending = nil
        socket?.cancel(with: .goingAway, reason: nil)
        network?.invalidateAndCancel()
        socket = nil
        network = nil
    }

    private func enqueue(_ signal: HubSignal, space: Workspace) {
        let latest = max(signal, pending ?? signal)
        if let pending, pending != signal, latest < .roster { self.pending = .roster }
        else { pending = latest }
        guard flush == nil else { return }
        let id = attempt
        flush = Task { [weak space] in
            defer { if id == attempt { flush = nil } }
            while id == attempt, let space, pending != nil {
                let delay = switch pending {
                case .opened: 60
                case .oracle: 1500
                case .tail: 650
                default: space.readerVisible ? 400 : 900
                }
                do { try await Task.sleep(for: .milliseconds(delay)) } catch { return }
                guard id == attempt, !Task.isCancelled else { return }
                if space.busy || space.refreshing { continue }
                guard let hint = pending else { return }
                pending = nil
                await space.reconcile(hint, from: self)
            }
        }
    }

    func observe(_ request: URLRequest, space: Workspace) async throws {
        close()
        let id = attempt
        let session = Hub.directSession { [weak self, weak space] in
            guard let self, let space, self.attempt == id else { return }
            self.enqueue(.opened, space: space)
        }
        network = session
        let task = session.webSocketTask(with: request)
        socket = task
        task.maximumMessageSize = 4 * 1024 * 1024
        defer { if attempt == id { close() } }
        task.resume()
        try await withTaskCancellationHandler {
            while !Task.isCancelled, attempt == id {
                let message: URLSessionWebSocketTask.Message
                do { message = try await task.receive() }
                catch {
                    // Foundation exposes a failed upgrade on the task, not the receive error.
                    if !Task.isCancelled, attempt == id, (task.response as? HTTPURLResponse)?.statusCode == 401 {
                        throw EventUpgradeError.unauthorized
                    }
                    throw error
                }
                guard !Task.isCancelled, attempt == id else { return }
                let bytes: Data
                switch message {
                case .data(let data): bytes = data
                case .string(let text): bytes = Data(text.utf8)
                @unknown default: continue
                }
                let event = try JSONDecoder().decode(EventHeader.self, from: bytes)
                if let signal = event.signal(space) { enqueue(signal, space: space) }
            }
        } onCancel: { task.cancel(with: .goingAway, reason: nil) }
    }
}
