"""Drive the phone client against synthetic data on loopback only."""
from http.server import ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit
import subprocess
import json
import uuid
import sys
import threading

from fixture import Handler, machine, session, message, base

actions = {"interactive", "uncertain", "deniedSend", "expiredSend", "expiredCreate",
           "question", "changed", "permission", "plan", "mcp", "queued",
           "terminal", "terminalRetry", "legacy", "becameBusy", "waitingRace", "archiveKeep", "archiveClear"}


class PhoneHandler(Handler):
    def do_GET(self):
        url = urlsplit(self.path)
        mode = self.server.mode
        self.server.reads.append(url.path)
        if mode in actions:
            if url.path == "/api/sessions" and base in self.server.writes:
                self.common()
                return self.reply(dict(sessions=[session, dict(session, id="new")], answeredComputerIds=["forge"],
                                       pairingGenerations={"forge": "gen-1"}))
            if mode in ("terminal", "terminalRetry", "legacy", "becameBusy", "waitingRace"):
                row = dict(session, executionMode="tmux" if mode in ("terminal", "terminalRetry", "legacy") else "sdk")
                if url.path == "/api/sessions":
                    self.common()
                    return self.reply(dict(sessions=[row], answeredComputerIds=["forge"], pairingGenerations={"forge":"gen-1"}))
                if url.path == base + "/s-1":
                    self.common()
                    self.check(parse_qs(url.query).get("passive") == ["1"], "non-passive preflight")
                    if self.server.reads.count(url.path) > 1:
                        if mode == "becameBusy": row["status"] = "running"
                        if mode == "waitingRace": row["status"] = "waiting"
                        if mode == "terminalRetry" and self.server.reads.count(url.path) == 3:
                            return self.reply({}, 503)
                    return self.reply(dict(session=dict(row, messages=[message])))
            if mode in ("question", "changed", "permission", "plan", "mcp", "queued"):
                row = dict(session, status="running" if mode == "queued" else "waiting")
                if mode == "permission":
                    row["pendingPermission"] = dict(requestId="p", title="Run", options=[
                        dict(optionId="yes", name="Allow", kind="allow_once")])
                elif mode != "queued":
                    prompt = dict(requestId="q", question="Which route?", allowFreeform=True, choices=["North", "South"])
                    if mode == "changed" and self.server.reads.count(base + "/s-1") > 1:
                        prompt["question"] = "Other route?"
                    if mode == "plan":
                        prompt["planApproval"] = dict(provider="copilot", actions=["interactive"], markdown="Run")
                    if mode == "mcp":
                        prompt["mcpServerName"] = "third-party"
                    row["pendingUserInput"] = prompt
                if url.path == "/api/sessions":
                    self.common()
                    return self.reply(dict(sessions=[row], answeredComputerIds=["forge"], pairingGenerations={"forge":"gen-1"}))
                if url.path == base + "/s-1":
                    self.common()
                    self.check(parse_qs(url.query).get("passive") == ["1"], "active read")
                    return self.reply(dict(session=dict(row, messages=[message])))
            if url.path == base + "/new/knowledge-root":
                self.common()
                return self.reply(dict(binding=dict(computerId="forge", sessionId="new", available=False)))
        if url.path == "/api/computers" and mode not in ("401", "403", "307", "html"):
            self.common()
            self.server.snapshots += 1
            if mode == "networkRecovery" and self.server.snapshots == 1:
                return self.reply({}, 503)
            if mode == "expired" and self.server.snapshots == 2:
                return self.reply({}, 401)
            version = {"old": "1.15.0", "missing": None, "local": None,
                       "prerelease": "1.15.1-beta.2", "newer": "1.15.10"}.get(mode, "1.15.1")
            providers = [dict(id="copilot", available=True, supportsLaunchIdentity=mode != "legacy")]
            return self.reply(dict(computers=[dict(machine, version=version, providers=providers, isLocal=mode == "local",
                                                   online=mode != "offline")]))
        if url.path == "/api/sessions" and mode == "replacement" and self.server.snapshots > 1:
            self.common()
            return self.reply(dict(sessions=[dict(session, id="new", replacedSessionIds=["s-1"])],
                                   answeredComputerIds=["forge"], pairingGenerations={"forge": "gen-1"}))
        if url.path.endswith("/s-1/knowledge-root"):
            self.common()
            root = dict(id="notes", name="Field notes", path="/notes", computerId="forge",
                        computerName="Forge", lifecycleGeneration="gen-1")
            return self.reply(dict(binding=dict(computerId="forge", sessionId="s-1", available=True,
                                               rootId="notes", root=root, rootPath="trips", revision=2)))
        if url.path.startswith("/api/knowledge/roots/notes/"):
            self.common()
            query = parse_qs(url.query)
            self.check(query.get("basePath") == ["trips"], "lost session subfolder")
            item = dict(name="route.md", path="route.md", kind="markdown")
            if url.path.endswith("/entries") and query.get("path") == ["."]:
                return self.reply(dict(path=".", entries=[item]))
            if url.path.endswith("/file") and query.get("path") == ["route.md"]:
                return self.reply(dict(item, content="# North loop"))
        super().do_GET()

    def refuse(self):
        self.server.errors.append("write: " + self.command + " " + self.path)
        self.reply({}, 405)

    def do_POST(self):
        mode = self.server.mode
        if (mode, self.path) in [("expiredSend", base + "/s-1/messages"), ("expiredCreate", base)]:
            self.common()
            self.server.writes.append(self.path)
            return self.reply({}, 403)
        if mode == "interactive" and self.path in (base, "/api/manager/messages"):
            return super().do_POST()
        if not ((mode == "question" and self.path == base + "/s-1/user-input/q") or
                (mode in ("queued", "uncertain", "deniedSend", "interactive", "terminal", "terminalRetry", "becameBusy", "archiveKeep", "archiveClear")
                 and self.path == base + "/s-1/messages")):
            return self.refuse()
        self.common()
        self.server.writes.append(self.path)
        self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "missing pairing")
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if mode == "question":
            self.check(body == dict(wasFreeform=False, answer="North"), "incorrect answer")
            return self.reply(dict(session=session))
        if mode in ("terminal", "terminalRetry"):
            delivery = body.pop("deliveryId", "")
            self.check(str(uuid.UUID(delivery)) == delivery.lower(), "delivery identity")
        self.check(body == dict(enqueue=True, content="Hello"), "unexpected steer")
        if mode == "deniedSend": return self.reply({}, 403)
        if mode in ("uncertain", "archiveKeep", "archiveClear"): return self.reply({}, 502)
        if mode == "terminalRetry":
            if len(self.server.writes) == 1:
                self.server.first_delivery = delivery
                return self.reply({}, 502)
            self.check(self.server.first_delivery == delivery, "failed preflight replaced the uncertain delivery ID")
        if mode in ("terminal", "terminalRetry"):
            return self.reply(dict(session=session, receipt=dict(deliveryId=delivery, sessionId="s-1", state="queued")))
        return self.reply(dict(session=session))

    do_PUT = do_PATCH = do_DELETE = refuse


def check(binary, mode):
    with ThreadingHTTPServer(("127.0.0.1", 0), PhoneHandler) as server:
        server.mode = mode
        server.origin = "http://127.0.0.1:" + str(server.server_port)
        server.errors, server.reads, server.writes = [], [], []
        server.snapshots = 0
        thread = threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        try:
            result = subprocess.run([binary, server.origin, mode], timeout=25)
        finally:
            server.shutdown()
            thread.join()
        assert not server.errors, server.errors
        result.check_returncode()
        details = [path for path in server.reads if "/sessions/" in path]
        if mode in ("cached", "old", "missing", "offline", "prerelease"):
            assert not details, details
        if mode in ("success", "local", "newer", "replacement"):
            assert details == ["/api/computers/forge/sessions/s-1",
                               "/api/computers/forge/sessions/s-1/knowledge-root"], details
        expected = {"interactive": [base + "/s-1/messages", "/api/manager/messages", base],
                    "deniedSend": [base + "/s-1/messages"],
                    "uncertain": [base + "/s-1/messages"], "expiredSend": [base + "/s-1/messages"],
                    "expiredCreate": [base], "question": [base + "/s-1/user-input/q"],
                    "archiveKeep": [base + "/s-1/messages"], "archiveClear": [base + "/s-1/messages"],
                    "queued": [base + "/s-1/messages"], "terminal": [base + "/s-1/messages"],
                    "terminalRetry": [base + "/s-1/messages"] * 2,
                    "becameBusy": [base + "/s-1/messages"]}.get(mode, [])
        assert server.writes == expected, (mode, server.writes)
        print("PASS", mode, len(expected), "synthetic writes")


if __name__ == "__main__":
    for scenario in ("success", "local", "newer", "cached", "old", "missing", "offline", "prerelease",
                     "mismatch", "replaced", "replacement", "401", "403", "307", "html", "reader", "expired",
                     "networkRecovery", *sorted(actions)):
        check(sys.argv[1], scenario)
