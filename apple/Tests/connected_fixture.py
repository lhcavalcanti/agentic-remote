"""Exercise the real connected windows without a user profile, credentials or a writable server."""
from pathlib import Path
import json
import os
import re
import subprocess
import sys
import tempfile
import threading
from urllib.parse import parse_qs, urlparse
from fixture import Handler, ThreadingHTTPServer, base, machine, session, message

root = Path(__file__).resolve().parents[1]
preview = root / ".build/preview5/Agentic Remote.app"
studio = dict(machine, name="Studio", registrationId="reg-1", version="3.8.20", isLocal=True, providers=[
    dict(id="copilot", available=True, terminalBacked=True, supportsBackgroundTasks=True, supportsSteering=True,
         supportsSideQuestions=True, supportsLaunchIdentity=True),
    dict(id="claude", available=True)])
atlas = dict(studio, id="atlas", name="Atlas", registrationId="reg-2", isLocal=False, lifecycleGeneration="gen-2")
home = "/home/demo"
project = home + "/work/field-notes"
qa_table = "| Heading | Result |\n|---|---|\n| Field | " + "long text " * 22 + "|\n"
tall_reply = "".join(
    f"### Segment {n}: trail inspection\n\n"
    f"Review **route {n}** from the lake to the ridge. The last handover used cached directions. "
    "Confirm that both patrols have the same offline map version before departure.\n\n"
    "- Mark the date and weather.\n- Return the keys after check-in.\n\n"
    f"> Handoff {n}: repeat the safety briefing in the crew's language.\n\n"
    f"```swift\nlet section = {n}\n```\n\n" for n in range(1, 37)
) + "## Local mode\n\n```mermaid\nsequenceDiagram\n Phone->>Mac: Ready\n Mac-->>Phone: Yes\n```\n\n" + qa_table
stage_table = ("| Stage | Procedure |\n| --- | --- |\n| A | " +
               "Open the gate only after the driver confirms the road is clear. " * 3 +
               "END |\n| B | Return to base. |\n")
repeat_prompt = "Which route is open?"


def follow_messages(server, oracle):
    turns = [dict(message, id="intro", role="user", content="Review the route."),
             dict(message, id="guide", content=tall_reply)]
    if server.step >= 1:
        turns.append(dict(message, id="remote", role="user", content=repeat_prompt, source="voice" if oracle else "typed"))
    if server.step >= 2:
        turns.append(dict(message, id="remote-reply", content="The field guide is ready."))
    if server.step >= 3:
        turns.append(dict(message, id="duplicate", role="user", content=repeat_prompt))
    turns.extend(server.local_turns[oracle])
    if server.step >= 4:
        turns.append(dict(message, id="following", content="The northern trail is open.\n\nCheck for ice."))
    if oracle and server.step >= 5:
        turns.append(dict(message, id="confirm", content="Close the map review session on the west trail production host?",
                          confirmation=dict(state="pending", kind="close-session", computerId="forge",
                                            sessionId="s-1", title="Map review session on the west trail production host")))
    if oracle and server.step >= 6:
        turns.append(dict(message, id="more", content="More field notes arrived. " * 24))
    if oracle and server.step >= 7:
        turns.append(dict(message, id="new-remote", role="user", content="Send the last field notes."))
    return turns


def interval_messages(step):
    first = dict(message, id="m0", role="user", content="First endpoint.")
    last = dict(first, id="last-endpoint", content="Last endpoint.")
    if step <= 5 or step >= 16:
        result = "diff --git a/guide b/guide\n-old\n" + "\n".join(f"+line {i}" for i in range(24))
        if step >= 16:
            result = "diff --git a/map b/map\n-" + ("first" if step == 16 else "second") + "\n+ready"
        tool = dict(message, id=f"tool:waiting-{min(step, 4)}", role="activity", activityKind="tool",
                    activityStatus="completed", content="Edit · Map" if step >= 18 else "Edit · Guide",
                    activityResult="Replaced." if step == 5 else result)
        return [first, tool, last]
    repeated = "Trail north."
    pair = [repeated, repeated, "End."]
    def patch(line):
        return [f"```diff\n-prefix\n+🌲 café {line}\n+tail\n```", "After patch."]
    revisions = [pair, pair[1:], pair, pair[1:] + ["Added."], pair, pair + ["Added."],
                 patch("trail"), patch("Trail"), patch("trail"), patch("trails")]
    return [first, dict(message, id="pending-middle", content="\n\n".join(revisions[step - 6])), last]


def anchor_messages(step):
    original, edited = "Trail north.", "Trail west."
    identical = [original, original, "Last note."]
    shared = [original, "Trail east.", "Last note."]
    stable = [original, "Fixed end.", "Last note."]
    grown = ["Trail north. More.", "Fixed end.", "Last note."]
    fence = "```sh\ntrail check\n```"
    # Bare clicks and existing selections see the same revisions.
    sequences = [(shared, shared[1:]), (identical, identical[1:]),
                 (shared, [edited, "Last note."]), (stable, stable[:2]),
                 (identical, [original, "Last note.", "Added."]),
                 (shared, [edited, "Last note.", "Added."]),
                 (shared, shared + ["Added."], [edited, "Last note.", "Added."]),
                 (stable, grown, grown[:2])]
    for boundary in [fence, "## Trail north.", "---", "| Path |\n| --- |\n| Cedar |"]:
        sequences.append(([original, original, boundary], [original, boundary, original]))
    sequences.append(([f"1. {original}\n2. {original}\n3. Check gear."],
                      [f"1. {original}\n2. Check gear.\n3. {original}"]))
    fenced = [original, original, fence]
    sequences.extend([(fenced, fenced + [original]),
                      (fenced, [original, "```sh\ntrail save\n```", original, fence]),
                      (identical + ["---"], [original, "---", original, "Last note.", "---"])])
    pair = [original, fence]
    sequences.extend([(fenced, pair + pair),
                      (pair + [original, "Last note."], [original, "Last note."] + pair),
                      (pair + pair, pair),
                      ([original, original, "---"], [original, "---", original, "---"]),
                      (pair + shared + ["Fixed end."], shared + ["Fixed end."] + pair),
                      (pair + [original, "Last note."], pair + [original, "Changed note."]),
                      ([original, original], [original, original + " More."]),
                      (pair + pair + ["Last note."], pair + ["Last note."] + pair),
                      (pair + pair, [original] + pair),
                      (fenced + ["Last note."], pair + pair + ["Changed note."]),
                      (identical, [edited, "Unrelated addition.", "Last note."]),
                      (fenced, [original, original + " More.", fence]),
                      ([original, original + " More.", "Last note."], [original + " More. Again.", original]),
                      ([original, original, original + " More."], [original + " More. Again."] * 2),
                      (identical + [original], identical),
                      (pair + pair, [original, "Inserted.", fence, original])])
    b, c = "Camp B.", "Camp C."
    context = pair + [original, b, c]
    sequences.extend([(context + [b], context + [c]),
                      (context + [c], context + [b]),
                      (context + [b, c], context + [c, c]),
                      (context + [b, b, c], context + [b, c, c]),
                      ([original, original, b, c, b], [original, original, b, c, c]),
                      ([original, original, original], [original, original, c]),
                      ([original, original], [original, original + "\n==="]),
                      ([original, original], [original, "## " + original]),
                      (pair + [b, fence] + pair, pair + pair + [b, fence]),
                      (pair + pair + [b, fence], pair + [b, fence] + pair)])
    # Deleting through a later owner and appending can look like a tail edit.
    longer_fence = "```sh\ntrail check\ntrail save\n```"
    sequences.extend([(pair + pair, pair + [original, original]),
                      (pair + pair, [original + " More.", fence, original, original]),
                      (identical + [original, original], identical + [original]),
                      (identical, [original, "Last note. More.", original]),
                      (pair + pair, pair + [original, longer_fence]),
                      ((pair + [b]) * 2, pair + [b, original, fence, c]),
                      (pair + [original, "```sh\ntrail check"], pair + [original, longer_fence]),
                      (pair + pair, pair + pair + [c]),
                      ([original, "Map.", original, "> Note"], [original, "> Note more", original, "> Note"]),
                      (pair + [original, "```sh\ntrail check"], [original, longer_fence] + pair)])
    before, east = "Before.", "Trail east."
    sequences.extend([([original, b], [grown[0], c]),
                      ([original, east], [grown[0], c]),
                      ([original, b], [grown[0], original]),
                      ([original, east, fence], [east + " More.", fence, east, fence]),
                      ([before, original, original, fence], [original, original, fence, original, fence]),
                      ([before, original, original, fence], [before, original, fence, original, fence]),
                      ([before, original, b], ["Updated before.", grown[0], c]),
                      ([before, original, b], [original, grown[0], c]),
                      ([original, "Tra"], [grown[0], c]),
                      ([original, b], [grown[0], "Tra"]),
                      ([original, east], [grown[0], c])])
    second = [original, fence, original, "End."]
    sequences.extend([([original, east], [east + " More.", east]),
                      (second, ["Intro one.", "Intro two.", original, fence, "End."]),
                      ([original, b], ["Trail north and check in.", c]),
                      ([east, original], [b, east + " More."]),
                      (second, [grown[0], fence, original, "End."]),
                      ([east, original, b], [before, "Trail east and check in.", c]),
                      ([original, east], ["Trail east and check in.", east]),
                      (second, [before, fence, original, "End."])])
    for moved in (grown[0], grown[0] + " Again."):
        sequences.append(([grown[0], fence, original, "End."], ["Intro one.", "Intro two.", moved, fence, "End."]))
    reference = ["[Map][ref]", "Map"]
    server = "Use the build server."
    instructions = [server, fence, "Use the old map."]
    shorter = "Trail north"
    route = [shorter, fence, original, b]
    sequences.extend([(reference, reference + ["[ref]: https://example.invalid/map"]),
                      (reference, ["Map", "Map"]),
                      (instructions, [server, fence, "Use the bold map."]),
                      (instructions, ["Intro", fence, server]),
                      (instructions, [server, fence, server]),
                      (instructions, [server, fence, server + " More."]),
                      (route, ["Intro", fence, shorter, c]),
                      (route, [shorter, fence, shorter, c])])
    revisions = [paragraphs for sequence in sequences for paragraphs in sequence * 2]
    return [dict(message, id="m0", role="user", content="First endpoint."),
            dict(message, id="pending-middle", content="\n\n".join(revisions[step - 1])),
            dict(message, id="last-endpoint", role="user", content="Last endpoint.")]


def uneven_table(label):
    return (f"| {label} | " + "Review notes " * 9 + "| Count |\n|:---|:---:|---:|\n"
            "| Map | " + "long text " * 22 + "| **123** |\n"
            "| Gate | `A-01` | 8 |\n"
            "| Creek | " + "check the bridge " * 9 + "| 42 |\n")

def activity_messages():
    def call(key, content, duration, kind="tool", status="completed", group=None):
        return dict(message, id="tool:" + key, role="activity", content=content, activityKind=kind,
                    activityStatus=status, activityDurationMs=duration, activityGroupId=group)
    return [
        dict(message, id="first", content="The trail map is ready.\n\nThe route is clear.\n\n### Next steps\n\nPack water and a jacket."),
        call("a", "Bash", 3000), call("a2", "Bash", 1200), call("a3", "Edit", 500),
        call("b", "Skill (map review)", 100, "skill"),
        call("c", "Read", 1200), call("c2", "Read", 400), call("c3", "Bash", 700, status="failed"),
        call("d", "Skill (trail checklist)", 200, "skill"),
        call("e", "Edit", 2400), call("e2", "Edit", 900), call("e3", "Read", 800),
        call("f", "Skill (release notes)", 100, "skill"),
        call("g", "Skill (field guide)", 1000, "skill"),
        call("i", "Read · Route notes", 300, group="tool:g"), call("j", "Read · Departure list", 600, group="tool:g"),
        dict(message, id="last", content="The review is complete."),
        call("wrap", "Skill (check the equipment list, map and route conditions on the eastern ridge)", 100, "skill"),
        call("live", "Bash", 600), call("live2", "Read · Checking the map", 0, status="running")
    ]


rows = [dict(session, id=f"s-{i}", title=title, computerName=host["name"], computerId=host["id"],
             status=status, cwd=project if i < 4 else home + "/work/trailhead",
             provider="claude" if i in (3, 4) else "copilot", executionMode="tmux" if i == 3 else "sdk",
             updatedAt=f"2026-12-18T{19-i}:15:00Z",
             runtime=dict(allowAllPermissions=i == 1, mode="interactive", model="Field model",
                          contextTokens=32160, contextTokenLimit=128000),
             pendingUserInput=dict(question="Use the cached trail data?") if status == "waiting" else None)
        for i, (title, host, status) in enumerate([
            ("Plan the knowledge workspace", studio, "idle"), ("Review session recovery", studio, "waiting"),
            ("Draft the weekly summary", studio, "idle"), ("Approve the document import", atlas, "waiting"),
            ("Check handbook links", atlas, "running"), ("Sketch the next handoff", atlas, "idle")], 1)]

navigation_rows = rows + [dict(rows[5 if n == 12 else 0], id=f"s-{n}", title=title)
                          for n, title in enumerate(["Review native navigation", "Private notes", "Map the creek crossing",
                                                     "Update the guide", "Prepare field notes", "Check the forecast"], 7)]


class Connected(Handler):
    def refuse(self):
        self.server.errors.append("unexpected mutation: " + self.command)
        self.reply(dict(uncertainDelivery=False), 405)

    do_DELETE = do_PATCH = refuse

    def do_PUT(self):
        s = self.server
        if s.navigation and self.path == "/api/last-opened-session":
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            s.writes.append((body["computerId"], body["sessionId"]))
            return self.reply(dict(lastOpened=dict(body, openedAt=session["updatedAt"])))
        if not s.workspace or self.path != "/api/last-opened-session":
            return self.refuse()
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.check(body["computerId"] == "forge" and body["sessionId"] in ("s-3", "s-1"), "wrong session navigation")
        if body["sessionId"] == "s-3":
            s.away.set()
        self.reply(dict(lastOpened=dict(body, openedAt=session["updatedAt"])))

    def do_POST(self):
        if self.server.navigation and self.path == base + "/s-1/messages":
            self.common()
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.check(body == dict(content="Keep the conversation close while I read our field guide.", enqueue=False),
                       "wrong recalled message")
            self.server.writes.append("recall")
            self.check(self.server.away.wait(8), "no roster read while recalled send pending")
            if self.server.round_trip:
                return self.reply({}, 502)
            return self.reply(dict(uncertainDelivery=False), 409)
        if not self.server.keys:
            return self.refuse()
        self.common()
        s = self.server
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if s.workspace:
            if self.path != base + "/s-1/ask":
                return self.refuse()
            self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "missing pairing")
            s.writes.append(body)
            if len(s.writes) == 1:
                self.check(s.away.wait(8), "no session change while pending")
                return self.reply(dict(answer="**Cedar Loop** is the easiest: 3.5 km and just 45 m of climbing."))
            if len(s.writes) == 2:
                return self.reply(dict(uncertainDelivery=False), 400)
            if len(s.writes) == 3:
                return self.reply(dict(answer="Bring water, a **rain layer** and a saved copy of the trail map."))
            if len(s.writes) == 4:
                return self.reply(dict(answer="Download the trail map from the field guide."))
            if len(s.writes) == 6:
                return self.reply(dict(answer="Bring a rain jacket."))
            return self.reply(dict(answer="Check the forecast before leaving."))
        if s.follow:
            oracle = self.path == "/api/manager/messages"
            self.check(oracle or self.path == base + "/s-1/messages", "unexpected follow request")
            self.check(body == (dict(content=repeat_prompt, answerOnly=True) if oracle else
                                dict(content=repeat_prompt, enqueue=False)), "wrong follow payload")
            accepted = dict(message, role="user", id="local", **body)
            s.local_turns[oracle].append(accepted)
            s.writes.append(self.path)
            return self.reply(dict(message=accepted) if oracle else dict(session=rows[0]))
        if self.path == "/api/manager/messages":
            s.writes.append((body.get("content"), body.get("answerOnly")))
            return self.reply(dict(message=dict(message, role="user", **body)))
        self.check(self.path == base + "/s-1/messages", "unexpected request")
        self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "missing pairing")
        self.check(bool(body.get("deliveryId")) == body.get("enqueue"), "identified delivery used outside explicit queue")
        self.check("replaceTerminalDraft" not in body, "sdk used terminal replacement")
        s.writes.append((body.get("content"), body.get("enqueue")))
        if body.get("enqueue"):
            return self.reply(dict(session=rows[0], receipt=dict(deliveryId=body.get("deliveryId"), state="queued", sessionId="s-1")))
        if s.pointer:
            return self.reply(dict(session=dict(rows[0], status="running", revision=11, foregroundTurnActive=False)))
        return self.reply(dict(session=rows[0]))

    def do_GET(self):
        url = urlparse(self.path)
        path = url.path
        s = self.server
        s.reads.add(path)
        if path == "/api/events":
            return self.reply({}, 404)
        if s.workspace and path == "/fixture/knowledge/wait":
            return self.reply({}, 200 if s.opening.wait(5) else 408)
        if s.workspace and path == "/fixture/knowledge/release":
            s.release_file.set()
            return self.reply({})
        if s.workspace and path.startswith("/fixture/settings/"):
            self.check(not self.headers.get("Authorization") and not self.headers.get("Cookie"), "fixture credentials")
            s.settings_phases.append(path.removeprefix("/fixture/settings/"))
            return self.reply({})
        self.common()
        if s.navigation:
            if path == "/api/sessions":
                if "recall" in s.writes:
                    s.away.set()
                return self.reply(dict(sessions=navigation_rows, answeredComputerIds=["forge","atlas"],
                                       pairingGenerations={"forge": "gen-1", "atlas": "gen-2"}))
            if path == "/api/session-order":
                return self.reply(dict(sessionOrder=dict(revision=1, unread=["atlas:s-6"], hidden=["forge:s-8","atlas:s-4"],
                    order={"forge":["forge:s-10", "forge:s-11", "forge:s-9"]})))
            if path == "/api/session-categories":
                return self.reply(dict(sessionCategories=dict(revision=7, collapsedShows="attention-unread", categories=[
                    dict(id="launch", name="Expedition", collapsed=False, sessions=["atlas:s-5","forge:s-3"]),
                    dict(id="review", name="Review", collapsed=True, sessions=[
                        "forge:s-8","atlas:s-6","forge:s-2","forge:s-7","forge:s-1","atlas:s-4"])])))
            for row in navigation_rows:
                route = "/api/computers/" + row["computerId"] + "/sessions/" + row["id"]
                if path == route and row["id"] != "s-1":
                    self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive read")
                    return self.reply(dict(session=dict(row, messages=[dict(message, content="Field guide updated.") ])))
                if path == route + "/tasks":
                    return self.reply(dict(supported=True, tasks=[], runningCount=0))
        if s.workspace and path == base + "/s-3":
            return self.reply(dict(session=rows[2]))
        phase = s.settings_phases[-1] if s.settings_phases else None
        if s.workspace:
            if path == "/api/schedules":
                return self.reply(dict(schedules=[]))
            # Reads, including the background poll's extra catalog fetch, never advance the fixture.
            if path == "/api/settings" and phase in ("schedule503", "folders503", "repaired503"):
                return self.reply({}, 503)
            if path == "/api/settings" and phase == "schedule404":
                return self.reply({}, 404)
            if path == "/api/sessions" and phase == "offline":
                return self.reply({}, 503)
            if phase == "removed":
                if path == "/api/computers":
                    return self.reply(dict(computers=[studio]))
                if path == "/api/sessions":
                    return self.reply(dict(sessions=[row for row in rows if row["computerId"] == "forge"],
                                           answeredComputerIds=["forge"], pairingGenerations={"forge": "gen-1"}))
            repaired = phase in ("repaired", "repaired503", "newProfile", "partialMatched", "afterMatch", "returned")
            partial = phase in ("partial", "partialReview", "partialMatched")
            if path == "/api/sessions" and (partial or phase in ("mixed", "folders") or repaired):
                generation = "changed" if repaired or phase in ("mixed", "folders") else "gen-2"
                return self.reply(dict(sessions=rows, answeredComputerIds=["forge"] if partial else ["forge", "atlas"],
                                       pairingGenerations={"forge": "gen-1", "atlas": generation}))
            if path == "/api/computers" and repaired:
                return self.reply(dict(computers=[studio, dict(atlas, lifecycleGeneration="changed")]))
            if path == "/api/knowledge/roots" and "recovered" in s.settings_phases:
                return self.reply(dict(roots=[]))
        # Advance the synthetic timeline only on the probe's explicit history read, never on a poll.
        if (s.follow or s.selection) and path == "/api/closed-sessions":
            s.step += 1
            return self.reply(dict(sessions=[]))
        if s.selection and path == base + "/s-1/messages":
            self.check(parse_qs(url.query) == dict(before=["3"], beforeId=["m0"], limit=["100"]), "wrong page")
            return self.reply(dict(messagesStart=0, messagesTotal=7, messages=[
                dict(message, id="old", role="user", content="**First**\n" + "earlier\n" * 340 + "  END\n"),
                dict(message, id="control", role="user", appGenerated=True, content="Generated context"),
                dict(message, id="diff", content="---\n\n```diff\n@@ -1 +1 @@\n-old\n+new\n" +
                     "".join(f"+extra {i}\n" for i in range(100)) + "```")]))
        if s.follow:
            if path == base + "/s-1":
                self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive read")
                return self.reply(dict(session=dict(rows[0], messages=follow_messages(s, False))))
            if path == "/api/manager":
                streaming = dict(messageId="live", content="The guide is updating.") if s.step == 2 else None
                return self.reply(dict(available=True, status="idle", streaming=streaming, messages=follow_messages(s, True)))
        if s.pointer:
            jobs = [dict(id=ident, type="agent", executionMode="background", description=description,
                         status="running", startedAt="2026-12-18T12:00:00Z", canCancel=True)
                    for ident, description in [("trail", "Trace the trail"), ("map", "Prepare a map")]]
            if path == base + "/s-1/tasks/trail":
                s.task_reads = 0
                return self.reply(dict(jobs[0], result="Only the trail task owns this detail."))
            if path == base + "/s-1/tasks":
                if s.task_reads is not None:
                    s.task_reads += 1
                    jobs.reverse()
                    if s.task_reads > 1:
                        jobs[1].update(status="completed", canCancel=False)
                return self.reply(dict(supported=True, tasks=jobs, runningCount=1, hasRunningBackgroundAgent=True))
            if path == "/api/computers":
                return self.reply(dict(computers=[dict(studio, providers=[
                    dict(studio["providers"][0], supportsBackgroundTaskDetails=True)]), atlas]))
            if path == "/api/sessions":
                return self.reply(dict(sessions=[dict(rows[0], revision=10)], answeredComputerIds=["forge", "atlas"],
                                       pairingGenerations={"forge": "gen-1", "atlas": "gen-2"}))
            if path == base + "/s-1":
                self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive read")
                return self.reply(dict(session=dict(rows[0], revision=10)))
        if s.selection and path == base + "/s-1/activities/preview":
            self.check(s.step == 19, "unexpected tool detail request")
            return self.reply(dict(toolCallId="preview", toolName="view", result=dict(text="Full displayed output.")))
        if s.selection and path == "/api/computers":
            return self.reply(dict(computers=[dict(studio, providers=[
                dict(studio["providers"][0], supportsActivityDetails=True)]), atlas]))
        if path == "/api/computers":
            return self.reply(dict(computers=[studio, atlas]))
        if path == "/api/sessions":
            if s.selection:
                return self.reply(dict(sessions=[dict(rows[0], title="Trail handoff", revision=1 + s.step), *rows[1:]],
                                       answeredComputerIds=["forge", "atlas"], pairingGenerations={"forge": "gen-1", "atlas": "gen-2"}))
            return self.reply(dict(sessions=rows, answeredComputerIds=["forge", "atlas"],
                                   pairingGenerations={"forge": "gen-1", "atlas": "gen-2"}))
        if path == "/api/last-opened-session":
            return self.reply(dict(lastOpened=dict(computerId="forge", sessionId="s-1")))
        if path == "/api/session-order":
            return self.reply(dict(sessionOrder=dict(revision=1, unread=["atlas:s-6"], order={})))
        if path == "/api/settings":
            profile = "replacement" if "newProfile" in s.settings_phases else "synthetic"
            folders = dict(forge=project)
            if phase == "partialMatched":
                folders["atlas"] = "/field-notes/unsaved"
            revision = 14 + ("partialMatched" in s.settings_phases) + ("afterMatch" in s.settings_phases)
            return self.reply(dict(settings=dict(profileId=profile, revision=revision, values=dict(
                previewFeatures=dict(schedulerView=True) if s.workspace else None,
                appearance="graphite", accent="violet", notificationScope="all", sessionSort="custom", oracleResponseStyle="balanced",
                newSessionFolders=folders, newSessionRuntimes=dict(copilot=dict(
                    model="field-model", mode="autopilot", reasoningEffort="high", contextTier="default"))))))
        if path == base + "/s-1":
            self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive read")
            if s.intervals and s.step:
                return self.reply(dict(session=dict(rows[0], title="Trail handoff", revision=1 + s.step,
                                                    messages=interval_messages(s.step), messagesStart=3, messagesTotal=6)))
            if s.anchors and s.step:
                return self.reply(dict(session=dict(rows[0], title="Trail handoff", revision=1 + s.step,
                                                    messages=anchor_messages(s.step), messagesStart=3, messagesTotal=6)))
            if s.selection:
                turns = [
                    dict(message, id="m0", role="user", content="Check the Cedar Loop route before departure."),
                    dict(message, id="m1", content="## Trail briefing\n\nBring **water** and a [map](https://example.org/map)."
                         "\n\nKeep the map offline.\n\n- Pack a rain shell.\n- Check the bridge.\n\n"
                         "| Route | Distance |\n| --- | --- |\n| Cedar | 3.5 km |\n\n```sh\ntrail check\ntrail save\n```"),
                    dict(message, id="tool:route", role="activity", activityKind="tool", activityStatus="completed",
                         content="Read · Route notes", activityResult="Bridge checked.\nNo closures."),
                    dict(message, id="m3", content="The northern trail is open. Watch for ice.")]
                for turn in turns:
                    turn["createdAt"] = "2026-09-04T16:20:00.000Z"
                if 1 <= s.step <= 6:
                    patch = "-river old\n crossing\n+river new\n" if s.step < 3 else (
                        "-river old bank\n crossing open\n+river new bank\n+lower line\n")
                    if s.step >= 3:
                        patch += "".join(f"+bridge {i}\n" for i in range(28 if s.step == 3 else 92))
                    turns[1]["content"] += "\n\n```diff\n" + patch + "```"
                    # Leave more than the lazy stack's prefetch margin below the selected reply.
                    turns[-1]["content"] += "\n\nField update." * 48
                if 1 <= s.step <= 7:
                    turns[1]["content"] += "\n\nNew streamed detail."
                    turns[1]["streaming"] = True
                if 2 <= s.step <= 6:
                    turns[1]["content"] = turns[1]["content"].replace("Pack a rain shell.", "Pack a jacket.")
                    turns[1]["content"] = turns[1]["content"].replace("map offline.", "map offline. Check the date.")
                if s.step in (5, 6):
                    turns[1]["content"] = turns[1]["content"].replace("Trail briefing", "Route briefing")
                if s.step == 6:
                    turns[-1]["content"] = turns[-1]["content"].replace("The northern trail is open. Watch", "Closed")
                if s.step >= 7:
                    turns[1]["content"] = turns[1]["content"].replace("water", "juice")
                if 9 <= s.step <= 16:
                    output = "Route inspected\n" + "".join(f"note {i}\n" for i in range(64))
                    if s.step in (12, 15, 16):
                        output = output.replace("Route inspected", "Inspection withdrawn")
                    article = "Start here.\n\n" + ("Discard this paragraph.\n\n" if s.step <= 10 else "")
                    article += "Successor must stay unselected.\n\n```diff\n" + "".join(f"+mile {i}\n" for i in range(64)) + "```"
                    call = dict(message, id="tool:survey", role="activity", activityKind="tool",
                                activityStatus="running" if s.step == 9 else "completed", content="Read · Survey",
                                activityResult=None if s.step == 9 else output)
                    calls = [call]
                    if s.step >= 13:
                        calls = [dict(message, id="tool:inspection", role="activity", activityKind="skill",
                                      content="Skill · Survey"), dict(call, activityGroupId="tool:inspection",
                                      id="tool:replacement" if s.step == 16 else call["id"])]
                    turns = [turns[0], dict(turns[1], content=article), *calls,
                             dict(turns[-1], content="End of survey.\n\n" + "Field note.\n\n" * 30)]
                if s.step in (17, 18):
                    prefix = "Shared trail.\n\n" if s.step == 17 else ""
                    turns = [dict(turns[0], content="Visible question."),
                             dict(turns[0], id="brief", content="Recovery instruction.", appGenerated=True),
                             dict(turns[1], content="Visible answer.\n\n" + prefix +
                                  "Shared trail. Different destination.\n\nShared final paragraph.")]
                if s.step in (19, 20, 21, 22):
                    call = dict(turns[2], id="tool:preview", content="Read · Preview", activityResult="Result preview.")
                    calls = [call]
                    if s.step >= 20:
                        calls.append(dict(call, id="tool:second"))
                    if s.step >= 21:
                        calls.append(dict(call, id="tool:third", content="Run · Verify"))
                    if s.step == 22:
                        calls.append(dict(call, id="tool:fourth"))
                    turns = [turns[0], dict(turns[1], content="Start here.\n\nMore notes."), *calls,
                             dict(turns[-1], content="Final status.\n\n" + "Further report.\n\n" * 30)]
                if 81 <= s.step <= 85:
                    first = dict(turns[2], id="tool:reopen", content="Read · Journal", activityResult="Original journal.")
                    calls = [first]
                    if s.step in (82, 84):
                        calls.append(dict(first, id="tool:follow", content="Read · Appendix"))
                    turns = [turns[0], *calls, dict(turns[-1], content="After regroup.")]
                if 86 <= s.step <= 97:
                    group = "tool:map" if s.step < 94 else "tool:other-map"
                    header = dict(turns[2], id=group, activityKind="skill", content="Skill · Mapping")
                    cedar = dict(turns[2], id="tool:zulu" if s.step < 93 else "tool:substitute",
                                 activityGroupId=group, content="Read · Cedar", activityResult="Stable journal text.")
                    harbor = dict(cedar, id="tool:alpha", content="Read · Harbor", activityResult="Harbor receipt.")
                    calls = [cedar, harbor]
                    if s.step == 91:
                        calls.insert(1, dict(cedar, id="tool:between", content="Read · Inserted"))
                    if s.step >= 95:
                        harbor["activityStatus"] = "running"
                    if s.step == 97:
                        calls.append(dict(cedar, id="tool:tail", content="Read · Tail"))
                    if s.step not in (87, 89, 95):
                        calls.insert(0, dict(cedar, id=f"tool:prior-{s.step}", content="Read · Prior",
                                             activityResult="Prior receipt."))
                    turns = [turns[0], header, *calls, dict(turns[-1], content="After mapping.")]
                if 23 <= s.step <= 80:
                    if s.step <= 25:
                        middle = {23: "**Middle** reply.\n\nSecond block.", 24: "---",
                                  25: "## Survey\n\n" + "".join(f"Waypoint **{n}**.\n\n" for n in range(100)) +
                                      "| Path | Miles |\n| --- | --- |\n| Elm | 5 |\n\n```diff\n-old\n+new\n```"}[s.step]
                    elif s.step >= 72:
                        line = "+changed destination" if s.step == 77 else "+🌲 café trail"
                        tail = "+tail\n+streamed" if s.step == 80 else "+tail"
                        middle = f"```diff\n-prefix\n{line}\n{tail}\n```\n\nLater prose {s.step}."
                    elif s.step >= 70:
                        update = "+original held" if s.step == 70 else "+different held"
                        middle = f"```diff\n-common first\n{update}\n```\n\nSame ending."
                    elif s.step >= 66:
                        middle = {66: "flowchart LR\nAlpha-->Beta", 67: "graph TD\nGamma-->Delta",
                                  68: "<html><body>Local preview</body></html>",
                                  69: "New selectable body."}[s.step]
                    elif s.step >= 62:
                        prefix = "Previous prose.\n\n" if s.step == 65 else ""
                        middle = prefix + f"```diff\n-held {s.step}\n+ready {s.step}\n```\n\nAfter block {s.step}."
                    elif s.step >= 58:
                        if s.step < 60:
                            patch = "-known\n+selected" if s.step == 58 else "-other\n+replaced\n+unexpected"
                        else:
                            patch = "\n".join("+changed 66" if s.step == 61 and n == 66 else f"+selected {n}"
                                              for n in range(90))
                        middle = f"```diff\n{patch}\n```"
                    elif s.step >= 48:
                        gap = "```html\n<p>Preview only</p>\n```" if 52 <= s.step < 56 else "---"
                        if s.step % 2:
                            gap = f"```diff\n-unselected old\n+unselected new {s.step}\n```"
                        middle = gap if s.step < 52 else "Still selected.\n\n" + gap + "\n\nAfter preview."
                    else:
                        label = ["Replace", "Append", "Restyle", "Before copy", "Drag", "Mounted", "Mounted drag",
                                 "Fresh append", "Fresh restyle", "Fresh drag", "Fresh shift"][(s.step - 26) // 2]
                        change = label.split()[-1].lower()
                        refreshed = s.step % 2 == 1
                        update = "+original"
                        if refreshed and change != "restyle":
                            update = "+original\n+extension" if change == "append" else "+replacement"
                        heading = label if refreshed and change == "restyle" else f"**{label}**"
                        tail = "" if change in ("append", "restyle") else "\n-same last line"
                        middle = f"{heading}\n\n```diff\n-same first line\n{update}{tail}\n```"
                    turns = [dict(turns[0], content="First endpoint."),
                             dict(turns[1], id="pending-middle", content=middle),
                             dict(turns[0], id="last-endpoint", content="Last endpoint.")]
                if 98 <= s.step <= 117:
                    lines = ["Row A | Zone A", "Route B | Zone B", "Route C | Zone C"]
                    if s.step >= 116:
                        lines = [f"Path {i} | Park" for i in range(60)] + lines
                    if s.step % 2:
                        if s.step == 107:
                            lines.pop(1)
                        elif s.step == 109:
                            lines[0] = lines[1]
                        elif s.step == 111:
                            lines.insert(2, "New row | Inserted")
                        elif s.step == 113:
                            lines[0] = "Unrelated | Zone A"
                        elif s.step == 115:
                            lines.insert(0, "New row | Inserted")
                        elif s.step == 117:
                            lines.append("New row | Inserted")
                        else:
                            lines.pop(0)
                            if s.step == 101:
                                lines[1] = "Other C | Area C"
                    content = "| Name | Region |\n| --- | --- |\n" + "\n".join(f"| {line} |" for line in lines)
                    turns = [dict(turns[0], content="First endpoint."),
                             dict(turns[1], id="pending-middle", content=content + "\n\nEnd of survey."),
                             dict(turns[0], id="last-endpoint", content="Last endpoint.")]
                if 118 <= s.step <= 127:
                    grid = "| Path | Miles |\n| --- | --- |\n| Elm | 5 |"
                    content = {118: "Shared origin.\n\nShared successor.", 119: "Shared successor.",
                               120: "Shared successor.", 121: grid, 122: grid + "\n| Pine | 8 |",
                               123: "Streaming here.\nSecond\nThird\nFourth\nHidden fifth line.",
                               124: "Updated stream.", 125: "Updated stream. More.",
                               126: "Wrapped reply " + "wide " * 300 + "Hidden tail",
                               127: "Anchor alpha.\n\n**Tail start.** " + "loop " * 4000 + "Tail end."}[s.step]
                    turns = [dict(turns[0], content="First endpoint."),
                             dict(turns[1], id="pending-middle", content=content, streaming=s.step >= 123),
                             dict(turns[0], id="last-endpoint", content="Last endpoint.")]
                    if s.step == 120:
                        turns.insert(2, dict(turns[0], id="inserted", content="Inserted message."))
                if 128 <= s.step <= 144:
                    if s.step <= 129:
                        content = ("North area." if s.step == 128 else "North base.") + "\n\nFixed end."
                    elif s.step >= 142:
                        table = "| Path | Miles |\n| --- | --- |\n| Canyon | 4 |"
                        content = (table if s.step < 144 else "Ordinary text.") + ("\n\nOld note." if s.step == 142 else "\n\nNew note.")
                    elif 138 <= s.step <= 140:
                        lines = ["Elm | 5", "Pine | 8"] if s.step == 138 else ["**Elm** | 5", "Pine | 8"]
                        if s.step == 140:
                            lines.insert(0, "Elm | 5")
                        content = "| Path | Miles |\n| --- | --- |\n" + "\n".join(f"| {line} |" for line in lines)
                    else:
                        content = f"River path.\n\nCedar camp {s.step}."
                        if s.step == 141:
                            content += "\n\n" + "Distant " * 2400 + "end."
                    turns = [dict(turns[0], content="First endpoint."),
                             dict(turns[1], id="pending-middle", content=content),
                             dict(turns[0], id="last-endpoint", content="Last endpoint.")]
                offset = 3 if s.step else 0
                return self.reply(dict(session=dict(rows[0], title="Trail handoff", revision=1 + s.step, messages=turns,
                                                    messagesStart=offset, messagesTotal=offset + len(turns))))
            if s.spacing:
                return self.reply(dict(session=dict(rows[0], messages=activity_messages())))
            if s.tables:
                content = ("## Local mode\n\n```mermaid\nsequenceDiagram\nPhone->>Mac: Ready\n"
                           "Mac-->>Phone: Yes\n```\n\n" + qa_table)
                messages = [dict(message, content=stage_table)] if s.stage else [
                    dict(message, role="user", content="Keep the conversation close while I read our field guide."),
                    dict(message, id="m-2", content=tall_reply if s.tall else content)]
                if s.history:
                    messages = [dict(message, id=f"trail-{n}", role="user" if n % 2 == 0 else "assistant",
                                     content=f"Waypoint {n}: " + ("Carry water and check the trail map. " * (1 + n % 5)))
                                for n in range(240)] + messages
                return self.reply(dict(session=dict(rows[0], messages=messages)))
            return self.reply(dict(session=dict(rows[0], messages=[
                dict(message, role="user", content="Keep the conversation close while I read our field guide."),
                dict(message, id="m-2", content="### Which trail is best for a first visit?\n\n**Cedar Loop** is the easiest route. You’ll find more shade on the ridge, but the climb is steeper.\n\n| Route | Distance | Elevation gain | Difficulty |\n|:---|---:|---:|:---|\n| Cedar Loop | **3.5 km** | 45 m | Easy |\n| Lookout Ridge | 6.2 km | 330 m | Moderate |\n| Fern Valley | 8.4 km | 515 m | Difficult |\n\nCheck the [trail guide](https://example.com/trails) before setting out. Pack the offline map, a rain layer and water.\n\n### Before departure\n\n1. Share your planned route.\n2. Download the latest trail map.\n3. Check the weather and confirm a return time.")])))
        if path == "/api/manager":
            if s.speech and len(s.writes) >= 3:
                turns = [dict(message, id="spoken-guide", content=tall_reply)]
                if len(s.writes) == 4:
                    turns.append(dict(message, id="spoken", role="user", content=s.writes[-1][0], answerOnly=True))
                return self.reply(dict(available=True, status="idle", messages=turns))
            if s.tables:
                if s.stage:
                    return self.reply(dict(available=True, status="idle", messages=[dict(message, content=stage_table)]))
                content = (uneven_table("Area") if "/api/knowledge/roots/notes/file" in s.reads else
                           "## Routing\n\n```mermaid\nflowchart LR\nDraft --> Review --> Done\n```\n")
                return self.reply(dict(available=True, status="idle", messages=[
                    dict(message, role="user", content="What should I review next?"),
                    dict(message, id="oracle-2", content=content)]))
            return self.reply(dict(available=True, status="idle", messages=[
                dict(message, role="user", content="What should I review next?"),
                dict(message, id="oracle-2", content="Review the **departure checklist** first, then confirm the map is available offline.")]))
        if path == "/api/computers/forge/directories":
            here = parse_qs(url.query)["path"][0].replace("~", home)
            s.listings.add(here)
            names = ["handbook", "trail-maps"] if here == project else [f"project-{i:02}" for i in range(1, 41)]
            return self.reply(dict(path=here, parent=str(Path(here).parent),
                                   directories=[dict(name=n, path=here + "/" + n) for n in names]))
        if path.endswith("/runtime"):
            return self.reply(dict(models=[dict(id="field-model", name="Field model", reasoningEfforts=["low", "high"],
                                                contextTiers=["default", "long_context"])]))
        if path in ("/api/history", "/api/closed-sessions"):
            return self.reply(dict(sessions=[dict(rows[0], id="closed-one", title="The weekly trail report")]))
        if path == "/api/diagnostics/health":
            return self.reply(dict(hub=dict(name="Studio", role="hub", version="3.8.20"),
                                   hubFlags=dict(scheduler=True, notificationCenter=True, hostMonitor=True)))
        if path == base + "/s-1/knowledge-root":
            return self.reply(dict(binding=dict(computerId="forge", sessionId="s-1", rootId="notes", rootPath=".",
                revision=1, available=True, knowledgeBasePath=project, root=dict(id="notes", computerId="forge",
                lifecycleGeneration="gen-1", name="Field notes", path=project, computerName="Studio"))))
        if path == "/api/knowledge/roots/notes/entries":
            folder = parse_qs(url.query)["path"][0]
            entries = [("handbook", "directory"), ("images", "directory")] if folder == "." else [
                ("handbook/field-guide.md", "markdown"), ("handbook/departure.md", "markdown"),
                ("handbook/diagram.md", "markdown"), ("handbook/guide.html", "text"),
                ("handbook/routes.md", "markdown")]
            return self.reply(dict(path=folder, entries=[dict(name=Path(n).name, path=n, kind=k) for n, k in entries]))
        if path == "/api/knowledge/roots/notes/file":
            name = parse_qs(url.query)["path"][0]
            if s.workspace and name == "handbook/routes.md" and not s.opening.is_set():
                s.opening.set()
                self.check(s.release_file.wait(8), "Knowledge request not released")
                return self.reply(dict(name="routes.md", path=name, kind="markdown", content="Obsolete preview"))
            if s.tables:
                return self.reply(dict(name=Path(name).name, path=name, kind="markdown",
                    content=stage_table if s.stage else "## Field guide\n\n" + uneven_table("Section") +
                    "\nKeep the map offline.\n\n```sh\ntrail check\n```\n"))
            previews = {
                "handbook/routes.md": (
                    "## Trail comparison\n\n"
                    "| Route | Marker | Distance | Gain | Rest stop | Conditions and recommendations |\n"
                    "| :--- | :---: | ---: | ---: | --- | :--- |\n"
                    "| Cedar \\| Loop | `A-01` | **3.5 km** | 45 m | Creek crossing | "
                    "Take the shaded route through the cedars, then keep right where the trail divides. |\n"
                    "| Lookout Ridge | `B-02` | 6.2 km | 330 m | North viewpoint | Carry extra water. |\n\n"
                    "Keep the map available offline.\n\n```sh\n"
                    "trail map --route cedar-loop --include elevation,water-stops,landmarks --format printable --output cedar-loop.pdf\n```\n"),
                "handbook/diagram.md": "## Offline guide\n\n```mermaid\nflowchart LR\nA[Plan route] --> B{Weather?}\nB -->|Clear| C[Start]\nB -->|Rain| D[Wait]\n```\n",
                "handbook/sequence.md": "```mermaid\nsequenceDiagram\n  Reader->>Guide: Request map\n  Guide-->>Reader: Return local copy\n```\n",
                "handbook/malformed.md": "```mermaid\nflowchart LR\nA-->>[\n```\n",
                "handbook/guide.html": "<!doctype html><html><style>body{font:16px system-ui;padding:26px;background:#e6ecec;color:#102d36}article{border-radius:20px;background:#fff;padding:25px}h1{font-size:32px}strong{color:#377457}button{padding:10px 18px;border:0;background:#abdcb9;border-radius:7px}</style><article><strong>FIELD NOTES · 03</strong><h1>Cedar Loop</h1><p>3.5 km · Easy · 45 m climb</p><hr><p>Download a map before you leave.</p><button>Open map</button></article></html>",
            }
            if name in previews:
                return self.reply(dict(name=Path(name).name, path=name, kind="text" if name.endswith("html") else "markdown",
                                       content=previews[name]))
            return self.reply(dict(name="field-guide.md", path="handbook/field-guide.md", kind="markdown",
                content="# Field guide\n\nKeep a copy on each device before you leave.\n\n## Before you leave\n\n"
                "| Check | What to bring |\n|---|---|\n| Navigation | Offline maps |\n| Weather | A rain shell |\n\n"
                "## Departure\n\n- [x] Choose a route.\n- [ ] Share the return time.\n\n> Check the forecast before you set out."))
        super().do_GET()


for appearance in sys.argv[1:] or ["dark", "light", "keys"]:
    assert appearance in ("dark", "light", "keys", "speech", "pointer", "selection-dark", "selection-light", "workspace-dark", "workspace-light",
                          "selection-anchors-dark", "selection-anchors-light",
                          "selection-intervals-dark", "selection-intervals-light",
                          "panels-dark", "panels-light", "spacing-dark", "spacing-light", "tables-dark", "tables-light",
                          "navigation-dark", "navigation-light",
                          "stage-dark", "stage-light", "history-dark", "history-light", "tall-dark", "tall-light",
                          "tall-history-dark", "tall-history-light", "follow-dark", "follow-light",
                          "follow-narrow-dark", "follow-narrow-light")
    dest = root / ".build" / ("connected-" + appearance)
    dest.mkdir(exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1", 0), Connected) as s, tempfile.TemporaryDirectory(dir=dest) as tmp:
        s.origin = f"http://127.0.0.1:{s.server_port}"
        s.mode, s.errors, s.writes, s.snapshots, s.reads = "connected", [], [], 0, set()
        s.listings = set()
        s.follow = appearance.startswith("follow-")
        s.speech = appearance == "speech"
        s.step, s.local_turns = 0, {True: [], False: []}
        s.anchors = appearance.startswith("selection-anchors-")
        s.intervals = appearance.startswith("selection-intervals-")
        s.workspace = appearance.startswith(("workspace-", "panels-"))
        s.settings_phases = []
        s.spacing = appearance.startswith("spacing-")
        s.selection = appearance.startswith("selection-")
        s.navigation = appearance.startswith("navigation-")
        s.round_trip = appearance == "navigation-light"
        s.away = threading.Event()
        s.opening, s.release_file = threading.Event(), threading.Event()
        s.keys = s.workspace or s.follow or appearance in ("keys", "speech", "pointer")
        s.pointer, s.task_reads = appearance == "pointer", None
        s.stage = appearance.startswith("stage-")
        s.history = appearance.startswith(("history-", "tall-history-"))
        s.tall = appearance.startswith("tall-")
        s.tables = s.follow or s.stage or s.history or s.tall or appearance.startswith("tables-")
        threading.Thread(target=s.serve_forever, args=(.02,), daemon=True).start()
        output = Path(tmp) / "frames.bin"
        log = Path(tmp) / "layout.log"
        try:
            if appearance == "speech":
                import shutil
                fixture_app = Path(tmp) / "Agentic Remote.app"
                subprocess.run(["ditto", str(preview), str(fixture_app)], check=True)
                data = fixture_app / "Contents/Resources/SpeechFixture"
                data.mkdir()
                build = "sherpa-onnx-nemo-parakeet-tdt-0.6b-ultra-int8"
                shutil.copytree(root / ".build/asr-proof/models" / build, data / build)
                shutil.copyfile(root / ".build/asr-proof/sample.wav", data / "sample.wav")
                subprocess.run(["codesign", "--force", "--timestamp=none", "--options", "runtime",
                                "--entitlements", "Resources/App.entitlements", "--sign", "-", str(fixture_app)], check=True)
                subprocess.run(["codesign", "--verify", "--strict", "--deep", str(fixture_app)], check=True)
            else:
                fixture_app = preview
            background = s.selection or s.navigation or s.spacing or appearance.startswith("panels-") or os.getenv("SYNTHETIC_UI_BACKGROUND") == "1"
            if s.workspace and not background and os.getenv("EXCLUSIVE_PREVIEW") != "1":
                raise RuntimeError("Use panels-dark / panels-light for background checks. Full workspace menus require an exclusive desktop.")
            subprocess.run(["open", "-n", "-W", *(["-g"] if background else []),
                            "--env", "SYNTHETIC_UI_BACKGROUND=" + str(int(background)),
                            "--env", f"SYNTHETIC_UI_PORT={s.server_port}",
                            "--env", "SAMPLE_LIGHT=" + str(int(appearance.endswith("light"))),
                            "--env", "SYNTHETIC_UI_TABLES=" + str(int(s.tables)),
                            "--env", "SYNTHETIC_UI_STAGE=" + str(int(s.stage)),
                            "--env", "SYNTHETIC_UI_HISTORY=" + str(int(s.history)),
                            "--env", "SYNTHETIC_UI_TALL=" + str(int(s.tall)),
                            "--env", "SYNTHETIC_UI_FOLLOW=" + str(int(s.follow)),
                            "--env", "SYNTHETIC_UI_NARROW=" + str(int(appearance.startswith("follow-narrow-"))),
                            "--env", "SYNTHETIC_UI_KEYS=" + str(int(appearance == "keys")),
                            "--env", "SYNTHETIC_UI_SPEECH=" + str(int(appearance == "speech")),
                            "--env", "SYNTHETIC_UI_POINTER=" + str(int(s.pointer)),
                            "--env", "SYNTHETIC_UI_WORKSPACE=" + str(int(s.workspace)),
                            "--env", "SYNTHETIC_UI_SPACING=" + str(int(s.spacing or s.selection)),
                            "--env", "SYNTHETIC_UI_SELECTION=" + str(int(s.selection)),
                            "--env", "SYNTHETIC_UI_ANCHORS=" + str(int(s.anchors)),
                            "--env", "SYNTHETIC_UI_INTERVALS=" + str(int(s.intervals)),
                            "--env", "SYNTHETIC_UI_NAVIGATION=" + str(int(s.navigation)),
                            "--stdout", str(output), "--stderr", str(log), str(fixture_app), "--args", "--sample-preview"],
                           check=True, timeout=100)
        finally:
            s.shutdown()
        if background:
            for line in log.read_text().splitlines():
                if line.startswith("FAIL preview isolation:"):
                    raise RuntimeError(line)
        seen = set()
        with output.open("rb") as stream:
            while header := stream.readline():
                name, length = header.decode().strip().split()
                assert re.fullmatch("[a-zA-Z]+", name) and 0 < int(length) < 30_000_000
                image = stream.read(int(length))
                assert image.startswith(b"\x89PNG") and len(image) == int(length)
                (dest / (name + ".png")).write_bytes(image)
                seen.add(name)
        lines = log.read_text().splitlines()
        (dest / "layout.log").write_text("\n".join(lines) + "\n")
        print(appearance, len(seen), "views;", len(s.reads), "read routes;", len(s.errors), "issues")
        print("\n".join(line for line in lines if line.startswith(("FAIL ", "PASS "))))
        if s.selection:
            if s.errors or s.writes or "PASS transcript selection" not in lines:
                raise RuntimeError((s.errors, s.writes))
            continue
        if s.navigation:
            expected = [("forge","s-9"), ("atlas","s-5"), ("forge","s-3"), ("forge","s-7"), ("atlas","s-4"), "recall"]
            if s.errors or s.writes != expected or "PASS numbered workspace navigation" not in lines:
                raise RuntimeError((s.errors, s.writes))
            continue
        if s.spacing:
            expected = {width + density for width in ["wide", "narrow"] for density in ["Standard", "Compact", "Large"]}
            if s.errors or s.writes or seen != expected or "PASS activity spacing" not in lines:
                raise RuntimeError((s.errors, s.writes, expected - seen))
            continue
        if s.workspace:
            prior = dict(question="Which route is the easiest?",
                         answer="**Cedar Loop** is the easiest: 3.5 km and just 45 m of climbing.")
            followup = dict(question="What should we carry?", earlier=[prior])
            fourth = dict(question="Where is the map?", answer="Download the trail map from the field guide.")
            expected = [dict(question=prior["question"]), followup, followup, dict(question=fourth["question"]),
                        dict(question="What about rain?", earlier=[fourth]),
                        dict(question="Should I take a jacket?", earlier=[
                            fourth, dict(question="What about rain?", answer="Check the forecast before leaving.")])]
            required = "PASS inactive panels and side questions" if background else "PASS docked tabs and inline side questions"
            if background:
                expected = [dict(question=prior["question"]), followup, followup]
                phases = ["offline", "online", "schedule503", "schedule404", "scheduleRestored", "mixed", "recovered"]
                if appearance.endswith("-light"):
                    phases += ["folders503", "foldersRestored", "partial", "answered", "partialReview", "answeredAgain",
                               "folders", "repaired", "repaired503", "newProfile", "partialMatched", "afterMatch",
                               "removed", "returned"]
                if s.settings_phases != phases or "PASS hub and Oracle draft retention" not in lines:
                    raise RuntimeError(("draft retention", s.settings_phases))
            if s.errors or required not in lines or s.writes != expected:
                raise RuntimeError((s.errors, s.writes))
            print("PASS exact /ask requests, no message, command, Queue or Oracle writes")
            continue
        if s.follow:
            if (s.errors or s.writes != [base + "/s-1/messages", "/api/manager/messages"] or
                    s.step != 7 or "PASS local and remote follow" not in lines):
                raise RuntimeError((s.errors, s.writes, s.step))
            continue
        if s.tables:
            expected = {"qaPinned"} | {view + density for density in ["Standard", "Compact", "Large"]
                for view in ["chat", "knowledge", "reader", "oracle", "pinned"]}
            if s.stage:
                expected = {view + density for density in ["Standard", "Compact", "Large"]
                            for view in ["pinned", "docked"]}
            elif s.history and s.tall:
                expected = {"tail", "middle", "middleNarrow", "middleWide", "middleShift", "middleReturn",
                            "middleSettled", "first", "backToEnd"}
            elif s.history:
                expected = {view + state for state in ["Bottom", "Reading"]
                            for view in ["start", "narrow", "wide", "shift", "return", "repeat"]}
            else:
                expected.add("settledCompact")
                if s.tall:
                    expected.update(["settledStandard", "settledLarge"])
                expected.update(view + density for density in ["Standard", "Compact", "Large"]
                                for view in ["shift", "return"])
            if s.errors or s.writes or "PASS multiline tables" not in lines or expected != seen:
                raise RuntimeError((s.errors, expected - seen))
            continue
        if s.pointer:
            if (s.errors or "PASS narrow queue and stable task identity" not in lines or s.writes != [
                    ("Queue behind background work", True), ("Start foreground", False), ("Rapid follow-up", True)]):
                raise RuntimeError((s.errors, s.writes))
            print("PASS exact pointer requests", s.writes)
            continue
        if appearance == "speech":
            phrase = "field notes the quick brown fox jumps over the lazy dog please open the window and turn on the light end"
            spoken = phrase.removeprefix("field notes ").removesuffix(" end")
            actual = [(" ".join(re.findall(r"[a-z]+", text.lower())), flag) for text, flag in s.writes]
            if (s.errors or "PASS signed ASR" not in lines or actual != [
                    (phrase, True), ("delegate " + spoken, None), ("ask " + spoken, True), ("conversation " + spoken, True)]):
                raise RuntimeError((s.errors, s.writes))
            print("PASS one queue and three explicit Oracle sends with verified final transcripts and modes")
            continue
        if s.keys:
            if s.errors or "PASS focused Return" not in lines or s.writes != [
                ("first\nsecond", False), ("queue", True), ("control", True), ("keypad", False),
                ("Delegate typed", None), ("Ask only", True)]:
                raise RuntimeError((s.errors, s.writes))
            print("PASS exact focused input requests", s.writes)
            continue
        required = {"/api/closed-sessions", "/api/computers/forge/providers/copilot/runtime",
                    "/api/knowledge/roots/notes/file", "/api/diagnostics/health"}
        if required - s.reads or not {project, home}.issubset(s.listings):
            raise RuntimeError(("missing interaction", required - s.reads, s.listings, s.reads))
        if s.errors or "PASS connected layout" not in lines or not {"launch", "previous", "many", "profiles", "models"}.issubset(seen):
            raise RuntimeError((appearance, s.errors))
