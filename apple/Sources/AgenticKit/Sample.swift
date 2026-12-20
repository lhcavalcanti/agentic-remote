import Foundation

#if DEBUG && targetEnvironment(simulator)
@MainActor final class SampleSpeech: LocalSpeechSource {
    let level: Float = 0.6
    let needsPermission = false
    func languages() async -> [Locale] { [Locale(identifier: "en-US")] }
    func status(_ locale: Locale) async -> LocalSpeechModel { .installed }
    func install(_ locale: Locale) async throws { throw HubError.invalidInput }
    func authorize() async -> Bool { true }
    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws {
        report(.text("the route", final: true))
        report(.text(" tomorrow", final: false))
    }
    func finish() async throws {}
    func cancel() {}
}
#endif

#if !os(iOS) || (DEBUG && targetEnvironment(simulator))
enum Sample {
    static func message(_ role: String, _ text: String, minutes: Int = 0) -> Message {
        Message(id: UUID().uuidString, role: role, content: text,
                createdAt: Date.now.addingTimeInterval(-Double(minutes * 60)).ISO8601Format())
    }

    static func workspace(phone: Bool = false) -> Snapshot {
        let providers = [Computer.Provider(id: "copilot", available: true), .init(id: "claude", available: true)]
        let forge = Computer(id: "sample-forge", name: "Forge", isLocal: false, online: true,
                             lifecycleGeneration: "sample", providers: providers)
        let atlas = Computer(id: "sample-atlas", name: "Atlas", isLocal: true, online: true,
                             lifecycleGeneration: "sample", providers: providers)
        func row(_ computer: Computer, _ title: String, _ repo: String, _ status: String,
                 _ minutes: Int, _ provider: String, _ messages: [Message], question: String? = nil) -> Session {
            Session(id: UUID().uuidString, title: title, cwd: "/Users/sample/src/\(repo)", computerId: computer.id,
                    computerName: computer.name, status: status,
                    updatedAt: Date.now.addingTimeInterval(-Double(minutes * 60)).ISO8601Format(),
                    messages: messages, provider: provider, executionMode: "sdk",
                    runtime: .init(model: "sample-model", mode: "interactive", allowAllPermissions: !phone && minutes == 2),
                    pendingUserInput: question.map {
                        .init(question: $0, requestId: "sample-route", choices: ["Offline", "Live"], allowFreeform: true)
                    })
        }
        var sessions = [
            row(forge, "Plan the field guide", "field-notes", "idle", 2, "copilot", [
                message("user", "Help me plan the next field trip. Keep the guide open so we can review the checklist together.", minutes: 6),
                message("assistant", "I’d start with the route, then check the offline plan.\n\n1. Pick a trail and identify the last water stop.\n2. Save a map on each device.\n3. Confirm who’s carrying the first aid kit.\n\nWhich section should we refine first?", minutes: 2)
            ]),
            row(forge, "Choose a map tile source", "trailhead", "waiting", 8, "claude", [
                message("assistant", "Local tiles work without a connection. Live tiles have fresher trail closures.", minutes: 8)
            ], question: "Should the field guide prefer offline maps?"),
            row(forge, "Build the search index", "field-notes", "running", 14, "copilot", [
                message("user", "Index the trail notes by region.", minutes: 16),
                message("assistant", "I split the guide into regions and started a consistency check.", minutes: 14)
            ]),
            row(atlas, "Tighten contrast in dark mode", "canopy", "idle", 21, "claude", [
                message("assistant", "The new route labels keep their contrast on both map styles.", minutes: 21)
            ]),
            row(atlas, "Prepare the offline guide", "field-notes", "running", 35, "copilot", [
                message("assistant", "The image catalog is ready for the offline build.", minutes: 35)
            ]),
            row(atlas, "Polish the route cards", "canopy", "idle", 52, "copilot", [
                message("assistant", "Cards now show the walking time and elevation side by side.", minutes: 52)
            ])
        ]
        if phone {
            if let index = sessions.firstIndex(where: { $0.status == "running" }) {
                sessions[index].queuedCount = 1
                sessions[index].queuedPrompts = [.init(id: "sample-followup", content: "Check offline search on the ridge trail.")]
            }
            sessions.insert(row(forge, "Preview the trail app", "trailhead", "idle", 3, "copilot", [
                message("user", "Show the offline path and compare route times.", minutes: 5),
                message("assistant", flow + "\n\n" + routes, minutes: 3)
            ]), at: 1)
        }
        var result = Snapshot(computers: [forge, atlas], sessions: sessions,
                              unread: Set(sessions.filter { $0.computerId == atlas.id && $0.status == "idle" }.map(\.key.orderID)),
                              authority: [forge.id, atlas.id])
        result.categories = [.init(id: "sample-reviews", name: "Reviews", collapsed: false,
                                   sessions: [sessions[1].key.orderID, sessions[0].key.orderID, sessions[2].key.orderID])]
        return result
    }

    static var oracle: Oracle {
        Oracle(available: true, status: "idle", messages: [
            message("user", "What needs my attention?", minutes: 5),
            message("assistant", "Forge is waiting on a map decision. The field guide can use offline tiles or fetch live updates.", minutes: 4),
            message("assistant", "The upload retry fix is ready to review. Two other sessions are still working.", minutes: 3)
        ])
    }

    private static let guide = """
    # A field guide for the crew

    Keep the route, the equipment list, and the plan for getting home together.

    ## Before you leave

    | Check | What to bring |
    | --- | --- |
    | Navigation | A map saved for offline use |
    | Weather | Layers and a rain shell |
    | Water | A bottle and a filter |

    ## Final review

    - [x] Choose a trailhead.
    - [x] Send the route to the crew.
    - [ ] Check the expected return time.

    Continue to the [departure checklist](departure.md#supplies).

    ## Trail conditions

    > Turn back if the crossing is unsafe. Use the route marked on your saved map.

    ```swift
    let route = Trail(name: "Summit loop")
    let stops = route.waterSources
    ```

    ## Back at camp

    1. Check in with the crew.
    2. Update the shared field notes.
    3. Record the trail conditions.

    [Back to the top](#a-field-guide-for-the-crew)
    """

    private static let flow = """
    ## Save an offline route

    ```mermaid
    flowchart TD
      A[Choose trail] --> B{Saved map?}
      B -->|Yes| C[Start walk]
      B -->|No| D[Download map]
      D --> C
    ```
    """
    private static let routes = """
    ### Trail times

    | Trail | Time | Surface | Meeting point |
    | :--- | ---: | :---: | :--- |
    | Summit \\| Ridge | 45 min | Gravel | North visitor centre. Follow the blue signs past the ticket office and meet under the oak tree. |
    | Lake loop | 30 min | Forest | Stone bridge parking area |

    Use `offline` for the first leg.

    ```swift
    let route = Route(name: "Summit loop", offline: true)
    ```
    """
    private static let sequence = """
    # Route sync

    ```mermaid
    sequenceDiagram
      participant P as Phone
      participant H as Hub
      participant M as Map
      P->>H: Request route
      H->>M: Read saved tiles
      M-->>H: Ready
      H-->>P: Route and guide
    ```
    """
    private static let html = """
    <!doctype html><html><head><style>
    body{background:#122c2a;color:#eef6e5;font-family:system-ui;padding:20px}
    small{color:#b8f36b;font-weight:700;letter-spacing:2px}
    h1{font-size:29px;margin:16px 0 4px}p{color:#bbd9cd}
    button{border:0;border-radius:22px;padding:12px 18px;background:#b8f36b;color:#142617;font-weight:700}
    </style></head><body><small>FIELD NOTES / 01</small><h1>Summit loop</h1>
    <p>3.2 km &middot; 45 min &middot; Ridge trail</p>
    <form><button>Save route</button></form><script>document.body.innerText='Not a preview'</script></body></html>
    """

    static var phoneOracle: Oracle {
        Oracle(available: true, status: "idle", messages: [
            message("user", "What needs my attention?", minutes: 5),
            message("assistant", "Forge needs a **map decision**. Offline maps will work without a signal. Two other sessions are still working.", minutes: 4)
        ])
    }

    private static func documents(_ knowledge: Bool, phone: Bool) -> [String: String] {
        var items = knowledge ? [
            "handbook/agent-workspace.md": guide,
            "handbook/departure.md": "# Departure checklist\n\n## Supplies\n\nPack a map, water and a light. [Review the route](agent-workspace.md#final-review).",
            "reference/observations/2026/seasonal-trail-conditions-and-equipment-inventory.md": guide,
            "reference/maps.md": "# Maps\n\n[Open the guide](../handbook/agent-workspace.md)."
        ] : ["README.md": guide, "Sources/Trail.swift": "struct Trail { let name: String }"]
        if phone {
            items["examples/flow.md"] = flow + "\n\n" + routes
            items["examples/sequence.md"] = sequence
            items["examples/broken.md"] = "```mermaid\nflowchart TD\nA --> [\n```"
            items["examples/app.html"] = html
            items["examples/streaming.md"] = "```mermaid\nflowchart LR\nA --> B"
        }
        return items
    }

    static func directory(_ path: String, knowledge: Bool, query: String, phone: Bool = false) -> Directory {
        let prefix = path == "." ? "" : path + "/"
        var names = Set<String>()
        let entries: [Directory.Item] = documents(knowledge, phone: phone).keys.sorted().compactMap { file in
            guard file.hasPrefix(prefix) else { return nil }
            let parts = file.dropFirst(prefix.count).split(separator: "/")
            let name = query.isEmpty ? String(parts[0]) : String(file.dropFirst(prefix.count))
            guard names.insert(name).inserted, query.isEmpty || name.localizedCaseInsensitiveContains(query) else { return nil }
            return Directory.Item(name: name, path: prefix + name, kind: parts.count > 1 && query.isEmpty ? "directory" : "markdown")
        }
        let parent = path.split(separator: "/").dropLast().joined(separator: "/")
        return Directory(path: path, parent: path == "." ? nil : parent.isEmpty ? "." : parent, entries: entries)
    }

    static func preview(_ path: String, knowledge: Bool, phone: Bool = false) -> Preview? {
        guard let source = documents(knowledge, phone: phone)[path] else { return nil }
        return Preview(name: (path as NSString).lastPathComponent, path: path,
                       kind: path.hasSuffix(".md") ? "markdown" : path.hasSuffix(".html") ? "html" : "text", content: source, base64: nil)
    }
}
#endif
