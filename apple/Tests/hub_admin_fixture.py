"""Exercise native hub administration only against a disposable loopback hub."""
from collections import Counter
import json
import subprocess
import sys
import threading

from fixture import Handler, ThreadingHTTPServer, base, machine, session


device = dict(managementId="e4145414-826c-488a-9422-e2dfde1e0f6b", label="Phone", generic=False)
notice = dict(id="a" * 64, title="Review", body="Index available", createdAt=session["updatedAt"])
target = dict(computerId="forge", lifecycleGeneration="gen-1", folder="/workspace",
              provider="copilot", mode="interactive", permissionPolicy="ask", folderTrust="ask")
draft = dict(name="Morning", prompt="Review the index.", timezone="UTC", enabled=False,
             target=target, recurrence=dict(type="daily", time="08:30"), catchUp="skip",
             overlap="skip", workspace="checkout", maxRuntimeMin=60, notify="attention")
schedule = dict(draft, id="review", revision=4, archived=False, createdBy="user",
                createdAt=session["updatedAt"], updatedAt=session["updatedAt"])
run = dict(id="first", scheduleId="review", occurrenceAt=session["updatedAt"], trigger="schedule",
           status="running", launchId="launch-1", computerId="forge", lifecycleGeneration="gen-1", sessionId="s-1")
device_path = "/api/push/devices/" + device["managementId"]
notice_path = "/api/notifications/" + notice["id"]
schedule_path = "/api/schedules/review"
confirmed_run_path = schedule_path + "/confirmed/run"
run_path = "/api/schedules/runs/first"
offline_owner = ("abandonOffline", "stopOffline")
absent_owner = ("abandonAbsent", "abandonChanged", "abandonWrong")
new_recurrences = {
    "once": dict(type="once", at="2099-05-01T15:00:00Z"),
    "weekly": dict(type="weekly", time="08:30", days=[0, 2, 6]),
    "weekdays": dict(type="weekdays", time="08:30"),
    "hourly": dict(type="hourly", everyHours=0.75, windowStart="21:00", windowEnd="04:30"),
    "cron": dict(type="cron", expression="0,30 8-17 * JAN-MAR MON-FRI"),
}
existing = {
    "editWeekly": new_recurrences["weekly"], "editHourly": new_recurrences["hourly"], "editCron": new_recurrences["cron"],
    "pastOnce": dict(type="once", at="2002-03-05T09:30:00.000-08:00"),
    "preserveWeekly": dict(type="weekly", time="07:30", days=[6, 1, 3]),
    "preserveWindow": dict(type="hourly", everyHours=1.25),
}
existing["pastOnceZone"] = existing["pastOnce"]
existing["pastOnceResume"] = existing["pastOnce"]
edits = {
    "editWeekly": dict(new_recurrences["weekly"], days=[2, 4]),
    "editHourly": dict(new_recurrences["hourly"], windowEnd="24:00"),
    "editCron": dict(type="cron", expression="0 8 * * MON"),
}


def saved(mode):
    return dict(schedule, timezone="US/Pacific", target=dict(target, model="synthetic", effort="high"),
                recurrence=existing[mode], catchUp="once", overlap="queue", maxRuntimeMin=75, notify="never")


expected = {
    "mute": ("PUT", "/api/push/session-mute/confirmed", dict(computerId="forge", sessionId="s-1", muted=True)),
    "unmute": ("PUT", "/api/push/session-mute/confirmed", dict(computerId="forge", sessionId="s-1", muted=False)),
    "rename": ("PATCH", device_path, dict(label="Study")),
    "generic": ("PATCH", device_path, dict(generic=True)),
    "revoke": ("DELETE", device_path, None),
    "read": ("POST", notice_path + "/read", {}),
    "dismiss": ("POST", notice_path + "/dismiss", {}),
    "create": ("POST", "/api/schedules", draft),
    "update": ("PATCH", schedule_path, dict(revision=4, prompt="New prompt.")),
    "pause": ("POST", schedule_path + "/enabled", dict(revision=4, enabled=False)),
    "resume": ("POST", schedule_path + "/enabled", dict(revision=4, enabled=True)),
    "archive": ("POST", schedule_path + "/archived", dict(revision=4, archived=True)),
    "restore": ("POST", schedule_path + "/archived", dict(revision=4, archived=False)),
    "stop": ("POST", run_path + "/stop", {}),
    "abandon": ("POST", run_path + "/abandon", dict(confirm=True)),
    "manual": ("POST", confirmed_run_path, dict(revision=4)),
    "delete": ("DELETE", schedule_path, dict(revision=4)),
}
for mode, recurrence in new_recurrences.items():
    fields = dict(draft, recurrence=recurrence, timezone="Asia/Kolkata" if mode == "once" else "UTC")
    expected[mode] = ("POST", "/api/schedules", fields)
for mode, recurrence in edits.items():
    expected[mode] = ("PATCH", schedule_path, dict(revision=4, recurrence=recurrence))
for mode in ("pastOnce", "preserveWeekly", "preserveWindow"):
    expected[mode] = expected["update"]
for mode in ("manualEnabled", "manualWrong", "manualLost", "manualRace", "manualOlder"):
    expected[mode] = expected["manual"]
for mode in ("abandonOffline", "abandonAbsent", "abandonWrong"):
    expected[mode] = expected["abandon"]
for mode in ("deleteUnknown", "deleteConflict"):
    expected[mode] = expected["delete"]
expected.update(badAck=expected["revoke"], badCreate=expected["create"], badUpdate=expected["update"])
expected["resumeAlias"] = expected["resume"]
expected["stopTimeout"] = expected["stop"]
expected["muteOldHub"] = expected["muteReplaced"] = expected["mute"]
cases = list(expected) + [
    "muteChanged", "sessionChanged", "repaired", "deviceChanged", "newHub", "noticeChanged",
    "flagChanged", "profileChanged", "optOut", "disabled", "history", "unsupportedHost",
    "badHistory", "badTime", "newPairing", "staleRevision", "unsafe", "wrongTarget",
    "changedOptIn", "unsafeResume", "runs", "changedRun", "wrongPage", "knownOutcome",
    "invalidRecurrences", "pastOnceZone", "manualStale", "manualUnsafe", "manualTrust", "manualClaude",
    "manualArchived", "manualOwner", "manualReplace", "manualExpired", "manualOptOut", "deleteActive", "deleteStale",
    "pastOnceResume", "stopOffline", "abandonChanged",
]


class Admin(Handler):
    def do_GET(self):
        self.common()
        s, path = self.server, self.path
        mode = s.mode
        s.reads[path] += 1
        count = s.reads[path]
        if path == "/api/computers":
            if mode in absent_owner:
                return self.reply(dict(computers=[]))
            generation = "new" if count > 1 and mode in ("newPairing", "repaired", "manualOwner") else "gen-1"
            capability = dict(enabled=True, version=2 if mode == "unsupportedHost" else 1)
            return self.reply(dict(computers=[dict(machine, online=mode not in offline_owner,
                                                   lifecycleGeneration=generation, hostTelemetry=capability)]))
        if path == "/api/sessions" and mode in offline_owner + absent_owner:
            generations = {"forge": "gen-1"} if mode in offline_owner else {}
            return self.reply(dict(sessions=[], answeredComputerIds=[], pairingGenerations=generations))
        if path.startswith(base + "/s-1?"):
            self.check("passive=1" in path, "active session read")
            changed = mode == "sessionChanged" and sum(v for k, v in s.reads.items() if k.startswith(base + "/s-1?")) > 1
            return self.reply(dict(session=dict(session, id="other" if changed else "s-1")))
        if path == "/api/settings":
            allowed = mode != "optOut" and not (mode in ("changedOptIn", "manualOptOut") and s.reads[schedule_path] > 0)
            values = dict(previewFeatures=dict(notificationPanel=allowed, schedulerView=allowed, hostMonitorView=allowed))
            profile = "other" if mode == "profileChanged" and count > 2 else "lab"
            return self.reply(dict(settings=dict(profileId=profile, revision=1, values=values)))
        if path == "/api/diagnostics/health":
            enabled = mode != "disabled" and not (mode == "flagChanged" and count > 1)
            flags = dict(scheduler=enabled, notificationCenter=enabled, hostMonitor=enabled)
            return self.reply(dict(hub=dict(name="Lab", version="1", role="hub"), hubFlags=flags))
        if path == "/api/push/settings":
            muted = (mode == "unmute" and not s.writes) or (mode == "mute" and s.writes) or (mode == "muteChanged" and count > 1)
            return self.reply(dict(mutedSessions=["forge:s-1"] if muted else ["elsewhere:s-1"]))
        if path == "/api/push/devices":
            changed = mode == "deviceChanged" and count > 1
            return self.reply(dict(devices=[dict(device, label="Other" if changed else "Phone")]))
        if mode in ("disabled", "optOut") and path.startswith(("/api/notifications", "/api/schedules", "/api/computers/forge/host")):
            self.check(False, "requested disabled preview")
        if path == "/api/notifications":
            changed = mode == "noticeChanged" and count > 1
            return self.reply(dict(notifications=[dict(notice, title="Other") if changed else notice]))
        if path == "/api/computers/forge/host":
            return self.reply(dict(info=None, latest=None))
        if path == "/api/computers/forge/host/history?range=24h":
            self.check(mode != "unsupportedHost", "unsupported telemetry version")
            return self.reply([dict(at="2026-12-17T18:30:00.000Z", samples=12, memoryUsedBytes=None,
                                    cpuPercent=dict(min=10, avg=42, max=120 if mode == "badHistory" else 64)),
                               dict(at="2026-12-17T18:31:00.000Z", samples=1, cpuPercent=None, memoryUsedBytes=None)])
        if path in ("/api/schedules", schedule_path):
            archived = mode in ("restore", "manualArchived", "delete", "deleteUnknown", "deleteStale", "deleteConflict")
            item = dict(schedule, enabled=mode in ("pause", "manualEnabled"), archived=archived)
            if mode in existing:
                item = saved(mode)
            if mode == "resumeAlias":
                item["timezone"] = "america/new_york"
            if mode in ("unsafe", "unsafeResume", "manualUnsafe"):
                item["target"] = dict(target, permissionPolicy="allow-all")
            if mode == "manualTrust":
                item["target"] = dict(target, folderTrust="auto-approve")
            if mode == "manualClaude":
                item["target"] = dict(target, provider="claude")
            if mode == "manualReplace":
                item["overlap"] = "replace"
            if mode in ("wrongTarget", "manualExpired"):
                item["target"] = dict(target, lifecycleGeneration="retired")
            if mode in ("staleRevision", "manualStale", "deleteStale") and count > 1:
                item["revision"] += 1
            return self.reply(dict(schedule=item) if path == schedule_path else dict(schedules=[item]))
        current = dict(run, outcomeUnknown=mode.startswith("abandon") or mode == "stopOffline")
        if path == run_path:
            if mode in ("changedRun", "abandonChanged"):
                current["launchId"] = "changed"
            return self.reply(dict(run=current))
        if path == schedule_path + "/runs?offset=0&limit=25":
            if mode == "wrongPage":
                current["scheduleId"] = "other"
            more = mode == "runs"
            runs = [current] + ([dict(run, id=str(i), launchId=f"other-{i}") for i in range(24)] if more else [])
            return self.reply(dict(runs=runs, total=26 if more else 1, nextOffset=25 if more else None))
        if path == schedule_path + "/runs?offset=25&limit=25":
            return self.reply(dict(runs=[dict(run, id="last")], total=26, nextOffset=None))
        return super().do_GET()

    def write(self):
        self.common()
        s = self.server
        body = self.rfile.read(int(self.headers.get("Content-Length", "0")))
        s.writes.append((self.command, self.path, json.loads(body) if body else None))
        if self.path == "/api/push/session-mute/confirmed":
            self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1",
                       "mute omitted the confirmed pairing")
            if s.mode == "muteOldHub":
                return self.reply({}, 404)
            if s.mode == "muteReplaced":
                return self.reply(dict(uncertainDelivery=False), 409)
            return self.reply(dict(mutedSessions=["forge:s-1"] if s.mode == "mute" else []))
        if self.path == "/api/push/session-mute":
            self.check(False, "used a route that accepts a headerless mute on older hubs")
            return self.reply(dict(mutedSessions=["forge:s-1"]))
        if self.path == device_path:
            if s.mode == "badAck":
                return self.reply({})
            self.send_response(204)
            self.end_headers()
            return
        if self.path.startswith(notice_path):
            return self.reply(dict(ok=True))
        if self.path == "/api/schedules":
            item = dict(schedule, id="created", revision=1)
            if s.mode in new_recurrences:
                item.update(expected[s.mode][2])
            if s.mode == "badCreate":
                item["target"] = dict(target, folder="/elsewhere")
            return self.reply(dict(schedule=item), 201)
        if self.path in (confirmed_run_path, schedule_path + "/run"):
            self.check(s.reads[schedule_path] >= 2 and s.reads["/api/computers"] > 1, "manual launch without preflight")
            if self.path == confirmed_run_path:
                if s.mode == "manualOlder":
                    return self.reply({}, 404)
                if s.mode == "manualRace":
                    return self.reply(dict(error="Schedule revision conflict"), 409)
            if s.mode == "manualLost":
                return self.reply({}, 502)
            item = dict(run, trigger="manual", status="missed", error="Skipped overlap",
                        lifecycleGeneration="replaced" if s.mode == "manualWrong" else "gen-1")
            return self.reply(dict(run=item), 202)
        if self.path == schedule_path and self.command == "DELETE":
            if s.mode == "deleteConflict":
                return self.reply({}, 409)
            return self.reply(dict(ok=s.mode != "deleteUnknown"))
        if self.path.startswith(schedule_path):
            if s.mode in existing:
                item = dict(saved(s.mode), revision=5)
                if s.mode in edits:
                    item["recurrence"] = edits[s.mode]
                else:
                    item["prompt"] = "New prompt."
                return self.reply(dict(schedule=item))
            item = dict(schedule, revision=5, archived=s.mode == "archive", enabled=s.mode == "resume")
            if s.mode == "resumeAlias":
                item.update(timezone="america/new_york", enabled=True)
            if s.mode == "update":
                item["prompt"] = "New prompt."
            return self.reply(dict(schedule=item))
        if self.path.startswith(run_path):
            item = dict(run, status="stopping", outcomeUnknown=True)
            if s.mode.startswith("abandon"):
                self.check(s.reads[run_path] == 1, "abandonment without a fresh persisted run")
                item.update(status="interrupted", abandonedAt=session["updatedAt"])
                if s.mode == "abandonWrong":
                    item["launchId"] = "changed"
            return self.reply(dict(run=item))
        return self.reply({}, 400)

    do_POST = do_PUT = do_PATCH = do_DELETE = write


if __name__ == "__main__":
    for case in sys.argv[2:] or cases:
        with ThreadingHTTPServer(("127.0.0.1", 0), Admin) as server:
            server.origin = f"http://127.0.0.1:{server.server_port}"
            server.mode, server.errors, server.writes, server.reads, server.snapshots = case, [], [], Counter(), 0
            threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True).start()
            try:
                result = subprocess.run([sys.argv[1], server.origin, "hub-admin-" + case], timeout=15)
            finally:
                server.shutdown()
            if result.returncode or server.errors or server.writes != ([expected[case]] if case in expected else []):
                raise RuntimeError((case, result.returncode, server.errors, server.writes))
            print("PASS hub-admin", case, flush=True)
