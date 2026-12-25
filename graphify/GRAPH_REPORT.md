# Agentic Remote - Graphify code map

Snapshot: `bede8b9a67bd94665e50c90f575a0d7b6962a7be64f1bd6f652fd6aa5c854f5d`

Source checkout: `2552d8a2a5cb407a41c460693e1c7fd3465ca805`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1052 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1052 files · ~1,763,253 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15917 nodes · 45986 edges · 372 communities (318 shown, 36 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3387 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- AgentService
- remote-node-client.ts
- String
- AppWorkspace
- Workspace
- SessionDetail
- KnowledgeBrowser
- api.ts
- PhoneModel
- agent-service.ts
- ReadingDocument
- App.tsx
- Origin
- Hub
- workspace-fixtures.ts
- SessionNavigation.tsx
- AgenticKit
- ClaudeAgentService
- react
- oracle-voice-worker.ts
- ManagerAssistant.tsx
- HubSchedule
- node-routes.ts
- parakeet-child.ts
- OracleVoiceCoordinator
- SpeechModelId
- terminal-session.ts
- CopilotClientLike
- claude-agent-service.ts
- oracle-voice-child.ts
- VoiceClientControl
- ui-locks.pw.ts
- manager-agent.ts
- AdminComputer
- session-store-providers.test.ts
- client.ts
- app.ts
- ComputerSummary
- session-knowledge-store.ts
- session-categories.ts
- computer-manager.ts
- transcription-service.ts
- NewSessionDialog.tsx
- ManagedSession
- manager-tools.ts
- shared/audio-owners.ts
- RemoteNodeClient
- tmux-test-helpers.ts
- ManagerStore
- agentic-remote-promotion-monitor
- hub-routes.ts
- dreamer-store.ts
- oracle-voice-soak.ts
- server/session-patches.ts
- transcription-models.ts
- pwa.ts
- send-matrix.integration.test.ts
- oracle-voice.ts
- manager.ts
- contracts.ts
- ScheduleRun
- oracle-voice-benchmark.ts
- .withFormViewport
- execTmux
- KnowledgeStore
- ParakeetWorker
- oracle-voice-integration.test.ts
- session-prefetch.ts
- agentic-remote
- TmuxTerminalSessionController
- Attachment
- oracle-task-store.ts
- manager-structured-memory-validation.ts
- SchedulerStore
- ASRAsset
- Desk
- FakeManager
- live-dictation-session.ts
- ConnectedSweep
- Composer
- PhoneUITests
- LocalDocument
- sampler.ts
- FakeVoiceEngine
- use-live-dictation.ts
- PanelLayout
- oracle-voice-security.test.ts
- DreamerService
- schedule-recurrence.ts
- manager-proactive-coordinator.ts
- terminal-form-deadline.test.ts
- agentic-remote-gate
- terminal-session.test.ts
- session-category-routes.test.ts
- push-notification-service.ts
- OracleDreamer.tsx
- agent-service.test.ts
- dreamer-progress.ts
- schedules.ts
- bundle
- ChatMessage
- SchedulerDispatcher
- DraftArchive
- VoiceDraft
- notification-center.integration.test.ts
- VoicePlayback
- dependencies
- TunnelProvider
- capture-workspace.ts
- shell.ts
- background-task-adapter.ts
- host-telemetry.ts
- server/skill-settings.ts
- LocalDocumentRenderer
- LocalDocumentRenderer
- devDependencies
- manager-proactive-inbox.ts
- PushNotificationService
- DeviceSpeech
- agentic-remote-promotion-setup
- dreamer-planner.ts
- lib.rs
- settings-profile-store.ts
- manager-agent.test.ts
- response-compression.test.ts
- BrowserLogin
- LoginIssue
- active-sessions.ts
- HostTelemetrySampler
- notification-classifier.ts
- DialogFrame.tsx
- full-gate.test.ts
- ReaderWindow
- config.rs
- session-directory.ts
- dictation-routes.test.ts
- shared/settings-profile.ts
- manager-context.ts
- manager-structured-memory.ts
- ComposerEditor
- service.ts
- NotificationCenterService
- VoiceSessionError
- session-launcher.ts
- pipeline.ts
- SentHistoryView
- cli-canary.ts
- workspace-browser.ts
- oracle-voice-assets.test.ts
- live-dictation-host.ts
- oracle-voice-segments.ts
- dictation/capture.ts
- sign-in-expired.pw.ts
- FileView
- Input
- ScheduleWorktreeService
- processes.ts
- src/settings-profile.ts
- HubError
- LocalSpeechModel
- dictation.ts
- manager-structured-memory-search.ts
- PromptCards.tsx
- activity-runs.ts
- live-dictation-host.test.ts
- session-patch-browser.ts
- user-input-form.ts
- RuntimeDialog.tsx
- live-dictation-client.test.ts
- ASRInventory
- ASRDecoder
- Graphite
- transcription-model-routes.test.ts
- dreamer-service.test.ts
- scripts
- live-dictation-benchmark.ts
- dreamer-service.ts
- .toolHost
- ManagerAttachment
- SettingsProfileClient
- use-markdown-document.ts
- compilerOptions
- vite.config.ts
- session-reply-durability.test.ts
- phone-login.ts
- oracle-voice-tickets.ts
- NotificationRecord
- markdown-navigation.ts
- notifications.ts
- ManagerStructuredMemoryStore
- ActivityRow.tsx
- BackgroundTasksDialog.tsx
- ASRSpeech
- HubSignal
- ProfileError
- .reveal
- .chooseProfile
- compilerOptions
- LastOpenedSessionStore
- loadPhoneLoginIssuer
- ReaderWorkspace
- NSObject
- compilerOptions
- HubEvent
- transport.test.ts
- live-dictation-session.test.ts
- ManagerProactiveInbox
- .observe
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- AppearancePreferences
- AppDelegate
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- schedule-notification-service.test.ts
- LiveDictationClient
- PhoneSystemBrowser
- scripts
- dreamer-schedule.ts
- HostMonitorView.test.tsx
- ParakeetDecodeResult
- promotion-monitor.test.ts
- copyText
- BoundedQueue
- FixtureAudio
- session-reorder.pw.ts
- ActivityDetails.tsx
- pipeline.test.tsx
- oracle-dock.pw.ts
- closed-session-sweeper.ts
- event-socket.ts
- ASRSession
- fake-vad.ts
- package.json
- phone-login-issuer.ts
- theme-contrast.test.ts
- knowledge-tree.ts
- MermaidDiagram.tsx
- pending-echo.ts
- SidebarRows
- OracleAction
- QueueRecoverySheet
- AccessBrowser
- ComposerInput
- Handler
- desktop.json
- recordValue
- background-task-stop.test.ts
- BackgroundTasksDialog.test.tsx
- HubSafari
- .oxlintrc.json
- settings-local.json
- push-routes.ts
- speech-model-archive.ts
- Pcm16Resampler
- Decision
- DocumentSurface
- fixture.py
- file-upload-routes.ts
- manager-proactive-inbox.test.ts
- phone-login.test.ts
- recovery-seed-guards.test.ts
- remarkSafeBreaks
- html-preview.ts
- settings-profile.test.ts
- TabSpeech
- command-catalog-cache.test.ts
- .initialize
- recovery-context.ts
- SessionAdmissions
- tmux-errors.test.ts
- ActivityRow.test.tsx
- sent-message.ts
- use-markdown-document.test.tsx
- OracleConversation
- OracleMode
- MacReplySpeaker
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- session-unread-tracker.ts
- terminal-approval-events.ts
- AdminLayoutSheet
- Browser
- dreamer-routes.ts
- FakeSocket
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- scheduler-routes.test.ts
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- KnowledgeTreeMove
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- manager-automatic.ts
- settings.ts
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- background-task-adapter.test.ts
- HostAlertMonitor
- manager-structured-memory-performance.test.ts
- checkPhoneCredentials
- skill-settings-jsonc.ts
- asr-bundle.sh
- ASRFault
- Directory.Item
- promotion-setup.test.ts
- FakeRecorder
- FakeRecorder
- document-bundle.sh
- PreviewPanel
- server/index.ts
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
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
1. `AppWorkspace()` - 473 edges
2. `Workspace` - 403 edges
3. `AgentService` - 364 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 237 edges
6. `ManagedSession` - 201 edges
7. `buildApp()` - 182 edges
8. `Desk` - 152 edges
9. `Hub` - 149 edges
10. `ClaudeAgentService` - 144 edges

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

## Communities (372 total, 36 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (316): Additional, Binding, opened, dismiss, RuntimeChoice, Focus, oracle, search (+308 more)

### Community 1 - "AgentService"
Cohesion: 0.02
Nodes (42): agentMode(), AgentService, foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isRuntimeReasoningEffort(), isTerminalNotReadyRefusal() (+34 more)

### Community 2 - "remote-node-client.ts"
Cohesion: 0.01
Nodes (83): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+75 more)

### Community 3 - "String"
Cohesion: 0.02
Nodes (243): OracleAvatar, orbit, pixel, V2Accent, agentic, ember, ocean, rose (+235 more)

### Community 4 - "AppWorkspace"
Cohesion: 0.02
Nodes (285): newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), askSession(), cancelSession(), clearConversation(), closeSession(), deleteSession() (+277 more)

### Community 5 - "Workspace"
Cohesion: 0.02
Nodes (137): Target, .canAdminister, Bool, Target, .canMarkUnread, KnowledgeRoot, Void, Target (+129 more)

### Community 6 - "SessionDetail"
Cohesion: 0.02
Nodes (113): storage(), fixture(), holdProbe(), fixtures, gate(), releases, restart(), sdkPermissionEvents() (+105 more)

### Community 7 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (141): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+133 more)

### Community 8 - "api.ts"
Cohesion: 0.02
Nodes (176): WorkspaceFixtureState, SessionKnowledgeBinding, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError, SubmissionReceipt, submissionReceiptFromError() (+168 more)

### Community 9 - "PhoneModel"
Cohesion: 0.02
Nodes (157): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, Conversation, .body, FollowLatest (+149 more)

### Community 10 - "agent-service.ts"
Cohesion: 0.02
Nodes (174): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+166 more)

### Community 11 - "ReadingDocument"
Cohesion: 0.02
Nodes (163): KnowledgeRoot, AttributedString, Self, Block, Heading, Kind, addition, context (+155 more)

### Community 12 - "App.tsx"
Cohesion: 0.02
Nodes (152): eventReconnectDelay(), SIDE_QUESTION_EARLIER_ANSWER_MAX_LENGTH, SIDE_QUESTION_EARLIER_LIMIT, SIDE_QUESTION_MAX_LENGTH, ActivityFocusHandoff, executeCommand(), listWorkspace(), ActivityRowStates (+144 more)

### Community 13 - "Origin"
Cohesion: 0.02
Nodes (123): AnyObject, DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant (+115 more)

### Community 14 - "Hub"
Cohesion: 0.02
Nodes (124): Key, Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel (+116 more)

### Community 15 - "workspace-fixtures.ts"
Cohesion: 0.02
Nodes (112): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+104 more)

### Community 16 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (127): CategoryState, blockParents, CLOSED_SESSION_RETENTION_DAYS, closedCapitals(), closedSessionExpiresAt(), head(), htmlElements, htmlText() (+119 more)

### Community 17 - "AgenticKit"
Cohesion: 0.02
Nodes (55): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, LocalSpeechReply, Target (+47 more)

### Community 18 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (39): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+31 more)

### Community 19 - "react"
Cohesion: 0.04
Nodes (97): react, AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+89 more)

### Community 20 - "oracle-voice-worker.ts"
Cohesion: 0.03
Nodes (59): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+51 more)

### Community 21 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (109): DICTATION_OWNER_CHANGED_MESSAGE, proactivePromptEvents(), cancelManager(), editQueuedManagerMessage(), getTranscriptionOwner(), removeManagerFile(), removeQueuedManagerMessage(), resetManager() (+101 more)

### Community 22 - "HubSchedule"
Cohesion: 0.03
Nodes (89): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+81 more)

### Community 23 - "node-routes.ts"
Cohesion: 0.03
Nodes (98): ActiveBackendSession, apps, directories, AUDIO_FILENAME_HEADER, AUDIO_TYPE_HEADER, closeReason(), closeVoiceSocket(), configureRuntimeSchema (+90 more)

### Community 24 - "parakeet-child.ts"
Cohesion: 0.03
Nodes (92): ENVIRONMENT, ORACLE_VOICE_RECOGNIZER_FILES, createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync() (+84 more)

### Community 25 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (40): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+32 more)

### Community 26 - "SpeechModelId"
Cohesion: 0.04
Nodes (65): ParakeetWorkerState, VoiceArchiveExtraction, SpeechModelAsset, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels (+57 more)

### Community 27 - "terminal-session.ts"
Cohesion: 0.03
Nodes (107): backgroundShellsAllow(), boxedComposerFrame(), busyRowStatus(), captureForReplacement(), capturePane(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFocusedPanes (+99 more)

### Community 28 - "CopilotClientLike"
Cohesion: 0.02
Nodes (75): complete(), event(), sessionWithLog(), start(), CopilotClientLike, ClaudeSdk, deferred(), disk (+67 more)

### Community 29 - "claude-agent-service.ts"
Cohesion: 0.04
Nodes (79): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+71 more)

### Community 30 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (50): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+42 more)

### Community 31 - "VoiceClientControl"
Cohesion: 0.03
Nodes (33): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+25 more)

### Community 32 - "ui-locks.pw.ts"
Cohesion: 0.03
Nodes (66): scale, { values }, startFixtureFrontend(), ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN (+58 more)

### Community 33 - "manager-agent.ts"
Cohesion: 0.05
Nodes (32): DreamerProgressView, automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending() (+24 more)

### Community 34 - "AdminComputer"
Cohesion: 0.04
Nodes (68): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+60 more)

### Community 35 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (59): CopilotSessionLike, directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services (+51 more)

### Community 36 - "client.ts"
Cohesion: 0.05
Nodes (37): VoiceCapabilities, VoiceServerControl, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities() (+29 more)

### Community 37 - "app.ts"
Cohesion: 0.03
Nodes (62): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, BrowserTestSessionService, root, serve(), work, runtime() (+54 more)

### Community 38 - "ComputerSummary"
Cohesion: 0.04
Nodes (75): ComputerSummary, CollapsedCategoryShows, AppearanceSetting, NewSessionBackendSetting, getManager(), listComputerSkills(), toggleComputerSkill(), updateManagerSettings() (+67 more)

### Community 39 - "session-knowledge-store.ts"
Cohesion: 0.04
Nodes (60): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors() (+52 more)

### Community 40 - "session-categories.ts"
Cohesion: 0.05
Nodes (65): categories(), createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema (+57 more)

### Community 41 - "computer-manager.ts"
Cohesion: 0.04
Nodes (41): stopActiveCopilotSession(), conversation, directories, hub, transcription, mapWithConcurrency(), connections, fixture() (+33 more)

### Community 42 - "transcription-service.ts"
Cohesion: 0.04
Nodes (54): collect(), DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation, meanSquare() (+46 more)

### Community 43 - "NewSessionDialog.tsx"
Cohesion: 0.04
Nodes (72): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, scheduleProposalSummary(), activateSession(), createSession(), getProviderRuntimeOptions() (+64 more)

### Community 44 - "ManagedSession"
Cohesion: 0.08
Nodes (13): captureSessionCreationPairing(), ComputerManager, managedSession(), registerHubRoutes(), pairedComputer(), requestPairingGuard(), updateComputerForLaunchIdentity(), ManagedQueuedPromptDispatchResult (+5 more)

### Community 45 - "manager-tools.ts"
Cohesion: 0.05
Nodes (50): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+42 more)

### Community 46 - "shared/audio-owners.ts"
Cohesion: 0.06
Nodes (54): initializeAudioOwners(), LegacyAudioOwners, DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason() (+46 more)

### Community 47 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (22): RemoteResync, RemoteSessionRead, keepEventSocketAlive(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers (+14 more)

### Community 48 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (69): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+61 more)

### Community 49 - "ManagerStore"
Cohesion: 0.06
Nodes (28): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+20 more)

### Community 50 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 51 - "hub-routes.ts"
Cohesion: 0.04
Nodes (68): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), ClientPresence, PRESENCE_TTL_MS, addComputerSchema (+60 more)

### Community 52 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (44): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+36 more)

### Community 53 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 54 - "server/session-patches.ts"
Cohesion: 0.05
Nodes (42): Connection, nextVoiceControl(), Client, apps, directories, FakeManager, fixture(), trusted (+34 more)

### Community 55 - "transcription-models.ts"
Cohesion: 0.04
Nodes (61): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+53 more)

### Community 56 - "pwa.ts"
Cohesion: 0.07
Nodes (68): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+60 more)

### Community 57 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (62): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+54 more)

### Community 58 - "oracle-voice.ts"
Cohesion: 0.07
Nodes (48): VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient (+40 more)

### Community 59 - "manager.ts"
Cohesion: 0.04
Nodes (42): FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance, Window, execFileAsync, RealVoiceState, CreationRuntime, ProactiveManager (+34 more)

### Community 60 - "contracts.ts"
Cohesion: 0.04
Nodes (57): HOST_ALERT_POLL_INTERVAL_MS, ActivityDetailArguments, ActivityDetailText, AddKnowledgeRootInput, AgentProvider, BackgroundTaskAttachmentMode, BackgroundTaskExecutionMode, COPILOT_PLAN_ACTIONS (+49 more)

### Community 61 - "ScheduleRun"
Cohesion: 0.07
Nodes (40): LaunchPrimitives, provenance(), recordScheduleProvenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, directories (+32 more)

### Community 62 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (63): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions, clockTicksPerSecond(), CorpusFixture (+55 more)

### Community 63 - ".withFormViewport"
Cohesion: 0.07
Nodes (63): activeBottomFrame(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusWitnessed(), containsCopiedInteractiveFrame(), desktopInstallPromptIdentity(), findTerminalWrappedText() (+55 more)

### Community 64 - "execTmux"
Cohesion: 0.06
Nodes (45): listSocketPanePids(), parseProcessStat(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoot, SessionPaneRoots (+37 more)

### Community 65 - "KnowledgeStore"
Cohesion: 0.05
Nodes (30): ServerRole, SessionMetadataLookup, SessionMuteCarrier, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation (+22 more)

### Community 66 - "ParakeetWorker"
Cohesion: 0.06
Nodes (23): InstantChild, ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository (+15 more)

### Community 67 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (33): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+25 more)

### Community 68 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (48): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler (+40 more)

### Community 69 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 70 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (21): startAgentAfterClear(), composer(), processAdapter, awaitingRelaunch(), copilotCommand(), matchesCompletedTerminalPlan(), matchesTerminalOwner(), matchTerminalPlan() (+13 more)

### Community 71 - "Attachment"
Cohesion: 0.07
Nodes (41): Attachment, Bool, Int, Self, URL, ImageUse, paste, thumbnail (+33 more)

### Community 72 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (39): setup(), attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp() (+31 more)

### Community 73 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 74 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), retainedHistory(), ScheduleProposal (+3 more)

### Community 75 - "ASRAsset"
Cohesion: 0.08
Nodes (36): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+28 more)

### Community 76 - "Desk"
Cohesion: 0.06
Nodes (40): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+32 more)

### Community 77 - "FakeManager"
Cohesion: 0.06
Nodes (7): beginSpeech(), endSpeech(), expectOk(), FakeManager, FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 78 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (17): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+9 more)

### Community 79 - "ConnectedSweep"
Cohesion: 0.15
Nodes (19): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, Bool, CGFloat (+11 more)

### Community 80 - "Composer"
Cohesion: 0.05
Nodes (46): Composer, .action, .active, .body, .delegate, .enabled, .field, .foreground (+38 more)

### Community 81 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 82 - "LocalDocument"
Cohesion: 0.06
Nodes (38): LocalDocument, html, mermaid, Bool, PreviewVisibility, Page, WKWebView, EnvironmentValues (+30 more)

### Community 83 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 84 - "FakeVoiceEngine"
Cohesion: 0.06
Nodes (24): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine, playbackSequence() (+16 more)

### Community 85 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (30): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+22 more)

### Community 86 - "PanelLayout"
Cohesion: 0.06
Nodes (37): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+29 more)

### Community 87 - "oracle-voice-security.test.ts"
Cohesion: 0.05
Nodes (23): FakeManager, FakeVoiceEngineCall, StoredManager, apps, config, configFixture(), connect(), createManager() (+15 more)

### Community 88 - "DreamerService"
Cohesion: 0.12
Nodes (9): digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+1 more)

### Community 89 - "schedule-recurrence.ts"
Cohesion: 0.08
Nodes (48): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+40 more)

### Community 90 - "manager-proactive-coordinator.ts"
Cohesion: 0.08
Nodes (19): automaticTurns(), event(), apps, directories, batchMessageId(), ComputerGenerations, isTerminal(), lifecycles() (+11 more)

### Community 91 - "terminal-form-deadline.test.ts"
Cohesion: 0.05
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 92 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 93 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (36): prepare(), execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionScopeAvailable, sessionScopeProbe(), adapter (+28 more)

### Community 94 - "session-category-routes.test.ts"
Cohesion: 0.09
Nodes (25): directories, fakeManager(), host, hub(), members(), startHub(), stores(), directories (+17 more)

### Community 95 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 96 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (35): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), responseError(), reconcileUnseenPairingReply(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request() (+27 more)

### Community 97 - "agent-service.test.ts"
Cohesion: 0.07
Nodes (19): terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, externalTerminalService(), FakeCopilotClient (+11 more)

### Community 98 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 99 - "schedules.ts"
Cohesion: 0.07
Nodes (38): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+30 more)

### Community 100 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 101 - "ChatMessage"
Cohesion: 0.08
Nodes (31): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+23 more)

### Community 102 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 103 - "DraftArchive"
Cohesion: 0.10
Nodes (25): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+17 more)

### Community 104 - "VoiceDraft"
Cohesion: 0.12
Nodes (25): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration (+17 more)

### Community 105 - "notification-center.integration.test.ts"
Cohesion: 0.07
Nodes (31): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCursors (+23 more)

### Community 106 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 107 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 108 - "TunnelProvider"
Cohesion: 0.08
Nodes (27): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+19 more)

### Community 109 - "capture-workspace.ts"
Cohesion: 0.08
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 110 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 111 - "background-task-adapter.ts"
Cohesion: 0.13
Nodes (39): addActivity(), attachmentModeValue(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, CopilotTaskProgress, copyTask() (+31 more)

### Community 112 - "host-telemetry.ts"
Cohesion: 0.08
Nodes (35): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit() (+27 more)

### Community 113 - "server/skill-settings.ts"
Cohesion: 0.11
Nodes (24): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), readBounded(), revision(), registerSkillSettingsRoutes(), SkillSettingsTarget (+16 more)

### Community 114 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 115 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 116 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 117 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (38): assertExactKeys(), canonicalHash(), cloneState(), DISPOSITIONS, eventId(), hasExactKeys(), isAlreadyExists(), isDisposition() (+30 more)

### Community 118 - "PushNotificationService"
Cohesion: 0.11
Nodes (7): brief(), genericPayload(), OracleEventSource, PushNotificationService, scoped(), NotificationCategory, NotificationPayload

### Community 119 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 120 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 121 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (34): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+26 more)

### Community 122 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 123 - "settings-profile-store.ts"
Cohesion: 0.12
Nodes (19): profile(), profileStore(), SettingsProfileState, SettingsProfileStore, directories, store(), applySettingsChanges(), applySettingsImport() (+11 more)

### Community 124 - "manager-agent.test.ts"
Cohesion: 0.08
Nodes (18): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, computers, fail(), FakeClient (+10 more)

### Community 125 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 126 - "BrowserLogin"
Cohesion: 0.11
Nodes (20): captureSample(), BrowserLogin, LoginBrowser, .name, LoginBrowsers, LoginChoice, device, standard (+12 more)

### Community 127 - "LoginIssue"
Cohesion: 0.08
Nodes (30): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+22 more)

### Community 128 - "active-sessions.ts"
Cohesion: 0.11
Nodes (27): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+19 more)

### Community 129 - "HostTelemetrySampler"
Cohesion: 0.11
Nodes (13): hubOptions(), prefixes, session, trusted, untrusted, HostTelemetrySampler, HostTelemetryService, readingFixture() (+5 more)

### Community 130 - "notification-classifier.ts"
Cohesion: 0.12
Nodes (26): computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed(), classifyHostNotification() (+18 more)

### Community 131 - "DialogFrame.tsx"
Cohesion: 0.09
Nodes (26): fillStatusRow(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners (+18 more)

### Community 132 - "full-gate.test.ts"
Cohesion: 0.09
Nodes (22): Flight, Reply, Any, CheckedContinuation, Error, Int, calls(), failCloneAllocation() (+14 more)

### Community 133 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 134 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 135 - "session-directory.ts"
Cohesion: 0.14
Nodes (25): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+17 more)

### Community 136 - "dictation-routes.test.ts"
Cohesion: 0.07
Nodes (19): apps, BlockingStartEngine, connect(), Inbox, open(), other, pair(), rawText() (+11 more)

### Community 137 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (31): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+23 more)

### Community 138 - "manager-context.ts"
Cohesion: 0.12
Nodes (28): DreamerProgressEntry, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine() (+20 more)

### Community 139 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (29): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS (+21 more)

### Community 140 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 141 - "service.ts"
Cohesion: 0.10
Nodes (22): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+14 more)

### Community 142 - "NotificationCenterService"
Cohesion: 0.14
Nodes (7): start(), NotificationCenterService, durableState(), emptyState(), matchesNotification(), NotificationStore, setup()

### Community 143 - "VoiceSessionError"
Cohesion: 0.19
Nodes (4): asSessionError(), disconnectCause(), EngineVoiceBackendSession, VoiceSessionError

### Community 144 - "session-launcher.ts"
Cohesion: 0.09
Nodes (16): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLauncherOptions (+8 more)

### Community 145 - "pipeline.ts"
Cohesion: 0.10
Nodes (22): render, scope, documentOpening(), DocumentRenderEvent, documentRenderEvents(), drawSteps(), growable, htmlBlocks (+14 more)

### Community 146 - "SentHistoryView"
Cohesion: 0.11
Nodes (24): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+16 more)

### Community 147 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 148 - "workspace-browser.ts"
Cohesion: 0.13
Nodes (26): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+18 more)

### Community 149 - "oracle-voice-assets.test.ts"
Cohesion: 0.09
Nodes (26): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+18 more)

### Community 150 - "live-dictation-host.ts"
Cohesion: 0.15
Nodes (13): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+5 more)

### Community 151 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 152 - "dictation/capture.ts"
Cohesion: 0.08
Nodes (16): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+8 more)

### Community 153 - "sign-in-expired.pw.ts"
Cohesion: 0.09
Nodes (19): Metrics, CGFloat, CGRect, CGSize, Int, ProposedViewSize, Subviews, TableGrid (+11 more)

### Community 154 - "FileView"
Cohesion: 0.09
Nodes (26): CompactZoom, OfflinePreview, .actions, .body, .height, .name, .title, .zoomButtons (+18 more)

### Community 155 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 156 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 157 - "processes.ts"
Cohesion: 0.13
Nodes (20): createProcessProcReader(), isUnavailableProcess(), parseProcessParameters(), ProcessProcReader, ProcessStat, expectProc(), ProcessFixture, processStatFixture() (+12 more)

### Community 158 - "src/settings-profile.ts"
Cohesion: 0.10
Nodes (25): isSettingsDeviceId(), isSettingsRevision(), SETTINGS_MAX_COMPUTERS, SettingsChange, SettingsProfileKey, settingsProfileKeys, SettingsProfileValues, statuslineItems (+17 more)

### Community 159 - "HubError"
Cohesion: 0.07
Nodes (29): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+21 more)

### Community 160 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 161 - "dictation.ts"
Cohesion: 0.13
Nodes (23): speak(), TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_MAX_CLIENT_MESSAGE_BYTES, DICTATION_MAX_TEXT_BYTES (+15 more)

### Community 162 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (24): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+16 more)

### Community 163 - "PromptCards.tsx"
Cohesion: 0.12
Nodes (24): PLAN_FEEDBACK_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, UserInputField, actionLabels, PlanApprovalCard(), PlanMarkdown, promptImageText(), characterLimitHint() (+16 more)

### Community 164 - "activity-runs.ts"
Cohesion: 0.12
Nodes (23): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode, ActivitySummary, Category (+15 more)

### Community 165 - "live-dictation-host.test.ts"
Cohesion: 0.15
Nodes (15): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+7 more)

### Community 166 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), connections, content(), FrameMeasurement, instrument(), lastHeading(), message(), open() (+18 more)

### Community 167 - "user-input-form.ts"
Cohesion: 0.14
Nodes (26): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+18 more)

### Community 168 - "RuntimeDialog.tsx"
Cohesion: 0.13
Nodes (24): appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), configureRuntime(), getRuntimeOptions(), isRuntimeReasoningEffort(), baseSettings(), ChangePlan (+16 more)

### Community 169 - "live-dictation-client.test.ts"
Cohesion: 0.09
Nodes (8): PcmCapture, ClientDeps, DictationSocket, fetchDictationCapabilities(), FakeCapture, FakeSocket, json(), setup()

### Community 170 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 171 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 172 - "Graphite"
Cohesion: 0.08
Nodes (26): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+18 more)

### Community 173 - "transcription-model-routes.test.ts"
Cohesion: 0.11
Nodes (17): outdatedNode(), pairedNode(), apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode() (+9 more)

### Community 174 - "dreamer-service.test.ts"
Cohesion: 0.09
Nodes (11): DreamerMemoryMetadata, DreamerMemoryMetadataRecord, DreamerProgressLimits, DreamerServiceOptions, directories, enabledSettings(), efforts, managerRuntimeSettings (+3 more)

### Community 175 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 176 - "live-dictation-benchmark.ts"
Cohesion: 0.14
Nodes (18): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+10 more)

### Community 177 - "dreamer-service.ts"
Cohesion: 0.14
Nodes (23): DreamerPlanDraft, DreamerPlannerInput, boundedText(), DreamerFollowUp, DreamerPlannerExecutionInput, safeRunError(), unavailableSnapshot(), DreamerStoreSnapshot (+15 more)

### Community 178 - ".toolHost"
Cohesion: 0.12
Nodes (4): ManagerHub, PermissionReplyInput, RenameSessionInput, SendMessageInput

### Community 179 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 180 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 181 - "use-markdown-document.ts"
Cohesion: 0.16
Nodes (19): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), finishDrawing(), Level (+11 more)

### Community 182 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 183 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 184 - "session-reply-durability.test.ts"
Cohesion: 0.13
Nodes (19): answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), copilotFixture(), copilotRunFixture() (+11 more)

### Community 185 - "phone-login.ts"
Cohesion: 0.10
Nodes (18): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+10 more)

### Community 186 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 187 - "NotificationRecord"
Cohesion: 0.18
Nodes (16): NotificationRecord, FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), NotificationGroup, notificationGroups(), NotificationTab (+8 more)

### Community 188 - "markdown-navigation.ts"
Cohesion: 0.16
Nodes (21): MarkdownImage(), navigateDocument(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource() (+13 more)

### Community 189 - "notifications.ts"
Cohesion: 0.13
Nodes (15): RFC-8030, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture(), notificationAllowed(), NotificationScope (+7 more)

### Community 190 - "ManagerStructuredMemoryStore"
Cohesion: 0.26
Nodes (6): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMetadataSnapshot, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 191 - "ActivityRow.tsx"
Cohesion: 0.24
Nodes (17): ActivityStatus, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration(), activityDurationText() (+9 more)

### Community 192 - "BackgroundTasksDialog.tsx"
Cohesion: 0.16
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 193 - "ASRSpeech"
Cohesion: 0.15
Nodes (12): selectedSpeechSource(), ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale (+4 more)

### Community 194 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 195 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 196 - ".reveal"
Cohesion: 0.15
Nodes (7): RemoteMenu, .body, RailFooter, .body, ResizeSweep, Bool, Int

### Community 197 - ".chooseProfile"
Cohesion: 0.13
Nodes (11): Anchor, NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session (+3 more)

### Community 198 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 199 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 200 - "loadPhoneLoginIssuer"
Cohesion: 0.25
Nodes (20): approving(), categoryOf(), checkAccess(), checkCli(), dispatch(), exclusive(), guarded(), live() (+12 more)

### Community 201 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 202 - "NSObject"
Cohesion: 0.13
Nodes (15): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Listener, LoginService, PromptLoopback (+7 more)

### Community 203 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 204 - "HubEvent"
Cohesion: 0.11
Nodes (11): ComputerManagerEvents, NotificationRecorder, HubEventSource, headers, hub(), offlineOwner, offlineTarget, run() (+3 more)

### Community 205 - "transport.test.ts"
Cohesion: 0.15
Nodes (10): registerHostTelemetryRoutes(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, HostTelemetrySocket, empty, inventory (+2 more)

### Community 206 - "live-dictation-session.test.ts"
Cohesion: 0.14
Nodes (11): LiveDecoder, LiveDictationUpdate, contextDecoder(), decoded(), DecoderCall, feeder(), Reply, scriptDecoder() (+3 more)

### Community 207 - "ManagerProactiveInbox"
Cohesion: 0.23
Nodes (4): isMissing(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 208 - ".observe"
Cohesion: 0.18
Nodes (7): ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId(), nowIso()

### Community 209 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 210 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 211 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 212 - "AppearancePreferences"
Cohesion: 0.16
Nodes (13): AppearancePreferences, .accent, .avatar, .density, CGFloat, URL, UserDefaults, UUID (+5 more)

### Community 213 - "AppDelegate"
Cohesion: 0.13
Nodes (5): AppDelegate, NSMenu, URL, NSApplication, NSApplicationDelegate

### Community 214 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 215 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 216 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 217 - "schedule-notification-service.test.ts"
Cohesion: 0.19
Nodes (5): ScheduleNotificationService, input(), now, run(), ScheduleRunNotification

### Community 218 - "LiveDictationClient"
Cohesion: 0.28
Nodes (5): cancelled(), errorMessage(), FALLBACK_CODES, LiveDictationClient, LiveDictationStartError

### Community 219 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 220 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 221 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 222 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 223 - "ParakeetDecodeResult"
Cohesion: 0.16
Nodes (6): DecodeRequest, ParakeetDecodeOptions, ParakeetDecodeResult, SpeechWorker, decodeWith(), FakeWorker

### Community 224 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 225 - "copyText"
Cohesion: 0.18
Nodes (14): CopyTextButton(), copy(), copyText(), copyWithSelection(), MermaidPanel(), copy(), naturalSize(), AttachmentChip() (+6 more)

### Community 226 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 227 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 228 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 229 - "ActivityDetails.tsx"
Cohesion: 0.24
Nodes (14): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+6 more)

### Community 230 - "pipeline.test.tsx"
Cohesion: 0.16
Nodes (14): partlyHeldRenderer(), emptyDrawing, documentParts(), documentUrlTransform(), renderDocumentTree(), components, drawn(), drawnPage() (+6 more)

### Community 231 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 232 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 233 - "event-socket.ts"
Cohesion: 0.16
Nodes (10): client(), servers, session, EVENT_SOCKET_MAX_RECONNECT_MS, EVENT_SOCKET_PING_MS, HUB_EVENT_KEEPALIVE, NODE_EVENT_IDENTITY_HEADER, NODE_EVENT_IDENTITY_TYPE (+2 more)

### Community 234 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 235 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 236 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 237 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (14): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+6 more)

### Community 238 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 239 - "knowledge-tree.ts"
Cohesion: 0.19
Nodes (12): WorkspaceEntry, KnowledgeCrumb, knowledgeCrumbs(), KnowledgeEntryRow, KnowledgeFolders, KnowledgeFolderState, knowledgeRootPath, KnowledgeRow (+4 more)

### Community 240 - "MermaidDiagram.tsx"
Cohesion: 0.25
Nodes (14): claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing, ExpandedMermaid(), hideMermaidTooltips(), keepTooltipInView(), measuringContainer() (+6 more)

### Community 241 - "pending-echo.ts"
Cohesion: 0.24
Nodes (11): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap() (+3 more)

### Community 242 - "SidebarRows"
Cohesion: 0.22
Nodes (12): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+4 more)

### Community 243 - "OracleAction"
Cohesion: 0.21
Nodes (9): OracleAction, backend, confirm, edit, remove, Bool, OracleQueueDraft, Self (+1 more)

### Community 244 - "QueueRecoverySheet"
Cohesion: 0.18
Nodes (13): QueueRecoverySheet, .actionLabel, .controls, .current, .dispatch, .edited, .row, .unavailable (+5 more)

### Community 245 - "AccessBrowser"
Cohesion: 0.24
Nodes (9): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, URL (+1 more)

### Community 246 - "ComposerInput"
Cohesion: 0.22
Nodes (8): ComposerInput, DraftEditor, CGSize, Color, Int, ProposedViewSize, UITextView, UITextViewDelegate

### Community 247 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 248 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 249 - "recordValue"
Cohesion: 0.23
Nodes (14): backgroundHandoff(), errorValue(), notificationKind(), parsedValue(), rawTailText(), recordValue(), shellIdFromFooter(), shellIdFromValue() (+6 more)

### Community 250 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 251 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 252 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 253 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 254 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 255 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 256 - "speech-model-archive.ts"
Cohesion: 0.24
Nodes (9): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+1 more)

### Community 257 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 258 - "Decision"
Cohesion: 0.17
Nodes (11): Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer, permission (+3 more)

### Community 259 - "DocumentSurface"
Cohesion: 0.21
Nodes (8): DocumentSurface, Bool, CGFloat, CGSize, LocalDocumentRenderer, Void, WKWebView, UIViewRepresentable

### Community 260 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 261 - "file-upload-routes.ts"
Cohesion: 0.27
Nodes (7): FileUploadError, registerFileUploadRoutes(), SessionParams, extension(), MAX_SESSION_FILE_BYTES, supportedExtensions, supportsSessionFile()

### Community 262 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 263 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 264 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 265 - "remarkSafeBreaks"
Cohesion: 0.23
Nodes (7): sameMessage(), TranscriptMessage, remarkSafeBreaks(), markdown(), SideQuestionEntry, SideQuestionPanel(), SideThread

### Community 266 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 267 - "settings-profile.test.ts"
Cohesion: 0.18
Nodes (5): resolveAppearance(), settingsProfileCacheKey, SettingsProfileTransport, cached(), MemoryStorage

### Community 268 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 269 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 270 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 271 - "recovery-context.ts"
Cohesion: 0.25
Nodes (9): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, message(), withinBytes(), sendLikeTheApp() (+1 more)

### Community 273 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 274 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 275 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 276 - "use-markdown-document.test.tsx"
Cohesion: 0.20
Nodes (4): DocumentRenderer, DocumentRendererContext, components, show()

### Community 277 - "OracleConversation"
Cohesion: 0.27
Nodes (5): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 278 - "OracleMode"
Cohesion: 0.31
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 279 - "MacReplySpeaker"
Cohesion: 0.31
Nodes (7): MacReplySpeaker, .body, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 280 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 281 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 282 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 283 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 284 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 285 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 286 - "session-unread-tracker.ts"
Cohesion: 0.29
Nodes (5): FinishedSession, SessionUnreadTracker, finished(), SessionTurnState, turnEnded()

### Community 287 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 288 - "AdminLayoutSheet"
Cohesion: 0.25
Nodes (7): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, .body

### Community 289 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 290 - "dreamer-routes.ts"
Cohesion: 0.25
Nodes (8): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema

### Community 292 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 293 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 294 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 295 - "scheduler-routes.test.ts"
Cohesion: 0.25
Nodes (7): app(), directories, headers, launcher, createStartupPhases(), StartupPhaseRecord, recorder()

### Community 296 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 297 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 298 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 299 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 300 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 301 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 303 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 304 - "KnowledgeTreeMove"
Cohesion: 0.29
Nodes (7): KnowledgeTreeMove, down, end, home, left, right, up

### Community 305 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 307 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 308 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 310 - "manager-automatic.ts"
Cohesion: 0.29
Nodes (5): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, failed, finished

### Community 311 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 312 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 316 - "background-task-adapter.test.ts"
Cohesion: 0.40
Nodes (5): MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell()

### Community 318 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.47
Nodes (4): benchmarkState(), now(), openFixture(), MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES

### Community 319 - "checkPhoneCredentials"
Cohesion: 0.60
Nodes (5): checkedCiphertext(), checkPhoneCredentials(), credential(), provisionPhoneLoginKey(), main()

### Community 320 - "skill-settings-jsonc.ts"
Cohesion: 0.60
Nodes (4): document(), parseSkillSettings(), replaceDisabledSkills(), Token

### Community 321 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 322 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 323 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 324 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 327 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 328 - "PreviewPanel"
Cohesion: 0.50
Nodes (4): PreviewPanel, .canBecomeKey, .canBecomeMain, NSPanel

## Knowledge Gaps
- **2499 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2494 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4384 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `View`, `AdminComputer`, `String`, `DraftArchive`, `KnowledgeBrowser`, `VoiceDraft`, `Origin`, `Hub`, `SentHistoryView`, `OracleAction`, `OracleConversation`, `HubSchedule`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `buildApp()` connect `app.ts` to `AgentService`, `HostTelemetrySampler`, `remote-node-client.ts`, `file-upload-routes.ts`, `SessionDetail`, `NotificationCenterService`, `ClaudeAgentService`, `cli-canary.ts`, `oracle-voice-worker.ts`, `parakeet-child.ts`, `SpeechModelId`, `ScheduleWorktreeService`, `manager-agent.ts`, `dreamer-routes.ts`, `session-knowledge-store.ts`, `session-categories.ts`, `computer-manager.ts`, `transcription-service.ts`, `ManagedSession`, `shared/audio-owners.ts`, `dreamer-service.test.ts`, `ManagerStore`, `hub-routes.ts`, `pwa.ts`, `phone-login.ts`, `manager.ts`, `HostAlertMonitor`, `oracle-voice-benchmark.ts`, `ScheduleRun`, `KnowledgeStore`, `ParakeetWorker`, `LastOpenedSessionStore`, `oracle-task-store.ts`, `SchedulerStore`, `transport.test.ts`, `ManagerProactiveInbox`, `DreamerService`, `schedule-notification-service.test.ts`, `manager-proactive-coordinator.ts`, `session-category-routes.test.ts`, `push-notification-service.ts`, `OracleDreamer.tsx`, `SchedulerDispatcher`, `server/skill-settings.ts`, `PushNotificationService`, `settings-profile-store.ts`, `manager-agent.test.ts`, `response-compression.test.ts`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `String` to `KnowledgeBrowser`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2499 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.010781982908179657 - nodes in this community are weakly interconnected._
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
