#if DEBUG
import SwiftUI
import AgenticKit

extension ConnectedSweep {
    static var holdMiddle = false
    static var holdPatch = false
    static var heldDiff: String?
    static var heldMiddle: (token: UUID, source: String)?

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
        let reverse = desk.scheme == .light
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_INTERVALS"] == "1" {
            await checkIntervals()
            require(desk.space.draft(target) == "Draft stays here.", "interval selection changed the draft")
            checkIsolation("selection intervals")
            log(failed ? "FAIL transcript selection" : "PASS transcript selection")
            return
        }
        if ProcessInfo.processInfo.environment["SYNTHETIC_UI_ANCHORS"] == "1" {
            checkAnchorHistories()
            await checkParagraphAnchors()
            require(desk.space.draft(target) == "Draft stays here.", "anchor selection changed the draft")
            checkIsolation("paragraph anchors")
            log(failed ? "FAIL transcript selection" : "PASS transcript selection")
            return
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
        await responder.finishCopy()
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
        let trailing = locate("Keep the", 8)
        choose("Copy", menu(at: NSPoint(x: trailing.x - 1, y: trailing.y)))
        require(board.string(forType: .string) == "ing water and a map.\n\nKeep the", "trailing half of glyph lost excerpt")
        drag(locate("Bring", 2), locate("Keep the", 8))
        // Keep a normal viewport here. Laying out the whole reply at once
        // can pin the first selected views in SwiftUI's hidden reuse pool.
        _ = await desk.space.history(closed: true)
        await desk.space.refresh(automatic: true)
        await waitFor("streaming update and trailing prose") {
            desk.space.detail?.messages[1].streaming == true && responder.views.allObjects.contains {
                $0.window === window && $0.key.block == .init(message: "m3", block: 48) && $0.key.isBody
            }
        }
        responder.position?.wrappedValue.scrollTo(edge: .top)
        await waitFor("updated reply not selectable") { ready("Bring", at: 19) && ready("Keep the", at: 8) }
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
        await responder.finishCopy()
        require(board.string(forType: .string)?.contains("Check the Cedar Loop") == true, "loaded messages unavailable")
        func moveToTail(until retired: () -> Bool) async {
            window.setContentSize(.init(width: 1440, height: 450))
            // Let the lazy stack see the compact viewport before scrolling.
            // Moving the AppKit clip view alone can leave its old rows mounted.
            await waitFor("missing compact transcript") {
                body.layoutSubtreeIfNeeded()
                guard let scroll = WindowProbe.find("chatDocument", in: body)?.enclosingScrollView else { return false }
                return scroll.contentSize.height <= 450 && scroll.contentSize.height > 0
            }
            responder.position?.wrappedValue.scrollTo(edge: .bottom)
            await waitFor("compact viewport did not retire the selected rows at the tail") {
                body.layoutSubtreeIfNeeded()
                guard let scroll = WindowProbe.find("chatDocument", in: body)?.enclosingScrollView,
                      let document = scroll.documentView, scroll.contentSize.height <= 450 else { return false }
                let bottom = document.isFlipped ? max(0, document.bounds.height - scroll.contentSize.height) : 0
                return abs(bottom - scroll.documentVisibleRect.minY) < 2 && retired()
            }
        }
        func retireReply() async {
            let selected = Set(responder.views.allObjects.filter {
                $0.window === window && $0.key.block.message == "m1" && $0.selectedRange().length > 0
            }.map(\.key))
            require(!selected.isEmpty, "missing selected views before retirement")
            // The same prose index exists in both replies. Check the selected
            // native fields by message and path, including any remounted views.
            await moveToTail {
                !responder.views.allObjects.contains { $0.window === window && selected.contains($0.key) }
            }
            log("RETIRE \(selected.count) selected fields, \(responder.views.allObjects.count { $0.window === window && selected.contains($0.key) }) still attached")
        }
        await retireReply()
        _ = await desk.space.history(closed: true)
        await desk.space.refresh(automatic: true)
        await waitFor("sibling paragraph not updated") { desk.space.detail?.messages[1].content.contains("Pack a jacket.") == true }
        require(!responder.views.allObjects.contains { $0.window === window && $0.string.hasPrefix("Bring") },
                "selection was mounted during sibling rewrite")
        board.clearContents()
        responder.copy(nil)
        await responder.finishCopy()
        require(board.string(forType: .string) == "ing water and a map.\n\nKeep the", "lost unchanged offscreen excerpt")
        func showReplies() async {
            window.setContentSize(.init(width: 1440, height: 3400))
            responder.position?.wrappedValue.scrollTo(edge: .top)
            await waitFor("replies did not remount") { ready("-river old", at: 1) && ready("New streamed", at: 3) }
            await settle()
        }
        func changeOffscreen() async {
            await retireReply()
            _ = await desk.space.history(closed: true)
            await desk.space.refresh(automatic: true)
        }
        await showReplies()
        let lower = locate("-river", 1), upper = locate("+river", 6)
        drag(reverse ? upper : lower, reverse ? lower : upper)
        require(copy("diff before append") == "river old\n crossing\n+river", "wrong initial diff selection")
        await changeOffscreen()
        require(desk.space.detail?.messages[1].content.contains("+lower line") == true, "diff did not grow")
        board.clearContents()
        responder.copy(nil)
        await responder.finishCopy()
        let offscreen = board.string(forType: .string)
        require(offscreen == "river old bank\n crossing open\n+river",
                "diff selection must include growing interior lines but stop at the partial endpoint")
        await showReplies()
        let highlighted = ["-river old bank", " crossing open", "+river new bank"].compactMap { line -> String? in
            guard let view = responder.views.allObjects.first(where: { $0.window === window && $0.string == line }) else { return nil }
            return (view.string as NSString).substring(with: view.selectedRange())
        }.joined(separator: "\n")
        log("DIFF reverse=\(reverse) remounted=\(highlighted.debugDescription) offscreen=\(String(describing: offscreen))")
        require(highlighted == offscreen && copy("remounted diff") == highlighted, "offscreen copy differs from rendered selection")
        func revealTail(_ last: String) async {
            guard let scroll = responder.views.allObjects.first(where: { $0.window === window && $0.string.hasPrefix("-river") })?.enclosingScrollView,
                  let document = scroll.documentView else { require(false, "missing streaming diff"); return }
            scroll.contentView.scroll(to: NSPoint(x: 0, y: max(0, document.bounds.height - scroll.contentSize.height)))
            scroll.reflectScrolledClipView(scroll.contentView)
            await waitFor("missing diff tail \(last)") {
                responder.views.allObjects.contains { $0.window === window && $0.string == last }
            }
        }
        drag(locate("-river", 1), locate("New streamed", 3))
        await revealTail("+bridge 27")
        await changeOffscreen()
        await showReplies()
        await revealTail("+bridge 91")
        require(!responder.views.allObjects.contains { $0.window === window && $0.string == "+bridge 27" },
                "former diff tail still mounted")
        board.clearContents()
        responder.copy(nil)
        await responder.finishCopy()
        let extended = board.string(forType: .string) ?? ""
        let expectedLines = (0..<92).map { "+bridge \($0)" }
        let copiedLines = extended.components(separatedBy: "\n").filter { $0.hasPrefix("+bridge ") }
        log("PATCH expected=\(expectedLines.count) copied=\(copiedLines.count)")
        require(copiedLines == expectedLines && extended.hasSuffix("New"), "growing diff duplicated or dropped a selected line")
        drag(locate("New streamed", 0), locate("The northern", 33))
        require(copy("two replies").hasSuffix("The northern trail is open. Watch"), "second reply not selected")
        await changeOffscreen()
        let beforeEdit = board.changeCount
        var refreshed = false
        responder.copyExcerpt { source in
            if !refreshed {
                _ = await desk.space.history(closed: true)
                await desk.space.refresh(automatic: true)
                refreshed = true
            }
            return await ReadingDocument.parse(source, mode: .conversation)
        }
        await waitFor("no edit during parse") { refreshed && desk.space.detail?.messages.last?.content.hasPrefix("Closed") == true }
        await settle()
        require(board.changeCount == beforeEdit, "published deleted text from another selected reply")
        await showReplies()
        drag(locate("Bring", 2), locate("Keep the", 8))
        _ = await desk.space.history(closed: true)
        await desk.space.refresh(automatic: true)
        await waitFor("changed streaming text") {
            responder.views.allObjects.contains { $0.window === window && $0.string.contains("Bring juice") }
        }
        responder.drag(event(.leftMouseDragged, locate("Keep the", 8)))
        require(copy("changed") == "ing juice and a map.\n\nKeep the", "copied stale selected bytes")
        drag(locate("New streamed", 0), locate("New streamed", 12))
        require(copy("before removal") == "New streamed", "missing selection before shortening")
        _ = await desk.space.history(closed: true)
        await desk.space.refresh(automatic: true)
        await waitFor("reply shortened") {
            desk.space.detail?.messages[1].content.contains("New streamed") == false &&
                WindowProbe.find("prose.6", in: body) != nil && WindowProbe.find("prose.7", in: body) == nil
        }
        let beforeRemoval = board.changeCount
        responder.copy(nil)
        await responder.finishCopy()
        require(board.changeCount == beforeRemoval, "copied a paragraph deleted during reparse")
        drag(locate("Bring", 2), locate("Keep the", 8))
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
        await responder.finishCopy()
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
            view.mouseUp(with: event(.leftMouseUp, past))
            require(copy("held drag").contains("Check the Cedar Loop"), "held drag missed original prompt")
        } else { require(false, "missing autoscroll start") }
        func field(_ prefix: String) -> TranscriptTextView? {
            responder.views.allObjects.first { $0.window === window && $0.string.hasPrefix(prefix) }
        }
        func ready(_ prefix: String, at offset: Int) -> Bool {
            guard let view = field(prefix), !view.visibleRect.isEmpty else { return false }
            return body.hitTest(body.superview!.convert(locate(prefix, offset), from: nil)) === view
        }
        func refreshSurvey() async {
            _ = await desk.space.history(closed: true)
            await desk.space.refresh(automatic: true)
        }
        func nextSurvey() async {
            await refreshSurvey()
            if let messages = desk.space.detail?.messages, messages.contains(where: { $0.role == "activity" }) {
                let displayed = Transcript.matching(messages, query: responder.query)
                await waitFor("activity revision did not reach the transcript") {
                    responder.messages.elementsEqual(displayed) {
                        $0.id == $1.id && $0.content == $1.content && $0.activityGroupId == $1.activityGroupId &&
                            $0.activityStatus == $1.activityStatus && $0.activityResult == $1.activityResult
                    }
                }
                body.layoutSubtreeIfNeeded()
                return
            }
            guard holdMiddle, let source = desk.space.detail?.messages.first(where: { $0.id == "pending-middle" })?.content else {
                await settle()
                return
            }
            // The tall and short replies deliberately reuse their endpoints and
            // ID. Wait for this parser and this byline, not the previous layout.
            var waiting = "parser"
            await waitFor("delayed reply did not reach its placeholder") {
                waiting = "parser and responder source"
                guard heldMiddle?.source == source, responder.messages.first(where: { $0.id == "pending-middle" })?.content == source else {
                    return false
                }
                body.layoutSubtreeIfNeeded()
                let rows = responder.views.allObjects.filter { $0.window === window && $0.key.block.message == "pending-middle" }
                waiting = "previous body retirement"
                guard rows.contains(where: { row in
                    if case .parsing(let current) = row.source { return current == source && !row.visibleRect.isEmpty }
                    return false
                }), !rows.contains(where: { row in
                    if case .parsing = row.source { return false }
                    return row.key.isBody && !row.visibleRect.isEmpty
                }) else { return false }
                waiting = "current byline"
                guard rows.contains(where: { row in
                    if case .message(let text, nil) = row.source { return text == source && !row.visibleRect.isEmpty }
                    return false
                }) else { return false }
                for (text, offset) in [("First endpoint.", 6), ("Last endpoint.", 4)] {
                    waiting = text
                    guard ready(text, at: offset) else { return false }
                }
                waiting = "ready"
                return true
            }
            log("PLACEHOLDER \(source.prefix(18).debugDescription) \(waiting)")
        }
        func showSurvey() async {
            window.setContentSize(.init(width: 1440, height: 2900))
            await waitFor("survey not rendered") { field("Start here.") != nil }
            await settle()
        }
        func hideSurvey() async {
            await moveToTail { field("Read · Survey") == nil && field("Route inspected") == nil }
        }
        func holdInside(_ prefix: String, expected: String, fromInside: Bool = false) async {
            let startText = fromInside ? prefix : "Start here."
            guard let source = field(startText), let nested = field(prefix)?.enclosingScrollView,
                  let outer = field("Start here.")?.enclosingScrollView, outer !== nested else {
                require(false, "missing nested scroll for \(prefix)")
                return
            }
            let from = locate(startText, 3)
            let edge = nested.convert(nested.bounds, to: nil)
            let to = NSPoint(x: edge.minX + 170, y: edge.minY + (fromInside ? -6 : 3))
            let initial = outer.documentVisibleRect.minY
            source.mouseDown(with: event(.leftMouseDown, from))
            source.mouseDragged(with: event(.leftMouseDragged, to))
            await waitFor("nested selection did not advance in \(prefix)") {
                nested.documentVisibleRect.minY >= 165
            }
            source.mouseUp(with: event(.leftMouseUp, to))
            let text = copy("nested \(prefix)")
            log("NESTED \(prefix) fromInside=\(fromInside) moved=\(nested.documentVisibleRect.minY) outer=\(outer.documentVisibleRect.minY - initial)")
            require(nested.documentVisibleRect.minY > 90 && text.contains(expected) && !text.contains("End of survey.") &&
                    abs(outer.documentVisibleRect.minY - initial) < 2, "drag did not scroll \(prefix)")
            await waitFor("nested viewport did not reset") {
                if nested.documentVisibleRect.minY == 0 { return true }
                nested.contentView.scroll(to: .zero)
                nested.reflectScrolledClipView(nested.contentView)
                return false
            }
        }
        func noCopy(_ reason: String) async {
            let initial = board.changeCount
            responder.copy(nil)
            await responder.finishCopy()
            log("STALE \(reason) delta=\(board.changeCount - initial)")
            require(board.changeCount == initial, reason)
        }
        await nextSurvey()
        await showSurvey()
        drag(locate("Read · Survey", 0), locate("Read · Survey", 4))
        require(copy("running label") == "Read", "running label selection missing")
        await nextSurvey()
        require(field("Read · Survey")?.selectedRange().length == 4 && copy("completed label") == "Read",
                "label selection lost on completion")
        await holdInside("+mile 0", expected: "+mile 18")
        await holdInside("+mile 0", expected: "+mile 18", fromInside: true)
        drag(locate("Discard this", 0), locate("Discard this", 12))
        require(copy("discard") == "Discard this", "missing paragraph before removal")
        await nextSurvey()
        await waitFor("paragraph change and subsequent tool did not finish layout") {
            field("Discard this") == nil && field("Successor") != nil && field("+mile 0") != nil && ready("Read · Survey", at: 2)
        }
        require(field("Successor")?.selectedRange().length == 0, "successor inherited the deleted selection")
        await noCopy("deleted paragraph copied its successor")
        shiftClick(locate("End of survey.", 3))
        await checkExcerpt("deleted paragraph anchor", expected: nil) { responder.contextMenu(for: "m1") }
        require(field("Successor")?.selectedRange().length == 0, "Shift-click adopted a deleted paragraph's successor")
        func expandSurvey() async {
            if field("Read · Survey") == nil {
                await waitFor("missing survey group hit target") { ready("Read 1 file", at: 3) }
                drag(locate("Read 1 file", 3))
            }
            await waitFor("missing survey call hit target") { ready("Read · Survey", at: 2) }
            if field("Route inspected") == nil && field("Inspection withdrawn") == nil {
                drag(locate("Read · Survey", 2))
                await waitFor("missing survey output hit target") {
                    ready("Route inspected", at: 3) || ready("Inspection withdrawn", at: 3)
                }
            }
        }
        func selectOutput() {
            drag(locate("Route inspected", 0), locate("Route inspected", 15))
            require(copy("result") == "Route inspected", "tool output selection missing")
        }
        await expandSurvey()
        await holdInside("Route inspected", expected: "note 18")
        await holdInside("Route inspected", expected: "note 18", fromInside: true)
        drag(locate("Start here.", 0), locate("Start here.", 5))
        drag(locate("Read · Survey", 2))
        await waitFor("tool did not collapse for unrelated selection") { field("Route inspected") == nil }
        require(copy("unrelated collapse") == "Start", "collapsing unrelated output cleared prose")
        await expandSurvey()
        selectOutput()
        drag(locate("Read · Survey", 2))
        await waitFor("tool did not collapse") { field("Route inspected") == nil }
        await noCopy("collapsed tool output still selected")
        await expandSurvey()
        drag(locate("Route inspected", 3))
        let heldMenu = responder.contextMenu(for: "tool:survey")
        drag(locate("Read · Survey", 2))
        await waitFor("anchor output did not collapse") { field("Route inspected") == nil }
        shiftClick(locate("End of survey.", 3))
        await noCopy("collapsed output anchor survived Shift-click")
        let anchorRevision = board.changeCount
        choose("Copy", heldMenu)
        await responder.finishCopy()
        require(board.changeCount == anchorRevision, "menu copied a hidden output anchor")
        await expandSurvey()
        selectOutput()
        await hideSurvey()
        require(copy("offscreen result") == "Route inspected", "scrolling alone lost a tool selection")
        await nextSurvey()
        require(desk.space.detail?.messages.first { $0.id == "tool:survey" }?.activityResult?.hasPrefix("Inspection withdrawn") == true,
                "result unchanged")
        await noCopy("stale offscreen result copied")
        await nextSurvey()
        await showSurvey()
        await expandSurvey()
        selectOutput()
        drag(locate("Read 1 file", 2))
        await waitFor("group did not collapse") { field("Read · Survey") == nil }
        await noCopy("collapsed group still selected")
        await expandSurvey()
        selectOutput()
        await hideSurvey()
        await nextSurvey()
        require(copy("offscreen grouped result") == "Route inspected", "stable grouped result lost on refresh")
        await nextSurvey()
        require(desk.space.detail?.messages.first { $0.id == "tool:survey" }?.activityResult?.hasPrefix("Inspection withdrawn") == true,
                "grouped result unchanged")
        await noCopy("stale grouped result copied")
        await showSurvey()
        await expandSurvey()
        drag(locate("Inspection withdrawn", 0), locate("Inspection withdrawn", 10))
        require(copy("revised result") == "Inspection", "updated tool result not selectable")
        await hideSurvey()
        await nextSurvey()
        require(desk.space.detail?.messages.contains { $0.id == "tool:replacement" } == true, "nested call was not replaced")
        await noCopy("replaced tool call kept old selection")
        window.setContentSize(.init(width: 1440, height: 2100))
        await nextSurvey()
        await waitFor("missing recovery test reply") { field("Visible question.") != nil && field("Visible answer.") != nil }
        await settle()
        drag(locate("Visible question.", 0), locate("Visible answer.", 14))
        let surrounding = copy("around recovery")
        require(surrounding.hasPrefix("Visible question.") && surrounding.hasSuffix("Visible answer") &&
                !surrounding.contains("Recovery instruction."), "recovery prompt included in drag")
        board.clearContents()
        choose("Copy", menu(at: locate("Visible question.", 4)))
        require(board.string(forType: .string) == surrounding && !surrounding.contains("Recovery instruction."),
                "recovery prompt included in contextual copy")
        drag(locate("Recovery instruction.", 3), locate("Visible answer.", 5))
        await noCopy("recovery drag extended a previous selection")
        drag(locate("Visible answer.", 8), locate("Shared trail. Different", 6))
        require(copy("before shared removal") == "answer.\n\nShared trail.\n\nShared", "unexpected shared prefix selection")
        await nextSurvey()
        await waitFor("original paragraph still mounted") {
            !responder.views.allObjects.contains { $0.window === window && $0.string == "Shared trail." }
        }
        require(field("Shared trail. Different")?.selectedRange().length == 0 &&
                field("Shared final")?.selectedRange().length == 0, "matching successor inherited highlight")
        await noCopy("matching successor inherited copy")
        await nextSurvey()
        await showSurvey()
        drag(locate("Read · Preview", 2))
        await waitFor("no result preview") { field("Result preview.") != nil }
        drag(locate("Result preview.", 0), locate("Result preview.", 6))
        require(copy("preview") == "Result", "preview selection failed")
        await switchTo("details:tool:preview")
        await waitFor("tool output did not replace preview") {
            field("Full displayed output.") != nil && field("Result preview.") == nil
        }
        await noCopy("replaced result preview remained selected")
        drag(locate("Full displayed", 0), locate("Full displayed", 14))
        require(copy("output") == "Full displayed", "loaded output not selectable")
        drag(locate("Full displayed", 2))
        await nextSurvey()
        await waitFor("no group caption") { field("Read 2 files") != nil && field("Full displayed") == nil }
        shiftClick(locate("Final status.", 5))
        await noCopy("regrouped output anchor survived Shift-click")
        let regrouped = board.changeCount
        choose("Copy", responder.contextMenu(for: "tool:preview"))
        await responder.finishCopy()
        require(board.changeCount == regrouped, "menu copied a regrouped output anchor")
        drag(locate("Read 2 files", 0), locate("Read 2 files", 11))
        require(copy("group") == "Read 2 file", "missing group selection")
        await hideSurvey()
        await waitFor("summary did not retire") { field("Read 2 files") == nil }
        require(copy("unmounted group") == "Read 2 file", "unchanged offscreen group lost")
        await nextSurvey()
        require(desk.space.detail?.messages.contains { $0.id == "tool:third" } == true, "group did not grow")
        await noCopy("stale group summary copied")
        await switchTo("selectionFind:Read")
        await waitFor("filtered group missing") { field("Read 2 files") != nil }
        drag(locate("Read 2 files", 0), locate("Read 2 files", 11))
        require(copy("filtered group") == "Read 2 file", "Find rejected displayed group")
        drag(locate("Read 2 files", reverse ? 4 : 0), locate("Read 2 files", reverse ? 0 : 4))
        await nextSurvey()
        await waitFor("visible group did not grow") { field("Read 3 files") != nil }
        require(copy("live group") == "Read" && field("Read 3 files")?.selectedRange().length == 4,
                "unchanged visible group excerpt lost on append")
        let summaryMenu = menu(at: locate("Read 3 files", 2))
        shiftClick(locate("Read 3 files", 2))
        await checkExcerpt("narrow live prefix", expected: reverse ? "ad" : "Re") { summaryMenu }
        shiftClick(locate("Read 3 files", reverse ? 0 : 4))
        await checkExcerpt("extend live prefix", expected: "Read") { summaryMenu }
        shiftClick(locate("Read 3 files", 6))
        await checkExcerpt("changed group count", expected: nil) { summaryMenu }
        await switchTo("selectionFind:")
        holdMiddle = true
        window.setContentSize(.init(width: 1440, height: 1150))
        await nextSurvey()
        await waitFor("missing endpoints") { field("First endpoint.") != nil && field("Last endpoint.") != nil }
        require(field("Middle reply.") == nil, "Markdown was not held")
        func testPendingEndpoints(_ prefix: String, suffix: String) async {
            guard let pending = field(prefix), ready(prefix, at: 3) else {
                require(false, "visible reply has no drag endpoint: \(prefix)")
                return
            }
            let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
            let inside = locate(prefix, 3)
            drag(reverse ? inside : left, reverse ? left : inside)
            require(pending.selectedRange() == NSRange(location: 0, length: 3), "missing pending leading highlight")
            await checkExcerpt("ending in \(prefix)", at: locate(prefix, 1),
                               expected: "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\n\(prefix.prefix(3))")
            drag(reverse ? right : inside, reverse ? inside : right)
            log("PENDING \(prefix) highlight=\(pending.selectedRange()) visible=\(pending.visibleLength) expected=\(suffix.utf16.count)")
            require(pending.selectedRange() == NSRange(location: 3, length: suffix.utf16.count), "pending highlight exceeded preview")
            await checkExcerpt("starting in \(prefix)", at: locate(prefix, 4),
                               expected: "\(suffix)\n\nYou\n\(lastStamp())\nLast")
        }
        await testPendingEndpoints("**Middle", suffix: "iddle** reply.\n\nSecond block.")
        drag(locate("First endpoint.", 6), locate("Last endpoint.", 4))
        let beforeInterrupt = board.changeCount
        require(field("First endpoint.")?.selectedRange().length == 9, "missing selection before covering chat")
        responder.copy(nil)
        desk.space.chatCovered = true
        await settle()
        desk.space.chatCovered = false
        require(board.changeCount == beforeInterrupt && field("First endpoint.")?.selectedRange().length == 0,
                "covered pending reply left a stale selection")
        drag(locate("First endpoint.", 6), locate("Last endpoint.", 4))
        responder.copy(nil)
        drag(locate("First endpoint.", 0), locate("First endpoint.", 5))
        await settle()
        require(board.changeCount == beforeInterrupt && copy("changed range") == "First",
                "delayed copy superseded a new selection")
        drag(locate("First endpoint.", 6), locate("Last endpoint.", 4))
        board.clearContents()
        responder.copy(nil)
        require(board.string(forType: .string) == nil || board.string(forType: .string)?.contains("Middle reply.") == true,
                "copied only endpoints during parse")
        holdMiddle = false
        await waitFor("delayed body did not render with both highlights") {
            field("Middle reply.")?.selectedRange().length == 13 && field("Second block.")?.selectedRange().length == 13
        }
        require(board.string(forType: .string)?.contains("Middle reply.\n\nSecond block.") == true,
                "original copy did not wait for the rendered reply")
        let afterParse = copy("after parse")
        require(afterParse.contains("Middle reply.\n\nSecond block.") && field("Middle reply.")?.selectedRange().length == 13 &&
                field("Second block.")?.selectedRange().length == 13, "delayed Markdown skipped inside selection")
        for tall in [false, true] {
            holdMiddle = true
            await nextSurvey()
            drag(locate("Last endpoint.", 4), locate("First endpoint.", 6))
            board.clearContents()
            responder.copy(nil)
            holdMiddle = false
            await waitFor("delayed selection never copied") { board.string(forType: .string) != nil }
            await settle()
            let pasted = board.string(forType: .string) ?? ""
            require(pasted.hasPrefix("endpoint.") && pasted.hasSuffix("Last"), "no copy after delayed \(tall ? "tall reply" : "divider")")
            if tall {
                let expected = (0..<100).map { "Waypoint \($0)." }.joined(separator: "\n\n")
                require(pasted.contains("Survey\n" + expected + "\nPath\tMiles\nElm\t5\n-old\n+new"),
                        "delayed reply missing lazy blocks or table/diff")
                require(field("Waypoint 45.") == nil, "copy forced middle of lazy reply to mount")
                require(copy("tall remount") == pasted, "mounting delayed diff duplicated its text")
            }
        }
        func lastStamp() -> String {
            guard let stamp = responder.views.allObjects.first(where: {
                $0.window === window && $0.key.block.message == "last-endpoint" && $0.key.path == [-1]
            }) else { require(false, "missing endpoint date"); return "" }
            return stamp.string
        }
        func shortenDiff(_ label: String, dragging: TranscriptTextView?) async {
            let line = reverse ? "-same last line" : "-same first line"
            let whole = label == "Fresh shift"
            var destination = locate(line, whole ? 0 : reverse ? 6 : 5)
            if whole, !reverse, let view = field(line) {
                destination.x = view.convert(view.bounds, to: nil).maxX - 0.25
            }
            guard let target = body.hitTest(body.superview!.convert(destination, from: nil)) as? TranscriptTextView,
                  target.string == line else { require(false, "missing endpoint for \(label)"); return }
            if let dragging {
                dragging.mouseDragged(with: event(.leftMouseDragged, destination))
                dragging.mouseUp(with: event(.leftMouseUp, destination))
            } else {
                target.mouseDown(with: event(.leftMouseDown, destination, flags: .shift))
                target.mouseUp(with: event(.leftMouseUp, destination, flags: .shift))
            }
            await settle(100)
            let selected = whole ? line : reverse ? "last line" : "-same"
            let expected = reverse ? "\(selected)\n\nYou\n\(lastStamp())\nLast" :
                "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\n\(label)\n\(selected)"
            let highlight = NSRange(location: reverse && !whole ? 6 : 0, length: selected.utf16.count)
            require(target.selectedRange() == highlight && field("+replacement")?.selectedRange().length == 0 &&
                    field(reverse ? "-same first line" : "-same last line")?.selectedRange().length == 0,
                    "wrong narrowed highlight: \(label) \(target.selectedRange())")
            board.clearContents()
            require(window.firstResponder?.tryToPerform(#selector(NSText.copy(_:)), with: command) == true, "narrowed copy responder")
            await responder.finishCopy()
            let keyboard = board.string(forType: .string)
            board.clearContents()
            choose("Copy", menu(at: locate(reverse ? "Last endpoint." : "First endpoint.", reverse ? 2 : 8)))
            await responder.finishCopy()
            let context = board.string(forType: .string)
            log("NARROW \(label) reverse=\(reverse) range=\(target.selectedRange()) keyboard=\(String(describing: keyboard)) menu=\(String(describing: context))")
            require(keyboard == expected && context == expected, "wrong narrowed copy: \(label)")
        }
        for label in ["Replace", "Append", "Restyle", "Before copy", "Drag", "Mounted", "Mounted drag",
                      "Fresh append", "Fresh restyle", "Fresh drag", "Fresh shift"] {
            let delayed = !label.hasPrefix("Mounted")
            holdMiddle = delayed
            await nextSurvey()
            if !delayed {
                await waitFor("original diff not mounted") {
                    field("+original") != nil && field("First endpoint.")?.visibleRect.isEmpty == false &&
                        field("Last endpoint.")?.visibleRect.isEmpty == false
                }
            }
            let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
            let start = reverse ? right : left, end = reverse ? left : right
            board.clearContents()
            let initial = board.changeCount
            var dragging: TranscriptTextView?
            if label.lowercased().hasSuffix("drag") {
                dragging = body.hitTest(body.superview!.convert(start, from: nil)) as? TranscriptTextView
                require(dragging != nil, "missing held drag origin")
                dragging?.mouseDown(with: event(.leftMouseDown, start))
                dragging?.mouseDragged(with: event(.leftMouseDragged, end))
            } else { drag(start, end) }
            let priorCopy = delayed && label != "Before copy" && !label.hasPrefix("Fresh")
            if priorCopy {
                responder.copy(nil)
                await responder.finishCopy()
                require(board.string(forType: .string)?.contains("\(label)\n-same first line\n+original") == true,
                        "missing original diff before refresh")
            }
            require((field("-same first line") == nil) == delayed, "wrong diff mount before the snapshot")
            await nextSurvey()
            if delayed { require(field("-same first line") == nil, "diff mounted before refresh") }
            holdMiddle = false
            let lastLine = label.lowercased().hasSuffix("append") ? "+extension" :
                label.lowercased().hasSuffix("restyle") ? "+original" : "+replacement"
            await waitFor("refreshed diff not mounted") {
                field("-same first line")?.visibleRect.isEmpty == false && field(lastLine)?.visibleRect.isEmpty == false
            }
            if !priorCopy { require(board.changeCount == initial, "gesture wrote to pasteboard before Copy: \(label)") }
            if dragging != nil || !delayed || label == "Fresh shift" {
                await shortenDiff(label, dragging: dragging)
                continue
            }
            if label.hasPrefix("Fresh") {
                require(field("+original")?.selectedRange().length == 9, "missing highlight before first copy: \(label)")
            }
            let revision = board.changeCount
            require(window.firstResponder?.tryToPerform(#selector(NSText.copy(_:)), with: command) == true,
                    "refreshed diff lost the Copy responder")
            await responder.finishCopy()
            let keyboard = board.changeCount == revision ? nil : board.string(forType: .string)
            let beforeMenu = board.changeCount
            choose("Copy", menu(at: locate("First endpoint.", 8)))
            await responder.finishCopy()
            let context = board.changeCount == beforeMenu ? nil : board.string(forType: .string)
            log("TRANSFER \(label) reverse=\(reverse) keyboard=\(String(describing: keyboard)) menu=\(String(describing: context))")
            if label == "Replace" || label == "Before copy" {
                require(field("+replacement")?.selectedRange().length == 0 &&
                        field("-same first line")?.selectedRange().length == 0, "replacement diff inherited highlight")
                require(board.changeCount == revision, "replacement diff transferred to copy")
                await shortenDiff(label, dragging: nil)
            } else {
                let update = label.lowercased().hasSuffix("append") ? "+original\n+extension" : "+original"
                let expected = "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\n\(label)\n-same first line\n\(update)\n\nYou\n\(lastStamp())\nLast"
                require(keyboard == expected && context == expected, "changed or duplicated \(label) diff excerpt")
                require(field("+original")?.selectedRange().length == 9, "original diff lost selection")
            }
        }
        for mixed in [false, true] {
            for copied in [true, false] {
                holdMiddle = true
                await nextSurvey()
                let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
                let revision = board.changeCount
                drag(reverse ? right : left, reverse ? left : right)
                let middle = mixed ? "\n\nStill selected.\n\nAfter preview." : ""
                let expected = "endpoint.\n\nCopilot SDK\n\(lastStamp())\(middle)\n\nYou\n\(lastStamp())\nLast"
                if copied {
                    responder.copy(nil)
                    await waitFor("no excerpt across non-text block") { board.changeCount != revision }
                    require(board.string(forType: .string) == expected, "non-text block changed surrounding excerpt")
                    board.clearContents()
                    choose("Copy", menu(at: locate("First endpoint.", 8)))
                    require(board.string(forType: .string) == expected, "context omitted surrounding text")
                }
                await nextSurvey()
                if !copied { require(board.changeCount == revision, "passive refresh wrote an excerpt") }
                let before = board.changeCount
                if copied {
                    responder.copy(nil)
                    await responder.finishCopy()
                    require(board.changeCount == before, "copied partial range while replacement was parsing")
                }
                holdMiddle = false
                await waitFor("replacement patch missing") { field("+unselected new") != nil }
                await settle(100)
                require(field("-unselected old")?.selectedRange().length == 0 &&
                        field("+unselected new")?.selectedRange().length == 0, "unowned patch inherited highlight")
                require(board.changeCount == before, "passive refresh changed the pasteboard")
                let mounted = board.changeCount
                require(window.firstResponder?.tryToPerform(#selector(NSText.copy(_:)), with: command) == true,
                        "missing Copy responder on passive mount")
                await responder.finishCopy()
                let keyboard = board.changeCount - mounted
                let beforeMenu = board.changeCount
                choose("Copy", menu(at: locate("First endpoint.", 8)))
                await responder.finishCopy()
                log("PASSIVE mixed=\(mixed) copied=\(copied) reverse=\(reverse) keyboard=\(keyboard) menu=\(board.changeCount - beforeMenu)")
                require(board.changeCount == mounted, "passive mount copied a new patch or partial excerpt")
                drag(locate("+unselected new", 1), locate("+unselected new", 11))
                require(copy("explicit new patch") == "unselected", "new patch not explicitly selectable")
            }
        }
        await nextSurvey()
        await waitFor("missing inline divider endpoints") { field("Still selected.") != nil && field("After preview.") != nil }
        let beforeGap = locate("Still selected.", 6), afterGap = locate("After preview.", 5)
        drag(reverse ? afterGap : beforeGap, reverse ? beforeGap : afterGap)
        require(copy("across inline divider") == "selected.\n\nAfter", "divider lost surrounding inline text")
        await nextSurvey()
        await waitFor("missing inline replacement") { field("+unselected new 57") != nil }
        require(field("+unselected new 57")?.selectedRange().length == 0, "inline patch inherited highlight")
        await noCopy("inline replacement copied incomplete range")
        let beforeInlineMenu = board.changeCount
        choose("Copy", menu(at: locate("Still selected.", 8)))
        await responder.finishCopy()
        require(board.changeCount == beforeInlineMenu, "context copied incomplete inline range")
        for long in [false, true] {
            await nextSurvey()
            await waitFor("original selected patch missing") { field(long ? "+selected 0" : "-known") != nil }
            let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
            drag(reverse ? right : left, reverse ? left : right)
            require(copy("mounted original").contains(long ? "+selected 66" : "-known\n+selected"), "original patch missing")
            await nextSurvey()
            await waitFor("passive patch did not refresh") {
                long ? field("+selected 0")?.patch?.contains(where: { $0.text == "+changed 66" }) == true : field("+unexpected") != nil
            }
            if long {
                require(field("+changed 66") == nil, "changed lazy line unexpectedly mounted")
            } else {
                require(field("+unexpected")?.selectedRange().length == 0, "old sibling selected a new patch")
            }
            await noCopy("old sibling accepted replacement long=\(long)")
            let revision = board.changeCount
            choose("Copy", menu(at: locate("First endpoint.", 8)))
            await responder.finishCopy()
            require(board.changeCount == revision, "old sibling accepted replacement menu long=\(long)")
        }
        func checkExcerpt(_ label: String, expected: String?, contextMenu: () async -> NSMenu?) async {
            let start = board.changeCount
            require(window.firstResponder?.tryToPerform(#selector(NSText.copy(_:)), with: command) == true,
                    "missing Copy responder: \(label)")
            await responder.finishCopy()
            let keyboard = board.changeCount == start ? nil : board.string(forType: .string)
            let beforeMenu = board.changeCount
            choose("Copy", await contextMenu())
            await responder.finishCopy()
            let context = board.changeCount == beforeMenu ? nil : board.string(forType: .string)
            func sample(_ text: String?) -> String { String(describing: text.map { String($0.prefix(800)) }) }
            log("INTERVAL \(label) keyboard=\(sample(keyboard)) menu=\(sample(context))")
            require(keyboard == expected && context == expected, "wrong interval copy: \(label)")
            if expected == nil { require(board.changeCount == start, "unexpected write: \(label)") }
        }
        func checkExcerpt(_ label: String, at point: @autoclosure () -> NSPoint, expected: String?) async {
            await checkExcerpt(label, expected: expected) {
                // A preview can resize during the asynchronous keyboard export.
                // Hit-test the current glyph rather than reusing its old position.
                await waitFor("missing context target: \(label)") {
                    body.hitTest(body.superview!.convert(point(), from: nil)) is TranscriptTextView
                }
                return menu(at: point())
            }
        }
        for step in 62...65 {
            holdPatch = true
            await nextSurvey()
            let after = "After block \(step)."
            await waitFor("missing prose after held diff") { field(after) != nil }
            require(field("-held \(step)") == nil, "lines mounted before delayed patch selection")
            let stamp = lastStamp()
            guard let byline = responder.views.allObjects.first(where: {
                $0.window === window && $0.key.block.message == "pending-middle" && $0.key.path == [-2]
            }) else { require(false, "missing held diff byline"); return }
            let start = step == 65 ? locate("Previous prose.", 3) :
                step == 64 ? point(byline, x: 0.25, y: 7) : locate("First endpoint.", 6)
            let end = step == 62 ? locate("Last endpoint.", 4) : locate(after, 5)
            drag(reverse ? end : start, reverse ? start : end)
            let prefix = step == 65 ? "vious prose." : step == 64 ? "Copilot SDK\n\(stamp)" : "endpoint.\n\nCopilot SDK\n\(stamp)"
            let suffix = step == 62 ? "\(after)\n\nYou\n\(stamp)\nLast" : "After"
            let expected = "\(prefix)\n-held \(step)\n+ready \(step)\n\n\(suffix)"
            await checkExcerpt("pending \(step)", at: locate(after, 2), expected: expected)
            holdPatch = false
            await waitFor("missing released diff") { field("+ready \(step)") != nil }
            require(field("-held \(step)")?.selectedRange().length == 8 &&
                    field("+ready \(step)")?.selectedRange().length == 9 &&
                    field(after)?.selectedRange().length == (step == 62 ? after.utf16.count : 5),
                    "wrong released highlights: \(step)")
            await checkExcerpt("mounted \(step)", at: locate(after, 2), expected: expected)
        }
        for step in 66...69 {
            await nextSurvey()
            if step == 66 {
                await waitFor("whole preview endpoints") { ready("First endpoint.", at: 6) && ready("Last endpoint.", at: 4) }
                let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
                drag(reverse ? right : left, reverse ? left : right)
            }
            if step == 69 {
                await waitFor("missing replacement prose") { field("New selectable body.") != nil }
                require(field("New selectable body.")?.selectedRange().length == 0, "preview replacement inherited selection")
            } else {
                require(!responder.views.allObjects.contains {
                    $0.window === window && $0.key.block.message == "pending-middle" && $0.key.isBody
                }, "whole preview leaked a native text view")
            }
            let expected = "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\nYou\n\(lastStamp())\nLast"
            await checkExcerpt("whole \(step)", at: locate("First endpoint.", 8), expected: step == 69 ? nil : expected)
        }
        holdPatch = true
        await nextSurvey()
        await waitFor("missing ending before patch replacement") { field("Same ending.") != nil }
        let leadingStart = locate("First endpoint.", 6), leadingEnd = locate("Same ending.", 4)
        drag(reverse ? leadingEnd : leadingStart, reverse ? leadingStart : leadingEnd)
        require(field("-common first") == nil, "original held lines already mounted")
        await nextSurvey()
        holdPatch = false
        await waitFor("missing replaced leading diff") { field("+different held") != nil }
        require(field("-common first")?.selectedRange().length == 0 && field("+different held")?.selectedRange().length == 0,
                "new leading diff adopted the original selection")
        await checkExcerpt("replaced leading", at: locate("Same ending.", 2), expected: nil)
        func shiftClick(_ location: NSPoint) {
            guard let view = body.hitTest(body.superview!.convert(location, from: nil)) as? TranscriptTextView else {
                require(false, "missing shift target")
                return
            }
            view.mouseDown(with: event(.leftMouseDown, location, flags: .shift))
            view.mouseUp(with: event(.leftMouseUp, location, flags: .shift))
        }
        let anchorText = "+🌲 café trail"
        for step in [72, 74, 76, 78] {
            await nextSurvey()
            await waitFor("missing original anchor") { field(anchorText) != nil }
            let origin = locate(anchorText, 9)
            require(field(anchorText)?.offset(origin) == 9, "wrong UTF-16 anchor")
            let revision = board.changeCount
            drag(origin, step == 74 ? locate(anchorText, 11) : nil)
            if step == 74 { require(copy("initial partial") == "tr", "wrong initial partial selection") }
            holdPatch = true
            for next in (step + 1)...(step == 78 ? 80 : step + 1) {
                holdMiddle = true
                await nextSurvey()
                holdMiddle = false
                await waitFor("no later prose during remount") { field("Later prose \(next).") != nil }
                require(field("-prefix") == nil, "anchor was mounted during refresh")
            }
            if step != 74 { require(board.changeCount == revision, "anchor click wrote before extension") }
            let endpoint = reverse ? "First endpoint." : "Later prose"
            // A right-click outside a discarded selection selects a new word.
            // Check the existing Copy action separately from that fresh gesture.
            let saved = responder.contextMenu(for: "pending-middle")
            shiftClick(locate(endpoint, reverse ? 6 : 5))
            let context = locate(endpoint, reverse ? 8 : 2)
            let suffix = step == 78 ? "\n+streamed" : ""
            let wanted = reverse ? "endpoint.\n\nCopilot SDK\n\(lastStamp())\n-prefix\n+🌲 café " :
                "trail\n+tail\(suffix)\n\nLater"
            if step == 76 {
                require(field(endpoint)?.selectedRange().length == 0, "stale click highlighted its destination")
                await checkExcerpt("anchor pending \(step)", expected: nil) { saved }
            } else { await checkExcerpt("anchor pending \(step)", at: context, expected: wanted) }
            holdPatch = false
            let current = step == 76 ? "+changed destination" : anchorText
            await waitFor("missing remounted anchor") { field(current) != nil }
            if step == 76 {
                require(field(current)?.selectedRange().length == 0, "changed anchor inherited selection")
            } else {
                let expected = reverse ? NSRange(location: 0, length: 9) : NSRange(location: 9, length: 5)
                require(field(current)?.selectedRange() == expected, "anchor did not retain its exact range")
                require(field(reverse ? "+tail" : "-prefix")?.selectedRange().length == 0, "excluded line highlighted")
            }
            if step == 76 {
                await checkExcerpt("anchor mounted \(step)", expected: nil) { saved }
                let beforeWord = board.changeCount
                choose("Copy", menu(at: locate(endpoint, reverse ? 8 : 2)))
                await responder.finishCopy()
                require(board.changeCount != beforeWord && board.string(forType: .string) == (reverse ? "endpoint" : "Later"),
                        "fresh word copy after replacement")
            } else { await checkExcerpt("anchor mounted \(step)", at: locate(endpoint, reverse ? 8 : 2), expected: wanted) }
            if step == 72 {
                shiftClick(locate(anchorText, reverse ? 4 : 11))
                require(copy("anchor narrow") == (reverse ? "café " : "tr"), "narrowed Unicode endpoint mismatch")
            } else if step == 78 {
                shiftClick(locate("+streamed", 4))
                require(field("+streamed")?.selectedRange() == NSRange(location: 0, length: 4),
                        "extension to appended row lost its endpoint")
                await checkExcerpt("anchor extended", at: locate(anchorText, 10), expected: "trail\n+tail\n+str")
            }
        }
        await nextSurvey()
        for bare in [true, false] {
            await waitFor("standalone journal missing") { field("Read · Journal") != nil }
            drag(locate("Read · Journal", 2))
            await waitFor("journal result missing") { field("Original journal.") != nil }
            drag(locate("Original journal.", 2), bare ? nil : locate("Original journal.", 8))
            if !bare { require(copy("journal before regroup") == "iginal", "missing original journal excerpt") }
            await nextSurvey()
            await waitFor("journal not folded") { field("Read 2 files") != nil && field("Original journal.") == nil }
            await nextSurvey()
            await waitFor("journal did not return collapsed") {
                field("Read · Journal") != nil && field("Original journal.") == nil && field("Read 2 files") == nil
            }
            if bare { shiftClick(locate("After regroup.", 5)) }
            await noCopy("hidden output after regroup round trip bare=\(bare)")
            let revision = board.changeCount
            choose("Copy", responder.contextMenu(for: "tool:reopen"))
            await responder.finishCopy()
            require(board.changeCount == revision, "menu restored hidden output after regroup round trip")
        }
        await nextSurvey()
        await waitFor("missing mapping group") { field("Read 3 files") != nil }
        drag(locate("Read 3 files", 2))
        await waitFor("missing mapping calls") { field("Read · Cedar") != nil && field("Read · Harbor") != nil }
        func expandCedar() async {
            drag(locate("Read · Cedar", 2))
            await waitFor("missing Cedar output") { field("Stable journal") != nil }
        }
        await expandCedar()
        drag(locate("Read · Harbor", 2))
        await waitFor("missing Harbor output") { field("Harbor receipt.") != nil }
        let journal = NSRange(location: 7, length: 7)
        drag(locate("Stable journal", 7), locate("Stable journal", 14))
        require(copy("before sibling removal") == "journal", "original tool excerpt missing")
        await nextSurvey()
        require(field("Read · Prior") == nil && field("Stable journal")?.selectedRange() == journal,
                "earlier sibling removal lost tool highlight")
        await checkExcerpt("member removal", at: locate("Stable journal", 9), expected: "journal")
        drag(locate("Stable journal", 7))
        await nextSurvey()
        shiftClick(locate("Stable journal", 14))
        require(field("Read · Prior")?.selectedRange().length == 0 && field("Stable journal")?.selectedRange() == journal,
                "earlier sibling insertion moved the bare anchor")
        await checkExcerpt("member insertion", at: locate("Stable journal", 9), expected: "journal")
        drag(locate("Read · Cedar", 2))
        await waitFor("moved call did not collapse") { field("Stable journal") == nil }
        await noCopy("collapsed moved output remained selected")
        await expandCedar()
        let cedar = locate("Stable journal", 7), harbor = locate("Harbor receipt.", 6)
        drag(reverse ? harbor : cedar, reverse ? cedar : harbor)
        let across = "journal text.\n\nRead · Harbor\nHarbor"
        require(copy("before member shifts") == across, "original member order")
        for inserted in [false, true] {
            await nextSurvey()
            require((field("Read · Prior") != nil) == inserted &&
                    field("Stable journal")?.selectedRange() == NSRange(location: 7, length: 13) &&
                    field("Read · Harbor")?.selectedRange().length == 13 &&
                    field("Harbor receipt.")?.selectedRange() == NSRange(location: 0, length: 6),
                    "member shift changed multi-call highlights")
            await checkExcerpt("member range \(inserted)", at: locate("Stable journal", 9), expected: across)
        }
        await nextSurvey()
        await waitFor("missing member between endpoints") { field("Read · Inserted") != nil }
        require(field("Read · Inserted")?.selectedRange().length == 0, "inserted member inherited the selection")
        await noCopy("new interior member left a partial tool range")
        await nextSurvey()
        await waitFor("old member interval did not return") { field("Read · Inserted") == nil }
        await noCopy("invalidated member interval revived")
        drag(locate("Stable journal", 7), locate("Stable journal", 14))
        require(copy("before identical replacement") == "journal", "could not select member again")
        await nextSurvey()
        await waitFor("replacement call not closed") { field("Stable journal") == nil }
        await noCopy("identical replacement inherited tool range")
        await expandCedar()
        require(field("Stable journal")?.selectedRange().length == 0, "identical replacement highlighted")
        drag(locate("Stable journal", 7), locate("Stable journal", 14))
        require(copy("replacement explicitly selected") == "journal", "explicit replacement selection")
        await nextSurvey()
        await waitFor("new group not closed") { field("Read · Cedar") == nil }
        await noCopy("new group inherited the old member selection")
        await nextSurvey()
        await waitFor("missing running group") { field("Read 2 files") != nil && field("Read · Harbor") != nil }
        drag(locate("Read 2 files", 2))
        await waitFor("running group did not expand") { field("Read · Cedar") != nil }
        await expandCedar()
        guard let running = responder.views.allObjects.first(where: {
            $0.window === window && $0.key.call == .summary && $0.string == "Read · Harbor"
        }) else { require(false, "missing running line"); return }
        let headerPoint = point(running, x: 2, y: 7), outputPoint = locate("Stable journal", 14)
        drag(reverse ? outputPoint : headerPoint, reverse ? headerPoint : outputPoint)
        let fromHeader = copy("running line through first member")
        require(fromHeader.contains("Harbor\n\nRead · Cedar\nStable journal") && !fromHeader.contains("Read 2 files"),
                "wrong range from running line")
        await nextSurvey()
        require(field("Read · Prior") != nil, "first member not inserted")
        await noCopy("new first member left a partial range from the running line")
        let memberPoint = locate("Stable journal", 7), outside = locate("After mapping.", 5)
        drag(reverse ? outside : memberPoint, reverse ? memberPoint : outside)
        let toProse = copy("member through following prose")
        require(toProse.hasPrefix("journal text.\n\nRead · Harbor") && toProse.hasSuffix("After"),
                "wrong range through end of group")
        await nextSurvey()
        require(field("Read · Tail") != nil, "last member not inserted")
        await noCopy("new last member left a partial range into prose")
        func renderedTable(_ label: String) async {
            await waitFor("missing table \(label)") {
                guard let end = field("End of survey."), case .message(let source, _?) = end.source else { return false }
                return source == desk.space.detail?.messages.first(where: { $0.id == "pending-middle" })?.content &&
                    ready("End of survey.", at: 3)
            }
        }
        for name in ["prefix", "distinct", "cells", "prose", "deleted", "duplicate", "interior", "unrelated", "insert", "split"] {
            if name == "split" { window.setContentSize(.init(width: 1440, height: 3100)) }
            await refreshSurvey()
            await renderedTable("\(name) original")
            await waitFor("missing selected row \(name)") { ready("Route B", at: 1) }
            let cells = name == "cells", prose = ["prose", "interior", "split"].contains(name)
            let from = locate("Route B", 0)
            let to = cells ? locate("Zone B", 4) : prose ? locate("End of survey.", 3) : locate("Route B", 5)
            drag(reverse ? to : from, reverse ? from : to)
            let text = cells ? "Route B\tZone" : prose ? "Route B\tZone B\nRoute C\tZone C\n\nEnd" : "Route"
            let saved = menu(at: locate("Route B", 2))
            if !reverse { await checkExcerpt("table \(name) original", expected: text) { saved } }
            if cells { await visit(window, "cellsBefore", 1440, 1150) }
            let revision = board.changeCount
            let lost = ["deleted", "duplicate", "interior", "split"].contains(name)
            holdMiddle = !reverse
            await refreshSurvey()
            require(board.changeCount == revision, "automatic copy on table refresh")
            if holdMiddle {
                // A lazy table can keep its old views while the new source
                // is parsing. Exercise Copy in that state, before remount.
                await waitFor("table parser not held: \(name)") {
                    guard let source = heldMiddle?.source else { return false }
                    return source == desk.space.detail?.messages.first(where: { $0.id == "pending-middle" })?.content &&
                        source == responder.messages.first(where: { $0.id == "pending-middle" })?.content
                }
                await checkExcerpt("table \(name) parsing", expected: lost ? nil : text) { saved }
                holdMiddle = false
            }
            await renderedTable("\(name) refreshed")
            if cells { await visit(window, "cellsAfter", 1440, 1150) }
            let highlighted = responder.views.allObjects.filter { $0.window === window && $0.selectedRange().length > 0 }
            log("HIGHLIGHTS \(name) \(highlighted.map { "\($0.string):\($0.selectedRange())" }.sorted())")
            if lost {
                require(highlighted.isEmpty, "stale highlight: \(name)")
                await checkExcerpt("table \(name) refreshed", expected: nil) { saved }
                shiftClick(locate("End of survey.", 3))
                await noCopy("invalidated table anchor \(name)")
            } else {
                require(field("Route B")?.selectedRange() == NSRange(location: 0, length: cells || prose ? 7 : 5),
                        "wrong table row: \(name)")
                require(highlighted.count == (cells ? 2 : prose ? 5 : 1), "extra or missing highlights: \(name)")
                await checkExcerpt("table \(name) refreshed", at: locate("Route B", 2), expected: text)
                if cells {
                    shiftClick(reverse ? locate("Route B", 2) : locate("Zone B", 2))
                    await checkExcerpt("moved table anchor", at: locate("Route B", 3),
                                       expected: reverse ? "ute B\tZone" : "Route B\tZo")
                }
            }
            let fresh = name == "distinct" ? "Other C" : "Route C"
            drag(locate(fresh, 0), locate(fresh, 5))
            await checkExcerpt("table \(name) fresh", at: locate(fresh, 2), expected: String(fresh.prefix(5)))
        }
        window.setContentSize(.init(width: 1440, height: 1150))
        await nextSurvey()
        await waitFor("missing bare anchor") { ready("Shared origin.", at: 3) }
        drag(locate("Shared origin.", 3))
        await nextSurvey()
        await waitFor("missing successor") { field("Shared origin.") == nil && ready("Shared successor.", at: 3) }
        shiftClick(locate("Last endpoint.", 4))
        await checkExcerpt("bare successor", expected: nil) { responder.contextMenu(for: "pending-middle") }
        require(field("Shared successor.")?.selectedRange().length == 0, "successor inherited the insertion point")
        func crossReplies() {
            let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
            drag(reverse ? right : left, reverse ? left : right)
        }
        crossReplies()
        let intervalMenu = menu(at: locate("First endpoint.", 8))
        require(copy("before insertion").contains("Shared successor."), "fresh gesture after paragraph removal")
        await nextSurvey()
        await waitFor("missing inserted message") { ready("Inserted message.", at: 2) }
        await checkExcerpt("inserted message", expected: nil) { intervalMenu }
        crossReplies()
        require(copy("reselect inserted message").contains("Inserted message."), "fresh selection missed inserted message")
        await nextSurvey()
        await waitFor("interior table missing") { ready("Elm", at: 1) }
        crossReplies()
        let gridMenu = menu(at: locate("First endpoint.", 8))
        require(copy("whole table").contains("Path\tMiles\nElm\t5"), "missing interior grid")
        holdMiddle = true
        await nextSurvey()
        await checkExcerpt("appended row parsing", expected: nil) { gridMenu }
        holdMiddle = false
        await waitFor("appended row missing") { ready("Pine", at: 1) }
        await checkExcerpt("appended row mounted", expected: nil) { gridMenu }
        crossReplies()
        require(copy("reselect grid").contains("Path\tMiles\nElm\t5\nPine\t8"), "fresh selection missed new row")
        holdMiddle = true
        await nextSurvey()
        await testPendingEndpoints("Streaming here.", suffix: "eaming here.\nSecond\nThird\nFourth")
        let staleMenu = responder.contextMenu(for: "pending-middle")
        await nextSurvey()
        await checkExcerpt("replaced streaming endpoint", expected: nil) { staleMenu }
        await testPendingEndpoints("Updated stream.", suffix: "ated stream.")
        holdMiddle = false
        await waitFor("streaming reply never rendered") {
            if let row = field("Updated stream."), case .message(_, _?) = row.source { return true }
            return false
        }
        await checkExcerpt("rendered stream", at: locate("Updated stream.", 4),
                           expected: "ated stream.\n\nYou\n\(lastStamp())\nLast")
        drag(locate("Updated stream.", 3), locate("Last endpoint.", 2))
        holdMiddle = true
        await nextSurvey()
        if reverse { shiftClick(locate("Last endpoint.", 4)) }
        else { responder.drag(event(.leftMouseDragged, locate("Last endpoint.", 4))) }
        let grown = "ated stream. More.\n\nYou\n\(lastStamp())\nLast"
        await checkExcerpt("first block growing", expected: grown) { staleMenu }
        holdMiddle = false
        await waitFor("grown reply did not render") { field("Updated stream. More.")?.textContainer?.maximumNumberOfLines == 0 }
        await checkExcerpt("first block mounted", expected: grown) { staleMenu }
        holdMiddle = true
        await nextSurvey()
        var visibleParagraph = ""
        if let clipped = field("Wrapped reply") {
            let start = locate("Wrapped reply", 2), end = locate("Last endpoint.", 4)
            drag(reverse ? end : start, reverse ? start : end)
            let range = clipped.selectedRange()
            let shown = (clipped.string as NSString).substring(with: range)
            require(shown.hasPrefix("apped reply") && !shown.contains("Hidden tail") && NSMaxRange(range) < clipped.string.utf16.count,
                    "wrapped placeholder included the hidden tail")
            await checkExcerpt("wrapped preview", at: locate("Wrapped reply", 4),
                               expected: "\(shown)\n\nYou\n\(lastStamp())\nLast")
            if reverse {
                drag(start, clicks: 3)
                visibleParagraph = copy("visible paragraph")
                require(visibleParagraph == "Wr" + shown, "triple click included truncated text")
            }
        } else { require(false, "missing wrapped endpoint") }
        holdMiddle = false
        await waitFor("wrapped reply not rendered") { field("Wrapped reply")?.textContainer?.maximumNumberOfLines == 0 }
        if reverse { require(copy("rendered paragraph") == visibleParagraph, "triple-click widened after parsing") }
        else { await noCopy("truncated raw selection widened after parsing") }
        holdMiddle = true
        await nextSurvey()
        drag(locate("Anchor alpha.", 3), locate("First endpoint.", 6))
        holdMiddle = false
        await waitFor("preview not replaced by rendered blocks") { field("Tail start.")?.key.block.block == 1 }
        await moveToTail { field("Anchor alpha.") == nil && ready("Last endpoint.", at: 4) }
        shiftClick(locate("Last endpoint.", 4))
        let reversed = "hor alpha.\n\nTail start. " + String(repeating: "loop ", count: 4000) + "Tail end.\n\nYou\n\(lastStamp())\nLast"
        await checkExcerpt("reversed retired preview", at: locate("Last endpoint.", 2), expected: reversed)
        window.setContentSize(.init(width: 1440, height: 1150))
        await refreshSurvey()
        await waitFor("missing original paragraph") { ready("North area.", at: 6) && ready("Fixed end.", at: 5) }
        drag(locate("North area.", 6), reverse ? nil : locate("North area.", 9))
        if !reverse { await checkExcerpt("original anchor", at: locate("North area.", 7), expected: "are") }
        holdMiddle = reverse
        if holdMiddle {
            await nextSurvey()
            shiftClick(locate("First endpoint.", 6))
            await checkExcerpt("pending equal-count replacement", expected: nil) { responder.contextMenu(for: "pending-middle") }
            holdMiddle = false
        } else { await refreshSurvey() }
        await waitFor("missing equal-count replacement") {
            ready("North base.", at: 6) && field("North base.")?.textContainer?.maximumNumberOfLines == 0 && ready("Fixed end.", at: 5)
        }
        shiftClick(reverse ? locate("First endpoint.", 6) : locate("Fixed end.", 5))
        await checkExcerpt("same count replacement", expected: nil) { responder.contextMenu(for: "pending-middle") }
        require(field("North base.")?.selectedRange().length == 0, "replacement inherited anchor")
        drag(locate("North base.", 6), locate("North base.", 9))
        require(copy("fresh replacement") == "bas", "fresh replacement was not selectable")
        for step in 130...137 {
            holdMiddle = true
            await nextSurvey()
            let prior = step.isMultiple(of: 2)
            let insideSecond = step == 132 || step == 133
            let left = locate("River path.", insideSecond ? 15 : 2), right = locate("River path.", 18)
            let expected: String
            if step < 134 {
                drag(reverse ? right : left, reverse ? left : right)
                expected = insideSecond ? "dar" : "ver path.\n\nCedar"
                if prior { await checkExcerpt("plain preview \(step)", at: locate("River path.", 16), expected: expected) }
            } else {
                let head = locate("First endpoint.", 6), tail = locate("Last endpoint.", 4)
                let start = reverse ? tail : head
                guard let origin = body.hitTest(body.superview!.convert(start, from: nil)) as? TranscriptTextView else {
                    require(false, "missing preview drag origin")
                    return
                }
                origin.mouseDown(with: event(.leftMouseDown, start))
                origin.mouseDragged(with: event(.leftMouseDragged, reverse ? head : tail))
                await responder.finishBodyCaptures()
                if prior {
                    await checkExcerpt("crossed preview \(step)", at: locate("First endpoint.", 8),
                                       expected: "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\nRiver path.\n\nCedar camp \(step).\n\nYou\n\(lastStamp())\nLast")
                }
                let end = reverse ? left : right
                if step < 136 {
                    origin.mouseDragged(with: event(.leftMouseDragged, end))
                    origin.mouseUp(with: event(.leftMouseUp, end))
                } else {
                    origin.mouseUp(with: event(.leftMouseUp, reverse ? head : tail))
                    shiftClick(end)
                }
                expected = reverse ? "ver path.\n\nCedar camp \(step).\n\nYou\n\(lastStamp())\nLast" :
                    "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\nRiver path.\n\nCedar"
                await checkExcerpt("narrowed preview \(step)", at: locate("River path.", 4), expected: expected)
            }
            holdMiddle = false
            await waitFor("two paragraphs not mounted") { ready("Cedar camp \(step).", at: 2) && ready("River path.", at: 4) }
            let from = step >= 134 && !reverse ? 0 : 2
            let firstRange = field("River path.")?.selectedRange()
            let firstMatches = insideSecond ? firstRange?.length == 0 : firstRange == NSRange(location: from, length: 11 - from)
            let secondRange = insideSecond ? NSRange(location: 2, length: 3) :
                NSRange(location: 0, length: step >= 134 && reverse ? 15 : 5)
            let highlighted = field("Cedar camp \(step).")?.selectedRange()
            log("PLAIN \(step) \(String(describing: firstRange)) \(String(describing: highlighted))")
            require(firstMatches && highlighted == secondRange, "wrong two-paragraph highlights \(step)")
            await checkExcerpt("rendered paragraphs \(step)", at: locate("Cedar camp \(step).", 3), expected: expected)
            if step < 134 {
                shiftClick(locate("Cedar camp \(step).", 10))
                let extended = reverse ? " camp" : insideSecond ? "dar camp" : "ver path.\n\nCedar camp"
                await checkExcerpt("mapped anchor \(step)", at: locate("Cedar camp \(step).", 7), expected: extended)
            }
        }
        await refreshSurvey()
        await waitFor("missing restyle table") { ready("Elm", at: 1) }
        drag(locate("Elm", reverse ? 2 : 0), locate("Elm", reverse ? 0 : 2))
        let cellMenu = menu(at: locate("Elm", 1))
        if !reverse { await checkExcerpt("unformatted cell", expected: "El") { cellMenu } }
        holdMiddle = true
        await nextSurvey()
        if !reverse { await checkExcerpt("restyle parsing", expected: "El") { cellMenu } }
        holdMiddle = false
        await waitFor("missing restyled cell") { ready("Elm", at: 1) }
        require(field("Elm")?.selectedRange() == NSRange(location: 0, length: 2), "cell lost on bold")
        await checkExcerpt("restyled cell", expected: "El") { cellMenu }
        await refreshSurvey()
        await waitFor("missing duplicate") { responder.views.allObjects.count { $0.window === window && $0.string == "Elm" } == 2 }
        await checkExcerpt("formatted duplicate", expected: nil) { cellMenu }
        holdMiddle = true
        await nextSurvey()
        drag(locate("River path.", reverse ? 18 : 2), locate("River path.", reverse ? 2 : 18))
        holdMiddle = false
        await waitFor("long tail not rendered") { field("Distant ") != nil }
        await moveToTail { field("River path.") == nil && field("Cedar camp 141.") == nil }
        await checkExcerpt("retired paragraphs", expected: "ver path.\n\nCedar") { responder.contextMenu(for: "pending-middle") }
        window.setContentSize(.init(width: 1440, height: 1150))
        body.layoutSubtreeIfNeeded()
        responder.position?.wrappedValue.scrollTo(id: Transcript.BlockID(message: "pending-middle", block: 0), anchor: .top)
        await waitFor("paragraphs not remounted") { ready("River path.", at: 4) && ready("Cedar camp 141.", at: 2) }
        await checkExcerpt("remounted paragraphs", expected: "ver path.\n\nCedar") { responder.contextMenu(for: "pending-middle") }
        await refreshSurvey()
        await waitFor("original bare cell") { ready("Canyon", at: 1) && ready("Old note.", at: 1) }
        drag(locate("Canyon", reverse ? 4 : 1))
        await refreshSurvey()
        await waitFor("refreshed bare cell") { ready("Canyon", at: 1) && ready("New note.", at: 1) }
        shiftClick(locate("Canyon", reverse ? 1 : 4))
        require(field("Canyon")?.selectedRange() == NSRange(location: 1, length: 3), "unchanged bare cell lost anchor")
        await checkExcerpt("unchanged bare cell", expected: "any") { responder.contextMenu(for: "pending-middle") }
        drag(locate("Canyon", 1))
        holdMiddle = true
        await nextSurvey()
        shiftClick(locate("Last endpoint.", 4))
        require(field("Last endpoint.")?.selectedRange().length == 0, "pending cell owner extended into prose")
        await checkExcerpt("pending bare cell", expected: nil) { responder.contextMenu(for: "pending-middle") }
        holdMiddle = false
        await waitFor("table not replaced") {
            ready("Ordinary text.", at: 1) && field("Ordinary text.")?.textContainer?.maximumNumberOfLines == 0 && field("Canyon") == nil
        }
        shiftClick(locate("Last endpoint.", 4))
        require(field("Last endpoint.")?.selectedRange().length == 0, "removed bare cell extended into prose")
        await checkExcerpt("removed bare cell", expected: nil) { responder.contextMenu(for: "pending-middle") }
        await nextSurvey()
        desk.reveal(.session)
        await settle()
        require((window.firstResponder as? NSTextView)?.string == "Draft stays here.", "composer lost focus")
        require(desk.space.draft(target) == "Draft stays here.", "selection changed the draft")
        func checkIntervals() async {
            log("INTERVALS reverse=\(reverse)")
            window.setContentSize(.init(width: 1440, height: 1250))
            for step in 1...4 {
                let id = "tool:waiting-\(step)"
                holdPatch = true
                await nextSurvey()
                await waitFor("missing activity \(id)") { ready("Edit · Guide", at: 2) }
                drag(locate("Edit · Guide", 2))
                await waitFor("missing pending tool diff \(id)") {
                    heldDiff == id && ready("First endpoint.", at: 6) && ready("Last endpoint.", at: 4)
                }
                require(field("-old") == nil, "pending diff was already mounted")
                let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
                drag(reverse ? right : left, reverse ? left : right)
                let saved = menu(at: locate("First endpoint.", 8))
                let before = board.changeCount
                if step == 2 || step == 4 { choose("Copy", saved) }
                else {
                    require(window.firstResponder?.tryToPerform(#selector(NSText.copy(_:)), with: command) == true,
                            "missing pending Copy responder")
                }
                await responder.finishCopy()
                log("WAIT \(step) delta=\(board.changeCount - before)")
                require(board.changeCount == before, "partial write while waiting \(step)")
                if step == 3 { drag(locate("Edit · Guide", 2)) }
                if step == 4 { await nextSurvey() }
                holdPatch = false
                await waitFor("diff task did not finish") { heldDiff == nil }
                await responder.finishCopy()
                if step >= 3 {
                    require(board.changeCount == before, "cancelled diff wrote \(step)")
                    await checkExcerpt("cancelled \(step)", expected: nil) { saved }
                    continue
                }
                await waitFor("missing tool lines") { field("-old") != nil }
                let lines = (0..<24).map { "+line \($0)" }.joined(separator: "\n")
                let expected = "endpoint.\n\nEdit · Guide\ndiff --git a/guide b/guide\n-old\n\(lines)\n\nYou\n\(lastStamp())\nLast"
                let copied = board.changeCount == before ? nil : board.string(forType: .string)
                log("RELEASE \(step) \(String(describing: copied))")
                require(copied == expected && board.changeCount == before + 1, "pending tool diff missing or repeated \(step)")
                require(field("-old")?.selectedRange().length == 4, "released tool lost its highlight")
                await checkExcerpt("released \(step)", expected: expected) { saved }
                drag(locate("Edit · Guide", 2))
                await checkExcerpt("collapsed \(step)", expected: nil) { saved }
            }
            for scenario in ["deleted", "replaced", "appended"] {
                await nextSurvey()
                func original() -> TranscriptTextView? {
                    responder.views.allObjects.first {
                        $0.window === window && $0.key.block == .init(message: "pending-middle", block: 0) &&
                            $0.string == "Trail north." && !$0.visibleRect.isEmpty
                    }
                }
                await waitFor("missing repeated prose") { original() != nil && ready("First endpoint.", at: 6) }
                guard let paragraph = original() else { require(false, "missing endpoint"); return }
                let left = locate("First endpoint.", 6), right = locate(paragraph, 5)
                drag(reverse ? right : left, reverse ? left : right)
                let saved = menu(at: locate("First endpoint.", 8))
                let expected = "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\nTrail"
                await checkExcerpt("original \(scenario)", expected: expected) { saved }
                holdMiddle = true
                await nextSurvey()
                let retained = scenario == "appended"
                await checkExcerpt("pending \(scenario)", expected: retained ? expected : nil) { saved }
                holdMiddle = false
                await waitFor("missing revised paragraph") { original() != nil && heldMiddle == nil }
                require(original()?.selectedRange().length == (retained ? 5 : 0), "wrong endpoint highlight \(scenario)")
                await checkExcerpt("mounted \(scenario)", expected: retained ? expected : nil) { saved }
            }
            for changed in [true, false] {
                let old = "+🌲 café trail"
                await nextSurvey()
                await waitFor("missing original line") { ready(old, at: 9) }
                drag(locate(old, 9), locate(old, reverse ? 4 : 11))
                let saved = menu(at: locate(old, reverse ? 6 : 10))
                let before = reverse ? "café " : "tr"
                await checkExcerpt("before patch \(changed)", expected: before) { saved }
                holdMiddle = true
                holdPatch = true
                await nextSurvey()
                await checkExcerpt("parsing patch \(changed)", expected: changed ? nil : before) { saved }
                holdMiddle = false
                await waitFor("missing pending patch") { heldDiff == "pending-middle" && ready("After patch.", at: 1) }
                await checkExcerpt("loading patch \(changed)", expected: changed ? nil : before) { saved }
                holdPatch = false
                let new = changed ? "+🌲 café Trail" : "+🌲 café trails"
                await waitFor("missing revised line") { ready(new, at: 9) }
                require(field(new)?.selectedRange().length == (changed ? 0 : before.utf16.count), "wrong patch highlight \(changed)")
                shiftClick(locate(new, 13))
                await checkExcerpt("extend patch \(changed)", expected: changed ? nil : "trai") { saved }
                drag(locate(new, 9), locate(new, 11))
                await checkExcerpt("fresh patch \(changed)", expected: changed ? "Tr" : "tr") { saved }
            }
            await nextSurvey()
            await waitFor("missing updated call") { ready("Edit · Guide", at: 2) }
            drag(locate("Edit · Guide", 2))
            await waitFor("missing initial result") { field("-first") != nil }
            holdPatch = true
            await nextSurvey()
            await waitFor("changed result not pending") { heldDiff == "tool:waiting-4" }
            let left = locate("First endpoint.", 6), right = locate("Last endpoint.", 4)
            drag(reverse ? right : left, reverse ? left : right)
            let before = board.changeCount
            responder.copy(nil)
            await responder.finishCopy()
            require(board.changeCount == before, "old visible lines supplied a pending result")
            board.clearContents()
            board.setString("Newer copy", forType: .string)
            let newer = board.changeCount
            holdPatch = false
            await waitFor("missing second result") { field("-second") != nil }
            await responder.finishCopy()
            require(board.changeCount == newer, "pending result replaced a later copy")
            let expected = "endpoint.\n\nEdit · Guide\ndiff --git a/map b/map\n-second\n+ready\n\nYou\n\(lastStamp())\nLast"
            await checkExcerpt("updated tool", expected: expected) { responder.contextMenu(for: "m0") }
            holdPatch = true
            await nextSurvey()
            await waitFor("missing revised label") { heldDiff == "tool:waiting-4" && ready("Edit · Map", at: 2) }
            await checkExcerpt("changed tool", expected: nil) { responder.contextMenu(for: "m0") }
            holdPatch = false
            await waitFor("missing renamed output") { heldDiff == nil && field("-second") != nil }
            let start = locate("First endpoint.", 6), end = locate("Last endpoint.", 4)
            drag(reverse ? end : start, reverse ? start : end)
            await checkExcerpt("fresh renamed tool", expected: expected.replacingOccurrences(of: "Guide", with: "Map")) {
                responder.contextMenu(for: "m0")
            }
        }
        func checkParagraphAnchors() async {
            func paragraph(_ index: Int) -> TranscriptTextView? {
                let current = desk.space.detail?.messages.first { $0.id == "pending-middle" }?.content
                return responder.views.allObjects.first { view in
                    guard view.window === window, view.key.block == .init(message: "pending-middle", block: index),
                          view.key.path == [0], case .message(let source, _?) = view.source else { return false }
                    return source == current && view.bounds.intersects(view.visibleRect)
                }
            }
            func checkAnchor(_ scenario: String, bare: Bool, block: Int, text: String = "Trail north.",
                             keep: Bool? = nil) async {
                let label = "paragraph \(scenario) bare=\(bare)"
                let offset = text == "Map" ? 1 : scenario == "distinct click" ? 8 : 3
                func clickedParagraph() -> TranscriptTextView? { paragraph(block) }
                await refreshSurvey()
                await waitFor("missing original \(label)") { clickedParagraph()?.string == text }
                guard let original = clickedParagraph() else { require(false, "missing clicked paragraph"); return }
                if text == "Map" {
                    require(paragraph(0)?.string == "[Map][ref]", "missing unresolved reference")
                }
                if ["fence stream", "shifted open fence"].contains(scenario), case .message(_, let document?) = original.source {
                    let blocks = document.blocks
                    require(blocks.count == 4 && blocks[1].language == "sh" && blocks[3].language == "sh" &&
                            blocks[1].text.characters.elementsEqual(blocks[3].text.characters),
                            "stream did not start with matching fenced content")
                }
                // The identical successor has the same text. Hit the original by block.
                let initial = NSRange(location: offset, length: text == "Map" ? 1 : 3)
                drag(locate(original, offset), bare ? nil : locate(original, NSMaxRange(initial)))
                let saved = responder.contextMenu(for: "pending-middle")
                let excerpt = (text as NSString).substring(with: initial)
                if !bare {
                    require(original.selectedRange() == initial, "wrong initial range \(label)")
                    await checkExcerpt(label + " initial", expected: excerpt) { saved }
                }
                var revision = board.changeCount
                if scenario == "after append" || scenario == "streamed" {
                    await refreshSurvey()
                    await waitFor("missing intermediate \(label)") { clickedParagraph() != nil }
                    require(board.changeCount == revision, "stream wrote the clipboard: \(label)")
                }
                if !bare && (keep != nil || ["replaced identical", "after append", "fence", "moved pair", "shifted pair",
                             "later survivor", "successor repeat", "better successor", "second copy removed",
                             "preceding continuation"].contains(scenario)) {
                    holdMiddle = true
                    await nextSurvey()
                    require(board.changeCount == revision, "parser wrote the clipboard: \(label)")
                    if keep == true {
                        await checkExcerpt(label + " parsing", expected: excerpt) { saved }
                        revision = board.changeCount
                    } else {
                        shiftClick(reverse ? locate("First endpoint.", 6) : locate("Last endpoint.", 4))
                        await checkExcerpt(label + " parsing", expected: nil) { saved }
                    }
                    holdMiddle = false
                } else { await refreshSurvey() }
                await waitFor("missing replacement \(label)") {
                    clickedParagraph() != nil && ready("First endpoint.", at: 6) && ready("Last endpoint.", at: 4)
                }
                require(board.changeCount == revision, "passive copy \(label)")
                if text == "Map" {
                    require(paragraph(0)?.string == "Map" && clickedParagraph()?.string == "Map",
                            "reference did not produce duplicate labels")
                    let linked = paragraph(0)?.textStorage?.attribute(.link, at: 0, effectiveRange: nil) != nil
                    require(linked == (scenario == "reference append"), "wrong link rendering for \(label)")
                }
                if scenario == "formatting append" || scenario == "ambiguous heading" {
                    if let paragraph = clickedParagraph(), case .message(_, let document?) = paragraph.source {
                        require(document.blocks.count == 2 && document.blocks.last?.heading != nil,
                                "second paragraph did not become a heading")
                    } else { require(false, "missing parsed heading reply") }
                }
                if keep == true || ["append past fence", "insert distinct fence", "insert divider", "duplicate fence",
                    "duplicate divider", "unrelated tail", "growing duplicate", "remove separator",
                    "insertion and edit", "growing before fence", "trailing duplicate removed",
                    "changed separators", "repeated suffix", "inverse suffix", "inner suffix edit",
                    "repeated run", "plain suffix", "formatting append", "fence stream", "pair append",
                    "growth and rewrite", "preceding insertion", "preceding edit", "distinct click",
                    "edited after click", "second copy stable", "second copy separated"].contains(scenario) {
                    guard let current = clickedParagraph() else { require(false, "lost \(label)"); return }
                    if !bare {
                        require(current.selectedRange() == initial, "lost range: \(label)")
                        await checkExcerpt(label + " retained", expected: excerpt) { saved }
                    }
                    let end = text == "Map" ? (reverse ? 0 : 2) : (reverse ? offset - 2 : offset + 5)
                    shiftClick(locate(current, end))
                    let range = NSRange(location: min(offset, end), length: abs(end - offset))
                    require(current.selectedRange() == range, "wrong retained anchor: \(label)")
                    let expected: String
                    switch text {
                    case "Map": expected = reverse ? "M" : "a"
                    case "Use the old map.": expected = reverse ? "se" : " the "
                    default: expected = offset == 8 ? (reverse ? "no" : "rth. ") : (reverse ? "ra" : "il no")
                    }
                    await checkExcerpt(label, expected: expected) { saved }
                    return
                }
                let valid = scenario == "unrelated" || scenario == "streamed"
                if !valid {
                    require(clickedParagraph()?.selectedRange().length == 0, "successor inherited selection: \(label)")
                }
                shiftClick(reverse ? locate("First endpoint.", 6) : locate("Last endpoint.", 4))
                if valid {
                    let growth = scenario == "streamed" ? " More." : ""
                    let text = reverse ? "endpoint.\n\nCopilot SDK\n\(lastStamp())\n\nTra" :
                        "il north.\(growth)\n\nFixed end.\n\nYou\n\(lastStamp())\nLast"
                    await checkExcerpt(label, expected: text) { saved }
                } else {
                    require(!responder.views.allObjects.contains { $0.window === window && $0.selectedRange().length > 0 },
                            "deleted paragraph left a highlight: \(label)")
                    await checkExcerpt(label, expected: nil) { saved }
                }
            }
            for scenario in ["shared", "identical", "edited", "unrelated", "replaced identical", "replaced edited",
                             "after append", "streamed", "fence", "heading", "divider", "table", "renumbered",
                             "append past fence", "insert distinct fence", "insert divider", "duplicate fence",
                             "moved pair", "ambiguous pair", "duplicate divider", "moved past prose", "unrelated tail",
                             "growing duplicate", "reordered pairs", "remove separator", "insertion and edit",
                             "edited and inserted", "growing before fence", "transposed edits", "edited pair tie",
                             "trailing duplicate removed", "changed separators", "repeated suffix", "inverse suffix",
                             "inner suffix edit", "repeated run", "plain suffix", "tied suffix",
                             "formatting append", "ambiguous heading", "inverse pair swap", "pair swap",
                             "shifted pair", "edited shifted pair", "later survivor", "extended survivor",
                             "rewritten fence", "longer shift", "fence stream", "pair append",
                             "shifted quote", "shifted open fence", "growth and rewrite", "competing prefix",
                             "displaced original", "successor repeat", "preceding shift", "preceding insertion",
                             "preceding edit", "preceding growth shift", "old insertion point", "new insertion point",
                             "distinct click", "better successor", "second copy removed", "edited after click",
                             "preceding continuation", "second copy stable", "preceding rewrite", "later rewrite",
                             "second copy separated", "second copy longer", "second copy continued"] {
                let block = scenario.hasPrefix("second copy ") ? 2 : scenario.hasPrefix("preceding ") ? 1 : 0
                await checkAnchor(scenario, bare: true, block: block)
                await checkAnchor(scenario, bare: false, block: block)
            }
            for (scenario, block, text, keep) in [
                ("reference append", 1, "Map", true), ("reference rewrite", 1, "Map", false),
                ("similar in place", 2, "Use the old map.", true), ("server moved", 2, "Use the old map.", false),
                ("server copied", 2, "Use the old map.", false), ("server continued", 2, "Use the old map.", false),
                ("shorter moved", 2, "Trail north.", false), ("shorter in place", 2, "Trail north.", true)
            ] {
                for bare in [true, false] {
                    await checkAnchor(scenario, bare: bare, block: block, text: text, keep: keep)
                }
            }
        }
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

    private static func checkAnchorHistories() {
        let owner = "Trail north.", prefix = ["Before."], fence = "```sh\ntrail check\n```"
        func retained(_ before: [String], _ after: [String], offset: Int = 3) -> Bool {
            let old = before.joined(separator: "\n\n"), new = after.joined(separator: "\n\n")
            let source = TranscriptSource.message(old, ReadingDocument(markdown: old, mode: .conversation))
            return source.retains(prefix.count, in: ReadingDocument(markdown: new, mode: .conversation), anchor: (offset, new))
        }
        let east = "Trail east.", grown = owner + " More."
        let rewritten = prefix + [grown, "Revised closing note."]
        require(retained(prefix + [owner, "Old note."], rewritten), "unrelated rewrite lost the growing anchor")
        require(!retained(prefix + [owner, east], rewritten), "competing click prefix inherited a range")
        require(retained(prefix + [owner, east], rewritten, offset: 8), "distinct click suffix lost its anchor")
        require(!retained(prefix + [owner, "Trail north"], rewritten, offset: 11), "lost competing end insertion")
        let changed = prefix + ["Trail north and check in.", "Rewritten conclusion."]
        let original = prefix + [owner, "Old note."]
        require(retained(original, changed, offset: 10), "edit beyond the clicked character lost its owner")
        require(!retained(original, changed, offset: 11), "changed character inherited a click")
        require(!retained(prefix + [owner, east], prefix + [east + " More.", east]),
                "suffix agreement overrode a better continuation")
        require(!retained([owner, owner, "End."], ["Introduction.", owner, "End."]),
                "earlier duplicate took the clicked position")
        let extended = grown + " Again."
        require(!retained([extended, owner, "End."], [grown, extended, "End."]),
                "shortened earlier copy moved into the clicked position")
        require(!retained([grown, owner, "End."], [owner, extended, "End."]),
                "swapping and growing an earlier copy transferred a click")
        let wave = "Trail wave 👋"
        require(!retained([wave, wave, "End."], ["Introduction.", wave + "🏽", "End."]),
                "extending the final grapheme hid a displaced copy")
        require(retained([grown, owner], [grown, grown]), "unchanged earlier paragraph blocked a stream")
        require(retained(["Trail east", "Trail **east"], ["Trail east", "Trail **east** More"]),
                "completing Markdown in place lost a streaming click")
        require(retained(["Use the", "Use the old map."], ["Use the", "Use the build server."]),
                "a prefix shared by both texts blocked an edit")
        let duplicate = prefix + [owner, owner, fence]
        let insertion = prefix + [owner, fence, owner, fence]
        let deletionAndAppend = Array(duplicate.prefix(prefix.count)) + duplicate.dropFirst(prefix.count + 1) + [owner, fence]
        require(insertion == deletionAndAppend && retained(duplicate, insertion), "same snapshots lost insertion precedence")
        require(!retained(duplicate, [owner, owner, fence, owner, fence]), "preceding displacement was ignored")
        for tail in [[fence], ["Map."], ["Map.", "Camp."], [fence, "Map."], ["Map.", "Map.", fence]] {
            let run = [owner] + tail
            let before = prefix + run + run
            let survivor = before.dropFirst(prefix.count + run.count)
            let shifted = prefix + survivor + run.dropLast() + [owner]
            // The same last-block edit has two histories only when the
            // later owner's whole tail could have slid up after a deletion.
            require(!retained(before, shifted), "inherited a shifted run: \(tail)")
            let distinct = prefix + [owner, "Different context."] + run
            require(retained(distinct, distinct.dropLast() + [owner]), "lost disjoint tail edit: \(tail)")
            require(retained(before, before + [owner]), "lost source append: \(tail)")
        }
    }

    static let testBoard = NSPasteboard.withUniqueName()
}
#endif
