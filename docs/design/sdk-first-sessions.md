# SDK session parity: keep tmux and survive restarts

**Design proposal · 2026-12-06.** Keep tmux and SSH attachment supported. Make Copilot SDK sessions match the remote supervision features that people use in the CLI, including keeping a managed session alive when Agentic Remote restarts or updates. Use the existing opt-in SDK option alongside tmux for at least 14 days before revisiting defaults or rollout. No default change, conversion, or retirement is scheduled. Claude stays SDK-only; Codex is parked. [Owner direction and approval][umbrella] govern any later product work.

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

The [baseline lockfile][sdk-lock] pins `@github/copilot-sdk` 1.0.34 ([deprecated][npm-v1]) and Claude Agent SDK 0.3.341. [Microsoft Copilot SDK 2.0.8][copilot-sdk-release] is the observed v2 baseline, not a pin for this proposal. Its default in-process Rust runtime has no crash isolation; the v2 package and **protocol 4** are separate versions. [#730's existing PRD][v2-prd] owns explicit spawned stdio, reshaped options/lifecycle RPCs, named-provider routing on resume, removed APIs, and preserving v1 behavior without rewriting state. Keep `COPILOT_SDK_BIN` separate from tmux `COPILOT_BIN`; after #730 verify each parity-critical operation against the actual negotiated runtime, especially experimental command/task/rewind APIs. [Migration guide][copilot-v2] · [Current client][copilot-client]

## What tmux does for Agentic Remote today

[The original terminal-routing change][origin] sent web prompts, queues, slash aliases, cancel and statusline controls to the **same interactive Copilot CLI** an operator can reach over SSH. [Creation in tmux][creation] made that workflow available for web-started sessions. The split also gives a live process outside the web service: a service restart can leave the pane and live interaction intact; after a host reboot even tmux must resume from disk. On supported hosts a separate systemd scope also isolates a tool's out-of-memory failure. [Architecture][reboot] and [the product spec][backend-spec] describe both lifecycles.

| Surface | Copilot via tmux | SDK today and what feature parity requires |
| --- | --- | --- |
| Commands | Folder catalog from a temporary SDK session (60 s fresh, up to 10 min stale); commands run in the TUI and the app captures feedback. | Copilot already has per-session `commands.list`/`commands.invoke`; text, agent prompts and selectable results are projected, not arbitrary terminal widgets. Claude has app commands only. Keep command/skill discovery, routing and busy/queue rules; replace useful TUI-only actions explicitly. [Catalog cache][catalog] · [SDK invocation][invoke] · [Claude commands][claude-commands] |
| Footer, context and tasks | Native TUI footer and update hints; the web footer mirrors the CLI update notice. Event-log projection, **not** screen text, supplies normal transcript/status, runtime context and task snapshots. | Keep the shared web footer and context indicator using structured data. SDK Copilot task RPCs are capability-gated; test detached-shell visibility as well as agent cancellation. Claude's app adapter does not expose tasks. Do not carry `/update` over for the bundled runtime. [Web footer][footer] · [Log projection][projection] · [CLI update][update] · [Provider compatibility][compat] |
| Terminal view and takeover | Full CLI view/input via SSH to the pane. Web pane captures are internal input to command feedback and parsed cards, not an embedded general-purpose terminal. **Session in use** takeover requires explicit approval of the live dialog. Folder trust also requires a live reply unless an explicit auto-approve policy grants session-only trust for the session's own folder. Persistent trust always requires an explicit user choice. | No attachable session in either SDK. Keep tmux as the supported choice for raw CLI access, not an SDK simulation. Shared question/permission cards stay; an existing owner must cause a clear refusal rather than an implicit takeover. [SSH affordance][ssh] · [Pane controller][pane] · [Approval rules][dialogs] |
| Readiness and send | Check pane/process identity, settled composer, no blocking dialog or draft; paste and confirm before Enter or native steering keys. Only direct idle/error Copilot tmux sends may replace a stale terminal draft. | Use RPC/query admission and acknowledgements, not keyboard heuristics. Keep Steer and Queue distinct; Copilot uses native immediate follow-up, Claude queues or aborts then starts a new turn. An unresolved send is not safe to retry. [Send policy][send-policy] · [Delivery rules][delivery] · [Provider compatibility][compat] |
| Queue delivery | App-owned editable FIFO plus terminal startup/dispatch holds and, where applicable, native terminal queueing; preserve order when a terminal refuses or changes owner. | App-owned FIFO remains authoritative; honor pending questions/approvals, interrupted and uncertain work, and tracked background agents. Detached shells should not block an otherwise eligible send. Drain only after a proven admission/owner, never on a browser reconnect or an old event. [SDK drain][sdk-drain] · [Delivery and task rules][delivery] · [Task spec][task-spec] |
| Recovery and discovery | Find the owning process and reattach after service restart. Recover managed same-ID sessions after reboot when eligible; do not recreate panes merely discovered. Live terminal prompts may still be answerable. | Copilot reconciles durable events by same ID and can recover an exact durable permission request when supported. Neither SDK adapter reattaches a lost model stream; Claude resumes lazily and in-memory question callbacks are stale. Keep history and queue visible; never relaunch or replay uncertain work silently. [Recovery spec][backend-spec] · [Reboot spec][reboot-spec] · [Provider compatibility][compat] |

These are not different providers. [Provider routing][providers] picks Copilot or Claude on the **owning computer**. A Copilot backend switch changes its execution owner, not its provider, computer or conversation. [Only idle SDK → tmux is supported as a live move][backend-spec]. A restart can fall back to SDK for a managed tmux session if its terminal cannot restart and its owner is confirmed stopped. Preserve the live move, external Copilot CLI discovery, and [host-monitor pane attribution][pane-monitor]. Keep backend badges accurate; saved history and review pins do not depend on a terminal.

## Recommendation: parity with both backends supported

Keep app-owned send/recovery receipts, FIFO, approval cards, session identity and timeline. Take run state, command results, resource capabilities and task parentage from provider events or RPCs. Distinguish unsupported, temporarily unavailable and empty. Never derive SDK command admission or approval from screen text. Retain the native tmux workflow for SSH attachment and CLI-only dialogs rather than rebuilding the TUI in the browser.

Prioritize delivery and approval correctness, discoverable plan/command/skill workflows, background task state, per-call detail and restart continuity. Use measured demand to decide whether SDK needs a read-only diff view. Defer destructive rewind, generic forks, marketplace widgets and provider memory editing.

### Planned restarts must reconnect to live work

| Event | Required Copilot SDK behavior |
| --- | --- |
| Agentic Remote service restart or release update on a surviving host | Keep the provider owner running outside the restarting service. Reconnect to the same session ID, active turn and background tasks; restore actionable questions/approvals and resume the existing queue in order. Catch up completed work without duplicate transcript rows, tool replies or sends. A history-only resume or a new turn is not parity. |
| Hub restarts while the paired node stays up | The node keeps its session; hub and browser refill their views from the owning node. Reopening a view or reconnecting must not start a second owner or dispatch work again. |
| Provider owner dies or the owning host reboots | Recover the same provider identity and history where available. Surface interrupted work and stale requests accurately. Retain queued items and unresolved receipts; never automatically replay uncertain work. This is recovery, not live continuity. |

[Copilot restart recovery today][backend-spec] reconciles history after it loses the owner. [#730][v2-prd] keeps the SDK in a separate stdio process for crash isolation, but that does not make it survive a manager restart. A candidate design is an independently supervised SDK worker on the owning computer that owns the provider connection, pending callbacks and event sequence. The restarted service would rebind to it, reconcile receipts and catch up events before admitting new sends. Qualify new releases and rollback against the live worker protocol; don't start a second owner if versions cannot reconnect. A provider binary update must not stop a worker with live work; defer replacement until safe rather than declaring the session recovered from history alone.

### Evaluation and acceptance

| Stage | Acceptance and planned tests | Risk and fallback |
| --- | --- | --- |
| **Observe for at least 14 days** | Use today's opt-in SDK option voluntarily alongside tmux; change no defaults or deployment. Compare the same workflows on a hub and paired node. Where evidence is available, count confirmed sends (direct and queued), command and task use, blocked/uncertain delivery, and restart gaps by backend. Record raw attach needs from users, not SSH monitoring. Keep prompts, paths and session IDs out of aggregate evidence. | Report sample sizes and missing coverage. Return to tmux for new work as needed. Absence of usage data is not proof of parity or lack of demand. |
| **Qualify parity after separate approval** | Build on [#730][v2-prd]. For both hub-local and paired-node sessions, cover model/effort/context, plan handoff, approvable operations, first-use folder trust, structured forms, skills/plugins/MCP/hooks, supported commands, images, Steer vs FIFO, tasks and per-call detail. Keep [real-tmux send tests][send-tests] and the [per-host tmux canary][promotion-canary]. Require zero lost/duplicate sends, approval bypass or stranded queues. | Tool allow-all must not imply folder trust. Deny must prevent execution from untrusted config; explicit trust must enable expected hooks at the intended scope. If parity is unsupported, label it and keep the SDK feature opt-in or unavailable; leave tmux unchanged. |
| **Prove restart continuity before an SDK change rolls out** | Exercise an active turn, a pending form and approval, queued work, and background-only work across service restart, release update and rollback on the development hub and paired node. Require same-ID resume with no lost live request, duplicate owner, duplicated receipt or re-sent prompt. Exercise provider/host loss separately and assert the recovery behavior above. | If restart, upgrade or rollback loses the live session, the release fails this gate. Keep the existing backend choice and release; never force conversion. Future deployment must follow [the existing rollout policy][rollout]. |

At day 14, review the evidence and gaps. No automatic roll-forward, default flip, forced migration, or tmux removal. Any future policy change is a separate owner decision.

## Codex: parked

Codex stays in the research matrix only. If revisited, [app-server][codex-protocol] better fits interactive approvals, steering and reconnect than the [TS `codex exec` wrapper][codex-ts]. Confirm permitted authentication first: [OpenAI's auth guidance][codex-auth] disallows app-server authentication for commercial or hosted services. No spike or provider change is in scope.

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
[dialogs]: ../app-spec.md#5-questions-and-permissions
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
[sdk-lock]: https://github.com/lhcavalcanti/agentic-remote/blob/46f87009e021d1c7c515c5c615715e7806da69d1/pnpm-lock.yaml
