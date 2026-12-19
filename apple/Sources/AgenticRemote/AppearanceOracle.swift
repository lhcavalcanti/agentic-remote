import AgenticKit
import SwiftUI

private enum OraclePose: String {
    case idle, working, recovering, speaking, replying, replied, offline, listening, thinking
    var label: String { self == .recovering ? "reconnecting" : rawValue }
    var isWorking: Bool { self == .working || self == .recovering }
}

struct OracleNavIcon: View {
    let status: String
    var unread = false
    var compact = false
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        let pose = OraclePose(rawValue: status) ?? .idle
        let border = compact ? p.raised : p.rail
        OracleOrbit()
            .stroke(style: StrokeStyle(lineWidth: 22.0 / 12, lineCap: .round))
            .foregroundStyle(compact ? p.muted : p.strongText)
            .frame(width: 22, height: 22)
            .overlay(alignment: .bottomTrailing) {
                if pose != .idle && pose != .replied {
                    Circle().fill(pose == .offline ? p.muted : p.task)
                        .overlay(Circle().strokeBorder(border, lineWidth: 2))
                        .frame(width: 10, height: 10).offset(x: 3, y: 3)
                }
            }
            .overlay(alignment: .topTrailing) {
                if unread {
                    Circle().fill(p.green).overlay(Circle().strokeBorder(border, lineWidth: 2))
                        .frame(width: 9, height: 9).offset(x: 3, y: -3)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Oracle, \(pose.label)\(unread ? ", new reply" : "")")
    }
}

struct PixelFace: View {
    let status: String
    var size: CGFloat = 48
    var avatar: OracleAvatar?
    @Environment(\.v2Avatar) private var selection
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let mark = avatar ?? selection
        let pose = OraclePose(rawValue: status) ?? .idle
        let palette = Palette(scheme)
        Group {
            switch mark {
            case .pixel: sprite(pose, palette)
            case .orbit:
                OracleOrbit()
                    .stroke(style: StrokeStyle(lineWidth: min(size, 32) / 12, lineCap: .round))
                    .foregroundStyle(pose == .offline ? palette.muted : pose.isWorking ? palette.task : palette.green)
                    .frame(width: min(size, 32), height: min(size, 32))
            }
        }
        .frame(width: size, height: size)
        .accessibilityElement(children: .ignore)
        .accessibilityAddTraits(.isImage)
        .accessibilityLabel("Oracle, \(pose.label)")
        .accessibilityIdentifier("oracle.avatar.\(mark.rawValue).\(pose.rawValue)")
    }

    // V2 Avatar.tsx uses a 16×16 viewport with a one-row offset below the top.
    private func sprite(_ pose: OraclePose, _ p: Palette) -> some View {
        Canvas { context, bounds in
            let unit = bounds.width / 16
            func block(_ x: Int, _ y: Int, _ width: Int, _ height: Int, _ color: Color) {
                let rect = CGRect(x: CGFloat(x) * unit, y: CGFloat(y) * unit,
                                  width: CGFloat(width) * unit, height: CGFloat(height) * unit)
                context.fill(Path(rect), with: .color(color), style: FillStyle(antialiased: false))
            }
            let outline = Color(rgb: 0x10151b)
            let visor = Color(rgb: 0x17202a)
            let shell = pose == .offline ? Color(rgb: 0x6b7686) : p.accent
            let eyes = Color(rgb: pose == .offline ? 0x8d97a5 : 0xf4f7fb)
            let antenna = pose == .offline ? Color(rgb: 0x2b3440) : pose.isWorking ? p.task : shell
            block(7, 2, 2, 1, antenna)
            block(7, 3, 2, 1, outline)
            block(3, 4, 10, 10, outline)
            block(2, 5, 12, 8, outline)
            block(1, 6, 14, 6, outline)
            block(3, 5, 10, 8, shell)
            block(2, 6, 12, 6, shell)
            block(4, 6, 8, 6, visor)
            block(3, 7, 10, 4, visor)

            let x = pose.isWorking || pose == .thinking ? 4 : 5
            let y = pose == .offline ? 9 : pose == .thinking || pose == .listening ? 7 : 8
            let height = pose == .offline ? 1 : pose == .listening ? 3 : 2
            for left in [x, x + 4] { block(left, y, 2, height, eyes) }
            if pose == .speaking {
                block(7, 10, 2, 1, eyes)
                block(6, 11, 4, 1, eyes)
            } else {
                block(7, 11, 2, 1, eyes)
            }
        }
    }
}

// The web Oracle glyph follows a circular track; the product mark has a tilted elliptical ring.
private struct OracleOrbit: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        let unit = rect.width / 24
        let center = CGPoint(x: rect.midX, y: rect.midY)
        for angle in [-33.0, 147.0] {
            var arc = Path()
            arc.addArc(center: center, radius: 10 * unit, startAngle: .degrees(angle),
                       endAngle: .degrees(angle + 132), clockwise: false)
            path.addPath(arc)
        }
        for (x, y, radius): (CGFloat, CGFloat, CGFloat) in [(12, 12, 3), (5, 19, 2), (19, 5, 2)] {
            path.addEllipse(in: CGRect(x: (x - radius) * unit, y: (y - radius) * unit,
                                       width: 2 * radius * unit, height: 2 * radius * unit))
        }
        return path
    }
}
