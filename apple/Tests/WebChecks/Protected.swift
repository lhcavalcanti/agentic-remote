import AgenticKit
import HubWeb
import WebKit

extension WebChecks {
    static func protected(_ origin: Origin, mode: String) async throws {
        precondition(origin.url.scheme == "http" && origin.url.host == "127.0.0.1")
        let model = ProfileSession(defaults: nil)
        let space = model.space
        var profile = model.active
        profile.mode = .signedIn
        profile.origin = origin
        try model.apply(.save(profile, connect: true), from: model.ticket)
        guard let page = model.web else { throw URLError(.badURL) }
        let ticket = model.ticket
        try await wait { page.view.title == "Fixture gate" && !page.loading }
        precondition(!page.canContinue && !space.ready && space.address == nil)
        do {
            try model.finishSignIn(page, from: ticket)
            preconditionFailure("HTML interstitial was accepted")
        } catch ProfileError.stale {}
        if mode == "cancel" {
            try model.apply(.disconnect, from: ticket) { _ in true }
            precondition(page.view.isHidden && model.web == nil && space.address == nil)
            return
        }
        // Only the local fixture owns this form. No real gateway is driven by the test.
        _ = try await page.view.evaluateJavaScript("document.querySelector('form').requestSubmit()")
        if mode == "parkLogin" || mode == "parkVerified" {
            let signals = URLSession(configuration: .ephemeral)
            defer { signals.invalidateAndCancel() }
            func signal(_ path: String) async throws {
                let (_, response) = try await signals.data(from: origin.url.appending(path: path))
                precondition((response as? HTTPURLResponse)?.statusCode == 200)
            }
            if mode == "parkLogin" { try await signal("wait-login") }
            else { try await wait { page.canContinue } }
            try model.apply(.pick(model.items[1].id), from: ticket)
            precondition(model.web == nil && model.space.address == nil)
            try model.apply(.pick(profile.id), from: model.ticket)
            if mode == "parkLogin" { try await signal("release-login") }
            guard model.web == nil, page.view.isHidden, page.view.navigationDelegate == nil, !page.canContinue else {
                print("FAIL unfinished WebKit sign-in survived a profile round trip")
                exit(1)
            }
            do {
                try model.finishSignIn(page, from: model.ticket)
                preconditionFailure("accepted a retired private page with a fresh ticket")
            } catch ProfileError.stale {}
            try model.apply(.connect, from: model.ticket)
            try await wait { model.web?.view.title == "Fixture gate" }
            precondition(model.web !== page && !space.ready)
            try model.apply(.disconnect, from: model.ticket) { _ in true }
            return
        }
        if mode == "wrongRole" {
            try await wait { page.error != nil }
            precondition(!page.canContinue && space.address == nil)
            page.close()
            return
        }
        try await wait { page.canContinue }
        precondition(!page.view.configuration.websiteDataStore.isPersistent && space.address == nil)
        try model.finishSignIn(page, from: ticket)
        precondition(model.web == nil && space.origin == origin)
        if mode == "stale" {
            try await wait { space.refreshing }
            try await Task.sleep(for: .milliseconds(80))
            try model.apply(.pick(model.items[1].id), from: model.ticket) { _ in true }
            try await wait { !space.refreshing }
            precondition(space.ready && space.detail != nil && space.knowledge != nil && space.background != nil)
            precondition(model.space.data.sessions.isEmpty && !model.space.ready && space.signedIn)
            try model.apply(.pick(profile.id), from: model.ticket)
            precondition(model.space === space && space.signedIn && space.ready)
            return
        }
        try await wait { !space.refreshing && (space.ready || space.error != nil) }
        if ["redirect", "forbidden", "expiredHTML"].contains(mode) {
            precondition(!space.ready && space.origin == nil && page.view.isHidden)
            return
        }
        if ["html502", "badShape"].contains(mode) {
            precondition(!space.ready && space.origin == origin && space.error != nil)
            return
        }
        guard let target = space.selection, let computer = space.data.computers.first else {
            throw URLError(.cannotParseResponse)
        }
        precondition(space.ready && space.data.sessions.count == 2 && space.detail?.id == "s-1")
        precondition(space.oracle?.available == true && space.background?.runningCount == 1 && space.knowledge != nil)
        if mode == "profiles" {
            try await connectedProfiles(model, target: target, direct: Origin(CommandLine.arguments[3]))
            return
        }
        if mode == "repairedOpen" {
            await space.open(Key(computer: "forge", session: "s-2"))
            precondition(space.ready && space.signedIn && space.detail?.id == "s-2" && space.actionError != nil)
            return
        }
        if mode == "resourceDenied" {
            space.edit("Keep signed draft", for: target)
            let file = await space.file(target, path: "outside.md", knowledge: false)
            precondition(file == nil && space.ready && space.signedIn && space.draft(target) == "Keep signed draft")
            await space.refresh()
            precondition(space.ready && space.detail?.id == "s-1")
            return
        }
        if mode == "navigate" {
            page.view.load(URLRequest(url: origin.url.appending(path: "unexpected")))
            try await wait { space.origin == nil }
            precondition(!space.ready && page.view.isHidden)
            return
        }
        if mode == "expire" {
            await space.refresh()
            precondition(!space.ready && space.origin == nil && space.data.sessions.isEmpty && page.view.isHidden)
            return
        }
        if mode == "deadline" {
            space.edit("Keep this draft", for: target)
            // Simulate a hidden document whose timers are suspended, in the disposable local fixture only.
            _ = try await page.view.callAsyncJavaScript("globalThis.setTimeout = () => 0",
                arguments: [:], in: nil, contentWorld: .world(name: "AgenticRemote.Native"))
            await space.refresh()
            precondition(!space.ready && space.origin == origin && space.draft(target) == "Keep this draft",
                         "a stalled WebKit promise cleared the draft and sign-in")
            return
        }
        space.edit("Hello", for: target)
        await space.submit(target)
        if mode == "uncertain" {
            precondition(space.blocked(target) && space.draft(target) == "Hello")
            await space.submit(target)
            return
        }
        if mode == "postRedirect" {
            precondition(space.origin == nil && !space.ready && space.error?.contains("delivery") == true)
            await space.submit(target)
            return
        }
        precondition(space.draft(target).isEmpty && !space.blocked(target))
        space.edit("Where?", for: space.oracleTarget)
        await space.submit(space.oracleTarget)
        precondition(space.draft(space.oracleTarget).isEmpty)
        let created = await space.create(computer, cwd: "/workspace", provider: "copilot", in: space.epoch)
        precondition(created && space.selection?.key?.session == "new")
        try model.apply(.disconnect, from: model.ticket) { _ in true }
        precondition(page.view.isHidden && space.origin == nil && !space.ready)
        try model.apply(.connect, from: model.ticket)
        try await wait { model.web?.view.title == "Fixture gate" }
        do {
            try model.finishSignIn(page, from: ticket)
            preconditionFailure("stale sign-in transferred")
        } catch ProfileError.stale {}
        precondition(!space.ready && model.web !== page)
    }

    private static func connectedProfiles(_ model: ProfileSession, target: Target, direct: Origin) async throws {
        precondition(direct.url.host == "127.0.0.1")
        let signed = model.space
        let first = model.active.id
        let second = model.items[1].id
        let ticket = model.ticket
        signed.edit("Signed draft", for: target)
        precondition(signed.openSide(target))
        signed.editSide("Signed question", for: target)
        try model.apply(.pick(second), from: ticket)
        let other = model.space
        var profile = model.active
        profile.origin = direct
        profile.mode = .native
        try model.apply(.save(profile, connect: true), from: model.ticket)
        try await wait { other.eventsLive && other.detail != nil && !other.refreshing }
        guard let matching = other.selection else { throw URLError(.cannotParseResponse) }
        guard let key = target.key else { throw URLError(.cannotParseResponse) }
        precondition(key == matching.key && target != matching && other.sideThread(matching).draft.isEmpty)
        other.edit("Direct draft", for: matching)
        for _ in 0..<6 {
            try model.apply(.pick(first), from: model.ticket)
            try model.apply(.pick(second), from: model.ticket)
        }
        // Only the signed workspace's own poll can discover the new title.
        try await wait(seconds: 16) { signed.data.session(key)?.title == "Signed update" }
        precondition(model.space === other && signed.signedIn && other.draft(matching) == "Direct draft")
        other.chatCovered = false
        other.readerVisible = true
        await other.open(key)
        precondition(other.actionError == nil && !other.data.unread.contains(key.orderID))
        try model.apply(.pick(first), from: model.ticket)
        precondition(model.ticket != ticket && model.space === signed && signed.selection == target &&
                     signed.draft(target) == "Signed draft" && signed.sideThread(target).draft == "Signed question")
        await signed.refresh() // Release the other hub's event while it is hidden.
        try await wait { other.detail?.messages.last?.content == "updated" }
        precondition(other.data.unread.contains("forge:s-1") && model.space === signed && signed.ready)
        try model.apply(.disconnect, from: model.ticket) { _ in true }
        precondition(!signed.signedIn && signed.address == nil && other.eventsLive)
        try model.apply(.pick(second), from: model.ticket)
        precondition(model.space === other && other.selection == matching && other.draft(matching) == "Direct draft")
        other.chatCovered = false
        other.readerVisible = true
        await other.refresh(automatic: true)
        precondition(other.data.unread.contains(key.orderID))
        try model.apply(.disconnect, from: model.ticket) { _ in true }
        try model.apply(.pick(first), from: model.ticket)
        precondition(!model.space.ready && model.web == nil && !other.eventsLive)
    }
}
