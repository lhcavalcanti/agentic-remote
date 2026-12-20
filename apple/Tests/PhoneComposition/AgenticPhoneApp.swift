#if targetEnvironment(simulator)
import Combine
import PhoneUI
import SwiftUI
import UIKit

// Test-only entry point: XCUITest can type committed text but cannot create a marked range.
@main struct CompositionHost: App {
    @State private var focused: UITextView?
    @State private var marked = false

    var body: some Scene {
        WindowGroup {
            PhoneRoot()
                .overlay(alignment: .top) {
                    if marked {
                        Text("Composition active").font(.caption2).allowsHitTesting(false)
                    } else {
                        Button("Mark selection") {
                            guard ProcessInfo.processInfo.environment["AGENTIC_OFFLINE_SCREEN"] != nil,
                                  let editor = focused, editor.isFirstResponder, editor.text == "From OLD here" else { return }
                            editor.selectedRange = NSRange(location: 5, length: 3)
                            editor.setMarkedText("東京", selectedRange: NSRange(location: 2, length: 0))
                            if let range = editor.markedTextRange { marked = editor.text(in: range) == "東京" }
                        }
                    }
                }
                .onReceive(NotificationCenter.default.publisher(for: UITextView.textDidBeginEditingNotification)) { note in
                    focused = note.object as? UITextView
                }
                .onReceive(NotificationCenter.default.publisher(for: UITextView.textDidEndEditingNotification)) { _ in
                    focused = nil
                    marked = false
                }
        }
    }
}
#endif
