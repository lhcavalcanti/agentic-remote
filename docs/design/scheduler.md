# Scheduler

Status: shared contracts, pure recurrence, durable storage, hub dispatcher, policy-explicit session runner, HTTP/event contracts, Oracle proposal tools, confirmation cards and canonical notifications. The hub constructs the store, runner and dispatcher only with `AGENTIC_REMOTE_FEATURE_SCHEDULER=on` (default off). Nodes never construct or dispatch schedules. The schedule editor is available through the independent default-off `schedulerView` client preview. Dreamer's existing schedule is unchanged.

## Schema

`shared/schedules.ts` exports strict zod schemas and inferred `Schedule`, `ScheduleTarget`, `ScheduleRecurrence`, `ScheduleRun`, and `ScheduleRunStatus` types.

- A schedule has an ID, name (1–200 characters), exact prompt text (1–20,000 characters, not blank), target, workspace, recurrence, timezone, catch-up/overlap/notification policies, 5–480-minute runtime limit, enabled/archive state, creator, positive revision, and creation/update timestamps. Non-archived names are unique case-insensitively.
- New and updated schedules support only the `copilot` provider. Claude Agent scheduling is rejected because its adapter cannot prove provider-owned background termination; an idle root or a timeout is not a safe substitute. Existing Claude records remain readable without migration and can be disabled or archived, or retargeted to Copilot. The form and proposal approvals explain this limitation. Efforts, context tiers (`default`, `long_context`), and modes retain their existing meaning. Mode defaults to `autopilot`. Permission policy and folder trust independently default to `ask`; neither an Oracle creator nor a worktree changes these defaults. The owner validates the folder against its existing allowed roots. Optional `target.worktreeRoot` selects one of that computer's explicitly configured worktree roots.
- The default timezone is `America/Los_Angeles`. Validation uses `Intl.DateTimeFormat` and rejects numeric UTC offsets; supported IANA identifiers, aliases, and `UTC` are accepted. Timestamps are ISO strings with an explicit UTC or numeric offset.
- A run has its own ID, schedule ID, occurrence timestamp, trigger, lifecycle status, launch ID, computer ID, and optional creation time, offline retry deadline, accepted root-prompt receipt, session ID, start/end timestamps, summary, and error. The existing `rootPromptReceipt` remains an opaque prompt ID; additive `rootPromptAcceptance` retains the full identified acceptance/outcome receipt. Optional `worktree` records ownership and cleanup state. `outcomeUnknown` identifies an unresolved launch/termination outcome; `abandonedAt` records explicit abandonment, not proven termination. Older rows without these fields still load. A pending launch need not yet have a receipt or session ID.

Launch IDs and accepted root-prompt receipt IDs reuse the launch API's opaque token schema: 1–128 characters, starting with an ASCII letter or digit and containing only letters, digits, `.`, `_`, `:`, or `-`. Identity bytes are never trimmed.

## Recurrence semantics

`nextOccurrences(recurrence, timezone, after, count)` returns strictly increasing `Date` values strictly after `after`. `occurrencesBetween(recurrence, timezone, from, to, cap = 1000)` uses `[from, to)` and returns the earliest occurrences up to the cap. Equal endpoints and zero limits return no occurrences; reversed intervals, invalid clocks/timezones, malformed recurrence, and negative or fractional limits are errors. These functions only calculate: they do not enforce creation-time policy or mutate inputs.

Recurrence uses the `type` discriminator:

| Type | Fields and meaning |
| --- | --- |
| `once` | `at`: one absolute ISO timestamp; retained historical occurrences are representable |
| `hourly` | `everyHours`: positive, whole-minute interval up to 24 hours; optional `windowStart`/`windowEnd` in local `HH:mm` |
| `daily` | `time`: local `HH:mm` |
| `weekdays` | `time`: Monday through Friday |
| `weekly` | `days`: nonempty unique day numbers, Sunday = 0 through Saturday = 6; `time` |
| `cron` | `expression`: exactly five fields, minute/hour/day-of-month/month/day-of-week |

Hourly windows start inclusively and end exclusively, anchored anew at each local window start. Omitted endpoints mean `00:00` and `24:00`; an earlier end crosses midnight and equal endpoints mean a full day. `24:00` is allowed only as a window end. Intervals need not divide the window or the day; they reset at the next window start, not after a fixed UTC duration. Whole-minute fractional hours such as 4.1 hours (246 minutes) tolerate floating-point rounding; expansion uses integer minutes.

The dependency graph has no cron parser. The MIT `cron-parser` package was evaluated, but its runtime dependency on Luxon conflicts with this layer's Intl-only timezone requirement. The small shared parser adds no dependency and supports numeric values, comma lists, ascending ranges, positive steps, case-insensitive `JAN`–`DEC`/`SUN`–`SAT`, and Sunday as 0 or 7. A single value with a step extends through that field's maximum. There is no seconds field, command suffix, macro, `L`, `W`, `#`, or `?` syntax. Both restricted day fields use DOM/DOW **OR** semantics, including stepped day fields such as `*/2`; only a bare `*` is unrestricted and requires both fields to match. Invalid calendar dates are skipped, not clamped: the 31st skips short months and February 29 skips non-leap years. A recurrence with no matching date in a complete 400-year Gregorian cycle produces no occurrences and fails creation validation.

## DST policy

Timezone conversion uses only Gregorian `Date` arithmetic and `Intl.DateTimeFormat`, not the host timezone or a timezone package.

- Missing wall times shift forward by the size of the gap, preserving their position within it: Los Angeles `2026-03-08 02:30` becomes `03:30`, not `03:00`.
- Ambiguous wall times use the **first** instant: Los Angeles `2026-11-01 01:30` uses PDT, never the second PST occurrence. Querying between the two instants does not resurrect the second one.
- All recurrence types use the same policy. Shifted times are sorted by actual instant; coincident shifted and ordinary times coalesce. An hourly schedule therefore fires once at spring-forward `03:00`, and skips the repeated fall-back hour.
- Non-hour transitions and skipped calendar days follow the same rules. Offset candidates are sampled on both sides of each local date, so half-hour DST and a full-day date-line change are not treated as one-hour shifts.

## Minimum spacing and creation validation

`validateRecurrence(recurrence, timezone = 'America/Los_Angeles', now = new Date())` returns `{ valid, errors }`. Pass an explicit clock for deterministic creation validation. One-off timestamps at or before that clock are invalid for creation, but remain valid stored data.

Recurring schedules require at least **15 minutes between distinct instants**. Validation checks within-day and cross-midnight spacing over the complete Gregorian weekday/date cycle, including DOM/DOW semantics. For multi-occurrence days it also checks actual instants near timezone transitions over the next 400 calendar years according to the host's Intl timezone data; a nominally safe interval cannot become too short at spring-forward. Offset-transition discovery samples UTC days, and conversion samples offsets every 12 hours around a date. Cached formatters and transition calendars are bounded. Timezone rule updates take effect with the runtime's timezone data.

## Durable hub store

`SchedulerStore` writes `<data directory>/scheduler/state.json`. It uses the application's resolved data directory, not a second home-directory lookup. The real directory is owner-only (0700), and state/staging files are owner-only (0600), with owner and symlink checks. A commit writes an exclusive staging file, syncs it, atomically replaces the state, and syncs the directory before publishing a change. Writes are serialized. A post-replace durability failure poisons the writer until restart rather than permitting a second interpretation of an uncertain commit.

The single transaction holds schedules, runs, the `(scheduleId, occurrenceAt) → runId` index, due cursors, and an immutable schedule definition for each retained run. Editing a target or prompt cannot retarget already accepted work. Every mutation checks the submitted schedule revision; conflicts return 409 without a partial update. Names are unique among non-archived schedules, including when restoring an archive. Archive disables recurrence; unarchive stays disabled. Delete requires archive, revision agreement, and no in-flight runs.

Retain at most 200 runs per schedule, newest first in API pages. Evict the oldest terminal row whose canonical outcome has been durably claimed, or whose accepted notification policy suppresses that outcome; never discard an in-flight run or an outcome still awaiting its notification claim. If all 200 rows are in-flight or protected by unclaimed outcomes, admission returns 409 without advancing its due cursor or adding an overflow buffer. Admission remains retryable after work settles or notifications are claimed. Current schedule edits do not change the accepted policy used by this guard. Accepted schedule snapshots exist only for retained runs. On normal mutations, prune unreferenced recurrence tombstones strictly behind the durable due cursor: the cursor itself rejects replay of those canonical occurrence instants, including after reload. Keep retained-run and not-yet-cursor-fenced recurrence identities; no time-to-live can reopen an evaluated occurrence. Public manual triggers generate fresh sub-millisecond identities that clients cannot resubmit, so their occurrence keys follow the 200-run history bound instead of accumulating behind a stationary recurrence cursor. Delete removes that schedule's rows, snapshots, cursor, tombstones, and obsolete notification fences. Storage retains its 64 MiB safety ceiling.

Malformed JSON, invalid schema, and inconsistent identities quarantine the complete state as `state.json.corrupt-<uuid>`, log one warning during initialization, and start empty. A repeated initialize/restart does not warn again about the quarantined file. Permission, ownership, or symlink failures fail closed rather than treating an inaccessible file as empty. Abandoned exclusive staging files are removed at startup.

## Hub dispatcher and launcher seam

The `scheduler.start` startup phase initializes storage and reconciles **every** in-flight intent (`pending`, `launching`, `running`, `needs-input`, `stopping`) before evaluating due work. The dispatcher then uses a non-overlapping timer at the next due instant or within 30 seconds. Shutdown stops the timer and joins durable operations; unresolved external calls remain durably reserved for restart, without cancelling sessions as a side effect of hub shutdown.

The runner implements `ScheduleLauncher`:

- `launch(run, schedule): Promise<void>` receives the persisted run identity and its accepted schedule snapshot. Successful return alone does not establish completion or even prompt acceptance.
- `reconcile(run): Promise<ScheduleReconciliation>` returns `absent`, `unknown`, `launching`, `running`, `needs-input`, `stopping`, or `terminated`, with optional session ID, accepted root-prompt receipt, outcome, and display details. `absent` authoritatively proves no accepted or in-progress launch; a missing session entry while creation may still be in transit, an offline target, or a failed lookup is `unknown`. Success/failure/stopped require foreground, queued, and provider-owned background quiescence; a terminal outcome alone or session idleness is insufficient. Owner deletion alone stays `unknown` with its slot reserved, because deleting the session record does not prove its provider work stopped; it is terminal (`stopped`) only with an acknowledged termination for that session. The confirmed abandon action is the explicit way to release an unproven deleted run.
- `stop(run): Promise<ScheduleStopAcknowledgement>` returns `stopped` only after authoritative termination proof (including a deleted session whose termination was acknowledged), otherwise `unknown`. A signal-only abort is not proof.

Authoritative `absent` reconciliation also settles a `stopping` run as `stopped`, releasing its slot and allowing deletion. Absence cannot settle an unresolved in-process launch call: a request still in transit could yet create work.

Admission atomically saves the run as `pending`, its fresh launch ID, and its occurrence fence. A second durable write moves it to `launching` **before** calling the launcher. Calls are asynchronous, so an unresolved response cannot block the other global slot or subsequent reconciliation. The default global limit is two; `launching`, `running`, `needs-input`, and `stopping` all hold slots.

On restart an authoritative absent lookup permits a still-`pending` intent to proceed. An already-`launching` absent intent becomes `interrupted`, never relaunched. An unknown lookup retains an already-held slot; reconcile errors are unknown, not absent. A pending intent without positive launch evidence (an owning session, accepted root receipt, or affirmative launch state) stays pending and retryable after unknown/no-op results. Its persisted `retryUntil` still applies, after which it becomes `missed` without holding a slot. Only `ScheduleTargetUnavailableError`, a definitive refusal **before any side effect**, permits returning an attempted launch to pending with the same identity. Other exceptions and lost responses after the durable launch boundary are reconciled, never automatically resubmitted. The no-op runner refuses launches definitively, but cannot claim authority to reconcile or stop old work.

Policies:

- **Catch-up:** `skip` coalesces occurrences more than ten minutes late into one `missed` row/notification per schedule pass, anchored at the latest skipped instant and reporting the complete skipped count. Recent eligible occurrences still dispatch normally. `once` collapses a missed range and any recent due occurrence into one `catch-up` run at the latest due instant. Exactly ten minutes is still eligible. The same cursor-based calculation runs after startup, sleep, and forward clock jumps; its durable cursor fences every evaluated occurrence even when no individual row is materialized. Backward jumps never reopen evaluated time. Ticks with no due occurrence do not advance/write the cursor; unchanged reconciliation avoids full-state cloning, serialization and fsync.
- **Overlap:** `skip` records the new run as missed; `queue` keeps it pending FIFO; `replace` stops older pending intents without launching them, moves existing live work to `stopping`, and waits for authoritative termination before the replacement can launch. FIFO follows persisted admission order across restart and target edits: an earlier pending run blocks later runs of the same schedule even when its computer is offline or retrying. Pending runs still hold no global concurrency slot, and their existing retry/missed-window rules are unchanged; unrelated schedules can proceed.
- **Runtime:** the accepted definition's `maxRuntimeMin` moves live work to `stopping`. Offline targets and unknown stop acknowledgements retain the slot until stop/reconcile proves termination. A launch still awaiting its response cannot accept premature negative lookup/stop proof; once reconciliation binds a session, the runner's durable admission fence protects cancellation from late prompt delivery.
- **Offline launch:** retry a pending occurrence until ten minutes after its occurrence. Manual and catch-up runs use their admission time instead. Persist the deadline so a target returning after expiry cannot launch stale work. Queue/concurrency waiting alone does not consume an offline retry window.
- **Enable/archive:** disabling stops future recurrence, not accepted work; manual Run now is allowed while disabled. Archive prevents new/manual work and stops never-launched pending intents, without implicitly cancelling live sessions. The pending-to-launching transition checks archive state inside the same serialized store commit queue: an archive ordered first prevents launch; an already committed launch boundary remains in flight.

Replacement overlap has its own durable ordering boundary: one serialized store operation checks the current schedule and commits all predecessor stop intents before any provider cancellation. If archive/disable wins after replacement admission but before this step, the pending replacement becomes `stopped` with a reason and existing live work is untouched. A missing/deleted schedule cannot authorize cancellation. If replacement overlap commits first, its stop intents remain durable across restart and are not undone by a later archive. This also applies to manual replacement requests on a disabled schedule; disabling does not cancel live work merely because an uncommitted replacement was pending. Run order and the accepted immutable overlap policy are preserved, and a multi-run overlap commit invalidates the entire schedule.

## Hub API and events

All routes below inherit the hub's canonical Host/Origin checks, including escaped `/api` path segments. Reads send `Cache-Control: no-store`. With the flag off, routes return 404 and no store, timer, service, or startup phase is constructed.

| Method | Route | Request / response |
| --- | --- | --- |
| GET | `/api/schedules` | Optional `archived=true/false`; `{ schedules }` |
| POST | `/api/schedules` | `scheduleCreateSchema`; 201 `{ schedule }` |
| GET | `/api/schedules/:id` | `{ schedule }` |
| PATCH | `/api/schedules/:id` | Partial mutable fields plus `revision`; `{ schedule }` |
| DELETE | `/api/schedules/:id` | `{ revision }`; archived/resolved only; `{ ok: true }` |
| POST | `/api/schedules/:id/enabled` | `{ revision, enabled }`; `{ schedule }` |
| POST | `/api/schedules/:id/archived` | `{ revision, archived }`; `{ schedule }` |
| POST | `/api/schedules/:id/run` | Empty body; 202 `{ run }`, with manual trigger and normal overlap/concurrency |
| GET | `/api/schedules/:id/runs` | Per-schedule run page |
| GET | `/api/schedules/runs` | Global run page |
| GET | `/api/schedules/runs/:id` | `{ run }` |
| POST | `/api/schedules/runs/:id/stop` | Empty body; `{ run }`, possibly still `stopping` |
| POST | `/api/schedules/runs/:id/abandon` | Strict `{ confirm: true }`; uncertain runs only; `{ run }` marked `interrupted` with `abandonedAt` |

Run pages accept `offset` (0–1,000,000), `limit` (1–200, default 50), and an optional lifecycle `status`, returning `{ runs, total, nextOffset }`. HTTP creation labels the creator as `user`; caller-supplied identity, revision, archive state, timestamps, or Oracle attribution are rejected. Defaults are checkout, skip catch-up/overlap, 60-minute runtime, attention notifications, enabled, and the shared target/timezone defaults. Updates never apply creation defaults to omitted fields.

Manual triggers use unique sub-millisecond occurrence strings so simultaneous clicks do not coalesce with one another or a recurrence's millisecond-canonical key. Each accepted run has a distinct durable launch identity.

After a committed visible mutation the hub event socket broadcasts typed `{ type: 'schedules.changed', revision, scheduleId, runId? }`. The revision is the store's monotonic invalidation revision, distinct from a schedule's optimistic-concurrency revision; clients should refresh authoritative reads. Fictional schedule/run fixtures mock every route and the event contract while keeping the feature off unless explicitly supplied.

## Session runner

`SessionScheduleLauncher` uses the policy-neutral `SessionLauncher` over `ComputerManager`, for both hub-local and paired-node sessions. It creates an SDK session with the run's `launchId`, the schedule's exact provider/model/effort/context/mode, explicit permission and folder-trust policies, and a title `⏱ <name> · <occurrence date/time and timezone>`. Names are sanitized and shortened to the normal session rename limit. It never uses Oracle defaults or retries an uncertain session creation.

An explicitly selected model and its requested effort/context are checked against the owning computer's runtime catalog before workspace allocation or session creation. Long context requires an explicitly selected supporting model. Runtime capability validation remains launch-time because the durable schedule store has no live provider dependency. The runner also refuses Claude defensively before any side effect with a certain failure, releasing its slot; existing launched Claude work is not falsely declared stopped.

Runtime-model discovery can refresh again inside owner-side creation. Catalog transport failures, timeouts, and 5xx responses remain retryable within the offline window when the owner proves that no launch began; only definitive configuration refusals fail the run. Lost or uncertain creation responses still require reconciliation and never authorize a blind retry.

Creation guards explicitly distinguish preparation from invoking the next owner/provider create operation. Directory, policy and runtime failures before that boundary carry certain no-creation evidence and their original reason, including a directory that disappears between validation and creation. Failures after the boundary are not guessed certain from their error class; unknown SDK/RPC results and post-create provenance failures remain reserved for reconciliation. Unknown post-create errors carry explicit uncertainty across transport, even when their HTTP status alone would look like a refusal.

Catalog lookup and selection validation are distinct prelaunch steps. Failed lookups without a definitive owner rejection, including local SDK errors, timeouts and throttling, retry for both local and paired targets. A completed catalog that does not offer the requested model, effort or context is a definitive refusal with its selection reason preserved; explicit owner 4xx refusals fail as well, except retryable timeout/rate-limit responses. Catalog retries keep the original launch identity and offline deadline and do not accept a session or prompt.

The existing manager registry adds the additive `schedule` origin, plus schedule/run references. This is the authority for provenance, not a second UI-only origin field. Existing `manager`, `user`, and `discovered` records retain their meaning without a destructive migration. Schedule provenance is committed before prompt delivery, restored by launch reconciliation, and follows session replacement. Schedule-created sessions are not Oracle-owned: autonomous close continues to require exactly `manager`, the journal refuses to adopt a `schedule` session, and proactive observations do not make scheduled work Oracle work. The registry remains available with Oracle disabled; scheduler-only initialization is logged under `scheduler.provenance`. Provenance storage is owner-only.

The prompt is delivered through the durable queue with `deliveryId = launchId + ':root'`; the accepted receipt is persisted on the run. Reconciliation queries the owning computer's `reconcileLaunch(launchId)` and reads the bound session passively. A positive launch binding without a receipt can finish idempotent root acceptance after a creation-only crash, but never create another session. A root already recorded as accepted by the hub is never resubmitted if its owner receipt disappears. A negative query for an already-launching run stays unknown because creation may still be in transit; only an unlaunched pending intent is absent. Positive owner deletion evidence, bound to the exact launch/session identity, releases the slot only together with an acknowledged termination for that session, even when tombstone receipts were trimmed; without it the run stays `unknown` with its slot reserved until it is abandoned. Clear and Recover move the launch to the replacement session; reconciliation and stop follow it only when the owner reports that session's replacement lineage naming the run's session, so the run keeps its runtime limit and slot accounting. Offline queries and otherwise mismatched root/session evidence remain unknown. A never-launched pending intent targeting a computer without launch capability fails explicitly; previously launched work retains its slot on a capability downgrade.

Idle alone, another root's completion, and unknown outcomes never complete a run. Only the exact accepted root's terminal receipt, with no pending foreground/queue/recovery work and authoritative empty provider-owned background membership, permits success/failure/stopped. This is why new Claude schedules are refused rather than assigned a speculative idle timeout. A pending permission or question becomes `needs-input` without being answered automatically, including before root acceptance. The last non-streaming assistant excerpt is display-only, bounded to 280 characters; it never completes an Oracle task.

Max-runtime and replacement cancellation use `cancelWithAck`, never signal-only `cancel`. Unknown/offline acknowledgements leave the run `stopping` and keep its slot. A stopped acknowledgement is bound to the owning session before releasing capacity. A launch fenced for stopping is never sent a late root.

An uncertain run exposes **Abandon run** in its history row. The inline warning states that releasing its slot does not stop provider work, and requires a separate acknowledgement checkbox and confirmation. The hub requires literal `confirm: true` and atomically records `interrupted`, a clear reason, and a permanent abandoned-launch fence before releasing capacity. This action does not wait behind an unresolved provider create/stop call. Deferred worktrees require manual review; no destructive cleanup is authorized.

Abandoned launches are never reconciled, rebound, or automatically sent another root. Delayed creation responses and later callbacks cannot change an abandoned row, including after schedule deletion; prompt and folder-trust actions recheck the caller's fence after asynchronous preparation. The optional `abandonedLaunches` index retains launch/run/computer identities beyond run eviction and schedule deletion and remains authoritative for ordinary-notification suppression. Its limit is 100,000 identities under the existing 64 MiB ceiling; reaching either bound refuses abandonment rather than dropping an old fence. Existing state is not migrated or backfilled; these additive fields are written by actual run transitions or explicit abandonment.

Recovery applies the accepted schedule's folder-trust policy before classifying a live permission as needs-input. Auto-approval reuses the launch primitive's exact folder-trust shape and same-session-folder checks, then rereads the owner state before continuing. Ask policy, unrelated permissions and lookalike or different-folder prompts remain unanswered; accepted root prompts are never resent.

Only actionable, non-stale permissions and user-input requests gate a run as needs-input. Historical stale questions remain visible in the session but do not prevent idempotent root acceptance or a receipt-proven terminal outcome.

## Owned worktrees

Each executing computer independently configures `AGENTIC_REMOTE_SCHEDULE_WORKTREE_ROOTS`, a comma-separated list of existing absolute real directories. There is no implicit root, no automatic root creation, and no expansion of `AGENTIC_REMOTE_ALLOWED_ROOTS`. Every configured root and source repository must also pass the existing session-directory authorization. Setup/update preserve the worktree-root variable. `target.worktreeRoot`, when supplied, must resolve to one of the configured roots; otherwise the first configured root is used.

Nodes advertise `scheduleWorktrees: {version: 1, enabled}` on authenticated `/node-api/info`. `ComputerManager` routes local operations to the same owner-side service and remote operations through the authenticated node client. Missing capability fails before session creation with “Update this computer”; there is no hub-side Git fallback.

| Method | Authenticated owner route | Purpose |
| --- | --- | --- |
| POST | `/node-api/schedule-worktrees` | `{launchId, folder, root?}`; allocate/recover the launch-owned detached checkout |
| GET | `/node-api/schedule-worktrees/:launchId` | Read the durable ownership record |
| POST | `/node-api/schedule-worktrees/:launchId/cleanup` | Attempt conservative cleanup and return its recorded result |

Operations are serialized on the owner. Before `git worktree add --detach`, an owner-only atomic record reserves a deterministic child path below the allowed root. Recovery verifies launch, repository/common-Git-directory, and real root/path identities; it never adopts an unrecorded destination or recreates a removed worktree. Records live under `<data>/schedule-worktrees/` (0700 directory, 0600 files), retain removal tombstones, and use fsync plus atomic replace.

The hub persists `worktreeIntent` before allocation, so a lost response remains discoverable by launch ID even while the owner is offline. Retrying allocation is idempotent and does not create another checkout.

If a run becomes terminal without a confirmed session after allocation, the same durable transaction marks its retained worktree `deferred` for manual cleanup. This covers creation refusals, retry expiry, cancellation and archive; startup also repairs older terminal allocation records. No uncertain or potentially active checkout is removed merely because session creation did not return.

An open completed session may immediately accept user follow-up work. Its worktree is therefore retained with a durable `deferred` reason; a quiet snapshot alone never authorizes removal. Only acknowledged termination that fences future sends permits automatic cleanup, which checks `git status --porcelain --untracked-files=all --ignored --ignore-submodules=none` and `git rev-list --max-count=1 HEAD --not --remotes`. Modified, untracked, ignored, unpushed, unverifiable, or locked work is retained with a durable `deferred` reason. Missing remote refs are not evidence of a push. Removal uses ordinary `git worktree remove`, never `--force`, and never deletes ownership records. The run carries the cleanup result; an unavailable owner is also recorded as deferred when its ownership record is known. Deferred cleanup requires manual review; no independent cleanup timer is started.

### Compatibility and rollback

The current reader accepts legacy runs without full receipts or worktree records. Earlier scheduler readers use a strict schema and cannot read the new optional run metadata: resolve live work, retain a state backup, and disable the scheduler hub flag before downgrading. Keep the flag off on the older runtime so it does not quarantine the newer state. Disabling dispatch does not cancel sessions; identity-aware owning nodes must remain in place while any launch is unresolved. The additive manager-registry `schedule` origin is never converted to `manager`.


## Client UI preview

Reload latest is bound to the opened form instance, not just its schedule ID. Canceling, opening another form (including the same schedule), disabling or closing the view invalidates old reload results and errors. A valid reload explicitly replaces that form even when the schedule revision is unchanged.

Changing the target computer clears its computer-bound worktree root as well as model overrides; the new owner resolves its own allowed root. Effort or long context requires an explicit model even when the catalog is unavailable. Default context is not an override and is saved as an unset context. Without a model, effort/context remain resettable: controls offer defaults plus any saved invalid value labeled “needs a model”, not guessed capabilities. A successfully loaded catalog validates model availability and capability compatibility, including an empty catalog. Loading or failed catalogs instead show a non-blocking verification note and allow other schedule edits; launch-time validation remains authoritative. Context options reuse the New session/runtime `contextSizeLabel` formatter to show token capacities, or Automatic when the catalog provides no limit.

Recent runs are optional enrichment: a failed recent-run request leaves schedule management available, shows a quiet availability notice beside the list, and labels last-result chips as unavailable rather than claiming there were no runs. Successful refreshes clear the notice; only schedule-list failures use the top-level error. Empty-list and missing-linked-schedule notices require a successful schedule-list read, not a failed request. Aborted refreshes cannot publish either data or enrichment errors.

`schedulerView` requires the authoritative hub `scheduler` flag. The rail or drawer footer opens the list with recurrence summaries, next occurrences in each schedule's IANA timezone, recent-result chips, enable controls, manual Run now, edit, duplicate and archive. Duplicates and restored archives start paused. Archived schedules remain inspectable through the archive filter.

The form separates Details, Target and Policies. Opening Edit clears errors from prior list actions so the new draft's client-side validation remains visible. Each save attempt also clears the prior server save error before client validation, so an invalid correction shows its current validation error without sending a request. All six recurrence presets use `shared/schedule-recurrence.ts` for the next-five preview; once uses an explicit ISO timestamp with offset, avoiding interpretation in the browser's timezone. Target selection includes the existing directory browser and provider model catalog, optional effort/context, and mode. An unpaired saved target remains visible as “not paired” instead of displaying another computer; saving requires explicitly selecting a currently paired computer. Offline paired computers remain valid schedule targets. Creation defaults to Autopilot, checkout, Ask permissions, Ask folder trust, skip catch-up/overlap, 60 minutes and attention-only notifications. No new settings default is needed for these existing safe schema defaults.

Allow-all always requires an explicit confirmation, including edits and duplicates of an existing Allow-all schedule. Worktree selection never changes permissions or folder trust. Allowed roots and capability checks stay on the owning computer/runner; the UI cannot broaden them.

Edits submit only changed fields with the original revision, so editing a name does not revalidate an unchanged historical once occurrence as a new launch. Conflicts preserve the server's actual reason and the draft; only revision conflicts recommend reloading. The explicit “Reload latest (replace draft)” action never happens automatically on socket invalidation. Mutations are not automatically retried after uncertain responses. Run history reads up to the per-schedule 200-row retention limit, preserves all dispatcher statuses (including launching, stopping, missed and interrupted), shows durations, and links only runs with bound session IDs. A deleted schedule's history shows “This schedule no longer exists” without discarding the list, recent runs or proposals; other history failures degrade independently too. The last-result chip uses the global 200 most recent runs and says “No recent run” when none is in that bounded window.

The client refreshes on typed `schedules.changed` invalidations, hub reconnects and focus. A run link belongs to its original schedule; manually choosing another history clears the incoming run highlight, scroll target and missing-run notice, including when returning to the original schedule later. Fictional browser fixtures cover the list, form, policies, revision conflicts and history without launching a provider. Runner installation and live execution/soak are not claimed by the UI.

History reads are fenced to the selected schedule, including refresh callbacks retained by an in-flight mutation. Closing the view aborts reads and prevents late callbacks from starting new ones. Model effort/context settings absent from a refreshed catalog remain explicitly labeled rather than appearing as a different selected value.

The list also reads pending Oracle proposals when that API is available, refreshes them on `schedule-proposals.changed`, and links to Oracle's existing exact-payload approval cards. It never approves or rejects from the schedule list. An unavailable proposal API does not disable ordinary schedule management. Same-hub `/?schedule=<id>&run=<id>` links, including canonical scheduled notifications, open the selected history and highlight the retained run only when the scheduler preview and hub flag permit it; missing schedules/runs are reported explicitly.

## Oracle proposals

The scheduler transaction also retains at most 1,000 typed proposals (24-hour pending lifetime). Each binds an immutable operation, normalized payload, and existing schedule revision, with Oracle attribution and a pending/approved/rejected/expired/applied/failed lifecycle. Terminal proposals are evicted oldest-first; unresolved approvals are never evicted. Storing proposals with scheduler state makes schedule application and proposal settlement atomic, including the Run now admission fence. Repeated approvals, concurrent clicks, and restarts cannot apply a proposal twice.

Approval revalidates the 20-active-Oracle-schedule limit, recurrence spacing, exact revision, and permission policy in the mutation transaction. The hub settings profile's `schedulerAllowAllForOracle` defaults to false when unset; true permits proposing allow-all but never bypasses explicit approval. Disabling or archiving does not grant any execution permission. Pending proposals expire at startup, scheduler sweeps, reads, and confirmation.

Origin-enforced routes are `GET /api/schedules/proposals` (pending only, no-store), `POST /api/schedules/proposals/:id/approve`, and `POST /api/schedules/proposals/:id/reject`; actions accept no replacement payload. Socket invalidations use `schedule-proposals.changed` with a monotonic revision and proposal ID. These routes and storage remain unavailable without the hub scheduler flag. Oracle tools and confirmation cards are described below.

## Oracle tools and confirmation cards

On those hubs Oracle's system message also carries a Schedules section (`MANAGER_SCHEDULER_SYSTEM_PROMPT`). It describes the read tools and revision-checked proposals, exact approval in typed Delegate turns, archiving instead of deleting, and the time zone, permission and folder-trust defaults. It tells Oracle to use Copilot for schedule targets, explain why Claude Agent schedules are unavailable and ask before substituting Copilot. Schedule-started sessions remain separate from Oracle-owned sessions. Hubs without the scheduler omit this section.

Scheduler-enabled hubs register `list_schedules`, `get_schedule`, and bounded `list_schedule_runs` for Ask, Delegate, voice and proactive reads. List tools return at most 20 compact summaries within a 13K-character output budget, with omitted counts and continuation offsets; exact prompts and targets remain available through `get_schedule`. Approval cards retain full one-off timestamps and disable approval at proposal expiry or when a proposed one-off time passes, including after a background tab resumes. `create_schedule`, revision-checked `update_schedule`, `set_schedule_enabled`, `run_schedule_now` and `archive_schedule` only create proposals in typed Delegate turns. Voice, proactive, Ask and durable-task turns cannot propose writes; there is no delete tool or confirmation bypass.

Each proposal and observed outcome is recorded in the manager journal, including confirmation, rejection, expiry and failure, with startup replay for interrupted journal delivery. Proposal IDs are not session ownership. Schedule-started sessions retain the registry's `schedule` origin and cannot be promoted to Oracle ownership; Oracle-created schedules are not Oracle-owned sessions.

With Interface › Preview features › Scheduler enabled and the authoritative hub flag on, the Oracle panel renders pending confirmation cards. Before expanding anything, each card shows the operation, human recurrence and timezone, the next run from the shared recurrence engine, and labeled computer, folder, permissions, folder trust and workspace facts. Creates include a prompt preview; updates show changed fields as before → after, while enable/disable/Run now/archive explain their consequences. Allow-all displays the explicit warning “Runs tools without asking”. Before-state is read only at the proposal's exact base revision; a missing or stale revision disables approval rather than displaying a misleading diff. The immutable JSON stays under “Exact payload to approve”, with expiry and Approve/Reject actions bound only to the proposal ID. Socket changes and reconnects refresh the pending list. The Interface › Scheduler setting permits allow-all proposals, defaults off, and never approves a proposal itself.

Schedule-definition and proposal invalidations both refetch pending proposals and their base schedules. Facts from a previous refresh epoch are hidden and approval is disabled with an explanation until the new lookup finishes. Edited or deleted bases remain unapprovable; the server's revision check remains the final authority.

Open recurring cards recompute at the next occurrence boundary as well as expiry, one-off-time and foreground boundaries. Their displayed next run therefore remains a future occurrence without refetching unchanged schedule definitions.

The Oracle proposal journal index is recovery metadata, not a hub-startup prerequisite. Invalid JSON or invalid index structure is quarantined as `proposal-journal.json.corrupt-<uuid>` with one warning. Loading then uses the existing legacy journal-window cutoff: already-persisted old statuses are not recreated after rotation, but new transitions still journal normally. Read/rename permission failures remain explicit errors; no automatic rewrite or migration of a valid journal is performed.

## Canonical run notifications

The canonical classifier resolves `notify` from the immutable definition accepted for the run, not today's edited schedule. Terminal outcomes keep a stable identity from schedule ID, run ID and outcome. Needs-input uses a durable attention-episode identity, so each new transition can notify once rather than exhausting the run's first attention identity forever. A stopped run uses the interrupted kind; ordinary pending/launching/running/stopping states are not terminal outcomes.

Needs-input alerts are dated at the attention transition, not the original launch. Recovered success uses its current summary, and needs-input uses an action prompt; neither displays stale transient launch errors.

Canonical scheduler ingress also observes owning-session updates. New actionable permission/question request identities and generic waiting transitions create attention episodes even between runner reconciliation ticks, or on a retained completed scheduled session. Hashed request aliases merge a concrete request with the same generic run-level needs-input transition in either arrival order. Repeated/stale requests and old revisions do not create new alerts; stale, non-actionable permission/question cards are ignored. The ordinary session alert path remains suppressed. The canonical event is the single source for the supported in-app and Web Push channels under the accepted notify/mute/scope policy. The retained shell's native delivery is compatibility-only.

Optional per-run attention metadata is written only on new attention/state transitions, never migrated or synthesized on load. It tracks the episode and hashed request aliases for the retained run; restart preserves identities and all claimed prior episodes until that run is evicted. The first episode retains the legacy identity, and metadata/fences are bounded by retained history and the existing 100,000-identity safety limit. Source callbacks and deliveries share a drain-to-quiescence queue so shutdown/flush cannot miss a delivery enqueued by an attention commit.

New notification claims carry an optional durable identity-to-run ownership index, committed with the claim batch. Garbage collection uses that index to preserve every attention episode of retained runs without enumerating their historical episode space; legacy terminal/first-attention identities remain recognizable without rewriting old data. The index is bounded by the same 100,000 claims, pruned with removed fences, and never used to replay evicted runs.

Owning-session ingress snapshots only identity, status, revision and requests, never transcript content. Stopping, stopped, missed and interrupted runs do not reopen attention from late session updates; explicit interruption/abandonment therefore remains terminal for scheduler alerts.

| Accepted policy | Succeeded | Failed | Needs input | Missed | Interrupted |
| --- | --- | --- | --- | --- | --- |
| `always` | Notify | Notify | Notify | Notify | Notify |
| `attention` | Suppress | Notify | Notify | Notify | Notify |
| `never` | Suppress | Suppress | Suppress | Suppress | Suppress |

`ScheduleNotificationService` admits the canonical record before external delivery and broadcasts `schedule.run.notification` with the resolved notification. In-app notifications and Web Push consume the same canonical outcome and stable tag. The notification-center flag controls in-app storage, not scheduler Web Push behavior. Scheduler state retains up to 100,000 durable identity fences for retained runs (inside its existing 64 MiB ceiling). Eviction/deletion prunes claims belonging to removed runs, and admission at the fence cap first reclaims obsolete legacy claims; notification replay scans retained runs only. Retained outcomes keep their exactly-once identity across restart/resync. Notification-store tombstones independently preserve read/dismissed state. Delivery is at most once: a crash after the external-delivery fence or a push transport failure is not automatically retried.

Canonical schedule notifications are hub-originated only. The computer manager forwards only the node session/error protocol, never node-supplied `schedule.run.notification` events, regardless of hub flag state. This does not change ordinary node alerts or the hub scheduler's push behavior when the notification-center flag is off.

Startup scans one detached run/accepted-definition snapshot with fence and mute sets, skipping outcomes already claimed without re-admitting or rewriting them. Remaining outcomes share one canonical admission transaction and one durable claim transaction before any external event is emitted. Concurrent claims recheck the fences atomically, and admission or claim-write failure emits nothing. This avoids a full-store clone/write or mute-list scan per retained run while preserving the admission-before-delivery and at-most-once crash boundaries.

Dispatcher startup reconciles runs and admits due work before notification replay. The retention guard protects unclaimed outcomes throughout this window, when replay fails, or when a new outcome races admission. Canonical admission or claim failures can therefore apply backpressure within the existing 200-row limit, rather than silently losing notifications or growing history without bound. Restart replays remaining unclaimed outcomes after the failure is resolved.

Ordinary session action/completion paths are suppressed for every schedule policy, including `never`. Before session binding, the resolver matches the owner-persisted launch ID plus computer against admitted runs; after binding it also uses session ID and the registry's schedule provenance (including replacements). It never treats a generic automation launch ID as Oracle ownership. Scheduler storage and replacement provenance initialize before the single notification/push listener attaches, ahead of Oracle and Dreamer startup. A dedicated listener records replacement ancestry synchronously before notification ingress with Oracle on or off; Oracle's journal batches independently. Replacement ancestry remains authoritative even after schedule deletion or run-history eviction.

The hub keeps the compatibility-only `suppressOrdinaryNotifications` projection
field without making it part of the supported browser/PWA client contract.
Session state and transcript events still flow unchanged otherwise, including
patch/resync metadata. Web Push retains notification scope and session mute.
In-app records survive mute/scope suppression. No notification service exists
without the scheduler hub flag.
