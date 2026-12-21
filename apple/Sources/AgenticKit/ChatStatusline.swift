package struct ChatStatusline {
    package private(set) var computer, provider, path, sessionID: String?
    package private(set) var status, queue, tasks, mode, permissions: String?
    package var hasContext: Bool { computer != nil || provider != nil || path != nil || sessionID != nil }
    package var hasState: Bool { status != nil || queue != nil || tasks != nil || mode != nil || permissions != nil }
    package var isEmpty: Bool { !hasContext && !hasState }

    package init(session: Session, preferences: [String: Bool]?, supportsTasks: Bool, background: Background?) {
        guard preferences?["enabled"] != false else { return }
        func enabled(_ key: String) -> Bool { preferences?[key] ?? (key != "sessionId") }

        if enabled("computer") { computer = session.computerName }
        if enabled("provider") {
            let agent = switch session.provider {
            case "copilot", nil: "GitHub Copilot"
            case "claude": "Claude Agent"
            default: "Agent"
            }
            let backend = switch session.executionMode {
            case "tmux": " · tmux"
            case "sdk": " · SDK"
            default: ""
            }
            provider = agent + backend
        }
        if enabled("path"), !session.cwd.isEmpty {
            path = session.cwd.hasPrefix("/home/")
                ? "~/" + session.cwd.split(separator: "/", omittingEmptySubsequences: false).dropFirst(3).joined(separator: "/")
                : session.cwd
        }
        if enabled("sessionId") { sessionID = String(session.id.prefix(8)) }
        if enabled("status") { status = session.status }
        if enabled("queue") { queue = "\(session.queueSize) queued" }
        if enabled("backgroundTasks") {
            if let background, background.supported {
                tasks = background.runningLabel
            } else if supportsTasks && session.provider != "claude" {
                // A hidden inspector may not have loaded a snapshot yet.
                tasks = "Tasks"
            }
        }
        if enabled("mode") { mode = session.runtime?.mode }
        if enabled("permissions"), let allow = session.runtime?.allowAllPermissions {
            permissions = allow ? "allow all" : "ask"
        }
    }
}
