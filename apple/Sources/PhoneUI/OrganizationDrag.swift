import AgenticKit
import Observation
import SwiftUI
#if os(iOS)
import UIKit
#endif

enum OrganizationAnchor: Hashable {
    case session(Key), categoryHeader(String), category(String), computer(String), control(OrganizationItem)
}

@Observable @MainActor
final class OrganizationDrag {
    private let isEditor: Bool
    var rowSpacing: CGFloat { isEditor ? 8 : 0 }
    init(isEditor: Bool = false) { self.isEditor = isEditor }
    struct Lift {
        let id = UUID()
        let item: OrganizationItem
        let capture: OrganizationCapture
        let visible: Set<String>
        let title: String
        let frame: CGRect
        let start: CGPoint
        var guidance: String {
            if case .category = item { return "Drag before or after a category" }
            return "Drag to a category or your computer"
        }
    }
    struct Hover: Equatable {
        let edit: OrganizationEdit
        let anchor: OrganizationAnchor
        let after: Bool
        let outline: Bool
        let label: String
    }
    private(set) var lift: Lift?
    private(set) var hover: Hover?
    private(set) var indicator: CGRect?
    private(set) var point = CGPoint.zero
    var issue: String?
    var scroll = ScrollPosition()
    @ObservationIgnored var viewport = CGRect.zero
    @ObservationIgnored var geometry: ScrollGeometry?
    @ObservationIgnored private var frames = [OrganizationAnchor: CGRect]()
    @ObservationIgnored private var frameOwners = [OrganizationAnchor: UUID]()
    @ObservationIgnored private var suppressUntil = Date.distantPast

    var suppressTap: Bool { lift != nil || Date() < suppressUntil }

    func explainsFailure(_ organizationError: String?) -> Bool {
        issue != nil || organizationError == Workspace.organizationConflictMessage
    }

    func measure(_ anchor: OrganizationAnchor, _ frame: CGRect?, owner: UUID? = nil) {
        guard frame != nil || frameOwners[anchor] == owner else { return }
        frames[anchor] = frame
        frameOwners[anchor] = frame == nil ? nil : owner
        if lift != nil { retarget() }
    }

    func source(at point: CGPoint) -> OrganizationItem? {
        guard !frames.contains(where: {
            if case .control = $0.key { return $0.value.contains(point) }
            return false
        }) else { return nil }
        for (anchor, frame) in frames where frame.contains(point) {
            if case .session(let key) = anchor { return .session(key) }
            if case .categoryHeader(let id) = anchor { return .category(id) }
        }
        return nil
    }

    func begin(at point: CGPoint, snapshot: Snapshot, epoch: UUID, visible: Set<String>) {
        guard let item = source(at: point) else { return }
        let anchor: OrganizationAnchor
        let title: String
        switch item {
        case .session(let key):
            guard snapshot.canReorderSessions, let row = snapshot.session(key) else { return }
            anchor = .session(key); title = row.title
        case .category(let id):
            guard let category = snapshot.categories.first(where: { $0.id == id }) else { return }
            anchor = .categoryHeader(id); title = category.name
        }
        guard let frame = frames[anchor] else { return }
        issue = nil
        lift = Lift(item: item, capture: OrganizationCapture(snapshot, epoch: epoch),
                    visible: visible, title: title, frame: frame, start: point)
        self.point = point
        selectionFeedback()
        retarget()
    }

    func update(_ point: CGPoint) {
        guard lift != nil else { return }
        self.point = point
        retarget()
    }

    func cancel() {
        if lift != nil { suppressUntil = Date().addingTimeInterval(0.3) }
        lift = nil; hover = nil; indicator = nil
    }

    private func matches(_ capture: OrganizationCapture, visible: Set<String>, space: Workspace) -> Bool {
        guard capture.matches(space.data, epoch: space.epoch) else { return false }
        // Organize includes hidden rows. Sessions can gain or lose visible
        // rows on an attention or unread update without a category edit.
        guard !isEditor else { return true }
        let rows = SidebarRows(space.data, visible: space.filtered(.all, ""), filtering: false,
                               selected: space.selection?.key, revealed: nil)
        return rows.displayedIDs == visible
    }

    func finish(space: Workspace, saved: @escaping @MainActor () -> Void) {
        let payload = lift
        let edit = hover?.edit
        cancel()
        guard let payload else { return }
        guard matches(payload.capture, visible: payload.visible, space: space),
              space.ready, !space.busy, !space.actionUncertain else {
            issue = "Organization changed or the hub is unavailable. Refresh and try again."
            return
        }
        guard let edit else { return }
        save(edit, capture: payload.capture, visible: payload.visible, space: space, saved: saved)
    }

    func save(_ edit: OrganizationEdit, capture: OrganizationCapture, visible: Set<String>, space: Workspace,
              saved: @escaping @MainActor () -> Void) {
        issue = nil
        Task {
            guard matches(capture, visible: visible, space: space),
                  space.ready, !space.busy, !space.actionUncertain else {
                if capture.epoch == space.epoch {
                    issue = "Organization changed. Review the latest list before moving it."
                }
                return
            }
            let committed = await space.organize(edit, epoch: capture.epoch,
                                                  revision: capture.snapshot.categoryRevision)
            guard capture.epoch == space.epoch else { return }
            if committed {
                saved()
                announce("Organization saved")
            } else if let error = space.organizationError {
                announce(error)
            } else {
                issue = "The move was not confirmed. Review the latest organization."
            }
        }
    }

    var edgeScrollOffset: CGFloat? {
        guard lift != nil, let geometry, viewport.contains(point) else { return nil }
        let upper = point.y - viewport.minY, lower = viewport.maxY - point.y
        let speed: CGFloat = upper < 60 ? -10 * (1 - upper / 60) : lower < 60 ? 10 * (1 - lower / 60) : 0
        guard speed != 0 else { return nil }
        let top = -geometry.contentInsets.top
        let bottom = max(top, geometry.contentSize.height - geometry.containerSize.height + geometry.contentInsets.bottom)
        let y = min(bottom, max(top, geometry.contentOffset.y + speed))
        // ScrollPosition is measured from the inset-adjusted content origin.
        return y == geometry.contentOffset.y ? nil : y + geometry.contentInsets.top
    }

    func scrollAtEdge() {
        if let y = edgeScrollOffset { scroll.scrollTo(y: y) }
    }

    private func retarget() {
        guard let lift else { return }
        let snapshot = lift.capture.snapshot
        var proposed: Hover?
        if viewport.contains(point) {
            let region = frames.first { anchor, frame in
                guard frame.contains(point) else { return false }
                switch anchor { case .category, .computer: return true; default: return false }
            }
            if let (region, frame) = region {
                let destination: OrganizationDestination
                var anchor = region, after = point.y > frame.midY, outline = false
                var label = ""
                if case .category = lift.item {
                    guard case .category(let id) = region else { setHover(nil); return }
                    destination = .categoryOrder(id, after: after)
                    label = (after ? "After " : "Before ") + (snapshot.categories.first { $0.id == id }?.name ?? "")
                } else {
                    let row = frames.first {
                        // Keep the insertion line live as a gap scrolls under the finger.
                        if case .session = $0.key { return $0.value.insetBy(dx: 0, dy: -rowSpacing / 2).contains(point) }
                        return false
                    }
                    if let (node, rowFrame) = row, case .session(let key) = node {
                        anchor = node; after = point.y > rowFrame.midY
                        if case .session(let active) = lift.item,
                           let move = SessionOrganization.placement(active, over: key, after: after, in: snapshot, visible: lift.visible) {
                            let slot = move.slot
                            if slot.marker != key {
                                guard let bounds = frames[.session(slot.marker)],
                                      (viewport.minY...viewport.maxY).contains(slot.after ? bounds.maxY : bounds.minY)
                                else { setHover(nil); return }
                            }
                            let name = snapshot.session(slot.marker)?.title ?? ""
                            setHover(Hover(edit: move.edit, anchor: .session(slot.marker), after: slot.after, outline: false,
                                           label: (slot.after ? "After " : "Before ") + name))
                            return
                        }
                        if case .session(let active) = lift.item,
                           let group = snapshot.categories.first(where: { $0.sessions.contains(active.orderID) }),
                           let from = group.sessions.firstIndex(of: active.orderID),
                           let to = group.sessions.firstIndex(of: key.orderID) {
                            after = from < to
                        } else if case .computer(let id) = region, case .session(let active) = lift.item,
                                  let lane = snapshot.order.order[id],
                                  let from = lane.firstIndex(of: active.orderID), let to = lane.firstIndex(of: key.orderID) {
                            after = from < to
                        }
                        destination = .row(key, after: after)
                        label = (after ? "After " : "Before ") + (snapshot.session(key)?.title ?? "")
                    } else {
                        switch region {
                        case .category(let id):
                            destination = .category(id)
                            label = "Move to " + (snapshot.categories.first { $0.id == id }?.name ?? "")
                        case .computer(let id):
                            destination = .computer(id)
                        default: setHover(nil); return
                        }
                        outline = true
                    }
                    if case .computer(let id) = region, case .session(let key) = lift.item,
                       snapshot.categories.contains(where: { $0.sessions.contains(key.orderID) }) {
                        anchor = region; outline = true
                        label = "Return to " + (snapshot.computers.first { $0.id == id }?.name ?? "")
                    }
                }
                if let edit = SessionOrganization.drop(lift.item, at: destination, in: snapshot,
                                                       visible: lift.visible) {
                    proposed = Hover(edit: edit, anchor: anchor, after: after, outline: outline, label: label)
                }
            }
        }
        setHover(proposed)
    }

    private func setHover(_ next: Hover?) {
        if hover != next {
            hover = next
            if next != nil { selectionFeedback() }
        }
        indicator = next.flatMap { frames[$0.anchor] }
    }

    private func selectionFeedback() {
        #if os(iOS)
        UISelectionFeedbackGenerator().selectionChanged()
        #endif
    }

    private func announce(_ text: String) {
        #if os(iOS)
        AccessibilityNotification.Announcement(text).post()
        #endif
    }
}

extension View {
    func organizationAnchor(_ anchor: OrganizationAnchor, drag: OrganizationDrag) -> some View {
        modifier(OrganizationAnchorModifier(anchor: anchor, drag: drag))
            .opacity(isLifted(anchor, drag: drag) ? 0.3 : 1)
    }

    private func isLifted(_ anchor: OrganizationAnchor, drag: OrganizationDrag) -> Bool {
        switch (anchor, drag.lift?.item) {
        case (.session(let a), .session(let b)): a == b
        case (.categoryHeader(let a), .category(let b)): a == b
        default: false
        }
    }

    func organizationDrag(_ drag: OrganizationDrag, space: Workspace, snapshot: Snapshot,
                          enabled: Bool, visible: Set<String>, began: @escaping () -> Void = {},
                          saved: @escaping @MainActor () -> Void = {}) -> some View {
        modifier(OrganizationDragSurface(drag: drag, space: space, snapshot: snapshot, enabled: enabled,
                                         visible: visible, began: began, saved: saved))
    }

    func organizationActions(_ item: OrganizationItem, drag: OrganizationDrag, space: Workspace,
                             snapshot: Snapshot, enabled: Bool, visible: Set<String>,
                             display: [SessionForkRow]? = nil,
                             saved: @escaping @MainActor () -> Void = {}) -> some View {
        modifier(OrganizationActions(item: item, drag: drag, space: space, snapshot: snapshot,
                                     enabled: enabled, visible: visible, display: display, saved: saved))
    }
}

private struct OrganizationAnchorModifier: ViewModifier {
    let anchor: OrganizationAnchor
    let drag: OrganizationDrag
    @PhoneState private var owner = UUID()

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: {
                drag.measure(anchor, $0, owner: owner)
            }
            .onDisappear { drag.measure(anchor, nil, owner: owner) }
    }
}

private struct OrganizationActions: ViewModifier {
    let item: OrganizationItem
    let drag: OrganizationDrag
    let space: Workspace
    let snapshot: Snapshot
    let enabled: Bool
    let visible: Set<String>
    let display: [SessionForkRow]?
    let saved: @MainActor () -> Void

    private func edit(_ step: Int) -> OrganizationEdit? {
        guard enabled, space.ready, !space.busy, !space.actionUncertain else { return nil }
        return SessionOrganization.step(item, by: step, in: snapshot, visible: visible, display: display)
    }
    func body(content: Content) -> some View {
        content.accessibilityActions {
            if let move = edit(-1) {
                Button("Move up") { drag.save(move, capture: OrganizationCapture(snapshot, epoch: space.epoch),
                                             visible: visible, space: space, saved: saved) }
            }
            if let move = edit(1) {
                Button("Move down") { drag.save(move, capture: OrganizationCapture(snapshot, epoch: space.epoch),
                                               visible: visible, space: space, saved: saved) }
            }
        }
    }
}

private struct OrganizationDragSurface: ViewModifier {
    @Bindable var drag: OrganizationDrag
    let space: Workspace
    let snapshot: Snapshot
    let enabled: Bool
    let visible: Set<String>
    let began: () -> Void
    let saved: @MainActor () -> Void
    @Environment(\.scenePhase) private var phase

    private var canLift: Bool {
        enabled && space.ready && !space.busy && !space.actionUncertain && snapshot.categoryRevision >= 0
    }
    func body(content: Content) -> some View {
        content
            .scrollPosition($drag.scroll)
            .onScrollGeometryChange(for: ScrollGeometry.self) { $0 } action: { _, value in drag.geometry = value }
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { drag.viewport = $0 }
            .overlay { OrganizationDragOverlay(drag: drag) }
            #if os(iOS)
            .gesture(OrganizationHold(
                eligible: { point in
                    guard canLift, let item = drag.source(at: point) else { return false }
                    if case .session = item { return snapshot.canReorderSessions }
                    return true
                },
                begin: { point in
                    guard canLift else { return }
                    drag.begin(at: point, snapshot: snapshot, epoch: space.epoch, visible: visible)
                    if drag.lift != nil { began() }
                }, change: drag.update,
                end: { drag.update($0); drag.finish(space: space, saved: saved) }, cancel: drag.cancel))
            #endif
            .task(id: drag.lift?.id) {
                guard drag.lift != nil else { return }
                while !Task.isCancelled {
                    try? await Task.sleep(for: .milliseconds(16))
                    if Task.isCancelled { return }
                    drag.scrollAtEdge()
                }
            }
            .onChange(of: space.epoch) { drag.cancel(); drag.issue = nil }
            .onChange(of: space.data.sessions.map(\.key)) {
                if case .session(let key) = drag.lift?.item, space.data.session(key) == nil {
                    drag.cancel()
                    drag.issue = "The session list changed. Review the latest organization."
                }
            }
            .onChange(of: canLift) {
                if !canLift, drag.lift != nil {
                    drag.cancel()
                    drag.issue = "The hub is unavailable for this move. Refresh and try again."
                }
            }
            #if os(iOS)
            .onChange(of: drag.issue) {
                if let issue = drag.issue { AccessibilityNotification.Announcement(issue).post() }
            }
            #endif
            .onChange(of: enabled) { if !enabled { drag.cancel() } }
            .onChange(of: phase) { if phase != .active { drag.cancel() } }
            .onDisappear { drag.cancel() }
    }
}

private struct OrganizationDragOverlay: View {
    let drag: OrganizationDrag
    @Theme private var theme
    var body: some View {
        GeometryReader { proxy in
            let origin = proxy.frame(in: .global).origin
            if let hover = drag.hover, let frame = drag.indicator {
                if hover.outline {
                    RoundedRectangle(cornerRadius: 12).stroke(theme.accent, lineWidth: 3)
                        .frame(width: frame.width, height: frame.height)
                        .position(x: frame.midX - origin.x, y: frame.midY - origin.y)
                } else {
                    Capsule().fill(theme.accent).frame(width: frame.width, height: 4)
                        .position(x: frame.midX - origin.x, y: (hover.after ? frame.maxY : frame.minY) - origin.y)
                }
            }
            if let lift = drag.lift {
                let width = min(lift.frame.width, proxy.size.width - 24)
                let x = drag.point.x - origin.x + lift.frame.midX - lift.start.x
                VStack(alignment: .leading, spacing: 5) {
                    Label(lift.title, systemImage: "line.3.horizontal").font(.callout.weight(.semibold)).lineLimit(2)
                    Text(drag.hover?.label ?? lift.guidance)
                        .font(.caption).foregroundStyle(theme.muted).lineLimit(2)
                }
                .padding(12).frame(width: width, alignment: .leading)
                .background(theme.panel, in: RoundedRectangle(cornerRadius: 13))
                .overlay(RoundedRectangle(cornerRadius: 13).stroke(theme.accent, lineWidth: 2))
                .shadow(color: .black.opacity(0.22), radius: 12, y: 6)
                .position(x: min(proxy.size.width - width / 2 - 12, max(width / 2 + 12, x)),
                          y: drag.point.y - origin.y + lift.frame.midY - lift.start.y - 12)
            }
        }.allowsHitTesting(false).accessibilityHidden(true)
    }
}

#if os(iOS)
private struct OrganizationHold: UIGestureRecognizerRepresentable {
    let eligible: (CGPoint) -> Bool
    let begin, change, end: (CGPoint) -> Void
    let cancel: () -> Void

    func makeCoordinator(converter: CoordinateSpaceConverter) -> Coordinator { Coordinator(converter, eligible: eligible) }
    func makeUIGestureRecognizer(context: Context) -> UILongPressGestureRecognizer {
        let hold = UILongPressGestureRecognizer()
        hold.minimumPressDuration = 0.35
        hold.allowableMovement = 12
        hold.delegate = context.coordinator
        return hold
    }
    func updateUIGestureRecognizer(_ recognizer: UILongPressGestureRecognizer, context: Context) {
        context.coordinator.eligible = eligible
    }
    func handleUIGestureRecognizerAction(_ recognizer: UILongPressGestureRecognizer, context: Context) {
        let point = context.converter.location(in: .global)
        switch recognizer.state {
        case .began: begin(point)
        case .changed: change(point)
        case .ended: end(point)
        case .cancelled, .failed: cancel()
        default: break
        }
    }
    final class Coordinator: NSObject, UIGestureRecognizerDelegate {
        let converter: CoordinateSpaceConverter
        var eligible: (CGPoint) -> Bool
        init(_ converter: CoordinateSpaceConverter, eligible: @escaping (CGPoint) -> Bool) {
            self.converter = converter; self.eligible = eligible
        }
        func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
            eligible(converter.location(in: .global))
        }
        func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
                               shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer) -> Bool {
            // SwiftUI buttons begin their press recognizer immediately. Keep
            // the hold eligible beside it, but never beside a scrolling pan.
            !(otherGestureRecognizer is UIPanGestureRecognizer)
        }
    }
}
#endif
