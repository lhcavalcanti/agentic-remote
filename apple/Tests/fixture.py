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

machine = dict(id="forge", name="Forge", isLocal=False, online=True,
               lifecycleGeneration="gen-1", providers=[dict(id="copilot", available=True)])
session = dict(id="s-1", title="Index the trails", cwd="/workspace", provider="copilot",
               executionMode="sdk", computerId="forge", computerName="Forge",
               status="idle", updatedAt="2026-12-17T18:31:00Z", messages=[])
message = dict(id="m-1", role="assistant", content="Ready.", createdAt=session["updatedAt"])
base = "/api/computers/forge/sessions"


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, value, status=200, html=False):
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
        self.common()
        url = urlparse(self.path)
        path = url.path
        mode = self.server.mode
        if mode in ("html", "401", "403", "307", "bad") and path != "/unexpected":
            return self.reply({}, 200 if mode in ("html", "bad") else int(mode), mode == "html")
        if path == "/api/computers":
            self.server.snapshots += 1
            if mode == "transient" and self.server.snapshots == 2:
                return self.reply({}, 502, html=True)
            if mode == "createOverlap" and self.server.snapshots == 2:
                time.sleep(0.35)
            return self.reply(dict(computers=[machine]))
        if path == "/api/sessions":
            rows = [session, dict(session, id="s-2", title="Other", status="running")]
            if mode == "archiveOrphan" and self.server.snapshots > 1: rows = rows[1:]
            if (mode == "createOverlap" and self.server.snapshots > 2) or (mode == "success" and base in self.server.writes):
                rows.append(dict(session, id="new"))
            return self.reply(dict(sessions=rows,
                                   answeredComputerIds=[] if mode == "cached" else ["forge"],
                                   pairingGenerations={"forge": "gen-2" if mode == "replaced" else "gen-1"}))
        if path == "/api/session-order":
            if mode == "hiddenStart": return self.reply(dict(sessionOrder=dict(revision=1,hidden=["forge:s-1"],order={})))
            return self.reply(dict(sessionOrder=dict(revision=1, bootstrapped=True, unread=["forge:s-1"], order={})))
        if path == "/api/settings":
            return self.reply(dict(settings=dict(profileId="lab",revision=1,values={})))
        if path == "/api/session-categories":
            return self.reply(dict(sessionCategories=dict(revision=1, categories=[])))
        if path == "/api/last-opened-session":
            return self.reply(dict(lastOpened=None))
        if path == "/api/manager":
            return self.reply(dict(available=True, status="idle", messages=[message], queued=0, managedSessions=[]))
        if path in (base + "/s-1", base + "/s-2", base + "/new"):
            self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive read")
            sid = path.split("/")[-1]
            if mode in ("slow", "switchHub", "profileSlow") and sid == "s-1":
                time.sleep(0.35)
            return self.reply(dict(session=dict(session, id="wrong" if mode == "mismatch" else sid,
                                                messages=[dict(message, content=sid)])))
        if path == base + "/s-2/knowledge-root":
            return self.reply(dict(binding=dict(computerId="forge", sessionId="s-2", rootId=None,
                                                revision=0, available=False)))
        if path == base + "/s-2/tasks":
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

    def do_POST(self):
        self.common()
        self.server.writes.append(self.path)
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.path == "/api/manager/messages":
            self.check(body == {"answerOnly": True, "content": "Where?"}, "invalid Oracle Ask")
            return self.reply(dict(message=dict(message, role="user", answerOnly=True, content="Where?")), 202)
        self.check(self.headers.get("x-agentic-remote-pairing-generation") == "gen-1", "missing generation")
        if self.path == base:
            launch = body.pop("launchId", "")
            self.check(bool(re.fullmatch("[0-9a-fA-F-]{36}", launch)), "launch identity")
            self.check(body == dict(cwd="/workspace", provider="copilot", mode="interactive",
                                    allowAllPermissions=False, terminalBacked=False), "unsafe create")
            return self.reply(dict(session=dict(session, id="new", launchId=launch)), 201)
        if self.path == base + "/s-1/messages":
            self.check(body == dict(content="Hello", enqueue=False), "unsafe message")
            if self.server.mode in ("uncertain", "workspaceError", "htmlWrite", "profileWarning", "archiveUncertain"):
                return self.reply({}, 502, html=self.server.mode == "htmlWrite")
            if self.server.mode == "slowWrite":
                time.sleep(13)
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
        thread = threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        try:
            subprocess.run([sys.argv[1], server.origin, mode], check=True, timeout=25)
        finally:
            server.shutdown()
        if server.errors or len(server.writes) != writes:
            raise RuntimeError((mode, server.errors, server.writes))
        print(f"PASS {mode} ({writes} POST)", flush=True)


cases = {case: 0 for case in ["html", "401", "403", "307", "bad", "cached", "replaced",
                               "mismatch", "slow", "switchHub", "transient", "sampleCount"]}
cases.update(archiveOnly=0,archiveDelivered=1,archiveUncertain=1,hiddenStart=0,archiveDamaged=0,archiveOrphan=0)
cases.update(normal=3, uncertain=1, slowSend=1, workspaceError=1, htmlWrite=1, refused=1,
             slowWrite=1, createOverlap=1, profileSwitch=0, profileBusy=1, profileSlow=0, profileWarning=1,
             privateLAN=0)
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
