import SwiftUI

struct V2ButtonStyle: ButtonStyle {
    enum Kind { case primary, secondary, quiet, icon }
    let kind: Kind
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.isFocused) private var focused
    @Environment(\.isEnabled) private var enabled
    @Environment(\.controlSize) private var size
    @LocalState private var hover = false

    init(_ kind: Kind = .secondary) { self.kind = kind }

    func makeBody(configuration: Configuration) -> some View {
        let p = Palette(scheme)
        let active = configuration.isPressed || (hover && enabled)
        let destructive = configuration.role == .destructive
        let primary = kind == .primary && !destructive
        let small = size == .small || size == .mini
        let height: CGFloat = small ? 26 : size == .large ? 39 : 32
        let color: Color = primary ? p.contrast : destructive ? p.danger : kind == .quiet ? p.strongText : p.text
        let fill: Color = primary ? p.accent : active ? p.soft : kind == .secondary ? p.raised : .clear
        let stroke: Color = destructive ? p.danger.opacity(0.6) : kind == .secondary ? p.strongLine : .clear
        let shape = RoundedRectangle(cornerRadius: small ? 7 : 9)
        configuration.label
            .font(.system(size: small ? 12 : 13, weight: primary ? .semibold : .medium))
            .foregroundStyle(color)
            .padding(.horizontal, kind == .icon ? 0 : small || kind == .quiet ? 8 : 13)
            .frame(minWidth: kind == .icon ? height : nil, minHeight: height)
            .background {
                shape.fill(fill)
                if primary && hover && enabled { shape.fill(.white.opacity(0.14)) }
            }
            .overlay(shape.strokeBorder(stroke))
            .overlay { if focused && enabled { shape.inset(by: -2).stroke(p.green, lineWidth: 2) } }
            .contentShape(shape)
            .opacity(!enabled ? 0.5 : configuration.isPressed ? 0.72 : 1)
            .onHover { hover = $0 }
    }
}

private struct V2Field: ViewModifier {
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.isFocused) private var focused
    @Environment(\.isEnabled) private var enabled
    func body(content: Content) -> some View {
        let p = Palette(scheme)
        content.padding(.horizontal, 10).padding(.vertical, 5)
            .frame(minWidth: 0, maxWidth: .infinity, minHeight: 34, alignment: .leading)
            .background(p.page, in: RoundedRectangle(cornerRadius: 9))
            .overlay(RoundedRectangle(cornerRadius: 9).strokeBorder(focused ? p.green : p.strongLine, lineWidth: focused ? 1.5 : 1))
            .contentShape(Rectangle()).opacity(enabled ? 1 : 0.6)
    }
}

private struct V2TextStyle: TextFieldStyle {
    func _body(configuration: TextField<_Label>) -> some View {
        configuration.textFieldStyle(.plain).modifier(V2Field())
    }
}

struct V2ToggleStyle: ToggleStyle {
    @Environment(\.v2Scheme) private var scheme
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        let p = Palette(scheme)
        Button {
            configuration.isOn.toggle()
        } label: {
            HStack(spacing: 9) {
                RoundedRectangle(cornerRadius: 4)
                    .fill(configuration.isOn ? p.accent : p.page)
                    .overlay(RoundedRectangle(cornerRadius: 4).strokeBorder(configuration.isOn ? p.accentDeep : p.strongLine))
                    .frame(width: 16, height: 16)
                    .overlay {
                        if configuration.isOn {
                            Image(systemName: "checkmark").font(.system(size: 11, weight: .bold)).foregroundStyle(p.contrast)
                        }
                    }
                configuration.label
            }.contentShape(Rectangle())
        }.buttonStyle(.plain).opacity(enabled ? 1 : 0.5)
            .accessibilityRepresentation { Toggle(isOn: configuration.$isOn) { configuration.label }.toggleStyle(.checkbox) }
    }
}

struct V2Badge: View {
    let text: String
    @Environment(\.v2Scheme) private var scheme
    init(_ text: String) { self.text = text }
    var body: some View {
        let p = Palette(scheme)
        Text(verbatim: text).font(.system(size: 11.5, weight: .semibold))
            .lineLimit(1).foregroundStyle(p.green).padding(.horizontal, 6).padding(.vertical, 3)
            .background(p.accent.opacity(0.08), in: RoundedRectangle(cornerRadius: 5))
            .overlay(RoundedRectangle(cornerRadius: 5).strokeBorder(p.accent.opacity(0.42)))
    }
}

struct V2Tabs<Value: Hashable>: View {
    let options: [Value]
    @Binding var selection: Value
    let label: (Value) -> String
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        HStack(spacing: 4) {
            ForEach(options, id: \.self) { item in
                let on = selection == item
                Button {
                    selection = item
                } label: {
                    Text(verbatim: label(item)).font(.system(size: 12.5, weight: .medium))
                        .lineLimit(1).minimumScaleFactor(0.85).padding(.horizontal, 6)
                        .frame(minWidth: 0, maxWidth: .infinity, minHeight: 28)
                        .foregroundStyle(on ? p.text : p.muted)
                        .background(on ? p.soft : .clear, in: RoundedRectangle(cornerRadius: 7))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : [])
            }
        }.padding(4).background(p.page, in: RoundedRectangle(cornerRadius: 10))
            .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.line))
    }
}

struct V2Card<Content: View>: View {
    let title: String
    var badge: String?
    @ViewBuilder var content: () -> Content
    @Environment(\.v2Scheme) private var scheme
    var body: some View {
        let p = Palette(scheme)
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 9) {
                Text(verbatim: title).font(.system(size: 14, weight: .semibold)).accessibilityAddTraits(.isHeader)
                if let badge { V2Badge(badge) }
            }
            content()
        }.frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
            .padding(16).background(p.panel, in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(p.line))
    }
}

private struct V2Surface: ViewModifier {
    @Environment(\.v2Scheme) private var scheme
    func body(content: Content) -> some View {
        let p = Palette(scheme)
        content.foregroundStyle(p.text).tint(p.green)
            .background(p.panel).buttonStyle(V2ButtonStyle())
            .textFieldStyle(V2TextStyle()).toggleStyle(V2ToggleStyle())
            .scrollContentBackground(.hidden)
    }
}

extension View {
    func v2Field() -> some View { modifier(V2Field()) }
    func v2Surface() -> some View { modifier(V2Surface()) }

    func v2Confirm(_ title: String, message: String, presented: Binding<Bool>, action: String,
                   destructive: Bool = false, perform: @escaping () -> Void) -> some View {
        disabled(presented.wrappedValue).accessibilityHidden(presented.wrappedValue)
            .overlay {
                if presented.wrappedValue {
                    V2Confirmation(title: title, message: message, action: action, destructive: destructive,
                                   presented: presented, perform: perform)
                }
            }
    }
}

private struct V2Confirmation: View {
    let title, message, action: String
    let destructive: Bool
    @Binding var presented: Bool
    let perform: () -> Void
    @Environment(\.v2Scheme) private var scheme
    @FocusState private var cancelFocused: Bool

    var body: some View {
        let p = Palette(scheme)
        ZStack {
            Color.black.opacity(0.42)
            VStack(alignment: .leading, spacing: 16) {
                let info = VStack(alignment: .leading, spacing: 10) {
                    Text(verbatim: title).font(.title3.weight(.semibold))
                    Text(verbatim: message).foregroundStyle(p.strongText).textSelection(.enabled)
                }.frame(maxWidth: .infinity, alignment: .leading)
                ViewThatFits(in: .vertical) {
                    info.fixedSize(horizontal: false, vertical: true)
                    ScrollView { info }
                }
                HStack {
                    Spacer()
                    Button("Cancel", role: .cancel) { presented = false }
                        .keyboardShortcut(.cancelAction).focused($cancelFocused)
                        .sampleFrame("v2Cancel")
                    Button(action, role: destructive ? .destructive : nil) {
                        guard presented else { return }
                        perform()
                        presented = false
                    }.buttonStyle(V2ButtonStyle(.primary)).sampleFrame("v2Approve")
                }
            }.padding(18).frame(maxWidth: 430).v2Surface()
                .clipShape(RoundedRectangle(cornerRadius: 14))
                .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(p.strongLine))
                .shadow(color: .black.opacity(0.3), radius: 18).padding(16)
                .onAppear { cancelFocused = true }
        }
    }
}
