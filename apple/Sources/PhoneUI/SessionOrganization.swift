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
    @PhoneState private var drag = OrganizationDrag(isEditor: true)
    @Environment(\.dismiss) private var dismiss
    @Theme private var theme

    init(phone: PhoneModel) {
        self.phone = phone
        epoch = phone.space.epoch
        _snapshot = PhoneState(initialValue: phone.space.data)
    }

    private var space: Workspace { phone.space }
    private var stale: Bool {
        !OrganizationCapture(snapshot, epoch: epoch).matches(space.data, epoch: space.epoch)
    }
    private var disabled: Bool { stale || !space.ready || space.busy || space.actionUncertain || space.organizationNeedsReview }
    private var rows: SidebarRows {
        // Organize includes hidden rows and expands every family, even in collapsed categories.
        SidebarRows(snapshot, visible: snapshot.sessions, filtering: false, selected: nil, revealed: nil)
    }

    var body: some View {
        let visible = Set(snapshot.sessions.map(\.key.orderID))
        NavigationStack {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 20) {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Shared with the web app on this profile's hub. Sessions stay on their computers.")
                        if space.actionUncertain {
                            Text("Editing is paused. Tap Done, check your unconfirmed answer in its conversation, then tap “I checked the request”.")
                                .foregroundStyle(theme.amber)
                        } else if snapshot.canReorderSessions {
                            Label("Hold and drag sessions or category headers. Moving between categories moves the whole fork family.", systemImage: "hand.draw")
                        } else if snapshot.settings == nil {
                            Text("The hub’s sort setting is unavailable. You can still use Move to category.")
                        } else {
                            Text("Session reordering is off while the web app uses a non-custom sort. Category placement still syncs.")
                        }
                        if let error = space.organizationError { Text(error).foregroundStyle(theme.amber) }
                        if let issue = drag.issue { Text(issue).foregroundStyle(theme.amber) }
                        if stale && !drag.explainsFailure(space.organizationError) {
                            Text(Workspace.organizationConflictMessage).foregroundStyle(theme.amber)
                        }
                        if stale || space.organizationError != nil || !space.ready || snapshot.settings == nil {
                            Button("Review latest organization") {
                                Task {
                                    guard await space.reviewOrganization(epoch: epoch), epoch == space.epoch else { return }
                                    snapshot = space.data
                                    drag.issue = nil
                                }
                            }.disabled(space.busy || space.reviewingOrganization || epoch != space.epoch)
                        }
                        if snapshot.canReorderSessions && !snapshot.supportsGuardedReorder {
                            Text("Update the hub to reorder sessions under computers safely. Categories can still be edited.")
                        }
                        if snapshot.categoryRevision < 0 {
                            Text("Categories are unavailable on this hub. Update or repair the hub, then refresh.")
                        }
                    }.font(.callout)
                    ForEach(rows.groups) { group in
                        VStack(alignment: .leading, spacing: drag.rowSpacing) {
                            HStack {
                                Text(verbatim: group.category.name)
                                    .font(.headline)
                                    .organizationActions(.category(group.id), drag: drag, space: space, snapshot: snapshot,
                                        enabled: !disabled, visible: visible, saved: { snapshot = space.data })
                                Spacer()
                                Menu {
                                    Button("Rename", systemImage: "pencil") { editName(group.category) }
                                    Button(group.category.collapsed ? "Expand" : "Collapse") {
                                        save(.collapse(group.id, !group.category.collapsed))
                                    }
                                    Button("Delete category", systemImage: "trash", role: .destructive) {
                                        category = group.category; deleting = true
                                    }
                                } label: { Image(systemName: "ellipsis").frame(minWidth: 44, minHeight: 44) }
                                .accessibilityLabel("Edit \(group.category.name)")
                                .disabled(disabled)
                                .organizationAnchor(.control(.category(group.id)), drag: drag)
                            }
                            .organizationAnchor(.categoryHeader(group.id), drag: drag)
                            sessions(SessionForkRow.display(group.members), category: group.category, visible: visible)
                            if group.members.isEmpty {
                                Text("No listed sessions").foregroundStyle(theme.muted).padding(.vertical, 12)
                            }
                        }
                        .organizationAnchor(.category(group.id), drag: drag)
                    }
                    VStack(alignment: .leading, spacing: 12) {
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
                        VStack(alignment: .leading, spacing: drag.rowSpacing) {
                            Text(verbatim: lane.computer.name).font(.headline)
                            sessions(lane.display, category: nil, visible: visible)
                            if lane.rows.isEmpty {
                                Text("All sessions are categorized or none are open.").foregroundStyle(theme.muted)
                            }
                        }.organizationAnchor(.computer(lane.id), drag: drag)
                    }
                }.padding(16)
            }
            .organizationDrag(drag, space: space, snapshot: snapshot, enabled: !disabled,
                              visible: visible, saved: { snapshot = space.data })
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
        }.tint(theme.accent).interactiveDismissDisabled(drag.lift != nil)
    }

    private func editName(_ category: AgenticKit.Category?) {
        self.category = category
        name = category?.name ?? ""
        naming = true
    }

    private func sessions(_ display: [SessionForkRow], category: AgenticKit.Category?, visible: Set<String>) -> some View {
        ForEach(display) { entry in
            session(entry.session, category: category, visible: visible, display: display)
                .forkGuide(entry, step: 16, gap: drag.rowSpacing, color: theme.muted.opacity(0.52))
        }
    }

    private func session(_ row: Session, category: AgenticKit.Category?, visible: Set<String>,
                         display: [SessionForkRow]) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 4) {
                Text(verbatim: row.title).font(.body)
                Text(row.computerName + (snapshot.order.hidden?.contains(row.key.orderID) == true ? " · Hidden" : ""))
                    .font(.caption).foregroundStyle(theme.muted)
            }
            .accessibilityElement(children: .combine)
            .organizationActions(.session(row.key), drag: drag, space: space, snapshot: snapshot,
                enabled: !disabled, visible: visible, display: display, saved: { snapshot = space.data })
            Spacer()
            Menu {
                Section("Move to category") {
                    Button("No category", systemImage: category == nil ? "checkmark" : "desktopcomputer") {
                        move(row.key, into: nil)
                    }.disabled(category == nil)
                    ForEach(snapshot.categories) { group in
                        Button(group.name, systemImage: category?.id == group.id ? "checkmark" : "folder") {
                            move(row.key, into: group.id)
                        }.disabled(category?.id == group.id)
                    }
                }.disabled(snapshot.categoryRevision < 0)
            } label: { Image(systemName: "ellipsis.circle").frame(minWidth: 44, minHeight: 44) }
            .accessibilityLabel("Organize \(row.title)")
            .disabled(disabled)
            .organizationAnchor(.control(.session(row.key)), drag: drag)
        }.frame(minHeight: 44)
            .padding(10).background(theme.panel, in: RoundedRectangle(cornerRadius: 12))
            .organizationAnchor(.session(row.key), drag: drag)
    }

    private func move(_ key: Key, into category: String?) {
        if let edit = SessionOrganization.categorize(key, into: category, in: snapshot) { save(edit) }
    }

    private func save(_ edit: OrganizationEdit) {
        guard !disabled else { return }
        drag.save(edit, capture: OrganizationCapture(snapshot, epoch: epoch), visible: [], space: space) { [space] in
            snapshot = space.data
        }
    }
}
