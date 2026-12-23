# Copilot session forks — Phase 1

Tracks #881. A fork is a new managed Copilot session on the same computer as
its parent. It starts with the parent's completed conversation, not its
current turn, and does not interrupt the parent.

## Interaction

- **Fork session…** lives in the session header's actions. Show it for
  Copilot sessions on a computer that advertises fork support. An unavailable
  computer cannot accept a fork.
- Default the name to `<parent> (fork)` and the model and effort to the
  parent's. **Context size** (#1022) offers the chosen model's sizes, starting
  at the parent's while its model is kept and at the model's standard size
  otherwise; it is shown only for a computer advertising
  `supportsForkContextTier`, and holds its place, disabled, while the models
  load. A size and model kept as the parent's are not sent; the node carries
  them over, so a parent whose recorded effort has left the catalog still
  forks unchanged. Offer **Same folder** and **New worktree**, with one line
  explaining that a worktree keeps file edits separate. Choosing a worktree
  does not copy uncommitted changes. The dialog is a phone sheet at narrow
  widths; **Fork** is the primary action. Tools require approval.
- **Fork** starts the child in the background (#1022), through the same
  per-computer creation queue as New session, and the reader stays where they
  were; focus returns to where Fork was opened. A starting row is nested under
  its parent among that parent's forks, after the forks the parent had when it
  was asked for and before any made later (it records their ids, adding each
  fork asked for before it as that one becomes ready), so no row moves as
  another fork becomes ready or fails. It then becomes the child's row, whether
  the child or the response arrives first; a child listed before a lost
  response settles the start rather than failing it. A child listed before
  the hub copies its parent's category stays under its parent in that category
  for a moment after the response. Readiness and failure are announced
  politely, the starting view included. A starting row says **Forking**; a
  failed row says **Failed** (its accessible name says it could not fork),
  keeps its reason, and opens the starting view with **Try again** and
  **Discard**. The header of a starting or failed fork shows the fork's name
  with **Forking** or **Failed**, and after **Discard** or a **Try again**
  that starts it, focus goes to the composer of what is then shown. Without `supportsForkLaunchIdentity`, the start is the parent's
  child that was not there when it was sent, matched only while it is being
  sent or after a failure other than a refusal (a 4xx other than 409). Nothing
  tells a second fork from the first there, so after such a failure **Try
  again** only looks for it in the session list and never forks again. A start
  whose request is out is matched before one still waiting its turn. A listed
  child is matched only while exactly one fork of the parent there may have
  made it (one being sent, one whose answer was lost, or a discarded one
  whose child is still due); otherwise each fork takes only the child its own
  answer names, and **Try again** does not look, so a late child can never be
  taken as the wrong fork's. Further forks of the parent are still sent, so a
  fork that failed having made nothing never holds up the next. A fork
  discarded while it may still be starting leaves a claim on its child: once
  listed, the child is its own row and no later fork's. Discarded forks' claims
  are interchangeable, so they are taken whenever no fork of the parent there
  is still being sent or unsure, and a later fork whose answer is lost can
  again be found in the list. A child carrying a launch identity is never matched
  like this, so a node updated meanwhile cannot have a newer fork's child
  claimed by an older one. A start found in the list releases its turn
  in the creation queue at once, so a hung response holds up nothing behind
  it. An open starting fork keeps its parent in sight in a closed category,
  so its row stays with its parent. A starting or failed row's accessible
  name is "Forking/Could not fork <parent> as <fork name> on <computer>", so
  forks of one parent are told apart. The child's
  conversation header links back to its parent and displays the fork time. If the parent is unavailable, show the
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
and optional model/effort/context-size overrides and a launch identity, and
rejects non-Copilot or unavailable parents. Old nodes omit the capability and
cannot attempt a fork. The hub refuses a context size or launch identity for a
computer that does not advertise `supportsForkContextTier` or
`supportsForkLaunchIdentity`, so an older node's strict schema never sees
them. A size the chosen model lacks is refused with what to choose instead,
from one read of the model catalog. Choosing only a size leaves the effort to
Copilot when the parent has none.

The node uses the isolated runtime and exclusive event boundary already
used by side questions. If the source starts a turn during the copy, check
the copied log and trim that turn before continuing. An unverifiable copy
fails rather than starting inherited work. The node registers only the
usable child and retires partial provider copies. SDK resumes do not
continue pending work; tmux resumes use a new window. The new session does
not copy the parent's queues, pending approvals, launch identity, or tool
grants; the child carries the launch identity of its own request, so the
browser recognizes it when its session arrives before the response, and a
retried request yields the fork already made rather than a second one. A
launch identity reused for another parent's fork is refused with 409 rather
than answered with that fork. This phase uses the ordinary prompt-for-approval policy regardless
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
