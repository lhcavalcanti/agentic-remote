import SwiftUI
import AgenticKit

struct OracleControls: View {
    let space: Workspace
    @Environment(\.dismiss) private var dismiss
    @LocalState private var edits = [String: String]()
    @LocalState private var confirmation: Message?

    var body: some View {
        let items = space.oracle?.messages ?? []
        VStack {
            HStack {
                Text("Oracle · Hub-wide").font(.title2.bold())
                Spacer()
                Button("Done") { dismiss() }.keyboardShortcut(.cancelAction)
            }
            if let error = space.actionError { FluidNotice(text: error) }
            List {
                Section("Waiting for your decision") {
                    let questions = items.filter { $0.confirmation?.state == "pending" && $0.confirmation?.kind == "close-session" }
                    if questions.isEmpty { Text("No pending requests.") }
                    ForEach(questions) { item in
                        if let choice = item.confirmation {
                            VStack(alignment: .leading) {
                                Text("Close \(choice.title)?").font(.headline).fixedSize(horizontal: false, vertical: true)
                                Text("\(choice.computerId) · \(choice.sessionId)").font(.caption.monospaced())
                                    .fixedSize(horizontal: false, vertical: true)
                                HStack {
                                    Button("Decline") { run(.confirm(item, false)) }
                                    Button("Review close…") { confirmation = item }
                                }
                            }
                        }
                    }
                }
                Section("Queued messages") {
                    let queued = items.filter { $0.role == "user" && $0.state == "queued" && $0.startedAt == nil }
                    if queued.isEmpty { Text("No queued messages.") }
                    ForEach(queued) { item in
                        VStack(alignment: .leading) {
                            TextField("Queued message", text: Binding(get: { edits[item.id] ?? item.content },
                                                                     set: { edits[item.id] = $0 }), axis: .vertical).lineLimit(2...6)
                            HStack {
                                Button("Update") { if let text = edits[item.id] { run(.edit(item, text)) } }
                                    .disabled(edits[item.id]?.isEmpty != false)
                                Button("Remove", role: .destructive) { run(.remove(item)) }
                            }
                        }
                    }
                }
                if let settings = space.oracle?.settings {
                    Section("Oracle settings") {
                        Text("Model · \(settings.model ?? settings.defaultModel ?? "Provider default")")
                        Text("Close policy · \(settings.sessionClosePolicy ?? "ask")")
                        if let backend = settings.sessionBackend, ["sdk", "terminal"].contains(backend) {
                            SettingsChoice(title: "New sessions on this hub", selection: Binding(get: { backend }, set: {
                                if $0 != backend && space.oracle?.settings?.sessionBackend == backend { run(.backend($0)) }
                            }), options: ["sdk", "terminal"], display: { $0 == "sdk" ? "SDK" : "Terminal" })
                        }
                    }
                }
            }.buttonStyle(V2ButtonStyle()).disabled(space.busy || !space.ready || space.actionUncertain)
        }.padding(18).fluidSheet(idealWidth: 540, idealHeight: 440)
            .v2Confirm("Closing may permanently delete this session. Continue?",
                       message: confirmation?.confirmation?.title ?? "Session",
                       presented: Binding(get: { confirmation != nil }, set: { if !$0 { confirmation = nil } }),
                       action: "Close session", destructive: true) {
                if let confirmation { run(.confirm(confirmation, true)) }
            }
    }
    private func run(_ operation: OracleAction) {
        let owner = space.oracleTarget
        Task {
            if owner == space.oracleTarget, await space.manageOracle(operation) { edits = [:] }
        }
    }
}
