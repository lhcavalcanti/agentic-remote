"""Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received from the client."""
import base64
import hashlib
import json
import subprocess
import sys
import threading
import time
from fixture import Handler, ThreadingHTTPServer, base, machine, session, message

class Events(Handler):
    protocol_version = "HTTP/1.1"

    def end_headers(self):
        # Only the upgraded socket survives the response; disconnect ends the test.
        if not self.path.startswith("/api/events"):
            self.send_header("Connection", "close")
        super().end_headers()

    def do_GET(self):
        s = self.server
        if self.path.startswith("/api/events"):
            s.connections += 1
            self.check(self.path == "/api/events?patches=1&window=1&tasks=changes&keepalive=1", "wrong event endpoint")
            self.check(self.headers.get("Origin") == s.origin and not self.headers.get("Cookie") and
                       not self.headers.get("X-Tunnel-Authorization"), "unsafe socket")
            if s.mode == "redirect":
                return self.reply({},307)
            if s.mode == "auth":
                return self.reply({},401)
            key = self.headers["Sec-WebSocket-Key"] + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
            self.send_response(101)
            self.send_header("Upgrade","websocket")
            self.send_header("Connection","Upgrade")
            self.send_header("Sec-WebSocket-Accept",base64.b64encode(hashlib.sha1(key.encode()).digest()).decode())
            self.end_headers()
            def emit(event):
                data = json.dumps(event).encode()
                self.wfile.write(bytes([129,len(data)]) + data)
            try:
                emit(dict(type="keepalive"))
                if s.mode == "profiles":
                    self.check(s.release.wait(20), "no foreground refresh from the signed hub")
                else:
                    time.sleep(.65)
                if s.mode == "otherStream":
                    for _ in range(20):
                        emit(dict(type="session.patched",session=dict(computerId="forge",id="s-2",status="running")))
                        time.sleep(.1)
                    return
                s.changed=True
                for _ in range(30):
                    if s.mode == "taskEvents":
                        emit(dict(type="session.tasks.updated",computerId="forge",sessionId="s-1"))
                        continue
                    emit(dict(type="session.categories.updated"))
                    emit(dict(type="session.order.updated"))
                    emit(dict(type="settings.updated"))
                    emit(dict(type="session.patched",session=dict(computerId="forge",id="s-1",status="idle")))
                self.connection.settimeout(4)
                while True:
                    frame=self.rfile.read(2)
                    if not frame or (frame[0]&15)==8: break
                    self.check((frame[0]&15) >= 8, "sent presence or data")
                    self.rfile.read((frame[1]&127)+(4 if frame[1]&128 else 0))
            except (BrokenPipeError, ConnectionResetError, TimeoutError):
                pass
            self.close_connection=True
            return
        if self.path == "/unexpected":
            self.check(False,"followed redirect")
            return self.reply({},403)
        if self.path == "/api/last-opened-session":
            s.hints+=1
            if s.mode=="hintError": return self.reply({},502)
            return self.reply(dict(lastOpened=dict(computerId="forge",sessionId="s-2" if s.changed else "s-1")))
        if s.mode == "taskEvents" and self.path.startswith(base + "/s-1/tasks?"):
            s.tasks += 1
            return self.reply(dict(supported=True, runningCount=2 if s.changed else 1, tasks=[]))
        if self.path == "/api/sessions":
            s.rosters += 1
            key="s-3" if s.mode=="replacement" and s.changed else "s-1"
            first=dict(session,id=key,revision=2 if s.changed else 1,replacedSessionIds=["s-1"] if key=="s-3" else [])
            return self.reply(dict(sessions=[dict(session,id="s-2",updatedAt="2025-01-01T00:00:00Z",
                                        status="running" if s.mode=="otherStream" else "idle"),first],
                                   answeredComputerIds=["forge"],pairingGenerations={"forge":"gen-1"}))
        if self.path.startswith(base + "/s-") and "window=" in self.path:
            self.check("passive=1" in self.path,"not passive")
            sid=self.path.split("?")[0].split("/")[-1]
            return self.reply(dict(session=dict(session,id=sid,messages=[dict(message,content="updated" if s.changed else "start")])))
        if self.path == "/api/session-categories":
            return self.reply(dict(sessionCategories=dict(revision=2 if s.changed else 1,
                collapsedShows="none" if s.changed else "attention",categories=[
                dict(id="c",name="Updated" if s.changed else "Original",collapsed=True,sessions=["forge:s-1"])])))
        if self.path == "/api/session-order":
            return self.reply(dict(sessionOrder=dict(revision=2 if s.changed else 1,order={},
                            hidden=["forge:s-1"] if s.changed else [], unread=["forge:s-1"] if s.changed else [])))
        if self.path == "/api/settings":
            return self.reply(dict(settings=dict(profileId="same",revision=2 if s.changed else 1,
                                  values=dict(notificationScope="off" if s.changed else "all"))))
        super().do_GET()

    def do_PUT(self):
        if self.server.mode == "profiles" and self.path == "/api/last-opened-session":
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.server.writes.append(body)
            return self.reply(dict(lastOpened=dict(body, openedAt=session["updatedAt"])))
        self.check(False,"event-driven mutation")
        self.reply({},400)

cases = sys.argv[2:] or ["changes","replacement","redirect","auth","hintError","otherStream","taskEvents"]
for mode in cases if __name__ == "__main__" else []:
    with ThreadingHTTPServer(("127.0.0.1",0),Events) as s:
        s.origin=f"http://127.0.0.1:{s.server_port}"
        s.mode,s.errors,s.writes,s.snapshots=mode,[],[],0
        s.changed=False
        s.connections=s.rosters=s.hints=s.tasks=0
        threading.Thread(target=s.serve_forever,args=(.02,),daemon=True).start()
        try:
            result=subprocess.run([sys.argv[1],s.origin,"events-"+mode],timeout=12)
        finally:
            s.shutdown()
        if mode == "taskEvents" and s.tasks != 3:
            s.errors.append(("expected initial, socket sync and one task-event fetch", s.tasks))
        if result.returncode or s.errors or s.writes or s.connections!=1 or s.hints!=1 or not 1<=s.rosters<=(2 if mode=="otherStream" else 4):
            raise RuntimeError((mode,result.returncode,s.errors,s.connections,s.rosters,s.hints))
        print("PASS events",mode,"roster reads",s.rosters,flush=True)
