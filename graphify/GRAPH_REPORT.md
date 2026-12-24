# Agentic Remote - Graphify code map

Snapshot: `03c074f30a8d2da5961dd03817ac4507193412b894c71a9a1325411b6e4efc66`

Source checkout: `c4fc77d934acfcc951c33089d4590d67f7abe123`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1042 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1042 files · ~1,728,830 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15781 nodes · 45573 edges · 376 communities (320 shown, 38 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3376 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AgentService
- AppWorkspace
- Workspace
- String
- api.ts
- SessionDetail
- App.tsx
- Sendable
- app.ts
- workspace-fixtures.ts
- ManagerAssistant.tsx
- Hub
- SessionNavigation.tsx
- HubSchedule
- View
- react
- ClaudeAgentService
- terminal-session.ts
- contracts.ts
- .takeInTranscript
- hub-routes.ts
- Computer
- ManagedSession
- AgenticKit
- Origin
- oracle-voice-worker.ts
- dreamer-service.ts
- OracleVoiceCoordinator
- agent-service.ts
- AdminComputer
- RemoteNodeClient
- SessionService
- oracle-voice-child.ts
- VoiceClientControl
- request
- BackgroundTaskSnapshot
- Binding
- oracle-voice-routes.ts
- oracle-voice-soak.ts
- ManagerAgent
- manager-agent.ts
- Notice
- client.ts
- active-sessions.ts
- TmuxTerminalSessionController
- transcription-service.ts
- Composer
- TunnelProvider
- Desk
- CopilotClientLike
- claude-agent-service.ts
- manager-tools.ts
- pwa.ts
- sections.tsx
- oracle-voice-security.test.ts
- agentic-remote-promotion-monitor
- PhoneModel
- session-directory.ts
- send-matrix.integration.test.ts
- oracle-task-store.ts
- ManagerMessage
- session-resources.ts
- oracle-voice.ts
- transcription-models.ts
- oracle-voice-benchmark.ts
- SpeechModelId
- fake-voice.ts
- background-task-adapter.ts
- manager-store.ts
- KnowledgeStore
- oracle-voice-integration.test.ts
- Data
- Palette
- parakeet-worker.ts
- CopilotSessionLike
- ui-locks.pw.ts
- PanelLayout
- ScheduleRun
- agentic-remote
- ManagerStore
- speech-model-downloads.ts
- tmux-test-helpers.ts
- dreamer-progress.ts
- ConnectedSweep
- SchedulerStore
- terminal-session.test.ts
- manager-structured-memory-validation.ts
- parakeet-child.ts
- session-store-providers.test.ts
- live-dictation-client.ts
- ASRAsset
- live-dictation-session.ts
- DreamerService
- transcription-engine-config.ts
- PhoneUITests
- manager-proactive-coordinator.ts
- sampler.ts
- use-live-dictation.ts
- VoiceDraft
- schedules.ts
- Equatable
- V2Accent
- dictation.ts
- FakeSessionService
- OracleDreamer.tsx
- agentic-remote-gate
- live-dictation-host.test.ts
- UserInputReplyInput
- normalizeKnowledgeRelativePath
- notification-classifier.ts
- push-notification-service.ts
- BrowserLogin
- WebWorkspace
- terminal-form-deadline.test.ts
- SchedulerDispatcher
- bundle
- recovery-resend-durability.test.ts
- ComposerActions.tsx
- PhoneDocument
- agent-service.test.ts
- PushNotificationService
- capture-workspace.ts
- user-input-form.ts
- shell.ts
- VoicePlayback
- dependencies
- notification-store.ts
- LocalDocumentPanel
- schedule-recurrence.ts
- HubError
- Prompt
- devDependencies
- DeviceSpeech
- Graphite
- agentic-remote-promotion-setup
- processes.ts
- ParakeetWorker
- lib.rs
- OraclePose
- V2ButtonStyle
- manager-structured-memory.ts
- speech-model-catalog.ts
- dictation-routes.test.ts
- manager-context.ts
- oracle-voice-routes.test.ts
- session-prefetch.ts
- ReaderWindow
- config.rs
- tmux-errors.integration.test.ts
- transcription-model-routes.ts
- knowledge-tree.ts
- ComposerEditor
- shared/settings-profile.ts
- dreamer-planner.ts
- manager-proactive-inbox.ts
- workspace-browser.ts
- BackgroundTasksDialog.tsx
- cli-canary.ts
- manager-structured-memory-search.ts
- session-launcher.ts
- SessionOrderStore
- ManagedAccess
- FixtureAudio
- ComposerTransfer
- FileView
- oracle-voice-segments.ts
- Input
- Profile
- ScheduleWorktreeService
- PhonePairing
- bottom-notices.pw.ts
- session-patch-browser.ts
- settings-profile-store.ts
- notification-center.ts
- src/settings-profile.ts
- NSObject
- .workspace
- KnowledgeRootEditor
- PhoneComposer
- host-telemetry.ts
- phone-login-issuer.ts
- session-knowledge-store.ts
- dictation/capture.ts
- activity-runs.ts
- ASRInventory
- ASRDecoder
- live-dictation-benchmark.ts
- ManagerAttachment
- session-transcript.ts
- scripts
- HubSignal
- ChatMessage
- session-categories.ts
- transcription-model-routes.test.ts
- SettingsProfileClient
- full-gate.test.ts
- sent-message.ts
- compilerOptions
- WindowProbe
- vite.config.ts
- service.ts
- SessionCategoryStore
- session-category-routes.ts
- use-session-categories.ts
- LocalDocumentRenderer
- phone-login.ts
- oracle-voice-tickets.ts
- SessionKnowledgeStore
- SessionRuntimeInfo
- ActivityRow.tsx
- remote.ts
- use-markdown-document.ts
- renderer.ts
- .applyProfile
- OracleConversation
- sign-in-expired.pw.ts
- compilerOptions
- LastOpenedSessionStore
- ManagerStructuredMemoryStore
- ReaderWorkspace
- ASRSpeech
- phone-login-issuer.test.ts
- compilerOptions
- DictationConnection
- ManagerProactiveInbox
- NotificationCenterService
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- LocalDocumentRenderer
- compilerOptions
- SettingsProfileSnapshot
- ManagerMemory
- DraftArchive
- PhoneSystemBrowser
- scripts
- oracle-status.test.ts
- HostMonitorView.test.tsx
- promotion-monitor.test.ts
- ActivityDetails.tsx
- BoundedQueue
- .sessionButton
- Focus
- .webView
- live-dictation.pw.ts
- DictationRelay
- alerts.test.ts
- HostTelemetrySampler
- registerSessionKnowledgeRoutes
- .webView
- oracle-dock.pw.ts
- closed-session-sweeper.ts
- pipeline.ts
- HubMinute
- ASRSession
- fake-vad.ts
- package.json
- session-knowledge-routes.ts
- theme-contrast.test.ts
- closed-sessions.ts
- EnvironmentValues
- AccessBrowser
- Handler
- desktop.json
- loadPhoneLoginIssuer
- LargeSessionService
- pending-echo.ts
- .oxlintrc.json
- settings-local.json
- .observe
- push-routes.ts
- use-markdown-document.test.tsx
- Pcm16Resampler
- NoAudio
- fixture.py
- recently-closed.pw.ts
- manager-proactive-inbox.test.ts
- phone-login.test.ts
- html-preview.ts
- TabSpeech
- command-catalog-cache.test.ts
- isRecord
- .initialize
- notification-center.integration.test.ts
- ScheduleNotificationService
- terminal-approval-events.ts
- tmux-errors.test.ts
- CompositionHost
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- .persist
- pipeline.test.tsx
- ChatStatusline
- Browser
- push-notification-service.test.ts
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-knowledge-store.test.ts
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- FakeSocket
- release-publication.test.ts
- KnowledgeTreeMove
- Visit
- Gateway
- api-origin.test.ts
- composer-layout.test.ts
- HostTelemetryClock
- settings.ts
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- manager-tools.test.ts
- DocumentHeading
- asr-bundle.sh
- ASRFault
- Directory.Item
- .render
- manager-structured-memory-performance.test.ts
- promotion-setup.test.ts
- session-category-store.test.ts
- document-bundle.sh
- terminal-send-uncertainty.test.ts
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- .willOpenMenu
- version-policy.test.ts
- MermaidDiagram.test.tsx
- tsconfig.json
- document-check.sh
- verify.sh
- local_speech_fixture.py
- resize_fixture.py
- @dnd-kit/core
- @dnd-kit/sortable
- @dnd-kit/utilities
- @hpke/core
- html-url-attributes
- lucide-react
- onnxruntime-web
- mermaid
- react-markdown
- @ricky0123/vad-web
- string-width
- ws
- sw.js
- recovery-question-styles.test.ts
- agentic-remote-shell

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 463 edges
2. `Workspace` - 403 edges
3. `AgentService` - 359 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 234 edges
6. `ManagedSession` - 199 edges
7. `buildApp()` - 182 edges
8. `Desk` - 152 edges
9. `Hub` - 149 edges
10. `ClaudeAgentService` - 144 edges

## Surprising Connections (you probably didn't know these)
- `make()` --indirect_call--> `reader()`  [INFERRED]
  server/host-telemetry/transport.test.ts → shared/transcript-window.test.ts
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `Connection` --references--> `PatchSocket`  [EXTRACTED]
  e2e/session-patch-browser.ts → server/session-patches.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (376 total, 38 thin omitted)

### Community 0 - "AgentService"
Cohesion: 0.03
Nodes (21): agentMode(), AgentService, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), isUncertainDelivery(), removeCopilotSessionFiles(), RuntimeConfigurationError, terminalAnswerRefused() (+13 more)

### Community 1 - "AppWorkspace"
Cohesion: 0.02
Nodes (259): terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), submissionReceiptFromError(), deleteSession(), saveSessionHidden(), saveSessionOrderLane() (+251 more)

### Community 2 - "Workspace"
Cohesion: 0.03
Nodes (116): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+108 more)

### Community 3 - "String"
Cohesion: 0.03
Nodes (124): String, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor (+116 more)

### Community 4 - "api.ts"
Cohesion: 0.02
Nodes (172): AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, SettingsChange, TRANSCRIPT_WINDOW (+164 more)

### Community 5 - "SessionDetail"
Cohesion: 0.03
Nodes (97): fixture(), restart(), fixture(), connect(), createStore(), enqueue(), fixture(), recoveryFixture() (+89 more)

### Community 6 - "App.tsx"
Cohesion: 0.02
Nodes (163): hasForegroundTurn(), hasRunningBackgroundAgent(), eventReconnectDelay(), isManagerEvent(), SettingsProfileKey, executeCommand(), listWorkspace(), searchWorkspace() (+155 more)

### Community 7 - "Sendable"
Cohesion: 0.02
Nodes (135): OracleFile, SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int (+127 more)

### Community 8 - "app.ts"
Cohesion: 0.02
Nodes (111): RFC-9110, runtime(), buildApp(), BuildAppOptions, errorStatusCode(), initializeAudioOwners(), LegacyAudioOwners, ClientPresence (+103 more)

### Community 9 - "workspace-fixtures.ts"
Cohesion: 0.02
Nodes (101): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+93 more)

### Community 10 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (118): DICTATION_OWNER_CHANGED_MESSAGE, proactivePromptEvents(), cancelManager(), editQueuedManagerMessage(), getOracleVoiceCapabilities(), getTranscriptionOwner(), removeManagerFile(), removeQueuedManagerMessage() (+110 more)

### Community 11 - "Hub"
Cohesion: 0.03
Nodes (97): Key, SpeechModelPin, Computers, Hub, .authenticatedTunnel, .fresh, .signedIn, HubCall (+89 more)

### Community 12 - "SessionNavigation.tsx"
Cohesion: 0.03
Nodes (119): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), defaultForkTitle(), SessionStatusline(), KnowledgeRootSelector(), root, noPrompts, RecentlyClosedCard() (+111 more)

### Community 13 - "HubSchedule"
Cohesion: 0.03
Nodes (104): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+96 more)

### Community 14 - "View"
Cohesion: 0.02
Nodes (120): Self, LocalSpeechReply, Target, ReadingRow, .duration, .failed, .message, .running (+112 more)

### Community 15 - "react"
Cohesion: 0.03
Nodes (99): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+91 more)

### Community 16 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (30): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+22 more)

### Community 17 - "terminal-session.ts"
Cohesion: 0.03
Nodes (137): TerminalPlanDelivery, activeBottomFrame(), afterExit(), boxedComposerFrame(), busyRowStatus(), captureBeforeDeadline(), captureTerminal(), cleanDialogLine() (+129 more)

### Community 18 - "contracts.ts"
Cohesion: 0.04
Nodes (105): AgentServiceEvents, conversation, directories, hub, transcription, ClaudeAgentServiceEvents, connections, fixture() (+97 more)

### Community 19 - ".takeInTranscript"
Cohesion: 0.03
Nodes (71): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+63 more)

### Community 20 - "hub-routes.ts"
Cohesion: 0.02
Nodes (112): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), FileUploadError, registerFileUploadRoutes(), SessionParams (+104 more)

### Community 21 - "Computer"
Cohesion: 0.03
Nodes (106): .supportsHostHistory, .line, Computer, .options, Provider, HubSetting, appearance, .id (+98 more)

### Community 22 - "ManagedSession"
Cohesion: 0.05
Nodes (24): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), RemoteSessionListing, sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource (+16 more)

### Community 23 - "AgenticKit"
Cohesion: 0.03
Nodes (27): AgenticKit, AppKit, PreviewVisibility, PreviewViewport, SettingsPageVisible, Session, .phoneRuntime, AuthenticationServices (+19 more)

### Community 24 - "Origin"
Cohesion: 0.03
Nodes (81): DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription (+73 more)

### Community 25 - "oracle-voice-worker.ts"
Cohesion: 0.04
Nodes (56): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+48 more)

### Community 26 - "dreamer-service.ts"
Cohesion: 0.04
Nodes (79): DreamerHistoryEntry, DreamerPlanDraft, DreamerPlannerInput, assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts (+71 more)

### Community 27 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (40): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+32 more)

### Community 28 - "agent-service.ts"
Cohesion: 0.03
Nodes (104): AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind() (+96 more)

### Community 29 - "AdminComputer"
Cohesion: 0.03
Nodes (86): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+78 more)

### Community 30 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (30): RemoteResync, RemoteSessionRead, keepEventSocketAlive(), pairedNode(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError() (+22 more)

### Community 31 - "SessionService"
Cohesion: 0.04
Nodes (5): registerNodeRoutes(), owns(), ProviderSessionService, dispatchConfirmedQueuedPromptOnOwner(), SessionService

### Community 32 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (50): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+42 more)

### Community 33 - "VoiceClientControl"
Cohesion: 0.03
Nodes (34): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+26 more)

### Community 34 - "request"
Cohesion: 0.04
Nodes (85): compactTokens(), contextSizeLabel(), ContextTier, scheduleProposalSummary(), DEFAULT_SESSION_PROVIDER, NewSessionBackendSetting, activateSession(), getProviderRuntimeOptions() (+77 more)

### Community 35 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (53): WorkspaceFixtureOptions, SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+45 more)

### Community 36 - "Binding"
Cohesion: 0.04
Nodes (79): Binding, dismiss, RuntimeChoice, Change, Int, Value, FluidNotice, .body (+71 more)

### Community 37 - "oracle-voice-routes.ts"
Cohesion: 0.05
Nodes (62): apps, directories, DictationComputers, DictationTarget, outdatedReason(), registerDictationRoutes(), validateTarget(), sendNodeVoiceOutput() (+54 more)

### Community 38 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (38): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+30 more)

### Community 39 - "ManagerAgent"
Cohesion: 0.06
Nodes (12): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, ManagerHub, sameRuntime(), TurnError (+4 more)

### Community 40 - "manager-agent.ts"
Cohesion: 0.04
Nodes (56): CreationRuntime, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent (+48 more)

### Community 41 - "Notice"
Cohesion: 0.04
Nodes (80): Conversation, .body, FollowLatest, .latest, Content, ScrollViewProxy, Target, OraclePage (+72 more)

### Community 42 - "client.ts"
Cohesion: 0.06
Nodes (33): ManagerClientDefaults, VoiceCapabilities, VoiceServerControl, captureClientError(), clientError(), closeError(), closeReason(), isCapabilities() (+25 more)

### Community 43 - "active-sessions.ts"
Cohesion: 0.04
Nodes (71): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+63 more)

### Community 44 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (40): terminalComposerUnreadable(), startAgentAfterClear(), operation, awaitingRelaunch(), backgroundShellsAllow(), captureForReplacement(), capturePane(), copilotCommand() (+32 more)

### Community 45 - "transcription-service.ts"
Cohesion: 0.04
Nodes (52): collect(), DelegatedTranscriptionOptions, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation, ParakeetDecoder (+44 more)

### Community 46 - "Composer"
Cohesion: 0.03
Nodes (69): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+61 more)

### Community 47 - "TunnelProvider"
Cohesion: 0.04
Nodes (64): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+56 more)

### Community 48 - "Desk"
Cohesion: 0.04
Nodes (48): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown (+40 more)

### Community 49 - "CopilotClientLike"
Cohesion: 0.03
Nodes (59): complete(), event(), sessionWithLog(), start(), CopilotClientLike, holdProbe(), fixtures, gate() (+51 more)

### Community 50 - "claude-agent-service.ts"
Cohesion: 0.03
Nodes (49): AuthStatusRunner, ClaudeQuestion, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission, PendingClaudeReply (+41 more)

### Community 51 - "manager-tools.ts"
Cohesion: 0.05
Nodes (45): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+37 more)

### Community 52 - "pwa.ts"
Cohesion: 0.06
Nodes (75): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+67 more)

### Community 53 - "sections.tsx"
Cohesion: 0.05
Nodes (64): PushPolicy, NotificationScope, AppearanceSetting, getManager(), updateManagerSettings(), validateSessionDirectory(), shortcutKeys(), readStoredShortcuts() (+56 more)

### Community 54 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (42): FakeVoiceEngine, FakeVoiceEngineCall, identityKey(), isCancelled(), sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+34 more)

### Community 55 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 56 - "PhoneModel"
Cohesion: 0.05
Nodes (46): PhoneLoginBrowser, AttentionTracker, Change, clearDrafts, connect, disconnect, forget, pick (+38 more)

### Community 57 - "session-directory.ts"
Cohesion: 0.06
Nodes (53): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+45 more)

### Community 58 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (64): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+56 more)

### Community 59 - "oracle-task-store.ts"
Cohesion: 0.06
Nodes (54): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+46 more)

### Community 60 - "ManagerMessage"
Cohesion: 0.04
Nodes (26): FakeManager, FakeVoiceState, ProactiveManager, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError() (+18 more)

### Community 61 - "session-resources.ts"
Cohesion: 0.07
Nodes (51): ActiveClaudeQuery, ClaudeResources, releases, session, snapshot, claudeMcp(), claudeSkillNames(), copilotMcp (+43 more)

### Community 62 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (49): VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient (+41 more)

### Community 63 - "transcription-models.ts"
Cohesion: 0.05
Nodes (60): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+52 more)

### Community 64 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (63): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions, clockTicksPerSecond(), CorpusFixture (+55 more)

### Community 65 - "SpeechModelId"
Cohesion: 0.06
Nodes (36): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, SpeechRecognizerKind, LocalTranscriptionModelsOptions, sameDirectory(), SpeechModelLocation (+28 more)

### Community 66 - "fake-voice.ts"
Cohesion: 0.04
Nodes (18): ActiveBackendSession, beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice() (+10 more)

### Community 67 - "background-task-adapter.ts"
Cohesion: 0.08
Nodes (67): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+59 more)

### Community 68 - "manager-store.ts"
Cohesion: 0.05
Nodes (53): TerminalPermissionReplyState, applications, directories, fixture(), releases, scheduledFixture(), session(), sockets (+45 more)

### Community 69 - "KnowledgeStore"
Cohesion: 0.05
Nodes (35): ServerRole, SessionMetadataLookup, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions (+27 more)

### Community 70 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (34): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+26 more)

### Community 71 - "Data"
Cohesion: 0.05
Nodes (42): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+34 more)

### Community 72 - "Palette"
Cohesion: 0.04
Nodes (62): CategoryMenu, .body, .categories, .p, .space, Bool, ChatStatusView, .body (+54 more)

### Community 73 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (35): ENVIRONMENT, InstantChild, ParakeetChildOptions, joinChunkTexts(), meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, pcm16WavToFloat32(), splitForDecode() (+27 more)

### Community 74 - "CopilotSessionLike"
Cohesion: 0.05
Nodes (35): CopilotSessionLike, CopilotTasksApi, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery() (+27 more)

### Community 75 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (40): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+32 more)

### Community 76 - "PanelLayout"
Cohesion: 0.06
Nodes (44): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+36 more)

### Community 77 - "ScheduleRun"
Cohesion: 0.08
Nodes (29): LaunchPrimitives, provenance(), recordScheduleProvenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, NoopScheduleLauncher (+21 more)

### Community 78 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 79 - "ManagerStore"
Cohesion: 0.07
Nodes (11): openStore(), sessionTask(), applySessionReplacement(), emptyState(), ManagerStore, messageSource(), projectProvenance(), registryKey() (+3 more)

### Community 80 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (36): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+28 more)

### Community 81 - "tmux-test-helpers.ts"
Cohesion: 0.07
Nodes (52): [root, token, label], assertFixturePath(), assertFixtureSocket(), assertSameIdentity(), createIsolatedTmuxRoot(), execFileAsync, fixtureOwnerFile(), FixtureRegistration (+44 more)

### Community 82 - "dreamer-progress.ts"
Cohesion: 0.06
Nodes (23): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressEntry, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest (+15 more)

### Community 83 - "ConnectedSweep"
Cohesion: 0.13
Nodes (23): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel, .canBecomeKey (+15 more)

### Community 84 - "SchedulerStore"
Cohesion: 0.10
Nodes (13): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest() (+5 more)

### Community 85 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (50): prepare(), exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens (+42 more)

### Community 86 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 87 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (39): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+31 more)

### Community 88 - "session-store-providers.test.ts"
Cohesion: 0.04
Nodes (38): ClaudeSdk, deferred(), disk, fixtures, holdClaimWrite(), releases, directories, deferred() (+30 more)

### Community 89 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (21): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps (+13 more)

### Community 90 - "ASRAsset"
Cohesion: 0.08
Nodes (36): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+28 more)

### Community 91 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (17): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+9 more)

### Community 92 - "DreamerService"
Cohesion: 0.11
Nodes (12): DreamerMemoryMetadata, boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), uniqueSessionRefs() (+4 more)

### Community 93 - "transcription-engine-config.ts"
Cohesion: 0.07
Nodes (47): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+39 more)

### Community 94 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 95 - "manager-proactive-coordinator.ts"
Cohesion: 0.08
Nodes (23): automaticTurns(), event(), batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions (+15 more)

### Community 96 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 97 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (31): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+23 more)

### Community 98 - "VoiceDraft"
Cohesion: 0.10
Nodes (32): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+24 more)

### Community 99 - "schedules.ts"
Cohesion: 0.06
Nodes (47): pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema, timestamp (+39 more)

### Community 100 - "Equatable"
Cohesion: 0.07
Nodes (36): SessionInterruption, OracleAction, backend, confirm, edit, remove, Bool, ArticleImages (+28 more)

### Community 101 - "V2Accent"
Cohesion: 0.06
Nodes (43): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+35 more)

### Community 102 - "dictation.ts"
Cohesion: 0.08
Nodes (36): DictationRouteOptions, RelayContext, RelayPhase, sendableCloseCode(), statusCodeOf(), closeReason(), ConnectionContext, DEFAULT_LIMITS (+28 more)

### Community 103 - "FakeSessionService"
Cohesion: 0.06
Nodes (5): ClaudeFakeSessionService, FakeSessionService, routingFixture(), session(), temporaryDirectory()

### Community 104 - "OracleDreamer.tsx"
Cohesion: 0.08
Nodes (37): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), httpDeliveryUncertain(), parseSubmissionReceipt(), responseError(), DreamerApiError, DreamerSettingsEdit, getDreamer() (+29 more)

### Community 105 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 106 - "live-dictation-host.test.ts"
Cohesion: 0.08
Nodes (26): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+18 more)

### Community 107 - "UserInputReplyInput"
Cohesion: 0.07
Nodes (25): PendingUserInputTracker, persistedFormAnswer(), TerminalFormContinuation, assistantFixture(), claudeFixture(), claudeRunFixture(), copilotFixture(), copilotRunFixture() (+17 more)

### Community 108 - "normalizeKnowledgeRelativePath"
Cohesion: 0.08
Nodes (33): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), slashPath() (+25 more)

### Community 109 - "notification-classifier.ts"
Cohesion: 0.09
Nodes (32): attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, NotificationCursors (+24 more)

### Community 110 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 111 - "BrowserLogin"
Cohesion: 0.09
Nodes (28): AccessSignIn, .body, BrowserLabel, .body, LoginBrowserPicker, .body, Void, TunnelSignIn (+20 more)

### Community 112 - "WebWorkspace"
Cohesion: 0.07
Nodes (31): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Destination (+23 more)

### Community 113 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (32): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+24 more)

### Community 114 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (5): session(), SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 115 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 116 - "recovery-resend-durability.test.ts"
Cohesion: 0.07
Nodes (18): ActiveCopilotSessions, normalizedTitle(), TerminalDiscoveryError, directories, disk, fixture(), gate(), gates (+10 more)

### Community 117 - "ComposerActions.tsx"
Cohesion: 0.08
Nodes (20): AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason, startingAttachmentReason (+12 more)

### Community 118 - "PhoneDocument"
Cohesion: 0.07
Nodes (34): CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height, .name, .title (+26 more)

### Community 119 - "agent-service.test.ts"
Cohesion: 0.08
Nodes (19): terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, FakeCopilotClient, listen() (+11 more)

### Community 120 - "PushNotificationService"
Cohesion: 0.10
Nodes (7): genericPayload(), HubEventSource, OracleEventSource, PushNotificationService, scoped(), NotificationCategory, NotificationPayload

### Community 121 - "capture-workspace.ts"
Cohesion: 0.08
Nodes (25): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+17 more)

### Community 122 - "user-input-form.ts"
Cohesion: 0.09
Nodes (39): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+31 more)

### Community 123 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 124 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 125 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 126 - "notification-store.ts"
Cohesion: 0.09
Nodes (23): start(), booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity (+15 more)

### Community 127 - "LocalDocumentPanel"
Cohesion: 0.07
Nodes (29): Bool, Page, WKWebView, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height (+21 more)

### Community 128 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 129 - "HubError"
Cohesion: 0.05
Nodes (39): LifecycleError, .errorDescription, notRetained, refused, HubError, access, changed, .endsConnection (+31 more)

### Community 130 - "Prompt"
Cohesion: 0.08
Nodes (30): Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer, permission (+22 more)

### Community 131 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 132 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 133 - "Graphite"
Cohesion: 0.06
Nodes (32): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+24 more)

### Community 134 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 135 - "processes.ts"
Cohesion: 0.10
Nodes (23): createProcessProcReader(), isUnavailableProcess(), parseProcessParameters(), ProcessProcReader, ProcessStat, expectProc(), ProcessFixture, processStatFixture() (+15 more)

### Community 136 - "ParakeetWorker"
Cohesion: 0.12
Nodes (13): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+5 more)

### Community 137 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 138 - "OraclePose"
Cohesion: 0.06
Nodes (32): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+24 more)

### Community 139 - "V2ButtonStyle"
Cohesion: 0.09
Nodes (26): .mode, .latest, Kind, icon, primary, quiet, secondary, Bool (+18 more)

### Community 140 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (31): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS (+23 more)

### Community 141 - "speech-model-catalog.ts"
Cohesion: 0.09
Nodes (24): ORACLE_VOICE_RECOGNIZER_FILES, RECOGNIZER_FILES, SPEECH_MODEL_ASSETS, PinnedAsset, clipped(), CUSTOM_BUILD, directoryBytes(), isFile() (+16 more)

### Community 142 - "dictation-routes.test.ts"
Cohesion: 0.07
Nodes (20): apps, BlockingStartEngine, connect(), Inbox, open(), other, outdatedNode(), pair() (+12 more)

### Community 143 - "manager-context.ts"
Cohesion: 0.12
Nodes (29): DreamerProgressSnapshot, DreamerProgressView, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock() (+21 more)

### Community 144 - "oracle-voice-routes.test.ts"
Cohesion: 0.07
Nodes (15): exactArrayBuffer(), rawDataBuffer(), receiveNodeVoiceMessage(), GatedVoiceEngineFactory, ObservedLocalVoiceBackend, openApps, openSockets, RouteManager (+7 more)

### Community 145 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (24): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, PrefetchSkips (+16 more)

### Community 146 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 147 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 148 - "tmux-errors.integration.test.ts"
Cohesion: 0.10
Nodes (10): ComputerRegistry, remoteSnapshotFixture(), NodeIdentityStore, directories, execFileAsync, headers, ignoreMissing(), removeFixture() (+2 more)

### Community 149 - "transcription-model-routes.ts"
Cohesion: 0.11
Nodes (22): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+14 more)

### Community 150 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (32): WorkspaceEntry, listKnowledgeEntries(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain() (+24 more)

### Community 151 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 152 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (30): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+22 more)

### Community 153 - "dreamer-planner.ts"
Cohesion: 0.12
Nodes (31): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+23 more)

### Community 154 - "manager-proactive-inbox.ts"
Cohesion: 0.09
Nodes (33): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+25 more)

### Community 155 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 156 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 157 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 158 - "manager-structured-memory-search.ts"
Cohesion: 0.10
Nodes (27): DreamerMemoryMetadataRecord, searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord (+19 more)

### Community 159 - "session-launcher.ts"
Cohesion: 0.10
Nodes (17): updateComputerForLaunchIdentity(), delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost (+9 more)

### Community 160 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 161 - "ManagedAccess"
Cohesion: 0.14
Nodes (18): AuthenticationMethod, Grant, ManagedAccess, ManagedAuthorization, Registration, Resource, Server, Bool (+10 more)

### Community 162 - "FixtureAudio"
Cohesion: 0.08
Nodes (15): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+7 more)

### Community 163 - "ComposerTransfer"
Cohesion: 0.14
Nodes (23): AttachmentButton, .body, .oracle, BinaryPreview, .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing (+15 more)

### Community 164 - "FileView"
Cohesion: 0.09
Nodes (27): .pages, CodePanel, .body, BinaryPage, .body, Entry, file, folder (+19 more)

### Community 165 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 166 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 167 - "Profile"
Cohesion: 0.10
Nodes (19): Profile, .address, ProfileError, busy, duplicate, .errorDescription, invalidName, last (+11 more)

### Community 168 - "ScheduleWorktreeService"
Cohesion: 0.17
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 169 - "PhonePairing"
Cohesion: 0.11
Nodes (17): PhoneLogin, PhoneLoginKeys, Bool, Key, Keys, PhonePairing, .query, .supported (+9 more)

### Community 170 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (15): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), expectOracleFollowsWhenNoticeArrives(), moveIntoReviews() (+7 more)

### Community 171 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+19 more)

### Community 172 - "settings-profile-store.ts"
Cohesion: 0.12
Nodes (15): SettingsProfileState, applySettingsChanges(), applySettingsImport(), isSettingsProfileKey(), SettingsProfileRecord, SettingsRequestError, SettingsUpdateResult, sizeChecked() (+7 more)

### Community 173 - "notification-center.ts"
Cohesion: 0.14
Nodes (21): defaultNotificationKindPreference, NotificationKind, NotificationKindPreference, NotificationKindPreferences, NotificationRecord, NotificationsChanged, NotificationSeverity, FeatureEvent (+13 more)

### Community 174 - "src/settings-profile.ts"
Cohesion: 0.10
Nodes (24): isSettingsDeviceId(), isSettingsRevision(), NewSessionRuntime, SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance (+16 more)

### Community 175 - "NSObject"
Cohesion: 0.10
Nodes (20): MainActor, Sendable, URLProtocol, Void, Transport, PromptReceiver, async, Bool (+12 more)

### Community 176 - ".workspace"
Cohesion: 0.10
Nodes (24): ConnectionOffers, .body, HubWebView, .body, MainWindow, .body, .conversation, .layout (+16 more)

### Community 177 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (24): Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor, .browser (+16 more)

### Community 178 - "PhoneComposer"
Cohesion: 0.10
Nodes (19): ComposerInput, DraftEditor, PhoneComposer, .hint, .oracle, .queue, .unsupported, Bool (+11 more)

### Community 179 - "host-telemetry.ts"
Cohesion: 0.11
Nodes (25): emit(), aggregate, DiskSpaceSchema, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema, HostMetrics (+17 more)

### Community 180 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (26): accessRechecks, AccessSteps, account, approving(), categoryOf(), checkAccess(), cliProfile, commandOptions() (+18 more)

### Community 181 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (25): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+17 more)

### Community 182 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 183 - "activity-runs.ts"
Cohesion: 0.12
Nodes (22): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivitySummary, Category, categoryOf() (+14 more)

### Community 184 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 185 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 186 - "live-dictation-benchmark.ts"
Cohesion: 0.13
Nodes (19): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+11 more)

### Community 187 - "ManagerAttachment"
Cohesion: 0.15
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 188 - "session-transcript.ts"
Cohesion: 0.14
Nodes (21): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), carrySnapshotTranscripts(), currentSessionEventSequence(), projectSessionResponse(), rememberSessionResponse(), responseSequences (+13 more)

### Community 189 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 190 - "HubSignal"
Cohesion: 0.10
Nodes (20): EventFeed, EventHeader, EventUpgradeError, unauthorized, HubSignal, catalog, opened, oracle (+12 more)

### Community 191 - "ChatMessage"
Cohesion: 0.10
Nodes (17): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief, StoredSession, ChatMessage, TranscriptWindow (+9 more)

### Community 192 - "session-categories.ts"
Cohesion: 0.18
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 193 - "transcription-model-routes.test.ts"
Cohesion: 0.11
Nodes (16): TranscriptionModelsSource, apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode() (+8 more)

### Community 194 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 195 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 196 - "sent-message.ts"
Cohesion: 0.14
Nodes (17): CopyTextButton(), copy(), copyText(), copyWithSelection(), UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength (+9 more)

### Community 197 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 198 - "WindowProbe"
Cohesion: 0.12
Nodes (14): Anchor, NSPoint, WindowProbe, View, Receiver, Bool, Int, NSEvent (+6 more)

### Community 199 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 200 - "service.ts"
Cohesion: 0.14
Nodes (10): HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget, HOST_TELEMETRY_INVALID_CODE, HostMinuteAggregate, HostProcesses (+2 more)

### Community 201 - "SessionCategoryStore"
Cohesion: 0.22
Nodes (7): enableSchedulerTools(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 202 - "session-category-routes.ts"
Cohesion: 0.09
Nodes (15): createSchema, deleteSchema, keys(), moveSchema, name, paramsSchema, parse(), registerSessionCategoryRoutes() (+7 more)

### Community 203 - "use-session-categories.ts"
Cohesion: 0.14
Nodes (21): CategoryState, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange() (+13 more)

### Community 204 - "LocalDocumentRenderer"
Cohesion: 0.15
Nodes (13): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Never, Task (+5 more)

### Community 205 - "phone-login.ts"
Cohesion: 0.10
Nodes (18): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+10 more)

### Community 206 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 207 - "SessionKnowledgeStore"
Cohesion: 0.21
Nodes (4): bindingKey(), SessionKnowledgeStore, stateWithMetadata(), SessionKnowledgeBinding

### Community 208 - "SessionRuntimeInfo"
Cohesion: 0.12
Nodes (13): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+5 more)

### Community 209 - "ActivityRow.tsx"
Cohesion: 0.23
Nodes (17): ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+9 more)

### Community 210 - "remote.ts"
Cohesion: 0.14
Nodes (14): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HOST_TELEMETRY_MAX_QUEUE_BYTES (+6 more)

### Community 211 - "use-markdown-document.ts"
Cohesion: 0.19
Nodes (16): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+8 more)

### Community 212 - "renderer.ts"
Cohesion: 0.15
Nodes (11): render, scope, DocumentRenderEvent, documentRenderEvents(), createWorkerRenderer(), RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 213 - ".applyProfile"
Cohesion: 0.19
Nodes (11): Additional, .detail, Profile, .connectionName, .connectionTitle, ProfileForm, ProfileSettings, .body (+3 more)

### Community 214 - "OracleConversation"
Cohesion: 0.13
Nodes (13): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, MacReplySpeaker, .body (+5 more)

### Community 215 - "sign-in-expired.pw.ts"
Cohesion: 0.14
Nodes (11): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid, desktop (+3 more)

### Community 216 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 217 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 218 - "ManagerStructuredMemoryStore"
Cohesion: 0.28
Nodes (5): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 219 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 220 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 221 - "phone-login-issuer.test.ts"
Cohesion: 0.12
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 222 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 223 - "DictationConnection"
Cohesion: 0.29
Nodes (3): DictationConnection, errorMessage(), DictationFinalReason

### Community 224 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 226 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 227 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 228 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 229 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 230 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 231 - "SettingsProfileSnapshot"
Cohesion: 0.19
Nodes (8): profile(), profileStore(), SettingsProfileStore, directories, store(), SettingsProfileSnapshot, validateSettingsImport(), SettingsProfileTransport

### Community 232 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 233 - "DraftArchive"
Cohesion: 0.22
Nodes (12): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+4 more)

### Community 234 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 235 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 236 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 237 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 238 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 239 - "ActivityDetails.tsx"
Cohesion: 0.23
Nodes (15): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+7 more)

### Community 240 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 241 - ".sessionButton"
Cohesion: 0.18
Nodes (13): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+5 more)

### Community 242 - "Focus"
Cohesion: 0.14
Nodes (16): Focus, oracle, search, session, side, Inspector, .body, .layout (+8 more)

### Community 243 - ".webView"
Cohesion: 0.12
Nodes (16): Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+8 more)

### Community 244 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 246 - "alerts.test.ts"
Cohesion: 0.15
Nodes (8): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), HOST_ALERT_COOLDOWN_MS

### Community 248 - "registerSessionKnowledgeRoutes"
Cohesion: 0.24
Nodes (13): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+5 more)

### Community 249 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 250 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 251 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 252 - "pipeline.ts"
Cohesion: 0.19
Nodes (15): partlyHeldRenderer(), documentParts(), documentUrlTransform(), drawSteps(), growable, htmlBlocks, isDiagram(), processor (+7 more)

### Community 253 - "HubMinute"
Cohesion: 0.17
Nodes (12): HubMinute, .date, .id, .valid, Metric, .valid, Bool, Date (+4 more)

### Community 254 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 255 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 256 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 257 - "session-knowledge-routes.ts"
Cohesion: 0.13
Nodes (10): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+2 more)

### Community 258 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 259 - "closed-sessions.ts"
Cohesion: 0.21
Nodes (12): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), markdown (+4 more)

### Community 260 - "EnvironmentValues"
Cohesion: 0.19
Nodes (11): AppearanceScope, EnvironmentValues, .appearanceValues, .v2Avatar, .v2Density, .v2Scheme, ColorScheme, Content (+3 more)

### Community 261 - "AccessBrowser"
Cohesion: 0.24
Nodes (9): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, URL (+1 more)

### Community 262 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 263 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 264 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (13): checkCli(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), loadPhoneLoginIssuer(), preflightPhoneLogin(), provisionPhoneLoginKey() (+5 more)

### Community 266 - "pending-echo.ts"
Cohesion: 0.25
Nodes (10): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 267 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 268 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 269 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 270 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 271 - "use-markdown-document.test.tsx"
Cohesion: 0.18
Nodes (6): drawnInParts(), DocumentRenderer, DocumentRendererContext, components, Reader(), show()

### Community 272 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 273 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 274 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 275 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 276 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxObservation, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 277 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 278 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 279 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 280 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 281 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 282 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 283 - "notification-center.integration.test.ts"
Cohesion: 0.20
Nodes (7): center(), directories, directory(), hub(), now, runtimes, trusted

### Community 285 - "terminal-approval-events.ts"
Cohesion: 0.25
Nodes (10): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning() (+2 more)

### Community 286 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 287 - "CompositionHost"
Cohesion: 0.20
Nodes (10): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, CompositionHost, .body (+2 more)

### Community 288 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 289 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 290 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 291 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 292 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 293 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 294 - ".persist"
Cohesion: 0.24
Nodes (3): pairingStateFor(), SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError

### Community 295 - "pipeline.test.tsx"
Cohesion: 0.24
Nodes (7): documentOpening(), components, drawn(), drawnPage(), fixtures, html(), today()

### Community 296 - "ChatStatusline"
Cohesion: 0.25
Nodes (7): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled

### Community 297 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 298 - "push-notification-service.test.ts"
Cohesion: 0.25
Nodes (5): RFC-8030, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture()

### Community 299 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 300 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 301 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 302 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 303 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 304 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 305 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 306 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 307 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 309 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 310 - "KnowledgeTreeMove"
Cohesion: 0.29
Nodes (7): KnowledgeTreeMove, down, end, home, left, right, up

### Community 312 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 313 - "api-origin.test.ts"
Cohesion: 0.33
Nodes (6): hubOptions(), prefixes, session, trusted, untrusted, readingFixture()

### Community 314 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 316 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 317 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 321 - "manager-tools.test.ts"
Cohesion: 0.33
Nodes (4): claudeModels, computers, copilotModels, interfere()

### Community 322 - "DocumentHeading"
Cohesion: 0.33
Nodes (5): DrawStep, RenderedDocumentTree, MarkdownDocumentView, Progress, DocumentHeading

### Community 323 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 324 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 325 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 326 - ".render"
Cohesion: 0.50
Nodes (3): LocalDocumentRendering, Bool, LocalDocumentRenderer

### Community 327 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.60
Nodes (3): benchmarkState(), now(), openFixture()

### Community 328 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 329 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 330 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2476 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2471 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4343 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **38 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `Prompt`, `String`, `Equatable`, `VoiceDraft`, `Binding`, `Sendable`, `DraftArchive`, `Hub`, `HubSchedule`, `Composer`, `Computer`, `OracleConversation`, `Origin`, `AdminComputer`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `Sendable` to `String`, `Computer`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `Workspace`, `String`, `Profile`, `Notice`, `Computer`, `Origin`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2476 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AgentService` be split into smaller, more focused modules?**
  _Cohesion score 0.026822574871733684 - nodes in this community are weakly interconnected._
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
- `.github/workflows/apple-check.yml`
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
- `apple/iPhone/AgenticRemote.xcodeproj/xcshareddata/xcschemes/AgenticPhoneComposition.xcscheme`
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
- `docs/phone-login.md`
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
