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

## Quick start

You need:

- Linux with systemd user services
- Node.js 22.12+ and pnpm
- tmux, for terminal-backed Copilot sessions
- The GitHub Copilot CLI, installed and signed in (`copilot`)
- Optionally, the Claude Code CLI, signed in (`claude auth status`)

Agentic Remote uses those existing sign-ins. It does not copy or store GitHub,
Copilot, or Claude credentials.

Run this once on the computer that should serve the app:

For a LAN pilot, first configure the host firewall to block direct LAN access
to the hub listener on port `4317`. Only the authenticated HTTPS reverse proxy
should be able to reach it.

```bash
AGENTIC_REMOTE_ALLOWED_ORIGINS=https://agent-hub.example.com \
  ./bin/agentic-remote setup \
  --role hub \
  --name agent-hub \
  --host 192.168.1.10 \
  --port 4317
```

Setup builds the app, publishes an immutable release, installs the dictation
model, and starts `agentic-remote.service` on HTTP at
`192.168.1.10:4317`. For a shared pilot, do not give users that HTTP address or
allow them to reach the hub listener directly. Put all page, HTTP API, and
WebSocket traffic behind an authenticated HTTPS reverse proxy, then give pilot
users its URL, such as <https://agent-hub.example.com/>. Set
`AGENTIC_REMOTE_ALLOWED_ORIGINS` to the pilot's HTTPS origin before sharing;
explicit origins replace the defaults, so include any other origins you
intentionally use.

> [!IMPORTANT]
> The hub has no login of its own. Keep it on a private network or behind an
> authenticated reverse proxy, and never expose it directly to the internet.
> See the [security policy](SECURITY.md).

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

```mermaid
flowchart TB
    Hub["agent-hub<br/>192.168.1.10:4317<br/>serves UI"]
    Node["worker-node<br/>192.168.1.11:4317<br/>headless"]
    Hub -->|"pairing token"| Node
```

## Documentation

| Guide | What it covers |
| --- | --- |
| [Using Agentic Remote](docs/usage.md) | Sessions, the queue, Knowledge, shortcuts, providers, tmux |
| [Oracle](docs/oracle.md) | Ask and Delegate, its settings and memory, Conversation mode |
| [Voice](docs/voice.md) | Live dictation, the Parakeet engine, transcribing on another computer |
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
