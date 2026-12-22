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
through **Option-Command-9** in saved profile order. Switching profiles does
not automatically connect. **Command-1** through **Command-9** open sessions
in the current sidebar order, respecting filters and collapsed groups.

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
  panels-dark panels-light spacing-dark spacing-light navigation-dark navigation-light
```

The spacing checks measure the transcript at three densities and two widths.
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

**Sessions → Organize** edits the same hub-owned categories and custom order
as web v2, separately for each connected profile's hub. Category headers
expand or collapse with the hub's shared collapsed-display preference.
Search and filters temporarily expand matching categories. Categorized
sessions appear once, above the remaining computer groups.
While offline, tap a collapsed category to reveal its cached sessions
temporarily, including counts-only categories. This does not save or replay
a category change; reconnecting restores the hub's organization. Existing
search, filter and hidden-session rules still apply. If the conversation
cannot be loaded, its saved draft or unconfirmed send remains readable
without enabling editing or sending.
Press and hold a session row or category header, then drag it on either
**Sessions** or **Organize**. A lifted card and insertion marker show the
destination; hold near an edge to scroll a long list. The trailing menu
buttons retain their normal tap-and-hold behavior. Drop sessions into
empty or collapsed categories, among their rows, or back onto their own
computer. Returning to a computer keeps the session's saved slot there;
it never moves between computers. Hovering, cancelling and dropping in the
same place do not save anything.
**Organize** includes hidden sessions and retains **Move to category**,
category creation, renaming and deletion. Reordering uses dragging rather
than visible up/down buttons; equivalent **Move up** and **Move down**
VoiceOver actions remain available. Deleting a category leaves its sessions
on their computers. Session dragging is disabled for non-custom sorts, and
all dragging is disabled during search or filtering on Sessions. Category
placement through Organize remains available with a non-custom sort. No
filtered list is submitted as a replacement order.

Safe reordering under computers requires the hub to advertise
`supportsGuardedReorder: true` on `GET /api/session-order` and support
`PATCH /api/session-order/:computerId` with the expected order checked inside
the serialized commit. Hubs without this capability still show server order
and support the category edits they offer, but the phone never falls back
to an unchecked lane write.
Category writes use the existing revision-checked routes and work even when
the session's owning computer is offline. Generic phone preference writes
and all reader writes remain blocked.
If another device changes the organization, review the latest list before
editing. Failed or unconfirmed saves are shown explicitly and are never
replayed; review the refreshed state before choosing another change.

For the real Swift phone → hub → web API roundtrip, including concurrent edits,
lost replies, separate profiles and relaunch, run after `make phone-check`:

```sh
cd ..
APPLE_PHONE_CHECKS=1 pnpm vitest run e2e/phone-organization.test.ts
```

`PhoneUITests/testSharedSessionOrganization` exercises the native list, search,
collapse, dragging and offline draft recovery. `testDragSessionOrganization`
checks real long-press drags on both surfaces, exact saved category/lane order,
collapsed targets, concurrent refusal, relaunch and long-list edge scrolling.
Both use synthetic loopback fixtures and keep simulator screenshots/recordings;
neither contacts a live hub.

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
