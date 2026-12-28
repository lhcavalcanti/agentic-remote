# Native Apple clients

These are source builds, not installers. The Swift package shares `AgenticKit`
between the macOS `AgenticRemote` app and the `PhoneUI` library used by the
`AgenticPhone` Xcode project. Neither app runs a hub or a provider. The
[browser and installed PWA](../README.md#use-on-a-phone-or-desktop) remain
the supported distribution. The web build and hub release do not require
Xcode, Swift or these assets.

Use an Apple silicon Mac with macOS 26 or later, full Xcode with the macOS
and iOS Simulator SDKs (tested with Xcode 27.3), and Python 3. Run the
commands below from this directory. If the command line tools are selected,
set `DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer` in your
shell. Do not commit local settings, signing identities or profiles.

Use Xcode 27.3 for `PhoneUI`. Xcode 26.3 (Swift 6.2.4) hits a
`SmallVector` overflow during IR generation, and Xcode 26.6 (Swift 6.3.3)
aborts at the same stage. Apple check uses the `xcode-27` runner for this reason.

## Connect a hub

Use a separate profile for each trusted **HTTPS origin** (for example,
`https://hub.example`, without `/api`, a login URL or a query). Choose
**Native** and **Connect Native** on Mac or **Save and connect** on iPhone.
Direct hubs need no sign-in. For Cloudflare Access, choose an installed
browser on Mac or use the system authentication sheet on iPhone. Approve
only the sign-in you started and allow the return to Agentic Remote. The
app must load computers and Sessions through the native API before it is
connected. **Open web** does not grant native access. Mac browser account
sessions may be shared by the browser; check the account when signing in.

For the hub operator: in the existing self-hosted Access application's
[Managed OAuth settings](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/),
enable Managed OAuth and public dynamic client registration. Add this
**exact** allowed redirect URI on one line (one slash after the colon):

`io.github.lhcavalcanti.agenticremote:/oauth/callback`

Keep unrestricted localhost and loopback clients off. Do not add a bypass
policy, client secret or service token. Protect the whole hub, including
`/api/events`, with the same Access application. A native request should
return a 401 Bearer `resource_metadata` challenge, not an HTML login page.
If Access advertises a path-specific resource, that document must identify
the exact protected API URL and list a method with `"name":"oauth"` in
`authentication_methods`. The hub's `/.well-known/oauth-protected-resource`
must identify the hub origin and the same team issuer; it needs no method list.
The issuer must advertise public clients, authorization code and S256. The
client checks that registration confirms the exact redirect and `none`
authentication, and requires a positive numeric `expires_in` rather than
guessing the lifetime of an opaque token.
Discovery alone cannot confirm the redirect allowlist or user entitlement.

### Reopening native Sessions

Connect once after upgrading from a build that kept sign-in only in memory.
After a successful native roster load, reopening the app or selecting that
profile reconnects to its exact HTTPS origin without opening a browser.
Computers and Sessions are fetched again, not cached. A previous selection
is restored passively only when the hub confirms the same computer pairing
and open session. If that computer answers later, the app can still restore
the selection unless you already navigated elsewhere. No notification is
acknowledged or pending write retried.
Unlock the device or restore the network to let a pending reconnect continue.
If a previously direct HTTPS hub redirects a required startup request to
Cloudflare Access, reconnect pauses. Choose Connect for native access or open
the website separately. The app never follows the redirect or opens a browser
on relaunch. An unavailable last-opened selection does not block Sessions.
If you switch to Settings or Oracle on iPhone during reconnect, the first
roster and later computer responses leave that tab in place. Picking a
saved profile in Settings keeps Settings visible without discarding the
profile's selection for the next launch. **Connect** opens Sessions.
A refusal on
Sessions for a direct or Dev Tunnel login triggers one read of the computer
roster to check the login, not a replay of the refused request.
**Disconnect** stops automatic reconnect for that profile. On iPhone it
remains available in Settings if a refused write pauses the workspace but
leaves the saved login intact. Check delivery before repeating the write.
Removing the profile or changing its address, mode or provider also
clears that sign-in. Private HTTP
still needs fresh approval. Trying the sample or a temporary Hub Web view
does not disconnect the saved native login. WebKit and Safari stay separate.

For Managed OAuth, only the issuer, public client ID and refresh token are
saved. The app checks the hub challenge and issuer metadata again on startup,
and replaces rotated refresh tokens before using the new access token.
If the rotated token can't be saved, reconnect waits and retries storage;
unlock the device. Quitting before it is saved requires Connect again.
If a new sign-in cannot be saved securely, the app shows a warning and
retries storage. A verified replacement takes over only when it atomically
replaces the prior device record. A session-only login without a refresh
token does not delete an eligible renewable login. The previous login can
be recovered only for the same profile, origin and method. For Managed
OAuth the issuer must still match. A new
public client ID identifies a registration, not a person: the app renews
only the previously saved client and its own refresh token. Rejecting an
unsaved replacement does not revoke a different saved registration. If an
issuer change cannot be recorded, a mismatched login stays unavailable
until the app can verify and save the correct issuer. If secure storage is
locked during that check, the app keeps the saved login without scheduling
its deletion. A failed attempt at a different issuer blocks automatic use,
even across restarts, but does not revoke the original registration.
The Mac profile menu and **Settings** on both platforms still offer
**Disconnect** for that profile.
It removes the saved login without forgetting the address or pairing.
Verify the account and choose **Connect** to resume. If you intend to
switch accounts, disconnect first. Older failed-save markers must match the
saved registration exactly; otherwise, connect again. Dev Tunnels still
require the same cached account or device pairing. Upgrading reuses the
existing secure slot. A private, nonsecret per-profile index records
disconnects before cleanup. If a disconnect cannot be recorded over a
damaged index, the app retries that logout when storage recovers. The
retry uses only the original removal targets.
If an older credential is locked, the app
retries removal after unlock, including after a restart. It checks the
credential's profile before deleting it; a saved slot ID alone is not proof
of ownership. The older app's preference must still name
that same slot; it can veto recovery but cannot authorize it by itself.

**Before downgrading to a build that keeps sign-in only in memory, choose
Disconnect in this build.** An in-memory-only build cannot record a logout
or account switch for the newer app. Otherwise, upgrading again can reopen
the previously saved account.

Older builds that support saved sign-ins cannot read a migrated credential.
Before replacing a legacy sign-in, the app protects the existing record in
the new format. If it can't do that, unlock the device and choose Connect
again. The previous sign-in stays intact and no replacement has started.
Disconnecting or replacing the saved login there prevents this build from
silently reopening the old account. When a previous Disconnect still has
cleanup to finish, it targets the original credential, not a newer sign-in
saved by the older app. If the records disagree, verify the account and choose
**Connect** again. The older app's login stays suspended in its existing
secure slot until a verified replacement can be written there atomically.
If a previous logout is still waiting for its index write, the app keeps the
verified replacement in memory and retries storage without another sign-in.
Quitting before that retry discards the pending replacement.
If the app quits between that write and saving the index, the replacement
stays suspended too. Choose **Connect** again, or **Disconnect** to remove it.
An experimental index without an ownership marker also
requires a fresh Connect. If a migrated record stays unreadable after
unlocking the device, choose **Disconnect**, then **Connect**.

A denied route or temporary firewall block does not, by itself, revoke a
saved login. Only the roster refusing that exact login removes it. If the
roster answered but a later startup read failed, the next roster challenge
renews the login instead of removing it. If the previously protected hub now returns its roster without
sign-in, the app stops instead of automatically switching to direct access.
Verify the access policy with the operator before choosing Connect again.
Before renewing an active login, the app checks the verified issuer's public
metadata without sending credentials. If that check fails, the app keeps the
login and tries again when polling resumes. Only then does it mark the saved
token as in use and submit the refresh. A failure to establish a connection
can be retried.
A gateway error, interrupted exchange or incomplete reply may hide a
successful rotation. The app will not replay a possibly spent token.
Connect again in that case, after revocation, or
when no renewable login remains. The iPhone uses non-synchronizing,
device-only Keychain storage. On Mac the sandbox stores a Secure Enclave
sealed record excluded from backup, like encrypted drafts. Ad hoc Mac builds
have no data-protection Keychain entitlement; classic Keychain access can
prompt after a signing change. There is no plaintext fallback.

Connect retries one initial roster timeout; background polls never start sign-in. The client uses the
hub origin as the OAuth resource and refreshes expiring grants for API and
live updates. If only the event connection is refused and the issuer check
fails, the app keeps polling with the current HTTP grant until renewal is
required. The existing live-update retry checks the issuer again after
2 seconds, doubling the delay up to 30 seconds. It never retries the refused
bearer. If the renewed grant is also refused, live updates wait for a new
grant while HTTP polling continues. An HTTP refusal or a
possibly submitted refresh never falls back to the rejected grant.
It never repeats a write or notification acknowledgment to regain access.
After cancellation, refusal or an expired grant, check the account and
choose Connect again. Check
outstanding deliveries before resending. If native setup is unavailable,
use **Open web** separately. Keep a single installed Mac copy registered
for the callback; the debug preview does not claim it.

## Mac

```sh
swift build --product AgenticRemote
swift build --product TunnelLogin
make test
bash scripts/document-check.sh
make app
```

The Swift builds compile the desktop client and login helper without the
optional speech SDK. `make test` exercises the model, send, queue, Ask,
draft, login and WebKit paths using synthetic inputs and loopback servers.
The document check uses an offscreen WebKit view. `make app` builds
`dist/Agentic Remote.app` with its XPC service, sandbox entitlements,
icon, offline renderer, static speech SDK and notices, then verifies the
local ad hoc signature. It does not install or launch the app.

The desktop client includes session and computer management, side questions,
the shared Knowledge and Oracle inspector, and local dictation. In **Settings**
(Command-comma), enter a trusted hub address in a profile. Profile settings
stay on this Mac. Settings marked **Synced** or **This hub** can affect other
clients.
Protected Dev Tunnels login uses the separately installed Microsoft
`devtunnel` CLI in the Apple silicon Homebrew location. Keep the bundle
identifiers in the app, helper, build script and peer checks in sync;
changing them also changes the app's sandbox identity.
**Connect** first tries the saved CLI sign-in. When signed out, or after
choosing **Sign In Again** on an access refusal, choose a browser for that
attempt. Microsoft offers **Use default browser** for standard CLI sign-in
without a device code, even when the default HTTPS handler isn't listed
below. The CLI controls which browser opens at sign-in. To target a specific
installed browser for GitHub or Microsoft, choose its name and enter the
one-time code shown in the app on the provider's verification page. Some
organizations restrict device codes. No browser or provider is substituted
on failure. The CLI account is shared across profiles; the app doesn't
sign you out on a refusal or change your Mac's default browser.
Automatic reconnect uses only the helper's cached mode. It verifies the
same provider and account before and after requesting a fresh connect
grant. The app saves an account fingerprint, never the CLI token. If the CLI
cannot identify the account, use Connect explicitly.

**Open Web App** does not sign in to native Sessions. Other HTTPS gateways
may redirect to GitHub or Microsoft in the app's private WebKit session;
they require that session to verify the hub and enable **Use Native**.

With multiple profiles, select a name above Sessions or press **Option-Command-1**
through **Option-Command-9** in saved profile order. Connect each profile once.
Switching changes the view, not the connection: connected profiles keep
refreshing, with separate selections, drafts and side questions. Background
refreshes don't mark sessions read. Switching stops dictation and playback
and cancels unfinished sign-ins, including private WebKit login pages.
Established native and Hub Web sessions stay connected. Choose **Connect**
again to start a new sign-in attempt.
Disconnect, remove or change the hub or sign-in method to end that profile's
connection. Previously authorized native profiles can resume independently
when the app reopens. A saved address alone never starts a connection.
Switching never starts an interactive sign-in. Private HTTP connections
pause on sleep or a network change.

**Command-1** through **Command-9** open sessions
in the current sidebar order, respecting filters and collapsed groups.

Drag across text, replies, lists, tables, code or expanded tool output, then
press **Command-C** or right-click **Copy**. Double-click selects a word.
Shift-click extends the selection, also across messages and rows that
have scrolled away. Hold the pointer near the edge of a long diff or tool
result to scroll it while selecting.

A selection is a snapshot of the rows between its two ends:

1. Selecting freezes the shown text of every row from one end to the other.
2. Any change to what a frozen row shows (its text, a tool's expansion or
   output, a fold's grouping) clears the selection, and so does a frozen row
   being removed, inserted or reordered. A new revision with the same text
   keeps it. Rows outside the selection never affect it.
3. Copy copies the snapshot, even when its rows have scrolled away.
4. A row highlights only while its text matches the snapshot.
5. A reply's preview isn't selectable while its Markdown loads.

So a selection inside a reply that is still streaming (or a running fold,
or a table being rewritten) disappears at the next update, within about
750 ms; select again once it settles. Selections in rows above it survive.
A collapsed prompt shows, selects and copies its first 12 lines (at most
1,200 characters, ending in "…"), and a tool label its first line or two
(each cut at 100 characters with "…"), wrapping instead of being cut at the
window edge, with the full text in its tooltip;
**Copy message** keeps the original Markdown and all lines.
**Copy conversation** uses the active session's loaded turns in order,
not the viewport. With partial history, use **Copy loaded messages only**
or **Load earlier messages** first. **Command-A** in the transcript selects
the loaded messages (matching messages during search) as one snapshot, and
its Copy exports their Markdown. Right-click the
session header or status line to copy the full title, path or session ID.

Use the matching hub for pairing-checked session actions and revision-checked
**Run Now**. On older hubs these actions fail rather than retrying without
the confirmation. **Mute** and **Unmute** require a hub that enforces the
selected pairing at write time. Deleting a closed session requires the owner to verify
it is still the same closure. **Send Now** checks the original queued text
before dispatching your edit. The current Copilot SDK cannot guarantee
**Steer** targets only the selected turn. Use **Queue** instead.
Check delivery before discarding an unconfirmed Send Now attempt or
resubmitting a failed prompt. Recovery does not replace the composer draft.
Finish or clear unsent side questions before closing their session. While
the same hub is temporarily offline, unfinished settings remain in the
editor; reconnect before applying them.
Remote transcript reads require passive support (node 1.15.1 or later).
Use `/statusline on` or `/statusline off` (`/footer` is an alias) to change
the shared status line without replacing individual item preferences.
With no session selected, open **Knowledge** to browse saved roots.

For an optional offscreen UI check of Settings, Ask and the inspector, use
the debug bundle and the nonactivating panel fixtures:

```sh
bash scripts/bundle.sh debug
SYNTHETIC_UI_BACKGROUND=1 /usr/bin/python3 -B Tests/connected_fixture.py \
  panels-dark panels-light spacing-dark spacing-light navigation-dark navigation-light \
  selection-dark selection-light
```

Selection checks use a private pasteboard and in-process mouse and keyboard
events against a never-ordered panel. The spacing checks measure the
transcript at three densities and two widths.
Standard density places adjacent activity summaries 48 points apart and
nested rows 32 points apart without shrinking the click targets.

## iPhone

```sh
make phone-check
make phone-build
```

`phone-check` runs the phone model and HTTP policy checks on macOS with
synthetic loopback fixtures. `phone-build` compiles the iOS 26+ app for a
generic simulator without provisioning, starting a simulator or installing
the app. For Xcode, run `make phone-assets` first, then open
`iPhone/AgenticRemote.xcodeproj` and select `AgenticPhone`. The project uses
the parent Swift package directly; keep both together.

For marked-text input, use the shared **AgenticPhoneComposition** scheme.
Its simulator-only host and UI tests use `Tests/PhoneComposition` instead
of the shipping app entry point. The Debug tests use the offline sample
and synthetic dictation. After `make phone-assets`, compile without
starting a simulator:

```sh
xcodebuild -project iPhone/AgenticRemote.xcodeproj -scheme AgenticPhoneComposition \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath .build/composition-derived \
  CODE_SIGNING_ALLOWED=NO build-for-testing
```

To run the tests in Xcode, select this scheme and an iPhone simulator
with the software keyboard enabled, then choose **Product → Test**.

Use a trusted HTTPS hub. Choose **Save and connect** for direct native API
access. On ordinary HTTPS hubs, closing Safari checks the original endpoint
once for native access without transferring cookies.

For a private Microsoft Dev Tunnel, **Save tunnel**, then use **Device pairing**
with the [Linux or WSL hub operator](../docs/phone-login.md). This one-time
step exchanges only public keys. It requires a passcode-protected iPhone and
an explicitly enabled hub. **Login** uses the system browser for Microsoft
sign-in, then asks you to confirm the paired phone. The app checks the
encrypted response and opens **Sessions** after the native roster loads.
The approved grant can be reused on this paired phone for at most one hour,
subject to provider expiry or refusal. **Login** and operator approval are
still required for a new grant. **Disconnect** removes the saved grant but
keeps pairing. **Open web** stays in Safari and never signs
the native client in. A missing, older or disabled issuer cannot authorize a
phone. Close the browser and check pairing rather than entering a token.
Entering a direct HTTPS hub from a tunnel profile creates a separate
profile and preserves its pairing. Replacing a saved tunnel with a different
tunnel removes that profile's local pairing for the old
address. To use it again, pair again. Remove the old public key on the
issuer as well. Switching profiles does not remove either pairing.
Check outstanding deliveries after renewing access; the app does not replay writes.
Only Debug simulator tests can opt into the synthetic phone workspace.

With the root pnpm dependencies installed, `make phone-login-check` drives
the Swift client and Fastify routes with temporary keys, a fake CLI and a
synthetic roster. It substitutes the browser and network, not the grant
protocol. It does not exercise Microsoft sign-in or Secure Enclave hardware.
`swift run LoginChecks` exercises direct and Managed OAuth on both native
models and the Mac Dev Tunnel path. These checks use synthetic provider
responses and inspect the actual event upgrade requests; they do not open
external browsers, contact a real issuer or test a live Access WebSocket.

`bash Tests/relaunch.sh` uses an isolated, nonactivating ad hoc Mac sandbox
and changes the signature between synthetic login and relaunch. After
`make phone-build`, `bash Tests/simulator-relaunch.sh <iOS-runtime-identifier>`
creates and deletes a dedicated simulator for a separate signed test host.
It checks device-only Keychain persistence across process termination, not
physical-device pairing or the production callback.
To test an upgrade, pass the prior build's `LoginChecks` executable as the
Mac script's first argument or the prior checkout's built `apple` directory
as the simulator script's second argument. Use only trusted synthetic test
builds. The earlier build saves a login. The new build tests a locked vault
during replacement, a successful replacement with stale preferences, a
session-only grant and termination while a renewal is outstanding. Fresh
processes check both successful reopen and refusal to reuse the spent token.
For a downgrade and re-upgrade check, pass the built legacy `apple`
directory as a second Mac argument (after its `LoginChecks` executable),
or append `rollback` as the third simulator argument. These tests link
the offline driver to the unchanged prior libraries in a disposable identity.
Use `settings` instead of `rollback` to check just the iPhone profile picker,
immediate and late results, explicit Connect and startup selection against
the built `apple` directory supplied as the second argument.

The bottom bar keeps **Settings**, **Sessions**, **Oracle** and **+** within
reach in a conversation or Knowledge. It hides while typing. **Sessions**
returns to the list without sending the draft. **+** opens the creation
sheet; **Start session** creates a session without sending a message.

The native phone client supports passive session reading,
interactive session creation, messages, ordinary questions, Oracle Ask,
file and Knowledge previews and on-device dictation. It does not grant
permissions or approve plans. Passive reads require current computers and
remote nodes at 1.15.1 or later. Phone messages never steer an active turn
or replace a terminal draft.
Markdown previews load supported relative images only from the current
workspace or Knowledge folder. If a refresh fails, retry it before
inserting a path or asking about the file.

## Build inputs

`scripts/document-bundle.sh` fetches the pinned Mermaid 12.4.1 npm archive
and verifies both the archive and extracted files. Both clients render
from the bundle, not a CDN. The phone setup verifies the renderer against
`Sources/PhoneUI/Renderer/SHA256SUMS` alongside its license and notices,
and draws the icon from `scripts/icon.swift`. Run the setup again after
cleaning generated files.

The packaged Mac build downloads the pinned sherpa-onnx SDK and its license
files through `scripts/asr-bundle.sh`; see `THIRD-PARTY-NOTICES.txt`.
Speech models are not included or downloaded by these builds. The first
asset setup needs network access. Download caches and build products are
local and must not be committed.
