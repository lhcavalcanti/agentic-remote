"""Administrative contracts: synthetic hub and node, loopback only."""
from fixture import Handler, ThreadingHTTPServer, base, machine, session
import json
import subprocess
import sys
import threading
import time
from urllib.parse import unquote

hub = dict(machine, id="hub", name="Hub", isLocal=True, lifecycleGeneration="gen-0", registrationId="reg-0")
peer = dict(machine, registrationId="reg-1", providers=[dict(id="copilot", available=True, supportsSessionResources=True)])
pin = dict(computerId="hub", lifecycleGeneration="gen-0")
binding = dict(pin, computerName="Hub")
new_binding = dict(computerId="forge", lifecycleGeneration="gen-1", computerName="Forge")
skill = dict(name="Review", source="user", description="", location="/reviews", enabled=False, manageable=True)
model = dict(id="zipformer-en", name="Zipformer", version="test", description="English", use="conversation",
             languages="English", licence="Apache-2.0", state="not-installed", downloadBytes=100, diskBytes=200)
progress = dict(modelId="zipformer-en", phase="downloading", receivedBytes=1, totalBytes=100, startedAt=session["updatedAt"])
root = "/api/computers/forge"
speech = "/api/transcription/pinned-models/zipformer-en"
edits = {
    "reconnect": ("POST", root + "/reconnect", {}),
    "remove": ("DELETE", root, None),
    "skills": ("PATCH", root + "/skills", dict(confirmed=True, name="Review", enabled=True, revision="a"*64)),
    "model": ("PUT", "/api/manager/settings", dict(model="test", reasoningEffort="high")),
    "reset": ("PUT", "/api/manager/settings", dict(model=None)),
    "voice": ("PATCH", "/api/settings", dict(changes=dict(conversationOwner=dict(baseRevision=1, value=new_binding)))),
    "dictation": ("PATCH", "/api/settings", dict(changes=dict(transcriptionOwner=dict(baseRevision=1, value=new_binding)))),
    "download": ("POST", speech + "/download", None),
    "cancel": ("DELETE", speech + "/download", None),
    "delete": ("DELETE", speech, None),
    "use": ("POST", speech + "/use", None),
}
for wrong, actual in [("wrongPin", "download"), ("wrongModel", "model"), ("wrongSkill", "skills"), ("wrongReconnect", "reconnect")]:
    edits[wrong] = edits[actual]


class Admin(Handler):
    def do_GET(self):
        self.common()
        s = self.server
        mode = s.mode
        path = self.path
        s.reads.append(path)
        again = s.reads.count(path) > 1
        if path == "/api/computers":
            node = dict(peer)
            if mode == "unsupported": node["providers"] = machine["providers"]
            if mode == "repaired" and again: node["lifecycleGeneration"] = "gen-2"
            if mode == "staleResource" and again: node["registrationId"] = "reg-2"
            if mode in ("reconnect", "wrongReconnect") and not s.writes: node["online"] = False
            return self.reply(dict(computers=[hub] if mode == "remove" and s.writes else [hub, node]))
        if path == "/api/sessions":
            removed = mode == "remove" and s.writes
            ids = ["hub"] if removed or mode in ("cached", "reconnect", "wrongReconnect") else ["hub", "forge"]
            return self.reply(dict(sessions=[] if removed else [session], answeredComputerIds=ids,
                                   pairingGenerations={"hub": "gen-0", "forge": "gen-1"}))
        if path == root + "/skills":
            rows = [skill]
            if mode == "group" and again: rows.append(dict(skill, name="REVIEW", location="/other"))
            if mode == "differentLocation" and again: rows = [dict(skill, location="/other")]
            if mode == "unsafe":
                rows += [dict(skill, name="custom:review", source="plugin", manageable=False, location="/plugin"),
                         dict(skill, name="Restricted", manageable=False, location="/restricted")]
            return self.reply(dict(revision=("b" if mode == "revision" and again else "a")*64, skills=rows, warnings=[]))
        if path in (base + "/s-1/mcp", base + "/s-1/skills"):
            if mode == "late": time.sleep(.2)
            info = dict(computerId="forge", sessionId="s-1", provider="claude" if mode == "wrongProvider" else "copilot",
                        scope="last-known", capturedAt=session["updatedAt"], message="NOT_FOR_DISPLAY")
            row = dict(name="Review", source="plugin", enabled=True, headers="NOT_FOR_DISPLAY", url="NOT_FOR_DISPLAY")
            if mode == "unsafeMcp": row["name"] = "Authorization: Bearer NOT_FOR_DISPLAY"
            if mode == "unavailable": return self.reply(dict(info, scope="unavailable", servers=[]))
            if path.endswith("/skills"): return self.reply(dict(info, skills=[row]))
            return self.reply(dict(info, servers=[dict(row, toolCount=3, status="connected", transport="stdio")]))
        if path == "/api/manager":
            chosen = "other" if mode == "modelRace" and s.reads.count(path) > 2 else "old"
            return self.reply(dict(available=True, status="idle", messages=[], settings=dict(model=chosen)))
        if path == "/api/computers/hub/providers/copilot/runtime":
            return self.reply(dict(models=[dict(id="test", name="Test", reasoningEfforts=["high"], contextTiers=["default"])]))
        if path == "/api/settings":
            rev = 2 if mode == "profileRace" and s.reads.count(path) > 2 else 1
            return self.reply(dict(settings=dict(profileId="lab", revision=rev, values=s.owners)))
        if path == "/api/oracle-voice/capabilities":
            return self.reply(dict(protocol=2, available=True, computerId="hub", computerName="Hub", sampleRate=16000,
                                   playbackSampleRate=24000, languages=["en"], sttProfile="fast-en", ttsVoice="voice"))
        if path == "/api/transcription/models":
            catalog = dict(computerName="Hub", owner=pin, manageable=mode != "unmanaged", models=[model])
            if mode == "pinRace" and again: catalog["owner"] = dict(pin, lifecycleGeneration="other")
            if mode == "cancel": catalog["download"] = progress
            if mode == "cancelRace":
                catalog["download"] = dict(progress, startedAt="2026-12-17T18:32:00Z") if again else progress
            if mode == "implicitPin": del catalog["owner"]
            if mode in ("delete", "use", "inUse", "switching"):
                catalog["models"] = [dict(model, state="installed", removable=True, installedBy="settings", oracleVoice=mode == "inUse")]
            if mode == "switching": catalog["switching"] = dict(modelId="zipformer-en", startedAt=session["updatedAt"], phase="loading")
            return self.reply(catalog)
        return super().do_GET()

    def write(self):
        self.common()
        s = self.server
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        s.writes.append((self.command, self.path, json.loads(body) if body else None))
        if self.path.startswith(root):
            self.check(self.headers.get("X-Agentic-Remote-Pairing-Generation") == "gen-1", "missing pairing generation")
            if self.path == root:
                self.send_response(204)
                self.end_headers()
                return
            if self.path.endswith("/reconnect"):
                return self.reply(dict(computer=dict(peer, lifecycleGeneration="other" if s.mode == "wrongReconnect" else "gen-1")))
            if self.path.endswith("/skills"):
                return self.reply(dict(revision="b"*64, skills=[dict(skill, enabled=s.mode != "wrongSkill")], warnings=[]))
        if self.path == "/api/manager/settings":
            settings = {} if s.mode == "reset" else dict(model="other" if s.mode == "wrongModel" else "test", reasoningEffort="high")
            return self.reply(dict(settings=settings))
        if self.path == "/api/settings":
            s.owners["conversationOwner" if s.mode == "voice" else "transcriptionOwner"] = new_binding
            return self.reply(dict(settings=dict(profileId="lab", revision=2, values=s.owners), conflicts=[]))
        if self.path.startswith(speech):
            header = unquote(self.headers.get("X-Agentic-Remote-Transcription-Owner", "null"))
            self.check(json.loads(header) == pin, "model change not pinned to exact owner")
            result = dict(computerName="Hub", owner=pin, manageable=True, models=[model])
            if s.mode == "wrongPin": result["owner"] = dict(pin, lifecycleGeneration="other")
            if s.mode == "use":
                result["models"] = [dict(model, state="in-use", installedBy="settings")]
                result["engine"] = dict(name="parakeet", model="zipformer-en")
            if s.mode in ("download", "wrongPin"): result["download"] = progress
            return self.reply(result, 202 if self.command == "POST" else 200)
        self.reply({}, 404)

    do_POST = do_DELETE = do_PATCH = do_PUT = write


if __name__ == "__main__":
    modes = list(edits) + ["local", "repaired", "draft", "oldEpoch", "group", "revision", "unsafe", "cached", "mcp",
                           "resourceSkills", "wrongProvider", "unsupported", "late", "unavailable", "staleResource",
                           "effort", "modelRace", "profileRace", "inUse", "pinRace", "unmanaged", "switching",
                           "differentLocation", "unsafeMcp", "cancelRace", "implicitPin"]
    for mode in modes:
        with ThreadingHTTPServer(("127.0.0.1", 0), Admin) as server:
            server.origin = f"http://127.0.0.1:{server.server_port}"
            server.mode, server.errors, server.writes, server.reads = mode, [], [], []
            server.owners = dict(conversationOwner=binding, transcriptionOwner=binding)
            thread = threading.Thread(target=server.serve_forever, args=(.01,), daemon=True)
            thread.start()
            try:
                result = subprocess.run([sys.argv[1], server.origin, "computer-admin-" + mode], timeout=15)
                assert result.returncode == 0 and not server.errors, (mode, server.errors)
                assert server.writes == ([edits[mode]] if mode in edits else []), (mode, server.writes)
            finally:
                server.shutdown()
                thread.join()
    print(f"Computer administration: {len(modes)} loopback scenarios passed")
