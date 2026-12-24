"""Run the actual Swift clients against a disposable, loopback-only hub."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import re
import subprocess
import sys
import threading
import time
import uuid
from urllib.parse import urlparse, parse_qs

machine = dict(id="forge", name="Forge", isLocal=False, online=True, version="1.15.1",
               lifecycleGeneration="gen-1", providers=[dict(id="copilot", available=True, supportsLaunchIdentity=True)])
session = dict(id="s-1", title="Index the trails", cwd="/workspace", provider="copilot",
               executionMode="sdk", computerId="forge", computerName="Forge",
               status="idle", updatedAt="2026-12-17T18:31:00Z", messages=[])
message = dict(id="m-1", role="assistant", content="Ready.", createdAt=session["updatedAt"])
base = "/api/computers/forge/sessions"
overlap = {"archiveEarly", "archiveEarlyMoved", "archiveEarlySummary", "archiveEarlyLegacy", "archiveConflict"}
profile_opens = dict(profileReopen=1, profilePolling=1, profileAutoOpen=2, profileRepeatOpen=2,
                     profileReadLater=0, profileBlockedLater=1, profilePanel=1)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, value, status=200, html=False):
        if self.path == "/api/computers" and "computers" in value and self.server.mode not in ("legacyPairing", "command", "fork"):
            value = dict(value, supportsPairedSessionWrites=True)
        data = b"<html>Sign in</html>" if html else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "text/html" if html else "application/json; charset=utf-8")
        if status == 307:
            self.send_header("Location", self.server.origin + "/unexpected")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass  # Some tests deliberately disconnect during a read.

    def check(self, ok, failure):
        if not ok:
            self.server.errors.append(failure)

    def common(self):
        self.check(self.headers.get("Origin") == self.server.origin, "wrong origin")
        self.check(self.headers.get("X-Requested-With") == "XMLHttpRequest", "gateway marker missing")
        self.check(not self.headers.get("Authorization") and not self.headers.get("Cookie"), "credentials")

    def do_GET(self):
        if self.server.mode == "profileSlow" and self.path == "/fixture/release-detail":
            if not self.server.posted.wait(5):
                return self.reply({}, 408)
            self.server.polled.set()
            return self.reply({})
        if self.server.mode in ("pauseSend", "slowWrite") and self.path == "/fixture/send-started":
            return self.reply({}, 200 if self.server.posted.wait(5) else 408)
        if self.server.mode in ("pauseSend", "slowWrite") and self.path == "/fixture/release-send":
            self.server.polled.set()
            return self.reply({})
        self.common()
        url = urlparse(self.path)
        path = url.path
        mode = self.server.mode
        if mode == "profileSlow" and self.path == "/api/events?patches=1&window=1&tasks=changes&keepalive=1":
            # The parked runtime can attempt its normal upgrade while detail is held.
            self.check(self.headers.get("Upgrade", "").lower() == "websocket", "expected an event upgrade")
            return self.reply({}, 503)
        if mode in ("html", "401", "403", "307", "bad") and path != "/unexpected":
            return self.reply({}, 200 if mode in ("html", "bad") else int(mode), mode == "html")
        if path == "/api/computers":
            self.server.snapshots += 1
            if mode == "transient" and self.server.snapshots == 2:
                return self.reply({}, 502, html=True)
            if mode == "createOverlap" and self.server.snapshots == 2:
                time.sleep(0.35)
            if mode in ("archiveLegacy", "archiveLegacyTmux", "archiveEarlyLegacy"):
                return self.reply(dict(computers=[dict(machine, providers=[
                    dict(id="copilot", available=True), dict(id="claude", available=True, supportsLaunchIdentity=True)])]))
            if mode == "archiveSidePause":
                return self.reply(dict(computers=[dict(machine, providers=[
                    dict(id="copilot", available=True, supportsSideQuestions=True)])]))
            return self.reply(dict(computers=[machine]))
        if path == "/api/sessions":
            if mode == "slowWrite" and self.server.posted.is_set() and not self.server.polled.is_set():
                time.sleep(1.25)  # Simulate a delayed roster response while the send is outstanding.
            rows = [session, dict(session, id="s-2", title="Other", status="running")]
            if mode == "archiveLegacyTmux":
                rows[0] = dict(session, executionMode="tmux", status="running")
            if mode in overlap and self.server.snapshots > 1:
                self.check(self.server.posted.wait(5), "launch never started")
                row = dict(session, id="new")
                if mode in ("archiveEarly", "archiveEarlyMoved"): row["launchId"] = self.server.launch
                if mode == "archiveEarlyMoved": row["cwd"] = "/workspace/subfolder"
                if mode == "archiveConflict": row["launchId"] = "other-launch"
                rows.append(row)
            if mode == "archiveLaunch" and self.server.snapshots == 2:
                return self.reply({}, 502)
            if mode in ("archiveLaunch", "archiveLegacy", "archiveDefaults") and base in self.server.writes:
                rows.append(dict(session, id="new"))
                if self.server.writes.count(base) == 2:
                    rows.append(dict(session, id="next"))
            if mode == "archiveOrphan" and self.server.snapshots > 1: rows = rows[1:]
            if (mode == "createOverlap" and self.server.snapshots > 2) or (mode == "success" and base in self.server.writes):
                rows.append(dict(session, id="new"))
            return self.reply(dict(sessions=rows,
                                   answeredComputerIds=[] if mode == "cached" else ["forge"],
                                   pairingGenerations={"forge": "gen-2" if mode == "replaced" else "gen-1"}))
        if path == "/api/session-order":
            if mode in ("profileAutoOpen", "profileRepeatOpen") and not self.server.writes:
                return self.reply(dict(sessionOrder=dict(revision=1, unread=[], order={})))
            if mode in ("profileReading", "profileReadLater"):
                return self.reply(dict(sessionOrder=dict(revision=1, unread=["forge:s-2"], order={})))
            if mode == "hiddenStart": return self.reply(dict(sessionOrder=dict(revision=1,hidden=["forge:s-1"],order={})))
            return self.reply(dict(sessionOrder=dict(revision=1, bootstrapped=True, unread=["forge:s-1"], order={})))
        if path == "/api/settings":
            if mode == "archiveDefaults":
                runtime = dict(model="field-model", reasoningEffort="high", contextTier="long_context", mode="plan")
                return self.reply(dict(settings=dict(profileId="lab", revision=1,
                    values=dict(newSessionRuntimes=dict(copilot=runtime)))))
            return self.reply(dict(settings=dict(profileId="lab",revision=1,values={})))
        if mode == "archiveDefaults" and path == "/api/computers/forge/providers/copilot/runtime":
            return self.reply(dict(models=[dict(id="field-model", name="Field", reasoningEfforts=["high"],
                                               contextTiers=["long_context"])]))
        if path == "/api/session-categories":
            return self.reply(dict(sessionCategories=dict(revision=1, categories=[])))
        if path == "/api/last-opened-session":
            return self.reply(dict(lastOpened=None))
        if path == "/api/manager":
            return self.reply(dict(available=True, status="idle", messages=[message], queued=0, managedSessions=[]))
        if path in (base + "/s-1", base + "/s-2", base + "/new"):
            self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive read")
            sid = path.split("/")[-1]
            if "opened" in parse_qs(url.query):
                self.check(mode != "profileReading", "slow detail acknowledged notifications before display")
                if mode in profile_opens:
                    self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1",
                               "notification acknowledgment omitted the displayed pairing")
                    self.server.acknowledgments += 1
            elif mode == "profilePolling" and sid == "s-2":
                if not self.server.posted.is_set():
                    self.server.posted.set()
                    self.check(self.server.polled.wait(2), "poll never superseded the detail")
                else:
                    self.server.polled.set()
                    time.sleep(0.25)
                    return self.reply(dict(session=dict(session, id=sid, messages=[dict(message, content="newest")])))
            if mode in ("profileReading", "profileBlockedLater") and sid == "s-2" and "opened" not in url.query:
                time.sleep(0.35)
            if mode == "profileReadLater" and sid == "s-2":
                self.check(self.server.posted.wait(2), "no pending Read Later")
            if mode == "profileSlow" and sid == "s-1":
                self.check(not self.server.posted.is_set(), "repeated parked detail read")
                self.server.posted.set()
                self.check(self.server.polled.wait(5), "parked detail was never released")
            if mode in ("slow", "switchHub") and sid == "s-1":
                time.sleep(0.35)
            if mode in overlap and self.server.snapshots == 2:
                self.server.polled.set()
            if mode == "archiveLegacyTmux":
                return self.reply(dict(session=dict(session, executionMode="tmux", status="running")))
            return self.reply(dict(session=dict(session, id="wrong" if mode == "mismatch" else sid,
                                                messages=[dict(message, content=sid)])))
        if path == base + "/s-2/knowledge-root":
            return self.reply(dict(binding=dict(computerId="forge", sessionId="s-2", rootId=None,
                                                revision=0, available=False)))
        if path == base + "/s-2/tasks":
            if mode in ("profilePanel", "profileReadLater"):
                self.server.polled.set()
            return self.reply(dict(supported=False, runningCount=0, tasks=[]))
        if path == base + "/s-1/knowledge-root":
            return self.reply(dict(binding=dict(computerId="forge", sessionId="s-1", rootId="r",
                                                knowledgeBasePath="/library", revision=1, available=True)))
        if path == base + "/s-1/tasks":
            self.check(parse_qs(url.query).get("summary") == ["1"], "task details instead of summary")
            return self.reply(dict(supported=True, runningCount=1, tasks=[
                dict(id="t1", type="agent", status="running", description="Compile")]))
        self.check(False, "unexpected GET: " + path)
        self.reply({}, 404)

    def do_PUT(self):
        if self.server.mode in profile_opens:
            self.common()
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.server.writes.append(self.path)
            if self.server.mode == "profileReadLater" and self.path == "/api/session-order/forge/s-2":
                self.check(body == {"unread": True}, "session opening reversed Read Later")
                self.server.posted.set()
                self.check(self.server.polled.wait(2), "inspector blocked on Read Later")
                return self.reply(dict(sessionOrder=dict(revision=2, unread=["forge:s-2"], order={})))
            if self.path == "/api/last-opened-session":
                sid = "s-2" if self.server.mode in ("profilePolling", "profilePanel", "profileBlockedLater") else "s-1"
                self.check(body == dict(computerId="forge", sessionId=sid), "wrong last-opened session")
                if self.server.mode == "profilePanel":
                    self.check(self.server.polled.wait(0.8), "reading position blocked the inspector")
                if self.server.mode == "profileRepeatOpen" and len(self.server.writes) == 1:
                    time.sleep(0.35)
                return self.reply(dict(lastOpened=body))
            if self.path == "/api/session-order/forge/s-1":
                self.check(body == {"unread": False}, "wrong unread mutation")
                if self.server.mode == "profileReopen":
                    if len(self.server.writes) == 1:
                        self.check(self.server.posted.wait(2), "stale unread write blocked the new visit")
                        return self.reply({}, 409)
                    self.server.posted.set()
                else:
                    time.sleep(0.35)
                return self.reply(dict(sessionOrder=dict(revision=2, unread=[], order={})))
        self.check(False, "unexpected read or selection write: " + self.path)
        self.reply({}, 400)

    def do_POST(self):
        self.common()
        self.server.writes.append(self.path)
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path == "/api/manager/messages":
            self.check(body == {"answerOnly": True, "content": "Where?"}, "invalid Oracle Ask")
            return self.reply(dict(message=dict(message, role="user", answerOnly=True, content="Where?")), 202)
        self.check(self.headers.get("x-agentic-remote-pairing-generation") == "gen-1", "missing generation")
        if self.path == base:
            launch = body.pop("launchId", None)
            if self.server.mode in ("archiveLegacy", "archiveEarlyLegacy"):
                self.check(launch is None, "unsupported launch identity")
            else:
                self.check(bool(re.fullmatch("[0-9a-fA-F-]{36}", launch or "")), "launch identity")
            if self.server.mode in overlap:
                self.server.launch = launch
                self.server.posted.set()
                self.check(self.server.polled.wait(5), "launch response did not overlap a completed roster read")
            expected = dict(cwd="/workspace", provider="copilot", mode="interactive",
                            allowAllPermissions=False, terminalBacked=False)
            if self.server.mode == "archiveDefaults":
                expected.update(mode="plan", model="field-model", reasoningEffort="high", contextTier="long_context")
            self.check(body == expected, "unsafe create or ignored saved runtime")
            sid = "next" if self.server.writes.count(base) == 2 else "new"
            return self.reply(dict(session=dict(session, id=sid, launchId=launch, runtime=dict(mode=expected["mode"]))), 201)
        if self.path == base + "/s-1/messages":
            if self.server.mode == "archiveLegacy":
                self.check(body == dict(content="Hello", enqueue=True), "unsupported delivery identity or unsafe fallback")
                return self.reply(dict(session=session), 202)
            self.check(body == dict(content="Hello", enqueue=False), "unsafe message")
            if self.server.mode == "pauseSend":
                self.server.posted.set()
                self.server.polled.wait(5)
            if self.server.mode in ("uncertain", "workspaceError", "htmlWrite", "profileWarning", "archiveUncertain", "archiveErased"):
                return self.reply({}, 502, html=self.server.mode == "htmlWrite")
            if self.server.mode == "slowWrite":
                self.server.posted.set()
                time.sleep(13)  # Keep the write outstanding beyond the ordinary 12-second request timeout.
                self.check(self.server.polled.wait(6), "send released before the passive refresh completed")
            if self.server.mode == "refused":
                return self.reply(dict(error="Pairing changed", uncertainDelivery=False), 409)
            if self.server.mode in ("slowSend", "profileBusy"):
                time.sleep(0.35)
            return self.reply(dict(session=session), 202)
        self.check(False, "unexpected mutation")
        self.reply({}, 400)


def run(mode, writes):
    with ThreadingHTTPServer(("127.0.0.1", 0), Handler) as server:
        server.origin = f"http://127.0.0.1:{server.server_port}"
        server.mode, server.errors, server.writes, server.snapshots = mode, [], [], 0
        server.posted, server.polled = threading.Event(), threading.Event()
        server.acknowledgments = 0
        thread = threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        try:
            subprocess.run([sys.argv[1], server.origin, mode], check=True, timeout=25)
        finally:
            server.shutdown()
        if mode in profile_opens:
            opens = profile_opens[mode]
            if server.acknowledgments != opens or server.writes.count("/api/last-opened-session") != opens:
                server.errors.append(("missing or repeated explicit open", server.acknowledgments, opens))
        if server.errors or len(server.writes) != writes:
            raise RuntimeError((mode, server.errors, server.writes))
        print(f"PASS {mode} ({writes} writes)", flush=True)


cases = {case: 0 for case in ["html", "401", "403", "307", "bad", "cached", "replaced",
                               "mismatch", "slow", "switchHub", "transient", "sampleCount"]}
cases.update(archiveOnly=0,archiveDelivered=1,archiveUncertain=1,hiddenStart=0,archiveDamaged=0,archiveOrphan=0)
cases.update(archiveErased=1, archiveLaunch=2, archiveEarly=1, archiveEarlyMoved=1, archiveEarlySummary=1, archiveEarlyLegacy=1,
             archiveConflict=1, archiveLegacy=2, archiveDefaults=1,
             archiveLegacyTmux=0, archiveSidePause=0)
cases.update(normal=3, uncertain=1, slowSend=1, workspaceError=1, htmlWrite=1, refused=1,
             slowWrite=1, createOverlap=1, profileSwitch=0, profileBusy=1, profileSlow=0, profileWarning=1,
             privateLAN=0, profileReading=0, profileReopen=3, profilePolling=1, profileAutoOpen=3, profileRepeatOpen=2,
             profileReadLater=1, profilePanel=1, profileBlockedLater=1)
cases.update(pauseSend=1)
if __name__ == "__main__":
    for case in sys.argv[2:] or cases:
        run(case, cases[case])

if __name__ == "__main__" and len(sys.argv) == 2:
    command = [sys.argv[1], "--profiles", "local.profile-checks." + str(uuid.uuid4())]
    try:
        for stage in ("seed", "restore"):
            subprocess.run(command + [stage], check=True, timeout=10)
    finally:
        subprocess.run(command + ["cleanup"], check=True, timeout=10)
    print("PASS profile migration, process restart, selection, validation, CRUD and safe storage")
