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
            try await Task.sleep(for: .milliseconds(700))
            precondition(space.data.sessions.isEmpty && !space.ready && page.view.isHidden)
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
}
