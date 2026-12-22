import XCTest
#if targetEnvironment(simulator)
import Network
import os
#endif

@MainActor
final class PhoneUITests: XCTestCase {
    private func demo(_ page: String, stream: Bool = false) throws -> XCUIApplication {
        #if !targetEnvironment(simulator)
        throw XCTSkip("Synthetic simulator tests only")
        #else
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchEnvironment["AGENTIC_OFFLINE_SCREEN"] = page
        if stream { app.launchEnvironment["AGENTIC_SAMPLE_BURST"] = page }
        app.launch()
        XCTAssertTrue(app.staticTexts["Offline demo"].firstMatch.waitForExistence(timeout: 10))
        return app
        #endif
    }

    private func capture(_ app: XCUIApplication, _ name: String, includingKeyboard: Bool = false) {
        let attachment = XCTAttachment(screenshot: includingKeyboard ? XCUIScreen.main.screenshot() : app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    // XCTest exposes the keyboard before it has moved onscreen. Measure controls only once
    // the keys and the composer are in the same coordinate space.
    private func keyboardTop(in app: XCUIApplication) -> CGFloat {
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        let bottom = app.frame.maxY
        let deadline = Date().addingTimeInterval(5)
        while Date() < deadline {
            let frame = keyboard.frame
            if frame.height > 100 && frame.minY > 0 && frame.maxY <= bottom + 1 { return frame.minY }
            RunLoop.current.run(until: Date().addingTimeInterval(0.1))
        }
        XCTFail("Software keyboard did not settle onscreen: \(keyboard.frame)")
        return 0
    }

    func testOracleFastInputAfterToday() throws {
        let app = try demo("Sessions")
        app.buttons["Settings"].tap()
        app.buttons["Oracle"].tap()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Today,'")).firstMatch.tap()
        app.buttons["Done"].firstMatch.tap()
        let editor = app.textViews["oracle-composer"]
        editor.tap()
        let top = keyboardTop(in: app)
        XCTAssertLessThan(editor.frame.maxY, top)
        capture(app, "Oracle ready", includingKeyboard: true)
        editor.typeText("Update")
        let displayed = editor.value as? String
        capture(app, "Oracle typed", includingKeyboard: true)
        // typeText can temporarily attach a hardware keyboard. Read immediately above, then
        // wait for the software keyboard to return before targeting the moving Ask button.
        let restoredTop = keyboardTop(in: app)
        let ask = app.buttons["Ask"]
        XCTAssertTrue(ask.isEnabled && ask.isHittable)
        XCTAssertLessThanOrEqual(ask.frame.maxY, restoredTop)
        XCTAssertEqual(editor.value as? String, "Update")
        capture(app, "Oracle restored", includingKeyboard: true)
        ask.tap()
        let complete = app.staticTexts["Update"].waitForExistence(timeout: 5)
        capture(app, "Oracle submitted")
        XCTAssertEqual(displayed, "Update")
        XCTAssertTrue(complete, "Expected the exact submitted demo turn")
    }

    func testDynamicTypeSessions() throws {
        let app = try demo("Sessions")
        let first = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Plan the field guide'")).firstMatch
        let last = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Polish the route cards'")).firstMatch
        let bar = app.buttons["Settings"]
        let editor = app.textViews["session-composer"]
        XCTAssertTrue(first.waitForExistence(timeout: 5))
        capture(app, "Sessions initial")
        print("Screen \(app.frame) first \(first.frame) navigation \(bar.frame)")
        XCTAssertLessThan(first.frame.maxY, bar.frame.minY)
        XCTAssertGreaterThanOrEqual(first.frame.height, 44)
        XCTAssertTrue(first.isHittable)
        first.tap()
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        XCTAssertTrue(editor.isHittable)
        editor.tap()
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        editor.typeText("Trail draft")
        let send = app.buttons["Send"]
        let editingTop = keyboardTop(in: app)
        XCTAssertEqual(editor.value as? String, "Trail draft")
        XCTAssertFalse(app.buttons["New session"].exists)
        XCTAssertTrue(send.isHittable && send.isEnabled)
        XCTAssertLessThanOrEqual(send.frame.maxY, editingTop)
        capture(app, "Conversation editing", includingKeyboard: true)
        app.navigationBars.buttons["Back"].tap()
        XCTAssertTrue(first.waitForExistence(timeout: 5))
        let search = app.textFields["Search sessions by title, computer, folder or provider"].firstMatch
        search.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        XCTAssertTrue(bar.waitForNonExistence(timeout: 5))
        search.typeText("route cards")
        XCTAssertTrue(last.waitForExistence(timeout: 5))
        XCTAssertTrue(bar.waitForNonExistence(timeout: 5))
        let searchTop = keyboardTop(in: app)
        XCTAssertTrue(last.isHittable)
        XCTAssertLessThan(last.frame.midY, searchTop)
        capture(app, "Search typing", includingKeyboard: true)
        XCTAssertTrue(app.buttons["Finish search"].isHittable)
        app.buttons["Finish search"].tap()
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 5))
        XCTAssertTrue(bar.waitForExistence(timeout: 4))
        XCTAssertTrue(last.waitForExistence(timeout: 5))
        XCTAssertLessThan(last.frame.maxY, bar.frame.minY)
        XCTAssertTrue(last.isHittable)
        capture(app, "Search result")
        last.tap()
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        app.navigationBars.buttons["Back"].tap()
        app.buttons["Clear search"].tap()
        XCTAssertTrue(first.waitForExistence(timeout: 5))
        for _ in 0..<10 {
            if last.exists && last.frame.maxY < bar.frame.minY { break }
            app.swipeUp()
        }
        XCTAssertTrue(last.exists && last.isHittable)
        XCTAssertLessThan(last.frame.maxY, bar.frame.minY)
        capture(app, "Last session")
        last.tap()
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        app.navigationBars.buttons["Back"].tap()
        XCTAssertTrue(last.waitForExistence(timeout: 4))
        XCTAssertTrue(last.isHittable)
    }

    func testDynamicTypeTabs() throws {
        let app = try demo("Oracle")
        let ask = app.textViews["oracle-composer"]
        XCTAssertTrue(ask.waitForExistence(timeout: 5))
        capture(app, "Oracle initial")
        XCTAssertTrue(app.buttons["Settings"].isHittable)
        ask.tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForExistence(timeout: 6))
        ask.typeText("Your update")
        let editingTop = keyboardTop(in: app)
        XCTAssertEqual(ask.value as? String, "Your update")
        XCTAssertTrue(app.buttons["Ask"].isHittable && app.buttons["Ask"].isEnabled)
        XCTAssertLessThanOrEqual(app.buttons["Ask"].frame.maxY, editingTop)
        XCTAssertTrue(app.buttons["Settings"].waitForNonExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["Offline demo"].firstMatch.isHittable)
        capture(app, "Oracle editing", includingKeyboard: true)
        app.buttons["Ask"].tap()
        XCTAssertTrue(app.keyboards.firstMatch.waitForNonExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Settings"].waitForExistence(timeout: 5))
        app.buttons["Settings"].tap()
        XCTAssertTrue(app.buttons["Personal"].waitForExistence(timeout: 5))
        capture(app, "Settings initial")
        XCTAssertFalse(app.buttons["Explore offline demo"].exists)
        XCTAssertFalse(app.buttons["Leave demo"].exists)
        app.buttons["Oracle"].tap()
        XCTAssertTrue(ask.waitForExistence(timeout: 5))
    }

    func testFirstLaunchNoOverride() throws {
        #if targetEnvironment(simulator)
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let setup = app.buttons["Set up a hub"]
        guard setup.waitForExistence(timeout: 5) else {
            throw XCTSkip("Requires a fresh simulator profile; do not change an existing user's profile.")
        }
        capture(app, "Welcome")
        XCTAssertFalse(app.buttons["Explore offline demo"].exists)
        assertPhoneBar(app)
        app.buttons["New session"].tap()
        XCTAssertTrue(app.buttons["Open Settings"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Start session"].exists)
        capture(app, "Connect to start")
        app.buttons["Open Settings"].tap()
        XCTAssertTrue(app.textFields["HTTPS hub URL"].firstMatch.waitForExistence(timeout: 5))
        app.buttons["Sessions"].tap()
        setup.tap()
        let address = app.textFields["HTTPS hub URL"].firstMatch
        XCTAssertTrue(address.waitForExistence(timeout: 4))
        address.tap()
        address.typeText("http://192.168.42.8:4317")
        app.buttons["Save and connect"].tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'trusted HTTPS'")).firstMatch
            .waitForExistence(timeout: 5))
        capture(app, "HTTPS required")
        XCTAssertFalse(app.buttons["Explore offline demo"].exists)
        XCTAssertFalse(app.buttons["Leave demo"].exists)
        XCTAssertTrue(app.buttons["Open web"].exists)
        #endif
    }

    func testNativeConnectIsSeparateFromWeb() throws {
        #if targetEnvironment(simulator)
        let app = try demo("Settings")
        let address = app.textFields["HTTPS hub URL"].firstMatch
        address.tap(withNumberOfTaps: 3, numberOfTouches: 1)
        address.typeText("https://hub.example")
        XCTAssertEqual(address.value as? String, "https://hub.example")
        XCTAssertTrue(app.buttons["Save and connect"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Open web"].exists)
        XCTAssertFalse(app.buttons["Device pairing"].exists)
        XCTAssertFalse(app.secureTextFields.firstMatch.exists)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Cloudflare Access'"))
            .firstMatch.waitForExistence(timeout: 5))
        capture(app, "Native HTTPS hub")
        #endif
    }

    private func assertPhoneBar(_ app: XCUIApplication) {
        let controls = ["Settings", "Sessions", "Oracle", "New session"].map { app.buttons[$0].firstMatch }
        var edge = app.frame.minX
        for button in controls {
            XCTAssertTrue(button.waitForExistence(timeout: 3))
            XCTAssertTrue(button.isHittable)
            XCTAssertGreaterThanOrEqual(button.frame.minX, edge)
            XCTAssertGreaterThanOrEqual(button.frame.width, 44)
            XCTAssertGreaterThanOrEqual(button.frame.height, 44)
            XCTAssertLessThanOrEqual(button.frame.maxY, app.frame.maxY)
            edge = button.frame.maxX
        }
    }

    func testPhoneNavigationAndCreation() throws {
        let app = try demo("Sessions")
        let plus = app.buttons["New session"].firstMatch
        let first = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Plan the field guide'")).firstMatch
        assertPhoneBar(app)
        capture(app, "Phone sessions")
        first.tap()
        let editor = app.textViews["session-composer"]
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        assertPhoneBar(app)
        XCTAssertLessThanOrEqual(editor.frame.maxY, plus.frame.minY)
        capture(app, "Phone conversation")
        plus.tap()
        XCTAssertTrue(app.buttons["Start session"].waitForExistence(timeout: 5))
        capture(app, "Phone new session")
        app.buttons["Close"].tap()
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Send"].isEnabled)
        app.buttons["Knowledge"].firstMatch.tap()
        XCTAssertTrue(app.buttons["handbook"].firstMatch.waitForExistence(timeout: 5))
        assertPhoneBar(app)
        capture(app, "Phone files")
        app.buttons["handbook"].firstMatch.tap()
        app.buttons["agent-workspace.md"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Insert path"].waitForExistence(timeout: 5))
        assertPhoneBar(app)
        capture(app, "Phone knowledge")
        app.buttons["Insert path"].tap()
        XCTAssertTrue(app.staticTexts["Path added to draft"].waitForExistence(timeout: 5))
        plus.tap()
        XCTAssertTrue(app.buttons["Start session"].waitForExistence(timeout: 5))
        app.buttons["Close"].tap()
        XCTAssertTrue(app.buttons["Insert path"].waitForExistence(timeout: 5))
        app.buttons["Oracle"].firstMatch.tap()
        XCTAssertTrue(app.textViews["oracle-composer"].waitForExistence(timeout: 5))
        assertPhoneBar(app)
        capture(app, "Phone oracle")
        app.buttons["Settings"].tap()
        XCTAssertTrue(app.buttons["Personal"].waitForExistence(timeout: 5))
        assertPhoneBar(app)
        capture(app, "Phone settings")
        app.buttons["Sessions"].tap()
        first.tap()
        XCTAssertTrue(editor.waitForExistence(timeout: 5))
        XCTAssertTrue((editor.value as? String)?.contains("handbook/agent-workspace.md") == true)
        XCTAssertTrue(app.buttons["Send"].isEnabled)
        app.buttons["Sessions"].tap()
        XCTAssertTrue(first.waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'New session,'")).firstMatch.exists)
    }

    func testCreateFromKnowledgePreservesOriginalDraft() throws {
        let app = try demo("Sessions")
        let original = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Plan the field guide'")).firstMatch
        original.tap()
        let field = app.textViews["session-composer"]
        field.tap()
        field.typeText("Keep this draft")
        app.buttons["Knowledge"].firstMatch.tap()
        XCTAssertTrue(app.buttons["handbook"].firstMatch.waitForExistence(timeout: 5))
        let create = app.buttons["New session"].firstMatch
        XCTAssertTrue(create.wait(for: \.isHittable, toEqual: true, timeout: 5))
        create.tap()
        app.buttons["Start session"].tap()
        XCTAssertTrue(app.buttons["Start session"].waitForNonExistence(timeout: 5))
        XCTAssertTrue(app.navigationBars["New session"].waitForExistence(timeout: 5))
        XCTAssertTrue(field.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertEqual(field.value as? String ?? "", "")
        XCTAssertFalse(app.buttons["Send"].isEnabled)
        app.buttons["Sessions"].tap()
        original.tap()
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        XCTAssertEqual(field.value as? String, "Keep this draft")
        XCTAssertFalse(app.staticTexts["Keep this draft"].exists)
    }

    func testOpenSafariFromEnteredAddress() throws {
        #if targetEnvironment(simulator)
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        guard app.buttons["Set up a hub"].waitForExistence(timeout: 5) else {
            throw XCTSkip("Requires a fresh simulator profile.")
        }
        app.buttons["Set up a hub"].tap()
        let address = app.textFields["HTTPS hub URL"].firstMatch
        address.tap()
        address.typeText("https://127.0.0.1:1")
        let safari = app.buttons["Open web"]
        XCTAssertTrue(safari.waitForExistence(timeout: 5))
        if !safari.isHittable { app.swipeUp() }
        safari.tap()
        let done = app.buttons["Done"].firstMatch
        XCTAssertTrue(done.waitForExistence(timeout: 8))
        capture(app, "Safari presentation")
        done.tap()
        XCTAssertTrue(address.waitForExistence(timeout: 5))
        XCTAssertEqual(address.value as? String, "https://127.0.0.1:1")
        XCTAssertFalse(app.buttons["Disconnect"].exists)
        app.buttons["Sessions"].tap()
        let login = app.buttons["Open web"]
        XCTAssertTrue(login.waitForExistence(timeout: 5))
        XCTAssertTrue(login.isHittable)
        XCTAssertFalse(app.secureTextFields.firstMatch.exists)
        capture(app, "Saved hub web access")
        login.tap()
        XCTAssertTrue(done.waitForExistence(timeout: 8))
        done.tap()
        XCTAssertTrue(login.waitForExistence(timeout: 5))
        app.buttons["Settings"].tap()
        app.buttons["Forget saved address"].tap()
        XCTAssertTrue(app.buttons["Forget saved address"].waitForNonExistence(timeout: 5))
        #endif
    }

    func testSavedTunnelSeparatesLoginFromWebAndPairing() throws {
        let app = try demo("Settings")
        let address = app.textFields["HTTPS hub URL"].firstMatch
        address.tap()
        address.typeText("https://sample-4317.usw2.devtunnels.ms")
        let save = app.buttons["Save tunnel"]
        XCTAssertTrue(save.waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Login"].exists)
        XCTAssertFalse(app.buttons["Device pairing"].exists)
        if !save.isHittable { app.swipeUp() }
        save.tap()
        // Check the choices without starting either browser or enrolling a device.
        let login = app.buttons["Login"]
        XCTAssertTrue(login.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Open web"].exists)
        XCTAssertFalse(app.buttons["Save and connect"].exists)
        XCTAssertFalse(app.buttons["Sign in with Safari"].exists)
        XCTAssertFalse(app.buttons["Advanced"].exists)
        XCTAssertFalse(app.secureTextFields.firstMatch.exists)
        capture(app, "Tunnel login")
        let pairing = app.buttons["Device pairing"]
        if !pairing.isHittable { app.swipeUp() }
        pairing.tap()
        XCTAssertTrue(app.navigationBars["Device pairing"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Secure Enclave'"))
            .firstMatch.waitForExistence(timeout: 5))
        XCTAssertFalse(app.secureTextFields.firstMatch.exists)
        app.buttons["Close"].tap()
        app.buttons["Sessions"].tap()
        XCTAssertTrue(login.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Open web"].exists)
        app.buttons["Settings"].tap()
        let browserOnly = "https://sample-4317.usw2.devtunnels.ms:8443"
        // The simulator's software keyboard can ignore Command-A and insert in the middle.
        address.tap(withNumberOfTaps: 3, numberOfTouches: 1)
        address.typeText(browserOnly)
        XCTAssertEqual(address.value as? String, browserOnly)
        XCTAssertTrue(login.waitForNonExistence(timeout: 5))
        XCTAssertFalse(pairing.exists)
        XCTAssertTrue(app.buttons["Open web"].exists)
        if !app.buttons["Personal"].isHittable { app.swipeDown() }
        app.buttons["Personal"].tap()
        XCTAssertTrue(app.buttons["Save and connect"].waitForExistence(timeout: 5))
        XCTAssertFalse(login.exists)
        XCTAssertFalse(pairing.exists)
        app.buttons["Work"].tap()
        let forget = app.buttons["Forget saved address"]
        if !forget.isHittable { app.swipeUp() }
        forget.tap()
        if app.alerts["Forget this tunnel and its pairing?"].waitForExistence(timeout: 1) {
            app.alerts.buttons["Forget"].tap()
        }
        XCTAssertTrue(forget.waitForNonExistence(timeout: 5))
    }

    func testTodayQuestionAndKnowledge() throws {
        let app = try demo("Oracle")
        capture(app, "Oracle")
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Today,'")).firstMatch.tap()
        let map = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Choose a map tile source'")).firstMatch
        XCTAssertTrue(map.waitForExistence(timeout: 5))
        capture(app, "Today")
        map.tap()
        XCTAssertTrue(app.buttons["Offline"].waitForExistence(timeout: 5))
        app.buttons["Offline"].tap()
        app.buttons["Send answer"].tap()
        XCTAssertTrue(app.staticTexts["Offline"].waitForExistence(timeout: 5))
        app.buttons["Knowledge"].firstMatch.tap()
        XCTAssertTrue(app.buttons["handbook"].firstMatch.waitForExistence(timeout: 5))
        app.buttons["handbook"].firstMatch.tap()
        app.buttons["departure.md"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Departure checklist"].waitForExistence(timeout: 5))
        capture(app, "Knowledge")
        app.buttons["Insert path"].tap()
        XCTAssertTrue(app.staticTexts["Path added to draft"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.alerts.firstMatch.exists)
        capture(app, "Inline path")
        app.buttons["Show source"].tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "# Departure checklist"))
            .firstMatch.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Ask about file"].wait(for: \.isEnabled, toEqual: true, timeout: 5))
        app.buttons["Ask about file"].tap()
        XCTAssertTrue(app.staticTexts["Question added to draft"].waitForExistence(timeout: 3))
        XCTAssertFalse(app.alerts.firstMatch.exists)
    }

    func testCreateThenExplicitSend() throws {
        let app = try demo("Sessions")
        capture(app, "Sessions")
        app.buttons["Needs you"].tap()
        XCTAssertFalse(app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Plan the field guide'")).firstMatch.exists)
        app.buttons["All"].tap()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Build the search index'")).firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Queued · 1"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Queue"].exists)
        capture(app, "Queue")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["New session"].tap()
        let start = app.buttons["Start session"]
        XCTAssertTrue(start.waitForExistence(timeout: 5))
        capture(app, "New session")
        let draft = app.textFields.matching(NSPredicate(format: "placeholderValue == 'Optional message'")).firstMatch
        draft.tap()
        draft.typeText("Synthetic trail note")
        XCTAssertTrue(start.isHittable)
        capture(app, "Launch draft")
        start.tap()
        let send = app.buttons["Send"]
        XCTAssertTrue(send.waitForExistence(timeout: 5))
        XCTAssertTrue(send.isEnabled)
        send.tap()
        XCTAssertTrue(app.staticTexts["Synthetic trail note"].waitForExistence(timeout: 5))
        XCTAssertFalse(send.isEnabled)
        capture(app, "Conversation")
    }

    func testReadAndCompose() throws {
        let app = try demo("Sessions")
        let row = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Plan the field guide'")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 4))
        row.tap()
        let draft = app.textViews["session-composer"].firstMatch
        XCTAssertTrue(draft.waitForExistence(timeout: 5))
        draft.tap()
        draft.typeText("Compare the two trail routes.")
        let send = app.buttons["Send"]
        XCTAssertTrue(send.isHittable && send.isEnabled)
        capture(app, "Draft")
        send.tap()
        XCTAssertTrue(app.staticTexts["Compare the two trail routes."].waitForExistence(timeout: 5))
        capture(app, "Thread")
    }

    #if targetEnvironment(simulator)
    func testDragSessionOrganization() throws {
        try checkDragSessionOrganization()
    }

    func testGuardedImmediateOrganizationReturn() throws {
        try checkDragSessionOrganization(guarded: true, immediate: true)
    }

    func testLegacyImmediateOrganizationReturn() throws {
        try checkDragSessionOrganization(guarded: false, immediate: true)
    }

    private func checkDragSessionOrganization(guarded: Bool = true, immediate: Bool = false) throws {
        continueAfterFailure = false
        struct Category: Sendable {
            let id, name: String
            var collapsed = false
            var sessions: [String] = []
            var json: [String: Any] { ["id": id, "name": name, "collapsed": collapsed, "sessions": sessions] }
        }
        struct Saved: Sendable {
            var revision = 1, orderRevision = 1, writes = 0, reads = 0, laneWrites = 0
            var conflict = false, longList = false
            var categories = [
                Category(id: "field", name: "Fieldwork", sessions: ["forge:two", "forge:unknown", "forge:one"]),
                Category(id: "later", name: "Later", collapsed: true),
                Category(id: "archive", name: "Archive"),
            ]
            var order = ["forge:prefix", "forge:two", "forge:one", "forge:spare", "forge:hidden", "forge:third", "forge:unknown"]
            var errors: [String] = []
        }
        let state = OSAllocatedUnfairLock(initialState: Saved())
        if immediate {
            state.withLock {
                $0.categories = [
                    Category(id: "field", name: "Fieldwork", sessions: ["forge:unknown"]),
                    Category(id: "later", name: "Later", sessions: ["forge:one"]),
                ]
            }
        }
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: .any)
        let listener = try NWListener(using: parameters)
        let ready = expectation(description: "Drag fixture ready")
        listener.stateUpdateHandler = { if case .ready = $0 { ready.fulfill() } }
        @Sendable func receive(_ connection: NWConnection, buffered: Data = Data()) {
            connection.receive(minimumIncompleteLength: 1, maximumLength: 16384) { data, _, ended, _ in
                let request = buffered + (data ?? Data())
                guard let separator = request.range(of: Data("\r\n\r\n".utf8)) else {
                    if !ended { receive(connection, buffered: request) } else { connection.cancel() }
                    return
                }
                let head = String(decoding: request[..<separator.lowerBound], as: UTF8.self)
                let length = head.components(separatedBy: "\r\n").first {
                    $0.lowercased().hasPrefix("content-length:")
                }.flatMap { Int($0.split(separator: ":").last?.trimmingCharacters(in: .whitespaces) ?? "") } ?? 0
                guard request.count - separator.upperBound >= length else {
                    if !ended { receive(connection, buffered: request) } else { connection.cancel() }
                    return
                }
                let tokens = head.split(whereSeparator: \.isWhitespace)
                guard tokens.count > 1 else { connection.cancel(); return }
                let method = String(tokens[0]), path = String(tokens[1].split(separator: "?")[0])
                let reply: (Int, Data) = state.withLock { saved in
                    let body = (try? JSONSerialization.jsonObject(with: request[separator.upperBound...])) as? [String: Any] ?? [:]
                    var status = 200
                    var json: [String: Any] = [:]
                    let organization = path.hasPrefix("/api/session-categories") || path.hasPrefix("/api/session-order")
                    if organization && method != "GET" {
                        saved.writes += 1
                        if path == "/api/session-order/forge" { saved.laneWrites += 1 }
                        if saved.conflict {
                            saved.conflict = false
                            saved.revision += 1
                            status = 409
                        } else if path == "/api/session-order/forge" {
                            if body["expected"] as? [String] != saved.order { status = 409 }
                            else if let order = body["order"] as? [String],
                                    order.count == saved.order.count, Set(order) == Set(saved.order) {
                                saved.order = order; saved.orderRevision += 1
                            } else { status = 400; saved.errors.append("Invalid full-lane permutation") }
                        } else if body["revision"] as? Int != saved.revision { status = 409 }
                        else if path == "/api/session-categories/move" {
                            if let refs = body["sessions"] as? [[String: String]], refs.count == 1,
                               refs[0]["computerId"] == "forge", let id = refs[0]["sessionId"] {
                                let key = "forge:" + id
                                let category = body["categoryId"] as? String
                                for index in saved.categories.indices { saved.categories[index].sessions.removeAll { $0 == key } }
                                if let category, let index = saved.categories.firstIndex(where: { $0.id == category }) {
                                    let at = body["index"] as? Int ?? saved.categories[index].sessions.count
                                    if (0...saved.categories[index].sessions.count).contains(at) {
                                        saved.categories[index].sessions.insert(key, at: at)
                                    } else { status = 400; saved.errors.append("Invalid category insertion") }
                                } else if category != nil { status = 400; saved.errors.append("Unknown category") }
                                saved.revision += 1
                            } else { status = 400; saved.errors.append("Invalid session identity") }
                        } else if let id = path.split(separator: "/").last,
                                  let index = saved.categories.firstIndex(where: { $0.id == id }) {
                            if let collapsed = body["collapsed"] as? Bool { saved.categories[index].collapsed = collapsed }
                            if let target = body["index"] as? Int {
                                let group = saved.categories.remove(at: index)
                                saved.categories.insert(group, at: min(target, saved.categories.count))
                            }
                            saved.revision += 1
                        } else { status = 400; saved.errors.append("Unknown organization write") }
                    }
                    let groups: [String: Any] = ["sessionCategories": ["revision": saved.revision,
                        "collapsedShows": "none", "categories": saved.categories.map(\.json)]]
                    func row(_ id: String, _ title: String) -> [String: Any] {
                        ["id": id, "title": title, "cwd": "/synthetic/trails", "computerId": "forge", "computerName": "Forge",
                         "status": "idle", "provider": "copilot", "executionMode": "sdk",
                         "updatedAt": "2026-12-21T18:00:00Z", "messages": []]
                    }
                    switch path {
                    case "/api/computers":
                        json = ["computers": [["id": "forge", "name": "Forge", "online": true, "isLocal": true,
                                                "lifecycleGeneration": "g", "providers": []]]]
                    case "/api/sessions":
                        saved.reads += 1
                        var rows = [row("one", "Plan the route"), row("two", "Review trail maps"),
                                    row("spare", "Pack the bags"), row("third", "Book the train")]
                        if immediate { rows.removeAll { $0["id"] as? String == "two" } }
                        if saved.longList { rows += (0..<30).map { row("bulk-\($0)", "Trail stop \($0)") } }
                        json = ["sessions": rows, "answeredComputerIds": ["forge"], "pairingGenerations": ["forge": "g"]]
                    case "/api/session-order", "/api/session-order/forge":
                        json = ["supportsGuardedReorder": true, "sessionOrder": ["revision": saved.orderRevision,
                            "order": ["forge": saved.order]]]
                        if !guarded { json.removeValue(forKey: "supportsGuardedReorder") }
                    case let path where path.hasPrefix("/api/session-categories"): json = groups
                    case "/api/computers/forge/sessions/one": json = ["session": row("one", "Plan the route")]
                    default: status = 404
                    }
                    return (status, try! JSONSerialization.data(withJSONObject: json))
                }
                let responseHead = "HTTP/1.1 \(reply.0) Fixture\r\nContent-Type: application/json\r\nContent-Length: \(reply.1.count)\r\nConnection: close\r\n\r\n"
                connection.send(content: Data(responseHead.utf8) + reply.1, completion: .contentProcessed { _ in connection.cancel() })
            }
        }
        listener.newConnectionHandler = { connection in connection.start(queue: .global()); receive(connection) }
        listener.start(queue: .global())
        addTeardownBlock { listener.cancel() }
        wait(for: [ready], timeout: 5)
        let app = XCUIApplication()
        app.launchEnvironment["AGENTIC_FIXTURE_PORT"] = String(try XCTUnwrap(listener.port).rawValue)
        app.launch()
        func button(_ title: String) -> XCUIElement {
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", title)).firstMatch
        }
        func drag(_ source: XCUIElement, _ destination: XCUIElement, editor: Bool = false) {
            XCTAssertTrue(source.isHittable && destination.isHittable)
            let x: CGFloat = editor ? -2 : 0.35
            source.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.5))
                .press(forDuration: 0.6, thenDragTo: destination.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.35)),
                       withVelocity: .slow, thenHoldForDuration: 0.15)
        }
        func waitFor(_ condition: @escaping () -> Bool, file: StaticString = #filePath, line: UInt = #line) {
            let until = Date().addingTimeInterval(6)
            while !condition() && Date() < until { RunLoop.current.run(until: Date().addingTimeInterval(0.1)) }
            XCTAssertTrue(condition(), file: file, line: line)
        }
        func members(_ id: String) -> [String] { state.withLock { $0.categories.first { $0.id == id }!.sessions } }
        let plan = button("Plan the route"), review = button("Review trail maps")
        let pack = button("Pack the bags"), train = button("Book the train")
        let field = button("Fieldwork"), later = button("Later")
        XCTAssertTrue(plan.waitForExistence(timeout: 8))
        if immediate {
            let lane = state.withLock { $0.order }
            drag(plan, field)
            waitFor { members("field") == ["forge:unknown", "forge:one"] && members("later").isEmpty }
            XCTAssertEqual(state.withLock { $0.writes }, 1)
            drag(plan, pack)
            waitFor { members("field") == ["forge:unknown"] }
            XCTAssertEqual(state.withLock { $0.writes }, 2)
            drag(plan, later)
            waitFor { members("later") == ["forge:one"] }
            XCTAssertEqual(state.withLock { $0.writes }, 3)
            app.buttons["Organize sessions"].firstMatch.tap()
            XCTAssertTrue(app.navigationBars["Organize sessions"].waitForExistence(timeout: 5))
            let one = app.buttons["Organize Plan the route"]
            let spare = app.buttons["Organize Pack the bags"]
            drag(one, app.buttons["Edit Fieldwork"], editor: true)
            waitFor { members("field") == ["forge:unknown", "forge:one"] && members("later").isEmpty }
            XCTAssertEqual(state.withLock { $0.writes }, 4)
            drag(one, spare, editor: true)
            waitFor { members("field") == ["forge:unknown"] }
            XCTAssertEqual(state.withLock { $0.writes }, 5)
            if !guarded {
                drag(app.buttons["Organize Book the train"], spare, editor: true)
                RunLoop.current.run(until: Date().addingTimeInterval(1))
            }
            XCTAssertEqual(state.withLock { $0.writes }, 5)
            XCTAssertEqual(state.withLock { $0.laneWrites }, 0)
            XCTAssertEqual(state.withLock { $0.order }, lane)
            XCTAssertEqual(state.withLock { $0.errors }, [])
            capture(app, guarded ? "Guarded immediate return without reopening" : "Legacy immediate return without lane writes")
            return
        }
        XCTAssertFalse(app.textViews["session-composer"].exists)
        capture(app, "Before session hold")
        plan.press(forDuration: 0.6)
        capture(app, "After session hold")
        XCTAssertEqual(state.withLock { $0.writes }, 0, "Holding without moving is not a save")
        XCTAssertFalse(app.textViews["session-composer"].exists, "A lifted session must not open")
        plan.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: 0.5))
            .press(forDuration: 0.6, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.7, dy: 0.12)))
        XCTAssertEqual(state.withLock { $0.writes }, 0, "Dropping outside the list cancels the move")
        XCTAssertFalse(app.textViews["session-composer"].exists)
        plan.tap()
        XCTAssertTrue(app.textViews["session-composer"].waitForExistence(timeout: 5), "A quick tap must still open")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        XCTAssertTrue(plan.waitForExistence(timeout: 5))
        let search = app.textFields["Search sessions by title, computer, folder or provider"]
        search.tap()
        search.typeText("route")
        app.buttons["Finish search"].tap()
        XCTAssertFalse(review.exists)
        drag(plan, field)
        XCTAssertEqual(state.withLock { $0.writes }, 0, "Dragging a filtered list must not save")
        XCTAssertFalse(app.textViews["session-composer"].exists)
        app.buttons["Clear search"].tap()
        drag(plan, review)
        waitFor { members("field") == ["forge:one", "forge:two", "forge:unknown"] }
        XCTAssertEqual(state.withLock { $0.writes }, 1)
        XCTAssertLessThan(plan.frame.minY, review.frame.minY)
        capture(app, "Sessions hold-drag saved exact category order")
        let initialLane = state.withLock { $0.order }
        drag(pack, later)
        waitFor { members("later") == ["forge:spare"] }
        XCTAssertTrue(state.withLock { $0.categories[1].collapsed }, "A drop must not expand the shared category")
        XCTAssertFalse(pack.exists)
        // Wait for release-tap suppression before starting a separate deliberate tap.
        RunLoop.current.run(until: Date().addingTimeInterval(0.35))
        later.tap()
        XCTAssertTrue(pack.waitForExistence(timeout: 5))
        drag(pack, review)
        waitFor { members("field") == ["forge:one", "forge:spare", "forge:two", "forge:unknown"] }
        drag(review, app.staticTexts["Forge"].firstMatch)
        waitFor { members("field") == ["forge:one", "forge:spare", "forge:unknown"] }
        XCTAssertEqual(state.withLock { $0.order }, initialLane, "Leaving a category keeps the existing computer slot")
        drag(train, review)
        waitFor { state.withLock { $0.order } == [
            "forge:prefix", "forge:third", "forge:unknown", "forge:two", "forge:one", "forge:spare", "forge:hidden"] }
        // Keep this category-order drop outside the edge-scroll band.
        drag(later, plan)
        waitFor { state.withLock { $0.categories.map(\.id) } == ["later", "field", "archive"] }
        XCTAssertFalse(state.withLock { $0.categories.first { $0.id == "field" }!.collapsed })
        capture(app, "Sessions categories and guarded computer order")
        let refusal = "The hub rejected an out-of-date change. Refreshing the latest state."
        let sessionWrites = state.withLock { $0.conflict = true; return $0.writes }
        drag(plan, pack)
        waitFor { state.withLock { $0.writes } == sessionWrites + 1 }
        XCTAssertTrue(app.staticTexts[refusal].firstMatch.waitForExistence(timeout: 5))
        XCTAssertEqual(app.staticTexts.matching(identifier: refusal).count, 1,
                       "A rejected Sessions move must have one explanation")
        XCTAssertEqual(members("field"), ["forge:one", "forge:spare", "forge:unknown"])
        capture(app, "One Sessions refusal without replay")
        app.buttons["Organize sessions"].firstMatch.tap()
        XCTAssertTrue(app.navigationBars["Organize sessions"].waitForExistence(timeout: 5))
        let organizeScroll = app.scrollViews.element(boundBy: app.scrollViews.count - 1)
        app.buttons["Review latest organization"].tap()
        waitFor { !app.buttons["Review latest organization"].exists }
        let menuWrites = state.withLock { $0.writes }
        app.buttons["Organize Pack the bags"].press(forDuration: 0.65)
        XCTAssertTrue(app.buttons["No category"].waitForExistence(timeout: 3),
                      "Holding an explicit menu must not start a row drag")
        XCTAssertEqual(state.withLock { $0.writes }, menuWrites)
        app.navigationBars["Organize sessions"].coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.5)).tap()
        app.buttons["Edit Archive"].press(forDuration: 0.65)
        XCTAssertTrue(app.buttons["Rename"].waitForExistence(timeout: 3),
                      "Holding a category menu must not start a header drag")
        XCTAssertEqual(state.withLock { $0.writes }, menuWrites)
        app.navigationBars["Organize sessions"].coordinate(withNormalizedOffset: CGVector(dx: 0.1, dy: 0.5)).tap()
        drag(app.buttons["Edit Archive"], app.buttons["Edit Later"], editor: true)
        waitFor { state.withLock { $0.categories.map(\.id) } == ["archive", "later", "field"] }
        drag(app.buttons["Organize Pack the bags"], app.buttons["Organize Plan the route"], editor: true)
        waitFor { members("field") == ["forge:spare", "forge:one", "forge:unknown"] }
        capture(app, "Organize direct dragging replaces move buttons")
        let writes = state.withLock { $0.conflict = true; return $0.writes }
        drag(app.buttons["Organize Plan the route"], app.buttons["Organize Pack the bags"], editor: true)
        XCTAssertTrue(app.buttons["Review latest organization"].waitForExistence(timeout: 5))
        XCTAssertEqual(organizeScroll.staticTexts.matching(identifier: refusal).count, 1,
                       "Organize must show one explanation for the rejected move")
        for _ in 0..<5 {
            XCTAssertFalse(organizeScroll.staticTexts["Organization changed elsewhere. Review the latest list before editing."].exists)
            RunLoop.current.run(until: Date().addingTimeInterval(0.1))
        }
        XCTAssertEqual(state.withLock { $0.writes }, writes + 1, "A concurrent edit must not be replayed")
        XCTAssertEqual(members("field"), ["forge:spare", "forge:one", "forge:unknown"])
        capture(app, "One actionable Organize refusal")
        app.buttons["Review latest organization"].tap()
        waitFor { !app.buttons["Review latest organization"].exists }
        app.buttons["Organize Pack the bags"].tap()
        XCTAssertFalse(app.buttons["Move up"].exists, "Move actions belong to accessibility, not the visible menu")
        app.buttons["No category"].tap()
        waitFor { members("field") == ["forge:one", "forge:unknown"] }
        app.buttons["Done"].tap()
        let savedOrder = state.withLock { $0.order }
        let savedWrites = state.withLock { $0.writes }
        app.terminate()
        app.launch()
        XCTAssertTrue(plan.waitForExistence(timeout: 8))
        XCTAssertLessThan(later.frame.minY, field.frame.minY)
        XCTAssertLessThan(train.frame.minY, review.frame.minY)
        XCTAssertEqual(state.withLock { $0.order }, savedOrder)
        XCTAssertEqual(state.withLock { $0.writes }, savedWrites)
        capture(app, "Hub organization restored after relaunch")
        state.withLock {
            $0.longList = true
            $0.order += (0..<30).map { "forge:bulk-\($0)" }
            $0.orderRevision += 1
        }
        let scroll = app.scrollViews.element(boundBy: 1)
        scroll.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12))
            .press(forDuration: 0.05, thenDragTo: scroll.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85)))
        XCTAssertTrue(button("Trail stop 0").waitForExistence(timeout: 8))
        let edgeBefore = state.withLock { $0.order }
        train.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: 0.5))
            .press(forDuration: 0.6, thenDragTo: scroll.coordinate(withNormalizedOffset: CGVector(dx: 0.45, dy: 0.96)),
                   withVelocity: .slow, thenHoldForDuration: 2)
        waitFor { state.withLock { $0.order.firstIndex(of: "forge:third")! } > 10 }
        let edgeAfter = state.withLock { $0.order }
        XCTAssertEqual(edgeAfter.filter { !["forge:third", "forge:unknown"].contains($0) },
                       edgeBefore.filter { !["forge:third", "forge:unknown"].contains($0) })
        XCTAssertEqual(Set(edgeAfter), Set(edgeBefore), "Edge scrolling must not drop unloaded or hidden keys")
        XCTAssertFalse(app.textViews["session-composer"].exists)
        XCTAssertEqual(state.withLock { $0.errors }, [])
        capture(app, "Long-list drag edge scrolling with preserved unknown entries")
        for _ in 0..<4 where !app.buttons["Organize sessions"].firstMatch.isHittable { scroll.swipeDown(velocity: .fast) }
        XCTAssertTrue(app.buttons["Organize sessions"].firstMatch.isHittable)
        app.buttons["Organize sessions"].firstMatch.tap()
        XCTAssertTrue(app.navigationBars["Organize sessions"].waitForExistence(timeout: 5))
        let editorScroll = app.scrollViews.element(boundBy: app.scrollViews.count - 1)
        let editorPack = app.buttons["Organize Pack the bags"]
        let editorEdge = editorScroll.coordinate(withNormalizedOffset: CGVector(dx: 0.45, dy: 0.94))
        for _ in 0..<3 where !editorPack.isHittable ||
            editorPack.coordinate(withNormalizedOffset: CGVector(dx: -2, dy: 0.5)).screenPoint.y >= editorEdge.screenPoint.y - 44 {
            editorScroll.swipeUp()
        }
        XCTAssertTrue(editorPack.isHittable)
        XCTAssertLessThan(editorPack.coordinate(withNormalizedOffset: CGVector(dx: -2, dy: 0.5)).screenPoint.y,
                          editorEdge.screenPoint.y - 44, "Start within the content viewport, not the home indicator")
        let editorBefore = state.withLock { $0.order }
        // The sheet's accessibility frame includes its bottom safe area; stay inside the content viewport.
        editorPack.coordinate(withNormalizedOffset: CGVector(dx: -2, dy: 0.5))
            .press(forDuration: 0.6, thenDragTo: editorEdge,
                   withVelocity: .slow, thenHoldForDuration: 2)
        waitFor { state.withLock { $0.order.firstIndex(of: "forge:spare")! } > 10 }
        let editorAfter = state.withLock { $0.order }
        XCTAssertEqual(editorAfter.filter { !["forge:spare", "forge:hidden"].contains($0) },
                       editorBefore.filter { !["forge:spare", "forge:hidden"].contains($0) })
        XCTAssertEqual(Set(editorAfter), Set(editorBefore))
        XCTAssertEqual(state.withLock { $0.errors }, [])
        capture(app, "Organize edge scrolling preserves the complete lane")
    }

    func testSharedSessionOrganization() throws {
        continueAfterFailure = false
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: .any)
        let listener = try NWListener(using: parameters)
        let ready = expectation(description: "Organization fixture ready")
        let state = OSAllocatedUnfairLock(initialState: (revision: 1, collapsed: false, reversed: false,
                                                        offline: false, writes: 0))
        listener.stateUpdateHandler = { if case .ready = $0 { ready.fulfill() } }
        listener.newConnectionHandler = { connection in
            connection.start(queue: .global())
            connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) { data, _, _, _ in
                let tokens = String(decoding: data ?? Data(), as: UTF8.self).split(whereSeparator: \.isWhitespace)
                guard tokens.count > 1 else { connection.cancel(); return }
                let method = tokens[0], path = tokens[1].split(separator: "?")[0]
                if method != "GET" { state.withLock { $0.writes += 1 } }
                if method == "PATCH", path == "/api/session-categories/field", !state.withLock({ $0.offline }) {
                    state.withLock { $0.revision += 1; $0.collapsed.toggle() }
                }
                if method == "POST", path == "/api/session-categories/move", !state.withLock({ $0.offline }) {
                    state.withLock { $0.revision += 1; $0.reversed.toggle() }
                }
                let saved = state.withLock { $0 }
                let members = saved.reversed ? #""forge:one","forge:two""# : #""forge:two","forge:one""#
                let groups = #"{"sessionCategories":{"revision":\#(saved.revision),"collapsedShows":"none","categories":[{"id":"field","name":"Fieldwork","collapsed":\#(saved.collapsed),"sessions":[\#(members)]}]}}"#
                let row = #""cwd":"/synthetic/trails","computerId":"forge","computerName":"Forge","status":"idle","provider":"copilot","executionMode":"sdk","updatedAt":"2026-12-21T18:00:00Z","messages":[]"#
                let body: String
                var status = 200
                switch path {
                case "/api/computers":
                    body = #"{"computers":[{"id":"forge","name":"Forge","online":true,"isLocal":true,"lifecycleGeneration":"g","providers":[]}]}"#
                case "/api/sessions":
                    body = #"{"sessions":[{"id":"one","title":"Plan the route",\#(row)},{"id":"two","title":"Review trail maps",\#(row)}],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#
                case "/api/session-order":
                    body = #"{"supportsGuardedReorder":true,"sessionOrder":{"revision":1,"order":{"forge":["forge:one","forge:two"]}}}"#
                case "/api/session-categories", "/api/session-categories/field", "/api/session-categories/move":
                    body = groups
                case "/api/computers/forge/sessions/one":
                    body = #"{"session":{"id":"one","title":"Plan the route",\#(row)}}"#
                default: status = 404; body = "{}"
                }
                let payload = saved.offline ? "{}" : body
                if saved.offline { status = 503 }
                let response = "HTTP/1.1 \(status) Fixture\r\nContent-Type: application/json\r\nContent-Length: \(payload.utf8.count)\r\nConnection: close\r\n\r\n\(payload)"
                connection.send(content: Data(response.utf8), completion: .contentProcessed { _ in connection.cancel() })
            }
        }
        listener.start(queue: .global())
        addTeardownBlock { listener.cancel() }
        wait(for: [ready], timeout: 5)
        let app = XCUIApplication()
        app.launchEnvironment["AGENTIC_FIXTURE_PORT"] = String(try XCTUnwrap(listener.port).rawValue)
        app.launch()
        let category = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Fieldwork'")).firstMatch
        let plan = app.buttons.matching(NSPredicate(format: "label CONTAINS 'Plan the route'")).firstMatch
        let review = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Review trail maps'")).firstMatch
        XCTAssertTrue(category.waitForExistence(timeout: 8))
        XCTAssertTrue(plan.exists && review.exists)
        XCTAssertLessThan(review.frame.minY, plan.frame.minY)
        capture(app, "Shared categories and custom order")
        category.tap()
        XCTAssertTrue(plan.waitForNonExistence(timeout: 5))
        capture(app, "Collapsed category counts")
        let search = app.textFields["Search sessions by title, computer, folder or provider"]
        search.tap()
        search.typeText("route")
        XCTAssertTrue(plan.waitForExistence(timeout: 5))
        XCTAssertFalse(review.exists)
        app.buttons["Finish search"].tap()
        app.buttons["Clear search"].tap()
        app.buttons["Organize sessions"].firstMatch.tap()
        XCTAssertTrue(app.navigationBars["Organize sessions"].waitForExistence(timeout: 5))
        let moving = app.buttons["Organize Review trail maps"]
        let destination = app.buttons["Organize Plan the route"]
        XCTAssertTrue(moving.waitForExistence(timeout: 5))
        moving.coordinate(withNormalizedOffset: CGVector(dx: -2, dy: 0.5))
            .press(forDuration: 0.6, thenDragTo: destination.coordinate(withNormalizedOffset: CGVector(dx: -2, dy: 0.6)))
        XCTAssertTrue(app.buttons["Organize Plan the route"].waitForExistence(timeout: 5))
        XCTAssertLessThan(app.buttons["Organize Plan the route"].frame.minY, app.buttons["Organize Review trail maps"].frame.minY)
        capture(app, "Reordered sessions in native editor")
        app.buttons["Done"].tap()
        XCTAssertTrue(category.waitForExistence(timeout: 5))
        category.tap()
        XCTAssertTrue(plan.waitForExistence(timeout: 5))
        XCTAssertLessThan(plan.frame.minY, review.frame.minY)
        capture(app, "Saved organization reflected in Sessions")
        plan.tap()
        let draft = app.textViews["session-composer"]
        XCTAssertTrue(draft.waitForExistence(timeout: 5))
        draft.tap()
        draft.typeText("Offline route draft")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        XCTAssertTrue(category.waitForExistence(timeout: 5))
        category.tap()
        XCTAssertTrue(plan.waitForNonExistence(timeout: 5))
        let writes = state.withLock { $0.offline = true; return $0.writes }
        let sessions = app.scrollViews.element(boundBy: 1)
        func refreshSessions() {
            sessions.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.12))
                .press(forDuration: 0.05, thenDragTo: sessions.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85)))
        }
        refreshSessions()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'HTTP 503'")).firstMatch.waitForExistence(timeout: 20))
        capture(app, "Offline counts-only category before reveal")
        XCTAssertTrue(category.isEnabled, "Cached categories must remain revealable offline")
        search.tap()
        search.typeText("route")
        XCTAssertTrue(plan.waitForExistence(timeout: 5))
        XCTAssertFalse(category.isEnabled, "Search expands matches without changing offline disclosure")
        app.buttons["Clear search"].tap()
        app.buttons["Finish search"].tap()
        category.tap()
        XCTAssertTrue(plan.waitForExistence(timeout: 5))
        XCTAssertTrue(app.staticTexts["Shown temporarily on this iPhone"].exists)
        capture(app, "Offline category revealed without saving")
        plan.tap()
        XCTAssertTrue(app.staticTexts["Offline route draft"].waitForExistence(timeout: 5))
        XCTAssertFalse(draft.exists, "Unavailable conversation must expose its draft read-only")
        XCTAssertEqual(state.withLock { $0.writes }, writes)
        capture(app, "Offline draft remains readable without sending")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        state.withLock { $0.offline = false }
        refreshSessions()
        XCTAssertTrue(plan.waitForNonExistence(timeout: 20), "Reconnect must restore the hub's collapsed preference")
        XCTAssertTrue(state.withLock { $0.collapsed })
        XCTAssertEqual(state.withLock { $0.writes }, writes, "Offline reveal must never save or replay")
    }

    private func conversation(question: Bool = false, alerts: Bool = false, large: Bool = false) throws -> XCUIApplication {
        continueAfterFailure = false
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: .any)
        let listener = try NWListener(using: parameters)
        let ready = expectation(description: "Synthetic loopback hub")
        let newRequest = OSAllocatedUnfairLock(initialState: false)
        listener.stateUpdateHandler = { if case .ready = $0 { ready.fulfill() } }
        listener.newConnectionHandler = { connection in
            connection.start(queue: .global())
            connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) { data, _, _, _ in
                let request = String(decoding: data ?? Data(), as: UTF8.self).split(whereSeparator: \.isWhitespace)
                guard let path = request.dropFirst().first?.split(separator: "?").first else {
                    connection.cancel()
                    return
                }
                let row = #""cwd":"/workspace","computerId":"forge","computerName":"Forge","provider":"copilot","executionMode":"sdk","updatedAt":"2026-12-17T18:31:00Z""#
                let state = question ? #""status":"waiting","messagesStart":1,"pendingUserInput":{"requestId":"q","question":"Which route?","choices":["North","South"]}"# : #""status":"idle""#
                let session = #""id":"one","title":"Trail notes",\#(row),\#(state)"#
                var status = 200
                let body: String
                switch path {
                case "/api/computers":
                    body = #"{"supportsPairedSessionWrites":true,"computers":[{"id":"forge","name":"Forge","isLocal":false,"online":true,"version":"1.15.1","lifecycleGeneration":"g","providers":[{"id":"copilot","available":true}]}]}"#
                case "/api/sessions":
                    let extra = newRequest.withLock({ $0 }) ? #",{"id":"two","title":"Map review",\#(row),"status":"waiting","messages":[]}"# : ""
                    body = #"{"sessions":[{\#(session),"messages":[]}\#(extra)],"answeredComputerIds":["forge"],"pairingGenerations":{"forge":"g"}}"#
                case "/api/session-order": body = #"{"sessionOrder":{"revision":1,"order":{}}}"#
                case "/api/computers/forge/sessions/one":
                    let history = question ? (0..<20).map {
                        #"{"id":"\#($0)","role":"assistant","content":"Trail \#($0)","createdAt":"2026-12-17T18:31:00Z"}"#
                    }.joined(separator: ",") : ""
                    body = #"{"session":{\#(session),"messages":[\#(history)]}}"#
                case "/api/computers/forge/sessions/one/messages":
                    status = request.first == "POST" ? 502 : 503
                    body = "{}"
                case "/api/computers/forge/sessions/one/user-input/q": status = 422; body = "{}"
                default: status = 404; body = "{}"
                }
                let response = "HTTP/1.1 \(status) Fixture\r\nContent-Type: application/json\r\nContent-Length: \(body.utf8.count)\r\nConnection: close\r\n\r\n\(body)"
                connection.send(content: Data(response.utf8), completion: .contentProcessed { _ in connection.cancel() })
            }
        }
        listener.start(queue: .global())
        addTeardownBlock { listener.cancel() }
        wait(for: [ready], timeout: 5)
        let app = XCUIApplication()
        app.launchEnvironment["AGENTIC_FIXTURE_PORT"] = String(try XCTUnwrap(listener.port).rawValue)
        if large { app.launchArguments += ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL"] }
        app.launch()
        let row = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Trail notes'")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 8))
        if alerts {
            app.buttons["Settings"].tap()
            let toggle = app.switches["Show new requests in the app"].firstMatch
            for _ in 0..<8 where !toggle.isHittable { app.swipeUp() }
            XCTAssertTrue(toggle.isHittable)
            toggle.tap()
            app.buttons["Sessions"].tap()
        }
        row.tap()
        XCTAssertTrue(app.textViews["session-composer"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["New requests in Sessions"].exists)
        if !question { newRequest.withLock { $0 = true } }
        return app
    }

    func testUnconfirmedDraftAllowsCopyButNotEditing() throws {
        let app = try conversation()
        app.buttons["Summarize this project"].tap()
        app.buttons["Send"].tap()
        XCTAssertTrue(app.buttons["Resolve delivery…"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["Send"].isEnabled)
        XCTAssertFalse(app.buttons["Dictate into draft"].exists)
        let draft = app.descendants(matching: .any)["session-composer"].firstMatch
        XCTAssertTrue(draft.isHittable)
        draft.coordinate(withNormalizedOffset: CGVector(dx: 0.15, dy: 0.5)).doubleTap()
        let menu = app.descendants(matching: .any)
        XCTAssertTrue(menu["Copy"].firstMatch.waitForExistence(timeout: 4))
        XCTAssertFalse(menu["Cut"].firstMatch.exists || menu["Paste"].firstMatch.exists)
        XCTAssertFalse(app.keyboards.firstMatch.exists)
        capture(app, "Unconfirmed draft selection")
        app.staticTexts["Your draft is ready to review."].tap()
        app.buttons["Resolve delivery…"].tap()
        app.buttons["Not received · Keep draft"].tap()
        XCTAssertEqual(app.textViews["session-composer"].value as? String, "Summarize this project")
        XCTAssertTrue(app.buttons["Send"].isEnabled && app.buttons["Dictate into draft"].exists)
    }

    func testRejectedAnswerStaysBesideSend() throws {
        let app = try conversation(question: true)
        app.buttons["North"].tap()
        let send = app.buttons["Send answer"]
        send.tap()
        let problem = app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'HTTP 422'")).firstMatch
        XCTAssertTrue(problem.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertTrue(send.isEnabled && send.isHittable)
        XCTAssertLessThan(abs(problem.frame.midY - send.frame.midY), 100)
        capture(app, "Rejected reply")

        let earlier = app.buttons["Load earlier messages"]
        for _ in 0..<6 where !earlier.isHittable { app.scrollViews.firstMatch.swipeDown() }
        earlier.tap()
        let historyIssue = app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'HTTP 503'")).firstMatch
        XCTAssertTrue(historyIssue.wait(for: \.isHittable, toEqual: true, timeout: 5))
        XCTAssertTrue(earlier.isHittable)
    }

    func testRequestBannerRespectsDisabledAlerts() throws {
        let app = try conversation()
        app.scrollViews.firstMatch.swipeDown()
        let badge = app.buttons.matching(NSPredicate(format: "label == 'Sessions' AND value == '1 need you'")).firstMatch
        XCTAssertTrue(badge.waitForExistence(timeout: 18))
        XCTAssertFalse(app.buttons["New requests in Sessions"].exists)
    }

    func testRequestBannerInConversation() throws { try checkRequestBanner(large: false) }
    func testRequestBannerInAccessibleConversation() throws { try checkRequestBanner(large: true) }

    private func checkRequestBanner(large: Bool) throws {
        let app = try conversation(alerts: true, large: large)
        let banner = app.buttons["New requests in Sessions"]
        app.scrollViews.firstMatch.swipeDown()
        XCTAssertTrue(banner.wait(for: \.isHittable, toEqual: true, timeout: 18))
        XCTAssertTrue(app.buttons["Dismiss"].isHittable)
        XCTAssertTrue(app.textViews["session-composer"].isHittable)
        capture(app, "New request in conversation")
        banner.tap()
        XCTAssertTrue(app.textViews["session-composer"].waitForNonExistence(timeout: 5))
        XCTAssertFalse(banner.exists)
        XCTAssertEqual(app.buttons["Needs you"].value as? String, "1")
    }
    #endif

    func testChatTableWraps() throws { try checkTable(inKnowledge: false) }
    func testKnowledgeTableWraps() throws { try checkTable(inKnowledge: true) }

    private func checkTable(inKnowledge: Bool) throws {
        let app = try demo("Sessions")
        let session = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Preview the trail app'")).firstMatch
        XCTAssertTrue(session.waitForExistence(timeout: 5))
        session.tap()
        XCTAssertTrue(app.textViews["session-composer"].waitForExistence(timeout: 5))
        let place = inKnowledge ? "Knowledge" : "Chat"
        if inKnowledge {
            app.buttons["Knowledge"].firstMatch.tap()
            app.buttons["examples"].firstMatch.tap()
            app.buttons["flow.md"].firstMatch.tap()
            XCTAssertTrue(app.buttons["Insert path"].firstMatch.waitForExistence(timeout: 5))
            for title in ["Insert path", "Ask about file"] {
                let action = app.buttons[title].firstMatch
                XCTAssertTrue(action.isHittable)
                XCTAssertGreaterThanOrEqual(action.frame.height, 44)
                XCTAssertLessThan(action.frame.height, app.frame.height / 5)
            }
        }
        let table = app.scrollViews["Markdown table"].firstMatch
        let top = inKnowledge ? app.navigationBars.firstMatch.frame.maxY + 24
                              : app.staticTexts["Offline demo"].firstMatch.frame.maxY + 32
        let bottom = (inKnowledge ? app.buttons["Insert path"].firstMatch.frame.minY
                      : app.scrollViews.firstMatch.frame.maxY) - 24
        let screen = app.coordinate(withNormalizedOffset: .zero)
        func point(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate {
            screen.withOffset(CGVector(dx: x, dy: y))
        }
        func move(_ distance: CGFloat) {
            let start = distance > 0 ? top + (bottom - top) * 0.7 : top
            let end = max(top, min(bottom, start - distance))
            point(12, start).press(forDuration: 0.06, thenDragTo: point(12, end),
                                   withVelocity: .slow, thenHoldForDuration: 0.2)
        }
        for _ in 0..<6 {
            if !table.exists { move(bottom - top); continue }
            let y = table.frame.minY
            if y >= top - 20 && y <= bottom - 90 { break }
            move(y - top - 20)
        }
        XCTAssertTrue(table.exists)
        let trail = table.staticTexts["Summit | Ridge"]
        let time = table.staticTexts["45 min"]
        let note = table.staticTexts["North visitor centre. Follow the blue signs past the ticket office and meet under the oak tree."]
        let next = table.staticTexts["Stone bridge parking area"]
        let header = table.staticTexts["Meeting point"]
        let width = table.frame.width
        // Selectable text includes grab-handle space in its AX frame. Measure that outset
        // against the first column's 12-point table inset before panning.
        let outset = max(0, table.frame.minX + 12 - trail.frame.minX)
        func bounds(_ cell: XCUIElement) -> CGRect { cell.frame.insetBy(dx: outset, dy: outset) }
        print("\(place): table \(table.frame), viewport \(top)...\(bottom), trail \(bounds(trail)), time \(bounds(time)), note \(bounds(note)), next \(bounds(next))")
        capture(app, "\(place) table start")
        let startX = trail.frame.minX
        let trailEnd = max(bounds(trail).maxX, bounds(table.staticTexts["Lake loop"]).maxX)
        XCTAssertLessThan(bounds(time).minX - trailEnd, 40)
        XCTAssertEqual(time.frame.maxX, table.staticTexts["Time"].frame.maxX, accuracy: 1)
        XCTAssertEqual(table.staticTexts["Gravel"].frame.midX, table.staticTexts["Surface"].frame.midX, accuracy: 1)
        for _ in 0..<4 {
            if bounds(note).maxX <= table.frame.maxX { break }
            let y = max(top, table.frame.minY) + 40
            point(table.frame.maxX - 16, y).press(forDuration: 0.06, thenDragTo: point(table.frame.minX + 16, y),
                                                 withVelocity: .fast, thenHoldForDuration: 0)
        }
        print("\(place): panned table \(table.frame), header \(bounds(header)), note \(bounds(note)), next \(bounds(next))")
        capture(app, "\(place) table panned")
        XCTAssertLessThan(trail.frame.minX, startX - 20)
        XCTAssertLessThan(bounds(time).width, width * 0.6)
        XCTAssertGreaterThan(bounds(note).height, bounds(time).height * 1.5)
        XCTAssertLessThanOrEqual(bounds(note).width, width - 16)
        XCTAssertGreaterThanOrEqual(bounds(note).minX, table.frame.minX)
        XCTAssertLessThanOrEqual(bounds(note).maxX, table.frame.maxX)
        XCTAssertEqual(note.frame.minX, header.frame.minX, accuracy: 1)
        XCTAssertGreaterThan(bounds(next).minY, bounds(note).maxY)
        let latest = app.buttons["Latest"].firstMatch
        if !inKnowledge && latest.exists {
            let reader = app.scrollViews.firstMatch
            let editor = app.textViews["session-composer"]
            let size = UIApplication.shared.preferredContentSizeCategory
            print("Paused reader \(reader.frame), Latest \(latest.frame), editor \(editor.frame), size \(size.rawValue)")
            if size.isAccessibilityCategory {
                XCTAssertGreaterThanOrEqual(latest.frame.minY, reader.frame.maxY)
            }
            XCTAssertLessThanOrEqual(latest.frame.maxY, editor.frame.minY)
            XCTAssertTrue(editor.isHittable && latest.isHittable)
        }
        var visibleEnd: CGFloat { !inKnowledge && latest.exists ? min(bottom, latest.frame.minY - 8) : bottom }
        for _ in 0..<6 {
            if bounds(next).maxY <= visibleEnd { break }
            move(bounds(next).maxY - visibleEnd + 30)
        }
        print("\(place): last line at \(bounds(note).maxY), next row at \(bounds(next).minY)")
        capture(app, "\(place) table last line")
        XCTAssertGreaterThan(bounds(note).maxY, top + bounds(time).height)
        XCTAssertLessThanOrEqual(bounds(note).maxY, visibleEnd)
        XCTAssertLessThanOrEqual(bounds(next).maxY, visibleEnd)
        XCTAssertGreaterThanOrEqual(bounds(note).minX, table.frame.minX)
        XCTAssertLessThanOrEqual(bounds(note).maxX, table.frame.maxX)
        if !inKnowledge && latest.exists {
            latest.tap()
            XCTAssertTrue(latest.waitForNonExistence(timeout: 5))
            XCTAssertTrue(app.textViews["session-composer"].isHittable)
            capture(app, "Chat resumed")
        }
    }

    func testMermaidControls() throws { try checkPreview(html: false) }
    func testHTMLControls() throws { try checkPreview(html: true) }

    private func checkPreview(html: Bool) throws {
        let app = try demo("Sessions")
        let session = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Preview the trail app'")).firstMatch
        XCTAssertTrue(session.waitForExistence(timeout: 5))
        session.tap()
        let draft = app.textViews["session-composer"]
        draft.tap()
        draft.typeText("Unsent preview draft")
        _ = keyboardTop(in: app)
        XCTAssertEqual(draft.value as? String, "Unsent preview draft")
        app.buttons["Knowledge"].firstMatch.tap()
        app.buttons["examples"].firstMatch.tap()
        app.buttons[html ? "app.html" : "flow.md"].firstMatch.tap()
        let name = html ? "HTML" : "Mermaid"
        let expand = app.buttons[html ? "expand-html" : "expand-mermaid"].firstMatch
        let source = app.buttons[html ? "Show source" : "Source"].firstMatch
        XCTAssertTrue(expand.waitForExistence(timeout: 15))
        let title = app.staticTexts[html ? "Static HTML" : "Mermaid"].firstMatch
        print("\(name) title \(title.frame), Source \(source.frame), Expand \(expand.frame)")
        // Selectable headings include a 16-point selection margin above and below.
        XCTAssertLessThanOrEqual(title.frame.height.rounded(), (expand.frame.height + 32).rounded())
        XCTAssertEqual(expand.label, "Expand " + name)
        // Standalone HTML uses the system navigation bar's Show source item.
        XCTAssertTrue(source.isHittable)
        for action in html ? [expand] : [source, expand] {
            XCTAssertGreaterThanOrEqual(action.frame.width, 44)
            XCTAssertGreaterThanOrEqual(action.frame.height, 44)
            XCTAssertLessThan(action.frame.height, 80)
            XCTAssertTrue(action.isHittable)
        }
        XCTAssertTrue(app.webViews.firstMatch.waitForExistence(timeout: 5))
        capture(app, name + " controls")
        source.tap()
        let preview = app.buttons[html ? "Show preview" : "Preview"].firstMatch
        XCTAssertTrue(preview.waitForExistence(timeout: 5))
        XCTAssertTrue(preview.isHittable)
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", html ? "doctype html" : "flowchart TD"))
            .firstMatch.waitForExistence(timeout: 5))
        capture(app, name + " source")
        if !html {
            let copy = app.buttons["Copy code"].firstMatch
            print("Source copy \(copy.frame)")
            XCTAssertLessThan(copy.frame.height, 80)
            XCTAssertGreaterThanOrEqual(copy.frame.width, 44)
            XCTAssertTrue(copy.isHittable)
        }
        preview.tap()
        XCTAssertTrue(expand.waitForExistence(timeout: 15))
        expand.tap()
        let zoom = app.buttons["Zoom in"]
        XCTAssertTrue(zoom.waitForExistence(timeout: 10))
        XCTAssertTrue(zoom.isHittable)
        zoom.tap()
        let reset = app.buttons["125%"]
        XCTAssertTrue(reset.waitForExistence(timeout: 5))
        capture(app, name + " zoom")
        print("\(name) zoom \(zoom.frame), reset \(reset.frame)")
        XCTAssertLessThan(reset.frame.height, 100)
        XCTAssertGreaterThanOrEqual(zoom.frame.width, 44)
        XCTAssertGreaterThanOrEqual(zoom.frame.height, 44)
        XCTAssertTrue(reset.isHittable)
        reset.tap()
        XCTAssertTrue(app.buttons["100%"].waitForExistence(timeout: 5))
        app.buttons["Done"].firstMatch.tap()
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["Done"].firstMatch.tap()
        XCTAssertTrue(draft.waitForExistence(timeout: 5))
        XCTAssertEqual(draft.value as? String, "Unsent preview draft")
        capture(app, name + " draft")
    }

    func testOfflineDrawingsAndHTML() throws {
        let app = try demo("Sessions")
        let row = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Preview the trail app'")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 5))
        row.tap()
        let draft = app.textViews["session-composer"].firstMatch
        XCTAssertTrue(draft.waitForExistence(timeout: 5))
        draft.tap()
        draft.typeText("Unsent preview draft")
        XCTAssertEqual(draft.value as? String, "Unsent preview draft")
        app.buttons["Knowledge"].firstMatch.tap()
        app.buttons["examples"].firstMatch.tap()
        app.buttons["flow.md"].firstMatch.tap()
        let expand = app.buttons.matching(identifier: "expand-mermaid")
        XCTAssertTrue(expand.firstMatch.waitForExistence(timeout: 15))
        XCTAssertTrue(app.staticTexts["Save an offline route"].firstMatch.waitForExistence(timeout: 5))
        XCTAssertGreaterThan(app.webViews.firstMatch.frame.height, 400, "tall diagram should not shrink to a short card")
        capture(app, "Flowchart")
        expand.element(boundBy: expand.count - 1).tap()
        XCTAssertTrue(app.buttons["Zoom in"].waitForExistence(timeout: 10))
        app.buttons["Zoom in"].tap()
        capture(app, "Expanded")
        app.buttons["Done"].firstMatch.tap()
        let table = app.scrollViews["Markdown table"].firstMatch
        XCTAssertTrue(table.waitForExistence(timeout: 4))
        if !table.isHittable || table.frame.maxY > app.frame.maxY - 120 {
            let bottom = app.coordinate(withNormalizedOffset: CGVector(dx: 0.06, dy: 0.78))
            bottom.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.06, dy: 0.38)))
        }
        table.swipeLeft()
        capture(app, "Wide table")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["sequence.md"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Route sync"].waitForExistence(timeout: 5))
        XCTAssertTrue(expand.firstMatch.waitForExistence(timeout: 15))
        capture(app, "Sequence")
        app.webViews.firstMatch.swipeLeft()
        capture(app, "Sequence panned")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["app.html"].firstMatch.tap()
        XCTAssertTrue(app.buttons["expand-html"].waitForExistence(timeout: 15))
        capture(app, "App preview")
        app.buttons["Show source"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'doctype html'")).firstMatch.waitForExistence(timeout: 5))
        capture(app, "Source")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["broken.md"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Diagram unavailable · Source"].waitForExistence(timeout: 15))
        capture(app, "Diagram fallback")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["streaming.md"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'A --> B'")).firstMatch.waitForExistence(timeout: 5))
        XCTAssertFalse(app.buttons["expand-mermaid"].exists)
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["Done"].firstMatch.tap()
        XCTAssertTrue(draft.waitForExistence(timeout: 5))
        XCTAssertEqual(draft.value as? String, "Unsent preview draft")
        capture(app, "Preserved draft")
    }

    func testRapidOracleStream() throws { try exerciseStream("Oracle") }
    func testRapidConversationStream() throws { try exerciseStream("Sessions") }

    func testSyntheticDictationInline() throws {
        #if targetEnvironment(simulator)
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchEnvironment["AGENTIC_OFFLINE_SCREEN"] = "Sessions"
        app.launchEnvironment["AGENTIC_SAMPLE_VOICE"] = "1"
        app.launch()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Plan the field guide'")).firstMatch.tap()
        let editor = app.textViews["session-composer"]
        func shows(_ value: String) -> Bool {
            app.textViews.matching(NSPredicate(format: "identifier == 'session-composer' AND value == %@", value))
                .firstMatch.waitForExistence(timeout: 5)
        }
        editor.tap()
        editor.typeText("Review")
        app.buttons["Dictate into draft"].tap()
        guard app.staticTexts["Synthetic speech · No microphone"].waitForExistence(timeout: 5) else {
            XCTFail("Synthetic source required; do not request microphone access.")
            return
        }
        app.buttons["Start recording"].tap()
        XCTAssertTrue(shows("Review the route tomorrow"))
        XCTAssertFalse(editor.isEnabled)
        XCTAssertFalse(app.buttons["Send"].isEnabled)
        capture(app, "Synthetic dictation")
        app.buttons["Cancel"].tap()
        XCTAssertEqual(editor.value as? String, "Review")
        app.buttons["Dictate into draft"].tap()
        app.buttons["Start recording"].tap()
        XCTAssertTrue(shows("Review the route tomorrow"))
        XCUIDevice.shared.press(.home)
        XCTAssertTrue(app.wait(for: .runningBackground, timeout: 6))
        app.activate()
        XCTAssertTrue(shows("Review the route"))
        XCTAssertFalse(app.buttons["Send"].isEnabled)
        capture(app, "Interrupted dictation")
        app.buttons["Dismiss"].tap()
        XCTAssertTrue(editor.isEnabled && app.buttons["Send"].isEnabled)
        #endif
    }

    private func exerciseStream(_ page: String) throws {
        let app = try demo(page, stream: true)
        if page == "Sessions" {
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Plan the field guide'")).firstMatch.tap()
        }
        let live = app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'Live trail update'")).firstMatch
        XCTAssertTrue(live.waitForExistence(timeout: 6))
        XCTAssertFalse(app.buttons["expand-mermaid"].exists)
        capture(app, page + " stream")
        app.scrollViews.firstMatch.swipeDown()
        let latest = app.buttons["Latest"].firstMatch
        XCTAssertTrue(latest.waitForExistence(timeout: 5))
        capture(app, page + " paused")
        XCTAssertTrue(app.staticTexts["stream-text"].firstMatch.waitForNonExistence(timeout: 15))
        XCTAssertTrue(latest.exists, "Completing a stream interrupted history reading")
        latest.tap()
        XCTAssertTrue(app.staticTexts["Trail summary"].waitForExistence(timeout: 6))
        XCTAssertTrue(app.buttons["expand-mermaid"].waitForExistence(timeout: 15))
        capture(app, page + " complete")
    }

    func testAppearanceAndDraftContinuity() throws {
        let app = try demo("Settings")
        let graphite = app.buttons["Graphite"].firstMatch
        XCTAssertTrue(graphite.waitForExistence(timeout: 4))
        graphite.tap()
        app.buttons["Ocean"].tap()
        capture(app, "Appearance")
        app.buttons["Sessions"].tap()
        XCTAssertTrue(app.buttons["All"].waitForExistence(timeout: 4))
        capture(app, "Graphite sessions")
        app.buttons["Settings"].tap()
        app.buttons["Agentic"].tap()
        app.buttons["System"].tap()
    }
}
