import SwiftUI
import AgenticKit
#if os(iOS)
import SafariServices
#endif

// The command-line SDK exposes the property wrapper without the newer macro plug-in.
typealias PhoneState<Value> = SwiftUI.State<Value>

extension Color {
    init(hex: Int) {
        self.init(.sRGB, red: Double(hex >> 16) / 255, green: Double((hex >> 8) & 255) / 255,
                  blue: Double(hex & 255) / 255)
    }
}

enum Accent: String, CaseIterable {
    case agentic = "Agentic", ocean = "Ocean", violet = "Violet", ember = "Ember", rose = "Rose", teal = "Teal"

    var colors: (bright: Int, ink: Int) {
        switch self {
        case .agentic: (0xb8f36b, 0x40691f)
        case .ocean: (0x6eb7ff, 0x1c5d96)
        case .violet: (0xad92ff, 0x6044ac)
        case .ember: (0xff9c64, 0x994413)
        case .rose: (0xff83b6, 0x9a305c)
        case .teal: (0x63d6c0, 0x10695c)
        }
    }
}

struct Graphite {
    let dark: Bool
    let choice: Accent
    var page: Color { Color(hex: dark ? 0x181d24 : 0xf5f7f9) }
    var panel: Color { Color(hex: dark ? 0x202731 : 0xffffff) }
    var raised: Color { Color(hex: dark ? 0x303b49 : 0xe8edf3) }
    var line: Color { Color(hex: dark ? 0x414f60 : 0xd3dbe3) }
    var ink: Color { Color(hex: dark ? 0xedf1f7 : 0x202730) }
    var muted: Color { Color(hex: dark ? 0xa3afbf : 0x596675) }
    var accent: Color { Color(hex: dark ? choice.colors.bright : choice.colors.ink) }
    var fill: Color { Color(hex: choice.colors.bright) }
    var amber: Color { Color(hex: dark ? 0xf2c96d : 0x876309) }
    var blue: Color { Color(hex: dark ? 0x83b5ff : 0x315ea7) }
    static let lime = Color(hex: 0xb8f36b)
    static let black = Color(hex: 0x111a16)
}

@propertyWrapper struct Theme: DynamicProperty {
    @Environment(\.colorScheme) private var scheme
    @AppStorage("phoneAccent") private var accent = Accent.agentic
    var wrappedValue: Graphite { Graphite(dark: scheme == .dark, choice: accent) }
}

struct OrbitTile: View {
    var size: CGFloat = 36
    var body: some View {
        Canvas { context, bounds in
            context.translateBy(x: bounds.width / 2, y: bounds.height / 2)
            context.scaleBy(x: bounds.width / 840, y: -bounds.height / 840)
            context.rotate(by: .radians(.pi / 5.5))
            let lime = GraphicsContext.Shading.color(Graphite.lime)
            context.stroke(Path(ellipseIn: CGRect(x: -232, y: -232, width: 464, height: 464)), with: lime, lineWidth: 51)
            context.stroke(Path(ellipseIn: CGRect(x: -346, y: -96, width: 692, height: 192)), with: lime, lineWidth: 29)
            context.fill(Path(ellipseIn: CGRect(x: 172, y: 13, width: 116, height: 116)), with: lime)
            context.fill(Path(ellipseIn: CGRect(x: -42, y: -42, width: 84, height: 84)), with: lime)
        }
        .frame(width: size, height: size)
        .background(LinearGradient(colors: [Color(hex: 0x2e404d), Color(hex: 0x0c131b)],
                                   startPoint: .topLeading, endPoint: .bottomTrailing),
                    in: RoundedRectangle(cornerRadius: size * 0.23))
        .accessibilityHidden(true)
    }
}

struct Robot: View {
    var size: CGFloat = 48
    var working = false
    @Environment(\.accessibilityReduceMotion) private var still
    var body: some View {
        TimelineView(.animation(minimumInterval: 0.65, paused: still || !working)) { clock in
            let glance = !still && working && Int(clock.date.timeIntervalSince1970 / 0.65).isMultiple(of: 2)
            Canvas { context, bounds in
                let cell = bounds.width / 16
                func rect(_ x: Int, _ y: Int, _ w: Int, _ h: Int, _ color: Color = Graphite.lime) {
                    context.fill(Path(CGRect(x: CGFloat(x) * cell, y: CGFloat(y) * cell,
                                             width: CGFloat(w) * cell, height: CGFloat(h) * cell)), with: .color(color))
                }
                rect(7, 1, 2, 3); rect(6, 0, 4, 2)
                rect(3, 4, 10, 10); rect(2, 5, 12, 8)
                rect(0, 7, 1, 4); rect(15, 7, 1, 4)
                rect(4, 6, 8, 5, Graphite.black); rect(3, 7, 10, 3, Graphite.black)
                for x in [5, 9] { rect(x + (glance ? 1 : 0), 8, 2, 2) }
                rect(7, 12, 2, 1, Graphite.black)
                rect(4, 14, 2, 1); rect(10, 14, 2, 1)
            }
        }
        .frame(width: size, height: size)
        .padding(size / 5)
        .background(Graphite.black, in: RoundedRectangle(cornerRadius: size * 0.35))
        .accessibilityHidden(true)
    }
}

struct Press: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var still
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .contentShape(Rectangle())
            .opacity(configuration.isPressed ? 0.7 : 1)
            .scaleEffect(!still && configuration.isPressed ? 0.975 : 1)
            .animation(still ? nil : .snappy(duration: 0.16), value: configuration.isPressed)
    }
}

struct Panel: ViewModifier {
    @Theme private var theme
    func body(content: Content) -> some View {
        let edge = RoundedRectangle(cornerRadius: 16, style: .continuous)
        content.frame(maxWidth: .infinity, alignment: .leading).padding(14)
            .background(theme.panel, in: edge).overlay(edge.strokeBorder(theme.line, lineWidth: 0.7))
    }
}

struct ActionLabel: View {
    let title: String
    let symbol: String
    var primary = false
    @Theme private var theme
    var body: some View {
        Label(title, systemImage: symbol).font(.callout.weight(.semibold))
            .foregroundStyle(primary ? Graphite.black : theme.accent)
            .padding(.horizontal, 12).frame(maxWidth: .infinity, minHeight: 46)
            .background(primary ? theme.fill : theme.accent.opacity(0.10), in: RoundedRectangle(cornerRadius: 13))
    }
}

struct Notice: View {
    let text: String
    @Theme private var theme
    var body: some View {
        Label(text, systemImage: "exclamationmark.circle")
            .font(.callout).foregroundStyle(theme.amber)
            .fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct SourceTag: View {
    let phone: PhoneModel
    @Theme private var theme
    var body: some View {
        #if DEBUG && targetEnvironment(simulator)
        let fixture = phone.space.isSample
        let name = fixture ? "Offline demo" : phone.profiles.active.name
        let icon = fixture ? "airplane" : "lock.shield"
        let tint = fixture ? theme.amber : theme.accent
        #else
        let name = phone.profiles.active.name
        let icon = "lock.shield"
        let tint = theme.accent
        #endif
        HStack(spacing: 6) {
            Image(systemName: icon).font(.system(size: 15)).accessibilityHidden(true)
            Text(name)
        }
            .font(.caption.weight(.semibold)).foregroundStyle(tint)
            .padding(.horizontal, 10).padding(.vertical, 6)
            .background(tint.opacity(0.1), in: Capsule())
    }
}

struct BrowserLink: View {
    let phone: PhoneModel
    var title = "Open hub in Safari"
    var primary = false
    var body: some View {
        if phone.browserURL != nil {
            Button(action: phone.openSafari) {
                ActionLabel(title: title, symbol: "safari", primary: primary)
            }
        }
    }
}

#if os(iOS)
// Safari owns the whole web session. No app script, redirect interception or cookie transfer.
struct HubSafari: UIViewControllerRepresentable {
    let url: URL
    @Environment(\.dismiss) private var dismiss

    init(url: URL) { self.url = url }

    func makeCoordinator() -> Coordinator { Coordinator(dismiss: dismiss) }

    func makeUIViewController(context: Context) -> SFSafariViewController {
        let controller = SFSafariViewController(url: url)
        controller.dismissButtonStyle = .done
        controller.delegate = context.coordinator
        return controller
    }

    func updateUIViewController(_ controller: SFSafariViewController, context: Context) {}

    @MainActor final class Coordinator: NSObject, @MainActor SFSafariViewControllerDelegate {
        let dismiss: DismissAction
        init(dismiss: DismissAction) { self.dismiss = dismiss }
        func safariViewControllerDidFinish(_ controller: SFSafariViewController) { dismiss() }
    }
}
#endif
