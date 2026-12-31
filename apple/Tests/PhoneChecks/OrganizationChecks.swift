@testable import AgenticKit
import Foundation
@testable import PhoneUI

extension PhoneChecks {
    @MainActor static func forkMovement(settings: HubSettings) throws {
        let rows = try ["P","X","Y","Z","C"].map { id in
            var json: [String: Any] = ["id":id, "title":id, "computerId":"forge", "computerName":"Studio",
                                       "cwd":"/trail", "status":"idle", "messages":[], "updatedAt":"now"]
            if id == "C" { json["forkedFrom"] = ["sessionId":"P"] }
            return try JSONDecoder().decode(Session.self, from: JSONSerialization.data(withJSONObject: json))
        }
        let raw = rows.map(\.key.orderID)
        var snapshot = Workspace(sample: false).data
        snapshot.settings = settings
        snapshot.sessions = rows
        snapshot.order.order["forge"] = raw
        snapshot.supportsGuardedReorder = true
        snapshot.categoryRevision = 1
        let display = SessionForkRow.display(rows)
        let byID = Dictionary(uniqueKeysWithValues: rows.map { ($0.key.orderID, $0) })
        for grouped in [false, true] {
            snapshot.categories = grouped ? [.init(id:"walk", name:"Walk", collapsed:false, sessions:raw)] : []
            let drag = OrganizationDrag()
            drag.viewport = CGRect(x:0, y:0, width:360, height:350)
            drag.measure(grouped ? .category("walk") : .computer("forge"), drag.viewport)
            for (offset, row) in display.enumerated() {
                drag.measure(.session(row.id), CGRect(x:0, y:offset * 60, width:360, height:60))
            }
            drag.begin(at: CGPoint(x:130,y:150), snapshot:snapshot, epoch:UUID(), visible:Set(raw))
            drag.update(CGPoint(x:130,y:90))
            let step = SessionOrganization.step(.session(rows[1].key), by:-1, in:snapshot, visible:Set(raw), display:display)
            for operation in [drag.hover?.edit, step] {
                var saved = raw
                switch operation {
                case .lane(_, let expected, let next): precondition(expected == raw); saved = next
                case .move(_, _, let index?): saved.insert(saved.remove(at: 1), at: index)
                default: preconditionFailure("representable move refused")
                }
                let shown = SessionForkRow.display(saved.compactMap { byID[$0] }).map(\.session.id)
                precondition(shown == ["X","P","C","Y","Z"], "wrong projected move \(shown)")
            }
            precondition(drag.hover?.anchor == .session(rows[0].key) && drag.hover?.after == false)
            drag.measure(.session(rows[0].key), nil)
            precondition(drag.hover == nil, "offscreen family marker still allowed a drop")
            if !grouped {
                var lagging = snapshot
                lagging.order.order["forge"] = Array(raw.dropLast())
                precondition(SessionOrganization.drop(.session(rows[1].key), at: .row(rows[0].key, after: false),
                             in: lagging, visible: Set(raw)) == nil, "unlisted visible child moved without a marker")
            }
        }
    }

    private static func familyTransfers(settings: HubSettings) throws {
        func row(_ id: String, _ parent: String? = nil, computer: String = "forge") throws -> Session {
            var json: [String: Any] = ["id": id, "title": id, "computerId": computer, "computerName": "Studio",
                                       "cwd": "/trail", "status": "idle", "messages": [], "updatedAt": "now"]
            if let parent { json["forkedFrom"] = ["sessionId": parent] }
            return try JSONDecoder().decode(Session.self, from: JSONSerialization.data(withJSONObject: json))
        }
        let parent = try row("P"), child = try row("C", "P"), grandchild = try row("G", "C")
        let peer = try row("X"), target = try row("Y")
        let family = [parent.key, child.key, grandchild.key]
        var data = Snapshot()
        data.settings = settings
        data.sessions = try [child, target, parent, peer, grandchild, row("other", "P", computer: "atlas"), row("away", "P")]
        data.categoryRevision = 1
        data.categories = [
            .init(id: "from", name: "From", collapsed: false, sessions: ["forge:C","forge:X","forge:P","atlas:other","forge:G"]),
            .init(id: "to", name: "To", collapsed: false, sessions: ["forge:Y"]),
            .init(id: "away", name: "Away", collapsed: false, sessions: ["forge:away"])
        ]
        let visible = Set(data.sessions.map(\.key.orderID))
        for key in family {
            let move = SessionOrganization.drop(.session(key), at: .category("to"), in: data, visible: visible)
            precondition(move == .move(family, category: "to", index: nil))
            let back = SessionOrganization.drop(.session(key), at: .computer("forge"), in: data, visible: visible)
            precondition(back == .move(family, category: nil, index: nil))
            let insert = SessionOrganization.drop(.session(key), at: .row(target.key, after: false), in: data, visible: visible)
            precondition(insert == .move(family, category: "to", index: 0))
        }
        let hidden = visible.subtracting([child.key.orderID])
        precondition(SessionOrganization.drop(.session(parent.key), at: .category("to"), in: data, visible: hidden) ==
                     .move(family, category: "to", index: nil), "A hidden intermediate fork detached its descendants")
        let step = SessionOrganization.step(.session(parent.key), by: -1, in: data, visible: visible)
        precondition(step == .move([parent.key], category: "from", index: 1),
                     "VoiceOver must move the projected family without changing its membership")
        var rejoining = data
        rejoining.categories = [data.categories[0], .init(id: "to", name: "To", collapsed: false,
                                                        sessions: ["forge:Y", "forge:away"])]
        let reunited = SessionOrganization.placement(child.key, over: target.key, after: false,
                                                      in: rejoining, visible: visible)
        precondition(reunited?.edit == .move(family, category: "to", index: 0) && reunited?.slot.marker == target.key,
                     "An existing fork in the destination blocked the rest of its family")
        let sibling = try row("S", "P")
        var filtered = data
        filtered.sessions.append(sibling)
        filtered.categories[0] = .init(id: "from", name: "From", collapsed: false,
                                       sessions: ["forge:P", "forge:C", "forge:G", "forge:S"])
        let insertion = SessionOrganization.placement(grandchild.key, over: target.key, after: true,
                                                      in: filtered, visible: hidden.union([sibling.key.orderID]))
        precondition(insertion?.edit == .move(family + [sibling.key], category: "to", index: 1),
                     "Hiding a parent can reorder visible forks but must not block a row drop")
        data.settings = try JSONDecoder().decode(HubSettings.self, from: Data(
            #"{"profileId":"synthetic","revision":1,"values":{"sessionSort":"name"}}"#.utf8))
        precondition(SessionOrganization.categorize(child.key, into: "to", in: data) ==
                     .move(family, category: "to", index: nil), "The menu works with non-custom sorts")
    }

    @MainActor static func organizationDrag(_ phone: PhoneModel) throws {
        var snapshot = phone.space.data
        guard let settings = snapshot.settings else { preconditionFailure("Missing fixture settings") }
        try forkMovement(settings: settings)
        try familyTransfers(settings: settings)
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
        precondition(drop(.session(a), .row(b, after: false)) == .move([a], category: "field", index: 2),
                     "same-category drop takes the target's slot, preserving unlisted keys")
        precondition(drop(.session(b), .row(a, after: true)) == .move([b], category: "field", index: 0))
        precondition(drop(.session(a), .category("empty")) == .move([a], category: "empty", index: nil),
                     "empty/collapsed category accepts a session")
        precondition(drop(.session(a), .computer("atlas")) == nil, "never migrate a session")
        precondition(drop(.session(a), .computer("forge")) == .move([a], category: nil, index: nil),
                     "remove membership without changing the saved computer slot")
        precondition(drop(.category("field"), .categoryOrder("third", after: true)) == .categoryIndex("field", 2))
        precondition(drop(.category("third"), .categoryOrder("field", after: false)) == .categoryIndex("third", 0))
        precondition(drop(.category("field"), .categoryOrder("field", after: true)) == nil)
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false,
                                       sessions: [b.orderID, "forge:unknown"])
        precondition(drop(.session(a), .row(b, after: false)) == .move([a], category: "field", index: 0))
        precondition(drop(.session(a), .row(b, after: true)) == .move([a], category: "field", index: 1))
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [])
        snapshot.order.order["forge"] = ["forge:prefix", a.orderID, "forge:hidden", b.orderID, "forge:tail"]
        let editor = OrganizationDrag(isEditor: true)
        editor.viewport = CGRect(x: 0, y: 0, width: 360, height: 216)
        editor.measure(.computer("forge"), editor.viewport)
        editor.measure(.session(a), CGRect(x: 0, y: 0, width: 360, height: 64))
        editor.measure(.session(b), CGRect(x: 0, y: 72, width: 360, height: 64))
        editor.begin(at: CGPoint(x: 100, y: 32), snapshot: snapshot, epoch: UUID(), visible: visible)
        editor.update(CGPoint(x: 100, y: 74))
        precondition(editor.hover?.anchor == .session(b))
        editor.update(CGPoint(x: 100, y: 70))
        precondition(editor.hover?.anchor == .session(b), "Edge scrolling lost the drop in the editor's row spacing")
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
        let missingSettings = OrganizationCapture(snapshot, epoch: phone.space.epoch)
        precondition(drop(.session(a), .row(b, after: true)) == nil, "Unavailable settings enabled drag")
        precondition(SessionOrganization.step(.session(a), by: 1, in: snapshot, visible: visible) == nil,
                     "Unavailable settings enabled VoiceOver reordering")
        precondition(SessionOrganization.categorize(a, into: "field", in: snapshot) != nil,
                     "Missing sort must not block the category menu")
        snapshot.settings = settings
        precondition(!missingSettings.matches(snapshot, epoch: phone.space.epoch),
                     "An editor with no settings missed recovery to the default custom sort")
        snapshot.sessions[1].forkedFrom = .init(sessionId: a.session)
        precondition(drop(.session(b), .row(a, after: false)) == nil, "fork ancestors cannot be reordered")
        snapshot.sessions[1].forkedFrom = nil
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [a.orderID])
        precondition(SessionOrganization.step(.session(b), by: -1, in: snapshot, visible: visible) == nil,
                     "VoiceOver lane movement must not file a session into its categorized neighbour")
        snapshot.categories[0] = .init(id: "field", name: "Fieldwork", collapsed: false, sessions: [b.orderID])
        snapshot.sessions[1].forkedFrom = .init(sessionId: a.session)
        precondition(drop(.session(b), .row(a, after: false)) == .move([b], category: nil, index: nil),
                     "a parent in another section does not block returning a fork to its computer")
        snapshot.categories[1] = .init(id: "empty", name: "Later", collapsed: true, sessions: [a.orderID])
        precondition(drop(.session(b), .row(a, after: true)) == .move([b], category: "empty", index: 1),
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
        precondition(drag.hover?.edit == .move([a], category: "empty", index: nil))
        let original = phone.space.data
        snapshot.order.hidden = [b.orderID]
        drag.cancel()
        drag.begin(at: CGPoint(x: 100, y: 30), snapshot: snapshot, epoch: phone.space.epoch, visible: [a.orderID])
        drag.update(CGPoint(x: 100, y: 330))
        phone.space.data = snapshot
        phone.space.data.sessions[1].status = "waiting"
        precondition(phone.space.filtered(.all, "").contains { $0.key == b })
        drag.finish(space: phone.space) { preconditionFailure("Saved against obsolete visible rows") }
        precondition(drag.issue != nil, "Becoming visible during a drag must invalidate the drop")
        phone.space.data = original
        snapshot.order.hidden = nil
        drag.issue = nil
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

    @MainActor static func organizationCurrentHub(_ phone: PhoneModel, client: Hub) async throws {
        let space = phone.space
        let revision = space.data.categoryRevision
        precondition(revision == 1 && !space.data.supportsGuardedReorder)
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
        let reader = Hub(client.origin!, policy: .reader)
        _ = try await reader.snapshot()
        do {
            _ = try await reader.organize(.collapse("field", true), revision: space.data.categoryRevision)
            preconditionFailure("reader gained organization writes")
        } catch HubError.readOnly {}
        reader.close()
        let lane = space.data.order.order["forge"]!
        let unsupported = await space.organize(.lane("forge", expected: lane, order: Array(lane.reversed())),
                                               epoch: space.epoch, revision: revision)
        precondition(!unsupported && space.organizationError == HubError.organizationUnavailable.localizedDescription)
        let saved = await space.organize(.collapse("field", true), epoch: space.epoch, revision: revision)
        precondition(saved && space.data.categories.first?.collapsed == true && space.data.categoryRevision == 2)
        let uncertain = await space.organize(.collapse("field", false), epoch: space.epoch, revision: 2)
        precondition(!uncertain && !space.actionUncertain && space.organizationNeedsReview,
                     "unknown category write blocked unrelated responses")
        let repeated = await space.organize(.collapse("field", false), epoch: space.epoch, revision: 2)
        precondition(!repeated)
        let reviewed = await space.reviewOrganization(epoch: space.epoch)
        precondition(reviewed && !space.organizationNeedsReview && space.organizationError == nil)
        let stale = await space.organize(.collapse("field", false), epoch: space.epoch, revision: revision)
        precondition(!stale && space.data.order.order["forge"] == lane)
        let previous = phone.profiles.active.id
        phone.pick(phone.profiles.items[1].id)
        let wrongProfile = await phone.space.organize(.create("Must not leak"), epoch: space.epoch, revision: revision)
        precondition(!wrongProfile && phone.space !== space)
        phone.pick(previous)
        precondition(phone.space === space && space.data.categories.first?.collapsed == true)
    }

    @MainActor static func organizationProjection(_ phone: PhoneModel) throws {
        let space = phone.space
        let settings = space.data.settings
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
        space.data.settings = settings
        space.data.categories = []
        space.data.supportsGuardedReorder = true
        space.data.order.order["forge"] = order
        let first = Key(computer: "forge", session: "s-1"), second = Key(computer: "forge", session: "s-2")
        let edit = SessionOrganization.step(.session(second), by: -1, in: space.data, visible: [a, b])
        precondition(edit == .lane("forge", expected: order, order: ["forge:unknown", b, "forge:retained", a, "forge:hidden"]))
        precondition(SessionOrganization.placement(first, over: second, after: true, in: space.data, visible: [a]) == nil)
        space.disconnect()
    }
}
