# Agentic Remote - Graphify code map

Snapshot: `c7480a1c02973c44e57bedfad5978f27ccfb5852f316336fa8cad59644d67a3d`

Source checkout: `8ae80d1328e79b27902a7f985e63c2f9fbcc0e58`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1007 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1007 files · ~1,643,358 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 14987 nodes · 43199 edges · 356 communities (299 shown, 39 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3087 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- Workspace
- AgentService
- String
- AppWorkspace
- api.ts
- SessionDetail
- Desk
- App.tsx
- KnowledgeBrowser
- PhoneModel
- AgenticKit
- manager-agent.ts
- app.ts
- SessionNavigation.tsx
- ManagerAssistant.tsx
- contracts.ts
- Hub
- HubSchedule
- dreamer-service.ts
- terminal-session.ts
- session-store.ts
- agent-service.ts
- manager-tools.ts
- SessionService
- shared/settings-profile.ts
- AdminComputer
- remote-node-client.ts
- claude-agent-service.ts
- shared/audio-owners.ts
- DocumentPane
- react
- oracle-voice-soak.ts
- pwa.ts
- sections.tsx
- transcription-service.ts
- V2Accent
- Preferences
- ManagedSession
- SpeechModelId
- hub-routes.ts
- .takeInTranscript
- ManagerStore
- session-resources.ts
- oracle-voice-benchmark.ts
- TmuxTerminalSessionController
- oracle-voice-child.ts
- ProfileSession
- workspace-fixtures.ts
- oracle-voice.ts
- tmux-test-helpers.ts
- agentic-remote-promotion-monitor
- parakeet-worker.ts
- server/session-patches.ts
- oracle-voice-integration.test.ts
- tmux-socket-routing.test.ts
- ui-locks.pw.ts
- ComputerSummary
- dictation/capture.ts
- oracle-voice-routes.test.ts
- CopilotSessionLike
- Attachment
- client.ts
- oracle-task-store.ts
- UserInputReplyInput
- agent-service.test.ts
- transcription-engine-config.ts
- parakeet-child.ts
- oracle-voice-coordinator.ts
- workspace-browser.ts
- active-sessions.ts
- VoiceClientControl
- use-live-dictation.ts
- dictation-routes.test.ts
- OracleVoiceCoordinator
- setupWorkspaceFixture
- agentic-remote
- SchedulerStore
- multi-node.test.ts
- ManagerEvent
- manager-structured-memory-validation.ts
- user-input-form.ts
- VoiceDraft
- oracle-voice-worker.ts
- sampler.ts
- Transcript
- speech-model-downloads.ts
- session-categories.ts
- .sendInternal
- schedules.ts
- terminal-startup-queue.test.ts
- FakeVoiceEngine
- remote-voice-client.ts
- manager-routes.ts
- oracle-voice-session.ts
- session-prefetch.ts
- agentic-remote-gate
- computer-manager.ts
- server/skill-settings.ts
- session-category-routes.test.ts
- transcription-models.ts
- host-telemetry.ts
- PushNotificationService
- Decision
- terminal-form-deadline.test.ts
- bundle
- dreamer-progress.ts
- SchedulerDispatcher
- ComposerActions.tsx
- PhoneUITests
- ASRAsset
- notification-store.ts
- background-task-adapter.ts
- OracleDreamer.tsx
- shell.ts
- VoicePlayback
- dependencies
- terminal-session.test.ts
- client.test.ts
- LocalDocumentRenderer
- LocalDocumentRenderer
- KnowledgeStore
- manager-structured-memory.ts
- schedule-recurrence.ts
- Graphite
- devDependencies
- capture-workspace.ts
- oracle-voice-config.ts
- manager-proactive-inbox.ts
- session-knowledge-store.ts
- ScheduleForm.tsx
- lib.rs
- agentic-remote-promotion-setup
- push-notification-service.ts
- response-compression.test.ts
- WebWorkspace
- DeviceSpeech
- ComposerEditor
- config.rs
- manager-context.ts
- ScheduleWorktreeService
- transcription-model-routes.test.ts
- FixtureAudio
- recovery-resend-durability.test.ts
- cli-canary.ts
- dreamer-store.ts
- schedule-proposals.ts
- SettingsProfileClient
- Composer
- oracle-voice-child.test.ts
- oracle-voice-segments.ts
- activity-runs.ts
- oracle-voice-security.test.ts
- send-matrix.integration.test.ts
- .urlSession
- session-reply-durability.test.ts
- normalizeKnowledgeRelativePath
- VoiceCapabilities
- TableGrid
- manager-structured-memory-search.ts
- ASRInventory
- ChatMessage
- notification-classifier.ts
- scheduler.test.ts
- LiveDecodeResult
- session-patch-browser.ts
- live-dictation-session.ts
- DreamerStore
- scripts
- DialogFrame.tsx
- ASRDecoder
- ScheduleRun
- ASRTransfer
- full-gate.test.ts
- service.ts
- LiveDictationSession
- .toolHost
- compilerOptions
- LoginIssue
- .observe
- ManagerStructuredMemoryStore
- notification-center.ts
- use-markdown-document.ts
- NSObject
- FakeVoiceController
- vite.config.ts
- remote.ts
- oracle-voice-tickets.ts
- session-store-providers.test.ts
- ActivityRow.tsx
- DictationConnection
- BackgroundTasksDialog.tsx
- DraftArchive
- compilerOptions
- transcript-window.ts
- session-category-store.test.ts
- LastOpenedSessionStore
- live-dictation-session.test.ts
- NotificationCenterService
- session-clear-transcript.test.ts
- SessionKnowledgeStore
- renderer.ts
- ASRSpeech
- HubError
- startFixtureServer
- compilerOptions
- ManagerProactiveInbox
- OnlineRecognizer
- knowledge-tree.ts
- MessageTime.tsx
- compilerOptions
- Input
- oracle-status.test.ts
- compilerOptions
- DreamerRecoveryError
- ManagerMemory
- session-category-routes.ts
- scripts
- DictationRelay
- promotion-monitor.test.ts
- BoundedQueue
- schedule-notification-service.test.ts
- session-reorder.pw.ts
- dreamer-schedule.ts
- session-knowledge-routes.ts
- registerSessionKnowledgeRoutes
- closed-sessions.ts
- ReaderWorkspace
- transport.test.ts
- HostTelemetrySampler
- ASRSession
- fake-vad.ts
- package.json
- alerts.test.ts
- theme-contrast.test.ts
- desktop.json
- background-task-stop.test.ts
- live-dictation-host.ts
- notifications.ts
- session-scope.test.ts
- ActivityDetails.tsx
- ConversationAttachment.tsx
- BackgroundTasksDialog.test.tsx
- pipeline.test.tsx
- session-categories.pw.ts
- .oxlintrc.json
- settings-local.json
- push-routes.ts
- pipeline.ts
- Pcm16Resampler
- session-prefetch.test.ts
- OracleConversation
- NoAudio
- recently-closed.pw.ts
- manager-proactive-inbox.test.ts
- SessionCategoryStore
- SessionCategoriesSnapshot
- html-preview.ts
- MacReplySpeaker
- TabSpeech
- fixture.py
- recordValue
- .initialize
- ScheduleNotificationService
- use-markdown-document.test.tsx
- sent-message.ts
- Reply
- live-dictation.pw.ts
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- notification-center.integration.test.ts
- ActivityRow.test.tsx
- SpeechModelManagement.test.tsx
- connected_fixture.py
- Browser
- logs-cli.test.ts
- promotion-setup-execution.test.ts
- session-category-store.ts
- session-knowledge-store.test.ts
- bridge.rs
- Phase
- Handler
- build-ui-tokens.ts
- release-publication.test.ts
- vad-assets.ts
- session-list-collisions.test.ts
- composer_extras_fixture.py
- phone_fixture.py
- Gateway
- composer-layout.test.ts
- dreamer-store.test.ts
- HostTelemetryClock
- LiveDictationHost
- settings.ts
- Events
- hub_admin_fixture.py
- lifecycle_fixture.py
- Parity
- Reading
- ManagerProactiveInboxValidationError
- SessionCategoryLifecycle
- use-foreground-handoff.ts
- worker-handler.ts
- asr-bundle.sh
- Directory.Item
- Protected
- background-task-adapter.test.ts
- promotion-setup.test.ts
- HubEventSource
- appearance.ts
- MemoryStorage
- document-bundle.sh
- MockMediaRecorder
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- version-policy.test.ts
- MermaidDiagram.test.tsx
- tsconfig.json
- document-check.sh
- verify.sh
- local_speech_fixture.py
- resize_fixture.py
- @dnd-kit/core
- @github/copilot-sdk
- hast-util-to-jsx-runtime
- html-url-attributes
- react
- react-dom
- react-markdown
- @ricky0123/vad-web
- string-width
- unist-util-visit
- web-push
- sw.js
- recovery-question-styles.test.ts
- agentic-remote-shell

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 449 edges
2. `Workspace` - 369 edges
3. `AgentService` - 355 edges
4. `SessionDetail` - 349 edges
5. `SessionStore` - 233 edges
6. `ManagedSession` - 197 edges
7. `buildApp()` - 180 edges
8. `ClaudeAgentService` - 141 edges
9. `ComputerManager` - 137 edges
10. `Desk` - 129 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `FakeVoiceState` --references--> `ManagerMessage`  [EXTRACTED]
  e2e/fixtures/fake-voice.ts → shared/manager.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (356 total, 39 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (241): Binding, dismiss, LocalSpeechReply, Target, RuntimeChoice, Filter, all, needs (+233 more)

### Community 1 - "Workspace"
Cohesion: 0.02
Nodes (144): Target, .canAdminister, .browserOnly, EventFeed, HubSignal, catalog, opened, oracle (+136 more)

### Community 2 - "AgentService"
Cohesion: 0.03
Nodes (17): agentMode(), AgentService, isRuntimeReasoningEffort(), normalizedTitle(), removeCopilotSessionFiles(), RuntimeConfigurationError, sessionInUseConflictMessage(), terminalAnswerRefused() (+9 more)

### Community 3 - "String"
Cohesion: 0.02
Nodes (204): Pass, OracleFile, ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session (+196 more)

### Community 4 - "AppWorkspace"
Cohesion: 0.02
Nodes (242): terminalSendOptions(), sessionFileValidationError(), AppWorkspace(), adoptConversationReplacement(), announceCategory(), appendComposerForKey(), appKeyDown(), applyComputerAddReply() (+234 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (202): ManagedSessionMcpServersSnapshot, ManagedSessionSkillsSnapshot, SessionMcpServerSummary, SessionSkillSummary, activateSession(), activityArgumentFormats, activityDetailStatuses, activityKinds (+194 more)

### Community 6 - "SessionDetail"
Cohesion: 0.03
Nodes (33): ClaudeAgentService, isMissingClaudeSessionError(), fixture(), claudeOwner(), claudeFixture(), fixture(), fixture(), observe() (+25 more)

### Community 7 - "Desk"
Cohesion: 0.02
Nodes (126): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+118 more)

### Community 8 - "App.tsx"
Cohesion: 0.02
Nodes (167): MessageRole, isManagerEvent(), TRANSCRIPT_WINDOW, ActivityFocusHandoff, SessionListing, ActivityRowStates, persistComposerDrafts(), attachmentId() (+159 more)

### Community 9 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (120): Int, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+112 more)

### Community 10 - "PhoneModel"
Cohesion: 0.02
Nodes (149): .pages, Conversation, .body, FollowLatest, .latest, Content, ScrollViewProxy, Target (+141 more)

### Community 11 - "AgenticKit"
Cohesion: 0.02
Nodes (110): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, selectedSpeechSource(), LocalDocument (+102 more)

### Community 12 - "manager-agent.ts"
Cohesion: 0.03
Nodes (53): FakeManager, DreamerProgressView, automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound() (+45 more)

### Community 13 - "app.ts"
Cohesion: 0.02
Nodes (90): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance (+82 more)

### Community 14 - "SessionNavigation.tsx"
Cohesion: 0.03
Nodes (115): CategoryState, CollapsedCategoryShows, SessionCategory, defaultForkTitle(), DEFAULT_SESSION_PROVIDER, handleDragEnd(), SessionStatusline(), KnowledgeRootSelector() (+107 more)

### Community 15 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (106): automaticTurns(), event(), DICTATION_OWNER_CHANGED_MESSAGE, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents() (+98 more)

### Community 16 - "contracts.ts"
Cohesion: 0.02
Nodes (97): CreationRuntime, TerminalPermissionReplyState, directories, disk, DreamerProgressEntry, HOST_ALERT_POLL_INTERVAL_MS, JournalRecorderOptions, recordScheduleProposals() (+89 more)

### Community 17 - "Hub"
Cohesion: 0.03
Nodes (93): Key, .path, Hub, .authenticatedTunnel, .fresh, .signedIn, NoContent, Policy (+85 more)

### Community 18 - "HubSchedule"
Cohesion: 0.03
Nodes (92): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+84 more)

### Community 19 - "dreamer-service.ts"
Cohesion: 0.04
Nodes (72): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+64 more)

### Community 20 - "terminal-session.ts"
Cohesion: 0.03
Nodes (115): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning() (+107 more)

### Community 21 - "session-store.ts"
Cohesion: 0.02
Nodes (93): complete(), event(), sessionWithLog(), start(), directories, fakeClient(), fixture(), FixtureEvent (+85 more)

### Community 22 - "agent-service.ts"
Cohesion: 0.03
Nodes (105): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+97 more)

### Community 23 - "manager-tools.ts"
Cohesion: 0.03
Nodes (63): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+55 more)

### Community 24 - "SessionService"
Cohesion: 0.03
Nodes (19): AgentServiceEvents, ClaudeAgentServiceEvents, nodeVoiceCapabilities(), registerNodeRoutes(), tokenMatches(), owns(), ProviderSessionService, ProviderSessionServiceEvents (+11 more)

### Community 25 - "shared/settings-profile.ts"
Cohesion: 0.04
Nodes (86): initializeAudioOwners(), LegacyAudioOwners, conversation, directories, hub, profile(), transcription, execute (+78 more)

### Community 26 - "AdminComputer"
Cohesion: 0.04
Nodes (76): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+68 more)

### Community 27 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (40): RemoteResync, RemoteSessionRead, DirectoryScope, keepEventSocketAlive(), pairedNode(), AUDIO_FILENAME_HEADER, AUDIO_TYPE_HEADER, DEFINITE_DISPATCH_REFUSALS (+32 more)

### Community 28 - "claude-agent-service.ts"
Cohesion: 0.03
Nodes (76): AuthStatusRunner, ClaudeQuestion, ClaudeSdk, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+68 more)

### Community 29 - "shared/audio-owners.ts"
Cohesion: 0.04
Nodes (72): DictationComputers, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase, statusCodeOf() (+64 more)

### Community 30 - "DocumentPane"
Cohesion: 0.04
Nodes (76): Block, Heading, Kind, addition, context, deletion, header, hunk (+68 more)

### Community 31 - "react"
Cohesion: 0.05
Nodes (64): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+56 more)

### Community 32 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (41): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+33 more)

### Community 33 - "pwa.ts"
Cohesion: 0.05
Nodes (87): parseAppVersion(), PushDeviceSummary, RuntimeModelOption, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getProviderRuntimeOptions(), getPushDevices() (+79 more)

### Community 34 - "sections.tsx"
Cohesion: 0.04
Nodes (77): AppearanceSetting, NewSessionBackendSetting, SettingsProfileKey, SPEECH_MODELS, getManager(), listComputerSkills(), toggleComputerSkill(), updateManagerSettings() (+69 more)

### Community 35 - "transcription-service.ts"
Cohesion: 0.04
Nodes (58): batchText(), collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer (+50 more)

### Community 36 - "V2Accent"
Cohesion: 0.03
Nodes (74): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+66 more)

### Community 37 - "Preferences"
Cohesion: 0.03
Nodes (79): HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort, SharedEdit (+71 more)

### Community 38 - "ManagedSession"
Cohesion: 0.07
Nodes (15): ClientPresence, PRESENCE_TTL_MS, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), ManagerEventSource, registerHubRoutes() (+7 more)

### Community 39 - "SpeechModelId"
Cohesion: 0.05
Nodes (47): ParakeetWorkerState, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, LocalTranscriptionModelsOptions, realpathOrSelf() (+39 more)

### Community 40 - "hub-routes.ts"
Cohesion: 0.03
Nodes (84): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), SessionParams, addComputerSchema, configureRuntimeSchema (+76 more)

### Community 41 - ".takeInTranscript"
Cohesion: 0.05
Nodes (48): contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), at(), directories, finish(), launch(), projected() (+40 more)

### Community 42 - "ManagerStore"
Cohesion: 0.05
Nodes (35): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+27 more)

### Community 43 - "session-resources.ts"
Cohesion: 0.06
Nodes (61): ActiveClaudeQuery, ClaudeResources, releases, session, snapshot, CopilotResourceMethod, readClaudeMcp(), readCopilotResource() (+53 more)

### Community 44 - "oracle-voice-benchmark.ts"
Cohesion: 0.04
Nodes (67): execFileAsync, RealVoiceState, Clip, dictate(), editsFor(), fixtureDirectory, listen(), main() (+59 more)

### Community 45 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (40): startAgentAfterClear(), operation, afterExit(), awaitingRelaunch(), copilotCommand(), endProbeSession(), FormReplyDeadlineError, formReplyExpired() (+32 more)

### Community 46 - "oracle-voice-child.ts"
Cohesion: 0.05
Nodes (43): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), defaultSpawnPiper(), errorMessage() (+35 more)

### Community 47 - "ProfileSession"
Cohesion: 0.04
Nodes (52): Additional, DevTunnel, .tunnel, Bool, Data, UInt16, URLRequest, TunnelGrant (+44 more)

### Community 48 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (62): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+54 more)

### Community 49 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (70): sendNodeVoiceOutput(), limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay(), browserCloseCode() (+62 more)

### Community 50 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (69): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+61 more)

### Community 51 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 52 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (29): InstantChild, main(), abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess (+21 more)

### Community 53 - "server/session-patches.ts"
Cohesion: 0.05
Nodes (43): Connection, nextVoiceControl(), Client, apps, directories, FakeManager, fixture(), trusted (+35 more)

### Community 54 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (35): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+27 more)

### Community 55 - "tmux-socket-routing.test.ts"
Cohesion: 0.04
Nodes (52): listSocketPanePids(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoot, SessionPaneRoots, Fixture (+44 more)

### Community 56 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (41): scale, { values }, dreamerWithTasks, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget (+33 more)

### Community 57 - "ComputerSummary"
Cohesion: 0.06
Nodes (23): connections, fixture(), managers, releases, remote, replaceWorker(), session(), ComputerRegistry (+15 more)

### Community 58 - "dictation/capture.ts"
Cohesion: 0.05
Nodes (26): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCapture, PcmCaptureError (+18 more)

### Community 59 - "oracle-voice-routes.test.ts"
Cohesion: 0.05
Nodes (30): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+22 more)

### Community 60 - "CopilotSessionLike"
Cohesion: 0.05
Nodes (37): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+29 more)

### Community 61 - "Attachment"
Cohesion: 0.06
Nodes (50): Attachment, Multipart, Bool, Data, Int, Self, URL, ImageUse (+42 more)

### Community 62 - "client.ts"
Cohesion: 0.08
Nodes (21): captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord(), isTicket(), OracleVoiceCapture (+13 more)

### Community 63 - "oracle-task-store.ts"
Cohesion: 0.06
Nodes (48): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+40 more)

### Community 64 - "UserInputReplyInput"
Cohesion: 0.07
Nodes (14): foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isUncertainDelivery(), persistedFormAnswer(), recoveredPermissionTitle(), TerminalFormContinuation (+6 more)

### Community 65 - "agent-service.test.ts"
Cohesion: 0.04
Nodes (41): CopilotClientLike, terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, FakeCopilotClient (+33 more)

### Community 66 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (56): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+48 more)

### Community 67 - "parakeet-child.ts"
Cohesion: 0.05
Nodes (47): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+39 more)

### Community 68 - "oracle-voice-coordinator.ts"
Cohesion: 0.04
Nodes (40): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), isBackendDisconnect(), OperationTimeoutError, OracleVoiceBackendConnection (+32 more)

### Community 69 - "workspace-browser.ts"
Cohesion: 0.07
Nodes (51): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+43 more)

### Community 70 - "active-sessions.ts"
Cohesion: 0.07
Nodes (50): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+42 more)

### Community 71 - "VoiceClientControl"
Cohesion: 0.07
Nodes (18): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl (+10 more)

### Community 72 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (39): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan(), changedRange() (+31 more)

### Community 73 - "dictation-routes.test.ts"
Cohesion: 0.05
Nodes (39): apps, connect(), Inbox, open(), other, outdatedNode(), pair(), rawText() (+31 more)

### Community 74 - "OracleVoiceCoordinator"
Cohesion: 0.09
Nodes (5): errorMessage(), OracleVoiceCoordinator, PendingFinalTurn, withTimeout(), VoiceTurnState

### Community 75 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (32): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+24 more)

### Community 76 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 77 - "SchedulerStore"
Cohesion: 0.09
Nodes (15): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), proposalTargets() (+7 more)

### Community 78 - "multi-node.test.ts"
Cohesion: 0.05
Nodes (12): ClaudeFakeSessionService, directories, FakeSessionService, openNodeVoiceSocket(), routingFixture(), session(), temporaryDirectory(), voiceControlQueues (+4 more)

### Community 79 - "ManagerEvent"
Cohesion: 0.07
Nodes (18): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, ProactiveManager, SessionLifecycle (+10 more)

### Community 80 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 81 - "user-input-form.ts"
Cohesion: 0.06
Nodes (51): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+43 more)

### Community 82 - "VoiceDraft"
Cohesion: 0.09
Nodes (33): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Float (+25 more)

### Community 83 - "oracle-voice-worker.ts"
Cohesion: 0.08
Nodes (24): benchmarkGroup(), ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), exactKeys(), isCancelledEvent() (+16 more)

### Community 84 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 85 - "Transcript"
Cohesion: 0.05
Nodes (47): ReadingRow, .duration, .failed, .message, .running, .summary, Double, Int (+39 more)

### Community 86 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 87 - "session-categories.ts"
Cohesion: 0.07
Nodes (41): applySessionCategoryChange(), clamp(), DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), newSessionCategoryId(), sameKeys(), SESSION_CATEGORY_LIMIT, SESSION_CATEGORY_NAME_MAX_LENGTH (+33 more)

### Community 88 - ".sendInternal"
Cohesion: 0.11
Nodes (45): terminalComposerUnreadable(), activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine(), clearAutomaticStartupPrompts() (+37 more)

### Community 89 - "schedules.ts"
Cohesion: 0.06
Nodes (46): ScheduleLauncherHost, scheduleSessionTitle(), directories, dispatchers, folderTrustPermission, managers, permission, providers (+38 more)

### Community 90 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (40): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+32 more)

### Community 91 - "FakeVoiceEngine"
Cohesion: 0.07
Nodes (22): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+14 more)

### Community 92 - "remote-voice-client.ts"
Cohesion: 0.09
Nodes (24): ActiveBackendSession, VoiceBackendDisconnectCause, VoiceBackendOutput, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers (+16 more)

### Community 93 - "manager-routes.ts"
Cohesion: 0.07
Nodes (29): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+21 more)

### Community 94 - "oracle-voice-session.ts"
Cohesion: 0.11
Nodes (16): acquisitionCancelled(), ActiveUtterance, asSessionError(), capabilityFromConfig(), createVoiceBackendSession(), disconnectCause(), EngineVoiceBackendSession, isAcquisitionCancelled() (+8 more)

### Community 95 - "session-prefetch.ts"
Cohesion: 0.08
Nodes (35): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE (+27 more)

### Community 96 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 97 - "computer-manager.ts"
Cohesion: 0.06
Nodes (25): SdkBackgroundTaskSync, ServerRole, backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+17 more)

### Community 98 - "server/skill-settings.ts"
Cohesion: 0.09
Nodes (29): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+21 more)

### Community 99 - "session-category-routes.test.ts"
Cohesion: 0.09
Nodes (25): directories, fakeManager(), host, hub(), members(), startHub(), stores(), directories (+17 more)

### Community 100 - "transcription-models.ts"
Cohesion: 0.07
Nodes (42): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+34 more)

### Community 101 - "host-telemetry.ts"
Cohesion: 0.08
Nodes (40): MinuteAccumulator, emit(), aggregate, DiskSpaceSchema, HOST_TELEMETRY_CAPABILITY_VERSION, HostHistorySchema, HostInfoSchema, HostMetric (+32 more)

### Community 102 - "PushNotificationService"
Cohesion: 0.11
Nodes (7): brief(), PushNotificationService, revoke(), pushFixture(), scoped(), writeDurableSnapshot(), registerPushRoutes()

### Community 103 - "Decision"
Cohesion: 0.06
Nodes (34): Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer, permission (+26 more)

### Community 104 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 105 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 106 - "dreamer-progress.ts"
Cohesion: 0.09
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 107 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 108 - "ComposerActions.tsx"
Cohesion: 0.08
Nodes (20): AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason, startingAttachmentReason (+12 more)

### Community 109 - "PhoneUITests"
Cohesion: 0.11
Nodes (9): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, XCTest (+1 more)

### Community 110 - "ASRAsset"
Cohesion: 0.11
Nodes (24): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+16 more)

### Community 111 - "notification-store.ts"
Cohesion: 0.09
Nodes (24): start(), NotificationCursors, booleanQuery, filters, params, cursorSchema, durableState(), emptyState() (+16 more)

### Community 112 - "background-task-adapter.ts"
Cohesion: 0.13
Nodes (41): addActivity(), attachmentModeValue(), BackgroundTaskEventOptions, booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+33 more)

### Community 113 - "OracleDreamer.tsx"
Cohesion: 0.10
Nodes (30): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+22 more)

### Community 114 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 115 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 116 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, @dnd-kit/sortable, @dnd-kit/utilities, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static (+33 more)

### Community 117 - "terminal-session.test.ts"
Cohesion: 0.07
Nodes (34): composerHoldsOtherText(), composerTookPaste(), occurrences(), paneEvidenceCount(), paneShowsText(), parseTerminalUpdateNotice(), pasteCouldCollapse(), pastedPlaceholderCount() (+26 more)

### Community 118 - "client.test.ts"
Cohesion: 0.07
Nodes (11): HUB_SIGN_IN_EXPIRED_MESSAGE, OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness() (+3 more)

### Community 119 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 120 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 121 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 122 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (32): benchmarkState(), now(), openFixture(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord() (+24 more)

### Community 123 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 124 - "Graphite"
Cohesion: 0.06
Nodes (32): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+24 more)

### Community 125 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 126 - "capture-workspace.ts"
Cohesion: 0.09
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 127 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 128 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (38): assertExactKeys(), canonicalHash(), DISPOSITIONS, eventId(), hasExactKeys(), isAlreadyExists(), isEventKind(), isId() (+30 more)

### Community 129 - "session-knowledge-store.ts"
Cohesion: 0.06
Nodes (29): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+21 more)

### Community 130 - "ScheduleForm.tsx"
Cohesion: 0.11
Nodes (29): CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), FeatureEvent, listeners, subscribeFeatureEvents(), FolderPicker(), browse(), editableSchedule() (+21 more)

### Community 131 - "lib.rs"
Cohesion: 0.13
Nodes (32): AppHandle, HubConfig, IntoIterator, Item, Mutex, bridge_ready(), build_tray(), config_dir() (+24 more)

### Community 132 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 133 - "push-notification-service.ts"
Cohesion: 0.13
Nodes (32): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+24 more)

### Community 134 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 135 - "WebWorkspace"
Cohesion: 0.09
Nodes (24): Destination, allow, confirm, deny, Bool, Error, Key, MainActor (+16 more)

### Community 136 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 137 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 138 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 139 - "manager-context.ts"
Cohesion: 0.12
Nodes (27): ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine(), followUpLine() (+19 more)

### Community 140 - "ScheduleWorktreeService"
Cohesion: 0.14
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 141 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (19): TranscriptionModelsSource, performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models() (+11 more)

### Community 142 - "FixtureAudio"
Cohesion: 0.08
Nodes (15): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+7 more)

### Community 143 - "recovery-resend-durability.test.ts"
Cohesion: 0.07
Nodes (24): deliver(), fixture(), holdProbe(), fixtures, gate(), prepare(), releases, restart() (+16 more)

### Community 144 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 145 - "dreamer-store.ts"
Cohesion: 0.10
Nodes (30): DreamerHistoryEntry, validateDreamerTimeZone(), assertInteger(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+22 more)

### Community 146 - "schedule-proposals.ts"
Cohesion: 0.12
Nodes (28): action, create, existing, metadata, scheduleProposalInputSchema, ScheduleProposalsChanged, scheduleProposalSchema, update (+20 more)

### Community 147 - "SettingsProfileClient"
Cohesion: 0.15
Nodes (6): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient, FakeHub

### Community 148 - "Composer"
Cohesion: 0.09
Nodes (26): Composer, .action, .delegate, .enabled, .field, .foreground, .oracle, .p (+18 more)

### Community 149 - "oracle-voice-child.test.ts"
Cohesion: 0.09
Nodes (12): createVoiceWorker(), childHarness(), config, FakeChildProcess, FakePiperProcess, fakeSherpa(), FakeSherpaStream, initialize() (+4 more)

### Community 150 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 151 - "activity-runs.ts"
Cohesion: 0.11
Nodes (26): activityKindFromMessage(), activityPresentation(), compactActivityText(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+18 more)

### Community 152 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (17): apps, config, configFixture(), createManager(), issueTicket(), localRuntime(), otherAllowed, requestJson() (+9 more)

### Community 153 - "send-matrix.integration.test.ts"
Cohesion: 0.06
Nodes (27): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+19 more)

### Community 154 - ".urlSession"
Cohesion: 0.10
Nodes (21): Connection, direct, signed, HubCall, SignedChannel, Int, MainActor, Sendable (+13 more)

### Community 155 - "session-reply-durability.test.ts"
Cohesion: 0.12
Nodes (20): answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), copilotFixture(), copilotRequest() (+12 more)

### Community 156 - "normalizeKnowledgeRelativePath"
Cohesion: 0.12
Nodes (25): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+17 more)

### Community 157 - "VoiceCapabilities"
Cohesion: 0.11
Nodes (14): VoiceCapabilities, getOracleVoiceCapabilities(), OracleVoiceClientOptions, OracleVoiceTranscriptEvent, OracleVoiceUiState, OracleConversation, OracleConversationState, availableCapability (+6 more)

### Community 158 - "TableGrid"
Cohesion: 0.12
Nodes (22): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Int, ProposedViewSize (+14 more)

### Community 159 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (24): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+16 more)

### Community 160 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 161 - "ChatMessage"
Cohesion: 0.12
Nodes (23): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+15 more)

### Community 162 - "notification-classifier.ts"
Cohesion: 0.16
Nodes (21): attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, NotificationCursor (+13 more)

### Community 163 - "scheduler.test.ts"
Cohesion: 0.11
Nodes (15): NoopScheduleLauncher, ScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput() (+7 more)

### Community 164 - "LiveDecodeResult"
Cohesion: 0.12
Nodes (12): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngineState (+4 more)

### Community 165 - "session-patch-browser.ts"
Cohesion: 0.14
Nodes (25): advance(), connections, content(), FrameMeasurement, instrument(), lastHeading(), message(), open() (+17 more)

### Community 166 - "live-dictation-session.ts"
Cohesion: 0.12
Nodes (12): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+4 more)

### Community 167 - "DreamerStore"
Cohesion: 0.19
Nodes (9): clone(), DreamerCapacityError, DreamerConflictError, DreamerStore, publicPlan(), sameCompletionEvidence(), sameIds(), toPersistedPlan() (+1 more)

### Community 168 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 169 - "DialogFrame.tsx"
Cohesion: 0.12
Nodes (20): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+12 more)

### Community 170 - "ASRDecoder"
Cohesion: 0.15
Nodes (14): ASRAgreement, .end, .padded, Bool, Double, Float, Word, .key (+6 more)

### Community 171 - "ScheduleRun"
Cohesion: 0.26
Nodes (7): provenance(), SessionScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation, ScheduleStopAcknowledgement, ScheduleTargetUnavailableError, ScheduleRun

### Community 172 - "ASRTransfer"
Cohesion: 0.10
Nodes (21): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, Data (+13 more)

### Community 173 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 174 - "service.ts"
Cohesion: 0.15
Nodes (11): HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryService, HostTelemetryTarget, HOST_TELEMETRY_INVALID_CODE, HostMinuteAggregate (+3 more)

### Community 175 - "LiveDictationSession"
Cohesion: 0.18
Nodes (3): LiveDictationError, LiveDictationSession, samplesFor()

### Community 176 - ".toolHost"
Cohesion: 0.12
Nodes (3): ManagerHub, PermissionReplyInput, RenameSessionInput

### Community 177 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 178 - "LoginIssue"
Cohesion: 0.11
Nodes (20): LoginClient, Bool, CheckedContinuation, Data, Error, Never, NSXPCConnection, Task (+12 more)

### Community 179 - ".observe"
Cohesion: 0.14
Nodes (10): cloneState(), isDisposition(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId() (+2 more)

### Community 180 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 181 - "notification-center.ts"
Cohesion: 0.17
Nodes (17): defaultNotificationKindPreference, NotificationKind, NotificationKindPreference, NotificationRecord, NotificationsChanged, NotificationSeverity, NotificationGroup, notificationGroups() (+9 more)

### Community 182 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (18): build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing(), Level (+10 more)

### Community 183 - "NSObject"
Cohesion: 0.12
Nodes (15): Signature, Any, URL, Listener, LoginService, Service, Bool, Data (+7 more)

### Community 184 - "FakeVoiceController"
Cohesion: 0.15
Nodes (4): beginSpeech(), endSpeech(), expectOk(), FakeVoiceController

### Community 185 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 186 - "remote.ts"
Cohesion: 0.14
Nodes (15): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, registerHostTelemetryRoutes() (+7 more)

### Community 187 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 188 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (12): claude(), clearFixture(), copilot(), disk, event(), fixture(), fixtures, holdOtherWrite() (+4 more)

### Community 189 - "ActivityRow.tsx"
Cohesion: 0.21
Nodes (17): TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), formatActivityDuration(), activityDurationText() (+9 more)

### Community 190 - "DictationConnection"
Cohesion: 0.25
Nodes (4): DictationConnection, elapsed(), errorMessage(), DictationFinalReason

### Community 191 - "BackgroundTasksDialog.tsx"
Cohesion: 0.16
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 192 - "DraftArchive"
Cohesion: 0.20
Nodes (14): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Data, Key (+6 more)

### Community 193 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 194 - "transcript-window.ts"
Cohesion: 0.20
Nodes (12): carriedBefore(), pageTranscript(), pageWholeSession(), row(), transcriptMoved(), transcriptOf(), TranscriptPage, TranscriptPageQuery (+4 more)

### Community 195 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 196 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 197 - "live-dictation-session.test.ts"
Cohesion: 0.15
Nodes (12): LiveDecodeOptions, LiveDecoder, LiveDictationUpdate, contextDecoder(), decoded(), DecoderCall, feeder(), Reply (+4 more)

### Community 198 - "NotificationCenterService"
Cohesion: 0.16
Nodes (4): center(), NotificationCenterService, NotificationRecorder, NotificationKindPreferences

### Community 199 - "session-clear-transcript.test.ts"
Cohesion: 0.12
Nodes (7): SessionAdmissions, disk, fixture(), fixtures, gate(), holdTurnWrite(), releases

### Community 200 - "SessionKnowledgeStore"
Cohesion: 0.24
Nodes (3): bindingKey(), SessionKnowledgeStore, SessionKnowledgeBinding

### Community 201 - "renderer.ts"
Cohesion: 0.14
Nodes (10): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, RendererWorker, synchronousRenderer, FakeWorker (+2 more)

### Community 202 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 203 - "HubError"
Cohesion: 0.10
Nodes (20): HubError, access, changed, .endsConnection, .errorDescription, invalidAttachment, invalidInput, invalidOrigin (+12 more)

### Community 205 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 206 - "ManagerProactiveInbox"
Cohesion: 0.23
Nodes (4): isMissing(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 207 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 208 - "knowledge-tree.ts"
Cohesion: 0.18
Nodes (17): WorkspaceEntry, knowledgeTreeKeyDown(), toggleKnowledgeFolder(), collapseKnowledgeFolder(), expandKnowledgeFolder(), knowledgeAncestors(), KnowledgeCrumb, knowledgeCrumbs() (+9 more)

### Community 209 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 210 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 211 - "Input"
Cohesion: 0.16
Nodes (10): Input, .level, Output, Bool, CheckedContinuation, Float, Locale, MainActor (+2 more)

### Community 212 - "oracle-status.test.ts"
Cohesion: 0.18
Nodes (15): oracleHostStatusFixture(), bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes() (+7 more)

### Community 213 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 214 - "DreamerRecoveryError"
Cohesion: 0.20
Nodes (5): assertUniqueJsonKeys(), DreamerPersistenceError, DreamerRecoveryError, emptyState(), isMissing()

### Community 215 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 216 - "session-category-routes.ts"
Cohesion: 0.12
Nodes (15): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+7 more)

### Community 217 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 218 - "DictationRelay"
Cohesion: 0.30
Nodes (3): DictationRelay, sendableCloseCode(), rawBuffer()

### Community 219 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 220 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 221 - "schedule-notification-service.test.ts"
Cohesion: 0.13
Nodes (9): RFC-8030, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot(), input(), now, run() (+1 more)

### Community 222 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 223 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (15): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+7 more)

### Community 224 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 225 - "registerSessionKnowledgeRoutes"
Cohesion: 0.24
Nodes (13): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+5 more)

### Community 226 - "closed-sessions.ts"
Cohesion: 0.19
Nodes (14): blockParents, closedCapitals(), closedSessionContext(), closedSessionExpiresAt(), excerpt(), head(), htmlElements, htmlText() (+6 more)

### Community 227 - "ReaderWorkspace"
Cohesion: 0.16
Nodes (9): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), storeWidth() (+1 more)

### Community 228 - "transport.test.ts"
Cohesion: 0.14
Nodes (11): prefixes, session, trusted, untrusted, readingFixture(), empty, inventory, listen() (+3 more)

### Community 230 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 231 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 232 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 233 - "alerts.test.ts"
Cohesion: 0.17
Nodes (7): HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), HOST_ALERT_COOLDOWN_MS

### Community 234 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 235 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 236 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 237 - "live-dictation-host.ts"
Cohesion: 0.16
Nodes (11): closeReason(), ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, exactArrayBuffer(), LiveDictationHostLimits, LiveDictationHostOptions, Phase (+3 more)

### Community 238 - "notifications.ts"
Cohesion: 0.23
Nodes (10): genericPayload(), notificationAllowed(), NotificationCategory, NotificationPayload, notificationScopes, ORACLE_NOTIFICATION_URL, oracleNotificationTags, scheduleNotificationPayload() (+2 more)

### Community 239 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 240 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 241 - "ConversationAttachment.tsx"
Cohesion: 0.25
Nodes (11): CopyTextButton(), copy(), copyText(), copyWithSelection(), AttachmentChip(), copy(), ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 242 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 243 - "pipeline.test.tsx"
Cohesion: 0.20
Nodes (10): documentJsx(), documentUrlTransform(), components, drawn(), drawnPage(), fixtures, html(), today() (+2 more)

### Community 244 - "session-categories.pw.ts"
Cohesion: 0.21
Nodes (9): bounds(), build(), categorizedState(), devices, drag(), middle(), open(), Point (+1 more)

### Community 245 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 246 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 247 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 248 - "pipeline.ts"
Cohesion: 0.26
Nodes (12): documentOpening(), documentParts(), documentRenderEvents(), drawSteps(), growable, htmlBlocks, isDiagram(), processor (+4 more)

### Community 249 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 250 - "session-prefetch.test.ts"
Cohesion: 0.18
Nodes (10): PrefetchSkips, harness(), hub, listed(), message, node, Read, rows() (+2 more)

### Community 251 - "OracleConversation"
Cohesion: 0.23
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 252 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 253 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 254 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 255 - "SessionCategoryStore"
Cohesion: 0.32
Nodes (4): categories(), enableSchedulerTools(), refused(), SessionCategoryStore

### Community 256 - "SessionCategoriesSnapshot"
Cohesion: 0.42
Nodes (3): key(), remember(), SessionCategoriesSnapshot

### Community 257 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 258 - "MacReplySpeaker"
Cohesion: 0.27
Nodes (8): MacReplySpeaker, .body, Bool, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 259 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 260 - "fixture.py"
Cohesion: 0.18
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 261 - "recordValue"
Cohesion: 0.29
Nodes (11): backgroundHandoff(), notificationKind(), parsedValue(), rawTailText(), recordValue(), shellIdFromFooter(), shellIdFromValue(), shellStopAcknowledged() (+3 more)

### Community 262 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 264 - "use-markdown-document.test.tsx"
Cohesion: 0.24
Nodes (6): partlyHeldRenderer(), renderDocumentTree(), components, eventsFor(), Reader(), useMarkdownDocument()

### Community 265 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 266 - "Reply"
Cohesion: 0.40
Nodes (6): Flight, Reply, Any, CheckedContinuation, Error, Int

### Community 267 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 268 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 269 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 270 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 271 - "notification-center.integration.test.ts"
Cohesion: 0.22
Nodes (6): directories, directory(), hub(), now, runtimes, trusted

### Community 272 - "ActivityRow.test.tsx"
Cohesion: 0.24
Nodes (5): bashDetail(), output, raw, runningDetail(), text()

### Community 273 - "SpeechModelManagement.test.tsx"
Cohesion: 0.24
Nodes (5): downloading(), installed, listing(), model(), notInstalled

### Community 274 - "connected_fixture.py"
Cohesion: 0.33
Nodes (4): Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 275 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 276 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 277 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 278 - "session-category-store.ts"
Cohesion: 0.39
Nodes (8): Fields, isRecord(), parseState(), validName(), isCollapsedCategoryShows(), isSessionCategoryId(), isSessionCategoryKey(), sessionCategoryNameKey()

### Community 279 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 280 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 281 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 283 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 284 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 285 - "vad-assets.ts"
Cohesion: 0.32
Nodes (7): browserBaseUrl(), directory(), localAssetUrl(), ORACLE_VOICE_ONNX_WASM_BASE_PATH, ORACLE_VOICE_VAD_ASSETS, ORACLE_VOICE_VAD_BASE_PATH, sharedAssetDirectory()

### Community 286 - "session-list-collisions.test.ts"
Cohesion: 0.32
Nodes (4): kind(), sessionListCollisions(), Args, layout

### Community 287 - "composer_extras_fixture.py"
Cohesion: 0.33
Nodes (4): Composer, Synthetic, read-only loopback history for composer checks., rows(), run()

### Community 288 - "phone_fixture.py"
Cohesion: 0.43
Nodes (3): check(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 289 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 290 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 291 - "dreamer-store.test.ts"
Cohesion: 0.29
Nodes (4): DREAMER_MAX_ZONES, DREAMER_STATE_VERSION, directories, plan

### Community 294 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 296 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 300 - "ManagerProactiveInboxValidationError"
Cohesion: 0.40
Nodes (4): emptyState(), ManagerProactiveInboxValidationError, validateLimit(), validateOptions()

### Community 302 - "use-foreground-handoff.ts"
Cohesion: 0.47
Nodes (3): foregroundHandoffTimeoutMs, Handoff, useForegroundHandoff()

### Community 303 - "worker-handler.ts"
Cohesion: 0.47
Nodes (4): render, scope, handleRenderRequest(), RenderRequest

### Community 304 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 305 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 307 - "background-task-adapter.test.ts"
Cohesion: 0.50
Nodes (4): MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell()

### Community 308 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 310 - "appearance.ts"
Cohesion: 0.50
Nodes (3): Appearance, appearanceFrom(), appearanceStorageKey

### Community 312 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2368 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2363 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4111 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **39 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `DraftArchive`, `String`, `Preferences`, `KnowledgeBrowser`, `Hub`, `HubSchedule`, `VoiceDraft`, `AdminComputer`, `OracleConversation`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `Workspace`, `String`, `ProfileSession`, `HubSchedule`, `.urlSession`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `String` to `KnowledgeBrowser`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `AppWorkspace()` (e.g. with `prefersLightNow()` and `readOraclePlacement()`) actually correct?**
  _`AppWorkspace()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2368 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.01282025192812519 - nodes in this community are weakly interconnected._
## Non-code inventory (not semantically extracted)

- `.github/CODEOWNERS`
- `.github/copilot-instructions.md`
- `.github/dependabot.yml`
- `.github/skills/agentic-remote-navigation/SKILL.md`
- `.github/skills/frontend-design/LICENSE.txt`
- `.github/skills/frontend-design/SKILL.md`
- `.github/skills/frontend-design/SOURCE.md`
- `.github/skills/frontend-design/UI-SKILLS.md`
- `.github/skills/frontend-design/licenses/antfu-skills-MIT.txt`
- `.github/skills/frontend-design/licenses/better-ui-MIT.txt`
- `.github/skills/frontend-design/licenses/frontend-ui-engineering-MIT.txt`
- `.github/skills/frontend-design/licenses/improve-ui-MIT.txt`
- `.github/skills/frontend-design/licenses/interface-design-MIT.txt`
- `.github/skills/frontend-design/licenses/vercel-guidelines-MIT.txt`
- `.github/skills/frontend-design/references/accessibility-and-input.md`
- `.github/skills/frontend-design/references/agentic-remote.md`
- `.github/skills/frontend-design/references/evidence-and-review.md`
- `.github/skills/frontend-design/references/motion-and-performance.md`
- `.github/skills/frontend-design/references/product-workspaces.md`
- `.github/workflows/light-check.yml`
- `.gitignore`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-10-report.md`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-11-report.md`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-12-report.md`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-9-report.md`
- `LICENSE`
- `README.md`
- `SECURITY.md`
- `apple/.gitignore`
- `apple/Makefile`
- `apple/README.md`
- `apple/Resources/App.entitlements`
- `apple/Resources/Info.plist`
- `apple/Resources/Login.entitlements`
- `apple/Resources/LoginInfo.plist`
- `apple/Sources/PhoneUI/Renderer/LICENSE`
- `apple/Sources/PhoneUI/Renderer/ORIGIN`
- `apple/Sources/PhoneUI/Renderer/SHA256SUMS`
- `apple/Sources/PhoneUI/Renderer/THIRD_PARTY_NOTICES`
- `apple/THIRD-PARTY-NOTICES.txt`
- `apple/iPhone/AgenticRemote.xcodeproj/project.pbxproj`
- `apple/iPhone/AgenticRemote.xcodeproj/xcshareddata/xcschemes/AgenticPhone.xcscheme`
- `config/agentic-remote-promotion.env.example`
- `docs/activity-display.md`
- `docs/app-spec.md`
- `docs/architecture.md`
- `docs/background-tasks-empty.svg`
- `docs/background-tasks-failed.svg`
- `docs/background-tasks-running.svg`
- `docs/background-tasks.md`
- `docs/deployment-promotion.md`
- `docs/design/activity-runs.md`
- `docs/design/agent-workspace.md`
- `docs/design/client-features.md`
- `docs/design/composer-input.md`
- `docs/design/host-monitor.md`
- `docs/design/host-telemetry.md`
- `docs/design/launch-identity.md`
- `docs/design/live-dictation.md`
- `docs/design/notification-center.md`
- `docs/design/oracle-conversation-mode.md`
- `docs/design/oracle-dreamer.md`
- `docs/design/oracle-durable-ux.md`
- `docs/design/oracle-proactive-inbox.md`
- `docs/design/pairing-replacement.md`
- `docs/design/scheduler.md`
- `docs/design/sdk-first-sessions.md`
- `docs/design/session-manager.md`
- `docs/design/session-provenance.md`
- `docs/design/settings-profile.md`
- `docs/design/speech-to-text-models.md`
- `docs/design/ui-v2.md`
- `docs/development.md`
- `docs/images/desktop-composer-busy-queue-light.png`
- `docs/images/desktop-settings-navigation.png`
- `docs/images/desktop-workspace-overview.png`
- `docs/images/phone-conversation.png`
- `docs/images/phone-oracle-panel.png`
- `docs/images/phone-workspace-overview.png`
- `docs/licenses/onnxruntime-1.24.2-third-party-notices.txt`
- `docs/licenses/oracle-voice-browser.txt`
- `docs/licenses/oracle-voice.md`
- `docs/mockups/activity-view.html`
- `docs/mockups/brand-logo.html`
- `docs/operations.md`
- `docs/oracle-conversation.md`
- `docs/oracle.md`
- `docs/provider-compatibility.md`
- `docs/sdk-architecture-roadmap.md`
- `docs/session-knowledge-api.md`
- `docs/session-retention.md`
- `docs/slash-command-feedback.md`
- `docs/superpowers/plans/2026-10-16-oracle-conversation-mode.md`
- `docs/superpowers/plans/2026-10-16-oracle-structured-memory.md`
- `docs/superpowers/plans/2026-10-20-copilot-sdk-cli-parity.md`
- `docs/superpowers/plans/2026-10-24-copilot-sdk-restart-recovery.md`
- `docs/superpowers/plans/2026-11-04-oracle-periodic-checks.md`
- `docs/superpowers/plans/2026-11-05-session-knowledge-api.md`
- `docs/superpowers/plans/2026-11-06-oracle-actionable-morning-plan.md`
- `docs/superpowers/plans/2026-11-07-dreamer-periodic-refresh.md`
- `docs/superpowers/specs/2026-10-16-oracle-structured-memory-design.md`
- `docs/superpowers/specs/2026-10-17-oracle-proactive-lifecycle-design.md`
- `docs/superpowers/specs/2026-10-20-copilot-sdk-cli-parity-design.md`
- `docs/superpowers/specs/2026-10-24-copilot-sdk-restart-recovery-design.md`
- `docs/superpowers/specs/2026-11-04-oracle-periodic-checks-design.md`
- `docs/superpowers/specs/2026-11-05-session-knowledge-api-design.md`
- `docs/superpowers/specs/2026-11-06-oracle-actionable-morning-plan-design.md`
- `docs/superpowers/specs/2026-11-07-dreamer-periodic-refresh-design.md`
- `docs/superpowers/specs/2026-12-12-session-fork-design.md`
- `docs/usage.md`
- `docs/voice.md`
- `e2e/live-dictation.pw.ts-snapshots/v2-listening-bars-no-preference-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-activity-runs-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-activity-runs-open-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-app-settings-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-background-tasks-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-background-tasks-expanded-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-background-tasks-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-background-tasks-sheet-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-background-tasks-sheet-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-busy-queue-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-busy-queue-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-button-row-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-delivery-menu-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-delivery-unavailable-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-family-claude-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-family-openai-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-recording-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-refresh-attachment-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-sent-messages-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-session-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-session-setup-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-composer-status-busy-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-computers-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-conversation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-conversation-tool-rows-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-desktop-rail-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-host-monitor-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-host-processes-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-new-session-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-notification-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-oracle-schedule-approval-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-preview-features-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-recently-closed-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-recently-closed-expanded-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-runtime-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-scheduler-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-scheduler-form-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-scheduler-name-conflict-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-scheduler-stale-link-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-scheduler-unpaired-target-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-actions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-categories-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-origin-run-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-origin-tasks-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-origin-tasks-short-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-origins-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-session-subagents-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-health-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-health-search-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-invalid-skill-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-navigation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-remote-machines-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-search-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-skill-confirmation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-skills-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-speech-models-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-speech-models-delete-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-speech-models-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-settings-speech-models-manage-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-baseline-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-baseline-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-composer-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-composer-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-composer-queue-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-approved-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-density-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-mcp-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-mcp-terminal-only-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-tmux-write-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-dialogs-close-session-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-dialogs-new-session-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-dialogs-new-session-many-folders-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-oracle-launcher-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-header-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-list-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-row-actions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-scheduled-row-actions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-settings-categories-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-settings-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-settings-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-shell-sessions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-shell-sessions-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-workspace-overview-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-activity-runs-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-activity-runs-open-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-app-settings-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-background-tasks-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-background-tasks-expanded-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-background-tasks-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-background-tasks-sheet-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-background-tasks-sheet-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-busy-queue-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-busy-queue-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-button-row-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-delivery-menu-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-delivery-unavailable-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-family-claude-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-family-openai-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-sent-messages-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-session-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-session-setup-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-composer-status-busy-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-computers-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-conversation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-conversation-tool-rows-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-desktop-rail-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-host-monitor-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-host-processes-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-new-session-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-notification-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-oracle-schedule-approval-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-preview-features-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-recently-closed-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-recently-closed-expanded-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-runtime-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-scheduler-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-scheduler-form-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-scheduler-name-conflict-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-scheduler-stale-link-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-scheduler-unpaired-target-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-actions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-categories-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-origin-run-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-origin-tasks-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-origin-tasks-short-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-origins-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-session-subagents-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-health-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-health-search-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-invalid-skill-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-navigation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-remote-machines-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-search-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-skill-confirmation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-skills-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-speech-models-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-speech-models-delete-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-speech-models-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-settings-speech-models-manage-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-baseline-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-baseline-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-composer-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-composer-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-composer-queue-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-approved-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-density-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-mcp-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-mcp-terminal-only-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-tmux-write-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-dialogs-close-session-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-dialogs-new-session-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-dialogs-new-session-many-folders-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-oracle-launcher-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-sessions-header-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-sessions-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-sessions-list-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-settings-categories-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-settings-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-settings-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-shell-sessions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-shell-sessions-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-workspace-overview-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-activity-runs-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-activity-runs-open-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-app-settings-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-background-tasks-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-background-tasks-expanded-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-background-tasks-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-background-tasks-sheet-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-background-tasks-sheet-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-busy-queue-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-busy-queue-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-button-row-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-delivery-menu-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-delivery-unavailable-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-family-claude-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-family-openai-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-recording-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-sent-messages-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-session-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-session-setup-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-composer-status-busy-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-computers-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-conversation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-conversation-tool-rows-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-desktop-rail-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-host-monitor-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-host-processes-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-new-session-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-notification-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-oracle-schedule-approval-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-preview-features-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-recently-closed-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-recently-closed-expanded-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-runtime-dialog-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-scheduler-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-scheduler-form-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-scheduler-name-conflict-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-scheduler-stale-link-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-scheduler-unpaired-target-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-actions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-categories-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-origin-run-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-origin-tasks-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-origin-tasks-short-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-origins-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-session-subagents-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-health-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-health-search-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-invalid-skill-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-navigation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-remote-machines-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-search-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-skill-confirmation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-skills-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-speech-models-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-speech-models-delete-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-speech-models-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-settings-speech-models-manage-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-baseline-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-baseline-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-composer-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-composer-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-composer-queue-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-approved-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-density-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-mcp-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-mcp-terminal-only-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-tmux-write-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-dialogs-close-session-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-dialogs-new-session-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-dialogs-new-session-many-folders-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-oracle-launcher-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-sessions-header-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-sessions-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-sessions-list-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-settings-categories-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-settings-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-settings-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-shell-sessions-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-shell-sessions-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-workspace-overview-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-claude-desktop-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-claude-phone-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-copilot-desktop-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-copilot-phone-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-terminal-handoff-desktop-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-terminal-handoff-phone-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-terminal-verified-desktop-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/plan-approval-terminal-verified-phone-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/scheduler-abandon-desktop-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/scheduler-abandon-phone-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/tool-call-details-desktop-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/tool-call-details-foldable-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/tool-call-details-phone-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/wide-v2-conversation-density-chromium-linux.png`
- `fixtures/voice/README.md`
- `fixtures/voice/en-false-start.wav`
- `fixtures/voice/en-long-male-clean.wav`
- `fixtures/voice/en-short-background-speech.wav`
- `fixtures/voice/en-short-female-clean.wav`
- `fixtures/voice/en-short-female-noisy.wav`
- `fixtures/voice/pt-BR-long-male-clean.wav`
- `fixtures/voice/pt-BR-short-male-clean.wav`
- `fixtures/voice/pt-BR-short-male-noisy.wav`
- `fixtures/voice/silence-2s.wav`
- `index.html`
- `public/fonts/MonaSans.woff2`
- `public/fonts/OFL.txt`
- `public/icon.svg`
- `public/icons/icon-192.png`
- `public/icons/icon-512-maskable.png`
- `public/icons/icon-512.png`
- `public/icons/relay-icon-1024.png`
- `public/icons/relay-icon-192.png`
- `public/icons/relay-icon-512.png`
- `public/manifest.webmanifest`
- `shell/README.md`
- `shell/index.html`
- `shell/src/settings.css`
- `src/dreamer.css`
- `src/features/prompts/plan-approval.css`
- `src/host-monitor/host-monitor.css`
- `src/index.css`
- `src/notifications/notifications.css`
- `src/rail/rail.css`
- `src/schedule-proposals.css`
- `src/scheduler/scheduler.css`
- `src/session-fork-rows.css`
- `src/session-setup/session-fork.css`
- `src/settings/README.md`
- `src/ui/tokens/tokens.css`
- `src/ui/v2/base.css`
- `src/ui/v2/composer.css`
- `src/ui/v2/conversation.css`
- `src/ui/v2/dialogs.css`
- `src/ui/v2/index.css`
- `src/ui/v2/listening-visual.css`
- `src/ui/v2/oracle.css`
- `src/ui/v2/sessions.css`
- `src/ui/v2/settings.css`
- `src/ui/v2/shell.css`
- `apple/iPhone/Assets.xcassets/AppIcon.appiconset/Contents.json`
- `apple/iPhone/Assets.xcassets/Contents.json`
- `config/oracle-voice-profiles.json`
- `fixtures/voice/parakeet-result-pt-BR-short.json`
- `src/ui/tokens/tokens.json`
