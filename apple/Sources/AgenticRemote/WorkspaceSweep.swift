#if DEBUG
import AgenticKit
import AppKit
import SwiftUI

extension ConnectedSweep {
    static func workspace(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        func has(_ key: String) -> Bool { WindowProbe.find(key, in: window.contentView) != nil }
        func clickMain(_ key: String) async { await click(key, in: window) }
        func type(_ value: String) {
            checkIsolation("type")
            guard let editor = window.firstResponder as? NSTextView, editor.isEditable else {
                require(false, "no active editor for \(value)"); return
            }
            editor.insertText(value, replacementRange: NSRange(location: 0, length: editor.string.utf16.count))
        }
        func key(_ code: UInt16 = 36, _ modifiers: NSEvent.ModifierFlags = []) async {
            checkIsolation("key")
            let chars = code == 53 ? "\u{1b}" : code == 126 ? "\u{f700}" : "\r"
            guard let event = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: modifiers,
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                characters: chars, charactersIgnoringModifiers: chars, isARepeat: false, keyCode: code) else { exit(89) }
            if background { window.firstResponder?.keyDown(with: event) }
            else { window.sendEvent(event) }
            await settle(160)
        }
        func checkDock(_ name: String) {
            guard let chat = WindowProbe.frame("chatColumn", in: window),
                  let panel = WindowProbe.frame("inspector", in: window),
                  let oracle = WindowProbe.frame("oracleTab", in: window),
                  let files = WindowProbe.frame("knowledgeTab", in: window) else {
                require(false, "\(name): missing workspace columns"); return
            }
            require(chat.width >= 360 && panel.width >= 340 && chat.maxX <= panel.minX + 1 &&
                oracle.maxX < files.minX && panel.contains(oracle) && panel.contains(files),
                "\(name): overlapping chat, inspector or tabs: \(chat), \(panel)")
        }
        let draft = "Keep the route and the checklist together."
        let followup = "What should we carry?"
        let oracleDraft = "Summarize the other sessions."
        if !background { window.makeKeyAndOrderFront(nil) }
        desk.reveal(.session)
        await settle()
        type(draft)
        await visit(window, "defaultDock", 1440, 850, fixed: ["askHeader", "send", "oracleSend", "oracleTab", "knowledgeTab"])
        checkDock("default")
        require(desk.oracleShown && space.draft(target) == draft, "wrong default tab or editor")
        if background {
            let selected = NSRange(location: 9, length: 5)
            (window.firstResponder as? NSTextView)?.setSelectedRange(selected)
            desk.toggleSide(target)
            await settle()
            await key(53)
            guard let message = window.firstResponder as? NSTextView else { require(false, "no restored message"); return }
            require(message.selectedRange() == selected, "Ask reset the message selection")
            message.insertText("map", replacementRange: message.selectedRange())
            require(space.draft(target) == "Keep the map and the checklist together.", "Ask moved the insertion point")
            type(draft)
        }
        if background { desk.toggleSide(target); await settle() }
        else { await clickMain("askHeader") }
        guard window.attachedSheet == nil && has("askInline") else {
            if let sheet = window.attachedSheet { await visit(sheet, "oldAskSheet", 520, 440) }
            require(false, "Ask is still a sheet, not an inline side thread")
            return
        }
        require(!has("send") && !has("composerActions"), "session actions remained in Ask")
        if let editor = window.firstResponder as? NSTextView {
            editor.setMarkedText("候補", selectedRange: NSRange(location: 2, length: 0), replacementRange: editor.selectedRange())
            await key(36, .command)
            require(space.sideThread(target).entries.isEmpty, "marked side draft submitted")
            editor.unmarkText()
            type("")
        }
        await key(126, [.function, .numericPad])
        require((window.firstResponder as? NSTextView)?.string == "", "history entered the side draft")
        type("Which route is the easiest?")
        await key()
        await waitFor("no pending side question") { has("sidePending") }
        type(followup)
        await key(36, .command)
        if background { await space.open(Key(computer: "forge", session: "s-3")); await settle() }
        else { await clickMain("sessionRow-s-3") }
        await waitFor("no navigation during Ask") { space.detail?.id == "s-3" }
        require(!has("askHeader") && !has("askInline"), "Claude inherited side questions")
        if background { await space.open(Key(computer: "forge", session: "s-1")) }
        else { await clickMain("sessionRow-s-1") }
        await waitFor("answer lost offscreen") { has("sideAnswer") }
        desk.reveal(.session)
        await settle()
        require((window.firstResponder as? NSTextView)?.string == followup, "pending follow-up lost")
        await key(36, .command)
        await waitFor("failed Ask missing retry") { has("sideRetry") }
        if background, let id = space.sideThread(target).entries.last?.id {
            space.retrySide(id, in: target)
        } else { await clickMain("sideRetry") }
        await waitFor("retry did not settle") { !has("sideRetry") && !has("sidePending") }
        type("Can we finish before noon?")
        await visit(window, "askOracle", 1440, 850, fixed: ["sideAnswer", "askInline", "askButton", "oracleSend"])
        if background {
            let followupSelection = NSRange(location: 7, length: 6)
            (window.firstResponder as? NSTextView)?.setSelectedRange(followupSelection)
            desk.toggleSide(target)
            await settle()
            desk.toggleSide(target)
            await settle()
            require((window.firstResponder as? NSTextView)?.selectedRange() == followupSelection,
                    "Ask reset the follow-up selection")
            await floatingSettings(desk, window: window, target: target)
            desk.openOracle()
            await settle()
            type(oracleDraft)
            space.prepareVoice(space.oracleTarget, selection: nil, source: TabSpeech())
            guard let voice = space.voice else { require(false, "missing fixture dictation"); return }
            await voice.operation?.value
            voice.start()
            await voice.operation?.value
            require(voice.phase == .recording, "fixture speech did not start")
            var delivered = false
            voice.transcribe { _ in delivered = true }
            desk.selectKnowledge()
            await voice.operation?.value
            require(!delivered && space.voice == nil && !desk.oracleMode.delegate &&
                    space.draft(space.oracleTarget).contains("field guide"), "tab change lost or delivered Oracle speech")
            let recovered = space.draft(space.oracleTarget)
            await waitFor("tree missing") { has("tree-handbook") }
            await desk.library.open("handbook/field-guide.md")
            await visit(window, "askKnowledge", 1440, 850, fixed: ["backFiles", "reference", "askInline", "askButton"])
            checkDock("Knowledge")
            desk.reveal(.session)
            await settle()
            await key(53)
            await waitFor("Escape did not restore message") {
                !has("askInline") && desk.knowledgeShown && (window.firstResponder as? NSTextView)?.string == draft
            }
            desk.toggleSide(target)
            await settle()
            require((window.firstResponder as? NSTextView)?.string == "Can we finish before noon?", "lost follow-up")
            desk.library.anchor = "departure"
            desk.openOracle()
            await visit(window, "pairedNarrow", 961, 610, fixed: ["askButton", "oracleSend", "oracleTab", "knowledgeTab"])
            checkDock("narrow")
            await visit(window, "compactOracle", 540, 620, fixed: ["backChat", "oracleSend"])
            require(!has("chatColumn") && space.chatCovered && desk.oracleShown, "compact Oracle covered live chat")
            desk.selectKnowledge()
            await visit(window, "compactKnowledge", 540, 620, fixed: ["backChat", "backFiles", "reference"])
            require(desk.library.file?.name == "field-guide.md" && desk.library.anchor == "departure", "tab lost document position")
            desk.showFiles()
            await visit(window, "compactTree", 540, 620, fixed: ["backChat", "tree-handbook"])
            desk.reveal(.session)
            await visit(window, "compactAsk", 540, 500, fixed: ["askInline", "askButton", "backMessage"])
            require(!has("inspector") && !space.chatCovered, "compact Back left inspector active")
            await visit(window, "minimumAsk", 752, 392, fixed: ["askInline", "askButton", "backMessage", "knowledgeTab"])
            checkDock("minimum")
            await visit(window, "restoredTree", 1440, 850, fixed: ["askButton", "tree-handbook", "profileSwitcher"])
            checkDock("restored")
            desk.toggleInspector()
            await settle()
            require(has("showInspector") && !has("inspector"), "hide inspector")
            desk.toggleInspector()
            await settle()
            require(desk.knowledgeShown && space.draft(space.oracleTarget) == recovered &&
                    space.draft(target) == draft, "inspector lost tab or draft")
            await switchDuringKnowledgeOpen(desk)
            await draftRetention(desk, window: window)
            checkIsolation("finish")
            log(failed ? "FAIL workspace" : "PASS inactive panels and side questions")
            return
        }
        await clickMain("oracleTab")
        type(oracleDraft)
        await clickMain("knowledgeTab")
        await waitFor("tree missing") { has("tree-handbook") }
        await clickMain("tree-handbook")
        await clickMain("tree-field-guide.md")
        await waitFor("file not selected") { desk.library.file?.name == "field-guide.md" }
        await visit(window, "askKnowledge", 1440, 850, fixed: ["backFiles", "reference", "askInline", "askButton"])
        checkDock("Knowledge")
        desk.reveal(.session)
        await settle()
        await key(53)
        require(!has("askInline") && desk.knowledgeShown && space.draft(target) == draft, "Esc closed Knowledge or lost draft")
        await waitFor("Escape did not return focus to message") { (window.firstResponder as? NSTextView)?.string == draft }
        await clickMain("sessionMenu")
        await waitFor("session actions did not open") { surface("askMenu") != nil }
        guard let menu = surface("askMenu") else { return }
        await click("askMenu", in: menu)
        await settle()
        require(has("askInline") && window.attachedSheet == nil, "menu Ask opened a sheet")
        require(space.sideThread(target).draft == "Can we finish before noon?", "menu lost the pending draft")
        await waitFor("menu did not restore side draft focus") {
            (window.firstResponder as? NSTextView)?.string == "Can we finish before noon?"
        }
        await clickMain("clearSide")
        require(!has("sideAnswer") && (window.firstResponder as? NSTextView)?.string == "Can we finish before noon?",
                "Clear left an answer behind or discarded a draft")
        await clickMain("backMessage")
        require((window.firstResponder as? NSTextView)?.string == draft, "Back lost the original message or focus")
        type("/ask Where is the map?")
        await key()
        await waitFor("slash ask not routed") { has("sideAnswer") }
        await clickMain("askHeader")
        await waitFor("header toggle failed to restore focus") { (window.firstResponder as? NSTextView)?.string == "" }
        type("/btw What about rain?")
        await key(36, .command)
        await waitFor("slash btw not routed") { has("askInline") && !has("sidePending") }
        await clickMain("oracleTab")
        require(space.draft(space.oracleTarget) == oracleDraft, "Oracle draft changed")
        await visit(window, "pairedNarrow", 961, 610, fixed: ["askButton", "oracleSend", "oracleTab", "knowledgeTab"])
        checkDock("narrow")
        await visit(window, "compactOracle", 540, 620, fixed: ["backChat", "oracleSend"])
        require(space.chatCovered && desk.oracleShown, "compact Oracle did not replace chat")
        await clickMain("knowledgeTab")
        await visit(window, "compactKnowledge", 540, 620, fixed: ["backChat", "backFiles", "reference"])
        require(desk.library.file?.name == "field-guide.md", "tab lost document")
        await clickMain("backFiles")
        await visit(window, "compactTree", 540, 620, fixed: ["backChat", "tree-handbook"])
        await clickMain("backChat")
        await visit(window, "compactAsk", 540, 500, fixed: ["askInline", "askButton", "backMessage"])
        require(!space.chatCovered && !desk.inspectorShown, "compact Back did not reveal chat")
        // The native title bar is included in the content-view frames we measure.
        let minimumHeight = 360 + Int(window.frame.height - window.contentLayoutRect.height)
        await visit(window, "minimumAsk", 752, minimumHeight, fixed: ["askInline", "askButton", "backMessage", "knowledgeTab"])
        checkDock("minimum")
        await visit(window, "restoredTree", 1440, 850, fixed: ["askButton", "tree-handbook", "profileSwitcher"])
        checkDock("restored")
        await clickMain("hideInspector")
        require(!desk.inspectorShown && has("showInspector"), "hide inspector")
        await clickMain("showInspector")
        require(desk.knowledgeShown, "lost last tab")
        await clickMain("oracleTab")
        require(space.draft(space.oracleTarget) == oracleDraft && space.draft(target).isEmpty, "cross-editor draft change")
        await clickMain("knowledgeTab")
        await clickMain("tree-field-guide.md")
        await waitFor("document lost after tab switch") { desk.library.file?.name == "field-guide.md" }
        await clickMain("reference")
        require(space.draft(target).isEmpty && space.sideThread(target).open, "file handoff edited the hidden message")
        desk.reveal(.session)
        await settle()
        type("Should I take a jacket?")
        await clickMain("askButton")
        await waitFor("Ask button failed") { space.sideThread(target).entries.last?.answer == "Bring a rain jacket." }
        await clickMain("backMessage")
        await clickMain("sessionMenu")
        await waitFor("command menu unavailable") { surface("runCommand") != nil }
        if let menu = surface("runCommand") { await click("runCommand", in: menu) }
        await waitFor("command sheet unavailable") { window.attachedSheet != nil }
        if let sheet = window.attachedSheet, let field = sheet.firstResponder as? NSTextView {
            field.insertText("/ask", replacementRange: field.selectedRange())
            await settle(100)
            await click("confirmTool", in: sheet)
            await waitFor("Run command bypassed inline Ask") { window.attachedSheet == nil && has("askInline") }
        } else { require(false, "command text field not focused") }
        log(failed ? "FAIL workspace" : "PASS docked tabs and inline side questions")
    }

    struct ScheduleDraftProbe: View {
        @Binding var form: HubScheduleForm
        @Environment(\.isEnabled) private var enabled

        var body: some View {
            WindowProbe(key: form.name != "Trail report" ? "newSchedule" :
                            enabled ? "scheduleDraft" : "disabledScheduleDraft")
                .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
                    if event.object as? String == "editSchedule" { form.name = "Trail report" }
                }
        }
    }

    private static func switchDuringKnowledgeOpen(_ desk: Desk) async {
        guard let endpoint, let origin = URL(string: endpoint), origin == desk.space.address,
              let other = desk.session.items.first(where: { $0.id != desk.profile.id }) else {
            require(false, "missing synthetic Knowledge profile")
            return
        }
        let profile = desk.profile.id
        let signals = URLSession(configuration: .ephemeral)
        defer { signals.invalidateAndCancel() }
        let read = Task { await desk.library.open("handbook/routes.md", anchor: "trail") }
        do {
            let (_, waiting) = try await signals.data(from: origin.appending(path: "fixture/knowledge/wait"))
            guard (waiting as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.timedOut) }
            desk.chooseProfile(other.id, from: desk.session.ticket)
            await settle()
            let (_, released) = try await signals.data(from: origin.appending(path: "fixture/knowledge/release"))
            guard (released as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        } catch {
            require(false, "Knowledge read barrier failed: \(error.localizedDescription)")
            return
        }
        await read.value
        require(desk.profile.id == other.id && desk.library.file == nil, "parked Knowledge crossed profiles")
        desk.chooseProfile(profile, from: desk.session.ticket)
        desk.selectKnowledge()
        await waitFor("requested Knowledge file lost after profile switch") {
            desk.library.file?.path == "handbook/routes.md" && desk.library.file?.content?.contains("Trail comparison") == true
        }
        checkIsolation("Knowledge profile switch")
    }

    private static func draftRetention(_ desk: Desk, window: NSWindow) async {
        checkIsolation("draft retention")
        let space = desk.space
        let owner = space.oracleTarget
        guard var item = space.oracle?.messages.first(where: { $0.role == "user" }) else {
            require(false, "missing synthetic Oracle message"); return
        }
        item.state = "queued"
        let first = OracleQueueDraft(owner: owner, id: item.id, text: "First edit")
        let other = OracleQueueDraft(owner: owner, id: "other", text: "Other edit")
        let both = [item.id: first, other.id: other]
        for action in [OracleAction.edit(item, first.text), .remove(item)] {
            var edits = both
            let submitted = OracleQueueDraft.submitted(action, in: edits)
            submitted?.clear(from: &edits, owner: Workspace(sample: false).oracleTarget)
            require(edits == both, "Oracle completion crossed owners")
            for text in ["Still typing", first.text] {
                let newer = OracleQueueDraft(owner: owner, id: item.id, text: text)
                edits[item.id] = newer
                submitted?.clear(from: &edits, owner: owner)
                require(edits == [item.id: newer, other.id: other], "Oracle completion erased a newer edit")
            }
            edits = both
            submitted?.clear(from: &edits, owner: owner)
            require(edits == [other.id: other], "Oracle completion did not clear exactly one edit")
        }
        require(OracleQueueDraft.submitted(.edit(item, "Older edit"), in: both) == nil &&
                OracleQueueDraft.submitted(.backend("sdk"), in: both) == nil &&
                OracleQueueDraft.submitted(.confirm(item, false), in: both) == nil,
                "unrelated Oracle action targeted a queue draft")

        func probe(_ key: String) -> NSView? { WindowProbe.find(key, in: window.contentView) }
        guard let endpoint, let origin = URL(string: endpoint), origin == space.address else {
            require(false, "missing settings fixture"); return
        }
        let signals = URLSession(configuration: .ephemeral)
        defer { signals.invalidateAndCancel() }
        func refresh(_ phase: String) async {
            do {
                let (_, response) = try await signals.data(from: origin.appending(path: "fixture/settings/\(phase)"))
                guard (response as? HTTPURLResponse)?.statusCode == 200 else {
                    require(false, "settings fixture refused \(phase)"); return
                }
            } catch {
                require(false, "settings fixture failed at \(phase): \(error.localizedDescription)"); return
            }
            await space.refresh()
            if phase == "folders" || phase == "folders503" { await space.refresh(automatic: true) }
            await settle()
            if phase.hasSuffix("503") {
                require(space.ready && space.data.settings == nil && space.data.current("forge") && space.data.current("atlas"),
                        "settings failure was not isolated from the roster")
            }
        }
        desk.openPreferences("Scheduler")
        await waitFor("schedule list not loaded") { probe("settingsHealth") != nil && !space.busy }
        await switchTo("newSchedule")
        await switchTo("editSchedule")
        guard let editor = probe("scheduleDraft") else { require(false, "no edited schedule"); return }
        await refresh("offline")
        require(!space.ready && probe("disabledScheduleDraft") === editor, "offline schedule lost or enabled")
        await refresh("online")
        require(space.ready && probe("scheduleDraft") === editor, "schedule draft lost on recovery")
        await refresh("schedule503")
        require(probe("disabledScheduleDraft") === editor, "settings 503 discarded or enabled the schedule draft")
        await refresh("schedule404")
        require(probe("disabledScheduleDraft") === editor, "missing settings were treated as a replacement profile")
        await refresh("scheduleRestored")
        require(probe("scheduleDraft") === editor, "settings recovery replaced the schedule draft")
        await refresh("mixed")
        require(!space.ready && space.selection == nil && space.data.computers.isEmpty && space.choices.isEmpty,
                "mixed roster exposed an actionable computer")
        require(probe("disabledScheduleDraft") === editor, "mixed roster discarded or enabled the schedule draft")
        await refresh("recovered")
        require(space.ready && probe("scheduleDraft") === editor, "mixed roster recovery replaced the schedule draft")
        await switchTo("Close")
        require(desk.showSettings, "unsaved schedule closed without confirmation")
        if desk.scheme == .light {
            desk.closeSettings()
            await settle()
            desk.openPreferences("Folders")
            await waitFor("missing folder settings") { probe("folder.atlas.saved") != nil }
            await switchTo("editFolder")
            guard let local = probe("folder.forge.edited"), let remote = probe("folder.atlas.edited") else {
                require(false, "missing folder edits"); return
            }
            await refresh("folders503")
            require(probe("folder.forge.disabled") === local && probe("folder.atlas.disabled") === remote,
                    "settings 503 discarded or enabled folder edits")
            await refresh("foldersRestored")
            require(probe("folder.forge.edited") === local && probe("folder.atlas.edited") === remote,
                    "settings recovery replaced folder edits")
            await refresh("partial")
            for _ in 0..<2 {
                await space.refresh(automatic: true)
                await settle()
                require(space.ready && space.data.current("forge") && !space.data.current("atlas") &&
                        space.data.generation("atlas") == "gen-2" && space.choices.map(\.id) == ["forge"] &&
                        space.data.computers.first(where: { $0.id == "atlas" }).flatMap(space.launchTarget) == nil,
                        "partial roster granted launch authority")
                require(probe("folder.forge.edited") === local && probe("folder.atlas.disabled") === remote,
                        "partial roster lost the paired draft or disabled the healthy computer")
            }
            await refresh("answered")
            require(probe("folder.atlas.edited") === remote, "same pairing did not resume its folder edit")
            await switchTo("editFolder")
            await switchTo("reviewFolder.atlas")
            require(probe("settingsConfirmation") != nil, "missing folder confirmation")
            await refresh("partialReview")
            require(probe("settingsConfirmation") == nil, "pending confirmation outlived the answering computer")
            require(probe("folder.forge.edited") === local && probe("folder.atlas.disabled") === remote,
                    "drafts unavailable after invalidating the confirmation")
            await refresh("answeredAgain")
            require(probe("folder.atlas.edited") === remote && probe("settingsConfirmation") == nil,
                    "recovery lost the draft or revived the confirmation")
            await refresh("folders")
            require(!space.ready && probe("folder.forge.disabled") === local && probe("folder.atlas.disabled") === remote,
                    "mixed roster discarded folder edits")
            await refresh("repaired")
            require(space.ready && probe("folder.forge.edited") === local && probe("folder.atlas.saved") != nil &&
                    probe("folder.atlas.edited") == nil, "re-pair did not retire exactly the replaced folder edit")
            await refresh("repaired503")
            require(probe("folder.forge.disabled") === local, "second settings failure lost the local edit")
            await refresh("newProfile")
            require(space.ready && probe("folder.forge.saved") != nil && probe("folder.forge.edited") == nil,
                    "a replacement settings profile inherited the original edit")
            await switchTo("editFolder")
            await refresh("partialMatched")
            await refresh("afterMatch")
            require(probe("folder.atlas.saved") != nil && probe("folder.atlas.edited") == nil,
                    "a draft already saved elsewhere resurfaced after the computer answered")
            await switchTo("editFolder")
            require(probe("folder.forge.edited") != nil, "no edit before disconnect")
            await refresh("removed")
            require(space.ready && probe("folder.forge.edited") != nil && probe("folder.atlas.edited") == nil &&
                    probe("folder.atlas.disabled") == nil && probe("folder.atlas.saved") == nil,
                    "removed computer kept its folder editor")
            await refresh("returned")
            require(probe("folder.atlas.saved") != nil && probe("folder.atlas.edited") == nil,
                    "removed computer's edit resurfaced")
        }
        space.pauseConnection("Synthetic endpoint retired")
        await settle()
        require(space.oracleTarget == owner && space.address == nil && probe("scheduleDraft") == nil &&
                probe("disabledScheduleDraft") == nil && probe("folder.forge.edited") == nil &&
                probe("folder.forge.disabled") == nil && probe("folder.atlas.edited") == nil &&
                probe("folder.atlas.saved") == nil, "retired endpoint retained hub editors")
        if !failed { log("PASS hub and Oracle draft retention") }
    }

    private static func floatingSettings(_ desk: Desk, window: NSWindow, target: Target) async {
        let space = desk.space
        let message = space.draft(target)
        let side = space.sideThread(target).draft
        let prior = desk.form.name
        func escape() async {
            checkIsolation("settings escape")
            guard let event = NSEvent.keyEvent(with: .keyDown, location: .zero, modifierFlags: [],
                timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil,
                characters: "\u{1b}", charactersIgnoringModifiers: "\u{1b}", isARepeat: false, keyCode: 53) else { exit(89) }
            if !window.performKeyEquivalent(with: event) { window.firstResponder?.keyDown(with: event) }
            await settle()
        }
        func checkSurface(_ label: String) {
            guard let content = window.contentView, let frame = WindowProbe.frame("settingsSurface", in: window),
                  let panel = WindowProbe.frame("inspector", in: window),
                  let sidebar = WindowProbe.frame("profileSwitcher", in: window),
                  let tab = WindowProbe.frame("oracleTab", in: window) else {
                require(false, "missing \(label) or workspace")
                return
            }
            let workspace = CGRect(x: 0, y: panel.minY, width: content.bounds.width, height: panel.height)
            log("SETTINGS \(label) \(frame) workspace \(workspace)")
            require(frame.width <= 1040 && frame.height <= 760 && abs(frame.midX - workspace.midX) <= 1 &&
                    abs(frame.midY - workspace.midY) <= 1 && frame.minX > sidebar.maxX && frame.minY > tab.maxY &&
                    frame.maxX < workspace.maxX - 100 && frame.maxY < workspace.maxY - 24, "\(label) covers workspace")
            let first = WindowProbe.find("navigation", in: content)
            require(first != nil && first === WindowProbe.find("navigation", in: content, last: true),
                    "duplicate Settings rail")
            require(space.chatCovered && window.attachedSheet == nil && desk.oracleShown, "Settings changed inspector or used sheet")
        }
        desk.openPreferences("Profiles")
        await settle()
        await visit(window, "settingsApp", 1440, 900, fixed: ["settingsTitle", "settingsSearch", "profileAddress", "saveProfile"])
        checkSurface("App")
        desk.form.name = "Unpublished profile"
        await switchTo("Sessions & models")
        await visit(window, "settingsModels", 1440, 900, fixed: ["settingsTitle", "settingsSearch", "settingsClose"])
        checkSurface("Models")
        await switchTo("search")
        await visit(window, "settingsSearch", 1440, 900, fixed: ["settingsSearch", "settingsTitle"])
        await escape()
        require(desk.showSettings && WindowProbe.find("settingsClearSearch", in: window.contentView) == nil &&
                WindowProbe.find("settingsClose", in: window.contentView) != nil,
                "Escape did not clear the Settings search first")
        await switchTo("Profiles")
        await visit(window, "settingsCompact", 540, 520, fixed: ["allSettings", "settingsClose", "saveProfile"])
        require(desk.form.name == "Unpublished profile" && desk.profile.name == prior, "Settings discarded or saved edits")
        await escape()
        require(desk.showSettings && WindowProbe.find("settingsSearch", in: window.contentView) != nil,
                "compact Escape did not go back to categories")
        desk.form.name = prior
        await escape()
        await visit(window, "settingsReturn", 1440, 850, fixed: ["askButton", "oracleSend"])
        require(!desk.showSettings && !space.chatCovered && space.selection == target && space.draft(target) == message &&
                space.sideThread(target).draft == side && (window.firstResponder as? NSTextView)?.string == side,
                "Settings lost draft, selection or editor focus")
        guard !desk.showSettings else { return }
        desk.openOracle()
        await settle()
        desk.openPreferences("Models")
        await settle()
        await escape()
        require(!desk.showSettings && ResizeSweep.focus == .oracle, "desktop Escape did not restore Oracle focus")
    }
}

@MainActor private final class TabSpeech: LocalSpeechSource {
    let level = Float.zero
    private var report: (@MainActor (LocalSpeechEvent) -> Void)?
    func languages() async -> [Locale] { [Locale(identifier: "en-US")] }
    func status(_ locale: Locale) async -> LocalSpeechModel { .installed }
    func install(_ locale: Locale) async throws { throw HubError.invalidInput }
    func authorize() async -> Bool { true }
    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws {
        self.report = report
    }
    func finish() async throws { report?(.text("Check the field guide.", final: true)) }
    func cancel() { report = nil }
}
#endif
