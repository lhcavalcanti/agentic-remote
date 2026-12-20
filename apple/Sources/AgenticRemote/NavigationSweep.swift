#if DEBUG
import AgenticKit
import AppKit

extension ConnectedSweep {
    static func navigation(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        let profiles = desk.session.items
        guard profiles.count == 2, let current = profiles.firstIndex(where: { $0.id == desk.profile.id }) else { exit(87) }
        let other = 1 - current
        let draft = "Remember the first trail."
        func key(_ digit: Int, _ flags: NSEvent.ModifierFlags = .command, repeated: Bool = false) async {
            checkIsolation("number keys")
            let codes: [UInt16] = [29,18,19,20,21,23,22,26,28,25]
            let symbols = ["º","¡","™","£","¢","∞","§","¶","•","ª"]
            guard let event = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: flags,
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                characters: flags.contains(.option) ? symbols[digit] : String(digit),
                charactersIgnoringModifiers: String(digit), isARepeat: repeated, keyCode: codes[digit]) else { exit(89) }
            let handled = window.performKeyEquivalent(with: event)
            await settle(140)
            log("NUMBER \(flags.rawValue) \(digit) handled=\(handled) selected=\(space.selection?.key?.session ?? "none")")
        }
        func select(_ number: Int, _ id: String) async {
            await key(number)
            await waitFor("shortcut \(number) did not select \(id)") {
                space.detail?.id == id && !space.recordingRead && !space.chatCovered
            }
            require(space.draft(target) == draft, "session navigation lost the original draft")
        }
        let tabs = ["profileSlot1", "profileSlot2"]
        desk.reveal(.session)
        await settle()
        space.edit(draft, for: target)
        await visit(window, "sidebar", 1440, 960, fixed: tabs + ["sessionRow-s-5","sessionRow-s-3"])
        await visit(window, "short", 1100, 450, fixed: tabs)
        await key(0)
        await key(1, [])
        await key(1, [.command,.shift])
        await key(1, repeated: true)
        require(space.selection == target, "non-shortcut or repeat selected a session")
        await select(9, "s-9")
        guard !failed else { return }
        await visit(window, "revealed", 1100, 450, fixed: tabs + ["sessionRow-s-9"])
        await select(1, "s-5")
        desk.toggleSidebar()
        await select(2, "s-3")
        require(desk.layout.railShown, "shortcut did not reveal Sessions")
        desk.search = "native navigation"
        await settle()
        await key(2)
        require(space.detail?.id == "s-3", "missing visible slot opened a row")
        await select(1, "s-7")
        desk.search = ""
        desk.filter = .needs
        window.setContentSize(.init(width: 540, height: 530))
        await settle()
        desk.toggleSidebar()
        await visit(window, "compact", 540, 530, fixed: tabs + ["sessionRow-s-2", "sessionRow-s-4"])
        await select(2, "s-4")
        require(desk.layout.page == .chat, "compact selection did not show chat")
        desk.filter = .all
        desk.openPreferences("Profiles")
        await settle()
        await key(1)
        await key(other + 1, [.command, .option])
        require(desk.showSettings && space.detail?.id == "s-4" && desk.profile.id == profiles[current].id,
                "shortcut escaped Settings")
        desk.closeSettings()
        desk.reveal(.session)
        await settle()
        guard let editor = window.firstResponder as? NSTextView else { require(false, "missing session focus"); return }
        editor.setMarkedText("候補", selectedRange: .init(location: 2, length: 0), replacementRange: editor.selectedRange())
        await key(1)
        await key(other + 1, [.command, .option])
        require(space.detail?.id == "s-4" && desk.profilePrompt == nil, "digit interrupted input composition")
        editor.unmarkText()
        editor.insertText("", replacementRange: .init(location: 0, length: editor.string.utf16.count))
        let ticket = desk.session.ticket
        let selected = space.selection
        await key(other + 1, [.command, .option])
        require(desk.profilePrompt == nil && desk.profile.id == profiles[other].id && desk.space !== space &&
                desk.space.address == nil && space.ready && !space.readerVisible && !space.oracleVisible,
                "shortcut discarded the connection, prompted or automatically connected")
        await visit(window, "profile", 1440, 850, fixed: tabs)
        desk.chooseProfile(profiles[current].id, from: ticket)
        require(desk.profile.id == profiles[other].id, "stale profile button changed the selection")
        desk.chooseProfile(profiles[current].id, from: desk.session.ticket)
        await settle()
        require(desk.space === space && desk.session.ticket != ticket && space.selection == selected &&
                space.detail?.id == "s-4" && space.draft(target) == draft, "sidebar switch lost selection or draft")
        desk.chooseProfile(profiles[other].id, from: ticket)
        require(desk.space === space, "stale profile action survived a round trip")
        guard let first = target.key else { exit(87) }
        space.select(first)
        await space.loadSelection()
        require(space.openSide(target), "missing side draft fixture")
        space.editSide("Wait for the weather report.", for: target)
        await settle()
        await key(9, [.command,.option])
        require(desk.profile.id == profiles[current].id, "out-of-range profile slot")
        desk.chooseProfile(profiles[other].id, from: desk.session.ticket)
        await settle()
        require(desk.profilePrompt == nil && desk.space !== space && !desk.space.hasUnfinishedSideQuestions,
                "sidebar switch leaked a side question or prompted")
        await key(current + 1, [.command,.option])
        require(desk.space === space && space.ready && space.selection == target && space.draft(target) == draft &&
                space.sideThread(target).open && space.sideThread(target).draft == "Wait for the weather report.",
                "shortcut lost the side thread or reconnected")
        desk.request(.disconnect, from: desk.session.ticket)
        require(desk.profilePrompt != nil, "disconnect bypassed draft confirmation")
        await key(other + 1, [.command,.option])
        require(desk.space === space, "shortcut escaped a real confirmation")
        desk.profilePrompt = nil
        space.closeSide(target)
        desk.reveal(.session)
        await settle()
        guard let input = window.firstResponder as? NSTextView, let recalled = space.detail?.sent(matching: "").first else {
            require(false, "missing recalled message or editor")
            return
        }
        func type(_ code: UInt16, _ chars: String) {
            checkIsolation("recall")
            guard let event = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                characters: chars, charactersIgnoringModifiers: chars, isARepeat: false, keyCode: code) else { exit(89) }
            input.keyDown(with: event)
        }
        type(126, "\u{f700}")
        require(space.draft(target) == draft, "Up overwrote an existing unsent message")
        input.insertText("", replacementRange: NSRange(location: 0, length: input.string.utf16.count))
        type(126, "\u{f700}")
        await waitFor("Up did not recall the message") { space.draft(target) == recalled.content }
        type(36, "\r")
        await waitFor("recalled send did not start") { space.sending(target) }
        await key(other + 1, [.command, .option])
        require(desk.space !== space && space.sending(target), "could not switch during the send")
        if !desk.space.isSample { desk.request(.sample, from: desk.session.ticket) }
        let second = desk.space
        guard let secondTarget = second.selection else { require(false, "missing other editor"); return }
        second.edit("Other unsent draft", for: secondTarget)
        let roundTrip = ProcessInfo.processInfo.environment["SAMPLE_LIGHT"] == "1"
        if roundTrip { await key(current + 1, [.command, .option]) }
        require(space.sending(target) && (desk.space === space) == roundTrip, "send completed before switch")
        await space.refresh() // The fixture refuses the outstanding send after this roster read.
        await waitFor("recalled send did not finish") { !space.sending(target) }
        require(space.failure(target) != nil && space.draft(target) == recalled.content &&
                second.draft(secondTarget) == "Other unsent draft" && space.blocked(target) == roundTrip,
                "hidden send failure lost the recalled draft or crossed profiles")
        if !roundTrip { await key(current + 1, [.command, .option]) }
        desk.reveal(.session)
        await settle()
        guard let next = window.firstResponder as? NSTextView else { require(false, "missing returned editor"); return }
        next.insertText("Later manual edit", replacementRange: NSRange(location: 0, length: next.string.utf16.count))
        await key(other + 1, [.command, .option])
        await key(current + 1, [.command, .option])
        require(space.draft(target) == "Later manual edit" && second.draft(secondTarget) == "Other unsent draft" &&
                space.sideThread(target).draft == "Wait for the weather report." &&
                (!roundTrip || (space.blocked(target) && space.failure(target) != nil && !space.canSend(target))),
                "manual edit, side question or unconfirmed delivery warning lost")
        for index in 3...10 { desk.request(.add("Field notes \(index)"), from: desk.session.ticket) }
        await settle()
        await key(9, [.command,.option])
        require(desk.profile.name == "Field notes 9", "ninth profile not selected in saved order")
        await visit(window, "many", 972, 400, fixed: ["profileSlot9"])
        let slot = WindowProbe.frame("profileSlot9", in: window)
        require(slot.map { $0.minX >= 52 && $0.maxX <= 272 } == true, "active profile not scrolled into view")
        log(failed ? "FAIL navigation" : "PASS numbered workspace navigation")
    }
}
#endif
