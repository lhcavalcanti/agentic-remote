import SwiftUI
import AgenticKit

// The 27 SDK exports both forms; Command Line Tools ship the wrapper but not the macro plug-in.
typealias LocalState<Value> = SwiftUI.State<Value>

extension Color {
    init(rgb: Int) {
        self.init(.sRGB, red: Double(rgb >> 16) / 255, green: Double((rgb >> 8) & 255) / 255,
                  blue: Double(rgb & 255) / 255)
    }
}

extension V2Accent {
    var colors: (fill: Int, deep: Int, contrast: Int) {
        switch self {
        case .agentic: (0xb8f36b, 0x93cb4f, 0x11130e)
        case .ocean: (0x6eb7ff, 0x4a93dc, 0x0b1824)
        case .violet: (0xad92ff, 0x8d6ce5, 0x140f22)
        case .ember: (0xff9c64, 0xd97945, 0x211108)
        case .rose: (0xff83b6, 0xd86092, 0x250d17)
        case .teal: (0x63d6c0, 0x43b7a2, 0x071d19)
        }
    }
}

struct Palette {
    let dark: Bool
    let accent, accentDeep, contrast, green: Color

    init(_ scheme: V2Scheme) {
        self.init(scheme.colorScheme, accent: scheme.accent)
    }

    init(_ scheme: ColorScheme, accent choice: V2Accent = .agentic) {
        dark = scheme == .dark
        let colors = choice.colors
        accent = Color(rgb: colors.fill)
        accentDeep = Color(rgb: colors.deep)
        contrast = Color(rgb: colors.contrast)
        // Existing call sites use green for the readable accent. V2 light mixes in sRGB, not linear RGB.
        func mix(_ shift: Int) -> Double {
            let component = Double((colors.fill >> shift) & 255)
            let base = Double((0x24332d >> shift) & 255)
            return (component * 0.35 + base * 0.65) / 255
        }
        green = dark ? accent : Color(.sRGB, red: mix(16), green: mix(8), blue: mix(0))
    }

    var page: Color { Color(rgb: dark ? 0x181d24 : 0xf5f7f9) }
    var rail: Color { Color(rgb: dark ? 0x12171d : 0xf0f3f6) }
    var panel: Color { Color(rgb: dark ? 0x202731 : 0xffffff) }
    var raised: Color { Color(rgb: dark ? 0x28323e : 0xf3f6f9) }
    var soft: Color { Color(rgb: dark ? 0x303b49 : 0xe8edf3) }
    var strongLine: Color { Color(rgb: dark ? 0x536276 : 0xa5b0bf) }
    var strongText: Color { Color(rgb: dark ? 0xc5cfdd : 0x3c4959) }
    var danger: Color { Color(rgb: dark ? 0xef816f : 0xad4034) }
    var text: Color { Color(rgb: dark ? 0xedf1f7 : 0x202730) }
    var line: Color { Color(rgb: dark ? 0x374251 : 0xdce2e9) }
    var amber: Color { Color(rgb: dark ? 0xf2c96d : 0x876309) }
    var blue: Color { Color(rgb: dark ? 0x83b5ff : 0x315ea7) }
    var task: Color { Color(rgb: dark ? 0x6ea8fe : 0x315ea7) }
    var muted: Color { Color(rgb: dark ? 0xa3afbf : 0x596675) }
    static let lime = Color(rgb: V2Accent.agentic.colors.fill)

    func tone(for computer: String) -> Color {
        let tones = [0x55bfa7, 0x9b8afb, 0xe7a45f, 0x62b2e6, 0xe584af, 0xb8c875]
        let hash = computer.utf8.reduce(0) { ($0 * 31 + Int($1)) % tones.count }
        return Color(rgb: tones[hash])
    }
}

struct Orbit: View {
    var size: CGFloat = 18
    var body: some View {
        Canvas { context, _ in
            context.translateBy(x: size / 2, y: size / 2)
            context.scaleBy(x: size / 730, y: -size / 730)
            context.rotate(by: .radians(.pi / 5.5))
            context.stroke(Path(ellipseIn: CGRect(x: -232, y: -232, width: 464, height: 464)), with: .foreground, lineWidth: 51)
            context.stroke(Path(ellipseIn: CGRect(x: -346, y: -96, width: 692, height: 192)), with: .foreground, lineWidth: 29)
            context.fill(Path(ellipseIn: CGRect(x: 172, y: 13, width: 116, height: 116)), with: .foreground)
            context.fill(Path(ellipseIn: CGRect(x: -42, y: -42, width: 84, height: 84)), with: .foreground)
        }.frame(width: size, height: size).accessibilityHidden(true)
    }
}

struct BrandTile: View {
    var size: CGFloat = 32
    var body: some View {
        Orbit(size: size * 0.88).foregroundStyle(Palette.lime)
            .frame(width: size, height: size)
            .background(LinearGradient(colors: [Color(rgb: 0x2e404d), Color(rgb: 0x0c131b)],
                                       startPoint: .topLeading, endPoint: .bottomTrailing),
                        in: RoundedRectangle(cornerRadius: size * 0.23))
            .overlay(RoundedRectangle(cornerRadius: size * 0.23).stroke(.white.opacity(0.18), lineWidth: 0.7))
            .accessibilityHidden(true)
    }
}

extension Session {
    var stateName: String {
        if status == "error" { return "Error" }
        if needsYou { return "Needs you" }
        return status == "running" ? "Working" : status == "idle" ? "Idle" : status.capitalized
    }
    var symbol: String {
        if needsYou { return "exclamationmark.circle.fill" }
        return status == "running" ? "circle.dotted" : "checkmark.circle"
    }
    func tone(_ p: Palette) -> Color { needsYou ? p.amber : status == "running" ? p.blue : p.muted }
}

struct TimeLabel: View {
    let stamp: String
    var relative = false
    var body: some View {
        if let date = try? Date(stamp, strategy: .iso8601.time(includingFractionalSeconds: true)) {
            label(date)
        } else if let date = try? Date(stamp, strategy: .iso8601) {
            label(date)
        }
    }
    @ViewBuilder func label(_ date: Date) -> some View {
        if relative {
            Text(date.formatted(.relative(presentation: .numeric, unitsStyle: .narrow)))
        } else {
            if Calendar.current.isDateInToday(date) { Text(date, style: .time) }
            else { Text(date.formatted(.dateTime.month(.abbreviated).day())) }
        }
    }
}

struct Notice: View {
    let text: String
    var body: some View {
        Label(text, systemImage: "exclamationmark.triangle")
            .font(.callout).fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(10).background(.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 9))
    }
}
