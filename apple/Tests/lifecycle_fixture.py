"""Synthetic lifecycle admissions, identity checks, and delivery receipts."""
import json
import subprocess
import sys
import threading
import time
from urllib.parse import quote
from fixture import Handler, ThreadingHTTPServer, base, machine, session

queue = [dict(id=f"item-{i}", content=f"original {i}", createdAt=session["updatedAt"]) for i in (1, 2)]
current = base + "/s-1"
dispatch = ("POST", "/queue/item-2/dispatch/confirmed", {"content": "rewrite", "expectedContent": "original 2"})
clear = ("POST", "/clear", {})
delete = ("DELETE", "", None)
closed_at = session["updatedAt"]
reclosed_at = "2026-12-18T18:31:00Z"
retained_delete = ("DELETE", "/closed?closedAt=" + quote(closed_at, safe=""), None)
cases = {
    "restart": ("POST", "/restart", {}),
    "recover": ("POST", "/recover", {"reason": "manual"}),
    "error": ("POST", "/recover", {"reason": "provider-error"}),
    "stalePrompt": ("POST", "/recover", {"reason": "stale-sdk-interaction"}),
    "tmux": ("POST", "/tmux", {}),
    "pin": ("PATCH", "/retention", {"pinned": True}),
    "archive": ("PATCH", "/retention", {"idleDays": 30}),
    "unlimited": ("PATCH", "/retention", {"idleDays": None}),
    "autopilot": ("PATCH", "/runtime", dict(model="model", reasoningEffort="high", mode="autopilot", contextTier="default")),
    "plan": ("PATCH", "/runtime", dict(model="model", reasoningEffort="high", mode="plan", contextTier="default")),
    "cancel": ("POST", "/tasks/t/cancel?summary=1", {}),
    "stop": ("POST", "/cancel", {}),
    "streamStop": ("POST", "/cancel", {}),
    "streamEdit": ("PATCH", "/queue/item-2", {"content": "rewrite"}),
    "streamReplace": None, "changedQueue": None,
    "edit": ("PATCH", "/queue/item-2", {"content": "rewrite"}),
    "delete": delete, "wrongAck": delete,
    "history": retained_delete, "historyClosed": retained_delete,
    "historyReopened": retained_delete, "historyReclosed": retained_delete, "historyLegacy": retained_delete,
    "historyUncertain": retained_delete,
    "historyOldOwner": retained_delete, "historyArchived": None, "historyInterrupted": None,
    "clear": clear, "legacyPairing": None, "wrongOwner": clear, "sameID": clear, "wrongLineage": clear,
    "earlyClear": clear, "earlyConflict": clear, "earlyRecover": ("POST", "/recover", {"reason": "manual"}),
    "sent": dispatch, "refused": dispatch, "uncertain": dispatch, "missingAttempt": dispatch,
    "wrongPrompt": dispatch, "gateway": dispatch, "dispatchChanged": dispatch, "dispatchLegacy": dispatch,
    "dispatchOldOwner": dispatch,
    "explicitOpen": None, "oldNodeRead": None, "lateOpen": None, "pollOpen": None,
}
cases.update(dict.fromkeys("historyChanged draft repaired stale switched archived interrupted seed livePrompt claude queuedClear "
                           "busyTask legacy noTmux tmuxTask tmuxUnavailable catalog runtimeBusy offlineProvider "
                           "dispatchBusy dispatchUnsupported claimed trusted planBusy cannotCancel replacedTask localCommand bypass".split()))


class Lifecycle(Handler):
    def do_GET(self):
        s, mode = self.server, self.server.mode
        if self.path == "/fixture/started":
            return self.reply({}, 200 if s.started.wait(4) else 408)
        if self.path == "/fixture/release":
            s.superseded.set()
            return self.reply({})
        if self.path == "/api/computers":
            s.snapshots += 1
            provider = dict(id=(s.row or session)["provider"], available=mode != "offlineProvider", terminalBacked=True,
                            supportsBackgroundTasks=True, supportsSessionRetention=True,
                            supportsQueuedPromptDispatch=mode != "dispatchUnsupported",
                            supportsTmuxMigration=mode != "noTmux")
            if mode != "legacy":
                provider["supportsContextRecovery"] = True
            generation = "gen-2" if mode == "repaired" and s.snapshots > 1 else "gen-1"
            version = "1.15.0" if mode == "oldNodeRead" else "1.15.1"
            return self.reply(dict(computers=[dict(machine, providers=[provider], lifecycleGeneration=generation, version=version)]))
        if self.path in ("/api/history", "/api/closed-sessions"):
            s.history += 1
            previous = dict(session, id="old", isOpen=False, closedAt=session["updatedAt"], revision=1)
            if mode == "historyArchived":
                previous.update(closedAt=None, archivedAt=session["updatedAt"])
            if mode == "historyInterrupted":
                previous.update(closedAt=None, interruption=dict(detectedAt=session["updatedAt"], previousStatus="running"))
            if mode == "historyChanged" and s.history > 1:
                previous.update(isOpen=True, revision=2)
            if mode in ("historyReopened", "historyReclosed") and s.writes:
                return self.reply(dict(sessions=[]))
            return self.reply(dict(sessions=[previous]))
        if self.path == "/api/sessions":
            rows = ([] if s.row is None else [s.row]) + [dict(session, id="s-2")]
            return self.reply(dict(sessions=rows, pairingGenerations={"forge": "gen-1"}, answeredComputerIds=["forge"]))
        if mode in ("lateOpen", "pollOpen") and self.path.startswith(base + "/s-2?"):
            self.common()
            self.check("passive=1" in self.path, "provider activation")
            if "opened=1" in self.path:
                s.acks += 1
                self.check(mode == "pollOpen" and s.opens == 1, "acknowledged before display")
                self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "wrong pairing")
                if not s.opens:
                    time.sleep(.2)
            elif mode == "pollOpen" and not s.started.is_set():
                s.started.set()
                self.check(s.superseded.wait(3), "poll did not supersede the open")
            elif mode == "pollOpen":
                s.superseded.set()
                return self.reply(dict(session=dict(session, id="s-2", messages=[
                    dict(id="updated", role="assistant", content="newest", createdAt=session["updatedAt"])])))
            else:
                time.sleep(.2)
            return self.reply(dict(session=dict(session, id="s-2")))
        if self.path.startswith(current + "?") or self.path.startswith(base + "/new?"):
            s.reads += 1
            if mode == "explicitOpen":
                self.check("opened=1" in self.path, "explicit open omitted the acknowledgment")
                self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1",
                           "explicit open omitted the selected pairing")
            if mode == "oldNodeRead":
                self.check(False, "desktop touched a node that ignores passive reads")
            if mode == "switched" and s.reads > 1:
                time.sleep(.15)
            if mode == "stale" and s.reads > 1:
                return self.reply(dict(session=dict(s.row, revision=12)))
            if mode in ("streamStop","streamEdit","streamReplace","changedQueue") and s.reads > 1:
                current_row=dict(s.row, revision=12, updatedAt="2026-12-18T12:34:56Z")
                if mode == "streamReplace": current_row.update(launchId="replacement")
                if mode == "changedQueue": current_row.update(queuedPrompts=queue[:1])
                return self.reply(dict(session=current_row))
            return self.reply(dict(session=s.row))
        if self.path == current + "/tasks?summary=1":
            if mode in ("cancel", "cannotCancel", "replacedTask"):
                s.task_reads += 1
                started = "2026-12-18T14:00:00Z" if mode == "replacedTask" and s.task_reads > 1 else "2026-12-18T12:00:00Z"
                return self.reply(dict(supported=True, runningCount=1,
                                       tasks=[dict(id="t", description="Build", status="running", startedAt=started,
                                                   canCancel=mode != "cannotCancel")]))
            busy = mode in ("busyTask", "tmuxTask")
            return self.reply(dict(supported=mode != "tmuxUnavailable", runningCount=0,
                                   tasks=[dict(id="t", description="Build", status="queued")] if busy else []))
        if self.path == current + "/runtime":
            models = [dict(id="model", name="Model", reasoningEfforts=["high"], contextTiers=["default"])]
            return self.reply(dict(current={}, models=[] if mode == "catalog" else models,
                                   status="running" if mode == "runtimeBusy" else "idle"))
        super().do_GET()

    def change(self):
        self.common()
        s, mode = self.server, self.server.mode
        if mode == "pollOpen" and self.command == "PUT" and self.path == "/api/last-opened-session":
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.check(body == dict(computerId="forge", sessionId="s-2"), "wrong last-opened session")
            s.opens += 1
            return self.reply(dict(lastOpened=body))
        self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "generation")
        raw = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        body = json.loads(raw) if raw else None
        s.writes.append((self.command, self.path, body))
        if self.command == "DELETE":
            if mode == "historyOldOwner":
                return self.reply(dict(error="This computer must be updated before deleting a retained session. Nothing was deleted."), 409)
            if mode == "historyLegacy":
                return self.reply({}, 404)
            if mode == "historyUncertain":
                return self.reply(dict(uncertainDelivery=True), 409)
            if mode == "historyReopened":
                return self.reply(dict(error="The session is not retained as closed."), 409)
            if mode == "historyReclosed" and self.path != base + "/old/closed?closedAt=" + quote(reclosed_at, safe=""):
                return self.reply(dict(error="This session was reopened after you confirmed. Reload and retry.",
                                       uncertainDelivery=False), 409)
            if mode == "wrongAck":
                return self.reply({})
            if mode == "delete":
                s.row = None
            self.send_response(204)
            self.end_headers()
            return
        if self.path.endswith(("/dispatch", "/dispatch/confirmed")):
            if mode == "dispatchOldOwner":
                return self.reply(dict(error="Update the owning runtime to dispatch confirmed queued edits. Nothing was sent."), 409)
            if mode == "dispatchChanged":
                return self.reply(dict(error="The queued prompt changed."), 409)
            if mode == "dispatchLegacy":
                return self.reply({}, 404)
            if mode == "gateway":
                return self.reply({}, 502)
            outcome = mode if mode in ("refused", "uncertain") else "sent"
            receipt = dict(promptId="item-1" if mode == "wrongPrompt" else "item-2",
                           outcome=outcome, session=dict(s.row, queuedPrompts=queue[:1]))
            if mode != "missingAttempt":
                receipt["attemptId"] = "attempt"
            if outcome == "refused":
                receipt.update(restored=True, session=s.row)
            if outcome == "uncertain":
                receipt.update(delivery="accepted")
            if mode == "sent":
                s.row = receipt["session"]
            return self.reply(receipt)
        if self.path.endswith(("/clear", "/recover")):
            s.row = dict(s.row, id="s-1" if mode == "sameID" else "new",
                         computerId="wrong" if mode == "wrongOwner" else "forge",
                         replacedSessionIds=["other"] if mode == "wrongLineage" else ["s-1"])
            if mode.startswith("early"):
                reply = s.row
                if mode == "earlyConflict": s.row = dict(reply, replacedSessionIds=["unrelated"])
                s.started.set()
                self.check(s.superseded.wait(4), "poll did not finish before the replacement reply")
                return self.reply(dict(session=reply))
        if mode in ("stop","streamStop"):
            return self.reply(dict(ok=True))
        if mode == "cancel":
            return self.reply(dict(supported=True, runningCount=0, tasks=[]))
        if mode == "tmux":
            s.row.update(executionMode="tmux")
        if mode in ("autopilot", "plan"):
            s.row.update(runtime=body)
        if self.path.endswith("/retention"):
            s.row["retention"].update(body)
        return self.reply(dict(session=s.row))

    do_DELETE = do_PATCH = do_POST = do_PUT = change


def run(mode):
    with ThreadingHTTPServer(("127.0.0.1", 0), Lifecycle) as server:
        server.origin = f"http://127.0.0.1:{server.server_port}"
        server.mode, server.errors, server.writes = mode, [], []
        server.snapshots = server.reads = server.history = server.task_reads = 0
        server.row = row = dict(session, isOpen=True, revision=11, queuedPrompts=queue, queuedCount=2,
                                retention=dict(pinned=False, idleDays=14))
        if mode in ("clear", "earlyClear", "earlyConflict", "legacyPairing", "wrongOwner", "wrongLineage", "sameID", "stale", "switched"):
            row.update(queuedPrompts=[], queuedCount=0)
        if mode in ("restart", "error", "stalePrompt"):
            row.update(status="error")
        if mode in ("stop", "streamStop","streamEdit","streamReplace","changedQueue", "offlineProvider", "dispatchBusy", "planBusy", "cancel", "cannotCancel"):
            row.update(status="running")
        if mode in ("stalePrompt", "livePrompt"):
            row.update(pendingUserInput=dict(requestId="request", stale=mode == "stalePrompt"))
        if mode == "claude": row.update(provider="claude")
        if mode == "seed": row.update(recoverySeedState="pending")
        if mode == "archived": row.update(archivedAt=session["updatedAt"])
        if mode == "interrupted": row.update(interruption=dict(detectedAt=session["updatedAt"], previousStatus="running"))
        if mode == "claimed": row.update(queuedDispatch=dict(state="uncertain"))
        if mode == "trusted": row.update(queuedPrompts=[queue[0], dict(queue[1], folderTrustRequestId="trust")])
        server.acks = server.opens = 0
        server.started, server.superseded = threading.Event(), threading.Event()
        threading.Thread(target=server.serve_forever, args=(.01,), daemon=True).start()
        try:
            # Reuse the Swift assertions for definite refusal and refreshed history.
            swift_mode = "historyReopened" if mode == "historyReclosed" else mode
            subprocess.run([sys.argv[1], server.origin, "lifecycle-" + swift_mode], timeout=12, check=True)
        finally:
            server.shutdown()
        expected = []
        if cases[mode]:
            method, suffix, body = cases[mode]
            path = base + "/old" if mode.startswith("history") else current
            expected.append((method, path + suffix, body))
        if mode in ("historyReopened", "historyReclosed"):
            assert server.history >= 3, "a definite delete refusal did not refresh history"
        if mode in ("lateOpen", "pollOpen"):
            assert server.acks == server.opens == int(mode == "pollOpen"), "lost or duplicated read acknowledgment"
        if server.writes != expected or server.errors:
            raise AssertionError((mode, server.writes, server.errors))
        print("PASS lifecycle-" + mode, flush=True)


if __name__ == "__main__":
    failed = []
    for case in sys.argv[2:] or cases:
        try:
            run(case)
        except (AssertionError, subprocess.SubprocessError) as error:
            failed.append(case)
            print(f"FAIL lifecycle-{case}: {error}", file=sys.stderr, flush=True)
    if failed:
        sys.exit("Failed lifecycle cases: " + ", ".join(failed))
