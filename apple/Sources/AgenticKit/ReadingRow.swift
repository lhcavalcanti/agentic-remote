import Foundation

package struct ReadingRow: Identifiable, Sendable {
    package let id: String
    package let parent: Message?
    package private(set) var calls: [Message]

    package var message: Message? {
        if let parent { return calls.isEmpty ? parent : nil }
        return calls.count == 1 ? calls.first : nil
    }

    package static func group(_ messages: [Message]) -> [ReadingRow] {
        var rows = [ReadingRow](), groups = [String: Int]()
        var run: Int?
        for message in messages {
            let activity = message.role == "activity"
            let header = activity && (message.activityKind == "skill" || message.activityKind == "agent")
            if header {
                run = nil
                groups[message.id] = rows.count
                rows.append(ReadingRow(id: message.id, parent: message, calls: []))
            } else if activity, let group = message.activityGroupId, let index = groups[group] {
                rows[index].calls.append(message)
            } else if activity, message.activityGroupId == nil, let run {
                rows[run].calls.append(message)
            } else {
                run = activity && message.activityGroupId == nil ? rows.count : nil
                rows.append(ReadingRow(id: message.id, parent: nil, calls: [message]))
            }
        }
        return rows
    }

    package var failed: Int { calls.count { $0.activityStatus == "failed" } }
    package var running: Message? { calls.last { $0.activityStatus == "running" || $0.activityStatus == "pending" } }

    package var duration: Double? {
        var first: Date?, last: Date?
        for call in calls {
            guard let ms = call.activityDurationMs, ms >= 0, ms.isFinite,
                  let start = (try? Date(call.createdAt, strategy: .iso8601.time(includingFractionalSeconds: true))) ??
                    (try? Date(call.createdAt, strategy: .iso8601)) else { return nil }
            let end = start.addingTimeInterval(ms / 1000)
            first = min(first ?? start, start)
            last = max(last ?? end, end)
        }
        guard let first, let last else { return nil }
        return last.timeIntervalSince(first)
    }

    package var summary: String {
        var kinds = [String](), counts = [String: Int]()
        for call in calls {
            let name = call.content.prefix { $0 != "·" && !$0.isNewline }.trimmingCharacters(in: .whitespaces).lowercased()
            let kind = switch name {
            case "bash", "shell", "powershell", "run", "terminal": "command"
            case "read", "read file", "view": "read"
            case "edit", "apply patch", "create", "write", "write file": "edit"
            case "rg", "glob", "grep", "search": "search"
            default: "call"
            }
            if counts[kind] == nil { kinds.append(kind) }
            counts[kind, default: 0] += 1
        }
        var parts = [String]()
        var remaining = calls.count
        for kind in kinds.prefix(3) {
            let n = counts[kind, default: 0]
            let plural = n == 1 ? "" : "s"
            let label = switch kind {
            case "command": "Ran \(n) command\(plural)"
            case "read": "Read \(n) file\(plural)"
            case "edit": "Edited \(n) file\(plural)"
            case "search": "\(n) search\(n == 1 ? "" : "es")"
            default: "\(n) tool call\(plural)"
            }
            parts.append(label)
            remaining -= n
        }
        if remaining > 0 { parts.append("\(remaining) more") }
        if failed > 0 { parts.append("\(failed) failed") }
        return parts.joined(separator: " · ")
    }
}
