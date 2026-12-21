import AgenticKit
import AppKit
import SwiftUI
@testable import PhoneUI

extension PhoneChecks {
    @MainActor static func filePreview(_ phone: PhoneModel, target: Target, mode: String) async throws {
        let reader = try ReaderWindow(phone, target: target)
        defer { reader.close() }
        if mode.hasPrefix("workspace") {
            try await reader.selectWorkspace()
        }
        if mode == "workspaceRefresh" {
            try await reader.open("refresh.md")
            try await reader.wait("initial Workspace preview") { reader.has("Initial preview") }
            try await reader.wait("enabled file actions before refresh") { reader.actionsEnabled }
            try await reader.wait("Workspace preview refresh action") { reader.refresh.action != nil }
            let refresh = reader.refresh.action!
            let draft = "Keep this draft"
            phone.space.edit(draft, for: target)

            await refresh()
            try await reader.wait("failed Workspace preview refresh") { reader.showsReadFailure }
            var failures = reader.actionNames.filter { reader.control($0)?.isAccessibilityEnabled() != false }
                .map { "\($0) was not disabled after a failed refresh" }
            for name in reader.actionNames {
                _ = reader.control(name)?.accessibilityPerformPress()
            }
            try await Task.sleep(for: .milliseconds(150))
            if phone.space.draft(target) != draft { failures.append("a stale file action changed the draft") }
            if !reader.showsReadFailure { failures.append("a stale file action cleared the refresh error") }

            await refresh()
            try await reader.wait("successful refresh restores file actions") {
                reader.has("Refreshed preview") && !reader.showsReadFailure && reader.actionsEnabled
            }
            if !failures.isEmpty { throw ReaderCheckFailure(failures.joined(separator: "; ")) }
        } else if mode == "workspaceDamagedPDF" {
            try await reader.open("map.pdf")
            try await reader.wait("first PDF page") { reader.has("1 / 2") && reader.control("Zoom in") != nil }
            try await reader.open("Next")
            try await reader.wait("second page rendering failure") { reader.hasNotice("No preview.") }
            guard reader.control("Previous")?.isAccessibilityEnabled() == true else {
                throw ReaderCheckFailure("Cannot return to a readable page after a PDF page fails")
            }
            try await reader.open("Previous")
            try await reader.wait("first PDF page restored") {
                reader.has("1 / 2") && reader.control("Zoom in") != nil && !reader.hasNotice("No preview.")
            }
        } else if ["workspaceRecovery", "knowledgeRecovery", "knowledgeRemote"].contains(mode) {
            try await reader.open("guides")
            try await reader.open("route.md")
            try await reader.wait("nested file preview") { reader.has("Hike plan") }
            let draft = "Keep this draft"
            phone.space.edit(draft, for: target)
            if mode == "knowledgeRemote" {
                guard reader.actionNames.allSatisfy({ reader.control($0)?.isAccessibilityEnabled() == false }),
                      reader.has("Open a session on Atlas to ask about this file.") else {
                    throw ReaderCheckFailure("Cross-computer actions must be disabled and identify the owning computer")
                }
                for name in reader.actionNames { _ = reader.control(name)?.accessibilityPerformPress() }
            } else {
                try await reader.wait("enabled file actions") { reader.actionsEnabled }
                let controls = reader.actionNames.compactMap { reader.control($0) }
                await phone.space.refresh()
                try await reader.wait("unavailable reader without stale actions") {
                    reader.control("Refresh session") != nil && reader.actionNames.allSatisfy { reader.control($0) == nil }
                }
                for control in controls { _ = control.accessibilityPerformPress() }
                if mode == "workspaceRecovery" {
                    await phone.space.refresh()
                    try await reader.wait("failed session detail refresh remains unavailable") {
                        reader.control("Refresh session") != nil && phone.space.detailError != nil
                    }
                }
                try await reader.open("Refresh session")
                try await reader.wait("same folder and file revalidated after an outage") {
                    reader.has("Reopened plan") && reader.actionsEnabled
                }
            }
            await phone.space.refresh()
            if mode == "knowledgeRecovery" {
                try await reader.open("Refresh session")
            }
            try await reader.wait("return to root after folder, binding or pairing change") {
                reader.control("guides") != nil && reader.actionNames.allSatisfy { reader.control($0) == nil }
            }
            guard phone.space.draft(target) == draft else {
                throw ReaderCheckFailure("An unavailable reference changed the draft")
            }
        } else {
            try await reader.open("guides")
            try await reader.open("route.md")
            try await reader.wait("rendered Markdown heading") { reader.has("Scoped pictures") }
            try await reader.wait("relative Markdown image rendered in \(mode)") {
                reader.has("Ridge map", role: .image)
            }
            for label in ["External", "Root-relative", "Escaping", "Hidden"] where reader.has(label, role: .image) {
                throw ReaderCheckFailure("Rendered a refused Markdown image: \(label)")
            }
        }
    }
}

private struct ReaderCheckFailure: Error, CustomStringConvertible {
    let description: String
    init(_ description: String) { self.description = description }
}

@MainActor private final class ReaderWindow {
    let refresh: PreviewRefresh
    let actionNames = ["Insert path", "Ask about file"]
    private let window: NSWindow
    private let host: NSView

    init(_ phone: PhoneModel, target: Target) throws {
        let app = NSApplication.shared
        if app.activationPolicy() != .prohibited { app.setActivationPolicy(.prohibited) }
        guard app.activationPolicy() == .prohibited else {
            throw ReaderCheckFailure("Unable to prohibit reader activation: \(app.activationPolicy().rawValue)")
        }
        // Request the lazy accessibility tree for this process only, without a system client.
        app.accessibilitySetValue(true, forAttribute: .init(rawValue: "AXEnhancedUserInterface"))
        let refresh = PreviewRefresh()
        self.refresh = refresh
        let view = NSHostingView(rootView: SessionFiles(phone: phone, target: target)
            .labelStyle(RefreshLabelStyle(refresh: refresh)))
        host = view
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 610, height: 720),
                          styleMask: [.titled, .closable], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.alphaValue = 0
        window.setFrameOrigin(NSPoint(x: (NSScreen.screens.map(\.frame.minX).min() ?? 0) - window.frame.width, y: 0))
        window.contentView = view
    }

    func close() { window.close() }

    func selectWorkspace() async throws {
        try await wait("Workspace tab") { workspacePicker != nil || control("Workspace") != nil }
        if let (picker, index) = workspacePicker, let action = picker.action {
            picker.selectedSegment = index
            guard picker.sendAction(action, to: picker.target) else { throw ReaderCheckFailure("Workspace tab did not respond") }
        } else {
            try await open("Workspace")
        }
    }

    func open(_ name: String) async throws {
        try await wait("\(name) control") { control(name) != nil }
        guard control(name)?.accessibilityPerformPress() == true else {
            throw ReaderCheckFailure("\(name) control did not respond")
        }
    }

    var actionsEnabled: Bool {
        actionNames.allSatisfy { control($0)?.isAccessibilityEnabled() == true }
    }

    var showsReadFailure: Bool {
        hasNotice("Could not read this file.")
    }

    func hasNotice(_ prefix: String) -> Bool {
        elements.contains { labels(of: $0).contains { $0.hasPrefix(prefix) } }
    }

    func has(_ label: String, role: NSAccessibility.Role? = nil) -> Bool {
        elements.contains { (role == nil || $0.accessibilityRole?() == role) && labels(of: $0).contains(label) }
    }

    func control(_ label: String) -> AnyObject? {
        elements.first { element in
            guard let role = element.accessibilityRole?(), [.button, .radioButton, .link].contains(role),
                  element.isAccessibilityEnabled != nil, element.accessibilityPerformPress != nil else { return false }
            return labels(of: element).contains(label)
        }
    }

    func wait(_ description: String, until condition: () -> Bool) async throws {
        let deadline = ContinuousClock.now + .seconds(5)
        while !condition() {
            guard ContinuousClock.now < deadline else {
                let labels = Array(Set(elements.flatMap { self.labels(of: $0) })).sorted()
                throw ReaderCheckFailure("Timed out waiting for \(description); accessible labels: \(labels)")
            }
            try await Task.sleep(for: .milliseconds(40))
        }
    }

    private var workspacePicker: (NSSegmentedControl, Int)? {
        var views = [host]
        while let view = views.popLast() {
            if let picker = view as? NSSegmentedControl,
               let index = (0..<picker.segmentCount).first(where: { picker.label(forSegment: $0) == "Workspace" }) {
                return (picker, index)
            }
            views.append(contentsOf: view.subviews)
        }
        return nil
    }

    private var elements: [AnyObject] {
        host.needsLayout = true
        host.layoutSubtreeIfNeeded()
        window.display()
        precondition(!NSApp.isActive && !window.isKeyWindow && !window.isVisible)
        // SwiftUI's lazy accessibility nodes implement the selectors but not NSAccessibilityProtocol.
        var pending: [Any] = [window, host]
        var seen = Set<ObjectIdentifier>()
        var result = [AnyObject]()
        while let next = pending.popLast() {
            let element = next as AnyObject
            guard seen.insert(ObjectIdentifier(element)).inserted else { continue }
            result.append(element)
            pending.append(contentsOf: element.accessibilityChildren?() ?? [])
        }
        return result
    }

    private func labels(of element: AnyObject) -> [String] {
        ["accessibilityLabel", "accessibilityTitle", "accessibilityValue"].compactMap { key in
            guard let node = element as? NSObject, node.responds(to: NSSelectorFromString(key)) else { return nil }
            let value = node.value(forKey: key)
            return (value as? NSAttributedString)?.string ?? value as? String
        }.filter { !$0.isEmpty }
    }
}

@MainActor private final class PreviewRefresh {
    var action: RefreshAction?
}

// Invoke the reader's actual refresh action where a pull gesture isn't available on macOS.
private struct RefreshLabelStyle: LabelStyle {
    let refresh: PreviewRefresh

    func makeBody(configuration: Configuration) -> some View {
        HStack {
            configuration.icon
            configuration.title
        }.background(RefreshCapture(refresh: refresh))
    }
}

private struct RefreshCapture: View {
    let refresh: PreviewRefresh
    @Environment(\.refresh) private var action

    var body: some View {
        Color.clear.onAppear {
            if let action { refresh.action = action }
        }
    }
}
