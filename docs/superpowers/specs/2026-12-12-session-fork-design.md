# Copilot session forks — Phase 1

Tracks #881. A fork is a new managed Copilot session on the same computer as
its parent. It starts with the parent's completed conversation, not its
current turn, and does not interrupt the parent.

## Interaction

- **Fork session…** lives in the session header's actions. Show it for
  Copilot sessions on a computer that advertises fork support. An unavailable
  computer cannot accept a fork.
- Default the name to `<parent> (fork)` and the model and effort to the
  parent's. **Context size** (#1022) offers the chosen model's sizes, labelled as in
  Change model, starting
  at the parent's while its model is kept and at the model's standard size
  otherwise; it is shown only for a computer advertising
  `supportsForkContextTier`, and holds its place, disabled, while the models
  load. A size and model kept as the parent's are not sent; the node carries
  them over, so a parent whose recorded effort has left the catalog still
  forks unchanged. Offer **Same folder** and **New worktree**, with one line
  explaining that a worktree keeps file edits separate. Choosing a worktree
  does not copy uncommitted changes. The dialog is a phone sheet at narrow
  widths; **Fork** is the primary action. Tools require approval.
- **Fork** starts the child in the background (#1022) on a computer whose
  Copilot provider advertises `supportsForkLaunchIdentity`, through the same
  per-computer creation queue as New session, and the reader stays where they
  were; focus returns to where Fork was opened. A starting row is nested under
  its parent among that parent's forks. Under Custom order it comes after the
  forks the parent had when it was asked for and before any made later (it
  records their ids, adding each fork asked for before it as that one becomes
  ready), so no row moves as another fork becomes ready or fails; **Try again**
  asks anew, so the row then goes after the forks the parent has by then and
  those still starting, where the hub will list it, and does not move again
  when it is made. Under the
  other orders it stands where its idle, newest session will sort. It then becomes the child's row, whether
  the child or the response arrives first: the child is recognized by its
  launch identity, so a child listed before a lost response settles the start
  rather than failing it, and a start found in the list releases its turn in
  the creation queue at once, so a hung response holds up nothing behind it.
  A child listed before the hub copies its parent's category stays under its
  parent in that category until the hub's categories hold it, the reader moves
  it, or a moment after the response; where the hub then keeps it wins, even
  out of every category. A fork listed before a response that is then lost
  was never placed by the hub, so the browser asks again with the same launch
  identity, a few times, keeping it by its parent meanwhile: the computer
  answers with the fork it made and the hub copies the category as it would
  have. Only a lost response is asked again, never one that arrived after the
  fork was listed, and only while the hub has placed it in no category: a move
  of it still unanswered does not count. Asking waits for the hub to answer
  that move, so the hub's copy never makes it stale; a move the hub leaves
  unanswered for 15 seconds is called off. Refused or called off, the browser
  reads the hub's categories again and asks only if the hub still has the fork
  in no category. A read left unanswered for 15 seconds is called off and tried
  again after a pause, as a failed ask is; after a few, the fork goes where its
  categories put it. A computer refuses a launch identity
  asked for again once its fork is closed rather than handing it back, so the
  hub never lists it again. A fork already in a category when it is listed waits
  nowhere, and one dropped while it waits counts as in its parent's category;
  a session dropped on it goes just after the parent. A waiting fork moved
  elsewhere shows there until the hub answers, a drop treating it as there,
  and waits by its parent again if the hub refuses the move.
  The hub copies a parent's category into a fork once: a fork a browser has
  placed, and a launch-identity retry of one already copied, keep their place,
  even after a hub restart, since the hub saves which forks are placed with the
  categories for as long as the session could come back. A fork whose parent had no category
  stays out of one a retry finds, as does one moved before the hub listed it;
  a copy whose write failed is made by the retry. Readiness and failure are announced politely, the
  starting view included. A starting row says **Forking**; a failed row says
  **Failed** (its accessible name says it could not fork), keeps its reason,
  and opens the starting view with **Try again** and **Discard**. The header
  of a starting or failed fork shows the fork's name with **Forking** or
  **Failed**, in classic and v2, and after **Discard** or a **Try again** that
  starts it, focus goes to the composer of what is then shown.
- **Background fork requires launch identity.** Without it, nothing tells one
  fork's child from another's, not even across two browser tabs forking the
  same parent, so matching a listed child to a pending fork cannot be made
  safe. There the dialog keeps the previous blocking flow: it stays open with
  **Forking…** and its fields locked until the response, then opens the fork;
  a failure, a definite refusal included, shows its reason in the dialog and
  leaves later forks of the parent free. No starting row, type-ahead, or held
  prompts exist for such a fork, and no listed child is claimed by matching.
- A closed category keeps a parent with a starting or failed fork in sight,
  as it does the open session, so the fork's row stays with its parent there;
  showing counts only, both stay inside it, out of sight, never under the
  computer. A starting or failed row's accessible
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
from one read of the model catalog, naming it by which size it is and the
sizes the model does offer as the menu labels them. A size's limit counts only
for a size the model offers, since a model reports its maximum as the limit of
one it lacks. Choosing only a size leaves the effort to
Copilot when the parent has none.
A tmux fork starts with `--context`, and an SDK fork resumes with the chosen
size.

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
