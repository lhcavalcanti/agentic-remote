"""Reading and Knowledge checks against a disposable, loopback-only hub."""
from fixture import Handler, ThreadingHTTPServer, base
import json
import subprocess
import sys
import threading
import time

roots = "/api/knowledge/roots"
session = base + "/s-1"
root = dict(id="r", name="Notes", computerId="forge", computerName="Forge", path="/library",
            createdAt="2026-01-01T01:01:01Z", lifecycleGeneration="gen-1")
added = dict(root, id="new", path="/canonical/notes")
entry = dict(name="a & b.md", path="a & b.md", kind="markdown")


class Reading(Handler):
    def do_GET(self):
        self.common()
        s = self.server
        if self.path == session + "/knowledge-root":
            return self.reply(dict(binding=s.binding))
        if s.mode == "resourceDenied" and self.path in (
                session + "/workspace/file?path=outside.md", roots + "/r/file?path=outside.md&basePath=docs"):
            return self.reply(dict(error="Workspace browsing is restricted to the session folder"), 403)
        if self.path == roots:
            return self.reply(dict(roots=[root, dict(root, id="old", lifecycleGeneration="gen-0")]))
        if self.path == roots + "/r/entries?path=.":
            return self.reply(dict(path=".", entries=[dict(path="my notes", name="my notes", kind="directory")]))
        if self.path == roots + "/r/entries?path=.&basePath=docs":
            return self.reply(dict(path=".", entries=[entry]))
        if self.path == roots + "/r/file?path=a%20%26%20b.md&basePath=docs":
            if s.mode == "switch":
                time.sleep(.2)
            return self.reply(dict(entry, content="hello"))
        if self.path == session + "/workspace/search?query=a%20%2B%20b&path=src":
            if s.mode == "scope":
                return self.reply(dict(results=[dict(entry, path="src2/other.md")], truncated=False))
            return self.reply(dict(results=[dict(entry, path="src/a & b.md", line=7, snippet="a + b")], truncated=True))
        super().do_GET()

    def payload(self, endpoint):
        self.common()
        self.check(self.path == endpoint, "unexpected Knowledge route")
        self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "missing generation")
        self.server.writes.append(self.path)
        return json.loads(self.rfile.read(int(self.headers["Content-Length"])))

    def do_POST(self):
        payload = self.payload(roots)
        self.check(payload == dict(computerId="forge", path="/workspace/notes"), "wrong catalog input")
        self.reply(dict(root=added), 201)

    def do_PUT(self):
        s = self.server
        payload = self.payload(session + "/knowledge-root")
        rev = s.binding["revision"]
        if s.mode == "conflict":
            return self.reply(dict(binding=s.binding), 409)
        if s.mode == "wrong":
            return self.reply(dict(binding=dict(s.binding, sessionId="s-2", rootId=None, revision=2, available=False)))
        expected = {1: dict(rootId="new", rootPath="my notes"), 2: dict(rootId=None),
                    3: dict(knowledgeBasePath="notes/new", create=True)}
        self.check(payload == dict(expected[rev], expectedRevision=rev), "wrong root mutation")
        s.binding = dict(computerId="forge", sessionId="s-1", revision=rev+1, rootId=None, available=False)
        if rev != 2:
            s.binding.update(rootId="new", root=added, rootPath="my notes" if rev == 1 else ".", available=True,
                             knowledgeBasePath="/canonical/notes/my notes" if rev == 1 else "/canonical/notes")
        self.reply(dict(binding=s.binding))


cases = dict(document=0, roots=4, read=0, resourceDenied=0, switch=0, scope=0, wrong=1, conflict=1)
for mode in sys.argv[2:] or cases:
    with ThreadingHTTPServer(("127.0.0.1", 0), Reading) as s:
        s.origin = f"http://127.0.0.1:{s.server_port}"
        s.mode, s.errors, s.writes, s.snapshots = mode, [], [], 0
        s.binding = dict(computerId="forge", sessionId="s-1", rootId="r", rootPath="docs", revision=1,
                         knowledgeBasePath="/library/docs", root=root, available=True)
        threading.Thread(target=s.serve_forever, args=(.02,), daemon=True).start()
        try:
            result = subprocess.run([sys.argv[1], s.origin, "reading-" + mode], timeout=20)
        finally:
            s.shutdown()
        if result.returncode or s.errors or len(s.writes) != cases[mode]:
            raise RuntimeError((mode, result.returncode, s.errors, s.writes))
        print("PASS reading", mode, flush=True)
