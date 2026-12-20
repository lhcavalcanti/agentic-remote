import Foundation

package struct RuntimeChoice: Encodable, Sendable {
    package var model, reasoningEffort: String?
    package var contextTier, mode: String
    package init(model: String? = nil, reasoningEffort: String? = nil, contextTier: String = "default",
                 mode: String = "interactive") {
        self.model = model
        self.reasoningEffort = reasoningEffort
        self.contextTier = contextTier
        self.mode = mode
    }
}

package struct RuntimeModel: Decodable, Sendable, Identifiable {
    package let id, name: String
    package let reasoningEfforts, contextTiers: [String]
}

package struct Folders: Decodable, Sendable {
    package struct Folder: Decodable, Sendable { package let name, path: String }
    package let path: String
    package let parent: String?
    package let directories: [Folder]
}

package struct SideExchange: Encodable, Sendable {
    package let question, answer: String
    package init(question: String, answer: String) {
        self.question = question
        self.answer = answer
    }
}

package enum SessionAction: Sendable {
    case stop, ask(String, earlier: [SideExchange] = []), command(String), rename(String), close, fork(title: String, worktree: Bool)
    case edit(String, String), dispatch(String, String), remove(String), reorder([String]), cancelTask(Background.Job.Identity)
    case discardDispatch(Session.QueuedDispatch, confirmed: Bool)
    case resolveFailure(Session.FailedPrompt, String, confirmed: Bool)
    case runtime(RuntimeChoice, autopilotConfirmed: Bool = false)
    case restart, recover, clear(confirmed: Bool), deletePermanently(confirmed: Bool), moveToTmux
    case pin(Bool), archiveAfter(Int?)

    var replacesOrRemoves: Bool {
        switch self {
        case .clear, .recover, .deletePermanently: true
        default: false
        }
    }
}

extension Hub {
    private struct Answer: Decodable { let answer: String }
    private struct Ack: Decodable { let ok: Bool }
    private struct History: Decodable { let sessions: [Session] }
    private struct Models: Decodable { let models: [RuntimeModel] }

    func models(_ computer: Computer, provider: String) async throws -> [RuntimeModel] {
        guard try authorize(computer.id) == computer.lifecycleGeneration, computer.options.contains(provider)
        else { throw HubError.stale }
        let result: Models = try await request("computers/\(Origin.encode(computer.id))/providers/\(provider)/runtime")
        return result.models
    }

    func allowsLiveCommand(_ text: String, in key: Key) async throws -> Bool {
        struct Catalog: Decodable {
            struct Command: Decodable {
                let name: String
                let aliases: [String]?
                let allowDuringAgentExecution: Bool?
            }
            let commands: [Command]
        }
        guard text.hasPrefix("/"), let token = text.dropFirst().split(whereSeparator: \.isWhitespace).first
        else { return false }
        let name = token.lowercased()
        let catalog: Catalog
        do { catalog = try await request(route(key) + "/commands") }
        catch HubError.response(404) { return false }
        return catalog.commands.first { command in
            let parts = command.name.split(whereSeparator: { $0 == "-" || $0 == "_" })
            let shortcut = parts.count > 1 ? String(parts.compactMap(\.first)).lowercased() : ""
            return command.name.lowercased() == name || shortcut == name ||
                command.aliases?.contains(where: { $0.lowercased() == name }) == true
        }?.allowDuringAgentExecution == true
    }

    func history(closed: Bool) async throws -> [Session] {
        let result: History = try await request(closed ? "closed-sessions" : "history")
        return result.sessions.filter { verified.current($0.computerId) && Self.validID($0.id) }
    }

    func reopen(_ key: Key) async throws {
        guard supportsPairedSessionWrites else { throw HubError.pairingGuardUnavailable }
        guard Self.validID(key.session) else { throw HubError.invalidInput }
        let response: Envelope = try await request("computers/\(Origin.encode(key.computer))/sessions/\(Origin.encode(key.session))/open",
                                                   body: Data("{}".utf8), generation: authorize(key.computer))
        guard response.session.key == key else { throw HubError.uncertain }
    }

    func execute(_ action: SessionAction, controls: SessionControls) async throws -> (String, Key?) {
        switch action {
        case .command, .fork: break // These routes already checked the pairing header on earlier hubs.
        default: guard supportsPairedSessionWrites else { throw HubError.pairingGuardUnavailable }
        }
        let row = controls.row
        let route = try route(row.key)
        guard let generation = controls.generation, try authorize(row.computerId) == generation else { throw HubError.changed }
        let provider = controls.provider
        let encoder = JSONEncoder()
        var suffix = ""
        var method = "POST"
        var body: Data? = Data("{}".utf8)
        switch action {
        case .ask(let question, let earlier):
            struct Ask: Encodable { let question: String; let earlier: [SideExchange]? }
            guard row.provider == "copilot", provider?.id == "copilot", provider?.supportsSideQuestions == true,
                  Self.valid(question, limit: SideThread.questionLimit) else { throw HubError.invalidInput }
            let history = earlier.compactMap { item -> SideExchange? in
                let answer = item.answer.trimmingCharacters(in: .whitespacesAndNewlines)
                guard !answer.isEmpty, Self.valid(item.question, limit: SideThread.questionLimit) else { return nil }
                let reply = String(decoding: answer.utf16.prefix(16_000), as: UTF16.self)
                return SideExchange(question: item.question, answer: reply)
            }.suffix(6)
            let result: Answer = try await request(route + "/ask", body: encoder.encode(Ask(
                question: question, earlier: history.isEmpty ? nil : Array(history))), generation: generation)
            guard !result.answer.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { throw HubError.malformed }
            return (result.answer, nil)
        case .stop:
            guard controls.canStop else { throw HubError.changed }
            let result: Ack = try await request(route + "/cancel", body: body, generation: generation)
            guard result.ok else { throw HubError.uncertain }
            return ("", nil)
        case .cancelTask(let job):
            guard Self.validID(job.id) else { throw HubError.invalidInput }
            let _: Background = try await request(route + "/tasks/\(Origin.encode(job.id))/cancel?summary=1",
                                                  body: body, generation: generation)
            return ("", nil)
        case .command(let command):
            struct Command: Encodable { let command: String; let enqueue: Bool; let replaceTerminalDraft: Bool? }
            guard row.writable, !row.retained, command.hasPrefix("/"), Self.validProviderInput(command) else { throw HubError.invalidInput }
            suffix = "/commands"
            let enqueue = row.status == "running" && !controls.liveCommand
            body = try encoder.encode(Command(command: command, enqueue: enqueue, replaceTerminalDraft: row.replaceTerminalDraft(enqueue: enqueue)))
        case .rename(let title):
            guard Self.valid(title, limit: 100), !title.contains("\"") else { throw HubError.invalidInput }
            body = try encoder.encode(["title": title])
            method = "PATCH"
        case .close:
            guard provider?.supportsRecoverableClose == true else { throw HubError.invalidInput }
            suffix = "/close"
        case .fork(let title, let worktree):
            guard provider?.supportsSessionFork == true, Self.valid(title, limit: 160) else { throw HubError.invalidInput }
            suffix = "/fork"
            body = try encoder.encode(["title": title, "workspace": worktree ? "worktree" : "same-folder"])
        case .runtime(let runtime, let confirmed):
            guard controls.canChangeRuntime, runtime.mode != "autopilot" || confirmed else { throw HubError.invalidInput }
            suffix = "/runtime"
            method = "PATCH"
            body = try encoder.encode(runtime)
        case .restart:
            guard controls.canRestart else { throw HubError.changed }
            suffix = "/restart"
        case .recover:
            guard controls.canRecover else { throw HubError.changed }
            suffix = "/recover"
            body = try encoder.encode(["reason": controls.recoveryReason])
        case .clear(let confirmed):
            guard confirmed, controls.canClear else { throw HubError.changed }
            suffix = "/clear"
        case .deletePermanently(let confirmed):
            guard confirmed, !row.retained else { throw HubError.invalidInput }
            try await deletePermanently(row.key, generation: generation, retainedOnly: false)
            return ("", row.key)
        case .moveToTmux:
            guard controls.canMoveToTmux else { throw HubError.changed }
            suffix = "/tmux"
        case .pin, .archiveAfter:
            guard provider?.supportsSessionRetention == true else { throw HubError.changed }
            method = "PATCH"
            suffix = "/retention"
            if case .pin(let pinned) = action {
                body = try encoder.encode(["pinned": pinned])
            } else if case .archiveAfter(let days) = action {
                guard days == nil || (1...3650).contains(days ?? 0) else { throw HubError.invalidInput }
                body = try encoder.encode(["idleDays": days])
            }
        case .discardDispatch(let claim, let confirmed):
            guard confirmed else { throw HubError.invalidInput }
            try await discardDispatch(claim, controls: controls, route: route, generation: generation)
            return ("", nil)
        case .resolveFailure(let failure, let text, let confirmed):
            guard confirmed else { throw HubError.invalidInput }
            try await resolveFailure(failure, text: text, controls: controls, route: route, generation: generation)
            return ("", nil)
        case .edit(let id, _), .remove(let id), .dispatch(let id, _):
            guard Self.validID(id), controls.canEditQueue, let items = row.queuedPrompts,
                  items.filter({ $0.id == id }).count == 1, let original = items.first(where: { $0.id == id }),
                  original.folderTrustRequestId == nil
            else { throw HubError.changed }
            if case .dispatch(_, let text) = action {
                guard controls.canDispatch, Self.validProviderInput(text) else { throw HubError.invalidInput }
                try await dispatch(route, original: original, content: text, key: row.key, generation: generation)
                return ("", nil)
            }
            suffix = "/queue/" + Origin.encode(id)
            if case .edit(_, let text) = action {
                guard Self.validProviderInput(text) else { throw HubError.invalidInput }
                method = "PATCH"
                body = try encoder.encode(["content": text])
            } else { method = "DELETE"; body = nil }
        case .reorder(let ids):
            guard let queue = row.queuedPrompts, controls.canEditQueue, queue.allSatisfy({ $0.folderTrustRequestId == nil }),
                  !ids.isEmpty, ids.allSatisfy(Self.validID), Set(ids).count == queue.count, ids.count == queue.count,
                  Set(ids) == Set(queue.map(\.id)) else { throw HubError.changed }
            suffix = "/queue"
            method = "PUT"
            body = try encoder.encode(["order": ids])
        }
        let before = verified
        let result: Envelope = try await request(route + suffix, body: body, generation: generation, method: method)
        if action.replacesOrRemoves {
            let next = result.session
            guard next.computerId == row.computerId, next.id != row.id, Self.validID(next.id),
                  next.provider == row.provider, next.isOpen != false, before.session(next.key) == nil,
                  verified.generation(row.computerId) == generation,
                  next.replacedSessionIds == nil || next.replacedSessionIds?.last == row.id
            else { throw HubError.uncertain }
            // Refresh can publish the replacement before its write response arrives.
            if let listed = verified.session(next.key) {
                guard verified.current(row.computerId), verified.session(row.key) == nil,
                      listed.provider == next.provider, listed.launchId == next.launchId,
                      listed.replacedSessionIds?.last == row.id,
                      listed.replacedSessionIds == next.replacedSessionIds else { throw HubError.uncertain }
            }
            return ("", next.key)
        }
        if case .fork = action {
            guard result.session.computerId == row.computerId, result.session.id != row.id,
                  Self.validID(result.session.id) else { throw HubError.uncertain }
            return ("", result.session.key)
        }
        guard result.session.key == row.key else { throw HubError.uncertain }
        if case .moveToTmux = action, result.session.executionMode != "tmux" { throw HubError.uncertain }
        if case .runtime(let runtime, _) = action, runtime.mode == "autopilot",
           result.session.runtime?.mode != "autopilot" { throw HubError.uncertain }
        return ("", nil)
    }
}

extension Workspace {
    @discardableResult
    package func execute(_ operation: SessionAction, in target: Target, expecting expected: Session? = nil) async -> String? {
        if case .ask(let question, let earlier) = operation {
            if let expected, detail?.matchesAction(expected, operation: operation) != true { return nil }
            return await startSide(question, in: target, earlier: earlier)?.value
        }
        guard let row = expected ?? detail, row.key == target.key, target == selection, !busy, !refreshing,
              target.epoch == epoch, detailError == nil, !blocked(target), voice?.target != target else { return nil }
        switch operation {
        case .discardDispatch(_, false), .resolveFailure(_, _, false): return nil
        case .clear(false), .deletePermanently(false): return nil
        case .close, .deletePermanently:
            guard !hasDraft(row.key) else { return nil }
        default: break
        }
        // An accepted replacement belongs to its original draft even if the reader navigates away.
        let result = await action(operation.replacesOrRemoves ? nil : target) { hub in
            let checks = try await hub.preflight(operation, row: row, owner: target)
            guard self.selection == target, self.data.generation(row.computerId) == target.generation,
                  self.detail?.matchesAction(row, operation: operation) == true, self.detailError == nil, !self.refreshing else { throw HubError.changed }
            switch operation {
            case .discardDispatch(let claim, _):
                guard self.detail?.queuedDispatch == claim else { throw HubError.changed }
            case .close, .deletePermanently:
                guard !self.hasDraft(row.key) else { throw HubError.changed }
            case .cancelTask(let job):
                guard self.background?.tasks.contains(where: { $0.identity == job }) == true else { throw HubError.changed }
            default: break
            }
            return try await hub.execute(operation, controls: checks)
        }
        guard let result, epoch == target.epoch, data.generation(row.computerId) == target.generation else { return nil }
        if operation.replacesOrRemoves, let key = result.1 {
            await followReplacement(target, key: key, removed: key == row.key)
            return result.0
        }
        if case .close = operation { discardSide(target); returnToList() }
        await refresh()
        if let key = result.1, selection == target, data.session(key) != nil { select(key); await loadSelection() }
        return result.0
    }

    package func history(closed: Bool) async -> [Session] {
        await action(nil) { try await $0.history(closed: closed) } ?? []
    }

    package func reopen(_ row: Session, from owner: UUID) async {
        guard epoch == owner, !busy else { return }
        let result: Void? = await action(nil) { try await $0.reopen(row.key) }
        guard result != nil, epoch == owner else { return }
        await refresh()
        if epoch == owner, data.session(row.key) != nil { select(row.key); await loadSelection() }
    }

    package func directories(_ computer: Computer, path: String) async -> Folders? {
        await action(nil) { hub in
            guard try hub.authorize(computer.id) == computer.lifecycleGeneration else { throw HubError.changed }
            return try await hub.request("computers/\(Origin.encode(computer.id))/directories?path=\(Origin.encode(path))&scope=home")
        }
    }

    package func models(_ computer: Computer, provider: String) async -> [RuntimeModel] {
        await action(nil) { try await $0.models(computer, provider: provider) } ?? []
    }
}
