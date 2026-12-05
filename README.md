# Agentic Remote

A mobile-first web UI for supervising GitHub Copilot and Claude Agent sessions
on trusted computers.

## The important part

**A hub is one service that serves the UI and runs sessions on its own
computer.** LAN access does not require a second process.

Agentic Remote is a trusted-administrator control plane. **Anyone who can reach
the hub can control sessions, files, tools, and connected computers.** Choose
one operating boundary before setup; see the full
[deployment boundary](SECURITY.md#deployment-boundary) before sharing a hub.

### Local-only: one operator

For a single operator using the hub on its own computer, keep it on loopback:

```bash
./bin/agentic-remote setup \
  --role hub \
  --name agent-hub \
  --host 127.0.0.1 \
  --port 4317
```

Open <http://127.0.0.1:4317/>.

### Share with additional trusted administrators

A hub serves one trusted-administrator group; it is not a multi-tenant service.
Before a LAN pilot:

- Use only disposable data.
- Put every page, HTTP API route, and WebSocket route behind authenticated
  HTTPS protection.
- Keep paired nodes private; do not expose them directly to pilot users or the
  public internet.
- Give different trust groups separate OS accounts, state, and pairings.

Preview and feature switches are not access controls: they neither grant nor
restrict hub access. This boundary does not change tool-approval defaults or
other runtime behavior.

After those protections are in place, run this once on the computer that
should host the shared UI:

```bash
./bin/agentic-remote setup \
  --role hub \
  --name agent-hub \
  --host 192.168.1.10 \
  --port 4317
```

This single command:

1. Installs dependencies and builds the app.
2. Creates an immutable release.
3. Downloads the dictation model, so voice works out of the box (see
   [Parakeet engine](#parakeet-engine)).
4. Installs and starts `agentic-remote.service`.
5. Serves the browser UI.
6. Runs development-local agent sessions.
7. Listens on `192.168.1.10:4317` for LAN access.

Open <http://192.168.1.10:4317/>.

`--role hub` enables the UI. `--host` only chooses the address to bind. They
are options for the same service, not separate setup steps.

## Architecture

```mermaid
flowchart LR
    Browser["Browser / installed PWA"] --> Hub["Hub<br/>UI + API + local sessions"]
    Hub --> Local["Hub-local<br/>Copilot / Claude"]
    Hub -->|"authenticated node API"| Node["Paired node<br/>headless"]
    Node --> Remote["Node-local<br/>Copilot / Claude"]
```

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as Hub
    participant N as Owning node
    participant A as Agent provider

    B->>H: Send session action
    alt Session belongs to hub
        H->>A: Execute locally
        A-->>H: Stream events
    else Session belongs to paired node
        H->>N: Authenticated request
        N->>A: Execute locally
        A-->>N: Stream events
        N-->>H: Forward events
    end
    H-->>B: Update UI
```

The browser communicates only with the hub. Repositories, authentication,
processes, and provider history remain on the computer that owns each session.

### Explore the code graph

The maintained [Graphify folder](graphify/README.md) contains an offline
interactive graph, source-linked graph data, a report, and a reproducible
refresh command. Future agent sessions use it through the
`agentic-remote-navigation` skill.

```bash
python3 graphify/manage.py check
python3 graphify/manage.py query "KnowledgeRoot KnowledgeReader"
```

See the folder's setup instructions before the first CLI query. The graph
indexes tracked code locally; it does not send source to an external model.

## Requirements

- Linux with systemd user services
- Node.js 22.12+
- pnpm
- An installed and authenticated GitHub Copilot CLI
- tmux for terminal-backed Copilot sessions
- Optional: an installed and authenticated Claude Code CLI

Check providers before setup:

```bash
copilot
claude auth status   # only when Claude Agent support is wanted
```

Agentic Remote uses existing local provider authentication. It does not copy or
store GitHub, Copilot, or Claude credentials.

## Development and production separation

Keep the writable development checkout separate from the runtime that serves
the UI and accepts external connections. Build and test in development, then
promote the exact validated commit to a separate runtime source that publishes
an immutable release under `~/.config/agentic-remote/releases/current`.

`--role hub|node` describes the runtime topology; it does not select the
development or production channel. A machine-local, opt-in monitor may pull
`main`, run the configured validation, promote the exact
commit, restart the managed service, and verify recovery. The monitor and its
machine paths belong outside this repository so application development cannot
break the external access path.

See [Deployment and promotion](docs/deployment-promotion.md) for the profile
contract, promotion gates, rollback behavior, and post-merge cleanup rules.

For a reproducible setup on another machine:

```bash
./bin/agentic-remote-promotion-setup init
$EDITOR ~/.config/agentic-remote/promotion.env
./bin/agentic-remote-promotion-setup install --create-runtime --enable
```

The setup script copies the monitor and profile into machine-local paths. The
monitor is optional and disabled unless `--enable` is supplied. `enable` probes
the configured health URL first and refuses to arm the timer until it answers,
so a mistyped address fails before it can restart a service.

Existing installations can apply updated lifecycle definitions without
changing their profile or timer state:

```bash
./bin/agentic-remote-promotion-setup refresh
```

After that one-time refresh, successful promotions refresh the installed
monitor and units from the exact validated candidate before recording success.

To hold the current release, pause promotion with
`./bin/agentic-remote-promotion-setup disable --reason "…"`. The pause is a
durable marker the monitor enforces, so refreshes, updates, and a timer
rearmed by other tooling cannot resume it; only `enable` does. See
[Pausing promotion](docs/deployment-promotion.md#pausing-promotion).

### Promoting to a second machine

To keep the machine people use separate from the machine that rebuilds, add
downstream hosts to the same profile:

```text
AGENTIC_REMOTE_MONITOR_DOWNSTREAM_HOSTS=prod-host
AGENTIC_REMOTE_MONITOR_DOWNSTREAM_ROOT=/home/USER/src/agentic-remote
AGENTIC_REMOTE_MONITOR_DOWNSTREAM_HEALTH_URL=http://127.0.0.1:4317/health
```

After the local runtime proves a commit, each downstream host installs that
exact commit as a detached checkout, must land on it, and is health-checked with
the same readiness wait used locally. Any failure restores that host, and any
host already promoted in the same run, to the commit it was on, and leaves the
commit ungraduated so the next run retries.

This needs key-based SSH, a clean checkout that can fetch, and a build
toolchain on each host — no configuration, credentials, or state are copied
between machines. All destinations share one repository path and one health
URL, so machines that differ need their own profile. Downstream checkouts are
managed detached, so the monitor replaces `agentic-remote update` as the way
those hosts are updated.

Leave `DOWNSTREAM_HOSTS` empty for a single-machine setup.

## Add another computer

A paired **node** runs sessions but does not serve the UI.

On the additional computer:

```bash
./bin/agentic-remote setup \
  --role node \
  --name worker-node \
  --host 192.168.1.11 \
  --port 4317

agentic-remote pair-info
```

Then open **Sessions → Manage computers** on the hub and enter the node URL and
pairing token.

```mermaid
flowchart TB
    Hub["agent-hub<br/>192.168.1.10:4317<br/>serves UI"]
    Node["worker-node<br/>192.168.1.11:4317<br/>headless"]
    Hub -->|"pairing token"| Node
```

## Providers

| Capability | GitHub Copilot | Claude Agent |
| --- | --- | --- |
| Streaming, queue, cancel, permissions, questions | Yes | Yes |
| Background task monitoring | Yes, when the Copilot runtime advertises it | No |
| Models and effort | Yes | Yes |
| tmux and SSH attachment | Yes | No |
| Native slash commands | Yes | Web commands only |
| External session discovery | Yes | Agentic Remote sessions only |
| Context management | Selectable where supported | Automatic |

Provider and execution-mode badges appear above each session name. Copilot
remains the default. Idle Copilot SDK sessions can be moved to tmux from the
session header. A session belongs to one provider; history is not transferred
between providers.

See [Provider compatibility](docs/provider-compatibility.md) for the complete
matrix.

## Use

- **New session**: choose computer, provider, folder, and the configured provider
  default model and agent mode. It opens at once: write and send while it
  starts, and what you send goes to it in order once it exists.
- **Open previous**: resume provider history known to Agentic Remote under the
  same session ID, including saved runtime settings and queued work.
- **Queue**: add, edit, or remove prompts while an agent runs.
- **Stop**: cancel the active response.
- **Ask**: use the header button or `/ask` (`/btw`) to ask a quick side question
  about a Copilot session. The thread docks above the message bar, which asks
  follow-ups until you go back to your message. The owning computer answers
  from the conversation without tools; nothing is sent to the session or saved,
  and an answer keeps coming while you work in another session.
- **Runtime**: configure supported model, effort, context, and mode options.
- **Background tasks**: inspect live task progress, output, errors, timestamps,
  and cancel supported tasks from the session header.
- **Skills / MCP servers**: use **Session actions** or `/skill`, `/skills`, and
  `/mcp` to inspect resource metadata without sending a prompt or changing
  configuration. Optional text after the command filters the list.
- **App settings**: searchable categories for Models, Folders, Remote machines, Oracle, Notifications, Interface, Skills, and App, plus Scheduler when its preview is enabled. Models holds separate default models and agent modes for Copilot and Claude; Oracle holds its own model. Folders holds each computer's folder for new sessions and for Oracle; App includes read-only Health details.
- **Session files**: browse, search, preview, and save Knowledge paths.
- **Knowledge**: a per-session panel that docks beside the conversation or
  expands over it, with an in-place folder tree, remembered expansion and
  scroll position, breadcrumbs, and keyboard navigation.
- **Shortcuts**: `Alt+↓`/`Alt+↑` move between sessions, `Alt+K` opens or closes
  the knowledge panel, and `Alt+Shift+K` expands or minimizes it.
- **Paperclip / microphone**: upload supported files or transcribe audio.
  Clipboard images and files paste into the same attachment flow when the
  browser exposes them as files; the picker remains available when it does not.

Copilot sessions can be tmux-backed:

```bash
tmux attach
```

Where a user systemd manager is available, each tmux-backed Copilot runs in a
systemd scope of its own with `OOMPolicy=continue`: when the kernel kills a
tool it started for memory, that tool fails and the session keeps running,
where tmux's own pane scope would have stopped the whole session. Elsewhere
(macOS, and WSL, Linux, or containers without systemd) Copilot starts directly
in its pane. Set `AGENTIC_REMOTE_SESSION_SCOPE=off` in the service environment
file to always start it directly; `setup` and `update` keep the setting. Either
way it applies to sessions started or relaunched afterwards.

Claude Agent sessions are SDK-only.

Resource views distinguish live session reports, configured folder defaults,
and last-known metadata. Unsupported or not-yet-reported data is labelled
explicitly; opening the view never starts a provider turn just to inspect it.
MCP credentials, configuration values, URLs and raw connection errors are not
shown. See [Provider compatibility](docs/provider-compatibility.md) for the
provider-specific inspection boundaries.

## Service operations

```bash
agentic-remote status
agentic-remote doctor
agentic-remote doctor --tunnel TUNNEL_ID --json
agentic-remote logs
agentic-remote restart
agentic-remote update
agentic-remote rollback
agentic-remote uninstall
```

`setup` and `update` build an immutable release, install the default
dictation model where it is used, and restart the service. `rollback` activates
the previous release. Application data is preserved under `~/.agentic-remote/`.

Release 2.0 removes suspended sessions; Close and Reopen cover them. When each
computer first starts on it, every session an older release suspended becomes
a closed session that keeps the messages still waiting for it, so it is listed
under **Recently closed** and can be reopened for 14 days. Rolling back to 1.x
reads these records as the closed sessions that release already supports.

`doctor` is read-only and works with the service down. It checks the installed service, local health, provider tools, configured transcription/voice assets, the default dictation model, origins, and recent startup phases. `--tunnel ID` (or `AGENTIC_REMOTE_DEVTUNNEL_ID` in the shell or service environment file, preserved by setup/update) also checks Dev Tunnel login and both tunnel and port ACLs: empty or deny-only ACLs pass; any allow entry, unknown JSON, or missing `devtunnel` binary fails closed. Tunnel checks skip only when no tunnel is selected. The origin check warns unless the allowlist includes the selected tunnel's HTTPS hostname, configured port, and region (when included in its ID); another tunnel's origin does not satisfy it. It reports the login provider without requiring a particular one and never changes ACLs. `--json` emits `{check, status, detail}` records; exit status is 1 if any check fails, otherwise 0. No package manager is executed: the pinned pnpm version must already be locally resolvable through its installation metadata or Corepack cache.

### Feature flags

Hub features default off: `notificationCenter` (`AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER`), `hostMonitor` (`AGENTIC_REMOTE_FEATURE_HOST_MONITOR`), and `scheduler` (`AGENTIC_REMOTE_FEATURE_SCHEDULER`). Set a variable only to `on` or `off` in the service environment file (case-insensitive; surrounding whitespace is ignored). Any other value stops hub startup and names the variable. Restart the hub after changing flags. `setup` and `update` preserve every `AGENTIC_REMOTE_FEATURE_*` variable; an exported value overrides the saved value during setup.

App settings → Interface → **Preview features** holds the Desktop rail, Notification panel, Host monitor, and Scheduler client opt-ins, all off by default and synced across devices on this hub. A preview cannot enable a server feature: while its hub flag is off, a dependent toggle shows **Turned off on this hub** and names the variable to set to `on` before restarting the hub. The refreshed composer, category-based settings navigation, Health card, and Skills settings are standard behavior and need no opt-in.

The scheduler flag enables the hub-only durable schedule/run store, dispatcher, `/api/schedules` API, and the runner that starts scheduled sessions on the target computer. Oracle's schedule tools only propose changes; each one runs after you approve that exact proposal. Scheduled sessions ask for permissions and folder trust by default, and Allow-all needs explicit confirmation. The Scheduler view is the separate `schedulerView` preview. See [Scheduler](docs/design/scheduler.md) for the runner, recovery/stop guarantees, notifications, and API contract.

## Access through Microsoft Dev Tunnels

Microsoft Dev Tunnels can expose the hub through an authenticated HTTPS URL.
Its HTTP(S) and WebSocket forwarding supports the Agentic Remote UI, event
stream, and installable PWA.

Install and authenticate the Dev Tunnels CLI using Microsoft's current
[installation guide](https://learn.microsoft.com/azure/developer/dev-tunnels/get-started):

```bash
curl -sL https://aka.ms/DevTunnelCliInstall | bash
devtunnel user login -g
```

Start a private temporary tunnel for the hub:

```bash
devtunnel host -p 4317
```

Copy the printed `https://...devtunnels.ms` URL. In another terminal, configure
the hub to accept that exact browser origin and to listen on an interface the
local tunnel host can reach:

```bash
AGENTIC_REMOTE_ALLOWED_ORIGINS="https://TUNNEL-PORT.devtunnels.ms,http://localhost:4317" \
  ./bin/agentic-remote setup \
  --role hub \
  --name agent-hub \
  --host 0.0.0.0 \
  --port 4317
```

Replace `https://TUNNEL-PORT.devtunnels.ms` with the URL printed by
`devtunnel`. Open that URL, authenticate, and complete Microsoft's first-visit
anti-phishing confirmation. Keep the `devtunnel host` process running.

Temporary tunnel URLs change when restarted, so update
`AGENTIC_REMOTE_ALLOWED_ORIGINS` and rerun setup for the new URL. Create and
host a persistent named tunnel if a stable origin is needed.

> [!WARNING]
> Keep the tunnel private. Do not use `--allow-anonymous`: Agentic Remote is an
> administrator interface with no built-in user login. Dev Tunnels is currently
> a preview service without an SLA and is not recommended for production
> workloads.

## Development

```bash
pnpm install
pnpm dev
```

The development server uses Vite plus Fastify. Run the complete checks with:

```bash
pnpm check
```

- UI locks protect today's conversation, busy queue, session list, settings, setup dialogs, computers, and Oracle at desktop, foldable, and phone sizes.
- Run `pnpm test:ui-locks` (Chromium only); it builds and serves the fixture frontend on 127.0.0.1:4395, with a fixed clock and mocked API/WebSocket traffic.
- Update committed snapshots with `pnpm test:ui-locks --update-snapshots` only for reviewed, intentional visual changes; refactors must produce zero diff.
- Capture PR screenshots with `pnpm screens -- --output-dir ./screenshots --scene conversation --viewport desktop --viewport phone`; omit filters to capture every scene and size. Keep captures outside `test-results`, which Playwright clears on each run.
- The capture command builds once and starts/stops its own loopback frontend; `--no-build` reuses this worktree's Playwright build, and `--base-url <origin>` uses an existing frontend instead.
- Neither command needs a backend; captures refuse production ports 4317/4318 and output directories under `/tmp` or `/var/tmp`, including symlinks.

`pnpm test` runs every test file once, serially. Two named Vitest projects run
a subset:

- `pnpm test:fast` runs every file that needs no tmux, Copilot, or Claude on
  the host.
- `pnpm test:quick` runs the part of `fast` that fits the advisory hosted
  check's one-minute budget; files measured as slow are listed in `slowTests`
  in `vite.config.ts`.
- `pnpm test:canary` runs the quick real-tmux send and readiness subset,
  including the send matrix, in about a minute.

The remaining real-tmux files form the `tmux` project. A new test file that
needs tmux must be added to `canaryTests` or `tmuxTests` in `vite.config.ts`.

After changing `src/app-icon-design.ts`, regenerate the committed PWA and
native bundle icons:

```bash
pnpm icons:pwa
pnpm --dir shell icons
```

## Security

Agentic Remote is a trusted-administrator interface, not a multi-tenant
service. Protect the hub with TLS and a deny-by-default access layer. Do not
expose paired nodes publicly.

**The hub has no built-in user login.** Host/Origin validation prevents browser
rebinding but is not authentication. Never expose the hub directly to the
internet; place every HTTP and WebSocket route behind an authenticated reverse
proxy or private encrypted network.

Pairing tokens, provider credentials, repositories, and session databases must
remain on their owning computers and outside Git.

Paired-node HTTP requests refuse redirects rather than replaying request bodies
or credentials to another endpoint. Configure the final node URL, including its
HTTPS scheme when applicable; a redirecting proxy is not a valid pairing endpoint.
Redirect failures return an explicit `502` message identifying the HTTP redirect
status and asking for the final node URL. The original node may already have
admitted an action before sending its redirect response, so check its state
before retrying; this gateway failure is not proof that the action was refused.

See [Security policy](SECURITY.md) before allowing other users to access a hub.

The hub validates the `Host` and `Origin` headers on every `/api/*` request so
a browser on the same network cannot reach it through DNS rebinding.
`agentic-remote setup` writes the hub's own address plus the loopback origins to
`AGENTIC_REMOTE_ALLOWED_ORIGINS` in the service environment file. When the hub
is reached through any other name — a reverse proxy, tunnel, or TLS hostname —
list every origin explicitly, comma separated, or those requests are rejected
with `403`:

```bash
AGENTIC_REMOTE_ALLOWED_ORIGINS=https://agents.example.com,http://192.168.1.10:4317 \
  ./bin/agentic-remote setup --role hub --name agent-hub --host 192.168.1.10 --port 4317
```

Setting the variable yourself replaces the derived list, so include every origin
you use, including `http://localhost:PORT` if you browse the hub locally. A
malformed entry fails at startup instead of being ignored. When the variable is
unset entirely, the hub falls back to its own `HOST:PORT` and allows loopback.

Sessions are confined to the user home directory, matching the folder browser.
Set `AGENTIC_REMOTE_ALLOWED_ROOTS` to a comma-separated list of absolute paths
to deliberately allow additional roots.

Audio transcription runs packaged `ffmpeg`/`ffprobe` binaries and verifies them
against known SHA-256 digests before use. A `503` mentioning packaged media
binaries means the digest did not match the table in
`server/transcription-service.ts` — expected after bumping `ffmpeg-static` or
`ffprobe-static`, and `pnpm test` reports the replacement digests.

### Transcribing on another computer

By default the hub transcribes audio itself, with the Parakeet model that setup
installs and with `whisper-cli` and its model as the fallback. Set
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` to the name or id of a paired computer
to run transcription there instead:

```bash
AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER=workstation
```

The hub streams the recording to that computer's authenticated node API and
keeps nothing on disk; only the transcript comes back. Sessions, uploads, and
Knowledge are unaffected, and naming the hub's own computer matches the default.

- The engines and their models belong on the named computer, not the hub: a
  hub that names another computer downloads and loads no model.
- `setup` reads the assignment back from the environment file it replaces, so it
  survives updates. Clear it by deleting the line and re-running setup.
- An unpaired or offline computer fails the recording with a `503`; one on a
  release without the endpoint reports a `409`.
- The hub forwards at most two recordings at a time and leaves the rest of the
  admission to that computer's engine.

#### Parakeet engine

Voice works out of the box: the computer that transcribes keeps Parakeet TDT
0.6B (Moondream's Parakeet Ultra post-training of NVIDIA's v3) loaded in a warm
worker process. On four CPU threads it turns a ten-second dictation into text
in about 0.7 s, where Whisper small takes about 4 s.

`setup`, and so `update` and every promotion, installs the model before it
restarts the service, on any computer that may transcribe: a hub that
transcribes for itself, and every node, since a hub can name it in
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER`. It shows the CC-BY-4.0 notices before
downloading 487 MB, verifies the archive like the voice profiles, and activates
it in `<data dir>/models/oracle-voice/active/parakeet-ultra/` (671 MB; the data
directory is `~/.agentic-remote` unless `AGENTIC_REMOTE_DATA_DIR` names
another). A later setup reuses the verified model without network access, and
setup adds nothing to the environment file. To install or reactivate it by
hand, run `agentic-remote voice-install parakeet-ultra` and restart.

- A hub whose `AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER` names another computer
  downloads nothing. Only Linux x86-64 has a pinned model; on other platforms
  setup reports that it skipped the model.
- `setup --no-voice-model`, or `AGENTIC_REMOTE_VOICE_MODEL=off`, skips it, and
  setup keeps that setting for later setups and promotions; set it to `on` to
  install the model again. Opting out leaves an installed model in place,
  where `auto` still finds it.
- A download or verification failure is a warning, not a failed setup or
  promotion: `auto` transcribes with Whisper until a later setup succeeds, and
  the next setup retries. `agentic-remote doctor` reports the model as active,
  missing, skipped (and why), or failed at the last setup.
- `AGENTIC_REMOTE_TRANSCRIPTION_ENGINE` is `auto` (default), `whisper` or
  `parakeet`; any other value stops the service from starting. `auto` uses
  Parakeet when its model directory holds the model, otherwise Whisper, and
  logs which and why at startup. `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` points
  either at another model directory instead of the installed one. Only the
  computer that transcribes reads these: a hub that sends recordings to another
  computer ignores its own and loads no model.
- A hub that transcribes for itself loads the model at startup. A node loads it
  on its first recording or live dictation and keeps it loaded, so a node that
  is sent no audio never spends the memory.
- `AGENTIC_REMOTE_PARAKEET_THREADS` sets its CPU threads, 1 to 16 (default 4,
  or fewer on a smaller CPU).
- The worker holds about 1.4 GiB of memory. It decodes one recording at a time
  with one more waiting; a third concurrent recording gets a `429`.
- Whisper stays the fallback, so keep `whisper-cli` and its model there too. A
  missing model, a worker that exits or stops responding, or a decode past its
  10-minute deadline sends the recording to Whisper, which gets 10 minutes of
  its own; when both fail, the `503` names both causes. A crashing worker
  restarts up to three times in ten minutes, and a missing model disables
  Parakeet until the next restart. A hub waits for the assigned computer
  longer than both deadlines together.
- Parakeet covers 25 European languages, including English and Portuguese.
  For other languages, set `AGENTIC_REMOTE_TRANSCRIPTION_ENGINE=whisper`.

### Live dictation

When the computer that transcribes audio runs the Parakeet engine, the
microphone in a session composer and **Dictate to Oracle** show the words in
the text box while you speak; Stop leaves the final text about a second later,
and Cancel takes the dictated words back out. The text box grows and keeps
the newest words in view. Nothing is sent until you send it: Enter, or Send,
while listening stops and sends the final words. The hub relays the stream to that computer (itself, or the one named by
`AGENTIC_REMOTE_TRANSCRIPTION_COMPUTER`), which decodes it with the warm
worker; audio and text stay in memory and are never logged.

One live stream runs at a time per transcription computer. Without the
Parakeet engine, with that computer offline or on an older release, with
another stream running, or in a browser without AudioWorklet, the microphone
records and uploads as before. See
[Live dictation](docs/design/live-dictation.md) for the method and limits.

### Oracle

The **Oracle** bubble at the bottom right of a conversation opens an agent
that knows every session and hands work to new sessions, which it names and
badges **Oracle**.

- **Ask | Delegate**: in **Ask**, Oracle reads your sessions and asks them side
  questions but never starts, messages, or stops one (`/oracle <question>` in
  a session asks the same way). **Delegate** lets it start and steer sessions.
- In **Delegate** it steers any session: it messages them, reopening closed
  ones, and answers their permission prompts (including folder trust) and
  questions so they carry on without you.
- Messages sent while it is busy wait in a queue where you can see, edit in
  place, and remove them.
- The microphone dictates to Oracle; the words land in its message bar.
- **Conversation** streams speech to local STT and plays local TTS while Oracle
  continues to use remote Copilot. It is disabled by default and keeps
  dictation as the fallback.
- **App settings → Models** chooses its model, and **Folders** the folder it
  starts sessions in on each computer. Both are kept on the hub; ask Oracle to start sessions
  somewhere else and it updates its folder.
- Sessions Oracle starts run the default model configured for their provider,
  else the provider's own default, unless you name one.
- On a desktop, drag the panel's left edge to resize it.
- Its notes are in `~/.agentic-remote/manager/memory/`.
- Optional structured memory is stored beside those notes in
  `~/.agentic-remote/manager/structured-memory.json`. Back up the complete
  `~/.agentic-remote/manager/` directory; release rollback does not rewind
  application data.

`setup` keeps these hub settings across updates (the names predate "Oracle"):

| Variable | Effect |
|---|---|
| `AGENTIC_REMOTE_MANAGER=off` | Turns Oracle off on this hub |
| `AGENTIC_REMOTE_MANAGER_MODEL` | Oracle's default model until one is chosen in App settings; Copilot's default when unset or unavailable |
| `AGENTIC_REMOTE_MANAGER_REASONING_EFFORT` | Effort for that default: `low`, `medium`, `high`, `xhigh`, or `max` |
| `AGENTIC_REMOTE_MANAGER_STRUCTURED_MEMORY` | Durable typed memory: `off` (default, unchanged Oracle), `shadow` (local retrieval metrics only; Oracle's prompts and tools stay as in `off`), or `on` (bounded prompt context and memory tools) |

Structured memory accepts explicit remember, correct, forget, search,
export, and empty-store import operations. It rejects credentials, sensitive
paths, unsupported personal data, and malformed or oversized records before
writing, including in imported metadata. Only `on` gives Oracle memory tools;
in `shadow` the API is the only way to change it. Global and
policy-authorized records cannot be corrected or forgotten by a user request.
Searches never store their query, so long or private-looking messages still
retrieve memory. State
files that other users can read are tightened to owner-only on startup, or
refused if another user owns them. `off` leaves any existing structured-memory
files untouched.

### Oracle Conversation mode

Conversation mode must be installed and enabled explicitly; `setup` never
downloads its speech profiles (it installs only the dictation model):

```bash
agentic-remote voice-install fast-en
# Research-only pt-BR ancestry requires an explicit acknowledgement:
agentic-remote voice-install multilingual-quality --accept-research-only
```

The installer prints notices before network access, enforces HTTPS-only bounded
downloads, verifies compressed and expanded archive metadata plus SHA-256,
rejects special archive entries, and serializes atomic publication. Add the
printed `AGENTIC_REMOTE_VOICE_*` settings to the protected environment file,
then separately opt in with `AGENTIC_REMOTE_ORACLE_VOICE=on`.

Speech recognition and synthesis run on the selected hub or paired node. Raw
PCM, synthesized audio, and partial transcripts are not persisted. Each final
is submitted once as a normal Oracle message, remains in Oracle conversation
history, and goes with Oracle context to remote Copilot; no separate voice
transcript or recording artifact is kept. Browser support requires microphone,
AudioWorklet, Web Audio, and WebSocket APIs; unsupported browsers continue to
offer dictation. See
[Oracle Conversation mode](docs/oracle-conversation.md) for paired-node setup,
measured limitations, removal, and troubleshooting, and
[voice asset notices](docs/licenses/oracle-voice.md) for LJSpeech, the
research-only Faber/Lessac ancestry, OpenMDW, GPL/eSpeak, and model terms.

## Documentation

- [Application specification](docs/app-spec.md) — normative product behavior
- [Oracle Conversation mode](docs/oracle-conversation.md) — local speech
  profiles, privacy, installation, evidence, and troubleshooting
- [Multi-computer architecture](docs/architecture.md) — routing and ownership
- [Provider compatibility](docs/provider-compatibility.md) — Copilot/Claude
  differences
- [SDK and architecture roadmap](docs/sdk-architecture-roadmap.md) — proposed
  small-PR sequence, compatibility gates, and performance work
- [Native shell plan](docs/native-shell.md) — Tauri decision, alternatives,
  and the iPhone readiness gate
- [Background tasks](docs/background-tasks.md) — SDK review, UI gaps, and
  visual states
- [Slash command feedback](docs/slash-command-feedback.md) — what terminal-backed
  sessions report for each command
- [Security policy](SECURITY.md) — reporting and deployment boundaries

Agentic Remote is available under the [MIT License](LICENSE).

## Troubleshooting

```bash
agentic-remote doctor --tunnel TUNNEL_ID
agentic-remote status
agentic-remote logs --why
agentic-remote logs --why --since "1 hour ago" --json
agentic-remote logs
curl http://192.168.1.10:4317/api/health
```

Start with `doctor` even if startup fails. It shows the last failed startup phase, or an unfinished phase when the service is not active, from the last two hours (up to 2,000 journal lines). Optional Claude auth is checked only when `CLAUDE_BIN` is configured or its default `~/.local/bin/claude` installation exists; Whisper assets are checked when their paths are configured, and local voice assets only with `AGENTIC_REMOTE_ORACLE_VOICE=on`. A hub delegating voice through `AGENTIC_REMOTE_VOICE_COMPUTER` skips local voice assets; a node always needs its own assets when voice is on. The dictation model is reported as active (with its directory), missing, skipped (and why), or failed at the last setup; a missing or failed model is a warning, since Whisper transcribes meanwhile. A recovered startup failure is a warning. Health probes stay on loopback; a non-loopback `HOST` is explicitly skipped. Use `doctor --help` for options.

Use `logs --why` to explain the most recent startup failure, unfinished startup, structured error, or systemd failure. While the service is not active, an unfinished startup newer than the last startup failure is reported; otherwise the newest failure is, but a startup failure, then a structured error, logged in the two minutes before it takes precedence, so an error just before a crash explains it. Explicit numeric or recognized named levels take precedence over `err` or `type: "error"` fields, so a handled warning does not hide a unit failure. It reads the whole window (default six hours, up to 64 MB of journal output; narrow `--since` if it is larger) without needing a running service or reading environment files. It shows local timestamps, correlation keys, up to 20 preceding lines with the same session/request/phase/computer, the last 20 other lines in the preceding two minutes (with a count of omitted lines), and up to five following lines. Obvious credentials, whole cookie and authorization header values, URL userinfo and secret query parameters, and multiline PEM private keys are redacted in human and JSON output, including in coloured or byte-encoded journal messages; split or unterminated private-key records are suppressed before context is selected. Review output before sharing. `--since TIME` accepts journalctl times; `--json` emits `{failure, correlation, omittedWindowLines, before, after}` with ISO timestamps (`failure: null` when none). Exit status is 0 with or without a failure, 2 for usage errors, and 1 if the journal cannot be read. Plain `logs` still follows the journal.

The service runs provider startup, including session recovery, before it
listens, so a stalled startup refuses connections; only recovery deferred by
indeterminate terminal discovery is retried after listening. Each phase logs
one JSON line when it begins, such as
`{"startupPhase":"copilot.discovery","event":"begin","elapsedMs":812}`, and one
`complete` or `fail` line with `durationMs`. Failures name only the error class
and any constant-style code, such as `EADDRINUSE`. `elapsedMs` is monotonic
time since the process started. Phases run in order: `app.build`;
`service.start`, containing `copilot.start` (`copilot.store`, `copilot.sdk`,
`copilot.models`, `copilot.discovery`, `copilot.recovery` with its
`copilot.recovery.*` steps, `copilot.queue.*`) and `claude.start`
(`claude.store`, `claude.availability`, `claude.queue`); then `fastify.listen`,
which includes a hub's `manager.start`. The last `begin` without its own
`complete` or `fail` names the stalled phase:
`journalctl --user --unit agentic-remote --grep startupPhase`.

If the installed PWA looks outdated, use **App settings → Check for updates**,
apply the update, and reopen the app.

An iPhone or iPad captures its launcher icon and standalone status-bar mode
when the app is added to the Home Screen. To adopt a shipped launcher-icon
change or full-height Dynamic Island behavior, remove the existing Home Screen
app and add it again from Safari. Agentic Remote loads its manifest with
credentials and uses new opaque Relay icon URLs there; it deliberately omits
Apple-touch declarations and root fallbacks so Safari cannot prefer a failed
legacy icon request and generate a letter tile.
