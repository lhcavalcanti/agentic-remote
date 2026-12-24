# Stable connections: one hub, several ways in

**Status:** proposed, not built. Tracks #1042. The owner approved writing this design on
Dec 23, 2026, with Cloudflare as the main address and Dev Tunnels as the
backup. Building it waits for the owner's review.

This is step 1 of three. Step 2 (the hub knows who is connecting) and step 3
(sharing chosen sessions with other people) get their own designs.

## Goal

The web app, the Mac app and the iPhone app all reach the same Linux hub
reliably. When a connection fails, the app says why and what to do. When the
main address is down, there is a second way in.

Done means:

1. Once a restarted hub is back, every open client shows live data again within
   15 seconds without a tap.
2. With the main address down and the backup ready, the Mac app is working
   through the backup within 60 seconds. No message is sent twice or lost.
3. Every connection failure names one cause and one action.
4. The app shows whether the backup would work *before* it is needed.
5. The hub's log can answer "how often did connections drop this week, and
   why".

## What exists today

| Piece | Today |
|---|---|
| Web app | Reconnects its event socket with backoff of 1 to 30 s, drops a silent socket after 60 s, and resyncs when the page or network returns |
| Failure messages | Tell an expired sign-in and a restarting hub apart from other errors. Anything else is a general "check the hub service and tunnel" |
| Mac and iPhone apps | Hold several hubs as profiles. Each profile has exactly one address |
| Cloudflare | The production hub's address has Access and Managed OAuth on, which native sign-in needs |
| Dev Tunnels | Used by the WSL hub, hosted from Windows. `agentic-remote doctor --tunnel` checks its sign-in and access rules |
| Hub identity | `/health` returns a permanent hub ID (`node.id`), the same through every address |
| Users | None. Anyone who gets past the gateway controls everything |

## Limits that shape the design

These come from the providers and browsers, so the design works around them.

1. **A browser ties its data to one address.** Drafts, reading positions,
   notifications and the installed app belong to that address. The web app
   cannot move to a backup silently. It can only offer a link.
2. **A Dev Tunnels sign-in on the hub lasts "several days"**
   ([CLI reference](https://learn.microsoft.com/azure/developer/dev-tunnels/cli-commands)).
   Someone then has to sign in again.
3. **A Dev Tunnels pass for an iPhone lasts 24 hours**
   ([security](https://learn.microsoft.com/azure/developer/dev-tunnels/security)).
   On iPhone it can be a backup you approve when needed, not one that is
   always ready.
4. **Dev Tunnels is a preview** without a service guarantee, with 5 GB of
   traffic a month and 16 MB per upload.
5. **Cloudflare Access answers before the tunnel does.** Asking for the public
   address without signing in returns 401 even when the tunnel is down, so the
   hub cannot test itself that way.
6. **A second address helps only when the first provider fails.** It does not
   help when the hub or its internet connection is down.

## Approaches considered

| | How it works | Verdict |
|---|---|---|
| **A. The hub lists its addresses and each app chooses** | The hub publishes a main and a backup address. Apps switch or offer the backup | **Chosen.** No new service to run, and it works with any provider |
| B. One address that fails over by itself | A Cloudflare Worker or load balancer sends traffic to the Dev Tunnel | Rejected. It still depends on Cloudflare, and a visitor's Dev Tunnels sign-in can't be passed through |
| C. Our own relay server | Every hub and app connects out to a server we run | Rejected for now. It must always be up and secure, and it could see all traffic |

## Design

Everything marked *new* is proposed.

```text
 Web app ───────HTTPS + WebSocket──────► Cloudflare Access ──tunnel──┐
 Mac, iPhone ───same, Managed OAuth────►   (main address)            │
                                                                     ▼
                                                                Linux hub
                                                                 :4317
 Mac ···switches by itself (new)·······► Dev Tunnels ───tunnel───────▲
 iPhone ···after approval (new)········►  (backup address)           │
 Web app ···"Open backup" link (new)···►                             │
                                                                     │
 Hub ───"main and backup, and whether each is ready" (new)──► every app
```

In words: every app normally uses the Cloudflare address. The hub tells
signed-in apps about both addresses and their state. If the main one fails, the
Mac app moves to the backup, the iPhone app asks for approval first, and the web
app offers a link.

### 1. The hub knows its addresses

- New setting `AGENTIC_REMOTE_ADDRESSES`: an ordered, comma-separated list. The
  first is the main address and the second is the backup. More than two is an
  error.
- Each entry must be an exact `https://` origin that is also in
  `AGENTIC_REMOTE_ALLOWED_ORIGINS`. `agentic-remote setup` gains `--address` and
  `--backup-address`, and writes both settings. A bad entry fails at startup,
  like the allowed origins do.
- Unset means today's behaviour, unchanged.
- The provider comes from the hostname: `devtunnels.ms` is Dev Tunnels, and
  anything else is shown by its hostname. A Tailscale or custom address
  therefore works without new code.

New route `GET /api/connection`:

```json
{
  "hubId": "…",
  "addresses": [
    { "url": "https://agents.example.com", "role": "main",
      "state": "ready", "checkedAt": "…", "lastUsedAt": "…" },
    { "url": "https://abc-4317.usw2.devtunnels.ms", "role": "backup",
      "state": "attention", "reason": "tunnel-sign-in-expired" }
  ]
}
```

`state` is `ready`, `attention` or `unknown`. The hub never reports `ready`
without evidence.

### 2. The hub checks each address honestly

| Evidence | How | Applies to |
|---|---|---|
| **Someone used it** | The hub notes the `Origin` of each event socket that connects | Every address |
| **The tunnel is connected** | Reads `cloudflared`'s local readiness address when `AGENTIC_REMOTE_CLOUDFLARED_METRICS` names it | Cloudflare, when it runs on the same machine |
| **The tunnel is allowed and running** | Runs the read-only `devtunnel` checks `doctor` already has (signed in, no anonymous access), and sees that the tunnel service from section 3 is running | Dev Tunnels, when its CLI is on the hub |

- Checks run every 15 minutes and when someone opens Settings → Connection. A
  `devtunnel` command takes about 1.4 s, so they share the phone-login queue and
  always give way to a phone waiting for approval.
- An address with recent use but no other evidence is `ready` for 24 hours after
  its last use, then `unknown`.
- For a tunnel hosted elsewhere, such as on Windows, recent use is the only
  evidence today. Slice 2 looks for a better one in `devtunnel show`.
- A Dev Tunnel that allows anonymous access is never offered as a backup.

### 3. Keeping the backup tunnel running

- New command `agentic-remote tunnel install --id <tunnel>` adds a systemd user
  service that runs `devtunnel host <tunnel>` and restarts it if it stops. It
  only accepts an existing named tunnel. It never creates one, signs in, or
  changes access.
- It is a separate service, so updating the hub never drops the tunnel.
- A tunnel hosted elsewhere stays as it is: Windows for the WSL hub, and
  `cloudflared` wherever its own installer put it. The hub only checks those.
- When the Dev Tunnels sign-in has expired, the app says so and shows the
  command to run on the hub. The hub cannot renew it.

### 4. One cause, one action

Web and native use the same rules, in this order:

| What the app sees | It means | What it says | Try the backup? |
|---|---|---|---|
| The device has no network | You're offline | "You're offline. Reconnecting when your network returns." | No |
| 401 with a sign-in header, or a redirect to a sign-in page | Sign-in expired | "Your sign-in expired." **Sign in** | No |
| 502, 503 or 504 without the hub's own error header | The hub is restarting | "The hub is restarting…" | After 60 s |
| Cloudflare error 1033 (sent as HTTP 530) | The tunnel is down | "Cloudflare can't reach the hub." | After 15 s |
| No answer while the device is online | The provider can't be reached | "Can't reach *hostname*." | After 15 s |
| A different hub ID | The address points at another hub | "This address belongs to another hub." | Never |

- 60 seconds for a restart leaves room beyond the 10 to 17 s measured in #757.
- While the hub is restarting, apps retry every 5 to 10 s instead of backing off
  to 30 s. That is what meets the first goal.
- The exact answers need measuring. We found no documentation of what Dev
  Tunnels returns when its host is down, so slice 1 records what each provider really
  sends and corrects this table.

### 5. Mac and iPhone: switching

- After connecting to the main address, the app reads `/api/connection` and
  offers once: **Set up backup**. You sign in to the backup while everything
  works, so it is ready later.
- The app accepts a backup only from a hub it is already signed in to, and only
  after that address returns the same hub ID.
- **It switches by itself** only when the table says so, the backup is signed
  in, and the hub ID matches. On iPhone, an expired pass shows **Approve this
  iPhone** instead.
- **It never sends anything twice.** A message without a confirmed answer stays
  "not confirmed" after a switch, as it does today.
- **It keeps your drafts.** Saved drafts are locked to a profile and its exact
  address today, so a switch would hide them. They stay filed under the main
  address, whichever address is in use, and nothing needs migrating. The iPhone
  app also resumes a paused connection only at the exact same address; that rule
  becomes "the same hub ID".
- **It goes back** once the main address has worked for 5 minutes and nothing is
  being sent. While on the backup, a small label says "Using backup".

### 6. Web: offering the backup

- The web app remembers the backup address from its last good connection.
- When the table allows it, the message gains **Open backup address**. The link
  opens the same session in a new tab. The app never leaves the page by itself,
  because an unsent draft would stay behind.
- The message says: "Drafts in this window stay here."

### 7. Seeing what happened

- **Settings → Connection** (new, web and native): both addresses, their state,
  which one you're using, and this device's last 50 connection changes with
  time, cause and duration. **Copy details** leaves out addresses, session names
  and sign-in data.
- **Hub log:** one line when an event socket opens or closes, with the address
  role (`main`, `backup` or `other`), kind of client, duration and close code.
  `agentic-remote logs --why` summarises the last 7 days.

## Security

- This step does not make it safe to give other people access. The hub still
  has no users, and both addresses must stay private to the owner.
- `/api/connection` sits behind the same sign-in as the rest of the API.
  `/health` does not list addresses.
- Each address keeps its own sign-in. Nothing is copied between them.
- An address learned from the hub never replaces the main address by itself, so
  a wrong answer cannot redirect an app.

## Order of work

Each slice is one PR that is useful alone.

| # | Slice | Depends on |
|---|---|---|
| 1 | Causes and messages, the hub's connection log, and measuring what each provider returns when it is down | — |
| 2 | Addresses, checks, `/api/connection`, `doctor`, Settings → Connection on the web | 1 |
| 3 | `agentic-remote tunnel install` | 2 |
| 4 | **Open backup address** on the web | 2 |
| 5 | Backup and switching on Mac, then iPhone | 2, and #985 (staying signed in) |
| 6 | Turn it on for the production hub | 3 and 4, and the owner's sign-in there |

Slice 1 comes first because we don't yet know *why* connections drop. If its log
shows that most drops are hub restarts or expired sign-ins, those get fixed
before slices 3 to 5, since a backup address would not help with either.

Nothing stored is migrated. `agentic-remote rollback` works at every step:
older releases ignore the new settings, and older apps ignore the new route.

## Testing

- **Causes:** one table of recorded answers per provider, run against both the
  TypeScript and the Swift rules so they cannot drift apart.
- **Hub:** address parsing and startup errors; each check with a fake
  `devtunnel` and a fake readiness address; never `ready` without evidence;
  phone approvals always go first.
- **Switching:** a local proxy in front of a test hub that restarts, goes
  silent, returns 530, or answers with another hub's ID. Send a message during
  each and count arrivals: exactly one, or "not confirmed".
- **Web:** Playwright with the same proxy, for the messages, the link, and a
  draft that survives.
- **For real:** stop the tunnel on development for two minutes with the web,
  Mac and iPhone apps open, and compare with the goals above.

## Decisions for the owner

1. **Which hub first?** *Proposed: production,* because it already has
   Cloudflare with native sign-in. The WSL hub keeps Dev Tunnels as its only
   address unless that machine may also run Cloudflare.
2. **What should back up the iPhone?** Dev Tunnels needs a fresh approval every
   24 hours. Tailscale doesn't, and it already runs on the development server,
   but the iPhone must keep Tailscale's VPN on. *Proposed: start with Dev
   Tunnels as agreed, and add Tailscale if the daily approval is annoying.* The
   design supports both without extra code.
3. **How long should a Cloudflare sign-in last?** It lapses after about 24 hours
   today (#562). A longer session means fewer interruptions, but a lost device
   stays signed in for longer. *Proposed: one week.*

## Not in this step

- User accounts, permissions and sharing.
- Our own relay server.
- More than two addresses per hub.
- Moving sessions between hubs.
