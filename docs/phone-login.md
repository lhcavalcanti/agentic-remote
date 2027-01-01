# Native phone login on Linux / WSL

This is optional and **off by default**. Enable it only on a trusted hub.
The owner approves one phone’s public key, not its IP address or access
to a network. No browser, node or other tunnel is enrolled.

## Already paired? Allow renewal

1. Update the WSL hub to the reviewed release containing remembered-phone
   policy discovery. Leave the Windows tunnel host and existing `phone.json`
   unchanged.
2. From your normal WSL hub-owner login (the one that ran the update), paste
   the following block **directly from [these GitHub docs](https://github.com/lhcavalcanti/agentic-remote/blob/main/docs/phone-login.md)**,
   not a hub-served page or writable checkout. Nothing needs filling in.
   It uses that login's default release path before `sudo`; do not start
   from an already-root shell.

```sh
sudo /usr/bin/env -i PATH=/usr/sbin:/usr/bin:/sbin:/bin /bin/sh -euc '
umask 077
d=$(mktemp -d /usr/local/bin/.phone-pair.XXXXXX)
trap "rm -f -- \"$d/tool\" \"$d/ready\"; rmdir -- \"$d\"" EXIT
timeout -k 2 15 dd if="$2" of="$d/tool" bs=65536 count=257 iflag=nofollow,nonblock conv=excl oflag=nofollow status=none
[ "$(stat -c %s -- "$d/tool")" -le 16777216 ]
printf "%s  %s\n" "$1" "$d/tool" | sha256sum -c -
install -o root -g root -m 0755 "$d/tool" "$d/ready"
mv -T -- "$d/ready" /usr/local/bin/agentic-remote-phone-pair
' sh 2032d86a987ef6ced74d817ecf1cf55ac7870f5d6342f10ae640e594051fdc4b \
"$HOME/.config/agentic-remote/releases/current/phone-pair/agentic-remote-phone-pair"
```

3. Run `sudo agentic-remote-phone-pair allow-renewal` and answer the separate
   permission question. On its first trusted root TTY run, the tool asks for
   which Linux user runs the hub if its saved settings are missing. It suggests
   the user who ran `sudo`; you choose the account, and the tool verifies its
   trusted local UID/GID before saving anything.

No new QR, copied key, owner environment edit or additional hub restart is
needed for the default policy path. An **older sign-in has no recorded hub
deadline**: the phone may need one fresh Microsoft sign-in to initialize that
history before browserless renewal works. No separate issuer account or new
issuer provisioning is part of this upgrade.

## Windows tunnel host, WSL hub

Keep the existing Windows `devtunnel host` running and forwarding the
same port to Agentic Remote in WSL. Do not create a tunnel, start a
second host or copy Windows credentials. WSL uses its own
[Linux CLI](https://learn.microsoft.com/azure/developer/dev-tunnels/get-started#install)
only as a management client. Microsoft documents
[hosting and management separately](https://learn.microsoft.com/azure/developer/dev-tunnels/cli-commands):
`show`, `access list` and `token` operate on an explicit tunnel ID.
The issuer runs no hosting or forwarding commands. A temporary tunnel that
changes its ID or origin will need a new configuration and pairing.

## Prerequisites

- Use a Linux filesystem, a non-root hub account and systemd 256 or newer
  with working `systemd-creds --user` host encryption. The system service
  may also bind the user credential to a TPM, with or without a public-key
  policy. All three forms still require the same user and host. On WSL, systemd must
  be running in the distribution. If unavailable, leave login disabled.
  User credentials protect data at rest, **not** against other processes as
  that user or root. Do not run untrusted workers under the hub account.
  In particular, systemd 255 lacks `--user`. Do not substitute an unscoped
  credential or use root to bypass a failed check.
- Use a trusted Microsoft Linux `devtunnel` executable, not a wrapper or
  symlink. Verify its provenance independently, install it under a root-owned
  path, and record the lowercase `sha256sum` digest. The file and every
  parent directory must be root-owned and not group- or world-writable.
  Do not use Windows interop, `devtunnel.exe` or a path under `/mnt`.
- The hub account must already be signed in as the private tunnel’s owner.
  Use the issuer preflight below as the deciding check. `devtunnel user show --json`
  and `agentic-remote doctor --tunnel ID.CLUSTER` are useful diagnostics, but
  some CLI builds emit valid account JSON on stderr. The issuer accepts it
  when stdout is empty, so a doctor failure alone does not rule out those builds.
  Require exactly one HTTP,
  HTTPS or auto port matching `PORT`, and empty or deny-only tunnel **and**
  port ACLs. Metadata accepts both `"accessControl": []` (Linux CLI
  1.0.2214) and `"accessControl": {"entries":[]}`, applying the same deny-only
  validation to both. Independent tunnel and port `access list` checks still
  require valid `accessControlEntries`. No new keys or sign-in changes are
  needed for this format difference. Never enable anonymous access. Configure the exact HTTPS origin
  in `AGENTIC_REMOTE_ALLOWED_ORIGINS` along with `http://localhost` and
  `http://localhost:PORT` (using the tunnel's forwarded port number).
  The tunnel rewrites both `Host` and `Origin` by default. Keep any other required origins.
  Neither header authorizes a grant.

## Preflight without a grant

From the matching trusted release in WSL, as the **hub service user**:

```sh
/usr/bin/systemd-creds --version
node --import tsx server/phone-login-setup.ts --check-systemd
```

This uses `/usr/bin/systemd-creds` directly, so the systemd daemon does
not need to be on `PATH`. Version 259 meets the version floor but does not
prove user credentials work. The check encrypts and decrypts a harmless
probe, not a private key. Stop here
if the user-scoped round trip fails. If the Linux CLI needs authentication,
the owner can run `/usr/local/bin/devtunnel user login -d` once for
Microsoft, or add `-g` for GitHub. Complete the official device login as the
existing tunnel owner. Never share the device code. Windows' existing login
does not sign in the WSL user. If Microsoft expires the login, the owner
must renew it; the service never does interactive login.

Prepare the root-owned file described below with **only** `origin`,
`username`, `provider`, `cliPath` and `cliSha256` before exchanging keys.
Use the actual port, origin and environment of the service, not a new URL.
Replace the placeholders locally:

```sh
PORT='PORT_NUMBER' \
AGENTIC_REMOTE_ALLOWED_ORIGINS='https://ID-PORT_NUMBER.CLUSTER.devtunnels.ms,http://localhost,http://localhost:PORT_NUMBER' \
AGENTIC_REMOTE_PHONE_LOGIN_CONFIG=/etc/agentic-remote/phone.json \
node --import tsx server/phone-login-setup.ts --check
```

The check uses the same restricted environment and pinned CLI as the
issuer. It verifies systemd first, then reads the account, exact qualified
tunnel and both ACLs. It never runs `token`, shows credentials, verifies
live forwarding or proves Microsoft will issue a grant. If management
access or the CLI login store is unavailable to the service user, stop.
Do not enable the service with a partial profile.

## Pair one phone

1. In the trusted release, as the hub account, run
   `node --import tsx server/phone-login-setup.ts` once. This pipes a fresh
   P-256 private key directly to `systemd-creds`. The two JSON fields returned
   are the encrypted credential and public point. Keep them local.
2. On the iPhone, choose **Settings → Save tunnel → Device pairing →
   Create device key**. Compare the phone’s public key in person
   or over an independently authenticated channel. Give the phone the
   matching `issuerPublicKey` and exact origin over that channel, then
   confirm the comparison and choose **Save pairing**. Both public
   points use unpadded base64url of the 65-byte uncompressed P-256 point.
   Never put a private key, grant or profile in a URL, repository or log.
3. As operator, complete `/etc/agentic-remote/phone.json` outside the checkout.
   Use a root-owned directory (0750) and regular file (0640), with a private
   group readable by the hub. No symlinks or worker-writable parents. Replace
   **all** placeholders locally; username and provider must match the CLI
   exactly. Keep the public device and issuer keys distinct.

   ```json
   {
     "origin": "https://ID-PORT.CLUSTER.devtunnels.ms",
     "username": "<expected username>",
     "provider": "<expected provider>",
     "cliPath": "/usr/local/bin/devtunnel",
     "cliSha256": "<verified SHA-256>",
     "deviceKey": "<approved phone public point>",
     "issuerPublicKey": "<setup public point>",
     "issuerCredential": "<setup encrypted credential>"
   }
   ```

4. Add a drop-in to the **development** hub’s systemd user unit with
   `Environment=AGENTIC_REMOTE_PHONE_LOGIN_CONFIG=/etc/agentic-remote/phone.json`
   under `[Service]`. Reload and restart that hub when authorized. A bad
   profile or unavailable credential fails startup. Verify health, paired
   computers and sessions, then try the approved phone and an unapproved
   device. Production rollout requires separate authorization.

## Optional remembered-phone authorization

Keep the original strict `phone.json` unchanged. A separate
`AGENTIC_REMOTE_PHONE_DEVICES_CONFIG` file enables the newer protocol; it must
have the same root-owned, non-worker-writable path protections as `phone.json`.
The updated hub discovers `/etc/agentic-remote/phone-devices.json` automatically,
including after the root tool creates it, without an extra restart. Explicit
non-default paths still use `AGENTIC_REMOTE_PHONE_DEVICES_CONFIG`.
The file is root:hub-group `0640`, not world-readable.
Its identity must exactly match that original profile:

```json
{
  "version": 2,
  "origin": "https://ID-PORT.CLUSTER.devtunnels.ms",
  "username": "<expected username>",
  "provider": "<expected provider>",
  "issuerPublicKey": "<setup public point>",
  "devices": [
    {"key": "<approved phone public point>", "epoch": "<fresh 32-byte unpadded base64url value>", "renewal": false, "name": "iPhone", "pairedAt": "2026-12-31T10:00:00.000Z"}
  ]
}
```

Only root may add a device, replace its epoch or set `renewal` to `true`.
`name` and UTC `pairedAt` are optional display metadata; older records may omit
both. They never change a device's permissions, binding or renewal history.
The hub account must not be able to edit this file or its parents.
Neither the app nor the hub's API can make those policy changes. Local code
running as the hub user remains trusted-administrator equivalent: that user
holds the official CLI login and can mint `connect` grants outside these API
checks. A separately protected issuer account and broker are possible later
hardening, not a boundary supplied here.
Renewal is off until explicitly allowed for that phone. Removing its entry
stops new v2 grants, not grants already accepted by Microsoft. The original phone
can still use the legacy protocol when omitted from this optional policy.
An old phone with a new hub and a new phone with an old hub retain that flow.
The sidecar does not change the Windows tunnel host or copy its credentials.

## Pair by QR

### Install the trusted phone command

The normal hub build creates `phone-pair/agentic-remote-phone-pair`; release
publication includes it at that fixed release-relative path. There is no
separate user build, hash-review or provisioning step. Use the fully populated
GitHub block above after updating the hub. **Do not sudo a checkout script**,
source code or its dependencies.

The expected SHA256 is pinned in trusted GitHub documentation independently
of writable hub files. Never obtain the expected digest or install block from
the hub's own pages or adjacent `.sha256` file. Trusted distribution tools copy
at most 16 MiB plus one detection block into private staging, check the digest
there, then atomically move a root-owned executable into place on the same
filesystem. Only its named staging files are cleaned up. A mismatch installs
or executes no tool code. This assumes protected root installation directories
and trusted distribution binaries; startup still independently enforces all
root tool, dependency and ancestor protections.

The tool's first trusted root TTY run asks **Which Linux user runs the hub?**
The `sudo` user is only a visible suggestion, never proof of identity or
permission. The owner's selected account must exactly match trusted local
account records and `getent -s files`. It records only its UID in the separate
root-owned `/etc/agentic-remote/phone-pair-operator.json`; each invocation
derives its GID from trusted `/etc/passwd`. Ambiguous identities fail
explicitly. Original strict `phone.json` is untouched.

The machine needs `/usr/bin/node` (22.12 or newer),
GNU coreutils, `timeout`, `dd` and `getent -s files`, and trusted
root-owned installation parents. The installed shebang clears Node preload
environment, retaining only `SUDO_USER` as the untrusted prompt suggestion.
Before starting Node, the launcher checks who can change its executable,
each symlink and every parent folder. A copy in a home folder, such as one
from nvm, doesn't count. The tool then checks root UID, its Node executable, physical file
and every parent before loading its bundled dependencies; writable paths,
aliases, symlinks and hardlinks are refused for its own tool and configuration.
Distribution executable symlinks are allowed only when their links, targets
and both complete directory chains remain root-owned and protected from other
writers. Protected distribution programs may have multiple hardlinks, as stock
Ubuntu's coreutils do. This exception never applies to the installed phone
command, saved settings or phone permissions file. The same system checks
apply to Node, `env`, the shell and `getent`.

If Node is missing or older than 22.12, the launcher explains the requirement
before loading dependencies. Install or upgrade `nodejs` using the trusted
distribution/system package manager (for example, `sudo apt update` followed
by `sudo apt install nodejs`). If that repository only supplies an older
version, first configure an owner-approved system package source supplying
22.12 or newer at `/usr/bin/node`. Do not use `curl | sh`, `nvm`, checkout
dependencies or a worker-writable Node installation as root.

The root tool is installed separately from the hub's worker-owned releases.
Automatic hub updates cannot replace it. Updating it uses the current pinned
GitHub block after the hub update. Hub rollback does not uninstall this tool or erase
enrollment policy; older hubs ignore the new sidecar and lack QR routes.

### Pair a phone

On an already configured hub, its owner runs
one command using the separately installed, self-contained root-owned
pairing tool, in a trusted local terminal:

```sh
sudo /usr/local/bin/agentic-remote-phone-pair
```

Never run source code or its dependencies as root from a worker-writable
checkout. The original issuer
profile and sidecar must already match the service configuration. This command
does not provision the issuer credential, sign in to Microsoft, restart the
service or authorize a rollout. For non-default paths, pass `--config`,
`--devices` and `--run-directory`; the last must equal the service's
`AGENTIC_REMOTE_PHONE_PAIRING_DIRECTORY` (default
`/run/agentic-remote/phone-enrollment`). The hub identity is the non-root WSL
service account, not a Windows account.

The iPhone user chooses **Connect → Scan pairing code**, opens the system
browser and signs in with Microsoft if the private relay asks, then compares the displayed code with the
computer. The owner confirms pairing, gives the phone a name (default **iPhone**), and
separately answers whether this phone may renew without a browser (default no).
Sessions opens only after
that confirmation, sealed grant delivery and native roster acceptance.
Nobody copies a public key or edits a file for this enrollment.

The [private Microsoft relay](https://learn.microsoft.com/azure/developer/dev-tunnels/security)
also admits `X-Tunnel-Authorization: tunnel <token>`. The hub cannot tell which
relay admission was used, so QR pairing does not independently prove a
Microsoft browser identity. Pairing is protected by the one-time QR secret:
the root tool verifies its HMAC before showing the comparison, then the
computer's owner confirms the phone. Private tunnel ACLs, the hub-wide
Host/Origin policy and the one-time approval values remain required; none
of those headers approves a phone.

The invitation admits requests for five minutes. Read-only CLI checks run
while the computer's owner confirms. A confirmation inside those five minutes
allows at most another two minutes for completion; it does not admit a new
pairing request after expiry. The invitation secret stays with the owner
and phone, never in hub-readable pending storage. The root confirmation binds
the exact full proposal and current device epoch. The browser receives only
public proposal/proof data and an encrypted callback, never a usable grant.
An explicit decline or expiry publishes a root-owned terminal outcome so the
browser can stop polling; neither outcome approves a phone.

If the page closes after computer confirmation, the saved device pairing
remains. Tap Connect for a **fresh** sign-in, without rescanning; the unclear
attempt is not replayed. A code for the same address with a different issuer
is refused: forget the old pairing first, then scan again. Denied camera
access has an explicit Settings instruction; manual public-key pairing stays
under a secondary disclosure for older hubs.

For the original already-paired phone, root can allow renewal without a new QR:

```sh
sudo /usr/local/bin/agentic-remote-phone-pair allow-renewal
```

The terminal asks a separate permission question. To manage phones:

```sh
sudo agentic-remote-phone-pair list
sudo agentic-remote-phone-pair remove 2
sudo agentic-remote-phone-pair remove 'Work iPhone'
sudo agentic-remote-phone-pair remove FULL_DEVICE_ID
# Or: sudo agentic-remote-phone-pair remove original
```

`list` shows a 1-based number, name, UTC pairing date and silent renewal on/off.
An older record without a name displays **iPhone**, and without a recorded date
displays **date unavailable**. Duplicate names are refused for removal; choose
a number or full ID instead. A full ID is matched before a name.
Removal asks for confirmation and preserves other phones.

The original phone still has older two-step sign-in through `phone.json`.
To stop that too, remove `AGENTIC_REMOTE_PHONE_LOGIN_CONFIG` from the hub service
configuration and restart the hub; this disables sign-in for **every phone**.
The tool warns explicitly and never rewrites the original configuration.
Access a phone already has can last up to about a day. An older hub release
does not understand the new permissions file: newly QR-paired phones need the
updated hub, although access already granted may continue to work.

## When the hub loses its owner's sign-in

The hub asks Microsoft for a grant as the tunnel's owner, with the sign-in of
the WSL hub account's own Dev Tunnels CLI. Microsoft ends that sign-in after
[several days](https://learn.microsoft.com/azure/developer/dev-tunnels/cli-commands),
or earlier. Then no phone can sign in, however well it is paired, until the
owner runs this once on the hub computer, as the hub account:

```sh
/usr/local/bin/devtunnel user login -d    # add -g for GitHub
```

Nothing else needs repair. Pairing, drafts, queued messages and permissions
stay, and a phone whose grant is still valid goes on working with it.

| Who | What they see |
|---|---|
| A phone whose grant still works | **Hub sign-in needs attention** in the status row, with the command |
| A phone that signs in or has just paired, with this release's app | The same message in the app, and **Open web** right below it, until the next sign-in or until the phone connects again |
| A phone that signs in, with an earlier app | The same message on the sign-in page, which stays open until it is closed |
| The hub's log | `issuer-step` for `account` with `signed-out`, or `mismatch` for another account |

**Open web** opens Safari, which has its own Microsoft sign-in. It neither
needs the hub's nor signs the app in. Only a missing sign-in, or one for another
account, asks for the owner's: a check that timed out, could not run or gave an
answer the hub doesn't know asks for another try instead, and a changed tunnel
or program has its own message.

### Can it renew without a person?

Not for this tunnel, as far as Microsoft documents. Checked on 2026-12-31
against CLI 1.0.2214:

| Way | For this tunnel: owned by a person, no access entries |
|---|---|
| The owner's stored sign-in | The only way Microsoft documents. It ends after several days, or as soon as Entra wants the person |
| Service principal, managed identity, federated token | The CLI can sign in with them, but each is another identity. A private tunnel admits [the account that created it](https://learn.microsoft.com/azure/developer/dev-tunnels/security), so each would need an access entry, which this setup refuses, or a tunnel of its own, which changes the host. Microsoft documents neither for them |
| A `manage` tunnel token | Lasts 24 hours and can do everything to the tunnel. Microsoft says tokens [can only be refreshed by an actual user identity](https://learn.microsoft.com/azure/developer/dev-tunnels/security), not by such a token |
| A sign-in broker in WSL | [MSAL supports one](https://learn.microsoft.com/entra/msal/dotnet/acquiring-tokens/desktop-mobile/linux-dotnet-sdk-wsl) for apps that opt in, with an unlocked keyring. The Linux CLI lists no such option, and Microsoft doesn't document one for Dev Tunnels |

Entra asks for the person again when the sign-in is revoked or the password
changes, when a Conditional Access policy sets a
[sign-in frequency](https://learn.microsoft.com/entra/identity/conditional-access/concept-session-lifetime)
or requires fresh MFA or a compliant device, and after
[90 days](https://learn.microsoft.com/entra/identity-platform/refresh-tokens) without use. A policy can also
[block device codes](https://learn.microsoft.com/entra/identity/conditional-access/policy-block-authentication-flows);
then use `user login -b`, which needs a browser on that computer.

## What Connect does

The legacy flow starts a system browser session at `/api/phone-login/start`
on the exact private origin. Microsoft handles the browser sign-in. The
hub returns an encrypted challenge to the native app. A second system
session sends the phone's proof in an initial `X-Agentic-Phone-Proof`
header, and in `X-Agentic-Phone-Failure` that the app can read a sealed reason
when the hub can't finish. Without that header the reason is on the page. **Continue to Agentic Remote** submits a single-use confirmation
by POST. Neither GET issues a grant. The challenge expires after two
minutes and restarting the hub drops all pending attempts.

Both directions use authenticated HPKE (P-256, HKDF-SHA256, AES-256-GCM)
bound to the configured origin, random attempt and protocol step. The
fixed `agenticremote-login` callback carries only encrypted data. The
browser cannot use it as a bearer. After the native roster loads, the phone
stores that approved `connect` grant in a non-synchronizing, passcode-required
device-only Keychain item. It is bound to the profile, exact origin, device
public key and trusted issuer key. The app sends it only to that tunnel's
native API and event stream. **Open web**
does not perform this exchange. On an old hub, a missing header or an
expired attempt, close the browser and start a fresh Connect after correcting
the setup. Do not enable request/response header or body tracing.

The hub checks account, tunnel, port, ACLs and executable before and after
requesting a `connect` grant. It never signs in, changes ACLs or requests
additional scopes. Microsoft controls the grant’s lifetime. The grant response
must contain a well-formed token and no field the hub does not recognize. Its
optional scope must be `connect` only. Current Dev Tunnel CLIs, such as
1.0.2214, also report the tunnel (as `tunneldId`) and a port list. When present, these must
name the configured tunnel and contain no port other than the configured one.
The `lifeTime` and `expiration` fields are validated and never logged. When
available, their deadline bounds renewal; unknown expiry never enables it.

The phone reuses a grant until its finite token expiry, or stops on clock
rollback before receipt. **Remember this iPhone** defaults on per profile;
turning it off limits reuse to one hour after the original receipt, never
after the toggle or relaunch. Opaque, unreadable or implausible expiry
(more than seven days after receipt) keeps the one-hour fallback. Microsoft
still decides whether the grant is accepted; reading `exp` does not authenticate
it. Existing saved records recover only the token's deadline, not a new receipt time.
A tunnel refusal stops it for the rest of that run; a later launch before
expiry tries it once more. The app never deletes the saved grant by itself: Disconnect,
forgetting the pairing or the next approved Login replaces it.
Relaunch, foreground return, profile selection and network recovery reuse valid
saved authorization without opening a browser. With root-authorized renewal,
the foreground app can renew an accepted authorization older than one hour,
within its recorded valid lifetime. A bounded continuation can finish an
already-started exchange; it never replays an uncertain or spent request.
Failed attempts may start fresh only within a cap of three in a rolling hour.
It requires the same pairing, **Remember this iPhone**, an accepted native
roster and a still-valid grant. It neither wakes iOS nor opens a browser
automatically. A long suspension can therefore still require sign-in.
Tap **Sign in** in the expired
sign-in row in Sessions, Oracle or the paused conversation. Tap the rest of
the row for connection details and **More options** (Open web, device pairing
and the remember preference). Welcome and Settings show **Connect** before
the first sign-in, otherwise **Sign in to resume**.
The existing draft and uncertain-delivery checks remain.

On a root-opted-in current hub, Connect can use one system browser round and
a self-submitting page, without a Continue tap. Its short-lived device proof
uses the unchanged `/start?state=` entry; an old hub returns the legacy
challenge instead. A GET never issues a grant or advances the ledger.
Before a mint POST, the phone durably marks the attempt uncertain and the hub
durably spends its sequence. An unclear or spent exchange is never replayed,
even after restart. A conclusively received rotation is retained until the
saved login and native roster both accept it; persistence failures do not
cause a second mint.

The compact status row can warn that the **WSL hub account's** Dev Tunnels
login has lapsed while the phone's current grant still works. Its detail
sheet gives the owner `/usr/local/bin/devtunnel user login -d` (add `-g` for
GitHub). The service never performs interactive login. A changed pairing,
trusted executable or tunnel policy has a distinct owner-action message.
Network failure is not treated as revocation. These exchanges are not a
Microsoft native OAuth refresh API: the configured hub asks the official CLI
for a new owner-only `connect` grant under the same pre/post checks.

Each CLI call starts a .NET process, about 1.4 seconds on a WSL hub, so the
read-only pre-checks begin as soon as the phone's proof verifies and run
while the Continue page is open. **Continue** then waits for their result,
re-pins the profile and executable, requests the grant and repeats every
check in full before answering. The hub runs one CLI call at a time across
all attempts. A submitted approval goes first: pre-checks for a confirmation
that was dismissed but has not expired wait between their CLI calls until no
approval is running. The page allows only its own hash-pinned script: on submit it
disables the button and shows **Connecting…**, so a second tap cannot cancel
the first request. Without the script the form still submits once. Keep the
page open; a closed request never delivers a grant and the approval stays
spent, so start a fresh Connect. The one-round page explains the same
roughly fifteen-second checking delay rather than presenting an unexplained wait.

## Tracing a failed approval

The hub logs each approval as `event: "phone-login.approval"` lines with only
fixed names, durations in milliseconds and a fixed category. It never logs
URLs, bodies, state, approvals, proofs, nonces, tokens, CLI output, account
names, tunnel ids or paths.

| `stage` | Fields | Meaning |
|---|---|---|
| `received` | | A Continue POST arrived. |
| `refused` | `reason` | The hub does not hold the submitted approval: `unknown-approval` (already spent, expired or never issued). |
| `issuer-step` | `attempt`, `step`, `ms`, `outcome` | One issuer step finished. |
| `issuer-started` | `attempt` | The approval was spent and the grant began. |
| `connection-closed` | `attempt`, `ms`, `responded` | The request's connection ended before a complete response (browser, relay or network); `ms` counts from `received`. |
| `failed` | `attempt`, `phase`, `step`, `category` | The first failed step; `phase` is `issuer` or `callback` (step `seal`). |
| `response` | `attempt`, `status` | The status the hub sent. It does not confirm that the relay or the phone received it. |

`attempt` is a random 16-hex-digit id created with each login attempt. It
only groups that attempt's lines, so overlapping attempts can be told apart.
It is not derived from the state, approval, proof or grant and is never sent
to the browser or the phone. A `received` line never has it, and the
`connection-closed` and `response` lines have it only once the request was
matched to an attempt.

Pre-check steps start from the confirm page: `profile`, `cli`, `account`,
`tunnel`, `acl` and `port-acl`. Continue then runs `issue-profile` (which can
finish while the pre-checks are still running), `precheck-wait`, `issue-cli`,
`liveness`, `token`, `recheck-account`, `recheck-tunnel`, `recheck-acl`,
`recheck-port-acl`, `recheck-cli` and `final-liveness`. A pre-check for an
attempt that expired stops before its next CLI call with `deadline`. A
pre-check step's `ms` excludes its wait for the CLI, so an approval's
`precheck-wait` can be longer than its own pre-check steps.
`outcome` is `ok` or one category: `timeout`, `exit`, `output`, `mismatch`,
`signed-out`, `deadline`, `closed`, `io` or `internal`. `signed-out` means the
CLI reports no sign-in, or one it can't renew. `timeout` means the hub killed a CLI
call at its time limit. `output` covers CLI output the hub rejects, including
output over its size limit. `exit` means the CLI exited with an error or was
ended by a signal the hub did not send.

A `connection-closed` line with `responded: false` followed by `failed` with
`category: "closed"` (step `liveness` or `final-liveness`) means the request's
connection ended before the hub answered. It does not say who closed it: the
browser, the tunnel relay and the network all look the same.

A `response` `403` has one of two causes:

- **Unknown approval.** `received`, `refused` with
  `reason: "unknown-approval"`, then `response` `403`. The hub does not hold
  the submitted approval: it was already spent, it expired, or this hub never
  issued it. The line alone does not show which, nor that a second tap sent
  it. A `refused` line carries no `attempt`, so it cannot be tied to an
  earlier `issuer-started` when attempts interleave; only timing and the phone
  user's account of the attempt suggest a resubmission.
- **Origin policy.** `received` directly followed by `response` `403`, with no
  `refused` line: the hub's origin or Host policy refused the request before
  the phone-login route read it. Check the tunnel origin in the hub's allowed
  origins.

## Revoke / roll back

Remove the operator profile to stop new grants, remove the drop-in, then
reload and restart the hub. Disconnect on the phone to remove the saved grant;
forget its pairing to also remove its keys. Existing grants
are not revoked by removing the profile; for immediate containment stop the
tunnel and follow Microsoft's revocation guidance. A release rollback does
not remove operator files. To re-enroll, repeat setup with fresh keys.
