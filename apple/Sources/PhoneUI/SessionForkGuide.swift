import AgenticKit
import SwiftUI

extension View {
    func forkGuide(_ entry: SessionForkRow, step: CGFloat, gap: CGFloat, color: Color) -> some View {
        let width = CGFloat(entry.indent) * step
        return padding(.leading, width).overlay(alignment: .leading) {
            if entry.indent > 0 {
                Canvas { context, size in
                    var path = Path()
                    for level in 1...entry.indent {
                        let x = (CGFloat(level) - 0.5) * step
                        path.move(to: CGPoint(x: x, y: 0))
                        path.addLine(to: CGPoint(x: x, y: size.height))
                        if level == entry.depth {
                            let y = (size.height + gap) / 2
                            path.move(to: CGPoint(x: x, y: y))
                            path.addLine(to: CGPoint(x: width, y: y))
                        }
                    }
                    context.stroke(path, with: .color(color), lineWidth: 1)
                }
                .frame(width: width).padding(.top, -gap)
                .allowsHitTesting(false).accessibilityHidden(true)
            }
        }
    }
}
