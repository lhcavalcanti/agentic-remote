# Stable connections: one hub, several ways in

**Status:** slice 1 is built on the web; slices 2 to 7 are proposed and on hold.
Tracks #1042. On Dec 27, 2026 the owner chose slice 1 only. The record
it keeps samples why connections drop, and helps decide whether a backup address
is worth building. Where this text and [the app spec](../app-spec.md) differ, the
spec says what the app does.

This is step 1 of three. Step 2 (the hub knows who is connecting) and step 3
(sharing chosen sessions with other people) get their own designs.

## Goal

The web app, the Mac app and the iPhone app all reach the same Linux hub
reliably. When a connection fails, the app says why and what to do. When the
main address is down, there is a second way in.

Done means:

1. Once a restarted hub is back, every open client shows live data again without
   a tap: within 15 seconds when its connection was closed, and within 50
   seconds when it went silent without closing.
2. When the main tunnel is down or its provider can't be reached, a Mac with a
   ready backup is working through it within 60 seconds.
3. Nothing is sent twice. A message the app can't confirm stays with you as a
   draft marked "not confirmed", and you decide whether to send it again. No app
   can promise more than that after a lost connection.
4. Every connection failure shows its most likely cause and one action.
5. Each device shows whether *it* could use the backup, before it is needed.
6. The hub can answer "how often did connections drop this week, and why".

## What was built (3.20.1 and 3.21.0)

| Part of slice 1 | Built | Different from the design below |
|---|---|---|
| Noticing a silent connection | While the page is visible: after 35 s it closes a connection attempt that never opened, or an open connection that went silent after the hub had confirmed its signs of life | It closes the connection itself. It doesn't ask the hub a question at 30 s as section 4 describes |
| Coming back | The pause between attempts grows to 10 s at most, instead of 30 s | An attempt can itself take 35 s before it counts as failed, and an expired sign-in pauses the attempts |
| Causes and messages | On the web. A lost live connection names its cause in the bottom row, 10 s after the loss when offline and 30 s after it otherwise. A failed first load names the same causes at once. While a cause shows, other banners that would only repeat it stay hidden | "The hub isn't answering" also covers the gateway codes 520 to 524 and no answer within 15 s. Any 530 counts as "Cloudflare can't reach the hub", without looking for error 1033. A 403 says what it said before. One more message, "Live updates can't connect.", covers a hub that answers while the connection fails. No **Copy details** |
| Record of drops | A page that lost its connection sends the cause and the seconds once it's back, and the hub logs a `connection.drop` line. [Operations](../operations.md) has a one-line report | A best-effort sample, not a count: two tabs can log one outage twice, and short outages, pages hidden throughout, failed reports and fresh starts behind Cloudflare are missing. No numbered attempts, no lines from the hub's side, no `connections` command |
| Mac and iPhone | Not built | |
| Measuring each provider's answers | Not done. The Cloudflare codes come from its documentation; Dev Tunnels' answers are still unknown | |

## What existed before

| Piece | Before 3.20.1 |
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
3. **An iPhone's Dev Tunnels approval has a provider deadline.** Microsoft's token lasts 24
   hours
   ([security](https://learn.microsoft.com/azure/developer/dev-tunnels/security)),
   and the app reuses a saved approval until its finite token expiry or refusal.
   The per-profile **Remember this iPhone** opt-out and unreadable expiry keep
   a one-hour cap from original receipt, never reset by relaunch. The hub
   must also have phone login set up, and the phone must be paired to that exact
   tunnel. Valid saved grants reopen quietly. A root-opted-in paired phone
   can renew authorization older than one hour within its recorded valid
   lifetime while foreground-connected, with the remember
   setting and an accepted roster. This does not wake iOS or silently renew an
   expired/refused grant. Explicit sign-in can finish in one system-browser
   round on an opted-in new hub, with legacy fallback on an old hub.
   Expired or refused grants need **Sign in to resume**. Relay acceptance through the full stated
   lifetime still needs a real-tunnel check.
   Bounded continuation can finish an existing exchange, never replay an
   uncertain/spent one. Fresh attempts are capped at three in a rolling hour.
   Inactive visits settle an accepted sign-in but send no connection checks
   or challenges and do not delay the next active visit.
   Foreground state is checked again immediately before renewal submission:
   locking the phone cannot start a new renewal, but a submitted renewal
   may finish in the background. A skipped renewal retries on the next
   foreground visit without a warning. An API answer received after its dispatched
   grant expires still stands; the next request requires sign-in.
   A pre-v2 grant may need a fresh browser sign-in to initialize hub history
   after root allows renewal; no new pairing key or QR is needed.
   New pairing scans the computer owner's QR and waits for confirmation,
   with no copied public keys. Microsoft relay admission may use browser
   sign-in or a tunnel token; the hub does not independently establish
   Microsoft browser identity. Pairing instead requires the one-time QR
   secret, verified by the root tool before comparison, and owner confirmation. The invitation
   lasts five minutes; an already-confirmed completion has a bounded extra
   two minutes. Interrupted completion uses a fresh Connect attempt, never
   replay. Root policy constrains the app and hub API; local hub-user code
   remains trusted-admin equivalent with its existing CLI minting authority.
4. **Dev Tunnels is a preview** without a service guarantee, with 5 GB of
   traffic a month and 16 MB per upload.
5. **Cloudflare Access answers before the tunnel does.** Asking for the public
   address without signing in returns 401 even when the tunnel is down, so the
   hub cannot test itself that way.
6. **A second address helps only when the first provider fails.** It does not
   help when the hub or its internet connection is down.
7. **The hub sends a sign of life every 25 seconds.** Until one is late, a
   silent connection looks the same as a healthy one, so it can't be caught
   within 15 seconds. Before 3.20.1 the app waited 60.
8. **Dev Tunnels hides the public name.** It forwards requests to the hub as
   plain `localhost`.

## Approaches considered

| | How it works | Verdict |
|---|---|---|
| **A. The hub lists its addresses and each app chooses** | The hub publishes a main and a backup address. Apps switch or offer the backup | **Chosen.** No new service to run, and it works with any provider |
| B. One address that fails over by itself | A Cloudflare Worker or load balancer sends traffic to the Dev Tunnel | Rejected. It still depends on Cloudflare, and a visitor's Dev Tunnels sign-in can't be passed through |
| C. Our own relay server | Every hub and app connects out to a server we run | Rejected for now. It must always be up and secure, and it could see all traffic |

## Design

Everything marked *new* was proposed; "What was built" lists what exists now.

```text
                    main address
 Web, Mac, iPhone ── HTTPS, WebSocket ──► Cloudflare Access ── tunnel ──┐
                                                                        ▼
                                                                    Linux hub
                    backup address (new)                                ▲
 Mac ······ switches by itself ·······┐                                 │
 iPhone ··· asks first ···············┼─► Dev Tunnels ─────── tunnel ───┘
 Web ······ "Open backup" link ·······┘

 Linux hub ── "main and backup, and is each ready?" (new) ──► every app
```

In words: every app normally uses the Cloudflare address. The hub tells
signed-in apps about both addresses and their state. If the main one fails, the
Mac app moves to the backup, the iPhone app asks first, and the web
app offers a link.

### 1. The hub knows its addresses

- New setting `AGENTIC_REMOTE_ADDRESSES`: an ordered, comma-separated list. The
  first is the main address and the second is the backup. More than two is an
  error.
- Each entry must be an exact `https://` origin that is also in
  `AGENTIC_REMOTE_ALLOWED_ORIGINS`. `agentic-remote setup` gains `--address` and
  `--backup-address`, and writes both settings. A bad entry fails at startup,
  like the allowed origins do.
- When an address is a Dev Tunnel, setup also allows `http://localhost` and
  `http://localhost:PORT` for the forwarded port, because the tunnel rewrites
  both `Host` and `Origin`. Without the matching origin, requests are refused.
- Unset means today's behaviour, unchanged.
- The provider comes from the hostname: `devtunnels.ms` is Dev Tunnels, and
  anything else is shown by its hostname. The main address can be of any kind.
- **The backup must be a Dev Tunnel that this hub hosts itself** (section 3), so
  the hub can check who can reach it and stop it. So `tunnel install` comes
  first, and `setup --backup-address` refuses anything else. If the tunnel
  service is missing later, the hub still starts, but doesn't offer the backup.
  Another kind of backup, such as Tailscale, needs its own check first.

New route `GET /api/connection`:

```json
{
  "hubId": "…",
  "addresses": [
    { "url": "https://agents.example.com", "role": "main",
      "state": "working", "checkedAt": "…", "lastUsedAt": "…" },
    { "url": "https://abc-4317.usw2.devtunnels.ms", "role": "backup",
      "state": "attention", "reason": "tunnel-sign-in-expired" }
  ]
}
```

`state` is about the hub's side only: `working` (checked in the last 20
minutes), `attention` (something needs you) or `unknown`. `lastUsedAt` is
history, not proof that the address works now.

**Ready** is decided on each device: the hub says `working`, and this device
holds a valid sign-in for that address. An expired phone approval therefore
never shows as ready.

### 2. The hub checks each address honestly

| Evidence | How | Proves |
|---|---|---|
| **In use now** | An event socket from that address is open | The address works. It says nothing about who else can reach it |
| **The tunnel is connected** | Reads `cloudflared`'s local readiness address when `AGENTIC_REMOTE_CLOUDFLARED_METRICS` names it | Cloudflare can reach this machine |
| **The tunnel is private and running** | The read-only `devtunnel` checks `doctor` already has, plus the tunnel service from section 3 | The Dev Tunnel is up and only its owner can use it |

- Checks run every 15 minutes and when someone opens Settings → Connection. A
  `devtunnel` command takes about 1.4 s, so they share the phone-login queue and
  always give way to a phone waiting for approval.
- **The backup is offered only while it is proven private.** The hub checks both
  the tunnel's and the port's access rules and accepts only "owner only". The
  latest check must have passed and be under 20 minutes old. If it is older, the
  hub checks again before answering. If it can't check, it doesn't offer the
  address. Someone using the address, now or recently, never counts as proof.
- **A tunnel hosted elsewhere is never a backup.** The WSL hub's tunnel runs on
  Windows, where the hub can't stop it. It stays that hub's main address. The hub
  checks its access rules too, and warns when anyone but the owner can reach it.

### 3. Keeping the backup tunnel running

- New command `agentic-remote tunnel install --id <tunnel>` adds a systemd user
  service that runs `devtunnel host <tunnel>` and restarts it if it stops. It
  only accepts an existing named tunnel. It never creates one, signs in, or
  changes access.
- **It refuses to host a tunnel anyone else can reach.** The owner-only check
  runs before every start, and the service does not start if the check fails or
  can't be made. If a later check finds wider access, the hub stops the service
  and says why.
- It is a separate service, so updating the hub never drops the tunnel.
  `agentic-remote tunnel remove` closes it (see "Undoing it").
- Main addresses keep the host they have: Windows for the WSL hub's Dev Tunnel,
  and `cloudflared` wherever its own installer put it.
- When the Dev Tunnels sign-in has expired, the app says so and shows the
  command to run on the hub. The hub cannot renew it.

### 4. One cause, one action

Web and native use the same rules, in this order:

| What the app sees | Most likely cause | What it says | Try the backup? |
|---|---|---|---|
| The device has no network | You're offline | "You're offline. Reconnecting when your network returns." | No |
| 401 with a sign-in header, or a redirect to a sign-in page | Sign-in expired | "Your sign-in expired." **Sign in** | No |
| 403 that isn't from the hub | This account isn't allowed | "This account can't open the hub." **Use another account** | No |
| 502, 503 or 504 without the hub's own error header | The hub isn't answering, often because it is restarting | "The hub isn't answering. It may be restarting." | After 45 s |
| Cloudflare error 1033 (sent as HTTP 530) | The tunnel is down | "Cloudflare can't reach the hub." | After 15 s |
| No answer while the device is online | The provider can't be reached | "Can't reach *hostname*." | After 15 s |
| A different hub ID | The address points at another hub | "This address belongs to another hub." | Never |
| Anything else | Unknown | "Something between you and the hub failed (*code*)." **Try again**, **Copy details** | No |

- The app says "may be restarting" because a 502 doesn't prove it. Restarts
  measured 10 to 17 s in #757, so 45 s rules most of them out.
- **Finding out sooner.** After 30 s without a sign of life, a visible app asks
  the hub one small question. No answer within 5 s means the connection is dead,
  and it reconnects. That replaced the old 60 s wait.
- **Coming back sooner.** While the hub isn't answering, apps retry every 5 to
  10 s instead of backing off to 30 s. Together these meet the first goal: 10 s
  plus loading when the connection closed, and 35 s plus the same when it went
  silent.
- The exact answers need measuring. We found no documentation of what Dev
  Tunnels returns when its host is down. Slice 1 was meant to record what each
  provider really sends and correct this table; that part isn't done, and comes
  before slice 3.

### 5. Mac and iPhone: switching

- After connecting to the main address, the app reads `/api/connection` and
  offers once: **Set up backup**. You sign in to the backup while everything
  works, so it is ready later.
- On iPhone, setup needs two things first: phone login turned on for this hub,
  and this phone paired to the backup's exact address. The app lists what is
  missing instead of failing later.
- The app accepts a backup only from a hub it is already signed in to, and only
  after that address returns the same hub ID.
- **Mac:** switches by itself when the table allows it, the backup is ready on
  this Mac, and the hub ID matches.
- **iPhone:** always asks first, **Use backup**, even when a saved approval is
  still valid. If it isn't, the same step asks for a new approval.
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
  opens the backup in a new tab. The app never leaves the page by itself,
  because an unsent draft would stay behind.
- The message says: "Drafts in this window stay here."
- **The link never carries a session.** It is the plain backup address plus the
  hub ID after a `#`. The hub remembers one last-opened session for all your
  windows and devices, and its page opens that one. If you opened a different
  session somewhere else since, choose yours from the list.
- The page that opens compares the hub ID with its own before it loads anything,
  and stops with "This address belongs to another hub" if they differ. Another
  site could read only the hub ID, a random number that gives access to nothing.
  If signing in drops it, the page opens as it would from a bookmark.

### 7. Seeing what happened

A hub never sees a request that its gateway refused, and it can't tell a dropped
tunnel from a closed laptop. So both sides keep notes, and the hub joins them.

- **On each device:** the last 50 connection attempts with time, duration and the
  cause the app decided from section 4. This is the only record of a refusal at
  the gateway. After reconnecting, the app sends the new ones to the hub as fixed
  categories, never addresses, session names or sign-in data.
- **On the hub:** one line when an event socket opens or closes, with the address
  role (`main`, `backup` or `other`), kind of client, duration and close code.
- **Joining them:** the app gives each attempt a random number and sends it when
  the socket opens. The device's note and the hub's line for one connection carry
  the same number, so a drop the hub saw only as "closed" gets the cause the
  device saw. A drop with no device note within a day is reported as "cause
  unknown", not guessed.
- **Settings → Connection** (new, web and native): both addresses, whether this
  device is ready for each, which one is in use, and the recent changes, with
  **Copy details**.
- **`agentic-remote connections [--since TIME] [--json]`** (new) reports drops by
  cause from both sides. `agentic-remote logs --why` keeps its present job of
  explaining failed starts.

## Security

- This step does not make it safe to give other people access. The hub still
  has no users, and both addresses must stay private to the owner.
- Hosting a tunnel is what exposes the hub, not showing its link. That is why the
  owner-only check guards the service itself (section 3) as well as the offer.
- `/api/connection` sits behind the same sign-in as the rest of the API.
  `/health` does not list addresses.
- Each address keeps its own sign-in. Nothing is copied between them.
- An address learned from the hub never replaces the main address by itself, so
  a wrong answer cannot redirect an app.

## Order of work

Each slice is one PR that is useful alone.

| # | Slice | Depends on | State |
|---|---|---|---|
| 1 | Causes and messages, both connection logs, the `connections` report, and measuring what each provider returns when it is down | — | Built on the web, smaller |
| 2 | The main address, checks, `/api/connection`, `doctor`, Settings → Connection on the web | 1 | On hold |
| 3 | The backup: `agentic-remote tunnel install` and `remove`, and offering it | 2 | On hold |
| 4 | **Open backup address** on the web | 3 | On hold |
| 5 | Backup on Mac, then iPhone | 3, and #985 (staying signed in) | On hold |
| 6 | Turn it on for development, with both a Cloudflare and a Dev Tunnels address, and test real failures | 3 to 5, and the owner's sign-in there | On hold |
| 7 | Turn it on for production | 6, and the owner's separate approval | On hold |

Slice 1 came first because we didn't know *why* connections drop. Read its
report after a few weeks of use, as a sample. "The hub isn't answering" mixes
hub restarts with gateway errors and slow answers, so compare those times with
the starts in the service log first. If most drops are hub restarts or expired
sign-ins, those get fixed instead of building slices 3 to 5, since a backup
address would not help with either.

**Undoing it.** Nothing stored is migrated, and older releases and apps ignore
the new settings and route. But `agentic-remote rollback` changes only the
release: the tunnel keeps running and its address stays allowed. So closing the
backup is one command of its own, `agentic-remote tunnel remove`:

1. It stops and deletes the tunnel service.
2. It removes the backup address from the settings, along with the allowed
   origins that setup added for it.
3. It restarts the release that is active now. It never builds or publishes one.

To undo everything, run `tunnel remove` first and `rollback` second, because an
older release doesn't have the command. Don't use `setup` for this: it publishes
the checked-out version and would undo the rollback.

## Testing

- **Causes:** one table of recorded answers per provider, run against both the
  TypeScript and the Swift rules so they cannot drift apart.
- **Hub:** address parsing and startup errors; each check with a fake
  `devtunnel` and a fake readiness address; never `working` without evidence;
  phone approvals always go first.
- **Private tunnels only:** the service refuses to start, and the hub refuses to
  offer the address, for tunnel-wide and port-only access by anyone, by an
  organisation or by a tenant, and when the check can't be made. A rule changed
  while running stops the service, even while someone is using it. Setup refuses
  a backup that this hub doesn't host.
- **Switching:** a local proxy in front of a test hub that restarts, goes
  silent, returns 530, or answers with another hub's ID. Send a message during
  each: it arrives at most once, and a message that may not have arrived is
  marked "not confirmed" with its text kept.
- **Web:** Playwright with the same proxy, for the messages, the link, and a
  draft that survives. The link never contains a session ID, and a page from
  another hub stops before it loads anything.
- **Undoing:** `tunnel remove` leaves the active release unchanged, the service
  gone and the origins restored, and a `rollback` after it stays rolled back.
- **For real, on development with both addresses:** stop each tunnel for two
  minutes, and restart the hub, with the web, Mac and iPhone apps open. Compare
  with the goals above.

## Decisions for the owner

Decided on Dec 27: slice 1 only for now, and one week for the Cloudflare sign-in
(question 3, a setting only the owner can change). Questions 1 and 2 matter only
if the backup is built.

1. **Which hub first?** *Proposed: development to prove it, then production,*
   which already has Cloudflare with native sign-in. Development needs its own
   Cloudflare address and Dev Tunnel for that. The WSL hub keeps Dev Tunnels as
   its only address unless that machine may also run Cloudflare.
2. **What should back up the iPhone?** With Dev Tunnels you approve the phone
   whenever you need the backup. Tailscale needs no approval and already runs on
   the development server, but the iPhone must keep its VPN on, and it would
   *replace* Dev Tunnels as that hub's backup, since a hub has two addresses.
   *Proposed: start with Dev Tunnels as agreed.* Changing later is small, but
   needs an access check for Tailscale.
3. **How long should a Cloudflare sign-in last?** It lapses after about 24 hours
   today (#562). A longer session means fewer interruptions, but a lost device
   stays signed in for longer. *Decided: one week.* The setting in Cloudflare
   still has to be changed; until then the old length applies.

## Not in this step

- User accounts, permissions and sharing.
- Our own relay server.
- More than two addresses per hub.
- Moving sessions between hubs.
