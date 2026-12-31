import AgenticKit
import SwiftUI

struct OraclePage: View {
    let phone: PhoneModel
    let visit: UUID
    let typing: Bool
    let open: (Key) -> Void
    @Environment(\.dynamicTypeSize) private var type
    @PhoneState private var today = false
    @PhoneState private var pending: Key?
    @Theme private var theme

    var body: some View {
        let space = phone.space
        let oracle = space.oracle
        VStack(spacing: 4) {
          if !(type.isAccessibilitySize && typing) {
            Button {
                space.interruptVoice()
                today = true
            } label: {
                HStack {
                    Label {
                        Text("Today")
                    } icon: {
                        Image(systemName: "calendar").font(.system(size: 22))
                    }.font(.headline).foregroundStyle(theme.accent)
                    Spacer()
                    if space.ready {
                        let needs = phone.today(.needs).count
                        if type.isAccessibilitySize {
                            HStack(spacing: 5) {
                                Image(systemName: "exclamationmark.circle.fill").font(.system(size: 20))
                                Text("\(needs)").font(.caption.bold())
                            }
                            .foregroundStyle(theme.amber).accessibilityElement(children: .combine)
                            .accessibilityLabel("\(needs) need you, \(phone.today(.working).count) working")
                        } else {
                            Text("\(needs) \(needs == 1 ? "needs" : "need") you · \(phone.today(.working).count) working")
                                .font(.subheadline.weight(.medium))
                        }
                    } else if type.isAccessibilitySize {
                        Image(systemName: "wifi.slash").font(.system(size: 22)).accessibilityLabel("Offline")
                    } else { Text("Refresh activity") }
                    Image(systemName: "chevron.up").font(.system(size: 16)).foregroundStyle(theme.muted)
                }.modifier(Panel())
            }.padding(.horizontal, 16)
          }
            ScrollViewReader { scroll in
              ScrollView {
                LazyVStack(alignment: .leading, spacing: 20) {
                    if let issue = space.oracleError ?? oracle?.unavailableReason {
                        Notice(text: issue)
                        BrowserLink(phone: phone)
                    }
                    if let oracle {
                        if oracle.available && oracle.messages.isEmpty {
                            Text("What would you like to know?").font(.title2.bold())
                            Button("What needs my attention?") {
                                if space.draft(space.oracleTarget).isEmpty {
                                    space.edit("What needs my attention?", for: space.oracleTarget)
                                }
                            }.frame(minHeight: 44).disabled(!space.draft(space.oracleTarget).isEmpty || space.voice != nil)
                        }
                        ForEach(oracle.messages) { message in
                            VStack(alignment: .leading, spacing: 20) {
                                if message.id != oracle.streaming?.messageId {
                                    Turn(message: message, assistant: "Oracle")
                                }
                                if message.id == oracle.messages.last?.id {
                                    tail(oracle.streaming?.content)
                                }
                            }
                        }
                    }
                    if oracle?.messages.isEmpty != false { tail(oracle?.streaming?.content) }
                }
                .padding(.horizontal, 18).padding(.vertical, 12)
              }
              .defaultScrollAnchor(.bottom, for: .initialOffset)
              .scrollDismissesKeyboard(.interactively)
              .refreshable { await space.refresh() }
              .modifier(FollowLatest(scroll: scroll, destination: oracle?.messages.last?.id ?? "latest"))
            }
            if oracle?.available == true {
                PhoneComposer(space: space, target: space.oracleTarget, current: { phone.visit == visit })
            }
        }
        .onAppear { if phone.visit == visit { space.oracleVisible = true } }
        .onDisappear { if phone.visit == visit { space.oracleVisible = false } }
        .sheet(isPresented: $today, onDismiss: {
            if let pending { open(pending); self.pending = nil }
        }) {
            Today(phone: phone) { key in
                pending = key
                today = false
            }
            .presentationDetents(type.isAccessibilitySize ? [.large] : [.medium, .large]).presentationDragIndicator(.visible)
        }
    }

    // Keep the live text and its anchor in the same lazy row. A short viewport
    // can otherwise mount only an empty spacer while the live turn changes height.
    private func tail(_ text: String?) -> some View {
        VStack(alignment: .leading, spacing: 20) {
            if let text { PhoneDocument(source: text, streaming: true) }
            Color.clear.frame(height: 1)
        }.id("latest")
    }
}

private struct Today: View {
    let phone: PhoneModel
    let open: (Key) -> Void
    @Environment(\.dismiss) private var dismiss
    @Theme private var theme
    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 12) {
                    SourceTag(phone: phone)
                    Text("Current sessions on responding computers.").font(.footnote).foregroundStyle(theme.muted)
                    if !phone.space.ready {
                        Notice(text: "Current activity is unavailable. Pull down to refresh.")
                    } else {
                        ForEach([AgenticKit.Filter.needs, .working, .unread], id: \.self) { filter in
                            let rows = phone.today(filter)
                            Text("\(filter.rawValue) · \(rows.count)").font(.headline).accessibilityAddTraits(.isHeader)
                            ForEach(rows, id: \.key) { row in
                                VStack(alignment: .leading, spacing: 0) {
                                    Text(row.computerName).font(.caption.bold()).foregroundStyle(theme.muted)
                                        .padding(.leading, 12).padding(.top, 10)
                                    SessionButton(row: row, space: phone.space) { open(row.key) }
                                }.background(theme.panel, in: RoundedRectangle(cornerRadius: 14))
                            }
                        }
                    }
                }.padding(16)
            }
            .refreshable { await phone.space.refresh() }
            .background(theme.page).navigationTitle("Today")
            .toolbar { Button("Done") { dismiss() } }
        }
    }
}
