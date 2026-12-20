import AgenticKit
import HubWeb
import SwiftUI

struct AppearanceSettings: View {
    let desk: Desk
    @Environment(SettingsPresentation.self) private var presentation
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var accentError: String?

    var body: some View {
        let p = Palette(scheme)
        let shared = desk.sharedAccentSettings
        let current = shared?.values.syncedAccent ?? desk.appearance.accent
        V2Card(title: "Accent color", badge: shared == nil ? "This Mac" : "Synced") {
            Text(shared != nil ? "Changes apply to every device on this hub." :
                 desk.layoutDefaults == nil ? "This accent applies only to this preview." :
                 "Saved for this profile and hub on this Mac. Local changes won’t be uploaded when you connect.")
                .font(.callout).foregroundStyle(p.muted).fixedSize(horizontal: false, vertical: true)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 8) {
                ForEach(V2Accent.allCases, id: \.self) { accent in
                    choice(accent, current: current, name: "accent", select: { selectAccent(accent, base: shared) }) {
                        let color = Color(rgb: accent.colors.fill)
                        Circle().fill(color).frame(width: 14, height: 14)
                            .overlay(Circle().strokeBorder(.white.opacity(0.28), lineWidth: 2))
                            .overlay(Circle().inset(by: -1).stroke(color.opacity(0.22), lineWidth: 2))
                    }
                }
            }
            .disabled(shared != nil && !desk.space.canAdminister)
            if let accentError, accentError == desk.space.actionError { Notice(text: accentError) }
        }
        V2Card(title: "Oracle avatar", badge: "This Mac") {
            HStack(spacing: 8) {
                ForEach(OracleAvatar.allCases, id: \.self) { avatar in
                    choice(avatar, current: desk.appearance.avatar, name: "avatar", select: { desk.appearance.avatar = avatar }) {
                        PixelFace(status: "idle", size: 32, avatar: avatar).accessibilityHidden(true)
                    }
                }
            }
        }
        V2Card(title: "Text density", badge: "This Mac") {
            HStack(spacing: 8) {
                ForEach(TextDensity.allCases, id: \.self) { density in
                    choice(density, current: desk.appearance.density, name: "density", select: { desk.appearance.density = density }) {
                        EmptyView()
                    }
                }
            }
            let density = desk.appearance.density
            Text("Adjusts text and spacing in conversations and reading views.")
                .font(.system(size: density.size(14))).lineSpacing(density.spacing(4))
                .foregroundStyle(p.strongText).fixedSize(horizontal: false, vertical: true)
        }
    }

    private func selectAccent(_ choice: V2Accent, base: HubSettings?) {
        accentError = nil
        guard let base else {
            guard desk.sharedAccentSettings == nil else { return }
            desk.appearance.accent = choice
            return
        }
        let space = desk.space
        let epoch = space.epoch
        let ticket = desk.session.ticket
        let scope = presentation.scope
        Task {
            guard scope == presentation.scope, ticket == desk.session.ticket, epoch == space.epoch,
                  space.canAdminister, desk.sharedAccentSettings?.revision == base.revision else { return }
            let saved = await space.changeSetting(.accent(choice), base: base, epoch: epoch)
            guard ticket == desk.session.ticket, epoch == space.epoch else { return }
            if saved, desk.sharedAccentSettings?.values.syncedAccent == choice {
                // Keep a confirmed choice available offline, never queue a local edit for upload.
                desk.appearance.accent = choice
            } else if scope == presentation.scope {
                accentError = space.actionError
            }
        }
    }

    private func choice<Option: RawRepresentable & Equatable, Mark: View>(
        _ value: Option, current: Option, name: String, select: @escaping () -> Void, @ViewBuilder mark: () -> Mark
    ) -> some View where Option.RawValue == String {
        let ticket = desk.session.ticket
        let scope = presentation.scope
        let selected = current == value
        let title = value.rawValue.capitalized
        return Button {
            guard !selected, desk.session.ticket == ticket, scope == presentation.scope else { return }
            select()
        } label: {
            HStack(spacing: 8) {
                mark()
                Text(verbatim: title).font(.system(size: 12, weight: .semibold))
                Spacer(minLength: 0)
                Image(systemName: "checkmark").font(.system(size: 12, weight: .bold)).opacity(selected ? 1 : 0)
            }.padding(.horizontal, 10).padding(.vertical, 8)
                .frame(maxWidth: .infinity, minHeight: 34).contentShape(Rectangle())
        }
        .buttonStyle(AppearanceChoiceStyle(selected: selected))
        .accessibilityLabel("\(title) \(name)")
        .accessibilityIdentifier("appearance.\(name).\(value.rawValue)")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

private struct AppearanceChoiceStyle: ButtonStyle {
    let selected: Bool
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.isFocused) private var focused
    @Environment(\.isEnabled) private var enabled
    @LocalState private var hover = false

    func makeBody(configuration: Configuration) -> some View {
        let p = Palette(scheme)
        let shape = RoundedRectangle(cornerRadius: 10)
        let border = focused ? p.green : selected ? p.accent.opacity(0.42) : hover ? p.strongLine : p.line
        configuration.label
            .foregroundStyle(selected || hover ? p.text : p.strongText)
            .background(selected ? p.accent.opacity(0.08) : p.soft, in: shape)
            .overlay(shape.strokeBorder(border, lineWidth: focused ? 2 : 1))
            .opacity(!enabled ? 0.5 : configuration.isPressed ? 0.75 : 1)
            .onHover { hover = $0 }
    }
}
