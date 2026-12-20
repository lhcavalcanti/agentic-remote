#if DEBUG
import SwiftUI
import AgenticKit

extension ConnectedSweep {
    static func selection(_ desk: Desk, window: NSWindow, target: Target) async {
        checkIsolation("selection")
        desk.hideInspector()
        desk.space.edit("Draft stays here.", for: target)
        window.setContentSize(.init(width: 1440, height: 960))
        await waitFor("rendered code") { WindowProbe.find("prose.6", in: window.contentView) != nil }
        await waitFor("initial composer focus") { (window.firstResponder as? NSTextView)?.string == "Draft stays here." }
        await settle()
        guard let body = window.contentView,
              let start = WindowProbe.find("prose.1", in: body),
              let end = WindowProbe.find("prose.6", in: body) else { exit(89) }
        func point(_ view: NSView, x: CGFloat, y: CGFloat) -> NSPoint {
            view.convert(NSPoint(x: x, y: view.isFlipped ? y : view.bounds.height - y), to: nil)
        }
        guard let hit = body.hitTest(body.superview!.convert(point(start, x: 14, y: 10), from: nil)) else { exit(89) }
        func event(_ type: NSEvent.EventType, _ location: NSPoint, clicks: Int = 1) -> NSEvent {
            NSEvent.mouseEvent(with: type, location: location, modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                eventNumber: 1, clickCount: clicks, pressure: 1)!
        }
        guard let responder = (hit as? TranscriptTextView)?.selection else { log("FAIL native selection hit"); return }
        let board = testBoard
        defer { board.releaseGlobally() }
        func copy(_ label: String) -> String {
            board.clearContents()
            guard window.firstResponder === responder else {
                require(false, "lost responder: \(label), \(String(describing: window.firstResponder)), focus \(String(describing: ResizeSweep.focus))")
                return ""
            }
            let menu = NSMenu()
            menu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c").target = responder
            let key = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: .command,
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber,
                context: nil, characters: "c", charactersIgnoringModifiers: "c", isARepeat: false, keyCode: 8)!
            require(menu.performKeyEquivalent(with: key), "Command-C was not handled")
            let paste = NSTextView()
            require(paste.readSelection(from: board, type: .string), "missing text: \(label)")
            log("COPY \(label) \(paste.string.prefix(260).debugDescription)")
            return paste.string
        }
        func locate(_ prefix: String, _ index: Int) -> NSPoint {
            guard let view = responder.views.allObjects.first(where: { $0.window === window && $0.string.hasPrefix(prefix) }),
                  let manager = view.layoutManager, let container = view.textContainer else {
                require(false, "missing \(prefix)")
                return .zero
            }
            let glyph = manager.glyphIndexForCharacter(at: index)
            let rect = manager.boundingRect(forGlyphRange: NSRange(location: glyph, length: 1), in: container)
            return view.convert(NSPoint(x: rect.minX + 0.3, y: rect.midY), to: nil)
        }
        // The panel ignores window-server input. Deliver only to its hit-tested text views.
        func drag(_ from: NSPoint, _ to: NSPoint? = nil, clicks: Int = 1) {
            guard let view = body.hitTest(body.superview!.convert(from, from: nil)) as? TranscriptTextView else {
                require(false, "no drag target at \(from)")
                return
            }
            view.mouseDown(with: event(.leftMouseDown, from, clicks: clicks))
            if let to { view.mouseDragged(with: event(.leftMouseDragged, to)) }
            view.mouseUp(with: event(.leftMouseUp, to ?? from, clicks: clicks))
        }
        let excerpt = "ing water and a map.\n\nKeep the map offline.\n\nPack a rain shell.\nCheck the bridge.\nRoute\tDistance\nCedar\t3.5 km\ntrail check\ntrail s"
        let a = locate("Bring", 2)
        let b = locate("trail check", 19)
        require(end.convert(end.bounds, to: nil).contains(b), "code endpoint outside the block")
        for index in 0..<3 {
            if index > 0 {
                desk.reveal(.session)
                await waitFor("return to draft") { (window.firstResponder as? NSTextView)?.string == "Draft stays here." }
            }
            drag(a, b)
            await settle()
            require(copy("blocks") == excerpt, "cross-block copy differs from web v2")
        }
        await visit(window, "blocks", 1440, 960)
        drag(b, a)
        require(copy("reverse") == excerpt, "reverse drag")
        drag(locate("Bring", 8), clicks: 2)
        require(copy("word") == "water", "word selection")
        if let source = hit as? TranscriptTextView {
            require(source.selectedRange() == NSRange(location: 6, length: 5), "native selected range unavailable to accessibility")
            require(source.textStorage?.attribute(.link, at: 19, effectiveRange: nil) as? URL == URL(string: "https://example.org/map"),
                    "lost the approved conversation link")
        }
        drag(locate("Cedar", 1), locate("3.5", 4))
        require(copy("table") == "edar\t3.5 ", "table selection")
        board.clearContents()
        require(responder.tryToPerform(#selector(NSResponder.selectAll(_:)), with: nil), "missing Select All")
        require(responder.tryToPerform(#selector(NSText.copy(_:)), with: nil), "missing Copy")
        await settle()
        let selected = board.string(forType: .string) ?? ""
        require(selected.contains("Check the Cedar Loop") && selected.contains("Watch for ice.") &&
                !selected.contains("Draft stays here."), "Select All not scoped to loaded turns")
        if let info = responder.contextMenu(for: "m0")?.item(withTitle: "Session")?.submenu {
            for (name, value) in [("Copy title", "Trail handoff"), ("Copy path", "/home/demo/work/field-notes"),
                                  ("Copy session ID", "s-1")] {
                choose(name, info)
                require(board.string(forType: .string) == value, "wrong full \(name)")
            }
        } else { require(false, "missing session copy values") }
        desk.reveal(.session)
        await waitFor("tool click from editor") { window.firstResponder is NSTextView }
        let beforeClick = window.firstResponder
        let tool = locate("Read ·", 3)
        drag(tool, NSPoint(x: tool.x + 1, y: tool.y))
        await settle()
        require(window.firstResponder === beforeClick, "tool click stole composer focus")
        drag(locate("Check the Cedar", 6), locate("The northern", 33))
        let turns = copy("messages")
        require(turns.hasPrefix("the Cedar Loop route before departure.") && turns.contains("Read · Route notes") &&
                turns.contains("Bridge checked.\nNo closures.") && turns.hasSuffix("The northern trail is open. Watch"),
                "missing selection across prompts, tools and replies")
        await visit(window, "messages", 1440, 1060)
        drag(locate("Bring", 2), locate("Keep the", 8))
        _ = await desk.space.history(closed: true)
        await desk.space.refresh(automatic: true)
        await waitFor("streaming update") { desk.space.detail?.messages[1].streaming == true }
        await settle()
        require(copy("refresh") == "ing water and a map.\n\nKeep the", "lost selection on refresh")
        func menu(at point: NSPoint) -> NSMenu? {
            (body.hitTest(body.superview!.convert(point, from: nil)) as? TranscriptTextView)?
                .menu(for: event(.rightMouseDown, point))
        }
        func choose(_ title: String, _ menu: NSMenu?) {
            guard let menu, let index = menu.items.firstIndex(where: { $0.title.hasPrefix(title) }) else {
                require(false, "missing \(title)")
                return
            }
            menu.performActionForItem(at: index)
        }
        let linkMenu = menu(at: locate("Bring", 19))
        board.clearContents()
        choose("Copy", linkMenu)
        require(board.string(forType: .string) == "ing water and a map.\n\nKeep the", "context menu changed selection")
        choose("Copy message", linkMenu)
        require(board.string(forType: .string) == desk.space.detail?.messages[1].content, "Markdown source changed")
        require(linkMenu?.item(withTitle: "Copy conversation") == nil, "offered complete copy with missing history")
        choose("Copy loaded messages", linkMenu)
        await settle()
        require(board.string(forType: .string)?.contains("Check the Cedar Loop") == true, "loaded messages unavailable")
        choose("Load earlier messages", linkMenu)
        await settle()
        require(desk.space.detail?.messagesStart == 0, "earlier page not loaded")
        window.setContentSize(.init(width: 1440, height: 2100))
        await settle()
        if let remounted = responder.views.allObjects.first(where: { $0.window === window && $0.string.hasPrefix("Bring") }) {
            require(remounted.selectedRange().location == 2 && remounted.selectedRange().length == 20,
                    "loading history moved selection")
        } else { require(false, "missing selection after history load") }
        drag(locate("-old", 1), locate("Check the Cedar", 5))
        let throughPatch = copy("long diff")
        require(throughPatch.hasPrefix("old\n+new\n+extra 0") && throughPatch.contains("+extra 99") &&
                throughPatch.hasSuffix("Check"), "unmounted patch lines missing")
        let prompt = menu(at: locate("**First", 3))
        if let view = responder.views.allObjects.first(where: { $0.string.hasPrefix("**First") }) {
            require(view.visibleLength < 200, "truncated prompt exposes hidden text to a drag")
        }
        choose("Copy message", prompt)
        let earlier = "**First**\n" + String(repeating: "earlier\n", count: 340) + "  END\n"
        require(board.string(forType: .string) == earlier, "collapsed message lost content")
        drag(locate("-old", 1), locate("+new", 3))
        require(copy("diff") == "old\n+ne", "diff range included line numbers")
        desk.space.chatCovered = true
        let covered = board.changeCount
        responder.copy(nil)
        require(board.changeCount == covered, "hidden chat copied text")
        desk.space.chatCovered = false
        desk.reveal(.search)
        await waitFor("search focus from transcript") { ResizeSweep.focus == .search && window.firstResponder !== responder }
        window.setContentSize(.init(width: 1440, height: 450))
        await settle()
        choose("Copy conversation", prompt)
        await settle()
        let whole = board.string(forType: .string) ?? ""
        require(whole.contains(earlier) && whole.components(separatedBy: "Check the Cedar Loop").count == 2 &&
                whole.hasSuffix("Watch for ice.") && whole.contains("Read · Route notes") &&
                !whole.contains("Generated context") && !whole.contains("Draft stays here."), "wrong history boundary")
        log("HISTORY bytes \(whole.utf8.count)")
        desk.reveal(.session)
        await settle()
        require((window.firstResponder as? NSTextView)?.string == "Draft stays here.", "composer lost focus")
        require(desk.space.draft(target) == "Draft stays here.", "selection changed the draft")
        let snapshot = board.changeCount
        desk.space.edit("", for: target)
        choose("Copy conversation", prompt)
        desk.space.select(Key(computer: "forge", session: "s-3"))
        await settle()
        require(board.changeCount == snapshot, "session switch wrote the clipboard")
        if let other = desk.session.items.first(where: { $0.id != desk.profile.id }) {
            desk.chooseProfile(other.id, from: desk.session.ticket)
            await settle()
            choose("Copy message", prompt)
            require(desk.profile.id == other.id && board.changeCount == snapshot, "profile switch leaked text")
        }
        log(failed ? "FAIL transcript selection" : "PASS transcript selection")
    }

    static let testBoard = NSPasteboard.withUniqueName()
}
#endif
