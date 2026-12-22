@testable import AgenticKit
import Foundation
@testable import PhoneUI

extension PhoneChecks {
    @MainActor static func organizationDrag(_ phone: PhoneModel) throws {
        var snapshot = phone.space.data
        let a = Key(computer: "forge", session: "s-1"), b = Key(computer: "forge", session: "s-2")
        snapshot.categoryRevision = 1
        snapshot.supportsGuardedReorder = true
        snapshot.categories = try JSONDecoder().decode([AgenticKit.Category].self, from: Data("""
        [{"id":"field","name":"Fieldwork","collapsed":false,"sessions":["forge:s-1","forge:unknown","forge:s-2"]},
         {"id":"empty","name":"Later","collapsed":true,"sessions":[]},
         {"id":"third","name":"Trips","collapsed":false,"sessions":[]}]
        """.utf8))
        let visible: Set<String> = [a.orderID, b.orderID]
        func drop(_ item: OrganizationItem, _ destination: OrganizationDestination) -> OrganizationEdit? {
            SessionOrganization.drop(item, at: destination, in: snapshot, visible: visible)
        }
        precondition(drop(.session(a), .row(a, after: true)) == nil, "hold and release must not save")
        precondition(drop(.session(a), .category("field")) == nil, "own header is not a reorder")
        precondition(drop(.session(a), .row(b, after: false)) == .move(a, category: "field", index: 2),
                     "same-category drop takes the target's slot, preserving unlisted keys")
        precondition(drop(.session(b), .row(a, after: true)) == .move(b, category: "field", index: 0))
        precondition(drop(.session(a), .category("empty")) == .move(a, category: "empty", index: nil),
                     "empty/collapsed category accepts a session")
        precondition(drop(.session(a), .computer("atlas")) == nil, "never migrate a session")
        precondition(drop(.session(a), .computer("forge")) == .move(a, category: nil, index: nil),
                     "remove membership without changing the saved computer slot")
        precondition(drop(.category("field"), .categoryOrder("third", after: true)) == .categoryIndex("field", 2))
        precondition(drop(.category("third"), .categoryOrder("field", after: false)) == .categoryIndex("third", 0))
        precondition(drop(.category("field"), .categoryOrder("field", after: true)) == nil)
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false,
                                       sessions: [b.orderID, "forge:unknown"])
        precondition(drop(.session(a), .row(b, after: false)) == .move(a, category: "field", index: 0))
        precondition(drop(.session(a), .row(b, after: true)) == .move(a, category: "field", index: 1))
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [])
        snapshot.order.order["forge"] = ["forge:prefix", a.orderID, "forge:hidden", b.orderID, "forge:tail"]
        precondition(drop(.session(b), .row(a, after: false)) ==
            .lane("forge", expected: ["forge:prefix", a.orderID, "forge:hidden", b.orderID, "forge:tail"],
                  order: ["forge:prefix", b.orderID, "forge:tail", a.orderID, "forge:hidden"]))
        snapshot.supportsGuardedReorder = false
        precondition(drop(.session(b), .row(a, after: false)) == nil)
        precondition(drop(.session(a), .category("empty")) != nil, "categories do not require lane capability")
        snapshot.settings = try JSONDecoder().decode(HubSettings.self, from: Data(
            #"{"profileId":"synthetic","revision":1,"values":{"sessionSort":"name"}}"#.utf8))
        precondition(drop(.session(a), .category("empty")) == nil, "dragging never changes a non-custom view")
        precondition(drop(.category("third"), .categoryOrder("field", after: false)) != nil)
        snapshot.settings = nil
        snapshot.supportsGuardedReorder = true
        snapshot.sessions[1].forkedFrom = .init(sessionId: a.session)
        precondition(drop(.session(b), .row(a, after: false)) == nil, "fork ancestors cannot be reordered")
        snapshot.sessions[1].forkedFrom = nil
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [a.orderID])
        precondition(SessionOrganization.step(.session(b), by: -1, in: snapshot, visible: visible) == nil,
                     "VoiceOver lane movement must not file a session into its categorized neighbour")
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [b.orderID])
        snapshot.sessions[1].forkedFrom = .init(sessionId: a.session)
        precondition(drop(.session(b), .row(a, after: false)) == .move(b, category: nil, index: nil),
                     "a parent in another section does not block returning a fork to its computer")
        snapshot.categories[1] = .init(id: "empty", name: "Later", collapsed: true, sessions: [a.orderID])
        precondition(drop(.session(b), .row(a, after: true)) == .move(b, category: "empty", index: 1),
                     "cross-category fork placement follows web v2")
        snapshot.sessions[1].forkedFrom = nil
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [])
        snapshot.categories[1] = .init(id: "empty", name: "Later", collapsed: true, sessions: [])
        let epoch = UUID()
        let capture = OrganizationCapture(snapshot, epoch: epoch)
        precondition(capture.matches(snapshot, epoch: epoch))
        precondition(!capture.matches(snapshot, epoch: UUID()))
        var changed = snapshot
        changed.categoryRevision += 1
        precondition(!capture.matches(changed, epoch: epoch))
        changed = snapshot
        changed.order.order["forge"]?.reverse()
        precondition(!capture.matches(changed, epoch: epoch))
        changed = snapshot
        changed.computers[0].lifecycleGeneration = "replacement"
        precondition(!capture.matches(changed, epoch: epoch))
        changed = snapshot
        changed.sessions.removeLast()
        precondition(!capture.matches(changed, epoch: epoch))
        changed = snapshot
        changed.sessions[0].status = "running"
        precondition(capture.matches(changed, epoch: epoch), "status refresh alone must not invalidate a drag")
        changed.order.hidden = [a.orderID]
        precondition(!capture.matches(changed, epoch: epoch))
        let drag = OrganizationDrag()
        precondition(!drag.explainsFailure("Reading-position save failed"),
                     "an unrelated delivery error must not hide why organization editing is stale")
        let outgoing = UUID(), replacement = UUID()
        drag.measure(.session(a), CGRect(x: 0, y: 0, width: 400, height: 60), owner: outgoing)
        drag.measure(.session(a), CGRect(x: 0, y: 80, width: 400, height: 60), owner: replacement)
        drag.measure(.session(a), nil, owner: outgoing)
        precondition(drag.source(at: CGPoint(x: 100, y: 110)) == .session(a),
                     "outgoing row cleanup must not erase the replacement row's anchor")
        drag.measure(.session(a), nil, owner: replacement)
        precondition(drag.source(at: CGPoint(x: 100, y: 110)) == nil,
                     "the current owner still removes its disappeared row")
        drag.viewport = CGRect(x: 0, y: 0, width: 400, height: 600)
        drag.measure(.session(a), CGRect(x: 0, y: 0, width: 400, height: 60))
        drag.measure(.control(.session(a)), CGRect(x: 350, y: 0, width: 50, height: 60))
        precondition(drag.source(at: CGPoint(x: 375, y: 30)) == nil,
                     "a trailing menu control must not become a session drag source")
        drag.measure(.computer("forge"), CGRect(x: 0, y: 0, width: 400, height: 250))
        drag.measure(.category("empty"), CGRect(x: 0, y: 300, width: 400, height: 80))
        drag.begin(at: CGPoint(x: 100, y: 30), snapshot: snapshot, epoch: epoch, visible: visible)
        drag.update(CGPoint(x: 100, y: 330))
        precondition(drag.hover?.edit == .move(a, category: "empty", index: nil))
        drag.cancel()
        precondition(drag.lift == nil && drag.hover == nil && drag.indicator == nil)
        drag.begin(at: CGPoint(x: 100, y: 30), snapshot: snapshot, epoch: epoch, visible: visible)
        drag.update(CGPoint(x: 500, y: 330))
        precondition(drag.hover == nil, "leaving the list is cancellation, not a nearby target")
        drag.geometry = .init(contentOffset: CGPoint(x: 0, y: -70),
                              contentSize: CGSize(width: 400, height: 2000),
                              contentInsets: .init(top: 70, leading: 0, bottom: 34, trailing: 0),
                              containerSize: CGSize(width: 400, height: 600))
        drag.update(CGPoint(x: 100, y: 580))
        precondition((drag.edgeScrollOffset ?? 0) > 0,
                     "edge scrolling must leave an inset-adjusted origin, not request a negative logical offset")
        drag.geometry = .init(contentOffset: .zero, contentSize: CGSize(width: 400, height: 2000),
                              contentInsets: .init(), containerSize: CGSize(width: 400, height: 600))
        precondition(abs((drag.edgeScrollOffset ?? 0) - 20 / 3) < 0.001,
                     "an uninset list retains the same physical scroll step")
        drag.update(CGPoint(x: 100, y: 1))
        precondition(drag.edgeScrollOffset == nil, "the top boundary must not keep scrolling")
        drag.update(CGPoint(x: 100, y: 610))
        precondition(drag.edgeScrollOffset == nil, "outside-list release must not scroll")
        drag.update(CGPoint(x: 100, y: 330))
        drag.finish(space: phone.space) { preconditionFailure("a stale drop must not save") }
        precondition(drag.lift == nil && drag.issue != nil)
        drag.measure(.categoryHeader("empty"), CGRect(x: 0, y: 300, width: 400, height: 60))
        drag.measure(.control(.category("empty")), CGRect(x: 350, y: 300, width: 50, height: 60))
        precondition(drag.source(at: CGPoint(x: 375, y: 330)) == nil,
                     "a category menu must not become a header drag source")
        drag.begin(at: CGPoint(x: 100, y: 330), snapshot: snapshot, epoch: epoch, visible: visible)
        precondition(drag.lift?.guidance.contains("computer") == false,
                     "category guidance must not offer an invalid computer destination")
        drag.cancel()
        phone.space.disconnect()
    }

    @MainActor static func organizationOffline(_ phone: PhoneModel, client: Hub) async throws {
        let space = phone.space
        let key = Key(computer: "forge", session: "s-1")
        var disclosure = OfflineCategories()
        disclosure.toggle("field", in: space)
        precondition(phone.navigation(.all, "", offline: disclosure).groups[0].shown.isEmpty,
                     "online disclosure must still follow the hub")
        let target = space.selection!
        space.edit("Hello", for: target)
        await space.submit(target)
        precondition(space.blocked(target) && space.draft(target) == "Hello")
        let _: [String: String] = try await client.request("fixture/offline")
        await space.refresh()
        precondition(!space.ready && phone.navigation(.all, "").groups[0].shown.isEmpty)
        disclosure.toggle("field", in: space)
        var view = phone.navigation(.all, "", offline: disclosure)
        precondition(!view.groups[0].collapsed && view.groups[0].shown.map(\.key.orderID) == ["forge:s-2", "forge:s-1"])
        precondition(space.data.categories[0].collapsed && view.lanes.flatMap(\.rows).isEmpty)
        space.data.order.hidden = [key.orderID]
        view = phone.navigation(.all, "", offline: disclosure)
        precondition(view.groups[0].shown.map(\.key.orderID) == ["forge:s-2"], "reveal must not bypass hidden rows")
        space.data.order.hidden = []
        precondition(phone.navigation(.all, "trails", offline: disclosure).groups[0].shown.map(\.key) == [key])
        disclosure.toggle("field", in: space)
        precondition(phone.navigation(.all, "", offline: disclosure).groups[0].shown.isEmpty)
        space.data.collapsedShows = "attention"
        disclosure.toggle("field", in: space)
        precondition(phone.navigation(.all, "", offline: disclosure).groups[0].shown.count == 2)
        space.returnToList()
        phone.show(key)
        let reopened = space.selection!
        precondition(space.detail == nil && space.draft(reopened) == "Hello" && space.blocked(reopened))
        precondition(!space.canSend(reopened))
        let _: [String: String] = try await client.request("fixture/online")
        await space.refresh()
        precondition(space.ready && phone.navigation(.all, "", offline: disclosure).groups[0].shown.isEmpty)
        let _: [String: String] = try await client.request("fixture/offline")
        await space.refresh()
        precondition(phone.navigation(.all, "", offline: disclosure).groups[0].shown.isEmpty,
                     "a later outage must not replay an earlier disclosure")
        disclosure.toggle("field", in: space)
        precondition(phone.navigation(.all, "", offline: disclosure).groups[0].shown.count == 2)
        let _: [String: String] = try await client.request("fixture/online")
        let other = Hub(client.origin!, policy: .phone)
        space.beginConnection(client: other, profile: UUID())
        await space.refresh()
        let _: [String: String] = try await other.request("fixture/offline")
        await space.refresh()
        precondition(!space.ready && phone.navigation(.all, "", offline: disclosure).groups[0].shown.isEmpty,
                     "disclosure must not cross connection identities")
        phone.show(key)
        precondition(space.draft(space.selection!).isEmpty, "another profile must not inherit the draft")
        space.disconnect()
    }

    @MainActor static func organizationIntegration(_ phone: PhoneModel, client: Hub, other: Origin) async throws {
        let space = phone.space
        space.inspector = .none
        let origin = client.origin!
        let a = Key(computer: "forge", session: "s-1")
        let c = Key(computer: "atlas", session: "s-3")
        func step(_ label: String) {
            FileHandle.standardOutput.write(Data(("organization:" + label + "\n").utf8))
            precondition(readLine() == "continue", "fixture handshake failed: \(label)")
        }
        func save(_ edit: OrganizationEdit) async {
            let saved = await space.organize(edit, epoch: space.epoch, revision: space.data.categoryRevision)
            precondition(saved, space.actionError ?? "save refused")
        }
        func drop(_ item: OrganizationItem, _ destination: OrganizationDestination, visible: Set<String>? = nil) async {
            let edit = SessionOrganization.drop(item, at: destination, in: space.data,
                visible: visible ?? Set(space.data.sessions.map(\.key.orderID)))
            guard let edit else { preconditionFailure("valid organization drop was refused") }
            await save(edit)
        }
        precondition(phone.navigation(.all, "").groups[0].members.map(\.key.orderID) == ["atlas:s-3", "forge:s-2"])
        for (path, method, body) in [
            ("session-categories", "POST", Data(#"{"revision":1,"name":"Forbidden"}"#.utf8)),
            ("session-categories/field", "PATCH", Data(#"{"revision":1,"collapsed":true}"#.utf8)),
            ("settings", "PATCH", Data("{}".utf8)),
            ("session-order/forge", "PATCH", Data("{}".utf8)),
        ] {
            do {
                let _: Hub.NoContent = try await client.request(path, body: body, method: method)
                preconditionFailure("generic phone write escaped")
            } catch HubError.readOnly {}
        }
        let reader = Hub(origin, policy: .reader)
        _ = try await reader.snapshot()
        do {
            _ = try await reader.organize(.collapse("field", true), revision: space.data.categoryRevision)
            preconditionFailure("reader gained organization writes")
        } catch HubError.readOnly {}
        reader.close()
        do {
            _ = try await client.organize(.create("  FIELDWORK  "), revision: space.data.categoryRevision)
            preconditionFailure("duplicate category name was accepted")
        } catch HubError.organizationNameTaken {}
        await save(.create("Phone category"))
        let id = space.data.categories.last!.id
        let renamedDuplicate = await space.organize(.rename(id, "fieldwork"), epoch: space.epoch,
                                                    revision: space.data.categoryRevision)
        precondition(!renamedDuplicate && space.actionError == HubError.organizationNameTaken.localizedDescription)
        space.acknowledgeAction()
        await save(.rename(id, "Trips"))
        await drop(.category(id), .categoryOrder("field", after: false))
        await save(.collapse(id, true))
        await save(.collapsedShows("none"))
        await drop(.session(c), .category(id)) // Offline owner: hub-only curation.
        await drop(.session(a), .row(c, after: false))
        precondition(space.data.categories[0].sessions == ["forge:s-1", "atlas:s-3"])
        step("drag-positioned")
        await drop(.session(c), .row(a, after: false))
        await drop(.session(a), .computer("forge"))
        await drop(.session(Key(computer: "forge", session: "s-4")), .row(a, after: false),
                   visible: [a.orderID, "forge:s-4"])
        precondition(space.data.order.order["forge"] == ["forge:s-4", "forge:unknown", "forge:s-1", "forge:hidden", "forge:s-2"])
        step("phone-written")
        await space.refresh(automatic: true)
        precondition(space.data.categories.first(where: { $0.id == "field" })?.name == "Web field")
        precondition(space.data.categories.first(where: { $0.id == "field" })?.sessions.first == "forge:s-4")
        precondition(space.data.collapsedShows == "attention")
        step("web-read")
        // The web edit lands after this client has read, before its mutation.
        let oldRevision = space.data.categoryRevision
        step("category-race")
        let conflicted = await space.organize(.rename(id, "Must not overwrite"), epoch: space.epoch, revision: oldRevision)
        precondition(!conflicted && space.actionError != nil)
        precondition(space.data.categories.first(where: { $0.id == id })?.name == "Web trips")
        space.acknowledgeAction()
        let oldLane = space.data.order.order["forge"]!
        step("lane-race")
        let staleLane = await space.organize(.lane("forge", expected: oldLane, order: Array(oldLane.reversed())),
                                             epoch: space.epoch, revision: space.data.categoryRevision)
        precondition(!staleLane && space.data.order.order["forge"] == Array(oldLane.reversed()))
        space.acknowledgeAction()
        let currentLane = space.data.order.order["forge"]!
        step("unread-race")
        await save(.lane("forge", expected: currentLane, order: Array(currentLane.reversed())))
        precondition(space.data.unread.contains("forge:s-4"))
        step("uncertain")
        let uncertainSave = await space.organize(.rename(id, "Saved without reply"), epoch: space.epoch,
                                                  revision: space.data.categoryRevision)
        precondition(!uncertainSave && space.actionUncertain && space.actionError != nil)
        precondition(space.data.categories.first(where: { $0.id == id })?.name == "Saved without reply")
        let replay = await space.organize(.rename(id, "Must not replay"), epoch: space.epoch,
                                         revision: space.data.categoryRevision)
        precondition(!replay)
        step("uncertain-read")
        space.acknowledgeAction()
        await save(.delete(id))
        precondition(!space.data.categories.contains(where: { $0.id == id }))
        // A distinct profile/hub may share computer/session IDs without inheriting organization.
        let oldEpoch = space.epoch
        let persistedOrder = space.data.order.order
        space.beginConnection(client: Hub(other, policy: .phone), profile: UUID())
        await space.refresh()
        precondition(space.ready && space.data.categories.map(\.name) == ["Personal"])
        precondition(!space.data.supportsGuardedReorder)
        let otherLane = space.data.order.order["forge"]!
        let unsupported = await space.organize(.lane("forge", expected: otherLane, order: Array(otherLane.reversed())),
                                               epoch: space.epoch, revision: space.data.categoryRevision)
        precondition(!unsupported && space.actionError == HubError.organizationUnavailable.localizedDescription)
        let wrongProfile = await space.organize(.create("Must not leak"), epoch: oldEpoch, revision: space.data.categoryRevision)
        precondition(!wrongProfile)
        space.disconnect()
        // Relaunch uses server state, never a phone-local shadow list.
        let relaunched = Workspace(sample: false)
        relaunched.inspector = .none
        relaunched.beginConnection(client: Hub(origin, policy: .phone))
        await relaunched.refresh()
        precondition(relaunched.ready && relaunched.data.categories.map(\.name) == ["Web field"])
        precondition(relaunched.data.order.order == persistedOrder)
        relaunched.disconnect()
        step("finished")
    }

    @MainActor static func organizationProjection(_ phone: PhoneModel) throws {
        let space = phone.space
        let a = "forge:s-1", b = "forge:s-2"
        space.data.categories = try JSONDecoder().decode([AgenticKit.Category].self, from: Data("""
        [{"id":"field","name":"Fieldwork","collapsed":true,"sessions":["\(b)","\(a)","forge:unknown"]}]
        """.utf8))
        var view = phone.navigation(.all, "")
        precondition(view.groups.map(\.id) == ["field"])
        precondition(view.groups[0].members.map(\.key.orderID) == [b, a])
        precondition(view.groups[0].shown.map(\.key.orderID) == [a])
        precondition(view.lanes.flatMap(\.rows).isEmpty)
        view = phone.navigation(.all, "trails")
        precondition(!view.groups[0].collapsed && view.groups[0].shown.map(\.key.orderID) == [a])
        space.data.collapsedShows = "none"
        precondition(phone.navigation(.all, "").groups[0].shown.isEmpty)
        space.data.settings = try JSONDecoder().decode(HubSettings.self, from: Data(
            #"{"profileId":"synthetic","revision":1,"values":{"sessionSort":"name"}}"#.utf8))
        precondition(phone.navigation(.all, " ").groups[0].members.map(\.key.orderID) == [a, b])
        space.data.order.hidden = [a]
        precondition(phone.navigation(.all, "").groups[0].members.map(\.key.orderID) == [b])
        precondition(phone.navigation(.working, "").groups[0].shown.map(\.key.orderID) == [b])
        space.data.order.showHidden = true
        precondition(phone.navigation(.unread, "").groups[0].shown.map(\.key.orderID) == [a])
        let order = ["forge:unknown", a, "forge:hidden", b, "forge:retained"]
        precondition(SessionOrganization.reorder(order, active: b, over: a, visible: [a, b]) ==
                     ["forge:unknown", b, "forge:retained", a, "forge:hidden"])
        precondition(SessionOrganization.reorder(order, active: b, over: "missing", visible: [a, b]) == order)
        space.disconnect()
    }
}
