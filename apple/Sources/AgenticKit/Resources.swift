import Foundation

package struct Directory: Decodable, Sendable {
    package struct Item: Decodable, Sendable {
        package let name, path, kind: String
        package var line: Int?
        package var snippet: String?
    }
    package let path: String
    package var parent: String?
    package let entries: [Item]
    package var truncated: Bool?
}

package struct Preview: Decodable, Sendable {
    package let name, path, kind: String
    package let content: String?
    let base64: String?
    package var binary: Data? {
        guard ["image","pdf"].contains(kind), let base64,
              let bytes = Data(base64Encoded: base64), bytes.count <= 25 * 1024 * 1024 else { return nil }
        return bytes
    }
}

package struct Activity: Decodable, Sendable {
    package struct Part: Decodable, Sendable { package let text: String; package var truncated: Bool? }
    package let toolCallId, toolName: String
    package var arguments, result, error: Part?
}

package struct Overview: Sendable {
    package struct Host: Decodable, Sendable {
        package struct Info: Decodable, Sendable { package let hostname, os: String }
        package struct Metrics: Decodable, Sendable { package let cpuPercent: Double?; package let memoryUsedBytes: Int64? }
        package let info: Info?
        package let latest: Metrics?
    }
    package struct Info: Decodable, Sendable { package let name, version, role: String }
    package struct Flags: Decodable, Sendable { package let scheduler, notificationCenter, hostMonitor: Bool }
    package struct Notification: Decodable, Identifiable, Sendable {
        package let id, title, body: String
        package var readAt: String?
    }
    package struct Schedule: Decodable, Identifiable, Sendable {
        package let id, name, timezone: String
        package let enabled: Bool
        package let revision: Int
    }
    package let hub: Info
    package let flags: Flags
    package var notifications = [Notification]()
    package var schedules = [Schedule]()
    package var hosts = [Host]()
    package var settings: HubSettings?
}

extension Workspace {
    private struct Page: Decodable { let messages: [Message]; let messagesStart, messagesTotal: Int }
    private struct Search: Decodable { let results: [Directory.Item]; let truncated: Bool }

    package func earlier(_ owner: Target) async {
        guard var row = detail, let offset = row.messagesStart, offset > 0, let id = row.messages.first?.id else { return }
        let page: Page? = await action(owner) { hub in
            let path = try hub.route(row.key) + "/messages?before=\(offset)&beforeId=\(Origin.encode(id))&limit=100"
            let page: Page = try await hub.request(path)
            guard page.messagesStart >= 0, page.messagesStart <= offset, page.messages.count <= 100,
                  offset - page.messagesStart == page.messages.count, page.messagesTotal >= offset
            else { throw HubError.changed }
            return page
        }
        guard let page, selection == owner, let latest = detail, latest.messagesStart == offset,
              latest.messages.first?.id == id else { return }
        row = latest
        row.messages.insert(contentsOf: page.messages, at: 0)
        row.messagesStart = page.messagesStart
        detail = row
    }

    private func filePath(_ hub: Hub, _ key: Key, _ path: String, knowledge: Bool, file: Bool) throws -> String {
        let query = "?path=" + Origin.encode(path)
        if knowledge {
            guard let binding = self.knowledge, binding.available, let id = binding.rootId, Hub.validID(id),
                  binding.sessionId == key.session && binding.computerId == key.computer else { throw HubError.changed }
            let folder = binding.rootPath ?? "."
            return "knowledge/roots/\(Origin.encode(id))/" + (file ? "file" : "entries") + query +
                (folder == "." ? "" : "&basePath=" + Origin.encode(folder))
        }
        return try hub.route(key) + (file ? "/workspace/file" : "/workspace") + query
    }

    package func files(_ owner: Target, path: String, knowledge: Bool, query: String = "") async -> Directory? {
        guard let key = owner.key else { return nil }
        #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
        if isSample { return owner == selection ? Sample.directory(path, knowledge: knowledge, query: query, phone: phoneSample) : nil }
        #endif
        return await readResource(owner) { hub in
            if !knowledge && !query.isEmpty {
                let results: Search = try await hub.request(hub.route(key) +
                    "/workspace/search?query=\(Origin.encode(query))&path=\(Origin.encode(path))")
                return Directory(path: path, entries: results.results, truncated: results.truncated)
            }
            return try await hub.request(self.filePath(hub, key, path, knowledge: knowledge, file: false))
        }
    }

    package func file(_ owner: Target, path: String, knowledge: Bool) async -> Preview? {
        guard let key = owner.key else { return nil }
        #if !os(iOS) || (DEBUG && targetEnvironment(simulator))
        if isSample { return owner == selection ? Sample.preview(path, knowledge: knowledge, phone: phoneSample) : nil }
        #endif
        return await readResource(owner) { hub in
            let result: Preview = try await hub.request(self.filePath(hub, key, path, knowledge: knowledge, file: true))
            guard result.path == path else { throw HubError.changed }
            return result
        }
    }

    package func job(_ owner: Target, id: String) async -> Background.Job? {
        guard let key = owner.key, Hub.validID(id) else { return nil }
        return await action(owner) { hub in
            let job: Background.Job = try await hub.request(hub.route(key) + "/tasks/\(Origin.encode(id))")
            guard job.id == id else { throw HubError.changed }
            return job
        }
    }

    package func activity(_ owner: Target, id: String) async -> Activity? {
        guard let key = owner.key, id.hasPrefix("tool:"), Hub.validID(String(id.dropFirst(5))) else { return nil }
        return await action(owner) { hub in
            let item: Activity = try await hub.request(hub.route(key) + "/activities/" + Origin.encode(String(id.dropFirst(5))))
            guard "tool:" + item.toolCallId == id else { throw HubError.changed }
            return item
        }
    }

    package func dashboard() async -> Overview? {
        struct Health: Decodable { let hub: Overview.Info; let hubFlags: Overview.Flags }
        struct Notices: Decodable { let notifications: [Overview.Notification] }
        struct Schedules: Decodable { let schedules: [Overview.Schedule] }
        return await action(nil) { hub in
            let health: Health = try await hub.request("diagnostics/health")
            guard health.hub.role == "hub" else { throw HubError.malformed }
            var result = Overview(hub: health.hub, flags: health.hubFlags)
            result.settings = try await hub.settings()
            let access = HubAdminAccess(result, epoch: self.epoch)
            if access?.notifications == true {
                let notices: Notices = try await hub.request("notifications")
                result.notifications = notices.notifications
            }
            if access?.scheduler == true {
                let schedules: Schedules = try await hub.request("schedules")
                result.schedules = schedules.schedules
            }
            if access?.hosts == true {
                for machine in hub.verified.computers where machine.online && machine.hostTelemetry?.enabled == true {
                    let host: Overview.Host = try await hub.request("computers/\(Origin.encode(machine.id))/host")
                    result.hosts.append(host)
                }
            }
            return result
        }
    }

}
