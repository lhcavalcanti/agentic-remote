"""Synthetic, read-only loopback history and native composer routing checks."""
from fixture import Handler, ThreadingHTTPServer, base, machine, message, session
from pathlib import Path
import json
import re
import subprocess
import sys
import threading
import time
from urllib.parse import parse_qs, urlsplit


def rows(mode):
    result = [dict(message, id=f"m{i}", role="activity") for i in range(705)]
    result[205].update(id="boundary+&?#/=", role="assistant", content="Not sent: before the window")
    result[703].update(id="confirmed", role="user", content="needle", deliveryConfirmed=True)
    result[704].update(id="sending", role="user", content="needle")
    if mode == "many":
        for row in result[:205]:
            row.update(role="user", content="needle", deliveryConfirmed=True)
    else:
        result[204].update(id="failed", role="user", content="needle")
        result[203].update(id="middle", role="user", content="prefix " + "x"*8_000 + "NEEDLE")
        result[202].update(role="user", content="needle", deliveryState="pending")
        result[200].update(role="user", content="needle", deliveryState="refused")
        result[198].update(role="user", content="needle", deliveryState="uncertain")
        result[196].update(role="user", content="needle", appGenerated=True)
        result[105].update(role="assistant", content="Ready")
        result[104].update(id="before-answer", role="user", content="needle")
        result[5].update(role="assistant", content="Unable to complete the response: invalid")
        result[4].update(id="rejected", role="user", content="needle")
        result[0].update(id="early", role="user", content="needle", deliveryConfirmed=True)
    return result


class Composer(Handler):
    def settings(self):
        enabled = self.server.writes[-1] if self.server.writes else True
        return dict(profileId="lab", revision=1 + len(self.server.writes),
                    values=dict(statusline=dict(enabled=enabled, computer=False, sessionId=True)))

    def do_GET(self):
        url = urlsplit(self.path)
        server = self.server
        mode = server.mode
        if mode == "statusline-settings":
            if url.path == "/api/settings":
                self.common()
                return self.reply(dict(settings=self.settings()))
            return super().do_GET()
        if mode == "generation" and server.pages:
            if url.path == "/api/computers":
                return self.reply(dict(computers=[dict(machine, lifecycleGeneration="gen-2")]))
            if url.path == "/api/sessions":
                return self.reply(dict(sessions=[session], pairingGenerations={"forge": "gen-2"},
                                       answeredComputerIds=["forge"]))
        if url.path == base + "/s-1":
            self.common()
            self.check(parse_qs(url.query) == {"window": ["500"], "passive": ["1"]}, "non-passive window")
            return self.reply(dict(session=dict(session, status="running", messages=server.rows[205:],
                                                messagesStart=205, messagesTotal=705)))
        if url.path != base + "/s-1/messages":
            return super().do_GET()
        self.common()
        before = 205 - 100 * len(server.pages)
        server.pages.append(before)
        if before <= 0 or parse_qs(url.query) != dict(before=[str(before)], beforeId=[server.rows[before]["id"]], limit=["100"]):
            self.check(False, "unsafe cursor or limit")
            return self.reply({}, 400)
        if mode in ("switch", "cancel"):
            time.sleep(.3)
        if mode == "moved":
            return self.reply({}, 409)
        start = max(0, before - 100)
        items = server.rows[start:before]
        if mode == "gap":
            start -= 1
        if mode == "empty":
            start, items = before, []
        if mode == "duplicate":
            items[0] = items[-1]
        if mode == "overlap":
            items[0] = server.rows[205]
        if mode == "invalid-id":
            items[0] = dict(message, id="")
        return self.reply(dict(messages=items, messagesStart=start, messagesTotal=700 if mode == "shrink" else 705))

    def do_POST(self):
        self.check(False, "unexpected write")
        self.reply({}, 405)

    do_PUT = do_DELETE = do_POST

    def do_PATCH(self):
        if self.server.mode != "statusline-settings" or self.path != "/api/settings":
            return self.do_POST()
        self.common()
        settings = self.settings()
        enabled = not settings["values"]["statusline"]["enabled"]
        expected = dict(changes=dict(statusline=dict(
            baseRevision=settings["revision"], value=dict(enabled=enabled, computer=False, sessionId=True))))
        data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        if data != expected:
            self.check(False, "Statusline edit did not preserve the current revision and other items")
            return self.reply({}, 400)
        self.server.writes.append(enabled)
        return self.reply(dict(settings=self.settings(), conflicts=[]))


def check_statusline_route():
    # Checks cannot import the macOS app target. Check the argument handoff at
    # its private router boundary, not the implementation of the preference edit.
    source = (Path(__file__).resolve().parents[1] / "Sources/AgenticRemote/ChatComposer.swift").read_text()
    router = re.search(r"(?ms)^    private func routeLocal\(.*?^    }", source)
    if not router:
        raise RuntimeError("Cannot locate the macOS composer's local command router")
    route = router.group()
    argument = re.search(r"\blet\s+(\w+)\s*=\s*words\.count\s*>\s*1", route)
    cases = re.findall(r'(?ms)^        case ([^\n:]+):(.*?)(?=^        (?:case |default:)|\Z)', route)
    for alias in ("/statusline", "/footer"):
        branch = next((body for labels, body in cases if f'"{alias}"' in labels), "")
        if not argument or not re.search(rf"\b{re.escape(argument[1])}\b", branch):
            raise RuntimeError(f"{alias} must use its on/off argument, not unconditionally open Interface preferences")
    print("PASS composer-extras-statusline-routing", flush=True)


def run(mode):
    if mode == "statusline":
        check_statusline_route()
        return
    with ThreadingHTTPServer(("127.0.0.1", 0), Composer) as server:
        server.origin = f"http://127.0.0.1:{server.server_port}"
        server.mode, server.errors, server.writes, server.snapshots = mode, [], [], 0
        server.rows, server.pages = rows(mode), []
        thread = threading.Thread(target=server.serve_forever, args=(.02,), daemon=True)
        thread.start()
        try:
            subprocess.run([sys.argv[1], server.origin, "composer-extras-" + mode], check=True, timeout=15)
        finally:
            server.shutdown()
        expected = [] if mode in ("local", "images", "statusline-settings") else [205, 105, 5] if mode in ("earlier", "many") else [205]
        writes = [False, True] if mode == "statusline-settings" else []
        if server.errors or server.pages != expected or server.writes != writes:
            raise RuntimeError((mode, server.errors, server.pages, server.writes))
        print("PASS composer-extras-" + mode, flush=True)


if __name__ == "__main__":
    for case in sys.argv[2:] or ["images", "local", "earlier", "many", "moved", "gap", "empty",
                                  "duplicate", "overlap", "invalid-id", "shrink", "switch", "cancel", "generation",
                                  "statusline-settings", "statusline"]:
        run(case)
