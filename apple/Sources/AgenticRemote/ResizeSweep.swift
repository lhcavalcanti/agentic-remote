import AgenticKit
import SwiftUI

extension View {
    @ViewBuilder func sampleFrame(_ key: String) -> some View {
        #if DEBUG
        if ConnectedSweep.endpoint != nil || (key == "profileLast" && CommandLine.arguments.contains("--sample-preview")) {
            background(WindowProbe(key: key))
        } else {
            onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { bounds in
                if CommandLine.arguments.contains("--sample-preview") { ResizeSweep.frames[key] = bounds }
            }
        }
        #else
        self
        #endif
    }
}

#if DEBUG
@MainActor enum ResizeSweep {
    static var frames = [String: CGRect]()
    static var focus: Focus?
    static let settingsRequested = Notification.Name("SampleResizeSettings")
    private static var failed = false
    private static let path = "handbook/agent-workspace.md"
    private static let deep = "reference/observations/2026/seasonal-trail-conditions-and-equipment-inventory.md"

    static func run(_ desk: Desk) async {
        NSApp.activate(ignoringOtherApps: true)
        await settle(600)
        let space = desk.space
        let epoch = space.epoch
        guard space.isSample, desk.web == nil, desk.layoutDefaults == nil, space.address == nil,
              let target = space.selection, let window = NSApp.windows.first(where: { $0.isVisible && $0.frame.width > 500 }),
              space.detail?.runtime?.allowAllPermissions == true else { exit(71) }
        let library = desk.library
        let layout = desk.layout
        let draft = "Keep the route and the checklist together."
        space.edit(draft, for: target)
        desk.selectKnowledge()
        await settle(450)
        await library.open(path)
        await settle(700)
        guard library.file?.path == path else { log("missing sample document: \(library.issue ?? "no binding")"); exit(72) }

        func capture(_ frame: NSView, _ name: String) {
            guard let bitmap = frame.bitmapImageRepForCachingDisplay(in: frame.bounds) else { exit(75) }
            frame.cacheDisplay(in: frame.bounds, to: bitmap)
            guard let png = bitmap.representation(using: .png, properties: [:]) else { exit(76) }
            FileHandle.standardOutput.write(Data("\(name) \(png.count)\n".utf8))
            FileHandle.standardOutput.write(png)
        }
        func visit(_ name: String, _ width: Int, _ height: Int, _ keys: [String], image: Bool = false) async {
            guard space.isSample, epoch == space.epoch, space.address == nil, desk.web == nil else { exit(73) }
            window.setContentSize(NSSize(width: width, height: height))
            await settle(330)
            window.contentView?.layoutSubtreeIfNeeded()
            guard let content = window.contentView, let frame = content.superview else { exit(74) }
            let size = content.bounds.size
            let visible = CGRect(origin: .zero, size: size).insetBy(dx: -2, dy: -2)
            check(abs(size.width - CGFloat(width)) < 3 && abs(size.height - CGFloat(height)) < 3,
                  "\(name): requested \(width)x\(height) actual \(size)")
            for key in keys {
                guard let rect = frames[key] else { check(false, "\(name): missing \(key)"); continue }
                check(visible.contains(rect) && rect.width >= 15 && rect.height >= 12, "\(name): \(key) \(rect) outside \(visible)")
            }
            check(space.draft(target).hasPrefix(draft), "\(name): draft lost")
            let geometry = layout.geometry(size.width)
            log("STEP \(name) \(Int(size.width))x\(Int(size.height)) rail \(Int(geometry.sidebar)) chat \(Int(geometry.chat)) reader \(Int(geometry.reader))")
            if image { capture(frame, name) }
        }
        func exerciseDialog(_ panel: NSWindow, key: String) async {
            check(panel.styleMask.contains(.resizable), "\(key) lacks native resizing")
            for width in [540, 820, 540] {
                panel.setContentSize(NSSize(width: width, height: width == 540 ? 405 : 640))
                await settle(330)
                guard let content = panel.contentView, let bounds = frames[key] else {
                    check(false, "missing \(key) footer"); return
                }
                log("DIALOG \(key) \(content.bounds.size) footer \(bounds)")
                check(abs(content.bounds.width - CGFloat(width)) < 4 && content.bounds.insetBy(dx: -3, dy: -3).contains(bounds),
                      "unreachable \(key) footer or blocked resize")
            }
            if let frame = panel.contentView?.superview { capture(frame, key) }
            if key == "saveProfile", let view = panel.contentView {
                if let scroll = WindowProbe.find("profileLast", in: view)?.enclosingScrollView, let content = scroll.documentView {
                    let y = content.isFlipped ? content.bounds.maxY - scroll.contentSize.height : 0
                    scroll.contentView.scroll(to: NSPoint(x: 0, y: y))
                    scroll.reflectScrolledClipView(scroll.contentView)
                    await settle(350)
                }
                if let last = WindowProbe.frame("profileLast", in: panel), let save = frames[key] {
                    check(last.maxY <= save.minY && last.minY > 0, "last field behind Save bar: \(last), \(save)")
                } else { check(false, "last profile action not visible") }
                if let frame = view.superview { capture(frame, "profileEnd") }
            }
        }

        let docked = ["header", "send", "oracleTab", "knowledgeTab", "readerHeader", "reference"]
        let reader = ["readerHeader", "reference"]
        await visit("desktop", 1440, 900, docked, image: true)
        desk.focus = .session
        await settle(160)
        check(focus == .session, "draft focus missing")
        desk.adjust(.reader, by: -32)
        let preferred = layout.geometry(1440).reader
        check(preferred == 420, "keyboard adjustment ignored")
        await visit("wide", 1680, 950, docked)
        await visit("short", 1280, 600, docked, image: true)
        await visit("medium", 1060, 590, docked)
        await visit("boundary", 961, 520, docked, image: true)
        await visit("fold", 960, 520, reader)
        await visit("tablet", 780, 520, reader)
        await visit("compact", 600, 450, reader, image: true)
        desk.showFiles()
        await visit("tree", 540, 400, ["files", "tree"], image: true)
        await library.open(deep)
        layout.browsingFiles = false
        await visit("deep", 540, 400, reader, image: true)
        check(library.file?.path == deep, "nested selection lost")
        await library.back()
        check(library.file?.path == path, "Back did not restore file")
        library.source = true
        library.sourceLine = 8
        await visit("source", 780, 520, reader, image: true)
        await visit("return", 1440, 900, docked)
        check(focus == .session && layout.geometry(1440).reader == preferred && library.source &&
              library.sourceLine == 8 && space.selection == target, "focus, source, width or selection lost")
        library.source = false
        library.anchor = "final-review"
        desk.expandKnowledge()
        await visit("expanded", 1280, 740, reader + ["knowledgeTab", "send"], image: true)
        desk.toggleKnowledge()
        await visit("hidden", 780, 520, ["send", "header"])
        desk.toggleKnowledge()
        await visit("restored", 1280, 720, reader)
        check(layout.mode == .expanded && library.anchor == "final-review" && library.expanded.contains("handbook"),
              "mode or anchor lost")
        guard let file = library.file, let scope = library.scope else { exit(77) }
        check(space.appendReference(file, in: scope, ask: true), "reference failed")
        desk.reveal(.session)
        await visit("handoff", 1440, 900, docked, image: true)
        check(layout.mode == .docked && space.draft(target).contains("agent-workspace.md") && focus == .session,
              "handoff failed")
        if let pending = space.data.sessions.first(where: \.needsYou) {
            space.select(pending.key)
            desk.showChat()
            await visit("request", 600, 450, ["header", "question", "send"], image: true)
            await visit("requestDock", 1060, 520, ["header", "question", "send", "knowledgeTab"])
            space.select(space.data.sessions[0].key)
            await visit("resume", 1440, 900, docked)
            check(library.selectedPath == path && space.selection == target, "session switch lost file")
        } else { check(false, "missing genuine waiting state") }
        desk.openOracle()
        await visit("oracle", 540, 400, ["oracleSend"], image: true)
        space.prepareVoice(space.oracleTarget)
        await settle(420)
        await visit("voice", 600, 450, ["oracleSend"], image: true)
        space.cancelVoice()
        desk.selectKnowledge()
        desk.layout.resize(.reader, to: nil)
        await visit("reset", 1440, 900, docked)
        check(layout.geometry(1440).reader == 388, "reset failed")
        await visit("knowledge", 1280, 600, docked)
        check(library.scope?.knowledge == true && library.selectedPath == path, "lost the linked root")
        desk.newSession = true
        await settle(600)
        if let panel = window.attachedSheet {
            await exerciseDialog(panel, key: "createSession")
        } else { check(false, "New Session did not appear") }
        desk.newSession = false
        await settle(400)
        NotificationCenter.default.post(name: settingsRequested, object: nil)
        await settle(750)
        if desk.showSettings, window.attachedSheet == nil {
            desk.form.name = "Unsaved local sample"
            await exerciseDialog(window, key: "saveProfile")
            check(desk.form.name == "Unsaved local sample" && desk.profile.name != desk.form.name, "profile edits lost or saved")
        } else { check(false, "Settings did not appear") }
        log(failed ? "FAIL resize sweep" : "PASS same-window resize sweep")
        exit(failed ? 78 : 0)
    }

    private static func settle(_ ms: Int) async { try? await Task.sleep(for: .milliseconds(ms)) }
    private static func check(_ test: Bool, _ message: String) { if !test { failed = true; log("FAIL \(message)") } }
    private static func log(_ message: String) { FileHandle.standardError.write(Data((message + "\n").utf8)) }
}
#endif
