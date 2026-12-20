import AgenticKit
import SwiftUI

private enum SettingsPageVisible: EnvironmentKey {
    static let defaultValue = true
}

extension EnvironmentValues {
    var settingsPageVisible: Bool {
        get { self[SettingsPageVisible.self] }
        set { self[SettingsPageVisible.self] = newValue }
    }
}

// One owner for confirmations, outside the scrolling cards and the compact/regular split.
@MainActor @Observable
final class SettingsPresentation {
    var pending: HubAdminConfirmation?
    var schedulerSupported: Bool?
    private(set) var scope = UUID()

    func reset() {
        pending = nil
        scope = UUID()
    }
}

struct SettingsEdits: PreferenceKey {
    static let defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) {
        let edited = nextValue()
        value = value || edited
    }
}

struct SettingsConfirmation: View {
    let change: HubAdminConfirmation
    let space: Workspace
    @Environment(SettingsPresentation.self) private var presentation
    @Environment(\.v2Scheme) private var scheme
    @FocusState private var cancelFocused: Bool

    var body: some View {
        let palette = Palette(scheme)
        let epoch = space.epoch
        let scope = presentation.scope
        ZStack {
            Color.black.opacity(0.35)
            VStack(alignment: .leading, spacing: 16) {
                ViewThatFits(in: .vertical) {
                    message.fixedSize(horizontal: false, vertical: true)
                    ScrollView { message }
                }
                HStack {
                    Spacer(minLength: 0)
                    Button("Cancel", role: .cancel) { presentation.pending = nil }
                        .keyboardShortcut(.cancelAction).focused($cancelFocused)
                    Button(change.button, role: change.destructive ? .destructive : nil) {
                        guard presentation.pending?.id == change.id else { return }
                        presentation.pending = nil
                        Task {
                            guard presentation.scope == scope, epoch == space.epoch,
                                  !change.requiresHub || space.canAdminister else { return }
                            await change.perform()
                        }
                    }.buttonStyle(V2ButtonStyle(.primary))
                        .disabled(change.requiresHub && !space.canAdminister)
                }
            }
            .padding(20).frame(maxWidth: 440)
            .background(palette.panel, in: RoundedRectangle(cornerRadius: 15))
            .overlay(RoundedRectangle(cornerRadius: 15).strokeBorder(palette.strongLine))
            .shadow(color: .black.opacity(0.25), radius: 18, y: 7)
            .padding(20).accessibilityElement(children: .contain)
            .onAppear { cancelFocused = true }
        }
    }

    private var message: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 10) {
                BrandTile(size: 28)
                Text(verbatim: change.title).font(.title3.weight(.semibold))
            }
            Text(verbatim: change.message).foregroundStyle(Palette(scheme).strongText).textSelection(.enabled)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct SettingsChoice<Value: Hashable>: View {
    let title: String
    @Binding var selection: Value
    let options: [Value]
    let display: (Value) -> String
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var expanded = false
    @LocalState private var filter = ""

    var body: some View {
        let palette = Palette(scheme)
        let name = display(selection)
        VStack(alignment: .leading, spacing: 5) {
            Text(verbatim: title).font(.callout.weight(.medium)).accessibilityHidden(true)
            Button { filter = ""; expanded = true } label: {
                HStack(spacing: 8) {
                    Text(verbatim: name).lineLimit(1).truncationMode(.middle)
                        .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                    Image(systemName: "chevron.down").font(.caption).foregroundStyle(palette.muted)
                }.v2Field()
            }.buttonStyle(.plain).accessibilityLabel(title).accessibilityValue(name).help(name)
                .disabled(options.isEmpty)
                .popover(isPresented: $expanded, arrowEdge: .bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(verbatim: title).font(.headline).padding(.horizontal, 6)
                        if options.count > 8 { TextField("Filter options", text: $filter) }
                        let matches = options.filter { filter.isEmpty || display($0).localizedCaseInsensitiveContains(filter) }
                        ScrollView {
                            VStack(alignment: .leading, spacing: 2) {
                                if matches.isEmpty { Text("No matches").foregroundStyle(palette.muted) }
                                ForEach(matches, id: \.self) { option in
                                    let active = selection == option
                                    Button {
                                        expanded = false
                                        if !active { selection = option }
                                    } label: {
                                        HStack(spacing: 8) {
                                            Text(verbatim: display(option)).fixedSize(horizontal: false, vertical: true)
                                            Spacer(minLength: 0)
                                            if active { Image(systemName: "checkmark").foregroundStyle(palette.green) }
                                        }.padding(8).background(active ? palette.soft : .clear, in: RoundedRectangle(cornerRadius: 8))
                                            .contentShape(Rectangle())
                                    }.buttonStyle(.plain).accessibilityAddTraits(active ? .isSelected : [])
                                }
                            }
                        }.frame(height: min(300, max(52, CGFloat(options.count) * 43)))
                            .scrollBounceBehavior(.basedOnSize)
                    }.padding(10).frame(width: 320).v2Surface()
                }
                .onChange(of: options) { expanded = false }
        }.frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
    }
}

struct SettingsDisclosure<Content: View>: View {
    let title: String
    var reveal = false
    @ViewBuilder let content: () -> Content
    @LocalState private var expanded = false
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Button { expanded.toggle() } label: {
                HStack(spacing: 8) {
                    Image(systemName: expanded ? "chevron.down" : "chevron.right")
                        .font(.system(size: 11, weight: .semibold)).foregroundStyle(Palette(scheme).muted)
                        .frame(width: 15)
                    Text(verbatim: title).fontWeight(.medium)
                    Spacer(minLength: 0)
                }.frame(minHeight: 30).contentShape(Rectangle())
            }.buttonStyle(.plain).accessibilityLabel(title)
                .accessibilityValue(expanded ? "Expanded" : "Collapsed")
            if expanded { content() }
        }.onChange(of: reveal, initial: true) { if reveal { expanded = true } }
    }
}
