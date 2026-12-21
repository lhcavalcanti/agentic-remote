"""Synthetic Knowledge navigator checks. No credentials, real hubs or persisted user data."""
from fixture import Handler, ThreadingHTTPServer, base, machine, session
from urllib.parse import parse_qs, urlparse
import json
import subprocess
import sys
import threading
import time


def entry(path, kind="markdown"):
    return dict(name=path.split("/")[-1], path=path, kind=kind)


class Browser(Handler):
    root = dict(id="r", name="Library", computerId="forge", computerName="Forge",
                path="/library", lifecycleGeneration="gen-1")
    saved = dict(root, id="saved", name="canonical", path="/library/canonical")

    def do_GET(self):
        s = self.server
        url = urlparse(self.path)
        if s.mode.startswith("park") and url.path.startswith("/fixture/"):
            if url.path == "/fixture/waiting":
                return self.reply({}, 200 if s.waiting.wait(5) else 408)
            if url.path == "/fixture/replace":
                s.replaced = True
            elif url.path == "/fixture/release":
                s.release.set()
            return self.reply({})
        self.common()
        args = parse_qs(url.query)
        if s.mode == "no-sessions":
            if url.path == "/api/sessions":
                return self.reply(dict(sessions=[], answeredComputerIds=["forge"],
                                       pairingGenerations={"forge": "gen-1"}))
            if url.path.startswith(base + "/"):
                self.check(False, "Standalone Knowledge requested a session resource")
                return self.reply({}, 404)
        if s.mode == "offline" and url.path == "/api/sessions":
            return self.reply(dict(sessions=[session], answeredComputerIds=[] if s.snapshots == 2 else ["forge"],
                                   pairingGenerations={"forge":"gen-1"}))
        if s.mode == "catalog" and s.catalog and url.path.startswith(base + "/"):
            self.check(False, "Catalog browser requested a session resource after deselection")
            return self.reply({}, 404)
        generation = "gen-2" if s.mode in ("pairing", "catalog") and s.snapshots > 1 else "gen-1"
        if s.mode == "parkPairing" and s.replaced:
            generation = "gen-2"
            if url.path == "/api/computers":
                return self.reply(dict(computers=[dict(machine, lifecycleGeneration=generation)]))
            if url.path == "/api/sessions":
                return self.reply(dict(sessions=[session], answeredComputerIds=["forge"],
                                       pairingGenerations={"forge": generation}))
        if s.mode in ("pairing", "catalog") and url.path == "/api/computers":
            s.snapshots += 1
            return self.reply(dict(computers=[dict(machine, lifecycleGeneration=f"gen-{s.snapshots}")]))
        if s.mode in ("replacement", "pairing", "catalog") and url.path == "/api/sessions":
            rows = [session]
            if s.snapshots > 1 and s.mode == "replacement":
                rows = [dict(session, id="s-2", replacedSessionIds=["s-1"])]
            return self.reply(dict(sessions=rows, answeredComputerIds=["forge"],
                                   pairingGenerations={"forge": generation}))
        if url.path.endswith("/knowledge-root"):
            if s.mode == "legacy":
                return self.reply({}, 404)
            sid = url.path.split("/")[-2]
            root = dict(self.root, lifecycleGeneration=generation)
            binding = dict(sessionId=sid, computerId="forge", available=True, rootId="r", root=root,
                           revision=1, rootPath="docs", knowledgeBasePath="/library/docs")
            if s.mode == "binding" and s.snapshots > 1:
                binding.update(revision=2, rootPath="other", knowledgeBasePath="/library/other")
            if s.mode == "unavailable":
                binding.update(available=False)
            if ((s.mode == "root" and s.writes == ["POST", "PUT"]) or
                    (s.mode == "partial" and s.writes == ["POST", "PUT", "PUT"])):
                binding.update(revision=2, rootId="saved", root=self.saved, rootPath=".",
                               knowledgeBasePath="/library/canonical")
            return self.reply(dict(binding=binding))
        if url.path == "/api/knowledge/roots":
            if s.mode == "catalog":
                s.catalog = True
                return self.reply(dict(roots=[
                    dict(self.root, id="expired", lifecycleGeneration="old"),
                    dict(self.root, lifecycleGeneration=generation),
                    dict(self.saved, lifecycleGeneration=generation),
                    dict(self.root, id="bad", path="relative"),
                ]))
            return self.reply(dict(roots=[self.root]))
        if s.mode == "catalog" and url.path.startswith("/api/knowledge/roots/saved/"):
            if url.path.endswith("/file"):
                self.check(args == {"path": ["other.md"]}, "wrong file or session base in second root")
                return self.reply(dict(entry("other.md"), content="another-private-preview"))
            self.check(args == {"path": ["."]}, "wrong folder or session base in second root")
            return self.reply(dict(path=".", entries=[entry("other.md")]))
        if url.path == "/api/computers/forge/directories":
            self.check(args == {"path": ["/outside/home"], "scope": ["all"]}, "wrong picker scope")
            return self.reply(dict(path="/outside/home", parent="/outside",
                                   directories=[dict(path="/outside/home/notes", name="notes")]))
        if url.path == "/api/knowledge/roots/r/entries" and args == {"path": ["alias"]}:
            return self.reply(dict(path="canonical", entries=[]))
        if s.mode == "aliases" and url.path == "/api/knowledge/roots/r/entries" and args == {"path": ["."]}:
            return self.reply(dict(path=".", entries=[dict(entry("docs", "directory"), name="alias"),
                                                      entry("docs", "directory"), entry("docs/sub", "directory")]))
        if url.path.startswith("/api/knowledge/roots/r/") or "/workspace" in url.path:
            path = args["path"][0]
            workspace = "/workspace" in url.path
            if s.mode in ("no-sessions", "parkCatalog") or s.catalog:
                self.check(args == {"path": [path]}, "Standalone Knowledge was scoped to a session folder")
            elif not workspace:
                # The delayed file request belongs to revision 1 even if it arrives after /computers.
                expected = "other" if s.mode == "binding" and s.snapshots > 1 and path != "slow.md" else "docs"
                self.check(args.get("basePath") == [expected], "nested scope missing or stale")
            if url.path.endswith("/file"):
                if path == "slow.md" and s.mode.startswith("park"):
                    s.files.append(path)
                    if not s.waiting.is_set():
                        s.waiting.set()
                        self.check(s.release.wait(8), "file not released")
                        return self.reply(dict(entry(path), content="obsolete response"))
                    self.check(not s.replaced, "pending file requested on replacement pairing")
                    return self.reply(dict(entry(path), content="fresh requested file"))
                if path == "slow.md":
                    time.sleep(.25)
                if path == "missing.md":
                    return self.reply({}, 404)
                s.files.append(path)
                return self.reply(dict(entry(path), content=f"preview-private-{len(s.files)}"))
            if url.path.endswith("/search"):
                self.check(path == "docs2" and args["query"] == ["a & b"], "unscoped search")
                return self.reply(dict(results=[dict(entry("docs2/note.md"), line=2,
                                                     snippet="snippet-private")], truncated=True))
            s.folders.append(path)
            if s.mode == "tree" and path == "docs2" and s.folders.count(path) == 2:
                return self.reply({}, 502)
            if s.mode == "invalid":
                return self.reply(dict(path=path, entries=[entry("docs2", "directory")]))
            if s.mode == "aliases":
                entries = {
                    ".": [entry("docs", "directory"), dict(entry(".", "directory"), name="loop"),
                          dict(entry("other.md"), name="bad:alias")],
                    "aliases-only": [dict(entry("docs", "directory"), name="shortcut")],
                    "docs": [dict(entry("docs/note.md"), name="alias.txt", kind="text"), entry("docs/note.md"),
                             dict(entry("docs", "directory"), name="self"), dict(entry(".", "directory"), name="up"),
                             dict(entry("other", "directory"), name="elsewhere"), entry("docs/sub", "directory"),
                             dict(entry("docs/sub", "directory"), name="second"), entry("docs/sub/deep.md")],
                    "unsafe": [entry("unsafe/safe.md"), dict(entry("../outside.md"), name="unsafe")],
                    "hidden": [entry("hidden/safe.md"), dict(entry("hidden/.secret"), name="visible")],
                }.get(path, [])
                return self.reply(dict(path=path, entries=entries))
            entries = {
                ".": [entry("ref10.md"), entry("docs10", "directory"), entry("ref2.md"),
                      entry("docs2", "directory")],
                "docs2": [entry("docs2/note.md"), entry("docs2/sub", "directory")],
                "docs2/sub": [entry("docs2/sub/book.md")],
            }.get(path, [])
            return self.reply(dict(path=path, entries=entries))
        super().do_GET()

    def refuse(self):
        self.server.errors.append("unrequested mutation " + self.path)
        self.reply({}, 405)

    def do_POST(self):
        if self.server.mode not in ("root", "partial"):
            return self.refuse()
        self.common()
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "catalog generation")
        self.check(self.path == "/api/knowledge/roots" and not self.server.writes and
                   payload == dict(computerId="forge", path="/library/canonical"), "wrong root add")
        self.server.writes.append("POST")
        self.reply(dict(root=self.saved), 201)

    def do_PUT(self):
        if self.server.mode == "parkRefused":
            self.common()
            payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.check(self.path == "/api/session-order/forge/s-1" and payload == {"unread": True},
                       "unexpected Read Later mutation")
            self.server.writes.append("PUT")
            return self.reply(dict(error="Read Later refused"), 409)
        if self.server.mode not in ("root", "partial"):
            return self.refuse()
        self.common()
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.check(self.path == base + "/s-1/knowledge-root" and self.server.writes in (["POST"], ["POST", "PUT"]) and
                   payload == dict(rootId="saved", expectedRevision=1), "wrong nested binding")
        self.server.writes.append("PUT")
        if self.server.mode == "partial" and len(self.server.writes) == 2:
            return self.reply(dict(uncertainDelivery=False), 409)
        self.reply(dict(binding=dict(computerId="forge", sessionId="s-1", revision=2, rootId="saved",
                                    root=self.saved, rootPath=".", available=True)))

    do_PATCH = do_DELETE = refuse


for mode in sys.argv[2:] or ["invalid", "aliases", "root", "click", "tree", "restore", "reopen", "race", "replacement", "pairing",
                             "binding", "unavailable", "search", "legacy", "offline", "partial", "localAnchor", "no-sessions",
                             "catalog", "parkOpen", "parkPairing", "parkCatalog", "parkRefused", "parkReselected"]:
    with ThreadingHTTPServer(("127.0.0.1", 0), Browser) as s:
        s.origin = f"http://127.0.0.1:{s.server_port}"
        s.mode, s.errors, s.writes, s.snapshots = mode, [], [], 0
        s.folders, s.files = [], []
        s.catalog = False
        s.waiting, s.release, s.replaced = threading.Event(), threading.Event(), False
        threading.Thread(target=s.serve_forever, args=(.02,), daemon=True).start()
        try:
            result = subprocess.run([sys.argv[1], s.origin, "knowledge-browser-" + mode], timeout=20)
        finally:
            s.shutdown()
        if mode == "tree" and s.folders != [".", "docs2", "docs2", "docs2"]:
            s.errors.append(("non-lazy or redundant requests", s.folders))
        if mode == "partial" and s.writes != ["POST", "PUT", "PUT"]:
            s.errors.append("duplicate root creation or missing link")
        if mode == "parkRefused" and s.writes != ["PUT"]:
            s.errors.append(("expected one refused Read Later", s.writes))
        if mode.startswith("park"):
            expected = 2 if mode in ("parkOpen", "parkCatalog") else 1
            if s.files.count("slow.md") != expected:
                s.errors.append(("wrong slow.md request count", s.files.count("slow.md"), expected))
        if mode == "localAnchor" and len(s.files) != 1:
            s.errors.append("same-file navigation reloaded the document")
        if result.returncode or s.errors:
            raise RuntimeError((mode, result.returncode, s.errors))
        print("PASS knowledge-browser", mode, flush=True)
