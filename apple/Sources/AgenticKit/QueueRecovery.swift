import Foundation

extension SessionControls {
    package var canDiscardDispatch: Bool {
        guard offersDispatch, !row.retained, row.launchStopping != true,
              let claim = row.queuedDispatch, claim.state == "uncertain",
              let attempt = claim.attemptId, UUID(uuidString: attempt) != nil,
              let id = claim.promptId, Hub.validID(id) else { return false }
        return true
    }

    package var canResolveFailure: Bool {
        // Owners predating targeted dispatch may ignore recovery tokens.
        guard offersDispatch, canEditQueue, row.prompt == nil, ["idle", "error", "running"].contains(row.status),
              let token = row.failedPrompt?.failedAt, Hub.valid(token, limit: 64),
              let original = row.failedPrompt?.content, Hub.valid(original, limit: 200_000) else { return false }
        return true
    }

    @MainActor package func canSubmitRecovery(_ text: String) -> Bool {
        canResolveFailure && Hub.validProviderInput(text) &&
            (row.provider == "copilot" || !text.trimmingCharacters(in: .whitespacesAndNewlines).hasPrefix("/"))
    }
}

extension Hub {
    func discardDispatch(_ claim: Session.QueuedDispatch, controls: SessionControls,
                         route: String, generation: String) async throws {
        struct Removed: Decodable { let session: Session; let prompt: Session.Queued }
        guard controls.canDiscardDispatch, controls.row.queuedDispatch == claim,
              let id = claim.promptId, let attempt = claim.attemptId else { throw HubError.changed }
        let body = try JSONEncoder().encode(["acknowledgesDispatch": attempt])
        let result: Removed = try await request(route + "/queue/" + Origin.encode(id), body: body,
                                                generation: generation, method: "DELETE", conflictIsRefusal: true)
        guard result.session.key == controls.row.key, result.prompt.id == id,
              result.session.queuedDispatch?.attemptId != attempt,
              result.session.queuedPrompts?.contains(where: { $0.id == id }) != true else { throw HubError.uncertain }
    }

    func resolveFailure(_ failure: Session.FailedPrompt, text: String, controls: SessionControls,
                        route: String, generation: String) async throws {
        struct Recovery: Encodable {
            let acknowledgesFailure: String
            let content, command: String?
            let enqueue: Bool
            let replaceTerminalDraft: Bool?
        }
        let row = controls.row
        guard row.failedPrompt == failure, let token = failure.failedAt, controls.canResolveFailure else { throw HubError.changed }
        guard controls.canSubmitRecovery(text) else { throw HubError.invalidInput }
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        let command = trimmed.hasPrefix("/")
        let enqueue = row.status == "running"
        // A recovery decision and an independent FIFO delivery ID cannot be combined.
        let input = Recovery(acknowledgesFailure: token, content: command ? nil : text, command: command ? trimmed : nil,
                             enqueue: enqueue, replaceTerminalDraft: row.replaceTerminalDraft(enqueue: enqueue))
        let result: Envelope = try await request(route + (command ? "/commands" : "/messages"),
                                                 body: JSONEncoder().encode(input), generation: generation, conflictIsRefusal: true)
        guard result.session.key == row.key, result.session.failedPrompt?.failedAt != token else { throw HubError.uncertain }
    }
}
