import Foundation

package enum CategoryChange: Sendable {
    case create(String), rename(String, String), delete(String)
}

extension Hub {
    struct Groups: Decodable, Sendable {
        let revision: Int
        let categories: [Category]
        var collapsedShows: String?
    }
    private struct Catalog: Decodable { let sessionCategories: Groups }
    private struct Opened: Decodable { let lastOpened: Reference? }
    private struct Reference: Codable {
        let computerId, sessionId: String
        var key: Key { Key(computer: computerId, session: sessionId) }
        init(_ key: Key) { computerId = key.computer; sessionId = key.session }
    }

    func categories() async throws -> Groups {
        do {
            let reply: Catalog = try await request("session-categories")
            guard Set(reply.sessionCategories.categories.map(\.id)).count == reply.sessionCategories.categories.count
            else { throw HubError.malformed }
            return reply.sessionCategories
        } catch HubError.response(404), HubError.response(503) { return Groups(revision: -1, categories: []) }
    }

    func lastOpened() async throws -> Key? {
        do {
            let reply: Opened = try await request("last-opened-session")
            return reply.lastOpened?.key
        } catch let problem as HubError {
            if problem.endsConnection { throw problem }
            return nil
        }
    }

    func recordOpen(_ key: Key, canDispatch: () -> Bool) async throws {
        guard verified.session(key) != nil else { throw HubError.stale }
        let reply: Opened = try await request("last-opened-session", body: JSONEncoder().encode(Reference(key)),
                                              method: "PUT", canDispatch: canDispatch)
        guard reply.lastOpened?.key == key else { throw HubError.uncertain }
    }

    func changeOrder(_ key: Key?, field: String, value: Bool,
                     canDispatch: () -> Bool = { true }) async throws -> SessionOrder {
        guard fresh else { throw HubError.stale }
        if let key, verified.session(key) == nil { throw HubError.stale }
        let suffix = key.map { "/\(Origin.encode($0.computer))/\(Origin.encode($0.session))" } ?? ""
        let reply: Order = try await request("session-order" + suffix, body: JSONEncoder().encode([field: value]),
                                             method: "PUT", canDispatch: canDispatch)
        let order = reply.sessionOrder
        let saved: Bool
        switch (field, key) {
        case ("unread", let key?): saved = order.unread?.contains(key.orderID) == true
        case ("hidden", let key?): saved = order.hidden?.contains(key.orderID) == true
        case ("showHidden", nil): saved = order.showHidden == true
        default: throw HubError.invalidInput
        }
        guard saved == value else { throw HubError.changed }
        return order
    }

    func setCollapsed(_ category: Category, revision: Int) async throws -> Groups {
        struct Edit: Encodable { let revision: Int; let collapsed: Bool }
        guard fresh, Self.validID(category.id) else { throw HubError.stale }
        let reply: Catalog = try await request("session-categories/" + Origin.encode(category.id),
            body: JSONEncoder().encode(Edit(revision: revision, collapsed: !category.collapsed)), method: "PATCH")
        return reply.sessionCategories
    }

    func setCollapsedShows(_ value: String, revision: Int) async throws -> Groups {
        struct Change: Encodable { let revision: Int; let collapsedShows: String }
        guard fresh, revision >= 0, ["attention-unread","attention","none"].contains(value) else { throw HubError.invalidInput }
        let reply: Catalog = try await request("session-categories", body: JSONEncoder().encode(
            Change(revision: revision, collapsedShows: value)), method: "PATCH")
        guard reply.sessionCategories.collapsedShows == value else { throw HubError.changed }
        return reply.sessionCategories
    }

    func editCategory(_ change: CategoryChange, revision: Int) async throws -> Groups {
        struct Edit: Encodable { let revision: Int; let name: String }
        guard fresh, revision >= 0 else { throw HubError.stale }
        let base = "session-categories"
        let reply: Catalog
        switch change {
        case .delete(let id):
            guard Self.validID(id) else { throw HubError.changed }
            reply = try await request(base + "/" + Origin.encode(id) + "?revision=\(revision)", method: "DELETE")
        case .create(let name), .rename(_, let name):
            let value = name.trimmingCharacters(in: .whitespacesAndNewlines)
            guard Self.valid(value, limit: 60) else { throw HubError.invalidInput }
            let body = try JSONEncoder().encode(Edit(revision: revision, name: value))
            if case .rename(let id, _) = change {
                guard Self.validID(id) else { throw HubError.changed }
                reply = try await request(base + "/" + Origin.encode(id), body: body, method: "PATCH")
            } else {
                reply = try await request(base, body: body)
            }
        }
        return reply.sessionCategories
    }

    func move(_ key: Key, to category: String?, revision: Int) async throws -> Groups {
        guard verified.session(key) != nil else { throw HubError.changed }
        let change: [String: Any] = ["revision": revision, "categoryId": category as Any? ?? NSNull(),
                                     "sessions": [["computerId": key.computer, "sessionId": key.session]]]
        let reply: Catalog = try await request("session-categories/move",
            body: JSONSerialization.data(withJSONObject: change), generation: authorize(key.computer))
        return reply.sessionCategories
    }
}

extension Workspace {
    package func setCollapsedShows(_ value: String, revision: Int) async {
        guard data.categoryRevision == revision,
              let groups = await action(nil, operation: { try await $0.setCollapsedShows(value, revision: revision) }),
              groups.revision >= data.categoryRevision else { return }
        data.categories = groups.categories
        data.categoryRevision = groups.revision
        data.collapsedShows = value
    }

    package func editCategory(_ change: CategoryChange, revision: Int) async {
        guard data.categoryRevision == revision,
              let groups = await action(nil, operation: { try await $0.editCategory(change, revision: revision) }),
              groups.revision >= data.categoryRevision else { return }
        data.categories = groups.categories
        data.categoryRevision = groups.revision
    }

    package func open(_ key: Key) async {
        guard readingVisit != nil, !acting, data.session(key) != nil else { return }
        select(key)
        guard !isSample else { return }
        await loadSelection(opening: true)
    }

    package var canMarkUnread: Bool {
        readingVisit != nil && selection?.key != nil && ready && !busy && !actionUncertain && !recordingRead
    }

    package func markUnread(_ target: Target) async -> Bool {
        guard canMarkUnread, target == selection, let key = target.key else { return false }
        // Read Later supersedes the open even if its transcript is still loading.
        resetReading()
        guard await setOrder(key, field: "unread", value: true), selection == target else { return false }
        returnToList()
        return true
    }

    package func visibility(_ key: Key, hidden: Bool) async {
        _ = await setOrder(key, field: "hidden", value: hidden)
    }

    package func showHidden(_ value: Bool) async {
        _ = await setOrder(nil, field: "showHidden", value: value)
    }

    private func setOrder(_ key: Key?, field: String, value: Bool) async -> Bool {
        if isSample {
            var order = data.order
            order.unread = data.unread
            if let key {
                var set = field == "hidden" ? order.hidden ?? [] : data.unread
                if value { set.insert(key.orderID) } else { set.remove(key.orderID) }
                if field == "hidden" { order.hidden = set } else { order.unread = set }
            } else { order.showHidden = value }
            data.apply(order)
            return true
        }
        guard let order = await action(nil, operation: { try await $0.changeOrder(key, field: field, value: value) }),
              order.revision >= data.order.revision else { return false }
        data.apply(order)
        return true
    }

    package func collapse(_ category: Category) async {
        let revision = data.categoryRevision
        guard let groups = await action(nil, operation: { try await $0.setCollapsed(category, revision: revision) }),
              groups.revision >= data.categoryRevision else { return }
        data.categories = groups.categories
        data.categoryRevision = groups.revision
    }

    package func moveInLane(_ key: Key, by step: Int) async {
        guard data.manualOrder, [-1, 1].contains(step), var keys = data.order.order[key.computer],
              let index = keys.firstIndex(of: key.orderID), keys.indices.contains(index + step) else { return }
        keys.swapAt(index, index + step)
        let response: Hub.Order? = await action(nil) { hub in
            try await hub.request("session-order/" + Origin.encode(key.computer),
                                  body: JSONEncoder().encode(["order": keys]),
                                  generation: hub.authorize(key.computer), method: "PUT")
        }
        if let response { data.apply(response.sessionOrder) }
    }

    package func moveToCategory(_ key: Key, category: String?) async {
        let revision = data.categoryRevision
        guard revision >= 0, category == nil || data.categories.contains(where: { $0.id == category }) else { return }
        guard let groups = await action(nil, operation: { try await $0.move(key, to: category, revision: revision) }),
              groups.revision >= data.categoryRevision else { return }
        data.categories = groups.categories
        data.categoryRevision = groups.revision
    }
}
