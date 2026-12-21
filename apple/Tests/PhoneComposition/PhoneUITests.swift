import XCTest

@MainActor final class CompositionTests: XCTestCase {
    func testMarkedSession() { exercise(oracle: false) }
    func testMarkedOracle() { exercise(oracle: true) }

    private func begin(oracle: Bool) -> XCUIApplication {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchEnvironment["AGENTIC_OFFLINE_SCREEN"] = oracle ? "Oracle" : "Sessions"
        app.launchEnvironment["AGENTIC_SAMPLE_VOICE"] = "1"
        app.launch()
        XCTAssertTrue(app.staticTexts["Offline demo"].firstMatch.waitForExistence(timeout: 8))
        if !oracle {
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Plan the field guide'")).firstMatch.tap()
        }
        let field = app.textViews[oracle ? "oracle-composer" : "session-composer"]
        let keyboard = app.keyboards.firstMatch
        field.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        field.typeText("From OLD here")
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        XCTAssertEqual(field.value as? String, "From OLD here")
        app.buttons["Mark selection"].tap()
        XCTAssertTrue(app.staticTexts["Composition active"].waitForExistence(timeout: 4))
        XCTAssertEqual(field.value as? String, "From 東京 here")
        return app
    }

    func testMarkedDictation() {
        let app = begin(oracle: false)
        let field = app.textViews["session-composer"]
        app.buttons["Dictate into draft"].tap()
        guard app.staticTexts["Synthetic speech · No microphone"].waitForExistence(timeout: 5) else {
            XCTFail("Requires synthetic dictation")
            return
        }
        app.buttons["Start recording"].tap()
        XCTAssertTrue(app.buttons["Stop and add to draft"].waitForExistence(timeout: 5))
        XCTAssertEqual(field.value as? String, "From 東京 the route tomorrow here")
        app.buttons["Stop and add to draft"].tap()
        XCTAssertTrue(field.wait(for: \.isEnabled, toEqual: true, timeout: 5))
        XCTAssertEqual(field.value as? String, "From 東京 the route here")
        XCTAssertFalse(app.staticTexts["From 東京 the route here"].exists)
    }

    func testMarkedReference() {
        let app = begin(oracle: false)
        app.buttons["Knowledge"].firstMatch.tap()
        app.buttons["handbook"].firstMatch.tap()
        app.buttons["departure.md"].firstMatch.tap()
        app.buttons["Insert path"].tap()
        XCTAssertTrue(app.staticTexts["Path added to draft"].waitForExistence(timeout: 5))
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.buttons["Done"].firstMatch.tap()
        let field = app.textViews["session-composer"]
        XCTAssertTrue(field.waitForExistence(timeout: 5))
        let draft = field.value as? String ?? ""
        XCTAssertTrue(draft.hasPrefix("From 東京 here\n\nFile: `") && draft.hasSuffix("/handbook/departure.md`"), draft)
    }

    private func exercise(oracle: Bool) {
        let app = begin(oracle: oracle)
        let field = app.textViews[oracle ? "oracle-composer" : "session-composer"]
        let submit = app.buttons[oracle ? "Ask" : "Send"]
        let keyboard = app.keyboards.firstMatch
        XCTAssertTrue(submit.isHittable && submit.isEnabled)
        submit.tap()
        let sent = app.staticTexts.matching(NSPredicate(format: "label == 'From 東京 here'"))
        XCTAssertTrue(sent.firstMatch.waitForExistence(timeout: 5))
        XCTAssertTrue(keyboard.waitForNonExistence(timeout: 5))
        XCTAssertFalse(submit.isEnabled)
        let cleared = field.value as? String
        field.tap()
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        let refocused = field.value as? String
        field.typeText("Next")
        XCTAssertEqual(field.value as? String, "Next")
        XCTAssertTrue(keyboard.waitForExistence(timeout: 6))
        XCTAssertEqual(field.value as? String, "Next")
        XCTAssertEqual(cleared ?? "", "")
        XCTAssertEqual(refocused ?? "", "")
        XCTAssertTrue(submit.isEnabled)
        XCTAssertEqual(sent.count, 1)
        XCTAssertFalse(app.staticTexts["Next"].exists)
        if oracle {
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Today,'")).firstMatch.tap()
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Choose a map tile source'")).firstMatch.tap()
        } else {
            app.navigationBars.buttons["Back"].tap()
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Preview the trail app'")).firstMatch.tap()
        }
        let other = app.textViews["session-composer"]
        XCTAssertTrue(other.waitForExistence(timeout: 5))
        XCTAssertEqual(other.value as? String ?? "", "")
        XCTAssertFalse(app.buttons["Send"].isEnabled)
    }
}
