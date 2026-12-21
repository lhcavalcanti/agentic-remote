import AgenticKit
import SwiftUI

struct SentHistoryView: View {
    let space: Workspace
    let owner: Target
    let detail: Session
    let query: String
    let read: @MainActor (SentCursor) async throws -> SentPage
    @LocalState private var history: SentHistory?
    @LocalState private var issue: String?
    @LocalState private var progress: Int?
    @LocalState private var request: UUID?
    @LocalState private var restart = UUID()

    // Streaming updates must not restart the scan every few seconds.
    private struct Anchor: Hashable {
        let owner: Target
        let launch, first: String?
        let offset: Int?
        let query: String
        let restart: UUID
    }

    var body: some View {
        let anchor = Anchor(owner: owner, launch: detail.launchId, first: detail.messages.first?.id,
                            offset: detail.messagesStart, query: query, restart: restart)
        VStack(spacing: 6) {
            HStack {
                if let progress {
                    ProgressView().controlSize(.small)
                    Text("Searching · \(progress) earlier messages left")
                    Button("Stop") { request = nil; self.progress = nil }.fixedSize()
                } else if let history, history.remaining > 0 {
                    let search = Button("Search \(history.remaining) earlier messages") {
                        progress = history.remaining
                        request = UUID()
                    }.disabled(!space.ready || !space.data.current(detail.computerId) || space.detailError != nil)
                    if history.older.isEmpty { search }
                    else {
                        let hint = Text("The next batch replaces earlier results.").foregroundStyle(.secondary)
                        ViewThatFits(in: .horizontal) {
                            HStack { search; hint }
                            VStack(alignment: .leading, spacing: 3) { search; hint }
                        }
                    }
                } else if history != nil {
                    Text("End of history").foregroundStyle(.secondary)
                }
                Spacer()
                Button("Restart search", systemImage: "arrow.clockwise") { restart = UUID() }
                    .labelStyle(.iconOnly).help("Refresh the search snapshot")
            }.buttonStyle(.link).font(.caption).padding(.horizontal, 12)
            if let issue { FluidNotice(text: issue).padding(.horizontal, 12) }
            if let history {
                let results = history.loaded + history.older
                if results.isEmpty {
                    ScrollView {
                        VStack(spacing: 4) {
                            Label("No sent messages found", systemImage: "magnifyingglass").font(.headline)
                            if history.remaining > 0 { Text("Earlier messages remain to be searched.").font(.callout) }
                        }.foregroundStyle(.secondary).padding(8).frame(maxWidth: .infinity)
                    }.defaultScrollAnchor(.center, for: .alignment).scrollBounceBehavior(.basedOnSize)
                } else {
                    Transcript(messages: results, name: detail.engine, newestFirst: true)
                }
            } else if issue == nil {
                ProgressView("Searching loaded messages…").frame(maxHeight: .infinity)
            } else { Spacer() }
        }
        .task(id: anchor) {
            history = nil
            issue = nil
            request = nil
            progress = nil
            do {
                try await Task.sleep(for: .milliseconds(100))
                let initial = try await SentHistory.start(detail, owner: owner, query: query)
                guard !Task.isCancelled, space.selection == owner else { return }
                history = initial
            } catch {
                if !Task.isCancelled { issue = "The search window changed. Refresh the conversation and try again." }
            }
        }
        .task(id: request) {
            guard let id = request, let history else { return }
            defer { if request == id { progress = nil; request = nil } }
            issue = nil
            do {
                let batch = try await history.next(in: space, read: read) { remaining in
                    if request == id { progress = remaining }
                }
                guard !Task.isCancelled, request == id else { return }
                self.history = batch
            } catch {
                guard !Task.isCancelled, request == id, space.selection == owner else { return }
                issue = "Couldn’t search earlier messages. Refresh the conversation or restart the search."
            }
        }
    }
}
