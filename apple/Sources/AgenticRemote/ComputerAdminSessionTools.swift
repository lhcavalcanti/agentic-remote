import SwiftUI
import AgenticKit

struct ComputerAdminSessionTools: View {
    let space: Workspace
    let target: Target

    var body: some View {
        if let owner = space.resourceOwner(target) {
            ResourceButtons(space: space, owner: owner).id(owner)
        } else {
            Text("Skills and MCP inspection unavailable for this session.").font(.caption).foregroundStyle(.secondary)
        }
    }
}

private struct ResourceButtons: View {
    let space: Workspace
    let owner: AdminResourceOwner
    @LocalState private var presented = false
    @LocalState private var kind = AdminResources.Kind.skills

    var body: some View {
        HStack {
            Button("Skills") { kind = .skills; presented = true }
            Button("MCP servers") { kind = .mcp; presented = true }
        }
        .controlSize(.small)
        .disabled(!space.canAdminister)
        .sheet(isPresented: $presented) {
            ComputerAdminResourceList(space: space, owner: owner, kind: kind)
                .modifier(AdminLayoutSheet(idealWidth: 600, idealHeight: 480))
        }
    }
}

struct ComputerAdminResourceList: View {
    let space: Workspace
    let owner: AdminResourceOwner
    let kind: AdminResources.Kind
    @Environment(\.dismiss) private var dismiss
    @LocalState private var query = ""
    @LocalState private var catalog: AdminResources?
    @LocalState private var request = UUID()
    @LocalState private var loading = true

    init(space: Workspace, owner: AdminResourceOwner, kind: AdminResources.Kind, filter: String = "") {
        self.space = space
        self.owner = owner
        self.kind = kind
        _query = LocalState(initialValue: filter)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(kind == .skills ? "Skills" : "MCP servers").font(.title2.bold())
                    .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
                Button("Refresh") { request = UUID() }.fixedSize().disabled(!space.canAdminister || loading)
                Button("Done") { dismiss() }.keyboardShortcut(.cancelAction).fixedSize()
            }.controlSize(.small)
            Text("\(owner.provider.capitalized) · Read-only. No tools run or settings change.")
                .font(.callout)
            if loading { ProgressView().frame(maxWidth: .infinity, maxHeight: .infinity) }
            else if let catalog {
                if catalog.scope == "unavailable" {
                    Text("The provider has no metadata for this session.")
                } else {
                    TextField("Filter by name", text: $query)
                    let matches = catalog.items.filter { query.isEmpty || $0.name.localizedCaseInsensitiveContains(query) }
                    List {
                        Text("\(scope(catalog.scope)) · \(catalog.capturedAt)").font(.callout).foregroundStyle(.secondary)
                        if catalog.items.count < catalog.total {
                            Text("Showing \(catalog.items.count) of \(catalog.total) entries.").font(.caption)
                        }
                        if matches.isEmpty { Text(catalog.items.isEmpty ? "No entries reported." : "No matches.") }
                        ForEach(Array(matches.enumerated()), id: \.offset) { _, item in
                            VStack(alignment: .leading) {
                                Text(verbatim: item.name).fontWeight(.medium)
                                Text(verbatim: summary(item)).foregroundStyle(.secondary)
                            }.fixedSize(horizontal: false, vertical: true)
                        }
                    }
                }
            } else { Text(space.actionError ?? "Couldn’t read these resources. Refresh to try again.") }
        }
        .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity, alignment: .topLeading)
        .task(id: request) {
            loading = true
            let result = await space.sessionResources(owner, kind)
            guard !Task.isCancelled else { return }
            catalog = result
            loading = false
        }
    }

    private func scope(_ value: String) -> String {
        switch value {
        case "session": "Session metadata"
        case "workspace": "Workspace defaults, not live session state"
        default: "Last known"
        }
    }

    private func summary(_ item: AdminResources.Item) -> String {
        let values: [String?] = [item.status, item.transport, item.source, item.commandName,
                                 item.toolCount.map { "\($0) tools" }, item.enabled.map { $0 ? "Enabled" : "Disabled" },
                                 item.userInvocable.map { $0 ? "User invocable" : "Not user invocable" }]
        return values.compactMap { $0 }.joined(separator: " · ")
    }
}
