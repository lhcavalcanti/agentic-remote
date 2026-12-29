#if DEBUG
import AgenticKit
import AVFoundation
import SwiftUI

private enum PreviewVisibility: EnvironmentKey { static let defaultValue = true }

extension EnvironmentValues {
    var previewPaneVisible: Bool {
        get { self[PreviewVisibility.self] }
        set { self[PreviewVisibility.self] = newValue }
    }
}

// Read the current bounds, not a previous frame cached before a tab or size change.
struct WindowProbe: NSViewRepresentable {
    let key: String
    @Environment(\.previewPaneVisible) private var visible
    final class Anchor: NSView {
        var key = ""
        override func hitTest(_ point: NSPoint) -> NSView? { nil }
    }
    func makeNSView(context: Context) -> Anchor { Anchor() }
    func updateNSView(_ view: Anchor, context: Context) { view.key = visible ? key : "" }
    static func find(_ key: String, in view: NSView?, last: Bool = false) -> NSView? {
        guard let view else { return nil }
        if let anchor = view as? Anchor, anchor.key == key { return anchor }
        let children = view.subviews
        for i in children.indices {
            let child = children[last ? children.count - 1 - i : i]
            if let result = find(key, in: child, last: last) { return result }
        }
        return nil
    }
    static func frame(_ key: String, in window: NSWindow, last: Bool = false) -> CGRect? {
        guard let content = window.contentView, let node = find(key, in: content, last: last) else { return nil }
        var rect = node.convert(node.bounds, to: content)
        if !content.isFlipped { rect.origin.y = content.bounds.height - rect.maxY }
        return rect
    }
}

@MainActor enum ConnectedSweep {
    static var endpoint: String? {
        guard CommandLine.arguments.contains("--sample-preview"),
              let port = UInt16(ProcessInfo.processInfo.environment["SYNTHETIC_UI_PORT"] ?? ""), port > 1024 else { return nil }
        return "http://127.0.0.1:\(port)"
    }
    static let route = Notification.Name("ConnectedPreviewRoute")
    static let background = endpoint != nil && ProcessInfo.processInfo.environment["SYNTHETIC_UI_BACKGROUND"] == "1"
    private final class PreviewPanel: NSPanel {
        override var canBecomeKey: Bool { false }
        override var canBecomeMain: Bool { false }
    }
    private static var preview: PreviewPanel?
    static func checkIsolation(_ step: String) {
        guard background else { return }
        if NSApp.isActive || NSApp.activationPolicy() != .prohibited || preview?.isVisible == true {
            log("FAIL preview isolation: \(step); active=\(NSApp.isActive), policy=\(NSApp.activationPolicy().rawValue), ordered=\(preview?.isVisible == true)")
            exit(89)
        }
    }
    static let closeQuestion = "Close the map review session on the west trail production host?"
    static let measuringTables = endpoint != nil && ProcessInfo.processInfo.environment["SYNTHETIC_UI_TABLES"] == "1"
    static let measuringSpacing = background && ProcessInfo.processInfo.environment["SYNTHETIC_UI_SPACING"] == "1"
    static let measuringTranscript = measuringSpacing || measuringTables || (endpoint != nil && ProcessInfo.processInfo.environment["SYNTHETIC_UI_SPEECH"] == "1")
    static let tallReply = measuringTables && ProcessInfo.processInfo.environment["SYNTHETIC_UI_TALL"] == "1"
    static var failed = false
    static func log(_ message: String) { FileHandle.standardError.write(Data((message + "\n").utf8)) }
    static func require(_ condition: Bool, _ name: String) {
        if !condition { failed = true; log("FAIL \(name)") }
    }
    static func settle(_ ms: Int = 440) async { try? await Task.sleep(for: .milliseconds(ms)) }

    static func waitFor(_ message: String, until condition: () -> Bool) async {
        for _ in 0..<100 {
            if condition() { return }
            await settle(80)
        }
        require(false, message)
    }

    static func visit(_ window: NSWindow, _ name: String, _ width: Int, _ height: Int,
                      keys: [String] = [], fixed: [String] = []) async {
        window.setContentSize(.init(width: width, height: height))
        await settle()
        guard let view = window.contentView, let frame = view.superview else { exit(82) }
        view.layoutSubtreeIfNeeded()
        let bounds = view.bounds
        log("STEP \(name) \(Int(bounds.width))x\(Int(bounds.height))")
        require(abs(bounds.width - CGFloat(width)) <= 4 && abs(bounds.height - CGFloat(height)) <= 4, "\(name) size")
        for key in keys + fixed {
            guard let rect = WindowProbe.frame(key, in: window) else { require(false, "\(name) missing \(key)"); continue }
            log("FRAME \(name) \(key) \(rect)")
            require(rect.width > 12 && rect.height > 10 && rect.minX >= 10 && rect.maxX <= bounds.width - 10,
                    "\(name) \(key) horizontal inset")
            if fixed.contains(key) {
                require(rect.minY >= 0 && rect.maxY <= bounds.height + 1, "\(name) \(key) clipped")
                if key == "launchDraft", let create = WindowProbe.frame("createSession", in: window) {
                    require(rect.maxY < create.minY, "\(name) draft hidden behind Create")
                }
            }
        }
        capture(frame, name: name)
    }

    private static func capture(_ frame: NSView, name: String) {
        checkIsolation(name)
        guard let bitmap = frame.bitmapImageRepForCachingDisplay(in: frame.bounds) else { exit(83) }
        frame.cacheDisplay(in: frame.bounds, to: bitmap)
        guard let png = bitmap.representation(using: .png, properties: [:]) else { exit(84) }
        FileHandle.standardOutput.write(Data("\(name) \(png.count)\n".utf8))
        FileHandle.standardOutput.write(png)
    }

    static func switchTo(_ screen: String) async {
        NotificationCenter.default.post(name: route, object: screen)
        await settle(660)
    }

    static func checkBrandAccent(_ desk: Desk) {
        // The connected fixture supplies Violet. The center dot is solid even at rail size.
        let tile = BrandTile().v2Appearance(desk).environment(\.colorScheme, desk.scheme ?? .dark)
        guard let image = ImageRenderer(content: tile).cgImage else { require(false, "could not render the brand tile"); return }
        let bitmap = NSBitmapImageRep(cgImage: image)
        var pixel = [Int](repeating: 0, count: bitmap.samplesPerPixel)
        bitmap.getPixel(&pixel, atX: image.width / 2, y: image.height / 2)
        require(pixel.prefix(3) == [173, 146, 255], "expected synced Violet on the brand tile, got \(pixel)")
    }

    static func scrollToBottom(_ key: String, footer: String, in window: NSWindow) async {
        guard let node = WindowProbe.find(key, in: window.contentView),
              let scroll = node.enclosingScrollView, let doc = scroll.documentView else {
            require(false, "missing scroll container for \(key)")
            return
        }
        scroll.contentView.scroll(to: NSPoint(x: 0, y: doc.isFlipped ? max(0, doc.bounds.height - scroll.contentSize.height) : 0))
        scroll.reflectScrolledClipView(scroll.contentView)
        await settle()
        guard let field = WindowProbe.frame(key, in: window), let bar = WindowProbe.frame(footer, in: window) else {
            require(false, "missing last field or footer")
            return
        }
        require(field.minY > 0 && field.maxY <= bar.minY && node.visibleRect.height >= node.bounds.height - 2,
                "cannot scroll \(key) above \(footer): \(field) \(bar)")
    }

    static func run(_ desk: Desk) async {
        let space = desk.space
        if background {
            guard desk.layoutDefaults == nil else { exit(89) }
            checkIsolation("startup")
            // Background launches need not present a SwiftUI scene. Host the same
            // native workspace without taking keyboard focus or desktop clicks.
            let panel = PreviewPanel(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 850),
                                styleMask: [.titled, .closable, .resizable, .miniaturizable, .nonactivatingPanel, .fullSizeContentView],
                                backing: .buffered, defer: false)
            panel.title = "Agentic Remote"
            panel.isReleasedWhenClosed = false
            panel.hidesOnDeactivate = false
            panel.ignoresMouseEvents = true
            panel.alphaValue = 0
            panel.contentViewController = NSHostingController(rootView:
                MainWindow(desk: desk).v2Appearance(desk).preferredColorScheme(desk.scheme))
            preview = panel
            panel.contentView?.layoutSubtreeIfNeeded()
            panel.display()
            checkIsolation("layout")
            log("Background preview: inactive, synthetic in-process events only")
        } else { NSApp.activate(ignoringOtherApps: true) }
        func mainWindow() -> NSWindow? {
            if let preview { return preview }
            return NSApp.windows.first { $0.isVisible && WindowProbe.find("header", in: $0.contentView) != nil }
        }
        for _ in 0..<250 {
            if mainWindow() != nil { break }
            await settle(80)
        }
        require(mainWindow() != nil, "launch surface missing, visible windows: \(NSApp.windows.filter(\.isVisible).count)")
        guard desk.layoutDefaults == nil, desk.profile.address?.host == "127.0.0.1",
              desk.profile.mode == .native, desk.web == nil, space.address == nil, !failed else { exit(81) }
        do { try desk.session.apply(.connect, from: desk.session.ticket) }
        catch { log("FAIL isolated connect"); exit(81) }
        await waitFor("passive session read") {
            space.ready && space.detail != nil && !space.refreshing && mainWindow() != nil
        }
        guard desk.layoutDefaults == nil, desk.web == nil, !space.isSample, space.ready,
              space.address?.host == "127.0.0.1", space.detail?.id == "s-1",
              let window = mainWindow(),
              let target = space.selection else {
            log("FAIL fixture not ready: connected \(space.ready), detail \(space.detail != nil), loading \(space.refreshing), header \(mainWindow() != nil)")
            exit(81)
        }
        let epoch = space.epoch
        await settle(250)
        if background && ProcessInfo.processInfo.environment["SYNTHETIC_UI_NAVIGATION"] == "1" {
            await navigation(desk, window: window, target: target)
            exit(failed ? 86 : 0)
        }
        if background && ProcessInfo.processInfo.environment["SYNTHETIC_UI_SELECTION"] == "1" {
            await selection(desk, window: window, target: target)
            exit(failed ? 86 : 0)
        }
        if measuringSpacing {
            await spacing(desk, window: window)
            exit(failed ? 86 : 0)
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_WORKSPACE"] == "1" {
            checkBrandAccent(desk)
            await workspace(desk, window: window, target: target)
            exit(failed ? 86 : 0)
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_FOLLOW"] == "1" {
            await follow(desk, window: window, target: target)
            exit(failed ? 86 : 0)
        }
        if measuringTables {
            await tables(desk, window: window)
            exit(failed ? 86 : 0)
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_POINTER"] == "1" {
            await pointer(desk, window: window, target: target)
            exit(failed ? 86 : 0)
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_KEYS"] == "1" {
            await keyboard(desk, window: window, target: target)
            exit(failed ? 86 : 0)
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_SPEECH"] == "1" {
            do { try await speech(desk, window: window, target: target) }
            catch { log("FAIL synthetic speech \(error)"); exit(91) }
            exit(failed ? 86 : 0)
        }
        await visit(window, "sessions", 1440, 900)
        await visit(window, "small", 540, 520)
        desk.newSession = true
        await waitFor("initial folders did not load") {
            WindowProbe.find("folderRows", in: window.attachedSheet?.contentView) != nil && !space.acting
        }
        guard let sheet = window.attachedSheet else { log("FAIL missing New session"); exit(82) }
        let fields = ["launchComputer", "launchProvider", "launchPath", "launchAccess", "launchDraft"]
        let chrome = ["launchTitle", "launchTabs", "createSession", "launchCancel"]
        await visit(sheet, "launch", 540, 520, fixed: fields + chrome + ["folderRows"])
        guard let machine = space.choices.first(where: { $0.id == "forge" }),
              let launch = space.launchTarget(machine) else { exit(80) }
        space.editLaunch("Review the handbook before starting.", for: launch)
        await visit(sheet, "short", 490, 370, keys: fields, fixed: chrome)
        await scrollToBottom("launchDraft", footer: "createSession", in: sheet)
        await visit(sheet, "scrolled", 490, 370, fixed: ["launchDraft"] + chrome)
        await visit(sheet, "tall", 640, 770, fixed: fields + chrome)
        await switchTo("many")
        await waitFor("home folder did not load") { !space.acting }
        await visit(sheet, "many", 540, 780, fixed: fields + chrome + ["folderRows"])
        await switchTo("long")
        await visit(sheet, "longPath", 445, 475, keys: fields, fixed: chrome)
        await scrollToBottom("launchDraft", footer: "createSession", in: sheet)
        await switchTo("runtime")
        await waitFor("model catalog did not load") { !space.acting }
        await visit(sheet, "runtime", 540, 640, keys: fields, fixed: chrome)
        await switchTo("previous")
        await waitFor("history did not load") { !space.acting }
        await visit(sheet, "previous", 540, 520, fixed: ["launchTitle", "launchTabs", "launchCancel"])
        require(space.draft(launch) == "Review the handbook before starting.", "draft changed during navigation")
        desk.newSession = false
        await settle()
        await visit(window, "wide", 1440, 900)
        desk.toggleKnowledge()
        await waitFor("Knowledge root did not load") { desk.library.rows.contains { $0.path == "handbook" } }
        await desk.library.open("handbook/field-guide.md")
        require(desk.library.file?.name == "field-guide.md", "Knowledge did not load")
        await visit(window, "reading", 1440, 900, fixed: ["reference", "send"])
        await visit(window, "boundary", 961, 520, fixed: ["reference", "send"])
        await visit(window, "compact", 540, 420, fixed: ["reference"])
        await visit(window, "restore", 1440, 900, fixed: ["reference", "send", "profileSwitcher"])
        require(desk.library.file?.name == "field-guide.md", "reader state lost")
        await desk.library.open("handbook/routes.md")
        await waitFor("wide table not parsed") { desk.library.file?.name == "routes.md" && WindowProbe.find("articleGrid", in: window.contentView) != nil }
        await visit(window, "table", 1440, 900, fixed: ["reference", "send"])
        await visit(window, "tableSmall", 540, 520, fixed: ["reference"])
        if let scroll = WindowProbe.find("articleGrid", in: window.contentView)?.enclosingScrollView,
           let doc = scroll.documentView, doc.bounds.width > scroll.contentSize.width + 20 {
            let header = WindowProbe.frame("readerHeader", in: window)
            let x = doc.bounds.width - scroll.contentSize.width
            scroll.contentView.scroll(to: CGPoint(x: x, y: 0))
            scroll.reflectScrolledClipView(scroll.contentView)
            await visit(window, "tableEnd", 540, 520, fixed: ["articleLastColumn", "reference"])
            require(header != nil && WindowProbe.frame("readerHeader", in: window) == header, "table scrolled the reader header")
            require(scroll.documentVisibleRect.maxX >= doc.bounds.maxX - 2, "last table column unreachable")
        } else { require(false, "wide table has no independent horizontal scroll") }
        await visit(window, "tableReturn", 1440, 900, fixed: ["reference", "send"])
        for (name, file, hook) in [("flow", "diagram.md", "mermaidReady"), ("sequence", "sequence.md", "mermaidReady"),
                                  ("invalid", "malformed.md", "mermaidFallback"), ("html", "guide.html", "htmlReady")] {
            await desk.library.open("handbook/" + file)
            await settle(400)
            await waitFor("no \(name) rendered surface") { WindowProbe.find(hook, in: window.contentView) != nil }
            await visit(window, name, 1440, 900, fixed: ["reference"])
            await visit(window, name + "Small", 610, 490, fixed: ["reference"])
            await visit(window, name + "Return", 1440, 900, fixed: ["reference"])
        }
        desk.library.source = true
        await visit(window, "htmlSource", 1200, 680, fixed: ["reference"])
        desk.library.source = false
        desk.toggleKnowledge()
        desk.showTasks = true
        await visit(window, "tasks", 1030, 660)
        require(window.attachedSheet == nil && !desk.inspectorShown, "task details opened Oracle")
        desk.showTasks = false
        desk.openOracle()
        await waitFor("Oracle not ready") { space.oracle?.available == true }
        await visit(window, "oracle", 1280, 750, fixed: ["oracleSend"])
        await visit(window, "pinned", 1440, 850, fixed: ["oracleSend", "send"])
        desk.hideInspector()
        NotificationCenter.default.post(name: ResizeSweep.settingsRequested, object: nil)
        await settle(850)
        let settings = window
        NotificationCenter.default.post(name: ResizeSweep.settingsRequested, object: nil)
        await settle()
        require(desk.showSettings && settings.attachedSheet == nil &&
                NSApp.windows.count(where: { $0.isVisible && WindowProbe.find("settingsTitle", in: $0.contentView) != nil }) == 1,
                "Settings did not stay inline")
        let heading = ["settingsTitle", "settingsSearch"]
        await visit(settings, "profiles", 984, 770, fixed: heading + ["saveProfile", "profileAddress"])
        desk.form.name = "Unsaved profile"
        await visit(settings, "profileSmall", 540, 520, fixed: ["settingsTitle", "allSettings", "saveProfile"])
        await scrollToBottom("profileLast", footer: "saveProfile", in: settings)
        await visit(settings, "profileEnd", 540, 520, fixed: ["profileLast", "saveProfile"])
        await switchTo("search")
        await visit(settings, "search", 540, 520, fixed: ["settingsSearch"])
        await switchTo("Sessions & models")
        await visit(settings, "models", 1150, 820, fixed: heading)
        await switchTo("Speech to text")
        await visit(settings, "speech", 1170, 856, fixed: heading)
        await switchTo("Interface")
        await visit(settings, "interface", 1120, 840, fixed: heading + ["profileAppearance"])
        await switchTo("Remote machines")
        await visit(settings, "machines", 740, 540, fixed: heading)
        await switchTo("overview")
        await waitFor("inline hub controls did not appear") {
            settings.attachedSheet == nil && WindowProbe.find("settingsReload", in: settings.contentView) != nil && !space.acting
        }
        await visit(settings, "health", 820, 670, keys: ["settingsHealth", "settingsReload"], fixed: heading)
        await switchTo("Profiles")
        await visit(settings, "return", 810, 620, fixed: heading + ["saveProfile"])
        require(desk.form.name == "Unsaved profile" && desk.profile.name != desk.form.name, "unsaved preferences lost")
        space.edit("Stay in this session", for: target)
        Task { @MainActor in desk.request(.disconnect, from: desk.session.ticket) }
        await waitFor("no disconnect consent") {
            NSApp.modalWindow != nil || WindowProbe.find("v2Cancel", in: window.contentView) != nil
        }
        if NSApp.modalWindow != nil {
            log("FAIL disconnect uses a native app-modal alert")
            exit(83)
        }
        await visit(window, "disconnect", 540, 405, fixed: ["v2Cancel", "v2Approve"])
        guard let escape = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: [],
            timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
            characters: "\u{1b}", charactersIgnoringModifiers: "\u{1b}", isARepeat: false, keyCode: 53) else { exit(92) }
        NSApp.sendEvent(escape)
        await waitFor("Escape did not cancel disconnect") { WindowProbe.find("v2Cancel", in: window.contentView) == nil }
        require(desk.showSettings && space.draft(target) == "Stay in this session" &&
                desk.form.name == "Unsaved profile", "cancelling lost a draft or dismissed settings")
        desk.closeSettings()
        require(space.epoch == epoch && space.selection == target && space.ready && desk.layoutDefaults == nil,
                "workspace or focus changed")
        log(failed ? "FAIL connected layout" : "PASS connected layout")
        exit(failed ? 86 : 0)
    }

    private static func spacing(_ desk: Desk, window: NSWindow) async {
        checkIsolation("activity spacing")
        window.setContentSize(.init(width: 1310, height: 1320))
        await settle()
        await switchTo("expandActivity")
        for density in [TextDensity.standard, .compact, .large] {
            desk.appearance.density = density
            for (name, width) in [("wide", 1310), ("narrow", 752)] {
                let step = name + density.rawValue.capitalized
                await visit(window, step, width, 1320, fixed: ["send", "oracleSend"])
                func rect(_ id: String) -> CGRect {
                    guard let frame = WindowProbe.frame(id, in: window) else {
                        require(false, "\(step) missing \(id)")
                        return .zero
                    }
                    log("BOX \(step) \(id) \(frame)")
                    return frame
                }
                let frames = ["a","b","c","d","e","f","g","nested","i","j"].map { rect("tool:" + $0) }
                let heights = frames.map(\.height)
                let pitch = zip(frames, frames.dropFirst()).map { $1.midY - $0.midY }
                let prose = (0...3).map { rect("prose.\($0)") }
                let gaps = zip(prose, prose.dropFirst()).map { $1.minY - $0.maxY }
                let byline = prose[0].minY - rect("row.first").maxY
                let before = frames[0].minY - prose[3].maxY
                let after = rect("row.last").minY - frames[9].maxY
                let wrap = rect("tool:wrap"), live = rect("tool:live")
                log("RHYTHM \(step) pitch=\(pitch) heights=\(heights) byline=\(byline) gaps=\(gaps) boundaries=\(before),\(after) wrap=\(wrap.height) live=\(live.height)")
                let target = max(32, density.spacing(32))
                let gap = density.spacing(16)
                require(heights.allSatisfy { $0 >= target - 0.5 }, "\(step) activity hit target shrank")
                require(pitch.prefix(6).allSatisfy { abs($0 - target - gap) <= 1 }, "\(step) wrong top-level cadence")
                require(pitch.suffix(3).allSatisfy { abs($0 - target) <= 1 }, "\(step) extra nested gaps")
                require(abs(before - gap) <= 1 && abs(after - gap) <= 1, "\(step) wrong turn boundary")
                require(abs(byline - density.spacing(4)) <= 1, "\(step) wrong byline gap")
                require(zip(gaps, [14, 20, 8]).allSatisfy { abs($0 - density.spacing($1)) <= 1 },
                        "\(step) paragraph or heading margins changed")
                require(live.minY >= wrap.maxY && wrap.height >= target && live.height >= target, "\(step) overlapping multiline rows")
            }
        }
        log(failed ? "FAIL activity spacing" : "PASS activity spacing")
    }

    private static func checkTranscript(_ window: NSWindow, _ name: String, reading: (key: String, y: CGFloat)? = nil) {
        guard let scroll = WindowProbe.find("chatDocument", in: window.contentView)?.enclosingScrollView,
              let document = scroll.documentView, let content = window.contentView else {
            require(false, "\(name) missing transcript")
            return
        }
        let visible = scroll.documentVisibleRect
        let gap = document.bounds.maxY - visible.maxY
        let key = reading?.key ?? "Heading.text.1.1"
        guard let node = WindowProbe.find(key, in: content) else { require(false, "\(name) missing \(key)"); return }
        let frame = node.convert(node.bounds, to: document)
        let y = frame.midY - visible.minY
        log("CHAT \(name) document \(document.bounds.height) viewport \(visible) gap \(gap) \(key) y \(y) height \(frame.height)")
        require(frame.height > 8 && visible.insetBy(dx: -1, dy: -1).contains(frame), "\(name) blank or lost \(key): \(frame)")
        if let reading {
            require(gap > visible.height, "\(name) jumped back to the latest message")
            require(abs(y - reading.y) < 32, "\(name) waypoint drifted from \(reading.y) to \(y)")
        } else {
            require(gap <= 48, "\(name) did not keep the latest table in view")
            if name.hasPrefix("settled") {
                require(WindowProbe.find("latestReply", in: content) == nil, "\(name) Latest still visible at \(gap)pt gap")
                let ready = WindowProbe.find("mermaidReady", in: document)
                let drawing = ready.map { $0.convert($0.bounds, to: document) }
                let visibleHeight = drawing?.intersection(visible).height ?? 0
                log("DIAGRAM \(name) chat drawing visible height \(visibleHeight)")
                require(visibleHeight > 80, "\(name) table present but chat diagram was not drawn")
            }
        }
    }

    private static func wheel(_ scroll: NSScrollView, by amount: Int32) async {
        guard let wheel = CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 1,
                                  wheel1: amount, wheel2: 0, wheel3: 0),
              let event = NSEvent(cgEvent: wheel) else { exit(89) }
        scroll.scrollWheel(with: event)
        await settle(55)
    }

    private static func follow(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        desk.openOracle()
        desk.oracleMode.choose(delegate: false)
        window.setContentSize(.init(width: 1440, height: 850))
        func scroller(_ oracle: Bool) -> NSScrollView? {
            WindowProbe.find(oracle ? "oracleDocument" : "chatDocument", in: window.contentView)?.enclosingScrollView
        }
        func latest(_ oracle: Bool) -> Bool {
            WindowProbe.find(oracle ? "oracleLatest" : "latestReply", in: window.contentView) != nil
        }
        func y(_ key: String, in scroll: NSScrollView) -> CGFloat? {
            guard let body = scroll.documentView, let view = WindowProbe.find(key, in: body) else { return nil }
            return view.convert(view.bounds, to: body).midY - scroll.documentVisibleRect.minY
        }
        func pause(_ scroll: NSScrollView, oracle: Bool) async -> (String, CGFloat)? {
            for _ in 0..<10 { await wheel(scroll, by: 180) }
            await settle()
            let anchors = (1...36).compactMap { n -> (String, CGFloat)? in
                let key = "heading.Segment \(n): trail inspection"
                guard let value = y(key, in: scroll), (1..<scroll.documentVisibleRect.height).contains(value) else { return nil }
                return (key, value)
            }
            require(latest(oracle), "missing Latest after scrolling up")
            return anchors.first
        }
        func held(_ anchor: (String, CGFloat), in scroll: NSScrollView, oracle: Bool, step: String) {
            let now = y(anchor.0, in: scroll)
            log("FOLLOW \(step) \(oracle ? "Oracle" : "session") \(anchor.0) \(anchor.1) -> \(now ?? -1) latest \(latest(oracle))")
            require(latest(oracle) && now.map { abs($0 - anchor.1) < 16 } == true, "\(step) lost \(anchor.0)")
        }
        func atEnd(_ scroll: NSScrollView, oracle: Bool, id: String) -> Bool {
            guard let body = scroll.documentView else { return false }
            let value = y("row." + id, in: scroll) ?? -1
            let gap = body.bounds.maxY - scroll.documentVisibleRect.maxY
            log("END \(id) \(oracle ? "Oracle" : "session") gap \(gap) y \(value) latest \(latest(oracle))")
            return !latest(oracle) && gap <= 2 &&
                (0...scroll.documentVisibleRect.height).contains(value)
        }
        let narrow = ProcessInfo.processInfo.environment["SYNTHETIC_UI_NARROW"] == "1"
        func advance(_ name: String, width: Int = 1440) async {
            _ = await space.history(closed: true)
            await space.refresh()
            await visit(window, name, width, 850, fixed: ["send", "oracleSend"])
        }
        await waitFor("missing pinned transcripts") { scroller(true) != nil && scroller(false) != nil }
        guard let chat = scroller(false), let oracle = scroller(true) else { return }
        func checkDecision(_ name: String) -> CGRect? {
            guard let text = WindowProbe.frame("decisionText", in: window),
                  let button = WindowProbe.frame("oracleLatest", in: window),
                  let node = WindowProbe.find("decisionText", in: window.contentView),
                  let body = oracle.documentView, let content = window.contentView else {
                require(false, "\(name) missing decision or Latest")
                return nil
            }
            log("DECISION \(name) text \(text) button \(button)")
            require(text.maxY + 4 <= button.minY, "\(name) Latest overlaps the decision")
            require(oracle.documentVisibleRect.insetBy(dx: -1, dy: -1).contains(node.convert(node.bounds, to: body)),
                    "\(name) decision clipped outside the viewport")
            require(button.width >= 40 && button.height >= 26 && button.maxX <= content.bounds.maxX - 8,
                    "\(name) Latest is not reachable")
            if narrow { require(text.height > 30, "expected a wrapped confirmation") }
            return text
        }
        await waitFor("missing initial replies") {
            y("Heading.text.1.1", in: chat) != nil && y("Heading.text.1.1", in: oracle) != nil
        }
        await settle(600)
        guard let c = await pause(chat, oracle: false), let o = await pause(oracle, oracle: true) else {
            require(false, "missing visible tall reply headings")
            return
        }
        let same = "Which route is open?"
        space.edit(same, for: target)
        space.edit(same, for: space.oracleTarget)
        await visit(window, "paused", 1440, 850, fixed: ["latestReply", "oracleLatest"])
        for (step, id) in [("remote", "remote"), ("answer", "remote-reply"), ("identical", "duplicate")] {
            await advance(step)
            require(space.detail?.messages.last?.id == id && space.oracle?.messages.last?.id == id, "\(step) snapshot missing")
            require(space.draft(target) == same && space.draft(space.oracleTarget) == same, "\(step) changed local drafts")
            held(c, in: chat, oracle: false, step: step)
            held(o, in: oracle, oracle: true, step: step)
        }
        await click("send", in: window)
        await waitFor("session send not received") { space.detail?.messages.last?.id == "local" && !space.sending(target) }
        await visit(window, "sessionSend", 1440, 850, fixed: ["send", "oracleSend"])
        require(atEnd(chat, oracle: false, id: "local"), "same-text session send failed to follow")
        held(o, in: oracle, oracle: true, step: "other panel sent")
        guard let again = await pause(chat, oracle: false) else { require(false, "session could not pause again"); return }
        await click("oracleSend", in: window)
        await waitFor("Oracle send not received") { space.oracle?.messages.last?.id == "local" && !space.sending(space.oracleTarget) }
        await visit(window, "oracleSend", 1440, 850, fixed: ["send", "oracleSend"])
        require(atEnd(oracle, oracle: true, id: "local"), "same-text Oracle send failed to follow")
        held(again, in: chat, oracle: false, step: "other panel sent")
        await click("latestReply", in: window)
        require(atEnd(chat, oracle: false, id: "local"), "session Latest failed to resume")
        await advance("following")
        require(atEnd(oracle, oracle: true, id: "following") && atEnd(chat, oracle: false, id: "following"),
                "following did not resume for later responses")
        let decisionWidth = narrow ? 1080 : 1440
        window.setContentSize(.init(width: decisionWidth, height: 850))
        await settle()
        guard await pause(oracle, oracle: true) != nil else { require(false, "Oracle could not pause again"); return }
        await advance("confirmation", width: decisionWidth)
        let decision = checkDecision("reveal")
        let location = y("row.confirm", in: oracle)
        require(location.map { (0...oracle.documentVisibleRect.height).contains($0) } == true && latest(true),
                "new confirmation not visible while paused")
        await advance("afterConfirmation", width: decisionWidth)
        if let after = checkDecision("later reply"), let decision {
            require(abs(after.minY - decision.minY) < 2 && after.size == decision.size, "decision text shifted after reply")
        }
        if let location { held(("row.confirm", location), in: oracle, oracle: true, step: "after confirmation") }
        if narrow { await wheel(oracle, by: -600); await settle() }
        else { await click("oracleLatest", in: window) }
        require(atEnd(oracle, oracle: true, id: "more"), "Oracle Latest failed to resume")
        await wheel(oracle, by: 56)
        await settle(180)
        require(latest(true), "follow did not pause beyond 48pt")
        await wheel(oracle, by: -24)
        await settle(180)
        require(!latest(true), "follow did not resume within 48pt")
        await advance("remoteAtEnd", width: decisionWidth)
        require(atEnd(oracle, oracle: true, id: "new-remote"), "new remote turn lost when following")
        log(failed ? "FAIL local and remote follow" : "PASS local and remote follow")
    }

    private static func tallHistory(_ desk: Desk, window: NSWindow, target: Target) async {
        let draft = "Keep this draft inside the long reply."
        desk.space.edit(draft, for: target)
        desk.openOracle()
        window.setContentSize(.init(width: 1440, height: 850))
        await waitFor("tall reply viewport") {
            WindowProbe.find("chatDocument", in: window.contentView)?.enclosingScrollView?.documentView != nil
        }
        guard let scroll = WindowProbe.find("chatDocument", in: window.contentView)?.enclosingScrollView,
              let body = scroll.documentView else { require(false, "no tall reply"); return }
        func heading(_ number: Int) -> String { "heading.Segment \(number): trail inspection" }
        func offset(_ key: String) -> CGFloat? {
            guard let view = WindowProbe.find(key, in: body) else { return nil }
            return view.convert(view.bounds, to: body).midY - scroll.documentVisibleRect.minY
        }
        func move(to number: Int) async {
            for _ in 0..<120 {
                if let y = offset(heading(number)) {
                    if abs(y - 130) <= 25 { break }
                    await wheel(scroll, by: Int32(max(-160, min(160, 130 - y))))
                } else {
                    await wheel(scroll, by: 192)
                }
            }
            await settle()
        }
        await waitFor("tall history failed to mount the end of the reply") { offset("Heading.text.1.1") != nil }
        await visit(window, "tail", 1440, 850, fixed: ["send", "oracleSend"])
        checkTranscript(window, "tail")
        require(WindowProbe.find(heading(1), in: body) == nil, "offscreen reply prefix instantiated at tail")
        await move(to: 18)
        guard let initial = offset(heading(18)), (50...250).contains(initial) else {
            require(false, "unable to scroll to middle of tall reply")
            return
        }
        let anchor = (key: heading(18), y: initial)
        for (step, width) in [("middle", 1440), ("middleNarrow", 540), ("middleWide", 1440),
                              ("middleShift", 1424), ("middleReturn", 1440), ("middleSettled", 1440)] {
            if step == "middleSettled" { await settle(5100) }
            await visit(window, step, width, width == 540 ? 700 : 850, fixed: ["oracleSend"])
            if width != 540 { checkTranscript(window, step, reading: anchor) }
            require(desk.space.selection == target && desk.space.draft(target) == draft, "\(step) lost draft or target")
        }
        await move(to: 1)
        await visit(window, "first", 1440, 850, fixed: ["send", "oracleSend"])
        require(offset(heading(1)).map { (0...300).contains($0) } == true, "unable to reach first segment")
        require(WindowProbe.find("mermaidReady", in: body) == nil, "distant reply diagram remained mounted")
        if background {
            require(WindowProbe.find("latestReply", in: window.contentView) != nil, "missing Latest")
            await switchTo("latestReply")
        } else { await click("latestReply", in: window) }
        await waitFor("Latest did not restore the reply tail") {
            offset("Heading.text.1.1") != nil && WindowProbe.find("mermaidReady", in: body) != nil
        }
        await visit(window, "backToEnd", 1440, 850, fixed: ["send", "oracleSend"])
        checkTranscript(window, "settledReturn")
        require(desk.space.draft(target) == draft, "returning to end lost the draft")
    }

    private static func history(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        let draft = "Remember the trail conditions."
        space.edit(draft, for: target)
        desk.openOracle()
        window.setContentSize(.init(width: 1440, height: 850))
        await waitFor("initial history table and diagram did not render") {
            guard let scroll = WindowProbe.find("chatDocument", in: window.contentView)?.enclosingScrollView else { return false }
            return WindowProbe.find("Heading.cell.0.0", in: scroll.documentView) != nil &&
                WindowProbe.find("mermaidReady", in: scroll.documentView) != nil
        }
        await settle(750)
        for state in ["Bottom", "Reading"] {
            var anchor: (key: String, y: CGFloat)?
            if state == "Reading" {
                guard let current = WindowProbe.find("chatDocument", in: window.contentView)?.enclosingScrollView,
                      let body = current.documentView else { require(false, "missing history viewport"); return }
                let before = current.documentVisibleRect
                for _ in 0..<12 { await wheel(current, by: 180) }
                await settle(650)
                require(before.minY - current.documentVisibleRect.minY > before.height, "wheel events did not move history")
                let candidates = (0..<240).compactMap { n -> (String, CGFloat)? in
                    let key = "row.trail-\(n)"
                    guard let node = WindowProbe.find(key, in: window.contentView) else { return nil }
                    let y = node.convert(node.bounds, to: body).midY - current.documentVisibleRect.minY
                    return (key, y)
                }
                anchor = candidates.min { abs($0.1 - 120) < abs($1.1 - 120) }
                guard anchor != nil else { require(false, "no visible waypoint after scrolling up"); return }
            }
            for (step, width) in [("start", 1440), ("narrow", 540), ("wide", 1440), ("shift", 1424),
                                  ("return", 1440), ("repeat", 1440)] {
                if step == "repeat" {
                    window.setContentSize(.init(width: 540, height: 700))
                    await settle()
                }
                await visit(window, step + state, width, width == 540 ? 700 : 850, fixed: ["oracleSend"])
                if width != 540 { checkTranscript(window, step + state, reading: anchor) }
                if step == "repeat" {
                    await settle(5100)
                    checkTranscript(window, "settled" + state, reading: anchor)
                }
                require(space.selection == target && space.draft(target) == draft, "\(step) lost draft or selection")
            }
        }
    }

    private static func tables(_ desk: Desk, window: NSWindow) async {
        if let target = desk.space.selection, ProcessInfo.processInfo.environment["SYNTHETIC_UI_HISTORY"] == "1" {
            require(desk.space.detail?.messages.count == 242, "long history fixture incomplete")
            if tallReply { await tallHistory(desk, window: window, target: target) }
            else { await history(desk, window: window, target: target) }
            log(failed ? "FAIL multiline tables" : "PASS multiline tables")
            return
        }
        func checkGrid(_ label: String, last: Bool = false, article: Bool = false) {
            let exact = label == "Heading"
            let stage = label == "Stage"
            let padding = desk.appearance.density.spacing(article ? 8 : 6)
            var previous = [CGRect]()
            var heights = [CGFloat]()
            for row in 0..<(exact ? 2 : stage ? 3 : 4) {
                var cells = [CGRect]()
                var tallest: CGFloat = 0
                for column in 0..<(exact || stage ? 2 : 3) {
                    let id = "\(row).\(column)"
                    guard let cell = WindowProbe.frame("\(label).cell.\(id)", in: window, last: last),
                          let text = WindowProbe.frame("\(label).text.\(id)", in: window, last: last) else {
                        require(false, "\(label) missing rendered cell \(id)")
                        return
                    }
                    log("CELL \(label) \(id) box \(cell) text \(text)")
                    require(cell.insetBy(dx: -1, dy: padding - 1).contains(text), "\(label) \(id) text \(text) exceeds \(cell)")
                    if stage, let node = WindowProbe.find("\(label).text.\(id)", in: window.contentView, last: last) {
                        require(node.visibleRect.insetBy(dx: -1, dy: -1).contains(node.bounds), "\(label) \(id) text clipped by scroll view")
                    }
                    if !stage && !exact && column == 1 {
                        require(abs(cell.midX - text.midX) <= 1, "\(label) lost centered alignment")
                    }
                    if column == 2 {
                        let inset = desk.appearance.density.spacing(article ? 12 : 8)
                        require(abs(cell.maxX - text.maxX - inset) <= 1, "\(label) lost numeric alignment")
                    }
                    if let left = cells.last {
                        require(abs(left.minY - cell.minY) < 1 && abs(left.maxY - cell.maxY) < 1 &&
                                abs(cell.minX - left.maxX - 1) < 1, "\(label) \(id) row borders disagree")
                    }
                    if !previous.isEmpty {
                        let above = previous[column]
                        require(abs(cell.minX - above.minX) < 1 && abs(cell.width - above.width) < 1 &&
                                abs(cell.minY - above.maxY - 1) < 1, "\(label) \(id) column borders disagree")
                    }
                    cells.append(cell)
                    tallest = max(tallest, text.height)
                }
                let height = cells[0].height
                require(abs(height - tallest - 2 * padding) <= 1, "\(label) row \(row) not fitted to tallest text")
                heights.append(height)
                previous = cells
            }
            if exact || stage {
                require(heights[1] > heights[0] + 20, "long result did not wrap")
                if stage { require(heights[2] < heights[1], "short next row inherited the previous height") }
            } else {
                require([0, 1, 3].allSatisfy { heights[$0] > heights[2] + 8 }, "\(label) wrapped rows were truncated")
            }
        }
        func checkPair(docked: Bool) {
            let key = "Stage.text.1.1"
            let first = WindowProbe.find(key, in: window.contentView)
            let last = WindowProbe.find(key, in: window.contentView, last: true)
            require(first != nil && last != nil && first !== last, "expected two separate Procedure views")
            checkGrid("Stage")
            checkGrid("Stage", last: true, article: docked)
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_STAGE"] == "1" {
            for density in [TextDensity.standard, .compact, .large] {
                let suffix = density.rawValue.capitalized
                desk.appearance.density = density
                desk.openOracle()
                await waitFor("missing standalone Oracle") { desk.space.oracle?.available == true }
                await visit(window, "pinned" + suffix, 1440, 850, fixed: ["send", "oracleSend"])
                checkPair(docked: false)
                desk.toggleKnowledge()
                await waitFor("missing standalone document") { desk.library.rows.contains { $0.path == "handbook" } }
                await desk.library.open("handbook/field-guide.md")
                await visit(window, "docked" + suffix, 961, 700, fixed: ["send", "reference"])
                checkPair(docked: true)
            }
            log(failed ? "FAIL multiline tables" : "PASS multiline tables")
            return
        }
        desk.openOracle()
        guard let target = desk.space.selection else { exit(81) }
        let draft = "Keep this draft across view changes."
        desk.space.edit(draft, for: target)
        window.setContentSize(.init(width: 1440, height: 850))
        await waitFor("no sequence diagram") { WindowProbe.find("mermaidReady", in: window.contentView) != nil }
        await settle(750)
        await visit(window, "qaPinned", 1440, 850, fixed: ["send", "oracleSend"])
        checkGrid("Heading")
        checkTranscript(window, "qaPinned")
        if let result = WindowProbe.find("Heading.text.1.1", in: window.contentView) {
            require(result.visibleRect.height >= result.bounds.height - 1, "mixed table text not fully visible at scroll end")
        }
        for density in [TextDensity.standard, .compact, .large] {
            let suffix = density.rawValue.capitalized
            desk.appearance.density = density
            desk.hideInspector()
            await visit(window, "chat" + suffix, 540, 700, fixed: ["send"])
            checkGrid("Heading")
            window.setContentSize(.init(width: 1440, height: 900))
            await settle()
            desk.toggleKnowledge()
            await waitFor("missing test folder") { desk.library.rows.contains { $0.path == "handbook" } }
            await desk.library.open("handbook/field-guide.md")
            await visit(window, "knowledge" + suffix, 1440, 900, fixed: ["reference", "send"])
            checkGrid("Section", article: true)
            await visit(window, "reader" + suffix, 540, 700, fixed: ["reference"])
            checkGrid("Section", article: true)
            desk.showChat()
            desk.openOracle()
            await waitFor("Oracle table not ready") { WindowProbe.find("Area.cell.0.0", in: window.contentView) != nil }
            await visit(window, "oracle" + suffix, 540, 700, fixed: ["oracleSend"])
            checkGrid("Area")
            await visit(window, "pinned" + suffix, 1440, 850, fixed: ["send", "oracleSend"])
            checkGrid("Area")
            checkGrid("Heading")
            checkTranscript(window, "pinned" + suffix)
            await visit(window, "shift" + suffix, 1424, 850, fixed: ["send", "oracleSend"])
            checkTranscript(window, "shift" + suffix)
            await visit(window, "return" + suffix, 1440, 850, fixed: ["send", "oracleSend"])
            checkTranscript(window, "return" + suffix)
            if density == .compact || tallReply {
                await settle(5100)
                await visit(window, "settled" + suffix, 1440, 850, fixed: ["send", "oracleSend"])
                checkTranscript(window, "settled" + suffix)
            }
            require(desk.space.selection == target && desk.space.draft(target) == draft, "\(suffix) lost session or draft")
        }
        log(failed ? "FAIL multiline tables" : "PASS multiline tables")
    }

    private struct NarrowComposer: View {
        let desk: Desk
        let target: Target
        @FocusState var focus: Focus?
        var body: some View {
            Composer(desk: desk, target: target, focus: $focus, compact: false, find: { _ in })
                .frame(width: 320).padding(10).v2Appearance(desk)
        }
    }

    static func surface(_ label: String) -> NSWindow? {
        NSApp.windows.first { $0.isVisible && WindowProbe.find(label, in: $0.contentView) != nil }
    }

    static func click(_ label: String, in owner: NSWindow) async {
        checkIsolation(label)
        guard let view = WindowProbe.find(label, in: owner.contentView), !view.visibleRect.isEmpty else {
            require(false, "unreachable \(label)")
            return
        }
        let point = view.convert(CGPoint(x: view.bounds.midX, y: view.bounds.midY), to: nil)
        guard owner !== preview else { require(false, "pointer checks require an exclusive desktop"); return }
        func event(_ type: NSEvent.EventType) -> NSEvent {
            guard let event = NSEvent.mouseEvent(with: type, location: point, modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: owner.windowNumber, context: nil,
                eventNumber: 1, clickCount: 1, pressure: 1) else { exit(89) }
            return event
        }
        let down = event(.leftMouseDown)
        NSApp.postEvent(event(.leftMouseUp), atStart: true)
        NSApp.postEvent(down, atStart: true)
        await settle(350)
    }

    private static func pointer(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        await waitFor("missing background-only work") { space.background?.hasRunningBackgroundAgent == true }
        let narrow = NSWindow(contentViewController: NSHostingController(rootView: NarrowComposer(desk: desk, target: target)))
        narrow.isReleasedWhenClosed = false
        narrow.title = "Agentic Remote"
        narrow.setContentSize(.init(width: 340, height: 168))
        narrow.makeKeyAndOrderFront(nil)
        space.edit("Queue behind background work", for: target)
        await settle()
        if let strip = WindowProbe.frame("composerActions", in: narrow), let body = narrow.contentView {
            require(strip.width == 300 && body.bounds.contains(strip), "expected a 300pt composer action strip")
            log("FRAME narrow composerActions \(strip)")
            capture(body, name: "narrowComposer")
        } else { require(false, "narrow action strip missing") }
        require(!space.foregroundTurn, "background work alone offered steering")
        await click("composerMore", in: narrow)
        if let popup = surface("overflowQueue"), let view = popup.contentView {
            capture(view, name: "narrowQueue")
            await click("overflowQueue", in: popup)
            await waitFor("overflow did not queue") { space.draft(target).isEmpty && !space.sending(target) }
        } else { require(false, "missing narrow Queue for background-only work") }
        narrow.close()
        window.makeKeyAndOrderFront(nil)
        await settle()
        space.edit("Start foreground", for: target)
        await settle(150)
        await click("send", in: window)
        await waitFor("pointer Send did not start a turn") { space.draft(target).isEmpty && !space.sending(target) }
        await space.refresh()
        space.edit("Rapid follow-up", for: target)
        await settle(180)
        await click("send", in: window)
        require(space.draft(target) == "Rapid follow-up" && !space.sending(target), "second click steered without choice")
        if let popup = surface("queueAfterTurn"), let view = popup.contentView {
            capture(view, name: "handoffMenu")
            await click("queueAfterTurn", in: popup)
            await waitFor("follow-up did not queue") { space.draft(target).isEmpty && !space.sending(target) }
        } else { require(false, "foreground menu missing") }
        desk.showTasks = true
        await settle()
        await click("details-trail", in: window)
        await waitFor("task did not expand") { surface("expanded-trail") != nil }
        await click("stop-trail", in: window)
        require(surface("confirm-trail") != nil, "stop confirmation missing")
        await space.refresh()
        await settle()
        require(space.background?.tasks.first?.id == "map" && surface("expanded-trail") != nil &&
                surface("expanded-map") == nil && surface("confirm-map") == nil, "task state moved to another job")
        await visit(window, "reordered", 1080, 720, fixed: ["taskPanel"])
        await space.refresh()
        await settle()
        require(space.background?.tasks.last?.status == "completed" && surface("confirm-trail") == nil &&
                surface("stop-trail") == nil && surface("expanded-map") == nil, "completed task retained stale actions")
        log(failed ? "FAIL pointer" : "PASS narrow queue and stable task identity")
    }

    private static func keyboard(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        window.makeKeyAndOrderFront(nil)
        desk.reveal(.session)
        await settle()
        func key(_ flags: NSEvent.ModifierFlags = [], code: UInt16 = 36, repeating: Bool = false) {
            let chars: String = switch code {
            case 76: "\u{3}"
            case 126: "\u{f700}"
            case 53: "\u{1b}"
            case 17: "†"
            default: "\r"
            }
            guard let event = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: flags,
                      timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
                      context: nil, characters: chars, charactersIgnoringModifiers: code == 17 ? "t" : chars,
                      isARepeat: repeating, keyCode: code)
            else { exit(89) }
            NSApp.sendEvent(event)
        }
        guard let editor = window.firstResponder as? NSTextView else {
            log("FAIL no AppKit editor, responder \(String(describing: window.firstResponder.map { type(of: $0) })), focus \(String(describing: ResizeSweep.focus)), covered \(space.chatCovered)")
            exit(87)
        }
        log("KEY session \(type(of: editor))")
        func readyAfterSend(_ name: String, _ input: NSTextView, _ owner: Target) async {
            await waitFor("missing \(name) request") { space.draft(owner).isEmpty && !space.sending(owner) }
            if !input.isEditable || !input.string.isEmpty { log("KEY awaiting AppKit repaint after \(name)") }
            await waitFor("editor did not return to focused, editable state after \(name)") {
                window.firstResponder === input && input.isEditable && input.string.isEmpty && !input.hasMarkedText()
            }
        }
        editor.insertText("first", replacementRange: editor.selectedRange())
        key(.shift)
        editor.insertText("second", replacementRange: editor.selectedRange())
        await settle(90)
        require(space.draft(target) == "first\nsecond", "Shift+Return lost newline")
        key([], repeating: true)
        await settle(100)
        require(!space.sending(target) && !space.draft(target).isEmpty, "repeated Return sent")
        key()
        await readyAfterSend("Return", editor, target)
        if failed { exit(87) }
        editor.insertText("saved input", replacementRange: editor.selectedRange())
        key([.function, .numericPad], code: 126)
        await settle(100)
        require(space.draft(target) == "saved input", "Up overwrote an unsent draft")
        editor.insertText("", replacementRange: NSRange(location: 0, length: editor.string.utf16.count))
        key([.function, .numericPad], code: 126)
        await settle(100)
        require(space.draft(target) == space.detail?.sent(matching: "").first?.content, "Up did not recall history")
        key(code: 53)
        await settle(100)
        require(space.draft(target).isEmpty && editor.string.isEmpty, "Escape did not restore the previous draft")
        key(.option, code: 17)
        await settle(120)
        require(!desk.showTasks && editor.string == "†", "Option+T stole text input")
        if desk.showTasks { desk.showTasks = false; desk.reveal(.session); await settle() }
        editor.insertText("", replacementRange: NSRange(location: 0, length: editor.string.utf16.count))
        editor.insertText("/cwd /trail-maps", replacementRange: editor.selectedRange())
        key()
        await settle(120)
        require(space.draft(target) == "/cwd /trail-maps" && !desk.knowledgeShown, "dropped /cwd argument")
        editor.insertText("", replacementRange: NSRange(location: 0, length: editor.string.utf16.count))
        editor.setMarkedText("候補", selectedRange: NSRange(location: 2, length: 0), replacementRange: editor.selectedRange())
        key(.command)
        await settle(120)
        require(!space.sending(target), "marked text submitted")
        editor.unmarkText()
        editor.insertText("", replacementRange: NSRange(location: 0, length: editor.string.utf16.count))
        for (text, flags, code) in [("queue", NSEvent.ModifierFlags.command, UInt16(36)),
                                    ("control", .control, 36), ("keypad", [], 76)] {
            editor.insertText(text, replacementRange: editor.selectedRange())
            require(space.draft(target) == text, "stale composer before \(text)")
            key(flags, code: code)
            await readyAfterSend(text, editor, target)
        }
        desk.toggleOracle()
        await waitFor("missing Oracle") { space.oracle?.available == true }
        await settle()
        guard let assistant = window.firstResponder as? NSTextView, assistant !== editor else {
            log("FAIL missing Oracle focus: \(String(describing: ResizeSweep.focus))")
            exit(87)
        }
        for text in ["Delegate typed", "Ask only"] {
            if text == "Ask only" {
                desk.ask()
                await settle()
                require(!desk.oracleMode.delegate, "explicit Ask action retained Delegate")
            }
            assistant.insertText(text, replacementRange: assistant.selectedRange())
            require(space.draft(space.oracleTarget) == text, "wrong Oracle input")
            key()
            await readyAfterSend(text, assistant, space.oracleTarget)
        }
        require(desk.oracleMode.delegate, "one-off Ask changed the default mode")
        window.setContentSize(.init(width: 1250, height: 740))
        await settle()
        desk.toggleOracle()
        await waitFor("docked Oracle did not return focus to the message") { window.firstResponder === editor }
        desk.toggleOracle()
        await waitFor("docked Oracle did not receive focus") { window.firstResponder === assistant }
        log(failed ? "FAIL focused Return" : "PASS focused Return")
    }

    private static func speech(_ desk: Desk, window: NSWindow, target: Target) async throws {
        guard let bundle = Bundle.main.resourceURL else { throw HubError.invalidInput }
        let directory = bundle.appending(path: "SpeechFixture")
        let store = ASRStore(root: directory)
        guard let model = ASRAsset.all.first(where: { $0.id == "parakeet-ultra" }), store.present(model)
        else { throw HubError.invalidInput }
        let file = try AVAudioFile(forReading: directory.appending(path: "sample.wav"))
        guard file.length > 0, file.length < 320_000, file.processingFormat.sampleRate == 16000,
              file.processingFormat.channelCount == 1, let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat,
                frameCapacity: AVAudioFrameCount(file.length)) else { throw HubError.invalidInput }
        try file.read(into: buffer)
        guard let channel = buffer.floatChannelData?[0] else { throw HubError.invalidInput }
        let samples = UnsafeBufferPointer(start: channel, count: Int(buffer.frameLength))
        let space = desk.space
        space.edit("Field notes:  End.", for: target)
        desk.reveal(.session)
        await settle()
        guard let editor = window.firstResponder as? NSTextView,
              let coordinator = editor.delegate as? ComposerEditor.Coordinator else { throw HubError.invalidInput }
        editor.setSelectedRange(NSRange(location: 13, length: 0))
        let first = try await FixtureAudio(decoder: ASRDecoder(model: model, store: store))
        space.prepareVoice(target, selection: coordinator.parent.caret.range, source: first)
        guard let initial = space.voice else { throw HubError.invalidInput }
        await initial.operation?.value
        initial.start()
        await initial.operation?.value
        try await first.append(Array(samples))
        await settle(180)
        initial.transcribe()
        await initial.operation?.value
        await settle(200)
        require(space.voice == nil && first.finishes == 1 && editor.string.contains("brown fox"), "Stop failed to keep draft")
        require(coordinator.parent.caret.range == editor.selectedRange() && editor.selectedRange().location > 13,
                "second dictation would use a stale position")
        space.edit("Field notes:  End.", for: target)
        await settle(170)
        editor.setSelectedRange(NSRange(location: 13, length: 0))
        let source = try await FixtureAudio(decoder: ASRDecoder(model: model, store: store))
        space.prepareVoice(target, selection: coordinator.parent.caret.range, source: source)
        guard let voice = space.voice else { throw HubError.invalidInput }
        await voice.operation?.value
        voice.start()
        await voice.operation?.value
        guard voice.phase == .recording else { throw HubError.invalidInput }
        for start in stride(from: 0, to: samples.count, by: 1600) {
            try await source.append(Array(samples[start..<min(start + 1600, samples.count)]))
            if start == 96_000 {
                await visit(window, "listening", 1240, 740, fixed: ["listening", "send"])
                let live = (window.firstResponder as? NSTextView)?.string
                require(live == voice.displayed && !voice.preview.isEmpty && space.draft(target) == "Field notes:  End.",
                        "live model output not shown at caret or transient words persisted")
            }
            await settle(70)
        }
        guard let key = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: .command,
            timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
            characters: "\r", charactersIgnoringModifiers: "\r", isARepeat: false, keyCode: 36) else { exit(92) }
        NSApp.sendEvent(key)
        NSApp.sendEvent(key)
        await waitFor("dictated queue not submitted") { space.voice == nil && !space.sending(target) && space.draft(target).isEmpty }
        require(source.partials > 1 && source.finishes == 1, "nonincremental or repeated speech final")
        log("ASR Parakeet Ultra \(source.partials) partials, \(source.finishes) final flush")
        desk.openOracle()
        await waitFor("Oracle did not open for voice") { space.oracle?.available == true }
        await settle()
        let oracle = space.oracleTarget
        for mode in ["Delegate", "Ask", "Conversation", "Changed", "Hidden"] {
            desk.oracleMode.choose(delegate: mode != "Ask")
            if mode == "Conversation" {
                space.conversation.enable()
                guard let scroll = WindowProbe.find("oracleDocument", in: window.contentView)?.enclosingScrollView else {
                    throw HubError.invalidInput
                }
                for _ in 0..<8 { await wheel(scroll, by: 170) }
                await waitFor("spoken send did not begin paused") { surface("oracleLatest") != nil }
            }
            space.edit(mode + ": ", for: oracle)
            let sample = try await FixtureAudio(decoder: ASRDecoder(model: model, store: store))
            if mode == "Delegate" {
                desk.dictate(using: sample)
                await waitFor("Oracle keyboard dictation not prepared") { space.voice != nil }
            } else { space.prepareVoice(oracle, selection: nil, source: sample) }
            guard let recording = space.voice else { throw HubError.invalidInput }
            await recording.operation?.value
            recording.start()
            await recording.operation?.value
            try await sample.append(Array(samples))
            await settle(220)
            let expected = mode == "Ask" || mode == "Conversation" ? "Ask" : "Delegate"
            require(WindowProbe.find("listening" + expected, in: window.contentView) != nil,
                    "wrong visible Oracle mode while dictating: \(mode)")
            if mode == "Delegate" || mode == "Ask" {
                await visit(window, "voice" + mode, 1240, 740, fixed: ["listening", "oracleSend"])
            }
            guard let enter = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                characters: "\r", charactersIgnoringModifiers: "\r", isARepeat: false, keyCode: 36) else { exit(92) }
            if mode == "Ask" { await click("oracleSend", in: window) }
            else {
                NSApp.sendEvent(enter)
                NSApp.sendEvent(enter)
            }
            if mode == "Changed" {
                desk.oracleMode.choose(delegate: false)
                desk.oracleMode.choose(delegate: true)
            }
            if mode == "Hidden" { desk.selectKnowledge() }
            await waitFor("Oracle voice did not finish: \(mode)") { space.voice == nil && !space.sending(oracle) }
            await settle(180)
            require(sample.finishes == 1, "duplicate or missing Oracle final: \(mode)")
            if mode == "Changed" || mode == "Hidden" {
                require(space.draft(oracle).contains("brown fox") && !desk.oracleMode.delegate,
                        "\(mode) sent, discarded or silently authorized the recovered draft")
                space.edit("", for: oracle)
            } else {
                require(space.draft(oracle).isEmpty, "Oracle voice not sent: \(mode)")
            }
            if mode == "Conversation" {
                await waitFor("spoken Oracle send did not resume following") {
                    guard let scroll = WindowProbe.find("oracleDocument", in: window.contentView)?.enclosingScrollView,
                          let document = scroll.documentView, let item = WindowProbe.find("row.spoken", in: document)
                    else { return false }
                    return surface("oracleLatest") == nil && scroll.documentVisibleRect.contains(item.convert(item.bounds, to: document))
                }
                await visit(window, "spokenFollow", 1240, 740, fixed: ["oracleSend"])
                space.conversation.reset()
                await settle(150)
                require(desk.oracleMode.delegate, "voice conversation overwrote typed mode")
            }
        }
        desk.hideInspector()
        desk.reveal(.session)
        await settle()
        if !failed { log("PASS Oracle Delegate, Ask, Ask-only conversation and stale mode cancellation") }
        let closing = try await FixtureAudio(decoder: ASRDecoder(model: model, store: store))
        space.edit("Before closing:", for: target)
        space.prepareVoice(target, selection: nil, source: closing)
        guard let last = space.voice else { throw HubError.invalidInput }
        await last.operation?.value
        last.start()
        await last.operation?.value
        for start in stride(from: 0, to: samples.count, by: 1600) {
            try await closing.append(Array(samples[start..<min(start + 1600, samples.count)]))
        }
        let confirmed = String(decoding: last.preview.utf16.dropLast(last.tentativeLength), as: UTF16.self)
            .trimmingCharacters(in: .whitespacesAndNewlines)
        require(confirmed.lowercased().contains("fox"), "missing real confirmed text before closing")
        window.performClose(nil)
        await waitFor("closing window did not stop recording") { !desk.nativeVisible && space.voice == nil }
        require(space.draft(target) == "Before closing: " + confirmed && closing.finishes == 0,
                "window close lost confirmed words or tried to send")
        if !failed { log("PASS native close preserved confirmed words without sending") }
        log(failed ? "FAIL signed ASR" : "PASS signed ASR")
    }
}

/// Test-only input adapter. It cannot open an input device, install a model or synthesize words.
@MainActor private final class FixtureAudio: LocalSpeechSource {
    let decoder: ASRDecoder
    var level: Float = 0
    var partials = 0
    var finishes = 0
    var report: (@MainActor (LocalSpeechEvent) -> Void)?
    init(decoder: ASRDecoder) { self.decoder = decoder }
    func languages() async -> [Locale] { [Locale(identifier: "en-US")] }
    func authorize() async -> Bool { true }
    func status(_ locale: Locale) async -> LocalSpeechModel { .installed }
    func install(_ locale: Locale) async throws { throw HubError.invalidInput }
    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws { self.report = report }
    func append(_ block: [Float]) async throws {
        level = min(1, sqrt(block.reduce(0) { $0 + $1 * $1 } / Float(block.count)) * 9)
        for update in try await decoder.accept(block) {
            if !update.final { partials += 1 }
            report?(.text(update.text, final: update.final))
        }
    }
    func finish() async throws {
        finishes += 1
        let result = try await decoder.finish()
        report?(.text(result.text, final: result.final))
    }
    func cancel() { report = nil }
}
#endif
