import CryptoKit
import Foundation

/// A bookmark deliberately cannot contain previews, directory listings or search results.
struct ReadingPlace: Codable {
    var folder = "."
    var path: String?
    var source = false
    var anchor: String?
    var offset = 0.0
    var line: Int?
    var sourceLine: Int?
}

struct KnowledgePosition: Codable {
    var place = ReadingPlace()
    var history = [ReadingPlace]()
    var expanded = Set<String>()
    var treeTop: String?

    mutating func remember() {
        if place.path != nil {
            history = history.suffix(29) + [place]
        }
    }
}

@MainActor
package final class KnowledgeBookmarks {
    struct Session: Codable {
        var binding: String?
        var selected: String?
        var positions = [String: KnowledgePosition]()
    }

    package private(set) var records = [String: Data]()
    package init() {}

    static func digest(_ fields: [String?]) -> String {
        let bytes = (try? JSONEncoder().encode(fields)) ?? Data()
        return Data(SHA256.hash(data: bytes)).base64EncodedString()
    }

    func load(_ key: String, defaults: UserDefaults?) -> Session? {
        let bytes = defaults.map { $0.data(forKey: key) } ?? records[key]
        guard let bytes else { return nil }
        return try? JSONDecoder().decode(Session.self, from: bytes)
    }

    func save(_ session: Session, key: String, defaults: UserDefaults?) {
        guard let bytes = try? JSONEncoder().encode(session) else { return }
        if let defaults { defaults.set(bytes, forKey: key) }
        else { records[key] = bytes }
    }
}

extension KnowledgeCatalogKey {
    @MainActor var bookmark: String {
        "Knowledge.1.\(profile).catalog." + KnowledgeBookmarks.digest([address.absoluteString])
    }

    @MainActor func position(_ root: KnowledgeRoot) -> String {
        KnowledgeBookmarks.digest([root.id, root.computerId, pairings[root.computerId], root.path])
    }
}

/// The live target includes the connection epoch. Persisted keys intentionally do not.
struct KnowledgeContext: Equatable {
    let profile: UUID
    let target: Target
    let session: String
    let ancestors: [String]
    let linked: String?
    let binding: String
    let available: Bool

    @MainActor init?(_ space: Workspace, profile: UUID) {
        guard let target = space.selection, let key = target.key, let row = space.detail,
              ReadingScope(space, target, knowledge: false) != nil,
              let address = space.address?.absoluteString ?? (space.isSample ? "sample" : nil)
        else { return nil }
        let value = space.knowledge
        if let value, value.computerId != key.computer || value.sessionId != key.session { return nil }
        self.profile = profile
        self.target = target
        func storageKey(_ id: String) -> String {
            "Knowledge.1.\(profile)." + KnowledgeBookmarks.digest([
                profile.uuidString, address, key.computer, target.generation, id, row.cwd
            ])
        }
        session = storageKey(key.session)
        let replaced = space.data.session(key)?.replacedSessionIds ?? row.replacedSessionIds ?? []
        ancestors = replaced.reversed().filter {
            space.data.session(Key(computer: key.computer, session: $0)) == nil
        }.map(storageKey)
        linked = value?.rootId.map { id in
            KnowledgeBookmarks.digest([id, value?.rootPath ?? ".", value?.root?.computerId, value?.root?.path,
                                       value?.root?.computerId.flatMap(space.data.generation)])
        }
        binding = KnowledgeBookmarks.digest([linked, value?.revision.map(String.init)])
        available = ReadingScope(space, target, knowledge: true) != nil
    }
}
