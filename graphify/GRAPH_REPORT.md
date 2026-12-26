# Agentic Remote - Graphify code map

Snapshot: `a018ed48a7931b186a4940ea4396058e41352052c69781e986ba1cb735a0dd88`

Source checkout: `ff94124b76e963893a5fbb2e97335398f6353e5f`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1057 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1057 files · ~1,807,529 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16040 nodes · 46470 edges · 350 communities (296 shown, 36 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3422 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- String
- Desk
- AppWorkspace
- View
- AgentService
- PhoneModel
- Workspace
- SessionDetail
- ProfileSession
- App.tsx
- SessionNavigation.tsx
- KnowledgeBrowser
- ManagerAssistant.tsx
- AgenticKit
- .takeInTranscript
- HubSchedule
- manager-agent.ts
- ReadingDocument
- contracts.ts
- terminal-session.ts
- active-sessions.ts
- sections.tsx
- ClaudeAgentService
- ManagedSession
- Composer
- preview-features.ts
- oracle-voice.ts
- App.test.tsx
- host-telemetry.ts
- workspace-fixtures.ts
- oracle-voice-worker.ts
- VoiceClientControl
- SessionService
- oracle-voice-child.ts
- push-notification-service.ts
- ManagerStore
- OracleVoiceCoordinator
- HubError
- hub-routes.ts
- shared/settings-profile.ts
- Preferences
- agent-service.ts
- BackgroundTaskSnapshot
- client.ts
- ComputerSummary
- manager-tools.ts
- dictation-routes.test.ts
- app.ts
- CopilotSessionLike
- AgentProvider
- sampler.ts
- claude-agent-service.ts
- RemoteNodeClient
- live-dictation-client.ts
- oracle-voice-soak.ts
- dreamer-service.ts
- dreamer-store.ts
- tmux-test-helpers.ts
- notification-classifier.ts
- SpeechModelId
- AdminComputer
- agentic-remote-promotion-monitor
- parakeet-worker.ts
- oracle-voice-benchmark.ts
- TmuxTerminalSessionController
- Binding
- transcription-service.ts
- schedules.ts
- send-matrix.integration.test.ts
- transcription-models.ts
- fake-voice.ts
- workspace-browser.ts
- manager.ts
- UserInputReplyInput
- transcription-engine-config.ts
- oracle-task-store.ts
- ui-locks.pw.ts
- oracle-voice-integration.test.ts
- session-prefetch.ts
- notification-center.ts
- api.ts
- agentic-remote
- parakeet-child.ts
- .sendInternal
- manager-structured-memory-validation.ts
- SchedulerStore
- agent-service.test.ts
- dictation.ts
- ScheduleRun
- PhoneUITests
- cli-canary.ts
- use-live-dictation.ts
- SentHistoryView
- session-knowledge-routes.test.ts
- NewSessionDialog.tsx
- dreamer-planner.ts
- OracleDreamer.tsx
- request
- WebWorkspace
- agentic-remote-gate
- LiveDictationSession
- server/skill-settings.ts
- dreamer-progress.ts
- SchedulerDispatcher
- bundle
- react
- capture-workspace.ts
- mermaid-viewer.pw.ts
- live-dictation-benchmark.ts
- KnowledgeStore
- FakeSessionService
- FakeVoiceEngine
- VoicePlayback
- dependencies
- ASRAsset
- manager-proactive-coordinator.ts
- shell.ts
- VoiceDraft
- LocalDocumentRenderer
- LocalDocumentRenderer
- schedule-recurrence.ts
- devDependencies
- Attachment
- DeviceSpeech
- agentic-remote-promotion-setup
- manager-context.ts
- RemoteVoiceClient
- lib.rs
- background-task-adapter.ts
- response-compression.test.ts
- AppearancePreferences
- ReaderWindow
- session-unread.pw.ts
- terminal-session.test.ts
- config.rs
- recovery-resend-durability.test.ts
- manager-proactive-inbox.ts
- manager-structured-memory.ts
- ComposerEditor
- VoiceSessionError
- session-knowledge-store.ts
- knowledge-tree.ts
- SessionOrderStore
- oracle-voice-security.test.ts
- ManagedAccess
- ComposerTransfer
- node:fs/promises
- oracle-voice-segments.ts
- transcription-model-routes.test.ts
- ChatMessage
- controls.tsx
- Input
- session-reorder.pw.ts
- session-patch-browser.ts
- ScheduleWorktreeService
- user-input-form.ts
- LocalSpeechModel
- startup-phases.test.ts
- speech-model-catalog.ts
- PromptCards.tsx
- RuntimeDialog.tsx
- pipeline.ts
- use-markdown-document.test.tsx
- ASRInventory
- ASRDecoder
- KnowledgeRootEditor
- manager-structured-memory-search.ts
- scripts
- use-markdown-document.ts
- Graphite
- registerSessionKnowledgeRoutes
- session-categories.ts
- SettingsProfileClient
- MermaidDiagram.tsx
- full-gate.test.ts
- ManagerAttachment
- session-reply-durability.test.ts
- compilerOptions
- HubSignal
- speech-model-management.pw.ts
- vite.config.ts
- ManagerStructuredMemoryStore
- use-session-categories.ts
- SessionKnowledgeStore
- .urlSession
- transcript-window.ts
- SessionCategoryStore
- oracle-voice-tickets.ts
- ASRSpeech
- session-store-providers.test.ts
- compilerOptions
- normalizeKnowledgeRelativePath
- LastOpenedSessionStore
- BackgroundTasksDialog.tsx
- ActivityRow.tsx
- sign-in-expired.pw.ts
- phone-login.ts
- compilerOptions
- ManagerProactiveInbox
- speech-model-manager.test.ts
- session-category-routes.ts
- OnlineRecognizer
- markdown-navigation.ts
- MessageTime.tsx
- compilerOptions
- phone-login-issuer.test.ts
- compilerOptions
- recordValue
- ManagerMemory
- ActivityDetails.tsx
- use-session-knowledge-root.ts
- ReaderWorkspace
- ASRTransfer
- PhoneSystemBrowser
- scripts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- BoundedQueue
- FixtureAudio
- ComposerInput
- session-latency-benchmark.ts
- SessionStatus
- dreamer-schedule.ts
- closed-session-sweeper.ts
- session-resource-routes.test.ts
- closed-sessions.ts
- ASRSession
- fake-vad.ts
- package.json
- session-resource-clear.test.ts
- theme-contrast.test.ts
- BackgroundTasksDialog.test.tsx
- pending-echo.ts
- OracleConversation
- Handler
- desktop.json
- background-task-stop.test.ts
- session-scope.test.ts
- speech-model-archive.ts
- HubSafari
- .oxlintrc.json
- settings-local.json
- .observe
- manager-proactive-inbox.test.ts
- .initialize
- fixture.py
- fixture-frontend.ts
- recently-closed.pw.ts
- loadPhoneLoginIssuer
- requireValid
- phone-login.test.ts
- recovery-seed-guards.test.ts
- session-knowledge-store.test.ts
- ActivityRow.test.tsx
- html-preview.ts
- NSObject
- TabSpeech
- DocumentSurface
- isRecord
- SessionAdmissions
- sent-message.ts
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- agent-service-recovery.test.ts
- terminal-approval-events.ts
- Browser
- PromptLoopback
- agent-service-side-question.test.ts
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-admission-lifecycle.test.ts
- session-clear-transcript.test.ts
- bridge.rs
- Phase
- parity_fixture.py
- build-ui-tokens.ts
- recovery-context.ts
- release-publication.test.ts
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- manager-structured-memory-performance.test.ts
- settings.ts
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- activity-details.test.ts
- background-task-adapter.test.ts
- SessionCategoryLifecycle
- worker-handler.ts
- asr-bundle.sh
- BackgroundTaskProjector
- promotion-setup.test.ts
- session-category-store.test.ts
- SessionKnowledgeLifecycle
- MemoryStorage
- document-bundle.sh
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- TranscriptBuilder
- message
- version-policy.test.ts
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
1. `AppWorkspace()` - 484 edges
2. `Workspace` - 403 edges
3. `AgentService` - 376 edges
4. `SessionDetail` - 363 edges
5. `SessionStore` - 242 edges
6. `ManagedSession` - 204 edges
7. `buildApp()` - 182 edges
8. `Desk` - 152 edges
9. `Hub` - 149 edges
10. `ClaudeAgentService` - 145 edges

## Surprising Connections (you probably didn't know these)
- `make()` --indirect_call--> `reader()`  [INFERRED]
  server/host-telemetry/transport.test.ts → shared/transcript-window.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `AcceptedSdkReply` --references--> `SessionDetail`  [EXTRACTED]
  server/agent-service.ts → shared/contracts.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (350 total, 36 thin omitted)

### Community 0 - "String"
Cohesion: 0.01
Nodes (291): V2Accent, agentic, ember, ocean, rose, teal, violet, File (+283 more)

### Community 1 - "Desk"
Cohesion: 0.02
Nodes (174): Additional, App, Edge, reader, sidebar, Geometry, Mode, docked (+166 more)

### Community 2 - "AppWorkspace"
Cohesion: 0.02
Nodes (278): composer(), terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), askSession(), cancelBackgroundTask(), cancelSession(), clearConversation() (+270 more)

### Community 3 - "View"
Cohesion: 0.01
Nodes (225): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, dismiss (+217 more)

### Community 4 - "AgentService"
Cohesion: 0.03
Nodes (23): agentMode(), AgentService, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), isUncertainDelivery(), lifecycleRefusal(), relaunchRuntime(), removeCopilotSessionFiles() (+15 more)

### Community 5 - "PhoneModel"
Cohesion: 0.01
Nodes (191): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, .pages, Conversation, .body (+183 more)

### Community 6 - "Workspace"
Cohesion: 0.02
Nodes (139): AnyObject, Target, .canAdminister, .browserOnly, SignedChannel, Bool, Target, .canMarkUnread (+131 more)

### Community 7 - "SessionDetail"
Cohesion: 0.02
Nodes (107): fixture(), restart(), fixture(), connect(), createStore(), deferred(), disk, enqueue() (+99 more)

### Community 8 - "ProfileSession"
Cohesion: 0.02
Nodes (162): DevTunnel, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription, .description (+154 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (160): isManagerEvent(), executeCommand(), listWorkspace(), renameSession(), searchWorkspace(), SessionListing, ActivityRowStates, persistComposerDrafts() (+152 more)

### Community 10 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (124): DEFAULT_SESSION_PROVIDER, saveSessionOrderLane(), handleDragEnd(), AttachmentStrip(), Composer(), QueuedPromptList(), DeliveryWaitLine(), QueueHoldAction (+116 more)

### Community 11 - "KnowledgeBrowser"
Cohesion: 0.03
Nodes (100): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+92 more)

### Community 12 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (123): automaticTurns(), DICTATION_OWNER_CHANGED_MESSAGE, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+115 more)

### Community 13 - "AgenticKit"
Cohesion: 0.02
Nodes (86): AgenticKit, AppKit, AgenticPhoneApp, .body, Scene, LocalDocument, html, mermaid (+78 more)

### Community 14 - ".takeInTranscript"
Cohesion: 0.03
Nodes (96): activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind(), activityResult(), afterKey() (+88 more)

### Community 15 - "HubSchedule"
Cohesion: 0.03
Nodes (107): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+99 more)

### Community 16 - "manager-agent.ts"
Cohesion: 0.03
Nodes (47): automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending(), isQueued() (+39 more)

### Community 17 - "ReadingDocument"
Cohesion: 0.02
Nodes (114): KnowledgeRoot, AttributedString, Self, Block, Heading, Kind, addition, context (+106 more)

### Community 18 - "contracts.ts"
Cohesion: 0.03
Nodes (109): conversation, directories, hub, transcription, ComputerManagerEvents, connections, fixture(), managers (+101 more)

### Community 19 - "terminal-session.ts"
Cohesion: 0.03
Nodes (146): sessionInUseQueueMessage(), TerminalPlanDelivery, activeBottomFrame(), ansiSequence, BackgroundShellsEvidence, boxedComposerFrame(), captureBeforeDeadline(), captureTerminal() (+138 more)

### Community 20 - "active-sessions.ts"
Cohesion: 0.03
Nodes (105): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+97 more)

### Community 21 - "sections.tsx"
Cohesion: 0.03
Nodes (114): PushDeviceSummary, AppearanceSetting, claimPushDevice(), deleteKnowledgeRoot(), deletePushSubscription(), enrollPushDevice(), getHubHealth(), getManager() (+106 more)

### Community 22 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (30): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+22 more)

### Community 23 - "ManagedSession"
Cohesion: 0.05
Nodes (28): ClientPresence, PRESENCE_TTL_MS, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer (+20 more)

### Community 24 - "Composer"
Cohesion: 0.02
Nodes (101): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+93 more)

### Community 25 - "preview-features.ts"
Cohesion: 0.04
Nodes (90): hub(), AppVersion, closedSessionExpiresAt(), defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+82 more)

### Community 26 - "oracle-voice.ts"
Cohesion: 0.03
Nodes (98): apps, directories, sendNodeVoiceOutput(), OracleVoiceManager, VoiceEngineSession, limits(), outputBytes(), playbackSequence() (+90 more)

### Community 27 - "App.test.tsx"
Cohesion: 0.02
Nodes (97): addComputer(), addKnowledgeRoot(), bootstrapSessionOrder(), checkHubSignIn(), createOracleVoiceTicket(), fetchLastOpenedSession(), fetchSessionOrder(), fetchSettingsProfile() (+89 more)

### Community 28 - "host-telemetry.ts"
Cohesion: 0.03
Nodes (86): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), bytes() (+78 more)

### Community 29 - "workspace-fixtures.ts"
Cohesion: 0.03
Nodes (73): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, installFakeDictationCapture() (+65 more)

### Community 30 - "oracle-voice-worker.ts"
Cohesion: 0.04
Nodes (49): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+41 more)

### Community 31 - "VoiceClientControl"
Cohesion: 0.03
Nodes (38): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+30 more)

### Community 32 - "SessionService"
Cohesion: 0.03
Nodes (12): nodeVoiceCapabilities(), registerNodeRoutes(), owns(), ProviderSessionService, readServiceResources(), readSessionSkills(), dispatchConfirmedQueuedPromptOnOwner(), SessionService (+4 more)

### Community 33 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (57): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+49 more)

### Community 34 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (62): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+54 more)

### Community 35 - "ManagerStore"
Cohesion: 0.04
Nodes (46): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+38 more)

### Community 36 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (38): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+30 more)

### Community 37 - "HubError"
Cohesion: 0.02
Nodes (94): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+86 more)

### Community 38 - "hub-routes.ts"
Cohesion: 0.02
Nodes (102): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), outdatedNode(), keepEventSocketAlive(), pairedNode() (+94 more)

### Community 39 - "shared/settings-profile.ts"
Cohesion: 0.04
Nodes (81): WorkspaceFixtureState, profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+73 more)

### Community 40 - "Preferences"
Cohesion: 0.03
Nodes (87): .line, HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort (+79 more)

### Community 41 - "agent-service.ts"
Cohesion: 0.03
Nodes (90): AcceptedSdkReply, ActivePrompt, ActivityToolStart, AgentServiceEvents, commandShortcut(), ContextTier, CopilotClientLike, createContextEstimate() (+82 more)

### Community 42 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (53): SdkBackgroundTaskSync, snapshot(), backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+45 more)

### Community 43 - "client.ts"
Cohesion: 0.05
Nodes (37): ManagerClientDefaults, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities() (+29 more)

### Community 44 - "ComputerSummary"
Cohesion: 0.05
Nodes (66): initializeAudioOwners(), LegacyAudioOwners, DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason() (+58 more)

### Community 45 - "manager-tools.ts"
Cohesion: 0.04
Nodes (53): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+45 more)

### Community 46 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (52): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+44 more)

### Community 47 - "app.ts"
Cohesion: 0.04
Nodes (64): BrowserTestSessionService, event(), root, serve(), work, runtime(), buildApp(), BuildAppOptions (+56 more)

### Community 48 - "CopilotSessionLike"
Cohesion: 0.03
Nodes (59): CopilotSessionLike, at(), Catalog, deferred(), fixture(), fixtures, listed(), releases (+51 more)

### Community 49 - "AgentProvider"
Cohesion: 0.04
Nodes (58): CreationRuntime, ClaudeSdk, awaitTermination(), LaunchCreations, apps, directories, sdkOnlyCopilot(), services (+50 more)

### Community 50 - "sampler.ts"
Cohesion: 0.05
Nodes (62): hubOptions(), prefixes, session, trusted, untrusted, counter(), counterDelta(), CpuCounters (+54 more)

### Community 51 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (67): ActiveClaudeQuery, AuthStatusRunner, ClaudeAgentServiceEvents, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation (+59 more)

### Community 52 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (17): RemoteResync, RemoteSessionRead, RemoteNodeClient, RemoteNodeVerificationError, requestBytes(), InvalidRemoteNodeIdentityError, RemoteNodeCapabilityError, RemoteNodeRequestError (+9 more)

### Community 53 - "live-dictation-client.ts"
Cohesion: 0.04
Nodes (38): Inbox, rawText(), PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_LIMITS, DictationClientMessage (+30 more)

### Community 54 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 55 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (39): activeDreamerMemoryIds(), DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, DreamerProgressLimits, dispatchSchema, parse(), planSchema (+31 more)

### Community 56 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (49): DreamerHistoryEntry, validateDreamerTimeZone(), assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS (+41 more)

### Community 57 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (71): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), startAgentAfterClear(), exec (+63 more)

### Community 58 - "notification-classifier.ts"
Cohesion: 0.05
Nodes (45): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+37 more)

### Community 59 - "SpeechModelId"
Cohesion: 0.06
Nodes (40): SPEECH_MODEL_ASSETS, SpeechModelAsset, SpeechModelLocation, DownloadCancellation, DownloadError, DownloadFailure, DownloadFile, exclusiveFile() (+32 more)

### Community 60 - "AdminComputer"
Cohesion: 0.05
Nodes (55): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+47 more)

### Community 61 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 62 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (32): InstantChild, main(), ParakeetChildOptions, abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS (+24 more)

### Community 63 - "oracle-voice-benchmark.ts"
Cohesion: 0.04
Nodes (71): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions, clockTicksPerSecond(), CorpusFixture (+63 more)

### Community 64 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (34): afterExit(), awaitingRelaunch(), configuredRuntime(), copilotCommand(), FormReplyDeadlineError, formReplyExpired(), formReplyRefused(), hasClippedTerminalFormTabs() (+26 more)

### Community 65 - "Binding"
Cohesion: 0.04
Nodes (63): Binding, OracleAction, backend, confirm, edit, remove, Bool, Decision (+55 more)

### Community 66 - "transcription-service.ts"
Cohesion: 0.05
Nodes (44): collect(), DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation, ParakeetDecoder (+36 more)

### Community 67 - "schedules.ts"
Cohesion: 0.05
Nodes (67): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+59 more)

### Community 68 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (63): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes, foregroundLifecycleTypes (+55 more)

### Community 69 - "transcription-models.ts"
Cohesion: 0.04
Nodes (63): DictationCapabilities, BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema (+55 more)

### Community 70 - "fake-voice.ts"
Cohesion: 0.05
Nodes (18): ActiveBackendSession, beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance (+10 more)

### Community 71 - "workspace-browser.ts"
Cohesion: 0.06
Nodes (54): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+46 more)

### Community 72 - "manager.ts"
Cohesion: 0.05
Nodes (30): FakeManager, FakeVoiceState, ProactiveManager, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError() (+22 more)

### Community 73 - "UserInputReplyInput"
Cohesion: 0.05
Nodes (16): PendingUserInputTracker, persistedFormAnswer(), TerminalFormContinuation, terminalRefusedText(), fixtures, recoverAndSeed(), releases, sdkRecoveryService() (+8 more)

### Community 74 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (55): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+47 more)

### Community 75 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 76 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (40): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+32 more)

### Community 77 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (31): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+23 more)

### Community 78 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (48): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler (+40 more)

### Community 79 - "notification-center.ts"
Cohesion: 0.06
Nodes (37): booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity, kind (+29 more)

### Community 80 - "api.ts"
Cohesion: 0.06
Nodes (55): AddKnowledgeRootInput, LastOpenedSessionInput, LastOpenedSessionResponse, ManagedSessionMcpServersSnapshot, ManagedSessionSkillsSnapshot, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary (+47 more)

### Community 81 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 82 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (41): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+33 more)

### Community 83 - ".sendInternal"
Cohesion: 0.06
Nodes (51): deliveredTextDigest(), terminalComposerUnreadable(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued() (+43 more)

### Community 84 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 85 - "SchedulerStore"
Cohesion: 0.10
Nodes (12): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest() (+4 more)

### Community 86 - "agent-service.test.ts"
Cohesion: 0.06
Nodes (28): terminalFormSteps(), agentStartedOutOfWindow(), busyTerminal(), closableService(), configurableModel(), DeferredSession, deliveredBehindTurn(), directories (+20 more)

### Community 87 - "dictation.ts"
Cohesion: 0.08
Nodes (29): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHost (+21 more)

### Community 88 - "ScheduleRun"
Cohesion: 0.09
Nodes (23): provenance(), SessionScheduleLauncher, NoopScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS (+15 more)

### Community 89 - "PhoneUITests"
Cohesion: 0.08
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 90 - "cli-canary.ts"
Cohesion: 0.07
Nodes (32): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+24 more)

### Community 91 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (30): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+22 more)

### Community 92 - "SentHistoryView"
Cohesion: 0.06
Nodes (36): SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session, Bool, Int (+28 more)

### Community 93 - "session-knowledge-routes.test.ts"
Cohesion: 0.06
Nodes (21): ServerRole, SessionMetadataLookup, ComputerRegistry, remoteSnapshotFixture(), NodeIdentityStore, directories, disk, FakeManager (+13 more)

### Community 94 - "NewSessionDialog.tsx"
Cohesion: 0.07
Nodes (40): activateSession(), createSession(), listHistory(), reopenInterruptedSession(), startSessionCreation(), startSessionInCategory(), fillStatusRow(), newLaunchId() (+32 more)

### Community 95 - "dreamer-planner.ts"
Cohesion: 0.07
Nodes (34): activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem(), digest() (+26 more)

### Community 96 - "OracleDreamer.tsx"
Cohesion: 0.08
Nodes (37): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), hubSnapshotRequest(), listBackgroundTasks(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request() (+29 more)

### Community 97 - "request"
Cohesion: 0.09
Nodes (38): scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), getProviderRuntimeOptions(), listDirectories(), request(), AddKnowledgeRootDialog(), browse() (+30 more)

### Community 98 - "WebWorkspace"
Cohesion: 0.07
Nodes (31): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Destination (+23 more)

### Community 99 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 100 - "LiveDictationSession"
Cohesion: 0.09
Nodes (10): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), LiveDictationError (+2 more)

### Community 101 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (29): instrument(), builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills() (+21 more)

### Community 102 - "dreamer-progress.ts"
Cohesion: 0.09
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressEntry, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSource (+11 more)

### Community 103 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (5): session(), SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 104 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 105 - "react"
Cohesion: 0.07
Nodes (23): react, listClosedSessions(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason, startingAttachmentReason (+15 more)

### Community 106 - "capture-workspace.ts"
Cohesion: 0.08
Nodes (25): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+17 more)

### Community 107 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 108 - "live-dictation-benchmark.ts"
Cohesion: 0.09
Nodes (28): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+20 more)

### Community 109 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+7 more)

### Community 111 - "FakeVoiceEngine"
Cohesion: 0.08
Nodes (16): voiceBackend(), FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine (+8 more)

### Community 112 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 113 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 114 - "ASRAsset"
Cohesion: 0.11
Nodes (23): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+15 more)

### Community 115 - "manager-proactive-coordinator.ts"
Cohesion: 0.11
Nodes (14): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle, directories (+6 more)

### Community 116 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 117 - "VoiceDraft"
Cohesion: 0.12
Nodes (25): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration (+17 more)

### Community 118 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 119 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 120 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 121 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 122 - "Attachment"
Cohesion: 0.10
Nodes (23): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+15 more)

### Community 123 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 124 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 125 - "manager-context.ts"
Cohesion: 0.11
Nodes (31): DreamerProgressSnapshot, DreamerProgressView, ManagerAgentOptions, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines() (+23 more)

### Community 126 - "RemoteVoiceClient"
Cohesion: 0.12
Nodes (17): NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, RemoteNodeRedirectError, closeReason(), exactArrayBuffer() (+9 more)

### Community 127 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 128 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (36): attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), booleanValue(), CopilotClientTaskInfo, CopilotClientTaskProgress, CopilotTasksApi, copyTask() (+28 more)

### Community 129 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 130 - "AppearancePreferences"
Cohesion: 0.08
Nodes (26): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+18 more)

### Community 131 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 132 - "session-unread.pw.ts"
Cohesion: 0.07
Nodes (23): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+15 more)

### Community 133 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (26): parseTerminalUpdateNotice(), bracketedTabPane, clearFixture(), desktopInstallPane, directories, downloadedUpdateFooter, execFileAsync, folderTrustPane (+18 more)

### Community 134 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 135 - "recovery-resend-durability.test.ts"
Cohesion: 0.08
Nodes (15): directories, disk, fixture(), gate(), gates, httpBoundary(), initialize(), PublicSessionValue (+7 more)

### Community 136 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 137 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (29): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+21 more)

### Community 138 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 139 - "VoiceSessionError"
Cohesion: 0.19
Nodes (4): asSessionError(), disconnectCause(), EngineVoiceBackendSession, VoiceSessionError

### Community 140 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (28): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+20 more)

### Community 141 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeBasePathFor(), loadKnowledgeChain(), loadKnowledgeFolder() (+23 more)

### Community 142 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 143 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (20): FakeVoiceEngineCall, SocketMessage, apps, config, configFixture(), connect(), Inbox, issueTicket() (+12 more)

### Community 144 - "ManagedAccess"
Cohesion: 0.14
Nodes (18): AuthenticationMethod, Grant, ManagedAccess, ManagedAuthorization, Registration, Resource, Server, Bool (+10 more)

### Community 145 - "ComposerTransfer"
Cohesion: 0.14
Nodes (23): AttachmentButton, .body, .oracle, BinaryPreview, .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing (+15 more)

### Community 146 - "node:fs/promises"
Cohesion: 0.07
Nodes (17): directories, actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+9 more)

### Community 147 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 148 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (17): performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode() (+9 more)

### Community 149 - "ChatMessage"
Cohesion: 0.11
Nodes (26): ChatMessage, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode, ActivitySummary (+18 more)

### Community 150 - "controls.tsx"
Cohesion: 0.12
Nodes (29): validateSessionDirectory(), shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding(), bindingLabel(), capturableCode(), capturableCodes (+21 more)

### Community 151 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 152 - "session-reorder.pw.ts"
Cohesion: 0.07
Nodes (20): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+12 more)

### Community 153 - "session-patch-browser.ts"
Cohesion: 0.11
Nodes (28): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), open() (+20 more)

### Community 154 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 155 - "user-input-form.ts"
Cohesion: 0.12
Nodes (29): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+21 more)

### Community 156 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 157 - "startup-phases.test.ts"
Cohesion: 0.10
Nodes (17): phases, port, app(), directories, headers, launcher, createStartupPhases(), silentStartupPhases (+9 more)

### Community 158 - "speech-model-catalog.ts"
Cohesion: 0.11
Nodes (18): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+10 more)

### Community 159 - "PromptCards.tsx"
Cohesion: 0.12
Nodes (22): UserInputField, PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question (+14 more)

### Community 160 - "RuntimeDialog.tsx"
Cohesion: 0.13
Nodes (24): appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), configureRuntime(), getRuntimeOptions(), isRuntimeReasoningEffort(), baseSettings(), ChangePlan (+16 more)

### Community 161 - "pipeline.ts"
Cohesion: 0.13
Nodes (24): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+16 more)

### Community 162 - "use-markdown-document.test.tsx"
Cohesion: 0.11
Nodes (12): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker, synchronousRenderer, FakeWorker (+4 more)

### Community 163 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 164 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 165 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (23): Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor, .browser (+15 more)

### Community 166 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord(), ManagerStructuredMemoryFormattedContext (+15 more)

### Community 167 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 168 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (20): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+12 more)

### Community 169 - "Graphite"
Cohesion: 0.08
Nodes (25): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+17 more)

### Community 170 - "registerSessionKnowledgeRoutes"
Cohesion: 0.14
Nodes (21): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors() (+13 more)

### Community 171 - "session-categories.ts"
Cohesion: 0.18
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 172 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 173 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 174 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 175 - "ManagerAttachment"
Cohesion: 0.17
Nodes (14): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+6 more)

### Community 176 - "session-reply-durability.test.ts"
Cohesion: 0.14
Nodes (20): answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), copilotFixture(), copilotRequest() (+12 more)

### Community 177 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 178 - "HubSignal"
Cohesion: 0.11
Nodes (19): EventFeed, EventHeader, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster (+11 more)

### Community 179 - "speech-model-management.pw.ts"
Cohesion: 0.12
Nodes (14): RFC-9110, ENVIRONMENT, choiceSchema, readSpeechModelChoice(), SpeechModelChoice, speechModelChoiceFile(), roots, writeSpeechModelChoice() (+6 more)

### Community 180 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 181 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (5): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 182 - "use-session-categories.ts"
Cohesion: 0.14
Nodes (21): CategoryState, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange() (+13 more)

### Community 183 - "SessionKnowledgeStore"
Cohesion: 0.20
Nodes (5): bindingKey(), nextBindingRevision(), SessionKnowledgeConflictError, SessionKnowledgeStore, SessionKnowledgeBinding

### Community 184 - ".urlSession"
Cohesion: 0.12
Nodes (19): opened, Connection, direct, signed, Policy, desktop, phone, reader (+11 more)

### Community 185 - "transcript-window.ts"
Cohesion: 0.18
Nodes (14): carriedBefore(), pageTranscript(), pageWholeSession(), reader(), row(), TRANSCRIPT_WINDOW, transcriptMoved(), transcriptOf() (+6 more)

### Community 186 - "SessionCategoryStore"
Cohesion: 0.24
Nodes (6): enableSchedulerTools(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 187 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 188 - "ASRSpeech"
Cohesion: 0.14
Nodes (12): selectedSpeechSource(), ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale (+4 more)

### Community 189 - "session-store-providers.test.ts"
Cohesion: 0.12
Nodes (11): claude(), clearFixture(), copilot(), disk, event(), fixture(), fixtures, releases (+3 more)

### Community 190 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 191 - "normalizeKnowledgeRelativePath"
Cohesion: 0.18
Nodes (17): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), slashPath() (+9 more)

### Community 192 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 193 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 194 - "ActivityRow.tsx"
Cohesion: 0.26
Nodes (15): ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration(), activityDurationText() (+7 more)

### Community 195 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 196 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 197 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 198 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 199 - "speech-model-manager.test.ts"
Cohesion: 0.15
Nodes (10): ParakeetWorkerState, LocalTranscriptionModelsOptions, speechModelPaths, SpeechWorker, dataDirectory(), decodeWith(), FakeWorker, harness() (+2 more)

### Community 200 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 201 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 202 - "markdown-navigation.ts"
Cohesion: 0.19
Nodes (18): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+10 more)

### Community 203 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 204 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 205 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 206 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 207 - "recordValue"
Cohesion: 0.19
Nodes (19): addActivity(), boundedText(), errorValue(), normalizeBackgroundTask(), normalizeBackgroundTaskStatus(), notificationKind(), numberValue(), parsedValue() (+11 more)

### Community 208 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 209 - "ActivityDetails.tsx"
Cohesion: 0.22
Nodes (16): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+8 more)

### Community 210 - "use-session-knowledge-root.ts"
Cohesion: 0.18
Nodes (12): getSessionKnowledgeRoot(), requestSessionKnowledgeRoot(), SessionKnowledgeRequestError, updateSessionKnowledgeRoot(), binding, bindingKey(), knowledgePositionForBinding(), SessionIdentity (+4 more)

### Community 211 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 212 - "ASRTransfer"
Cohesion: 0.14
Nodes (16): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+8 more)

### Community 213 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 214 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 215 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), credential(), denyOnly (+8 more)

### Community 216 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 217 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 218 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 219 - "ComposerInput"
Cohesion: 0.17
Nodes (10): ComposerInput, DraftEditor, CGSize, Color, Int, ProposedViewSize, Range, UITextView (+2 more)

### Community 220 - "session-latency-benchmark.ts"
Cohesion: 0.24
Nodes (16): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+8 more)

### Community 221 - "SessionStatus"
Cohesion: 0.16
Nodes (12): TerminalPermissionReplyState, Seen, PersistedCursor, NotificationCursor, Row, SdkRestartRecovery, FinishedSession, SessionUnreadTracker (+4 more)

### Community 222 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (15): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+7 more)

### Community 223 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 224 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 225 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 226 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 227 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 228 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 229 - "session-resource-clear.test.ts"
Cohesion: 0.17
Nodes (13): apps, directories, directory(), obstructUploads(), pairedFixture(), providerFixture(), providers, seed() (+5 more)

### Community 230 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 231 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.27
Nodes (11): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+3 more)

### Community 232 - "pending-echo.ts"
Cohesion: 0.24
Nodes (11): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap() (+3 more)

### Community 233 - "OracleConversation"
Cohesion: 0.21
Nodes (7): LocalSpeechOutput, LocalSpeechReply, OracleConversation, .speaking, Bool, Target, UUID

### Community 234 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 235 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 236 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 237 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 238 - "speech-model-archive.ts"
Cohesion: 0.22
Nodes (10): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+2 more)

### Community 239 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 240 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 241 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 242 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 243 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 244 - ".initialize"
Cohesion: 0.22
Nodes (5): initializeManagerStructuredMemory(), isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 245 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 246 - "fixture-frontend.ts"
Cohesion: 0.21
Nodes (7): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), shot()

### Community 247 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 248 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (12): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+4 more)

### Community 249 - "requireValid"
Cohesion: 0.35
Nodes (11): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), publicPoint(), readProfile() (+3 more)

### Community 250 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 251 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 252 - "session-knowledge-store.test.ts"
Cohesion: 0.21
Nodes (6): SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 253 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 254 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 255 - "NSObject"
Cohesion: 0.27
Nodes (8): MacReplySpeaker, .body, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance, NSObject

### Community 256 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 257 - "DocumentSurface"
Cohesion: 0.24
Nodes (7): DocumentSurface, Bool, CGFloat, CGSize, LocalDocumentRenderer, Void, WKWebView

### Community 258 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 260 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 261 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 262 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 263 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 264 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 265 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 266 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 267 - "agent-service-recovery.test.ts"
Cohesion: 0.22
Nodes (6): holdProbe(), fixtures, gate(), releases, sdkPermissionEvents(), sdkRecoveryEvents()

### Community 268 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 269 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 270 - "PromptLoopback"
Cohesion: 0.31
Nodes (6): PromptLoopback, Bool, NSXPCConnection, NSXPCListener, Sendable, XPCChecks

### Community 271 - "agent-service-side-question.test.ts"
Cohesion: 0.25
Nodes (7): directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services

### Community 272 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 273 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 274 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 275 - "session-admission-lifecycle.test.ts"
Cohesion: 0.25
Nodes (7): deferred(), disk, enqueue(), fixtures, holdAdmissionWrite(), question(), releases

### Community 276 - "session-clear-transcript.test.ts"
Cohesion: 0.25
Nodes (5): disk, fixtures, gate(), holdTurnWrite(), releases

### Community 277 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 278 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 279 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 280 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 281 - "recovery-context.ts"
Cohesion: 0.39
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 282 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 284 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 286 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 287 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 288 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.38
Nodes (4): benchmarkState(), now(), openFixture(), MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES

### Community 289 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 290 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 291 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 295 - "activity-details.test.ts"
Cohesion: 0.60
Nodes (4): complete(), event(), sessionWithLog(), start()

### Community 296 - "background-task-adapter.test.ts"
Cohesion: 0.40
Nodes (5): MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell()

### Community 298 - "worker-handler.ts"
Cohesion: 0.47
Nodes (4): render, scope, handleRenderRequest(), RenderRequest

### Community 299 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 301 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 302 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 305 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 311 - "message"
Cohesion: 0.67
Nodes (3): message(), sendLikeTheApp(), pasteWarnings()

## Knowledge Gaps
- **2509 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2504 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4398 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `Binding`, `HubError`, `Preferences`, `OracleConversation`, `KnowledgeBrowser`, `HubSchedule`, `SentHistoryView`, `VoiceDraft`, `Composer`, `Attachment`, `AdminComputer`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `String` to `Preferences`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `AgentService` connect `AgentService` to `hub-routes.ts`, `recovery-resend-durability.test.ts`, `SessionDetail`, `UserInputReplyInput`, `workspace-browser.ts`, `.takeInTranscript`, `CopilotSessionLike`, `contracts.ts`, `claude-agent-service.ts`, `agent-service.test.ts`, `ClaudeAgentService`, `transcript-window.ts`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2509 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `String` be split into smaller, more focused modules?**
  _Cohesion score 0.012643281819796662 - nodes in this community are weakly interconnected._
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
