import Foundation
import AgenticKit

struct Failure: Error { let description: String }

func check(_ condition: Bool, _ label: String) throws {
    if !condition { throw Failure(description: label) }
}

@MainActor
func refused<T>(_ label: String, _ operation: () async throws -> T) async throws {
    do { _ = try await operation() }
    catch is HubError { return }
    throw Failure(description: label)
}

@main @MainActor
struct Checks {
    static func main() async throws {
        if CommandLine.arguments[1] == "--layout" {
            try await workspaceLayoutChecks()
            try chatChecks()
            try await appearanceChecks()
            try localDocumentChecks()
            try transcriptSelectionChecks()
            print("PASS layout width clamps, mode restore, profile purge, offline tree, confined links, draft target and transcript selection")
            return
        }
        if CommandLine.arguments[1] == "--local-speech" {
            try await checkLocalSpeech()
            return
        }
        if CommandLine.arguments[1] == "--profiles" {
            try profileChecks(suite: CommandLine.arguments[2], stage: CommandLine.arguments[3])
            return
        }
        for invalid in ["http://192.168.0.4", "http://localhost.other", "https://u:p@example.com",
                        "https://a/b", "https://a?token=1", "https://a#x", "https://a\\@b", "http://127.0.0.1:0"] {
            try await refused(invalid) { try Origin(invalid) }
        }
        let https = try Origin("https://Forge.example:443/")
        let link = https.link(Key(computer: "a&b", session: "x+y?z"))
        try check(link.absoluteString == "https://forge.example/?computer=a%26b&session=x%2By%3Fz", "web link")
        let endpoint = try Origin(CommandLine.arguments[1])
        let mode = CommandLine.arguments[2]
        if mode.hasPrefix("visit-") {
            do { try await visitChecks(endpoint, String(mode.dropFirst(6))) }
            catch {
                FileHandle.standardError.write(Data("FAIL \(mode): \(error)\n".utf8))
                exit(1)
            }
            return
        }
        if mode.hasPrefix("knowledge-browser-") {
            try await knowledgeBrowserChecks(endpoint, String(mode.dropFirst("knowledge-browser-".count)))
            return
        }
        if mode == "hiddenStart" {
            let space = Workspace()
            await space.connect(endpoint)
            try check(space.selection?.key?.session == "s-2", "hidden fallback selected")
            space.disconnect()
            return
        }
        if mode.hasPrefix("events-") {
            try await eventChecks(endpoint, mode: String(mode.dropFirst(7)))
            return
        }
        if mode.hasPrefix("composer-extras-") {
            try await composerExtrasChecks(endpoint, String(mode.dropFirst("composer-extras-".count)))
            return
        }
        if mode.hasPrefix("computer-admin-") {
            try await computerAdminChecks(endpoint, String(mode.dropFirst("computer-admin-".count)))
            return
        }
        if mode.hasPrefix("lifecycle-") {
            try await lifecycleChecks(endpoint, String(mode.dropFirst("lifecycle-".count)))
            return
        }
        if mode.hasPrefix("reading-") {
            try await readingChecks(endpoint, String(mode.dropFirst("reading-".count)))
            return
        }
        if mode.hasPrefix("hub-admin-") {
            try await hubAdminChecks(endpoint, String(mode.dropFirst("hub-admin-".count)))
            return
        }
        if mode.hasPrefix("archive") {
            try await draftChecks(endpoint, mode: mode)
            return
        }
        if mode.hasPrefix("parity-") {
            try await parity(endpoint, String(mode.dropFirst(7)))
            return
        }
        let hub = Hub(endpoint)
        defer { hub.close() }
        let key = Key(computer: "forge", session: "s-1")
        try await refused("write before verification") { try await hub.send(key, content: "Hello") }
        switch mode {
        case "privateLAN":
            try privateNetworkChecks()
        case "profileSwitch", "profileBusy", "profileSlow", "profileWarning", "profileReading", "profileReopen",
             "profilePolling", "profileAutoOpen", "profileRepeatOpen", "profileReadLater", "profilePanel",
             "profileBlockedLater":
            try await profileSwitches(endpoint, mode)
        case "pauseSend":
            let space = Workspace(sample: false)
            let directory = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
            defer {
                space.disconnect()
                try? FileManager.default.removeItem(at: directory)
            }
            let archive = DraftArchive(profile: UUID(), origin: endpoint.url, root: directory)
            space.beginConnection(client: Hub(endpoint), archive: archive)
            await space.refresh()
            let target = try space.selection.unwrap()
            space.edit("Hello", for: target)
            let send = Task { await space.submit(target) }
            let (_, started) = try await URLSession.shared.data(from: endpoint.url.appending(path: "fixture/send-started"))
            try check((started as? HTTPURLResponse)?.statusCode == 200, "message did not reach the fixture")
            space.pauseConnection("Network changed")
            _ = try await URLSession.shared.data(from: endpoint.url.appending(path: "fixture/release-send"))
            await send.value
            space.edit("Edited draft", for: target)
            try check(space.blocked(target) && space.failure(target) != nil, "the edited draft lost its delivery warning")
            space.beginConnection(client: Hub(endpoint), archive: archive)
            await space.refresh()
            let reopened = try space.selection.unwrap()
            try check(space.draft(reopened) == "Edited draft" && space.blocked(reopened),
                      "reconnecting lost the unconfirmed delivery")
            await space.submit(reopened)
        case "transient", "htmlWrite", "refused", "slowWrite", "createOverlap":
            let space = Workspace()
            await space.connect(endpoint)
            let target = try space.selection.unwrap()
            space.edit("Hello", for: target)
            if mode == "createOverlap" {
                let refresh = Task { await space.refresh() }
                try await Task.sleep(for: .milliseconds(60))
                let created = await space.create(space.choices[0], cwd: "/workspace", provider: "copilot", in: space.epoch)
                await refresh.value
                try check(created && space.selection?.key?.session == "new", "create must await the next listing")
            } else if mode == "transient" {
                await space.refresh()
                try check(!space.ready && space.origin == endpoint && space.draft(target) == "Hello", "502 discarded draft")
                await space.refresh()
                try check(space.ready && space.draft(target) == "Hello", "did not recover")
            } else if mode == "slowWrite" {
                let sending = Task { await space.submit(target) }
                let signals = URLSession(configuration: .ephemeral)
                defer { signals.invalidateAndCancel() }
                let (_, started) = try await signals.data(from: endpoint.url.appending(path: "fixture/send-started"))
                try check((started as? HTTPURLResponse)?.statusCode == 200, "long write did not reach the fixture")
                let before = space.lastRefresh
                let polling = Task { await space.poll { true } }
                defer { polling.cancel() }
                let deadline = ContinuousClock.now + .seconds(17)
                while space.sending(target) && space.lastRefresh == before && .now < deadline {
                    try await Task.sleep(for: .milliseconds(50))
                }
                try check(space.sending(target) && space.lastRefresh != before, "passive refresh stopped during POST")
                let (_, released) = try await signals.data(from: endpoint.url.appending(path: "fixture/release-send"))
                try check((released as? HTTPURLResponse)?.statusCode == 200, "could not release the long write")
                await sending.value
                try check(!space.blocked(target) && space.draft(target).isEmpty, "long write timed out")
            } else {
                await space.submit(target)
                try check(space.origin == endpoint && space.draft(target) == "Hello", "lost failed write")
                try check(space.blocked(target) == (mode == "htmlWrite"), "wrong delivery certainty")
            }
        case "sampleCount":
            let space = Workspace()
            try check(!space.needs.isEmpty && space.systemCount == 0, "sample leaked into system UI")
        case "html", "401", "403", "307", "bad", "replaced":
            try await refused("gateway or malformed response") { try await hub.snapshot() }
            try await refused("unauthorized Oracle") { try await hub.ask("Where?") }
        case "cached":
            let data = try await hub.snapshot()
            try check(!data.current("forge"), "cached authority")
            try await refused("cached send") { try await hub.send(key, content: "Hello") }
        case "mismatch":
            _ = try await hub.snapshot()
            try await refused("foreign detail") { try await hub.detail(key) }
        case "normal", "uncertain":
            let data = try await hub.snapshot()
            try check(data.current("forge") && data.sessions.count == 2 && data.unread.contains("forge:s-1"), "listing")
            let detail = try await hub.detail(key)
            try check(detail.messages.first?.content == "s-1", "transcript")
            if mode == "uncertain" {
                try await refused("unconfirmed send") { try await hub.send(key, content: "Hello") }
                return
            }
            try check(try await hub.knowledge(key).knowledgeBasePath == "/library", "knowledge")
            try check(try await hub.background(key).tasks.first?.description == "Compile", "task")
            try check(try await hub.oracle().messages.first?.content == "Ready.", "manager")
            try await hub.send(key, content: "Hello")
            try check(try await hub.create(computer: data.computers[0], cwd: "/workspace", provider: "copilot").id == "new", "create")
            try await hub.ask("Where?")
            hub.close()
            try await refused("closed hub action") { try await hub.ask("Where?") }
        case "slow", "slowSend", "switchHub", "workspaceError":
            let space = Workspace()
            try check(space.isSample && space.origin == nil && !space.filtered(.needs, "").isEmpty, "sample isolation")
            let sample = try space.selection.unwrap()
            space.edit("Local draft", for: sample)
            await space.submit(sample)
            try check(space.detail?.messages.last?.content == "Local draft", "sample message")
            await space.connect(endpoint)
            try check(!space.isSample && space.filtered(.unread, "forge").count == 1, "search + unread")
            try check(space.filtered(.working, "other").count == 1, "working filter")
            let target = try space.selection.unwrap()
            try check(space.draft(target).isEmpty, "sample leaked")
            space.edit("Hello", for: target)
            let other = Key(computer: "forge", session: "s-2")
            if mode == "workspaceError" {
                await space.submit(target)
                await space.submit(target)
                try check(space.draft(target) == "Hello" && space.blocked(target), "blind retry or lost text")
                return
            }
            let request = Task {
                if mode == "slowSend" { await space.submit(target) }
                else { await space.loadSelection() }
            }
            try await Task.sleep(for: .milliseconds(75))
            if mode == "switchHub" {
                space.disconnect()
                space.useSample()
                await request.value
                try check(space.isSample && space.origin == nil && space.detail?.key != key, "old connection leaked")
                await space.submit(target)
                return
            }
            space.select(other)
            let second = try space.selection.unwrap()
            space.edit("Second", for: second)
            space.edit("Old event", for: target)
            await space.loadSelection()
            await request.value
            try check(space.detail?.messages.first?.content == "s-2", "stale detail")
            try check(space.draft(second) == "Second", "wrong session draft")
            try check(space.draft(target) == (mode == "slowSend" ? "" : "Hello"), "old draft")
            await space.submit(target)
            space.disconnect()
            try check(space.draft(second).isEmpty && space.data.sessions.isEmpty && space.oracle == nil, "disconnect purge")
        default: throw Failure(description: mode)
        }
    }
}

extension Optional {
    func unwrap() throws -> Wrapped {
        guard let self else { throw Failure(description: "Missing required value") }
        return self
    }
}
