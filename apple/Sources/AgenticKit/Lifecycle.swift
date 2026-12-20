import Foundation

package struct SessionRetention: Decodable, Sendable, Equatable {
    package let pinned: Bool
    package let idleDays: Int?
}

package struct SessionInterruption: Decodable, Sendable, Equatable {
    package let detectedAt, previousStatus: String
    package let cause, message: String?
}

extension Session {
    package var retained: Bool { interruption != nil || archivedAt != nil || closedAt != nil || isOpen == false }
    package var queueSize: Int { max(queuedCount ?? 0, queuedPrompts?.count ?? 0) }

    func matchesAction(_ other: Session, operation: SessionAction? = nil) -> Bool {
        // A running turn advances revision on every delta. Destructive actions
        // and history deletion require an exact revision; live controls do not.
        let allowStream = status == "running" && operation != nil && operation?.replacesOrRemoves != true
        return key == other.key && launchId == other.launchId && provider == other.provider && executionMode == other.executionMode &&
        title == other.title && cwd == other.cwd && status == other.status && isOpen == other.isOpen &&
        (allowStream || (revision == other.revision && updatedAt == other.updatedAt)) && launchStopping == other.launchStopping &&
        archivedAt == other.archivedAt && interruption == other.interruption && closedAt == other.closedAt &&
        pendingPermission == other.pendingPermission && pendingUserInput == other.pendingUserInput &&
        recoverySeedState == other.recoverySeedState && failedPrompt == other.failedPrompt &&
        recoveryAcknowledgementPending == other.recoveryAcknowledgementPending &&
        terminalQueueDispatchPending == other.terminalQueueDispatchPending &&
        queuedDispatch?.state == other.queuedDispatch?.state && queuedPrompts == other.queuedPrompts &&
        queueSize == other.queueSize && retention == other.retention &&
        runtime?.mode == other.runtime?.mode && runtime?.model == other.runtime?.model &&
        runtime?.contextTier == other.runtime?.contextTier && runtime?.reasoningEffort == other.runtime?.reasoningEffort
    }
}

package struct SessionControls {
    let row: Session
    let provider: Computer.Provider?
    let background: Background?
    let generation: String?
    var liveCommand = false

    private var active: Bool { provider != nil && !row.retained && row.launchStopping != true }
    private var settled: Bool {
        active && row.queuedDispatch == nil && row.terminalQueueDispatchPending != true &&
        row.recoveryAcknowledgementPending != true && !["pending", "dispatching"].contains(row.recoverySeedState)
    }
    private var idle: Bool { settled && row.status == "idle" && row.prompt == nil }
    private var tasksIdle: Bool {
        guard let background else { return true } // A hidden inspector is checked again before admission.
        return background.runningCount == 0 && background.hasRunningBackgroundAgent != true &&
            background.tasks.allSatisfy { ["completed", "failed", "cancelled"].contains($0.status) }
    }
    package var canStop: Bool { active && row.status == "running" }
    package var canRestart: Bool {
        settled && row.prompt == nil && (row.status == "idle" || row.status == "error")
    }
    package var canChangeRuntime: Bool { idle && row.recoverySeedState == nil }
    package var canClear: Bool { idle && row.queueSize == 0 }
    package var offersRecovery: Bool { row.provider == "copilot" && provider?.supportsContextRecovery == true }
    package var canRecover: Bool {
        offersRecovery && settled && ["idle", "error"].contains(row.status) && tasksIdle &&
        [row.pendingPermission, row.pendingUserInput].compactMap { $0 }.allSatisfy { $0.stale == true } &&
        !row.messages.contains { $0.role == "activity" && $0.activityStatus == "running" }
    }
    var recoveryReason: String {
        if row.prompt?.stale == true { return "stale-sdk-interaction" }
        return row.status == "error" ? "provider-error" : "manual"
    }
    package var offersTmux: Bool {
        row.provider == "copilot" && row.executionMode == "sdk" && provider?.supportsTmuxMigration == true &&
        provider?.terminalBacked == true
    }
    package var canMoveToTmux: Bool { offersTmux && idle && tasksIdle && row.recoverySeedState == nil }
    package var canEditQueue: Bool { settled && row.recoverySeedState == nil }
    package var offersDispatch: Bool { provider?.supportsQueuedPromptDispatch == true }
    package var canDispatch: Bool { offersDispatch && idle && row.writable }
}

package struct SessionRuntimeOptions: Decodable, Sendable {
    package let current: Session.Runtime
    package let models: [RuntimeModel]
    let status: String?

    package func supports(_ runtime: RuntimeChoice) -> Bool {
        guard status == nil || status == "idle", ["interactive", "plan", "autopilot"].contains(runtime.mode),
              let id = runtime.model, Hub.valid(id, limit: 200), let model = models.first(where: { $0.id == id }),
              ["default", "long_context"].contains(runtime.contextTier), model.contextTiers.contains(runtime.contextTier)
        else { return false }
        return runtime.reasoningEffort.map(model.reasoningEfforts.contains) ?? true
    }
}

extension Hub {
    static func validProviderInput(_ text: String) -> Bool {
        guard let first = text.split(whereSeparator: \.isWhitespace).first else { return false }
        guard first.hasPrefix("/") else { return valid(text, limit: 200_000) }
        let local = ["/cwd", "/statusline", "/footer", "/clear", "/restart", "/skill", "/skills", "/mcp", "/oracle", "/ask", "/btw"]
        return !local.contains(first.lowercased()) && valid(text, limit: 10_000)
    }

    func runtimeOptions(_ key: Key) async throws -> SessionRuntimeOptions {
        try await request(route(key) + "/runtime")
    }

    func currentProvider(_ row: Session, owner: Target) async throws -> Computer.Provider {
        guard row.key == owner.key, try authorize(row.computerId) == owner.generation,
              verified.capability(row) != nil, let id = row.provider, ["copilot", "claude"].contains(id)
        else { throw HubError.stale }
        let machines = try await computers().filter { $0.id == row.computerId }
        guard machines.count == 1, let computer = machines.first, computer.online,
              computer.lifecycleGeneration == owner.generation, let provider = computer.capability(id)
        else { throw HubError.changed }
        return provider
    }

    func preflight(_ action: SessionAction, row: Session, owner: Target) async throws -> SessionControls {
        let provider = try await currentProvider(row, owner: owner)
        var tasks: Background?
        var liveCommand = false
        switch action {
        case .command(let command) where row.status == "running":
            liveCommand = try await allowsLiveCommand(command, in: row.key)
        case .recover where provider.supportsBackgroundTasks != false, .moveToTmux:
            tasks = try await background(row.key)
            guard tasks?.supported == true else { throw HubError.changed }
        case .cancelTask(let job):
            let latest = try await background(row.key)
            guard job.cancellable, latest.supported, latest.tasks.contains(where: { $0.identity == job })
            else { throw HubError.changed }
        case .runtime(let choice, let confirmed):
            guard choice.mode != "autopilot" || confirmed,
                  try await runtimeOptions(row.key).supports(choice) else { throw HubError.invalidInput }
        default: break
        }
        let latest = try await detail(row.key)
        guard row.matchesAction(latest, operation: action), try authorize(row.computerId) == owner.generation else { throw HubError.changed }
        if case .dispatch = action {
            // The owner compares exact text. Keep the original queue even when
            // Swift considers a newer Unicode representation equivalent.
            return SessionControls(row: row, provider: provider, background: tasks, generation: owner.generation)
        }
        return SessionControls(row: latest, provider: provider, background: tasks, generation: owner.generation,
                               liveCommand: liveCommand)
    }

    func dispatch(_ route: String, original: Session.Queued, content: String, key: Key, generation: String) async throws {
        struct Outcome: Decodable {
            let promptId, outcome: String
            let attemptId, message: String?
            let restored: Bool?
            let session: Session?
        }
        let body = try JSONEncoder().encode(["content": content, "expectedContent": original.content])
        let result: Outcome
        do {
            result = try await request(route + "/queue/\(Origin.encode(original.id))/dispatch/confirmed",
                                       body: body, generation: generation, conflictIsRefusal: true)
        } catch HubError.response(404), HubError.response(405) {
            throw LifecycleError.unsupported
        }
        guard result.promptId == original.id, result.attemptId.map(Self.validID) == true,
              result.session == nil || result.session?.key == key else { throw HubError.uncertain }
        if result.outcome == "refused", result.restored == true { throw LifecycleError.refused }
        guard result.outcome == "sent", let row = result.session, row.isOpen == true,
              ["idle", "running", "waiting", "error"].contains(row.status)
        else { throw HubError.uncertain }
    }

    func deletePermanently(_ key: Key, generation: String, retainedOnly: Bool) async throws {
        guard supportsPairedSessionWrites else { throw HubError.pairingGuardUnavailable }
        guard Self.validID(key.session) else { throw HubError.invalidInput }
        guard try authorize(key.computer) == generation else { throw HubError.changed }
        let path = "computers/\(Origin.encode(key.computer))/sessions/\(Origin.encode(key.session))"
        let _: NoContent = try await request(retainedOnly ? path + "/closed" : path, generation: generation,
                                              method: "DELETE", conflictIsRefusal: retainedOnly)
    }
}

private enum LifecycleError: LocalizedError {
    case refused, notRetained, unsupported
    var errorDescription: String? {
        switch self {
        case .refused: "The provider refused this rewrite. The original message is still queued."
        case .notRetained: "This session reopened or is no longer retained as closed. Nothing was deleted."
        case .unsupported: "This action is unavailable. Update the hub and owning computer, then refresh before trying again."
        }
    }
}

package struct PreviousSession: Sendable, Identifiable {
    package let row: Session
    package let target: Target
    let closed: Bool
    package var id: Key { row.key }
}

extension Workspace {
    package func controls(_ row: Session) -> SessionControls {
        SessionControls(row: row, provider: data.capability(row), background: detail?.key == row.key ? background : nil,
                        generation: data.generation(row.computerId))
    }

    package func runtimeOptions(_ target: Target) async -> SessionRuntimeOptions? {
        guard let key = target.key, selection == target, !busy else { return nil }
        return await action(target) { hub in
            guard try hub.authorize(key.computer) == target.generation else { throw HubError.stale }
            return try await hub.runtimeOptions(key)
        }
    }

    package func previous(closed: Bool) async -> [PreviousSession] {
        let owner = epoch
        let snapshot = data
        let rows = await history(closed: closed)
        guard epoch == owner else { return [] }
        return previousRows(rows, closed: closed, snapshot: snapshot)
    }

    private func previousRows(_ rows: [Session], closed: Bool, snapshot: Snapshot) -> [PreviousSession] {
        return rows.compactMap { row in
            guard let generation = snapshot.generation(row.computerId), data.generation(row.computerId) == generation,
                  data.current(row.computerId) else { return nil }
            return PreviousSession(row: row, target: Target(epoch: epoch, key: row.key, generation: generation), closed: closed)
        }
    }

    package func canDeletePrevious(_ entry: PreviousSession) -> Bool {
        let owner = entry.target
        return owner.epoch == epoch && owner.generation == data.generation(entry.id.computer) &&
            data.current(entry.id.computer) && entry.row.retained && data.session(entry.id) == nil &&
            !busy && !refreshing && !actionUncertain && !hasDraft(entry.id) && ready
    }

    package func reopen(_ entry: PreviousSession) async {
        let target = entry.target
        guard epoch == target.epoch, target.generation == data.generation(entry.id.computer), !busy else { return }
        let previous = selection
        let success: Void? = await action(nil) { hub in
            try await self.checkPrevious(entry, hub: hub)
            try await hub.reopen(entry.id)
        }
        guard success != nil, epoch == target.epoch else { return }
        await refresh()
        guard epoch == target.epoch, target.generation == data.generation(entry.id.computer),
              selection == previous, data.session(entry.id) != nil else { return }
        await open(entry.id)
    }

    private func checkPrevious(_ entry: PreviousSession, hub: Hub) async throws {
        _ = try await hub.currentProvider(entry.row, owner: entry.target)
        let rows = try await hub.history(closed: entry.closed).filter { $0.key == entry.id }
        guard rows.count == 1, let row = rows.first, row.matchesAction(entry.row), epoch == entry.target.epoch,
              try hub.authorize(entry.id.computer) == entry.target.generation else { throw HubError.changed }
    }

    package func deletePrevious(_ entry: PreviousSession, confirmed: Bool,
                                refreshHistory: ([PreviousSession]) -> Void = { _ in }) async -> Bool {
        guard confirmed, canDeletePrevious(entry) else { return false }
        let target = entry.target
        let deleted: Void? = await action(nil) { hub in
            try await self.checkPrevious(entry, hub: hub)
            guard self.data.session(entry.id) == nil, !self.hasDraft(entry.id),
                  let generation = target.generation else { throw HubError.changed }
            do {
                try await hub.deletePermanently(entry.id, generation: generation, retainedOnly: true)
            } catch HubError.response(404), HubError.response(405) {
                throw LifecycleError.unsupported
            } catch HubError.response(409) {
                let snapshot = self.data
                await self.refresh()
                guard self.epoch == target.epoch else { throw HubError.stale }
                let rows = try await hub.history(closed: entry.closed)
                guard self.epoch == target.epoch else { throw HubError.stale }
                refreshHistory(self.previousRows(rows, closed: entry.closed, snapshot: snapshot))
                throw LifecycleError.notRetained
            }
        }
        guard deleted != nil, epoch == target.epoch else { return false }
        await followReplacement(target, key: entry.id, removed: true)
        return true
    }
}
