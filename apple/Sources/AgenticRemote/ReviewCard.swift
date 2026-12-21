import SwiftUI
import AgenticKit

struct ReviewCard: View {
    let space: Workspace
    let target: Target
    let card: Prompt
    @Environment(\.dismiss) private var dismiss
    @LocalState private var selected = [String]()
    @LocalState private var text = ""
    @LocalState private var values = [String: [String]]()
    @LocalState private var decision: Decision?
    @LocalState private var summary = ""
    private var current: Bool {
        space.ready && space.selection == target && space.detail?.prompt == card && space.detailError == nil
    }
    private var unavailable: Bool { !current || space.busy || space.actionUncertain }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            let title = space.detail?.title ?? "Review request"
            HStack(spacing: 10) {
                BrandTile(size: 28)
                Text(verbatim: title).font(.title2.bold()).lineLimit(2).truncationMode(.middle).help(title)
            }
            HStack {
                Text("Hub response · Not a signed approval").fixedSize()
                Spacer()
                Text("Request \(card.id)").monospaced().lineLimit(1).truncationMode(.middle).help(card.id)
            }.font(.caption).foregroundStyle(.secondary)
            let stale = current ? nil : "This request changed or expired. Close this review and refresh."
            let problems = [stale, space.actionError].compactMap { $0 }
            if !problems.isEmpty { FluidNotice(text: problems.joined(separator: "\n")) }
            ScrollView {
                VStack(alignment: .leading, spacing: 13) {
                    if let recipient = card.mcpServerName { Label("Answers go to MCP server: \(recipient)", systemImage: "network") }
                    MessageText(text: card.title ?? card.question ?? "", markdown: true, mode: .conversation)
                    if let plan = card.planApproval {
                        MessageText(text: plan.markdown, markdown: true, mode: .conversation)
                        Divider()
                        ForEach(plan.allowed, id: \.self) { action in
                            let label = plan.nativeLabels?[action] ?? action.replacingOccurrences(of: "_", with: " ").capitalized
                            response(label) { stage(.plan(action), "\(label) · \(action)") }
                        }
                        if plan.backend != "terminal" {
                            TextField("Feedback (optional)", text: $text, axis: .vertical).lineLimit(2...6)
                            Button("Request changes") { stage(.feedback(text), "Request plan changes") }
                                .disabled(text.utf16.count > 2000)
                        }
                    } else if let options = card.options {
                        ForEach(options, id: \.optionId) { option in
                            response(option.name) { stage(.permission(option.optionId), "\(option.name) · \(option.kind)") }
                        }
                    } else if let form = card.form {
                        ForEach(form.fields, id: \.name) { field in fieldView(field) }
                    } else {
                        ForEach(card.choices ?? [], id: \.self) { choice in
                            if card.multiSelect == true {
                                Toggle(isOn: membership(choice, in: $selected)) {
                                    Text(verbatim: choice).fixedSize(horizontal: false, vertical: true)
                                }
                            } else { response(choice) { stage(.choices([choice]), choice) } }
                        }
                        if card.allowFreeform == true {
                            TextField("Your answer", text: $text, axis: .vertical).lineLimit(2...8)
                        }
                    }
                }.frame(maxWidth: .infinity, alignment: .leading).padding(3).disabled(unavailable)
            }.scrollBounceBehavior(.basedOnSize)
            Divider()
            HStack {
                submitActions.disabled(unavailable)
                Spacer()
                if space.acting { ProgressView().controlSize(.small) }
                Button("Close") { dismiss() }.keyboardShortcut(.cancelAction)
            }
        }.padding(18).fluidSheet(idealWidth: 560, idealHeight: 490, minHeight: 340)
            .v2Confirm("Confirm response", message: summary, presented: Binding(get: { decision != nil },
                set: { if !$0 { decision = nil } }), action: "Confirm response") {
                guard current, let decision else { return }
                answer(decision)
            }
    }

    @ViewBuilder private var submitActions: some View {
        if card.planApproval == nil, card.options == nil {
            if card.form != nil {
                Button("Submit answers") { stage(.form(values), "Send these answers") }
                    .disabled((try? card.encode(.form(values))) == nil)
                Button("Cancel request") { stage(.cancel, "Cancel this request on the hub") }
            } else {
                if card.multiSelect == true {
                    Button("Send selected") { stage(.choices(selected), selected.joined(separator: ", ")) }
                        .disabled(selected.isEmpty || selected.count > 32)
                }
                if card.allowFreeform == true {
                    Button("Send answer") { stage(.freeform(text), "Send typed answer") }
                        .disabled((try? card.encode(.freeform(text))) == nil)
                }
            }
        }
    }

    private func response(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack {
                Text(verbatim: title).multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true)
                Spacer()
                Image(systemName: "chevron.right").foregroundStyle(.secondary)
            }.padding(10).background(.quaternary, in: RoundedRectangle(cornerRadius: 8))
                .contentShape(Rectangle())
        }.buttonStyle(.plain)
    }

    private func stage(_ choice: Decision, _ title: String) {
        guard !unavailable else { return }
        switch choice {
        case .choices, .freeform:
            if card.mcpServerName == nil { answer(choice); return }
        default: break
        }
        summary = title
        decision = choice
    }

    private func answer(_ choice: Decision) {
        Task { if current, await space.respond(choice, to: card, in: target) { dismiss() } }
    }

    private func membership(_ item: String, in list: Binding<[String]>) -> Binding<Bool> {
        Binding(get: { list.wrappedValue.contains(item) }, set: { add in
            list.wrappedValue = list.wrappedValue.filter { $0 != item } + (add ? [item] : [])
        })
    }

    @ViewBuilder private func fieldView(_ field: Prompt.Field) -> some View {
        let value = Binding(get: { values[field.name] ?? [] }, set: { values[field.name] = $0 })
        let single = Binding(get: { value.wrappedValue.first ?? "" }, set: { value.wrappedValue = [$0] })
        Text(field.title + (field.required ? " *" : "")).font(.headline)
        if let help = field.description { Text(verbatim: help).font(.callout) }
        if field.type == "boolean" {
            SessionField(title: "Answer", selection: single, options: ["", "true", "false"]) {
                $0.isEmpty ? "Choose…" : $0 == "true" ? "Yes" : "No"
            }.accessibilityLabel(field.title)
        } else if let options = field.options, field.type == "array" {
            ForEach(options, id: \.value) { item in
                Toggle(isOn: membership(item.value, in: value)) {
                    Text(verbatim: item.label).fixedSize(horizontal: false, vertical: true)
                }
            }
        } else if let options = field.options {
            SessionField(title: "Answer", selection: single, options: [""] + options.map(\.value)) { value in
                options.first(where: { $0.value == value })?.label ?? "Choose…"
            }.accessibilityLabel(field.title)
        } else if field.type == "array" {
            TextField("One value per line", text: Binding(get: { value.wrappedValue.joined(separator: "\n") },
                set: { value.wrappedValue = $0.components(separatedBy: "\n") }), axis: .vertical).lineLimit(2...8)
        } else { TextField(field.format ?? field.type, text: single) }
    }
}
