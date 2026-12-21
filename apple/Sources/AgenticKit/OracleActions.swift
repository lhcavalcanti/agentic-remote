import Foundation

package enum OracleAction: Sendable {
    case edit(Message, String), remove(Message), confirm(Message, Bool), backend(String)
}

extension Workspace {
    package func manageOracle(_ operation: OracleAction) async -> Bool {
        let owner = oracleTarget
        let saved = await action(owner) { hub in
            let current = try await hub.oracle()
            guard current.available, self.oracleTarget == owner else { throw HubError.changed }
            switch operation {
            case .backend(let backend):
                struct Settings: Decodable { let settings: Oracle.Settings }
                guard ["sdk", "terminal"].contains(backend), current.settings?.sessionBackend != nil else { throw HubError.invalidInput }
                let result: Settings = try await hub.request("manager/settings",
                    body: JSONEncoder().encode(["sessionBackend": backend]), method: "PUT")
                guard result.settings.sessionBackend == backend else { throw HubError.uncertain }
            case .edit(let item, _), .remove(let item), .confirm(let item, _):
                struct Reply: Decodable { let message: Message }
                guard Hub.validID(item.id), let fresh = current.messages.first(where: { $0.id == item.id }),
                      fresh.content == item.content, fresh.confirmation == item.confirmation else { throw HubError.changed }
                let route = "manager/messages/" + Origin.encode(item.id)
                let reply: Reply
                if case .confirm(_, let accept) = operation {
                    guard fresh.confirmation?.kind == "close-session" && fresh.confirmation?.state == "pending"
                    else { throw HubError.changed }
                    reply = try await hub.request(route + "/confirmation", body: JSONEncoder().encode(["accept": accept]))
                } else {
                    guard fresh.role == "user" && fresh.state == "queued" && fresh.startedAt == nil else { throw HubError.changed }
                    if case .edit(_, let text) = operation {
                        guard Hub.valid(text, limit: 100_000) else { throw HubError.invalidInput }
                        reply = try await hub.request(route, body: JSONEncoder().encode(["content": text]), method: "PUT")
                    } else { reply = try await hub.request(route + "/remove", method: "POST") }
                }
                guard reply.message.id == item.id else { throw HubError.uncertain }
            }
            return true
        }
        if saved == true { await refresh() }
        return saved == true
    }
}
