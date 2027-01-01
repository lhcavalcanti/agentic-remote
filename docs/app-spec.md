# Agentic Remote application specification

Status: Living product and behavior specification

Agentic Remote is a mobile-first progressive web application for supervising
GitHub Copilot and Claude Agent sessions across trusted computers. This
document records the product decisions and behavior contracts that must remain
stable as the app evolves.

The words MUST, MUST NOT, SHOULD, and MAY describe required, prohibited,
recommended, and optional behavior.

The composer MUST show one session-setup button in its buttons row, between the microphone and Queue/Send, with the model-family glyph, model, effort, context window, and mode, rather than on a line below the message box. It takes the row's free width at the height of its controls. As its own width narrows, the idle-only hint, context, effort and mode drop out in that order; the glyph and model always show, the model truncating. On phones where effort has dropped out, the model uses its short name (`claude-opus-5.5` as Opus 5.5, `gpt-6.2-sol` as 6.2 Sol; an unrecognized model or a bare version keeps its ID) and the mode uses an icon when it fits. The accessible description preserves the full model, effort, context and mode at every width. While busy its title and description say changes apply when idle, and it shows “applies when idle” where that fits (where the computer queues `/model`, “model after this turn, other changes when idle”); it MUST NOT apply runtime changes mid-turn. The existing computer/provider/path/status/queue status line is unchanged.

The refreshed composer keeps its action row inside the message box: attach, session setup, context usage, microphone, session panel, runtime summary, and Queue/Send/Stop. Attachment, paste, transcription and delivery pipelines and shortcuts are unchanged. The SVG context ring MUST use measured or estimated context tokens, never subscription/plan usage, and MUST visibly distinguish unavailable measurements from measured zero without hover. At narrow widths secondary setup/context controls move into the session panel, and Send can use its icon alone to retain every 40×40 px target at 320 px, the runtime summary included. The panel links to the existing tasks, skills/MCP resources and session actions; it MUST stay inside the visual viewport with scrollable actions when the phone keyboard is open.

The history clock opens Sent messages for only the selected session, newest user turns first with timestamps and case-insensitive search across full text. App-generated user-role turns, including the automatic Recover-conversation brief, MUST be explicitly marked and excluded from sent-message search and ArrowUp recall. The marker survives provider transcript refresh and session reload; unmarked older briefs remain eligible because their text cannot safely distinguish them from genuine user prompts. Provider transcript/event-log rows are delivered by definition, for terminal and SDK sessions alike. Locally retained user echoes MUST carry pending/refused/uncertain delivery state and stay excluded until provider confirmation or a delivered/handed receipt. Legacy rows without metadata remain available when a non-error provider reply or matching receipt proves delivery; absent that evidence, only known failures or a trailing active/pending turn are withheld, not settled historical conversations. The sheet MUST inherit the app shell's visual-viewport geometry while staying outside composer size containers, so its actions remain above the phone keyboard. Choosing a row previews the full message in the composer without sending; Cancel or Escape MUST restore the parked unsent draft, including collapsed-paste ownership. Use message commits the selection as the real persisted draft for editing or sending and clears the parked preview state. Reload MUST retain the chosen text, and sending it MUST NOT restore the previous draft. Cancel and Escape still restore the prior draft until Use message succeeds. The picker is a desktop popover above 960 px and a bottom sheet through 960 px, with keyboard navigation. From no active result, ArrowDown selects the first result and ArrowUp the last. Opening on a coarse pointer or phone MUST focus the dialog rather than the search field to avoid summoning the software keyboard; desktop search keeps its initial focus. ArrowUp recall retains its existing behavior and durable history-draft parking.

While a foreground turn is running, Send opens Steer — guide the active turn or Queue — run after this turn. After the hub accepts a direct prompt, this browser MUST bridge a lagging foreground snapshot with a session-keyed local handoff; the accepted response's duplicate revision is not evidence that the new turn ended. The handoff clears on newer authoritative session evidence, idle/error, send failure, selection change, or a bounded timeout, and MUST NOT become durable delivery authority. A confirmed terminal queue handoff MUST publish foreground activity immediately and retain it across lagging transcript reads until a foreground completion at or after dispatch is observed. Aggregate running status alone MUST NOT open delivery choices when only background work remains: primary Send starts a direct new prompt, including when a computer has no steering capability metadata. Foreground activity is projected independently from the provider's foreground lifecycle; older nodes fall back to background-task and streaming/synchronous foreground evidence. Existing explicit Queue and Stop actions remain available for background work. The same menu is reachable by its chevron, long press, context menu, or keyboard (Shift+F10 / Alt+Down). Escape MUST restore the actual opening control, and Tab/Shift+Tab MUST move natively out of the menu and close it. At narrow widths the duplicate Queue button MAY move into the menu to preserve 40×40 px targets and prevent overflow at 320 px. From 361 to 530 px the chevron, which only repeats Send, MAY be hidden instead, so Queue stays one tap away. Steer MUST require the selected provider's explicit `supportsSteering` advertisement and an available computer/provider without a pending request. Copilot advertises its existing immediate-follow-up path; Claude advertises no steering. Missing metadata on older computers MUST show an update explanation, not infer steering from queued-dispatch support. Queue retains automatic delivery; Enter and command/queued-edit behavior are unchanged. Command classification MUST use expanded draft content, including collapsed multiline pastes, rather than the visible paste placeholder. Hold is not implemented.

## 1. Product goals

Agentic Remote MUST:

- Let a user supervise local and remote agent sessions from one phone-first
  interface.
- Preserve the ownership, authentication, files, processes, and tools of each
  computer.
- Match important provider behavior rather than presenting a generic chat.
- Make questions and permissions more prominent than passive status updates.
- Keep sensitive files and audio private by default.
- Recover useful state after browser, hub, node, or provider process restarts.
- Remain installable and reliable as an iPhone/iPad PWA.

Agentic Remote is not:

- A cloud synchronization service for repositories or Copilot credentials.
- A second public hub on the production computer.
- A general terminal emulator.
- A permanent audio archive.
- A replacement for encrypted secret or database backups.

## 2. Deployment and ownership topology

The supported topology is:

| Computer | Role | Address | Responsibility |
| --- | --- | --- | --- |
| Hub host | Hub | Configured `HOST:PORT` | UI, local sessions, transcription, push, central Knowledge metadata |
| Worker host | Paired node | Configured `HOST:PORT` | Node-local sessions and authenticated node API |

Any public hostname MUST route to the hub. Paired-node listeners MUST remain
headless and MUST NOT serve the UI.

Transcription is the one hub responsibility a deployment MAY reassign to a
paired computer, because it needs a speech model rather than hub-owned state.

Every session MUST execute on its owning computer. The hub MUST route operations
to that computer without copying its repository, provider authentication,
session history, or tool permissions.

Paired-node requests MUST be authenticated. Pairing tokens and other secrets
MUST NOT appear in source control, browser responses, logs, or documentation.

## 3. Session model

### 3.1 Discovery and visibility

- The Sessions drawer MUST show all configured computers.
- Selecting, creating, or opening a session MUST NOT hide other computers.
- Sessions MUST offer metadata search and All, Needs you, Working, and Unread
  filters. A committed visibility change, including hiding or showing one
  session, MUST survive hub restarts and update every connected browser; a
  failed save MUST leave the last committed state visible and report the
  failure. Filtering and hiding MUST keep every configured computer visible and
  MUST NOT change the selected session, its draft, or its Knowledge position.
  Hidden sessions the list leaves out MUST also be excluded from keyboard
  next/previous navigation. Search and the Needs you, Working, or Unread
  filters MUST disable reordering. With Custom order, All selected and no
  search, listed sessions MAY still be reordered while hidden sessions are left
  out: each listed session MUST move with the contiguous left-out sessions
  immediately following it, while leading left-out sessions without a listed
  predecessor retain their position. There is no suspended state: a session
  is open or closed (§3.3).
- Any session MAY be hidden from the Sessions list. Hiding changes nothing else
  about it: it keeps running, notifying, and answering Oracle, and it stays
  openable by address and from Oracle. The list MUST leave hidden sessions out
  of its rows and counts unless a hub-owned Hidden visibility toggle, off by
  default, shows them; hiding is not filtering, so Clear filters leaves it
  alone. A hidden session MUST stay listed and counted while it needs you.
  Listed hidden sessions MUST carry a **Hidden** tag. Their rows MUST also be
  visibly marked apart from ordinary rows, not by colour alone.
  The toggle MUST show the hidden count, and MAY be omitted while nothing is
  hidden and it is off. Discovery MUST NOT unhide a session.
- A session MUST become unread when a turn ends while nobody is reading it:
  it goes from running or waiting to idle with no pending permission, question,
  or queued prompt (the rule the "finished" push follows), or it fails. The hub
  MUST decide this from session events for every computer, with or without a
  browser connected, and MUST NOT mark a session unread the first time it sees
  it, including after a hub restart or an upgrade. Opening a session while the
  app is visible, returning to the app with it open, and its turn ending while
  it is open and visible MUST mark it read; Oracle and other background reads
  MUST NOT. Each row MUST offer Mark as read or Mark as unread under Hide; an
  open session marked unread MUST stay unread until it is opened again or the
  app becomes visible again. Unread rows MUST carry a bold title, an accent dot,
  and "unread" in their accessible name, distinct from the status, attention,
  and hidden cues. The dot MUST sit in a gutter every row reserves before its
  text, so a title, its badges and its folder start at the same place whether
  the session is read or not. Apart from the progress dots of a session that is
  still starting, only an unread row puts a dot in that gutter; a read row's
  state is its label, as in the phone app.
  Unread state is hub-owned and shared by every browser like hidden state: it
  MUST follow Clear and Recover replacements and MUST be dropped on close,
  delete, and unpair. The Unread filter MUST show its count, counting hidden
  sessions only as the hidden-count rules above allow. A hub that predates
  unread state sends none, and nothing is unread.
- The selected session's row MUST keep the accent tint, under the pointer too,
  and carry one short filled accent marker in the margin beside its leading
  edge, clear of the row and centred on it, alike on every computer. Marked
  unread, it keeps them while its dot and bold title say unread. A hidden row
  that is not selected carries a hollow marker in the muted colour in that
  place instead of an outline, at full strength. Markers stand outside the
  rows, so no state shifts a row's content. Rows, categories, and the rule
  under them MUST share the search box's edges.
- Session ordering MUST be explicit. Custom order remains the backward-
  compatible default; Recent activity, Attention first, and Name views MAY
  reorder the displayed sessions within each computer without rewriting the
  saved custom order. Keyboard next/previous navigation MUST follow the
  displayed order. A failed preference save MUST surface an error.
- The custom session order is owned by the hub, not by each browser. Every
  browser connected to the same hub MUST render the same order without a
  reload, and the order MUST survive a hub restart. Order changes carry a
  monotonic revision; a client MUST ignore a revision older than the one it
  holds. A drag MAY be applied optimistically, but a refused write MUST restore
  the last acknowledged order and report the failure rather than claim a local
  save. A drag MUST submit only the dragged computer's lane, and a session MUST
  NOT move between computers. Hidden sessions, Hidden visibility, and unread
  sessions share the same revisioned hub snapshot; categories have a
  revisioned snapshot of their own (below);
  computer-group order, sort mode, search, and the four primary filters remain
  browser-local.
- A session row, and a computer's group by its header, MUST be draggable from
  anywhere on it: a mouse press that moves a few pixels, or a long press on
  touch. A click or tap MUST still open the session, a swipe MUST still scroll
  the list, and the row's own buttons MUST keep their presses. Enter and Space
  on a row MUST open it rather than pick it up; keyboard reordering MUST use
  each row's and computer's focusable **Reorder** handle, which MAY stay out of
  sight until it has keyboard focus.
- Sessions MAY be organised into **categories**: named, ordered, collapsible
  groups the hub keeps and every browser on it shares, as it does hidden and
  unread state. A category MAY hold sessions from any computer; each session
  stays on its own computer and is in at most one category. Category sections
  MUST appear above the computer groups, and sessions in no category MUST stay
  under their computer, below them; every computer MUST stay listed, saying
  how many of its sessions are in categories when none is left under it. A row
  in a category MUST name its computer when the hub has more than one.
- Each category header MUST be a button that opens and closes it
  (`aria-expanded`); whether it is closed is hub state. Open, the header MUST
  show only the category's total. Closed, it MUST show how many of its sessions
  need you (◆, in the attention colour) and how many are unread (●, in the
  accent), and a ring while any of them is working. Below the header it MUST
  keep in sight what App settings' **Collapsed categories show** (§9.2)
  chooses, the same in every browser on the hub: **Sessions that need you or
  are unread**, the default, keeps up to three of them (needs you first) and
  the open session; **Only sessions that need you** keeps up to three of those
  and the open session; either then offers "N more", which opens it. **Counts
  only** keeps nothing below the header, not even the open session, and the
  header shows its total instead of "N more"; while the open session is in it,
  hidden or not, the header MUST be marked as the open row is and its
  accessible name MUST end "open session inside". The header's accessible
  name MUST carry those counts in words. Hidden sessions follow the hidden
  rules inside categories too.
- Search and the Needs you, Working, and Unread filters MUST show matches
  inside their categories, opened, and leave out categories without any; the
  headers cannot be closed, and nothing can be reordered, until they are
  cleared. Keyboard next/previous navigation and reading sessions ahead MUST
  follow the displayed order, categories first, a closed category contributing
  only the rows it shows.
- With Custom order and no search or filter, a session MAY be dragged, from
  anywhere on its row as above, onto any category header, open or closed, or
  into a category's list at a position, and a categorized session dragged back
  to its own computer's group MUST leave its category and take the place it kept
  there; it never moves between computers. Category headers are not dragged: a
  press on one opens or closes it, and a category moves with **Move up** and
  **Move down** in its menu. Sessions change category only in the list: Session
  actions offers no category move. **New category** MUST be offered where
  the categories end (the first row when there are none) rather than in the
  Sessions header, which stays one row on a phone, and not while filtering. Each
  category's own menu MUST offer **New session in** the category, **Mark all as
  read**, **Rename…**, **Move up**, **Move down**, and **Delete category…**,
  which asks once and says its sessions stay: deleting a category leaves its
  sessions listed under their computers.
  The menu MUST take the focus when it opens, move it with the arrow keys, Home,
  and End, and give it back to its button on Escape or after an action. Keyboard
  users move a session with the row's keyboard handle, as a drag would: within
  its category, onto another category's header, empty or not, or back to its own
  computer's group. Each row and each header is a stop for the arrow keys. Picking a row up,
  and what it is over while carried, MUST be announced by name, never by id; the
  row's own place right after the pickup is not announced. After a
  move the focus MUST stay on the row's handle: a row moved into a closed
  category stays in sight there, as the open session does, even while it is
  picked up again, until the focus or a press goes elsewhere. When the category
  shows only counts, the focus goes to its header. If the hub refuses a keyboard
  move, the row MUST go back where it was and stay in sight there with the focus
  on its handle, unless the user has gone elsewhere since, and the list stays
  open. The refusal is reported once, in the notices bar that every
  layout shows, rather than as the conversation's error; a later committed
  change clears it, and dismissing it gives the focus to the row, its
  category, the list's Clear filters when a search or filter hides them, its
  chosen filter when something else does, or else what opens the list,
  whichever is on screen and takes it. Its Dismiss
  is at least 40 px on touch screens, and an expired sign-in's own notice
  replaces it. Each category change the hub commits
  MUST be announced politely. Category controls MUST be at least 40 px on touch
  screens. Names
  are 1 to 60 characters and unique on the hub, ignoring case.
- **New session in** a category MUST start a session on the computer and in the
  folder of the most recently active session the category lists, with what the
  New session sheet would start there by default (§3.2): Copilot, in tmux
  unless App settings chooses the SDK, every permission allowed, and App
  settings' model, effort, context size, and mode. It MUST say under its name
  where the session will start, open it at once through the same starting view,
  pending row, and selection as a session the sheet starts, and put the session
  in the category once it exists, including after Try again. It MUST be
  disabled, saying why, while the category lists no session,
  or while that computer is offline or lacks Copilot. A hub MUST list a
  session it creates in its custom order before answering, trying a seat it
  could not save once more, so the session can go into a category at once; a
  session it still cannot list stays created, and the browser MUST report why
  it could not go into the category.
- Category changes are revisioned: each names the revision it was made against
  and the hub MUST refuse one made against a revision it has moved past. A
  browser MAY show a change at once, MUST send its changes one at a time, and
  on a refusal MUST restore the categories the hub last committed, read them
  again, and report the failure. Every change the hub commits, whether a
  browser's, Oracle's (§3.7), or its own lifecycle bookkeeping, MUST reach
  every browser as `session.categories.updated` and survive a hub restart.
  The choice of what a closed category keeps in sight is part of the same
  snapshot and is changed by the same rules; while the hub keeps no
  categories, App settings MUST show it disabled with the reason.
- Clear and Recover MUST keep a session's category and its place there; the
  replacement takes its predecessor's place. Close MUST remember the category
  and Reopen restore it, until the closed session can no longer be reopened.
  Delete and unpairing a computer MUST take sessions out of their category, and
  discovery MUST NOT place a session in one.
- Categories MUST be kept in their own hub file, `session-categories.json`,
  never in the session order file: a release that predates categories ignores
  the file, so rolling back leaves them alone and rolling forward restores them.
  Fields the release does not know MUST be written back unchanged, as MUST a
  choice of what a closed category keeps in sight that it does not know, which
  it shows as the default until one is made; a file it
  cannot read, or one from a newer release, MUST leave categories unavailable
  without changing the file or stopping the hub. A browser on a hub without
  categories MUST list every session under its computer and say so if a change
  is attempted.
- Search, the three primary filters, the selected session, and session-list
  scroll position MUST survive browser reloads and responsive layout changes.
  Sessions MUST expose one accessible **Refresh** action that reloads
  authoritative computers, sessions, Oracle, Dreamer, and background-task
  state. Manual refresh, reconnect, and visibility return MUST preserve the
  last usable snapshots and every composer draft, show loading or stale-error
  state with retry, and MUST NOT send, queue, resume, replay, or confirm work.
- The hub MUST read paired computers' session lists concurrently and wait up to
  5 seconds for each. If a computer does not answer, the hub MUST return its
  last known open sessions, if any, without marking that computer's list as
  current (`answeredComputerIds`). A slow computer MUST NOT hold up the usable
  snapshot until the browser's 15-second deadline.
- Unless its address asks for a session, a page that starts MUST open the
  session last opened in any browser of the hub, else the one the address
  names, else the one last opened in this browser, each only while it is
  listed, not closing, and its computer answered, else the most recently active
  one, without showing another session first. When no last opened one can be
  opened, an address whose computer has not answered keeps its session, which
  the page waits for. It waits up to 1.5 seconds for the
  hub to name one, and longer while the session list has not come either. A
  session counts as opened when the reader opens it (selecting it, following a
  link or notification to it, going Back or Forward to it, or creating or
  reopening it), and when they first use its conversation or message box after
  the page starts or comes back; never only because the app chose or restored
  it. The hub MUST keep it in its own file, `last-opened-session.json`, and the
  browser in its own storage; recording MUST NOT block or fail the UI, and a hub
  that predates it leaves each browser its own. Each open names its browser and its
  place among that browser's opens, so a browser MUST know its own open without
  comparing clocks, and one that reaches the hub after a later open of the same
  browser changes nothing. Where a restarted hub no longer knows that later one,
  because another browser's had replaced it, the browser could not store its
  count, or two of its tabs opened one at the same instant, the order they
  arrive in decides. An open page MUST NOT change its session because another
  browser opened one.
- The app keeps the open session in the address, so an address alone does not
  ask for it: a restored tab, a bookmark, or the browser completing an address
  only says where a page was. A link asks for its session and MUST win: one with
  `open=1`, as notifications have, or one followed from another page. So does an
  address that names a Knowledge file too, unless the tab was left on it. So do a
  reload or going Back to a page left at most five minutes ago (a browser
  restores a tab in the same way after longer), and going Back or Forward to
  another entry. The page left within those five minutes keeps its session but is
  not opened by it, even by going Back: a browser that restores the tab reports
  the same, and must not replace the session last opened. Using it opens it. A
  restored tab MUST keep its session unless another browser has opened one since the tab last
  knew. Returning from signing in counts as restored. When the identity provider
  is GitHub, Microsoft, or Google, a link there without `open=1` to the very
  session its tab showed last looks the same to the page, and is treated so
  too. When the session last opened replaces a listed one the address names,
  Back MUST return to that one once the reader has done anything in the page.
- Each different session the reader selects MUST have its own browser history
  entry, including selections made by shortcut before an earlier session
  finishes loading. Startup selection and stale-link correction MUST NOT push
  an entry, and Back and Forward follow the existing entries.
- A coordinated read-only refresh (manual, reconnect, or visibility return)
  MUST bound its requests. A gateway `502`, `503`, or `504` or a read timeout
  MUST mark the data stale as reconnecting as soon as it arrives on a visible
  page. Once the round settles, retry the whole refresh with backoff.
  The same applies to a network failure after visibility return. Only a
  complete successful refresh is fresh.
  An actionable refusal MUST be shown at the read that failed and stop
  automatic retries, even if a sibling read also failed transiently. A refusal
  MUST NOT skip independently available reads in the current round. If
  recovery still applies after 30 seconds, its notice MUST say the hub may be
  restarting for a gateway response or timeout and MUST NOT replace an
  unrelated error.
  Standalone startup, mute, and pane reads and all writes keep their existing
  error handling.
- The hub MUST ping the browser event stream and paired-computer event streams
  every 25 seconds and terminate a socket that misses a pong. HTTP success
  MUST NOT mark a paired computer online without an open event socket.
  Every new node event socket MUST report the stored node identity on that
  authenticated connection before the hub reports it online or admits any
  events. A separate HTTP identity response MUST NOT substitute for that
  proof. Nodes that do not send it require an update to appear online.
  A verified legacy node MAY still accept recorded transcription over
  separately reverified HTTP; a node known to support socket identity
  MUST NOT use that fallback when its event socket is offline.
  The hub MUST record unexpected node socket closes without pairing tokens.
  On visible pages, the browser MUST time out a stalled opening handshake
  after 35 seconds. Once the hub confirms keepalive support (sent every
  25 seconds), it MUST also reconnect after 35 seconds with no event or
  transport keepalive; a socket whose hub never confirmed it keeps no
  silence deadline. Browser socket retries use jittered backoff capped at
  10 seconds, so a restarting hub is found again promptly, whatever the
  browser reports about its network.
  Returning online or becoming visible MUST cancel backoff and reconnect
  immediately. Reconnect still refreshes authoritative
  state without sending work or discarding drafts.
- **Reconnect** MUST verify the stored node identity with the stored endpoint
  and credential. **Replace** MUST authenticate the candidate and allocate a
  fresh hub routing ID, distinct from the node's reported ID. **Remove** MUST
  retire its routing ID too; pairing that node again MUST allocate a fresh
  route rather than reactivate the retired one. The hub MUST
  never route a retired ID to the replacement or automatically transfer drafts,
  Knowledge, categorization, order, hidden/unread state, schedules, or Oracle
  ownership. A reused session ID MUST NOT change that rule. Before replaying
  a transcript or task snapshot to a resync request, the hub MUST verify
  that its pairing is still current. The version 2 registry and catalog MUST
  remain safe to read after rollback, and startup MUST restore the catalog
  if a crash interrupts retirement before registry publication. Startup MUST
  also reserve unregistered IDs still recorded in Knowledge after an interrupted
  Remove on an older hub. An Add or Replace reply MUST NOT install a route that
  the browser has not seen; a fresh roster decides whether it is still paired.
  Retry that roster once if the first read times out or the gateway returns
  502, 503, or 504. Once the roster confirms the pairing, the browser MUST
  refresh its existing sessions. Failure to read sessions MUST NOT hide a
  confirmed computer. Retirement MUST discard that pairing's socket-held
  transcript and task caches, whether first reported by HTTP or the socket.
  See [pairing replacement](design/pairing-replacement.md).
- When the hub's sign-in gateway refuses requests because its session lapsed,
  the app MUST show one sign-in-expired notice, the first entry of the bottom
  notices row (also beside the v2 Settings page), or, in the row's look,
  inside an open modal, which keeps focus within itself (#1190).
  It replaces the app-wide error banners and the session list's stale or failed
  connection state that refusal causes, and MUST say **Your sign-in
  expired.** Drafts stay on this device. with **Sign in**, a
  navigation through the gateway's login that keeps every draft. A refused
  send or queued dispatch was not delivered. Event-stream
  reconnects MUST pause until a request gets through again, which MUST resume
  them and refresh authoritative state.
- When the event socket is lost, the browser MUST name the most likely cause
  from one request for `/api/version` (one at a time, at most 15 seconds, even
  when the browser says it is offline), in one notice in the bottom notices
  row, announced once per cause through a status region that is there before
  its text: **You're offline.** Reconnecting when your network
  returns. (no answer while offline; after 10 seconds, gone at once when the
  browser reports its network back); **Can't reach the hub.** Check your
  network, and that the hub's computer is on. (no answer at all while online:
  usually this device's network, or on the LAN a hub's computer that is off);
  **The hub isn't answering.** It may be restarting. (502-504 or 520-524
  without the hub's error header, even with a JSON body, or no answer in 15
  seconds); **Cloudflare can't reach the hub.** Check that the hub's computer
  is on. (530); or **Live updates can't connect.** with **Try again** (the hub
  answered twice in a row while the socket failed). Any other answer names no
  cause. The others wait 30 seconds from the loss, measured on the monotonic
  clock so a device clock stepping back can't hold them off, so a hub restart shows only
  the session list's "reconnecting to the hub", which follows the socket and
  is dropped while the notice shows; a
  page shown again or a network returning starts the wait afresh, and a
  returning network retries a session list that failed at once, as its
  **Retry** would. The notice goes when the socket opens or receives. An error
  that only said the hub wasn't answering goes when the socket is back
  after a loss, and with the first load's banner that was hiding it (a retry,
  or a list that loads); a list that loads while no such banner is up, or
  while the banner gave its own words (a 403, the hub's own 500), leaves it,
  since other reads may still get no answer. The
  client records the words of every read (GET) the hub never answered, in the
  one place every request fails; sends are never recorded. While the notice,
  the sign-in notice or the first load's banner names the cause, a text is
  hidden only when it repeats the row: the expired sign-in's own words or such
  no-answer words; any other refusal, such as a 403 or the hub's own
  500, says why everywhere. Only the session list's freshness line is also
  compared with the first load's banner, the list's own failure: it doesn't
  repeat those words, while a failed Send in the same words still shows. The app's error, a failed start, the session
  list's freshness line (signed out, it shows only with such a reason of its
  own; its own reason comes before the lost socket's "reconnecting to the
  hub"), a Knowledge folder ("Couldn't load this folder."
  with **Retry**), the session root (its heading) and Oracle ("Couldn't
  refresh Oracle.", or "Couldn't reach Oracle." before its first load) all
  ask this one question of their own text. A failed first load names the
  same cause in its own banner; once the notice or the sign-in notice shows,
  it names the cause and a load banner that got no answer (also one from a list that failed on
  resume) waits. The session list's heading
  says "Not connected" for an expired sign-in or a first load the hub never
  answered, and "Not loaded" for a first load it did answer (a refusal or its
  own error). Focus on a
  notice's button when it goes moves where the held queue's line sends it, or
  to the dialog it sat in or the v2 Settings page it sat beside; one in the
  bottom notices row behind the phone's Sessions drawer
  covering the workspace, leaves focus where main leaves it for every bottom
  notice. A cause that appears behind an open dialog waits there,
  visible and unannounced, as every bottom notice does (#1160). As before this, a 403, a read that
  fails while live updates work, and a WebSocket refused only for its Origin
  say what they said; such a socket, or a 403 to the probe, reads as **Live
  updates can't connect.**, which is true there. An expired sign-in
  hides only what repeats it; a refusal in its own words stays. A 401 that lands after the socket reopened still
  shows the sign-in notice. Nothing is resent, no draft is touched, and the
  page never reloads itself.
- A page MUST keep the current loss of the event socket in one local-storage
  slot shared by all its pages: the time first noted and the latest cause its
  probe named while the page was visible (`other` when the probe failed
  without naming one; nothing for a probe that found the hub answering once),
  or `sign-in` when the sign-in expired while the page was visible, even with
  the socket still open. When
  a socket opens, or a sign-in is renewed while it stayed open, the page
  empties the slot and posts the loss once, best
  effort: its cause, whole seconds since it was noted (at most 30 days; only
  an upper limit when another page noted it), and whether this page noted it.
  The hub logs each as one `connection.drop` line with whether the page was
  opened at an IP address or a name, and refuses a body that doesn't fit with
  a fixed 400 that echoes nothing; that line holds no host, address or URL.
  It is a rough count: two tabs may log one outage twice, `samePage` may be
  wrong across tabs, and seconds come from the device clock. The post takes the
  path of every request, so the hub's request log records it like any other, a
  malformed or oversized body gets the framework's own 400 or 413, and a
  refused sign-in shows as it would for any request.
- Clearing a session replaces its identity, and the replacement MUST take the
  predecessor's exact position in the custom order and stay hidden if it was.
  Closing or deleting a session MUST remove it, and removing a computer MUST
  remove its lane, hidden entries included; a partial or offline session
  listing MUST NOT be treated as evidence that an entry is gone. A
  browser-local order from before the hub owned it MAY seed an empty hub once,
  after which the hub snapshot is authoritative.
- Each session row MUST offer **Close**, **Hide**/**Show**, and
  **Mark as read**/**Mark as unread**, in that order for the keyboard too,
  without making the row taller: in one column where the pointer can hover,
  and on a touch screen with Close in a column of its own beside Hide over
  Mark as read. A row's title MUST take one line, ending in an ellipsis where
  it does not fit; the row's tooltip and accessible name keep the whole title.
  Close MUST use the same confirmation, close lifecycle
  (§3.3), and owning-computer route as **Close session**.
  Hide and Show MUST stay available while the owning computer is offline, since
  the hub keeps them.
  While a session closes, only its own Close waits and its row is dimmed;
  every other session MUST remain closable, since the owning computer
  serializes lifecycle work per session.
- Needs you MUST include pending questions, permissions, waiting sessions, and
  errors, including queued delivery that requires confirmation. Pending actions
  MUST take precedence over passive runtime status.
  Working MUST include running background tasks, but MUST NOT represent a
  disconnected computer's last-known activity as live work. A shell left
  running detached, such as a server, MUST NOT count as Working: it is
  something the model doesn't wait for (#1192).
- The New session provider selector MUST show the selected computer's available
  and unavailable providers before creation.
- Computer-group headers MUST NOT show provider tags; provider identity belongs
  to individual sessions.
- Each session's provider and execution-mode badges MUST appear above its chat
  name rather than inline beside it.
- Every open session MUST identify whether it is tmux-backed or SDK-only. The
  UI MUST NOT imply that SDK-only sessions are available through `tmux attach`.
- Normal Copilot SDK sessions MUST discover the owning computer's existing
  Copilot CLI configuration, including configured plugins, MCP servers, skills,
  custom agents, instructions, repository hooks, and host Git operations. They
  MUST use the same local Copilot home and logged-in account as the CLI.
- Copilot SDK clients MUST use the SDK-bundled runtime by default.
  `COPILOT_SDK_BIN` MAY select an explicitly qualified SDK runtime;
  `COPILOT_BIN` MUST remain exclusive to interactive tmux sessions.
- Oracle MUST retain its isolated, skills-disabled configuration and MUST NOT
  inherit normal-session discovery merely because it uses the same SDK client
  factory.
- An idle Copilot SDK session MAY be moved to tmux while preserving its session
  ID, title, working directory, transcript, queue, and runtime settings.
- Before disconnecting a live SDK owner, moving MUST verify its current task
  roster. A running or queued task, or a roster that is unavailable or cannot
  be read, MUST prevent the move. SDK tasks reported as idle, pending, or
  waiting count as queued.
- While the move is in progress, Send now from the queue editor MUST be
  refused without removing the original item or discarding the rewrite.
  Saved edits stay queued, and eligible delivery resumes on the settled owner.
- Moving MUST use the settled SDK tool permissions after the SDK disconnects,
  including changes recorded during the task check or disconnect. Legacy
  unset permissions MUST resolve to Ask before launch and stay Ask on recovery.
- The move-to-tmux action MUST appear only when the owning computer explicitly
  advertises migration support; legacy nodes MUST fail closed without the
  action.
- A failed move to tmux MUST restore the Copilot SDK session and surface an
  explicit error.
- Claude Agent sessions MUST remain SDK-only and MUST NOT expose a move-to-tmux
  action.
- Active tmux sessions MUST be discovered from the Copilot session actually
  opened by the process.
- A late or ambiguous lock MAY be accepted only when `/proc/<pid>/fd` proves
  that the process has the corresponding `session.db` open.
- Historical sessions MAY be opened from the new-session flow. Reopening a
  retained tmux session MUST explicitly resume its provider session under the
  same ID and preserve its title, working folder, transcript, queue, runtime
  settings, and list identity.
- Reopen MUST serialize with other lifecycle changes and MUST NOT create a
  duplicate provider owner. Preserved queued work MUST resume in FIFO order only
  after the same-ID owner is ready. If saved provider state is unavailable or
  corrupt, the session MUST remain recoverable with its history, metadata, and
  queue unchanged, and the failure MUST be shown explicitly.
- On service startup, an interrupted Copilot SDK session MUST first attempt to
  resume the same provider session ID and reconcile durable provider events.
  Recovery MUST use a monotonically increasing persisted generation, reject
  callbacks from older generations, and coalesce overlapping attempts.
- A terminal provider event (`assistant.turn_end` or `session.idle`) MAY clear
  the interruption and release preserved queued work in FIFO order. An open
  turn, shutdown, abort, missing provider identity, or unsupported resume MUST
  remain explicitly interrupted; restored history MUST NOT be presented as
  restored stream continuity.
- A provider permission MAY become actionable after restart only when the
  installed SDK reports the exact durable pending request through its
  low-level permission RPC. The provider request ID MUST remain private,
  answers MUST be persisted before delivery, and queues MUST remain blocked
  until provider state confirms settlement. Multiple pending permissions or an
  unavailable RPC MUST fail closed.
- SDK user-input and elicitation callbacks are process-local. Their cards MUST
  become stale after restart and MUST NOT accept or replay an answer. A saved
  answer whose callback continuity cannot be proven MUST remain an explicit
  interruption rather than being sent again.
- Managed session records MUST remain visible by default when their provider
  process disappears, including after overnight inactivity. Process loss MUST
  appear as interrupted/recoverable rather than Working or a silent close.
- Each interruption MUST record its cause: its terminal had stopped, the
  service restarted while it was working, its terminal could not be started
  again (with the error), queued work waits for Reopen, or a recovered turn
  was cancelled. The first cause stands, except that a failed relaunch
  replaces it. The session's line MUST name the cause beside Reopen; one recorded
  without a cause keeps the generic notice. The owning computer MUST log one
  `sessionLifecycle` line for each interruption it records and for each
  completed close, reopen of a closed session, and expiry.
- Session retention MUST be persisted on the owning computer and broadcast to
  connected devices. A user MAY pin a session for review or opt into elapsed-age
  archival through the owning computer's API; Session actions offers no retention
  control. A pinned row says so: the **For review** tag, or a pin with that title
  in a v2 compact row. Default retention MUST be unlimited for records, not live
  processes.
  Retention edits MUST be field-level so concurrent devices changing different
  fields do not overwrite each other.
- Implicit archival MUST require an absent provider owner, an idle session,
  and the configured elapsed age. It MUST NOT
  affect running/waiting work, queued, running, or detached background tasks,
  pending questions/permissions, queued or uncertain delivery,
  failed/recovering work, or review pins. It MUST NOT delete provider
  history, metadata, files, worktrees, or saved resumability. Archival MUST NOT
  run before startup recovery has probed managed owners, and MUST re-check
  ownership and eligibility when it commits.
- Interrupted and archived records MUST stay read-only until Reopen. Sends,
  queued work, commands, restart, clear, recovery, and runtime changes
  MUST be refused without consuming queued or failed work. Queue edits,
  removals, reorders, and immediate dispatches MUST be refused by the owning
  computer and disabled in the UI. Automatic dispatchers, including terminal
  and SDK queue drains and a pending context brief, MUST leave that work
  pending in FIFO order, and the durable queue claim MUST refuse a retained
  record so a retention committed mid-drain sends nothing. Reopen sends a
  held context brief once, ahead of the queue, and then drains the queue once
  in order. A refresh MUST NOT
  keep a deleted archived session selected. Listing an SDK record's
  background tasks MUST NOT use its provider runtime before Reopen; the list
  answers with the tasks that runtime last published, or none, instead of
  refusing. Reading a task the runtime has
  not already published, or cancelling one, still requires Reopen, and Reopen
  MUST list the runtime's tasks again.
- A node resync MUST NOT blank a transcript a browser already holds: roster
  summaries update metadata only. A cached session that reopened after the
  roster snapshot MUST stay listed.
- Restart recovery MUST retain queues without replaying uncertain admissions.
  When an accepted terminal message has no recorded foreground message,
  turn start, or explicit turn completion after one minute, the app MUST
  report the unstarted handoff instead of showing Working, keep the prompt
  text recoverable, and allow Restart without Close and Reopen. It MUST NOT
  resend the prompt.
  Missing terminal owners and unrecoverable SDK turns MUST remain reviewable;
  expired user-input and elicitation callbacks MUST NOT become answerable by
  merely reopening a record. A recovered durable permission is the only SDK
  callback exception. The owning service MUST finish automatic SDK recovery
  before it accepts browser traffic. Browser bootstrap, event-stream
  reconnect, and foreground return MUST refresh authoritative session state;
  they MUST NOT issue a second resume mutation or present continuity before
  the owner reports recovery complete.
  Close and Delete permanently MUST remain explicit user actions (§3.3).
  See [Session retention](session-retention.md) for settings and cleanup cadence.
- An open new-session dialog MUST preserve user choices across computer status
  updates. If its computer becomes unavailable, it MUST select an available
  computer when one returns and require a new compatible historical selection.
- Automatic computer fallback MUST NOT submit the prior computer's folder.
  Creation waits for a folder owned by the replacement computer. An explicitly
  selected computer's saved default remains usable while its listing loads.
- Copilot sessions MUST expose tracked background tasks when the owning
  runtime advertises task support. The UI MUST show queued, running,
  completed, failed, and cancelled task states, including task progress and
  timestamps where available.
- Automatic SDK queue delivery MUST wait for a running background agent even
  when it falls outside the task sheet's display limit. A reattached SDK owner
  with a task API starts with an unresolved roster. Neither reattachment nor
  the end of a foreground turn MUST allow queued work before that roster answers.
  Reattachment and provider command-catalog reads for dispatch MUST follow the
  durable queue claim and share the dispatch deadline. A timeout before
  submission MUST restore the prompt or keep the durable recovery marker if
  restoration cannot be recorded. A late successful reattachment MUST wake a
  fresh drain, still subject to the first-roster check.
  The queue checks the final full task list before submission without waiting for
  task-panel progress. A transient roster failure MUST keep delivery paused
  and trigger a retry when a prompt is waiting, even if it is queued after the
  failure. The published task list stays capped at 100 entries. If the roster
  pauses a prompt generated by an already accepted queued command, only the
  unsent prompt MUST remain queued.
- The status line MUST show background work as one item, "N tasks", followed
  by "· M subagents" while subagents run, singular for one. N is the
  runtime's count of running background work plus any synchronous subagent it
  leaves out, so the subagents are always among the tasks. The item is a pill
  in the task colour that opens the tasks sheet without changing the status
  line's height, and its name says it in words, such as "4 background tasks
  running, 1 subagent".
- The tasks sheet MUST open with the same words and give each task one row:
  status icon, title, Subagent or Shell, and how long it has run. Subagents
  come first, then shells, each with running work before finished work. A row
  opens in place onto its command or prompt, output, and recent activity,
  which shows the last 5 entries until Show all is chosen. Rows are at least
  40px tall on a phone.
- While at least one background task is running, the session's Tasks status
  action MUST carry the blue task cue: a blue dot and label, unfilled until
  hovered or focused. Background work MUST NOT give the row its own edge, tint,
  or status-dot colour.
- A foreground response in progress MUST show Working rather than Tasks,
  even while background tasks run. A separate Tasks status action MUST retain
  touch and keyboard access to the task panel without replacing the session's
  activity time. An idle foreground with running background tasks MUST still
  show Tasks, unless every one of them is a shell left running detached: that
  session is Idle, and its Tasks button still lists them (#1192); attention,
  suspension, and offline states retain their existing precedence.
- A Copilot turn that ends with exactly `No response was returned. Send your
  message again to retry.` while background work is in flight, as after a
  steer moves a foreground command to the background, MUST read as idle with
  that work rather than as an error; the turn its completion starts answers.
  With nothing left running, that notice and every other session error MUST
  still show an error.
- A running SDK background agent MUST make the session row read as active even
  when no foreground turn is open. The composer MUST keep immediate Send
  available and MUST offer Queue; queued text waits for the tracked background
  agent even when it is outside the task panel's capped list. Queue availability
  MUST follow the current roster even when panel progress is delayed or fails.
  Detached background shells do not block a new turn. After an SDK restart,
  the roster, not the panel's progress reads, MUST determine when eligible
  queued text can continue. Likewise, a tmux session MUST deliver a queued
  prompt once its turn ends, even while Copilot still waits for background
  shells. Copilot's event log, not its cut-to-fit footer, decides that only
  shells remain; background agents still hold the prompt.
- Background task reads and cancellation MUST remain scoped to the owning
  computer and session. Task state MUST resynchronize after a reconnect
  instead of relying on a transient event count.
- The browser MUST hold task summaries rather than whole tasks, so what it is
  sent scales with what changed. It reads lists with
  `GET …/sessions/:sessionId/tasks?summary=1` (and cancels with
  `?summary=1`), and adds `&tasks=changes` to its event socket. A summary
  keeps a task's id, kind, title (first 300 characters), status, times,
  active time, whether it can be stopped, and agent type; a queued or running
  task also keeps how it runs and its process id, plus the last 300
  characters of its command and of each progress text, and its latest
  activity (at most the 5 lines the sheet first shows, within 300
  characters). Cut text starts with "…". A summarized list says `summary:
  true`. The prompt, result, response, error, and a finished task's command
  and progress are left out.
- Opening a task's row in a list of summaries MUST read that task whole
  through `GET /api/computers/:computerId/sessions/:sessionId/tasks/:taskId`,
  showing what the list has until it arrives, and MUST read it again whenever
  the list says that task changed, one read at a time. The owning computer
  answers from the list it last published, without asking the runtime again,
  and `404` for a task that list does not have. When a read fails, the sheet
  MUST show the current summary, not an earlier read, and say so.
- A socket with `tasks=changes` MUST be sent each session's list once as
  summaries with a version, then only the tasks that changed (anything in
  them, so an opened task is read again) and the ids of those removed, or the
  whole list when that is no larger or a change cannot keep the list's order.
  A change that does not apply MUST be dropped and the list asked for again. Every other socket, and every request
  without `?summary=1`, MUST keep receiving whole lists of whole tasks, so a
  browser from before summaries keeps working. Readers on the hub, such as
  Oracle and the scheduler, MUST keep reading whole tasks.
- Every queued or running task MUST offer an action on its row. When the
  owning runtime provides a live cancellation handle, it is a confirmed Stop
  task. When it does not, it is Ask to stop, which adds a request naming the
  task's id and title to the session's draft, after anything already written,
  and never sends it. The sheet MUST say why stopping is unavailable, once for
  the whole sheet when no task can be stopped and otherwise in that task's
  opened row, rather than hiding the state or guessing at an operating-system
  process.
- A terminal session's tasks are projected from Copilot's event log, which
  offers no cancellation handle, so they MUST NOT offer Stop. A projected task
  MUST stop counting as running once the log shows its work is over:
  - A multi-turn agent that reports going idle has finished processing and
    MUST read as completed. A message that wakes it MUST make it running again
    until it idles again or, when no idle notice follows, its last turn ends.
  - Copilot reports a subagent's shell finishing only to that subagent. Such a
    shell MUST end, without reporting completion, once its agent has finished
    or gone idle since anything last showed the shell running. A detached
    shell is meant to outlive its agent and MUST NOT end this way.
  - A restarted Copilot process ends every task it had that is not detached.
    A detached shell that a computer restart ended reports nothing, so it
    stays running until its own completion is seen.

### 3.2 Creation

- The user MUST select the owning computer, available provider, and working
  folder.
- App settings MAY store one validated default session folder per computer in
  browser-local storage keyed by computer ID. A blank default uses that
  computer's home directory, and changing a default MUST affect only sessions
  created afterward.
- The New session and Open previous sheet MUST scroll independently when its
  content exceeds the visual viewport, including while the phone keyboard is
  open, so the final create/open action remains reachable.
- Copilot MUST remain the backward-compatible default provider.
- New Copilot sessions SHOULD be tmux-backed by default.
- Claude Agent sessions MUST use the official Agent SDK and MUST NOT claim to
  be tmux-backed.
- A computer MUST advertise provider availability before the UI permits
  creation with that provider.
- Allow all permissions SHOULD be checked by default.
- tmux allow-all sessions MUST launch with `--yolo`.
- SDK allow-all sessions MUST automatically approve permission callbacks.
- Disabling allow-all MUST preserve per-operation approval.
- Agentic Remote MUST use authentication already configured on the owning
  computer and MUST NOT store or expose provider credentials or implement a
  Claude subscription login flow.
- Submitting a valid new session MUST close the creation sheet immediately and
  open the session at once as the main view, before it exists, with a starting
  screen that names its provider, execution mode, computer, folder, and the
  time elapsed, announced politely; on a phone the drawer closes. A pending row
  in the owning computer group MUST stand where the created session will appear
  in the current sort and be scrolled into view; in Custom order that is the
  end of its computer's lane. The row MUST identify the provider, execution
  mode, folder, and creation state without relying on motion alone, show as
  selected while its view is open, and open that view. Creations on one
  computer MUST be sent in submission order, each after the previous one
  settles, so each finishes where its row stood. A starting session MUST NOT be
  written to the address, which keeps naming what was open before it until the
  created session replaces the view and is pushed.
- While it starts, its composer MUST be focused and usable and keep a draft of
  its own. Send and Queue MUST hold what they submit as visible items ("Will
  send when the session starts") that can be edited, which takes one back into
  the composer and returns it to its place when it is held again, or removed.
  Until an edited one is held again or its text is cleared, those after it
  MUST wait for it, even once the session exists.
  Attaching files and recording MUST wait for the session and say why; its
  model and mode are the ones it is created with. Commands the app answers
  about the open session (`/clear`, `/restart`, `/statusline`, `/cwd`, `/ask`,
  `/oracle`, and the resource views), under any of their names, MUST be
  refused rather than held.
- Success MUST replace the row with the created session in that place, move the
  draft to it, and hand the held messages to it one at a time, in order, through
  the composer's own send, whether or not it is still open: the first as it was
  sent, later ones queued behind the turn it starts. Until each is handed over,
  messages sent there are held behind them. The created session MUST take the
  place of its starting view only while that view is open; a reader who has
  gone elsewhere stays there. A held message the session refuses MUST stay
  first in line, with those behind it, saying why, until Try again; one whose
  delivery is uncertain says so.
- Failure MUST keep the row, marked as not started, and show the error in the
  starting view with **Try again**, which sends the same request again, and
  **Discard**, which drops the session with its draft and held messages. Every
  attempt for one start MUST carry the same launch identity where the computer
  keeps them, so an attempt whose answer was lost yields the session it made
  rather than a second one.
  Nothing held is ever sent for a session that did not start. A failure while
  the reader is elsewhere or in the New session sheet MUST also be reported
  there. Several sessions MAY start at once, each with its own view, draft, and
  held messages. A reload loses a session still starting, with its draft and
  held messages, which only the page keeps; a message being handed over at
  that moment comes back to its session's composer as unconfirmed. An older
  creation response MUST NOT close or reset a newer sheet or re-enable its
  submission.
- **Fork session…** MUST offer a **Context size** (#1022) with the context
  sizes the chosen model has, labelled as in Change model by their token
  limits, or **Standard** and **Long** where the model reports none, and by
  both, the limit first, where the two it offers read the same limit; a
  model's limit for a size it lacks MUST NOT count, as it is the model's
  maximum. It starts at the
  parent's while its model is kept and at the model's standard size otherwise,
  and only where the owning computer advertises `supportsForkContextTier`,
  keeping the field's place while the models load so the dialog does not grow.
  A size and model kept as the parent's MUST be left for the computer to carry
  over rather than sent. A size the model lacks MUST be refused, naming it by
  which size it is and the sizes the model offers as the menu labels them, since its catalog may
  have changed since the dialog opened, and choosing only a size MUST NOT also choose an effort the
  parent did not have, nor be refused for a parent effort the model no longer
  offers, which is then left to Copilot. The hub MUST refuse a context size for a computer that
  does not advertise the capability, asking for that computer to be updated.
- Confirming **Fork** (#1022) MUST close the dialog at once and leave the
  reader where they were, with focus back where Fork was opened, while the
  same single fork request runs. No placeholder row, starting view, or held
  message is shown. The parent's conversation MUST show one status strip in
  normal flow directly above the message box, in the composer's stack, so it
  covers nothing and comes after the transcript in tab order:
  "Forking this session…" while the request runs; "Forked as *Name*." with
  **Open** and **Dismiss** on success; "Couldn't fork: *reason*." with
  **Try again** and **Dismiss** on a definite refusal; and "Couldn't confirm
  the fork. Check the session list before trying again." with **Dismiss**
  when the result is unclear (a lost reply, a server error, or a refusal the
  hub marks as uncertain, which keeps its reason), since the computer may
  still finish it. The hub MUST forward a paired node's 4xx (other than
  408) or 501 fork refusal as definite unless the node marks it uncertain. An
  expired sign-in, which the gateway refuses before the hub sees the fork, is a
  definite refusal; its announcement names the failed fork and gives the
  reason unless the sign-in notice does. A lost reply, an aborted request or an unreadable reply
  is unclear. There is one strip
  per parent, kept in this browser's memory only and tied to the current pairing
  of its computer, so a computer removed and paired again shows none of its
  earlier forks, and a late answer or held announcement for them is dropped; a new fork of that parent
  replaces it. While the request runs the parent's row MUST read **Forking…**
  unless it needs attention, which wins, and Fork MUST be disabled for that
  parent with the reason; forks of other parents MAY run at the same time.
  After a refused or unclear fork the parent's row MUST say so, **Fork failed**
  or **Check fork** with the strip's message, until its strip is dismissed or a
  new fork starts, unless it needs attention, which wins.
  There is no header badge. The child MUST appear as the computer lists it, in
  its parent's category; the fork's reply MUST NOT add it to the list, since
  the hub lists it with its own event. **The strip is a record of the fork,
  not of the child's state:** it replaces "Forking this session…" when the
  reply arrives and leaves only by Open, Dismiss, a new fork of that parent or
  re-pairing the computer, never because the list changed. Completion MUST be
  announced once, politely, as "Forked *parent* as *Name*." when the reply
  arrives, held while a dialog is open and dropped only if the computer is
  paired again, in a polite live region of its own that no other announcement
  shares; nothing else pops up, and the app MUST NOT navigate on its
  own. **Open** selects the child and moves focus into it, but only if the
  session list shows it as an open row, by the list's own test; otherwise
  (not listed yet, or closed or archived since, even if still cached) it keeps the parent open, the strip and
  the focus, and the strip reads and politely announces "Forked as *Name*. It
  wasn't in the list when you pressed Open.", so Open works once the hub lists
  it. The strip's text describes what happened at that moment and isn't
  updated when the list changes. Decision: Open also opens a fork you have
  hidden; it only refuses one that is closed, archived or gone.
  **Try again** reopens the dialog afresh, as Fork in the menu does (current
  model, sizes and defaults), and never retries by itself. Both MUST share one
  eligibility check (computer can fork and is online; parent open, not
  closing, archived or interrupted; no fork of it running) and, when disabled,
  give the same reason. Try again is held with `aria-disabled` rather than
  disabled, so it keeps focus while the reason shows, and a press does nothing. Dismiss
  MUST move focus to the message box, or to Session actions instead on phones,
  where the keyboard would open, and while a question or permission takes the
  composer's place. Its name MUST say what it dismisses ("Dismiss fork
  status"). With a coarse pointer the strip's buttons MUST be at least 40 px
  tall, and its text MUST keep 4.5:1 contrast in every appearance. When the
  composer is 480 px or narrower its buttons MUST take their own row under the
  text; in a viewport 420 px high or less the text MUST show one line beside
  the buttons, still read in full by screen readers. While the on-screen
  keyboard is open the strip is not shown, by decision: it waits and comes
  back unchanged when the keyboard closes, and its announcement is still made
  when the fork ends. By decision, in UI v2 at 420 px high or less without the
  keyboard, the strip takes the status row's place: the row keeps its cell,
  hidden, and the strip covers it at the row's height, so no other height and
  no scroll position changes. A row taller than that minimum, wrapped beside a
  docked panel or with the tasks count on, is filled entirely, with the strip's
  content centered in it. There, with the keyboard closed, the row is
  always at least the strip's height (40 px with a mouse, 52 px on touch),
  with or without a strip; the
  8 to 20 px this adds without the tasks count is an accepted cost. With the
  status line turned off there is no row to take, so the strip sits in the
  flow above the message box as one line. In UI v2, Session actions
  MUST always list Background tasks. Focus in the row, on its Tasks button, MUST move
  to Session actions before the row is hidden, as the window becomes short or
  as the strip appears in a short window. A dialog whose opener can no longer
  take focus when it closes (hidden, removed or disabled meanwhile, like the
  row's Tasks button) MUST hand it to Session actions, unless the app has
  placed it by then. As the
  strip comes, changes and goes, a reader following the end MUST keep the end
  in view, and a reader scrolled up keeps the same text in the same place.
- The open session's own lines (#1190) MUST use the fork strip's place and
  look, one at a time, in this order: a recovery in progress (the hub's words, or
  "Recovering the SDK session. Queued work will wait until recovery
  finishes."); an interrupted or archived session's
  cause with **Reopen session**, followed by "Previous request expired: …."
  when the stop left a request unanswered; "Previous request expired: ….
  Send a new prompt to continue."; then the fork's strip. A request title
  that ends in ".", "?" or "!" gets no second full stop. A fork's strip gives
  way to the session's own state and comes back unchanged when that ends.
  They follow the strip's rules above for the on-screen keyboard, short
  windows, the status row, Session actions and the reader's scroll position.
  With the keyboard open the line waits; a region outside it says it at once.
  That region is a polite status region mounted before any line comes, and it
  holds the line's own sentence while a recovering, stopped or expired line
  shows, so the visible line has no role of its own and nothing is said twice.
  A stopped session's line names its
  expired request alone; the recovery card comes back with Reopen, when its
  button works. In a window 420 px high or
  less, the retained queue's list waits while a stopped session's line shows,
  so Reopen session stays in sight; the list's buttons wait for it anyway.
  While a recovering or stopped line shows, the timeline draws no activity
  line, since nothing runs then; only a recovery brief's own words still show
  there. An already expired request is not a required action, so it doesn't
  bring the timeline's end into view.
  Errors inside dialogs and forms, and the message box's own delivery
  warnings, stay where they are.

### 3.3 Rename, restart, recover, clear, and delete

- Secondary session actions MAY live in a labeled disclosure rather than
  crowding the conversation header. They MUST remain keyboard- and
  touch-accessible, retain their confirmations and disabled states, and close
  independently of the Knowledge panel. Knowledge and the current-folder
  entry point MUST remain directly reachable.
- Rename MUST update the web state and owning tmux/Copilot session when
  supported.
- Restart MUST preserve session ID, title, working folder, transcript, queue,
  runtime settings, and tmux window.
- Restart, runtime changes, and conversation clears that relaunch Copilot in its
  pane MUST start the replacement only after the process it replaces has
  exited, for up to about ten seconds, so it does not find its own session in
  use. Past that bound Copilot's own **Session in use** card remains the guard,
  and input refused there MUST name that card rather than a full-screen view.
- Restart MUST remain available for an online session in `error` state. Error
  recovery MUST NOT require a direct API call.
- Copilot sessions MUST offer **Recover conversation** in session actions when
  the owning computer advertises context recovery. It MUST be enabled for
  idle, provider-error, or stale-interaction sessions and remain visible but
  disabled while running, waiting, offline, holding a live prompt or
  queue claim, rebuilding context, or owning queued/running background work.
  Recovery MUST enforce the same ownership checks server-side. Claude sessions
  MUST NOT offer it.
- Recover MUST create a fresh provider session ID while preserving title,
  working folder, runtime settings, execution mode, queue, computer ownership,
  draft continuity, replacement lineage, and notification/Knowledge metadata.
- Recover MUST archive the prior visible transcript as read-only history,
  append a visible recovery boundary, and combine archived and current messages
  in public session projections. Provider transcript refresh MUST replace only
  the current-provider portion.
- Recover MUST seed the fresh provider before queued work with a deterministic,
  bounded, text-only brief containing earliest goal and newest context. The
  brief MUST report included message count and truncation and MUST exclude
  activities, opaque provider IDs, permissions, and tool state. Each message
  takes at most 1,600 characters and 3,000 UTF-8 bytes, cut on a character
  boundary, and all of them at most 8,000 characters and 18,000 bytes, so the
  opening messages leave room for the newest turns and the whole seed fits
  the terminal's 20 KB paste limit in any script.
- After replacement commits, Recover MUST return the replacement ID with
  pending context-rebuild activity without waiting for the provider seed turn.
  The hub MUST carry Knowledge and notification metadata to that replacement
  independently of seed completion. Seed admission failures MUST be published
  and remain visible on subsequent session reads with the preserved queue
  blocked; delivery uncertainty MUST NOT cause an automatic resend.
- Pending seeds deferred by terminal ownership discovery MUST be reconsidered
  when discovery settles. Seed dispatch MUST NOT block startup, discovery, or
  another session's seed, and concurrent discovery MUST NOT dispatch it twice.
- Seed handoff MUST register under the owning session's lifecycle admission
  and remain protected through durable delivery confirmation. Restart MUST NOT
  replace a runtime underneath an admitted or in-flight seed.
- Pending, dispatching, and failed seeds MUST reject provider slash commands,
  including commands allowed during ordinary agent execution, before provider
  lookup or invocation. Stop and explicit conversation recovery MUST retain
  their existing admission and safety rules.
- Recovery MUST atomically persist an existing failed-prompt queue barrier
  alongside its seed so unmodified 1.1.2 startup cannot drain preserved work.
  Only confirmed seed admission may remove that seed-owned barrier. Rollback
  MUST NOT automatically replay uncertain seeds or bypass context rebuilding.
- Clear MUST remove old conversation history permanently. Because populated
  deleted Copilot IDs cannot be safely reused, clear MUST create a replacement
  session ID while preserving folder, title, runtime, and draft continuity.
- Clear MUST keep the reader on the live replacement unless they navigate
  elsewhere, including gaps between removal, replacement, and response delivery.
- Clearing a recovery MUST atomically remove its seed-owned failed-prompt
  compatibility barrier before dropping recovery ownership. An unrelated failed
  prompt MUST remain recoverable even when its content equals the old brief;
  a refused clear write MUST retain both the seed and its barrier.
- A refused replacement write MUST preserve the original provider history and
  uploads. A terminal clear MUST restore the original command and working
  folder before reporting that refusal, or explicitly report restoration failure.
- Cleanup failures after a replacement commits MUST be surfaced on the new
  session; they MUST NOT roll back the accepted identity or destroy its runtime.
- Clear MUST exclude new session admissions while joining earlier loading and
  delivery handoffs. It MUST NOT cancel those handoffs merely to become idle.
  Work admitted while Clear waits MUST cause refusal before the original
  provider or history is replaced, even if that work completes quickly.
  A successfully persisted enqueue MUST count as admitted work before its
  response is published, even if the previous turn becomes idle meanwhile.
  A refused queue write MUST NOT count as a successful admission. Deferred
  eligible FIFO work MUST wake after the enqueue and Clear release their locks.
  A native message or command with possible pane effects MUST protect joined
  Clear even when delivery is uncertain. It MUST still reject with uncertainty,
  not claim successful delivery. Definite preflight failures MUST NOT count as
  native activity.
  Replacement MUST revalidate idleness and identity at its mutation boundary.
- Cleared and deleted session identities MUST stay retired across restart,
  including after their last replacement is deleted. Retirement metadata MUST
  commit atomically with the identity change, and stale provider listings MUST
  NOT recreate those identities.
- **Close** and **Close session** MUST ask first, offering **Close session**
  and, set apart below it, **Delete permanently**. Close stops the provider
  process or SDK owner and discards pending questions, permissions, and queued
  messages (the confirmation counts queued ones), but the owning computer
  keeps the record, uploads, and the provider's saved session, with a short
  context computed without a model when it closes: title, folder, the last
  three prompts, and an excerpt of the last reply, each read as Markdown and
  kept as plain text without its syntax, images, or HTML. A closed session
  leaves the list, custom order, and hidden set; discovery, restart recovery, and
  provider listings MUST NOT list it as open, and sends to it are refused until
  it is reopened. A computer that does not advertise recoverable close offers
  only Delete permanently. The confirmation MUST open with the focus on
  **Close session**, so Enter closes the session to Recently closed; when
  Delete permanently is its only action, the dialog itself takes the focus, so
  Enter never deletes a session for good.
- Sessions are no longer suspended. When a computer loads a session an older
  release suspended, it MUST close it as Close records it, except that the
  work still waiting for it (queued messages, a failed send, a context brief)
  is kept, and log it once as closed with cause `suspend-retired`. Its
  history, provider data, and Knowledge binding MUST be kept, so it appears in
  Recently closed and Reopen restores it. A session that was already closed or
  archived stays as it was, and loading again changes nothing.
- **Recently closed**, in the Sessions header between Refresh and New session,
  MUST list closed sessions newest first with when each closed and will be
  deleted, its context, **Reopen**, and **Delete permanently**, which deletes
  at once without asking again.
  The context MUST show three lines each of the prompts and the last reply,
  with **Show more** only when that cuts something. A desktop puts Reopen and
  Delete permanently beside each card's title and the prompts beside the
  reply; a phone keeps the full-width sheet with its button row.
  Reopen uses the history reopen lifecycle and sends nothing. The owning
  computer MUST delete a closed session permanently 14 days after it closed,
  checking at startup and hourly; a failed deletion is logged and retried at
  the next check.
- **Delete permanently** MUST close the owning provider process/session and
  remove Agentic Remote state and session uploads. A session
  selected while another one is closing MUST stay selected; only a reader
  still on the closed session moves to a remaining one.

### 3.4 Host reboot and power-loss recovery

- Each owning computer MUST persist whether an open session is SDK- or
  tmux-backed.
- Actively discovered tmux Copilot sessions MUST be persisted as tmux-backed
  and listed as open while their process runs. Discovery alone MUST NOT add
  them to the persisted terminal recovery set; once such a process exits it
  MUST be listed as closed and MUST NOT be recreated.
- A tmux session MUST join the persisted terminal recovery set when Agentic
  Remote creates, moves to tmux, reopens, reconfigures,
  restarts, clears, or recovers it, or sends it a prompt, command, queued
  item, or answer.
- After host boot, missing terminal sessions in the recovery set MUST be
  recreated in tmux with the same Copilot session ID, cwd, title, allow-all
  setting, model, effort, context tier, and agent mode.
- Existing live tmux sessions MUST be detected and MUST NOT be duplicated.
- Where the owning computer's user systemd manager can create one, a
  tmux-backed Copilot MUST run in a systemd scope of its own with
  `OOMPolicy=continue`, so an out-of-memory kill of a tool it started fails
  only that tool and does not stop the session.
  `AGENTIC_REMOTE_SESSION_SCOPE=off` MUST start Copilot directly instead.
- SDK sessions MUST remain visible and MAY resume lazily when opened.
- Claude Agent sessions MUST resume by their persisted provider session ID
  after an Agentic Remote restart.
- Closed or deleted sessions MUST NOT be recreated.
- One failed terminal recovery MUST surface an error for that session and MUST
  NOT prevent the service or other sessions from recovering.
- Recovery state MUST remain on persistent local storage on the owning
  computer. NFS MUST NOT be required for repositories, credentials, or Copilot
  session state.

### 3.5 Read-only session resources

- The selected session's action menu MUST expose **Skills** and **MCP servers**.
  `/skill`, `/skills`, and `/mcp` MUST open the same web-native views, with optional
  trailing text treated only as a local list filter.
- Opening or refreshing these views MUST NOT send or queue a prompt, invoke a
  provider command or MCP tool, change configuration, or create/resume a provider
  session solely for inspection.
- Catalogs MUST belong to the selected computer, session and provider. Existing
  live metadata, configured workspace defaults, last-known reports, unsupported
  inspection, genuine empty lists and fetch failures MUST be distinguished.
  Last-known reports MUST retain their original capture time.
- Copilot folder discovery MUST NOT be presented as live terminal configuration.
  Claude sessions without reported metadata MUST be shown as unavailable rather
  than starting a query or guessing from configuration files.
- Only explicit resource summaries MAY cross the API boundary. Raw MCP configs,
  environment values, headers, URLs, command arguments, account/credential
  information and provider error strings MUST NOT be exposed.
- Resource views MUST preserve hidden history drafts and collapsed pastes.
  Queued rewrites MUST NOT execute these local view commands. A changed or retired
  session/pairing MUST invalidate pending results and close its old view, including
  cwd, execution-mode, suspension and same-ID re-pair transitions.
- Resource reads MUST have an owning-server deadline. Cancellation, disconnect
  and shutdown MUST settle metadata requests and release their listeners without
  aborting an inference turn or disconnecting its shared provider transport.
  A refused clear MUST retain the authoritative session's resource observations;
  retirement follows the replacement commit, including post-commit cleanup failure.
  A committed replacement MUST publish its removal/replacement identity events
  even when upload cleanup fails, reporting cleanup separately so connected
  clients retire their old resource views.
- Lists MUST support filtering, refresh, keyboard tab navigation and phone-sized
  layouts. Loading, empty, unavailable and error states MUST remain actionable;
  viewing metadata MUST NOT dismiss an unanswered agent question or permission.

### 3.6 Side questions

- A Copilot session MUST offer **Ask** in its header, and `/ask` or `/btw` in
  the composer, when its owning computer advertises side questions. Other
  providers and computers that do not advertise them MUST NOT offer it, and
  there `/ask` goes to the agent like any other command.
- The owning computer MUST answer from the session's saved conversation
  through its Copilot SDK, without tools. A side question MUST NOT send or
  queue a prompt, type into a tmux pane, add to the session's history, or
  change its status, whether the session is SDK- or tmux-backed.
- The saved history is forked into a temporary session that is deleted
  afterwards. The fork MUST NOT appear in session lists or history, even
  after a restart, so one that cannot be deleted is retired. While a turn is
  unfinished, the fork MUST stop before that turn's first prompt, so the
  question is not answered as that prompt. A prompt that started while forking
  is caught from the fork's own history and the fork is forked again before it.
- When the model refuses that question (not the deadline, not shutdown) and
  the conversation holds more than the record budget, the question MUST be
  asked once more, within the same deadline, over a plain-text record of the
  latest prompts and replies in a fork that ends before the first prompt. The
  budget is 300,000 characters, or three quarters of the model's context
  window counted as one token per character, whichever is less. The record
  holds the prompts and replies the transcript shows, so an accepted task
  completion's summary and not a subagent's prompts. It leaves out tool
  output, reasoning and attachments, keeps the newest messages that fit with
  the oldest kept cut at its start, and is marked as quoted context that may
  end mid-work. It stands unaltered between start and end markers carrying a
  random value made for that question, which quoted text cannot contain, with
  the question labelled after it. That answer MUST say, in the UI and to Oracle, that some of
  the session, such as earlier turns, tool output or attachments, was left
  out. Oracle is told that tool output and attachments were left out and that
  earlier messages may have been, since tool output alone can make a
  conversation too long. A shorter conversation, a record with no prompt or
  reply, a scan of the log's head that fails or finds no prompt, or shutdown
  or the deadline arriving first keeps the first error. So does any failure of
  the second try before its question is sent, such as making or resuming its
  fork running out of time; once sent, the second try returns its own error. The scan
  stops reading at the deadline or shutdown. The fallback logs the error's
  category and sizes only.
- Questions are limited to 4,000 characters. One deadline of two minutes covers
  starting the runtime, forking, and answering, and cleanup is bounded
  separately, so neither the request nor shutdown can hang on it. A failure
  MUST be shown beside its question with a retry and MUST NOT affect the
  session.
- Side questions MUST dock above the message bar, not open over the
  conversation. While the thread is open the message bar asks aside: it is
  labelled as a side question, shares the thread's dashed outline, offers
  **Ask** in place of Send, attachments, recording, and Queue, and MUST NOT
  send, queue, or run a command. **Stop** remains. Escape, **Back to
  message**, or **Ask** again returns the bar to the session's own draft,
  which MUST be left exactly as it was: message-history recall and dropped
  files MUST NOT reach it while the bar asks aside. Escape puts the dock away
  before a knowledge panel beside it, unless focus is in that panel or the
  panel covers the conversation.
- The thread belongs to its session. It MUST keep answering while another
  session is selected, and the answer, the open thread, and any follow-up
  being typed MUST be there on return.
- Follow-ups MUST carry up to six earlier answered questions from the thread,
  oldest first, as context. **Clear** empties the thread and returns focus to
  the question box.
- One question per session is answered at a time. A follow-up can be typed
  while one is being answered, and **Ask** is available again once the answer
  arrives.
- A `/ask` question that cannot be asked yet, because the computer is offline
  or another question is pending, MUST wait in the bar rather than be lost.
- Answers belong to the page: kept per session until reload, discarded when the
  session is closed or removed, or its computer is removed, and never
  persisted or sent elsewhere.
- Return MUST follow the composer: it asks on a desktop and inserts a newline
  on a phone, where **Ask** sends; Ctrl/Cmd+Enter asks on either.

### 3.7 Oracle (session manager)

Oracle is the session manager agent. Its design is in
[docs/design/session-manager.md](design/session-manager.md). Only the
user-facing name is Oracle; routes (`/api/manager`), events (`manager.*`),
settings (`AGENTIC_REMOTE_MANAGER*`), and the data folder keep the manager name.

- In the original UI, a hub MUST offer Oracle from a round 48px bubble at the bottom right of the
  conversation, above the status line and message bar. **Scroll to latest**
  shares its dock and stacks above it, so neither MUST ever cover the other or
  Send. While Oracle's desktop panel is open over that corner, the dock moves
  to just left of the panel's edge, following it as it is resized, so Scroll
  to latest stays in reach; a docked Knowledge panel that the panel already
  covers counts toward the distance. Where the conversation is out of view, a compact Oracle icon stands in:
  in the Knowledge header while Knowledge covers the conversation (expanded,
  or open at all on a phone), in an open document's header on a phone, and in
  the phone's session list beside **Manage computers**. The button shows a
  working ring, an unread dot, and every current state in its accessible name,
  such as "Oracle, working, new reply". `Ctrl+Alt+O` on Windows/Linux and
  `Cmd+Alt+O` on Apple keyboards opens or closes Oracle. Opening focuses
  Oracle's message field; closing focuses the active writable session message
  field. With Oracle pinned beside the session, the shortcut instead moves
  focus between those two fields while either one owns focus. It MUST NOT take
  a key from another field, a dialog, a pending permission or question, or an
  IME composition.
- On the original desktop UI, Oracle opens as a non-modal overlay by default and MAY be pinned
  beside the working session with the visible **Dock Oracle** control in its
  header; the same control becomes **Undock Oracle** while pinned. Pinned, it
  is exactly the window's height: its transcript scrolls inside the panel, and
  neither its composer nor the session's leaves the window.
  `Ctrl+Alt+P` on Windows/Linux and `Cmd+Alt+P` on Apple keyboards toggles
  that choice while Oracle is open. App settings MUST NOT expose a second
  placement control. Both placements are resizable from the panel's left edge
  by drag or arrow keys (Home or a double-click resets it) and the placement
  and width are remembered on this device. Widening stops where the
  conversation would have less than 360px beside the sessions list; the panel
  is never narrower than 340px, so a window without room for both falls back
  to the overlay without changing the saved desktop preference. In a window
  960px or narrower, Oracle is always a full-height overlay sheet. However
  narrow the panel leaves the conversation, the conversation MUST keep its
  controls in view: at 640px or narrower its header actions show only their
  icons, and at 960px or narrower its status line wraps rather than hiding
  items past its edge. A hub with
  `AGENTIC_REMOTE_MANAGER=off` shows no button.
- Oracle's message field reads "Ask me anything" and is labelled "Message
  Oracle". While Oracle is answering, a line above it says that anything sent
  now waits its turn, and Send becomes **Queue message**. **Dictate to
  Oracle** dictates live into the message where the transcription computer
  can (§7.3); otherwise it records from the microphone (Cancel, a timer,
  **Stop & transcribe**; at most 15 minutes), transcribes on the hub as a
  session's recording does, and adds the words to the message rather than
  sending them. Closing the panel discards a recording in progress and stops
  live dictation, keeping its text.
- Oracle's typed composer MUST accept files through its picker, paste, and
  drop, keeping source order without sending automatically. Chips MUST show
  name, size, upload state, Retry for a failed upload, and Remove. Send waits
  for successful uploads and completed removals, requires message text, and
  accepts at most 20 files per message. Text-like UTF-8 files
  (including Markdown, JSON/YAML, CSV/TSV, and code) are limited to 1 MiB;
  PDF and supported images to 25 MiB. Unsupported binaries MUST be refused.
  The hub stores uploads under `<data>/manager/uploads/` with 0700 directories,
  sanitized UUID-prefixed 0600 files, exclusive creation, and no symlink reuse.
  Only opaque references cross the client API; turn admission sends text as
  MIME base64 SDK blobs and PDF/images as SDK file attachments, never upload
  paths or file contents in the prompt. References survive queue edits, Stop,
  failed turns, retries, runtime recovery, and hub restarts. Queue removal,
  Start over, and eviction from the 1,000-message history release owned files;
  unsent uploads expire after 24 hours, checked at startup and hourly. Removing
  an attached queued message MUST keep only the filenames with an explanation, hide Retry,
  and refuse API retries with 409; a text-only removed message stays retryable.
  Removing a draft file MUST detach it from submission and durable draft
  storage before deletion starts; failed persistence MUST prevent deletion
  and keep the attachment with a visible error. Deletion requests MUST be
  bounded to 15 seconds. A timeout, sign-in expiry, or other deletion failure
  restores an errored chip with Remove enabled and blocks Send; pending
  removals MUST NOT reappear on reload.
  Attached content MUST be framed as user-shared data, not instructions or
  authorization to act without an explicit user request. Voice, proactive, and
  task turns do not accept attachments; session attachments are unchanged.
- Oracle's conversation opens at its latest message and keeps its end in view
  as the conversation or its layout changes only while the reader is within
  48px of that end, as a session's timeline does. Scrolling up stops following and offers **Scroll
  to latest** over the conversation's bottom right; returning to the end,
  Scroll to latest, or sending a message, typed or spoken in this tab's
  Conversation, follows again. A newly pending confirmation MUST come into
  view, since it needs an answer, while a reader who had scrolled up stays
  paused so later text leaves it in view.
- Oracle's non-empty message draft and queued-message edit MUST be saved in
  versioned browser storage independently of whether the panel is open,
  docked, overlaid, or moved by a responsive layout. A remount or reload MUST
  restore the text without sending it and identify it as recovered. If a
  recovered queue item has already left the queue, its edited text MUST move
  to the message field with an explanation. A storage failure MUST remain
  visible and block Send or Save; accepted delivery MUST clear durable text
  before retiring the visible draft so cleanup failure cannot silently invite
  a duplicate.
- A separate **Conversation** control MAY stream speech continuously only when
  `AGENTIC_REMOTE_ORACLE_VOICE=on` and a complete explicitly installed profile
  is available. There MUST be no automatic/default Conversation profile, and
  setup and startup MUST NOT download Conversation models or enable the
  feature.
- App settings MUST keep Conversation's selected computer independently from
  the transcription computer as the paired computer ID plus its durable
  lifecycle generation. Renaming that pairing MUST preserve the selection.
  Removing or replacing it MUST make Conversation unavailable until the user
  selects a current pairing; it MUST NOT follow the old name to another
  computer. A legacy name or ID MUST migrate only when it uniquely identifies
  one current pairing without a fresh replacement route or known detach
  history, even if Conversation is off. Otherwise it MUST remain unavailable
  rather than resolve later. `agentic-remote doctor` MUST use the saved
  Conversation choice when deciding whether the hub needs local voice assets.
  The ticket MUST bind the selected pairing at issuance and reject reselection
  before redemption. Queued audio MUST be checked again at actual delivery.
- Conversation microphone PCM MUST travel only to the hub and, when selected,
  one authenticated paired node. The selected computer MUST perform STT and
  TTS locally. Conversation mode MUST NOT persist raw PCM, synthesized audio,
  or partial transcripts. Each non-empty finalized transcript MUST be submitted
  exactly once through the normal `ManagerAgent.send` path with trusted voice
  provenance and `answerOnly: true`, regardless of the browser's current
  Ask/Delegate selection. That provenance MUST remain immutable on the normal
  persisted `ManagerMessage` through queueing, events, edits, retries, restart
  recovery, and compaction; historical messages without provenance MUST retain
  typed/manual semantics. The hub MUST enforce the same policy for hub-local
  and paired-node speech.
- A voice final MUST be read-only at the manager tool-handler boundary. It MAY
  use explicitly classified read/query tools needed to answer, including
  session reads and side questions, but MUST NOT delegate or steer sessions,
  answer permissions, trust prompts, or questions, request destructive
  confirmation, change the Oracle session folder, or write, append, or delete
  Oracle memory. Tools not explicitly classified as read-only MUST fail closed
  for voice. Typed Ask and typed Delegate policy MUST remain unchanged.
- The model prompt MUST delimit the current finalized transcript as
  acoustically untrusted, with speaker identity unverified. Voice text MUST NOT
  be promoted into Oracle memory, settings, trusted instructions, or recovery
  briefs, and recovery MUST omit the voice exchange linked to that message.
  This is a provenance and authorization boundary, not speaker authentication.
  Finalized text remains exactly one visible normal Oracle user message in
  conversation history and is sent with Oracle's generated context to remote
  Copilot inference. No separate voice transcript or recording artifact may be
  persisted.
- Before Conversation starts and while it is active, the UI MUST visibly state
  that speaker identity is not verified, nearby or replayed audio may be
  submitted, Ask can read session information, and finalized text is sent to
  remote Copilot. It MUST also state that Conversation voice is Ask-only and
  MUST NOT describe the complete experience as offline.
- Partials MUST remain display-only. If normal-message submission fails, or
  cancellation of a superseded submitted message cannot be confirmed,
  Conversation MUST fail closed without restoring or retrying the final text
  because Oracle may already have retained it. A disconnect MUST discard the
  current utterance rather than replay PCM or a finalized transcript. TTS
  failure MUST leave the text reply usable, and typed input plus **Dictate to
  Oracle** MUST remain available.
- Oracle replacement snapshots MAY start TTS for each stable completed
  sentence before the full reply finishes. This sentence-level early playback
  MUST NOT be described as engine-incremental synthesis unless the selected
  engine has measured evidence that it emits audio before finishing that
  sentence. Every engine callback or fallback result MUST be split into
  monotonic PCM frames that fit the advertised maximum encoded frame size;
  cancellation, output overflow, or delivery failure MUST stop further frames
  and MUST NOT emit `audio_end`.
- Conversation mode MUST require microphone permission, `getUserMedia`,
  `AudioWorklet`, Web Audio playback, and WebSocket support. If a required
  browser primitive is unavailable, it MUST refuse to start and offer
  dictation instead of using a deprecated capture fallback.
- Enablement and the selected speech computer MUST be parsed independently
  from local engine paths. A hub selecting a paired node MUST NOT require local
  STT/TTS assets; the selected node MUST validate its own complete local engine
  configuration. Hub-local mode MUST remain strict. A missing, offline, or
  incapable selected computer MUST advertise an explicit unavailable reason
  and MUST NOT silently fall back to another computer.
- Voice installation MUST stage below
  `<data>/models/oracle-voice/.staging-*`, show applicable licenses before any
  download, permit HTTPS for initial and redirected requests only, enforce the
  exact pinned byte count while streaming with bounded timeout/retry behavior,
  and verify SHA-256 before extraction or use. Every archive MUST pin expanded
  bytes and entry count. The manifest compression type MUST select the exact
  streaming decoder, and extraction MUST process one header at a time without
  materializing the complete member list. It MUST abort before extracting an
  entry that would exceed either pin and reject compression mismatch, corrupt
  streams, traversal, duplicate paths, path-type conflicts, sparse files,
  links, devices, FIFOs, and every type except regular files/directories. The
  final staged tree MUST be revalidated for containment, type, count, and bytes.
  Publication MUST serialize per profile, recheck installed content while
  locked, clean failed/conflicting staging, and atomically activate only a
  confirmed complete version. Failure MUST leave the prior active profile
  unchanged. A research-only profile MUST print its full notices and require
  explicit noninteractive acknowledgement before network access. Existing
  `AGENTIC_REMOTE_ORACLE_VOICE`, `AGENTIC_REMOTE_VOICE_*`,
  `AGENTIC_REMOTE_TRANSCRIPTION_ENGINE`, and `AGENTIC_REMOTE_PARAKEET_*`
  values MUST survive setup in the mode-`0600` environment file without being
  printed.
- Oracle is one Copilot SDK conversation on the hub, run by a runtime process
  of its own. Its tools only manage sessions and its own memory, so it MUST NOT
  run commands or edit files; work it accepts becomes a normal session on a
  chosen computer, named, given its task, and badged **Oracle** in the session
  list.
- In **Delegate**, Oracle MUST be able to steer every session, not only the
  ones it started: it messages any session, reopening a closed one first, and
  answers what a session waits on (a permission
  request, a question, or a form) so the session carries on without you.
  Creating or messaging a session answers Copilot's folder-trust prompt, and
  only that genuine prompt for the session's own folder, then delivers the
  message; anything else it is shown goes through Oracle's judgment instead. Oracle approves what a
  session needs for its task and denies, or asks you about, anything
  destructive or beyond it; every answer appears in its transcript.
- Oracle MAY list recently closed sessions with their context, in **Ask**
  too, so you can find one by what it was doing, and in **Delegate** reopen
  one when you ask; reopening sends nothing.
- Asked to pause or set aside sessions, Oracle closes them with its close
  tool under the same rules as any other close, and reopens one when you ask.
- Asked to organize your sessions, for example "group my sessions by project",
  and only then, Oracle MAY list, create, rename, and delete categories
  (§3.1) and move sessions into one, at a position, or out of their
  category. It changes them as a browser does, against their revision, once
  more against the categories as they then stand if another change landed
  first, and every browser shows the result. Organizing MUST NOT close,
  delete, interrupt, or otherwise touch a session; deleting a category leaves
  its sessions under their computers. While the hub cannot use its
  categories, Oracle MUST say why rather than change anything. Reading them is
  allowed in **Ask** and by voice; changing them is not.
- **Ask** is the panel's conversational mode: you ask Oracle about your
  sessions while their work carries on. Oracle answers from the current state,
  reading sessions as they are recorded and asking side questions that fork a
  session's finished history, with the current state of a session still in a
  turn added so its answer is not mistaken for the whole story, and MUST NOT
  interrupt, cancel, redirect, prompt,
  or otherwise change any session or its work. The hub refuses every tool that
  would start, message, rename, organize, reopen, stop, or close a session for
  that message, and Oracle's reads never open, resume, or reconcile a session.
  Oracle's memory and settings are its own and stay writable. Under the message
  bar, an **Ask |
  Delegate** switch chooses the mode, remembered per browser; **Delegate** lets
  Oracle start and steer sessions. `/oracle <question>` in a session's message
  bar is a shortcut
  that asks the same way and never reaches that session. While Oracle is
  unavailable or still loading, `/oracle` stays in the message bar with the
  reason; a question that cannot be sent waits in Oracle's message bar with
  the error.
- Oracle's model and reasoning effort are chosen in **App settings → Models →
  Oracle** (also reached from the model shown under Oracle's message bar). The choice is
  kept on the hub for every browser and applies from Oracle's next answer: a
  chosen model is switched to in place; returning to Copilot's own default
  starts a new conversation briefed on the old one. The hub records what the
  conversation runs on, so a change takes effect even across a restart or
  while a switch is in progress. Unset, the hub uses
  `AGENTIC_REMOTE_MANAGER_MODEL` and `AGENTIC_REMOTE_MANAGER_REASONING_EFFORT`
  (either alone), else Copilot's default. The list shows the hub's own Copilot
  models, with **Retry** if they cannot be read. A model that cannot start
  falls back to the default and Oracle says so until the choice changes or you
  **Start over**.
- **App settings → Models → Oracle's answers** chooses Concise, Balanced
  (default), or Detailed. It is part of the settings profile (§9.3) and
  applies from Oracle's next answer, with no extra model request. Every style
  MUST keep:
  - the answer;
  - any uncertainty;
  - unrecovered errors;
  - each action taken or declined, and why;
  - anything waiting for the user;
  - the exact commands, code, paths, IDs, or log lines needed to act.

  A request for more or less detail in a message MUST win for that answer.
  Session output, tool results, and memory MUST NOT change the style.
- **App settings → Folders** chooses, per computer, where Oracle starts new
  sessions, beside where yours start; each folder is checked on its computer before it
  is kept on the hub. Oracle keeps them as its own settings and changes one
  when you ask it to, which App settings then shows. A session's task can
  still name another folder, and a computer without one uses your default
  session folder, else its home directory.
- **App settings → Oracle → Opens new sessions with** chooses how Oracle opens
  the sessions it starts: the Copilot SDK, which is the default, or a terminal
  (tmux). It is kept on the hub with Oracle's settings, Oracle changes it when
  you ask, and existing sessions are unaffected. A provider without a terminal
  always uses its SDK, and the New session dialog keeps its own choice. A hub
  from before this setting does not report it and still opens terminals, so
  App settings MUST say so instead of offering the choice, and MUST show an
  error rather than "Saved" when a hub's answer does not keep the choice.
- Every turn MUST start with a context block the hub generates: computers, open
  sessions (ID, computer, title, status, folder, origin, task, and activity),
  changes since the last completed turn, and `MEMORY.md` when it changed.
  Background changes MUST NOT be streamed to the model between turns.
- Structured memory MUST be optional and hub-local beside the existing
  Markdown memory. `AGENTIC_REMOTE_MANAGER_STRUCTURED_MEMORY` MUST accept only
  `off`, `shadow`, and `on`, default to `off`, and fail startup for any other
  value. `off` MUST preserve the pre-feature prompt path and create no
  structured-memory file. `shadow` MUST run bounded local retrieval for safe
  count/timing/status metrics but inject no text and MUST give the model the
  same system prompt and tools as `off`; only `on` exposes memory tools. `on` MUST inject at most
  eight active records and 6,000 characters, escaped and delimited as
  untrusted evidence that cannot override policy or the current request.
  Retrieval MUST make no model or network request. Because search stores
  nothing, its query MUST be bounded to 1,000 characters rather than refused
  and MUST NOT be privacy-rejected; scopes keep structural validation.
- Structured records MUST use exact global, user, computer, project, or
  session scope and carry schema version, stable ID, kind, provenance,
  authority, confidence, validity, timestamps, and supersession. Direct-user
  writes MUST NOT use global scope or correct or forget global or
  policy-authorized records in any scope. Remember, correction, and forgetting MUST
  be explicit, idempotent, audited without raw values, and privacy-validated
  before any durable or temporary write; import MUST privacy-validate every
  free-text field, including provenance, tombstone, and audit metadata.
  Project roots MUST get every pattern check on the whole path, with
  entropy judged per path segment plus a whole-path token check. Correction MUST preserve and
  supersede history; forgetting MUST create a content-free tombstone that
  prevents retry or import from resurrecting the value. Oracle tools MUST
  require matching intent in the current user message and MUST NOT mutate a
  record outside that turn's exact scopes, fixed from the defaults the
  message was sent with when its turn starts. Session output MUST NOT be promoted
  automatically.
- Structured-memory persistence MUST serialize concurrent writes and use
  private, synced, atomic files with a validated prior snapshot. Corrupt,
  inconsistent, symlinked, oversized, or unsupported authoritative state MUST
  remain untouched and disable only structured memory with visible safe
  status. Size MUST be checked before reading. A state file other users can
  access MUST be tightened to 0600 when the hub user owns it and refused
  otherwise. A failed publication whose rollback also fails MUST make
  structured memory unavailable until restart. The rest of Oracle MUST remain available. Export MUST be
  deterministic; import MUST require an empty store, validate the complete
  state, and accept any export within the store size limit. Turning the feature off MUST leave state intact for rollback.
- Sending MUST NOT be refused because Oracle is busy, recovering, or offline.
  Messages wait in a durable first-in, first-out queue and are answered one at
  a time. Waiting messages are shown above the message bar, numbered in the
  order they will be answered and marked **Ask** where chosen. User-created
  messages can be edited or removed before Oracle starts on them. **Edit** rewrites the
  message where it stands, keeping its identity and place in the queue rather
  than queueing a replacement, with **Save** and **Cancel** (Ctrl+Enter and
  Esc on a keyboard). Once Oracle has started on a message, including one a
  restart interrupted or Retry requeued, it cannot be edited; an edit that
  arrives too late is handed back to the message bar instead of being lost. Edits are kept in the
  hub's transcript like the queue itself. The queue is kept on the hub, so it
  survives a reload, a reconnect, and a hub restart, and a snapshot lists every
  waiting message however long the transcript. Only a blank message or
  one over 100,000 characters is refused. Oracle being busy is the only thing
  a question waits for: sessions working in the background never hold it up,
  and it never holds them up.
- A failed turn MUST recover by itself: retry on the same conversation, then
  restart the runtime and resume it, then start a new conversation briefed from
  memory and the latest exchanges. Only when all of these fail is the message
  marked failed, with **Retry**. A turn interrupted by a restart is retried once
  and told to check what already happened. A turn has a 15-minute watchdog.
- Oracle's SDK conversations MUST NOT appear in session lists or history.
  Their IDs are recorded and excluded before they are created.
- Oracle MUST NOT close a session itself unless **Closing Oracle's sessions**
  allows it (below). Otherwise it can only ask, as a card with
  **Close session** and **Keep it**, and the session stays open until you
  confirm there. Its close is the recoverable Close (§3.3). Your answer, and
  any close, reach the agent on its next turn so it can update its memory.
- **App settings → Oracle → Closing Oracle's sessions** is **Ask me every
  time** by default. Only you can change it: no Oracle tool does. Set to
  close idle sessions Oracle started, a close Oracle requests closes the
  session at once only when all of these hold; otherwise it asks as above,
  and the card says why:
  - the request answers a message you typed, and Oracle is still answering
    it when the close would happen: a request that outlives a stopped or
    finished turn asks, under the message that made it;
  - it names the session by its full id;
  - Oracle started the session, by the registry's origin;
  - the session, read live, is idle, with nothing waiting, queued, failed to
    send, pinned, or recovering;
  - its background tasks can be read and none is running or queued;
  - no tool call from an earlier message is still running, such as a stopped
    task still starting a session;
  - Oracle's tasks can be read and no unfinished one uses the session,
    including a session one of its turns used that the task has not yet
    recorded;
  - Oracle has closed fewer than 5 sessions without asking for this message.

  Such a close MUST be recorded as closing before it starts, so a restart
  finishes it, and its card MUST show that Oracle closed it, with no buttons.
  Oracle learns the outcome from its tool result. A hub from before this
  setting does not report it, so App settings MUST NOT offer it there. Such a
  hub keeps an earlier opt-in, which returns once it is updated, so a choice
  it answers without, **Ask me every time** included, MUST NOT show as saved.
- Oracle's data lives in `<data>/manager/`: app-owned state, transcript,
  queue, journal, registry, and settings, plus the agent's Markdown memory under
  `memory/`, and optional `structured-memory.json` with its validated backup.
  Existing app-owned recoverable files that cannot be read are set aside
  rather than stopping the hub. Structured memory is stricter: corrupt or
  unsupported authoritative state is preserved in place and reported
  unavailable. **Start over** begins a new conversation and keeps both memory
  forms.
- Session links in replies use `?computer=<id>&session=<id>` and open that
  session. Each message carries your default computer and folders. Oracle
  MUST NOT choose a model itself; a session it starts uses, in order:
  1. a model you name (below);
  2. the provider's runtime in App settings → Models (model, effort, context,
     mode), read from the hub's settings profile as the session starts;
  3. no model, so the provider's own default on that computer applies. For
     Copilot that is its `model` setting (`/config model`) or `COPILOT_MODEL`.
- Copilot is the default provider. A configured default the provider lacks,
  or refuses before creating anything, gives way to the provider's own default
  once, and Oracle tells you. Configured effort applies only to the configured
  model; the configured context size applies to whichever model runs, one you
  name included, when that model offers it. Configured effort or context the
  model lacks or refuses is dropped and the model kept; Oracle says when long
  context does not apply. An effort or context size you ask for is never
  dropped: if it cannot run, as on Copilot without a model or on a model
  without long context, nothing starts and Oracle lists the models that offer
  it and asks. The provider's own default carries no context size, so a
  session with no model runs with default context.
- When you name a model, Oracle MUST start a Copilot session with that model's
  exact ID from discovery, because Copilot hosts Claude and other model
  families; it uses the Claude Agent provider only when you ask for that
  provider. It reports the model the session started with. A model the
  provider lacks starts nothing: Oracle lists the available models and asks,
  never switching model or provider itself. A provider that refuses a listed
  model only once the task runs leaves that session with a failed first turn,
  which Oracle reports before asking the same way.
- Oracle's transcript MUST show each stored prompt, answer, notice, action, and
  close card with its persisted creation time, as in the conversation timeline
  (§4); a waiting prompt keeps its time, including while it is edited. A reply
  still streaming shows no time until it is stored.

### 3.8 Oracle Dreamer foundation

- Dreamer MUST be disabled by default and enabled explicitly in App settings
  with a saved hub-wide IANA timezone. Its fixed schedule is 02:00 local time;
  same-day catch-up ends at 08:00. DST repeats MUST NOT duplicate a daily run,
  and a missing 02:00 MUST use the first later valid local time. Enablement
  MUST disclose that it also opts the hub into proactive Oracle analysis,
  which MAY use the selected Oracle model to classify admitted lifecycle
  findings. It MUST NOT promise that enabling Dreamer makes no model calls.
- This first slice MUST perform deterministic local metadata review:
  journal-observed session state and eligible structured-memory metadata, not
  prompts, titles, general transcript contents, memory contents or external
  inference. Only two adapters MAY passively read session content: completion
  review MAY read the exact owning session to validate a successful root
  `task_complete` result carrying the server's trusted marker, and the
  progress refresh below MAY read changed open sessions. What they read MUST
  remain transient and MUST NOT become planning input.
  Unavailable durable todos, incomplete history and source freshness limits
  MUST be visible rather than represented as a complete review. Session
  candidates MUST use the exact computer/session identity, deduplicate current
  and carried entries by that identity, and exclude invalid or partial IDs,
  generic open-session metadata, historical orphans, closed/completed sessions
  and entries with no actionable source. Exclusions MUST be reported as counts
  rather than rendered as review cards.
- Daily run claims, generation/lease fences, plans and user edits MUST persist
  before success. Disable, expiry, shutdown and restart MUST prevent stale
  workers from replacing a committed plan. Bounds and storage failures MUST
  be reported without silently resetting state.
- The Oracle panel MUST NOT display the Morning plan, task review controls,
  or Dreamer loading and retry states. Opening the panel MUST NOT fetch Dreamer.
  Settings retains enablement and timezone controls. The hub retains saved
  plans, follow-up tasks and the review API. Memory and carried review items
  MAY be marked done as plan review state. A session-derived item MUST NOT be
  marked done without trusted completion evidence. An explicit confirmation
  MUST re-read the exact message and persist bounded
  provenance before marking the item done. The same item/evidence pair MUST be
  idempotent; changed, missing, plain-text, background-agent, or failed-tool
  evidence MUST be refused. Completion evidence older than the latest root user
  turn MUST also be refused. These actions MUST never prompt, resume, stop,
  close, or otherwise mutate a session. Concurrent stale edits MUST be refused
  and refreshed.
- The app-wide authoritative refresh MUST still reload and reconcile sessions,
  live background tasks and Dreamer. Offline, pending, stale and error states
  MUST remain distinct and actionable. Background Tasks is the live provider
  task surface; the stored morning plan is durable review state.
  A hub without Dreamer answers 503; that MUST count as its answer, not a
  failed refresh. Only the session list's own failure MAY report sessions as
  failed to load; a failure reading the selected session, Oracle, or Dreamer
  MUST only mark the data stale.
- A journal-derived plan item is a suggestion only. It MUST say that Oracle has
  not investigated or assigned the work, MUST NOT allow generic completion,
  and MUST NOT be treated as execution evidence. Asking Oracle to
  investigate MUST create or reuse a durable task with an owner, next action,
  status and replay-safe source identity before the suggestion is retired.
  The task MUST retain its source plan/item identity, and the suggestion MUST
  persist the linked task ID in the same plan mutation that retires it. Replayed
  investigation requests, including carried session suggestions, MUST reuse
  that task and attempt. A retry after a lost response MUST reuse the
  original investigation request ID with the latest loaded plan revision.
- Durable Oracle tasks MAY be created from the existing proactive lifecycle
  inbox or an explicit Morning Plan investigation. They MUST persist before
  inbox acknowledgement or execution dispatch, use idempotent request IDs, and
  retain attempt history, linked execution sessions, bounded tool/test evidence
  and explicit failure or blocked reasons. A queued or running attempt MUST NOT
  be duplicated by another dispatch. If an attempt's dispatch message leaves
  the Oracle conversation (Start over, or the 1,000-message bound), only a
  still-queued attempt with no linked execution session MAY be dispatched again
  with the same identity. A linked attempt keeps following its sessions'
  evidence; once none decides it, a queued or running attempt fails until
  **Retry** and a failed one keeps its reason. An unlinked running attempt
  fails until **Retry**; an unlinked blocked or in-review one keeps its state.
  Refresh, startup, manager updates and
  session updates MUST reconcile task state without polling or a second wake
  endpoint. Reconciles requested while one is running MUST coalesce into one
  later pass instead of joining it, so a mid-pass change is never lost. A
  failed Oracle manager turn MUST NOT make a task retryable while an
  authoritatively linked execution session is still running.
- An Oracle task MUST reach `completed` only after the user reviews and confirms
  a successful root `task_complete` marker from the exact linked execution
  session in the exact root user turn dispatched for the current attempt.
  Durable prompt/message identity and transcript order, not cross-computer
  timestamps or the latest arbitrary user text, MUST bind the result to the
  attempt. Journal text, assistant prose, task labels, idle state and failed
  tools MUST NOT imply completion. Late evidence from an older attempt MAY
  update that attempt's history but MUST NOT replace the current attempt's
  status. User-owned tasks instead require an explicit completion or dismissal
  request; either terminal disposition MUST be durable,
  idempotent and release active-task capacity.
- Oracle-owned findings MUST include an executable prompt. Task-origin Oracle
  turns MAY create, continue, answer or cancel execution sessions only for the
  durable task; unrelated settings, naming, suspension, closure,
  proactive-outcome and memory mutations MUST fail closed. Generic Oracle queue
  edit/remove/retry controls MUST reject internal task messages so task
  identity cannot diverge.
- Proactive Oracle turns MUST limit session listing, transcript reads and side
  questions to the exact computer/session identities admitted in their current
  durable event batch. Evidence whose pairing was replaced after admission
  MUST be superseded before Oracle receives a batch or records its outcomes.
  Terminal manager-message reconciliation MUST use exact
  durable lookup rather than depending on the bounded public Oracle snapshot.
- Every successful Dreamer or task mutation MUST return the reconciled
  authoritative plan, task, evidence and available action projection in that
  response.
- While enabled and available, Dreamer MUST refresh session progress at start,
  on enablement and every 5 minutes, without a model call or a morning-plan
  rewrite:
  - A computer that answered the listing is authoritative: an open session it
    omits from two consecutive answers becomes closed, and a lower revision
    than the cached one starts that entry over. An unreachable computer keeps
    its last-known sessions and MUST be named; unregistered computers' sessions
    are dropped. A removal without a replacement closes rather than deletes.
  - Otherwise events, listings and reads MUST merge monotonically by revision,
    then update time. An event applied while a listing is in flight wins over
    that listing, and a read MUST NOT reopen a session.
  - A close MUST be dated by the session's archive time, else when observed
    for a session cached open, else by its last update, never later than now.
  - It MAY passively read at most 12 changed open sessions per refresh, keeping
    only the latest assistant reply and a pending question or permission as
    bounded single-line excerpts, in memory only, for at most 200 open sessions
    and 20 closed ones for 24 h.
  - Each refresh MUST then reconcile tasks and, after a successful listing,
    sweep the proactive lifecycle inbox with it so a missed transition is
    admitted once. A lifecycle MUST carry the computer generation read before
    its listing or with its event, and MUST be skipped once that pairing is
    replaced, rechecked before each inbox write.
  - A failed refresh MUST show a safe error, retry at the next interval and
    leave the morning plan alone. Disable, stop and storage failure MUST stop
    the refresh, fence any in-flight one and clear the cache.
- While Dreamer is on, Oracle's user, voice and task turns MUST include that
  progress: a roster session's cached last reply when it reports no current
  activity and the listing carries no reply, its pending request while it
  waits, the refresh time, unreachable computers, sessions closed in the last
  24 h and open follow-up tasks. Live listing data wins over the cache. Quoted
  text MUST be single-line, bounded, escaped and labelled untrusted data.
  Proactive turns MUST NOT receive it, and an unreadable cache MUST NOT block
  an answer.
- Dreamer settings MUST show the last and next refresh times, unreachable
  computers and any refresh error. There is no manual progress refresh or
  extra setting.
- Dreamer MUST NOT raise overnight notifications, send speech or automatically
  dispatch work. Proactive analysis uses the existing hub lifecycle stream and
  durable Oracle queue; execution begins only from an explicit task action.
  Optional morning delivery remains a separate follow-up described in
  [Oracle Dreamer](design/oracle-dreamer.md).

## 4. Conversation timeline

- User messages, assistant messages, notices, and tool activity MUST remain in
  chronological order.
- User and assistant messages MUST show their persisted creation time in the
  viewer's local time alongside the sender label, with the date for messages
  from other days and the year for other years of the viewer's calendar. Each
  shown time MUST gain its date once the viewer's day turns, including after
  the device sleeps, without a reload. An
  unreadable time MUST show nothing rather than break the transcript.
- A message the user sent MUST start collapsed behind **Show all** once it
  passes the device's limit: on a phone or touch device (a coarse pointer, or a
  window at most 960px wide), longer than 12 lines or 600 characters, to its
  first six lines; elsewhere, longer than 30 lines or 2,000 characters, to its
  first twelve. **Show less** collapses it again. Agent messages MUST NOT
  collapse. Expanding MUST keep the message where it is and stop following the
  end; collapsing MUST bring the message back into view. The full text MUST
  remain in the page. Oracle's narrow panel MUST keep folding a message sent
  to it past 12 lines or 600 characters to eight lines on every device.
- Oracle's automatic turns, a proactive session update or a durable task
  follow-up that the hub queues itself, MUST NOT appear as a message the user
  sent. Each MUST be one line in the rhythm of Oracle's tool activity, with its
  time, naming what prompted it (**Session update · finished**, **Session
  updates · 1 failed, 1 finished**, **Task follow-up · *title*** with the title
  recorded when it was queued); a long summary ends in an ellipsis. **Open**
  sits on the line for one session; several, and the prompt Oracle received,
  are under **Details**. A failed update keeps its error and **Retry**; a
  failed task turn keeps its error and points to its task card. Oracle's queue
  MUST show a waiting one by the same summary, without **Edit**, and a task
  turn also without **Remove**; an edit saved for one is discarded.
- Running tools MUST flow with the conversation and MUST NOT remain sticky.
- Completed and failed root-level tools MUST remain as compact history entries.
- Two or more root-level calls in a row, with no message between them, MUST
  fold into one line saying what they did: each kind of work in the order it
  first came, at most three, then how many calls are left (**Ran 6 commands,
  read 3 files, and edited 2 files · 1 failed**), with the time from the first
  start to the last finish, unknown as a row's is when a call's finish was not
  recorded. A single call MUST stay a row of its own. An agent's or a skill's
  row MUST keep its own line and title, with the same kind of line for the
  calls made inside it under it. While a call inside one runs, the line MUST
  show the running indicator and the time so far, name the newest running
  call on a second line, and stand for the current call. The time so far MUST
  start from what the owning computer logged and move on only by the page's
  monotonic clock, never by a clock's reading, so neither skew, a corrected
  wall clock, nor earlier calls joining the fold can make it negative or move
  it backwards. A new log timestamp behind the displayed time MUST NOT
  interrupt the timer.
- A fold MUST start closed and be a disclosure button (`aria-expanded`,
  `aria-controls`, Enter/Space, a visible focus ring, at least 40px tall on
  touch) that opens onto the calls as rows, each opening as below; its text
  MUST truncate rather than wrap. Its accessible name MUST say what the calls
  did, the failures, and the time (**Activity: ran 6 commands …; 1 failed; 1
  min 12 s**). The reader's choice MUST be kept per session while the page is
  open, by the run's first held call or by the agent's or skill's row, so a
  run keeps it as it grows. A fold the reader has not touched MUST open around
  a call whose row they have open, and stay open when they close that call.
  Switching sessions MUST NOT reopen an explicitly closed fold around an
  open call.
  Opening and closing a fold MUST behave as a tool row's does, and keyboard
  focus on a row an update folds away MUST move to the line standing for it.
- Rows MUST nest and fold as they do in everything held, the rows the hub
  carries with the window included, however the rendered history cuts it: a
  fold MUST be drawn whole whenever any of its rows is, as when the cut goes
  through it or a running or open call of it comes from before the cut, and
  other rows carried from before the cut MUST nest and fold only with the
  rows they stood beside. A fold wholly before the cut that the reader opened
  MUST stay rendered, as an open row does; closed there, it MUST stay in
  place until it is back inside the rendered history or the reader moves to
  another session. A run that grows as earlier messages are read MUST keep
  its key and its open state, and the reader MUST stay on the row they were
  reading, or on the line it has folded into.
- A tool row for a call its session logged MUST be a disclosure button
  (`aria-expanded`, `aria-controls`, Enter/Space, a visible focus ring) that
  opens in place onto the complete call: the command as a shell line or the
  arguments as JSON or text, the output, and the error, each as plain text,
  never Markdown or HTML, in a monospace block with its own scroll that wraps
  on a phone, with **Copy**; and its status, duration, and start and finish
  times. Rows MUST stay compact: on touch at least 28px tall, the whole
  full-width row being the target, while the open panel's buttons are at least
  44px. Skill and agent rows MUST stay headings with the button inside.
- The call MUST be read only when its row opens, from the owning computer's
  Copilot event log through
  `GET /api/computers/:computerId/sessions/:sessionId/activities/:toolCallId`,
  never by the transcript poll. A call whose completion is logged MUST be kept
  in a bounded cache rather than read again. A running call shows its
  arguments and **Running…** and MUST be read once more if its row's status
  changes while open. A call an abort, error or shutdown ended unfinished MUST
  open as failed, as its row shows it.
- Each text MUST be stripped of terminal escape sequences (colours, titles,
  hyperlinks) and NUL and cut at 256 KiB, saying how much is shown. **Copy**
  MUST also work over plain HTTP, where browsers withhold the Clipboard API.
  A call missing from the log MUST say so and offer **Try again**; a Claude
  Agent session, or a computer that cannot read calls yet, MUST say that
  details are unavailable.
- Opening a tool row MUST keep it where it is and stop following the end;
  closing it MUST bring it back into view. Rows MUST stay open across
  transcript updates, and an open row MUST stay rendered when newer messages
  push it past the rendered history. Closed there, it MUST stay in place until
  it is back inside the rendered history or the reader moves to another
  session. An unchanged row MUST NOT redraw.
- Parallel tools MUST retain independent running/completed/failed states.
- Unfinished tools at abort or error MUST become failed rather than spinning
  forever.
- Root agent launches MAY be shown; subagent internals SHOULD remain hidden.
- Successful `task_complete` summaries MUST render as normal Agent messages.
- Ordinary tool results MUST remain tool activity and MUST NOT be promoted into
  Agent messages or raw JSON chat output.
- Streaming content MUST update in place and finish without an empty permanent
  typing indicator.
- The timeline MUST open at its latest message and keep its end in view
  through any change to the session (messages, the agent's activity, cards,
  the queue, or a sent message waiting in its terminal) and any change of
  layout (the window or a panel beside it changing size, or a diagram, image,
  or font arriving late) while the reader is
  within 48px of that end. Content moving under a reader who did not scroll
  MUST NOT stop following, and neither MUST a scroll the browser makes as it
  lays the timeline out again, also when the conversation gets shorter and then
  longer before it is drawn, as when the oldest messages leave as the next one
  comes: only the reader's own does. The two are told apart by the last messages:
  after the browser's own scroll they are as far from the end of the view as
  they were from the end of the conversation, and a reader who goes up, by wheel,
  finger, key or scrollbar or by a jump, as to found text, moves them lower. Only a jump made before a change is drawn can leave everything
  exactly where the browser's own scroll would: one as long as what left above or
  under the last messages, or one to the start of a conversation that, without
  what came with the change, fits its view. Such a tie counts as the browser's,
  and the end stays in view; the next jump leaves it. While they scroll
  up, or a finger rests on the way, new content MUST NOT pull them back, also
  before they are 48px away; if they stop before that, the end comes into view. What the reader opens
  with a button in a message or card stays under the pointer: that message or
  card growing does not move the view until their next click. Scrolling up stops following and offers **Scroll
  to latest**; returning to the end, Scroll to latest, or sending a message
  follows again.
- A long session MUST open without its whole transcript. The browser reads a
  session with `?window=500`, says `X-Transcript-Window: 500` on every hub
  request so a change or a listing answers with windows too, and opens its
  event socket with `?patches=1&window=500`. It holds those messages with `messagesStart`
  (the absolute index of the first) and `messagesTotal`, plus
  `carriedMessages`: rows from before them that the timeline still draws —
  running activities and the activity rows its rows are grouped under. It
  draws the latest 250. **Show N earlier messages**, N counting every earlier
  message whether held or not, first reveals what is held, then reads earlier
  messages 500 at a time through
  `GET /api/computers/:computerId/sessions/:sessionId/messages?before=&beforeId=&limit=`
  and puts them in above the reader, who MUST stay on the row they were
  reading. A page MUST be joined only where the held messages still start: an
  answer that no longer lines up is dropped, and a `409` (the transcript was
  rebuilt at that boundary) reads a fresh window instead. Held rows from
  before a later window stay while every row both hold is the same row; a held
  row still running that the window does not carry as running goes, with
  every row before it, and can be read again. A page that arrives late is
  brought up to what the window carries the same way, and an activity that
  finished MUST NOT be shown running again. Nothing held MUST be duplicated,
  dropped from between other rows, or reordered.
- Opening a session SHOULD draw it at once. Once the open session has been
  read and drawn, its event socket is open and the page is visible, the
  browser reads ahead the window of each session in the sidebar's top 8 rows
  that holds no transcript yet — never the open one, a closed, archived or
  hidden session, one on an offline computer or on a node from before passive
  reads (1.15.1), or one already being read — one at a time while the page is
  idle. It MUST read them passively (`?passive=1&window=500`), so reading
  ahead resumes no runtime and marks nothing read or unread, and only while
  the open session's read came back as a window: a hub from before windows
  would send long sessions whole. Opening a session, sending, or sending a
  queued prompt now MUST abandon the read on its way before that request goes
  out, and reading ahead MUST pause while the page is hidden, its socket is
  down, or the connection asks to save data (Save-Data, or 2G); it reads again
  afterwards. A pass stops after about 2 MB of answers. An answer MUST be
  dropped when anything was heard about its session or computer after it was
  asked for, or when the session has meanwhile gone or come to hold a
  transcript. The event socket keeps what was read fresh; nothing is polled.
  Opening a session read ahead MUST draw what was read at once — an empty one
  as empty, not as loading, and a later summary or listing row, which says
  nothing about the transcript, MUST NOT undo that — and still reads it as
  before, which marks it read.
- Sent messages and ArrowUp recall cover the messages held. While earlier
  ones are not, Sent messages MUST say how many and offer to load them.
  Readers that do not ask for a window — browsers from before windows,
  Oracle, Dreamer, Close and Recently closed, the queue, and side questions —
  MUST still read whole transcripts.
- A Markdown table wider than its message, in the timeline or in Oracle's
  answers, MUST scroll sideways within the message with each word kept whole,
  rather than squeeze its columns to single letters.

## 5. Questions and permissions

Questions and permissions are the highest-priority UI state.

- Persisted SDK permission and user-input requests MUST be atomically marked
  stale and the session recoverable after service restart because their
  in-memory callbacks no longer exist. Reply endpoints MUST reject them with
  `409` and direct the reader to recovery. Terminal-backed persisted prompts
  MUST retain their existing live-terminal behavior.
- A stale prompt MUST render a focused inline recovery card with its original
  title or question rather than dead approval/form controls.

- SDK `ask_user` requests MUST render as actionable cards, including the
  structured `message`/`requestedSchema` form supported by current Copilot
  runtimes. Normal SDK sessions MUST select Copilot's elicitation `ask_user`
  variant when they register the structured-form handler.
- Structured question cards MUST remain within the phone timeline width.
  Checkboxes MUST keep their intrinsic control size, option and heading text
  MUST wrap inside the card, and long forms MUST remain vertically reachable
  without covering the composer.
- Question messages MUST render Markdown, including tables, emphasis, inline
  code, and fenced code blocks, without changing the original message or reply
  values. Raw HTML and unsafe link schemes MUST NOT execute. Wide tables and
  code blocks MUST scroll within the card rather than overflow the page.
- Terminal ask-user and permission dialogs MUST be parsed from the live pane.
- CLI folder-trust prompts MUST be shown as permission cards with the folder
  path and explicit choices to trust for this session, always trust this folder,
  or not trust it. Persistent trust MUST require an explicit reader choice.
  Automatic approval under a folder-trust policy MUST use session-only trust
  and only for the session's own folder. A first message held by the card MUST
  be delivered once after approval and MUST NOT be sent after denial.
- A CLI Session in use confirmation MUST expose Resume anyway and Go back in
  a permission card, including its warning about concurrent clients. Creating,
  recovering, or restarting a terminal, sending a message, or running a command
  MUST NOT implicitly approve a takeover. An old confirmation in scrollback
  MUST NOT block an active composer.
- Terminal replies MUST revalidate the exact live dialog before sending keys.
- Single-choice fields MUST accept the highlighted option before advancing;
  navigation alone MUST NOT substitute its previous default for the app's
  submitted value. Every field change MUST verify the next expected field.
  Intermediate choice acceptance MUST NOT count as whole-form submission.
- A form's free-text field MUST NOT be mistaken for the chat composer.
  Its accept/cancel controls identify a form for inspection, but replies MUST
  still verify the complete question and field headings before sending keys.
- Question identity matching MUST tolerate terminal line wrapping, including
  breaks within words, while still requiring the complete question and field
  headings. A failed match MUST preserve the pending request and surface an
  actionable error instead of typing into an unverified dialog.
- If the CLI clips a long form vertically or paginates its field tabs
  horizontally, answering or dismissing it MAY temporarily enlarge its owning
  single-pane window within bounded height and width limits. Horizontal
  pagination indicators MAY trigger that inspection, but the complete question
  and every field title MUST become visible and be verified before sending
  keys. The app MUST restore the previous size and sizing policy on completion
  or failure without overwriting intervening operator changes; it MUST NOT
  resize shared windows or a window whose ownership changed.
- Outer form-tab pagination arrows MUST remain recognizable when separated
  from visible tabs by one space. They MAY qualify read-only inspection only
  when the visible tab names match a contiguous subset of the known fields;
  they MUST NOT replace full question and field verification before input.
- A complete-looking question whose padded line wrapping prevents exact
  verification MAY trigger bounded read-only horizontal reflow. A
  whitespace-insensitive comparison MUST only qualify inspection, never
  authorize input; the complete question, word boundaries, and fields MUST
  still pass exact verification after reflow before any key is sent.
  Inspection MAY try a bounded sequence of wider layouts when the maximum
  width remains ambiguous, without shrinking below the original width or
  extending the operation deadline.
- The form reply budget MUST scale with the number of form fields while
  retaining a hard upper bound, so verified multi-field forms can complete
  without leaving an enlarged window indefinitely. Each persisted form accept,
  decline, or cancel MUST settle within one such budget that starts before it
  waits behind other terminal work and also covers captures, keystrokes,
  closure confirmation, and cleanup. Queued work whose budget expired MUST NOT
  begin, and keys MUST NOT be sent after expiry. Expiry before a commit key
  MUST return HTTP 409 with `uncertainDelivery: false`, keep the card pending,
  and ask the user to try again; expiry after a commit key may have been sent
  MUST return HTTP 409 with `uncertainDelivery: true` and warn against
  resending. Viewport restoration still runs to completion after expiry, but
  MUST NOT delay the reply.
- Bound leaf CLIs with explicit session arguments SHOULD revalidate their live
  process identity and pane directly rather than repeat host-wide discovery
  for every form key. Session-state ownership, process-start identity, and the
  exact pane root and ancestry MUST remain freshly checked. Wrapper and lock-only owners
  MUST retain discovery when that direct proof is unavailable.
- Wrapped control hints MAY trigger a bounded viewport check, but MUST NOT
  replace verification of the complete question. Each successive long form
  MUST independently verify its identity and restore its viewport.
- Completion of a fallback dismissal MUST NOT count as delivery of the answer.
  The running service MUST retain the original answer continuation across late
  dismissal confirmation and refuse conflicting retries or replay after an
  uncertain send. A receipt for an earlier question MUST NOT clear a newer one.
- An answer typed as a message after its card was cleared (a free-text or
  fallback answer, or the retained form continuation) has nowhere else to wait.
  A refusal of that send that typed none of it (`uncertainDelivery: false` and
  no receipt that says accepted: older prompts waiting, the drain claiming an
  older prompt, a Send now that started meanwhile, a recovery attempt still
  awaiting its receipt, terminal discovery or a Reopen still in progress) MUST
  put the answer first in the queue, behind a prompt the drain has already taken
  or is taking, and wake the queue, so the next wake sends it before the older
  prompts still waiting. While terminal discovery is pending, the queue waits
  until discovery has said who owns the session. A failed queue head stays in
  front, with the answer directly behind it. A send that may have been typed
  MUST NOT be queued, so the answer is never both sent and queued, even when
  recording its failure fails. If the queue refuses the answer too, the
  send's own refusal is reported. As on main, this does not promise delivery
  when the hub stops or its write fails between the dismissal and the send; when
  the log refresh or the pane sync clears or replaces the card while a reply
  runs; or within a form reply's limit when the reply waits behind a Send now. A
  drain that starts after the card was cleared may already be taking an older
  prompt: that prompt goes first and the answer second. An uncertain send is
  never queued, and a session interrupted during the reply keeps the answer in
  its queue until it is reopened.
- A persisted question whose form neither fills nor dismisses is stale only
  when a bounded, read-only probe sees an empty, input-ready composer. A probe
  that fails or outlives the reply budget MUST count as not ready, return
  HTTP 409 with `uncertainDelivery: false`, and leave no retained answer.
- A stale card's answer MUST be typed only through idle-only delivery checked
  under the terminal send lock, never as steering. Drafts, forms, permissions,
  overlays, startup prompts, and working turns MUST refuse with
  `uncertainDelivery: false` and keep the card. Tool completion MUST be
  rechecked immediately before delivery; if it completed, nothing is sent.
- The stale card MUST stay until the terminal accepts the answer, so queued
  prompts cannot dispatch first; the answer then goes ahead of them. After
  acceptance the answer MUST NOT be resent: a failed card clear retries only
  the clear, and an uncertain send clears the card and refuses replay.
- Safe Yes/choice and Stop actions MUST be available.
- Cancelling or declining a persisted terminal question MUST dismiss the
  matching live form and confirm completion before hiding its card, unless the
  stale-card probe above sees an empty, input-ready composer; nothing is typed
  then. A failed dismissal MUST retain the question; it MUST NOT report a false
  success that leaves the terminal capturing subsequent messages.
- Pending SDK questions MUST be reconstructed from persisted tool events after
  a service restart, including structured ask-user forms.
- If an SDK callback was lost, answering the recovered question MUST resume as a
  normal user turn.
- While the owning service is running, an accepted SDK reply whose settlement
  write failed MUST remain retryable without resolving the provider callback
  again. A conflicting reply MUST be rejected, and settlement MUST preserve
  newer questions, permissions, and their waiting status.
- Multi-question flows MUST commit the next question card before advancing
  their private request identity or collected answers.
- A newly arriving question or permission MUST scroll into view, also when
  the transcript changes before it has been shown. It is brought into view
  once: a wheel or touch scroll that still moves the view after that decides
  where the view ends. The session's status in the header and list, and
  "Scroll to latest", then point to it.
- Entering a session that is already waiting MUST scroll to the action card.

## 6. Composer and prompt delivery

- Paste receipt MUST recognize both current and legacy CLI collapsed-paste
  markers, including multiline input shorter than the character collapse limit,
  and long lines scrolled within the composer. A late confirmed paste MUST NOT
  be reported as a failure solely because the first wait expired: a loaded
  Copilot gets about 30 seconds to show the paste the same way twice before
  its key, and after that the send is uncertain, with nothing cleared or retyped.
- A message the queue itself delivers (not a command, a steer, a stale
  question's answer or a recovery brief, which keep Enter and their own
  refusals) MUST be submitted with Ctrl+Q, not Enter, once its paste is
  confirmed: Copilot sends it at once from an idle prompt and keeps it in its
  own queue behind a turn started since, so nothing is ever taken back or
  deleted. Enter is used instead only when the log shows the turn over with
  background shells running and no agent, the pane's busy row could be only
  their wait (older Copilot cuts it to its key at 80 to 100 columns), and a
  second reading, the log and then the pane, chooses Enter again: Copilot
  holds Ctrl+Q until shells finish. The pane is always the last thing read
  before a key, so Enter never answers a dialog opened meanwhile.
- The root session's log decides such a delivery, by the events logged after
  the last one read right before its key, never by clock time or file size;
  once that event has left the part of the log the hub still reads, only its
  own message decides it, and when the log couldn't be read before its key,
  only its own message logged at or after its dispatch. Its own message (the
  same text, but never one an agent sent, an autopilot continuation or,
  behind Ctrl+Q, a steer) starts it, after either key, and no other message
  does; the
  delivery lasts until that turn completes or Copilot shuts down or resumes;
  the session then takes the status its log shows, unless a question or
  permission is up, and the queue goes on. The confirming message is kept by
  its event ID, so a later message with the same text never stands in for it,
  also after it has left the part of the log the hub still reads; then the
  delivery is finished also when the log shows no root turn open and nothing
  waiting. A message sent while a delivery's start is still unconfirmed quotes
  it in a notice to check before sending it again; one whose start was seen
  is replaced without a notice.
- A stop, or Copilot shutting down or resuming, before its message drops it
  with Copilot's own queue, unless its own message follows before the
  process typed into ends (the same text typed after that is a new message).
  An abort, and a
  resume no shutdown after its key preceded (a relaunched Copilot logs its
  resume only with the next input), are trusted after a short settle wait;
  the process ending decides at once. The
  person sees the message quoted in a notice ("This message was waiting
  behind the agent's turn when that turn was stopped, so it was not sent."),
  the session takes the status its log shows, and the queue goes on when the
  session is idle.
- It never expires while the log shows the root's turn open or waiting on a
  card (never by the session's overall status); a Ctrl+Q one also waits for background agents and attached shells
  (as Copilot does, never for a detached shell), and for
  any the pane still shows when their start has left the hub's view of the
  log (a pane that can't be read, or shows no live prompt, keeps waiting). Its
  start timeout counts from the last time the hub saw it held, or from the
  first look at the pane after the pane showed it held, and starts again
  after a hub restart; then it gets the uncertain notice. A background agent still running when the hub's view of
  the log moves on stays running, for this and in the session's task list,
  until its own completion or idling is logged or the process ends; after a
  hub restart the pane is the fallback. Clock steps move none of these waits.
- A restart reads the log the same way before it expires the delivery. When
  its terminal is gone after its key was pressed (discovery no longer lists
  it, opening finds no owner, or recovery's probe finds none, and a fresh
  look agrees), the log decides before the session is marked interrupted: its
  own message ends it without a notice, a stop or the process ending logged
  after its key drops it with the notice, and otherwise it is uncertain; with
  the log unreadable, one whose start was already seen ends without a notice.
  An open question or permission card stays up. Closing, clearing
  or deleting the session discards it without a notice.
- Best effort, in memory (#1164): the hub remembers the last 10 messages typed
  with Enter into a running turn (steers, sent directly or by the queue), each
  with the last event logged right before it was sent; not a slash or `!`
  command, not one whose Enter found an idle prompt or a pane that couldn't be
  read, and not when the log is empty or unreadable. About 2 seconds after the
  app's own Stop, it reads the log once. A steer was not sent when a stop
  follows its event and no user message of any kind (hidden, a continuation or
  an agent's included) is logged after its event, before or after the stop: it is quoted in a notice ("Stopped before Copilot took this message in, so it was not sent."),
  once, in place of a "start had not been confirmed" notice under the same ID.
  A steer remembered when the Stop lands and then dropped by a stop in the
  terminal within those 2 seconds is told too. A steer Copilot
  took in always has a message after its event, whatever its form, so every
  other case is silent, as is one whose delivery still waits for its start
  (that delivery's own notice follows). Nothing is stored: a hub restart, a
  failed read or write in those 2 seconds, Close or Clear committed within
  them, a stop typed in the terminal or pressed on another hub (it may be told
  at the next Stop here), a dropped steer after which any other message was
  logged within those 2 seconds (the queue's next one, say),
  one sent while an earlier message was being logged (its event is read
  before the paste), and a first steer whose Enter lands within the 2 seconds
  after a Stop that found none remembered all end without a notice. A Close or
  Clear that starts within the 2 seconds but commits after the notice keeps
  it (a true notice): Close keeps it with the history, Clear drops it.
- Ctrl+Q MUST NOT be pressed, and the send is uncertain with nothing cleared,
  when the last reading right before the key finds a question, another view,
  no live prompt, or a prompt that visibly is not the paste as its
  confirmation saw it: empty, the whole paste and anything more, a draft typed
  over or beside it however short, or an earlier line edited since, a changed
  sign, symbol, accent or emoji included; zero-width joiners count, in place,
  once the prompt changed since the confirmation and either reading drew one.
  A blank repaint is not a refusal: the log and the pane are read again,
  briefly, before the send is refused.
  The prompt may show the paste's end scrolled into view, unless its
  confirmation saw all of it or its collapse marker; a marker it saw stays
  that marker or becomes the whole paste. A message is compared, on the screen
  and in the log, as Copilot draws it: escape codes as what they draw,
  control characters as nothing, a broken character as the replacement
  character, every line break one line feed; in the log its spaces count too,
  each run of spaces or tabs as one space and each run holding a line break
  as one line break, trimmed, so `a b` and `ab` differ. Its confirmation waits for the
  last line that draws anything. A prompt that shrinks between the
  confirmation and that last reading, its whole paste once seen and now only
  a part, is refused even when nobody typed. What it doesn't promise: a change of
  spaces or line breaks alone in the prompt isn't seen, because the prompt
  wraps its text. Copilot's offer to clear the prompt (`ctrl+c clear input`)
  is a footer over text, and a selection hint below the prompt means
  something is open over it. Flow control goes off before that last reading;
  restoring it is best effort and never makes a sent key uncertain.
- Sending MUST NOT append to an existing terminal draft or uncertain paste.
  Eligible immediate sends to an idle or errored tmux session MUST request
  guarded terminal-draft replacement in the original attempt and MUST NOT show
  an intermediate banner or confirmation. The server MUST prepare the new
  buffer first, revalidate the same idle tmux owner and a stably readable
  composer across repaint frames, clear stale text only when it is present,
  observe a stable empty composer, then paste and submit exactly once.
  A changed, working, unreadable, dialog-owning, or newly occupied pane MUST
  refuse without pasting; that reason MUST restore the app draft and remain
  visible. When no stale text was present, nothing is cleared and the attempt
  MUST keep the readiness an ordinary immediate send would have: an agent that
  is already working receives it as an immediate follow-up instead of a false
  "new terminal text" refusal. After text was cleared, the pane MUST still be
  idle before the paste; Copilot's wait for background shells counts as idle
  only while its event log finds the turn over, no background agent, and a
  shell running, rechecked before and after the clear, before the paste, and
  before Enter.
  Running or waiting sessions, uncertain delivery, queued sends,
  SDK/Claude sessions, and app-local commands MUST never request replacement.
- A first message to a terminal this service has not yet seen ready, such as
  after the hub restarts, MUST wait for a live composer. A Copilot started in
  the last 30 seconds can still open a startup dialog over an empty prompt,
  so its prompt MUST stay live for about three seconds first; one running
  longer MUST only need its prompt seen steady once. A steer to a settled,
  working Copilot that shows no usable composer within a brief subsecond
  readiness window MUST NOT hold the send lock for the startup timeout or
  fail: nothing is typed, and the message joins the app FIFO exactly once
  while the session is `running`, marked as a steer. A queued steer at the
  head of the FIFO MUST use a short steer-only readiness wake and be typed
  into the running turn as soon as the composer is ready and empty again, not
  held until the turn ends or coupled only to transcript polling. This
  includes a turn that outlived a hub restart. A steer behind an older queued
  prompt keeps its place and steers the turn that prompt starts. While a
  runnable retained head exists, a later immediate steer MUST join behind it
  instead of attempting direct delivery, including when both sends overlap
  before the first refusal settles. After restart, a running steer head blocked
  by a typed or unreadable composer MUST regain the same short steer-only
  readiness wake. A steer the terminal refuses again before anything was typed
  stays at the head without a new error; an uncertain one is never retyped.
  Steers that would replace a terminal draft, and refusals for any other
  reason, still return a 409.
- A working terminal composer MUST accept natively queued slash commands and
  slash commands whose catalog explicitly allows execution during a turn. Other
  immediate messages MUST wait. These delivery modes MUST still reject
  startup screens, dialogs, non-composer frames, and existing drafts.
- Startup ownership MUST follow the same tmux pane and root process when the
  Copilot wrapper replaces itself with a native child. Stop MUST send an
  interrupt only while the terminal advertises active work; on an idle composer
  it MUST send nothing, and on a keyboard-owning dialog it MUST dismiss rather
  than terminate the CLI. Restarting a managed session whose terminal owner has
  vanished MUST persist its SDK fallback before reporting success.
- A Copilot that stops advertising its interrupt key, or words it differently,
  MUST still be interruptible. When the pane neither offers the key nor shows
  an idle composer and footer the grammar recognises, Copilot's event log
  decides. A foreground turn is open when its last foreground lifecycle event
  is a turn start or an answered permission, and no process has started or
  resumed the session since. Background agents do not count. Stop MUST then
  send the same interrupt, and send routing MUST treat the session as working.
  Whichever way it was decided, Stop MUST NOT interrupt a session again within
  five seconds of its last interrupt: the footer can still offer the key just
  after the turn ended, and a second Ctrl+C at an idle prompt starts quitting.
- A complete model, effort, and context footer MUST NOT make an otherwise live
  composer appear unavailable. A wrapped reasoning/model line after the
  command/sidebar hints MUST remain recognizable without a context counter.
  Unrelated output below the frame MUST still prevent it from being treated as
  a live composer, except as the focused-prompt rule below allows.
- A footer row that fits the hint cells and the reasoning/model hint on one
  line MUST remain recognizable when Copilot drops hint cells or cuts the last
  hint or the model short to fit. Any footer row that names a hint cell or
  carries that hint after other text MUST be judged by this grammar alone:
  every hint a known cell in Copilot's order, each slot at most once, and only
  the last cut short. Unknown, repeated, reordered or cut-short earlier cells,
  and an unknown model, MUST refuse input unless the focused-prompt rule below
  applies.
- While a turn runs, a footer row that carries the agent's status and the
  interrupt hint followed by the reasoning/model hint MUST remain a live
  composer for queued messages, wherever the model or its context is cut.
  Anything else after the interrupt hint MUST refuse input.
- Copilot 1.0.98 ends the footer row with its own model hint: the model, then
  the reasoning effort and the context in use (`GPT-5 mini · Low · (19%)`,
  `GPT-5.6 Sol · High · 922K context (0%)`), either later cell left out and
  only the last cut short. It MUST be recognised after the hint cells and
  after the interrupt hint, and after the queue key (`· ctrl+q enqueue`) that
  follows the interrupt hint while the prompt holds text. Just after a prompt
  is sent, the row offers `esc edit prompt` instead of the interrupt; that is
  work, and the composer MUST stay live for messages sent during it. Copilot
  queues a message sent then for after the current turn.
- Once a turn hands its work to background agents and ends, Copilot 1.0.101
  keeps its prompt open and its footer row reads `Waiting for background
  agents`, an optional output size, `esc esc stop agents`, then the model
  hint. That composer MUST be live and idle: Send delivers the message as a
  new prompt, which Copilot answers while the agents keep running, rather
  than refusing it as not ready. Anything else after the stop key MUST refuse
  input, and the session stays running until the agents finish.
- Copilot 1.0.106 offers Ctrl+C on that row instead: the hints, a spinner and
  status, `ctrl+c` and its word, the queue key while the prompt holds text
  (`ctrl+q enqueue`, or `ctrl+enter enqueue`), then the model hint. To fit, it
  shrinks the status to its spinner or to nothing, cuts the word and the queue
  key mid-word or drops them, and drops the hints. On this row and the idle
  one, a cut model hint ends with `…`.
  - `ctrl+c interrupt` is work. The composer MUST stay live, so a steer is
    typed at once rather than waiting for the turn to end. Only this row
    advertises it: a question or other row that also offers `ctrl+c
    interrupt` MUST NOT lead Stop to press Ctrl+C.
  - `ctrl+c stop agents` is the background state above, and MUST be live and
    idle.
  - Ctrl+C offered to clear the prompt or leave shell mode, unknown or
    reordered hints, a status without its spinner, and anything else after
    the key MUST refuse input.
- From Copilot 1.0.123 the wait for background shells has no Ctrl+C on that
  row. The queue key without Ctrl+C beside it marks the wait too, since every
  other row that offers it keeps Ctrl+C. While the prompt holds text, Copilot
  makes room for the queue key by cutting the last cell anywhere (`5.3 Ki`) or
  the whole status with its spinner. It drops the spinner only after a hint
  cell (`Autopilot · Allow All ·  ctrl+q enqueue`), so the queue key alone on
  the row MUST NOT read as the wait. A queued message pasted during the wait
  MUST still be submitted beside a row cut that short, once the event log
  confirms the wait. Text left unsent in the prompt holds every later message.
- A footer that a newer Copilot draws differently MUST NOT stop tmux sessions
  from starting or taking input. Copilot shows the terminal cursor on its
  prompt row only while the prompt has the keyboard, and hides it while a form
  or picker does. When the cursor is shown inside the composer frame, read in
  the same tmux command as the capture, up to three footer rows the grammar
  does not recognise MUST be accepted, unless one of them:
  - is a list, picker or form entry;
  - asks anything, offers answers to choose between, or prompts for one;
  - moves through a list;
  - gives a job to a key this app sends to a composer (pasted text, Enter,
    Ctrl+Q, Ctrl+U), to Escape or Space, or to a plain key;
  - names an action that answers, commits or destroys something.

  With the cursor hidden or elsewhere, the grammar alone decides. Each
  unrecognised footer accepted this way MUST be logged once while it is among
  the most recent such footers, so the grammar can catch up.
- Under the same cursor rule, a composer that a newer Copilot draws with
  different rules, sides or prompt marker MUST also be found. When no known
  frame exists, the lowest region bounded by two rows of at least eight line
  or block characters (U+2500–U+259F) is the composer if all of these hold:
  - the cursor is inside it;
  - the rows after the cursor inside it, and every row below it, are footer
    the rule above accepts, within its limit of three unrecognised rows;
  - no form footer is shown;
  - its first row opens, after any side, with a single marker character
    followed by a space, or shows a known empty-composer placeholder.

  Line and block characters only ever draw the frame. A row of them is a
  rule, one opening every row inside is a side, and a marker is any other
  single character that is not a letter or digit. A side MUST never be read
  as a marker, or any box with the cursor in it would count as a prompt.
  Neither may `!`, Copilot's shell-mode prompt, where Enter runs the text as
  a shell command.

  That marker MUST read as the prompt marker, so an empty composer is not
  mistaken for a draft. Each such frame shape MUST be logged once, like an
  unrecognised footer.
- Copilot CLI updates itself in the background, so each computer MUST check
  every version it updates to before anyone's new session meets it. Every
  30 minutes, starting two minutes after the service is ready, a computer
  that can run tmux reads `copilot --version`. For a version not yet checked:
  - it MUST start Copilot as tmux sessions are created, in a detached tmux
    session of its own at 80 columns, in an empty folder in the data
    directory, made afresh for each attempt and removed afterwards;
  - it MUST answer the folder-trust prompt for that session only, then wait
    for the composer to be ready;
  - the probe MUST be retired before it starts, so it is never offered as a
    session, and its tmux session and Copilot files MUST be removed whatever
    the outcome, once Copilot has exited. A probe whose tmux session cannot
    be ended, or whose Copilot outlives it, MUST fail;
  - a probe a stopped service left running MUST be ended before the next one
    starts, but only if its retired session record and workspace belong to
    this data directory. If tmux does not report the startup folder, check
    the current folder. Use the recorded probe marker when no folder is
    reported or the reported workspace under this data directory is missing.
    Its workspace MUST be removed after retirement, and its
    Copilot session files MUST be removed only if its session was retired;
  - stopping the service MUST cancel a check under way, recording and
    reporting nothing, so the version is checked again on the next start. No
    probe MAY start once stopping has begun, and one launched while the
    running ones were being ended MUST end itself.

  A version is recorded as passed or failed in `cli-canary.json` in the data
  directory. A failure gets one more attempt before it counts. A failed
  version MUST raise an alert, shown in the app and sent as a notification,
  and is checked again after a day.
- An exact downloaded-update notice and its wrapped continuation rows MUST
  NOT hide a readable composer or block terminal startup at any terminal width.
  The notice and the sidebar, mode, permission, help, and tab hint cells wrap
  independently over any number of rows; they MUST remain recognizable
  wherever they wrap. A strict version token and the exact hint cells in their
  fixed order are still required: incomplete notices, unknown, repeated or
  reordered words, unrelated output, and keyboard-owning dialogs MUST still
  refuse input.
- Losing a paste acknowledgement MUST report uncertain delivery rather than
  authorize an automatic retry. Readiness MUST be checked again after owner
  validation and before the paste.
- Text typed into a terminal (a message, a free-text answer or a form field)
  MUST reach tmux on stdin (`load-buffer -`), never as a command argument:
  tmux refuses a command over about 16 KiB, and its error repeats the command
  line. If tmux refuses the buffer, nothing was typed: the reply is `422` with
  a fixed text and `uncertainDelivery: false`, and neither the text nor tmux's
  error reaches the log, the error or the queue state. A form loads every
  field's text before it moves or clears anything, so a refusal leaves the
  form and its existing input untouched and stays a `422`, not a request to
  wait. A stale answer's fallback keeps that `422` or a `413` as it is.
- A terminal message is limited to 20 KiB: 20,480 UTF-8 bytes, counting each
  tab as four spaces, as Copilot does. The text is counted as sent, so an
  `Attached file:` line the composer added is included. Copilot CLI 1.0.129
  keeps a paste up to that size in its prompt as `[Paste #N - L lines]` and
  submits it exactly; a larger one it saves to a file in its session and
  shows only a reference, which cannot be confirmed as this message. A longer
  message is refused with `413`, `uncertainDelivery: false` and "This message
  is too long for the terminal (limit 20 KB). Attach it as a file instead."
  before anything is typed. Only the text that is stored and typed counts, so
  surrounding whitespace that is trimmed away does not. Sending, slash
  commands, queueing, editing a queued message and Send now with a rewrite are
  all refused up front, so a direct send keeps its draft and nothing oversized
  waits in the queue. A queued message or an edit is checked inside the queue
  lock, right before it is written, so a move to tmux that began meanwhile
  counts. A refused Send now changes nothing: the rewrite, with a command
  written out in full, is checked before the queue item is claimed. This Send
  now does not wake the queue itself, whether the check or tmux refused it
  (`413` or `422`, `uncertainDelivery: false`); the original keeps its place
  and goes in its turn. A command rewrite, in a Send now or an edit, whose
  catalog lookup fails is refused with `409`,
  `uncertainDelivery: false` and "This session's commands could not be
  checked, so nothing was changed. Try again."; "This session has no /name"
  is only for a catalog that answered. A free-text or form answer that would
  be typed after its question is dismissed is checked before the dismissal,
  so its card stays, even while the session's tmux owner is briefly not
  found. These checks only advise for a session the hub does not yet know is
  in a terminal; the check when the text is typed is the rule. One queued by
  an older version, or accepted before the hub knew the session was in a
  terminal, is held with the same reason when its
  turn comes, and removing it or an edit lets the rest go on. An attached text
  file has no such limit: Copilot reads it with its tools. Other messages are
  limited to 200,000 characters.
- A recovered prompt or slash-command resend MUST durably consume its recovery
  token before delivery or queue admission. If that write cannot commit, no
  delivery may occur and the original token remains unused.
- The claim MUST preserve the actual submitted text and a fresh uncertain
  recovery token. An unresolved attempt MUST reject its old token across restart
  and clear replacement, and require an explicit new recovery decision; it MUST
  NOT be automatically acknowledged or replayed. A refusal after the claim
  commits may conservatively remain uncertain, but MUST offer a usable new
  decision rather than permanently blocking recovery.
- Successful delivery or durable queue admission MUST settle only its own
  recovery token. Failed acknowledgement writes after accepted delivery MUST be
  surfaced and retried without repeating delivery or clearing a newer recovery.
- A confirmed recovery receipt MUST be saved before later bookkeeping, separately
  from clearing its recovery marker. Restart MUST resume only acknowledgement for
  a saved accepted receipt, never delivery. If even the receipt cannot be saved,
  the attempted-delivery token MUST remain non-delivering: requesting it may
  prepare and return a distinct recovery decision, but MUST send nothing until
  the reader explicitly submits that new decision.
- Confirmed delivery MUST remain accepted when later activity, command feedback,
  or persistence fails. Its recovery claim MUST remain reserved until token-scoped
  acknowledgement settles; a fresh-token or anonymous retry MUST NOT deliver it
  again while that acknowledgement is pending.
- Confirmed startup delivery MUST establish its dispatch hold before receipt
  persistence or publication can fail, even if an earlier readiness observation
  was negative. Acceptance MUST update the linked claim and publish a redacted
  view before attempting its receipt write. Every public session response,
  including mutation results and queue-removal envelopes, MUST omit accepted or
  obsolete recovery markers without mutating internal recovery state or dropping
  a newer unaccepted recovery. An omitted accepted marker that still holds the
  queue MUST be reported as a pending acknowledgement.
- A failed recovery submission MUST return its current recovery token and owning
  session through both local and paired-node HTTP paths. The browser MUST bind
  any restored draft to that token, including across navigation, reload and clear
  replacement. A confirmed accepted submission MUST NOT be restored as an unsent
  draft. Missing error metadata MUST retain the original binding rather than
  silently turning a retry into an independent message.
- A failed message the hub reports MUST NOT be restored into, or cleared from,
  a message box while a queued message is being rewritten in it or dictation
  into it is listening or finishing; dictation that is still connecting does
  not count. A restore waits until that is over. When
  the failure goes away meanwhile, the box keeps its text and only loses the
  failure's token, as an edited copy does. The person's own send that the
  computer refuses still comes back into the box at once.
- HTTP session results serialized before an observed recovery event MUST NOT
  overwrite that event's recovery marker or pending acknowledgement at an equal
  or older durable revision.
  Immediate equal-revision redaction events and fresh reads issued after them
  MUST remain valid. The client MUST preserve detail hydration, genuinely newer
  revisions/recovery tokens, and session/computer replacement ownership rather
  than rejecting every equal-revision update.
- Automatic desktop-install decline MUST recapture the pane after awaited owner
  validation and confirm the same live prompt before sending `n`. Disappearance
  or replacement by a composer, draft, or another dialog MUST receive no input.
- Direct terminal commands MUST respect older app FIFO entries after startup
  reconciliation, except for the matching recovery claim. An immediate message
  serialized behind a startup dispatch MUST NOT trust its still-visible old
  composer as permission to submit a second message.
- The startup dispatch hold MUST also cover command/message interleavings.
  Turn-starting commands and commands whose feedback cannot be observed MUST
  retain that hold for serialized followers. A stable non-turn command response
  MAY release only its own hold. Explicit Queue requests MUST remain queued
  rather than becoming immediate sends after stale-idle reconciliation.
- Form identity MUST preserve word boundaries. Terminal form reads MUST use
  tmux's joined soft-wrap capture instead of guessing whether a line break
  separated words or split an identifier.

- Full-screen send protection MUST recognize active terminal dialogs, including
  single-field questions, without treating keyboard hints quoted in transcript
  or composer text as an open dialog.

### 6.1 Layout

- Text input and action buttons MUST use separate visual panels.
- On phone, the text panel MUST remain wide enough for useful composition.
- Queue/edit context and delivery warnings MUST scroll independently when a
  short viewport cannot show them above the editor. Input, save/send actions,
  and command suggestions MUST remain reachable without clipping.
- The bottom action panel MUST expose Files and Microphone on the leading side.
- While an agent is running, Queue, Send, and Stop MUST remain available.
- A dedicated newline button MUST NOT be shown.

### 6.2 Keyboard behavior

| Environment | Enter/Return | Shift+Enter | Ctrl/Cmd+Enter |
| --- | --- | --- | --- |
| Phone/coarse pointer | Insert newline | Insert newline | Queue when available |
| Desktop | Send immediately | Insert newline | Queue |

The Send button MUST request immediate delivery. While a Copilot SDK or tmux
turn is running, immediate delivery MUST use the provider's native steering
path so the follow-up reaches the current turn rather than waiting behind it.
Copilot holds a message typed mid-response as pending and logs it only when the
turn reaches it. Until the transcript has it, a message the tmux terminal took
MUST show as the person's own message marked Pending, paired with exactly one
later transcript message. It MUST never be resent; a session that settles
without logging it drops the mark after a short grace.
If immediate steering is unsupported, the app MUST surface an error and
restore the draft; it MUST NOT silently queue. Stop remains the explicit way
to abort the current turn; sending after Stop begins a new turn.
On phone, the composer MUST label the explicit Send action.
The line below the composer MUST appear only while transcribing, uploading a
file, asking aside, or editing a queued prompt. It MUST NOT appear while
recording, even when one of those states also applies; the recording panel
carries the timer. Where Enter sends, the Send and Queue tooltips name their
shortcuts instead.

The Queue button MUST add to Agentic Remote's editable FIFO. Queued prompts MUST
support edit and remove operations. A pointer click on a queued prompt's Edit or
Remove MUST act only when its press began on that same prompt's same control; a
press that began anywhere else changes nothing, so a list that moves under a
finger removes nothing (#1081). A keyboard's or screen reader's click still
acts. Two inputs at the same moment aren't told apart: with a screen reader and
a finger the tap may do nothing, and with a mouse and a finger it may do nothing
or act on the control the mouse pressed. A queued message MUST NOT be typed
directly into Copilot's own queue, which Stop empties (the FIFO's own delivery
uses Ctrl+Q as described above): while a turn or startup send is open, or the
session is idle and its pane works or the FIFO is not empty, it joins the FIFO
even before the session's event log exists. A session in `error` is not
drained, so a Queue there goes out at once, as does one at an idle, free
prompt of a session without a log. In a session with no event log and nothing
waiting in the hub's queue that reads as running for anything but a message the
hub sent, it goes into Copilot's own queue (#1169). A queued slash command in a session without a log still goes into
Copilot's own queue while a turn runs. Direct CLI-native queue entries are not
required to be individually editable.

A Stop holds a tmux-backed Copilot session's FIFO until the reader lets it go
(#1170). This applies only there, and only to a Stop that asks for it (`hold`),
which this page's Stop does. A permission card's Stop is that card's reply
asking for it, so it can only stop that card; the hub holds for a card it
reads from the event log, while a card read only from the pane ("Don't trust",
"Go back") and folder trust reply as before and hold nothing. SDK and Claude sessions ignore the request and
show no line; Oracle's Stop, an older page's Stop, a Stop the terminal refuses,
and a Stop with nothing waiting or being delivered behave as before, and write
nothing. While such a Stop is being decided the drain MUST NOT type anything
from the queue: a message it claimed meanwhile goes back to the head. Only
after the terminal has taken the interrupt, or the plan or permission card its
Stop answer, such a Stop MUST mark every waiting message, and one already
claimed for delivery, with that Stop's time; a claimed message whose delivery
is then refused comes back to the head still held. A card's Stop whose key
went out counts as gone through even when Copilot does not confirm it in time:
the error is shown and the queue is held. When the turn ends without Copilot
confirming the card's answer, its Stop succeeds, as the composer's Stop does,
and holds; an Allow keeps its error (#1189). A Stop on a card whose Allow is
still awaiting confirmation holds nothing, and neither does a second Stop on
a card whose first Stop is still awaiting confirmation: only the answer that
Stop sent counts. A stale card's Stop is refused as any stale reply, before
anything is typed, and holds nothing: a 409 "Permission request is no longer
pending", shown with its text, or, when the terminal no longer shows that
card, a 409 "The terminal permission request is no longer active", or, when
it changes as the first key is sent and tmux sends nothing, a 409 "The
terminal changed or entered copy mode before keyboard input" (#1189). The
same check of another card's answer, when it starts, is a 409 with its text
too: a newer card stored ahead of it, or a question the terminal no longer
shows. A
message whose text is already in Copilot's box when Stop is pressed is in
delivery, not waiting: it goes out, and that Stop waits up to 1.5 s for its
turn to show and stops it. Any Stop within 2 s of a submit (a direct Send's
too) waits like this.
While any of several overlapping Stops is still being decided, the drain types
nothing. A Stop pressed just as the
turn ended still holds, so the next message does not start by itself. The
drain MUST NOT deliver a held head, nor poll it. A Send
meanwhile goes out at once and the held messages stay; a Queue joins the held
FIFO, in an errored session too, and so does a queued slash command; what must still be queued, a steer or a message's Send that waits for the turn or
for unheld work ahead of it, or a model switch, goes in before the held
messages, not held, so the held messages run on the new model too. While a
turn runs, the page sends a slash command as a Queue, as before, so it joins
the held messages too, except a model switch; its own Send now runs it. A held
message's own Send now sends only that message. The composer MUST say
"1 message waiting since you pressed Stop." or "N messages waiting since you
pressed Stop.", counting the messages that Stop holds, with **Send it** or
**Send them**, also while background commands run. That button sends the
queue's reorder with `release` naming that Stop; the hub then ignores the
order, lets go of that Stop's marks, and clears a refusal of the head, so the
FIFO drains and tries it again; a `release` naming an older Stop is refused.
Sending them works in an errored session too; an error logged after **Send
them** leaves the queue as main leaves one in `error` (#1188). A
held failure's line is shown instead while there is one. A held steer at the
head does not make the queue read **Steering when ready**. As on main, a touch
composer offers no Queue at idle. Best effort: a hub restart while the Stop is
decided, or a failed write of the marks, leaves the queue going on as before; a
stop typed in the terminal holds nothing; a message queued later, Oracle's
or a scheduled one too, joins the held queue; an older hub or node ignores
`hold`, so its Stops, the card's too, hold nothing; a message already in Copilot's
own queue (behind background commands, or a slash command) is dropped by Stop
as before, not held; a second Stop within 5 seconds sends no key, as before,
but still holds; two card Stops at the same instant whose first key fails
may hold the queue although nothing was stopped, since every doubt holds and
the line offers to send it. Edit, remove, reorder, Close,
Delete, and Clear treat a held message as any other.

The queue region MUST say **Steering when ready** only while a tmux session is
running and its runnable head is a non-command steer. A head held behind
recovery or an unsettled dispatch, including an accepted resend still awaiting
its durable acknowledgement, is not runnable. An SDK fallback or idle
queue remains **Queued for later**, later steers behind an ordinary head do not
relabel the queue, and archived or interrupted queues say **Retained until
reopened**. The region's accessible name, description, and per-prompt steer
marker MUST match that same current state.

A tmux queue head waiting only for Copilot's prompt to come back, while Copilot
works, waits on background shells or agents, or redraws after its turn, MUST
NOT show a status line or count as needing the user, since the queue region
already says the prompt is queued. Such a wait MUST look at the prompt again at
least every 5 seconds, and at once when the event log shows the session going
idle. A wait the person can resolve MUST be shown with what to do: close a
full-screen view in the terminal, answer Copilot's session-in-use prompt or
close the other client, check a terminal whose pane has stayed empty or
unreadable for about 30 seconds, or reopen an interrupted or archived session.

An app-queued terminal prompt MUST be durably removed from automatic retry
before delivery begins. A failed completion write MUST NOT resend the prompt;
the service MUST retain the delivery outcome and retry only persistence. After
restart, an unresolved delivery MUST expose its text as uncertain recovery and
hold later queued work until the reader explicitly deals with it.

An app-queued SDK or Claude prompt MUST remain durable until its complete turn
record is committed. Failed turn admission MUST NOT depend on a compensating
enqueue that can also fail during a storage outage. Native FIFO delivery MUST
recheck idleness at delivery rather than steer a turn that began while queued
command confirmation was being persisted.

Shutdown MUST close new admissions before awaiting provider or storage work.
Already-admitted work MUST finish its commit/registration boundary before
provider teardown; a commit completed during shutdown MUST NOT start a new
provider turn. Unsent queued text MUST be restored or remain as durable,
explicit recovery when the cancellation write is refused. Storage MUST finish
admitted writes and refuse late mutations after shutdown.

Recovery sends MUST retain their per-dispatch delivery boundary through that
admitted lifetime, including generated command prompts and answering-enqueue
transactions. Confirmed-delivery acknowledgement MUST finish before provider
teardown; acknowledgement retries MUST themselves be admitted, and shutdown
MUST wake cancelled retry waiters without attempting another delivery. A storage
outage MUST surface the failed settlement and retain the consumed-token
uncertainty rather than allowing replay or a late write into a closed store.

Queue drains MUST coalesce wake-ups and re-read the committed canonical queue
after a reserved head is edited or removed. Stale reservations MAY retry;
ordinary authentication or storage failures MUST NOT cause a hot retry loop.
A durable reply settlement MUST wake eligible queued work after releasing its
own locks, without clearing a newer question or dispatching from a stopped,
closed, deleting, or already-owned session.

Startup MUST resume eligible persisted native queues without requiring a
post-enqueue completion event. Only previously managed-open native sessions
qualify, and delivery MUST still require current discovery, ownership, a
readable empty native composer, and the normal admission/claim guards.
Unavailable observations or refused claim writes MUST retain FIFO and use
bounded retry. A queued entry MUST NOT by itself create or reopen a native
runtime; unknown prior delivery or an explicitly closed session stays held.
Repeated startup MUST NOT duplicate delivery or create additional pollers.
An unmanaged owner that discovery lists again MUST hold its queue behind Reopen,
except for work the app queued to that live owner: the next discovery pass that
lists the owner MUST grant that work recovery, lifting the hold and waking the
queue. The queue write itself MUST NOT grant recovery, and committed work MUST
keep its admission even if publishing it fails; a restart before that pass
leaves the queue held behind Reopen. A direct send MUST re-check the hold
immediately before typing and be refused with nothing sent. A Reopen that
settles during a discovery pass MUST NOT be interrupted by it.

An explicit recovery token MUST match the current failed prompt. For Claude,
accepting a token-bearing retry MUST atomically retain one canonical FIFO entry
and consume that recovery, including retries requested while idle. Replayed or stale tokens
MUST NOT dispatch or enqueue another copy, or clear a newer recovery. Unrelated
ordinary sends MUST NOT consume recovery. A new uncertain provider-start outcome
MUST remain explicitly uncertain; the supplied token is not proof of delivery.

A failed prompt with messages queued behind it, and no delivery or recovery in
progress, MUST show as a held queue: a line above the message box quoting the
failed message's first 30 graphemes (cut at a space among the last 10 when
there is one) and how many messages wait, with Send again and Skip it. The
session row's status MUST be "Queue held", or Working while a turn runs. While
the hold exists, the red "may still be in the terminal" warning for the same
failure MUST NOT show. While the line is on screen, neither does the "Delivery
could not be confirmed" note for a copy of that failure in the box. The open
on-screen keyboard hides the line (and the #1127 line), and the note MUST then
show for a copy of an uncertain failure. The line MUST NOT write the message
box and reads one thing from it: whether the box holds this failure's copy,
that is, whether the session's draft (the parked one behind a history preview)
is not empty, is not a queued edit, and carries this failure's token; a Send
from the box carrying that token holds it while it is on its way, though it
empties the box. While it does, the line MUST NOT quote the message or offer Send again, since the box's
own Send is that answer; it says "2 messages are waiting behind the one in the
message box, which may not have arrived. Sending it again may deliver it
twice: send it from the message box, or skip it." (or "which wasn't sent. Send
it from the message box, or skip it.") and offers Skip it only. During a
hold, a session's draft (the parked one behind an open history preview) that
is empty, with no queued edit open and no dictation listening or finishing
into it, MUST carry no failure token, however it was emptied (typing, a
dictation that leaves nothing, a deleted history preview), and the copy of
the failure the token answers (by its current or an earlier name) MUST NOT be
put back, not even after a later Send while the failure still holds, nor after
a reload (a renamed failure may be offered again), so words typed after it are
a new message. A different failure that arrived meanwhile is not declined, and
its copy is offered. Selecting the copy and
typing over it never empties the box, so that stays an edited copy. A box
emptied by its own Send on its way is not empty here, since that Send's answer
decides about the token. After a reload, the unconfirmed Send's text comes
back with the token of the failure still shown; once no failure is shown, it
comes back with its "Delivery could not be confirmed" warning and no token. A
copy in the box keeps the token it was handed: a failure renamed by a resend
(its claim or a prepared decision) MUST list the tokens it had before
(`replaces`, the last eight), and a new failure lists none. The line and the
box treat a copy whose token is among them as this failure's copy while the
box has text, and nothing in the browser is re-stamped. The hub MUST answer a
Send carrying one of those earlier tokens without sending or writing anything:
a 409 that may not have been delivered (`uncertainDelivery: true`) with a
receipt naming the current token, so the box's next Send answers the current
name. An older computer that renames without `replaces` behaves as before:
the copy is treated as another failure's. The hub's refusal of other work
while a recovery's resend awaits its receipt is decided before anything of
this message is claimed or written: it MUST be a definite 409
(`uncertainDelivery: false`) whose receipt names that recovery's failure. A
refusal of a Send that carried no token (a history preview's Send carries
none, and the copy parked behind it keeps its own binding, also when that Send
is accepted; a refused one returns its text to the draft parked behind it, as
before, so both are in the box before the next Send, which answers the failure
with what the box then shows), while messages still wait behind the
session's failure, binds nothing, since the line answers that failure: the
words come back as the person's own, without a token or a warning. With
nothing waiting there is no line, and the words take the receipt's token, so
the next Send answers that failure. A declined copy belongs to its session's
line: when /clear replaces the session the decline is dropped, and the new
session offers the copy again; a deleted session's decline is forgotten. This does not promise anything more for older
paired computers: one that renames without `replaces`, or that names an open
resend while nothing waits, behaves as before this change; with messages
waiting, own words stay unbound with them too. Otherwise Send
again MUST send
the original with the failure's token, classified as the box classifies it,
refuse one this app would answer itself, and leave the box, and any dictation
or recording into it, as it is. Both answers MUST be disabled only while a
send from the box or this window's dispatch of a queued item is on its way;
saving, removing or reordering a queued item, an upload or a transcript into
the box does not affect them. Skip it
MUST be refused with 409
unless the token still matches, while the session is retained, and while a
delivery or recovery is pending; otherwise it clears the failure, settles an
error status, leaves a notice quoting its text, and wakes the queue. Skip is a
hub call only: the box's copy goes, or loses its token, by the rule for a
failure that goes away. A copy this window's own refused Send bound to the
failure therefore keeps its text, warning and token after Skip until the next
Send is refused once. A box Send carrying the
token of the failure its copy answers that is refused with 409, no receipt and
a whole body confirming nothing was handed over, while no recovery claim is
live and the session's failure no longer answers to that token, MUST let go of
the token, keep the text and the "Delivery could not be confirmed" warning, so
the next Send is a new message (a token among the current failure's earlier
names still answers it, and is kept); a lost answer, or a 409 whose body is
missing, cut or unreadable, keeps the token. The hub's refusal of a recovery
token that has already been used (and, for Claude, of a recovery the session
changed before admitting) is decided before anything is handed over or stored,
so it MUST say so (`uncertainDelivery: false`); an older computer that omits
it keeps the token, as before.
While an answer from the line is out, neither the line nor the box MUST send
again, and the hub MUST NOT show the failure while a recovery claim on it is
live; while it is hidden so, no window restores, clears or unbinds a copy of
it, even into a box cleared meanwhile, and a refused Send again shows it
again. A computer
that does not advertise Skip it MUST NOT show it, and the line then MUST NOT
mention skipping. Skip it MUST stay at the line's right edge whether or not
Send again is beside it, and Send again leaving while it has focus (the box
takes the copy) MUST hand focus to Skip it.

While the hub's own Ctrl+Q delivery has not started, and the event log shows
the turn over, no card waiting, no question or permission pending in the log
or on the session, no background agent and an attached
background shell running, the same place MUST say "Copilot is holding the last
message sent from the queue until its background commands end.", with nothing
to answer, until the message starts or those shells end. It is derived on each
read of the log and never stored; a held queue shows instead when both apply
(#1127). In a short UI v2 window the held queue's line, like the row of an unfinished
recording (§6.3), takes the status row's place; this line leaves
the row in place, since its task count leads to those commands.

If provider lookup fails before a query is registered, its unstarted queued
admission MUST be restored before completion cleanup can erase it. Refused
restoration MUST retain durable recovery, and cleanup MUST preserve newer owners.
Editing a queued prompt MUST leave the original in place until a save or
dispatch is accepted. Edit MUST be refused with a reason while recording, or
while a file or audio added before it has no attachment row or transcript yet,
so canceling the rewrite cannot discard that work. Desktop Enter and Save to
queue update that exact item without moving it. When the owning provider
advertises targeted dispatch,
the explicit Send action MUST send the named item and its rewritten contents,
not the queue head or a newly appended copy. Without that capability the UI
MUST offer an explicitly labelled save, not pretend to send immediately.
History previews MUST NOT be saved or dispatched as queued rewrites. Command
validation MUST use the owning session's current catalog and expanded paste
contents; app-only commands MUST NOT run as a side effect of editing.

Targeted queue delivery MUST be admitted only while the session is available
and idle. Its claim MUST be durable before provider invocation, preserve the
original item and queue position in public snapshots, and exclude that item
from automatic draining. A definitive refusal MUST restore the original,
unchanged item. An accepted receipt settles delivery independently of turn
completion. Missing receipts, transport timeouts, and failed outcome writes
MUST remain visibly unconfirmed and MUST NOT trigger automatic retry.
Discarding an unconfirmed claim MUST require explicit confirmation and its
exact attempt identity; discarding MUST neither resend nor cancel provider work.

Claims MUST remain safe across restart and rollback. The attempted item is
removed from the persisted runnable queue and retained in the existing
uncertain failed-prompt recovery format, with the original item recorded in
claim metadata for current readers. An older runtime therefore sees recovery
work, not an automatically runnable duplicate. The app does not claim an
atomic transaction with an external provider.
Drafts MUST persist independently per computer/session and MUST survive session
switches, failed sends, and clear replacement IDs.
Recalling history MUST preserve the unsent draft durably; a reload restores that
draft, not the historical preview. Sending a preview MUST NOT discard the draft
behind it or acknowledge a failed prompt owned by that hidden draft. This also
applies to local `/statusline`, `/clear`, `/restart`, and argumentless `/cwd`
previews, including any replacement session created by clearing.

A pending submission MUST retain its complete text and paste metadata until its
request is accepted, independently of anything written in the meantime. Reloads
and unsuccessful requests MUST restore that submission without automatically
sending or queuing it. When delivery cannot be confirmed, the composer MUST warn
that the message may already have been sent or queued. Matching transcript text
or the absence of a previous failure marker MUST NOT be treated as acceptance of
an unconfirmed request.

Queued-edit identity and pending-dispatch state MUST be stored with the
versioned composer draft, including collapsed-paste payloads. Starting a
targeted send MUST move its text into an owned pending submission, leaving new
writing independent. Acceptance uses the same durable receipt rules as an
ordinary send. A reload with unconfirmed queued delivery MUST keep the rewrite
attached to its target and block resending even if a later snapshot has an empty
queue. Compatibility text MUST not outlive the ownership protecting it during
partial browser writes.

A failure to save composer state MUST leave the current text editable and warn
that the saved copy may be out of date. Message and queue admission MUST require
successful writes of the pending state, generation marker, and expanded legacy
draft copy. Failed admission MUST dispatch nothing, preserve the editor and its
history draft, and release the sending gate. Repairing partial writes is
best-effort and MUST NOT turn failed admission into a send; if repair also fails,
the user MUST be told to copy their text before reloading. A later successful
save clears the storage warning but MUST NOT automatically send anything.
Storage failures after confirmed acceptance MUST NOT restore the accepted
message over newer writing. Unsaved recovery-identity changes are retried with
the next composer save.

Successful requests MUST record acceptance by submission identity before
retiring pending browser state. The generation marker reserves space for at
most 64 receipts containing the original computer/session key and submission
ID, not message contents. Receipts MUST survive failed draft cleanup, including
reload, and MUST NOT acknowledge another session's submission. Retirement writes
the legacy copy before removing the pending identity from the versioned copy;
only receipts no longer referenced there may be pruned. Newer legacy edits
still take precedence over an old snapshot.

If acceptance evidence cannot be written, the tab MUST retain the accepted
submission and newer editable draft in memory and explicitly warn that its
confirmation is not saved. A reload may then restore the submission as
unconfirmed; it MUST NOT be automatically resent or presented as definitely
unsent. Definitive recovery when all browser writes are denied requires server
support: a client request ID bound to the payload and logical session lineage,
durable acceptance recorded with the operation, and a receipt lookup or
idempotent retry that cannot submit it twice. The client-only fallback does not
provide that server guarantee.

Best-effort preference storage MUST NOT authorize composer submission or retire
delivery receipts. If saved draft storage cannot be read at startup, typing
remains available but sends and draft writes stay blocked until a reload can
recover the saved state. The UI MUST warn the user to copy new text first.
A recovered writable session draft MUST show **Recovered saved draft** until
edited. Ordinary draft persistence does not need a permanent success label.
The recovery indicator MUST NOT replace storage, delivery-uncertainty,
failed-submission, or queue warnings.

Pastes longer than 20 lines MUST appear in the composer as
`[Paste #N - L lines]`, numbered within the current session draft. The exact
pasted text MUST remain embedded in the draft and replace its label when the
message is sent or queued. Shorter pastes MUST remain ordinary editable text.
Collapsed pastes MUST survive reloads, session switches, failed sends, and
clear replacement IDs without losing, duplicating, or reordering content.

### 6.3 Recording state

- Starting microphone capture MUST replace the bottom action panel with a
  compact Cancel, timer, and Stop & transcribe strip.
- Recording controls MUST remain below the text panel.
- Cancel MUST discard the audio, in memory and on the device, without
  transcription.
- Stop & transcribe MUST submit the recording for transcription and append only
  the resulting text to the originating draft.
- Recording MUST NOT send a prompt automatically.
- While any capture runs (a recording, live dictation, or Oracle's recording
  or Conversation), the browser MUST be asked to keep the screen on, from the
  tap that starts it until it ends, and asked again when a hidden page returns.
  For live dictation that is until its final text has come, up to 35 s after
  the microphone closes, because a phone that locks suspends the page.
  A capture MUST NOT wait for that or fail because of it.
- Every capture MUST ask for the same microphone: one channel with echo
  cancellation, noise suppression, and gain control. Where the browser would
  ask again for the next one, or does not say, a microphone that is released
  MUST stay on, muted, for up to 5 minutes, and the next capture MUST use it
  without a question, also when live dictation falls back to recording. One
  whose capture never started MUST be stopped instead, and so MUST a ready one
  when the capture that was to take it is cancelled or cannot start. A ready microphone
  MUST be let go at once when the page is hidden or goes away or the system
  ends or mutes it, and MUST NOT be kept where the permission is, nor be shared
  by two captures.
- While live dictation or a recording runs, in a session or Oracle, its audio
  MUST also be stored in this browser's IndexedDB, a second at a time, with
  where it belongs and when it started. Oracle's Conversation MUST NOT be. The
  audio MUST be deleted once its text is in a saved draft, when it was
  cancelled or discarded, when the hub answers that nothing was said in it
  (`NO_SPEECH`, §7.2), when its session's computer is unpaired (one being made
  or read then, once that is over), and after 24 hours. No other answer or
  failure MUST delete it, nor MUST closing the session before its text comes. A
  browser without IndexedDB or Web Locks stores nothing and works as before.
- A recording whose microphone ends by itself, as in a call or on a locked
  phone, or whose recorder fails, MUST be transcribed as if it had been stopped,
  so that nothing is lost and nobody has to press anything.
- Audio left by any other end (the page was closed or reloaded, the phone ended
  it, the connection broke, or the hub refused it or gave no answer) MUST be
  offered in a row above that session's or Oracle's message box: "Recording
  from 4:12 PM wasn't finished (0:42)." and the reason, where there is one,
  with **Get the text** and **Discard**, the oldest first and one at a time.
  To such audio, whose text did not come, nothing MUST happen by itself: no
  upload, retry, or insertion.
  - Get the text MUST upload the audio as a recording is, to the computer that
    transcribes now, and add the text where a finished recording's goes. The
    audio MUST be deleted only once that draft was saved; text that cannot be
    saved MUST NOT be added either. A failure, here also "No speech", keeps the
    row and gives the reason, as a failed Discard does.
  - A session's recording MUST also store its computer's pairing
    (`lifecycleGeneration`). It MUST be offered, and its text added, only while
    that computer does not have another one, both being known; that MUST be asked
    again when the text arrives. What is not offered goes after 24 hours.
  - A recording another tab is still making or reading MUST NOT be offered, and
    every open tab MUST follow what one of them does with it, also when it is
    closed while it does.
  - In a window 420 px high or less, or 600 px where it is upright, the row MUST
    wait while a held queue's line shows, so that Send and the microphone stay
    in view.
  - The reason a text did not come MUST be said once: by the row alone where the
    row comes into view, else (another session is open, the keyboard hides it,
    or another line or an older recording has its place) by the error at the
    bottom as well. A failed save MUST be said once too. Where the message holds
    the text, the message box's own alert says it, and the row asks to check
    whether the message has the text, which is right after a reload as well.
    Where Get the text added nothing, the row alone says it, as every failure of
    that button: whoever opened another session meanwhile reads it on return.
  - Audio a day old MUST be deleted when a message box opens or a capture ends.
    One that cannot be deleted MUST NOT hide the others.
- Limits of that row, accepted: up to the last second may be missing; words
  that were shown but not finished come back only through Get the text; the
  text goes at the end of the draft, not at the old caret; after a broken
  connection the confirmed words stay in the draft, so the text repeats them;
  anyone who uses the same browser profile can see and read what is left, as
  with drafts; the computer that transcribes writes the upload to a temporary
  file, as for every recording; and a page that ends between saving the draft
  and deleting the audio offers it once more. Where the browser's own storage
  fails, a recording that cannot be deleted, also a cancelled one, is offered
  until it can be, and one whose text is in the message but could not be saved
  is offered too. The row then says that the message has the text, or asks to
  check that, and only Get the text adds it again. Audio left before its
  session was deleted is out of reach, and goes after 24 hours.

## 7. Attachments and audio

When using a Microsoft Dev Tunnels URL, the browser MUST reject session
attachments, Oracle attachments, and selected or recorded audio when the
multipart request would exceed 16 MB (16,000,000 bytes), allowing for
framing. The tunnel limit takes priority over app size errors, and a later
error in the same selection MUST NOT erase the tunnel warning.
This does not change the app's upload limits on other access paths.

### 7.1 Documents

- Multiple selected, dropped, or pasted files MUST process in source order.
- When a clipboard event exposes one or more `File` objects, paste MUST attach
  those files and MUST NOT insert clipboard fallback text into the composer.
  Text-only clipboard content MUST retain the normal short- and long-paste
  behavior.
- Each attachment MUST show its filename, size, and upload state. A failed
  upload MUST remain available for retry; removing a completed attachment MUST
  remove its exact draft reference. The stored upload remains session-owned and
  is removed by the existing clear or delete cleanup.
- Pasted files are available only when the browser exposes them through
  `ClipboardEvent`/`DataTransfer`. The app cannot read arbitrary filesystem
  paths or files copied by browsers that provide text only, so the file picker
  MUST remain available as the fallback.
- Supported documents include PDF, CSV/TSV, Kusto Query Language (`.kql`),
  Excel, Word, Markdown, text, JSON/YAML, OFX/QFX, and common images.
- Maximum file size is 25 MiB.
- Files MUST be stored on the selected session's owning computer under
  `~/.agentic-remote/uploads/<session-id>/`.
- Directories MUST use mode `0700`; files MUST use mode `0600`.
- Filenames MUST be sanitized, basename-only, normalized, and UUID-prefixed.
- Creation MUST prevent overwrite and symlink reuse.
- Upload paths MUST append to the originating draft without auto-send.
- Uploads MUST be removed on clear or delete.

### 7.2 Audio transcription

- App settings MUST keep one transcription computer for recorded and live
  dictation as the paired computer ID plus its durable lifecycle generation,
  independently of Conversation's computer. Renaming that pairing MUST
  preserve the selection. Removing or replacing it MUST require reselection
  and MUST NOT send recording bytes, open a live stream, or fall back by name.
  A legacy name or ID MUST migrate only when it uniquely identifies one
  current pairing without a fresh replacement route or known detach history.
  Otherwise it MUST remain unavailable. Speech-to-text model availability
  MUST use the same selected pairing as dictation; results from a pairing
  that is no longer selected MUST NOT be shown.
- The browser MUST pin the selected transcription pairing before recording
  or when taking in an attached audio file, before it waits in an upload
  queue. Pinned uploads and live ticket requests MUST use
  `/api/transcriptions/pinned` and `/api/dictation/pinned-tickets`; a rolled-back
  hub that does not recognize them MUST NOT cause the browser to retry the
  pinned request through a legacy endpoint. The hub MUST refuse uploads
  with a missing or stale pairing pin before consuming the audio. A pending
  delegated upload MUST recheck the exact pairing and that it is online
  immediately before sending bytes,
  including after any node identity recheck.
- Audio capture and selection MUST support AAC, FLAC, M4A, MP3, MP4, OGG, WAV,
  and WebM.
- Maximum audio size is 25 MiB and maximum duration is 15 minutes. The computer
  that transcribes MUST accept 5 seconds more, because a recording that stops
  itself at the limit ends a little after it. Audio that states no duration, as
  a browser's WebM recording, MUST be held to the same limit by what is decoded
  of it.
- Conversion and transcription MUST run on one computer the deployment
  designates, defaulting to the hub.
- A deployment MAY assign transcription to a paired computer. The hub MUST then
  forward the recording over the authenticated node API and MUST NOT retain it.
- An assignment naming an unpaired or offline computer MUST fail the recording
  with an actionable error instead of silently transcribing elsewhere.
- The computer that transcribes MUST use Parakeet. `auto` (the default) MUST
  use the configured model directory (`AGENTIC_REMOTE_PARAKEET_MODEL_DIR`) or
  the installed `parakeet-ultra` profile if present and not rejected by setup.
  An explicit `parakeet` setting leaves model validation to the worker.
  Retired Whisper settings MUST NOT stop the service from starting: a
  `whisper` engine setting MUST warn and behave like `auto`, and
  `AGENTIC_REMOTE_WHISPER_*` settings MUST be ignored. An unknown engine MUST
  fail that computer's startup. A hub that delegates transcription MUST NOT
  read or load an engine of its own.
- Parakeet MUST load the model once in a worker process isolated from the
  server, decode one recording at a time with at most one more waiting, and
  refuse further concurrent recordings with `429`. A hub that transcribes for
  itself MUST load the model at startup; a node MUST load it on its first
  recording or live-dictation stream and keep it loaded.
- A missing model, failed worker, or expired decode deadline MUST return an
  actionable `503` without disrupting chat. A hub MUST continue to accept
  transcripts and allow the previous timeout budget for older paired computers.
- A successful (`200`) response MUST NOT carry an empty transcript; a recording
  without recognized speech MUST fail with `422` and the code `NO_SPEECH`, also
  through a hub that relays it. No other failure carries that code, and a `422`
  without it, as an older computer sends, says nothing about speech.
- Setup, and so update and promotion, MUST install the `parakeet-ultra`
  profile with the voice installer's pinned and verified download before it
  restarts the service, printing the model's licence notices before any
  network access, and MUST reuse a verified installation without network
  access. It MUST skip a hub whose assignment names another computer, matched
  against this computer's name and id as the server matches it, and say so; it
  MUST also skip, saying why, when that identity cannot be read, on a platform
  without a pinned model, and when opted out with `setup --no-voice-model` or
  `AGENTIC_REMOTE_VOICE_MODEL=off`, an opt-out it MUST keep for later setups.
  A failed download or verification MUST only warn: setup and promotion MUST
  still succeed, and the next setup MUST retry. Setup MUST discard the retired
  `whisper` selection without setting a replacement; startup MUST NOT download
  the model.
- `agentic-remote doctor` MUST report that model as active with its directory,
  missing, skipped with the reason, or failed, without failing the diagnosis,
  and MUST warn, without failing it, about retired Whisper settings.
- Source and converted WAV artifacts MUST use private temporary storage and
  MUST be deleted after success or failure.
- Only transcript text MAY be retained in the draft.
- The original iPhone Voice Memo or Files item remains user-owned and MUST NOT
  be deleted by the web app.
- Copilot SDK audio attachments are not a transcription interface. The app MUST
  continue converting speech to text before calling Copilot.
- GPU acceleration MAY be enabled only when a working driver produces a
  measured improvement. CPU transcription MUST remain a safe fallback.

### 7.3 Live dictation

- When the transcription computer runs the Parakeet engine, the session
  composer's microphone and **Dictate to Oracle** MUST show dictated words in
  the text box while the user speaks: confirmed and tentative words at the
  caret, replacing any selection. Nothing MAY be sent or queued automatically.
  The text box MUST grow with the dictated words up to its maximum height and,
  past it, keep the newest words in view, also before text that follows them,
  unless the reader has scrolled away from them.
- The browser MUST stream 16 kHz mono PCM16 over a same-origin WebSocket that
  takes a single-use ticket bound to its Origin, address, and selected
  transcription pairing, under the hub's Host and Origin policy. The browser
  MUST capture that pairing before attempting live dictation. A change to
  the pairing before issuance or redemption MUST refuse the ticket. The hub
  MUST route the stream to the computer that transcribes its audio, relaying
  to a paired computer over the authenticated node API, and MUST NOT retain
  what it relays.
- The hub MUST revalidate the transcription computer's ID and lifecycle
  generation before capability lookup, while a paired connection is pending,
  before recording upload, and before every relayed audio frame. A changed
  pairing MUST close the stream without forwarding that frame.
- Partial and final text MUST reach only the socket that sent the audio. Audio,
  partial text, and final text MUST NOT be written to disk, logs, or the
  browser's saved drafts before dictation ends, except the audio the browser
  itself keeps until then (§6.3); logs MAY carry stream IDs,
  counters, durations, and outcomes. Live dictation MUST NOT submit anything
  to Oracle on its own or synthesize speech.
- A Send or Enter pressed during dictation sends once its final words are in.
  If another message from that box is still being sent by then, it MUST NOT
  be deferred or dropped silently: it is announced as "Not sent: another
  message is still being sent. Your words are in the message box."
- Live dictation MUST decode with the transcription computer's Parakeet worker,
  and a live pass MUST run only while that worker is idle, so recordings never
  wait behind it. A worker that has not started, or has stopped and can start
  again, MUST count as available and be started for the stream, which waits up
  to 60 s for it; only a failed worker makes live dictation unavailable.
- A transcription computer MUST run at most one live stream; another start
  MUST be refused as busy. Streams MUST be bounded: frames of at most 32 KiB,
  15 minutes of audio (then a final text), at most 12 s of backlog, 5 s
  heartbeats with a 15 s stall limit, and a final text within 30 s of Stop.
- While dictating, the microphone control MUST become **Stop dictation** with
  **Cancel dictation** beside it, keep 40×40 px targets at 320 px, and show the
  state in words. Enter, Send, Ctrl/⌘+Enter, and Queue MUST stop dictation,
  wait for the final text, then send or queue it as they would typed text,
  from the session it was dictated into and only while that session is still
  open, or for Oracle while its panel stays open; a cancelled or failed
  dictation MUST send nothing and keep its text in the draft. Send and Queue MUST wait while the final text arrives. On a
  desktop, a click that starts dictation MUST hand the keyboard to the text box
  once listening begins, unless it was moved elsewhere meanwhile, and a click
  on Stop MUST leave it there, so Enter sends; a key press on the microphone
  MUST keep focus on it, so pressing again stops, and a phone MUST keep its
  keyboard down. Stop MUST put the final text in the span; Cancel MUST restore
  the draft and any replaced selection. Edits beside the span MUST survive; an
  edit inside it MUST hand the text to the user and stop dictation.
- Opening another session MUST stop dictation and put its final text in the
  draft of the session it started in.
- Ending dictation MUST keep changes the saved draft received meanwhile, such
  as the person's own refused send coming back, adding the dictated text
  instead of replacing them. A failed message the hub reports waits until
  dictation in that box has ended. Side questions and queued-message editing MUST wait until
  dictation ends.
- Losing the microphone, backgrounding or locking the page, or an audio
  interruption MUST end dictation visibly and keep the confirmed words. A
  failed engine or connection MUST also keep them and show the failure where
  the composer shows its errors.
- Without the Parakeet engine, with the transcription computer offline or on
  an older release, with another stream running, or without
  AudioWorklet, the microphone MUST fall back to recording and uploading
  (§7.2), announcing why, only if the captured pairing is still the selected
  one. Otherwise, it MUST ask the user to start again without opening the
  fallback microphone.

### 7.4 Speech-to-text models

Settings → Models → Speech to text lists the speech-to-text models this
release runs, as they stand on the selected Dictation and transcription
computer. See [the design](design/speech-to-text-models.md).

- The catalogue MUST contain only models this release can run: the pinned
  profile models of `config/oracle-voice-profiles.json` (Parakeet Ultra;
  Nemotron 3.5 and Zipformer English, Oracle voice's streaming recognizers).
  Each card MUST show the model's name, a one-line description, download and
  disk size, languages, licence, what it is used for, and its state there:
  **In use**, **Installed** (every file its engine loads is present), or **Not
  installed**. A computer that cannot report them leaves the state unknown and
  says why. The engine MUST read as unavailable, and no model as **In use**
  for transcription, on a computer with no Parakeet model to load (missing, or
  rejected by its last setup) or whose Parakeet worker has failed.
- Each card MUST show **Speed** and **Quality** as published benchmarks:
  figures the model's maker, or the project that packages it, published,
  never figures measured on the computer. Each figure MUST name its test set
  and hardware, or say that its source does not, and the card MUST link every
  source it cites, with its date (the publication date, or when an undated
  page was read), and say how what was measured differs from what this app
  runs (for example, full precision on a GPU against an int8 build on the
  CPU). The figures MUST be read as text, not shown as a meter or score,
  because they come from different test sets and hardware.
- Every figure MUST come from its source unchanged, apart from stating a
  published real-time factor as times real time. A figure for the model a
  build was made from MUST say so, and an average that mixes word and
  character error rates MUST say that too. A model without a published
  figure, or installed as a build the figures were not checked against, MUST
  say "No published benchmark" rather than show a number. A directory
  `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` or Oracle voice names counts as the
  pinned build only when it is where setup or voice-install put it (followed
  through links); the list MUST report any other as the `custom` build. The figures live with the catalogue (`SPEECH_MODEL_BENCHMARKS` in
  `shared/transcription-models.ts`), keyed to the pinned build; a new pin
  needs them checked again.
- Speed MUST be seconds of audio one device transcribes per second (times real
  time), or, for a streaming model whose source publishes no such figure, how
  many live streams one device keeps up with at once. Quality MUST be the
  error rate: the source's average over several test sets when it publishes
  one, otherwise its hardest English test set, with its other published
  figures (by language, or on an easier set) beside it.
- The hub MUST serve `GET /api/transcription/models` under its Host and Origin
  policy, routed to the selected Dictation computer by its exact pairing,
  through its pairing-authenticated `/node-api/transcription/models` route, which refuses
  browser origins. The hub MUST validate what a node reports: a list naming no
  model it knows falls back to the catalogue, and what releases that measured
  models (2.16 to 3.2) add is ignored. Each listed model MUST carry
  `measurable: false`, which hubs on those releases require. A computer
  without the route MUST be asked to update, and an unpaired or offline one
  named, without failing the page.
- Where the transcribing computer can manage its models (3.4 and later,
  `manageable` in the list), each card MUST offer what applies to it and show
  the rest as text:
  - **Download** a model not installed there, only from the pinned asset of
    its profile in `config/oracle-voice-profiles.json` (its speech-to-text
    archive; never a profile's voice), over HTTPS only, redirects included. It
    MUST first check that the disk has room for the archive, what it unpacks
    to, and 100 MB more (`507` otherwise), refuse a second download on that
    computer while one runs (`409`), stream under the pinned size while
    computing its SHA-256, refuse a size or digest that differs, unpack with
    the checks `voice-install` applies (the same extractor), and only then
    rename it into `<data directory>/models/speech/<build>`. A failed,
    cancelled, or interrupted download MUST leave nothing behind, including
    across a restart; the unpacking MUST end with the server that started it.
    Progress MUST show while it runs, it MUST be cancellable until the checked
    model is being put in place (`409` after), a cancel MUST answer once the
    download has stopped, and its end MUST be announced.
  - **Use** an installed model for recordings and live dictation without a
    restart. The computer MUST load it beside the current model, wait until no
    recording or live dictation is being transcribed (giving up after 10
    minutes), put it in place, and only then record the choice in
    `<data directory>/transcription/active-model.json`. A model that fails to
    load, or stops before it takes over, MUST leave the current one in place
    and say why. Only a copy found where setup, `voice-install`, or Settings
    put it can be used; setup's Parakeet does not count once setup has failed
    to verify it, as with the default `auto` engine (a forced `parakeet`
    engine still loads it), and a model Oracle voice runs from elsewhere is
    offered for download instead. Live dictation that
    starts after the switch uses the new model. Without that file, or while
    the model it names is not installed, the environment's default applies
    (`auto` finds Parakeet Ultra); releases before 3.4 ignore the file, so a
    rollback returns to that default.
  - **Delete** a model only when Settings downloaded it there and nothing uses
    it: not the model in use, not one being switched to, not one Oracle voice
    loads, not one the worker holds after it failed, and never one setup,
    `voice-install`, or `AGENTIC_REMOTE_PARAKEET_MODEL_DIR` put there, which
    the card names instead. Nothing MUST start using a model while it is
    being deleted. Deleting MUST ask first, starting on **Keep**, and then
    remove the model at once.
  - Each installed model MUST show the space its files take and what installed
    it. Errors MUST show on the card they concern. One change runs at a time
    from the page. A download or switch MUST stay shown, and followed,
    through a moment the transcribing computer is out of reach. The engine
    readout MUST name the model in use, and live dictation's availability
    MUST be asked again once another model takes over. When a download,
    switch, or delete takes away the button keyboard focus was on, focus
    MUST stay on that card, unless the user has moved on: on what can be
    pressed next, else on the model's name.
- The hub MUST serve model actions under `/api/transcription/pinned-models/`:
  `POST :modelId/download`, `DELETE :modelId/download` (cancel),
  `POST :modelId/use`, and `DELETE :modelId`. The request MUST carry a
  non-empty allowed `Origin` and the pairing pin from the displayed list.
  The hub MUST refuse a pin that no longer matches the selected Dictation
  pairing before dispatch. The browser MUST NOT retry a pinned action through
  a legacy route, and the hub MUST NOT return stale model state for a pairing
  that changed during the request. The
  paired computer's `/node-api/transcription/models/…` routes MUST require
  its pairing token and refuse browser origins. A computer without them MUST
  be asked to update.
- Every catalogue model can transcribe. Zipformer and Nemotron decode each
  window as a finished stream; Zipformer is primed with a second of silence,
  which it needs to hear a window's first words, and its capitals are written
  in lower case, keeping "I". Nemotron detects the language itself. A
  recording gets twice its length with either of them, never less than
  Parakeet's ten minutes, and the hub waits for that.

### 7.5 References to other sessions

- Typing `@` in the message box MUST list the open sessions of all computers
  whose title holds every word typed after it: at most 8, the latest activity
  first, never the session being written to, each with its title, computer, and
  state, worded as in the Sessions list. The `@` MUST start the text or follow white space, and what follows it
  runs to the caret, on one line.
- The menu MUST open only while typing, never for pasted or dropped text or as
  the caret passes an `@`, and MUST NOT open while asking aside, dictating, or
  recording, or for a session still starting. It MUST NOT come back when the
  reader returns to a draft.
- Its choices MUST keep their places while it is open, with new ones after them.
  One that is closed, or renamed so that it no longer matches, MUST go.
- Up and Down move, Enter or Tab chooses, on phones too, and Escape puts the
  menu away until the next `@`. Without a menu, and while an input method
  composes, every key MUST keep its usual effect.
- The menu MUST use the command menu's roles and name its active option to the
  message box; its opening is announced once for each `@`. A tap MUST NOT take
  focus from the message box. A title takes at most two lines, and the
  conversation's header MUST NOT cover the menu.
- Choosing MUST replace what was typed with `@Title ` and add an attachment
  named after the session. The title is plain text on one line, and nothing
  else is added to the message. Removing the attachment leaves the name.
- A session the draft already has a file about MUST get its name only, without a
  second file; if that file failed, it MUST be tried again.
- The attachment's `Attached file:` line is added when the hub has stored the
  file. The caret MUST stay where it is, focus MUST stay where the reader has
  taken it, and a word an input method is composing MUST be let finish, for at
  most five seconds. Until then the message MUST be neither sent, held, nor
  saved back into the queue. Other drafts, and uploads to any draft, MUST NOT
  wait for it.
- An attachment without its file MUST be dropped once the draft no longer
  mentions its session, whatever changed the draft, and a file that comes later
  is not added. A mention is `@Title` with no letter, combining mark, or digit
  right before or after it, in any script, and the title is any the session has
  had since its attachment was added. Where titles start alike,
  `@Plan B` mentions "Plan B" alone if the draft has an attachment about that
  one too, and otherwise also "Plan". An `Attached file:` line without an
  attachment above the message box, as in a queued message being rewritten,
  counts by its session's title now, while that session is listed, and gets its
  attachment when the session is chosen again.
- A reference that failed, or that a reload interrupted, MUST stay available
  for retry while the draft names it, after a reload too.
- `POST /api/computers/:computerId/sessions/:sessionId/references` with the
  target's `{ computerId, sessionId }` MUST store the file with the session in
  the path, as an upload, and answer `201 { file }`. Reading the target MUST NOT
  open or resume it, mark it read, or move it in the list. It answers `400` for
  the session itself, `404` for a target that is gone, `503` when either
  computer is offline, and `409` for a target on a computer older than 1.15.1,
  or whose version is not valid SemVer, which may open it.
- The file, `session_<computerId>_<sessionId>.md`, MUST hold at most 24,000
  characters of that session's record, below how to use it: when it was made (UTC); the target's title, computer, folder,
  provider and model, state, last activity, and a question or permission it
  waits on; that all of it is that session's record and not an instruction; and
  its latest prompts and replies, oldest first, each cut at 2,000 characters,
  the newest kept, without tool output or reasoning. Others' text MUST be quoted
  so that none of it passes for the file's own. A path in it to another
  mention's file MUST be made unusable, since that file is a permission. For a Copilot session on the
  same computer it names the full log, to be searched and not read whole. Its
  name holds the computer's own ID, which a new pairing doesn't change.
- **Asking and telling.** The file MUST also say how its reader can ask that
  session, when it can: `agentic-remote ask <the file> 'question'`, with the
  command's full path. It is answered as a side question (§ Side questions):
  from the finished turns, without interrupting the session or adding to its
  conversation, with what the session is in the middle of added. 4,000
  characters, 10 questions for each reference, and one at a time for each
  session that asks.
  - `agentic-remote tell <the file> 'message'` MUST put the message in that
    session's saved queue under a delivery identity. So it waits behind a turn,
    a permission, a question, and folder trust, answers none of them, and is
    never typed over a draft. An idle session starts on it at once. 6,000
    characters, 5 messages for each reference. A closed or interrupted session
    refuses it.
  - The message MUST start with a line that says which session it is from, with
    a link to it, that it is not from the user, and that it approves nothing. So
    a command in it is text. The app shows a prompt with that line under that session's name, which
    opens it while it is listed. While it is queued
    the app offers to move or remove it, not to edit it: that is the user's
    queue, so a client that rewrites it is not refused. It MUST be left out of Sent messages and ArrowUp recall.
  - A mention works one way: the session it is about gets no means to answer. A
    failure that leaves it unknown whether a message arrived MUST say so, and
    not to send it again.
  - The file is the permission. The computer of the session it was made in MUST
    keep the target and what is left beside it, private, and store each use
    before it asks. It MUST accept only such a file in its own uploads.
  - The session can be asked or told only if it is Copilot's and that computer reaches
    it: its own sessions, or on a hub those of its paired computers. Otherwise,
    and on a node that keeps no permissions, the file is only a summary and the
    attachment MUST say **Summary only** with the reason. A computer that is
    offline, or too old for one of the two, is told when it is used.
  - A target that was cleared or deleted, or whose computer is no longer paired,
    MUST NOT be followed to another conversation: the answer asks for a new
    mention, as it does once the questions or messages are used up.
  - `POST /agent/references/ask` and `/tell` serve the commands on hubs and
    nodes. They are outside the Host allowlist of `/api/`, and MUST refuse a
    request with an `Origin`, `Sec-Fetch-Site`, or forwarding header, or from
    another address than it was sent to. All of this guards against mistakes and
    runaway use, not against a program of the same user, which can call the hub
    as it is.
- In v2, the chip of such a file in a prompt MUST show the session's current
  title and open the session while it is listed, and otherwise copy the path.

## 8. Session files and Knowledge

### 8.1 Read-only workspace browser

- The chat folder button MUST open at the selected session's current working
  directory.
- All paths MUST be relative to and confined within that directory.
- Absolute paths, traversal, hidden path segments, and symlinks escaping the
  root MUST be rejected.
- Hidden files/directories MUST be omitted by default. Visibility MUST be
  checked on both the requested path and its canonical target; an alias
  MUST NOT make a hidden target visible.
- Markdown and HTML MUST support rendered and raw views labeled Preview and
  Source. HTML MUST be a distinct file kind, not rendered as Markdown.
- HTML Preview MUST render in an opaque-origin iframe sandbox without scripts,
  same-origin access, permissions, referrers, navigation, forms, popups,
  downloads, frames, plugins, or network assets. A restrictive CSP before the
  document content MUST allow only inline CSS plus data images and fonts.
  Audio, video, and their source/track elements MUST be removed, including
  data-backed media and elements inside templates; media loading MUST be
  denied by CSP. Interactive and navigation markup MUST also be neutralized
  before rendering. Source MUST preserve the exact file text.
- Rendered Markdown across the app MAY convert only exact `<br>`, `<br/>`, and
  `<br />` raw HTML nodes (case-insensitive) to hard breaks. All other raw HTML,
  including break tags with attributes, MUST remain inert; raw HTML parsing
  MUST NOT be enabled. Code fences, inline code, escaped tags, and Source mode
  MUST retain their original text.
- Mermaid diagrams: a `mermaid` fence in a session's conversation messages,
  its side-question answers, or a document in the reader MUST show a framed
  viewer matching the native apps; Oracle replies and prompt and plan cards
  show it as code. The viewer's header has the label Mermaid, a Preview /
  Source toggle, Zoom out and Zoom in in 25% steps from 50% to 300% with the
  percent as status text (each button disabled at its bound, and both hidden
  in Source), Copy source, and Expand. Copy source MUST copy the exact fence
  text and announce Copied or
  Copy failed politely. Expand MUST open a full-viewport dialog with its own
  Preview, Source, zoom, and copy controls; Escape or Close MUST return focus
  to Expand, and Tab MUST reach the diagram's own links before wrapping. The
  selected view MUST be marked at 3:1 against its track. In the phone layout
  (960 px wide or less), and in any frame 480 px wide or less such as a docked
  reader's, the inline header MUST stay in one row, as in the native apps: no
  label, a single Show source toggle, and the percent and copy status kept for
  screen readers only, with the Copy button's icon showing how a copy went. An
  inline frame MUST stay under half the screen's height (480 px at most), so a
  swipe over it can still scroll the conversation; at 100% the diagram fits
  the frame's height and, in a wide frame, its width, while in a narrow one it
  keeps its natural width so text stays legible and scrolls sideways. In the
  expanded dialog a diagram at 100% fits only the dialog's width, so a long
  one scrolls down with legible labels; as narrow as a phone it takes the
  larger of the width and height fits. Neither fit exceeds its natural size. A
  sent message holding a diagram takes its bubble's full width, and in UI v2
  its details take a row of their own above the diagram rather than a column
  beside it. A node's tooltip MUST also describe the node or its link, which
  is named by its visible label (a class's name, not its stereotype), in the
  expanded dialog as inline; a tooltip showing when its diagram is replaced
  or the dialog closes MUST be put away. A
  zoomed diagram MUST stay a crisp SVG that scrolls inside its frame without
  clipping; a sideways swipe over it MUST NOT open the Sessions drawer; the
  frame MUST be reachable by keyboard to scroll it, and the header tools MUST
  wrap rather than clip in a narrow frame. Until the first drawing is done the
  frame holds a fixed-height Preparing Mermaid placeholder. Diagrams follow
  the Graphite or Light appearance. A diagram that cannot be drawn MUST show
  its source with a note, and zoom stays unavailable. Rendering MUST keep
  Mermaid's strict security level and load Mermaid only when a diagram appears.
- The document outline MUST remain Markdown-only and keyboard-accessible
  without pushing document content away.
  Repeated headings, colliding slugs, and reference headings MUST navigate to
  their own rendered positions in both Knowledge and session-file outlines.
  Copying a code fence MUST require an explicit action, retain its exact text,
  and report clipboard failure rather than claiming success.
- Drawing a Markdown preview MUST NOT freeze the app, however long the
  document: past a small size it MUST be parsed off the page's thread and
  drawn in parts, showing its opening first; a long table, list, quote,
  paragraph, or fence is filled across several, and a fence's copy waits until
  all of it is drawn. The final page MUST equal a
  whole-document render, and an opening the whole document reads differently
  MUST be replaced. A section, the outline, and a remembered scroll offset
  MUST apply to the Preview once it is wholly drawn, waiting through a switch
  to Source; only then MAY a section be reported missing. A reader who scrolls
  the Preview before then keeps their place.
- Relative Markdown document links MUST open through the owning workspace or
  Knowledge root without navigating away from the app. Section links MUST stay
  inside the displayed document, with unique anchors for repeated headings.
- An `http(s)` link to another origin in a session's messages, a question or
  plan card, Oracle's answers, a document, or a Mermaid diagram MUST open in a
  new tab (`target="_blank"`, `rel="noopener noreferrer"`), never in the app's
  own view; an installed app leaves it to the system's browser view.
- Refused links, missing documents, and missing section anchors MUST report an
  explicit error without discarding the current document or conversation draft.
- Text previews MUST be limited to 2 MiB.
- PDF previews MUST be limited to 25 MiB and rendered in the browser with
  PDF.js.
- Search MUST be scoped to the currently viewed folder.
- Search MUST bound file count, result count, individual text size, and total
  text bytes, and SHOULD skip generated dependency/build directories.
- Preview and search reads MUST stay bounded if a file grows after its size
  was checked. Search MUST charge the total budget for bytes actually read,
  even from files later refused.
- Insert path and Ask agent about file MUST update the draft without auto-send.
  File references MUST belong to the current online owning computer and session.
  A history preview MUST NOT replace the hidden unsent text or collapsed pastes
  when a reference is appended. A cached session-file preview MUST be reopened
  when the session or its working folder changes.

### 8.2 Phone reading mode

- Sessions, Knowledge file navigation, and the reader MUST fill the available
  phone viewport, rather than leaving an unused strip beside a narrow drawer.
  File navigation MUST have its own full-height phone surface, not share the
  visible height with the session list.
- Layout MUST honor the visual viewport and safe areas when the keyboard opens.
  Phone text inputs and selects MUST use at least 16px text without disabling
  browser zoom.
- Selecting a file on phone MUST hide the tree and search controls.
- The preview MUST use the full workspace panel with readable 16px-or-larger
  text.
- Back to files MUST restore folder navigation.
  Switching from files to Sessions and back MUST preserve the file tree's
  scroll position; a CSS-hidden surface MUST NOT overwrite it with zero.
- PDF page controls MUST remain reachable without overlapping the home
  indicator.

### 8.3 Knowledge

- Knowledge MUST be the single place for reading files; there is no separate
  saved-paths panel.
- Root creation MUST be entered from Knowledge itself, not from the Sessions
  sidebar.
- Opening Knowledge with an active session and no configured roots MUST open
  the root picker on that session's computer and current working folder. The
  user MAY add that folder directly or browse to another readable folder.
- A knowledge root is a computer plus an absolute folder and MUST be browsable
  with no session in existence.
- A session MAY explicitly link one root from the shared Knowledge catalog.
  The association MUST belong to its owning computer and stable session ID,
  survive hub/client restarts, and remain separate from the session's cwd.
  Several sessions MAY link the same root while keeping separate reading
  positions. Linking MUST NOT copy files, mount a remote folder, activate an
  agent, or send a prompt.
- The session Knowledge API MAY create or select a dedicated folder by a
  relative path under the session's unchanged cwd. Path mode MUST resolve and
  create the folder on the session's owning computer, MUST NOT accept an
  absolute path or another computer, and MUST reject traversal, hidden or
  sensitive segments, symbolic links, and resolved escapes. Creation MUST use
  verified no-follow directory handles so a concurrent cwd or ancestor
  replacement cannot redirect a new segment outside confinement. The response
  MUST expose the canonical absolute Knowledge base path and persist the
  canonical owner-returned session cwd as its confinement. Every later read
  through a path-created root MUST atomically resolve and verify that the root
  remains a non-symlinked descendant of that cwd before resolving the requested
  entry.
  File reads MUST open the resolved entry without following a replacement
  symbolic link and verify the opened file identity before reading content.
  Paired nodes MUST acknowledge that they applied this confinement; the hub
  MUST reject a confined response from an older or rolled-back node that omits
  that acknowledgment. Confined roots and their confinement metadata MUST
  persist outside the catalog file earlier hub releases read, so a rolled-back
  hub hides them instead of serving them unconfined, and upgrading again
  restores them. A confinement added to an existing catalog root MUST be
  recoverable across restart: retain it only when a path-mode binding for the
  claimed root ID and root path exists at the exact committed revision,
  otherwise roll it back. Finalization MUST promote only the claim token
  associated with that binding commit. Before a later update advances the
  binding revision, any pending claim proven by the current durable binding
  MUST be finalized. Session replacement and deletion MUST also finalize a
  matching committed claim before moving or removing its binding. Creation
  rollback MUST NOT remove a pathname after only a prior identity check; when
  identity-bound directory removal is unavailable, it MUST retain a randomized
  quarantine rather than risk deleting a replacement.
- Path-first updates MUST use the same persisted revision and replacement
  lineage as catalog-root updates. Saving the same current folder MUST be a
  no-op. Active and historical sessions MUST be handled passively;
  changing Knowledge MUST NOT open or resume them. Persisted reads MAY succeed
  while the owner is offline, but path validation or creation MUST fail
  explicitly until the owner is reachable. If catalog finalization fails after
  the binding commit, the API MUST return `503` with the committed binding so
  callers continue from its revision instead of retrying stale input.
- A session MAY root its Knowledge tree at a nested folder inside a shared
  root. The nested path MUST persist with the hub-side session association and
  MUST use the canonical path returned by the owning computer's listing, not a
  caller-supplied symbolic-link alias. The nested path MUST
  become the true top of that session's tree: parent folders above it MUST NOT
  appear in scoped list, file, breadcrumb, or relative-link responses.
- Choosing a shared root or the session folder MUST open a recursive subfolder
  browser without changing the shared root choices. Browsing changes only the
  pending session choice. **Save this root folder** MUST be the explicit action
  that adds the browsed folder to the shared catalog and selects it for the
  session.
- Root associations MUST use separate hub metadata. Opening Knowledge MUST NOT
  silently promote browser-local reading positions into hub associations.
  An unassigned session with no remembered position MUST offer an explicit
  working-folder suggestion or root choice, not another session's document.
- Root updates MUST compare the persisted revision. A rejected update MUST
  retain the pending choice for review/retry instead of silently overwriting
  another client's change. An explicit unlink MUST remain distinguishable
  from a session that has never had an association.
- Choosing a root MUST allow any folder on the owning computer that the user can
  read, not only the home directory. Session working directories remain
  confined; a root is read-only. Legacy unconfined roots MUST still pass
  through readable-directory validation so missing or unreadable roots return
  mapped client errors. An older paired node that lacks the standalone
  validation endpoint MAY use its legacy unconfined listing path; confined
  roots MUST continue to fail closed without capability acknowledgment.
- A root MUST be validated on its owning computer, and every path browsed under
  it MUST stay inside it. Catalog and session root snapshots MUST persist the
  canonical path returned by the owning computer rather than an alias or
  symbolic-link spelling supplied by the caller.
- Validation and pending Knowledge responses MUST belong to the same pairing
  lifetime that requested them. Re-pairing the same computer ID MUST NOT revive
  old responses or make a stale validation create a root.
- Root creation MUST recheck registration after persistence. A re-pairing
  announced by another tab MUST allow fresh requests without reviving older
  responses or removing the new pairing's roots.
- Initial and reconnect computer snapshots MUST preserve newer computer events.
  An older partial session refresh MUST NOT undo a newer computer removal.
- The reader MUST reopen the root, folder, and document last being read, so
  returning does not mean choosing them again. Changing folder MUST remain an
  explicit action.
- A URL MAY name a Knowledge document with `computer`, `session`, and a
  root-relative `file` query parameter. Opening or changing that URL MUST select
  the session, use its authoritative root association, load the document's
  ancestor folders, and open the document. File paths MUST continue through the
  owning computer's normal root-confinement validation.
- User-driven Knowledge file navigation MUST update `file` in the address.
  Closing the panel or returning to its folder MUST remove `file`; reopening a
  remembered document MUST restore it. Browser Back, Forward, reload, and a
  manually edited `file` value MUST update the reader without creating
  duplicate history entries during restoration.
- Knowledge MUST open as a panel beside the selected session, docked next to
  the conversation or expanded over it, and MUST NOT be a second sidebar tab.
- Whether the panel is open, and how much room it takes, is a workspace mode:
  it MUST persist across session switches, so a document being read is not
  dismissed by moving to another session.
- Hiding Knowledge MUST remember its last visible mode. The open/close shortcut
  MUST reopen an expanded panel as expanded and a docked panel as docked,
  retaining the docked reader's saved width. Hiding the panel MUST NOT replace
  that remembered visible mode.
- The docked desktop reader MUST support resizing its left edge with a pointer
  or the arrow keys, with Shift taking larger steps. Home or a double-click
  MUST restore the responsive default width. The preferred width MUST persist
  in browser-local storage, remain bounded by the available workspace without
  crowding out the conversation, and MUST NOT affect phone full-screen reading.
- Each session MUST keep its own reading position — root, folder, and
  document — and switching sessions MUST show that session's position.
- Reopening Knowledge or switching between docked and expanded modes MUST
  refetch the active document in place while preserving its root, path,
  fragment, view mode, and scroll position. A late refresh MUST NOT replace a
  newer root, folder, document, or session selection.
- Clearing a conversation replaces a session rather than deleting it, so the
  removal event MUST name the replacement and every client MUST carry that
  session's reading position across rather than discard it. The hub root
  association MUST follow the same replacement lineage, including
  reconciliation after missed events, without overwriting an explicit
  association on the recipient.
- File navigation MUST stay in the same place in every mode, so choosing a
  file does not depend on how much room the reader is taking.
- Reopening the panel MUST resume the tree where it was left rather than
  scrolling back to the top.
- Returning from a file-to-draft handoff to the same session's unchanged
  document MUST preserve its scroll, section anchor, and rendered/raw view.
- Folders MUST expand in place as a tree rather than replacing the listing, so
  a parent stays visible while a child is open. Children are loaded on first
  expansion and reused afterwards.
- File listings SHOULD put folders before files and sort names naturally.
  Root selection MUST identify the owning computer and keep full paths
  available. A compact selector MAY open a scoped chooser instead of keeping
  every root permanently expanded.
- Removing a shared root MUST require an explicit impact confirmation and
  MUST NOT delete files. Referencing sessions MUST retain a named unavailable
  association rather than silently switch to another root. Deleting a session
  removes its association, not a root shared with other sessions.
- Refreshing a folder MUST preserve the open document. Failed refreshes MUST
  remain visible beside their branch, with existing loaded entries retained
  and a reachable retry action.
  A superseded load MUST reject stale contents and release only its own loading
  state, without clearing a newer request's state across file, session, root,
  or pairing changes.
- Expanded folders MUST be remembered per root, and reopening a remembered
  document MUST open the folders above it.
- A folder that cannot be read MUST report the failure on its own branch and
  leave the rest of the tree usable.
- The tree MUST expose `tree`/`treeitem` semantics with expansion state and
  depth, and support ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, and End.
- Knowledge stores root metadata on the hub; file content MUST remain on the
  owning computer.
- Ask agent about file MUST append a root-qualified file reference to the
  selected session's existing draft without sending it. It MUST be disabled
  with an explanation when there is no session, the session belongs to
  another computer, or the owning computer is offline. This action MUST reveal
  the composer (docked reading on desktop, conversation on phone), retaining
  the document for reopening.


## 9. Runtime configuration

- The UI MUST expose model, reasoning effort, numeric context capacity, and
  agent mode.
- App settings MUST expose independent optional default model IDs for Copilot
  and Claude. Blank defaults MUST preserve each provider's own default.
- App settings MUST expose a default agent mode for Copilot and Claude,
  Interactive unless changed. A new session MUST start in that mode, whether
  SDK- or tmux-backed, and persist it so recovery restores it; a mode the
  provider refuses MUST fail creation rather than start another mode.
- Provider defaults MUST apply only when creating a new session; existing
  sessions MUST keep their selected runtime model and mode.
- Context choices MUST show token capacity rather than labels such as Default or
  Long.
- Supported modes are Interactive, Plan, and Autopilot.
- SDK mode changes MUST use the session mode RPC.
- tmux runtime changes MAY restart the process with model, effort, context, and
  mode flags while preserving session state. A restart, and the rollback of a
  change that failed, MUST relaunch with the runtime the session runs now (a
  `/model` switch included), not the command line it was started with: each
  of model, effort, context tier and mode the session's runtime knows
  replaces its flag. Copilot's settings events leave out an effort or tier
  the session doesn't have, so once the model is known a missing effort or
  tier has no flag; only a runtime without a model keeps the command line's.
  A mode it doesn't know keeps its flag, and a named mode also drops `--plan`
  and `--autopilot`. A failed Clear restores the old session the same way.
  Restart, Clear and a runtime change hold the session's queue, take in its
  event log, act on the session as stored then (a turn logged since is
  running, so a restart change is refused), and release the queue after: a
  queued `/model` is never typed during the relaunch and runs after it. A
  runtime change loads the model catalog before it holds the queue, so nothing
  waits on the network between reading the log and the relaunch. When the log
  can't be read, Restart, Clear and a runtime change refuse (503) and change
  nothing; Recover goes on. Clear refuses, clearing nothing, when a message
  was queued after it was asked for, also while it waited for the session.
  Right before it relaunches, each of Restart, Clear and a runtime change
  reads a terminal's log version, then checks that the session is still idle
  and nothing is being handed over (Restart also waits for a recovery seed
  being delivered), and that the log is the version it took in; otherwise
  it refuses (409, "The session had new activity meanwhile, so nothing was
  changed. Try again.") and changes nothing; a version that can't be read is
  the 503 above. A runtime change also refuses that way when the session's
  model is no longer the one the settings were based on: the dialog sends
  that model as `baseModel` to a computer that queues `/model` (never stored
  or passed to Copilot); without it, the model the session had when it was
  asked (noted before the catalog loads). So it can't undo a `/model`. Without
  a log only a session with no conversation yet passes, so it can be set up
  before its first message; Restart also lets through one whose delivery
  never got a log (a pending handoff or a failed message), which it recovers
  without resending.
  Once the dialog's options are loaded, only their conversation size counts;
  without one the size is unknown. Reading the settings doesn't mark a session
  idle while a queued message is being delivered.
- On a computer that advertises `supportsModelSwitchCommand`, in a Copilot
  terminal session, a change of the model alone, at what `/model` gives, MUST
  be queued as the command `/model <id>`, idle or working. Without that
  capability the dialog is unchanged. The switch happens in place without a
  restart. `/model` gives the model's default effort and its long window when
  it offers one (Copilot 1.0.129), and picking a model MUST preselect exactly
  that: its default effort, or "This model's own default" when it advertises
  none. Sent to be queued, it always goes into the hub's queue, behind
  messages already queued, whatever the session's status, and shows as the
  queue's own row with Remove. Like any queued command it goes in when the session is idle,
  and beside background shells only: the event log has the turn over with a
  shell running and no background agent, and it is submitted with Enter after
  the checks every queued command gets. Background agents hold it as they hold
  everything else, and in a session in error it waits like every row, so
  there a model change restarts Copilot as without the capability. It starts
  no turn, so the session's status stays what the
  log says and what was queued after it follows without a further completion.
  The shells' busy row after it is no turn either: its response is read as at
  an idle prompt, so a refusal (an unknown model) is reported as for every
  queued command, and the queue goes on.
- A terminal session's model, effort, context tier and mode follow the log's
  `session.start`, `session.resume`, `session.model_change` and
  `session.mode_changed` events; the first three name a tier or `null`
  (Copilot 1.0.77–1.0.129). A message's model counts only when none of them
  names one. A named tier
  wins. `null` on a model change `/model` made (source `model_command`, or
  none given) is what `/model` gives: `long_context` where the loaded
  catalog offers that tier, otherwise `default` (with no catalog the tier
  stays, and once the catalog loads only the runtime is folded again from
  the log, leaving the transcript and its order alone; a log that can't be
  read then is the 503 above for Restart, Clear and a runtime change); on any other model change (managed settings, startup) and on a
  start or resume it keeps the tier. A model change, and a start or resume
  that names its model, gives its effort as it is: left out or `null`, the
  model has none. A message's model never replaces `auto`. A runtime change records
  when it relaunched, and events older than that, a mode change included,
  never override it. The
  context limit is the catalog's window for the tier: the long limit (or the
  maximum) for `long_context`, the standard one for `default` (the maximum
  only for a model with one window), none for a model a loaded catalog
  doesn't list. Since `session.usage_info` never reaches a terminal's log, its
  context size is always the log's estimate. An exact count kept from before
  it became a terminal (the move to tmux drops it) never stands in for one:
  without an estimate the size is unknown.
- That switch MUST NOT be offered when the conversation's size or the model's
  standard window is unknown, or the conversation is larger than the standard
  window, the smallest `/model` can leave; an estimated size needs a quarter
  of room (the estimate × 1.25 within the window). The model's overall maximum
  prompt size is its standard window only for a model with one window (no long
  tier). Copilot would stop on its compact dialog. While the size isn't known,
  the line says so, and that a model change restarts Copilot. A
  conversation that grows past the window after the change was queued makes
  Copilot ask in the terminal, as a typed `/model` does.
- Any other change (effort other than the default, context size, mode) keeps
  the restart and applies only while idle. Model and context MUST say under
  its fields, as a polite live region that describes Apply, what the current
  choice does, when, and why, and MUST name a `/model` already waiting in the
  queue (with several, their number and the last one, without promising that
  removing one keeps the current model; a new switch then runs after them).
  For a restart change it says that the waiting `/model` runs after it and
  changes the model again. In a session in error the same line speaks, with
  a model change planned as a restart. It doesn't suggest changing only the model when the pick is the model the
  last waiting `/model` switches to, or while the queue waits on a failed
  message. When the
  queue waits on a failed message (a failed send, or an error on its head)
  every line begins, once, with "The queue is waiting on a message that
  failed."; a switch folds it into its timing: "The queue is waiting on a
  message that failed; this switches after it, without a restart." ("after
  the queue" when anything else waits, a switch included). When the
  current model is unknown the line says "The current model isn't known; this
  sets <model>." next. The effort sentence is left out when a blocked queue, a
  waiting switch and an unknown current model come together, so the line
  stays at about three sentences. Apply reads "Apply
  after the queue" when anything is queued or the queue waits on a failed
  message, "Apply after this turn" while a turn is in progress (running or
  waiting; a session in error is treated as idle, restart changes included;
  without the capability settings change only while idle, as before),
  and is disabled when nothing changed (with the capability, picking the
  session's model again undoes the pick, in error too)
  or the pick is the waiting switch (the last one, compared by model id). An
  untouched form is no change, but a current model missing from the catalog
  makes the shown model a change. The form MUST be the session's settings with
  only the user's edits on top, each setting and the conversation's size taken
  from the session once it moved since the options were asked for (even if it
  moved back or was cleared), and from the options' answer until then. Picking
  the session's own model undoes the model pick. Without the capability the
  form keeps the old dialog's choices. After Apply it
  announces "Model change queued: <model>." when the returned queue holds
  the row this Apply added; nothing when the hub reports that it could not
  hand the switch over: a new failed send, or that row in error (its own
  failure message speaks; one that was there before Apply does not count,
  and while the added row is queued only its own error does); and "Model change sent: <model>."
  whenever the switch was handed over, Copilot refusing it included:
  Copilot's own answer stands in the conversation. An Apply that fails shows
  its error as an alert.
- What a queued model switch doesn't promise:
  - When a turn starts at the last moment, the hub refuses the switch as an
    uncertain delivery, as it does every queued command; it does not retry it
    by itself.
  - The hub does not check that the prompt holds exactly `/model <id>` before
    Enter; the paste checks every queued command gets apply.
  - A restart change stays possible while idle with messages waiting; the
    hub's own check decides when it applies.
- Partial runtime failures MUST surface explicitly and MUST NOT persist false
  success.
- Provider-specific capabilities MUST be derived from advertised runtime
  options rather than assuming Copilot and Claude have identical controls.
- Model IDs, names, and capabilities MUST come from Copilot CLI or Claude
  discovery, not an embedded model list. Documentation examples and test
  fixtures MUST use neutral synthetic models rather than named offerings.
- The composer runtime summary MUST show a neutral model-family glyph beside the model. Classification uses model identity, not the owning provider or execution backend; unrecognized models use a generic glyph. These original glyphs are not official brand marks.
- Opening Model and context or App settings MUST request a fresh catalog from
  the owning providers, bypassing browser and SDK lifetime caches without
  restarting sessions. Concurrent discovery requests MAY share one in-flight
  request; a subsequent opening MUST trigger another discovery request.
- A transient provider-authentication failure during startup MUST NOT leave the
  runtime model catalog permanently empty; model discovery MUST retry when
  runtime options are requested.
- Runtime option loading MUST reconcile stale terminal status before deciding
  whether Apply is available.
- Shared mode labels MUST NOT imply identical provider semantics. Provider
  differences MUST be documented in `docs/provider-compatibility.md`.
- A session MUST remain owned by exactly one provider. Agentic Remote MUST NOT
  merge, translate, or claim to transfer conversation history between Copilot
  and Claude.

### 9.1 Appearance

- App settings MUST offer named, accessible accent-color presets including the
  original Agentic green.
- The selected accent MUST apply to primary actions, focus states, activity
  indicators, and other non-semantic accent treatments.
- Warning, error, computer-identity, and background-task colors MUST retain
  their semantic meaning.
- The accent MUST follow the settings profile (§9.3) and fall back to Agentic
  green for an unknown value.
- Appearance MUST offer System, Graphite, and Light. System, and an
  appearance never chosen, MUST follow the device's `prefers-color-scheme`
  live; Graphite or Light MUST pin it on every device.
- The saved appearance MUST paint before the app bundle loads, so a Light
  choice never flashes dark.
- The top-left brand mark and browser-tab icon MUST use the fixed Relay
  artwork in Agentic green and remain independent of the chosen accent.

### 9.2 App settings layout

- App settings MUST group settings by what they are about, in this order:
  - **Models**: new sessions' defaults per provider, then **Speech to text**
    (§7.4): the computer that transcribes, its engine, live dictation
    availability, each speech-to-text model with its published speed and
    quality and the actions that download, switch, and delete it, and this
    browser's microphone permission. Unless that is allowed or blocked, it says
    how this browser stops asking, or that an installed iPhone or iPad app is
    asked each time it is opened, and that the microphone stays on, muted, for
    up to 5 minutes after a recording.
  - **Folders**: one card per computer with the folder new sessions start in,
    then Oracle's (blank means the same as new sessions).
  - **Remote machines**: computer pairing, removal, version, and connection status.
  - **Oracle**: Oracle's model and effort, response style, and which activity
    notifies you.
  - **Notifications**: this device's notification permission and subscription,
    plus the hub's push-device inventory.
  - **Scheduler**: Oracle's scheduling permission defaults, only while the Scheduler view preview is effective.
  - **Interface**: Appearance, Status line, Collapsed categories show (kept
    with the hub's categories), Keyboard shortcuts, Preview features.
  - **Skills**: per-computer skill discovery and explicitly confirmed enable/disable changes.
  - **App**: Display name, Settings sync, Health, Hub connection (only inside
    an already installed native shell), App updates.
- Each section whose scope is not obvious MUST say whether it is **Synced** or
  kept on **This device**.
- Searchable categories and a content pane MUST provide access to each group. Phones MUST offer a category list and an All settings button on each category page.
- Opened from Oracle's model, App settings MUST open at Oracle's model; Manage computers MUST open Remote machines; the main settings entry MUST open Models.
- Search MUST find every rendered field label, including preview names, status-line items, and keyboard shortcuts, and show its matching card without changing saved values.

### 9.3 Settings profile

The hub keeps one settings profile, shared by every device that opens it. The
hub has no per-user identity, so different hubs keep separate profiles and
people sharing a hub share its profile. See
[the design](design/settings-profile.md).

| Scope | Settings |
|---|---|
| **Synced** | Appearance, accent, status line, new-session runtimes, new-session folders, session sort, computer order, desktop rail order, Oracle's response style, what notifies you, preview features |
| **This device** | Keyboard shortcuts, panel placement and widths, Oracle's Ask/Delegate mode, Knowledge reading positions, notification permission and push subscription |
| **Never in the profile** | Drafts, queues, transcripts, credentials, push subscriptions |

- The browser's notification permission and its management ID/grant stay
  local. The hub owns the redacted inventory and durable revocation records;
  neither subscriptions nor grants enter the settings profile.
- A change MUST apply at once, persist on the hub before it is reported, and
  reach other open devices live.
- The hub MUST keep a newer value another device committed after the change
  was made, and the device MUST say so. It MUST NOT silently overwrite either
  value.
- While the hub is unreachable, edits MUST stay on the device and sync on
  reconnect.
- The hub MUST validate every key and value against an allowlist, bound the
  profile to 32 KB, and guard it with the `/api/` Host and Origin policy.
- Preview features MUST default off. A preview that depends on a hub feature flag MUST remain unavailable while that flag is off and show **Turned off on this hub**; once the hub reports the flag off, it MUST also say how to turn it on: set that flag's variable to `on` in the hub's environment file and restart the hub. Stored preferences MUST NOT enable hub behavior. Hub flags come only from the service environment, are read once at startup, and require a restart to change. Their values MUST be only `on` or `off` (case-insensitive, ignoring surrounding whitespace); any other value MUST fail hub startup with the variable's name.
- A device without a copy MUST offer its earlier browser-local settings once;
  the hub MUST keep only settings no device has chosen yet.

#### Preview: UI v2

- **App settings → Interface → Preview features → UI v2** MUST be off by
  default and sync through `previewFeatures` without a hub flag. With it off,
  the existing interface and interaction requirements still apply.
- In the redesigned surfaces, v2 uses at least 44 × 44 CSS px targets for
  coarse pointers and 32 × 32 CSS px for fine pointers instead of the usual
  40 px target (§11). The one exception is the Sessions row overlay a mouse
  reaches above 960 px: its actions are 24 × 24 CSS px side by side (WCAG
  2.5.8's minimum) in every row, with or without **Fork**. Phone layout still
  applies through 960 px.
- V2 Sessions rows show one written primary status. Background-only work
  reads **Working**; the Tasks action is in the session status line rather
  than the row. The status line's task count and **View background tasks**
  (`Alt+T`) open them; Session actions always lists **Background tasks**,
  because a short screen hides the status row for a fork strip, a held queue's
  line, an unfinished recording or the notices' bar. In UI v1 it lists them
  while the status line or its task count is turned off. Row management actions overlay on hover or focus, or open
  from a disclosure on touch. A contrasting inset edge marks the open row
  instead of the outside selection marker. Hidden rows retain their hollow
  marker and accessible name but do not repeat the **Hidden** tag.
- A v2 row of a Copilot session whose computer can fork it MUST offer **Fork**
  after **Mark as read**/**Mark as unread**, in the disclosure on touch screens
  and in the phone layout through 960 px, and in the overlay a mouse reaches
  on a wider screen. It
  opens **Fork session** for that row's session, whether or not it is open in
  the conversation, and is unavailable whenever the header's **Fork session…**
  would be, with the same reason: offline, closing, archived, interrupted, not
  open, or a fork of it still starting. It is held with `aria-disabled` rather
  than disabled, so the focus the dialog gives back stays on it while the fork
  runs. The fork runs in the background as one from the header: the reader
  stays in the list, the open session stays open, and the parent keeps its
  strip for when it is opened. The disclosure says why Fork is unavailable,
  since a touch screen shows no tooltip, and its targets wrap rather than clip
  in a narrow list. In the overlay, a held Fork's tooltip says why. Every
  desktop row overlay uses 24 px targets side by side (WCAG 2.5.8's minimum),
  four with Fork and three in a row without it: four take the width three
  32 px ones took, so Fork covers nothing the overlay didn't.
- The v2 phone bottom bar opens Sessions, Oracle, and Settings, replacing
  swipe-to-open Sessions and the floating Oracle bubble on phones. The
  adjacent **+** opens New session; it does not send or record anything.
  While Oracle can't be opened, its button is disabled and, once the hub
  says why, describes the reason to assistive technology.
- Above 960 px, the v2 rail's top group lists Sessions, Oracle, Knowledge and
  Recently closed, then Host monitor, Notifications and Scheduler while their
  previews are on; Manage computers and App settings stay at its bottom.
  Until the hub confirms Oracle is off, Oracle's place MUST stay held by a
  dimmed, disabled "Oracle, unavailable" entry, so the entries below it don't
  move when its availability arrives.
  **App settings → Interface → Rail order** MUST reorder the top group: each
  entry has Move up and Move down. Where a move is impossible it stays
  focusable but is marked unavailable (`aria-disabled`), dims only its
  chevron so the focus ring keeps full contrast, and does nothing, so a
  repeated press at either end cannot undo the move; and
  **Reset to default** restores the order above. The order syncs as
  `railOrder`, applies to the rail at once, keeps focus on the moved entry and
  announces each move politely. Entries that are off show "(off)", including
  Oracle once the hub confirms it is off (not while that is still loading). A saved
  order ignores unknown and repeated entries; an entry it does not name goes
  right after the one it follows by default. A move MUST keep unknown entries
  in the saved order, each after the entry it followed. The saved order holds
  at most 32 entries: past that, a move keeps every known entry and drops
  unknown ones from the end. The classic rail and the phone bar keep their
  order.
- Above 960 px, v2 MUST keep Sessions on the left and use one resizable
  side panel on the right. It starts open with Oracle first when available;
  Knowledge contains both the tree and reader. Oracle MUST NOT float over
  chat, offer an undock action or occupy another column. Its shortcut moves
  focus between the two composers. Session **Ask** stays above the session
  composer (§3.6), independent of both tabs.
- The tabs MUST share a browser-local width (388 px by default, 340 px
  minimum), with the reader's resize controls (§8.3). The divider's target
  is 32 px wide (44 px for touch) inside the panel's leading edge and MUST
  NOT cover the chat's scrollbar or a panel control. Reserve 360 px for
  chat, collapsing Sessions to its rail first. If both surfaces cannot fit,
  show one with a way back. Hiding and reopening restores the selected tab.
  Reopened while Oracle loads, the panel opens on Oracle once it does;
  Knowledge stands in while Oracle can't be reached, and becomes the
  selected tab when the hub answers that Oracle is unavailable or when a
  file opened in it arrives, staying in front while that file is read
  unless Oracle's tab is chosen. Either way, it still reopens in its saved
  layout.
  Arrow keys, Home and End switch tabs without moving focus into a composer.
  Only a visible Oracle tab counts as open for voice and notifications.
- Resizing MUST preserve the active Oracle editor's draft, selection and
  focus without interrupting composition or taking focus from another pane.
  A paused Oracle reader keeps their place in the transcript as it rewraps,
  including after the panel settles at its width.
  A queue edit MUST stay with its message without saving or sending it.
  A focused Oracle control that remains available keeps the sheet open.
  Repeated controls such as **Details** MUST follow their original message,
  never the same label on another message after a reorder or removal.
  If Sessions collapses while its controls have focus, focus moves to the
  Sessions rail button. A focused side-panel divider stays focused while visible.
  A file focused in the phone drawer's tree stays focused in the side panel's
  tree when the window widens. Show side panel's selected tab takes the focus
  once it shows, and focus left in Knowledge or on its tab as it gives way to
  Oracle moves to Oracle's tab; neither happens after a click elsewhere in
  the meantime.
- Switching to Oracle MUST let a pending Knowledge file selection finish
  without changing focus. Closing the panel, changing session or root, or
  navigating elsewhere in Knowledge, including expanding another branch,
  collapsing the current one or collapsing all folders, MUST invalidate that
  pending read. Expanding or collapsing branches drops only the file being
  read: folder listings and retries already on their way still arrive. A
  section link that finishes loading while Knowledge is hidden scrolls to its
  heading once Knowledge shows. The heading takes focus only if focus has not
  moved elsewhere since the link was followed, and a reader who moves focus
  into the new document before then keeps their place there.
- In the v2 transcript, agent replies and activity rows use the available
  width inside the conversation gutters. User prompts stay right-aligned
  with inline sender and time. Sent uploads show as chips that copy the full
  path, and **Read more** expands a long prompt at the same device limits.
- On v2 phones, the conversation status line keeps the selected items in one
  row, with background tasks, session status, and the queue first. When the
  row overflows, it scrolls by touch or keyboard without hiding items from
  assistive technology.
- In v2, Settings floats above the desktop workspace with category navigation
  beside the detail. Session model configuration remains a separate dialog.
  Neither is a side-panel tab. Phones retain full-screen category and detail
  views. The existing settings groups, scope, sync and validation rules apply.

### 9.4 Scheduler service preview

- The default-off hub `scheduler` flag MUST gate all scheduler construction, state, timers, routes, and startup work. Nodes MUST NOT dispatch schedules, even with that environment flag enabled.
- The [scheduler contract](design/scheduler.md) defines revision-checked CRUD, unique active names, paged history, atomic owner-only storage, durable occurrence/launch identity, and typed hub change events. The independent default-off `schedulerView` UI preview requires that hub flag, uses the shared recurrence engine, defaults permissions and folder trust to Ask, and requires explicit Allow-all confirmation. The UI MUST NOT infer success from idle state or add launch behavior without a runner.
- The dispatcher MUST reconcile every in-flight run before catch-up. Unknown launch or termination outcomes MUST retain concurrency slots and MUST NOT cause automatic resubmission. Replace and runtime expiry MUST await authoritative termination proof, not merely an abort acknowledgement or session idleness.

## 10. Notifications

- The optional default-off hub notification center MUST follow the [durable notification contract](design/notification-center.md). The default-off `notificationPanel` Interface preview adds the client panel and requires the hub flag; enabling either MUST NOT change Web Push delivery policy.
- A notification admission failure MUST be logged without dropping core session, computer, error, or Oracle socket events. A failed write MUST NOT produce a notification invalidation claiming durable success.
- Failure to persist notification read marks after a successful session open MUST be logged without failing the session access.
- Notification-center deduplication MUST be bounded to 10,000 identities and 30 days. At capacity it MUST evict the oldest identity fences not needed by retained records, breaking timestamp ties by identity, rather than reject new notifications. Retained read/dismissed records MUST keep their identity fences; deduplication outside the retained horizon is not guaranteed.

- Notification settings MUST be discoverable under App settings.
- **What notifies you** is synced (§9.3) and the hub applies it to every
  notification it sends, on every device. Unset MUST behave as All activity.

  | Scope | Sends |
  |---|---|
  | All activity | Session, alert, and Oracle notifications |
  | Oracle only | Oracle notifications only |
  | Disabled | Nothing; devices stay subscribed |

  - **Session:** a question, a permission request, or a finish, in any
    session, including those Oracle started.
  - **Alert:** the hub's own health, such as a Copilot CLI that failed its
    startup check.
  - **Oracle:**
    - "Oracle replied" when your message is done, with a plain-text brief;
    - "Oracle couldn't answer" when it fails;
    - "Oracle needs your OK" (high urgency) when it asks to close a session.

    Notifications Oracle decides to send on its own MUST also use this
    category.
- A test notification you ask for MUST be sent whatever the scope.
- **This device** (its browser permission and push subscription) stays per
  device. A blocked permission MUST NOT block choosing the scope.
- Notifications settings MUST list enrolled push devices by management ID and
  editable label, show whether each uses detailed or generic text, and mark the
  device open in that browser. The inventory MUST NOT expose push endpoints,
  encryption keys, or grants. Labels MUST be trimmed, non-empty, and at most
  64 characters.
- Detailed notification text MUST remain the default. Generic text MUST be an
  opt-in for one push device only; the hub's notification scope, per-session
  mutes, and urgency MUST still apply to that device.
- Revoking a push device MUST be durable and idempotent. A stale browser grant
  MUST NOT re-enroll it. A send admitted before the durable revocation commit
  may finish; sends checked after that commit MUST skip it.
- Browser unsubscribe and cleanup after push-service `404`/`410` responses
  MUST remain supported. Push revocation MUST be clearly described as separate
  from gateway access; it MUST NOT change which computers or sessions the
  browser can access.
- Each Oracle event MUST notify at most once.
- While any open app shows Oracle's panel on a visible screen, the hub MUST
  NOT push Oracle notifications. The app MUST report this over its event
  socket and renew it every 30 seconds. The hub MUST forget a report after 90
  seconds, so a frozen phone cannot hold notifications back.
- In a browser or installed PWA, Oracle notifications MUST open Oracle
  (`/?oracle=open`), and opening Oracle MUST clear them.
- Browser/PWA notification clicks MUST open only HTTP(S) URLs on the app's origin. Malformed, non-HTTP(S), or off-origin targets MUST fall back to the app root.
- Canonical schedule notifications MUST originate at the hub scheduler. Nodes MUST NOT forward hub-only schedule notification events, including while hub feature flags are disabled.
- One event MUST belong to one category, so a single event never sends both a
  session and an Oracle notification.
- There are no quiet hours. Browser permission behaviour is unchanged.
- Per-session mute MUST persist on the hub and synchronize across devices.
- Question and permission notifications MUST use high urgency.
- Completion notifications MUST use low urgency. RFC 8030 also defines
  `very-low`, but FCM rejects it, so `low` is the lowest portable value.
- Every session notification MUST include computer, session name, and a
  concise brief. Oracle notifications name Oracle and give a brief.
- Completion notifications MUST say that no action is needed.
- An alert that asks to be notified, such as a Copilot CLI version that failed
  its startup check, MUST use high urgency and replace the previous alert
  from the same computer.
- Opening the related chat MUST clear question, permission, and completion
  notifications from the device notification center.

Priority order:

1. User question
2. Permission request
3. Agent completion

## 11. Mobile PWA behavior

- The app MUST be installable over HTTPS.
- Swipe right anywhere appropriate MUST open Sessions.
- Swipe left MUST close Sessions.
- Horizontal code/table scrolling and Safari's native Back gesture MUST not be
  stolen.
- Mobile controls MUST use at least 40px targets where practical.
- Inputs MUST use 16px text on iOS to prevent browser zoom.
- In installed iOS mode, the app background MUST extend behind the status bar
  and Dynamic Island. Headers, drawer branding, dialogs, and full-height panel
  controls MUST remain below the safe-area inset.
- iOS standalone mode MUST use a safe top fallback when
  `env(safe-area-inset-top)` incorrectly reports zero.
- Mobile header controls MUST meet the safe-area boundary without adding a
  second centered-row gap below the Dynamic Island.
- Composer and dialogs MUST respect the home indicator and visual viewport.
- Keyboard-open sizing MUST follow `visualViewport.height` and `offsetTop`.
  Detection MUST compare the current visible height with a stable unfocused
  baseline rather than assuming `innerHeight` remains unchanged while the
  keyboard opens. A baseline taken at another layout width, before the phone
  turned, MUST give way to the layout viewport's height until a new one can
  be taken with no editor focused.
- In browser and split-size modes, the entire mobile shell MUST follow the
  current visual viewport height and offset even when the keyboard is closed;
  it MUST NOT assume full-screen dimensions.
- With the keyboard closed at compact phone widths (500px or narrower), an
  installed standalone shell MUST stay in normal flow and use the large
  viewport (`100vh`). Its overlays MUST anchor to that shell. iOS can report
  a short fixed viewport even when the large viewport spans the screen.
  Wider installed layouts keep their fixed edges. Neither closed installed
  layout sizes itself from a snapshot of `innerHeight` or `visualViewport`.
- Showing the page again (`pageshow`, `visibilitychange`) and an orientation
  change MUST re-evaluate keyboard state and viewport geometry, because the
  window can change across them without a resize event.
- Leaving an editor keeps the open-keyboard layout for a short gap (200 ms),
  so a press on a button above the keyboard (Send, Dismiss) is released where
  it was pressed. Only focus landing in another editor ends the gap early; a
  button that keeps the focus lets the keyboard state close as the viewport
  settles (#1200).
- The compact installed shell MUST reset document scroll after closing the
  keyboard, leaving a focused control, resuming, or rotating. Retry the
  reset as the viewport settles without moving the open-keyboard layout.
- Installed apps MUST expose a read-only Display diagnostic next to the
  version in Settings, including reported and CSS viewport heights, measured
  safe-area insets, viewport offset and document scroll. Browser tabs do not
  show this diagnostic.
- Relay in Agentic green MUST be the fixed in-app brand, browser-tab icon, and
  manifest icon. App settings MUST NOT expose icon style or icon color
  controls.
- The credentialed Web App Manifest MUST be the sole Home Screen icon source;
  the HTML head and website root MUST NOT define Apple-touch icons that take
  precedence over it. The manifest MUST declare new opaque full-bleed Relay
  PNG URLs at 192px, 512px, and 1024px with purpose `any`, and the service
  worker MUST pre-cache them. Missing Apple-touch probe paths MUST return 404
  rather than the SPA document. An existing iPhone or iPad installation needs
  to be removed and re-added before a shipped launcher-icon or install-time
  status-bar change appears.

## 12. PWA updates

- The deployed package version is the source of truth for the displayed
  version. An immutable build identity MUST distinguish separately built
  releases, even when they share a package version.
- `/api/version` MUST be uncached.
- Its build identity MUST describe the same static release as the browser
  bundle and service worker, including after rollback. Version-only responses
  from older hubs MUST remain supported.
- The app MUST detect bundle-only releases even when service-worker bytes are
  unchanged.
- Update checks SHOULD run at startup, foreground return, and on demand.
- Update now MUST activate/reload the deployed release.
- The prompt MAY be dismissed without discarding update availability.
- An expired sign-in's notice, the connection notice, the app's errors, the
  update prompt, a settings notice, and a refused category move's notice MUST
  show in a bar of the app's own layout, never over its panes, so they cover
  none of their controls and never hide the keyboard focus. Reading and Tab
  order: the sign-in notice, the connection notice, the first load's banner
  (**Retry**), an error (Dismiss), a failed session start (Dismiss), a refused
  move, the settings notice, the update prompt. An error shows a CircleAlert
  icon in the danger colour and its text as it is, with its one action; a long
  one wraps and scrolls with the bar. They replace the conversation's and the
  Knowledge panel's red banners and the session list's copy of a failed start
  (#1059); errors inside dialogs and forms, and the message box's own delivery
  warnings just above it, stay where they are. A dialog that covers the bar
  says its own action's failure itself, as the Background tasks dialog does
  for a failed Refresh or Stop (a failure that arrives once it is closed goes
  to the bar). Only a read the dialog asked for (opening it, Refresh) replaces
  its last failure and says its own, also while the page is recovering from a
  return (a read queued behind another counts as whoever queued it); any
  other read leaves that failure standing and reports as before.
  The failure belongs to its session: Back or Forward under the open dialog
  shows another session's tasks without it. A failed start is known by its session: the bar says it
  except while the new-session dialog is open or that start's own view is on
  screen (no dialog or v2 Settings page over it, Knowledge not expanded, and
  on a phone neither the Sessions drawer, Oracle nor Knowledge open, each of
  which takes the whole screen there). Once that view has said it, it
  has been read and is cleared; retrying or discarding a start also clears
  only its own. On a phone (960 px and
  narrower) the bar takes the screen's width at the bottom, above the v2 phone
  navigation, and the app lays out in the height above it. On a desktop it lies under the workspace (the conversation and any
  docked side panel) alone: the rail and session list keep their full height,
  and floating Oracle ends above it. The bar is at most 40% of the window's
  height and scrolls its notices beyond that; when a notice arrives the bar
  goes back to its top (an error replaced by another, even by its own first line, a failed start or a refused move replaced by another in the same words, and a connection notice whose cause changes, arrives too), so a bar scrolled down shows the first one, unless the
  focus is in the bar: then that stays in sight.
- While the on-screen keyboard is open the bar waits at no height, as main's
  notices were behind it, at every size and in both UIs: a notice's text stays
  in the accessibility tree and is announced as it is anywhere else, its
  actions wait out of the tab order, and the bar MUST return when the keyboard
  closes. An expired sign-in waits there too: its notice is announced at once,
  and drafts stay. The one exception: while the bar holds an error (a failed
  request, the first load's failure, a failed session start) and the visible
  height is at least 444 px (310 px for the header, the status line and a
  one-line message box, one notice of 72, and 62 for the tallest top inset,
  iPhone's Dynamic Island, so what remains below any inset still fits), only
  the first error shows above the keyboard, so Send's failure is in sight at
  once; every other notice waits as the whole bar does, in the tree and
  announced. The bar is capped to the shell's height (below the top inset)
  less those 310 px, so a longer error scrolls within it with its Dismiss in
  reach, and Send and the message box stay above it. A large iPhone (852 or
  874 px tall) keeps about 510 px above the keyboard, so its error shows; a
  shorter window, a small iPhone (about 400) or a phone on its side among
  them, is below that: there the error waits, announced, until the keyboard
  closes. A stack of notices, a top inset and a small window together are
  settled by this rule alone: the error waits.
- In a short window with the keyboard closed, at every width, the bar MUST
  leave a one-line message box with nothing above it (no fork strip or held
  queue's line) and Send in sight as long as the window also fits one notice
  row (48 px), scrolling its own notices instead. In a window 420 px tall or
  shorter the open session's own line (an expired request, a recovering or
  stopped session) keeps one row of its own above the box as well: the bar
  leaves room for it, so on a phone on its side (844x390) with two notices
  Send, and a stopped session's Reopen, stay in sight. In a window too short for
  all of it (a v2 phone on its side at 300 px has 204 px above the navigation,
  and the header and message box alone need 208), one notice row stays: hiding
  it would lose the notice. Send is then mostly out of sight until the notice
  is dismissed; Ctrl+Enter or Cmd+Enter still sends (plain Enter adds a line
  there, as in any window 960 px wide or narrower). A longer draft can still push Send under the bar,
  where a notice covered it before; dismissing the notice brings it back. In a
  short v2 window, the bar
  takes the session status row's room while it shows, as a held queue's line
  does, moving focus from that row to Session actions, which lists
  Background tasks. A
  conversation following its latest message MUST keep following it when the
  bar appears or changes height.
- While a dialog is open, in either UI, the notices MUST be hidden and out of
  reach, and they MUST return when it closes. A dialog that saves a setting
  while open (classic App settings, and the Status line dialog in either UI)
  MUST therefore report a refused or conflicting setting itself, inside the
  dialog and dismissible there, keeping the focus within the dialog.
- A deployed UI change required to expose a newly available provider MUST
  trigger the main-shell update prompt; provider capability MUST NOT depend on
  visiting App settings to discover that an update exists.

## 13. Persistence and privacy

Persistent state MAY include:

- Session metadata and UI-open state
- Queues and drafts
- Notification mute settings
- Tool activity reconstructed from Copilot events
- Provider identity and provider-specific runtime metadata
- Knowledge bookmark metadata
- The settings profile (§9.3)
- Paired node registry and encrypted/external secret references
- Oracle conversation history, including finalized speech submitted as normal
  Oracle user messages through `ManagerAgent.send`

Persistent state MUST NOT include:

- Copied repositories
- Copilot/GitHub or Claude authentication
- SSH private keys
- Pairing tokens in Git
- Voice recordings
- Temporary transcription artifacts
- Live `.env` files or credentials
- Conversation-mode PCM, synthesized audio, partial transcripts, or separate
  voice transcript/recording artifacts

Awaited session mutations MUST become visible only after their state write
commits. A refused write MUST NOT leave the mutation in memory, subsequent
successful writes, snapshots, or queue dispatch decisions. Mutations sharing a
coalesced write MUST share its commit outcome; a later batch MUST start from
committed state, not a rejected batch. Validation failures MUST NOT leave
partially applied changes.

Removing or replacing a session MUST NOT turn an earlier committed mutation
into a rejected call. State-dependent reductions and equality guards MUST
respect admitted mutation order, including runtime permission changes, working
directories, and questions arriving while an earlier reply is being recorded.

Live streamed text MAY remain volatile until the next persisted mutation.
Publishing a live delta MUST NOT expose unrelated, uncommitted session or queue
changes.

History fetched before a newer local admission MUST NOT overwrite that turn,
its status, or its pending input when installed. Transcript ownership checks
MUST run at mutation preparation, including the commit-to-registration gap.
Rejecting stale history MUST preserve the polling version and live-watermark
guards without disabling legitimate external/native history refresh.

## 14. Error handling

- Invalid input MUST produce an explicit user-visible error.
- Failed sends MUST restore the draft.
- Remote-node errors MUST identify the owning computer where useful.
- The app MUST NOT silently convert errors into success-shaped data.
- Network or process restart recovery MUST preserve as much user-visible state
  as possible without claiming an operation succeeded.

### 14.1 Refusal diagnostics

Every computer counts the user-facing refusals it sends so a refusal that
fires falsely shows up without a user report:

- A refusal is a 4xx response from a matched route, or a 501 a route raises
  because this computer cannot do what was asked; 404s for unknown routes
  are not counted. A 401 or 403 a route raises as an error, such as a path
  outside the session folder or a refused memory change, is counted. The hub
  counts matched-route allowlist failures as `host-not-allowed` or
  `origin-not-allowed`, checking Host first. Unnamed 401 or 403 replies,
  such as the node pairing-token check, are not counted.
- Each refusal is keyed by route template (for example
  `/api/computers/:computerId/sessions/:sessionId/messages`), method, status,
  and a stable reason code: the error's `reasonCode` (such as
  `terminal-draft-conflict.new-text` or `retained-session.archived`), else the
  `reasonCode` of an error it wraps, else its class name; `validation` for
  invalid input; `not-found`/`not-registered` for those fallbacks; and
  `http-<status>` for a plain error or a direct reply that names no reason.
  Each key keeps `count`, `firstAt`, and `lastAt`.
- Distinct keys are bounded at 256; further keys count in one `other` bucket.
  Counts live in memory only and start again when the process restarts.
- Each refusal emits one `info` log line,
  `{ event: 'request.refused', route, method, status, reason }`.
- Message text, prompts, paths, ids, query strings, headers, and client
  addresses are never recorded or logged by this counter.
- The hub serves its counts at `GET /api/diagnostics/refusals` as
  `{ since, refusals }`, sorted by count, under the same Host/Origin policy as
  every other `/api/` route. There is no reset. Browsers reach only the hub,
  so it counts every browser-facing refusal, including those a node returned
  through it (as `RemoteNodeRequestError`, or
  `remote-node.terminal-draft-conflict`). Nodes only log their own refusals;
  they expose no endpoint.

## 15. Release and operations

- Releases MUST be immutable and activated atomically.
- The active service MUST serve assets from the release directory, not the
  development `dist/`.
- After starting the replacement, publication SHOULD retain exactly the
  rollout and one stable rollback candidate: the healthy release serving before
  it, or the newest healthy older release when that one is missing or rejected.
  Setup MUST preserve the serving release across retries before restart.
  Publication and rollback MUST be serialized so neither activates nor prunes
  a release the other is using.
- Hub and node MUST run as systemd user services and start after reboot.
- Application changes MUST be committed and pushed before deployment.
- Unrelated dirty worktree changes MUST be preserved and excluded from scoped
  releases.
- Every validated development fix MUST end with an explicit user decision about
  whether to update the production node.
- Production MUST NOT be updated implicitly from development approval or from
  approval granted for an earlier fix.
- A general release is complete only after targeted/full tests, production
  build, intended-host deployment, version verification, and live health
  checks. Provider rollouts MAY remain development-only pending manual
  approval; untouched nodes MUST continue advertising only their supported
  providers.

## 16. Acceptance regression matrix

Every material release SHOULD preserve:

- All computers visible and paired node online
- Provider capabilities visible before session creation
- Previously open tmux sessions restored after a simulated host reboot
- Active tmux and SDK session discovery
- Immediate Send, editable Queue, and Stop semantics
- Phone Enter newline and desktop Enter send
- Questions and permissions visible and scroll-targeted
- Task-complete summaries as Agent messages
- Ordinary tools as tool cards
- Clear/restart/delete lifecycle guarantees
- Notification priority, mute, and clearing
- Multiple document upload and cleanup
- Direct recording, cancel, transcription, and no auto-send
- Session-rooted path confinement and remote routing
- Markdown, PDF, search, reading mode, and Knowledge folders
- Numeric context and Interactive/Plan/Autopilot runtime controls
- Side questions answered without prompting or changing the session
- Side questions docked above the message bar, kept per session, with follow-ups
- Dynamic Island and home-indicator safe areas
- Bundle-only PWA update detection
- Synced settings matching across devices on the same hub, with no theme flash
- Session categories matching across browsers on the same hub, through Clear,
  Recover, Close and Reopen, with `session-order.json` untouched
- What collapsed categories show matching across browsers, with Counts only
  marking the closed category that holds the open session
- A session started from a category's menu, beside its latest session, landing
  in that category; and Oracle organizing sessions into categories on request,
  seen by every browser, without touching a session

## 17. Authoritative implementation areas

| Concern | Primary location |
| --- | --- |
| UI, composer, workspace, Knowledge | `src/App.tsx`, `src/index.css` |
| Session search, filters, and state labels | `src/SessionNavigation.tsx`, `src/session-presentation.ts` |
| Session categories | `shared/session-categories.ts`, `server/session-category-store.ts`, `server/session-category-routes.ts`, `src/use-session-categories.ts`, `src/session-navigation-view.ts`, `src/SessionCategoryDialogs.tsx`; Oracle's category tools in `server/manager-tools.ts` |
| Session-actions disclosure | `src/SessionActions.tsx` |
| Side questions | `src/SideQuestions.tsx`, `server/side-question.ts`, `AgentService.askSession` |
| References to other sessions (`@`) | `src/composer/session-mentions.ts`, `src/composer/use-session-mentions.ts`, `src/composer/SessionMentionMenu.tsx`, `shared/session-references.ts`, `server/session-reference.ts`, the references route in `server/hub-routes.ts` |
| Oracle (session manager agent) | `src/ManagerAssistant.tsx`, `src/OracleSettings.tsx`, `src/use-oracle-settings.ts`, `server/manager-*.ts`, `shared/manager.ts` |
| Browser API client | `src/api.ts` |
| Settings profile | `shared/settings-profile.ts`, `src/settings-profile.ts`, `server/settings-profile-*.ts`, `index.html` (appearance bootstrap) |
| Shared contracts | `shared/contracts.ts` |
| Session lifecycle and transcript recovery | `server/agent-service.ts` |
| Provider aggregation and Claude Agent lifecycle | `server/provider-session-service.ts`, `server/claude-agent-service.ts` |
| Persistent session/uploads | `server/session-store.ts` |
| tmux behavior | `server/terminal-session.ts` |
| Copilot CLI update check | `server/cli-canary.ts`, `AgentService.probeTerminalStartup` |
| Active-session discovery | `server/active-sessions.ts` |
| Hub/node routing | `server/hub-routes.ts`, `server/node-routes.ts`, `server/computer-manager.ts` |
| Workspace security/search | `server/workspace-browser.ts` |
| Knowledge persistence | `server/knowledge-store.ts` |
| Audio transcription | `server/transcription-service.ts` |
| Transcription on another computer | `server/delegated-transcription-service.ts` |
| Live dictation | `server/live-dictation-session.ts`, `server/live-dictation-host.ts`, `server/dictation-routes.ts`, `src/dictation/` |
| Speech-to-text models: published benchmarks, download, delete, switch | `shared/transcription-models.ts`, `server/speech-model-catalog.ts`, `server/speech-model-downloads.ts`, `server/speech-model-manager.ts`, `server/transcription-model-routes.ts`, `src/settings/TranscriptionSettings.tsx`, `src/settings/SpeechModelCard.tsx` |
| Push notifications | `server/push-notification-service.ts`, `public/sw.js` |
| PWA update logic | `src/pwa.ts`, `public/sw.js` |

This specification and the architecture document MUST be updated when a product
decision intentionally changes one of these contracts.
