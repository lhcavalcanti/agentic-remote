# Agentic Remote - Graphify code map

Snapshot: `06d69a382ebb1528a0a8876e42973f9949b23449e0f6d7dd18855265e1fea74f`

Source checkout: `3b888fe1465d54b36ca2c298e99f12376b3e2411`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1070 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1070 files · ~1,889,012 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16364 nodes · 48126 edges · 384 communities (329 shown, 40 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3664 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- String
- Workspace
- AppWorkspace
- PhoneModel
- AgentService
- api.ts
- SessionService
- App.tsx
- SessionDetail
- Hub
- remote-node-client.ts
- oracle-voice-child.ts
- SessionNavigation.tsx
- react
- ClaudeAgentService
- ManagedSession
- AgenticKit
- HubSchedule
- ManagerAssistant.tsx
- .takeInTranscript
- hub-routes.ts
- ReadingDocument
- VoiceClientControl
- oracle-voice-routes.ts
- push-notification-service.ts
- NewSession
- notification-classifier.ts
- terminal-session.ts
- OracleVoiceCoordinator
- computer-manager.ts
- CopilotSessionLike
- shared/settings-profile.ts
- Data
- agent-service.ts
- contracts.ts
- client.ts
- DialogFrame.tsx
- Binding
- app.ts
- SpeechModelId
- workspace-fixtures.ts
- active-sessions.ts
- manager-tools.ts
- Desk
- ManagerAgent
- schedules.ts
- pwa.ts
- oracle-voice-security.test.ts
- oracle-voice-soak.ts
- parakeet-worker.ts
- transcription-service.ts
- agentic-remote-promotion-monitor
- BackgroundTask
- oracle-voice-integration.test.ts
- session-store.ts
- shared/audio-owners.ts
- TmuxTerminalSessionController
- manager-agent.ts
- terminal-session.test.ts
- Preferences
- workspace-browser.ts
- .sendInternal
- manager.ts
- tmux-test-helpers.ts
- ManagerStore
- session-knowledge-routes.test.ts
- OracleDreamer.tsx
- oracle-task-store.ts
- ScheduleRun
- Composer
- ConnectedSweep
- use-live-dictation.ts
- setupWorkspaceFixture
- SchedulerStore
- parakeet-child.ts
- TerminalSessionController
- agentic-remote
- session-prefetch.ts
- Notice
- agent-service.test.ts
- manager-structured-memory-validation.ts
- ASRAsset
- live-dictation-host.test.ts
- fake-voice.ts
- BackgroundTaskSnapshot
- speech-model-downloads.ts
- TunnelProvider
- ProfileSession
- live-dictation-client.ts
- ScheduleForm.tsx
- manager-store.ts
- TranscriptSelection
- live-dictation-session.ts
- transcription-engine-config.ts
- PhoneUITests
- DreamerService
- KnowledgeBrowser
- dreamer-store.ts
- session-categories.ts
- NativeLogins
- oracle-voice-benchmark.ts
- terminal-startup-queue.test.ts
- ResidentVoiceWorker
- RuntimeDialog.tsx
- agentic-remote-gate
- normalizeKnowledgeRelativePath
- SentHistoryView
- BrowserLogin
- session-unread.pw.ts
- recovery-resend-durability.test.ts
- ReadingScope
- dreamer-service.ts
- transcription-models.ts
- VoiceDraft
- oracle-voice.ts
- live-dictation-benchmark.ts
- CopilotClientLike
- dictation-routes.test.ts
- WebWorkspace
- background-task-adapter.ts
- mermaid-viewer.pw.ts
- session-directory.ts
- DreamerStore
- VoicePlayback
- dependencies
- TranscriptRowSource
- PanelLayout
- capture-workspace.ts
- ui-locks.pw.ts
- KnowledgeStore
- shell.ts
- LocalDocument
- devDependencies
- oracle-voice-config.ts
- knowledge-tree.ts
- schedule-recurrence.ts
- ManagedAccess
- DeviceSpeech
- agentic-remote-promotion-setup
- dreamer-planner.ts
- manager-proactive-coordinator.ts
- TranscriptExcerpt
- tmux-socket-routing.test.ts
- dictation.ts
- manager-context.ts
- ComposerEditor
- manager-proactive-inbox.ts
- manager-structured-memory.ts
- ReaderWindow
- BrowserTestSessionService
- TranscriptTextView
- reader.ts
- cli-canary.ts
- EngineVoiceBackendSession
- LoginIssue
- node:fs/promises
- agent-service-event-projection.test.ts
- oracle-voice-segments.ts
- SessionOrderStore
- session-knowledge-store.ts
- .openPreferences
- appChecks
- PhoneComposer
- Input
- KnowledgeRootEditor
- HubError
- manager-structured-memory-search.ts
- service.ts
- sampler.ts
- SessionKnowledgeStore
- Directory
- LocalSpeechModel
- activity-runs.ts
- bottom-notices.pw.ts
- session-patch-browser.ts
- DreamerProgress
- ASRDecoder
- scheduler.test.ts
- dictation/capture.ts
- use-markdown-document.ts
- RemoteVoiceClient
- session-reply-durability.test.ts
- SettingsProfileClient
- Graphite
- compilerOptions
- registerDictationRoutes
- full-gate.test.ts
- ManagerAttachment
- .withFormViewport
- ReadingFiles
- vite.config.ts
- host-telemetry.ts
- ManagerStructuredMemoryStore
- SessionCategoryStore
- ActivityRow.tsx
- oracle-voice-tickets.ts
- session-store-providers.test.ts
- transcription-model-routes.test.ts
- HostSnapshot
- DictationConnection
- ManagerProactiveInbox
- compilerOptions
- LastOpenedSessionStore
- .observe
- phone-login-issuer.ts
- loadPhoneLoginIssuer
- ReaderWorkspace
- ASRSpeech
- Error
- ReadingPlace
- SavedFixture
- phone-login.ts
- compilerOptions
- HostTelemetrySampler
- session-category-routes.ts
- OnlineRecognizer
- use-oracle-settings.ts
- markdown-navigation.ts
- MermaidDiagram.tsx
- HostMonitorView.test.tsx
- MessageTime.tsx
- HubSignal
- LocalDocumentRenderer
- PhoneSystemBrowser
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- terminal-approval-events.ts
- LocalDocumentRenderer
- .webView
- scripts
- dreamer-schedule.ts
- oracle-status.test.ts
- promotion-monitor.test.ts
- ActivityDetails.tsx
- copyText
- BoundedQueue
- OracleAction
- FixtureAudio
- MainWindow
- phone-login.test.ts
- session-reorder.pw.ts
- session-latency-benchmark.ts
- pipeline.ts
- renderer.test.ts
- use-markdown-document.test.tsx
- .webView
- closed-session-sweeper.ts
- registerSessionKnowledgeRoutes
- session-resource-routes.test.ts
- closed-sessions.ts
- pipeline.test.tsx
- ASRSession
- fake-vad.ts
- package.json
- oracle-voice-assets.test.ts
- session-knowledge-routes.ts
- theme-contrast.test.ts
- Handler
- recordValue
- background-task-stop.test.ts
- response-compression.test.ts
- LargeSessionService
- session-scope.test.ts
- KnowledgeTreeMove
- .chooseProfile
- HubSafari
- .oxlintrc.json
- manager-proactive-inbox.test.ts
- terminal-send-uncertainty.test.ts
- pending-echo.ts
- TableGrid
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- .initialize
- recovery-seed-guards.test.ts
- html-preview.ts
- OracleConversation
- Failure
- DeviceLoginVault
- composer_extras_fixture.py
- TabSpeech
- .fetch
- ScheduleNotificationService
- SessionAdmissions
- session-enqueue-clear.test.ts
- tmux-errors.test.ts
- ActivityRow.test.tsx
- sent-message.ts
- ProfileError
- Result
- connected_fixture.py
- phone_fixture.py
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- Preview
- KnowledgeCatalogKey
- NSView
- TableCell
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-knowledge-store.test.ts
- session-store-durability.test.ts
- UserInputFieldControl
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- session-list-announcements.test.ts
- TranscriptFragment
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- ManagerSdkClient
- manager-structured-memory-performance.test.ts
- session-order-routes.test.ts
- DocumentViewControls.tsx
- .init
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- use-foreground-handoff.ts
- asr-bundle.sh
- PreviewDeadline
- Composer
- server/index.ts
- promotion-setup.test.ts
- session-category-store.test.ts
- document-bundle.sh
- EventAccess
- storedProvider
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- .willOpenMenu
- simulator-relaunch.sh
- version-policy.test.ts
- tsconfig.json
- document-check.sh
- verify.sh
- local_speech_fixture.py
- relaunch.sh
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
- external-link.test.ts

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 500 edges
2. `Workspace` - 411 edges
3. `AgentService` - 388 edges
4. `SessionDetail` - 366 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 205 edges
7. `buildApp()` - 183 edges
8. `Hub` - 167 edges
9. `Desk` - 154 edges
10. `ClaudeAgentService` - 145 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `FakeVoiceState` --references--> `ManagerMessage`  [EXTRACTED]
  e2e/fixtures/fake-voice.ts → shared/manager.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (384 total, 40 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (281): Action, Additional, LocalSpeechReply, Target, ReadingRow, .duration, .failed, .message (+273 more)

### Community 1 - "String"
Cohesion: 0.01
Nodes (251): OracleAvatar, orbit, pixel, CGFloat, TextDensity, compact, large, standard (+243 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (164): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+156 more)

### Community 3 - "AppWorkspace"
Cohesion: 0.02
Nodes (273): terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), submissionReceiptFromError(), deleteSession(), reorderQueuedPrompts(), saveSessionHidden() (+265 more)

### Community 4 - "PhoneModel"
Cohesion: 0.02
Nodes (188): DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription (+180 more)

### Community 5 - "AgentService"
Cohesion: 0.03
Nodes (20): agentMode(), AgentService, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), lifecycleRefusal(), relaunchRuntime(), RuntimeConfigurationError, sessionInUseConflictMessage() (+12 more)

### Community 6 - "api.ts"
Cohesion: 0.02
Nodes (207): dropSchema, CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause, AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput (+199 more)

### Community 7 - "SessionService"
Cohesion: 0.02
Nodes (48): AgentServiceEvents, ClaudeAgentServiceEvents, updateComputerForLaunchIdentity(), ClaudeFakeSessionService, directories, FakeSessionService, openNodeVoiceSocket(), routingFixture() (+40 more)

### Community 8 - "App.tsx"
Cohesion: 0.02
Nodes (189): hasActiveBackgroundTasks(), hasForegroundTurn(), hasRunningBackgroundAgent(), SessionOpen, eventReconnectDelay(), isManagerEvent(), notificationAllowed(), ScheduleShellNotifier (+181 more)

### Community 9 - "SessionDetail"
Cohesion: 0.03
Nodes (67): complete(), event(), sessionWithLog(), start(), connect(), createStore(), deferred(), disk (+59 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (125): opened, Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel (+117 more)

### Community 11 - "remote-node-client.ts"
Cohesion: 0.02
Nodes (93): ComputerManagerEvents, RemoteResync, RemoteSessionRead, directories, disk, DurableRegisteredComputer, LegacyRegisteredComputer, LegacyRegistryState (+85 more)

### Community 12 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (84): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+76 more)

### Community 13 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (132): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), DEFAULT_SESSION_PROVIDER, activateSession(), createSession(), listHistory(), closeNewSession(), handleDragEnd() (+124 more)

### Community 14 - "react"
Cohesion: 0.03
Nodes (95): react, hub(), AppVersion, PushDeviceSummary, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags (+87 more)

### Community 15 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (30): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+22 more)

### Community 16 - "ManagedSession"
Cohesion: 0.05
Nodes (37): initializeAudioOwners(), LegacyAudioOwners, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer (+29 more)

### Community 17 - "AgenticKit"
Cohesion: 0.03
Nodes (43): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, selectedSpeechSource(), PhoneLogin (+35 more)

### Community 18 - "HubSchedule"
Cohesion: 0.03
Nodes (95): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+87 more)

### Community 19 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (108): automaticTurns(), MessageRole, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+100 more)

### Community 20 - ".takeInTranscript"
Cohesion: 0.04
Nodes (66): activityKind(), activityResult(), afterKey(), attachedWork(), backgroundShellsEvidence(), candidateMessage(), contextChangedInEvents(), createPendingUserInputTracker() (+58 more)

### Community 21 - "hub-routes.ts"
Cohesion: 0.02
Nodes (112): activityDetailsUnavailable(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), FileUploadError, registerFileUploadRoutes(), SessionParams, addComputerSchema (+104 more)

### Community 22 - "ReadingDocument"
Cohesion: 0.03
Nodes (101): AttributedString, Self, Kind, addition, context, deletion, header, hunk (+93 more)

### Community 23 - "VoiceClientControl"
Cohesion: 0.03
Nodes (38): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+30 more)

### Community 24 - "oracle-voice-routes.ts"
Cohesion: 0.03
Nodes (78): ActiveBackendSession, nodeVoiceCapabilities(), OracleVoiceManager, limits(), outputBytes(), playbackSequence(), availableCapabilities(), backendOutputBytes() (+70 more)

### Community 25 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (64): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+56 more)

### Community 26 - "NewSession"
Cohesion: 0.03
Nodes (92): dismiss, Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer (+84 more)

### Community 27 - "notification-classifier.ts"
Cohesion: 0.04
Nodes (70): computer, observe(), snapshot(), start, sustained(), center(), directories, directory() (+62 more)

### Community 28 - "terminal-session.ts"
Cohesion: 0.03
Nodes (114): deliveredTextDigest(), TerminalPlanDelivery, ansiSequence, asDrawn(), BackgroundShellsEvidence, boxedComposerFrame(), captureTerminal(), compactComposer() (+106 more)

### Community 29 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (34): ManagerEventSource, ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect() (+26 more)

### Community 30 - "computer-manager.ts"
Cohesion: 0.05
Nodes (79): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+71 more)

### Community 31 - "CopilotSessionLike"
Cohesion: 0.03
Nodes (65): CopilotSessionLike, CopilotTasksApi, at(), Catalog, deferred(), fixture(), fixtures, listed() (+57 more)

### Community 32 - "shared/settings-profile.ts"
Cohesion: 0.04
Nodes (77): profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), profileStore() (+69 more)

### Community 33 - "Data"
Cohesion: 0.04
Nodes (67): Attachment, Multipart, Bool, Int, Key, Self, URL, ImageUse (+59 more)

### Community 34 - "agent-service.ts"
Cohesion: 0.03
Nodes (93): activityNotInLog(), AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+85 more)

### Community 35 - "contracts.ts"
Cohesion: 0.03
Nodes (83): TerminalFormContinuation, PlanRequest, SDK_PLAN_REQUEST_PREFIX, verifiedPlanMarkdown(), retryPromptSettlement(), fieldRules, hasOnlyKeys(), isRecord() (+75 more)

### Community 36 - "client.ts"
Cohesion: 0.05
Nodes (38): ManagerClientDefaults, ORACLE_VOICE_CONNECTION_TIMEOUT_MS, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason() (+30 more)

### Community 37 - "DialogFrame.tsx"
Cohesion: 0.04
Nodes (65): families, modelFamily, shortModelName(), repositoryModels, fillStatusRow(), changed(), frames, innermostDialogFrame() (+57 more)

### Community 38 - "Binding"
Cohesion: 0.04
Nodes (63): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+55 more)

### Community 39 - "app.ts"
Cohesion: 0.04
Nodes (68): buildApp(), BuildAppOptions, errorStatusCode(), ClientPresence, PRESENCE_TTL_MS, registerConnectionDropRoute(), apps, route() (+60 more)

### Community 40 - "SpeechModelId"
Cohesion: 0.05
Nodes (50): ParakeetWorkerState, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, LocalTranscriptionModelsOptions, realpathOrSelf() (+42 more)

### Community 41 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (69): scale, { values }, frame(), geometry, output, pageFor(), scratch, screenshot() (+61 more)

### Community 42 - "active-sessions.ts"
Cohesion: 0.05
Nodes (67): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+59 more)

### Community 43 - "manager-tools.ts"
Cohesion: 0.04
Nodes (47): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+39 more)

### Community 44 - "Desk"
Cohesion: 0.04
Nodes (48): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided (+40 more)

### Community 45 - "ManagerAgent"
Cohesion: 0.06
Nodes (20): automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending(), isQueued() (+12 more)

### Community 46 - "schedules.ts"
Cohesion: 0.04
Nodes (72): proposalInput, input(), now, run(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets() (+64 more)

### Community 47 - "pwa.ts"
Cohesion: 0.06
Nodes (76): parseAppVersion(), claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getProviderRuntimeOptions(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+68 more)

### Community 48 - "oracle-voice-security.test.ts"
Cohesion: 0.03
Nodes (40): apps, directories, voiceBackend(), FakeVoiceEngine, FakeVoiceEngineCall, FakeVoiceEngineFactory, identityKey(), isCancelled() (+32 more)

### Community 49 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 50 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (30): ENVIRONMENT, InstantChild, ParakeetChildOptions, abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS (+22 more)

### Community 51 - "transcription-service.ts"
Cohesion: 0.04
Nodes (52): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+44 more)

### Community 52 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 53 - "BackgroundTask"
Cohesion: 0.05
Nodes (41): nextVoiceControl(), Client, apps, directories, FakeManager, fixture(), trusted, changedInPlace() (+33 more)

### Community 54 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (41): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+33 more)

### Community 55 - "session-store.ts"
Cohesion: 0.04
Nodes (64): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes(), idleDaysSchema (+56 more)

### Community 56 - "shared/audio-owners.ts"
Cohesion: 0.05
Nodes (55): DelegatedTranscriptionOptions, unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes() (+47 more)

### Community 57 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (36): afterExit(), awaitingRelaunch(), configuredRuntime(), copilotCommand(), endProbeSession(), inactivePermission(), matchesCompletedTerminalPlan(), matchesRenderedFolder() (+28 more)

### Community 58 - "manager-agent.ts"
Cohesion: 0.04
Nodes (38): CreationRuntime, ManagerAgentOptions, ManagerHub, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Rung, Behavior (+30 more)

### Community 59 - "terminal-session.test.ts"
Cohesion: 0.04
Nodes (66): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+58 more)

### Community 60 - "Preferences"
Cohesion: 0.04
Nodes (62): FluidNotice, .body, View, Catalog, FolderDefault, .body, .fields, .saved (+54 more)

### Community 61 - "workspace-browser.ts"
Cohesion: 0.05
Nodes (55): instrument(), builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills() (+47 more)

### Community 62 - ".sendInternal"
Cohesion: 0.07
Nodes (68): terminalComposerUnreadable(), activeBottomFrame(), backgroundShellsAllow(), busyRowStatus(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine() (+60 more)

### Community 63 - "manager.ts"
Cohesion: 0.04
Nodes (31): FakeManager, ProactiveManager, FakeAgent, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError() (+23 more)

### Community 64 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (61): foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace, UnixSocket (+53 more)

### Community 65 - "ManagerStore"
Cohesion: 0.06
Nodes (16): fixture(), scheduledFixture(), session(), openStore(), JournalRecorder, sessionTask(), applySessionReplacement(), emptyState() (+8 more)

### Community 66 - "session-knowledge-routes.test.ts"
Cohesion: 0.04
Nodes (35): ServerRole, conversation, directories, hub, transcription, connections, fixture(), managers (+27 more)

### Community 67 - "OracleDreamer.tsx"
Cohesion: 0.06
Nodes (53): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), probeHubConnection(), responseError(), unanswered(), causeFromError(), causeFromGatewayStatus(), causeFromNoAnswer() (+45 more)

### Community 68 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 69 - "ScheduleRun"
Cohesion: 0.12
Nodes (9): provenance(), SessionScheduleLauncher, ScheduleLaunchRefusedError, SchedulerDispatcher, ScheduleReconciliation, registerSchedulerRoutes(), holdsSlot(), isInFlight() (+1 more)

### Community 70 - "Composer"
Cohesion: 0.05
Nodes (49): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+41 more)

### Community 71 - "ConnectedSweep"
Cohesion: 0.12
Nodes (26): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel, .canBecomeKey (+18 more)

### Community 72 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (39): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan(), changedRange() (+31 more)

### Community 73 - "setupWorkspaceFixture"
Cohesion: 0.04
Nodes (33): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+25 more)

### Community 74 - "SchedulerStore"
Cohesion: 0.09
Nodes (13): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore (+5 more)

### Community 75 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (43): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+35 more)

### Community 76 - "TerminalSessionController"
Cohesion: 0.05
Nodes (15): isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), removeCopilotSessionFiles(), terminalRefusedText(), fixtures, recoverAndSeed(), releases (+7 more)

### Community 77 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 78 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (44): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE (+36 more)

### Community 79 - "Notice"
Cohesion: 0.05
Nodes (49): .pages, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+41 more)

### Community 80 - "agent-service.test.ts"
Cohesion: 0.07
Nodes (31): terminalFormSteps(), agentStartedOutOfWindow(), busyTerminal(), closableService(), configurableModel(), DeferredSession, deliveredBehindTurn(), directories (+23 more)

### Community 81 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 82 - "ASRAsset"
Cohesion: 0.08
Nodes (33): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+25 more)

### Community 83 - "live-dictation-host.test.ts"
Cohesion: 0.06
Nodes (28): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngineState (+20 more)

### Community 84 - "fake-voice.ts"
Cohesion: 0.06
Nodes (12): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance (+4 more)

### Community 85 - "BackgroundTaskSnapshot"
Cohesion: 0.06
Nodes (38): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+30 more)

### Community 86 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 87 - "TunnelProvider"
Cohesion: 0.06
Nodes (38): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+30 more)

### Community 88 - "ProfileSession"
Cohesion: 0.06
Nodes (42): Action, add, connect, disconnect, dismissGuide, install, openWeb, pick (+34 more)

### Community 89 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (21): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps (+13 more)

### Community 90 - "ScheduleForm.tsx"
Cohesion: 0.08
Nodes (40): scheduleProposalSummary(), scheduleProviderUnavailableReason(), ScheduleRecurrence, FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), NotificationGroup (+32 more)

### Community 91 - "manager-store.ts"
Cohesion: 0.05
Nodes (44): TerminalPermissionReplyState, applications, directories, releases, sockets, JournalRecorderOptions, Seen, PersistedCursor (+36 more)

### Community 92 - "TranscriptSelection"
Cohesion: 0.07
Nodes (30): SessionValue, id, path, title, SessionValueActions, .body, Any, FocusState (+22 more)

### Community 93 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 94 - "transcription-engine-config.ts"
Cohesion: 0.07
Nodes (44): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+36 more)

### Community 95 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 96 - "DreamerService"
Cohesion: 0.11
Nodes (14): boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), uniqueSessionRefs(), DreamerRunClaim (+6 more)

### Community 97 - "KnowledgeBrowser"
Cohesion: 0.09
Nodes (32): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+24 more)

### Community 98 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (42): DreamerHistoryEntry, assertInteger(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES, DREAMER_MAX_ZONES (+34 more)

### Community 99 - "session-categories.ts"
Cohesion: 0.09
Nodes (43): CategoryState, Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), CollapsedCategoryShows (+35 more)

### Community 100 - "NativeLogins"
Cohesion: 0.09
Nodes (30): LoginVault, LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved (+22 more)

### Community 101 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (40): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+32 more)

### Community 102 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (38): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes, foregroundLifecycleTypes (+30 more)

### Community 103 - "ResidentVoiceWorker"
Cohesion: 0.10
Nodes (14): combinedTranscript(), errorMessage(), float32ToPcm16(), matchesCancelled(), pcm16ToFloat32(), readBoundedText(), ResidentVoiceWorker, sherpaProfile() (+6 more)

### Community 104 - "RuntimeDialog.tsx"
Cohesion: 0.08
Nodes (36): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, appOnlyNames, isAppOnlyQueuedCommand(), isModelSwitchCommand(), modelSwitchTarget() (+28 more)

### Community 105 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 106 - "normalizeKnowledgeRelativePath"
Cohesion: 0.08
Nodes (34): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+26 more)

### Community 107 - "SentHistoryView"
Cohesion: 0.07
Nodes (36): SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session, Bool, Int (+28 more)

### Community 108 - "BrowserLogin"
Cohesion: 0.08
Nodes (28): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, Result (+20 more)

### Community 109 - "session-unread.pw.ts"
Cohesion: 0.05
Nodes (26): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+18 more)

### Community 110 - "recovery-resend-durability.test.ts"
Cohesion: 0.05
Nodes (34): terminalService(), deliver(), fixture(), holdProbe(), fixtures, gate(), prepare(), releases (+26 more)

### Community 111 - "ReadingScope"
Cohesion: 0.12
Nodes (22): absoluteFolder(), CatalogSelection, KnowledgeChoice, folder, saved, unlink, KnowledgeRoot, Owner (+14 more)

### Community 112 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (25): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply (+17 more)

### Community 113 - "transcription-models.ts"
Cohesion: 0.07
Nodes (40): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+32 more)

### Community 114 - "VoiceDraft"
Cohesion: 0.12
Nodes (26): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration (+18 more)

### Community 115 - "oracle-voice.ts"
Cohesion: 0.10
Nodes (35): capabilities, closeServers, exactArrayBuffer(), sockets, startFields, VoiceNode, decodeVoiceAudioFrame(), encodeVoiceAudioFrame() (+27 more)

### Community 116 - "live-dictation-benchmark.ts"
Cohesion: 0.08
Nodes (30): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+22 more)

### Community 117 - "CopilotClientLike"
Cohesion: 0.06
Nodes (29): CopilotClientLike, ClaudeSdk, app(), directories, headers, launcher, apps, directories (+21 more)

### Community 118 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (23): apps, connect(), Inbox, open(), other, outdatedNode(), pair(), rawText() (+15 more)

### Community 119 - "WebWorkspace"
Cohesion: 0.08
Nodes (29): HubWebView, .body, Page, WKWebView, Destination, allow, confirm, deny (+21 more)

### Community 120 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (42): addActivity(), attachmentModeValue(), BackgroundAgentSeed, booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, CopilotTaskProgress (+34 more)

### Community 121 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 122 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 123 - "DreamerStore"
Cohesion: 0.13
Nodes (11): assertUniqueJsonKeys(), clone(), DreamerCapacityError, DreamerConflictError, DreamerRecoveryError, DreamerStore, emptyState(), isMissing() (+3 more)

### Community 124 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 125 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 126 - "TranscriptRowSource"
Cohesion: 0.11
Nodes (28): Call, TranscriptBlockID, TranscriptCall, member, primary, summary, TranscriptField, TranscriptKey (+20 more)

### Community 127 - "PanelLayout"
Cohesion: 0.08
Nodes (29): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+21 more)

### Community 128 - "capture-workspace.ts"
Cohesion: 0.08
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 129 - "ui-locks.pw.ts"
Cohesion: 0.06
Nodes (21): chromeBudget, chromeTargets, ComposerPart, expectTouchTargets(), headerStatusCases, lockedScreenshot, longTitles, message() (+13 more)

### Community 130 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+6 more)

### Community 131 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 132 - "LocalDocument"
Cohesion: 0.08
Nodes (29): LocalDocument, html, mermaid, Bool, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body (+21 more)

### Community 133 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 134 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 135 - "knowledge-tree.ts"
Cohesion: 0.09
Nodes (36): WorkspaceEntry, readKnowledgeFile(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), drawerOwnsFocus(), knowledgeBasePathFor() (+28 more)

### Community 136 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (35): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+27 more)

### Community 137 - "ManagedAccess"
Cohesion: 0.15
Nodes (19): Grant, .renewal, ManagedAccess, .authorization, .awaitingEventRenewal, .renewal, ManagedAuthorization, Refused (+11 more)

### Community 138 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 139 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 140 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (31): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+23 more)

### Community 141 - "manager-proactive-coordinator.ts"
Cohesion: 0.12
Nodes (12): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle, directories (+4 more)

### Community 142 - "TranscriptExcerpt"
Cohesion: 0.14
Nodes (19): KnowledgeRoot, Details, exact(), Frozen, .fields, Point, Bool, Int (+11 more)

### Community 143 - "tmux-socket-routing.test.ts"
Cohesion: 0.08
Nodes (25): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+17 more)

### Community 144 - "dictation.ts"
Cohesion: 0.11
Nodes (31): DictationRouteOptions, RelayContext, RelayPhase, sendableCloseCode(), closeReason(), ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES (+23 more)

### Community 145 - "manager-context.ts"
Cohesion: 0.11
Nodes (30): DreamerProgressEntry, DreamerProgressView, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock() (+22 more)

### Community 146 - "ComposerEditor"
Cohesion: 0.10
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 147 - "manager-proactive-inbox.ts"
Cohesion: 0.09
Nodes (34): assertExactKeys(), canonicalHash(), DISPOSITIONS, eventId(), hasExactKeys(), isDisposition(), isEventKind(), isId() (+26 more)

### Community 148 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (29): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+21 more)

### Community 149 - "ReaderWindow"
Cohesion: 0.11
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 150 - "BrowserTestSessionService"
Cohesion: 0.08
Nodes (14): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, root, serve(), work (+6 more)

### Community 151 - "TranscriptTextView"
Cohesion: 0.14
Nodes (13): CGRect, TranscriptAutoscroll, Bool, Int, NSEvent, NSPoint, NSRange, NSScrollView (+5 more)

### Community 152 - "reader.ts"
Cohesion: 0.11
Nodes (25): hubOptions(), prefixes, session, trusted, untrusted, detectWsl(), parseDataMount(), createLinuxHostTelemetryReader() (+17 more)

### Community 153 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 154 - "EngineVoiceBackendSession"
Cohesion: 0.19
Nodes (4): asSessionError(), disconnectCause(), EngineVoiceBackendSession, sameUtterance()

### Community 155 - "LoginIssue"
Cohesion: 0.07
Nodes (28): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Void (+20 more)

### Community 156 - "node:fs/promises"
Cohesion: 0.07
Nodes (17): directories, actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+9 more)

### Community 157 - "agent-service-event-projection.test.ts"
Cohesion: 0.09
Nodes (22): at(), directories, finish(), launch(), projected(), services, sessionLog(), syncSessionTranscript() (+14 more)

### Community 158 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 159 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 160 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (28): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+20 more)

### Community 161 - ".openPreferences"
Cohesion: 0.11
Nodes (17): AppearancePreferences, .accent, .avatar, .density, URL, UserDefaults, UUID, OracleMode (+9 more)

### Community 162 - "appChecks"
Cohesion: 0.30
Nodes (21): .loginWarning, appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), orderingChecks() (+13 more)

### Community 163 - "PhoneComposer"
Cohesion: 0.08
Nodes (23): ComposerInput, DraftEditor, PhoneComposer, .action, .hint, .oracle, .queue, .unsupported (+15 more)

### Community 164 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 165 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (26): knowledgePath(), Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor (+18 more)

### Community 166 - "HubError"
Cohesion: 0.07
Nodes (30): HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable, invalidAttachment (+22 more)

### Community 167 - "manager-structured-memory-search.ts"
Cohesion: 0.11
Nodes (25): DreamerMemoryMetadataRecord, authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+17 more)

### Community 168 - "service.ts"
Cohesion: 0.11
Nodes (11): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget (+3 more)

### Community 169 - "sampler.ts"
Cohesion: 0.11
Nodes (28): counter(), counterDelta(), CpuCounters, cpuUtilization(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+20 more)

### Community 170 - "SessionKnowledgeStore"
Cohesion: 0.16
Nodes (5): bindingKey(), nextBindingRevision(), SessionKnowledgeRecoveryError, SessionKnowledgeStore, SessionKnowledgeBinding

### Community 171 - "Directory"
Cohesion: 0.12
Nodes (17): KnowledgeBranch, KnowledgeTreeRow, .id, Int, Set, UUID, Directory, KnowledgeBrowserTree (+9 more)

### Community 172 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 173 - "activity-runs.ts"
Cohesion: 0.12
Nodes (23): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode, ActivitySummary, Category (+15 more)

### Community 174 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 175 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), open() (+18 more)

### Community 176 - "DreamerProgress"
Cohesion: 0.14
Nodes (7): DreamerProgress, keyOf(), notOlder(), setup(), timeOf(), withTimeout(), DreamerProgressStatus

### Community 177 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 178 - "scheduler.test.ts"
Cohesion: 0.13
Nodes (18): NoopScheduleLauncher, ScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, ScheduleStopAcknowledgement, ScheduleTargetUnavailableError (+10 more)

### Community 179 - "dictation/capture.ts"
Cohesion: 0.10
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 180 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (20): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+12 more)

### Community 181 - "RemoteVoiceClient"
Cohesion: 0.19
Nodes (9): closeReason(), exactArrayBuffer(), rawDataBuffer(), remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient, RemoteVoiceClientOptions, RemoteVoiceDisconnectError (+1 more)

### Community 182 - "session-reply-durability.test.ts"
Cohesion: 0.12
Nodes (19): AdmittedSend, assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), clearedAnswerFixture(), copilotFixture(), copilotRunFixture() (+11 more)

### Community 183 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 184 - "Graphite"
Cohesion: 0.09
Nodes (24): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+16 more)

### Community 185 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 186 - "registerDictationRoutes"
Cohesion: 0.21
Nodes (7): DictationComputers, DictationRelay, DictationTarget, outdatedReason(), registerDictationRoutes(), statusCodeOf(), validateTarget()

### Community 187 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 188 - "ManagerAttachment"
Cohesion: 0.17
Nodes (14): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+6 more)

### Community 189 - ".withFormViewport"
Cohesion: 0.12
Nodes (17): FormReplyDeadlineError, hasClippedTerminalFormTabs(), hasTerminalFormQuestionReflowCandidate(), loadTmuxBuffer(), parseTerminalFormActiveField(), sameTerminalQuestion(), tabNames(), terminalBoxWrap() (+9 more)

### Community 190 - "ReadingFiles"
Cohesion: 0.15
Nodes (14): ReadingFiles, .body, .canEdit, .current, .linked, .online, .p, .path (+6 more)

### Community 191 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 192 - "host-telemetry.ts"
Cohesion: 0.12
Nodes (21): emit(), aggregate, DiskSpaceSchema, HOST_TELEMETRY_MAX_MINUTES, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema (+13 more)

### Community 193 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (5): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 194 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 195 - "ActivityRow.tsx"
Cohesion: 0.22
Nodes (18): ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+10 more)

### Community 196 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 197 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (12): claude(), clearFixture(), copilot(), disk, drained, event(), fixture(), fixtures (+4 more)

### Community 198 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 199 - "HostSnapshot"
Cohesion: 0.13
Nodes (15): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HOST_TELEMETRY_MAX_QUEUE_BYTES (+7 more)

### Community 200 - "DictationConnection"
Cohesion: 0.25
Nodes (4): DictationConnection, elapsed(), errorMessage(), DictationFinalReason

### Community 201 - "ManagerProactiveInbox"
Cohesion: 0.20
Nodes (6): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 202 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 203 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 204 - ".observe"
Cohesion: 0.17
Nodes (8): cloneState(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId(), nowIso()

### Community 205 - "phone-login-issuer.ts"
Cohesion: 0.12
Nodes (19): accessRechecks, AccessSteps, account, approving(), cliProfile, commandOptions(), connectFor(), denyOnly (+11 more)

### Community 206 - "loadPhoneLoginIssuer"
Cohesion: 0.28
Nodes (20): categoryOf(), checkAccess(), checkCli(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), live() (+12 more)

### Community 207 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 208 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 209 - "Error"
Cohesion: 0.12
Nodes (18): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+10 more)

### Community 210 - "ReadingPlace"
Cohesion: 0.13
Nodes (11): KnowledgeBookmarks, .bookmark, KnowledgeContext, KnowledgePosition, ReadingPlace, Session, Bool, Int (+3 more)

### Community 211 - "SavedFixture"
Cohesion: 0.18
Nodes (9): savedApprove(), SavedFixture, .body, .now, State, Int, URL, URLRequest (+1 more)

### Community 212 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 213 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 214 - "HostTelemetrySampler"
Cohesion: 0.19
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 215 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 216 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 217 - "use-oracle-settings.ts"
Cohesion: 0.16
Nodes (13): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+5 more)

### Community 218 - "markdown-navigation.ts"
Cohesion: 0.19
Nodes (18): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+10 more)

### Community 219 - "MermaidDiagram.tsx"
Cohesion: 0.18
Nodes (18): externalLinkProps(), MarkdownLink(), markdownLinks, newTab, claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+10 more)

### Community 220 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (16): HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics, snapshot, Socket, bytes() (+8 more)

### Community 221 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 222 - "HubSignal"
Cohesion: 0.13
Nodes (15): EventFeed, HubSignal, catalog, oracle, roster, tail, tasks, Never (+7 more)

### Community 223 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 224 - "PhoneSystemBrowser"
Cohesion: 0.20
Nodes (13): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, Unavailable (+5 more)

### Community 225 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 226 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 227 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 228 - "terminal-approval-events.ts"
Cohesion: 0.16
Nodes (17): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+9 more)

### Community 229 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (11): LocalDocumentRenderer, .shell, Bool, CGFloat, Never, Task, Void, WKContentRuleList (+3 more)

### Community 230 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 231 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 232 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 233 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 234 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 235 - "ActivityDetails.tsx"
Cohesion: 0.23
Nodes (15): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+7 more)

### Community 236 - "copyText"
Cohesion: 0.18
Nodes (14): CopyTextButton(), copy(), copyText(), copyWithSelection(), MermaidPanel(), copy(), naturalSize(), AttachmentChip() (+6 more)

### Community 237 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 238 - "OracleAction"
Cohesion: 0.18
Nodes (11): OracleAction, backend, confirm, edit, remove, Bool, OracleControls, .body (+3 more)

### Community 239 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 240 - "MainWindow"
Cohesion: 0.18
Nodes (14): MainWindow, .layout, .scope, .space, .subtitle, CGFloat, PaneEdge, .body (+6 more)

### Community 241 - "phone-login.test.ts"
Cohesion: 0.16
Nodes (11): event(), PhoneLoginLiveness, PhoneLoginTrace, registerPhoneLogin(), seal(), tagged(), fixture(), keyPair() (+3 more)

### Community 242 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 243 - "session-latency-benchmark.ts"
Cohesion: 0.24
Nodes (16): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+8 more)

### Community 244 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 245 - "renderer.test.ts"
Cohesion: 0.16
Nodes (8): render, scope, createWorkerRenderer(), RendererWorker, FakeWorker, startWorkers(), handleRenderRequest(), RenderRequest

### Community 246 - "use-markdown-document.test.tsx"
Cohesion: 0.16
Nodes (8): DocumentRenderEvent, RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, synchronousRenderer, components, Reader(), show()

### Community 247 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 248 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 249 - "registerSessionKnowledgeRoutes"
Cohesion: 0.26
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 250 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 251 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 252 - "pipeline.test.tsx"
Cohesion: 0.18
Nodes (10): components, drawn(), drawnPage(), fixtures, html(), today(), wholePage(), rehypeDocumentHeadings() (+2 more)

### Community 253 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 254 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 255 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 256 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 257 - "session-knowledge-routes.ts"
Cohesion: 0.13
Nodes (10): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+2 more)

### Community 258 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 259 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 260 - "recordValue"
Cohesion: 0.23
Nodes (14): backgroundHandoff(), errorValue(), notificationKind(), parsedValue(), rawTailText(), recordValue(), shellIdFromFooter(), shellIdFromValue() (+6 more)

### Community 261 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 262 - "response-compression.test.ts"
Cohesion: 0.15
Nodes (11): apps, directories, hookApp(), jsonText(), largeCall, largeCallOutput, largeFile, runtime() (+3 more)

### Community 264 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 265 - "KnowledgeTreeMove"
Cohesion: 0.17
Nodes (11): Directory.Item, .directory, KnowledgeTreeMove, down, end, home, left, right (+3 more)

### Community 266 - ".chooseProfile"
Cohesion: 0.23
Nodes (7): Receiver, Bool, Int, NSEvent, Session, UUID, WorkspaceNumberKeys

### Community 267 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 268 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 269 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 270 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.17
Nodes (8): composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin()

### Community 271 - "pending-echo.ts"
Cohesion: 0.28
Nodes (9): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes(), sameText() (+1 more)

### Community 272 - "TableGrid"
Cohesion: 0.32
Nodes (8): Metrics, CGFloat, CGRect, CGSize, Int, ProposedViewSize, Subviews, TableGrid

### Community 273 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 274 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 275 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 276 - ".initialize"
Cohesion: 0.24
Nodes (4): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 277 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 278 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 279 - "OracleConversation"
Cohesion: 0.24
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 280 - "Failure"
Cohesion: 0.18
Nodes (11): LifecycleError, .errorDescription, notRetained, refused, Failure, .errorDescription, existing, invalidIssuer (+3 more)

### Community 281 - "DeviceLoginVault"
Cohesion: 0.42
Nodes (5): DeviceLoginVault, Any, Bool, URL, UUID

### Community 282 - "composer_extras_fixture.py"
Cohesion: 0.22
Nodes (9): CGRect, .body, .fill, .body, check_statusline_route(), Synthetic, read-only loopback history and native composer routing checks., rows(), run() (+1 more)

### Community 283 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 284 - ".fetch"
Cohesion: 0.36
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, Int, Result

### Community 287 - "session-enqueue-clear.test.ts"
Cohesion: 0.29
Nodes (10): disk, EnqueueCase, fixture(), fixtures, gate(), holdEnqueue(), joinedEnqueue(), quiet() (+2 more)

### Community 288 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 289 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 290 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 291 - "ProfileError"
Cohesion: 0.20
Nodes (10): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+2 more)

### Community 292 - "Result"
Cohesion: 0.24
Nodes (7): Result, MemoryVault, .connected, .failed, .offline, Bool, UUID

### Community 293 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 294 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 295 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 296 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 297 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 298 - "Preview"
Cohesion: 0.31
Nodes (4): CGImage, Int, Preview, .binary

### Community 299 - "KnowledgeCatalogKey"
Cohesion: 0.28
Nodes (8): KnowledgeCatalogKey, URL, UUID, .readerKey, ReaderKey, Int, Target, UUID

### Community 300 - "NSView"
Cohesion: 0.25
Nodes (4): Anchor, NSPoint, NSPoint, NSView

### Community 301 - "TableCell"
Cohesion: 0.33
Nodes (7): CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, Layout

### Community 302 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 303 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 304 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 305 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 306 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 307 - "session-store-durability.test.ts"
Cohesion: 0.31
Nodes (7): disk, fixture(), fixtures, prompt(), ready(), releases, session()

### Community 308 - "UserInputFieldControl"
Cohesion: 0.47
Nodes (9): characterLimitHint(), UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection() (+1 more)

### Community 309 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 310 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 311 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 312 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 313 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 314 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 315 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 316 - "TranscriptFragment"
Cohesion: 0.38
Nodes (4): EnvironmentValues, .transcriptFragment, Self, TranscriptFragment

### Community 317 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 319 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 320 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 323 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.38
Nodes (4): benchmarkState(), now(), openFixture(), MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES

### Community 324 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 325 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 326 - ".init"
Cohesion: 0.47
Nodes (4): RenewalBudget, MainActor, Sendable, Void

### Community 327 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 332 - "use-foreground-handoff.ts"
Cohesion: 0.47
Nodes (3): foregroundHandoffTimeoutMs, Handoff, useForegroundHandoff()

### Community 333 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 336 - "server/index.ts"
Cohesion: 0.40
Nodes (3): phases, port, startManagedServer()

### Community 337 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 338 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 339 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 340 - "EventAccess"
Cohesion: 0.50
Nodes (4): EventAccess, available, awaitingRenewal, refused

## Knowledge Gaps
- **2484 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2479 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4392 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **40 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `Data`, `String`, `PhoneModel`, `Composer`, `Binding`, `Hub`, `Preview`, `SentHistoryView`, `OracleAction`, `ReadingScope`, `HubSchedule`, `VoiceDraft`, `OracleConversation`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `String`, `Workspace`, `PhoneModel`, `NativeLogins`, `ManagedAccess`, `ReadingScope`, `HubSchedule`, `HubSignal`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `Desk` connect `Desk` to `View`, `.openPreferences`, `String`, `KnowledgeBrowser`, `Workspace`, `ConnectedSweep`, `.chooseProfile`, `SentHistoryView`, `BrowserLogin`, `WebWorkspace`, `ProfileSession`, `NewSession`, `LoginIssue`, `PanelLayout`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `selectPanelTab()`) actually correct?**
  _`AppWorkspace()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2484 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.01048539716638535 - nodes in this community are weakly interconnected._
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
- `docs/design/stable-connections.md`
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
