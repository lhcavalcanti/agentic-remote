# SDK-first sessions: keep what people value in the CLIs, retire tmux

**Proposal · 2026-12-06.** Make the Copilot SDK the default for **new** sessions only after testing the remote supervision workflows below. Keep Claude SDK-only. Keep existing tmux sessions on their current backend until their owners opt into a proven handoff or retire them. Retire Agentic Remote's tmux integration, not the user's ability to run a standalone CLI. [Owner approval and decisions][umbrella] are required before product work.

## What users value

The public sample is qualitative, not a feature ranking or a measure of Agentic Remote use. Provider documentation and release notes establish capabilities; reports establish that specific users valued or struggled with them, not that those bugs still exist.

| CLI | What people valued | Friction and design implication |
| --- | --- | --- |
| Claude Code | [One developer's account][claude-blog] valued delegating implementation and experiments without losing focus. [An HN account][claude-hn] valued role-scoped agents but preferred manual review to unattended orchestration. | [A correction sat behind a long tool call][claude-queue-report]; [another report describes late auto-compaction][claude-compact-report]. Keep task attribution, explicit steering versus queued delivery, and visible context state. |
| Codex CLI | [An HN user][codex-hn] praised the CLI's performance. Requests for [combined chat/file rewind][codex-rewind-report] and [full background output][codex-task-report] show demand for inspectable, reversible work. | [A queued side-channel message did not steer][codex-queue-report]; [a compact group hid per-call details][codex-group-report]. Keep delivery semantics and disclosure of individual tool calls, not just grouped labels. |
| Copilot CLI | [An indexed Reddit account][copilot-fleet-user] says `/plan` then `/fleet` reduced waiting and context switching; [a CLI issue][copilot-cwd-user] praises `/cwd` and its skill rescan. | [A user wanted to recall one queued item][copilot-queue-report]; [another found explicit shell output buried by grouping][copilot-group-report]. Keep the app's editable queue, plan handoff, skill discovery and per-call detail. |

## CLI and SDK feature matrix

Cells read **CLI → embedding surface**. “Not exposed” means no public surface was found, not that the provider engine cannot do it. A documented method is not proof that the app's pinned runtime, model and account support it. Use [Claude Code's changelog][claude-changelog], [Codex releases][codex-releases], [Copilot CLI 1.0.121 release notes][copilot-release] and pinned protocol/package versions to qualify actual behavior.

| Feature | Claude Code → Agent SDK (TS) | Codex CLI → TypeScript SDK / app-server | Copilot CLI → Copilot SDK | Agentic Remote today |
| --- | --- | --- | --- | --- |
| Plan, approvals, autonomy | Plan/permission modes → `permissionMode`/`canUseTool`. Auto classifies tool approvals; `/goal` is separate turn continuation. [Permissions][claude-permissions] · [Goals][claude-goal] | `/plan`, `/permissions`, `/goal` → TS sandbox/approval options; app-server collaboration mode, approval/input requests and goal RPCs. Auto permissions ≠ persistent goal. [CLI][codex-cli] · [Goals][codex-goal] · [Protocol][codex-protocol] | Plan and Autopilot → mode RPC, permissions and plan-exit callbacks; continuation is not blanket approval. [CLI][copilot-auto] · [SDK][copilot-types] | Copilot SDK and tmux modes; Claude maps Plan to `plan`, Autopilot to `auto`; those semantics differ. All have approval cards. [Compatibility][compat] |
| Steer versus queue | Enter queues; Ctrl+Enter can accelerate eligible work → streamed input priorities (`now`/`next`/`later`), not a blanket interrupt guarantee. [CLI][claude-interactive] · [SDK][claude-ts] | CLI steer/queue → TS has no typed steer; app-server `turn/steer` binds to the active turn; durable FIFO stays client-owned. [TS][codex-ts] · [Protocol][codex-protocol] | Enter steers, Ctrl+Enter/Ctrl+Q queue → SDK `immediate`/`enqueue` send modes. [CLI][copilot-steer] · [SDK][copilot-types] | Copilot SDK `immediate` and tmux native steering; editable FIFO for all. Claude adapter does not steer. [Compatibility][compat] |
| Commands | Slash picker → `supportedCommands()` and prompt-dispatched supported commands. Terminal dialogs not exposed. [SDK commands][claude-commands-upstream] | Slash picker → no generic slash invocation in TS or app-server; map to individual RPCs. [CLI][codex-cli] · [TS][codex-ts] · [Protocol][codex-protocol] | TUI picker/actions → experimental list/invoke/execute/enqueue RPCs, not universal TUI support. The compatibility guide treats slash UX as CLI-only. [Guide][copilot-guide] · [RPC][copilot-command-rpc] | Copilot SDK list/invoke; tmux list from SDK, invoke in pane. Claude lists only app-local commands. [Catalog][catalog] · [Compatibility][compat] |
| Agents and tasks | Specialists/background task controls → `agents`, `backgroundTasks()`/`stopTask()`, task events and agent IDs. [Subagents][claude-agents] · [SDK][claude-ts] | Subagents, `/ps`, `/stop` → TS not a task-control surface; app-server collaboration items, experimental background terminal control. [CLI][codex-cli] · [Protocol][codex-protocol] | `/fleet` for local parallel agents → experimental SDK fleet/task RPCs. Cloud delegation is a separate workflow. [CLI release][copilot-plan] · [Fleet SDK][copilot-fleet] | Copilot SDK task snapshots/stop where supported; tmux projects agent and shell tasks from the log without reliable stop handles. Claude tasks not exposed. [Task spec][task-spec] |
| Hooks and MCP | CLI hooks/MCP → SDK callbacks and settings hooks, MCP configuration/status/elicitation; UI is host-owned. [Hooks][claude-hooks] · [MCP][claude-mcp] | CLI config and hook trust → TS config overrides; app-server hook listing and MCP status/calls/OAuth/elicitation. [Hooks][codex-hooks] · [TS][codex-ts] · [Protocol][codex-protocol] | CLI hooks and MCP setup → SDK callback hooks and config; client owns management UI. [CLI][copilot-cli] · [SDK hooks][copilot-hooks] · [SDK types][copilot-types] | Normal Copilot SDK loads local config including hooks; tmux inherits CLI config. Copilot and Claude have read-only resources, not MCP setup or OAuth UI. [Compatibility][compat] |
| Skills, plugins, custom agents | CLI discovery/marketplace → SDK filesystem skills, path-loaded plugins and programmatic agents; no terminal marketplace UX. [Skills][claude-commands-upstream] · [Plugins][claude-plugins] · [Agents][claude-agents] | Skills/plugins and configured agents → TS inherits runtime config; app-server skill list and typed skill input, plugin writes under development. [Extensions][codex-extensions] · [Protocol][codex-protocol] | CLI discovery/management → SDK resource discovery, explicit skill dirs, plugin bundles and custom agents; no native dashboards. [CLI][copilot-cli] · [Plugins][copilot-plugins] · [SDK types][copilot-types] | Copilot tmux and normal SDK inherit local configuration; resources are inspect-only and Oracle stays isolated. Claude reports observed skills, not CLI config parity. [Compatibility][compat] |
| Memory | `CLAUDE.md` guidance and auto memory → SDK/runtime settings, not application-owned memory. [Memory][claude-memory] · [SDK settings][claude-settings] | `AGENTS.md` is distinct from opt-in local memory → TS runtime config; experimental app-server memory controls. [Memory][codex-memory] · [Protocol][codex-protocol] | Provider facts/preferences → experimental SDK memory import, policy/permission gated. [CLI][copilot-cli] · [RPC][copilot-command-rpc] | Keep provider state local; no unified memory manager or cross-provider memory transfer. [Compatibility][compat] |
| Checkpoints and rewind | CLI conversation/files/both → SDK opt-in `rewindFiles()` restores tracked files only, not conversation or arbitrary shell changes. [CLI][claude-checkpoints] · [SDK][claude-rewind] | Conversation rewind is not file restore → TS no rewind; app-server `thread/revert` rewrites history only (`thread/rollback` removed). [Report][codex-rewind-report] · [Protocol][codex-protocol] | `/undo`/`/rewind` conversation or files → experimental rewind points, preview and rewind; not crash-atomic. [CLI rollback][copilot-rewind] · [RPC][copilot-rewind-rpc] | No shared rewind UX; recovering a conversation or clearing it is not undo. Do not equate history changes with workspace changes. [Compatibility][compat] |
| Diff and review | `/diff` panel, `/code-review` findings → non-interactive review is possible; host renders diffs/findings. [CLI][claude-interactive] · [Review][claude-review] | `/diff` and `/review` → TS file-change items; app-server `turn/diff/updated` and `review/start`. [CLI][codex-cli] · [Protocol][codex-protocol] | `/diff` and `/review` → workspace diff RPC and supported review/agent invocation; not native UI. [CLI][copilot-cli] · [Diff RPC][copilot-diff-rpc] · [Command RPC][copilot-command-rpc] | Review pins already exist; do not mistake them or command text for a native diff panel. [Compatibility][compat] |
| Model, effort, context | `/model`, `/effort` → model/effort settings and runtime controls; choices depend on model/provider. [SDK][claude-ts] | `/model` → TS thread settings; app-server `model/list` and per-turn overrides. [TS options][codex-options] · [Protocol][codex-protocol] | `/model` picker → catalog, switch and supported effort; v2 nests `inference.reasoningEffort`. [CLI][copilot-cli] · [v2 guide][copilot-v2] | Shared selectors; Copilot offers supported long-context options (tmux may restart); Claude applies model/effort next turn. [Compatibility][compat] |
| Compaction | `/compact` and auto-compaction → supported command and `compact_boundary` event. [SDK commands][claude-commands-upstream] · [SDK][claude-ts] | `/compact` → no typed TS method; app-server `thread/compact/start` and completion notification. [TS][codex-ts] · [Protocol][codex-protocol] | `/compact` and auto → SDK infinite-session thresholds and experimental manual compaction. [CLI][copilot-cli] · [SDK guide][copilot-guide] · [SDK types][copilot-types] | Copilot log compaction contributes to the context estimate; Claude leaves compaction to the provider. [Copilot projection][compaction] · [Compatibility][compat] |
| Resume and fork | CLI picker/flags → same-ID resume, session listing and fork; no filesystem branch. [SDK sessions][claude-sessions] | CLI resume/fork → TS `resumeThread()`; app-server resume/fork and paged history. [TS][codex-ts] · [Protocol][codex-protocol] | `/resume`/`/fork` → SDK resume and experimental fork-by-event. [CLI][copilot-cli] · [SDK][copilot-v2] · [Fork RPC][copilot-fork-rpc] | Same-provider resume for both backends; Copilot `/ask` uses a temporary SDK fork, not a general user-facing Fork action. [Compatibility][compat] · [Side questions][ask] |
| Web search and images | Native tools (provider-dependent) and image prompts → tool events and streamed image blocks. [Availability][claude-availability] · [Input][claude-input] | Cached/live web search and image input → TS search option/local images; app-server typed image inputs and search items. [Search][codex-search] · [TS][codex-ts] · [Protocol][codex-protocol] | `/research` and image attachments → file/blob image inputs for vision models; qualify search tools and research separately. [Research][copilot-research] · [SDK types][copilot-types] | Shared upload/workspace UI; qualify actual image interpretation and visible search activity rather than assuming an upload proves multimodal parity. [Compatibility][compat] |
| Grouped tool calls | Compact terminal transcript → typed complete/tool-result events and parent/agent IDs; partial subagent deltas are not forwarded. [CLI][claude-interactive] · [SDK][claude-ts] | Grouped exploration in TUI → item events in TS/app-server; client owns grouping and expansion. [TUI source][codex-group] · [Protocol][codex-protocol] | CLI timeline folds tool calls → SDK events; clients render their own groups/details. [Changelog][copilot-grouping] · [SDK types][copilot-types] | Copilot tmux-log and SDK-live activity use app grouping and Copilot log-backed detail; Claude streams text/tool activity without that detail path. [App groups][groups] · [Compatibility][compat] |

### Copilot v1 → v2 boundary

The [lockfile][sdk-lock] uses `@github/copilot-sdk` 1.0.34 ([deprecated][npm-v1]) and Claude Agent SDK 0.3.334. [Microsoft Copilot SDK 2.0.8][copilot-sdk-release] is the observed v2 baseline, not a pin for this proposal. Its default in-process Rust runtime has no crash isolation; the v2 package and **protocol 4** are separate versions. [#730's existing PRD][v2-prd] owns explicit spawned stdio, reshaped options/lifecycle RPCs, named-provider routing on resume, removed APIs, and preserving v1 behavior without rewriting state. Keep `COPILOT_SDK_BIN` separate from tmux `COPILOT_BIN`; after #730 verify each parity-critical operation against the actual negotiated runtime, especially experimental command/task/rewind APIs. [Migration guide][copilot-v2] · [Current client][copilot-client]

## What tmux does for Agentic Remote today

[The original terminal-routing change][origin] sent web prompts, queues, slash aliases, cancel and statusline controls to the **same interactive Copilot CLI** an operator can reach over SSH. [Creation in tmux][creation] made that workflow available for web-started sessions. The split also gives a live process outside the web service: a service restart can leave the pane and live interaction intact; after a host reboot even tmux must resume from disk. On supported hosts a separate systemd scope also isolates a tool's out-of-memory failure. [Architecture][reboot] and [the product spec][backend-spec] describe both lifecycles.

| Surface | Copilot via tmux | SDK today and what retirement must preserve |
| --- | --- | --- |
| Commands | Folder catalog from a temporary SDK session (60 s fresh, up to 10 min stale); commands run in the TUI and the app captures feedback. | Copilot already has per-session `commands.list`/`commands.invoke`; text, agent prompts and selectable results are projected, not arbitrary terminal widgets. Claude has app commands only. Keep command/skill discovery, routing and busy/queue rules; replace useful TUI-only actions explicitly. [Catalog cache][catalog] · [SDK invocation][invoke] · [Claude commands][claude-commands] |
| Footer, context and tasks | Native TUI footer and update hints; the web footer mirrors the CLI update notice. Event-log projection, **not** screen text, supplies normal transcript/status, runtime context and task snapshots. | Keep the shared web footer and context indicator using structured data. SDK Copilot task RPCs are capability-gated; test detached-shell visibility as well as agent cancellation. Claude's app adapter does not expose tasks. Do not carry `/update` over for the bundled runtime. [Web footer][footer] · [Log projection][projection] · [CLI update][update] · [Provider compatibility][compat] |
| Terminal view and takeover | Full CLI view/input via SSH to the pane. Web pane captures are internal input to command feedback and parsed cards, not an embedded general-purpose terminal. Folder trust and **Session in use** takeover require explicit approval of the live dialog. | No attachable session in either SDK. Shared question/permission cards stay; an existing owner must cause a clear refusal rather than an implicit takeover. Standalone CLI use must be sequenced after release of ownership, never concurrently. [SSH affordance][ssh] · [Pane controller][pane] · [Approval rules][dialogs] |
| Readiness and send | Check pane/process identity, settled composer, no blocking dialog or draft; paste and confirm before Enter or native steering keys. Only direct idle/error Copilot tmux sends may replace a stale terminal draft. | Use RPC/query admission and acknowledgements, not keyboard heuristics. Keep Steer and Queue distinct; Copilot uses native immediate follow-up, Claude queues or aborts then starts a new turn. An unresolved send is not safe to retry. [Send policy][send-policy] · [Delivery rules][delivery] · [Provider compatibility][compat] |
| Queue delivery | App-owned editable FIFO plus terminal startup/dispatch holds and, where applicable, native terminal queueing; preserve order when a terminal refuses or changes owner. | App-owned FIFO remains authoritative; honor pending questions/approvals, interrupted and uncertain work, and tracked background agents. Detached shells should not block an otherwise eligible send. Drain only after a proven admission/owner, never on a browser reconnect or an old event. [SDK drain][sdk-drain] · [Delivery and task rules][delivery] · [Task spec][task-spec] |
| Recovery and discovery | Find the owning process and reattach after service restart. Recover managed same-ID sessions after reboot when eligible; do not recreate panes merely discovered. Live terminal prompts may still be answerable. | Copilot reconciles durable events by same ID and can recover an exact durable permission request when supported. Neither SDK adapter reattaches a lost model stream; Claude resumes lazily and in-memory question callbacks are stale. Keep history and queue visible; never relaunch or replay uncertain work silently. [Recovery spec][backend-spec] · [Reboot spec][reboot-spec] · [Provider compatibility][compat] |

These are not different providers. [Provider routing][providers] picks Copilot or Claude on the **owning computer**. A Copilot backend switch changes its execution owner, not its provider, computer or conversation. [Today only idle SDK → tmux is supported][backend-spec]. External Copilot CLI history/process discovery and [host-monitor pane attribution][pane-monitor] are additional consumers to preserve or explicitly retire; saved history and review pins are not terminal features.

## Recommendation and rollout gates

**Prefer structured parity over TUI parity.** Keep app-owned send/recovery receipts, FIFO, approval cards, session identity and timeline. Take run state, command results, resource capabilities and task parentage from provider events or RPCs. Advertise only what the owning runtime proves; distinguish unsupported, temporarily unavailable and empty. Never derive new command admission or approval from screen text in an SDK session. An immediate cutover would lose live attach and in-flight recovery; keeping tmux as the default would leave normal remote sends dependent on pane parsing. Use the existing SDK path with a reversible default and a shrinking legacy cohort instead.

**Close before defaulting:** delivery and approval correctness, discoverable plan/command/skill workflows, background task state and per-call detail, and explicitly approved restart/attach behavior. If the baseline shows that native diff review is relied on, ship read-only review evidence from a supported diff RPC before removing that workflow. Defer destructive rewind, generic forks, marketplace widgets and provider memory editing; do not make experimental ops retirement dependencies unless they are needed for measured parity. Keep raw terminal use and restart continuity as separate owner decisions: swapping packages alone guarantees neither.

| Phase | Acceptance and planned tests | Risk and rollback |
| --- | --- | --- |
| **0. Baseline, no default change** | Owner approves this issue and measurement. For 14 days count creation, Move to tmux, successful web sends (direct and confirmed queue dispatch), command type, task/control use, blocked/uncertain delivery and recovery, aggregated locally by backend. No prompt, path, session ID or SSH monitoring. Interview tmux users about attach/takeover and frontend gaps; lack of an app event is not evidence that no one attaches. Build a repeatable reference run on a development hub and paired node. Finish [#730's existing PRD][v2-prd] before opting users into v2. | Small samples or unobserved SSH use: report denominators and unknowns, extend rather than assume parity. Disable or drop counters; no change to sessions. |
| **1. Opt-in Copilot SDK v2** | Qualify the exact SDK/runtime pair. For each supported owning-computer profile, prove model/effort/context changes, plan handoff, tool approvals, first-use folder trust (see below), forms, extensions, supported commands, images, tasks and tool-call disclosure. Exercise native Steer, editable FIFO, foreground/background transition, rapid double-send, lost acknowledgement, provider crash, stale approvals, reconnect and same-ID history after service restart and host reboot. Reuse `copilot-sdk-client`, `queued-sdk-prompt`, `command-catalog-cache`, `background-task-adapter`, `agent-service-recovery`, `multi-node` and mobile UI fixtures; keep [the real-tmux baseline][send-tests]. Require zero duplicate or lost prompts, bypassed approvals or stranded queues. | Live continuity and experimental features may not match the TUI. Keep opt-in and explicit tmux creation. If live continuity is required, first prove a separately approved owning-computer worker survives service restart and rebinds events and requests without a second owner; do not claim host-reboot continuity. Disable opt-in or roll back the release without changing saved backends. |
| **2. Default new Copilot sessions to SDK** | After a 14-day opt-in pilot with the phase-1 grid exercised on the hub and a paired node, no unresolved parity blockers and zero observed duplicate/lost sends or approval bypass, switch creation defaults only for qualified computers. Cover the sheet, hub/node request defaults, implicit creation and older clients; explicit tmux requests still work. Leave Claude, Oracle's isolated configuration and the permission default unchanged. Rerun restart and reconnect scenarios against the active development release before any separately authorized production rollout. | Mixed versions or a hidden creation path can select the wrong backend. Flip the new-session default back; never bulk-convert sessions already created. No silent fallback after a provider has accepted creation. |
| **3. Drain existing tmux sessions** | Keep them working. If owners need conversion, use the same-ID handoff below; preserve inactive FIFO, history, uploads, metadata and effective permissions. Test crashes on both sides of each ownership transition, typed/unreadable SSH drafts, refused resume, concurrent reopen/send, rollback and unmanaged CLI conflicts. | No conversion for active, ambiguous or external owners. No forced migration, deletion or provider history rewrite. Reverse a committed switch only by another explicit handoff. |
| **4. Remove managed tmux** | Require 30 days without managed tmux use or unresolved fallback requests, then pass the fleet fence and canary gates below. Prove boot, SDK send/queue/approve/recover and resources without tmux, including on a paired node; keep legacy records readable. Remove pane launch/discovery, key simulation, terminal-only UI and pane attribution; update capabilities, install docs and spec. | Preserve provider files and a compatible fallback release; exercise `agentic-remote rollback` with mixed/legacy state before removal. A release switch cannot recreate a terminated process. Stop removal if any supported recovery depends on tmux or state cannot be read in both directions. |

- **Workspace trust (phase 1):** Test a previously untrusted folder separately from tool approvals. Denial must prevent repo hooks and other execution from untrusted configuration; explicit trust must enable the expected hooks and extensions at the intended scope. Allow-all must not imply folder trust. If SDK cannot express the trust decision, keep tmux available and do not default that workflow to SDK.
- **Handoff (phase 3):** On the owning computer, exclude foreground/background work, pending approvals/forms and in-flight deliveries; verify the exact pane has an empty readable composer before fencing and stopping it. If SSH input can still race with stopping, defer conversion. Persist a handoff marker **before** stopping the pane; all sends, discovery, restart and reboot recovery must honor it. Prove terminal ownership ended, attach SDK without sending, then atomically commit the SDK backend and clear the marker before draining the queue. A crash before commit must not relaunch the saved tmux backend while SDK may still own the ID. Reconcile ownership before clearing the marker or restoring tmux, and keep it blocked if uncertain. Do not roll back into a release that ignores an unresolved marker.
- **Final inventory (phase 4):** Fence new managed tmux admissions before checking the inventory: explicit create, move to tmux and adoption, including from old clients. Hold the fence through removal. Require fresh evidence from **every** owning computer of no live or reopenable tmux record lacking an owner-approved disposition (converted or intentionally read-only). An offline node is unknown, not empty; wait for it or for explicit decommission with verified disposition of its records. Test offline/reconnect, stale inventory and admission races.
- **Promotion canary (phase 4):** [The installed monitor runs a real-tmux send canary on each target][promotion-canary]. Ship a compatible SDK send/readiness canary and update the installed monitor on local and downstream profiles **before** removing tmux; verify both promotion and rollback on mixed-version profiles and a tmux-free target. Do not disable the canary to pass.

Future implementation should be split by gate into separately reviewable changes. Validate each on the development runtime first; require active release, health, paired computers online, preserved sessions and an exercised workflow. [Rollout policy][rollout] still controls production authorization and rollback.

## Should Codex be a third provider?

**Not as part of tmux retirement.** For a separate, owner-approved spike, use a pinned local app-server over stdio on the owning computer: its bidirectional approvals, steering, diffs/review and lifecycle are a better match for the [existing provider interface][providers] than [TS `codex exec` wrappers][codex-ts] intended for automation. No external provider port, experimental RPC dependency or cross-provider history import. Start with fake-protocol fixtures; only attempt authenticated use after confirming permitted use for this deployment. [OpenAI's auth guidance][codex-auth] disallows app-server authentication for commercial or hosted services and points to Sign in with ChatGPT; do not assume self-hosting qualifies.

Advance only if permitted auth and sandbox/approval semantics are clear and a local prototype demonstrates start/resume, per-turn steer, app-owned FIFO, approval/input round trips, patch/event mapping and interrupted recovery on both hub and node. Require explicit provider routing and collision tests before exposing a third provider: the aggregator currently tries Copilot then Claude for a bare ID, and IDs must not select another provider's session. Otherwise defer Codex rather than shipping a one-shot backend labelled as an interactive peer.

[umbrella]: https://github.com/lhcavalcanti/agentic-remote/issues/785
[v2-prd]: https://github.com/lhcavalcanti/agentic-remote/issues/730#issuecomment-7287111669
[origin]: https://github.com/lhcavalcanti/agentic-remote/commit/73f1f52c90ff98f267946fab7a8fabbc1a2fa763
[creation]: https://github.com/lhcavalcanti/agentic-remote/commit/45ef9b0c48d213bcd0383fdf35b0cfbc1c286b09
[compat]: ../provider-compatibility.md
[catalog]: ../architecture.md#terminal-command-catalogs
[reboot]: ../architecture.md#failure-behavior
[reboot-spec]: ../app-spec.md#34-host-reboot-and-power-loss-recovery
[backend-spec]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/docs/app-spec.md#L313-L373
[task-spec]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/docs/app-spec.md#L437-L515
[dialogs]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/docs/app-spec.md#L1498-L1531
[delivery]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/docs/app-spec.md#L1888-L1943
[invoke]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/agent-service.ts#L7687-L7764
[projection]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/agent-service.ts#L10224-L10299
[update]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/agent-service.ts#L10404-L10435
[footer]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/src/App.tsx#L15396-L15447
[ssh]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/src/session-setup/NewSessionDialog.tsx#L515-L526
[pane]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/terminal-session.ts#L880-L1124
[pane-monitor]: host-monitor.md
[send-policy]: ../../shared/send-policy.ts
[sdk-drain]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/agent-service.ts#L11607-L11674
[claude-commands]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/claude-agent-service.ts#L1229-L1231
[providers]: ../../server/provider-session-service.ts
[send-tests]: ../../server/send-matrix.integration.test.ts
[rollout]: ../../.github/copilot-instructions.md#production-rollout
[promotion-canary]: ../deployment-promotion.md#host-canary
[compaction]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/agent-service.ts#L2233-L2265
[ask]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/server/agent-service.ts#L2951-L3039
[groups]: https://github.com/lhcavalcanti/agentic-remote/blob/8c4b7092ca5470e4479704f18952f5a28739ccf2/src/App.tsx#L1983-L2110

[claude-blog]: https://tn1ck.com/blog/claude-code-made-me-love-meetings-again
[claude-hn]: https://news.ycombinator.com/item?id=47245374
[claude-queue-report]: https://github.com/anthropics/claude-code/issues/111403
[claude-compact-report]: https://github.com/anthropics/claude-code/issues/114268
[claude-changelog]: https://code.claude.com/docs/en/changelog
[claude-interactive]: https://code.claude.com/docs/en/interactive-mode
[claude-ts]: https://code.claude.com/docs/en/agent-sdk/typescript
[claude-permissions]: https://code.claude.com/docs/en/agent-sdk/permissions
[claude-goal]: https://code.claude.com/docs/en/goal
[claude-commands-upstream]: https://code.claude.com/docs/en/agent-sdk/skills#commands-in-agent-sdk-sessions
[claude-agents]: https://code.claude.com/docs/en/agent-sdk/subagents
[claude-hooks]: https://code.claude.com/docs/en/agent-sdk/hooks
[claude-mcp]: https://code.claude.com/docs/en/agent-sdk/mcp
[claude-plugins]: https://code.claude.com/docs/en/agent-sdk/plugins
[claude-memory]: https://code.claude.com/docs/en/memory
[claude-settings]: https://code.claude.com/docs/en/agent-sdk/claude-code-features
[claude-checkpoints]: https://code.claude.com/docs/en/checkpointing
[claude-rewind]: https://code.claude.com/docs/en/agent-sdk/file-checkpointing
[claude-review]: https://code.claude.com/docs/en/code-review-local
[claude-sessions]: https://code.claude.com/docs/en/agent-sdk/sessions
[claude-availability]: https://code.claude.com/docs/en/feature-availability
[claude-input]: https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode

[codex-hn]: https://news.ycombinator.com/item?id=46955872
[codex-rewind-report]: https://github.com/openai/codex/issues/11626
[codex-task-report]: https://github.com/openai/codex/issues/16935
[codex-queue-report]: https://github.com/openai/codex/issues/48928
[codex-group-report]: https://github.com/openai/codex/issues/66022
[codex-releases]: https://github.com/openai/codex/releases
[codex-cli]: https://learn.chatgpt.com/docs/cli/slash-commands
[codex-goal]: https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex
[codex-ts]: https://github.com/openai/codex/tree/4a7cc49a2350e06aed1fcda8125a043bc18ed36b/sdk/typescript
[codex-options]: https://github.com/openai/codex/blob/4a7cc49a2350e06aed1fcda8125a043bc18ed36b/sdk/typescript/src/threadOptions.ts
[codex-protocol]: https://learn.chatgpt.com/docs/app-server
[codex-auth]: https://learn.chatgpt.com/docs/app-server#auth-endpoints
[codex-hooks]: https://learn.chatgpt.com/docs/hooks
[codex-extensions]: https://learn.chatgpt.com/docs/skills-and-plugins
[codex-memory]: https://learn.chatgpt.com/docs/customization/memories
[codex-search]: https://learn.chatgpt.com/docs/web-search
[codex-group]: https://github.com/openai/codex/blob/4a7cc49a2350e06aed1fcda8125a043bc18ed36b/codex-rs/tui/src/thread_transcript.rs#L132-L205

[copilot-fleet-user]: https://www.reddit.com/r/GithubCopilot/comments/1qzi2rq/opus_46_fast_and_fleet_has_changed_my_workflow/
[copilot-cwd-user]: https://github.com/github/copilot-cli/issues/3035
[copilot-queue-report]: https://github.com/github/copilot-cli/issues/1857#issuecomment-6568768713
[copilot-group-report]: https://github.com/github/copilot-cli/issues/5409
[copilot-release]: https://github.com/github/copilot-cli/releases/tag/v1.0.121
[copilot-cli]: https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference
[copilot-plan]: https://github.blog/changelog/2026-01-21-github-copilot-cli-plan-before-you-build-steer-as-you-go/
[copilot-auto]: https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/use-autopilot-mode
[copilot-steer]: https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/steer-agents
[copilot-rewind]: https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/roll-back-changes
[copilot-research]: https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/research-with-copilot-cli
[copilot-types]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/nodejs/src/types.ts
[copilot-guide]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/docs/troubleshooting/compatibility.md
[copilot-command-rpc]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/nodejs/src/generated/rpc.ts#L74697-L74755
[copilot-diff-rpc]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/nodejs/src/generated/rpc.ts#L74028-L74035
[copilot-rewind-rpc]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/nodejs/src/generated/rpc.ts#L75345-L75365
[copilot-fork-rpc]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/nodejs/src/generated/rpc.ts#L68340-L68348
[copilot-grouping]: https://github.com/github/copilot-cli/blob/v1.0.121/changelog.md#L121-L123
[copilot-fleet]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/docs/features/fleet-mode.md
[copilot-hooks]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/docs/features/hooks.md
[copilot-plugins]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/docs/features/plugin-directories.md
[copilot-sdk-release]: https://github.com/microsoft/copilot-sdk/releases/tag/v2.0.8
[copilot-v2]: https://github.com/microsoft/copilot-sdk/blob/v2.0.8/docs/v2-breaking-changes.md
[copilot-client]: ../../server/copilot-sdk-client.ts
[npm-v1]: https://registry.npmjs.org/@github%2fcopilot-sdk/latest
[sdk-lock]: ../../pnpm-lock.yaml
