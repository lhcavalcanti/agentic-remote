import AgenticKit
import SwiftUI

struct OrganizationSheet: View {
    let phone: PhoneModel
    @PhoneState private var snapshot: Snapshot
    private let epoch: UUID
    @PhoneState private var naming = false
    @PhoneState private var deleting = false
    @PhoneState private var category: AgenticKit.Category?
    @PhoneState private var name = ""
    @Environment(\.dismiss) private var dismiss
    @Theme private var theme

    init(phone: PhoneModel) {
        self.phone = phone
        epoch = phone.space.epoch
        _snapshot = PhoneState(initialValue: phone.space.data)
    }

    private var space: Workspace { phone.space }
    private var stale: Bool {
        epoch != space.epoch || snapshot.categoryRevision != space.data.categoryRevision ||
        snapshot.order.order != space.data.order.order ||
        snapshot.settings?.values.sessionSort != space.data.settings?.values.sessionSort
    }
    private var disabled: Bool { stale || !space.ready || space.busy || space.actionUncertain }
    private var rows: SidebarRows {
        // This editor is deliberately unfiltered and expanded, including hidden
        // sessions. Unknown stored keys are retained by the reorder operation.
        SidebarRows(snapshot, visible: snapshot.sessions, filtering: false, selected: nil, revealed: nil)
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Text("Shared with the web app on this profile's hub. Sessions stay on their computers.")
                    if let error = space.actionError { Text(error).foregroundStyle(theme.amber) }
                    if stale { Text("Organization changed elsewhere. Review the latest list before editing.").foregroundStyle(theme.amber) }
                    if stale || space.actionError != nil || !space.ready {
                        Button("Review latest organization") {
                            Task {
                                await space.refresh()
                                guard epoch == space.epoch, space.ready else { return }
                                snapshot = space.data
                                space.acknowledgeAction()
                            }
                        }.disabled(space.busy || epoch != space.epoch)
                    }
                    if !snapshot.manualOrder {
                        Text("Session reordering is off while the web app uses a non-custom sort. Category placement still syncs.")
                    } else if !snapshot.supportsGuardedReorder {
                        Text("Update the hub to reorder sessions under computers safely. Categories can still be edited.")
                    }
                    if snapshot.categoryRevision < 0 {
                        Text("Categories are unavailable on this hub. Update or repair the hub, then refresh.")
                    }
                }.font(.callout)
                ForEach(Array(rows.groups.enumerated()), id: \.element.id) { index, group in
                    Section {
                        ForEach(group.members, id: \.key) { row in
                            session(row, members: group.members, category: group.category)
                        }
                        if group.members.isEmpty { Text("No listed sessions").foregroundStyle(theme.muted) }
                    } header: {
                        HStack {
                            Text(verbatim: group.category.name)
                            Spacer()
                            Menu {
                                Button("Rename", systemImage: "pencil") { editName(group.category) }
                                Button("Move up", systemImage: "arrow.up") {
                                    save(.categoryIndex(group.id, index - 1))
                                }.disabled(index == 0)
                                Button("Move down", systemImage: "arrow.down") {
                                    save(.categoryIndex(group.id, index + 1))
                                }.disabled(index + 1 == rows.groups.count)
                                Button(group.category.collapsed ? "Expand" : "Collapse") {
                                    save(.collapse(group.id, !group.category.collapsed))
                                }
                                Button("Delete category", systemImage: "trash", role: .destructive) {
                                    category = group.category; deleting = true
                                }
                            } label: { Image(systemName: "ellipsis").frame(minWidth: 44, minHeight: 44) }
                            .accessibilityLabel("Edit \(group.category.name)")
                            .disabled(disabled)
                        }
                    }
                }
                Section {
                    Button("New category", systemImage: "folder.badge.plus") { editName(nil) }
                        .disabled(disabled || snapshot.categoryRevision < 0)
                    Picker("Collapsed categories show", selection: Binding(
                        get: { snapshot.collapsedShows }, set: { save(.collapsedShows($0)) }
                    )) {
                        Text("Needs you or unread").tag("attention-unread")
                        Text("Needs you").tag("attention")
                        Text("Counts only").tag("none")
                    }.disabled(disabled || snapshot.categoryRevision < 0)
                }
                ForEach(rows.lanes) { lane in
                    Section {
                        ForEach(lane.rows, id: \.key) { row in session(row, members: lane.rows, category: nil) }
                        if lane.rows.isEmpty { Text("All sessions are categorized or none are open.").foregroundStyle(theme.muted) }
                    } header: { Text(verbatim: lane.computer.name) }
                }
            }
            .navigationTitle("Organize sessions")
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            #endif
            .toolbar { Button("Done") { dismiss() } }
            .alert(category == nil ? "New category" : "Rename category", isPresented: $naming) {
                TextField("Category name", text: $name)
                Button("Cancel", role: .cancel) {}
                Button("Save") {
                    save(category.map { .rename($0.id, name) } ?? .create(name))
                }.disabled(disabled || name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ||
                           name.unicodeScalars.count > 60)
            } message: { Text("Use 1-60 characters. Changes sync to this hub.") }
            .confirmationDialog("Delete category?", isPresented: $deleting, titleVisibility: .visible) {
                Button("Delete category", role: .destructive) {
                    if let category { save(.delete(category.id)) }
                }.disabled(disabled)
            } message: { Text("Sessions stay on the hub and return to their computer groups.") }
        }.tint(theme.accent)
    }

    private func editName(_ category: AgenticKit.Category?) {
        self.category = category
        name = category?.name ?? ""
        naming = true
    }

    private func session(_ row: Session, members: [Session], category: AgenticKit.Category?) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text(verbatim: row.title).font(.body)
                Text(row.computerName + (snapshot.order.hidden?.contains(row.key.orderID) == true ? " · Hidden" : ""))
                    .font(.caption).foregroundStyle(theme.muted)
            }
            Spacer()
            Menu {
                Button("Move up", systemImage: "arrow.up") { reorder(row, members: members, category: category, step: -1) }
                    .disabled(!canReorder(row, members: members, category: category, step: -1))
                Button("Move down", systemImage: "arrow.down") { reorder(row, members: members, category: category, step: 1) }
                    .disabled(!canReorder(row, members: members, category: category, step: 1))
                Section("Move to category") {
                    Button("No category", systemImage: category == nil ? "checkmark" : "desktopcomputer") {
                        save(.move(row.key, category: nil, index: nil))
                    }.disabled(category == nil)
                    ForEach(snapshot.categories) { group in
                        Button(group.name, systemImage: category?.id == group.id ? "checkmark" : "folder") {
                            save(.move(row.key, category: group.id, index: nil))
                        }.disabled(category?.id == group.id)
                    }
                }.disabled(snapshot.categoryRevision < 0)
            } label: { Image(systemName: "ellipsis.circle").frame(minWidth: 44, minHeight: 44) }
            .accessibilityLabel("Organize \(row.title)")
            .disabled(disabled)
        }.frame(minHeight: 44)
    }

    private func canReorder(_ row: Session, members: [Session], category: AgenticKit.Category?, step: Int) -> Bool {
        guard snapshot.manualOrder, category != nil || snapshot.supportsGuardedReorder,
              let index = members.firstIndex(where: { $0.key == row.key }) else { return false }
        return members.indices.contains(index + step)
    }

    private func reorder(_ row: Session, members: [Session], category: AgenticKit.Category?, step: Int) {
        guard canReorder(row, members: members, category: category, step: step),
              let index = members.firstIndex(where: { $0.key == row.key }) else { return }
        let target = members[index + step].key.orderID
        if let category {
            let remaining = category.sessions.filter { $0 != row.key.orderID }
            guard let position = remaining.firstIndex(of: target) else { return }
            save(.move(row.key, category: category.id, index: position + (step > 0 ? 1 : 0)))
        } else if let lane = snapshot.order.order[row.computerId] {
            let order = SessionOrganization.reorder(lane, active: row.key.orderID, over: target,
                                                   visible: Set(members.map(\.key.orderID)))
            save(.lane(row.computerId, expected: lane, order: order))
        }
    }

    private func save(_ edit: OrganizationEdit) {
        guard !disabled else { return }
        let revision = snapshot.categoryRevision
        Task {
            if await space.organize(edit, epoch: epoch, revision: revision), space.epoch == epoch {
                snapshot = space.data
            }
        }
    }
}
