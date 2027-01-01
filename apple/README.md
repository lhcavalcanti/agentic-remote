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
After a successful native roster load, reopening the app reconnects to
the selected profile's exact HTTPS origin without opening a browser.
Computers and Sessions are fetched again on launch. A previous selection
is restored passively only when the hub confirms the same computer pairing
and open session. If that computer answers later, the app can still restore
the selection unless you already navigated elsewhere. No notification is
acknowledged or pending write retried. An unavailable last-opened selection
does not block Sessions.
If you switch to Settings or Oracle on iPhone during reconnect, the first
roster and later computer responses leave that tab in place. Picking a
saved profile in Settings keeps Settings visible without discarding the
profile's selection for the next launch. **Connect** opens Sessions.
Private HTTP still needs fresh approval. Trying the sample or a temporary
Hub Web view does not disconnect the saved native login. WebKit and Safari
stay separate.

Saved logins follow five rules, each with its reason:

1. **One saved record per profile:** its origin and sign-in method plus, for
   Managed OAuth, the issuer, public client ID and refresh token; for a Dev
   Tunnel, the CLI account fingerprint or the paired phone's grant. The
   record is bound to the profile's origin; changing the address, mode or
   provider removes it first. No released version saved logins, so there is
   no older format to migrate. *Reason:* one record has one owner, so no
   order of events can leave two that disagree.
2. **The app never deletes a saved login by itself.** Only **Disconnect**,
   removing the profile, changing its address, mode, provider or phone
   pairing (once the pairing itself is saved or removed, and only if its
   keys changed), or a completed new sign-in for that profile removes or replaces
   it; no server answer, failed read or lost reply does. *Reason:* every
   automatic deletion was a way to lose a good login in some order of
   events.
3. **Rotate, save, then go on.** The app checks that the hub and the issuer
   still name the saved origin and issuer, exchanges the refresh token and
   saves the rotated one. Every renewal asks the hub first, after a roster
   challenge or by expiry alike, and never exchanges before that answer. The new bearer is used at once; no further
   exchange happens until the token is saved. If the save fails, the
   connection stays, one warning asks you to unlock the device ("Couldn’t
   save this sign-in…"), and the app writes the same token again every 15
   seconds, and before any later renewal (so a Mac in the background saves it
   too), until it succeeds. Every renewal spends the newest token of that
   login, so two restores of one profile never spend the same one.
   *Reason:* an issuer that rotates tokens spends the old one, so only a
   saved token can be exchanged next. *Limit:* quitting the Mac app (⌘Q)
   within the second of an exchange can lose the rotated token and cost one
   sign-in.
4. **A refusal stops the profile for this run; anything else is retried.**
   A refusal is what a server says in so many words (`invalid_grant`,
   `invalid_client`, `unauthorized_client`; app or scoped metadata naming
   another issuer or resource, the scoped one judged as soon as it's read,
   and checked the same way before every renewal;
   another token endpoint; a grant list without `refresh_token`, even an
   empty one; a roster 401, or a roster challenge for a bearer the roster
   never accepted; a protected hub answering without sign-in; a direct
   hub's roster now redirecting to Access, on any snapshot) or a local
   check (origin, a CLI answer naming another account, tunnel or port, phone
   grant). The profile then says "Sign in
   again" until the app quits; the refusal is kept in memory only. Network
   failures, gateway errors, a 403, metadata naming no issuer or resource,
   unreadable CLI output, and a lost or garbled exchange reply are retried. Only the roster speaks for or against a login: it accepts
   a bearer only with a valid JSON roster (unique, valid computer IDs), so
   an HTML page or a malformed roster accepts nothing; its answer for a bearer that a newer renewal replaced is a
   route error and the next read decides. Any other answer stands whatever
   bearer it carried; a denial (401, 403 or Access's own redirect) for an
   older bearer fails only that request, and a captive portal's answer is
   offline, as below.
   Another route's denial fails that read, or ends the connection when it
   redirects to sign-in, and keeps the login. With a login the app holds,
   saved or waiting to be saved (a sign-in without a refresh token holds
   nothing and keeps the earlier behavior), a 403 on
   any route but the roster, and a write's 401, fail that request alone and
   never ask for sign-in; the hub stays open. A write whose authorization
   fails before it is sent fails with 401 too. A tunnel roster's 401 for a
   grant the roster already accepted can be recovered on Mac by requesting
   a fresh CLI grant. On iPhone, the app stops retrying that grant for this
   run. Turning **Remember this iPhone** back on can resume a locally capped
   grant, not an expired or refused one. With a login the
   app holds, a redirect or HTML page that isn't Access's own is a captive
   portal (hotel Wi-Fi): offline at any time, on any route. Polling goes
   on, nothing is paused or cleared, and a write that gets one stays "not
   confirmed". Access's own redirect is unchanged. *Reason:* if a lost reply
   hid a rotation, the retry is refused and ends the same way; if it
   didn't, you keep the login.
5. **The next launch tries once more.** A saved login reopens by itself at
   launch and on return (the 15 s loop), into an idle workspace; **Connect**, **Reconnect**,
   **Login** and **Sign In** always start a sign-in, as before. After a
   refusal, each launch makes one attempt before showing "Sign in again";
   choose **Connect** to sign in or **Disconnect** to remove the login. A
   restore at launch stays where the app is. Cancel on the Mac's tunnel page
   only closes the page; **Disconnect** always removes the login, page open
   or not. If **Disconnect** can't remove
   it (a locked device), the error shows, the login isn't used for the rest
   of this run, and you can choose **Disconnect** again. *Reason:* a mark on
   disk could itself hide a good login; one useless exchange per launch
   costs less.

The iPhone uses non-synchronizing, device-only Keychain storage. On Mac the
sandbox stores a Secure Enclave sealed record excluded from backup, like
encrypted drafts. Ad hoc Mac builds have no data-protection Keychain
entitlement; classic Keychain access can prompt after a signing change.
There is no plaintext fallback.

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

For a private Microsoft Dev Tunnel, **Save tunnel**, choose **Connect**, then
**Scan pairing code** from the [Linux or WSL hub operator](../docs/phone-login.md).
Sign in with Microsoft, compare the code and confirm on the computer.
The operator separately decides whether to allow renewal without a browser.
Manual public-key pairing remains in **More options → Device pairing** for
older hubs. Pairing requires a passcode-protected iPhone and
an explicitly enabled hub. **Connect** uses the system browser for Microsoft
sign-in. A root-opted-in current hub can finish in one browser round without
a Continue tap; an older hub retains its challenge and confirmation flow.
The app checks the
encrypted response and opens **Sessions** after the native roster loads.
The approved grant is reused until its token expiry or tunnel refusal.
**Remember this iPhone** defaults on per profile; turn it off to limit reuse
to one hour after the original sign-in. An unreadable or implausible expiry
keeps the one-hour fallback. Launching or waking the app and network recovery
reuse valid authorization quietly. When sign-in expires, tap **Sign in** in
the status row in Sessions, Oracle or a conversation. Tap the rest of the
row for the last successful update and **More options** (Open web, pairing
and the remember preference). Welcome and Settings show **Connect** before
the first sign-in, otherwise **Sign in to resume**.
The conversation and draft stay in place. Going back to Sessions while paused
or reconnecting clears the saved conversation and its **Open web** link.
When the hub owner separately allows renewal for this phone, a foreground
connection can obtain the next grant without a browser after the accepted
authorization is older than one hour, within its recorded valid lifetime.
It requires the same pairing, the remember setting and an accepted native
roster. It does not keep iOS awake; after a long suspension, explicit
sign-in may still be necessary. A live status warning can say that the WSL
hub account's login needs its owner's attention without discarding the
phone's working grant. Its details give the repair command.
Unknown or possibly submitted exchanges are never replayed.
A bounded continuation may finish an already-started exchange; fresh attempts
are capped at three in a rolling hour. An already-paired phone's owner can
update the hub, paste the populated root-tool block directly from the
[trusted GitHub docs](https://github.com/lhcavalcanti/agentic-remote/blob/main/docs/phone-login.md), not hub-served content,
then run `sudo agentic-remote-phone-pair allow-renewal`, without another QR or
key copy. A pre-v2 grant may need one fresh browser sign-in to initialize the
hub's recorded deadline. This is not a promise of provider or background availability.
If the pairing page closes after the computer confirmed, tap Connect for a
new sign-in; no second scan is needed. A QR whose address matches but issuer
differs is refused without replacing the pairing: forget the old pairing
first. Camera denial gives a Settings instruction, not a silent fallback.
**Disconnect** removes the saved grant but
keeps pairing. **Open web** stays in Safari and never signs
the native client in. It is under **More options**, or right below the message
when sign-in fails for a reason on the hub computer, such as its owner's
[lost Dev Tunnels sign-in](../docs/phone-login.md#when-the-hub-loses-its-owners-sign-in). A missing, older or disabled issuer cannot authorize a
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

`bash Tests/relaunch.sh` uses an isolated, nonactivating ad hoc Mac sandbox.
After `make phone-build`, `bash Tests/simulator-relaunch.sh <iOS-runtime-identifier>`
creates and deletes a dedicated simulator for a separate signed test host.
Each step is a new process reading the real device vault: sign in, reopen,
a refused renewal that keeps the saved login, the next launch trying once
more, Disconnect, and an idle launch. The iPhone run also checks the
profile picker and startup selection. They check device-only Keychain
persistence across process termination, not physical-device pairing or the
production callback. Use only trusted synthetic test builds.

The bottom bar keeps **Settings**, **Sessions**, **Oracle** and **+** within
reach in a conversation or Knowledge. It hides while typing. **Sessions**
returns to the list without sending the draft. **+** opens the creation
sheet; **Start session** creates a session without sending a message.

Tap a profile name above **Sessions** or a conversation to switch directly.
Each connected profile keeps updating while the app is in the foreground.
Its conversation or filtered list returns with its own draft, without waiting
for another roster or marking a session read. Live updates pause in the
background. In **Settings → Hub profile**, **Edit name** changes only the
local label, not the hub address or saved sign-in.

When updates pause, tap the connection notice for the last successful
update and failure details. Check delivery before repeating a request.
Tap a command summary to expand or collapse its output.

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
Tap **N more** to expand a category; Counts only shows the total just once.
Search and filters temporarily expand matching categories. Categorized
sessions appear once, above the remaining computer groups.
In Sessions, forks follow their parent when both are visible in the same
category or computer group. Otherwise the fork keeps its branch icon and
appears on its own. Sessions and Organize use the same fork grouping for
dragging and VoiceOver. Siblings can trade places within a group. Moving
any family member between categories or back to its computer moves the
whole family in one request, including hidden forks in the source group.
Forks already filed in another category stay there.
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
on their computers. Session dragging requires a successful settings read
and custom sort. If settings are unavailable or another sort is active,
**Move to category** still works without specifying a position. Searching
or filtering disables all dragging in Sessions. No filtered list is
submitted as a replacement order.

Safe reordering under computers requires the hub to advertise
`supportsGuardedReorder: true` on `GET /api/session-order` and support
`PATCH /api/session-order/:computerId` with the expected order checked inside
the serialized commit. Hubs without this capability still show server order
and support the category edits they offer, but the phone never falls back
to an unchecked lane write.
Category writes use the existing revision-checked routes and work even when
the session's owning computer is offline. Generic phone preference writes
and all reader writes remain blocked.
If the hub rejects a stale edit or cannot confirm a save, editing pauses on
both screens until **Review latest organization** succeeds in Organize.
Review reads the hub again, even if a backup restore lowered its revisions.
It never retries the rejected edit. This
does not acknowledge an unconfirmed answer or message. If an unconfirmed
answer pauses editing, tap **Done**, check the request in its conversation,
then tap **I checked the request**. This does not resend the answer.

The hub in this source base does not advertise guarded lane reordering.
Category edits and fork display do not require that separate hub change.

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
