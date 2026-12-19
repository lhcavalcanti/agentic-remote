import AgenticKit
import SwiftUI

struct NavigationRail: View {
    let desk: Desk
    let short: Bool
    @Environment(\.v2Scheme) private var scheme
    private var p: Palette { Palette(scheme) }
    private var live: Bool { desk.space.ready && !desk.space.isSample }

    var body: some View {
        VStack(spacing: short ? 3 : 7) {
            BrandTile(size: 32).padding(.bottom, short ? 1 : 7)
            item("Sessions", "list.bullet", selected: !desk.showSettings && desk.layout.geometry(desk.shellWidth).sidebar > 0) {
                if desk.showSettings { desk.settingsRoute = "Close" } else { desk.toggleSidebar() }
            }
            item("Knowledge", "book", selected: !desk.showSettings && desk.knowledgeShown, action: desk.toggleKnowledge)
                .disabled(desk.showSettings)
            if live {
                item("Open previous", "clock.arrow.circlepath") { desk.showPrevious = true }
                    .disabled(desk.space.busy || desk.showSettings)
            }
            Spacer(minLength: 6)
            if live {
                item("Remote machines", "desktopcomputer") { desk.openPreferences("Remote machines") }
                if !short {
                    item("Notifications", "bell") { desk.openPreferences("Notifications") }
                    if desk.space.data.settings?.values.previewFeatures?["schedulerView"] == true {
                        item("Scheduler", "calendar.badge.clock") { desk.openPreferences("Scheduler") }
                    }
                }
            }
            Button {
                if desk.showSettings { desk.openPreferences("Oracle") } else { desk.toggleOracle() }
            } label: { OracleNavIcon(status: desk.space.oracle?.status ?? "idle") }
                .accessibilityLabel("Oracle").help("Oracle (⌥⌘O)")
            item("Settings (⌘,)", "slider.horizontal.3", selected: desk.showSettings) {
                if desk.showSettings { desk.settingsRoute = "Close" } else { desk.openPreferences() }
            }
        }.buttonStyle(RailButtonStyle(side: short ? 34 : 39))
            .padding(.vertical, short ? 9 : 14).frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(p.rail).overlay(alignment: .trailing) { p.line.frame(width: 1) }
            .accessibilityElement(children: .contain).accessibilityLabel("Workspace navigation")
            .sampleFrame("navigation")
    }

    private func item(_ label: String, _ icon: String, selected: Bool = false,
                      action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: icon).font(.system(size: 17))
        }.buttonStyle(RailButtonStyle(side: short ? 34 : 39, selected: selected))
            .accessibilityLabel(label).help(label)
            .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

private struct RailButtonStyle: ButtonStyle {
    let side: CGFloat
    var selected = false
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.isEnabled) private var enabled
    @LocalState private var over = false

    func makeBody(configuration: Configuration) -> some View {
        let p = Palette(scheme)
        configuration.label.frame(width: side, height: side)
            .foregroundStyle(selected || over ? p.text : p.strongText)
            .background(selected ? p.soft : over ? p.raised : .clear, in: RoundedRectangle(cornerRadius: 10))
            .contentShape(Rectangle()).opacity(!enabled ? 0.45 : configuration.isPressed ? 0.65 : 1)
            .onHover { over = $0 }
    }
}

struct SessionFilters: View {
    let desk: Desk
    @Environment(\.v2Scheme) private var scheme
    var body: some View {
        let p = Palette(scheme)
        let rows = desk.space.filtered(.all, desk.search)
        let counts = [Filter.all: rows.count, .needs: rows.count(where: \.needsYou),
                      .working: rows.count { $0.status == "running" },
                      .unread: rows.count { desk.space.data.unread.contains($0.key.orderID) }]
        ViewThatFits(in: .horizontal) {
            filters(p, counts: counts, includeCounts: true).fixedSize()
            filters(p, counts: counts, includeCounts: false).fixedSize()
            Menu {
                ForEach(Filter.allCases, id: \.self) { item in
                    Button("\(item.rawValue) \(counts[item] ?? 0)") { desk.filter = item }
                }
            } label: {
                Label("\(desk.filter.rawValue) \(counts[desk.filter] ?? 0)", systemImage: "line.3.horizontal.decrease")
            }.menuStyle(.borderlessButton).accessibilityLabel("Filter sessions")
        }.frame(maxWidth: .infinity, minHeight: 29, alignment: .leading)
    }

    private func filters(_ p: Palette, counts: [Filter: Int], includeCounts: Bool) -> some View {
        HStack(spacing: 1) {
            ForEach(Filter.allCases, id: \.self) { item in
                let selected = desk.filter == item
                Button { desk.filter = item } label: {
                    HStack(spacing: 4) {
                        Text(item.rawValue)
                        if includeCounts { Text("\(counts[item] ?? 0)").font(.caption2.monospacedDigit()) }
                    }.font(.system(size: 12, weight: .medium)).foregroundStyle(selected ? p.text : p.strongText)
                        .padding(.horizontal, 5).frame(height: 28)
                        .background(selected ? p.panel : .clear, in: RoundedRectangle(cornerRadius: 6))
                        .overlay(RoundedRectangle(cornerRadius: 6).strokeBorder(selected ? p.strongLine : .clear))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityLabel("\(item.rawValue), \(counts[item] ?? 0)")
                    .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
    }
}

struct SessionCard: View {
    let row: Session
    let space: Workspace
    let selected: Bool
    let unread: Bool
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var over = false
    private var status: String {
        if !space.data.current(row.computerId) { return "Offline" }
        if row.pendingPermission != nil { return "Permission" }
        if row.pendingUserInput != nil { return "Question" }
        return row.stateName
    }
    private var location: String {
        let pieces = row.cwd.split(separator: "/")
        let path = pieces.count >= 2 && ["home", "Users"].contains(pieces.first) ?
            "~/" + pieces.dropFirst(2).joined(separator: "/") : row.cwd
        let grouped = space.data.categories.contains { $0.sessions.contains(row.key.orderID) }
        return grouped ? "\(row.computerName) · \(path)" : path
    }

    var body: some View {
        let p = Palette(scheme)
        let tone = p.tone(for: row.computerId)
        let shape = RoundedRectangle(cornerRadius: 8)
        let ink = row.needsYou ? p.amber : row.status == "running" ? p.green : p.muted
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 5) {
                Circle().fill(unread ? p.green : ink).frame(width: 7, height: 7)
                Text(verbatim: row.title).font(.system(size: 13.5, weight: selected || unread ? .bold : .medium))
                    .foregroundStyle(p.text).frame(maxWidth: .infinity, alignment: .leading)
                if space.hasDraft(row.key) { Image(systemName: "pencil").font(.caption).foregroundStyle(p.green) }
                if space.data.order.hidden?.contains(row.key.orderID) == true { Image(systemName: "eye.slash").font(.caption) }
                Text(verbatim: status).font(.system(size: 11.5, weight: row.needsYou ? .semibold : .medium))
                    .foregroundStyle(ink).padding(.horizontal, row.needsYou ? 6 : 0).frame(height: 18)
                    .background(ink.opacity(row.needsYou ? 0.12 : 0), in: RoundedRectangle(cornerRadius: 5)).fixedSize()
            }
            HStack(spacing: 6) {
                Text(row.engine).font(.system(size: 11.5)).fixedSize()
                Text(verbatim: location).font(.system(size: 11, design: .monospaced))
                    .truncationMode(.middle).frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                TimeLabel(stamp: row.updatedAt).font(.caption).monospacedDigit().fixedSize()
            }.foregroundStyle(p.strongText)
        }.lineLimit(1).padding(.horizontal, 10).padding(.vertical, 9)
            .background(selected ? p.green.opacity(0.115) : tone.opacity(over ? 0.16 : 0.075))
            .overlay(alignment: .leading) { tone.frame(width: 3) }
            .clipShape(shape)
            .overlay(shape.strokeBorder(selected ? p.green : over ? p.strongLine : tone.opacity(0.13), lineWidth: selected ? 2 : 1))
            .contentShape(shape).onHover { over = $0 }
    }
}
