# Agentic Remote - Graphify code map

Snapshot: `773c5a0d0dc77ac02796fbcb7f78545f57450e0f052d06138a121663a807f4f8`

Source checkout: `d0f3e52df918371faa59dd3e91fe4eaa78c292e1`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1027 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1027 files · ~1,666,592 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15325 nodes · 44248 edges · 387 communities (328 shown, 41 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3219 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- String
- Workspace
- AppWorkspace
- AgentService
- api.ts
- PhoneModel
- App.tsx
- SessionStore
- Hub
- KnowledgeBrowser
- SessionDetail
- AgenticKit
- sessionKey
- oracle-voice.ts
- terminal-session.ts
- DocumentPane
- agent-service.ts
- shared/settings-profile.ts
- HubSchedule
- ManagedSession
- oracle-voice-worker.ts
- multi-node.test.ts
- OracleVoiceCoordinator
- oracle-voice-child.ts
- computer-manager.ts
- SessionService
- RemoteNodeClient
- react
- ManagerAssistant.tsx
- BackgroundTaskSnapshot
- client.ts
- ManagerStore
- Data
- claude-agent-service.ts
- app.ts
- SpeechModelId
- LocalDocument
- transcription-service.ts
- oracle-voice-soak.ts
- VoiceCapture
- manager-agent.test.ts
- manager-tools.ts
- hub-routes.ts
- agentic-remote-promotion-monitor
- dreamer-store.ts
- .takeInTranscript
- contracts.ts
- send-matrix.integration.test.ts
- ManagerAgent
- transcription-models.ts
- sections.tsx
- queueConflict
- tmux-test-helpers.ts
- TmuxTerminalSessionController
- oracle-voice-integration.test.ts
- fake-voice.ts
- pwa.ts
- Desk
- ManagerMessage
- parakeet-worker.ts
- Preferences
- manager-agent.ts
- transcription-engine-config.ts
- tmux-socket-routing.test.ts
- ui-locks.pw.ts
- session-resource-clear.test.ts
- oracle-voice-security.test.ts
- oracle-task-store.ts
- agentic-remote
- NewSessionDialog.tsx
- Composer
- parakeet-child.ts
- dictation-routes.test.ts
- DreamerService
- manager-structured-memory-validation.ts
- live-dictation-host.test.ts
- UserInputReplyInput
- AdminComputer
- speech-model-downloads.ts
- ASRAsset
- use-live-dictation.ts
- live-dictation-session.ts
- SchedulerStore
- live-dictation-client.ts
- schedules.ts
- sampler.ts
- agent-service.test.ts
- background-task-adapter.ts
- Attachment
- ConnectedSweep
- PanelLayout
- live-dictation-benchmark.ts
- CopilotClientLike
- ComposerActions.tsx
- DialogFrame.tsx
- workspace-fixtures.ts
- oracle-voice-benchmark.ts
- normalizeKnowledgeRelativePath
- session-launcher.ts
- dictation/capture.ts
- agentic-remote-gate
- terminal-form-deadline.test.ts
- OracleDreamer.tsx
- dictation-routes.ts
- dreamer-progress.ts
- server/skill-settings.ts
- user-input-form.ts
- phone-login-issuer.ts
- push-notification-service.ts
- session-categories.ts
- PhoneUITests
- bundle
- KnowledgeStore
- SchedulerDispatcher
- .recoverSdkSession
- PushNotificationService
- notification-center-service.ts
- WebWorkspace
- manager-proactive-coordinator.ts
- active-sessions.ts
- session-directory.ts
- VoicePlayback
- dependencies
- setupWorkspaceFixture
- use-oracle-attachments.ts
- VoiceDraft
- Graphite
- VoiceSessionError
- schedule-recurrence.ts
- client.test.ts
- devDependencies
- node:fs/promises
- oracle-voice-config.ts
- DeviceSpeech
- agentic-remote-promotion-setup
- notification-classifier.ts
- lib.rs
- dreamer-planner.ts
- ScheduleRun
- recovery-resend-durability.test.ts
- config.rs
- dreamer-service.ts
- manager-structured-memory.ts
- ScheduleForm.tsx
- session-prefetch.ts
- Profile
- ProfileSession
- ReaderWindow
- cli-canary.ts
- manager-proactive-inbox.ts
- workspace-browser.ts
- MainWindow
- ComposerEditor
- shared/audio-owners.ts
- oracle-voice-segments.ts
- SessionOrderStore
- terminal-session.test.ts
- activity-runs.ts
- FixtureAudio
- Input
- service.ts
- SessionKnowledgeStore
- host-telemetry.ts
- AdminResourceOwner
- LocalSpeechModel
- session-patch-browser.ts
- manager-structured-memory-search.ts
- session-transcript.ts
- capture-workspace.ts
- session-knowledge-store.ts
- ASRDecoder
- scripts
- full-gate.test.ts
- .toolHost
- plan-approval.ts
- isTerminalComposerFooter
- compilerOptions
- transport.test.ts
- DictationConnection
- use-markdown-document.ts
- vite.config.ts
- ManagerStructuredMemoryStore
- oracle-voice-tickets.ts
- scheduler.test.ts
- transcription-model-routes.ts
- transcription-model-routes.test.ts
- MacReplySpeaker
- HubError
- RemoteVoiceClient
- session-reply-durability.test.ts
- compilerOptions
- LastOpenedSessionStore
- SessionCategoryStore
- session-store-providers.test.ts
- ActivityRow.tsx
- BackgroundTasksDialog.tsx
- renderer.ts
- ASRSpeech
- compilerOptions
- background-task-stop.test.ts
- HubEvent
- ManagerProactiveInbox
- session-category-routes.ts
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- HubSignal
- LocalDocumentRenderer
- TableGrid
- compilerOptions
- ManagerMemory
- use-oracle-settings.ts
- .request
- ASRTransfer
- Receiver
- LocalDocumentRenderer
- .webView
- scripts
- dreamer-schedule.ts
- alerts.test.ts
- oracle-status.test.ts
- HostMonitorView.test.tsx
- NotificationStore
- promotion-monitor.test.ts
- BoundedQueue
- PhoneSystemBrowser
- session-categories.pw.ts
- session-reorder.pw.ts
- phone-login.ts
- ReaderWorkspace
- .webView
- session-unread.pw.ts
- session-knowledge-routes.test.ts
- closed-session-sweeper.ts
- HostTelemetrySampler
- Tool
- ASRSession
- fake-vad.ts
- package.json
- projection-test-helpers.ts
- registerSessionKnowledgeRoutes
- NotificationCenterService
- oracle-voice-assets.test.ts
- session-knowledge-routes.ts
- theme-contrast.test.ts
- schedule-proposal-presentation.ts
- QueueRecoverySheet
- check-workspace-review-regressions.ts
- oracle-dock.pw.ts
- desktop.json
- response-compression.test.ts
- LargeSessionService
- session-scope.test.ts
- ActivityDetails.tsx
- ConversationAttachment.tsx
- BackgroundTasksDialog.test.tsx
- pipeline.test.tsx
- pending-echo.ts
- OraclePose
- Handler
- .oxlintrc.json
- settings-local.json
- dreamer-routes.ts
- .observe
- push-routes.ts
- schedule-launcher.test.ts
- closed-sessions.ts
- ComputersDialog.tsx
- pipeline.ts
- KnowledgeTreeMove
- Reply
- LoginClient
- fixture.py
- recently-closed.pw.ts
- manager-proactive-inbox.test.ts
- .initialize
- terminal-approval-events.ts
- html-preview.ts
- AppearancePreferences
- LoginIssue
- document-render.pw.ts
- isRecord
- notification-center.integration.test.ts
- SessionAdmissions
- session-knowledge-store.test.ts
- use-markdown-document.test.tsx
- sent-message.ts
- Failure
- OracleConversation
- OracleMode
- ProfileError
- .run
- composer_extras_fixture.py
- connected_fixture.py
- push-notification-service.test.ts
- live-dictation.pw.ts
- installed-viewport.pw.ts
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- ManagerStructuredMemoryRuntime
- manager-tools.test.ts
- ActivityRow.test.tsx
- OracleAction
- Browser
- phone_fixture.py
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- response-compression.ts
- ScheduleNotificationService
- session-category-store.ts
- bridge.rs
- Phase
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- KnowledgePosition
- session-list-collisions.test.ts
- Launch
- parity_fixture.py
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- ManagerSdkClient
- session-order-routes.test.ts
- settings.ts
- Events
- hub_admin_fixture.py
- Reading
- SessionCategoryLifecycle
- worker-handler.ts
- asr-bundle.sh
- Phase
- PreviewDeadline
- Protected
- manager-structured-memory-performance.test.ts
- promotion-setup.test.ts
- session-category-store.test.ts
- FakeRecorder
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
1. `AppWorkspace()` - 449 edges
2. `Workspace` - 385 edges
3. `AgentService` - 359 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 234 edges
6. `ManagedSession` - 198 edges
7. `buildApp()` - 181 edges
8. `ClaudeAgentService` - 144 edges
9. `Desk` - 143 edges
10. `ComputerManager` - 142 edges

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

## Communities (387 total, 41 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (283): Action, Binding, opened, dismiss, RuntimeChoice, OracleNavIcon, .body, OracleOrbit (+275 more)

### Community 1 - "String"
Cohesion: 0.01
Nodes (267): OracleAvatar, orbit, pixel, CGFloat, TextDensity, compact, large, standard (+259 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (134): Target, .canAdminister, .browserOnly, Bool, Target, Origin, Target, Session (+126 more)

### Community 3 - "AppWorkspace"
Cohesion: 0.02
Nodes (246): terminalSendOptions(), sessionFileValidationError(), askSession(), cancelSession(), clearConversation(), closeSession(), getSession(), getTranscriptionOwner() (+238 more)

### Community 4 - "AgentService"
Cohesion: 0.03
Nodes (17): agentMode(), AgentService, isTerminalNotReadyRefusal(), permissionTitle(), removeCopilotSessionFiles(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalAnswerRefused() (+9 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (179): scheduleProposalSchema, scheduleSchema, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError, submissionReceiptFromError(), TRANSCRIPT_WINDOW (+171 more)

### Community 6 - "PhoneModel"
Cohesion: 0.02
Nodes (159): PhoneLoginBrowser, PhoneLoginKeys, .items, .pages, Conversation, .body, FollowLatest, .latest (+151 more)

### Community 7 - "App.tsx"
Cohesion: 0.02
Nodes (169): WorkspaceEntry, eventReconnectDelay(), isManagerEvent(), ActivityFocusHandoff, executeCommand(), listWorkspace(), renameSession(), ActivityRowStates (+161 more)

### Community 8 - "SessionStore"
Cohesion: 0.02
Nodes (114): storage(), fixture(), restart(), directories, fakeClient(), fixture(), FixtureEvent, ForkRequest (+106 more)

### Community 9 - "Hub"
Cohesion: 0.02
Nodes (129): Key, Connection, direct, signed, Hub, .authenticatedTunnel, .fresh, .signedIn (+121 more)

### Community 10 - "KnowledgeBrowser"
Cohesion: 0.03
Nodes (109): Int, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+101 more)

### Community 11 - "SessionDetail"
Cohesion: 0.03
Nodes (18): ClaudeAgentService, isMissingClaudeSessionError(), observe(), answer(), claudeRequest(), copilotRequest(), assertSessionNotRetained(), clearRecoverySeedFailure() (+10 more)

### Community 12 - "AgenticKit"
Cohesion: 0.02
Nodes (56): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, selectedSpeechSource(), AgenticRemoteApp (+48 more)

### Community 13 - "sessionKey"
Cohesion: 0.03
Nodes (124): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionProvenance, defaultForkTitle(), getProviderRuntimeOptions(), listClosedSessions(), saveSessionUnread(), changeSessionUnread() (+116 more)

### Community 14 - "oracle-voice.ts"
Cohesion: 0.03
Nodes (112): ActiveBackendSession, apps, directories, exactArrayBuffer(), rawDataBuffer(), rawDataByteLength(), receiveNodeVoiceMessage(), sendNodeVoiceOutput() (+104 more)

### Community 15 - "terminal-session.ts"
Cohesion: 0.04
Nodes (136): terminalComposerUnreadable(), activeBottomFrame(), afterExit(), backgroundShellsAllow(), busyRowStatus(), captureBeforeDeadline(), captureForReplacement(), capturePane() (+128 more)

### Community 16 - "DocumentPane"
Cohesion: 0.02
Nodes (113): AttributedString, Block, Kind, addition, context, deletion, header, hunk (+105 more)

### Community 17 - "agent-service.ts"
Cohesion: 0.03
Nodes (110): ActiveCopilotSessions, complete(), event(), sessionWithLog(), start(), AcceptedSdkReply, ActivePrompt, activityDetailArguments() (+102 more)

### Community 18 - "shared/settings-profile.ts"
Cohesion: 0.03
Nodes (87): initializeAudioOwners(), profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+79 more)

### Community 19 - "HubSchedule"
Cohesion: 0.03
Nodes (89): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+81 more)

### Community 20 - "ManagedSession"
Cohesion: 0.05
Nodes (25): LegacyAudioOwners, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource (+17 more)

### Community 21 - "oracle-voice-worker.ts"
Cohesion: 0.03
Nodes (53): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+45 more)

### Community 22 - "multi-node.test.ts"
Cohesion: 0.03
Nodes (43): WorkspaceFixtureOptions, AgentServiceEvents, CreationRuntime, ClaudeAgentServiceEvents, ClaudeFakeSessionService, directories, FakeSessionService, routingFixture() (+35 more)

### Community 23 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (38): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+30 more)

### Community 24 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (53): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+45 more)

### Community 25 - "computer-manager.ts"
Cohesion: 0.04
Nodes (80): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), RemoteSessionListing, outdatedNode(), keepEventSocketAlive() (+72 more)

### Community 26 - "SessionService"
Cohesion: 0.03
Nodes (9): closeReason(), closeVoiceSocket(), registerNodeRoutes(), owns(), ProviderSessionService, SessionService, WorkspaceFile, WorkspaceListing (+1 more)

### Community 27 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (38): RemoteResync, RemoteSessionRead, HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers (+30 more)

### Community 28 - "react"
Cohesion: 0.05
Nodes (69): react, AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+61 more)

### Community 29 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (82): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished, cancelManager(), editQueuedManagerMessage() (+74 more)

### Community 30 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (52): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+44 more)

### Community 31 - "client.ts"
Cohesion: 0.05
Nodes (37): ManagerClientDefaults, ORACLE_VOICE_CONNECTION_TIMEOUT_MS, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason() (+29 more)

### Community 32 - "ManagerStore"
Cohesion: 0.04
Nodes (41): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+33 more)

### Community 33 - "Data"
Cohesion: 0.03
Nodes (57): DevTunnel, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription, .description (+49 more)

### Community 34 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (69): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+61 more)

### Community 35 - "app.ts"
Cohesion: 0.04
Nodes (63): RFC-9110, buildApp(), BuildAppOptions, errorStatusCode(), directories, runtimes, trusted, hub() (+55 more)

### Community 36 - "SpeechModelId"
Cohesion: 0.05
Nodes (49): ParakeetWorkerState, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, LocalTranscriptionModelsOptions, realpathOrSelf() (+41 more)

### Community 37 - "LocalDocument"
Cohesion: 0.03
Nodes (63): LocalDocument, html, mermaid, Bool, Self, EnvironmentValues, .documentViewport, LocalDocumentPanel (+55 more)

### Community 38 - "transcription-service.ts"
Cohesion: 0.04
Nodes (57): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+49 more)

### Community 39 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (36): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+28 more)

### Community 40 - "VoiceCapture"
Cohesion: 0.05
Nodes (29): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+21 more)

### Community 41 - "manager-agent.test.ts"
Cohesion: 0.04
Nodes (45): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+37 more)

### Community 42 - "manager-tools.ts"
Cohesion: 0.05
Nodes (43): DreamerMemoryMetadataRecord, APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools() (+35 more)

### Community 43 - "hub-routes.ts"
Cohesion: 0.04
Nodes (65): ClientPresence, PRESENCE_TTL_MS, addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema (+57 more)

### Community 44 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 45 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (42): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+34 more)

### Community 46 - ".takeInTranscript"
Cohesion: 0.05
Nodes (41): backgroundShellsEvidence(), contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), at(), directories, finish(), launch() (+33 more)

### Community 47 - "contracts.ts"
Cohesion: 0.04
Nodes (61): TerminalPermissionReplyState, PersistedCursor, NotificationCursor, Row, idleDaysSchema, sessionRetentionPatchSchema, sessionRetentionSchema, SdkRestartRecovery (+53 more)

### Community 48 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (64): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+56 more)

### Community 49 - "ManagerAgent"
Cohesion: 0.07
Nodes (12): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, ManagerSdkSession, sameRuntime(), TurnError (+4 more)

### Community 50 - "transcription-models.ts"
Cohesion: 0.04
Nodes (63): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+55 more)

### Community 51 - "sections.tsx"
Cohesion: 0.05
Nodes (57): AppearanceSetting, SPEECH_MODELS, CollapsedCategoriesSetting(), SettingScope(), accentThemes, appearanceOptions, collapsedCategoryOptions, notificationScopeOptions (+49 more)

### Community 52 - "queueConflict"
Cohesion: 0.04
Nodes (39): CopilotSessionLike, CopilotTasksApi, nextVoiceControl(), openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused() (+31 more)

### Community 53 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (65): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+57 more)

### Community 54 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (28): awaitingRelaunch(), copilotCommand(), endProbeSession(), matchesCompletedTerminalPlan(), matchesRenderedFolder(), matchesTerminalOwner(), matchMcpApproval(), matchNativeApproval() (+20 more)

### Community 55 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (37): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+29 more)

### Community 56 - "fake-voice.ts"
Cohesion: 0.05
Nodes (17): fixtureFrontendBuildCommand, fixtureFrontendDist, beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController (+9 more)

### Community 57 - "pwa.ts"
Cohesion: 0.07
Nodes (67): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+59 more)

### Community 58 - "Desk"
Cohesion: 0.05
Nodes (45): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+37 more)

### Community 59 - "ManagerMessage"
Cohesion: 0.05
Nodes (23): FakeManager, ProactiveManager, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent (+15 more)

### Community 60 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (26): InstantChild, ParakeetChildOptions, abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess (+18 more)

### Community 61 - "Preferences"
Cohesion: 0.05
Nodes (56): Catalog, FolderDefault, .body, .saved, HubPreferences, .local, .p, .space (+48 more)

### Community 62 - "manager-agent.ts"
Cohesion: 0.06
Nodes (57): DreamerProgressEntry, DreamerProgressView, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, messagePriority() (+49 more)

### Community 63 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (50): ENVIRONMENT, Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES (+42 more)

### Community 64 - "tmux-socket-routing.test.ts"
Cohesion: 0.05
Nodes (48): listSocketPanePids(), parseProcessStat(), listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoots, Fixture, sandboxMenu (+40 more)

### Community 65 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (41): scale, { values }, startFixtureFrontend(), fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget (+33 more)

### Community 66 - "session-resource-clear.test.ts"
Cohesion: 0.04
Nodes (49): ClaudeSdk, cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle(), deferred() (+41 more)

### Community 67 - "oracle-voice-security.test.ts"
Cohesion: 0.05
Nodes (30): FakeVoiceEngine, sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine, apps, config, configFixture() (+22 more)

### Community 68 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (41): DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp() (+33 more)

### Community 69 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 70 - "NewSessionDialog.tsx"
Cohesion: 0.07
Nodes (53): NewSessionBackendSetting, activateSession(), configureRuntime(), createSession(), getRuntimeOptions(), listHistory(), reopenInterruptedSession(), shortcutKeys() (+45 more)

### Community 71 - "Composer"
Cohesion: 0.05
Nodes (50): Focus, oracle, search, session, side, Composer, .action, .active (+42 more)

### Community 72 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 73 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (35): apps, connect(), Inbox, open(), other, pair(), rawText(), requestJson() (+27 more)

### Community 74 - "DreamerService"
Cohesion: 0.10
Nodes (15): activeDreamerMemoryIds(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), safeRunError(), uniqueSessionRefs() (+7 more)

### Community 75 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 76 - "live-dictation-host.test.ts"
Cohesion: 0.06
Nodes (27): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngineState (+19 more)

### Community 77 - "UserInputReplyInput"
Cohesion: 0.06
Nodes (11): isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), TerminalFormContinuation, TerminalFormReplyError, TerminalSessionController, ConfigureRuntimeInput, PendingPermission (+3 more)

### Community 78 - "AdminComputer"
Cohesion: 0.08
Nodes (33): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+25 more)

### Community 79 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 80 - "ASRAsset"
Cohesion: 0.08
Nodes (32): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+24 more)

### Community 81 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (32): WorkspaceFixtureState, DictationCapabilities, caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp() (+24 more)

### Community 82 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (17): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+9 more)

### Community 83 - "SchedulerStore"
Cohesion: 0.11
Nodes (10): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), retainedHistory(), ScheduleProposal (+2 more)

### Community 84 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (20): TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps, ClientState (+12 more)

### Community 85 - "schedules.ts"
Cohesion: 0.06
Nodes (47): recordScheduleProposals(), proposalInput, scheduleTools(), recordScheduleReplacement(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets() (+39 more)

### Community 86 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 87 - "agent-service.test.ts"
Cohesion: 0.06
Nodes (26): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+18 more)

### Community 88 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (51): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+43 more)

### Community 89 - "Attachment"
Cohesion: 0.09
Nodes (33): Attachment, Bool, Int, Self, URL, ImageUse, paste, thumbnail (+25 more)

### Community 90 - "ConnectedSweep"
Cohesion: 0.15
Nodes (21): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel, .canBecomeKey (+13 more)

### Community 91 - "PanelLayout"
Cohesion: 0.07
Nodes (33): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+25 more)

### Community 92 - "live-dictation-benchmark.ts"
Cohesion: 0.07
Nodes (31): execFileAsync, RealVoiceState, batchText(), Clip, dictate(), fixtureDirectory, listen(), main() (+23 more)

### Community 93 - "CopilotClientLike"
Cohesion: 0.04
Nodes (31): CopilotClientLike, at(), Catalog, deferred(), fixture(), fixtures, listed(), releases (+23 more)

### Community 94 - "ComposerActions.tsx"
Cohesion: 0.07
Nodes (23): families, modelFamily, shortModelName(), repositoryModels, AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), ComposerActions() (+15 more)

### Community 95 - "DialogFrame.tsx"
Cohesion: 0.07
Nodes (35): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+27 more)

### Community 96 - "workspace-fixtures.ts"
Cohesion: 0.06
Nodes (36): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, oracleHostStatusFixture() (+28 more)

### Community 97 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (40): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+32 more)

### Community 98 - "normalizeKnowledgeRelativePath"
Cohesion: 0.08
Nodes (38): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), SessionKnowledgeBinding, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath() (+30 more)

### Community 99 - "session-launcher.ts"
Cohesion: 0.06
Nodes (29): awaitTermination(), LaunchCreations, apps, directories, directory(), runtime(), sdkOnlyCopilot(), services (+21 more)

### Community 100 - "dictation/capture.ts"
Cohesion: 0.06
Nodes (25): DICTATION_OWNER_CHANGED_MESSAGE, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+17 more)

### Community 101 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 102 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (34): reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks, scopedPath() (+26 more)

### Community 103 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (35): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), reconcileUnseenPairingReply(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings() (+27 more)

### Community 104 - "dictation-routes.ts"
Cohesion: 0.10
Nodes (25): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+17 more)

### Community 105 - "dreamer-progress.ts"
Cohesion: 0.09
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 106 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 107 - "user-input-form.ts"
Cohesion: 0.08
Nodes (42): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+34 more)

### Community 108 - "phone-login-issuer.ts"
Cohesion: 0.11
Nodes (39): account, checkAccess(), checkCli(), checkedCiphertext(), checkPhoneCredentials(), cliProfile, commandOptions(), connect (+31 more)

### Community 109 - "push-notification-service.ts"
Cohesion: 0.12
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 110 - "session-categories.ts"
Cohesion: 0.09
Nodes (39): CategoryState, applySessionCategoryChange(), clamp(), CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), newSessionCategoryId(), sameKeys() (+31 more)

### Community 111 - "PhoneUITests"
Cohesion: 0.11
Nodes (9): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, XCTest (+1 more)

### Community 112 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 113 - "KnowledgeStore"
Cohesion: 0.10
Nodes (16): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+8 more)

### Community 114 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 115 - ".recoverSdkSession"
Cohesion: 0.11
Nodes (9): foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), TerminalPlanDelivery, isEventBackedTerminalPermission(), isTerminalFolderTrustPermission(), TerminalApprovalRequest (+1 more)

### Community 116 - "PushNotificationService"
Cohesion: 0.11
Nodes (8): start(), genericPayload(), OracleEventSource, PushNotificationService, pushFixture(), scoped(), NotificationCategory, NotificationPayload

### Community 117 - "notification-center-service.ts"
Cohesion: 0.08
Nodes (32): NotificationCursors, booleanQuery, filters, params, registerNotificationRoutes(), cursorSchema, durableState(), emptyState() (+24 more)

### Community 118 - "WebWorkspace"
Cohesion: 0.08
Nodes (28): HubWebView, .body, Page, WKWebView, Destination, allow, deny, Bool (+20 more)

### Community 119 - "manager-proactive-coordinator.ts"
Cohesion: 0.10
Nodes (14): automaticTurns(), event(), batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, SessionLifecycle (+6 more)

### Community 120 - "active-sessions.ts"
Cohesion: 0.09
Nodes (35): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+27 more)

### Community 121 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 122 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 123 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 124 - "setupWorkspaceFixture"
Cohesion: 0.06
Nodes (20): desktop, devices, long, open(), phone, veryLong, devices, markedState() (+12 more)

### Community 125 - "use-oracle-attachments.ts"
Cohesion: 0.11
Nodes (28): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+20 more)

### Community 126 - "VoiceDraft"
Cohesion: 0.13
Nodes (23): AnyObject, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration, Float, Int (+15 more)

### Community 127 - "Graphite"
Cohesion: 0.06
Nodes (34): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+26 more)

### Community 128 - "VoiceSessionError"
Cohesion: 0.15
Nodes (8): acquisitionCancelled(), asSessionError(), disconnectCause(), EngineVoiceBackendSession, isAcquisitionCancelled(), VoiceBackendAcquisitionCancelled, VoiceSessionError, waitForAcquisition()

### Community 129 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 130 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 131 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 132 - "node:fs/promises"
Cohesion: 0.10
Nodes (24): createProcessProcReader(), isUnavailableProcess(), parseProcessParameters(), ProcessProcReader, ProcessStat, expectProc(), ProcessFixture, processStatFixture() (+16 more)

### Community 133 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 134 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 135 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 136 - "notification-classifier.ts"
Cohesion: 0.12
Nodes (28): attentionClosed(), attentionSeed(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, notificationIdentity(), record() (+20 more)

### Community 137 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 138 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (33): activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem(), digest() (+25 more)

### Community 139 - "ScheduleRun"
Cohesion: 0.16
Nodes (13): LaunchPrimitives, provenance(), ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation (+5 more)

### Community 140 - "recovery-resend-durability.test.ts"
Cohesion: 0.08
Nodes (29): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+21 more)

### Community 141 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 142 - "dreamer-service.ts"
Cohesion: 0.09
Nodes (23): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, DreamerProgressLimits, boundedText(), DreamerPlannerExecutionInput, DreamerServiceOptions, directories (+15 more)

### Community 143 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (29): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+21 more)

### Community 144 - "ScheduleForm.tsx"
Cohesion: 0.13
Nodes (25): CLAUDE_SCHEDULE_UNAVAILABLE_REASON, ScheduleTarget, FolderPicker(), browse(), editableSchedule(), recurrenceSummary(), runDuration(), scheduleError() (+17 more)

### Community 145 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (23): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, readsPassively() (+15 more)

### Community 146 - "Profile"
Cohesion: 0.10
Nodes (16): Approval, PrivateLAN, Encoder, Key, URL, Profile, .address, ProfileOffer (+8 more)

### Community 147 - "ProfileSession"
Cohesion: 0.11
Nodes (23): Action, add, connect, disconnect, install, openWeb, pick, remove (+15 more)

### Community 148 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 149 - "cli-canary.ts"
Cohesion: 0.12
Nodes (16): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+8 more)

### Community 150 - "manager-proactive-inbox.ts"
Cohesion: 0.09
Nodes (33): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+25 more)

### Community 151 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 152 - "MainWindow"
Cohesion: 0.08
Nodes (27): .remaining, Group, .id, SidebarRows, Bool, Category, Int, Key (+19 more)

### Community 153 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 154 - "shared/audio-owners.ts"
Cohesion: 0.10
Nodes (21): DelegatedTranscriptionService, transcriptionMultipartOptions, audioOwnerPin, AudioOwnerValidation, isAudioOwnerBinding(), migrateLegacyAudioOwner(), PINNED_DICTATION_TICKETS_PATH, PINNED_TRANSCRIPTION_PATH (+13 more)

### Community 155 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 156 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 157 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (26): parseTerminalUpdateNotice(), terminalChecklistState(), terminalFormCommitKeys(), bracketedTabPane, clearFixture(), desktopInstallPane, directories, downloadedUpdateFooter (+18 more)

### Community 158 - "activity-runs.ts"
Cohesion: 0.11
Nodes (26): activityKindFromMessage(), activityPresentation(), compactActivityText(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+18 more)

### Community 159 - "FixtureAudio"
Cohesion: 0.09
Nodes (14): LocalSpeechEvent, failed, text, FixtureAudio, Float, Locale, MainActor, Void (+6 more)

### Community 160 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 161 - "service.ts"
Cohesion: 0.11
Nodes (15): prefixes, session, trusted, untrusted, HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError() (+7 more)

### Community 162 - "SessionKnowledgeStore"
Cohesion: 0.14
Nodes (7): bindingKey(), nextBindingRevision(), rollbackRoot(), RootCatalog, SessionKnowledgeStore, stateSchema, UpdateSessionKnowledgeRootInput

### Community 163 - "host-telemetry.ts"
Cohesion: 0.11
Nodes (27): emit(), aggregate, DiskSpaceSchema, HOST_TELEMETRY_CAPABILITY_VERSION, HOST_TELEMETRY_INVALID_CLOSE_CODE, HostHistorySchema, HostInfoSchema, HostMetricAggregate (+19 more)

### Community 164 - "AdminResourceOwner"
Cohesion: 0.11
Nodes (20): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+12 more)

### Community 165 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 166 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+19 more)

### Community 167 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (24): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+16 more)

### Community 168 - "session-transcript.ts"
Cohesion: 0.13
Nodes (23): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), prefetchCandidates(), carrySnapshotTranscripts(), currentSessionEventSequence(), nextSessionEventSequence(), projectSessionResponse() (+15 more)

### Community 169 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 170 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (24): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+16 more)

### Community 171 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 172 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 173 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 174 - ".toolHost"
Cohesion: 0.12
Nodes (4): ManagerHub, PermissionReplyInput, RenameSessionInput, SendMessageInput

### Community 175 - "plan-approval.ts"
Cohesion: 0.14
Nodes (13): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PLAN_FEEDBACK_LIMIT, PlanApproval (+5 more)

### Community 176 - "isTerminalComposerFooter"
Cohesion: 0.12
Nodes (23): boxedComposerFrame(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFrameText(), composerHasFocus(), composerRowText(), cursorComposerFrame(), DOWNLOADED_UPDATE_LAYOUTS (+15 more)

### Community 177 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 178 - "transport.test.ts"
Cohesion: 0.13
Nodes (13): registerHostTelemetryRoutes(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, HostTelemetrySocket, readingFixture(), empty (+5 more)

### Community 179 - "DictationConnection"
Cohesion: 0.22
Nodes (6): DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), rawBuffer(), DictationFinalReason

### Community 180 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (18): build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing(), Level (+10 more)

### Community 181 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 182 - "ManagerStructuredMemoryStore"
Cohesion: 0.24
Nodes (7): capturePrompt(), digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMetadataSnapshot, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 183 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 184 - "scheduler.test.ts"
Cohesion: 0.13
Nodes (14): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput(), directories (+6 more)

### Community 185 - "transcription-model-routes.ts"
Cohesion: 0.17
Nodes (15): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+7 more)

### Community 186 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 187 - "MacReplySpeaker"
Cohesion: 0.13
Nodes (17): LocalSpeechReply, Target, DictationBar, .apple, MacReplySpeaker, OracleVoiceControls, .body, .conversation (+9 more)

### Community 188 - "HubError"
Cohesion: 0.09
Nodes (22): HubError, access, changed, .endsConnection, .errorDescription, invalidAttachment, invalidInput, invalidOrigin (+14 more)

### Community 189 - "RemoteVoiceClient"
Cohesion: 0.23
Nodes (7): VoiceBackendDisconnectCause, closeReason(), remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient, RemoteVoiceDisconnectError, sendSocket()

### Community 190 - "session-reply-durability.test.ts"
Cohesion: 0.14
Nodes (17): assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer (+9 more)

### Community 191 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 192 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 193 - "SessionCategoryStore"
Cohesion: 0.27
Nodes (5): key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 194 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (10): claude(), clearFixture(), copilot(), disk, event(), fixtures, holdOtherWrite(), releases (+2 more)

### Community 195 - "ActivityRow.tsx"
Cohesion: 0.23
Nodes (16): toolCallIdFromActivityId(), ActivityStatus, activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), formatActivityDuration(), activityDurationText(), activitySummaryLabel() (+8 more)

### Community 196 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 197 - "renderer.ts"
Cohesion: 0.14
Nodes (10): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, RendererWorker, synchronousRenderer, FakeWorker (+2 more)

### Community 198 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 199 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 200 - "background-task-stop.test.ts"
Cohesion: 0.17
Nodes (15): BackgroundTaskProjector, backgroundTasksFromEvents(), completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell() (+7 more)

### Community 201 - "HubEvent"
Cohesion: 0.11
Nodes (11): ComputerManagerEvents, NotificationRecorder, HubEventSource, headers, hub(), offlineOwner, offlineTarget, run() (+3 more)

### Community 202 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 203 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 204 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 205 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 206 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 207 - "HubSignal"
Cohesion: 0.13
Nodes (15): EventFeed, HubSignal, catalog, oracle, roster, tail, tasks, Never (+7 more)

### Community 208 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 209 - "TableGrid"
Cohesion: 0.18
Nodes (14): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid, CGRect (+6 more)

### Community 210 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 211 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 212 - "use-oracle-settings.ts"
Cohesion: 0.18
Nodes (12): getManager(), updateManagerSettings(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps, models (+4 more)

### Community 213 - ".request"
Cohesion: 0.19
Nodes (10): Additional, Profile, .connectionName, .connectionTitle, ProfileForm, ProfileSettings, .body, .p (+2 more)

### Community 214 - "ASRTransfer"
Cohesion: 0.14
Nodes (16): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+8 more)

### Community 215 - "Receiver"
Cohesion: 0.16
Nodes (10): NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session, UUID (+2 more)

### Community 216 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (11): LocalDocumentRenderer, .shell, Bool, CGFloat, Never, Task, Void, WKContentRuleList (+3 more)

### Community 217 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 218 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 219 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 220 - "alerts.test.ts"
Cohesion: 0.15
Nodes (9): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), classifyHostNotification() (+1 more)

### Community 221 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 222 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 223 - "NotificationStore"
Cohesion: 0.25
Nodes (4): matchesNotification(), NotificationStore, setup(), NotificationFilter

### Community 224 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 225 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 226 - "PhoneSystemBrowser"
Cohesion: 0.21
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 227 - "session-categories.pw.ts"
Cohesion: 0.16
Nodes (12): bounds(), build(), categorizedState(), devices, drag(), middle(), open(), Point (+4 more)

### Community 228 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 229 - "phone-login.ts"
Cohesion: 0.16
Nodes (11): Attempt, registerPhoneLogin(), seal(), suite, app(), fixture(), keyPair(), point() (+3 more)

### Community 230 - "ReaderWorkspace"
Cohesion: 0.16
Nodes (9): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), storeWidth() (+1 more)

### Community 231 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 232 - "session-unread.pw.ts"
Cohesion: 0.14
Nodes (8): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks

### Community 233 - "session-knowledge-routes.test.ts"
Cohesion: 0.14
Nodes (10): ServerRole, SessionMetadataLookup, disk, FakeManager, fixtures, gate(), holdWrite(), releases (+2 more)

### Community 234 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 236 - "Tool"
Cohesion: 0.13
Nodes (14): Tool, archive, clear, close, delete, fork, .id, queue (+6 more)

### Community 237 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 238 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 239 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 240 - "projection-test-helpers.ts"
Cohesion: 0.17
Nodes (11): sessionLog(), BackgroundTaskEventOptions, MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell(), syntheticLog() (+3 more)

### Community 241 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 243 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 244 - "session-knowledge-routes.ts"
Cohesion: 0.13
Nodes (10): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+2 more)

### Community 245 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 246 - "schedule-proposal-presentation.ts"
Cohesion: 0.23
Nodes (13): scheduleProviderUnavailableReason(), days, labels, proposalChanges(), proposalConsequence(), proposalSchedule, proposalTiming(), proposalUnavailableReason() (+5 more)

### Community 247 - "QueueRecoverySheet"
Cohesion: 0.18
Nodes (13): QueueRecoverySheet, .actionLabel, .controls, .current, .dispatch, .edited, .row, .unavailable (+5 more)

### Community 248 - "check-workspace-review-regressions.ts"
Cohesion: 0.15
Nodes (11): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+3 more)

### Community 249 - "oracle-dock.pw.ts"
Cohesion: 0.14
Nodes (5): dreamerWithTasks, devices, oracleLauncher(), FIXTURE_NOW, SendManagerMessageInput

### Community 250 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 251 - "response-compression.test.ts"
Cohesion: 0.15
Nodes (11): apps, directories, hookApp(), jsonText(), largeCall, largeCallOutput, largeFile, runtime() (+3 more)

### Community 253 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 254 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 255 - "ConversationAttachment.tsx"
Cohesion: 0.25
Nodes (11): CopyTextButton(), copy(), copyText(), copyWithSelection(), AttachmentChip(), copy(), ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 256 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 257 - "pipeline.test.tsx"
Cohesion: 0.20
Nodes (10): documentJsx(), documentUrlTransform(), components, drawn(), drawnPage(), fixtures, html(), today() (+2 more)

### Community 258 - "pending-echo.ts"
Cohesion: 0.25
Nodes (10): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 259 - "OraclePose"
Cohesion: 0.15
Nodes (13): OraclePose, idle, .isWorking, .label, listening, offline, recovering, replied (+5 more)

### Community 260 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 261 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 262 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 263 - "dreamer-routes.ts"
Cohesion: 0.19
Nodes (11): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+3 more)

### Community 264 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 265 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 266 - "schedule-launcher.test.ts"
Cohesion: 0.18
Nodes (11): ScheduleLauncherHost, directories, dispatchers, fixture(), folderTrustPermission, managers, pairingGeneration(), permission (+3 more)

### Community 267 - "closed-sessions.ts"
Cohesion: 0.24
Nodes (12): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), markdown (+4 more)

### Community 268 - "ComputersDialog.tsx"
Cohesion: 0.24
Nodes (10): addComputer(), reconnectComputer(), replaceComputer(), ComputersBody(), reconnect(), remove(), submit(), submitReplacement() (+2 more)

### Community 269 - "pipeline.ts"
Cohesion: 0.26
Nodes (12): documentOpening(), documentParts(), documentRenderEvents(), drawSteps(), growable, htmlBlocks, isDiagram(), processor (+4 more)

### Community 270 - "KnowledgeTreeMove"
Cohesion: 0.17
Nodes (11): Directory.Item, .directory, KnowledgeTreeMove, down, end, home, left, right (+3 more)

### Community 271 - "Reply"
Cohesion: 0.30
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int

### Community 272 - "LoginClient"
Cohesion: 0.27
Nodes (8): LoginClient, Bool, CheckedContinuation, Error, Never, NSXPCConnection, Task, Void

### Community 273 - "fixture.py"
Cohesion: 0.17
Nodes (4): Run the actual Swift clients against a disposable, loopback-only hub., Lifecycle, Synthetic lifecycle admissions, identity checks, and delivery receipts., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 274 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 275 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 276 - ".initialize"
Cohesion: 0.24
Nodes (4): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 277 - "terminal-approval-events.ts"
Cohesion: 0.23
Nodes (11): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+3 more)

### Community 278 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 279 - "AppearancePreferences"
Cohesion: 0.29
Nodes (7): AppearancePreferences, .accent, .avatar, .density, URL, UserDefaults, UUID

### Community 280 - "LoginIssue"
Cohesion: 0.18
Nodes (11): LoginIssue, cancelled, .errorDescription, execution, grant, invalidCLI, login, ports (+3 more)

### Community 282 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 283 - "notification-center.integration.test.ts"
Cohesion: 0.20
Nodes (7): center(), directories, directory(), hub(), now, runtimes, trusted

### Community 285 - "session-knowledge-store.test.ts"
Cohesion: 0.20
Nodes (7): SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 286 - "use-markdown-document.test.tsx"
Cohesion: 0.24
Nodes (6): partlyHeldRenderer(), renderDocumentTree(), components, eventsFor(), Reader(), useMarkdownDocument()

### Community 287 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 288 - "Failure"
Cohesion: 0.20
Nodes (10): LifecycleError, .errorDescription, refused, Failure, .errorDescription, existing, invalidIssuer, storage (+2 more)

### Community 289 - "OracleConversation"
Cohesion: 0.27
Nodes (5): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 290 - "OracleMode"
Cohesion: 0.31
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 291 - "ProfileError"
Cohesion: 0.20
Nodes (10): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+2 more)

### Community 292 - ".run"
Cohesion: 0.33
Nodes (3): ResizeSweep, Bool, Int

### Community 293 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 294 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 295 - "push-notification-service.test.ts"
Cohesion: 0.22
Nodes (6): RFC-8030, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot(), NotificationScope

### Community 296 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 297 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 298 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 299 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 300 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 301 - "ManagerStructuredMemoryRuntime"
Cohesion: 0.24
Nodes (3): initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, ManagerStructuredMemoryStatus

### Community 302 - "manager-tools.test.ts"
Cohesion: 0.22
Nodes (7): ManagerTool, categories(), claudeModels, computers, copilotModels, enableSchedulerTools(), interfere()

### Community 303 - "ActivityRow.test.tsx"
Cohesion: 0.24
Nodes (5): bashDetail(), output, raw, runningDetail(), text()

### Community 304 - "OracleAction"
Cohesion: 0.28
Nodes (6): OracleAction, backend, confirm, edit, remove, Bool

### Community 305 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 306 - "phone_fixture.py"
Cohesion: 0.39
Nodes (4): check(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 307 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 308 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 309 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 310 - "response-compression.ts"
Cohesion: 0.42
Nodes (8): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), varyOnAcceptEncoding()

### Community 312 - "session-category-store.ts"
Cohesion: 0.39
Nodes (8): Fields, isRecord(), parseState(), validName(), isCollapsedCategoryShows(), isSessionCategoryId(), isSessionCategoryKey(), sessionCategoryNameKey()

### Community 313 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 314 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 315 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 316 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 317 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 318 - "KnowledgePosition"
Cohesion: 0.39
Nodes (4): KnowledgePosition, knowledgeRestoreAction, KnowledgeRestoreState, base

### Community 319 - "session-list-collisions.test.ts"
Cohesion: 0.32
Nodes (4): kind(), sessionListCollisions(), Args, layout

### Community 320 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 321 - "parity_fixture.py"
Cohesion: 0.52
Nodes (3): handoff_row(), Parity, recovery_row()

### Community 322 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 323 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 326 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 327 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 329 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 332 - "worker-handler.ts"
Cohesion: 0.47
Nodes (4): render, scope, handleRenderRequest(), RenderRequest

### Community 333 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 334 - "Phase"
Cohesion: 0.40
Nodes (5): Phase, drawing, fallback, ready, waiting

### Community 337 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.60
Nodes (3): benchmarkState(), now(), openFixture()

### Community 338 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 339 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 341 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2414 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2409 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4201 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `View`, `String`, `Data`, `OracleConversation`, `AdminResourceOwner`, `Hub`, `KnowledgeBrowser`, `AdminComputer`, `OracleAction`, `Profile`, `HubSchedule`, `VoiceDraft`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `Data`, `String`, `Workspace`, `KnowledgeBrowser`, `HubSignal`, `HubSchedule`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `AppWorkspace()` (e.g. with `prefersLightNow()` and `readOraclePlacement()`) actually correct?**
  _`AppWorkspace()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2414 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.012195889591791773 - nodes in this community are weakly interconnected._
- **Should `String` be split into smaller, more focused modules?**
  _Cohesion score 0.01422380464296632 - nodes in this community are weakly interconnected._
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
