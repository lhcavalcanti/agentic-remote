# Native phone login on Linux / WSL

This is optional and **off by default**. Enable it only on a trusted hub.
The operator approves one phone’s public key, not its IP address or access
to a network. No browser, node or other tunnel is enrolled.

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
  in `AGENTIC_REMOTE_ALLOWED_ORIGINS` along with `http://localhost` for
  the tunnel's default rewritten Host. Keep any other required origins.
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
AGENTIC_REMOTE_ALLOWED_ORIGINS='https://ID-PORT_NUMBER.CLUSTER.devtunnels.ms,http://localhost' \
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
Its identity must exactly match that original profile:

```json
{
  "version": 2,
  "origin": "https://ID-PORT.CLUSTER.devtunnels.ms",
  "username": "<expected username>",
  "provider": "<expected provider>",
  "issuerPublicKey": "<setup public point>",
  "devices": [
    {"key": "<approved phone public point>", "epoch": "<fresh 32-byte unpadded base64url value>", "renewal": false}
  ]
}
```

Only root may add a device, replace its epoch or set `renewal` to `true`.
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

### One-time owner tool setup

Build the standalone tool **unprivileged**, from the reviewed source:

```sh
TSX_DISABLE_CACHE=1 node --import tsx scripts/build-phone-pair.ts .phone-pair-artifacts
```

Have its source, dependencies and deterministic artifact SHA256 reviewed
independently. The worker's adjacent `.sha256` file is not approval by itself.
In a trusted WSL **root owner terminal**, review and paste the complete inline
[owner setup](../config/phone-pair-owner-setup.sh.example), replacing its
expected hash and absolute artifact path. **Do not sudo that file**, source
code or checkout dependencies. The setup uses trusted OS binaries to copy
into root-private staging, validates the independent hash on that copy, then
installs atomically. A mismatch installs or executes no tool code.

Setup asks once for the WSL hub's local service account from the owner's
trusted service configuration. It records only its UID in the separate
root-owned `/etc/agentic-remote/phone-pair-operator.json`; each invocation
derives its GID from trusted `/etc/passwd`. Ambiguous identities fail
explicitly. Original strict `phone.json` is untouched.

The machine needs a root-owned regular `/usr/bin/node` (22.12 or newer),
GNU `env -S`, coreutils, `timeout`, `dd` and `getent -s files`, and trusted
root-owned installation parents. The installed shebang clears Node preload
environment. The tool checks root UID, its Node executable, physical file
and every parent before loading its bundled dependencies; writable paths,
aliases, symlinks and hardlinks are refused.

The root tool is installed separately from the hub's worker-owned releases.
Automatic hub updates cannot replace it. Updating it repeats the independent
review and owner setup. Hub rollback does not uninstall this tool or erase
enrollment policy; older hubs ignore the new sidecar and lack QR routes.
This assignment did not perform any owner setup, installation or restart.

### Pair a phone

On a hub already configured for the newer protocol, the root operator runs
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

The iPhone user chooses **Connect → Scan pairing code**, signs in with
Microsoft in the system browser, then compares the displayed code with the
computer. The operator confirms pairing and separately answers whether this
phone may renew without a browser (default no). Sessions opens only after
that confirmation, sealed grant delivery and native roster acceptance.
Nobody copies a public key or edits a file for this enrollment.

The invitation admits requests for five minutes. Read-only CLI checks run
while the computer's owner confirms. A confirmation inside those five minutes
allows at most another two minutes for completion; it does not admit a new
pairing request after expiry. The invitation secret stays with the operator
and phone, never in hub-readable pending storage. The root confirmation binds
the exact full proposal and current device epoch. The browser receives only
public proposal/proof data and an encrypted callback, never a usable grant.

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

The root terminal asks for confirmation. Removing a sidecar device stops its
v2 grants and renewal. The original legacy device is still authorized by
`phone.json`; disable that original issuer configuration too to revoke its
legacy browser flow. Neither action invalidates a bearer already accepted by
Microsoft. An old release ignores the sidecar: newly QR-enrolled devices need
the newer hub, although already-issued grants may continue to work.

## What Connect does

The legacy flow starts a system browser session at `/api/phone-login/start`
on the exact private origin. Microsoft handles the browser sign-in. The
hub returns an encrypted challenge to the native app. A second system
session sends the phone's proof in an initial `X-Agentic-Phone-Proof`
header. **Continue to Agentic Remote** submits a single-use confirmation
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
the foreground app checks at most every five minutes and requests the next
grant only within fifteen minutes of the current grant's real expiry.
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
`deadline`, `closed`, `io` or `internal`. `timeout` means the hub killed a CLI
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
