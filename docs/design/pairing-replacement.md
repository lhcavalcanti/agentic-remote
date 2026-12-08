# Fresh routing IDs for computer replacement

**Decision:** Replace creates a new hub routing ID, even when the replacement
reports the same node identity. This is the approved design for #750.

The reported `nodeId` authenticates the endpoint under the pairing credential.
The hub's `id` routes requests and keys sessions and hub-owned state. A legacy
registry entry with no `nodeId` uses its `id` for both. Reconnect verifies the
stored endpoint's reported identity without changing its routing ID. Add
rejects an already-paired node identity, including one registered under a
different routing ID.

The hub verifies each event socket's first identity frame against `nodeId`,
not the routing ID. A separate HTTP probe cannot prove the socket's peer.
After a matching frame, the hub holds a bounded queue of one-shot alerts
until that socket's metadata read succeeds. It discards them if verification
fails or the socket closes; session and task resync handles replayable state.
Only hubs that request the frame receive it, so older hubs still get their
normal events. A node without socket identity support cannot appear online
to a new hub until the node is updated. Only those legacy nodes can still
receive a recorded transcription after a fresh HTTP identity check.
Reconnect retains known socket support even if the new HTTP reply omits it.
Retiring or reconnecting a pairing blocks undispatched recordings but does
not cancel a recording already handed to its original node.

Remove uses the same durable retirement rule. Adding the same node later
allocates a different routing ID. This also keeps pre-pin scheduler state
from finding a new owner through an old route during rollback.

After confirming Replace and authenticating the candidate, the hub stages an
updated version 2 registry. Before publishing it, the hub removes the old
computer's catalog roots. Root reservations serialize with the swap so a stale
validation cannot re-create a retired root. The registry then publishes the
new route and permanently retires the previous routing ID in the same write.
The hub stages a private recovery record before retirement. If registry
publication fails, it restores the old catalog while holding the mutation
queue. After a crash, startup restores those roots only if the registry still
contains the exact old generation. If publication succeeded, recovery
discards the record and does not restore the retired roots.
The old client stops routing but does not stop work already running on its node.

There is no alias from an old ID to a new one. Old URLs, cached replies and
events, drafts, saved schedules, and Oracle provenance remain scoped to the
old ID. An equal session ID on the new route does not establish continuity.
An accepted scheduled run may request Stop while another launch holds the
computer's admission lock; Stop checks the pinned owner before owner calls.

## Rollback

The version 2 registry adds optional `nodeId` and `retiredComputerIds` fields.
The 3.2.2 reader can open the same registry and sees only the new route.
Retirement metadata survives an unrelated registry write on that release.
Its generation-blind Knowledge catalog does not retain the old roots, even
if post-swap session-link cleanup did not finish. Roots in both catalog
files keep their older shape; pairing pins live separately in the private
metadata so an older release can link a root and read the binding later.
Pinless roots on a still-active route remain valid on re-upgrade because
the route has never been reused. Startup reserves unregistered routing IDs
still recorded by Knowledge roots or session links after a pre-upgrade
interrupted Remove. Those records cannot become visible by adding the node
again. After reserving the IDs, startup finishes cleaning up their catalog
roots and session links so a rollback does not list them. An older reader
does not enforce retirement for new pairing writes; do not make pairing
changes during a rollback.

## No state transfer

Replace does not move drafts, runtime sessions, or hub-owned state. Saved
schedules require an explicit retarget. A separate opt-in migration may
transfer category memberships, revalidated Knowledge roots and bindings,
hidden/unread marks and order, or Oracle ownership. Each transfer needs
verified continuity; Oracle ownership also needs explicit reauthorization.

## Regression coverage

Train #815's pairing findings cover the rollback catalog, pinned scheduled
Stop, stale browser Send and Queue, Oracle launch preparation, and Oracle
ownership. Its other two HIGH findings concern SDK-to-tmux migration (#781),
which use the existing lifecycle regressions now on `main`.
