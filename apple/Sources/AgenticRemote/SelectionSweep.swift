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
        func event(_ type: NSEvent.EventType, _ location: NSPoint, clicks: Int = 1, flags: NSEvent.ModifierFlags = []) -> NSEvent {
            NSEvent.mouseEvent(with: type, location: location, modifierFlags: flags,
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                eventNumber: 1, clickCount: clicks, pressure: 1)!
        }
        guard let responder = (hit as? TranscriptTextView)?.selection else { log("FAIL native selection hit"); return }
        let board = testBoard
        defer { board.releaseGlobally() }
        let command = NSApp.mainMenu?.items.compactMap(\.submenu).flatMap(\.items).first {
            $0.keyEquivalent == "c" && $0.keyEquivalentModifierMask == .command
        }
        require(command?.target == nil && command?.action == #selector(NSText.copy(_:)), "Edit > Copy does not use the responder chain")
        func copy(_ label: String) -> String {
            board.clearContents()
            guard window.firstResponder === responder else {
                require(false, "lost responder: \(label), \(String(describing: window.firstResponder)), focus \(String(describing: ResizeSweep.focus))")
                return ""
            }
            // A never-ordered panel cannot be the app's key window. Dispatch
            // its actual Edit selector from this panel's first responder.
            guard let command, let action = command.action,
                  window.firstResponder?.tryToPerform(action, with: command) == true else {
                require(false, "Command-C was not handled")
                return ""
            }
            let paste = NSTextView()
            require(paste.readSelection(from: board, type: .string), "missing text: \(label)")
            log("COPY \(label) \(paste.string.prefix(260).debugDescription)")
            return paste.string
        }
        func locate(_ view: TranscriptTextView, _ index: Int) -> NSPoint {
            guard let manager = view.layoutManager, let container = view.textContainer else {
                require(false, "missing field layout")
                return .zero
            }
            let glyph = manager.glyphIndexForCharacter(at: index)
            let rect = manager.boundingRect(forGlyphRange: NSRange(location: glyph, length: 1), in: container)
            return view.convert(NSPoint(x: rect.minX + 0.3, y: rect.midY), to: nil)
        }
        func locate(_ prefix: String, _ index: Int) -> NSPoint {
            let candidates = responder.views.allObjects.filter { $0.window === window && $0.string.hasPrefix(prefix) }
            guard let view = candidates.first(where: { $0.string == prefix }) ?? candidates.first else {
                require(false, "missing \(prefix)")
                return .zero
            }
            return locate(view, index)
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
                await waitFor("return to draft") {
                    desk.focus == nil && ResizeSweep.focus == .session &&
                        (window.firstResponder as? NSTextView)?.string == "Draft stays here."
                }
            }
            drag(locate("Bring", 2), locate("trail check", 19))
            require(window.firstResponder === responder, "drag did not acquire the transcript responder")
            await settle()
            require(desk.focus == nil && ResizeSweep.focus == .transcript, "transcript focus did not settle after drag")
            require(copy("blocks") == excerpt, "cross-block copy differs from web v2")
        }
        await visit(window, "blocks", 1440, 960)
        // A live update that moves the pressed field before the first drag doesn't move the anchor:
        // the press keeps the offset it resolved at mouse-down, not the old window point.
        if let source = responder.views.allObjects.first(where: { $0.window === window && $0.string.hasPrefix("Bring") }) {
            let frame = source.frame
            source.mouseDown(with: event(.leftMouseDown, locate(source, 2)))
            source.setFrameOrigin(NSPoint(x: frame.minX + 40, y: frame.minY))
            let to = locate("trail check", 19)
            source.mouseDragged(with: event(.leftMouseDragged, to))
            source.mouseUp(with: event(.leftMouseUp, to))
            source.setFrameOrigin(frame.origin)
            require(copy("moved press") == excerpt, "a move before the first drag moved the anchor")
        } else { require(false, "missing Bring field") }
        drag(b, a)
        require(copy("reverse") == excerpt, "reverse drag")
        drag(locate("Bring", 8), clicks: 2)
        require(copy("word") == "water", "word selection")
        if let source = hit as? TranscriptTextView {
            require(source.selectedRange() == NSRange(location: 6, length: 5), "native selected range unavailable to accessibility")
            require(source.textStorage?.attribute(.link, at: 19, effectiveRange: nil) as? URL == URL(string: "https://example.org/map"),
                    "lost the approved conversation link")
            require(source.linkTextAttributes?[.cursor] as? NSCursor == NSCursor.pointingHand, "a link shows the I-beam")
            // VoiceOver activates a link through clicked(onLink:at:): it goes through the app's opener, like a click.
            let opener = source.open
            var opened: URL?
            source.open = { opened = $0 }
            source.clicked(onLink: URL(string: "https://example.org/map")!, at: 19)
            source.open = opener
            require(opened == URL(string: "https://example.org/map"), "an accessibility link activation skipped the app's opener")
        }
        drag(locate("Cedar", 1), locate("3.5", 4))
        require(copy("table") == "edar\t3.5 ", "table selection")
        if let command {
            require(responder.validateMenuItem(command), "Copy disabled over a selection")
            responder.clear()
            require(!responder.validateMenuItem(command), "Copy enabled with nothing selected, so Command-C keeps the old clipboard")
        }
        board.clearContents()
        require(responder.tryToPerform(#selector(NSResponder.selectAll(_:)), with: nil), "missing Select All")
        require(responder.tryToPerform(#selector(NSText.copy(_:)), with: nil), "missing Copy")
        // Clicking the composer clears the selection; the requested copy still finishes.
        responder.clear()
        await TranscriptClipboard.finishCopy()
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
        // A tool label is a fold button: the arrow, and a double click folds once and selects no word.
        if let label = field("Read ·"), label.tap != nil {
            label.cursorUpdate(with: event(.mouseMoved, tool))
            require(NSCursor.current == NSCursor.arrow, "a tool label shows the I-beam")
            let shown = field("Bridge checked") != nil
            drag(tool)
            drag(tool, clicks: 2)
            await settle()
            require((field("Bridge checked") != nil) != shown && label.selectedRange().length == 0 &&
                    window.firstResponder === beforeClick, "a double click on a tool label did more than fold it")
            drag(tool)
            await settle()
        } else { require(false, "missing tool label") }
        drag(locate("Check the Cedar", 6), locate("The northern", 33))
        let turns = copy("messages")
        require(turns.hasPrefix("the Cedar Loop route before departure.") && turns.contains("Read · Route notes") &&
                turns.contains("Bridge checked.\nNo closures.") && turns.hasSuffix("The northern trail is open. Watch"),
                "missing selection across prompts, tools and replies")
        drag(locate("Check the Cedar", 6))
        shiftClick(locate("The northern", 33))
        require(copy("shift messages") == turns, "Shift-click across messages differs from the drag")
        await visit(window, "messages", 1440, 1060)
        drag(locate("Bring", 2), locate("Keep the", 8))
        let trailing = locate("Keep the", 8)
        choose("Copy", menu(at: NSPoint(x: trailing.x - 1, y: trailing.y)))
        require(board.string(forType: .string) == "ing water and a map.\n\nKeep the", "trailing half of glyph lost excerpt")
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
        await TranscriptClipboard.finishCopy()
        require(board.string(forType: .string)?.contains("Check the Cedar Loop") == true, "loaded messages unavailable")
        // Rule 2: a refresh that leaves the selected rows' shown text alone
        // keeps the selection. A change inside it clears the selection.
        func advance() async {
            _ = await desk.space.history(closed: true)
            await desk.space.refresh(automatic: true)
            await settle()
        }
        let kept = "ing water and a map.\n\nKeep the"
        drag(locate("Bring", 2), locate("Keep the", 8))
        require(copy("before refresh") == kept, "missing selection before refresh")
        await advance()
        require(field("Bring")?.selectedRange() == NSRange(location: 2, length: 20) && copy("same value") == kept,
                "a revision with the same text cleared the selection")
        await advance()
        await waitFor("outside change") { field("The northern")?.string.contains("Snow melted") == true }
        require(field("Bring")?.selectedRange() == NSRange(location: 2, length: 20) && copy("outside change") == kept,
                "a change outside the selection cleared it")
        await advance()
        await waitFor("inside change") { field("Bring juice") != nil }
        require(field("Bring juice")?.selectedRange().length == 0 && field("Keep the")?.selectedRange().length == 0,
                "changed text kept a highlight")
        let cleared = board.changeCount
        responder.copy(nil)
        await TranscriptClipboard.finishCopy()
        require(board.changeCount == cleared, "copied a selection whose text changed")
        drag(locate("Bring", 2), locate("Keep the", 8))
        require(copy("reselected") == "ing juice and a map.\n\nKeep the", "could not reselect the changed reply")
        choose("Load earlier messages", linkMenu)
        await settle()
        require(desk.space.detail?.messagesStart == 0, "earlier page not loaded")
        window.setContentSize(.init(width: 1440, height: 2100))
        await settle()
        if let remounted = responder.views.allObjects.first(where: { $0.window === window && $0.string.hasPrefix("Bring") }) {
            require(remounted.selectedRange().location == 2 && remounted.selectedRange().length == 20,
                    "loading history moved selection")
        } else { require(false, "missing selection after history load") }
        if let byline = responder.views.allObjects.first(where: { $0.key.block.message == "diff" && $0.string == "Copilot SDK" }) {
            drag(point(byline, x: 1, y: 6), locate("-old", 3))
            require(copy("divider").hasPrefix("Copilot SDK"), "byline of a divider-first message cannot start selection")
        } else { require(false, "missing diff byline") }
        if let old = responder.views.allObjects.first(where: { $0.string == "-old" }) {
            drag(point(old, x: old.bounds.maxX - 0.5, y: 8), locate("+new", 3))
            require(copy("line break") == "\n+ne", "leading diff newline was dropped")
        }
        drag(locate("-old", 1), locate("Check the Cedar", 5))
        let throughPatch = copy("long diff")
        require(throughPatch.hasPrefix("old\n+new\n+extra 0") && throughPatch.contains("+extra 99") &&
                throughPatch.hasSuffix("Check"), "unmounted patch lines missing")
        drag(locate("-old", 1))
        shiftClick(locate("Check the Cedar", 5))
        require(copy("shift long diff") == throughPatch, "Shift-click across an unmounted diff differs from the drag")
        if let scroll = responder.views.allObjects.first(where: { $0.string == "-old" })?.enclosingScrollView {
            scroll.contentView.scroll(to: NSPoint(x: 0, y: 1350))
            scroll.reflectScrolledClipView(scroll.contentView)
            await settle()
            let inside = responder.views.allObjects.first { $0.window === window && $0.string == "+extra 65" }
            require(inside?.selectedRange().length == 9, "remounted diff interior is not highlighted")
            scroll.contentView.scroll(to: .zero)
            scroll.reflectScrolledClipView(scroll.contentView)
            await settle()
        } else { require(false, "missing nested diff viewport") }
        let prompt = menu(at: locate("**First", 3))
        if let view = responder.views.allObjects.first(where: { $0.string.hasPrefix("**First") }) {
            require(view.visibleLength < 200, "truncated prompt exposes hidden text to a drag")
        }
        choose("Copy message", prompt)
        let earlier = "**First**\n" + String(repeating: "earlier\n", count: 340) + "  END\n"
        require(board.string(forType: .string) == earlier, "collapsed message lost content")
        drag(locate("-old", 1), locate("+new", 3))
        require(copy("diff") == "old\n+ne", "diff range included line numbers")
        // A press whose view shows another row by the first drag event or the release starts nothing,
        // and Shift on a line that isn't its frozen text doesn't arm a drag.
        if let line = responder.views.allObjects.first(where: { $0.window === window && $0.string == "-old" }),
           let other = responder.views.allObjects.first(where: { $0.window === window && $0.string == "+new" }) {
            let (key, text) = (line.key, line.string)
            let from = locate(line, 1), away = locate("Bring", 8)
            for dragged in [true, false] {
                line.mouseDown(with: event(.leftMouseDown, from))
                (line.key, line.string) = (other.key, other.string)
                if dragged { line.mouseDragged(with: event(.leftMouseDragged, away)) }
                line.mouseUp(with: event(.leftMouseUp, dragged ? away : from))
                (line.key, line.string) = (key, text)
                responder.restore(line)
                require(copy(dragged ? "changed press drag" : "changed press click") == "old\n+ne",
                        "a press began in text that replaced the pressed text")
            }
            line.string = "-stale"
            line.mouseDown(with: event(.leftMouseDown, locate(line, 1), flags: .shift))
            line.mouseDragged(with: event(.leftMouseDragged, away, flags: .shift))
            line.mouseUp(with: event(.leftMouseUp, away, flags: .shift))
            line.string = text
            responder.restore(line)
            require(copy("stale shift") == "old\n+ne", "Shift on a stale line armed a drag")
        } else { require(false, "missing diff lines") }
        drag(locate("Generated context", 2), locate("-old", 3))
        require(copy("rejected drag") == "old\n+ne", "a drag from an unselectable row moved the selection")
        desk.space.chatCovered = true
        let covered = board.changeCount
        responder.copy(nil)
        require(board.changeCount == covered, "hidden chat copied text")
        guard let info = prompt?.item(withTitle: "Session")?.submenu, board === TranscriptClipboard.board else { exit(89) }
        func checkInactive(_ reason: String) {
            for name in ["Copy title", "Copy path", "Copy session ID"] {
                let count = board.changeCount
                choose(name, info)
                require(board.changeCount == count, "\(reason) wrote \(name)")
            }
        }
        checkInactive("covered selection")
        desk.space.chatCovered = false
        desk.reveal(.search)
        await waitFor("search focus from transcript") { ResizeSweep.focus == .search && window.firstResponder !== responder }
        window.setContentSize(.init(width: 1440, height: 450))
        await settle()
        choose("Copy conversation", prompt)
        // Rule 3: a requested copy finishes while a panel covers the chat.
        desk.space.chatCovered = true
        await TranscriptClipboard.finishCopy()
        desk.space.chatCovered = false
        let whole = board.string(forType: .string) ?? ""
        require(whole.contains(earlier) && whole.components(separatedBy: "Check the Cedar Loop").count == 2 &&
                whole.hasSuffix("Watch for ice.") && whole.contains("Read · Route notes") &&
                !whole.contains("Generated context") && !whole.contains("Draft stays here."), "wrong history boundary")
        log("HISTORY bytes \(whole.utf8.count)")
        if let view = responder.views.allObjects.first(where: { $0.window === window && $0.string.hasPrefix("The northern") }),
           let scroll = view.enclosingScrollView {
            let start = locate("The northern", 5)
            let edge = scroll.convert(scroll.bounds, to: nil)
            let past = NSPoint(x: start.x, y: edge.maxY + 24)
            view.mouseDown(with: event(.leftMouseDown, start))
            view.mouseDragged(with: event(.leftMouseDragged, past))
            await waitFor("drag did not retire the original row") { view.window == nil }
            let before = scroll.documentVisibleRect.minY
            // Lazy height estimates can change as earlier rows mount. Verify
            // the start is reached, not a monotone sequence of pixel offsets.
            await waitFor("autoscroll stopped when source unmounted") { scroll.documentVisibleRect.minY < 2 }
            log("SCROLL retired at \(before), ended at \(scroll.documentVisibleRect.minY)")
            // The scroll that reached the top is laid out only after it: the drag extends once more when nothing moves.
            await settle()
            view.mouseUp(with: event(.leftMouseUp, past))
            let held = copy("held drag")
            require(held.contains("Check the Cedar Loop") && held.contains("**First"), "held drag missed the rows of its last scroll")
            // A reply drawn again from its cached blocks isn't a parsing preview, whatever an earlier preview left.
            let reply = "m1"
            await waitFor("cached reply still mounted at the top") {
                !responder.views.allObjects.contains { $0.window === window && $0.key.block.message == reply }
            }
            // A reply's preview of text the selection already holds isn't a change (rule 2): Copy keeps it.
            // Select All's Copy exports Markdown asynchronously, so each read waits for it.
            func copyAll(_ label: String) async -> String {
                board.clearContents()
                require(responder.tryToPerform(#selector(NSText.copy(_:)), with: nil), "missing Copy: \(label)")
                await TranscriptClipboard.finishCopy()
                return board.string(forType: .string) ?? ""
            }
            require(responder.tryToPerform(#selector(NSResponder.selectAll(_:)), with: nil), "missing Select All")
            let everything = await copyAll("all before preview")
            responder.present(TranscriptPresentation(parsing: true), at: TranscriptSlot(block: .init(message: reply, block: 0), call: .primary))
            require(!everything.isEmpty, "Select All copied nothing")
            let previewed = await copyAll("all while previewing")
            require(previewed == everything, "a preview of selected text cleared the selection")
            await waitFor("cached reply did not remount") {
                if responder.views.allObjects.contains(where: { $0.window === window && $0.key.block.message == reply }) { return true }
                scroll.contentView.scroll(to: NSPoint(x: 0, y: scroll.documentVisibleRect.minY + 120))
                scroll.reflectScrolledClipView(scroll.contentView)
                return false
            }
            await settle()
            let parsed = await copyAll("all after parse")
            require(parsed == everything, "the parsed reply cleared the selection")
            board.clearContents()
            require(responder.tryToPerform(#selector(NSResponder.selectAll(_:)), with: nil), "missing Select All")
            require(responder.tryToPerform(#selector(NSText.copy(_:)), with: nil), "missing Copy")
            await TranscriptClipboard.finishCopy()
            // Select All exports each message's Markdown as the session holds it now.
            let shown = desk.space.detail?.messages.first { $0.id == reply }?.content ?? ""
            require(!shown.isEmpty && board.string(forType: .string)?.contains(shown) == true, "Select All skipped a cached reply")
            scroll.contentView.scroll(to: .zero)
            scroll.reflectScrolledClipView(scroll.contentView)
            await settle()
        } else { require(false, "missing autoscroll start") }
        func field(_ prefix: String) -> TranscriptTextView? {
            responder.views.allObjects.first { $0.window === window && $0.string.hasPrefix(prefix) }
        }
        func shiftClick(_ location: NSPoint) {
            guard let view = body.hitTest(body.superview!.convert(location, from: nil)) as? TranscriptTextView else {
                require(false, "missing shift target")
                return
            }
            view.mouseDown(with: event(.leftMouseDown, location, flags: .shift))
            view.mouseUp(with: event(.leftMouseUp, location, flags: .shift))
        }
        desk.reveal(.session)
        await settle()
        require((window.firstResponder as? NSTextView)?.string == "Draft stays here.", "composer lost focus")
        require(desk.space.draft(target) == "Draft stays here.", "selection changed the draft")
        guard let other = desk.session.items.first(where: { $0.id != desk.profile.id }),
              let endpoint, desk.layoutDefaults == nil else { log("FAIL missing isolated second profile"); exit(89) }
        let original = desk.space
        let firstID = desk.profile.id
        desk.space.edit("", for: target)
        let snapshot = board.changeCount
        choose("Copy conversation", prompt)
        desk.chooseProfile(other.id, from: desk.session.ticket)
        require(desk.profile.id == other.id, "failed to switch profiles")
        let retained = desk.space !== original
        if retained {
            require(original.selection == target && original.chatCovered, "original profile not parked")
        }
        checkInactive("switched profile")
        choose("Copy message", prompt)
        desk.chooseProfile(firstID, from: desk.session.ticket)
        // Return before the export can run or the original responder can be dismantled.
        original.chatCovered = false
        checkInactive("previous visit")
        await settle()
        require(desk.profile.id == firstID && board.changeCount == snapshot, "stale export after profile round trip")
        if retained { require(original.selection == target, "return lost the parked selection") }
        desk.chooseProfile(other.id, from: desk.session.ticket)
        do {
            var second = desk.profile
            second.origin = try Origin(endpoint)
            second.mode = .native
            try desk.session.apply(.save(second, connect: true), from: desk.session.ticket)
        } catch { require(false, "could not set up second synthetic profile"); return }
        await waitFor("second profile with same session ID") {
            desk.profile.id == other.id && desk.space.selection?.key == target.key && desk.space.detail?.key == target.key
        }
        checkInactive("same session ID on another profile")
        require(board.changeCount == snapshot, "parked profile changed pasteboard")
        log("VISIT retained=\(retained) sameID=\(desk.space.selection?.key == target.key) delta=\(board.changeCount - snapshot)")
        window.setContentSize(.init(width: 1440, height: 1060))
        await waitFor("same-ID transcript rendered") { WindowProbe.find("prose.1", in: body) != nil }
        if let current = WindowProbe.find("prose.1", in: body) {
            let second = menu(at: point(current, x: 14, y: 10))
            let metadata = second?.item(withTitle: "Session")?.submenu
            choose("Copy session ID", metadata)
            require(board.string(forType: .string) == "s-1", "active profile metadata unavailable")
            let stamp = board.changeCount
            choose("Copy loaded messages", second)
            desk.space.select(Key(computer: "forge", session: "s-3"))
            await settle()
            require(board.changeCount == stamp, "session switch wrote the clipboard")
        }
        log(failed ? "FAIL transcript selection" : "PASS transcript selection")
    }

    static let testBoard = NSPasteboard.withUniqueName()
}
#endif
