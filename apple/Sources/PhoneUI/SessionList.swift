import AgenticKit
import SwiftUI

struct SessionList<Header: View>: View {
    let phone: PhoneModel
    let header: Header
    @PhoneState private var filter = AgenticKit.Filter.all
    @PhoneState private var search = ""
    @FocusState private var searching: Bool
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme

    private var controls: some View {
        VStack(spacing: type.isAccessibilitySize ? 4 : 8) {
            HStack {
                Image(systemName: "magnifyingglass").font(.system(size: 20)).foregroundStyle(theme.muted)
                TextField(type.isAccessibilitySize ? "Search" : "Search sessions", text: $search)
                    .textFieldStyle(.plain).autocorrectionDisabled().focused($searching)
                    .frame(minHeight: 44)
                    .submitLabel(.search).onSubmit { searching = false }
                    .accessibilityLabel("Search sessions by title, computer, folder or provider")
                if !search.isEmpty {
                    Button { search = "" } label: {
                        Image(systemName: "xmark.circle.fill").font(.system(size: 22)).frame(width: 44, height: 44)
                    }.accessibilityLabel("Clear search")
                }
                if searching {
                    Button { searching = false } label: {
                        Image(systemName: "keyboard.chevron.compact.down").font(.system(size: 22))
                            .frame(width: 46, height: 46)
                    }.accessibilityLabel("Finish search")
                }
            }
            .padding(.leading, 12).frame(minHeight: 44)
            .background(theme.raised, in: RoundedRectangle(cornerRadius: 13))
            .padding(.horizontal, 16)
            if !type.isAccessibilitySize || !searching { filters }
        }
    }

    private var filters: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 6) {
                ForEach(AgenticKit.Filter.allCases, id: \.self) { item in
                    let selected = filter == item
                    let count = phone.space.filtered(item, search).count
                    Button { filter = item; searching = false } label: {
                        HStack(spacing: 4) {
                            Text(item.rawValue).font(.footnote.weight(.semibold))
                            Text("\(count)").font(.caption.monospacedDigit())
                        }
                        .fixedSize().padding(.horizontal, 8).padding(.vertical, type.isAccessibilitySize ? 3 : 7)
                        .foregroundStyle(selected ? theme.accent : theme.muted)
                        .background(selected ? theme.accent.opacity(0.12) : Color.clear, in: Capsule())
                        .frame(minWidth: 44, minHeight: 44)
                    }
                    .accessibilityLabel(item.rawValue).accessibilityValue("\(count)")
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
            .padding(.horizontal, 16)
        }.scrollIndicators(.hidden).fixedSize(horizontal: false, vertical: true)
    }

    var body: some View {
        let groups = phone.groups(filter, search)
        VStack(spacing: 8) {
            if !type.isAccessibilitySize { controls }
            ScrollView {
                if type.isAccessibilitySize {
                    if searching { SourceTag(phone: phone).padding(.vertical, 4) }
                    else { header }
                    controls.padding(.bottom, 4)
                }
                LazyVStack(alignment: .leading, spacing: 18) {
                    if groups.isEmpty {
                        if search.isEmpty && filter == .all {
                            ContentUnavailableView("No open sessions", systemImage: "bubble.left.and.bubble.right",
                                description: Text(phone.launchChoices.isEmpty ? "Connect an available computer and pull down to refresh." : "Tap + to start on a connected computer."))
                        } else {
                            ContentUnavailableView {
                                Label("No matches", systemImage: "text.magnifyingglass")
                            } actions: {
                                Button("Clear filters") { filter = .all; search = "" }.frame(minHeight: 44)
                            }
                        }
                    }
                    ForEach(groups) { group in
                        VStack(alignment: .leading, spacing: type.isAccessibilitySize ? 3 : 7) {
                            HStack {
                                Image(systemName: group.computer.isLocal ? "server.rack" : "desktopcomputer")
                                    .font(.system(size: type.isAccessibilitySize ? 24 : 16))
                                Text(group.computer.name).font(.headline)
                                Text("\(group.rows.count)").monospacedDigit().foregroundStyle(theme.muted)
                                    .padding(.horizontal, 7).padding(.vertical, 2).background(theme.raised, in: Capsule())
                                Spacer()
                                if !phone.space.data.current(group.id) {
                                    Text(group.computer.online ? "Cached" : "Offline").foregroundStyle(theme.amber)
                                } else if !phone.space.isSample && !phone.space.data.canReadPassively(group.id) {
                                    Text("Update node").foregroundStyle(theme.amber)
                                } else if !type.isAccessibilitySize {
                                    Label("Online", systemImage: "circle.fill").font(.caption2).foregroundStyle(theme.accent)
                                }
                            }
                            .font(.caption.weight(.semibold)).padding(.horizontal, 4)
                            .accessibilityElement(children: .combine).accessibilityAddTraits(.isHeader)
                            LazyVStack(spacing: 0) {
                                ForEach(group.rows, id: \.key) { row in
                                    if row.key != group.rows.first?.key { Rectangle().fill(theme.line).frame(height: 1) }
                                    SessionButton(row: row, space: phone.space) {
                                        searching = false
                                        phone.show(row.key)
                                    }
                                }
                            }
                            .background(theme.panel, in: RoundedRectangle(cornerRadius: 16))
                            .overlay(RoundedRectangle(cornerRadius: 16).strokeBorder(theme.line))
                        }
                    }
                    if phone.space.origin != nil, let time = phone.space.lastRefresh {
                        Text("Updated \(time, style: .relative) ago").font(.caption).foregroundStyle(theme.muted)
                    }
                }.padding(.horizontal, 16).padding(.bottom, 14)
            }
            .scrollDismissesKeyboard(.interactively)
            .refreshable { await phone.space.refresh() }
        }
    }
}

struct SessionButton: View {
    let row: Session
    let space: Workspace
    let open: () -> Void
    @Theme private var theme
    @Environment(\.dynamicTypeSize) private var type
    var body: some View {
        let unread = space.data.unread.contains(row.key.orderID)
        let state = row.needsYou ? "Needs you" : row.status == "running" ? "Working" : row.status.capitalized
        let tint = row.needsYou ? theme.amber : row.status == "running" ? theme.blue : theme.muted
        Button(action: open) {
            HStack(spacing: 10) {
                if !type.isAccessibilitySize {
                    Image(systemName: row.needsYou ? "exclamationmark.circle.fill" : row.status == "running" ? "circle.dotted" : "checkmark.circle")
                        .font(.callout.weight(.semibold)).foregroundStyle(tint).accessibilityHidden(true)
                }
                VStack(alignment: .leading, spacing: 5) {
                    HStack(alignment: .firstTextBaseline, spacing: 6) {
                        if unread {
                            Circle().fill(theme.accent).frame(width: 8, height: 8).accessibilityLabel("Unread")
                        }
                        if space.hasDraft(row.key) {
                            Image(systemName: "pencil").font(.system(size: 18)).foregroundStyle(theme.amber).accessibilityLabel("Draft")
                        }
                        Text(verbatim: row.title).font(.callout.weight(unread ? .bold : .medium))
                            .lineLimit(type.isAccessibilitySize ? nil : 2)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        if !type.isAccessibilitySize,
                           let stamp = (try? Date(row.updatedAt, strategy: .iso8601.time(includingFractionalSeconds: true)))
                            ?? (try? Date(row.updatedAt, strategy: .iso8601)) {
                            Text(stamp.formatted(.relative(presentation: .numeric, unitsStyle: .narrow)))
                                .font(.caption2).foregroundStyle(theme.muted)
                        }
                    }
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 6) {
                            Text(state).foregroundStyle(tint).fontWeight(.semibold)
                            Text("· \(row.engine)").foregroundStyle(theme.muted)
                            Text("· " + (row.cwd as NSString).lastPathComponent)
                                .foregroundStyle(theme.muted).lineLimit(1).truncationMode(.middle)
                        }.fixedSize(horizontal: true, vertical: false)
                        Text(state + " · " + row.engine).foregroundStyle(tint)
                    }
                    .font(.caption)
                }
                if !type.isAccessibilitySize {
                    Image(systemName: "chevron.right").font(.caption.bold()).foregroundStyle(theme.muted)
                }
            }.padding(.horizontal, 12).padding(.vertical, 11).frame(minHeight: 54)
        }
        .buttonStyle(Press()).accessibilityElement(children: .combine)
    }
}
