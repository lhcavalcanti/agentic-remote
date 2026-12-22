import SwiftUI
import AgenticKit

struct MessageText: View {
    let text: String
    let markdown: Bool
    var oracle = false
    var mode: ReadingDocument.Mode = .document
    var collapsible = false
    var onBlocks: ((ReadingDocument) -> Void)?
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density
    @Environment(\.transcriptFragment) private var fragment
    @LocalState private var expanded = false
    @LocalState private var parsed: (source: Source, document: ReadingDocument)?

    private struct Source: Equatable {
        let text: String
        let mode: ReadingDocument.Mode
    }

    var body: some View {
        let limit = oracle ? 600 : 2_000
        let long = (!markdown || collapsible) && (text.prefix(limit + 1).count > limit ||
            text.prefix(limit).count(where: \.isNewline) >= (oracle ? 12 : 30))
        VStack(alignment: .leading, spacing: density.spacing(4)) {
            if mode == .conversation, !long || expanded, let kind = LocalDocument.wholeMessage(text) {
                LocalDocumentPreview(source: text, kind: kind, sourceFirst: !markdown || kind == .html)
            } else if markdown && (!long || expanded) {
                richText
            } else if let fragment {
                TranscriptText(fragment: fragment, text: AttributedString(long && !expanded ? String(text.prefix(4096)) : text),
                               size: density.size(14), separator: "\n",
                               lines: long && !expanded ? 12 : 0)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                Text(verbatim: text).textSelection(.enabled)
                    .lineLimit(long && !expanded ? (oracle ? 8 : 12) : nil)
                    .fixedSize(horizontal: false, vertical: true)
            }
            if long {
                Button { expanded.toggle() } label: {
                    Text(expanded ? "Show less" : "Show all").frame(minHeight: max(32, density.spacing(32)))
                }
                .buttonStyle(.link).font(.system(size: density.size(13), weight: .semibold))
            }
        }
        .font(.system(size: density.size(14))).lineHeight(.multiple(factor: 1.55))
        .foregroundStyle(Palette(scheme).text).tint(Palette(scheme).green)
    }

    private var richText: some View {
        let source = Source(text: text, mode: mode)
        return Group {
            if let parsed, parsed.source == source {
                ReadingBlocks(document: parsed.document)
            } else if let fragment, case .message = fragment.source, onBlocks != nil {
                TranscriptText(fragment: fragment.parsing(text), text: AttributedString(String(text.prefix(4_096))),
                               size: density.size(14), lines: 4)
                    .fixedSize(horizontal: false, vertical: true)
            } else {
                Text(verbatim: String(text.prefix(4_096))).textSelection(.enabled)
                    .lineLimit(onBlocks == nil ? nil : 4)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }.task(id: source) {
            guard parsed?.source != source else { return }
            #if DEBUG
            if ConnectedSweep.background, fragment?.block.message == "pending-middle", ConnectedSweep.holdMiddle {
                let token = UUID()
                ConnectedSweep.heldMiddle = (token, source.text)
                defer {
                    if ConnectedSweep.heldMiddle?.token == token { ConnectedSweep.heldMiddle = nil }
                }
                await ConnectedSweep.waitFor("release delayed Markdown") { Task.isCancelled || !ConnectedSweep.holdMiddle }
                guard !Task.isCancelled else { return }
            }
            #endif
            let document = await ReadingDocument.parse(source.text, mode: source.mode)
            guard !Task.isCancelled else { return }
            if let onBlocks, !document.blocks.isEmpty, fragment != nil || document.blocks.count > 1 { onBlocks(document) }
            else { parsed = (source, document) }
        }
    }
}

// The system disclosure adds its own row insets and sibling spacing. In the
// transcript the label owns the hit area and only the outer stack separates runs.
private struct ActivityDisclosure: DisclosureGroupStyle {
    static func binding(_ expanded: Binding<Bool>, fragment: TranscriptFragment?, group: Bool) -> Binding<Bool> {
        Binding(get: { expanded.wrappedValue }, set: { value in
            if !value, let fragment { fragment.selection.collapse(fragment, group: group) }
            expanded.wrappedValue = value
        })
    }

    func makeBody(configuration: Configuration) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Button { configuration.isExpanded.toggle() } label: {
                HStack(spacing: 4) {
                    Image(systemName: configuration.isExpanded ? "chevron.down" : "chevron.right")
                        .font(.system(size: 10, weight: .semibold)).frame(width: 12).accessibilityHidden(true)
                    configuration.label
                }.frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle())
            }.buttonStyle(.plain)
                .accessibilityValue(configuration.isExpanded ? "Expanded" : "Collapsed")
                .onKeyPress(keys: [.leftArrow, .rightArrow]) { key in
                    configuration.isExpanded = key.key == .rightArrow
                    return .handled
                }
            if configuration.isExpanded {
                configuration.content.padding(.leading, 16)
            }
        }
    }
}

struct ActivityFold: View {
    let row: ReadingRow
    let space: Workspace?
    let owner: Target?
    @LocalState private var expanded = false
    @Environment(\.transcriptFragment) private var fragment
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density

    var body: some View {
        let p = Palette(scheme)
        let disclosure = ActivityDisclosure.binding($expanded, fragment: fragment, group: true)
        VStack(alignment: .leading, spacing: 0) {
            if let parent = row.parent { ActivityRow(message: parent, space: space, owner: owner) }
            DisclosureGroup(isExpanded: disclosure) {
                ForEach(row.calls, id: \.id) { call in
                    ActivityRow(message: call, space: space, owner: owner)
                        .transformEnvironment(\.transcriptFragment) { $0?.call = .member(call.id) }
                }
            } label: {
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 8) {
                        if row.running != nil { ProgressView().controlSize(.mini).tint(p.green) }
                        else { Image(systemName: "terminal").accessibilityHidden(true) }
                        let color = row.failed > 0 ? p.danger : p.strongText
                        if let fragment {
                            TranscriptText(fragment: fragment.nested(.summary), text: AttributedString(row.summary), size: density.size(12.5),
                                           color: color, height: density.size(16), lines: 1, tap: { disclosure.wrappedValue.toggle() })
                                .help(row.summary)
                        } else {
                            Text(verbatim: row.summary).lineLimit(1).truncationMode(row.failed > 0 ? .middle : .tail)
                                .help(row.summary).foregroundStyle(color)
                        }
                        Spacer(minLength: 0)
                        if let duration = row.duration {
                            Text("\(duration, specifier: "%.1f") s").monospacedDigit().font(.caption)
                        }
                    }
                    if let running = row.running {
                        if let fragment {
                            TranscriptText(fragment: fragment.nested(.summary).forActivity(running, output: false), text: AttributedString(running.content),
                                           size: density.size(11), path: [1], separator: "\n", color: p.strongText,
                                           height: density.size(14), lines: 1, tap: { disclosure.wrappedValue.toggle() })
                        } else {
                            Text(verbatim: running.content).font(.caption).foregroundStyle(p.strongText).lineLimit(1)
                        }
                    }
                }
                .frame(minHeight: max(32, density.spacing(32))).contentShape(Rectangle())
                #if DEBUG
                .background {
                    if ConnectedSweep.measuringSpacing { WindowProbe(key: row.parent == nil ? row.id : "tool:nested") }
                }
                #endif
                .accessibilityElement(children: .combine)
            }
            .font(.system(size: density.size(12.5))).foregroundStyle(p.muted)
            .disclosureGroupStyle(ActivityDisclosure())
            .padding(.horizontal, 6)
            .padding(.leading, row.parent == nil ? 0 : 16)
            #if DEBUG
            .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
                if ConnectedSweep.measuringSpacing && row.parent?.id == "tool:g" && event.object as? String == "expandActivity" {
                    expanded = true
                }
            }
            #endif
        }
    }
}

struct ActivityRow: View {
    let message: Message
    let space: Workspace?
    let owner: Target?
    @LocalState private var expanded = false
    @LocalState private var result: Activity?
    @Environment(\.transcriptFragment) private var fragment
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.v2Density) private var density

    var body: some View {
        let p = Palette(scheme)
        let disclosure = ActivityDisclosure.binding($expanded, fragment: fragment, group: false)
        DisclosureGroup(isExpanded: disclosure) {
            VStack(alignment: .leading, spacing: 8) {
                if let text = message.activityResult, result?.result == nil {
                    ReadingCode(text: text, language: "Result", part: 1)
                }
                if let result {
                    Text(verbatim: result.toolName).font(.headline)
                    part("Arguments", result.arguments, 2)
                    part("Output", result.result, 3)
                    part("Error", result.error, 4)
                } else if let space, let owner, message.id.hasPrefix("tool:"),
                          let row = space.detail, space.data.capability(row)?.supportsActivityDetails == true {
                    Button("Load tool details") { loadDetails(space, owner) }
                        .disabled(space.busy || !space.ready)
                        #if DEBUG
                        .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
                            if ConnectedSweep.background, event.object as? String == "details:" + message.id {
                                loadDetails(space, owner)
                            }
                        }
                        #endif
                } else if message.activityResult == nil {
                    ReadingCode(text: message.content, language: message.role.capitalized, part: 1)
                }
            }.frame(maxWidth: .infinity, alignment: .leading)
        } label: {
            HStack(spacing: 8) {
                Image(systemName: message.role == "notice" ? "info.circle" : "terminal")
                    .accessibilityHidden(true)
                if let fragment {
                    TranscriptText(fragment: fragment.forActivity(message, output: false), text: AttributedString(message.content), size: density.size(12.5),
                                   color: p.strongText, height: density.size(16), lines: 2, tap: { disclosure.wrappedValue.toggle() })
                        .help(message.content)
                } else {
                    Text(verbatim: message.content).lineLimit(2).help(message.content)
                }
                Spacer(minLength: 0)
                if let status = message.activityStatus {
                    Text(verbatim: status.capitalized).font(.caption.weight(.semibold)).lineLimit(1)
                        .foregroundStyle(status == "failed" ? p.danger : status == "running" ? p.green : p.strongText)
                }
                if let duration = message.activityDurationMs, duration >= 0 {
                    Text("\(duration / 1000, specifier: "%.1f") s").font(.caption).monospacedDigit().lineLimit(1)
                }
            }
            .frame(minHeight: max(32, density.spacing(32))).contentShape(Rectangle())
            #if DEBUG
            .background {
                if ConnectedSweep.measuringSpacing { WindowProbe(key: message.id) }
            }
            #endif
        }.font(.system(size: density.size(12.5))).foregroundStyle(p.strongText)
            .disclosureGroupStyle(ActivityDisclosure())
            .environment(\.transcriptFragment, fragment?.forActivity(message, output: true))
            .padding(.horizontal, 6)
    }

    private func loadDetails(_ space: Workspace, _ owner: Target) {
        Task { [fragment] in
            guard let detail = await space.activity(owner, id: message.id) else { return }
            if detail.result != nil, let fragment {
                fragment.selection.collapse(fragment, group: false)
            }
            result = detail
        }
    }

    @ViewBuilder private func part(_ title: String, _ part: Activity.Part?, _ index: Int) -> some View {
        if let part {
            ReadingCode(text: part.text, language: title, part: index)
            if part.truncated == true { Text("Truncated by the hub") }
        }
    }
}
