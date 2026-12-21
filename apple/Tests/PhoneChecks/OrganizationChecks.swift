@testable import AgenticKit
import Foundation
@testable import PhoneUI

extension PhoneChecks {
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
        await save(.categoryIndex(id, 0))
        await save(.collapse(id, true))
        await save(.collapsedShows("none"))
        await save(.move(c, category: id, index: nil)) // Offline owner: hub-only curation.
        await save(.move(a, category: id, index: 0))
        precondition(space.data.categories[0].sessions == ["forge:s-1", "atlas:s-3"])
        await save(.move(c, category: id, index: 0))
        await save(.move(a, category: nil, index: nil))
        let lane = space.data.order.order["forge"]!
        let reordered = SessionOrganization.reorder(lane, active: "forge:s-4", over: a.orderID,
                                                    visible: [a.orderID, "forge:s-4"])
        await save(.lane("forge", expected: lane, order: reordered))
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
