"""Exercise WebKit itself. No access to cookies through a WebKit or script bridge."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import subprocess
import sys
import threading


class Gateway(BaseHTTPRequestHandler):
    def handle(self):
        try:
            super().handle()
        except ConnectionResetError:
            if getattr(self, "raw_requestline", None):
                raise
            # WebKit may tear down a speculative socket before it sends any request.

    def log_message(self, *args):
        pass

    def do_GET(self):
        cookie = self.headers.get("Cookie")
        if self.path == "/favicon.ico":
            self.send_error(404)
            return
        self.server.events.append((self.path, cookie == "sample=ok", bool(cookie)))
        body = b""
        if self.path == "/api/computers":
            self.send_response(403)
        elif self.path in ("/?computer=forge&session=sample", "/"):
            self.send_response(302)
            self.send_header("Location", "/signin")
        elif self.path == "/signin":
            self.send_response(302)
            self.send_header("Set-Cookie", "sample=ok; HttpOnly; Path=/; SameSite=Lax")
            self.send_header("Location", "/workspace")
        elif self.path == "/workspace" and cookie == "sample=ok":
            self.send_response(200)
            body = b"<title>Fixture workspace</title><h1>Offline fixture</h1>"
        elif self.path == "/outside":
            self.send_response(302)
            self.send_header("Location", f"http://localhost:{self.server.server_port}/forbidden")
        else:
            self.send_response(400)
        self.send_header("Content-Type", "text/html")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


with ThreadingHTTPServer(("127.0.0.1", 0), Gateway) as server:
    server.events = []
    threading.Thread(target=server.serve_forever, daemon=True).start()
    result = subprocess.run([sys.argv[1], f"http://127.0.0.1:{server.server_port}"], timeout=50)
    server.shutdown()
    native = ("/api/computers", False, False)
    expected = [native] + [("/?computer=forge&session=sample", False, False), ("/signin", False, False),
                           ("/workspace", True, True), native, ("/outside", True, True)] * 2
    expected += [("/", False, False), ("/signin", False, False), ("/workspace", True, True)] * 2
    if server.events != expected or result.returncode:
        raise RuntimeError((result.returncode, server.events))
    print("PASS real WebKit: sign-in, four isolated stores, no native cookies, external HTTP blocked, profile switch/cancel/disconnect")
