from fixture import Handler, ThreadingHTTPServer, base, session, message, machine
import base64
import json
import sys
import subprocess
import threading
import time

offers = {
    "permit": dict(pendingPermission=dict(requestId="r-1", title="Read notes?", options=[
        dict(optionId="once", name="Allow once", kind="allow_once"),
        dict(optionId="no", name="Deny", kind="reject_once")])),
    "multi": dict(pendingUserInput=dict(requestId="r-1", question="Features?", choices=["A","B"], multiSelect=True)),
    "form": dict(pendingUserInput=dict(requestId="r-1", question="Limits?", mcpServerName="tests", form=dict(fields=[
        dict(name="limit", type="integer", title="Count", required=True, minimum=1, maximum=5),
        dict(name="local", type="boolean", title="Local", required=True)]))),
    "plan": dict(pendingUserInput=dict(requestId="r-1", question="Plan?", planApproval=dict(
        markdown="## Build the index", provider="copilot", actions=["interactive","exit_only"]))),
}
offers["terminal"] = dict(pendingPermission=dict(offers["permit"]["pendingPermission"], answerInTerminal=True))
offers["stale"] = dict(pendingPermission=dict(offers["permit"]["pendingPermission"], stale=True))
offers["replaced"] = offers["permit"]
offers["terminalPlan"] = dict(pendingUserInput=dict(offers["plan"]["pendingUserInput"],
    planApproval=dict(offers["plan"]["pendingUserInput"]["planApproval"], backend="terminal")))
offers["feedback"] = offers["plan"]
offers["pagedAnswer"] = offers["multi"]
recovery = dict(recoveryDiscard=1, recoveryInFlight=0, recoveryChangedAttempt=0, recoveryMissingAttempt=0,
                recoveryInvalidAck=1, recoveryRestore=1, recoveryReplace=1, recoveryCommand=1,
                recoveryMissingToken=0, recoveryNewFailure=0, recoveryLegacyOwner=0, recoveryUnconfirmed=1,
                recoveryStaleToken=1, recoveryStaleDispatch=1, recoveryAmbiguousConflict=1,
                recoveryBusy=1, recoveryLocalCommand=0, legacyPairing=0)
attempt = "723c2b1a-8604-4cce-9e12-cbd3f5d102ee"


def recovery_row(server):
    mode = server.mode
    row = dict(session, provider="claude" if mode == "recoveryRestore" else "copilot",
               executionMode="tmux" if mode == "recoveryReplace" else "sdk", isOpen=True)
    if server.writes: return row
    if mode in ("recoveryDiscard", "recoveryInFlight", "recoveryChangedAttempt", "recoveryMissingAttempt",
                "recoveryInvalidAck", "recoveryStaleDispatch"):
        claim = dict(state="dispatching" if mode == "recoveryInFlight" else "uncertain", promptId="b",
                     content="Edited text", attemptId=attempt, startedAt=session["updatedAt"])
        if mode == "recoveryMissingAttempt": del claim["attemptId"]
        if mode == "recoveryChangedAttempt" and server.details > 1:
            claim["attemptId"] = "832c2b1a-8604-4cce-9e12-cbd3f5d102ee"
        return dict(row, status="running", queuedPrompts=queue, queuedDispatch=claim)
    failure = dict(content="Original", failedAt="resend:decision-1", uncertain=True)
    if mode == "recoveryNewFailure" and server.details > 1: failure["failedAt"] = "resend:decision-2"
    if mode == "recoveryMissingToken": del failure["failedAt"]
    return dict(row, status="running" if mode == "recoveryBusy" else "error", failedPrompt=failure)


queue = [dict(id="a", content="one", createdAt=session["updatedAt"]), dict(id="b", content="two", createdAt=session["updatedAt"])]
model = dict(id="test", name="Model", reasoningEfforts=["high"], contextTiers=["default"])
delivery_modes = {
    "steer": dict(status="running", foregroundTurnActive=True, foregroundTurnId="active-turn"),
    "steerMenuChanged": dict(status="running", foregroundTurnActive=True, foregroundTurnId="active-turn"),
    "steerStale": dict(status="running", foregroundTurnActive=True, foregroundTurnId="active-turn"),
    "steerLegacy": dict(status="running", foregroundTurnActive=True),
    "steerOldHub": dict(status="running", foregroundTurnActive=True, foregroundTurnId="active-turn"),
    "steerLegacyHub": dict(status="running", foregroundTurnActive=True, foregroundTurnId="active-turn"),
    "rosterLag": dict(status="idle"),
    "rosterSwitch": dict(status="idle"),
    "handoffRecheck": dict(status="idle", executionMode="tmux"),
    "noSteer": dict(status="running", foregroundTurnActive=True, provider="claude"),
    "backgroundOnly": dict(status="running", foregroundTurnActive=False),
    "blockedDispatch": dict(status="idle", queuedDispatch=dict(state="pending")),
    "queueIdle": dict(status="idle"),
    "queueRun": dict(status="running", foregroundTurnActive=True),
    "queueMissingReceipt": dict(status="idle"),
    "queueWrongReceipt": dict(status="idle"),
    "tmuxDirect": dict(status="idle", executionMode="tmux"),
    "tmuxCommand": dict(status="idle", executionMode="tmux"),
    "tmuxQueue": dict(status="idle", executionMode="tmux"),
    "tmuxSteer": dict(status="running", foregroundTurnActive=True, executionMode="tmux"),
    "steerUnknown": dict(status="running", foregroundTurnActive=True, foregroundTurnId="active-turn"),
}
handoffs = {"handoff", "handoffFailed", "handoffLate", "handoffTimeout", "handoffQueued", "handoffDone", "handoffIdle",
            "handoffDeadline", "handoffForeground", "steerBridge", "steerBridgeMissing"}
delivery_modes.update({mode: dict(status="idle", revision=10, foregroundTurnActive=False) for mode in handoffs})
delivery_modes["handoffDeadline"].update(executionMode="tmux")


def handoff_row(server):
    row = dict(session, **delivery_modes[server.mode])
    if server.mode == "steerMenuChanged" and server.details > 1:
        row.update(foregroundTurnId="successor-turn")
    if server.mode == "handoffForeground" and server.writes:
        row.update(status="running", foregroundTurnActive=True)
    if server.mode == "handoffIdle" and server.details >= 3:
        row.update(status="idle", revision=11)
    if server.mode != "handoff" or not server.writes:
        return row
    if server.details >= 4:
        row.update(status="running", revision=12 if server.details == 5 else 11)
    return row


actions = {
    "stop": ("POST", "/cancel", {}),
    "edit": ("PATCH", "/queue/a", {"content":"revised"}),
    "remove": ("DELETE", "/queue/b", {}),
    "order": ("PUT", "/queue", {"order":["b","a"]}),
    "command": ("POST", "/commands", dict(command="/help", enqueue=True)),
    "commandLive": ("POST", "/commands", dict(command="/usage", enqueue=False)),
    "composerLive": ("POST", "/commands", dict(command="/cost", enqueue=False)),
    "composerQueue": ("POST", "/commands", dict(command="/cost", enqueue=True)),
    "rename": ("PATCH", "", dict(title="Renamed")),
    "close": ("POST", "/close", {}),
    "fork": ("POST", "/fork", dict(workspace="worktree", title="Fork")),
    "runtime": ("PATCH", "/runtime", dict(model="test", contextTier="default", reasoningEffort="high", mode="plan")),
    "ask": ("POST", "/ask", dict(question="What changed?")),
    "cancelTask": ("POST", "/tasks/t1/cancel?summary=1", {}),
}


class Parity(Handler):
    def reply(self, value, status=200, html=False):
        self.server.bytes += len(json.dumps(value).encode())
        super().reply(value, status, html)

    def do_GET(self):
        s = self.server
        s.reads.append((self.path, s.bytes))
        if s.mode in recovery:
            if self.path == "/api/computers":
                provider = dict(id=recovery_row(s)["provider"], available=True,
                                supportsQueuedPromptDispatch=s.mode != "recoveryLegacyOwner")
                return self.reply(dict(computers=[dict(machine, providers=[provider])]))
            if self.path.startswith(base + "/s-1?"):
                self.check("passive=1" in self.path, "recovery used an activating session read")
                s.details += 1
                return self.reply(dict(session=recovery_row(s)))
        if s.mode in side:
            if self.path == "/api/computers":
                s.snapshots += 1
                if s.mode == "sideComputerGone" and s.snapshots > 1:
                    return self.reply(dict(computers=[]))
                provider = dict(id="claude" if s.mode == "sideClaude" else "copilot", available=True, terminalBacked=True)
                if s.mode != "sideUnsupported":
                    provider["supportsSideQuestions"] = not (s.mode == "sideRevoked" and s.snapshots > 1)
                if s.mode == "sideClose":
                    provider["supportsRecoverableClose"] = True
                if s.mode == "sideRosterRace":
                    other = dict(machine, id="second", lifecycleGeneration="old" if s.snapshots == 1 else "new")
                    return self.reply(dict(computers=[dict(machine, providers=[provider]), other]))
                return self.reply(dict(computers=[dict(machine, providers=[provider],
                    online=not (s.mode == "sideOffline" and s.snapshots == 2),
                    lifecycleGeneration="gen-2" if s.mode == "sideRepaired" and s.snapshots > 1 else "gen-1")]))
            if s.mode == "sideClearPending" and self.path.startswith(base + "/s-2?"):
                self.check(s.started.wait(5), "first question did not start")
            if self.path.startswith(base + "/s-1?"):
                self.check("passive=1" in self.path, "non-passive Ask read")
                return self.reply(dict(session=s.first))
        if s.mode in delivery_modes:
            if self.path == "/api/computers":
                return self.reply(dict(computers=[dict(machine, supportsSteerRoute=s.mode != "steerOldHub", providers=[
                    dict(id="copilot", available=True, supportsSteering=True, terminalBacked=True, supportsLaunchIdentity=True),
                    dict(id="claude", available=True, supportsSteering=False, supportsLaunchIdentity=True)])]))
            if self.path.startswith(base + "/s-1?"):
                self.check("passive=1" in self.path, "active read")
                if s.mode in handoffs or s.mode == "steerMenuChanged":
                    s.details += 1
                    return self.reply(dict(session=handoff_row(s)))
                if s.mode == "rosterSwitch":
                    s.details += 1
                    if s.details > 1: time.sleep(.25)
                return self.reply(dict(session=dict(session, **delivery_modes[s.mode])))
        if s.mode=="alertRead" and self.path=="/api/push/settings":
            return self.reply({},503)
        if s.mode=="previewSetting" and self.path=="/api/diagnostics/health":
            return self.reply(dict(hub=dict(name="Lab",version="1",role="hub"),
                                   hubFlags=dict(notificationCenter=False,scheduler=True,hostMonitor=False)))
        if s.mode in activity:
            if self.path == "/api/manager" and s.mode == "activeOracle":
                s.stream += 1
                return self.reply(dict(available=True,status="working",messages=[message],
                                       streaming=dict(messageId="r",content=f"reply {s.stream}")))
            if self.path.startswith(base + "/s-1?"):
                self.check("passive=1" in self.path, "active reads cannot mark read")
                short = "window=32" in self.path
                if short and s.mode == "activeDelay": time.sleep(.2)
                if short and s.mode == "activeAccess": return self.reply({},401)
                if short and s.mode == "activeDone": s.finished = True
                start = 468 if short else 0
                rows = [dict(message,id=f"item{i}", content="Sample reply "+str(i)) for i in range(start,500)]
                if short and s.mode == "activeGap": rows[0]["id"]="reconstructed"
                if short: rows[-1]["content"]="A new streamed answer"
                before = s.bytes
                self.reply(dict(session=dict(session, messages=rows,messagesStart=start,messagesTotal=500,
                                   revision=2 if short else 1,status="idle" if s.finished else "running")))
                s.windows.append((short,s.bytes-before,time.monotonic()))
                return
        if s.mode in shared and self.path == "/api/settings":
            if s.mode == "sharedMissing": return self.reply({},503)
            if s.mode == "sharedLegacy": return self.reply(dict(settings=dict(revision=3, values={})))
            if s.mode == "changedDefaults" and sum(path==self.path for path,_ in s.reads) > 1:
                s.preferences["revision"]=9
                s.preferences["values"]["notificationScope"]="oracle"
            return self.reply(dict(settings=s.preferences))
        if s.mode in shared and self.path == "/api/computers/forge/providers/copilot/runtime":
            return self.reply(dict(models=[model]))
        if s.mode == "search" and self.path.startswith(base + "/s-1?"):
            return self.reply(dict(session=dict(session,status="running",messages=[
                dict(message,id="first",role="user",content="Index text"),
                dict(message,id="brief",role="user",content="Index brief",appGenerated=True),
                dict(message,id="other",role="assistant",content="Index reply"),
                dict(message,id="blank",role="user",content=" \t\n"),
                dict(message,id="pending",role="user",content="Index queued",activityStatus="pending"),
                dict(message,id="uncertain",role="user",content="Index uncertain",deliveryState="uncertain"),
                dict(message,id="stream",role="user",content="Index stream",streaming=True),
                dict(message,id="failed",role="user",content="Index failed"),
                dict(message,id="refusal",content="Not sent: network"),
                dict(message,id="last",role="user",content="second INDEX",deliveryConfirmed=True),
                dict(message,id="unfinished",role="user",content="Index in flight")])))
        if s.mode == "largePDF" and self.path == base + "/s-1/workspace/file?path=large.pdf":
            encoded = base64.b64encode(bytes(25 * 1024 * 1024)).decode()
            return self.reply(dict(name="large.pdf",path="large.pdf",kind="pdf",base64=encoded))
        if s.mode == "binary" and self.path == base + "/s-1/workspace/file?path=photo.png":
            return self.reply(dict(name="photo.png",path="photo.png",kind="image",mimeType="image/png",base64="AQID"))
        if s.mode == "attachStale" and self.path == "/api/computers" and s.snapshots:
            return self.reply(dict(computers=[dict(machine,lifecycleGeneration="replaced")]))
        if s.mode in ("resources","delegate","oracleQueue","oracleConfirm","hub","hubActions","settingsConflict"):
            if self.path.startswith(base + "/s-1?"):
                return self.reply(dict(session=dict(session, messagesStart=1, messagesTotal=2, messages=[message])))
            if self.path == base + "/s-1/messages?before=1&beforeId=m-1&limit=100":
                return self.reply(dict(messages=[dict(message, id="prior")], messagesStart=0, messagesTotal=2))
            if self.path == base + "/s-1/tasks/t1":
                return self.reply(dict(id="t1", status="running", description="Build", latestResponse="Running"))
            if self.path == base + "/s-1/activities/job-1":
                return self.reply(dict(toolCallId="job-1", toolName="Compile", result={"text":"Passed"}))
            if self.path in (base + "/s-1/workspace?path=.", "/api/knowledge/roots/r/entries?path=."):
                return self.reply(dict(path=".", entries=[dict(name="README", path="README", kind="markdown")]))
            if self.path == base + "/s-1/workspace/search?query=sample&path=.":
                return self.reply(dict(results=[dict(name="README", path="README", kind="markdown", line=3, snippet="sample")],
                                       truncated=False))
            if self.path in (base + "/s-1/workspace/file?path=README", "/api/knowledge/roots/r/file?path=README"):
                return self.reply(dict(name="README", path="README", kind="markdown", content="sample passage"))
            if self.path == base + "/s-1/skills":
                return self.reply(dict(computerId="forge",sessionId="s-1",skills=[{"name":"sample"}]))
            if self.path == base + "/s-1/mcp":
                return self.reply(dict(computerId="forge",sessionId="s-1",servers=[dict(name="docs",status="connected")]))
            if self.path == "/api/manager":
                confirmation=dict(kind="close-session", computerId="forge", sessionId="s-1", title="Read", state="pending")
                return self.reply(dict(available=True, status="idle", messages=[
                    dict(message, id="q", role="user", state="queued"), dict(message, confirmation=confirmation)]))
            if self.path == "/api/diagnostics/health":
                return self.reply(dict(hub=dict(name="Lab", version="1.2.3",role="hub"),
                                       hubFlags=dict(notificationCenter=True,scheduler=True,hostMonitor=False)))
            if self.path == "/api/notifications":
                return self.reply(dict(notifications=[dict(id="note",title="Ready",body="Review")]))
            if self.path == "/api/schedules":
                return self.reply(dict(schedules=[dict(id="schedule",name="Check",timezone="UTC",enabled=True,revision=7)]))
            if self.path == "/api/settings":
                return self.reply(dict(settings=dict(profileId="lab",revision=3, values={"appearance":"system",
                    "previewFeatures": {"notificationPanel":True, "schedulerView":True}})))
        if self.path.startswith(base + "/prev?"):
            self.check("passive=1" in self.path, "active read")
            return self.reply(dict(session=dict(session, id="prev")))
        if self.path == base + "/prev/knowledge-root":
            return self.reply(dict(binding=dict(computerId="forge", sessionId="prev", rootId=None, available=False)))
        if self.path == base + "/prev/tasks?summary=1":
            return self.reply(dict(supported=False, runningCount=0, tasks=[]))
        if s.mode in actions or s.mode in ("steer", "previous", "configure", "unsafe", "followup"):
            if self.path == base + "/s-1/commands":
                return self.reply(dict(commands=[
                    dict(name="usage", aliases=["cost"], allowDuringAgentExecution=True),
                    dict(name="help", allowDuringAgentExecution=False)]))
            if self.path == base + "/s-1/tasks?summary=1" and s.mode == "cancelTask":
                return self.reply(dict(supported=True, runningCount=1, tasks=[
                    dict(id="t1", type="agent", status="running", description="Compile",canCancel=True)]))
            if self.path == "/api/computers":
                provider = dict(id="copilot", available=True, terminalBacked=True, supportsSteering=True, supportsLaunchIdentity=True,
                                supportsSideQuestions=True, supportsRecoverableClose=True, supportsSessionFork=True)
                return self.reply(dict(computers=[dict(machine, providers=[provider])]))
            if self.path.startswith(base + "/s-1?"):
                return self.reply(dict(session=dict(session, status="idle" if s.mode == "runtime" else "running", queuedPrompts=queue)))
            if self.path == base + "/s-1/runtime" or self.path == "/api/computers/forge/providers/copilot/runtime":
                return self.reply(dict(models=[model], current=dict(model="test")))
            if self.path.startswith("/api/computers/forge/directories?"):
                return self.reply(dict(path="~", directories=[dict(name="src", path="/src")]))
            if self.path == "/api/closed-sessions":
                return self.reply(dict(sessions=[dict(session, id="prev", isOpen=False)]))
        if s.mode == "pagedAnswer" and self.path.startswith(base + "/s-1/messages?"):
            return self.reply(dict(messages=[dict(message, id="prior")], messagesStart=0, messagesTotal=2))
        if self.path.startswith(base + "/s-1?") and s.mode in offers:
            self.check("passive=1" in self.path, "active read")
            s.details += 1
            if s.mode == "pagedAnswer":
                return self.reply(dict(session=answer_window(bool(s.writes))))
            offer = offers[s.mode]
            if s.mode == "replaced" and s.details > 1:
                offer = dict(pendingPermission=dict(offer["pendingPermission"], requestId="another"))
            return self.reply(dict(session=dict(session, status="waiting", **offer)))
        if self.path == "/api/session-order":
            if s.mode in reading and len(s.writes) == 2 and s.order["revision"] == 2:
                s.order.update(unread=["forge:s-1"], revision=3)
            return self.reply(dict(sessionOrder=s.order))
        if self.path == "/api/session-categories":
            if s.mode == "unavailable": return self.reply({}, 503)
            return self.reply(dict(sessionCategories=dict(revision=s.revision, categories=[s.category])))
        if self.path == "/api/last-opened-session":
            return self.reply(dict(lastOpened=dict(computerId="forge", sessionId="s-1", openedAt=session["updatedAt"])))
        if self.path == "/api/sessions":
            first = dict(session, status="running") if s.mode in actions or s.mode == "steer" else session
            if s.mode in recovery: first = recovery_row(s)
            if s.mode in side: first = s.first
            if s.mode in delivery_modes:
                first = handoff_row(s)
                if s.mode in ("rosterLag", "rosterSwitch", "handoffRecheck"): first["status"] = "running"
            if s.mode in activity and not s.finished: first = dict(session,status="running")
            if s.mode in reading and s.mode != "otherDevice" and not s.writes:
                first = dict(session, status="running")
            if s.mode == "attention": first = dict(session, status="waiting")
            rows = [first, dict(session, id="s-2", title="Second")]
            if s.mode == "sideRosterRace":
                return self.reply(dict(sessions=rows, answeredComputerIds=["forge", "second"],
                                       pairingGenerations={"forge": "gen-1", "second": "old" if s.snapshots <= 2 else "new"}))
            if s.mode in side and s.snapshots > 1:
                if s.mode == "sideComputerGone":
                    return self.reply(dict(sessions=[], pairingGenerations={}, answeredComputerIds=[]))
                if s.mode == "sideRemoved": rows = rows[1:]
                if s.mode == "sideReplaced": rows = [dict(rows[1], replacedSessionIds=["s-1"])]
                if s.mode == "sideOffline" and s.snapshots == 2:
                    return self.reply(dict(sessions=rows, pairingGenerations={"forge": "gen-1"}, answeredComputerIds=[]))
                if s.mode == "sideRepaired":
                    return self.reply(dict(sessions=rows, pairingGenerations={"forge": "gen-2"}, answeredComputerIds=["forge"]))
            if s.writes and s.mode in ("fork","previous","configure","creationDraft","creationSelection"):
                rows.append(dict(session, id="prev"))
            return self.reply(dict(sessions=rows,
                                   pairingGenerations={"forge": "gen-1"}, answeredComputerIds=[] if s.mode=="cachedOpen" else ["forge"]))
        super().do_GET()

    def change(self):
        self.common()
        s = self.server
        if s.mode in oracle_files:
            ref = "ad910b31-b21a-49d5-90a6-41bffdbf7537"
            file = dict(id=ref, name="sample.swift",size=3,mimeType="text/plain")
            payload = self.rfile.read(int(self.headers.get("Content-Length","0")))
            s.writes.append((self.command, self.path, len(payload)))
            if self.path == "/api/manager/files":
                self.check(self.command=="POST" and b'name="file"; filename="sample.swift"' in payload and b"\r\n\r\nabc\r\n" in payload,
                           "invalid Oracle file payload")
                if s.mode == "oracleBadId": file["id"] = "../not-an-id"
                return self.reply(dict(file=file),201)
            if self.command == "DELETE":
                self.check(self.path == "/api/manager/files/"+ref,"wrong delete")
                if s.mode == "oracleExpired": return self.reply({},404)
                if s.mode == "oracleOwned": return self.reply({"error":"This attachment belongs to an Oracle message."},409)
                self.send_response(204)
                self.end_headers()
                return
            self.check(self.command=="POST" and self.path=="/api/manager/messages" and
                       json.loads(payload)==dict(content="Describe",answerOnly=True,attachmentIds=[ref]), "wrong Oracle params")
            return self.reply(dict(message=dict(message,role="user",content="Describe",answerOnly=True,
                                   attachments=[] if s.mode in ("oracleReceipt","oracleOwned") else [file])),202)
        if s.mode in ("attach","attachStale","attachBlocked"):
            body = self.rfile.read(int(self.headers.get("Content-Length","0")))
            s.writes.append((self.command,self.path,len(body)))
            self.check(self.command=="POST" and self.path==base+"/s-1/files", "wrong upload target")
            self.check(self.headers["Content-Type"].startswith("multipart/form-data; boundary=") and
                       b'name="file"; filename="fixture.png"' in body and b"\x00\x01\x02" in body, "multipart payload")
            return self.reply(dict(file=dict(name="fixture.png", path="/remote/fixture.png", size=3)),201)
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", "0"))) or b"{}")
        s.writes.append((self.command, self.path, body))
        if s.mode in recovery:
            self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "unbound recovery")
            if s.mode in ("recoveryDiscard", "recoveryInvalidAck", "recoveryStaleDispatch"):
                self.check(self.command == "DELETE" and self.path == base + "/s-1/queue/b" and
                           body == dict(acknowledgesDispatch=attempt), "wrong dispatch or missing attempt guard")
                if s.mode == "recoveryStaleDispatch":
                    return self.reply(dict(error="That dispatch no longer owns this queue item."), 409)
                return self.reply(dict(session=recovery_row(s), prompt=queue[0 if s.mode == "recoveryInvalidAck" else 1]))
            expected = dict(acknowledgesFailure="resend:decision-1", enqueue=s.mode == "recoveryBusy")
            if s.mode == "recoveryCommand": expected["command"] = "/help"
            else: expected["content"] = "Original" if s.mode == "recoveryRestore" else "Replacement"
            if s.mode == "recoveryReplace": expected["replaceTerminalDraft"] = True
            suffix = "commands" if s.mode == "recoveryCommand" else "messages"
            self.check(self.command == "POST" and self.path == base + "/s-1/" + suffix and body == expected,
                       "misdirected recovery or wrong failure token")
            if s.mode == "recoveryUnconfirmed": return self.reply({}, 502)
            if s.mode == "recoveryStaleToken": return self.reply(dict(error="That recovery decision has already been used."), 409)
            if s.mode == "recoveryAmbiguousConflict": return self.reply(dict(uncertainDelivery=True), 409)
            return self.reply(dict(session=recovery_row(s)), 202)
        if s.mode == "sideClose" and self.path == base + "/s-1/close":
            return self.reply(dict(session=dict(s.first, isOpen=False)))
        if s.mode in side or s.mode in ("ask", "followup"):
            self.check(self.command == "POST" and self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1",
                       "missing paired POST")
        if s.mode in side:
            if s.mode == "sideBusy":
                self.check(self.path == base + "/s-1/messages" and body == dict(content="Next", enqueue=False), "not the original Send")
                time.sleep(.2)
                return self.reply(dict(session=session))
            question = body.get("question")
            owner = "s-2" if question == "Second?" else "s-1"
            self.check(self.path == f"{base}/{owner}/ask", "wrong side question owner or non-Ask mutation")
            if s.mode == "sideOwners":
                if question == "Why?":
                    self.check(body == dict(question="Why?", earlier=[dict(question="What\nchanged?", answer="One")]),
                               "wrong owner context")
                    return self.reply(dict(answer="Because"))
                self.check(body in [dict(question="What\nchanged?"), dict(question="Second?")], "wrong question")
                s.barrier.wait(5)
                return self.reply(dict(answer="One" if owner == "s-1" else "Two"))
            if s.mode == "sideClearPending":
                s.started.set()
                s.barrier.wait(5)
                self.check(body == dict(question=question), "cleared context leaked")
                return self.reply(dict(answer=question + " answer"))
            if s.mode == "sideRetry":
                self.check(body == dict(question="Broken?"), "retry replaced the failed question")
                if len(s.writes) == 1: return self.reply({}, 502)
                return self.reply(dict(answer="Fixed"))
            if s.mode == "sideContext":
                n = len(s.writes) - 1
                expected = dict(question="😀" * 2000 if not n else f"Q{n}\nline")
                if s.history: expected["earlier"] = s.history[-6:]
                self.check(body == expected, "incorrect context order, limits or prefix")
                answer = "a" * 16001 if n == 1 else f"A{n}"
                s.history.append(dict(question=expected["question"], answer=answer[:16000]))
                return self.reply(dict(answer=" " + answer + "\n"))
            self.check(s.mode == "sideOffline" and body == dict(question="Wait"), "unexpected side post")
            return self.reply(dict(answer="Ready"))
        if s.mode in ("creationDraft", "creationSelection"):
            self.check(self.command == "POST" and self.path == base and body.get("mode")=="autopilot" and
                       body.get("allowAllPermissions") is False and body.get("terminalBacked") is False and
                       "content" not in body and bool(body.get("launchId")), "implicit send or permissions")
            return self.reply(dict(session=dict(session,id="prev",runtime=dict(mode="autopilot"),launchId=body.get("launchId"))))
        if s.mode == "collapseMode":
            self.check(self.command == "PATCH" and self.path == "/api/session-categories" and
                       body==dict(revision=5,collapsedShows="none"), "wrong collapsed preference")
            return self.reply(dict(sessionCategories=dict(revision=6,categories=[s.category],collapsedShows="none")))
        if s.mode in shared:
            expected = {
                "previewSetting": ("previewFeatures",dict(desktopRail=True,schedulerView=True)),
                "sharedStyle":("oracleResponseStyle","concise"), "sharedScope":("notificationScope","off"),
                "sharedSort":("sessionSort","custom"), "changedHub":("sessionSort","custom"),
                "sharedFolder":("newSessionFolders",{"other":"/preserve","forge":"/next"}),
                "sharedModel":("newSessionRuntimes",{"copilot":dict(model="test",reasoningEffort="high",contextTier="default",mode=""),
                                                       "claude":dict(model="keep",reasoningEffort="",contextTier="default",mode="plan")})
            }
            key,value=expected[s.mode]
            self.check(self.command=="PATCH" and self.path=="/api/settings" and
                       body==dict(changes={key:dict(baseRevision=8,value=value)}),"unexpected shared edit")
            s.preferences["revision"]=9
            s.preferences["values"][key]=value
            if s.mode=="changedHub": s.preferences["profileId"]="recreated"
            return self.reply(dict(settings=s.preferences,conflicts=[]))
        if s.mode == "followup":
            self.check(self.path == base+"/s-1/ask" and body==dict(question="Why?",
                       earlier=[dict(question="What changed?",answer="The index.")]),"side question context")
            return self.reply(dict(answer="To search."))
        if s.mode == "categories":
            revision = 4+len(s.writes)
            if self.command == "POST":
                self.check(self.path=="/api/session-categories" and body == {"name":"Urgent","revision":revision},"create category")
                s.category.update(name="Urgent")
            elif self.command == "PATCH":
                self.check(self.path=="/api/session-categories/group" and body=={"name":"Review","revision":revision},"rename category")
                s.category.update(name="Review")
            else:
                self.check(self.command=="DELETE" and self.path=="/api/session-categories/group?revision=7","delete category")
            return self.reply(dict(sessionCategories=dict(revision=revision+1,categories=[] if self.command=="DELETE" else [s.category])))
        if s.mode == "organize":
            if self.path == "/api/session-order/forge" and self.command == "PUT":
                self.check(body == {"order":["forge:s-1","forge:s-2"]}, "wrong lane order")
                s.order["order"]["forge"] = body["order"]
                s.order["revision"] += 1
                return self.reply(dict(sessionOrder=s.order))
            if self.path == "/api/session-categories/move" and self.command == "POST":
                self.check(body == dict(revision=5,categoryId="group",sessions=[dict(computerId="forge",sessionId="s-2")]), "wrong category move")
                s.category["sessions"].append("forge:s-2")
                return self.reply(dict(sessionCategories=dict(revision=6,categories=[s.category])))
        if s.mode in ("hubActions", "settingsConflict"):
            if self.path == "/api/schedules/schedule/enabled":
                self.check(self.command == "POST" and body == {"revision":7, "enabled":False}, "schedule revision")
                return self.reply(dict(schedule=dict(id="schedule",name="Check",timezone="UTC",enabled=False,revision=8)))
            if self.path == "/api/notifications/note/read":
                self.check(self.command == "POST", "wrong read method")
                return self.reply(dict(ok=True))
            if self.path == "/api/settings":
                self.check(self.command == "PATCH" and body == {"changes":{"appearance":{"baseRevision":3,"value":"light"}}}, "setting revision")
                return self.reply(dict(settings=dict(profileId="lab",revision=4,values={"appearance":"light"}),
                                       conflicts=["appearance"] if s.mode == "settingsConflict" else []))
        if s.mode in ("delegate","oracleQueue","oracleConfirm"):
            expected = {"delegate": ("POST", "", {"content": "Check explicitly"}),
                        "oracleQueue": ("PUT", "/q", {"content":"Revised"}),
                        "oracleConfirm": ("POST", "/m-1/confirmation", {"accept":False})}
            verb, path, content = expected[s.mode]
            self.check((self.command,self.path,body) == (verb,"/api/manager/messages"+path,content), "Oracle action")
            return self.reply(dict(message=dict(message, role="user", id="q" if s.mode == "oracleQueue" else "m-1")))
        if s.mode in actions:
            method, route, expected = actions[s.mode]
            if s.mode in ("command", "fork"):
                self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "legacy guard missing")
            self.check((self.command,self.path,body) == (method,base+"/s-1"+route,expected), "session action")
            if s.mode == "ask": return self.reply(dict(answer="The index."))
            if s.mode == "stop": return self.reply(dict(ok=True))
            if s.mode == "cancelTask": return self.reply(dict(tasks=[], supported=True, runningCount=0))
            return self.reply(dict(session=dict(session, id="prev" if s.mode == "fork" else "s-1")))
        if s.mode in delivery_modes:
            if s.mode in ("steer", "steerUnknown", "steerLegacyHub", "steerStale") or (
                    s.mode == "steerBridge" and len(s.writes) > 1):
                self.check(self.command == "POST" and self.path == base + "/s-1/steer" and
                           self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1" and
                           body == dict(content="Next", expectedForegroundTurnId="active-turn"), "unguarded steering")
                if s.mode == "steerUnknown": return self.reply({}, 502)
                if s.mode == "steerLegacyHub": return self.reply({}, 404)
                if s.mode == "steerStale": return self.reply(dict(uncertainDelivery=False), 409)
                return self.reply(dict(session=session), 202)
            queued = s.mode in ("queueIdle", "queueRun", "tmuxQueue", "queueMissingReceipt", "queueWrongReceipt")
            command = s.mode == "tmuxCommand"
            expected = dict(command="/help") if command else dict(content="Next")
            expected["enqueue"] = queued
            if s.mode in ("tmuxDirect", "tmuxCommand", "handoffDeadline"):
                expected["replaceTerminalDraft"] = True
            if queued:
                delivery = body.pop("deliveryId", None)
                self.check(bool(delivery), "missing delivery id")
            self.check(body == expected and self.path == base + ("/s-1/commands" if command else "/s-1/messages"),
                       "wrong composer request")
            if s.mode in handoffs:
                if s.mode == "handoffLate": time.sleep(.3)
                if s.mode == "handoffFailed" and len(s.writes) > 1: return self.reply(dict(uncertainDelivery=False), 400)
                accepted = dict(session, revision=11, status="running", foregroundTurnActive=False)
                if s.mode == "steerBridge":
                    accepted.update(foregroundTurnActive=True, foregroundTurnId="active-turn")
                if s.mode == "steerBridgeMissing":
                    accepted.update(foregroundTurnId="stale-turn")
                if s.mode == "handoffDeadline": accepted["executionMode"] = "tmux"
                if s.mode == "handoffQueued":
                    accepted["queuedPrompts"] = [dict(id="deferred", content="Next")]
                return self.reply(dict(session=accepted))
            if queued and s.mode != "queueMissingReceipt":
                return self.reply(dict(session=session, receipt=dict(deliveryId=delivery, state="queued",
                    sessionId="wrong" if s.mode == "queueWrongReceipt" else "s-1")))
            return self.reply(dict(session=session))
        if s.mode == "previous":
            self.check(self.path == base + "/prev/open" and self.command == "POST", "open previous")
            return self.reply(dict(session=dict(session,id="prev")))
        if s.mode == "configure":
            self.check(self.path == base and body.get("allowAllPermissions") is False and
                       body.get("terminalBacked") is True and body.get("mode") == "plan" and
                       body.get("model") == "test" and bool(body.get("launchId")), "safe configuration")
            return self.reply(dict(session=dict(session,id="prev")))
        if s.mode in offers:
            expected = {
                "permit": {"optionId":"once"},
                "multi": dict(answer="A, B", wasFreeform=False, answers=["A","B"]),
                "pagedAnswer": dict(answer="A, B", wasFreeform=False, answers=["A","B"]),
                "form": dict(answer="", wasFreeform=False, values={"limit":4,"local":False}),
                "plan": dict(answer="", wasFreeform=False, action="accept", planAction="interactive"),
                "feedback": dict(answer="", wasFreeform=False, action="decline"),
            }
            route = "permissions" if s.mode == "permit" else "user-input"
            self.check(self.command == "POST" and self.path == base + "/s-1/" + route + "/r-1" and
                       body == expected.get(s.mode), "incorrect decision")
            if s.mode == "pagedAnswer": return self.reply(dict(session=answer_window(True)))
            return self.reply(dict(session=session))
        if self.command == "PUT" and self.path == "/api/session-order/forge/s-1":
            if s.mode == "refusal" or (s.mode == "autoReadFailure" and len(s.writes) == 3):
                return self.reply({"error": "Session is not listed"}, 409)
            field = "unread" if "unread" in body else "hidden"
            s.order[field] = ["forge:s-1"] if body[field] else []
            s.order["revision"] += 1
            return self.reply(dict(sessionOrder=s.order))
        if self.command == "PUT" and self.path == "/api/session-order":
            s.order.update(body)
            s.order["revision"] += 1
            return self.reply(dict(sessionOrder=s.order))
        if self.command == "PUT" and self.path == "/api/last-opened-session":
            return self.reply(dict(lastOpened=dict(body, openedAt=session["updatedAt"])))
        if self.command == "PATCH" and self.path == "/api/session-categories/group":
            self.check(body.get("revision") == s.revision, "category revision")
            s.revision += 1
            s.category["collapsed"] = body["collapsed"]
            return self.reply(dict(sessionCategories=dict(revision=s.revision, categories=[s.category])))
        self.check(False, "unexpected write")
        self.reply({}, 400)

    do_PUT = do_POST = do_PATCH = do_DELETE = change


def answer_window(answered):
    items = [message, dict(message, id="reply")] if answered else [message]
    return dict(session, messagesStart=1, messagesTotal=1 + len(items), messages=items,
                **({} if answered else offers["pagedAnswer"]))


cases = {"unread": 3, "refusal": 1, "visibility": 3, "idle": 0, "pagedAnswer": 1}
cases.update(recovery)
cases.update(permit=1, multi=1, form=1, plan=1, terminal=0, stale=0, replaced=0)
cases.update({key: 1 for key in actions})
cases.update(steer=1, previous=1, configure=1, unsafe=0)
cases.update({mode: 0 if mode in ("noSteer", "blockedDispatch", "rosterSwitch") else 1 for mode in delivery_modes})
cases.update(handoffFailed=2, handoffDeadline=2, handoffRecheck=0)
cases.update(steerMenuChanged=0, steerLegacy=0, steerOldHub=0, tmuxSteer=0, steerBridge=2)
cases.update(resources=0, hub=0, delegate=1, oracleQueue=1, oracleConfirm=1, idleHidden=0)
cases.update(organize=2,hubActions=1,settingsConflict=1,creationDraft=1,creationSelection=1,collapseMode=1)
cases.update(attention=0,unavailable=0,cachedOpen=2,terminalPlan=0,feedback=1)
cases.update(categories=3,followup=1,search=0,binary=0,attach=1,attachStale=0,attachBlocked=0)
side = dict(sideClaude=0, sideUnsupported=0, sideOwners=3, sideContext=8, sideOffline=1, sideBusy=1,
            sideClose=0, sideRosterRace=0,
            sideRetry=2, sideRevoked=0, sideRepaired=0, sideRemoved=0, sideComputerGone=0, sideReplaced=0, sideClearPending=2)
cases.update(side)
reading = dict(otherDevice=3,watchedTurn=3,backgroundTurn=2,autoReadFailure=3,coveredTurn=3,profileUnread=2)
cases.update(reading, largePDF=0)
oracle_files = dict(oracleFile=2,oracleRemove=2,oracleExpired=2,oracleSwitch=1,oracleReceipt=2,oracleBadId=1,oracleOwned=3)
cases.update(oracle_files)
shared = dict(sharedStyle=1,sharedScope=1,sharedSort=1,sharedFolder=1,sharedModel=1,sharedMissing=0,
              changedHub=1,staleDefaults=0,autoDefaults=0,changedDefaults=0,sharedLegacy=0)
shared.update(previewSetting=1)
cases.update(shared,alertRead=0)
activity = dict(activeWindow=0, activeGap=0, activeDelay=0, activeHidden=0, activeOracle=0, activeDone=0, activeAccess=0)
cases.update(activity)
for mode in sys.argv[2:] or cases:
    with ThreadingHTTPServer(("127.0.0.1", 0), Parity) as s:
        s.origin = f"http://127.0.0.1:{s.server_port}"
        s.mode, s.errors, s.writes, s.snapshots, s.reads, s.bytes = mode, [], [], 0, [], 0
        if mode in side:
            s.first = dict(session, provider="claude" if mode == "sideClaude" else "copilot")
            if mode == "sideOwners": s.first.update(executionMode="tmux", status="running")
            s.started, s.barrier, s.history = threading.Event(), threading.Barrier(2), []
        s.order = dict(revision=1, hidden=[], unread=[], order={"forge": ["forge:s-2", "forge:s-1"]})
        if mode == "attention": s.order["hidden"] = ["forge:s-1"]
        if mode == "cachedOpen" or mode in reading: s.order["unread"] = ["forge:s-1"]
        s.revision = 5
        s.details = 0
        s.windows,s.stream,s.finished=[],0,False
        s.preferences = dict(profileId="lab", revision=8, values=dict(sessionSort="name",
            newSessionFolders={"other":"/preserve","forge":"/project"},
            newSessionRuntimes=dict(copilot=dict(model="test",reasoningEffort="high",contextTier="long_context",mode="autopilot"),
                                    claude=dict(model="keep",reasoningEffort="",contextTier="default",mode="plan"))))
        if mode=="previewSetting": s.preferences["values"]["previewFeatures"]=dict(desktopRail=True)
        s.category = dict(id="group", name="Shared", collapsed=False, sessions=["forge:s-1"])
        threading.Thread(target=s.serve_forever, args=(0.02,), daemon=True).start()
        try:
            result = subprocess.run([sys.argv[1], s.origin, "parity-" + mode], timeout=25)
        finally:
            s.shutdown()
        if mode in reading:
            opens = [path for path, _ in s.reads if "opened=1" in path]
            if len(opens) != 1 or "passive=1" not in opens[0]:
                s.errors.append("only the explicit open should acknowledge notifications, without resuming")
        if mode in activity:
            short = [r for r in s.windows if r[0]]
            count = sum("window=32" in path for path,_ in s.reads)
            if count != (0 if mode in ("activeHidden","activeOracle") else 1): s.errors.append("wrong pulse count")
            if mode == "activeWindow" and short:
                elapsed=short[0][2]-s.windows[0][2]
                print(f"Active transcript: {elapsed:.2f}s, {short[0][1]} vs {s.windows[0][1]} bytes")
                if elapsed > 4.5 or short[0][1] >= s.windows[0][1]/5: s.errors.append("oversize or slow update")
                if [p for p,_ in s.reads].count("/api/sessions") != 1: s.errors.append("redundant roster")
                if sum("knowledge-root" in p or "/tasks?" in p for p,_ in s.reads) != 2: s.errors.append("redundant panel")
        if mode in ("idle","idleHidden"):
            start = [i for i, (url, _) in enumerate(s.reads) if url == "/api/sessions"][-1]
            baseline = sum(s.reads[i+1][1]-b for i,(url,b) in enumerate(s.reads[:start])
                           if url not in ("/api/last-opened-session","/api/session-categories","/api/settings"))
            print("Synthetic idle (including JSON bodies):", len(s.reads)-start, "GET,", s.bytes-s.reads[start][1],
                  "bytes; v0.4 route set:", baseline, "bytes")
            if [url for url,_ in s.reads[start:]] != ["/api/sessions","/api/session-order"] + (["/api/manager"] if mode == "idle" else []):
                s.errors.append("redundant idle polling")
        if result.returncode or s.errors or len(s.writes) != cases[mode]:
            raise RuntimeError((mode, result.returncode, s.errors, s.writes))
        print("PASS parity", mode, flush=True)
