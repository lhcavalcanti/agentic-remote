# Security policy

## Reporting a vulnerability

Report vulnerabilities privately through this repository's GitHub Security
Advisories. Do not open a public issue containing exploit details, credentials,
tokens, private URLs, or session data.

## Deployment boundary

Agentic Remote is a trusted-administrator control plane. Anyone who can access
the hub can control agent sessions and, through those agents, may read or change
files and run commands on connected computers.

- The hub does not provide built-in user authentication.
- Put the entire hub, including WebSocket routes, behind an authenticated
  reverse proxy or private encrypted network.
- Never expose paired nodes directly to the public internet.
- Treat pairing tokens as administrator credentials.
- Use a dedicated operating-system account with only the filesystem and tool
  access the agents require.
- Review allow-all permission settings before admitting additional users.

Host/Origin validation reduces browser rebinding risk but is not an
authentication or authorization boundary.

Pairing tokens, provider credentials, repositories, and session databases must
remain on their owning computers and outside Git.

Native Apple sign-in is device-local. Disconnect a profile to stop its
automatic reconnect; this is not provider-side revocation. A refused saved
login stays on the device, unused for that run, until Disconnect or the next
sign-in replaces it. For a lost device,
revoke its access at the provider. In particular, removing a paired iPhone
from the issuer stops new grants but cannot invalidate an existing Dev
Tunnel grant. See [phone login and revocation](docs/phone-login.md) and
[native sign-in storage](apple/README.md#reopening-native-sessions).

Paired iPhone grants are retained until their finite token expiry by default.
The per-profile **Remember this iPhone** opt-out shortens retention to one hour
from original receipt; unreadable or implausible expiry has the same fallback.
Expiry is a hint, not proof: only the private relay accepts the bearer. A lost
device may retain an already-issued grant for its remaining provider lifetime,
even after issuer pairing removal. No background keepalive extends authorization.

Browserless phone renewal requires a separate root-owned device policy,
explicit per-device permission, a still-valid accepted grant and the phone's
remember setting. Foreground renewal begins only after the authorization is
older than one hour, within its hub-recorded lifetime; a pre-v2 grant may need
one fresh sign-in to initialize that history. Continuations are bounded,
uncertain/spent requests are not replayed, and fresh attempts are capped at
three per rolling hour. Neither the app nor the hub's API can add a phone or allow
renewal; those policy changes require root on the hub computer. Local code
running as the hub user remains trusted-administrator equivalent: that user
holds the official CLI login and can mint `connect` grants outside these API
checks, as before. A separately protected issuer account and broker would be
additional hardening, not a boundary provided by this release.
The original strict issuer profile is unchanged for rollback.
Device proofs and sealed replies bind the exact origin, issuer and phone;
grant attempts spend a durable sequence before minting. GET requests never
mint or advance that ledger, and unknown outcomes never replay. The official
CLI's owner, tunnel, port, ACL and pinned executable checks remain before and
after every grant. This is not delegated OAuth refresh or an extension of
Microsoft's authorization lifetime.

QR enrollment requires full-transcript HMAC authentication and explicit
confirmation in a trusted root terminal. Use the separately installed,
self-contained root-owned pairing tool, not a worker-writable release or its
dependencies. Its builtin-only bootstrap checks its physical tool, protected
parents and system executables before loading bundled dependencies. Protected
distribution executable symlinks are permitted; its own tool and configuration
symlinks are not. Installation hashes a bounded root-private copy against an
digest pinned in trusted GitHub documentation, not hub-served content or the
worker's adjacent hash file, before atomic publication. Normal unprivileged
builds publish the artifact with each release; installing it remains an
explicit owner action using the populated GitHub block. A missing operator
profile can be created only by the first trusted root TTY run using an exact
files-only local account lookup. The invitation secret
is never put in the hub's pending store; root's confirmation binds the exact
proposal, issuer and current device epoch. A device-authenticated proof and a
durably consumed sequence gate the completion POST. A five-minute invitation
cannot admit new requests during its bounded post-confirmation completion.
Native pending state is device-only and does not contain the QR secret.
Root-published declined/expired outcomes grant nothing. Device removal stops
new v2 authority, not accepted bearers; removing the original explicitly leaves
its legacy browser authorization in the unchanged `phone.json`.

## Microphone

A browser that would ask for the microphone again keeps it open after a
recording, muted, for up to five minutes, so the next recording starts without
a question. Nothing is recorded or sent meanwhile. Hiding or leaving the page
turns it off at once.

While you dictate or record, the browser keeps the audio on that device
(IndexedDB `agentic-remote-recordings`, not encrypted by the app), so that a
locked phone, a lost connection, or a refused upload does not lose it. It is
deleted as soon as its text is in a saved message, nothing was said in it, or
you cancel or discard it. Audio whose text did not come stays until then, or
until the app is next opened after 24 hours; an app that is never opened again
does not delete it, but clearing the site's data does. Unpairing a computer
deletes the audio of its sessions; deleting a session does not. Until then,
anyone who can use that browser profile can have it transcribed. Audio whose
text did not come leaves the device again only when you choose **Get the
text**.

## Hardening a hub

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

Paired-node HTTP requests refuse redirects rather than replaying request bodies
or credentials to another endpoint. Configure the final node URL, including its
HTTPS scheme when applicable; a redirecting proxy is not a valid pairing endpoint.
Redirect failures return an explicit `502` message identifying the HTTP redirect
status and asking for the final node URL. The original node may already have
admitted an action before sending its redirect response, so check its state
before retrying; this gateway failure is not proof that the action was refused.

To reach a hub from outside the network without exposing it, see
[Access through Microsoft Dev Tunnels](docs/operations.md#access-through-microsoft-dev-tunnels).
