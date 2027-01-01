"""Drive the phone client against synthetic data on loopback only."""
from http.server import ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit
import base64
import subprocess
import json
import uuid
import sys
import threading
import time

from fixture import Handler, machine, session, message, base

actions = {"interactive", "uncertain", "organizationOffline", "deniedSend", "expiredSend", "expiredCreate",
           "question", "changed", "permission", "plan", "mcp", "queued",
           "terminal", "terminalRetry", "legacy", "becameBusy", "waitingRace", "archiveKeep", "archiveClear"}

reader_scenarios = ("workspaceRefresh", "workspaceMarkdownImages", "knowledgeMarkdownImages", "workspaceRecovery",
                    "knowledgeRecovery", "knowledgeRemote", "workspaceDamagedPDF")
workspace = base + "/s-1/workspace"
knowledge = "/api/knowledge/roots/notes"
png = ("iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAAAPklEQVR4nO3OMQ0AIAwAsAnCD2Y4ufCE"
       "t7lgS2hSAY2xZytRPhASEhKqHggJCb0OrXtaERISEqomJCT0XSgBgvVeeU2veS0AAAAASUVORK5CYII=")


def damaged_pdf():
    # The second page has no drawable area. Exercise the real Core Graphics renderer.
    objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] /Resources << >> >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 50] /Contents [] >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 0 0] /Contents [] >>",
    ]
    data = "%PDF-1.4\n"
    offsets = []
    for index, obj in enumerate(objects, 1):
        offsets.append(len(data))
        data += f"{index} 0 obj\n{obj}\nendobj\n"
    xref = len(data)
    data += "xref\n0 5\n0000000000 65535 f \n"
    data += "".join(f"{offset:010} 00000 n \n" for offset in offsets)
    data += f"trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n"
    return base64.b64encode(data.encode("ascii")).decode("ascii")


class PhoneHandler(Handler):
    def do_GET(self):
        url = urlsplit(self.path)
        mode = self.server.mode
        self.server.reads.append(url.path)
        if mode == "organizationCurrentHub":
            if url.path == "/api/session-order":
                self.common()
                return self.reply(dict(sessionOrder=dict(revision=1, order={"forge": ["forge:s-1", "forge:s-2"]})))
            if url.path == "/api/session-categories":
                self.common()
                return self.categories(bool(self.server.writes))
        if mode == "organizationOffline":
            if url.path in ("/api/fixture/offline", "/api/fixture/online"):
                self.common()
                self.server.offline = url.path.endswith("/offline")
                return self.reply({})
            if self.server.offline:
                self.common()
                return self.reply({}, 503)
            if url.path == "/api/session-categories":
                self.common()
                return self.reply(dict(sessionCategories=dict(revision=1, collapsedShows="none", categories=[
                    dict(id="field", name="Fieldwork", collapsed=True,
                         sessions=["forge:s-2", "forge:s-1", "forge:unknown"])])))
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
            if (mode, self.server.snapshots) in (("networkRecovery", 1), ("workspaceRecovery", 2), ("knowledgeRecovery", 4)):
                return self.reply({}, 503)
            if mode == "knowledgeRemote":
                return self.reply(dict(computers=[machine, dict(machine, id="atlas", name="Atlas",
                                                                lifecycleGeneration=f"atlas-{self.server.snapshots}")]))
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
        if url.path == "/api/sessions" and mode == "knowledgeRemote":
            self.common()
            return self.reply(dict(sessions=[session], answeredComputerIds=["forge", "atlas"],
                                   pairingGenerations={"forge": "gen-1", "atlas": f"atlas-{self.server.snapshots}"}))
        if mode == "workspaceRecovery" and self.server.snapshots == 3 and url.path == base + "/s-1":
            self.common()
            self.check(parse_qs(url.query).get("passive") == ["1"], "active read")
            return self.reply({}, 503)
        if mode == "workspaceRecovery" and self.server.snapshots >= 5 and url.path in ("/api/sessions", base + "/s-1"):
            self.common()
            moved = dict(session, cwd="/moved")
            if url.path == "/api/sessions":
                return self.reply(dict(sessions=[moved], answeredComputerIds=["forge"], pairingGenerations={"forge": "gen-1"}))
            self.check(parse_qs(url.query).get("passive") == ["1"], "active read")
            return self.reply(dict(session=dict(moved, messages=[message])))
        if url.path.endswith("/s-1/knowledge-root"):
            self.common()
            if mode == "knowledgeRecovery" and self.server.snapshots == 2:
                return self.reply({}, 503)
            root = dict(id="notes", name="Field notes", path="/notes", computerId="forge",
                        computerName="Forge", lifecycleGeneration="gen-1")
            if mode == "knowledgeRemote":
                root.update(computerId="atlas", computerName="Atlas", lifecycleGeneration=f"atlas-{self.server.snapshots}")
            revision = 2
            if mode == "knowledgeRecovery" and self.server.snapshots >= 5:
                # The roster recovers before the new binding. Don't reopen the path under the old one.
                time.sleep(0.35)
                revision = 3
            return self.reply(dict(binding=dict(computerId="forge", sessionId="s-1", available=True,
                                               rootId="notes", root=root, rootPath="trips", revision=revision)))
        if mode in reader_scenarios:
            owner = knowledge if mode.startswith("knowledge") else workspace
            listing = knowledge + "/entries" if owner == knowledge else workspace
            if url.path in (listing, owner + "/file"):
                return self.read_preview(url, listing, knowledge=owner == knowledge)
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

    def read_preview(self, url, listing, *, knowledge):
        self.common()
        query = parse_qs(url.query)
        path = query.get("path", [""])[0]
        self.check(query == (dict(path=[path], basePath=["trips"]) if knowledge else dict(path=[path])),
                   "incorrect reader scope: " + self.path)
        if self.server.mode == "workspaceDamagedPDF":
            item = dict(name="map.pdf", path="map.pdf", kind="pdf")
            if url.path == listing and path == ".":
                return self.reply(dict(path=".", entries=[item]))
            if url.path != listing and path == item["path"]:
                self.server.preview_reads.append((url.path, path))
                return self.reply(dict(item, base64=damaged_pdf()))
        elif self.server.mode == "workspaceRefresh":
            item = dict(name="refresh.md", path="refresh.md", kind="markdown")
            if url.path == listing and path == ".":
                return self.reply(dict(path=".", entries=[item]))
            if url.path != listing and path == item["path"]:
                self.server.preview_reads.append((url.path, path))
                read = len(self.server.preview_reads)
                if read == 2:
                    return self.reply(dict(error="Synthetic preview refresh failure"), 503)
                return self.reply(dict(item, content="# Initial preview" if read == 1 else "# Refreshed preview"))
        else:
            folder = dict(name="guides", path="guides", kind="directory")
            item = dict(name="route.md", path="guides/route.md", kind="markdown")
            if url.path == listing and path == ".":
                return self.reply(dict(path=".", entries=[folder]))
            if url.path == listing and path == folder["path"]:
                return self.reply(dict(path=path, parent=".", entries=[item]))
            if url.path != listing:
                self.server.preview_reads.append((url.path, path))
                if path == item["path"]:
                    if self.server.mode in ("workspaceRecovery", "knowledgeRecovery", "knowledgeRemote"):
                        return self.reply(dict(item, content="# Hike plan" if self.server.snapshots == 1 else "# Reopened plan"))
                    return self.reply(dict(item, content=f"""# Scoped pictures

![External]({self.server.origin}/must-not-load.png)
![Root-relative](/must-not-load.png)
![Escaping](../../must-not-load.png)
![Hidden](../.private/must-not-load.png)
![Ridge map](../media/ridge.png)
"""))
                if path == "media/ridge.png":
                    return self.reply(dict(name="ridge.png", path=path, kind="image", base64=png))
        self.check(False, "unexpected scoped read: " + self.path)
        return self.reply({}, 404)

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
                (mode in ("queued", "uncertain", "organizationOffline", "deniedSend", "interactive", "terminal", "terminalRetry", "becameBusy", "archiveKeep", "archiveClear")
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
        if mode in ("uncertain", "organizationOffline", "archiveKeep", "archiveClear"): return self.reply({}, 502)
        if mode == "terminalRetry":
            if len(self.server.writes) == 1:
                self.server.first_delivery = delivery
                return self.reply({}, 502)
            self.check(self.server.first_delivery == delivery, "failed preflight replaced the uncertain delivery ID")
        if mode in ("terminal", "terminalRetry"):
            return self.reply(dict(session=session, receipt=dict(deliveryId=delivery, sessionId="s-1", state="queued")))
        return self.reply(dict(session=session))

    def categories(self, collapsed):
        return self.reply(dict(sessionCategories=dict(revision=2 if collapsed else 1, collapsedShows="none",
            categories=[dict(id="field", name="Fieldwork", collapsed=collapsed, sessions=["forge:s-1"])])))

    def do_PATCH(self):
        if self.server.mode != "organizationCurrentHub" or self.path != "/api/session-categories/field":
            return self.refuse()
        self.common()
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if self.server.writes:
            self.check(body == dict(revision=2, collapsed=False), "wrong second revision")
            self.server.writes.append(self.path)
            return self.reply({}, 503)
        self.check(body == dict(revision=1, collapsed=True), "expected one revision-checked collapse")
        self.server.writes.append(self.path)
        self.categories(True)

    do_PUT = do_DELETE = refuse


def check(binary, mode):
    with ThreadingHTTPServer(("127.0.0.1", 0), PhoneHandler) as server:
        server.mode = mode
        server.origin = "http://127.0.0.1:" + str(server.server_port)
        server.errors, server.reads, server.writes, server.preview_reads = [], [], [], []
        server.snapshots = 0
        server.offline = False
        thread = threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        try:
            result = subprocess.run([binary, server.origin, mode], timeout=25)
        finally:
            server.shutdown()
            thread.join()
        assert not server.errors, server.errors
        result.check_returncode()
        if mode == "workspaceRefresh":
            assert server.preview_reads == [(workspace + "/file", "refresh.md")] * 3, server.preview_reads
        elif mode == "workspaceDamagedPDF":
            assert server.preview_reads == [(workspace + "/file", "map.pdf")], server.preview_reads
        elif mode in ("workspaceRecovery", "knowledgeRecovery", "knowledgeRemote"):
            owner = knowledge if mode.startswith("knowledge") else workspace
            count = 1 if mode == "knowledgeRemote" else 2
            assert server.preview_reads == [(owner + "/file", "guides/route.md")] * count, server.preview_reads
        elif mode in ("workspaceMarkdownImages", "knowledgeMarkdownImages"):
            owner = knowledge if mode == "knowledgeMarkdownImages" else workspace
            assert set(server.preview_reads) == {(owner + "/file", "guides/route.md"),
                                                 (owner + "/file", "media/ridge.png")}, server.preview_reads
        details = [path for path in server.reads if "/sessions/" in path]
        if mode in ("cached", "old", "missing", "offline", "prerelease"):
            assert not details, details
        if mode in ("success", "local", "newer", "replacement"):
            assert details == ["/api/computers/forge/sessions/s-1",
                               "/api/computers/forge/sessions/s-1/knowledge-root"], details
        expected = {"interactive": [base + "/s-1/messages", "/api/manager/messages", base],
                    "organizationCurrentHub": ["/api/session-categories/field"] * 2,
                    "deniedSend": [base + "/s-1/messages"],
                    "uncertain": [base + "/s-1/messages"], "organizationOffline": [base + "/s-1/messages"],
                    "expiredSend": [base + "/s-1/messages"],
                    "expiredCreate": [base], "question": [base + "/s-1/user-input/q"],
                    "archiveKeep": [base + "/s-1/messages"], "archiveClear": [base + "/s-1/messages"],
                    "queued": [base + "/s-1/messages"], "terminal": [base + "/s-1/messages"],
                    "terminalRetry": [base + "/s-1/messages"] * 2,
                    "becameBusy": [base + "/s-1/messages"]}.get(mode, [])
        assert server.writes == expected, (mode, server.writes)
        print("PASS", mode, len(expected), "synthetic writes")


def main(args):
    scenarios = ("success", "local", "newer", "cached", "old", "missing", "offline", "prerelease",
                 "mismatch", "replaced", "replacement", "401", "403", "307", "html", "reader", "expired",
                 "networkRecovery", "organizationProjection", "organizationDrag", "organizationCurrentHub",
                 *sorted(actions), *reader_scenarios)
    if not args or set(args[1:]) - set(scenarios):
        raise SystemExit("usage: phone_fixture.py PHONE_CHECKS [SCENARIO ...]\n" + " ".join(scenarios))
    binary, *selected = args
    failed = []
    for scenario in selected or scenarios:
        try:
            check(binary, scenario)
        except (AssertionError, subprocess.SubprocessError) as error:
            print(f"FAIL {scenario}: {error}", file=sys.stderr, flush=True)
            failed.append(scenario)
    if failed:
        raise SystemExit("Failed phone scenarios: " + ", ".join(failed))


if __name__ == "__main__":
    main(sys.argv[1:])
