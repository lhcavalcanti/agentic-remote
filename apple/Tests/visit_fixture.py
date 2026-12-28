"""Deterministically hold real loopback operations until the Swift client releases each one."""
import json
import subprocess
import sys
import threading
from urllib.parse import urlparse

from fixture import Handler, ThreadingHTTPServer, base, machine, session


class Visit(Handler):
    def hold(self, name):
        s = self.server
        self.check(not s.started[name].is_set(), "repeated " + name)
        s.started[name].set()
        self.check(s.release[name].wait(8), "missing release " + name)

    def do_GET(self):
        s = self.server
        path = urlparse(self.path).path
        if path.startswith("/fixture/"):
            self.check(not self.headers.get("Authorization") and not self.headers.get("Cookie"), "unexpected identity")
            op, _, name = path[9:].partition("-")
            if op == "wait":
                return self.reply({}, 200 if s.started[name].wait(6) else 408)
            if op == "release":
                s.release[name].set()
            elif op == "replace":
                s.generation = "gen-2"
            else:
                self.check(False, "unexpected barrier")
            return self.reply({})
        self.check("opened=" not in self.path, "notification acknowledgement from a retired visit")
        if path == "/api/computers":
            self.common()
            return self.reply(dict(computers=[dict(machine, lifecycleGeneration=s.generation)]))
        if path == "/api/sessions":
            self.common()
            return self.reply(dict(sessions=[dict(session, revision=10), dict(session, id="s-2", revision=10)],
                                   answeredComputerIds=["forge"], pairingGenerations={"forge": s.generation}))
        if path in (base + "/s-1", base + "/s-2"):
            self.common()
            self.check("passive=1" in self.path, "active detail fetch")
            if path.endswith("s-2") and s.mode == "hiddenOpen":
                self.hold("open")
            return self.reply(dict(session=dict(session, id=path.split("/")[-1], revision=10, foregroundTurnActive=False)))
        if self.path == base + "/s-1/workspace/file?path=README":
            self.common()
            self.hold("file")
            return self.reply(dict(name="README", path="README", kind="markdown", content="A content"))
        if self.path == base + "/s-1/workspace/file?path=fresh" and s.mode == "refused":
            self.common()
            return self.reply(dict(name="fresh", path="fresh", kind="text", content="fresh content"))
        super().do_GET()

    def do_POST(self):
        self.common()
        self.check(self.path == base + "/s-1/messages", "wrong message destination")
        self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "unbound send")
        self.check(json.loads(self.rfile.read(int(self.headers["Content-Length"]))) ==
                   dict(content="Hello", enqueue=False), "wrong message")
        self.hold("send")
        self.reply(dict(session=dict(session, revision=11, status="running", foregroundTurnActive=False)), 202)

    def do_PUT(self):
        self.common()
        self.check(self.path == "/api/session-order/forge/s-1", "unexpected order write")
        self.check(json.loads(self.rfile.read(int(self.headers["Content-Length"]))) == {"unread": True}, "wrong read mark")
        self.hold("order")
        if self.server.mode == "refused":
            return self.reply(dict(error="Read Later declined"), 409)
        self.reply(dict(sessionOrder=dict(revision=2, unread=["forge:s-1"], order={})))


cases = {"park": {"file", "send"}, "roundTrip": {"file", "send"}, "held": {"file", "order"},
         "refused": {"file", "order"}, "selection": {"file"}, "replacement": {"file"},
         "pause": {"file"}, "disconnect": {"file"}, "hiddenOpen": {"open"}}
failed = []
for mode in sys.argv[2:] or cases:
    with ThreadingHTTPServer(("127.0.0.1", 0), Visit) as server:
        server.origin = f"http://127.0.0.1:{server.server_port}"
        server.mode, server.generation = mode, "gen-1"
        server.errors, server.writes, server.snapshots = [], [], 0
        server.started = {n: threading.Event() for n in ("file", "send", "open", "order")}
        server.release = {n: threading.Event() for n in server.started}
        threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True).start()
        try:
            result = subprocess.run([sys.argv[1], server.origin, "visit-" + mode], timeout=25)
        finally:
            server.shutdown()
        observed = {name for name, latch in server.started.items() if latch.is_set()}
        if result.returncode or server.errors or observed != cases[mode]:
            print("FAIL visit", mode, result.returncode, server.errors, sorted(observed), flush=True)
            failed.append(mode)
        else:
            print("PASS visit", mode, sorted(observed), flush=True)
if failed:
    sys.exit("Failed visits: " + ", ".join(failed))
