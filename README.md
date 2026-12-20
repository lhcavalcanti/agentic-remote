<div align="center">

<img src="public/icon.svg" width="96" height="96" alt="">

# Agentic Remote

Supervise GitHub Copilot and Claude Agent sessions on every computer you trust,
from your phone or your desk.

</div>

<p align="center">
  <img src="docs/images/desktop-workspace-overview.png" alt="Agentic Remote on a desktop: a Reviews category with two unread sessions around the open one, its conversation, and a Knowledge document open beside it">
</p>

Agentic Remote is a mobile-first web app for the coding agents already running
on your machines. One computer serves it as the hub and others pair with it.
Each session runs on its own computer, with that computer's repositories,
sign-ins, and history, and you follow and steer all of them from one list.

- **Every computer in one list.** Sessions are grouped by computer or in
  categories you name, with Needs you, Working, and Unread filters.
- **Copilot and Claude side by side.** Start, queue, steer, and stop sessions,
  and answer their questions and permission prompts from anywhere.
- **Unread at a glance.** A finished turn marks its session until you read it,
  and push notifications can tell you when one needs you.
- **Knowledge beside the conversation.** Read a session's Markdown, PDFs, and
  images, and add a passage to your draft without losing your place.
- **Oracle.** An agent that knows all your sessions: ask what needs attention,
  or let it start and steer work for you.
- **Dictation that types as you talk.** Words appear in the message box while
  you speak, transcribed on your own computers.

## One design on every screen

<p align="center">
  <img src="docs/images/phone-workspace-overview.png" width="32%" alt="Sessions on a phone: the Reviews category with two unread sessions and the open one">
  <img src="docs/images/phone-conversation.png" width="32%" alt="A conversation on a phone, with the message bar and its controls">
  <img src="docs/images/phone-oracle-panel.png" width="32%" alt="Oracle on a phone, in Delegate mode, suggesting what to review next">
</p>

<p align="center">
  <img src="docs/images/desktop-composer-busy-queue-light.png" width="49%" alt="The light theme on a desktop: a working session with two prompts queued for later">
  <img src="docs/images/desktop-settings-navigation.png" width="49%" alt="App settings on a desktop, open on the default models for new sessions">
</p>

The same sessions, marks, and controls on a phone and a desktop, in the dark
and light themes. Every screenshot uses synthetic data.

## How it works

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
processes, and provider history remain on the computer that owns each session,
and a session never moves to another computer. See
[Architecture](docs/architecture.md) for routing and ownership.

## Choose who can access the hub

The hub has no login of its own. **Anyone who can reach it can control agent
sessions, read or change files, and run tools and commands on connected
computers.** It serves one trusted-administrator group, not separate tenants.
Use separate OS accounts, state, and pairings for different trust groups.
Separate accounts do not isolate a loopback listener on a shared host: other
local users can reach it unless access to the listener is separately
restricted. See the [deployment boundary](SECURITY.md#deployment-boundary).

For one operator on the hub computer, choose the local-only setup below. Before
sharing a pilot with additional trusted administrators:

- Use only disposable data.
- Require authenticated HTTPS for every page, HTTP API request, and WebSocket
  connection. Before running LAN setup, configure the host firewall so only
  the authenticated reverse proxy can reach the hub listener on port `4317`.
  Never expose the listener directly to the internet.
- Keep paired nodes private. Pilot users connect only through the hub's
  authenticated HTTPS URL, not directly to a node or the hub's HTTP listener.

Preview and feature switches are not access controls. These setup choices do
not change tool-approval defaults.

## Quick start

You need:

- Linux with systemd user services
- Node.js 22.12+ and pnpm
- tmux, for terminal-backed Copilot sessions
- The GitHub Copilot CLI, installed and signed in (`copilot`)
- Optionally, the Claude Code CLI, signed in (`claude auth status`)

Agentic Remote uses those existing sign-ins. It does not copy or store GitHub,
Copilot, or Claude credentials.

For SSH attachment after dedicated-socket cutover, use
`tmux -L agentic-remote attach -t agentic-remote`. See
[Terminal-backed sessions](docs/usage.md#terminal-backed-sessions) for legacy
panes and custom socket names.

Setup builds the app, publishes an immutable release, installs the dictation
model, and starts `agentic-remote.service`.

### Local-only: one operator

Run this on the hub computer and open <http://127.0.0.1:4317/> there:

```bash
./bin/agentic-remote setup \
  --role hub \
  --name agent-hub \
  --host 127.0.0.1 \
  --port 4317
```

### Shared HTTPS pilot: additional trusted administrators

For this example, configure the proxy to preserve the public `Host` header
(`agent-hub.example.com`), not rewrite it to the backend address. Only after
the firewall and authenticated proxy are in place, run setup with the exact
HTTPS browser origin in `AGENTIC_REMOTE_ALLOWED_ORIGINS`. An explicit list
replaces the defaults, so include any other origins you intentionally use.
The allowlist is not a substitute for gateway authentication.

```bash
AGENTIC_REMOTE_ALLOWED_ORIGINS=https://agent-hub.example.com \
  ./bin/agentic-remote setup \
    --role hub \
    --name agent-hub \
    --host 192.168.1.10 \
    --port 4317
```

Give pilot users only the proxy URL, such as <https://agent-hub.example.com/>.
The HTTP listener at `192.168.1.10:4317` is for the proxy, not pilot users.

### Add another computer

A paired **node** runs sessions but does not serve the UI. On the additional
computer:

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

Adding an already paired node is refused without changing its binding. Use
**Reconnect** to use the saved URL and token, or **Replace** to authenticate a
new endpoint and explicitly rotate the pairing generation. If the saved
endpoint identifies as another computer, Reconnect disables its route without
changing the saved binding. If another tab changes the pairing while Replace
is open, reopen it to confirm the new pairing. Replace leaves started work on
its old owner; saved schedules require an explicit retarget, and old Knowledge
roots do not open on the new pairing.

```mermaid
flowchart TB
    Hub["agent-hub<br/>192.168.1.10:4317<br/>serves UI"]
    Node["worker-node<br/>192.168.1.11:4317<br/>headless"]
    Hub -->|"pairing token"| Node
```

### Access through Microsoft Dev Tunnels

Follow the [private tunnel setup](docs/operations.md#access-through-microsoft-dev-tunnels).
Include the exact `https://…devtunnels.ms` browser origin and `http://localhost`
in `AGENTIC_REMOTE_ALLOWED_ORIGINS`: Dev Tunnels forwards a bare `Host: localhost`
by default. Keep `devtunnel host` running; a restarted temporary tunnel gets a new
URL. Microsoft limits web uploads to **16 MB per request** (including multipart
overhead) and bandwidth to **5 GB per user per month**.

## Use on a phone or desktop

The browser and installed Progressive Web App (PWA) are the only supported
clients. Open the hub URL in a current browser on either a phone or desktop.
The installed PWA uses the same web app and stays current with the hub.

For developers, [native Mac and iPhone client sources](apple/README.md)
are also available for local builds. They are not part of the web release
or a binary distribution. Native iPhone login through a private Dev Tunnel
requires [one-time pairing on the Linux or WSL hub](docs/phone-login.md).

- **iPhone or iPad:** open the HTTPS hub URL in Safari, choose **Share → Add to
  Home Screen**, then launch Agentic Remote from the Home Screen.
- **Desktop:** open the HTTPS hub URL in a current browser. Use its install-app
  action when available, or keep using the app in a browser tab.

PWA installation requires HTTPS, except for browser-recognized local
development origins. The PWA is only a client: it does not run the server or
providers, even when opened on the hub computer. Those runtimes stay on the
hub and paired computers.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Using Agentic Remote](docs/usage.md) | Sessions, the queue, Knowledge, shortcuts, providers, tmux |
| [Oracle](docs/oracle.md) | Ask and Delegate, its settings and memory, Conversation mode |
| [Voice](docs/voice.md) | Live dictation, the Parakeet engine, choosing separate computers for dictation and Conversation |
| [Running Agentic Remote](docs/operations.md) | Setup, service commands, feature flags, Dev Tunnels, troubleshooting |
| [Security policy](SECURITY.md) | The trust boundary, allowed origins and folders, reporting a vulnerability |
| [Deployment and promotion](docs/deployment-promotion.md) | Development and production runtimes, the merge gate, promotion, rollback |
| [Architecture](docs/architecture.md) | Hubs, nodes, routing, and ownership |
| [Provider compatibility](docs/provider-compatibility.md) | Every Copilot and Claude difference |
| [Developing](docs/development.md) | Checks, UI locks, screenshots, the code graph |
| [Application specification](docs/app-spec.md) | Normative product behavior |

Design notes cover [background tasks](docs/background-tasks.md),
[slash command feedback](docs/slash-command-feedback.md),
[Oracle Conversation mode](docs/oracle-conversation.md), and the
[SDK and architecture roadmap](docs/sdk-architecture-roadmap.md).

Agentic Remote is available under the [MIT License](LICENSE).
