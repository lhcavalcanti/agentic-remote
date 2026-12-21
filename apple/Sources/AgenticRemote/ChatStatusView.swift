import AgenticKit
import SwiftUI

struct ChatStatusView: View {
    let line: ChatStatusline
    let tone: Color
    let openTasks: () -> Void
    @Environment(\.v2Scheme) private var scheme
    private var p: Palette { Palette(scheme) }

    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 12) { tasks; context; state }.fixedSize()
            VStack(alignment: .leading, spacing: 5) {
                if line.hasContext { HStack(spacing: 8) { context } }
                if line.hasState { HStack(spacing: 8) { tasks; state } }
            }
            .minimumScaleFactor(0.93)
        }
        .font(.system(size: 12)).lineLimit(1).foregroundStyle(p.muted)
        .frame(maxWidth: .infinity, alignment: .leading).sampleFrame("statusLine")
    }

    @ViewBuilder private var context: some View {
        if let computer = line.computer {
            HStack(spacing: 5) {
                Circle().fill(p.amber).frame(width: 7, height: 7)
                Text(verbatim: computer).help(computer)
            }
        }
        if let provider = line.provider { Text(verbatim: provider).help(provider) }
        if let path = line.path { Text(verbatim: path).font(.system(size: 11.5, design: .monospaced)).truncationMode(.middle).help(path) }
        if let sessionID = line.sessionID { Text(verbatim: sessionID).help(sessionID) }
    }

    @ViewBuilder private var state: some View {
        if let status = line.status {
            HStack(spacing: 4) {
                Circle().frame(width: 6, height: 6)
                Text(verbatim: status)
            }.foregroundStyle(tone).help(status)
        }
        if let queue = line.queue { Text(verbatim: queue).help(queue) }
        if let mode = line.mode { Text(verbatim: mode).help(mode) }
        if let permissions = line.permissions { Text(verbatim: permissions).fixedSize() }
    }

    @ViewBuilder private var tasks: some View {
        if let tasks = line.tasks {
            Button(action: openTasks) {
                Text(verbatim: tasks).fontWeight(.semibold).padding(.horizontal, 11).frame(height: 30)
                    .background(p.panel, in: Capsule()).overlay(Capsule().strokeBorder(p.strongLine))
            }
            .buttonStyle(.plain).foregroundStyle(tasks.hasPrefix("0 ") ? p.strongText : p.blue).layoutPriority(1)
            .accessibilityLabel("Background tasks: \(tasks)").help("View background tasks (⌥T)").sampleFrame("taskCount")
        }
    }
}

struct QueueStrip: View {
    let desk: Desk
    let row: Session
    let target: Target
    let queue: [Session.Queued]
    let compact: Bool
    @Environment(\.v2Scheme) private var scheme
    var body: some View {
        let p = Palette(scheme)
        VStack(alignment: .leading, spacing: 5) {
            Button {
                desk.sessionTool = .queue
            } label: {
                HStack {
                    Text("Queued for later").fontWeight(.semibold)
                    Spacer()
                    Text("\(queue.count)").monospacedDigit()
                }.contentShape(Rectangle())
            }.buttonStyle(.plain).foregroundStyle(p.strongText)
            if !compact {
                ForEach(queue.prefix(2), id: \.id) { item in
                    HStack(spacing: 8) {
                        Image(systemName: "text.line.first.and.arrowtriangle.forward").foregroundStyle(p.muted)
                        Text(verbatim: item.content).lineLimit(1).frame(maxWidth: .infinity, alignment: .leading)
                        Button("Edit queued prompt", systemImage: "pencil") {
                            desk.queuedEdit = item.id
                            desk.sessionTool = .queue
                        }.disabled(item.folderTrustRequestId != nil)
                        Button("Remove queued prompt", systemImage: "xmark") {
                            Task { await desk.space.execute(.remove(item.id), in: target, expecting: row) }
                        }.disabled(item.folderTrustRequestId != nil || row.queuedDispatch != nil)
                    }.labelStyle(.iconOnly).buttonStyle(.plain).padding(6)
                        .background(p.raised, in: RoundedRectangle(cornerRadius: 6))
                }
            }
        }.font(.system(size: 12)).padding(8).background(p.panel, in: RoundedRectangle(cornerRadius: 10))
            .disabled(desk.space.busy || desk.space.actionUncertain || desk.space.voice != nil || !desk.space.ready)
    }
}

struct ChatNotice: View {
    let text: String
    @LocalState private var showing = false

    var body: some View {
        Button { showing = true } label: {
            HStack(spacing: 5) {
                Image(systemName: "exclamationmark.triangle").foregroundStyle(.orange)
                Text(verbatim: text).lineLimit(1)
                Image(systemName: "info.circle").foregroundStyle(.secondary)
            }
        }
        .font(.callout).buttonStyle(.plain).help(text)
        .popover(isPresented: $showing) {
            ScrollView {
                Text(verbatim: text).textSelection(.enabled).fixedSize(horizontal: false, vertical: true).padding(12)
            }.frame(width: 270).frame(maxHeight: 140).scrollBounceBehavior(.basedOnSize)
        }
    }
}
