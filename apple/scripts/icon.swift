import AppKit

let directory = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let phone = CommandLine.arguments.dropFirst(2).first == "--iphone"
for points in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let px = points * scale
        if phone && px != 1024 { continue }
        let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px,
                                   bitsPerSample: 8, samplesPerPixel: phone ? 3 : 4, hasAlpha: !phone, isPlanar: false,
                                   colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: phone ? 32 : 0)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
        let g = NSGraphicsContext.current!.cgContext
        g.scaleBy(x: CGFloat(px) / 1024, y: CGFloat(px) / 1024)
        let tile = phone ? NSBezierPath(rect: NSRect(x: 0, y: 0, width: 1024, height: 1024))
                         : NSBezierPath(roundedRect: NSRect(x: 99, y: 99, width: 826, height: 826),
                                        xRadius: 190, yRadius: 190)
        NSGradient(starting: NSColor(srgbRed: 0.18, green: 0.25, blue: 0.30, alpha: 1),
                   ending: NSColor(srgbRed: 0.045, green: 0.074, blue: 0.105, alpha: 1))!.draw(in: tile, angle: -70)
        NSColor.white.withAlphaComponent(0.18).setStroke()
        tile.lineWidth = 5
        if !phone { tile.stroke() }
        let lime = NSColor(srgbRed: 0.72, green: 0.95, blue: 0.42, alpha: 1)
        lime.setStroke()
        lime.setFill()
        g.translateBy(x: 512, y: 512)
        g.rotate(by: .pi / 5.5)
        g.setLineWidth(51)
        g.strokeEllipse(in: CGRect(x: -232, y: -232, width: 464, height: 464))
        g.setLineWidth(29)
        g.strokeEllipse(in: CGRect(x: -346, y: -96, width: 692, height: 192))
        g.fillEllipse(in: CGRect(x: 172, y: 13, width: 116, height: 116))
        g.fillEllipse(in: CGRect(x: -42, y: -42, width: 84, height: 84))
        NSGraphicsContext.restoreGraphicsState()
        let suffix = scale == 1 ? "" : "@2x"
        let url = directory.appendingPathComponent(phone ? "AppIcon.png" : "icon_\(points)x\(points)\(suffix).png")
        try rep.representation(using: .png, properties: [:])!.write(to: url)
    }
}
