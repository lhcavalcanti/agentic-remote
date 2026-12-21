"""Interactive, loopback-only sign-in and native API checks through real WebKit."""
from http.server import ThreadingHTTPServer
from fixture import Handler, base
import sys
import json
import subprocess
import threading
import time


class Protected(Handler):
    def page(self, html):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(html.encode())

    def common(self):
        self.check(self.headers.get("Cookie") == "fixture=yes", "request outside signed-in context")
        self.check(not self.headers.get("Authorization"), "unexpected credentials")
        self.check(self.headers.get("X-Requested-With") == "XMLHttpRequest", "gateway marker")
        self.check(self.headers.get("X-Transcript-Window") == "500", "window header")
        if self.command == "POST":
            self.check(self.headers.get("Origin") == self.server.origin, "wrong write origin")
        self.server.calls += 1

    def do_GET(self):
        if self.path == "/favicon.ico":
            return self.reply({}, 404)
        if self.path == "/health":
            if not self.headers.get("Cookie"):
                self.server.logins += 1
                return self.page('<title>Fixture gate</title><form action="/fixture-login" method="POST">'
                                 '<button>Continue fixture</button></form><script>window.fetch=()=>null</script>')
            if self.server.mode == "wrongRole":
                return self.reply({"ok": True, "role": "node"})
            return self.reply({"ok": True, "role": "hub"})
        if self.server.mode == "resourceDenied" and self.path == base + "/s-1/workspace/file?path=outside.md":
            self.common()
            return self.reply(dict(error="Workspace browsing is restricted to the session folder"), 403)
        if self.server.mode == "repairedOpen" and "opened=1" in self.path:
            self.common()
            self.server.acknowledgments += 1
            self.check(self.path.startswith(base + "/s-2?") and "passive=1" in self.path, "wrong acknowledgment")
            self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1",
                       "signed acknowledgment omitted the displayed pairing")
            return self.reply(dict(error="Pairing changed"), 409)
        if self.path == "/api/computers":
            if self.server.mode == "deadline" and self.server.snapshots:
                time.sleep(20)
            if self.server.mode == "expire" and self.server.snapshots:
                self.common()
                return self.reply({}, 401)
            if self.server.mode in ("redirect", "forbidden", "expiredHTML", "badShape", "html502"):
                self.common()
                return self.reply({}, {"redirect": 307, "forbidden": 403, "html502": 502}.get(self.server.mode, 200),
                                  self.server.mode in ("expiredHTML", "html502"))
            if self.server.mode == "stale":
                time.sleep(0.6)
        super().do_GET()

    def do_PUT(self):
        self.common()
        self.check(self.server.mode == "repairedOpen" and self.path == "/api/last-opened-session", "unexpected PUT")
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.check(body == dict(computerId="forge", sessionId="s-2"), "wrong last-opened session")
        return self.reply(dict(lastOpened=body))

    def do_POST(self):
        if self.path == "/fixture-login":
            self.check(not self.headers.get("Cookie"), "sign-in retained across connections")
            self.send_response(303)
            self.send_header("Set-Cookie", "fixture=yes; HttpOnly; SameSite=Strict; Path=/")
            self.send_header("Location", "/health")
            self.end_headers()
            return
        if self.server.mode == "postRedirect" and self.path == base + "/s-1/messages":
            self.common()
            self.server.writes.append(self.path)
            return self.reply({}, 307)
        super().do_POST()


def run(mode, expected_writes):
    with ThreadingHTTPServer(("127.0.0.1", 0), Protected) as server:
        server.origin = f"http://127.0.0.1:{server.server_port}"
        server.mode, server.errors, server.writes = mode, [], []
        server.calls = server.snapshots = server.logins = 0
        server.acknowledgments = 0
        threading.Thread(target=server.serve_forever, args=(0.03,), daemon=True).start()
        try:
            result = subprocess.run([sys.argv[1], server.origin, mode], timeout=35)
        finally:
            server.shutdown()
        expected_logins = 2 if mode == "success" else 1
        if mode == "repairedOpen" and server.acknowledgments != 1:
            server.errors.append("missing or repeated signed acknowledgment")
        if mode in ("wrongRole", "cancel") and server.calls:
            server.errors.append("API before sign-in")
        if result.returncode or server.errors or len(server.writes) != expected_writes or server.logins != expected_logins:
            raise RuntimeError((mode, result.returncode, server.errors, server.calls, server.logins, server.writes))
        print(f"PASS signed native {mode} ({expected_writes} hub POST)", flush=True)


for case in sys.argv[2:] or ("cancel", "wrongRole", "success", "stale", "repairedOpen", "navigate", "expire", "redirect", "deadline",
                            "forbidden", "resourceDenied", "expiredHTML", "badShape", "html502", "uncertain", "postRedirect"):
    run(case, {"success": 3, "uncertain": 1, "postRedirect": 1}.get(case, 0))
