import AgenticKit
import Foundation

@MainActor
func chatChecks() throws {
    let decoder = JSONDecoder()
    var session = try decoder.decode(Session.self, from: Data("""
        {"id":"abcdefgh1234","title":"Review","computerId":"studio","computerName":"Studio",
         "cwd":"/home/dev/field-notes","status":"idle","updatedAt":"","messages":[],
         "provider":"copilot","executionMode":"tmux","runtime":{"mode":"plan","allowAllPermissions":true}}
        """.utf8))
    let background = try decoder.decode(Background.self, from: Data("""
        {"supported":true,"runningCount":1,"tasks":[]}
        """.utf8))
    func line(_ preferences: [String: Bool]? = nil) -> ChatStatusline {
        ChatStatusline(session: session, preferences: preferences, supportsTasks: false, background: background)
    }

    let defaults = line()
    try check(defaults.permissions == "allow all" && defaults.mode == "plan" && defaults.sessionID == nil,
              "Default status line shows known runtime flags but not a session identifier")
    try check(defaults.path == "~/field-notes" && defaults.queue == "0 queued" && defaults.tasks == "1 task",
              "Session details use home-relative paths and a supported task snapshot")
    try check(line(["enabled": false, "permissions": true, "sessionId": true]).isEmpty,
              "Turning off the line suppresses even explicitly selected fields")
    let partial = line(["permissions": false, "backgroundTasks": false, "sessionId": true])
    try check(partial.permissions == nil && partial.tasks == nil && partial.sessionID == "abcdefgh" && partial.mode == "plan",
              "Partial preferences override individual fields without discarding defaults")
    session.runtime?.allowAllPermissions = false
    try check(line().permissions == "ask" && line(["permissions": false]).permissions == nil,
              "Ask is an explicit runtime state, not an always-visible fallback")
    session.runtime = nil
    let unknown = ChatStatusline(session: session, preferences: nil, supportsTasks: false, background: nil)
    try check(unknown.permissions == nil && unknown.mode == nil && unknown.tasks == nil,
              "Unsupported or absent runtime data must not invent permissions, mode or tasks")
    let loading = ChatStatusline(session: session, preferences: nil, supportsTasks: true, background: nil)
    try check(loading.tasks != nil && loading.tasks != "0 tasks",
              "Background work stays reachable before the inspector has a count")
    let active = try decoder.decode(Background.self, from: Data("""
        {"supported":true,"runningCount":1,"tasks":[
        {"id":"one","type":"agent","status":"running","description":"First","executionMode":"background"},
        {"id":"two","type":"agent","status":"running","description":"Second","executionMode":"sync"}]}
        """.utf8))
    try check(ChatStatusline(session: session, preferences: nil, supportsTasks: true, background: active).tasks ==
              "2 tasks · 2 subagents", "foreground agent missing or double-counted")
}
