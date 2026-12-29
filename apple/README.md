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

Grants stay in memory for that connection. Connect retries one initial
roster timeout; background polls never start sign-in. The client uses the
hub origin as the OAuth resource and refreshes expiring grants for API and
live updates. If the event connection alone is refused after renewal,
the app keeps polling the API and retries live updates on a new grant.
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
connection. A switch never signs in or reconnects a profile. Sign-ins stay
in memory only; expired access requires sign-in again, and private HTTP
connections pause on sleep or a network change.

**Command-1** through **Command-9** open sessions
in the current sidebar order, respecting filters and collapsed groups.

Drag across text, replies, lists, tables, code or expanded tool output, then
press **Command-C** or right-click **Copy**; with nothing selected, Copy is
unavailable. Double-click selects a word (on a tool label it only folds it).
Shift-click extends the selection, also across messages and rows that
have scrolled away. Hold the pointer near the edge of a long diff or tool
result to scroll it while selecting.

A selection is a snapshot of the rows between its two ends:

1. Selecting freezes the shown text of every row from one end to the other.
2. Any change to what a frozen row shows (its text, a reply's Markdown or
   preview, a tool's status badge, duration, expansion, output or loaded
   details, a fold's grouping, spinner or failure colour, a prompt's delivery
   state or attachments) clears the selection, and so does a frozen row
   being removed, inserted or reordered. A new revision with the same text
   keeps it, and so does a reply that starts showing its preview of the text
   the selection already holds (a reply first shown after Select All or a
   long drag); it highlights again once parsed. Rows outside the selection
   never affect it.
3. Copy copies the snapshot, even when its rows have scrolled away. A copy
   still being prepared finishes whatever happens to the selection, also
   when Sent history replaces the transcript or a panel (Settings, Tasks,
   New session, Previous) covers the chat. The app prepares one copy at a
   time: only another copy (from any transcript, or anything else written to
   the clipboard) or leaving the session, even to reopen it, ends it.
4. A row highlights only while its text matches the snapshot.
5. A reply's preview isn't selectable while its Markdown loads, and a
   selection across that reply skips it, in Copy too (Select All leaves it
   out of its Markdown).

So a selection inside a reply that is still streaming (or a running fold,
or a table being rewritten) disappears at the next update, within about
750 ms; select again once it settles. Selections in rows above it survive.
A collapsed prompt shows, selects and copies its first 12 lines (at most
1,200 characters including the "…" that ends it), and a tool label its first
line or two (each at most 100 characters including its "…"), wrapping instead of being cut at the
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
encrypted response, keeps the connect grant in memory and opens **Sessions**
after the native roster loads. **Open web** stays in Safari and never signs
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
