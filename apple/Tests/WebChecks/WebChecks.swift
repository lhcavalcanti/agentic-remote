import AgenticKit
import AppKit
import HubWeb

@main @MainActor
struct WebChecks {
    static func main() async throws {
        _ = NSApplication.shared
        let origin = try Origin(CommandLine.arguments[1])
        if CommandLine.arguments.count >= 3 {
            try await protected(origin, mode: CommandLine.arguments[2])
            return
        }
        let native = Workspace()
        await native.connect(origin)
        precondition(native.origin == nil && native.handoffOrigin == origin && !native.ready)
        let key = Key(computer: "forge", session: "sample")
        for _ in 0..<2 {
            let web = WebWorkspace(origin: origin, key: key)
            precondition(!web.view.configuration.websiteDataStore.isPersistent)
            precondition(web.view.configuration.userContentController.userScripts.isEmpty)
            precondition(!web.view.allowsLinkPreview, "link previews bypass the in-app confirmation flow")
            web.start()
            try await wait { web.view.title == "Fixture workspace" }
            await native.connect(origin)
            precondition(native.origin == nil && native.handoffOrigin == origin)
            web.view.load(URLRequest(url: origin.url.appending(path: "outside")))
            try await wait { web.error != nil }
            precondition(web.pending == nil)
            web.close()
            precondition(web.view.isHidden && web.view.navigationDelegate == nil && web.view.uiDelegate == nil)
        }
        let secure = try Origin("https://hub.example.com")
        let profiles = ProfileSession(defaults: nil)
        let ids = profiles.items.map(\.id)
        for index in 0...1 {
            precondition(profiles.web == nil && profiles.active.id == ids[index])
            var profile = profiles.active
            profile.origin = origin
            profile.mode = .web
            try profiles.apply(.save(profile, connect: true), from: profiles.ticket)
            guard let web = profiles.web else { throw URLError(.cannotLoadFromNetwork) }
            try await wait { web.view.title == "Fixture workspace" }
            try profiles.apply(.connect, from: profiles.ticket) { _ in
                preconditionFailure("reopening a web profile would discard its sign-in")
            }
            precondition(web === profiles.web)
            if index == 0 {
                try profiles.apply(.pick(ids[1]), from: profiles.ticket)
                precondition(profiles.web == nil && web.view.navigationDelegate != nil)
                try profiles.apply(.pick(ids[0]), from: profiles.ticket)
                precondition(profiles.web === web && web.view.title == "Fixture workspace")
            }
            let stayed = try profiles.apply(.disconnect, from: profiles.ticket) { _ in false }
            precondition(!stayed && profiles.web === web && !web.view.isHidden)
            try profiles.apply(.disconnect, from: profiles.ticket) { _ in true }
            precondition(web.view.isHidden && profiles.web == nil && web.view.navigationDelegate == nil)
            if index == 0 { try profiles.apply(.pick(ids[1]), from: profiles.ticket) }
        }
        let policy = WebWorkspace(origin: secure, key: nil)
        let privateOrigin = try Origin("https://example-team-4317.usw2.devtunnels.ms/")
        precondition(policy.destination(privateOrigin.url) == .deny)
        precondition(policy.destination(URL(string: "https://global.rel.tunnels.api.visualstudio.com/")!) == .deny)
        for login in [true, false] {
            let embedded = WebWorkspace(origin: privateOrigin, key: nil, login: login)
            precondition(embedded.destination(privateOrigin.url) == .deny)
            embedded.close()
        }
        precondition(policy.destination(URL(string: "http://hub.example.com/signin")!) == .deny)
        precondition(policy.destination(URL(string: "https://hub.example.com:443/ok")!) == .allow)
        precondition(policy.destination(URL(string: "https://sign.example.com/login")!) == .confirm("https://sign.example.com"))
        precondition(policy.destination(URL(string: "https://u:p@hub.example.com/")!) == .deny)
        precondition(policy.destination(URL(string: "file:///example")!) == .deny)
        precondition(policy.destination(URL(string: "https://hub.example.com:444/")!) == .confirm("https://hub.example.com:444"))
        policy.close()
        native.disconnect()
        precondition(native.webURL == nil && native.handoffOrigin == nil)
    }

    static func wait(seconds: Int = 10, _ done: () -> Bool) async throws {
        for _ in 0..<(seconds * 20) {
            if done() { return }
            try await Task.sleep(for: .milliseconds(50))
        }
        throw URLError(.timedOut)
    }
}
