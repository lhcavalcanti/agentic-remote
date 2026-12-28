import Foundation

package enum TranscriptAutoscroll {
    /// How far one tick of a selection drag scrolls a viewport: toward a pointer within 16 points of
    /// its visible edge (a quarter of a small viewport) or past it, at most 32 points an axis.
    package static func step(_ point: CGPoint, in visible: CGRect) -> CGPoint {
        func axis(_ coordinate: CGFloat, _ start: CGFloat, _ end: CGFloat) -> CGFloat {
            let edge = min(16, (end - start) / 4)
            return max(-32, min(32, coordinate - min(end - edge, max(start + edge, coordinate))))
        }
        return CGPoint(x: axis(point.x, visible.minX, visible.maxX), y: axis(point.y, visible.minY, visible.maxY))
    }
}
