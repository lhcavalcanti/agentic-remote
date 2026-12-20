import Foundation

package func knowledgePath(_ base: String, _ relative: String) -> String {
    guard relative != "." else { return base }
    let separator = base.contains("\\") && !base.contains("/") ? "\\" : "/"
    return base + (base.hasSuffix(separator) ? "" : separator)
        + relative.replacingOccurrences(of: "/", with: separator)
}

package struct KnowledgeRoot: Decodable, Identifiable, Equatable, Sendable {
    package let id, computerId, computerName, name, path: String
    let lifecycleGeneration: String?

    func current(in snapshot: Snapshot) -> Bool {
        Hub.validID(id) && absoluteFolder(path) && snapshot.paired(computerId, generation: lifecycleGeneration)
    }
}

/// Catalog requests must not outlive the hub or any pairing they could return.
package struct KnowledgeCatalogKey: Equatable {
    let epoch, profile: UUID
    let address: URL
    let pairings: [String: String]

    @MainActor package init?(_ space: Workspace, profile: UUID) {
        guard space.selection == nil, space.ready, let address = space.address else { return nil }
        self.epoch = space.epoch
        self.profile = profile
        self.address = address
        let snapshot = space.data
        pairings = Dictionary(uniqueKeysWithValues: snapshot.computers.compactMap { computer in
            guard computer.online, snapshot.authority.contains(computer.id),
                  let generation = computer.lifecycleGeneration else { return nil }
            return (computer.id, generation)
        })
    }
}

private func absoluteFolder(_ path: String) -> Bool {
    Hub.valid(path, limit: 4096) && path.rangeOfCharacter(from: .controlCharacters) == nil &&
    (path.hasPrefix("/") || path.firstMatch(of: /^[a-zA-Z]:[\\\/]/) != nil)
}

private extension Snapshot {
    func paired(_ id: String, generation: String?) -> Bool {
        guard current(id), let machine = computers.first(where: { $0.id == id }) else { return false }
        return (machine.isLocal && generation == nil) || generation == machine.lifecycleGeneration
    }
}

package enum KnowledgeChoice: Sendable {
    case saved(KnowledgeRoot, String)
    case folder(String, create: Bool)
    case unlink
}

/// Reads belong to the original pairing, folder and binding, not just a path string.
package struct ReadingScope: Hashable, Sendable {
    package enum Owner: Hashable, Sendable {
        case session(Target)
        case catalog(CatalogSelection)

        package var target: Target? {
            if case .session(let target) = self { return target }
            return nil
        }
        package var key: Key? { target?.key }
    }

    /// A fresh identity for every choice, even when switching away and back to the same root.
    @MainActor package final class CatalogSelection: NSObject {
        let key: KnowledgeCatalogKey
        let root: KnowledgeRoot
        weak var browser: KnowledgeBrowser?

        init(_ root: KnowledgeRoot, key: KnowledgeCatalogKey, browser: KnowledgeBrowser) {
            self.root = root
            self.key = key
            self.browser = browser
        }

        func current(_ space: Workspace) -> Bool {
            browser?.scope?.owner == .catalog(self) && browser?.catalog == key &&
                space.selection == nil && space.epoch == key.epoch && space.ready &&
                paired(in: space.data)
        }

        private func paired(in snapshot: Snapshot) -> Bool {
            snapshot.generation(root.computerId) == key.pairings[root.computerId] && root.current(in: snapshot)
        }

        func request<T: Decodable & Sendable>(_ space: Workspace, path: String, file: Bool) async -> T? {
            let route = "knowledge/roots/\(Origin.encode(root.id))/\(file ? "file" : "entries")?path=\(Origin.encode(path))"
            return await space.readResource(nil) { hub in
                guard self.current(space), self.paired(in: hub.verified) else { throw HubError.changed }
                let result: T = try await hub.request(route)
                guard self.current(space), self.paired(in: hub.verified) else { throw HubError.changed }
                return result
            }
        }
    }

    package let owner: Owner
    package let knowledge: Bool
    @MainActor package var catalogRootID: String? {
        if case .catalog(let selection) = owner { return selection.root.id }
        return nil
    }
    private let cwd: String
    private var root, base, generation: String?
    private var rootComputer, rootLocation, rootGeneration: String?
    private var revision: Int?

    @MainActor package init?(_ space: Workspace, _ owner: Target, knowledge: Bool) {
        guard space.ready, owner == space.selection, let key = owner.key, space.data.current(key.computer),
              space.data.generation(key.computer) == owner.generation, space.detail?.key == key,
              let cwd = space.detail?.cwd, space.data.session(key)?.cwd == cwd else { return nil }
        self.owner = .session(owner)
        self.cwd = cwd
        self.knowledge = knowledge
        if knowledge {
            revision = space.knowledge?.revision
            guard let binding = space.knowledge, binding.available, binding.computerId == key.computer,
                  binding.sessionId == key.session, let record = binding.root, let computer = record.computerId,
                  let id = binding.rootId, Hub.validID(id), id == record.id,
                  space.data.paired(computer, generation: record.lifecycleGeneration),
                  validFolder(binding.rootPath ?? ".") else { return nil }
            root = id
            rootComputer = computer
            rootGeneration = record.lifecycleGeneration
            rootLocation = record.path
            generation = space.data.generation(computer)
            base = binding.rootPath ?? "."
        }
    }

    @MainActor init(_ root: KnowledgeRoot, catalog: KnowledgeCatalogKey, browser: KnowledgeBrowser) {
        owner = .catalog(CatalogSelection(root, key: catalog, browser: browser))
        cwd = root.path
        knowledge = true
    }

    @MainActor package func current(_ space: Workspace) -> Bool {
        switch owner {
        case .session(let target): self == ReadingScope(space, target, knowledge: knowledge)
        case .catalog(let selection): selection.current(space)
        }
    }

    @MainActor package func canDisplay(_ space: Workspace) -> Bool {
        guard case .session(let owner) = owner else { return current(space) }
        guard space.selection == owner, let key = owner.key, space.detail?.key == key,
              space.detail?.cwd == cwd, space.data.session(key)?.cwd == cwd,
              space.data.generation(key.computer) == owner.generation else { return false }
        if !knowledge { return true }
        guard let binding = space.knowledge, binding.sessionId == key.session, binding.computerId == key.computer,
              binding.rootId == root, binding.revision == revision, binding.root?.id == root,
              binding.root?.computerId == rootComputer, let rootComputer, binding.root?.path == rootLocation,
              (binding.rootPath ?? ".") == base, binding.root?.lifecycleGeneration == rootGeneration,
              space.data.generation(rootComputer) == generation else { return false }
        return binding.available || !space.data.current(rootComputer)
    }

    @MainActor package func list(_ space: Workspace, path: String, query: String = "") async -> Directory? {
        guard current(space), validFolder(path), query.isEmpty || (!knowledge && Hub.valid(query, limit: 512)) else { return nil }
        let listing: Directory? = switch owner {
        case .session(let target): await space.files(target, path: path, knowledge: knowledge, query: query)
        case .catalog(let selection): await selection.request(space, path: path, file: false)
        }
        guard let listing, current(space), !Task.isCancelled, listing.path == path else { return nil }
        return listing.validated(search: !query.isEmpty)
    }

    @MainActor package func read(_ space: Workspace, path: String) async -> Preview? {
        guard current(space), ReadingLink.valid(path) else { return nil }
        let file: Preview? = switch owner {
        case .session(let target): await space.file(target, path: path, knowledge: knowledge)
        case .catalog(let selection): await selection.request(space, path: path, file: true)
        }
        guard let file, current(space), !Task.isCancelled, file.path == path,
              (file.content?.utf8.count ?? 0) <= 2 * 1024 * 1024 else { return nil }
        return file
    }
}

private func validFolder(_ path: String) -> Bool { path == "." || ReadingLink.valid(path) }

extension Directory {
    fileprivate func validated(search: Bool = false) -> Directory? {
        guard validFolder(path), parent.map(validFolder) ?? true else { return nil }
        let prefix = path == "." ? "" : path + "/"
        if search {
            return entries.allSatisfy { ReadingLink.valid($0.path) && $0.path.hasPrefix(prefix) } ? self : nil
        }
        // The owner lists a symlink's name but its target's canonical path. Tree IDs
        // must be unique direct children: omit cross-branch links and prefer the real entry.
        var children = [Item]()
        var indices = [String: Int]()
        for item in entries {
            guard ReadingLink.valid(item.name), !item.name.contains("/") else { continue }
            if item.directory && item.path == "." { continue }
            guard ReadingLink.valid(item.path) else { return nil }
            guard item.path.hasPrefix(prefix), !item.path.dropFirst(prefix.count).contains("/") else { continue }
            if let index = indices[item.path] {
                if item.path == prefix + item.name { children[index] = item }
            } else {
                indices[item.path] = children.count
                children.append(item)
            }
        }
        return Directory(path: path, parent: parent, entries: children, truncated: truncated)
    }
}

private extension Hub {
    func savedRoots() async throws -> [KnowledgeRoot] {
        struct Catalog: Decodable { let roots: [KnowledgeRoot] }
        let catalog: Catalog = try await request("knowledge/roots")
        guard Set(catalog.roots.map(\.id)).count == catalog.roots.count else { throw HubError.malformed }
        return catalog.roots.filter { $0.current(in: verified) }
    }
}

extension Workspace {
    func standaloneRoots(_ key: KnowledgeCatalogKey) async -> [KnowledgeRoot]? {
        guard key == KnowledgeCatalogKey(self, profile: key.profile) else { return nil }
        let roots = await readResource(nil) { try await $0.savedRoots() }
        return key == KnowledgeCatalogKey(self, profile: key.profile) ? roots : nil
    }

    package func knowledgeRoots(_ owner: Target) async -> [KnowledgeRoot]? {
        return await action(owner) { hub in
            _ = try self.knowledgeOwner(owner, hub: hub)
            let roots = try await hub.savedRoots()
            _ = try self.knowledgeOwner(owner, hub: hub)
            return roots
        }
    }

    package func knowledgeFolders(_ owner: Target, root: KnowledgeRoot, path: String) async -> Directory? {
        guard validFolder(path) else { return nil }
        return await action(owner) { hub in
            _ = try self.knowledgeOwner(owner, hub: hub)
            guard root.current(in: hub.verified) else { throw HubError.changed }
            let route = "knowledge/roots/\(Origin.encode(root.id))/entries?path=\(Origin.encode(path))"
            let result: Directory = try await hub.request(route)
            _ = try self.knowledgeOwner(owner, hub: hub)
            guard root.current(in: hub.verified), let listing = result.validated() else { throw HubError.changed }
            return listing
        }
    }

    package func useKnowledgeFolder(_ owner: Target, revision: Int, root: KnowledgeRoot?, path: String,
                                    saveAsRoot: Bool, absolute: String? = nil,
                                    didAdd: (KnowledgeRoot, String) -> Void = { _, _ in }) async -> Bool {
        guard let key = owner.key, selection == owner, let cwd = detail?.cwd, validFolder(path),
              revision >= 0, revision < 9_007_199_254_740_991, knowledge?.revision == revision,
              knowledge?.sessionId == key.session, knowledge?.computerId == key.computer,
              root == nil || absolute == nil, absolute == nil || path == "." else { return false }
        if let root, !saveAsRoot {
            return await setKnowledge(owner, revision: revision, choice: .saved(root, path))
        }
        let base = absolute ?? root?.path ?? cwd
        let location = saveAsRoot ? knowledgePath(base, path) : base
        guard let added = await addKnowledgeRoot(owner, path: location, source: root),
              selection == owner, detail?.cwd == cwd, !Task.isCancelled else { return false }
        let nested = saveAsRoot ? "." : path
        didAdd(added, nested)
        return await setKnowledge(owner, revision: revision, choice: .saved(added, nested))
    }

    package func addKnowledgeRoot(_ owner: Target, path: String, source: KnowledgeRoot? = nil) async -> KnowledgeRoot? {
        struct Input: Encodable { let computerId, path: String }
        struct Reply: Decodable { let root: KnowledgeRoot }
        guard absoluteFolder(path) else { return nil }
        return await action(owner) { hub in
            let key = try self.knowledgeOwner(owner, hub: hub)
            let computer = source?.computerId ?? key.computer
            let generation = try hub.authorize(computer)
            guard source?.current(in: hub.verified) != false else { throw HubError.changed }
            let body = try JSONEncoder().encode(Input(computerId: computer, path: path))
            let reply: Reply = try await hub.request("knowledge/roots", body: body, generation: generation)
            guard (try? self.knowledgeOwner(owner, hub: hub)) == key, reply.root.computerId == computer,
                  hub.verified.generation(computer) == generation,
                  reply.root.current(in: hub.verified) else { throw HubError.uncertain }
            return reply.root
        }
    }

    package func knowledgeDirectories(_ owner: Target, path: String) async -> Folders? {
        guard absoluteFolder(path) else { return nil }
        return await action(owner) { hub in
            let key = try self.knowledgeOwner(owner, hub: hub)
            let route = "computers/\(Origin.encode(key.computer))/directories?path=\(Origin.encode(path))&scope=all"
            let result: Folders = try await hub.request(route)
            guard try self.knowledgeOwner(owner, hub: hub) == key, absoluteFolder(result.path),
                  result.parent.map(absoluteFolder) ?? true, result.directories.allSatisfy({ absoluteFolder($0.path) })
            else { throw HubError.changed }
            return result
        }
    }

    private func knowledgeOwner(_ owner: Target, hub: Hub) throws -> Key {
        guard selection == owner, let key = owner.key, detail?.key == key,
              try hub.authorize(key.computer) == owner.generation,
              hub.verified.session(key)?.cwd == detail?.cwd else { throw HubError.changed }
        return key
    }

    package func setKnowledge(_ owner: Target, revision: Int, choice: KnowledgeChoice) async -> Bool {
        guard revision >= 0, revision < 9_007_199_254_740_991, let prior = knowledge,
              prior.revision == revision, prior.sessionId == owner.key?.session,
              prior.computerId == owner.key?.computer else { return false }
        let saved: Knowledge? = await action(owner) { hub in
            let key = try self.knowledgeOwner(owner, hub: hub)
            var fields: [String: Any] = ["expectedRevision": revision]
            switch choice {
            case let .saved(root, path):
                guard root.current(in: hub.verified), validFolder(path) else { throw HubError.changed }
                fields["rootId"] = root.id
                if path != "." { fields["rootPath"] = path }
            case let .folder(path, create):
                guard ReadingLink.valid(path) else { throw HubError.invalidInput }
                fields["knowledgeBasePath"] = path
                fields["create"] = create
            case .unlink: fields["rootId"] = NSNull()
            }

            struct Reply: Decodable { let binding: Knowledge }
            let result: Reply = try await hub.request(hub.route(key) + "/knowledge-root",
                body: JSONSerialization.data(withJSONObject: fields), generation: owner.generation, method: "PUT")
            let next = result.binding
            guard (try? self.knowledgeOwner(owner, hub: hub)) == key, next.sessionId == key.session,
                  next.computerId == key.computer, let rev = next.revision, rev >= revision,
                  rev > revision || (next.rootId == prior.rootId && next.rootPath == prior.rootPath)
            else { throw HubError.uncertain }
            switch choice {
            case .unlink:
                guard next.rootId == nil, !next.available, next.root == nil else { throw HubError.uncertain }
            case .saved(let root, let path):
                guard root.current(in: hub.verified), next.available, next.rootId == root.id, next.root?.id == root.id,
                      next.root?.computerId == root.computerId, next.root?.lifecycleGeneration == root.lifecycleGeneration,
                      (next.rootPath ?? ".") == path else { throw HubError.uncertain }
            case .folder:
                guard next.available, let id = next.rootId, Hub.validID(id), next.root?.id == id,
                      next.root?.computerId == key.computer, next.knowledgeBasePath.map(absoluteFolder) == true,
                      hub.verified.paired(key.computer, generation: next.root?.lifecycleGeneration)
                else { throw HubError.uncertain }
            }
            return next
        }
        guard selection == owner else { return false }
        // Even an unsuccessful write can have committed. Read back once; never replay it.
        await refresh()
        guard let saved, let refreshed = knowledge, selection == owner, refreshed.revision == saved.revision,
              refreshed.rootId == saved.rootId, refreshed.rootPath == saved.rootPath else { return false }
        return true
    }
}
