import AgenticKit
import HubWeb
import SwiftUI

extension Desk {
    private var canNavigate: Bool {
        web == nil && !guided && offers.isEmpty && !showSettings && !showTasks &&
            (NSApp.keyWindow?.firstResponder as? NSTextInputClient)?.hasMarkedText() != true &&
            !newSession && !showPrevious && sessionTool == nil && profilePrompt == nil
    }

    func chooseProfile(_ id: UUID, from ticket: ProfileSession.Ticket) {
        guard ticket == session.ticket, canNavigate, !space.busy, session.storageError == nil,
              profile.id != id, session.items.contains(where: { $0.id == id }) else { return }
        request(.pick(id), from: ticket)
    }

    func openSidebarRow(_ row: Session, from ticket: ProfileSession.Ticket, slot: Int? = nil) {
        let generation = space.data.generation(row.computerId)
        Task { @MainActor in
            guard ticket == session.ticket, canNavigate, !space.acting,
                  space.data.generation(row.computerId) == generation,
                  let current = space.data.session(row.key), current.launchId == row.launchId else { return }
            if let slot {
                let rows = sidebarRows.numbered
                guard rows.indices.contains(slot), rows[slot].key == row.key else { return }
                layout.railShown = true
            }
            showChat()
            revealed = nil
            scrollToSession = slot == nil ? nil : row.key
            await space.open(row.key)
        }
    }

    func navigate(slot: Int, profile: Bool, ticket: ProfileSession.Ticket) -> Bool {
        guard canNavigate, ticket == session.ticket, (0..<9).contains(slot) else { return false }
        if profile {
            guard session.items.indices.contains(slot), !space.busy, session.storageError == nil else { return false }
            chooseProfile(session.items[slot].id, from: ticket)
        } else {
            let rows = sidebarRows.numbered
            guard !space.acting, rows.indices.contains(slot) else { return false }
            openSidebarRow(rows[slot], from: ticket, slot: slot)
        }
        return true
    }
}

/// AppKit asks only the receiving window for key equivalents. No monitor, and
/// no dependency on which rows a LazyVStack happens to have mounted.
struct WorkspaceNumberKeys: NSViewRepresentable {
    let desk: Desk
    let ticket: ProfileSession.Ticket

    final class Receiver: NSView {
        var action: ((Int, Bool) -> Bool)?
        override func hitTest(_ point: NSPoint) -> NSView? { nil }

        override func performKeyEquivalent(with event: NSEvent) -> Bool {
            let flags = event.modifierFlags.intersection([.command, .control, .shift, .option])
            guard event.type == .keyDown, !event.isARepeat,
                  flags == .command || flags == [.command, .option],
                  let characters = event.charactersIgnoringModifiers, characters.count == 1,
                  let digit = Int(characters), (1...9).contains(digit),
                  let window, event.window == nil || event.window === window,
                  NSApp.keyWindow == nil || NSApp.keyWindow === window,
                  NSApp.modalWindow == nil, window.attachedSheet == nil, window.sheetParent == nil,
                  window.childWindows?.contains(where: \.isVisible) != true,
                  (window.firstResponder as? NSTextInputClient)?.hasMarkedText() != true
            else { return false }
            return action?(digit - 1, flags.contains(.option)) == true
        }
    }

    func makeNSView(context: Context) -> Receiver { Receiver() }
    func updateNSView(_ view: Receiver, context: Context) {
        view.action = { desk.navigate(slot: $0, profile: $1, ticket: ticket) }
    }
}
