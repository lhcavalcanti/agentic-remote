import Foundation

package struct HubSchedule: Decodable, Equatable, Sendable, Identifiable {
    package struct Destination: Codable, Equatable, Sendable {
        package let computerId, folder, provider, mode, permissionPolicy, folderTrust: String
        package let lifecycleGeneration: String?
        package var model, effort, context, worktreeRoot: String?
    }
    package struct Recurrence: Codable, Equatable, Sendable {
        package let type: String
        package var time, at, expression, windowStart, windowEnd: String?
        package var days: [Int]?
        package var everyHours: Double?
    }
    package let id: String
    package internal(set) var name, prompt, timezone: String
    package let target: Destination
    package internal(set) var recurrence: Recurrence
    package let workspace, catchUp, overlap, notify: String
    package let maxRuntimeMin: Int
    package internal(set) var enabled, archived: Bool
    package internal(set) var revision: Int

    package var supportsEditing: Bool {
        target.provider == "copilot" && ["interactive", "plan"].contains(target.mode) &&
        target.permissionPolicy == "ask" && target.folderTrust == "ask" &&
        target.lifecycleGeneration != nil && workspace == "checkout" &&
        HubScheduleForm(self).recurrence == recurrence
    }

    package var canLaunch: Bool {
        !archived && supportsEditing && ["skip", "queue"].contains(overlap) &&
        ["skip", "once"].contains(catchUp) && HubScheduleForm(self).validForSave(editing: self)
    }

    package var canResume: Bool {
        !enabled && canLaunch && (recurrence.type != "once" || HubScheduleForm(self).onceAt > .now)
    }
}

package enum HubScheduleControl: Sendable { case pause, resume, archive, restore, delete }
package enum HubRunControl: Sendable { case stop, abandon }

package struct HubScheduleRun: Decodable, Identifiable, Equatable, Sendable {
    package let id, scheduleId, occurrenceAt, trigger, status, launchId, computerId: String
    package let lifecycleGeneration, sessionId, summary, error, abandonedAt: String?
    package let outcomeUnknown: Bool?
    private var active: Bool { ["pending", "launching", "running", "needs-input", "stopping"].contains(status) }
    package var canStop: Bool { active && status != "stopping" && abandonedAt == nil }
    package var canAbandon: Bool { active && outcomeUnknown == true && abandonedAt == nil }

    func sameLaunch(_ other: Self) -> Bool {
        id == other.id && scheduleId == other.scheduleId && launchId == other.launchId &&
        computerId == other.computerId && lifecycleGeneration == other.lifecycleGeneration &&
        occurrenceAt == other.occurrenceAt && trigger == other.trigger && (sessionId == nil || sessionId == other.sessionId)
    }
}

package struct HubRunPage: Decodable, Sendable {
    package let runs: [HubScheduleRun]
    package let total: Int
    package let nextOffset: Int?
}

private struct ScheduleReply: Decodable { let schedule: HubSchedule }
private struct RunReply: Decodable { let run: HubScheduleRun }

private extension Hub {
    func schedule(_ id: String) async throws -> HubSchedule {
        guard Self.validID(id) else { throw HubError.invalidInput }
        let reply: ScheduleReply = try await request("schedules/\(Origin.encode(id))")
        guard reply.schedule.id == id, (1..<Int.max).contains(reply.schedule.revision), fresh else { throw HubError.changed }
        return reply.schedule
    }

    func verifyTarget(_ form: HubScheduleForm) async throws {
        let machine = try await currentMachine(form.computerId, generation: form.generation)
        guard machine.options.contains("copilot") else { throw HubError.changed }
    }

    // A lost reply is not permission to post the same schedule or run control again.
    func scheduleWrite<Reply: Decodable & Sendable>(_ path: String, _ input: some Encodable,
                                                    method: String = "POST") async throws -> Reply {
        let body = try JSONEncoder().encode(input)
        guard fresh else { throw HubError.stale }
        do { return try await request(path, body: body, method: method) }
        catch let error as HubError {
            if error.endsConnection { throw error }
            if case .response(let code) = error, (400..<500).contains(code), code != 408 { throw error }
            throw HubError.uncertain
        }
    }

    func createSchedule(_ form: HubScheduleForm) async throws {
        struct Create: Encodable {
            let name, prompt, timezone: String
            let target: HubSchedule.Destination
            let recurrence: HubSchedule.Recurrence
            let workspace = "checkout", catchUp = "skip", overlap = "skip", notify = "attention"
            let maxRuntimeMin = 60, enabled = false
        }
        let target = HubSchedule.Destination(computerId: form.computerId, folder: form.folder, provider: "copilot",
                                             mode: "interactive", permissionPolicy: "ask", folderTrust: "ask",
                                             lifecycleGeneration: form.generation)
        let input = Create(name: form.name, prompt: form.prompt, timezone: form.timezone,
                           target: target, recurrence: form.recurrence)
        let reply: ScheduleReply = try await scheduleWrite("schedules", input)
        let saved = reply.schedule
        guard Hub.validID(saved.id), saved.revision == 1, !saved.enabled, !saved.archived,
              saved.name == input.name, saved.prompt == input.prompt, saved.timezone == input.timezone,
              saved.target == target, saved.recurrence == input.recurrence, saved.workspace == input.workspace,
              saved.catchUp == input.catchUp, saved.overlap == input.overlap, saved.notify == input.notify,
              saved.maxRuntimeMin == input.maxRuntimeMin else { throw HubError.uncertain }
    }

    func updateSchedule(_ item: HubSchedule, form: HubScheduleForm) async throws {
        struct Patch: Encodable {
            let revision: Int
            let name, prompt, timezone: String?
            let recurrence: HubSchedule.Recurrence?
        }
        guard !item.archived, !item.enabled, item.supportsEditing,
              item.target.computerId == form.computerId, item.target.folder == form.folder,
              item.target.lifecycleGeneration == form.generation, try await schedule(item.id) == item
        else { throw HubError.changed }
        let patch = Patch(revision: item.revision, name: item.name == form.name ? nil : form.name,
                          prompt: item.prompt == form.prompt ? nil : form.prompt,
                          timezone: item.timezone == form.timezone ? nil : form.timezone,
                          recurrence: item.recurrence == form.recurrence ? nil : form.recurrence)
        var expected = item
        expected.name = form.name
        expected.prompt = form.prompt
        expected.timezone = form.timezone
        expected.recurrence = form.recurrence
        guard expected != item else { throw HubError.invalidInput }
        expected.revision += 1
        let reply: ScheduleReply = try await scheduleWrite("schedules/\(Origin.encode(item.id))", patch, method: "PATCH")
        guard reply.schedule == expected else { throw HubError.uncertain }
    }
}

extension Workspace {
    package func scheduleDetails(_ summary: Overview.Schedule, access: HubAdminAccess) async -> HubSchedule? {
        await adminAction(access, .scheduler) { hub in
            let item = try await hub.schedule(summary.id)
            guard summary.revision == item.revision, summary.name == item.name, summary.enabled == item.enabled,
                  summary.timezone == item.timezone else { throw HubError.changed }
            return item
        }
    }

    package func saveSchedule(_ form: HubScheduleForm, editing: HubSchedule?, access: HubAdminAccess) async -> Bool {
        guard form.validForSave(editing: editing) else { return false }
        return await adminAction(access, .scheduler) { hub in
            try await hub.verifyTarget(form)
            if let editing { try await hub.updateSchedule(editing, form: form) }
            else { try await hub.createSchedule(form) }
            return true
        } == true
    }

    package func controlSchedule(_ item: HubSchedule, _ control: HubScheduleControl, access: HubAdminAccess) async -> Bool {
        struct Change: Encodable { let revision: Int; var enabled, archived: Bool? }
        struct Ack: Decodable { let ok: Bool }
        return await adminAction(access, .scheduler) { hub in
            guard try await hub.schedule(item.id) == item else { throw HubError.changed }
            var edit = Change(revision: item.revision)
            var expected = item
            expected.revision += 1
            switch control {
            case .resume, .pause:
                guard !item.archived, item.enabled == (control == .pause) else { throw HubError.changed }
                if control == .resume {
                    guard item.canResume else { throw HubError.invalidInput }
                    try await hub.verifyTarget(HubScheduleForm(item))
                }
                expected.enabled.toggle()
                edit.enabled = expected.enabled
            case .archive, .restore:
                guard item.archived == (control == .restore), !item.archived || !item.enabled else { throw HubError.changed }
                expected.archived.toggle()
                expected.enabled = false
                edit.archived = expected.archived
            case .delete:
                guard item.archived && !item.enabled else { throw HubError.changed }
                let result: Ack = try await hub.scheduleWrite("schedules/\(Origin.encode(item.id))", edit, method: "DELETE")
                guard result.ok else { throw HubError.uncertain }
                return true
            }
            let route = edit.enabled == nil ? "archived" : "enabled"
            let reply: ScheduleReply = try await hub.scheduleWrite("schedules/\(Origin.encode(item.id))/\(route)", edit)
            guard reply.schedule == expected else { throw HubError.uncertain }
            return true
        } == true
    }

    package func runScheduleNow(_ item: HubSchedule, access: HubAdminAccess) async -> HubScheduleRun? {
        guard item.canLaunch else { return nil }
        return await adminAction(access, .scheduler) { hub in
            try await hub.verifyTarget(HubScheduleForm(item))
            guard try await hub.schedule(item.id) == item,
                  try hub.authorize(item.target.computerId) == item.target.lifecycleGeneration else { throw HubError.changed }
            // Never fall back to /run: older hubs cannot bind admission to the confirmed definition.
            let reply: RunReply = try await hub.scheduleWrite("schedules/\(Origin.encode(item.id))/confirmed/run",
                                                             ["revision": item.revision])
            let run = reply.run
            guard run.trigger == "manual", run.scheduleId == item.id, run.computerId == item.target.computerId,
                  run.lifecycleGeneration == item.target.lifecycleGeneration, Hub.validID(run.id), Hub.validID(run.launchId),
                  ["pending", "launching", "running", "needs-input", "stopping", "succeeded", "failed",
                   "stopped", "missed", "interrupted"].contains(run.status) else { throw HubError.uncertain }
            return run
        }
    }

    package func scheduleHistory(_ item: HubSchedule, offset: Int, access: HubAdminAccess) async -> HubRunPage? {
        guard (0...1_000_000).contains(offset), Hub.validID(item.id) else { return nil }
        return await adminAction(access, .scheduler) { hub in
            let path = "schedules/\(Origin.encode(item.id))/runs?offset=\(offset)&limit=25"
            let page: HubRunPage = try await hub.request(path)
            let end = offset + page.runs.count
            guard page.runs.count <= 25, end <= page.total,
                  page.nextOffset == (end < page.total ? end : nil), page.nextOffset != offset,
                  Set(page.runs.map(\.id)).count == page.runs.count,
                  page.runs.allSatisfy({ $0.scheduleId == item.id && Hub.validID($0.id) && Hub.validID($0.launchId) })
            else { throw HubError.malformed }
            return page
        }
    }

    package func controlRun(_ run: HubScheduleRun, _ control: HubRunControl, access: HubAdminAccess) async -> Bool {
        guard Hub.validID(run.id), control == .stop ? run.canStop : run.canAbandon else { return false }
        return await adminAction(access, .scheduler) { hub in
            let path = "schedules/runs/" + Origin.encode(run.id)
            // Only Stop contacts the owner. Abandon releases the exact persisted run on the hub.
            if control == .stop {
                _ = try await hub.currentMachine(run.computerId, generation: run.lifecycleGeneration)
            }
            let current: RunReply = try await hub.request(path)
            guard current.run == run else { throw HubError.changed }
            let result: RunReply
            if control == .stop {
                guard try hub.authorize(run.computerId) == run.lifecycleGeneration else { throw HubError.changed }
                result = try await hub.scheduleWrite(path + "/stop", [String: Bool]())
                guard ["stopping", "stopped", "interrupted"].contains(result.run.status) else { throw HubError.uncertain }
            } else {
                result = try await hub.scheduleWrite(path + "/abandon", ["confirm": true])
                guard result.run.status == "interrupted", result.run.abandonedAt != nil else { throw HubError.uncertain }
            }
            guard run.sameLaunch(result.run) else { throw HubError.uncertain }
            return true
        } == true
    }
}
