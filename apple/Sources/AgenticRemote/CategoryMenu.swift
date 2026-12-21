import AgenticKit
import SwiftUI

struct CategoryMenu: View {
    let desk: Desk
    @LocalState private var open = false
    @LocalState private var editing = false
    @LocalState private var item: AgenticKit.Category?
    @LocalState private var remove = false
    @LocalState private var name = ""
    @LocalState private var revision = -1
    @Environment(\.v2Scheme) private var scheme
    private var space: Workspace { desk.space }
    private var p: Palette { Palette(scheme) }

    var body: some View {
        Button { editing = false; open = true } label: {
            Image(systemName: "folder.badge.gearshape").frame(width: 22, height: 26)
        }.buttonStyle(.plain).accessibilityLabel("Manage shared categories").help("Manage shared categories")
            .disabled(space.busy || space.actionUncertain)
            .popover(isPresented: $open) {
                VStack(alignment: .leading, spacing: 12) {
                    if editing { editor } else { categories }
                }.padding(14).frame(width: 320).v2Surface()
            }
            .onChange(of: desk.session.ticket) { open = false }
    }

    private var categories: some View {
        let owner = desk.session.ticket
        let current = space.data.categoryRevision
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Categories").font(.headline)
                Spacer()
                Button("New", systemImage: "plus") { edit(nil) }.buttonStyle(V2ButtonStyle(.quiet))
            }
            if !space.data.categories.isEmpty {
                ScrollView {
                    VStack(spacing: 6) {
                        ForEach(space.data.categories) { row in
                            HStack {
                                Text(verbatim: row.name).lineLimit(1)
                                Spacer()
                                Button("Rename", systemImage: "pencil") { edit(row) }
                                Button("Delete", systemImage: "trash", role: .destructive) { edit(row, remove: true) }
                            }.labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon))
                        }
                    }
                }.frame(height: min(195, CGFloat(space.data.categories.count) * 39))
            }
            Divider()
            Text("When collapsed, show").font(.callout).foregroundStyle(p.muted)
            ForEach(["attention-unread", "attention", "none"], id: \.self) { value in
                let label = value == "none" ? "Counts only" : value == "attention" ? "Needs you" : "Needs you or unread"
                Button(label, systemImage: space.data.collapsedShows == value ? "checkmark.circle.fill" : "circle") {
                    open = false
                    Task { if desk.session.ticket == owner { await space.setCollapsedShows(value, revision: current) } }
                }.buttonStyle(.plain).foregroundStyle(space.data.collapsedShows == value ? p.green : p.text)
            }
        }
    }

    private func edit(_ category: AgenticKit.Category?, remove: Bool = false) {
        item = category
        self.remove = remove
        revision = space.data.categoryRevision
        name = category?.name ?? ""
        editing = true
    }

    @ViewBuilder private var editor: some View {
        let owner = desk.session.ticket
        let stale = space.data.categoryRevision != revision
        let value = name.trimmingCharacters(in: .whitespacesAndNewlines)
        Text(remove ? "Delete “\(name)”?" : item == nil ? "New category" : "Rename category").font(.headline)
        if !remove { TextField("Category name", text: $name) }
        Text(stale ? "Categories changed. Go back and choose again." : remove ?
             "Sessions stay on the hub. This removes the category for all devices." :
             "Use 1–60 characters. Categories sync across this hub.").foregroundStyle(stale ? p.amber : p.muted)
        HStack {
            Button("Back") { editing = false }.keyboardShortcut(.cancelAction)
            Spacer()
            Button(remove ? "Delete" : "Save", role: remove ? .destructive : nil) {
                let change: CategoryChange
                if let item { change = remove ? .delete(item.id) : .rename(item.id, value) }
                else { change = .create(value) }
                let expected = revision
                open = false
                Task {
                    guard desk.session.ticket == owner, space.data.categoryRevision == expected else {
                        desk.showError(HubError.changed)
                        return
                    }
                    await space.editCategory(change, revision: expected)
                }
            }.buttonStyle(V2ButtonStyle(.primary)).disabled(stale || space.busy || space.actionUncertain ||
                (!remove && (value.isEmpty || value.utf16.count > 60)))
        }
    }
}
