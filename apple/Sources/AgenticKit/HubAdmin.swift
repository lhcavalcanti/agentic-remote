import Foundation

package struct HubAdminAccess: Sendable {
    package let epoch: UUID
    let settings: HubSettings
    private let hub: Overview.Info?
    package let notifications, scheduler, hosts: Bool

    package init?(_ report: Overview, epoch: UUID) {
        guard let settings = report.settings, report.hub.role == "hub" else { return nil }
        self.init(settings, epoch: epoch, hub: report.hub, flags: report.flags)
    }

    fileprivate init(_ settings: HubSettings, epoch: UUID, hub: Overview.Info? = nil, flags: Overview.Flags? = nil) {
        self.settings = settings
        self.epoch = epoch
        self.hub = hub
        let preview = settings.values.previewFeatures
        notifications = flags?.notificationCenter == true && preview?["notificationPanel"] == true
        scheduler = flags?.scheduler == true && preview?["schedulerView"] == true
        hosts = flags?.hostMonitor == true && preview?["hostMonitorView"] == true
    }

    enum Feature { case push, notifications, scheduler, hosts }

    func allows(_ feature: Feature) -> Bool {
        switch feature {
        case .push: true
        case .notifications: notifications
        case .scheduler: scheduler
        case .hosts: hosts
        }
    }

    @MainActor func check(_ client: Hub, _ feature: Feature) async throws {
        struct Health: Decodable { let hub: Overview.Info; let hubFlags: Overview.Flags }
        guard let current = try await client.settings(), current.profileId == settings.profileId,
              current.revision == settings.revision else { throw HubError.settingsConflict }
        if feature != .push {
            let health: Health = try await client.request("diagnostics/health")
            guard health.hub.role == "hub", health.hub.name == hub?.name, health.hub.version == hub?.version,
                  HubAdminAccess(current, epoch: epoch, hub: health.hub, flags: health.hubFlags).allows(feature)
            else { throw HubError.changed }
        }
        guard client.fresh else { throw HubError.stale }
    }
}

extension Workspace {
    func adminAction<Value: Sendable>(_ access: HubAdminAccess, _ feature: HubAdminAccess.Feature,
                                     perform: (Hub) async throws -> Value) async -> Value? {
        guard !busy, !isSample, epoch == access.epoch, access.allows(feature),
              data.settings?.profileId == access.settings.profileId else { return nil }
        return await action(nil) { hub in
            try await access.check(hub, feature)
            guard self.epoch == access.epoch else { throw HubError.stale }
            return try await perform(hub)
        }
    }
}

extension Hub {
    func currentMachine(_ id: String, generation: String?) async throws -> Computer {
        guard try authorize(id) == generation else { throw HubError.changed }
        let machines = try await computers().filter { $0.id == id }
        guard machines.count == 1, let machine = machines.first, machine.online,
              machine.lifecycleGeneration == generation, try authorize(id) == generation
        else { throw HubError.changed }
        return machine
    }
}

package struct HubSessionMute: Identifiable, Sendable {
    fileprivate let access: HubAdminAccess
    fileprivate let generation: String
    package let row: Session
    package let muted: Bool
    package var id: Key { row.key }
    package var epoch: UUID { access.epoch }
}

package struct HubPushDevice: Decodable, Identifiable, Equatable, Sendable {
    let managementId: String
    package let label: String
    package let generic: Bool
    package var id: String { managementId }

    package static func validLabel(_ text: String) -> Bool {
        !text.isEmpty && text == text.trimmingCharacters(in: .whitespacesAndNewlines) &&
        text.unicodeScalars.count <= 64 && text.rangeOfCharacter(from: .controlCharacters) == nil
    }
}

package enum HubDeviceEdit: Sendable { case rename(String), generic(Bool), revoke }
package enum HubNoticeEdit: String, Sendable { case read, dismiss }

struct PushSettings: Decodable {
    let mutedSessions: Set<String>
}

private extension Hub {
    func devices() async throws -> [HubPushDevice] {
        struct Reply: Decodable { let devices: [HubPushDevice] }
        let reply: Reply = try await request("push/devices")
        guard Set(reply.devices.map(\.id)).count == reply.devices.count,
              reply.devices.allSatisfy({ UUID(uuidString: $0.id) != nil && HubPushDevice.validLabel($0.label) })
        else { throw HubError.malformed }
        return reply.devices
    }

    func muteState(_ key: Key) async throws -> Bool {
        let settings: PushSettings = try await request("push/settings")
        return settings.mutedSessions.contains(key.orderID)
    }
}

extension Workspace {
    package func sessionMute(_ row: Session, epoch: UUID) async -> HubSessionMute? {
        guard let settings = data.settings, let generation = data.generation(row.computerId),
              !row.computerId.contains(":"), data.session(row.key)?.title == row.title else { return nil }
        let access = HubAdminAccess(settings, epoch: epoch)
        return await adminAction(access, .push) { hub in
            guard try hub.authorize(row.computerId) == generation else { throw HubError.changed }
            return try await HubSessionMute(access: access, generation: generation, row: row, muted: hub.muteState(row.key))
        }
    }

    package func changeSessionMute(_ mute: HubSessionMute) async -> Bool {
        struct Change: Encodable { let computerId, sessionId: String; let muted: Bool }
        let row = mute.row
        return await adminAction(mute.access, .push) { hub in
            guard try await hub.muteState(row.key) == mute.muted else { throw HubError.changed }
            _ = try await hub.currentMachine(row.computerId, generation: mute.generation)
            let current = try await hub.detail(row.key, tail: true)
            guard current.isOpen != false, current.title == row.title, current.cwd == row.cwd,
                  row.launchId == nil || row.launchId == current.launchId, current.provider == row.provider,
                  (row.status == "running" && current.status == "running") ||
                    (current.updatedAt == row.updatedAt && (row.revision == nil || row.revision == current.revision)),
                  try hub.authorize(row.computerId) == mute.generation else { throw HubError.changed }
            let change = Change(computerId: row.computerId, sessionId: row.id, muted: !mute.muted)
            let reply: PushSettings = try await hub.request("push/session-mute/confirmed", body: JSONEncoder().encode(change),
                                                            generation: mute.generation, method: "PUT", conflictIsRefusal: true)
            guard reply.mutedSessions.contains(row.key.orderID) == change.muted else { throw HubError.uncertain }
            return true
        } == true
    }

    package func allowsSessionNotification(_ keys: Set<Key>, epoch: UUID) async -> Bool {
        guard epoch == self.epoch, !keys.isEmpty, data.sessionAlerts else { return false }
        let snapshot = data
        guard let settings = await notificationSettings(), self.epoch == epoch,
              ready, data.sessionAlerts else { return false }
        return keys.contains {
            data.current($0.computer) && data.session($0) != nil && !settings.mutedSessions.contains($0.orderID) &&
            snapshot.generation($0.computer) == data.generation($0.computer)
        }
    }

    package func pushDevices(_ access: HubAdminAccess) async -> [HubPushDevice]? {
        await adminAction(access, .push) { try await $0.devices() }
    }

    package func changePushDevice(_ device: HubPushDevice, _ edit: HubDeviceEdit, access: HubAdminAccess) async -> Bool {
        return await adminAction(access, .push) { hub in
            guard try await hub.devices().contains(device), hub.fresh else { throw HubError.changed }
            let body: Data?
            switch edit {
            case .rename(let label):
                guard HubPushDevice.validLabel(label), label != device.label else { throw HubError.invalidInput }
                body = try JSONEncoder().encode(["label": label])
            case .generic(let value):
                guard value != device.generic else { throw HubError.invalidInput }
                body = try JSONEncoder().encode(["generic": value])
            case .revoke: body = nil
            }
            let _: Hub.NoContent = try await hub.request("push/devices/" + Origin.encode(device.id),
                                                        body: body, method: body == nil ? "DELETE" : "PATCH")
            return true
        } == true
    }

    package func changeNotification(_ notice: Overview.Notification, _ edit: HubNoticeEdit,
                                    access: HubAdminAccess) async -> Bool {
        struct List: Decodable { let notifications: [Overview.Notification] }
        struct Ack: Decodable { let ok: Bool }
        guard notice.id.utf8.count == 64, notice.id.utf8.allSatisfy({ (48...57).contains($0) || (97...102).contains($0) }),
              edit != .read || notice.readAt == nil else { return false }
        return await adminAction(access, .notifications) { hub in
            let result: List = try await hub.request("notifications")
            let matches = result.notifications.filter { $0.id == notice.id }
            guard matches.count == 1, let current = matches.first, current.title == notice.title,
                  current.body == notice.body, current.readAt == notice.readAt, hub.fresh else { throw HubError.changed }
            let reply: Ack = try await hub.request("notifications/\(notice.id)/\(edit.rawValue)", body: Data("{}".utf8))
            guard reply.ok else { throw HubError.uncertain }
            return true
        } == true
    }
}
