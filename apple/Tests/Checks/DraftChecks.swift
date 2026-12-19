import AgenticKit
import Foundation

@MainActor func draftChecks(_ endpoint: Origin, mode: String) async throws {
    let directory = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
    let profile = UUID()
    func start() async -> Workspace {
        let client = Workspace(sample: false)
        client.beginConnection(client: Hub(endpoint), archive: DraftArchive(profile: profile, origin: endpoint.url, root: directory))
        await client.refresh()
        return client
    }
    let space = await start()
    let target = try space.selection.unwrap()
    space.edit("Hello", for: target)
    space.edit("Secret synthetic text", for: space.oracleTarget)
    space.flushDrafts()
    try check(space.draftWarning == nil, "encrypted archive unavailable")
    let archive = DraftArchive(profile: profile, origin: endpoint.url, root: directory)
    let bytes = try Data(contentsOf: archive.file)
    try check(bytes.range(of: Data("Secret synthetic text".utf8)) == nil && bytes.range(of: Data("forge".utf8)) == nil,
              "plaintext in archive")
    let unrelated = DraftArchive(profile: UUID(), origin: endpoint.url, root: directory)
    try check(try unrelated.load().isEmpty, "draft crossed profile")
    let changed = DraftArchive(profile: profile, origin: try Origin("https://demo.invalid").url, root: directory)
    try check(try changed.load().isEmpty, "draft crossed hub")
    try bytes.write(to: changed.file)
    try check((try? changed.load()) == nil, "ciphertext could be moved between hubs")
    if mode == "archiveOrphan" {
        space.edit("", for: space.oracleTarget)
        await space.refresh()
        let old = try space.recoveredDrafts.first.unwrap()
        try check(!space.hasUnresolvedWork && space.draft(old) == "Hello", "stranded inactive draft")
        space.discardRecovered(old)
        try check(space.recoveredDrafts.isEmpty && (try archive.load()).isEmpty, "discard did not persist")
        space.disconnect()
        try FileManager.default.removeItem(at: directory)
        return
    }
    if mode == "archiveDamaged" {
        space.disconnect()
        let damage = Data([0,1,2])
        try damage.write(to: archive.file)
        let locked = await start()
        let item = try locked.selection.unwrap()
        locked.edit("Do not lose", for: item)
        try check(!locked.canSend(item) && locked.draftWarning != nil && locked.archiveLocked,
                  "send or retry enabled with damaged storage")
        locked.flushDrafts()
        try check(try Data(contentsOf: archive.file) == damage, "corrupt archive overwritten")
        try locked.forgetDrafts(profile: profile, root: directory)
        try FileManager.default.removeItem(at: directory)
        return
    }
    if mode != "archiveOnly" { await space.submit(target) }
    space.disconnect()
    let next = await start()
    let current = try next.selection.unwrap()
    try check(next.draft(current) == (mode == "archiveDelivered" ? "" : "Hello"), "incorrect delivery restoration")
    try check(next.draft(next.oracleTarget) == "Secret synthetic text", "Oracle draft lost on reconnect")
    if mode == "archiveUncertain" {
        try check(next.blocked(current) && !next.canSend(current), "uncertain send unlocked")
        await next.submit(current)
    }
    next.edit("Do not recreate", for: next.oracleTarget)
    try next.forgetDrafts(profile: profile, root: directory)
    next.disconnect()
    try check(try archive.load().isEmpty && !FileManager.default.fileExists(atPath: changed.file.path), "forget did not persist")
    try FileManager.default.removeItem(at: directory)
}
