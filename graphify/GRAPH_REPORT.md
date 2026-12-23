# Agentic Remote - Graphify code map

Snapshot: `20a76fc0da8d53b32fc492221339e8506a42636d588f2b435d150966a8a60cd7`

Source checkout: `18bae8fecb54306165c82e03db424d5f188a96dc`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1043 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1043 files · ~1,756,228 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16095 nodes · 47032 edges · 366 communities (310 shown, 38 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3617 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Workspace
- String
- AppWorkspace
- AgentService
- KnowledgeBrowser
- api.ts
- Hub
- Desk
- SessionDetail
- View
- agent-service.ts
- Palette
- session-store.ts
- App.tsx
- SessionNavigation.tsx
- AgenticKit
- app.ts
- terminal-session.ts
- ManagerAssistant.tsx
- ManagedSession
- hub-routes.ts
- contracts.ts
- workspace-fixtures.ts
- oracle-voice-child.ts
- computer-manager.ts
- SessionService
- manager-tools.ts
- agent-service.test.ts
- ChatMessage
- oracle-voice-routes.ts
- ProfileSession
- dreamer-store.ts
- oracle-voice-worker.ts
- oracle-voice-soak.ts
- oracle-voice-security.test.ts
- client.ts
- ManagerStore
- claude-agent-service.ts
- PhoneModel
- OracleVoiceCoordinator
- send-matrix.integration.test.ts
- AdminComputer
- shared/settings-profile.ts
- sections.tsx
- SessionAction
- background-task-adapter.ts
- VoiceClientControl
- dreamer-service.ts
- agentic-remote-promotion-monitor
- oracle-voice-benchmark.ts
- BackgroundTask
- RemoteNodeClient
- oracle-voice.ts
- pwa.ts
- ManagedChecks.swift
- TmuxTerminalSessionController
- NativeLogins
- PanelLayout
- preview-features.ts
- transcription-models.ts
- tmux-test-helpers.ts
- PhonePairing
- manager-agent.ts
- react
- transcription-service.ts
- session-category-routes.test.ts
- ManagerAgent
- SpeechModelId
- ui-locks.pw.ts
- oracle-voice-integration.test.ts
- use-live-dictation.ts
- queued-dispatch.test.ts
- oracle-task-store.ts
- ReadingDocument
- TunnelProvider
- TranscriptSelection
- session-prefetch.ts
- V2Accent
- agentic-remote
- speech-model-downloads.ts
- ASRAsset
- BackgroundTaskSnapshot
- parakeet-child.ts
- tmux-socket-routing.test.ts
- manager-structured-memory-validation.ts
- notification-classifier.ts
- SchedulerStore
- recovery-resend-durability.test.ts
- sampler.ts
- src/settings-profile.ts
- DeviceSpeech
- ManagerMessage
- live-dictation-session.ts
- transcription-engine-config.ts
- Attachment
- live-dictation-host.test.ts
- fake-voice.ts
- PhoneUITests
- manager.ts
- UserInputReplyInput
- ManagedAccess
- Preferences
- dreamer-planner.ts
- parakeet-worker.ts
- dictation.ts
- notification-center-service.ts
- schedules.ts
- agentic-remote-gate
- FakeSessionService
- dictation-routes.ts
- LiveDictationClient
- PhoneUI/Style.swift
- shared/audio-owners.ts
- dictation-routes.test.ts
- push-notification-service.ts
- dreamer-progress.ts
- host-telemetry.ts
- OracleDreamer.tsx
- Profile
- session-resource-routes.test.ts
- session-resource-clear.test.ts
- ScheduleRun
- server/skill-settings.ts
- LocalDocument
- terminal-form-deadline.test.ts
- bundle
- session-categories.ts
- VoiceDraft
- oracle-dock.pw.ts
- active-sessions.ts
- terminal-session.test.ts
- session-directory.ts
- processes.ts
- VoicePlayback
- dependencies
- manager-context.ts
- shell.ts
- Data
- LocalDocumentRenderer
- KnowledgeStore
- manager-structured-memory.ts
- schedule-recurrence.ts
- client.test.ts
- LocalDocumentRenderer
- devDependencies
- normalizeKnowledgeRelativePath
- manager-proactive-coordinator.ts
- knowledge-tree.ts
- lib.rs
- LoginIssue
- agentic-remote-promotion-setup
- ReadingBlocks
- ScheduleForm.tsx
- config.rs
- PushNotificationService
- ReaderWindow
- manager-proactive-inbox.ts
- workspace-browser.ts
- schedule-proposals.ts
- ComposerEditor
- cli-canary.ts
- SessionOrderStore
- transcription-model-routes.test.ts
- Input
- schedule-launcher.ts
- ScheduleWorktreeService
- SessionKnowledgeStore
- KnowledgeRootEditor
- PhoneComposer
- session-knowledge-store.ts
- AdminResourceOwner
- HubError
- LocalSpeechModel
- HubEvent
- capture-workspace.ts
- manager-structured-memory-search.ts
- service.ts
- ParakeetWorker
- dictation/capture.ts
- ASRDecoder
- TranscriptText
- session-patch-browser.ts
- ManagerAttachment
- speech-model-catalog.ts
- scripts
- transport.test.ts
- scheduler.test.ts
- DialogFrame.tsx
- use-markdown-document.ts
- phone-login.ts
- full-gate.test.ts
- compilerOptions
- .init
- .toolHost
- ManagerStructuredMemoryStore
- SessionCategoryStore
- oracle-voice-segments.ts
- plan-approval.ts
- .sendInternal
- markdown-navigation.ts
- ProfileError
- live-dictation-benchmark.ts
- vite.config.ts
- oracle-voice-tickets.ts
- PhoneDocument
- recently-closed.pw.ts
- session-reply-durability.test.ts
- user-input-form.ts
- renderer.ts
- HubSignal
- .run
- OfflinePreview
- compilerOptions
- session-category-store.test.ts
- LastOpenedSessionStore
- NotificationRecord
- ASRSpeech
- Sidebar
- TranscriptTextView
- NSObject
- compilerOptions
- ManagerProactiveInbox
- session-category-routes.ts
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- phone-login-issuer.test.ts
- compilerOptions
- parakeet-transcription.ts
- ManagerMemory
- phone-login-issuer.ts
- ReaderWorkspace
- scripts
- oracle-status.test.ts
- HostTelemetrySampler
- promotion-monitor.test.ts
- BoundedQueue
- OracleAction
- FixtureAudio
- PhoneSystemBrowser
- live-dictation.pw.ts
- session-reorder.pw.ts
- session-knowledge-routes.ts
- pipeline.ts
- remote.ts
- closed-sessions.ts
- ASRSession
- fake-vad.ts
- package.json
- registerSessionKnowledgeRoutes
- oracle-voice-assets.test.ts
- theme-contrast.test.ts
- Handler
- desktop.json
- NotificationCenterService
- LargeSessionService
- pipeline.test.tsx
- CompositionHost
- DeviceLoginVault
- .oxlintrc.json
- settings-local.json
- .observe
- manager-proactive-inbox.test.ts
- loadPhoneLoginIssuer
- push-routes.ts
- pending-echo.ts
- ReadingRow
- fixture.py
- phone-login.test.ts
- html-preview.ts
- OracleConversation
- TabSpeech
- Reply
- connected_fixture.py
- document-render.pw.ts
- isRecord
- .initialize
- notification-center.integration.test.ts
- SessionAdmissions
- session-knowledge-store.test.ts
- DocumentHeading
- MacReplySpeaker
- composer_extras_fixture.py
- phone_fixture.py
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- checkPhoneCredentials
- use-markdown-document.test.tsx
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- ScheduleNotificationService
- session-category-store.ts
- terminal-approval-events.ts
- bridge.rs
- UserInputFieldControl
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- settings.ts
- PhoneLoginBrowser
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- asr-bundle.sh
- TranscriptCall
- .render
- simulator-relaunch.sh
- promotion-setup.test.ts
- MemoryStorage
- document-bundle.sh
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- relaunch.sh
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
1. `AppWorkspace()` - 461 edges
2. `Workspace` - 408 edges
3. `AgentService` - 359 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 234 edges
6. `ManagedSession` - 198 edges
7. `buildApp()` - 182 edges
8. `Hub` - 163 edges
9. `Desk` - 154 edges
10. `ClaudeAgentService` - 144 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts
- `deliver()` --indirect_call--> `content()`  [INFERRED]
  server/agent-service-recovery.test.ts → e2e/session-patch-browser.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (366 total, 38 thin omitted)

### Community 0 - "Workspace"
Cohesion: 0.02
Nodes (165): Target, .canAdminister, .browserOnly, DraftArchive, .directory, Entry, Bool, Key (+157 more)

### Community 1 - "String"
Cohesion: 0.02
Nodes (249): OracleFile, ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, SentCursor (+241 more)

### Community 2 - "AppWorkspace"
Cohesion: 0.02
Nodes (249): terminalSendOptions(), sessionCategoryOf(), sessionFileValidationError(), deleteSession(), saveSessionHidden(), saveSessionUnread(), AppWorkspace(), adoptConversationReplacement() (+241 more)

### Community 3 - "AgentService"
Cohesion: 0.03
Nodes (21): agentMode(), AgentService, isTerminalNotReadyRefusal(), normalizedTitle(), removeCopilotSessionFiles(), RuntimeConfigurationError, sessionInUseConflictMessage(), sessionInUseQueueMessage() (+13 more)

### Community 4 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (156): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+148 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (189): SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, DICTATION_OWNER_CHANGED_MESSAGE, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError (+181 more)

### Community 6 - "Hub"
Cohesion: 0.02
Nodes (146): Key, .path, opened, Computers, Connection, direct, signed, Envelope (+138 more)

### Community 7 - "Desk"
Cohesion: 0.02
Nodes (124): Additional, .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided (+116 more)

### Community 8 - "SessionDetail"
Cohesion: 0.03
Nodes (26): ClaudeAgentService, isMissingClaudeSessionError(), claudeOwner(), storedProvider(), observe(), answer(), claudeRequest(), copilotRequest() (+18 more)

### Community 9 - "View"
Cohesion: 0.02
Nodes (172): Action, Binding, dismiss, Decision, cancel, choices, feedback, form (+164 more)

### Community 10 - "agent-service.ts"
Cohesion: 0.02
Nodes (142): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+134 more)

### Community 11 - "Palette"
Cohesion: 0.01
Nodes (173): LocalSpeechReply, Target, OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking (+165 more)

### Community 12 - "session-store.ts"
Cohesion: 0.02
Nodes (126): complete(), event(), sessionWithLog(), start(), fixture(), directories, fakeClient(), fixture() (+118 more)

### Community 13 - "App.tsx"
Cohesion: 0.02
Nodes (140): isManagerEvent(), executeCommand(), listClosedSessions(), listWorkspace(), renameSession(), ActivityRowStates, attachmentId(), bindingMatches() (+132 more)

### Community 14 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (131): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionInterruptionCause, DEFAULT_SESSION_PROVIDER, NewSessionBackendSetting, activateSession(), listDirectories(), listHistory() (+123 more)

### Community 15 - "AgenticKit"
Cohesion: 0.02
Nodes (57): AgenticKit, AppKit, Bool, CategoryMenu, .body, .categories, .p, .space (+49 more)

### Community 16 - "app.ts"
Cohesion: 0.02
Nodes (93): RFC-9110, BrowserTestSessionService, root, serve(), work, runtime(), buildApp(), BuildAppOptions (+85 more)

### Community 17 - "terminal-session.ts"
Cohesion: 0.03
Nodes (143): activeBottomFrame(), afterExit(), boxedComposerFrame(), busyRowStatus(), captureBeforeDeadline(), captureTerminal(), cleanDialogLine(), clearAutomaticStartupPrompts() (+135 more)

### Community 18 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (111): automaticTurns(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished (+103 more)

### Community 19 - "ManagedSession"
Cohesion: 0.05
Nodes (28): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, keepEventSocketAlive(), ManagerEventSource (+20 more)

### Community 20 - "hub-routes.ts"
Cohesion: 0.02
Nodes (111): outdatedNode(), pairedNode(), FileUploadError, registerFileUploadRoutes(), SessionParams, addComputerSchema, configureRuntimeSchema, createSessionSchema (+103 more)

### Community 21 - "contracts.ts"
Cohesion: 0.03
Nodes (84): CreationRuntime, ClaudeSdk, awaitTermination(), LaunchCreations, apps, directories, directory(), runtime() (+76 more)

### Community 22 - "workspace-fixtures.ts"
Cohesion: 0.03
Nodes (73): desktop, devices, long, open(), phone, veryLong, bounds(), build() (+65 more)

### Community 23 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (58): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+50 more)

### Community 24 - "computer-manager.ts"
Cohesion: 0.04
Nodes (76): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, ClaudeAgentServiceEvents, RemoteSessionListing (+68 more)

### Community 25 - "SessionService"
Cohesion: 0.03
Nodes (9): registerNodeRoutes(), owns(), ProviderSessionService, closable(), provider(), dispatchConfirmedQueuedPromptOnOwner(), SessionService, WorkspaceFile (+1 more)

### Community 26 - "manager-tools.ts"
Cohesion: 0.03
Nodes (57): TurnContextInput, APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools() (+49 more)

### Community 27 - "agent-service.test.ts"
Cohesion: 0.03
Nodes (62): CopilotClientLike, CopilotSessionLike, deliver(), holdProbe(), fixtures, gate(), prepare(), releases (+54 more)

### Community 28 - "ChatMessage"
Cohesion: 0.04
Nodes (83): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, ChatMessage, TranscriptWindow, activityDetailFailure, detailKey() (+75 more)

### Community 29 - "oracle-voice-routes.ts"
Cohesion: 0.04
Nodes (55): exactArrayBuffer(), nodeVoiceCapabilities(), rawDataBuffer(), receiveNodeVoiceMessage(), sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes() (+47 more)

### Community 30 - "ProfileSession"
Cohesion: 0.04
Nodes (71): DevTunnel, .tunnel, UInt16, Action, add, connect, disconnect, install (+63 more)

### Community 31 - "dreamer-store.ts"
Cohesion: 0.05
Nodes (64): DreamerHistoryEntry, assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision (+56 more)

### Community 32 - "oracle-voice-worker.ts"
Cohesion: 0.04
Nodes (42): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+34 more)

### Community 33 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (39): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+31 more)

### Community 34 - "oracle-voice-security.test.ts"
Cohesion: 0.03
Nodes (50): apps, directories, EnabledOracleVoiceConfig, FakeVoiceEngine, FakeVoiceEngineCall, FakeVoiceEngineFactory, identityKey(), isCancelled() (+42 more)

### Community 35 - "client.ts"
Cohesion: 0.05
Nodes (35): ORACLE_VOICE_CONNECTION_TIMEOUT_MS, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord() (+27 more)

### Community 36 - "ManagerStore"
Cohesion: 0.04
Nodes (41): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+33 more)

### Community 37 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (68): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+60 more)

### Community 38 - "PhoneModel"
Cohesion: 0.04
Nodes (75): .body, AttentionTracker, Change, clearDrafts, connect, disconnect, forget, pick (+67 more)

### Community 39 - "OracleVoiceCoordinator"
Cohesion: 0.05
Nodes (26): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+18 more)

### Community 40 - "send-matrix.integration.test.ts"
Cohesion: 0.03
Nodes (78): TerminalPermissionReplyState, appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents() (+70 more)

### Community 41 - "AdminComputer"
Cohesion: 0.05
Nodes (63): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+55 more)

### Community 42 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (65): initializeAudioOwners(), LegacyAudioOwners, profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse() (+57 more)

### Community 43 - "sections.tsx"
Cohesion: 0.04
Nodes (70): getManager(), getRuntimeOptions(), updateManagerSettings(), validateSessionDirectory(), shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding() (+62 more)

### Community 44 - "SessionAction"
Cohesion: 0.03
Nodes (70): PreviousSession, .id, Session, .queueSize, .retained, SessionControls, .active, .canChangeRuntime (+62 more)

### Community 45 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (77): projected(), sessionLog(), addActivity(), attachmentModeValue(), backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, backgroundTasksFromEvents() (+69 more)

### Community 46 - "VoiceClientControl"
Cohesion: 0.05
Nodes (29): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+21 more)

### Community 47 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (38): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema (+30 more)

### Community 48 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 49 - "oracle-voice-benchmark.ts"
Cohesion: 0.04
Nodes (65): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions (+57 more)

### Community 50 - "BackgroundTask"
Cohesion: 0.05
Nodes (44): Connection, nextVoiceControl(), Client, apps, directories, FakeManager, fixture(), trusted (+36 more)

### Community 51 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (21): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+13 more)

### Community 52 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (53): VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES (+45 more)

### Community 53 - "pwa.ts"
Cohesion: 0.06
Nodes (74): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getProviderRuntimeOptions(), getPushDevices(), getPushPublicKey() (+66 more)

### Community 54 - "ManagedChecks.swift"
Cohesion: 0.08
Nodes (41): URLProtocol, SafariPage, Bool, .body, AccessFixture, .body, approve(), coldLaunch() (+33 more)

### Community 55 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (26): isSessionScopeLauncher(), sessionLaunchCommand(), operation, composer(), processAdapter, awaitingRelaunch(), copilotCommand(), endProbeSession() (+18 more)

### Community 56 - "NativeLogins"
Cohesion: 0.11
Nodes (29): LoginVault, LoginControl, LoginLease, .current, .hasFocus, LoginRecord, LoginScope, NativeAuthorization (+21 more)

### Community 57 - "PanelLayout"
Cohesion: 0.05
Nodes (53): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+45 more)

### Community 58 - "preview-features.ts"
Cohesion: 0.06
Nodes (47): hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+39 more)

### Community 59 - "transcription-models.ts"
Cohesion: 0.04
Nodes (62): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+54 more)

### Community 60 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (64): startAgentAfterClear(), exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens (+56 more)

### Community 61 - "PhonePairing"
Cohesion: 0.04
Nodes (54): PhoneLogin, PhoneLoginKeys, Bool, Key, Conversation, .body, FollowLatest, .latest (+46 more)

### Community 62 - "manager-agent.ts"
Cohesion: 0.04
Nodes (35): automaticPayload(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig (+27 more)

### Community 63 - "react"
Cohesion: 0.05
Nodes (38): react, families, modelFamily, shortModelName(), repositoryModels, AttachmentStrip(), Composer(), composerSteeringUnavailableReason() (+30 more)

### Community 64 - "transcription-service.ts"
Cohesion: 0.05
Nodes (49): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+41 more)

### Community 65 - "session-category-routes.test.ts"
Cohesion: 0.04
Nodes (37): ServerRole, conversation, directories, hub, transcription, connections, fixture(), managers (+29 more)

### Community 66 - "ManagerAgent"
Cohesion: 0.08
Nodes (12): checkContent(), delay(), discover(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), TurnError (+4 more)

### Community 67 - "SpeechModelId"
Cohesion: 0.06
Nodes (35): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, LocalTranscriptionModelsOptions, SpeechModelLocation, speechModelPaths, choiceSchema (+27 more)

### Community 68 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (43): scale, { values }, oracleHostStatusFixture(), fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget (+35 more)

### Community 69 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (34): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+26 more)

### Community 70 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (40): DictationCapabilities, caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan() (+32 more)

### Community 71 - "queued-dispatch.test.ts"
Cohesion: 0.05
Nodes (37): openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+29 more)

### Community 72 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 73 - "ReadingDocument"
Cohesion: 0.10
Nodes (25): ReadingDocument, Boundary, Endpoint, Excerpt, path, Slice, Span, Bool (+17 more)

### Community 74 - "TunnelProvider"
Cohesion: 0.06
Nodes (40): TunnelProvider, entra, github, .name, LoginPreview, .provider, AccessBrowser, .waiting (+32 more)

### Community 75 - "TranscriptSelection"
Cohesion: 0.06
Nodes (32): .patch, EnvironmentValues, .transcriptFragment, FragmentKey, ReadingDocument.Block, .displayedRows, SessionValueActions, .body (+24 more)

### Community 76 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (45): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE (+37 more)

### Community 77 - "V2Accent"
Cohesion: 0.05
Nodes (49): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+41 more)

### Community 78 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 79 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (35): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+27 more)

### Community 80 - "ASRAsset"
Cohesion: 0.08
Nodes (34): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+26 more)

### Community 81 - "BackgroundTaskSnapshot"
Cohesion: 0.06
Nodes (38): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+30 more)

### Community 82 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 83 - "tmux-socket-routing.test.ts"
Cohesion: 0.06
Nodes (46): listSocketPanePids(), listTmuxPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), Fixture, sandboxMenu, terminalApprovalFixtures (+38 more)

### Community 84 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 85 - "notification-classifier.ts"
Cohesion: 0.07
Nodes (41): computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed(), classifyHostNotification() (+33 more)

### Community 86 - "SchedulerStore"
Cohesion: 0.10
Nodes (10): fixture(), pairingGeneration(), session(), failure(), occurrenceKey(), SchedulerStore, retainedHistory(), ScheduleProposal (+2 more)

### Community 87 - "recovery-resend-durability.test.ts"
Cohesion: 0.06
Nodes (37): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+29 more)

### Community 88 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 89 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (28): NewSessionRuntime, sameSettingValue(), SettingsChange, SettingsProfileKey, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom() (+20 more)

### Community 90 - "DeviceSpeech"
Cohesion: 0.06
Nodes (41): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+33 more)

### Community 91 - "ManagerMessage"
Cohesion: 0.06
Nodes (23): FakeManager, FakeVoiceState, ProactiveManager, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError() (+15 more)

### Community 92 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (17): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+9 more)

### Community 93 - "transcription-engine-config.ts"
Cohesion: 0.07
Nodes (45): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+37 more)

### Community 94 - "Attachment"
Cohesion: 0.08
Nodes (36): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+28 more)

### Community 95 - "live-dictation-host.test.ts"
Cohesion: 0.07
Nodes (27): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+19 more)

### Community 96 - "fake-voice.ts"
Cohesion: 0.07
Nodes (12): ActiveBackendSession, beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance (+4 more)

### Community 97 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 98 - "manager.ts"
Cohesion: 0.05
Nodes (27): OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults, FakeBackend (+19 more)

### Community 99 - "UserInputReplyInput"
Cohesion: 0.07
Nodes (11): isUncertainDelivery(), persistedFormAnswer(), terminalAnswerRefused(), TerminalFormContinuation, TerminalFormReplyError, TerminalSessionController, PendingPermission, PendingUserInput (+3 more)

### Community 100 - "ManagedAccess"
Cohesion: 0.09
Nodes (30): AuthenticationMethod, EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess (+22 more)

### Community 101 - "Preferences"
Cohesion: 0.06
Nodes (41): Preferences, .appDetails, .body, .detail, .hasHub, .hubOwner, .missingRoster, .p (+33 more)

### Community 102 - "dreamer-planner.ts"
Cohesion: 0.07
Nodes (35): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+27 more)

### Community 103 - "parakeet-worker.ts"
Cohesion: 0.07
Nodes (23): ENVIRONMENT, InstantChild, ParakeetChildOptions, ChildHandle, PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetWorkerDependencies, ParakeetWorkerOptions (+15 more)

### Community 104 - "dictation.ts"
Cohesion: 0.10
Nodes (27): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+19 more)

### Community 105 - "notification-center-service.ts"
Cohesion: 0.08
Nodes (28): start(), NotificationCursors, booleanQuery, filters, params, cursorSchema, durableState(), emptyState() (+20 more)

### Community 106 - "schedules.ts"
Cohesion: 0.07
Nodes (39): ScheduleAttentionSession, deferUnboundWorktree(), encodeState(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins() (+31 more)

### Community 107 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 108 - "FakeSessionService"
Cohesion: 0.06
Nodes (4): FakeSessionService, DispatchConfirmedQueuedPromptInput, DispatchQueuedPromptInput, QueuedPromptDispatchResult

### Community 109 - "dictation-routes.ts"
Cohesion: 0.10
Nodes (26): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+18 more)

### Community 110 - "LiveDictationClient"
Cohesion: 0.08
Nodes (14): DictationClientMessage, PcmCapture, cancelled(), ClientDeps, DictationSocket, errorMessage(), FALLBACK_CODES, fetchDictationCapabilities() (+6 more)

### Community 111 - "PhoneUI/Style.swift"
Cohesion: 0.06
Nodes (40): .title, Accent, agentic, .colors, ember, ocean, rose, teal (+32 more)

### Community 112 - "shared/audio-owners.ts"
Cohesion: 0.08
Nodes (32): DelegatedTranscriptionOptions, DelegatedTranscriptionService, unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes() (+24 more)

### Community 113 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (23): apps, BlockingStartEngine, connect(), Inbox, open(), other, pair(), rawText() (+15 more)

### Community 114 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 115 - "dreamer-progress.ts"
Cohesion: 0.09
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSource (+11 more)

### Community 116 - "host-telemetry.ts"
Cohesion: 0.08
Nodes (39): MinuteAccumulator, emit(), aggregate, DiskSpaceSchema, HostHistorySchema, HostInfoSchema, HostMetric, HostMetricAggregate (+31 more)

### Community 117 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (34): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+26 more)

### Community 118 - "Profile"
Cohesion: 0.07
Nodes (26): Approval, PrivateLAN, Bool, Encoder, Key, URL, Appearance, graphite (+18 more)

### Community 119 - "session-resource-routes.test.ts"
Cohesion: 0.05
Nodes (25): hubComputer, workstation, apps, directories, hookApp(), jsonText(), largeCall, largeCallOutput (+17 more)

### Community 120 - "session-resource-clear.test.ts"
Cohesion: 0.06
Nodes (33): cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle(), apps, directories (+25 more)

### Community 121 - "ScheduleRun"
Cohesion: 0.18
Nodes (6): ScheduleLauncher, SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight(), ScheduleRun

### Community 122 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 123 - "LocalDocument"
Cohesion: 0.08
Nodes (33): LocalDocument, html, mermaid, Self, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body (+25 more)

### Community 124 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 125 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 126 - "session-categories.ts"
Cohesion: 0.10
Nodes (38): CategoryState, applySessionCategoryChange(), clamp(), CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), newSessionCategoryId(), sameKeys() (+30 more)

### Community 127 - "VoiceDraft"
Cohesion: 0.12
Nodes (26): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+18 more)

### Community 128 - "oracle-dock.pw.ts"
Cohesion: 0.05
Nodes (27): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+19 more)

### Community 129 - "active-sessions.ts"
Cohesion: 0.09
Nodes (33): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+25 more)

### Community 130 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (33): execFileAsync, ProbeRun, SESSION_SCOPE, sessionScopeAvailable, sessionScopeProbe(), adapter, cleanEnv, scope (+25 more)

### Community 131 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 132 - "processes.ts"
Cohesion: 0.09
Nodes (25): createProcessProcReader(), isUnavailableProcess(), parseProcessParameters(), parseProcessStat(), ProcessProcReader, ProcessStat, expectProc(), ProcessFixture (+17 more)

### Community 133 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 134 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 135 - "manager-context.ts"
Cohesion: 0.10
Nodes (31): DreamerProgressEntry, DreamerProgressSnapshot, DreamerProgressView, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines() (+23 more)

### Community 136 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 137 - "Data"
Cohesion: 0.10
Nodes (23): PhoneAuthorization, Bool, Date, URLRequest, TunnelGrant, .debugDescription, .description, .saved (+15 more)

### Community 138 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 139 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 140 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (32): benchmarkState(), now(), openFixture(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord() (+24 more)

### Community 141 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 142 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 143 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 144 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 145 - "normalizeKnowledgeRelativePath"
Cohesion: 0.10
Nodes (29): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), slashPath() (+21 more)

### Community 146 - "manager-proactive-coordinator.ts"
Cohesion: 0.11
Nodes (12): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle, directories (+4 more)

### Community 147 - "knowledge-tree.ts"
Cohesion: 0.09
Nodes (36): WorkspaceEntry, readKnowledgeFile(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), drawerOwnsFocus(), knowledgeBasePathFor() (+28 more)

### Community 148 - "lib.rs"
Cohesion: 0.14
Nodes (32): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+24 more)

### Community 149 - "LoginIssue"
Cohesion: 0.07
Nodes (33): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Task (+25 more)

### Community 150 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 151 - "ReadingBlocks"
Cohesion: 0.09
Nodes (29): Kind, addition, context, deletion, header, hunk, Line, ReadingPatch (+21 more)

### Community 152 - "ScheduleForm.tsx"
Cohesion: 0.12
Nodes (27): scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), ScheduleTarget, FolderPicker(), browse(), editableSchedule(), recurrenceSummary() (+19 more)

### Community 153 - "config.rs"
Cohesion: 0.09
Nodes (12): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+4 more)

### Community 154 - "PushNotificationService"
Cohesion: 0.13
Nodes (5): genericPayload(), PushNotificationService, scoped(), NotificationCategory, NotificationPayload

### Community 155 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 156 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 157 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 158 - "schedule-proposals.ts"
Cohesion: 0.11
Nodes (29): action, create, existing, metadata, ScheduleProposalInput, scheduleProposalInputSchema, ScheduleProposalsChanged, scheduleProposalSchema (+21 more)

### Community 159 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 160 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 161 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 162 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (17): performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode() (+9 more)

### Community 163 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 164 - "schedule-launcher.ts"
Cohesion: 0.17
Nodes (11): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation (+3 more)

### Community 165 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 166 - "SessionKnowledgeStore"
Cohesion: 0.15
Nodes (6): bindingKey(), nextBindingRevision(), RootCatalog, SessionKnowledgeStore, stateSchema, SessionKnowledgeBinding

### Community 167 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (25): Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor, .body (+17 more)

### Community 168 - "PhoneComposer"
Cohesion: 0.09
Nodes (22): ComposerInput, DraftEditor, PhoneComposer, .hint, .oracle, .queue, .unsupported, PhoneQuestion (+14 more)

### Community 169 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 170 - "AdminResourceOwner"
Cohesion: 0.10
Nodes (22): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+14 more)

### Community 171 - "HubError"
Cohesion: 0.07
Nodes (29): HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable, invalidAttachment (+21 more)

### Community 172 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 173 - "HubEvent"
Cohesion: 0.08
Nodes (13): RFC-8030, ComputerManagerEvents, NotificationRecorder, HubEventSource, OracleEventSource, PushPolicy, directories, legacySnapshot() (+5 more)

### Community 174 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 175 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (24): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+16 more)

### Community 176 - "service.ts"
Cohesion: 0.12
Nodes (11): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget, HOST_TELEMETRY_INVALID_CODE (+3 more)

### Community 177 - "ParakeetWorker"
Cohesion: 0.18
Nodes (4): abortError(), errorMessage(), ParakeetUnavailableError, ParakeetWorker

### Community 178 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 179 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 180 - "TranscriptText"
Cohesion: 0.13
Nodes (21): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Color, Int (+13 more)

### Community 181 - "session-patch-browser.ts"
Cohesion: 0.14
Nodes (25): advance(), connections, content(), FrameMeasurement, instrument(), lastHeading(), message(), open() (+17 more)

### Community 182 - "ManagerAttachment"
Cohesion: 0.15
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 183 - "speech-model-catalog.ts"
Cohesion: 0.12
Nodes (17): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+9 more)

### Community 184 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 185 - "transport.test.ts"
Cohesion: 0.12
Nodes (15): hubOptions(), prefixes, session, trusted, untrusted, registerHostTelemetryRoutes(), HostTelemetryService, HostTelemetrySocket (+7 more)

### Community 186 - "scheduler.test.ts"
Cohesion: 0.12
Nodes (16): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, ScheduleStopAcknowledgement, SCHEDULE_RUN_LIMIT, createInput() (+8 more)

### Community 187 - "DialogFrame.tsx"
Cohesion: 0.13
Nodes (19): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+11 more)

### Community 188 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (19): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+11 more)

### Community 189 - "phone-login.ts"
Cohesion: 0.10
Nodes (20): event(), suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory (+12 more)

### Community 190 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 191 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 192 - ".init"
Cohesion: 0.14
Nodes (15): AttributedString, Block, Mode, conversation, document, Picture, AttributedString, Bool (+7 more)

### Community 193 - ".toolHost"
Cohesion: 0.13
Nodes (3): ManagerHub, PermissionReplyInput, RenameSessionInput

### Community 194 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 195 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 196 - "oracle-voice-segments.ts"
Cohesion: 0.14
Nodes (22): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+14 more)

### Community 197 - "plan-approval.ts"
Cohesion: 0.15
Nodes (13): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PLAN_FEEDBACK_LIMIT, PlanApproval (+5 more)

### Community 198 - ".sendInternal"
Cohesion: 0.16
Nodes (19): backgroundShellsAllow(), captureForReplacement(), capturePane(), composerHoldsOtherText(), composerHoldsText(), composerText(), composerTookPaste(), execFileAsync (+11 more)

### Community 199 - "markdown-navigation.ts"
Cohesion: 0.16
Nodes (22): followMarkdownLink(), MarkdownImage(), BreadcrumbSegment, breadcrumbSegments(), DocumentLink, headingSlug(), headingText(), inlineText() (+14 more)

### Community 200 - "ProfileError"
Cohesion: 0.09
Nodes (23): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+15 more)

### Community 201 - "live-dictation-benchmark.ts"
Cohesion: 0.16
Nodes (15): Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions, pairBenchmarkNode() (+7 more)

### Community 202 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 203 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 204 - "PhoneDocument"
Cohesion: 0.14
Nodes (19): MarkdownPicture, .body, MarkdownTable, .body, PhoneDocument, .blocks, async, CGFloat (+11 more)

### Community 205 - "recently-closed.pw.ts"
Cohesion: 0.12
Nodes (16): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, bounds() (+8 more)

### Community 206 - "session-reply-durability.test.ts"
Cohesion: 0.14
Nodes (17): assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer (+9 more)

### Community 207 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 208 - "renderer.ts"
Cohesion: 0.14
Nodes (11): render, scope, DocumentRenderEvent, createWorkerRenderer(), defaultDocumentRenderer(), RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 209 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 210 - ".run"
Cohesion: 0.17
Nodes (12): DevicePromptProtocol, Signature, Any, URL, Service, Bool, Int32, NSXPCConnection (+4 more)

### Community 211 - "OfflinePreview"
Cohesion: 0.12
Nodes (16): CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height, .name, .title (+8 more)

### Community 212 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 213 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 214 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 215 - "NotificationRecord"
Cohesion: 0.20
Nodes (14): NotificationRecord, FeatureEvent, listeners, subscribeFeatureEvents(), NotificationGroup, notificationGroups(), NotificationTab, kindIcon() (+6 more)

### Community 216 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 217 - "Sidebar"
Cohesion: 0.15
Nodes (16): Group, .id, Lane, .id, SidebarRows, Bool, Category, Int (+8 more)

### Community 218 - "TranscriptTextView"
Cohesion: 0.24
Nodes (8): NSEvent, NSPoint, NSScrollView, URL, .messages, TranscriptTextView, .acceptsFirstResponder, .visibleLength

### Community 219 - "NSObject"
Cohesion: 0.13
Nodes (15): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Listener, LoginService, PromptLoopback (+7 more)

### Community 220 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 221 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 222 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 223 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 224 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 225 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 226 - "phone-login-issuer.test.ts"
Cohesion: 0.12
Nodes (14): PhoneGrantProfile, account, acl, checks, ciphertext, configure(), details, fakeCli() (+6 more)

### Community 227 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 228 - "parakeet-transcription.ts"
Cohesion: 0.18
Nodes (13): batchText(), joinChunkTexts(), meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, pcm16WavToFloat32(), splitForDecode(), STREAMING_TRANSCRIPTION_FACTOR, directories (+5 more)

### Community 229 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 230 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (17): accessRechecks, AccessSteps, account, categoryOf(), cliProfile, commandOptions(), connect, denyOnly (+9 more)

### Community 231 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 232 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 233 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 234 - "HostTelemetrySampler"
Cohesion: 0.18
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 235 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 236 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 237 - "OracleAction"
Cohesion: 0.18
Nodes (11): OracleAction, backend, confirm, edit, remove, Bool, OracleControls, .body (+3 more)

### Community 238 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 239 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (11): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, ASPresentationAnchor (+3 more)

### Community 240 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 241 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 242 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 243 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 244 - "remote.ts"
Cohesion: 0.17
Nodes (13): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HOST_TELEMETRY_MAX_QUEUE_BYTES (+5 more)

### Community 245 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 246 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 247 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 248 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 249 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 250 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 251 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 252 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 253 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 256 - "pipeline.test.tsx"
Cohesion: 0.21
Nodes (8): components, drawn(), drawnPage(), fixtures, html(), today(), remarkSafeBreaks(), markdown()

### Community 257 - "CompositionHost"
Cohesion: 0.15
Nodes (13): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, SimulatorRelaunch, .body (+5 more)

### Community 258 - "DeviceLoginVault"
Cohesion: 0.35
Nodes (5): DeviceLoginVault, Any, Bool, URL, UUID

### Community 259 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 260 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 261 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 262 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 263 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (13): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+5 more)

### Community 264 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 265 - "pending-echo.ts"
Cohesion: 0.28
Nodes (9): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes(), sameText() (+1 more)

### Community 266 - "ReadingRow"
Cohesion: 0.18
Nodes (9): ReadingRow, .duration, .failed, .message, .running, .summary, Double, Int (+1 more)

### Community 267 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 268 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 269 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 270 - "OracleConversation"
Cohesion: 0.24
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 271 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 272 - "Reply"
Cohesion: 0.36
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, Int, Result

### Community 273 - "connected_fixture.py"
Cohesion: 0.29
Nodes (6): activity_messages(), anchor_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 275 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 276 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 277 - "notification-center.integration.test.ts"
Cohesion: 0.20
Nodes (7): center(), directories, directory(), hub(), now, runtimes, trusted

### Community 279 - "session-knowledge-store.test.ts"
Cohesion: 0.20
Nodes (7): SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 280 - "DocumentHeading"
Cohesion: 0.20
Nodes (6): DocumentViewControls(), actions, outline, RenderedDocumentTree, MarkdownDocumentView, DocumentHeading

### Community 281 - "MacReplySpeaker"
Cohesion: 0.31
Nodes (7): MacReplySpeaker, .body, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 282 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 283 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 284 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 285 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 286 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 287 - "checkPhoneCredentials"
Cohesion: 0.40
Nodes (9): checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), readProfile(), trustedPath() (+1 more)

### Community 288 - "use-markdown-document.test.tsx"
Cohesion: 0.22
Nodes (4): DocumentRenderer, DocumentRendererContext, components, show()

### Community 289 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 290 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 291 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 292 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 294 - "session-category-store.ts"
Cohesion: 0.39
Nodes (8): Fields, isRecord(), parseState(), validName(), isCollapsedCategoryShows(), isSessionCategoryId(), isSessionCategoryKey(), sessionCategoryNameKey()

### Community 295 - "terminal-approval-events.ts"
Cohesion: 0.33
Nodes (8): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning()

### Community 296 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 297 - "UserInputFieldControl"
Cohesion: 0.47
Nodes (9): characterLimitHint(), UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection() (+1 more)

### Community 298 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 299 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 300 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 301 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 302 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 304 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 305 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 307 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 308 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 309 - "PhoneLoginBrowser"
Cohesion: 0.40
Nodes (4): PhoneLoginBrowser, FixtureBrowser, URL, Void

### Community 310 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 315 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 316 - "TranscriptCall"
Cohesion: 0.40
Nodes (4): TranscriptCall, member, primary, summary

### Community 317 - ".render"
Cohesion: 0.50
Nodes (3): LocalDocumentRendering, Bool, LocalDocumentRenderer

### Community 318 - "simulator-relaunch.sh"
Cohesion: 0.80
Nodes (4): build(), run(), settings(), simulator-relaunch.sh script

### Community 319 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 321 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2503 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2498 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4377 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **38 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `KnowledgeBrowser`, `Hub`, `AdminComputer`, `SessionAction`, `OracleAction`, `OracleConversation`, `Profile`, `VoiceDraft`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `Workspace`, `String`, `ManagedAccess`, `Data`, `SessionAction`, `HubSignal`, `NativeLogins`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `SettingsConfirmation` connect `Palette` to `Workspace`, `AdminComputer`, `Hub`, `View`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2503 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Workspace` be split into smaller, more focused modules?**
  _Cohesion score 0.019237897546148713 - nodes in this community are weakly interconnected._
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
