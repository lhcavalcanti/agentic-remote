# Running Agentic Remote

Install, operate, update, and troubleshoot a hub or a paired node. The
[quick start](../README.md#quick-start) covers a first install, and the
[security policy](../SECURITY.md) covers what has to stand in front of a hub.

## What setup does

`./bin/agentic-remote setup` is the whole installation. On a hub it:

1. Installs dependencies and builds the app.
2. Creates an immutable release.
3. Downloads the dictation model, so voice works out of the box (see
   [Parakeet engine](voice.md#parakeet-engine)).
4. Installs and starts `agentic-remote.service`.
5. Serves the browser UI.
6. Runs agent sessions on this computer.
7. Listens on the `--host` address and `--port` for LAN access.

`--role hub` enables the UI. `--host` only chooses the address to bind. They
are options for the same service, not separate setup steps: a hub is one
service, and LAN access does not require a second process. A `--role node`
setup runs sessions but serves no UI.

## Service commands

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
dictation model where it is used, and restart the service. After restart,
setup keeps only the new release and one stable rollback target. It remembers
the release still serving across failed setups, even if `current` already
points to an unstarted rollout. If an independent restart started that rollout,
setup uses the running service's release instead. `rollback` prefers the
recorded stable target; when it is unavailable, it selects the newest healthy
release other than `current`. Running `rollback` again switches back to the
rollout unless it was marked rejected.
Publication and rollback wait for each other, so a rollback never races a
publication's cleanup. Application data is preserved under `~/.agentic-remote/`.

Release 2.0 removes suspended sessions; Close and Reopen cover them. When each
computer first starts on it, every session an older release suspended becomes
a closed session that keeps the messages still waiting for it, so it is listed
under **Recently closed** and can be reopened for 14 days. Rolling back to 1.x
reads these records as the closed sessions that release already supports.

`doctor` is read-only and works with the service down. It checks the installed service, local health, provider tools, configured transcription/voice assets, the default dictation model, origins, and recent startup phases. `--tunnel ID` (or `AGENTIC_REMOTE_DEVTUNNEL_ID` in the shell or service environment file, preserved by setup/update) also checks Dev Tunnel login and both tunnel and port ACLs: empty or deny-only ACLs pass; any allow entry, unknown JSON, or missing `devtunnel` binary fails closed. Tunnel checks skip only when no tunnel is selected. The origin check warns unless the allowlist includes the selected tunnel's HTTPS hostname, configured port, and region (when included in its ID); another tunnel's origin does not satisfy it. It reports the login provider without requiring a particular one and never changes ACLs. `--json` emits `{check, status, detail}` records; exit status is 1 if any check fails, otherwise 0. No package manager is executed: the pinned pnpm version must already be locally resolvable through its installation metadata or Corepack cache.

## Feature flags

Hub features default off: `notificationCenter` (`AGENTIC_REMOTE_FEATURE_NOTIFICATION_CENTER`), `hostMonitor` (`AGENTIC_REMOTE_FEATURE_HOST_MONITOR`), and `scheduler` (`AGENTIC_REMOTE_FEATURE_SCHEDULER`). Set a variable only to `on` or `off` in the service environment file (case-insensitive; surrounding whitespace is ignored). Any other value stops hub startup and names the variable. Restart the hub after changing flags. `setup` and `update` preserve every `AGENTIC_REMOTE_FEATURE_*` variable; an exported value overrides the saved value during setup.

App settings → Interface → **Preview features** holds the Desktop rail, Notification panel, Host monitor, and Scheduler client opt-ins, all off by default and synced across devices on this hub. A preview cannot enable a server feature: while its hub flag is off, a dependent toggle shows **Turned off on this hub** and names the variable to set to `on` before restarting the hub. The refreshed composer, category-based settings navigation, Health card, and Skills settings are standard behavior and need no opt-in.

The scheduler flag enables the hub-only durable schedule/run store, dispatcher, `/api/schedules` API, and the runner that starts scheduled sessions on the target computer. Oracle's schedule tools only propose changes; each one runs after you approve that exact proposal. Scheduled sessions ask for permissions and folder trust by default, and Allow-all needs explicit confirmation. The Scheduler view is the separate `schedulerView` preview. See [Scheduler](design/scheduler.md) for the runner, recovery/stop guarantees, notifications, and API contract.

## Development and production

Keep the writable development checkout separate from the runtime that serves
the UI and accepts external connections. Build and test in development, then
promote the exact validated commit to a separate runtime source that publishes
an immutable release under `~/.config/agentic-remote/releases/current`.

`--role hub|node` describes the runtime topology; it does not select the
development or production channel. A machine-local, opt-in monitor may pull
`main`, run the configured validation, promote the exact commit, restart the
managed service, and verify recovery, on this machine and on downstream hosts.
The monitor and its machine paths belong outside this repository so
application development cannot break the external access path.

[Deployment and promotion](deployment-promotion.md) covers installing the
monitor (`bin/agentic-remote-promotion-setup`),
[pausing promotion](deployment-promotion.md#pausing-promotion),
[promoting to other machines](deployment-promotion.md#promoting-to-other-machines),
rollback, and post-merge cleanup.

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
local tunnel host can reach. Dev Tunnels rewrites upstream `Host` and `Origin`
to localhost by default, so allow both `http://localhost` and
`http://localhost:4317` for the forwarded port. If you configure a
custom `--host-header` on the tunnel port, allow that exact forwarded host
instead. The port-qualified entry also allows direct local access:

```bash
AGENTIC_REMOTE_ALLOWED_ORIGINS="https://TUNNEL-PORT.devtunnels.ms,http://localhost,http://localhost:4317" \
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

Microsoft's [Dev Tunnels limits](https://aka.ms/devtunnels/limits) include
5 GB of bandwidth per user per month and a 16 MB web-forwarding HTTP request
body limit. Agentic Remote leaves room for multipart framing and the filename
before uploading through a Dev Tunnels URL, so files and recordings near
16 MB may be refused. Direct access still supports the app's 25 MiB limit.

> [!WARNING]
> Keep the tunnel private. Do not use `--allow-anonymous`: Agentic Remote is an
> administrator interface with no built-in user login. Dev Tunnels is currently
> a preview service without an SLA and is not recommended for production
> workloads.

## Troubleshooting

```bash
agentic-remote doctor --tunnel TUNNEL_ID
agentic-remote status
agentic-remote logs --why
agentic-remote logs --why --since "1 hour ago" --json
agentic-remote logs
curl http://192.168.1.10:4317/api/health
```

To see why browsers lost live updates in the last 30 days, with how many drops
and the (upper) median time back for each cause:

```bash
journalctl --user -u agentic-remote -o cat --since -30d --grep '"event":"connection\.drop"' | jq -rs 'group_by(.cause)[] | "\(.[0].cause)\t\(length)\t\(map(.seconds)|sort|.[length/2|floor])s"'
```

A page posts each loss once, when its event socket opens again or a sign-in is
renewed while it stayed open; `samePage:
false` means another page or an earlier load noted it, so its seconds are only
an upper limit. It is a rough count: two tabs may log one outage twice,
`samePage` may be wrong across tabs, and seconds come from the device clock.
Not counted: a drop that ended before its probe answered or
whose probe found the hub answering, a page hidden throughout, a post that failed, and a fresh start behind
Cloudflare, where its own login or error page shows instead of the app, so
expired sign-ins and a hub that is down are undercounted.

Start with `doctor` even if startup fails. It shows the last failed startup phase, or an unfinished phase when the service is not active, from the last two hours (up to 2,000 journal lines). Optional Claude auth is checked only when `CLAUDE_BIN` is configured or its default `~/.local/bin/claude` installation exists, and local voice assets only with `AGENTIC_REMOTE_ORACLE_VOICE=on`. A hub delegating voice through `AGENTIC_REMOTE_VOICE_COMPUTER` skips local voice assets; a node always needs its own assets when voice is on. The dictation model is reported as active (with its directory), missing, skipped (and why), or failed at the last setup; a missing or failed model is a warning, since dictation needs it and chat does not. Whisper settings left from before 3.0.0 (`AGENTIC_REMOTE_TRANSCRIPTION_ENGINE=whisper`, `AGENTIC_REMOTE_WHISPER_*`) are a warning too. A recovered startup failure is a warning. Health probes stay on loopback; a non-loopback `HOST` is explicitly skipped. Use `doctor --help` for options.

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
