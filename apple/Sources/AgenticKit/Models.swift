import Foundation

package struct Key: Codable, Hashable, Sendable {
    package let computer: String
    package let session: String
    package init(computer: String, session: String) {
        self.computer = computer
        self.session = session
    }
    package var orderID: String { "\(computer):\(session)" }
}

package struct Computer: Decodable, Identifiable, Sendable {
    package struct Provider: Decodable, Sendable {
        let id: String
        let available: Bool
        package var terminalBacked, supportsSteering, supportsSideQuestions, supportsRecoverableClose: Bool?
        package var supportsSessionFork, supportsSessionResources, supportsActivityDetails, supportsBackgroundTaskDetails: Bool?
        package var supportsTmuxMigration, supportsQueuedPromptDispatch, supportsContextRecovery: Bool?
        package var supportsSessionRetention, supportsBackgroundTasks: Bool?
        package var supportsLaunchIdentity: Bool?
    }
    package let id, name: String
    package let isLocal, online: Bool
    package var supportsSteerRoute: Bool?
    package var lifecycleGeneration: String?
    package var registrationId, version: String?
    package struct Telemetry: Decodable, Sendable { let enabled: Bool; let version: Int }
    package var hostTelemetry: Telemetry?
    var providers: [Provider]?
    package func capability(_ provider: String?) -> Provider? { providers?.first { $0.id == provider && $0.available } }
    package var options: [String] {
        ["copilot", "claude"].filter { id in
            providers?.contains { $0.available && $0.id == id } == true
        }
    }
}

package struct Message: Decodable, Identifiable, Sendable {
    package let id, role, content, createdAt: String
    package var activityStatus, activityResult, deliveryState, state: String?
    package var activityKind, activityGroupId: String?
    package var activityDurationMs: Double?
    package var streaming, answerOnly: Bool?
    package var appGenerated, deliveryConfirmed: Bool?
    package var attachments: [OracleFile]?
    package var startedAt, source: String?
    package struct Confirmation: Decodable, Sendable, Equatable {
        package let kind, computerId, sessionId, title, state: String
    }
    package var confirmation: Confirmation?
}

package struct Session: Decodable, Sendable {
    package struct Fork: Decodable, Sendable, Equatable { package let sessionId: String }
    package var forkedFrom: Fork?
    package struct Runtime: Decodable, Sendable {
        package var model, mode, reasoningEffort, contextTier: String?
        package var allowAllPermissions: Bool?
        package var contextTokens, contextTokenLimit: Int?
        package var contextEstimated: Bool?
    }
    package let id, title, cwd, computerId, computerName: String
    package internal(set) var status: String
    package let updatedAt: String
    package var messages: [Message]
    package var messagesStart, queuedCount: Int?
    package var messagesTotal, revision: Int?
    package var provider, executionMode, activity, launchId: String?
    package var replacedSessionIds: [String]?
    package var retention: SessionRetention?
    package var interruption: SessionInterruption?
    package var archivedAt, closedAt: String?
    package struct Receipt: Decodable, Sendable { let deliveryId, sessionId, state: String }
    package var promptReceipts: [Receipt]?
    package var runtime: Runtime?
    package var pendingPermission, pendingUserInput: Prompt?
    package var failedPrompt: FailedPrompt?
    package var prompt: Prompt? { pendingPermission ?? pendingUserInput }
    package var isOpen, launchStopping, terminalQueueDispatchPending, recoveryAcknowledgementPending: Bool?
    package var foregroundTurnActive: Bool?
    package var foregroundTurnId: String?
    package var recoverySeedState: String?
    package var queuedPrompts: [Queued]?
    package var queuedDispatch: QueuedDispatch?
    package struct Queued: Decodable, Identifiable, Sendable, Equatable {
        package let id, content: String
        package var command, steer: Bool?
        package var folderTrustRequestId: String?
    }
    package struct QueuedDispatch: Decodable, Sendable, Equatable {
        package let state: String
        package let promptId, attemptId, content, message: String?
    }
    package struct FailedPrompt: Decodable, Sendable, Equatable {
        package let content, failedAt, reason: String?
        package let uncertain: Bool?
    }

    package var key: Key { Key(computer: computerId, session: id) }
    func endedTurn(after previous: String) -> Bool {
        guard status != previous else { return false }
        return status == "error" || (status == "idle" && (previous == "running" || previous == "waiting")
            && prompt == nil && (queuedCount ?? 0) == 0)
    }

    package func sent(matching query: String) -> [Message] {
        sentAcrossPages(matching: query)
    }
    package var needsYou: Bool {
        ["waiting", "error"].contains(status) || pendingPermission != nil || pendingUserInput != nil || failedPrompt != nil
    }
    package var writable: Bool {
        ["idle", "running", "error"].contains(status) && isOpen != false && prompt == nil && failedPrompt == nil &&
        queuedDispatch == nil && interruption == nil && archivedAt == nil && launchStopping != true &&
        terminalQueueDispatchPending != true && recoveryAcknowledgementPending != true && recoverySeedState == nil
    }
    package func foreground(_ tasks: Background?) -> Bool {
        guard status == "running" else { return false }
        if let foregroundTurnActive { return foregroundTurnActive }
        guard let tasks, tasks.runningCount > 0 || tasks.tasks.contains(where: { ["queued", "running"].contains($0.status) })
        else { return true }
        return prompt != nil || messages.last(where: { $0.role == "assistant" })?.streaming == true ||
            tasks.tasks.contains { $0.status == "running" && $0.executionMode == "sync" }
    }
    package func offersQueue(_ tasks: Background?) -> Bool {
        status == "running" || (executionMode == "sdk" && (tasks?.hasRunningBackgroundAgent ??
            tasks?.tasks.contains { $0.type == "agent" && $0.executionMode == "background" && $0.status == "running" } ?? false))
    }
    func replaceTerminalDraft(enqueue: Bool) -> Bool? {
        !enqueue && (status == "idle" || status == "error") && provider == "copilot" && executionMode == "tmux" ? true : nil
    }
    package var engine: String {
        let label = provider == "claude" ? "Claude" : provider == "copilot" ? "Copilot" : "Agent"
        return label + (executionMode == "tmux" ? " · tmux" : executionMode == "sdk" ? " SDK" : "")
    }
}

package struct Snapshot: Sendable {
    package var computers: [Computer] = []
    package var sessions: [Session] = []
    package var unread: Set<String> = []
    var authority: Set<String> = []
    package var order = SessionOrder()
    package var categories: [Category] = []
    package var categoryRevision = -1
    package var collapsedShows = "attention-unread"
    package var supportsGuardedReorder = false
    package var settings: HubSettings?
    package internal(set) var settingsTemporarilyUnavailable = false
    package var sessionAlerts: Bool { (settings?.values.notificationScope ?? "all") == "all" }
    package var manualOrder: Bool { (settings?.values.sessionSort ?? "custom") == "custom" }
    // A missing sort key means custom. A missing settings response is only a display fallback.
    package var canReorderSessions: Bool { settings != nil && !settingsTemporarilyUnavailable && manualOrder }
    var lastOpened: Key?

    mutating func apply(_ value: SessionOrder) {
        guard value.revision >= order.revision else { return }
        order = value
        unread = value.unread ?? []
        guard !value.order.isEmpty else { return }
        var positions = [String: Int]()
        for lane in value.order.values {
            for (index, key) in lane.enumerated() { positions[key] = index }
        }
        sessions.sort { (positions[$0.key.orderID] ?? .max) < (positions[$1.key.orderID] ?? .max) }
    }

    package func current(_ id: String) -> Bool {
        authority.contains(id) && computers.contains { $0.id == id && $0.online }
    }
    package func canReadPassively(_ id: String) -> Bool {
        current(id) && supportsPassiveReads(id)
    }
    func supportsPassiveReads(_ id: String) -> Bool {
        guard let machine = computers.first(where: { $0.id == id }) else { return false }
        if machine.isLocal { return true }
        guard let version = machine.version,
              let match = version.wholeMatch(of: /([0-9]+)\.([0-9]+)\.([0-9]+)(?:\+[a-zA-Z0-9.-]+)?/),
              let major = Int(match.1), let minor = Int(match.2), let patch = Int(match.3) else { return false }
        return (major, minor, patch) >= (1, 15, 1)
    }
    package func session(_ key: Key) -> Session? { sessions.first { $0.key == key } }
    package func capability(_ row: Session) -> Computer.Provider? {
        computers.first { $0.id == row.computerId }?.capability(row.provider)
    }
    package func supportsPhoneMessages(_ row: Session) -> Bool {
        guard canReadPassively(row.computerId), let provider = capability(row) else { return false }
        return row.executionMode == "sdk" ||
            (row.executionMode == "tmux" && row.provider == "copilot" && provider.supportsLaunchIdentity == true)
    }
    package func generation(_ id: String) -> String? {
        computers.first { $0.id == id }?.lifecycleGeneration
    }
}

package struct SessionOrder: Decodable, Sendable {
    package var revision: Int
    package var order: [String: [String]]
    package var showHidden: Bool?
    package var hidden, unread: Set<String>?
    init() { revision = -1; order = [:] }
}

package struct Category: Decodable, Sendable, Identifiable {
    package let id, name: String
    package let collapsed: Bool
    package let sessions: [String]
}

package struct Knowledge: Decodable, Sendable {
    package struct Root: Decodable, Sendable {
        package var id, computerId, lifecycleGeneration: String?
        package let name, path, computerName: String
    }
    package let computerId, sessionId: String
    package var rootId, rootPath, knowledgeBasePath: String?
    package var root: Root?
    package var revision: Int?
    package let available: Bool
}

package struct Background: Decodable, Sendable {
    package struct Job: Decodable, Identifiable, Sendable {
        package let id, description, status: String
        package var type, executionMode, startedAt: String?
        package var model, latestResponse, error, result: String?
        package var canCancel: Bool?

        package struct Identity: Hashable, Sendable {
            let id, description, status: String
            let startedAt: String?
            let cancellable: Bool
        }
        package var cancellable: Bool { canCancel == true && ["queued", "running"].contains(status) }
        package var identity: Identity {
            Identity(id: id, description: description, status: status, startedAt: startedAt, cancellable: cancellable)
        }
    }
    package let supported: Bool
    package let runningCount: Int
    package let tasks: [Job]
    package var hasRunningBackgroundAgent: Bool?

    package var runningLabel: String {
        let agents = tasks.filter { $0.type == "agent" && $0.status == "running" }
        let foreground = Set(agents.filter { $0.executionMode != "background" }.map(\.id)).count
        let total = max(0, min(Int.max - foreground, runningCount)) + foreground
        let count = Set(agents.map(\.id)).count
        let label = total == 1 ? "1 task" : "\(total) tasks"
        return count == 0 ? label : label + (count == 1 ? " · 1 subagent" : " · \(count) subagents")
    }
}

package struct Oracle: Decodable, Sendable {
    package struct Stream: Decodable, Sendable {
        package let messageId, content: String
    }
    package let available: Bool
    package let status: String
    package var messages: [Message]
    package var streaming: Stream?
    package var unavailableReason: String?
    package struct Settings: Decodable, Sendable {
        package var model, defaultModel, sessionBackend, sessionClosePolicy: String?
    }
    package var settings: Settings?
}
