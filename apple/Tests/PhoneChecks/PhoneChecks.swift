import AgenticKit
import Foundation
import SwiftUI
@testable import PhoneUI

@main
struct PhoneChecks {
    @MainActor static func main() async throws {
        if CommandLine.arguments[1] == "delivery-status" {
            try await deliveryStatusChecks()
            return
        }
        if CommandLine.arguments[1] == "paired" {
            try await pairedLoginChecks(issuer: CommandLine.arguments[2])
            return
        }
        let origin = try Origin(CommandLine.arguments[1])
        precondition(origin.url.host == "127.0.0.1" && origin.url.port != nil)
        let mode = CommandLine.arguments[2]
        if mode == "archiveKeep" || mode == "archiveClear" {
            try await deliveryReopen(origin, accepted: mode == "archiveClear")
            return
        }
        if mode == "success" {
            try await deliveryStatusChecks()
            try await profilesAndDemo()
            await documents()
            previewTiming()
            try await phoneSignIn()
        }
        let suite = "local.reader-checks." + UUID().uuidString
        let store = UserDefaults(suiteName: suite)!
        defer { store.removePersistentDomain(forName: suite) }
        if mode == "success" { checkOrbitAccent(store) }
        let phone = PhoneModel(store: store)
        let space = phone.space
        let client = Hub(origin, policy: mode == "reader" ? .reader : .phone)
        space.beginConnection(client: client)
        await space.refresh()
        if mode == "networkRecovery" {
            precondition(!space.ready && space.origin == origin && space.error != nil)
            await space.refresh(automatic: true)
            precondition(space.ready && space.data.sessions.count == 2)
            return
        }
        if ["401", "403", "307", "html", "replaced"].contains(mode) {
            precondition(space.error != nil && space.data.sessions.isEmpty && space.selection == nil)
            if mode != "replaced" { precondition(space.handoffOrigin == origin && space.origin == nil) }
            return
        }
        guard space.ready, space.selection == nil else {
            print("FAIL: browsing the list must not open or prefetch a conversation: \(space.error ?? "no refresh error")")
            exit(1)
        }
        if mode == "organizationCurrentHub" {
            try await organizationCurrentHub(phone, client: client)
            return
        }
        if mode == "organizationProjection" {
            try organizationProjection(phone)
            return
        }
        if mode == "organizationDrag" {
            try organizationDrag(phone)
            return
        }
        let key = Key(computer: "forge", session: "s-1")
        precondition(space.filtered(.unread, "trails").map(\.key) == [key])
        precondition(space.oracle?.messages.first?.content == "Ready.")
        do {
            try await client.ask("Do not send", delegate: mode != "reader")
            fatalError("unexpected Oracle authority")
        } catch HubError.readOnly {}
        phone.show(key)
        precondition(phone.transcriptID == nil)
        await space.loadSelection()
        if mode == "organizationOffline" {
            try await organizationOffline(phone, client: client)
            return
        }
        if ["interactive", "uncertain", "deniedSend", "question", "changed", "permission", "plan", "mcp", "queued",
            "terminal", "terminalRetry", "legacy", "becameBusy", "waitingRace"].contains(mode) {
            try await exerciseActions(phone, client, mode)
            return
        }
        if ["cached", "old", "missing", "offline", "prerelease", "mismatch"].contains(mode) {
            precondition(space.detail == nil && space.detailError != nil)
            return
        }
        precondition(space.detail?.messages.first?.content == "s-1" && space.data.unread.contains("forge:s-1"))
        precondition(phone.transcriptID == space.selection && phone.transcriptID != nil)
        guard let target = space.selection, let scope = ReadingScope(space, target, knowledge: true) else {
            fatalError("missing bound Knowledge")
        }
        if ["workspaceRefresh", "workspaceMarkdownImages", "knowledgeMarkdownImages", "workspaceRecovery",
            "knowledgeRecovery", "knowledgeRemote", "workspaceDamagedPDF"].contains(mode) {
            do { try await filePreview(phone, target: target, mode: mode) }
            catch { print("FAIL \(mode): \(error)"); exit(1) }
            return
        }
        if ["expired", "expiredSend", "expiredCreate"].contains(mode) {
            let computer = space.choices[0]
            space.edit("Keep this draft", for: target)
            if mode == "expiredSend" {
                await space.submit(target)
            } else if mode == "expiredCreate" {
                let ok = await space.create(computer, cwd: "/workspace", provider: "copilot", in: space.epoch)
                precondition(!ok)
            } else {
                await space.refresh()
            }
            precondition(!space.ready && space.origin == nil && space.handoffOrigin == origin)
            precondition(!space.canSend(target) && space.error != nil)
            space.beginConnection(client: Hub(origin, policy: .phone))
            await space.refresh()
            precondition(space.ready && space.selection == target && space.draft(target) == "Keep this draft")
            precondition(space.blocked(target) == (mode == "expiredSend"))
            precondition(space.creationBlocked == (mode == "expiredCreate"))
            if mode == "expiredSend" { await space.submit(target) }
            if mode == "expiredCreate" {
                let ok = await space.create(computer, cwd: "/workspace", provider: "copilot", in: space.epoch)
                precondition(!ok)
            }
            return
        }
        let directory = await scope.list(space, path: ".")
        precondition(directory?.entries.first?.path == "route.md")
        let file = await scope.read(space, path: "route.md")
        precondition(file?.content == "# North loop")
        if mode == "replacement" {
            space.edit("Preserve me", for: target)
            await space.refresh()
            precondition(space.selection == nil && space.detail == nil && !space.stillPresent(target))
            precondition(space.recoveredDrafts == [target] && space.draft(target) == "Preserve me")
            space.discardRecovered(target)
            precondition(space.recoveredDrafts.isEmpty)
        }
        space.disconnect()
        precondition(!scope.current(space) && space.oracle == nil && phone.transcriptID == nil)
    }

    @MainActor static func checkOrbitAccent(_ store: UserDefaults) {
        store.set("Violet", forKey: "phoneAccent")
        defer { store.removeObject(forKey: "phoneAccent") }
        for scheme in [ColorScheme.light, .dark] {
            let tile = OrbitTile().defaultAppStorage(store).environment(\.colorScheme, scheme)
            guard let image = ImageRenderer(content: tile).cgImage else { fatalError("could not render the orbit tile") }
            let bitmap = NSBitmapImageRep(cgImage: image)
            var pixel = [Int](repeating: 0, count: bitmap.samplesPerPixel)
            bitmap.getPixel(&pixel, atX: image.width / 2, y: image.height / 2)
            precondition(pixel.prefix(3) == [173, 146, 255], "expected bright Violet on the orbit tile, got \(pixel)")
        }
    }

    @MainActor static func phoneSignIn() async throws {
        let suite = "local.phone-sign-in." + UUID().uuidString
        let store = UserDefaults(suiteName: suite)!
        defer { store.removePersistentDomain(forName: suite) }
        let phone = PhoneModel(store: store)
        let space = phone.space
        let personal = phone.profiles.items[1].id
        let work = phone.profiles.active.id
        phone.connect("https://work.example", inSafari: true)
        guard let web = phone.safari else { preconditionFailure("missing web login") }
        phone.finishSafari(web)
        precondition(space.origin?.url == web.url && !space.ready && phone.safari == nil)
        let attempt = space.epoch
        phone.finishSafari(web)
        precondition(space.epoch == attempt)
        phone.connect("https://work.example", inSafari: true)
        phone.finishSafari(phone.safari!)
        precondition(space.epoch == attempt && space.origin?.url == web.url)
        let url = "https://studio-4317.usw2.devtunnels.ms"
        phone.connect(url, inSafari: true)
        let old = phone.safari!
        phone.pick(personal)
        phone.finishSafari(old)
        precondition(space.address == nil && phone.safari == nil && phone.tunnelEntry == nil)
        phone.pick(work)
        phone.reconnect()
        precondition(space.address == nil && !space.ready && phone.safari == nil)
        let entry = phone.tunnelEntry!
        let marker = "synthetic.fixture.only"
        let stored = store.data(forKey: "profiles")
        phone.connect(url, inSafari: true)
        phone.finishSafari(phone.safari!)
        precondition(!space.tunnelConnected && space.address == nil && phone.tunnelEntry == entry)
        precondition(store.data(forKey: "profiles") == stored && PhoneModel(store: store).space.address == nil)
        phone.pick(personal)
        precondition(phone.tunnelEntry == nil)
        phone.pick(work)
        precondition(phone.tunnelEntry != entry, "A stale pairing sheet survived a round trip")
        do {
            try await phone.changePairing(entry, changed: true) { preconditionFailure("Stale pairing started") }
            preconditionFailure("A stale pairing change was accepted")
        } catch ProfileError.stale {}
        phone.pick(personal)
        phone.connect(url)
        precondition(phone.tunnelEntry != entry && space.address == nil)
        phone.connect("https://other-4317.usw2.devtunnels.ms")
        precondition(phone.tunnelEntry != entry && space.address == nil)
        for bad in ["https://studio.usw2.devtunnels.ms", "https://studio-4317.usw2.devtunnels.ms:9900",
                    "https://studio-4317.usw2.devtunnels.ms.example", "https://example.org"] {
            phone.connect(bad, inSafari: true)
            let parsed = try Origin(bad)
            precondition(parsed.tunnel == nil)
            phone.finishSafari(phone.safari!)
            precondition(phone.tunnelEntry == nil)
        }
        let client = Hub(grant: try TunnelGrant(Origin(url).tunnel!, data: Data(marker.utf8)), policy: .phone)
        precondition(client.authenticatedTunnel)
        do {
            _ = try await client.detail(Key(computer: "unverified", session: "unverified"))
            preconditionFailure("unverified tunnel cannot read an active session")
        } catch HubError.passiveUnavailable {}
        client.close()
        precondition(!client.authenticatedTunnel)
    }

    @MainActor static func deliveryReopen(_ origin: Origin, accepted: Bool) async throws {
        let root = FileManager.default.temporaryDirectory.appending(path: "PhoneDelivery-" + UUID().uuidString)
        let profile = UUID()
        let key = Key(computer: "forge", session: "s-1")
        func connect(_ id: UUID) async -> Workspace {
            let space = Workspace(sample: false)
            space.inspector = .none
            space.beginConnection(client: Hub(origin, policy: .phone),
                                  archive: DraftArchive(profile: id, origin: origin.url, root: root))
            await space.refresh()
            space.select(key)
            await space.loadSelection()
            return space
        }
        let first = await connect(profile)
        let target = first.selection!
        first.edit("Hello", for: target)
        await first.submit(target)
        precondition(first.blocked(target) && first.draftWarning == nil)
        first.disconnect()
        let other = await connect(UUID())
        precondition(!other.hasDrafts && !other.blocked(other.selection!))
        other.disconnect()
        let second = await connect(profile)
        let restored = second.selection!
        precondition(second.blocked(restored) && !second.canSend(restored))
        await second.submit(restored)
        let store = DraftArchive(profile: profile, origin: origin.url, root: root)
        let previous = try store.load().first!.delivery
        second.resolveDelivery(restored, accepted: accepted)
        precondition(second.draftWarning == nil)
        let persisted = try store.load()
        precondition(accepted ? persisted.isEmpty : previous != nil && persisted.first?.delivery == previous)
        second.disconnect()
        let third = await connect(profile)
        let current = third.selection!
        precondition(!third.blocked(current), "reopening restored a resolved warning")
        precondition(third.draft(current) == (accepted ? "" : "Hello") && third.canSend(current) == !accepted)
        third.disconnect()
        let old = #"[{"key":{"computer":"forge","session":"s-1"},"generation":"gen-1","text":"Hello","delivery":"DD6FE3BE-F2A6-41E9-AB2F-BB2C15B70AB7"}]"#
        let entries = try JSONDecoder().decode([DraftArchive.Entry].self, from: Data(old.utf8))
        _ = try store.load()
        try store.save(entries)
        let legacy = await connect(profile)
        precondition(legacy.blocked(legacy.selection!) && !legacy.canSend(legacy.selection!))
        legacy.disconnect()
        try FileManager.default.removeItem(at: root)
    }

    @MainActor static func exerciseActions(_ phone: PhoneModel, _ client: Hub, _ mode: String) async throws {
        let space = phone.space
        guard let target = space.selection, let machine = space.choices.first else { fatalError("missing selection") }
        if let prompt = space.detail?.prompt {
            let decision: Decision = mode == "plan" ? .plan("interactive") : mode == "permission" ? .permission("yes") : .choices(["North"])
            let result = await space.respond(decision, to: prompt, in: target)
            precondition(result == (mode == "question"))
            return
        }
        if mode == "queued" {
            do { try await client.send(target.key!, content: "Steer", enqueue: false); fatalError("steer allowed") }
            catch HubError.readOnly {}
        }
        space.edit("Hello", for: target)
        await space.submit(target)
        if mode == "deniedSend" {
            precondition(!space.ready && phone.deliveryWarning != nil && phone.safari == nil,
                         "sign-in must not cover an outstanding delivery warning")
            return
        }
        if mode == "terminalRetry" {
            precondition(space.blocked(target) && space.draft(target) == "Hello")
            space.resolveDelivery(target, accepted: false)
            await space.submit(target)
            precondition(space.failure(target) != nil && space.canSend(target) && space.draft(target) == "Hello",
                         "a refused preflight must leave the draft retryable")
            await space.submit(target)
        }
        if ["waitingRace", "legacy"].contains(mode) {
            precondition(space.draft(target) == "Hello" && !space.blocked(target))
            return
        }
        if mode == "uncertain" {
            precondition(space.blocked(target) && space.draft(target) == "Hello")
            await space.submit(target)
            space.resolveDelivery(target, accepted: true)
            precondition(!space.blocked(target) && space.draft(target).isEmpty && !space.canSend(target))
            return
        }
        precondition(space.draft(target).isEmpty && space.failure(target) == nil)
        guard mode == "interactive" else { return }
        space.edit("Where?", for: space.oracleTarget)
        await space.submit(space.oracleTarget)
        precondition(space.draft(space.oracleTarget).isEmpty)
        do {
            _ = try await client.create(computer: machine, cwd: "/workspace", provider: "copilot",
                                        runtime: .init(mode: "autopilot"), autopilotConfirmed: true)
            fatalError("unexpected autopilot")
        } catch HubError.readOnly {}
        space.returnToList()
        let launch = space.launchTarget(machine)!
        space.editLaunch("Review before sending", for: launch)
        let created = await space.create(machine, cwd: "/workspace", provider: "copilot", in: space.epoch)
        precondition(created && space.selection?.key?.session == "new")
        precondition(space.draft(space.selection!) == "Review before sending")
    }

    static func previewTiming() {
        // Recorded cold start: shell accepted at 9.539 s, provisional load at 10.519 s.
        let start = ContinuousClock.now
        var preview = PreviewDeadline(start: start)
        let originalDeadline = preview.expiry
        precondition(preview.acceptShell(at: start + .milliseconds(9_539)))
        precondition(!preview.expired(at: originalDeadline), "startup timer cancelled an admitted shell")
        precondition(!preview.expired(at: start + .milliseconds(10_519)))
        precondition(!preview.expired(at: start + .seconds(12)))
        precondition(!preview.acceptShell(at: start + .seconds(12)), "extra navigation renewed the watchdog")
        precondition(preview.expired(at: start + .milliseconds(19_539)), "stalled rendering was not bounded")
        var stalled = PreviewDeadline(start: start)
        precondition(stalled.expired(at: originalDeadline))
        precondition(!stalled.acceptShell(at: originalDeadline), "late callback revived expired startup")
    }

    static func documents() async {
        let article = """
        # Paths

        | Route | Time |
        | :--- | ---: |
        | East \\| West | 15 |

        [Guide](guide.md) and ![Summit photo](summit.png)

        ```mermaid
        flowchart LR
            A --> B
        ```

        ```swift
        let trail = 1
        ```
        """
        let parsed = await ReadingDocument.parse(article, from: "handbook/route.md")
        let table = parsed.blocks.first { !$0.table.isEmpty }!
        precondition(table.tableHasHeader && table.tableAlignments == [.left, .right])
        precondition(String(table.table[1][0].characters) == "East | West" && table.table[1].count == 2)
        precondition(parsed.blocks.contains { $0.pictures.first?.label == "Summit photo" })
        precondition(parsed.blocks.contains { $0.preview == .mermaid })
        precondition(parsed.blocks.contains { $0.language == "swift" && String($0.text.characters) == "let trail = 1\n" })
        let partial = await ReadingDocument.parse("```mermaid\nflowchart LR\nA --> B")
        precondition(partial.blocks.first?.preview == nil)
        precondition(!LocalDocument.mermaid.permits("%%{init: {}}%%\ngraph LR\nA-->B"))
        precondition(!LocalDocument.mermaid.permits("---\nconfig: {}\n---\nflowchart LR\nA-->B"))
        let chat = await ReadingDocument.parse("[Site](https://example.org) [Blocked](file:///tmp/x)", mode: .conversation)
        precondition(chat.refusedLinks && chat.blocks.first?.text.runs.contains { $0.link?.host == "example.org" } == true)
    }

    @MainActor static func profilesAndDemo() async throws {
        let suite = "local.phone-checks." + UUID().uuidString
        let store = UserDefaults(suiteName: suite)!
        defer { store.removePersistentDomain(forName: suite) }
        let phone = PhoneModel(store: store)
        var space = phone.space
        precondition(!space.isSample && space.address == nil && space.data.sessions.isEmpty)
        let work = phone.profiles.active.id
        let personal = phone.profiles.items.first { $0.name == "Personal" }!.id
        let key = Key(computer: "forge", session: "one")
        var alerts = AttentionTracker()
        precondition(!alerts.observe([key], epoch: work))
        precondition(!alerts.observe([], epoch: work))
        precondition(alerts.observe([key], epoch: work))
        precondition(!alerts.observe([key], epoch: work))
        precondition(!alerts.observe([key], epoch: personal))
        precondition(!alerts.observe([key], epoch: personal))
        for invalid in ["http://localhost:4317", "http://10.0.0.1:80", "https://name@example.org",
                        "https://example.org/api", "https://example.org?code=no", "https://example.org/#x"] {
            for web in [false, true] {
                phone.connect(invalid, inSafari: web)
                precondition(phone.issue != nil && phone.profiles.active.address == nil && space.address == nil)
                precondition(phone.safari == nil)
            }
        }
        // The SwiftUI scene drives refresh, so no external address is ever contacted here.
        phone.connect(" https://WORK.example:443/ ")
        precondition(space.origin?.url.absoluteString == "https://work.example")
        precondition(phone.safari == nil)
        phone.connect("https://work.example", inSafari: true)
        precondition(phone.safari?.url == space.origin?.url && space.origin != nil)
        phone.safari = nil
        let workSpace = space
        phone.pick(personal)
        space = phone.space
        precondition(space !== workSpace && space.address == nil && phone.profiles.active.address == nil)
        phone.connect("https://personal.example/", inSafari: true)
        precondition(phone.safari?.url.absoluteString == "https://personal.example" && space.origin == nil)
        phone.safari = nil
        let saved = PhoneModel(store: store)
        precondition(saved.safari == nil && saved.space.origin == nil)
        saved.reconnect()
        precondition(saved.safari?.url.host == "personal.example" && saved.space.origin == nil)
        phone.connect("https://studio-443.usw2.devtunnels.ms")
        precondition(space.address == nil && phone.safari == nil && phone.tunnelEntry != nil)
        let originalPage = phone.safari?.id
        phone.connect("https://studio-443.usw2.devtunnels.ms", inSafari: true)
        precondition(phone.safari?.id != originalPage && phone.safari?.url == phone.browserURL)
        phone.safari = nil
        phone.connect("https://name@different.example", inSafari: true)
        precondition(phone.safari == nil && phone.browserURL?.host == "studio-443.usw2.devtunnels.ms")
        space.useSample(phone: true)
        space.returnToList()
        precondition(space.isSample && phone.browserURL == nil && space.selection == nil)
        precondition(phone.groups(.all, "").map(\.computer.name) == ["Forge", "Atlas"])
        precondition(phone.groups(.working, "field-notes").flatMap(\.rows).count == 2)
        precondition(phone.groups(.unread, "canopy").flatMap(\.rows).count == 2)
        precondition(phone.today(.needs).map(\.title) == ["Choose a map tile source"])
        let row = phone.today(.needs)[0]
        guard let machine = phone.launchChoices.first, let launch = space.launchTarget(machine) else {
            fatalError("demo creation should have a launch target")
        }
        space.editLaunch("Draft, not a send", for: launch)
        let created = await space.create(machine, cwd: "/sample", provider: "copilot", in: space.epoch)
        precondition(created && space.detail?.messages.isEmpty == true && space.detail?.runtime?.allowAllPermissions == false)
        precondition(space.draft(space.selection!) == "Draft, not a send")
        space.edit("", for: space.selection!)
        space.returnToList()
        phone.show(row.key)
        guard let target = space.selection, let scope = ReadingScope(space, target, knowledge: true)
        else { fatalError("no demo Knowledge scope") }
        precondition(phone.path == [target])
        precondition(space.detail?.key == row.key && space.detail?.messages.isEmpty == false)
        let file = await scope.read(space, path: "handbook/departure.md")
        precondition(file?.content?.contains("Departure checklist") == true)
        let answer = await space.respond(.freeform("Offline"), to: space.detail!.pendingUserInput!, in: target)
        precondition(answer && space.detail?.needsYou == false)
        space.edit("Demo only", for: target)
        await space.submit(target)
        precondition(space.detail?.messages.last?.content == "Demo only" && phone.browserURL == nil)
        space.edit("Keep this draft", for: target)
        let visit = phone.visit
        phone.current.filter = .needs
        phone.current.search = "map"
        phone.current.attentionBanner = true
        phone.pick(work)
        precondition(phone.space === workSpace && phone.profiles.active.id == work && !phone.confirmingChange)
        precondition(phone.current.filter == .all && phone.current.search.isEmpty && !phone.current.attentionBanner)
        phone.pick(personal)
        precondition(phone.space === space && phone.path == [target] && space.draft(target) == "Keep this draft")
        precondition(phone.current.filter == .needs && phone.current.search == "map" && phone.current.attentionBanner)
        space.readerVisible = true
        space.chatCovered = true
        phone.pop(target, visit: visit)
        phone.endReading(target, visit: visit)
        precondition(space.readerVisible && space.chatCovered && space.selection == target)
        phone.endReading(target, visit: phone.visit)
        precondition(!space.readerVisible && !space.chatCovered)
        space.edit("", for: target)
        phone.path = []
        precondition(space.detail == nil && space.selection == nil && !scope.current(space))
        phone.show(row.key)
        phone.pick(work)
        precondition(phone.path.isEmpty && !phone.space.isSample && phone.space.detail == nil && !scope.current(phone.space))
        precondition(phone.browserURL?.host == "work.example" && phone.space.origin?.url.host == "work.example")
        let restored = PhoneModel(store: store)
        precondition(restored.space.address == nil && restored.browserURL?.host == "work.example")
        restored.reconnect()
        precondition(restored.space.origin?.url.host == "work.example")
        restored.pick(personal)
        restored.reconnect()
        precondition(restored.space.origin == nil && !restored.space.ready)
        precondition(restored.safari == nil && restored.tunnelEntry != nil)
        let savedTunnel = restored.profiles.active.origin!
        let interrupted = PhoneModel(store: store, removePairing: { profile, address in
            precondition(profile == personal && address == savedTunnel.url)
            throw HubError.stale
        })
        interrupted.forget()
        precondition(interrupted.issue != nil && PhoneModel(store: store).profiles.active.origin == savedTunnel)
        let replacement = "https://second-443.usw2.devtunnels.ms"
        interrupted.saveTunnel(replacement)
        precondition(interrupted.issue != nil && PhoneModel(store: store).profiles.active.origin == savedTunnel,
                     "replacing a tunnel orphaned its pairing on cleanup failure")
        var removed = [URL]()
        let switching = PhoneModel(store: store, removePairing: { profile, address in
            precondition(profile == personal)
            removed.append(address)
        })
        switching.pick(work)
        switching.pick(personal)
        switching.saveTunnel(savedTunnel.url.absoluteString)
        precondition(removed.isEmpty)
        switching.saveTunnel(replacement)
        precondition(removed == [savedTunnel.url] && switching.browserURL?.absoluteString == replacement)
        let tunnelSpace = switching.space
        tunnelSpace.edit("Keep on the tunnel", for: tunnelSpace.oracleTarget)
        switching.connect("https://ordinary.example")
        precondition(!switching.confirmingChange, "Creating a separate profile warned about discarding the tunnel draft")
        guard removed == [savedTunnel.url], switching.profiles.active.id != personal,
              switching.profiles.items.first(where: { $0.id == personal })?.address?.absoluteString == replacement,
              switching.space.origin?.url.host == "ordinary.example" else {
            print("FAIL adding a direct hub removed the existing tunnel pairing")
            exit(1)
        }
        switching.pick(personal)
        precondition(switching.space === tunnelSpace && tunnelSpace.draft(tunnelSpace.oracleTarget) == "Keep on the tunnel")
        switching.forget()
        precondition(switching.confirmingChange && removed == [savedTunnel.url], "Forget bypassed draft confirmation")
        switching.cancelChange()
        restored.forget()
        precondition(restored.browserURL == nil && restored.safari == nil)
        store.set(Data([0]), forKey: "profiles")
        let damaged = PhoneModel(store: store)
        damaged.connect("https://should-not-save.example")
        precondition(damaged.storageError != nil && store.data(forKey: "profiles") == Data([0]))

        let large = String(repeating: "é", count: 65_535) + "📚END\r\n" + String(repeating: "test\n", count: 100_000)
        let chunks = await FileExcerpt.chunks(large)
        precondition(chunks.count > 2 && chunks.joined().utf8.elementsEqual(large.utf8))
    }
}
