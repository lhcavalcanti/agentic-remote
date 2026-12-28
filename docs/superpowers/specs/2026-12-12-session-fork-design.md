# Copilot session forks — Phase 1

Tracks #881. A fork is a new managed Copilot session on the same computer as
its parent. It starts with the parent's completed conversation, not its
current turn, and does not interrupt the parent.

## Interaction

- **Fork session…** lives in the session header's actions. In UI v2, a
  session row's actions also offer **Fork** for that row's session: in its
  disclosure on touch screens and the phone layout, and in the hover overlay a
  mouse reaches, whose four actions are 24 px targets in the width three 32 px
  ones took. Show both for Copilot sessions on a computer that
  advertises fork support. An unavailable computer cannot accept a fork. The
  header, its **Try again** and the row open the one dialog for their own
  session and share the eligibility check below; the row's fork starts in the
  background like any other, keeping the reader in the list.
- Default the name to `<parent> (fork)` and the model and effort to the
  parent's, and the context size to the parent's while its model is kept or
  the chosen model's standard size otherwise (#1022), labelled as in Change
  model and offered only where the computer advertises
  `supportsForkContextTier`. Offer **Same folder** and **New worktree**, with one line
  explaining that a worktree keeps file edits separate. Choosing a worktree
  does not copy uncommitted changes. The dialog is a phone sheet at narrow
  widths; **Fork** is the primary action. Tools require approval.
- Confirming forks in the background (#1022): the dialog closes, the reader
  stays put with focus back on the opener, and the one fork request runs as
  before. There is no placeholder row, starting view or held prompt, and no node
  or protocol change: every computer gets the same request. The hub only
  forwards a paired node's refusal differently (below).
- Progress and outcome live in one strip inside the parent's conversation,
  directly above the message box as the first item in the composer's stack,
  styled as the conversation's error banner. It's in normal flow, so it needs
  no stacking and covers nothing, including a question or permission card in
  the transcript; it comes after the transcript in tab order, and on a short
  phone viewport the stack scrolls on its own so Send stays reachable:

  | State | Strip | Parent's row |
  |---|---|---|
  | Forking | "Forking this session…" | **Forking…**, unless it needs attention |
  | Done | "Forked as *Name*." **Open**, Dismiss | Normal; the child is listed under it |
  | Refused for certain | "Couldn't fork: *reason*." **Try again**, Dismiss | Normal |
  | Unclear | "Couldn't confirm the fork. Check the session list before trying again." Dismiss | Normal |

  One strip per parent, held in memory by session key and the computer's
  pairing (`lifecycleGeneration`, which survives restarts), so re-pairing a
  computer under the same IDs drops it; a new fork of that
  parent replaces it and a reload drops it. The parent's Fork action is
  disabled with the reason while its fork runs; forks of different parents
  can overlap. There is no header badge. Away from the parent nothing pops
  up: the child appears in the list in its parent's category
  (`inheritForkCategory`), and completion is announced once, politely, after
  any open dialog closes, since a dialog makes the page behind it inert.
- A 4xx refusal (other than 408) or a 501 is definite, as the node rolls a
  failed fork back before answering; **Try again** reopens the dialog afresh,
  as Fork in the menu does, since choosing again is safer than resending a
  choice that was just refused. It and the menu's Fork share one eligibility
  check (computer can fork and is online; parent open, not closing, archived
  or interrupted; no fork running) and give the same reason when disabled.
  The reply never lists the child: the hub does, with the child's own event,
  under the list's ordering rules, and a second writer without them could
  relist a child closed here. The success strip is a record of the fork, not
  of the child's state: "Forked as *Name*." is true whatever happens to the
  child later, so it replaces "Forking this session…" in the same update as
  the reply, without waiting for the row, and leaves only by Open, Dismiss, a
  new fork of that parent or re-pairing, never because the list changed, so
  focus can't fall out of it. "Forked *parent* as *Name*." is announced at the
  reply, held behind a dialog and dropped only for a re-paired computer, in its
  own polite live region. Open on a child the session list doesn't show as
  open (by the list's own test, `listsAsOpen`), whether not yet listed or
  closed or archived since, keeps the
  parent, the strip and the focus; the strip reads, and announces, "Forked as
  *Name*. It wasn't in the list when you pressed Open.", and Open works once
  it's listed. The strip's text describes what happened at that moment and
  isn't updated when the list changes. Decision: Open also opens a fork you
  have hidden; it only refuses one that is closed, archived or gone. Try
  again, when held, uses `aria-disabled`, so it keeps focus. Any other
  result, including a lost reply or a 5xx that may be the hub failing to
  reach the node, is unclear; a fork that did finish appears on its own. So is
  a refusal the hub marks `uncertainDelivery`, such as a pairing change
  mid-fork, whose strip keeps the reason. The hub forwards a paired node's
  fork refusal with the same rule, so a bare 4xx from any node version stays
  definite and only a node's explicit `uncertainDelivery` reads as unclear.
  An expired sign-in (`HubSignInExpiredError`) is the gateway refusing before
  the hub sees the fork, so it is definite and offers Try again.
- Dismiss sends focus to the message box, or to Session actions instead on
  phones, where the keyboard would open, and while a question or permission
  card takes the composer's place. Try again puts focus in the dialog, and Open in the
  child, or, if the child isn't listed, leaves it on Open. The close button is
  named "Dismiss fork status". At a composer width of 480 px or less the
  buttons wrap onto their own row under the text, and in a viewport 420 px
  high or less the text is clamped to one line beside the buttons, still whole
  in the DOM for screen readers. Decision: while the on-screen keyboard is
  open the strip isn't shown; it comes back unchanged when the keyboard
  closes, and the announcement isn't delayed. Decision: in UI v2 at 420 px
  high or less without the keyboard, the strip takes the status row's place,
  covering the hidden row's cell at its height, so the header, the transcript
  and its scroll position don't move. The strip fills a taller row (wrapped
  beside a docked panel, or with the tasks count on) and centers its content;
  the strip's own height is only the minimum. With the keyboard closed, the row there
  is always at least the strip's height, with or without a strip (8 to 20 px more without the tasks
  count, an accepted cost); with the status line off there's no row to take,
  and the strip sits in the flow as one line. While a strip shows in UI v2, Session
  actions lists Background tasks, whose count is in that row, and focus on the
  row's Tasks button moves to Session actions before the row is hidden. A
  dialog opened from that button and closed after the row hid gives focus to
  Session actions, as DialogFrame does for any opener that can't take it back. The outcome
  keeps only the child's computer, id and title, for Open. On touch the strip's buttons are 40 px or
  more, and in Light its accent text is mixed towards the ink for 4.5:1.
- The strip takes its height from the transcript's bottom edge, so a reader
  scrolled up sees nothing move. For a reader following the end, the layout
  effect that re-pins the end as the session's cards and queue change also
  runs when a fork's status changes, before paint. Within a strip's height of
  the end, a strip going lets the transcript settle to its end, as there's
  nothing below the end to fill the space.
- An opened child's conversation header links back to its
  parent and displays the fork time. If the parent is unavailable, show the
  saved name without a dead link.
- Keep the normal session-row presentation and status badges. Design review
  compares **A**, visible indented children with a thin connector, and **B**,
  an inline `2 forks` disclosure. Phase 1 uses A unless the owner picks B
  before implementation. `SessionForkRows` owns that presentation and
  reuses the existing row for both parents and children. Filtering out
  a parent must not hide an otherwise matching child. Children remain
  independent if a parent is closed, archived or deleted. Closing a parent
  with open children explains that they stay open; it never closes them.

## Ownership and data flow

```text
Browser → hub POST /api/computers/:computerId/sessions/:sessionId/fork
        → owning node POST /node-api/sessions/:sessionId/fork
        → Copilot fork RPC → new SDK session or tmux window → child store record
```

The hub uses the same pairing guard as session creation and returns the child
on the existing managed-session wire contract. Both HTTP boundaries validate
the input; there is no destination-computer, arbitrary folder, branch name,
or permissions field. The owning node accepts a title, workspace selection
and optional model/effort/context-size overrides, and rejects non-Copilot or
unavailable parents, and a context size the model does not offer, naming it
by which size it is and the sizes the model does offer as the menu labels them.
A size's limit counts only for a size the model offers, since a model reports
its maximum as the limit of one it lacks. Old nodes
omit the capability and cannot attempt a fork; the hub refuses a context size
for a computer that does not advertise `supportsForkContextTier`, so an older
node is never sent one. A tmux fork starts with `--context`, and an SDK fork
resumes with the chosen size.

The node uses the isolated runtime and exclusive event boundary already
used by side questions. If the source starts a turn during the copy, check
the copied log and trim that turn before continuing. An unverifiable copy
fails rather than starting inherited work. The node registers only the
usable child and retires partial provider copies. SDK resumes do not
continue pending work; tmux resumes use a new window. The new session does
not copy the parent's queues, pending approvals, launch identity, or tool
grants. This phase uses the ordinary prompt-for-approval policy regardless
of the parent's allow-all setting, including when that setting is unknown.

`forkedFrom` is optional session metadata: parent ID, display title at fork
time, and creation time. Parent identity is scoped to the child's computer.
Store it on the node alongside the child's existing session data. Older
versions can display the fork as an ordinary session; no migration is
required and normal rollback does not delete history or worktrees.

## Worktree rules

Use a fresh, server-named Git worktree on the owning computer, starting at
the parent's committed `HEAD`. Keep the same relative working subdirectory
when it exists in the checkout. Check the source, destination and resulting
working directory against the node's existing allowed roots. Never accept
an arbitrary checkout destination from the browser. A non-Git folder or
unavailable checkout returns an actionable error; it never silently falls
back to sharing files. No automatic removal of a successful worktree, even
on close or delete: it may hold uncommitted or unpushed work. Failure cleanup
may remove only the new, verified clean checkout, never force removal.

## Evidence and limits

- Fixtures cover SDK and tmux dispatch without starting a real tmux server:
  a running parent is unchanged, only completed context is carried, the
  child launches on the same computer, and permissions do not escalate.
- Exercise success, provider rejection, and worktree isolation using
  disposable Git fixtures; verify metadata in the node store and hub
  response. Verify dialog defaults, parent navigation, and the chosen
  Sessions presentation on desktop and phone.
- Claude forks, message-specific forks, Oracle tools, and automatic worktree
  cleanup are out of scope. The provider fork RPC is experimental; if an
  installed runtime does not support it, refuse without creating a child.
