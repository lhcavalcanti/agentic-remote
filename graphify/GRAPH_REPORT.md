# Agentic Remote - Graphify code map

Snapshot: `00d625d6ff617c4913fefadf8b60bd6c2e4010faa6c87c0c820280cb015af21d`

Source checkout: `d940f27e800249511cdb61421029767eb400b65a`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1038 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1038 files · ~1,723,565 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15774 nodes · 45618 edges · 373 communities (317 shown, 38 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3381 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- AgentService
- Workspace
- api.ts
- String
- SessionDetail
- View
- App.tsx
- Hub
- sessionKey
- Sendable
- ManagerAssistant.tsx
- contracts.ts
- computer-manager.ts
- ClaudeAgentService
- HubSchedule
- Preferences
- sections.tsx
- Binding
- terminal-session.ts
- ManagedSession
- hub-routes.ts
- oracle-voice-child.ts
- shared/settings-profile.ts
- push-notification-service.ts
- OracleVoiceCoordinator
- .takeInTranscript
- HubEvent
- multi-node.test.ts
- agent-service.ts
- host-telemetry.ts
- manager-tools.ts
- Message
- app.ts
- oracle-voice-routes.test.ts
- oracle-voice-soak.ts
- client.ts
- ManagerStore
- SpeechModelId
- CopilotClientLike
- claude-agent-service.ts
- BackgroundTask
- react
- workspace-fixtures.ts
- PhoneModel
- preview-features.ts
- session-directory.ts
- oracle-voice-routes.ts
- pwa.ts
- AgenticKit
- shared/audio-owners.ts
- AdminComputer
- Origin
- agentic-remote-promotion-monitor
- dictation-routes.test.ts
- ScheduleRun
- sampler.ts
- TmuxTerminalSessionController
- live-dictation-client.ts
- ManagerAgent
- Desk
- Palette
- parakeet-worker.ts
- dreamer-store.ts
- oracle-voice.ts
- transcription-models.ts
- terminal-session.test.ts
- live-dictation-session.ts
- schedule-recurrence.ts
- schedules.ts
- tmux-test-helpers.ts
- VoiceCapture
- CopilotSessionLike
- PanelLayout
- Notice
- setupWorkspaceFixture
- oracle-voice-worker.ts
- oracle-task-store.ts
- tmux-socket-routing.test.ts
- use-live-dictation.ts
- parakeet-child.ts
- oracle-voice-integration.test.ts
- session-prefetch.ts
- ConnectedSweep
- agentic-remote
- oracle-voice-benchmark.ts
- transcription-service.ts
- VoiceDraft
- ManagerMessage
- oracle-voice-config.ts
- live-dictation-benchmark.ts
- TunnelProvider
- manager-structured-memory-validation.ts
- ASRAsset
- Attachment
- terminal-startup-queue.test.ts
- UserInputReplyInput
- computer-pairing.test.ts
- manager-agent.ts
- SchedulerStore
- transcription-engine-config.ts
- ProviderSessionService
- background-task-adapter.ts
- dictation.ts
- PhoneUITests
- server/side-question.ts
- dreamer-planner.ts
- DreamerService
- V2Accent
- agentic-remote-gate
- WebWorkspace
- dreamer-progress.ts
- Data
- OracleDreamer.tsx
- HubError
- active-sessions.ts
- terminal-form-deadline.test.ts
- bundle
- SchedulerDispatcher
- manager.ts
- FakeSessionService
- agent-service.test.ts
- KnowledgeStore
- VoicePlayback
- dependencies
- normalizeKnowledgeRelativePath
- notification-store.ts
- shell.ts
- LocalDocumentPanel
- MainWindow
- BrowserLogin
- ui-locks.pw.ts
- client.test.ts
- HeldDetail
- PhonePairing
- devDependencies
- recovery-resend-durability.test.ts
- DeviceSpeech
- Graphite
- agentic-remote-promotion-setup
- manager-agent.test.ts
- speech-model-manager.test.ts
- V2ButtonStyle
- lib.rs
- response-compression.test.ts
- Composer
- session-unread.pw.ts
- manager-structured-memory.ts
- ReaderWindow
- config.rs
- manager-proactive-inbox.ts
- V2Controls.swift
- ComposerEditor
- workspace-browser.ts
- BrowserTestSessionService
- cli-canary.ts
- SessionOrderStore
- transcription-model-routes.test.ts
- ManagedAccess
- LoginIssue
- oracle-voice-segments.ts
- session-knowledge-store.ts
- FixtureAudio
- session-patch-browser.ts
- dreamer-service.ts
- processes.ts
- manager-structured-memory-search.ts
- SessionKnowledgeStore
- PhoneComposer
- capture-workspace.ts
- ASRInventory
- phone-login-issuer.ts
- activity-runs.ts
- markdown-navigation.ts
- ASRDecoder
- FileView
- agent-service-event-projection.test.ts
- ManagerProactiveCoordinator
- scripts
- session-categories.ts
- SettingsProfileClient
- OracleAction
- PhoneSystemBrowser
- full-gate.test.ts
- ManagerAttachment
- isTerminalComposerFooter
- sent-message.ts
- use-markdown-document.ts
- compilerOptions
- AdminResourceOwner
- OracleConversation
- phone-login.ts
- vite.config.ts
- ManagerStructuredMemoryStore
- plan-approval.ts
- speech-model-downloads.test.ts
- PromptCards.tsx
- transcript-window.ts
- oracle-voice-tickets.ts
- session-launcher.ts
- AccessBrowser
- DraftArchive
- LocalDocumentRenderer
- agent-service-recovery.test.ts
- SessionCategoryStore
- session-store-providers.test.ts
- user-input-form.ts
- BackgroundTasksDialog.tsx
- renderer.ts
- HubSignal
- ProfileError
- OraclePose
- compilerOptions
- LastOpenedSessionStore
- session-category-routes.ts
- ActivityRow.tsx
- PairedLogin.swift
- ASRSpeech
- Profile
- TableGrid
- sign-in-expired.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- .toolHost
- ManagerProactiveInbox
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- NewPhoneSession
- Input
- compilerOptions
- ManagerMemory
- ReaderWorkspace
- scripts
- dreamer-schedule.ts
- oracle-status.test.ts
- promotion-monitor.test.ts
- ActivityDetails.tsx
- BoundedQueue
- .sessionButton
- .webView
- oracle-dock.pw.ts
- session-reorder.pw.ts
- copilot-sdk-client.ts
- session-knowledge-routes.ts
- ScheduleWorktreeService
- closed-sessions.ts
- pipeline.ts
- LocalSpeechModel
- LocalDocumentRenderer
- closed-session-sweeper.ts
- registerSessionKnowledgeRoutes
- session-resource-routes.test.ts
- .webView
- ASRSession
- fake-vad.ts
- package.json
- launch-identity.test.ts
- oracle-voice-assets.test.ts
- theme-contrast.test.ts
- use-markdown-document.test.tsx
- EnvironmentValues
- Handler
- desktop.json
- background-task-stop.test.ts
- loadPhoneLoginIssuer
- BackgroundTasksDialog.test.tsx
- Receiver
- document-render.pw.ts
- .oxlintrc.json
- settings-local.json
- ChatMessage
- .observe
- manager-proactive-inbox.test.ts
- send-policy.test.ts
- Pcm16Resampler
- KnowledgeTreeMove
- fixture.py
- dreamer-routes.ts
- .initialize
- phone-login.test.ts
- session-scope.test.ts
- ActivityRow.test.tsx
- html-preview.ts
- NoAudio
- isRecord
- SessionAdmissions
- .init
- .run
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-category-routes.test.ts
- session-knowledge-store.test.ts
- terminal-approval-events.ts
- bridge.rs
- Phase
- parity_fixture.py
- build-ui-tokens.ts
- release-publication.test.ts
- session-list-announcements.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- session-order-routes.test.ts
- settings.ts
- DocumentViewControls.tsx
- MermaidDiagram.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- asr-bundle.sh
- ASRFault
- manager-structured-memory-performance.test.ts
- promotion-setup.test.ts
- session-category-store.test.ts
- appearance.ts
- MemoryStorage
- document-bundle.sh
- terminal-send-uncertainty.test.ts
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
2. `Workspace` - 403 edges
3. `AgentService` - 364 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 236 edges
6. `ManagedSession` - 198 edges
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
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (373 total, 38 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (294): isManagerEvent(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), turnEnded(), SettingsChange, SettingsProfileKey, saveHiddenSessionVisibility() (+286 more)

### Community 1 - "AgentService"
Cohesion: 0.03
Nodes (35): agentMode(), AgentService, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), isUncertainDelivery(), lifecycleRefusal(), removeCopilotSessionFiles(), RuntimeConfigurationError (+27 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (136): .canAdminister, URLRequest, Bool, Target, .canMarkUnread, Session, Target, UUID (+128 more)

### Community 3 - "api.ts"
Cohesion: 0.02
Nodes (199): ManagedSessionMcpServersSnapshot, ManagedSessionSkillsSnapshot, SessionMcpServerSummary, SessionSkillSummary, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError (+191 more)

### Community 4 - "String"
Cohesion: 0.02
Nodes (140): CGImage, Int, String, DocumentRequest, Intent, back, open, refresh (+132 more)

### Community 5 - "SessionDetail"
Cohesion: 0.03
Nodes (91): fixture(), restart(), fixture(), connect(), createStore(), enqueue(), fixture(), recoveryFixture() (+83 more)

### Community 6 - "View"
Cohesion: 0.02
Nodes (157): .line, LocalDocument, html, mermaid, AttributedString, Self, Block, Heading (+149 more)

### Community 7 - "App.tsx"
Cohesion: 0.02
Nodes (141): WorkspaceEntry, TRANSCRIPT_WINDOW, executeCommand(), SessionListing, ActivityRowStates, moveSessionToBrowsedFolder(), browserStorage(), CapturedTranscriptionOwner (+133 more)

### Community 8 - "Hub"
Cohesion: 0.02
Nodes (101): Key, SpeechModelPin, Computers, Hub, .authenticatedTunnel, .fresh, .signedIn, HubCall (+93 more)

### Community 9 - "sessionKey"
Cohesion: 0.03
Nodes (127): CategoryState, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, listClosedSessions(), handleDragEnd() (+119 more)

### Community 10 - "Sendable"
Cohesion: 0.03
Nodes (129): OracleFile, Target, AdminSpeech, .active, .failedModel, .models, Engine, Failure (+121 more)

### Community 11 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (117): MessageRole, MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished, editQueuedManagerMessage() (+109 more)

### Community 12 - "contracts.ts"
Cohesion: 0.02
Nodes (72): AgentServiceEvents, CreationRuntime, SdkBackgroundTaskSync, BackgroundTaskUpdate, readBackgroundTaskFrom(), ClaudeAgentServiceEvents, connections, fixture() (+64 more)

### Community 13 - "computer-manager.ts"
Cohesion: 0.03
Nodes (68): RemoteResync, RemoteSessionListing, RemoteSessionRead, RegistryPublication, keepEventSocketAlive(), pairedNode(), withSessionCreateBoundary(), AUDIO_FILENAME_HEADER (+60 more)

### Community 14 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (30): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+22 more)

### Community 15 - "HubSchedule"
Cohesion: 0.03
Nodes (92): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+84 more)

### Community 16 - "Preferences"
Cohesion: 0.03
Nodes (114): HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort, statusline (+106 more)

### Community 17 - "sections.tsx"
Cohesion: 0.03
Nodes (104): RuntimeModelOption, defaultForkTitle(), AppearanceSetting, DEFAULT_SESSION_PROVIDER, NewSessionBackendSetting, activateSession(), createSession(), getHubHealth() (+96 more)

### Community 18 - "Binding"
Cohesion: 0.03
Nodes (98): Binding, dismiss, Decision, cancel, choices, feedback, form, freeform (+90 more)

### Community 19 - "terminal-session.ts"
Cohesion: 0.04
Nodes (127): activeBottomFrame(), afterExit(), busyRowStatus(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusedPanes, composerFocusWitnessed() (+119 more)

### Community 20 - "ManagedSession"
Cohesion: 0.05
Nodes (23): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, registerHubRoutes(), pairedComputer() (+15 more)

### Community 21 - "hub-routes.ts"
Cohesion: 0.02
Nodes (97): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), ClientPresence, PRESENCE_TTL_MS, addComputerSchema (+89 more)

### Community 22 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (55): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+47 more)

### Community 23 - "shared/settings-profile.ts"
Cohesion: 0.04
Nodes (85): initializeAudioOwners(), LegacyAudioOwners, conversation, directories, hub, profile(), transcription, execute (+77 more)

### Community 24 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (62): RFC-8030, start(), asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant() (+54 more)

### Community 25 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (38): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+30 more)

### Community 26 - ".takeInTranscript"
Cohesion: 0.04
Nodes (45): contextChangedInEvents(), createPendingUserInputTracker(), foregroundCompletedSince(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), messagesFromHistory() (+37 more)

### Community 27 - "HubEvent"
Cohesion: 0.04
Nodes (63): WorkspaceFixtureOptions, ComputerManagerEvents, computer, observe(), snapshot(), start, sustained(), center() (+55 more)

### Community 28 - "multi-node.test.ts"
Cohesion: 0.03
Nodes (57): apps, directories, ClaudeFakeSessionService, directories, routingFixture(), session(), temporaryDirectory(), voiceBackend() (+49 more)

### Community 29 - "agent-service.ts"
Cohesion: 0.03
Nodes (95): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+87 more)

### Community 30 - "host-telemetry.ts"
Cohesion: 0.04
Nodes (76): hubOptions(), prefixes, session, trusted, untrusted, BuildAppOptions, HOST_ALERT_POLL_INTERVAL_MS, ProcessScanContext (+68 more)

### Community 31 - "manager-tools.ts"
Cohesion: 0.04
Nodes (54): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+46 more)

### Community 32 - "Message"
Cohesion: 0.03
Nodes (80): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, SentCursor, SentFilter (+72 more)

### Community 33 - "app.ts"
Cohesion: 0.03
Nodes (65): buildApp(), errorStatusCode(), namesComputer(), transcriptionComputerName(), directories, runtimes, trusted, FileUploadError (+57 more)

### Community 34 - "oracle-voice-routes.test.ts"
Cohesion: 0.03
Nodes (34): ActiveBackendSession, beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance (+26 more)

### Community 35 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (40): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+32 more)

### Community 36 - "client.ts"
Cohesion: 0.05
Nodes (37): ManagerClientDefaults, ORACLE_VOICE_CONNECTION_TIMEOUT_MS, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason() (+29 more)

### Community 37 - "ManagerStore"
Cohesion: 0.04
Nodes (39): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+31 more)

### Community 38 - "SpeechModelId"
Cohesion: 0.05
Nodes (52): VoiceArchiveExtraction, SpeechModelAsset, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf() (+44 more)

### Community 39 - "CopilotClientLike"
Cohesion: 0.03
Nodes (68): complete(), event(), sessionWithLog(), start(), CopilotClientLike, ClaudeSdk, deferred(), disk (+60 more)

### Community 40 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (67): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+59 more)

### Community 41 - "BackgroundTask"
Cohesion: 0.04
Nodes (47): backgroundTaskSnapshot(), BackgroundTaskTracker, cloneSnapshot(), taskFingerprint(), nextVoiceControl(), Client, apps, directories (+39 more)

### Community 42 - "react"
Cohesion: 0.04
Nodes (54): react, changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners (+46 more)

### Community 43 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (69): scale, { values }, frame(), geometry, output, pageFor(), scratch, screenshot() (+61 more)

### Community 44 - "PhoneModel"
Cohesion: 0.05
Nodes (53): PhoneLoginBrowser, OraclePage, Bool, Key, Void, Today, .body, AttentionTracker (+45 more)

### Community 45 - "preview-features.ts"
Cohesion: 0.05
Nodes (55): hub(), SessionProvenance, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+47 more)

### Community 46 - "session-directory.ts"
Cohesion: 0.05
Nodes (55): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+47 more)

### Community 47 - "oracle-voice-routes.ts"
Cohesion: 0.06
Nodes (48): sendNodeVoiceOutput(), limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay(), browserCloseCode() (+40 more)

### Community 48 - "pwa.ts"
Cohesion: 0.06
Nodes (72): AppVersion, parseAppVersion(), HubHealth, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey() (+64 more)

### Community 49 - "AgenticKit"
Cohesion: 0.04
Nodes (47): AgenticKit, App, AppKit, AgenticRemoteApp, Scene, AppearanceChoiceStyle, Bool, CategoryMenu (+39 more)

### Community 50 - "shared/audio-owners.ts"
Cohesion: 0.06
Nodes (51): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+43 more)

### Community 51 - "AdminComputer"
Cohesion: 0.05
Nodes (58): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+50 more)

### Community 52 - "Origin"
Cohesion: 0.06
Nodes (58): .browserOnly, Origin, Action, add, connect, disconnect, install, openWeb (+50 more)

### Community 53 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 54 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (41): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+33 more)

### Community 55 - "ScheduleRun"
Cohesion: 0.06
Nodes (47): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, directories, dispatchers (+39 more)

### Community 56 - "sampler.ts"
Cohesion: 0.05
Nodes (51): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+43 more)

### Community 57 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (25): isSessionScopeLauncher(), sessionLaunchCommand(), operation, awaitingRelaunch(), backgroundShellsAllow(), captureForReplacement(), capturePane(), copilotCommand() (+17 more)

### Community 58 - "live-dictation-client.ts"
Cohesion: 0.04
Nodes (32): DICTATION_LIMITS, DICTATION_PROTOCOL, DictationClientMessage, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility (+24 more)

### Community 59 - "ManagerAgent"
Cohesion: 0.07
Nodes (13): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), capturePrompt(), TurnError (+5 more)

### Community 60 - "Desk"
Cohesion: 0.04
Nodes (45): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown (+37 more)

### Community 61 - "Palette"
Cohesion: 0.04
Nodes (66): Configuration, ChatStatusView, .body, .context, .p, .state, .tasks, Color (+58 more)

### Community 62 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (29): ENVIRONMENT, InstantChild, main(), ParakeetChildOptions, abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS (+21 more)

### Community 63 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (40): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+32 more)

### Community 64 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (47): VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient (+39 more)

### Community 65 - "transcription-models.ts"
Cohesion: 0.04
Nodes (61): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+53 more)

### Community 66 - "terminal-session.test.ts"
Cohesion: 0.04
Nodes (65): prepare(), message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft (+57 more)

### Community 67 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (27): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+19 more)

### Community 68 - "schedule-recurrence.ts"
Cohesion: 0.06
Nodes (61): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), scheduleProposalSummary() (+53 more)

### Community 69 - "schedules.ts"
Cohesion: 0.05
Nodes (64): pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema, timestamp (+56 more)

### Community 70 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (62): exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens, startCopilot() (+54 more)

### Community 71 - "VoiceCapture"
Cohesion: 0.06
Nodes (24): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+16 more)

### Community 72 - "CopilotSessionLike"
Cohesion: 0.05
Nodes (38): CopilotSessionLike, CopilotTasksApi, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery() (+30 more)

### Community 73 - "PanelLayout"
Cohesion: 0.05
Nodes (46): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+38 more)

### Community 74 - "Notice"
Cohesion: 0.05
Nodes (59): Conversation, .body, Target, .body, ConnectionIssue, .body, Launch, disconnected (+51 more)

### Community 75 - "setupWorkspaceFixture"
Cohesion: 0.04
Nodes (37): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+29 more)

### Community 76 - "oracle-voice-worker.ts"
Cohesion: 0.06
Nodes (27): benchmarkGroup(), VoiceSttEngine, VoiceTtsEngine, ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig(), ChildVoiceEngine, defaultDependencies() (+19 more)

### Community 77 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 78 - "tmux-socket-routing.test.ts"
Cohesion: 0.05
Nodes (47): listSocketPanePids(), listTmuxPanePids(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoot, SessionPaneRoots (+39 more)

### Community 79 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (38): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan(), changedRange() (+30 more)

### Community 80 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (43): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+35 more)

### Community 81 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (30): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+22 more)

### Community 82 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (45): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE (+37 more)

### Community 83 - "ConnectedSweep"
Cohesion: 0.13
Nodes (22): ConnectedSweep, .endpoint, NarrowComposer, .body, PreviewPanel, .canBecomeKey, .canBecomeMain, Bool (+14 more)

### Community 84 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 85 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (52): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+44 more)

### Community 86 - "transcription-service.ts"
Cohesion: 0.06
Nodes (33): collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+25 more)

### Community 87 - "VoiceDraft"
Cohesion: 0.09
Nodes (35): AnyObject, selectedSpeechSource(), LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration, Float (+27 more)

### Community 88 - "ManagerMessage"
Cohesion: 0.05
Nodes (19): FakeManager, FakeVoiceState, automaticTurns(), event(), DreamerServiceOptions, batchMessageId(), ComputerGenerations, ManagerProactiveCoordinatorOptions (+11 more)

### Community 89 - "oracle-voice-config.ts"
Cohesion: 0.06
Nodes (37): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+29 more)

### Community 90 - "live-dictation-benchmark.ts"
Cohesion: 0.06
Nodes (41): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+33 more)

### Community 91 - "TunnelProvider"
Cohesion: 0.05
Nodes (38): TunnelProvider, entra, github, .name, DevicePrompt, Bool, URL, Void (+30 more)

### Community 92 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 93 - "ASRAsset"
Cohesion: 0.07
Nodes (36): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+28 more)

### Community 94 - "Attachment"
Cohesion: 0.08
Nodes (37): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+29 more)

### Community 95 - "terminal-startup-queue.test.ts"
Cohesion: 0.06
Nodes (45): directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), services, appendLines(), cacheKey() (+37 more)

### Community 96 - "UserInputReplyInput"
Cohesion: 0.07
Nodes (25): PendingUserInputTracker, persistedFormAnswer(), terminalAnswerRefused(), TerminalFormContinuation, assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture() (+17 more)

### Community 97 - "computer-pairing.test.ts"
Cohesion: 0.05
Nodes (28): ServerRole, SessionMetadataLookup, directories, disk, ComputerRegistry, DurableRegisteredComputer, LegacyRegisteredComputer, LegacyRegistryState (+20 more)

### Community 98 - "manager-agent.ts"
Cohesion: 0.07
Nodes (43): DreamerProgressEntry, DreamerProgressView, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, messagePriority() (+35 more)

### Community 99 - "SchedulerStore"
Cohesion: 0.11
Nodes (10): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), ScheduleProposal, Schedule (+2 more)

### Community 100 - "transcription-engine-config.ts"
Cohesion: 0.08
Nodes (43): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+35 more)

### Community 102 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (51): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+43 more)

### Community 103 - "dictation.ts"
Cohesion: 0.09
Nodes (29): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+21 more)

### Community 104 - "PhoneUITests"
Cohesion: 0.09
Nodes (9): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, XCTest (+1 more)

### Community 105 - "server/side-question.ts"
Cohesion: 0.09
Nodes (34): fitsSideQuestionReplay(), completedSideQuestionHistory(), field(), foreground(), HistoryEvent, renderTurn(), replayed(), AskRequest (+26 more)

### Community 106 - "dreamer-planner.ts"
Cohesion: 0.07
Nodes (34): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+26 more)

### Community 107 - "DreamerService"
Cohesion: 0.13
Nodes (11): boundedText(), digest(), DreamerService, DreamerUnavailableError, unavailableSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+3 more)

### Community 108 - "V2Accent"
Cohesion: 0.06
Nodes (40): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+32 more)

### Community 109 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 110 - "WebWorkspace"
Cohesion: 0.08
Nodes (31): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Destination (+23 more)

### Community 111 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 112 - "Data"
Cohesion: 0.06
Nodes (27): DevTunnel, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription, .description (+19 more)

### Community 113 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (34): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+26 more)

### Community 114 - "HubError"
Cohesion: 0.05
Nodes (36): Approval, HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment (+28 more)

### Community 115 - "active-sessions.ts"
Cohesion: 0.08
Nodes (36): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+28 more)

### Community 116 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 117 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 118 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 119 - "manager.ts"
Cohesion: 0.07
Nodes (26): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+18 more)

### Community 121 - "agent-service.test.ts"
Cohesion: 0.08
Nodes (19): terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, FakeCopilotClient, listen() (+11 more)

### Community 122 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+7 more)

### Community 123 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 124 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 125 - "normalizeKnowledgeRelativePath"
Cohesion: 0.09
Nodes (29): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+21 more)

### Community 126 - "notification-store.ts"
Cohesion: 0.09
Nodes (21): booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity, kind (+13 more)

### Community 127 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 128 - "LocalDocumentPanel"
Cohesion: 0.08
Nodes (30): Bool, PreviewVisibility, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label (+22 more)

### Community 129 - "MainWindow"
Cohesion: 0.06
Nodes (35): Focus, oracle, search, session, side, Inspector, .body, .layout (+27 more)

### Community 130 - "BrowserLogin"
Cohesion: 0.10
Nodes (24): AccessSignIn, .body, BrowserLabel, .body, LoginBrowserPicker, .body, Void, BrowserLogin (+16 more)

### Community 131 - "ui-locks.pw.ts"
Cohesion: 0.06
Nodes (20): chromeBudget, chromeTargets, ComposerPart, expectTouchTargets(), headerStatusCases, lockedScreenshot, longTitles, message() (+12 more)

### Community 132 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 133 - "HeldDetail"
Cohesion: 0.06
Nodes (28): opened, Connection, direct, signed, Policy, desktop, phone, reader (+20 more)

### Community 134 - "PhonePairing"
Cohesion: 0.09
Nodes (22): PhoneLoginKeys, .action, Keys, PhonePairing, .query, .supported, Any, Bool (+14 more)

### Community 135 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 136 - "recovery-resend-durability.test.ts"
Cohesion: 0.08
Nodes (32): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+24 more)

### Community 137 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 138 - "Graphite"
Cohesion: 0.06
Nodes (32): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+24 more)

### Community 139 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 140 - "manager-agent.test.ts"
Cohesion: 0.08
Nodes (19): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, computers, fail(), FakeClient (+11 more)

### Community 141 - "speech-model-manager.test.ts"
Cohesion: 0.09
Nodes (18): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, SpeechRecognizerKind, speechModelPaths, SpeechModelManagerOptions, SpeechWorker (+10 more)

### Community 142 - "V2ButtonStyle"
Cohesion: 0.09
Nodes (23): Additional, ConnectionOffers, .body, .latest, HubWebView, .body, .body, .detail (+15 more)

### Community 143 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 144 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 145 - "Composer"
Cohesion: 0.08
Nodes (28): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .oracle (+20 more)

### Community 146 - "session-unread.pw.ts"
Cohesion: 0.07
Nodes (23): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+15 more)

### Community 147 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (29): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+21 more)

### Community 148 - "ReaderWindow"
Cohesion: 0.12
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 149 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 150 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 151 - "V2Controls.swift"
Cohesion: 0.09
Nodes (24): .mode, Bool, Configuration, Content, Value, View, Void, V2Confirmation (+16 more)

### Community 152 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 153 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 154 - "BrowserTestSessionService"
Cohesion: 0.08
Nodes (13): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, BrowserTestSessionService, root, serve(), work, runtime() (+5 more)

### Community 155 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 156 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 157 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (18): TranscriptionModelsSource, performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models() (+10 more)

### Community 158 - "ManagedAccess"
Cohesion: 0.14
Nodes (18): AuthenticationMethod, Grant, ManagedAccess, ManagedAuthorization, Registration, Resource, Server, Bool (+10 more)

### Community 159 - "LoginIssue"
Cohesion: 0.09
Nodes (27): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+19 more)

### Community 160 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 161 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (28): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+20 more)

### Community 162 - "FixtureAudio"
Cohesion: 0.09
Nodes (14): LocalSpeechEvent, failed, text, FixtureAudio, Float, Locale, MainActor, Void (+6 more)

### Community 163 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (28): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+20 more)

### Community 164 - "dreamer-service.ts"
Cohesion: 0.11
Nodes (23): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, projectDreamerMemory(), projectDreamerRegistry(), projectRegistryEntry(), DreamerPlannerExecutionInput, planWithFingerprints() (+15 more)

### Community 165 - "processes.ts"
Cohesion: 0.13
Nodes (20): createProcessProcReader(), isUnavailableProcess(), parseProcessParameters(), ProcessProcReader, ProcessStat, expectProc(), ProcessFixture, processStatFixture() (+12 more)

### Community 166 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (25): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+17 more)

### Community 167 - "SessionKnowledgeStore"
Cohesion: 0.16
Nodes (5): bindingKey(), nextBindingRevision(), SessionKnowledgeRecoveryError, SessionKnowledgeStore, SessionKnowledgeBinding

### Community 168 - "PhoneComposer"
Cohesion: 0.09
Nodes (21): ComposerInput, DraftEditor, PhoneComposer, .hint, .oracle, .queue, .unsupported, PhoneQuestion (+13 more)

### Community 169 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 170 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 171 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (26): accessRechecks, AccessSteps, account, approving(), categoryOf(), checkAccess(), cliProfile, commandOptions() (+18 more)

### Community 172 - "activity-runs.ts"
Cohesion: 0.12
Nodes (22): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, Category, categoryOf(), fileCategories (+14 more)

### Community 173 - "markdown-navigation.ts"
Cohesion: 0.12
Nodes (21): components, drawn(), drawnPage(), fixtures, html(), today(), BreadcrumbSegment, DocumentLink (+13 more)

### Community 174 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 175 - "FileView"
Cohesion: 0.12
Nodes (21): Entry, file, folder, FileView, .body, .canAdd, .canToggle, FolderView (+13 more)

### Community 176 - "agent-service-event-projection.test.ts"
Cohesion: 0.11
Nodes (21): at(), directories, finish(), launch(), projected(), services, sessionLog(), syncSessionTranscript() (+13 more)

### Community 177 - "ManagerProactiveCoordinator"
Cohesion: 0.18
Nodes (5): isTerminal(), lifecycles(), ManagerProactiveCoordinator, fixture(), managed()

### Community 178 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 179 - "session-categories.ts"
Cohesion: 0.18
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 180 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 181 - "OracleAction"
Cohesion: 0.12
Nodes (18): LocalSpeechReply, Target, OracleAction, backend, confirm, edit, remove, Bool (+10 more)

### Community 182 - "PhoneSystemBrowser"
Cohesion: 0.14
Nodes (17): PromptReceiver, async, Bool, MainActor, Pending, PhoneSystemBrowser, CheckedContinuation, Error (+9 more)

### Community 183 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 184 - "ManagerAttachment"
Cohesion: 0.17
Nodes (14): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+6 more)

### Community 185 - "isTerminalComposerFooter"
Cohesion: 0.12
Nodes (23): boxedComposerFrame(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFrameText(), composerHasFocus(), composerRowText(), cursorComposerFrame(), DOWNLOADED_UPDATE_LAYOUTS (+15 more)

### Community 186 - "sent-message.ts"
Cohesion: 0.14
Nodes (17): CopyTextButton(), copy(), copyText(), copyWithSelection(), UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength (+9 more)

### Community 187 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (19): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+11 more)

### Community 188 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 189 - "AdminResourceOwner"
Cohesion: 0.15
Nodes (16): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+8 more)

### Community 190 - "OracleConversation"
Cohesion: 0.12
Nodes (14): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, ListeningControls, MacReplySpeaker, .body (+6 more)

### Community 191 - "phone-login.ts"
Cohesion: 0.10
Nodes (19): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+11 more)

### Community 192 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 193 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 194 - "plan-approval.ts"
Cohesion: 0.15
Nodes (13): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PLAN_FEEDBACK_LIMIT, PlanApproval (+5 more)

### Community 195 - "speech-model-downloads.test.ts"
Cohesion: 0.13
Nodes (18): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+10 more)

### Community 196 - "PromptCards.tsx"
Cohesion: 0.14
Nodes (21): USER_INPUT_REPLY_BODY_LIMIT, UserInputField, PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard() (+13 more)

### Community 197 - "transcript-window.ts"
Cohesion: 0.19
Nodes (13): carriedBefore(), pageTranscript(), pageWholeSession(), reader(), row(), transcriptMoved(), transcriptOf(), TranscriptPage (+5 more)

### Community 198 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 199 - "session-launcher.ts"
Cohesion: 0.11
Nodes (14): requireFolderTrust(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncherHost, SessionLauncherOptions, SessionLaunchPreparationError, SessionPermissionPolicy, SessionPromptDelivery (+6 more)

### Community 200 - "AccessBrowser"
Cohesion: 0.13
Nodes (12): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, URL (+4 more)

### Community 201 - "DraftArchive"
Cohesion: 0.17
Nodes (14): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+6 more)

### Community 202 - "LocalDocumentRenderer"
Cohesion: 0.17
Nodes (11): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Never, Task (+3 more)

### Community 203 - "agent-service-recovery.test.ts"
Cohesion: 0.10
Nodes (14): holdProbe(), fixtures, gate(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), bootLegacy(), directories (+6 more)

### Community 204 - "SessionCategoryStore"
Cohesion: 0.26
Nodes (5): key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 205 - "session-store-providers.test.ts"
Cohesion: 0.12
Nodes (11): claude(), clearFixture(), copilot(), disk, event(), fixture(), fixtures, releases (+3 more)

### Community 206 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 207 - "BackgroundTasksDialog.tsx"
Cohesion: 0.16
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 208 - "renderer.ts"
Cohesion: 0.14
Nodes (11): render, scope, DocumentRenderEvent, createWorkerRenderer(), defaultDocumentRenderer(), RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 209 - "HubSignal"
Cohesion: 0.10
Nodes (18): EventFeed, EventHeader, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster (+10 more)

### Community 210 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 211 - "OraclePose"
Cohesion: 0.10
Nodes (19): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+11 more)

### Community 212 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 213 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 214 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (17): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+9 more)

### Community 215 - "ActivityRow.tsx"
Cohesion: 0.26
Nodes (15): ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration(), activityDurationText() (+7 more)

### Community 216 - "PairedLogin.swift"
Cohesion: 0.11
Nodes (11): AgenticPhoneApp, .body, Scene, FixtureBrowser, Roster, Bool, URL, URLRequest (+3 more)

### Community 217 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 218 - "Profile"
Cohesion: 0.18
Nodes (9): Profile, .address, ProfileOffer, Profiles, .active, Int, URL, UserDefaults (+1 more)

### Community 219 - "TableGrid"
Cohesion: 0.18
Nodes (15): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Int, ProposedViewSize (+7 more)

### Community 220 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 221 - "phone-login-issuer.test.ts"
Cohesion: 0.12
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 222 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 224 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 225 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 226 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 227 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 228 - "NewPhoneSession"
Cohesion: 0.12
Nodes (13): NewPhoneSession, .body, .busy, .machine, .path, .ready, .space, Bool (+5 more)

### Community 229 - "Input"
Cohesion: 0.16
Nodes (10): Input, .level, Output, Bool, CheckedContinuation, Float, Locale, MainActor (+2 more)

### Community 230 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 231 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 232 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 233 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 234 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 235 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 236 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 237 - "ActivityDetails.tsx"
Cohesion: 0.23
Nodes (15): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+7 more)

### Community 238 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 239 - ".sessionButton"
Cohesion: 0.18
Nodes (13): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+5 more)

### Community 240 - ".webView"
Cohesion: 0.12
Nodes (16): Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+8 more)

### Community 241 - "oracle-dock.pw.ts"
Cohesion: 0.14
Nodes (7): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher(), KNOWLEDGE_DOCUMENT_TITLE

### Community 242 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 243 - "copilot-sdk-client.ts"
Cohesion: 0.21
Nodes (12): COPILOT_SDK_SESSION_DISCOVERY, COPILOT_SDK_SESSION_INTERACTION, copilotSdkClientOptions(), CopilotSdkRuntimeDiagnostic, CopilotSdkRuntimeDiagnosticClient, createCopilotSdkClient(), readCopilotSdkRuntimeDiagnostic(), retireMissingCopilotSdkSession() (+4 more)

### Community 244 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 245 - "ScheduleWorktreeService"
Cohesion: 0.35
Nodes (5): execute, failure(), missing(), ScheduleWorktreeService, ScheduleWorktreeRecord

### Community 246 - "closed-sessions.ts"
Cohesion: 0.18
Nodes (14): recordClosure(), blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText() (+6 more)

### Community 247 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 248 - "LocalSpeechModel"
Cohesion: 0.15
Nodes (9): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+1 more)

### Community 249 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (10): LocalDocumentRenderer, .shell, CGFloat, Never, Task, Void, WKContentRuleList, WKWebView (+2 more)

### Community 250 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 251 - "registerSessionKnowledgeRoutes"
Cohesion: 0.26
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 252 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 253 - ".webView"
Cohesion: 0.13
Nodes (14): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+6 more)

### Community 254 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 255 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 256 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 257 - "launch-identity.test.ts"
Cohesion: 0.14
Nodes (10): awaitTermination(), LaunchCreations, apps, directories, directory(), runtime(), sdkOnlyCopilot(), services (+2 more)

### Community 258 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 259 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 260 - "use-markdown-document.test.tsx"
Cohesion: 0.15
Nodes (7): drawnInParts(), RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, components, Reader(), show()

### Community 261 - "EnvironmentValues"
Cohesion: 0.19
Nodes (11): AppearanceScope, EnvironmentValues, .appearanceValues, .v2Avatar, .v2Density, .v2Scheme, ColorScheme, Content (+3 more)

### Community 262 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 263 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 264 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 265 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (13): checkCli(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), loadPhoneLoginIssuer(), preflightPhoneLogin(), provisionPhoneLoginKey() (+5 more)

### Community 266 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 267 - "Receiver"
Cohesion: 0.23
Nodes (7): Receiver, Bool, Int, NSEvent, NSPoint, Session, WorkspaceNumberKeys

### Community 269 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 270 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 271 - "ChatMessage"
Cohesion: 0.19
Nodes (9): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief, ChatMessage, ActivityNode, ActivitySummary (+1 more)

### Community 272 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 273 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 274 - "send-policy.test.ts"
Cohesion: 0.19
Nodes (11): SessionExecutionMode, terminalSendOptions(), TerminalSendPolicyInput, TerminalSendRequestOptions, booleans, combinations, executionModes, providers (+3 more)

### Community 275 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 276 - "KnowledgeTreeMove"
Cohesion: 0.17
Nodes (11): Directory.Item, .directory, KnowledgeTreeMove, down, end, home, left, right (+3 more)

### Community 277 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 278 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 279 - ".initialize"
Cohesion: 0.24
Nodes (4): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 280 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 281 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (8): execFileAsync, ProbeRun, SESSION_SCOPE, sessionScopeAvailable, sessionScopeProbe(), adapter, cleanEnv, scope

### Community 282 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 283 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 284 - "NoAudio"
Cohesion: 0.24
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 285 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 287 - ".init"
Cohesion: 0.22
Nodes (6): LocalPage, Bool, NSEvent, NSMenu, WKWebViewConfiguration, NSDraggingInfo

### Community 288 - ".run"
Cohesion: 0.33
Nodes (4): ResizeSweep, Bool, Int, View

### Community 289 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 290 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 291 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 292 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 293 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 294 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 295 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 296 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 297 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 298 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 299 - "session-category-routes.test.ts"
Cohesion: 0.25
Nodes (6): directories, fakeManager(), host, hub(), members(), startHub()

### Community 300 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 301 - "terminal-approval-events.ts"
Cohesion: 0.33
Nodes (8): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning()

### Community 302 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 303 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 304 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 305 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 306 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 307 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 309 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 310 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 311 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 312 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 313 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 314 - "MermaidDiagram.tsx"
Cohesion: 0.48
Nodes (6): describeTooltipNodes(), drawDiagram(), drawing, keepTooltipInView(), MermaidDiagram(), tooltipText()

### Community 315 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 320 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 321 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 322 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.60
Nodes (3): benchmarkState(), now(), openFixture()

### Community 323 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 324 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 325 - "appearance.ts"
Cohesion: 0.50
Nodes (3): Appearance, appearanceFrom(), appearanceStorageKey

### Community 327 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2478 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2473 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4332 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **38 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `Message`, `String`, `NewPhoneSession`, `View`, `Hub`, `DraftArchive`, `Sendable`, `HubSchedule`, `Preferences`, `Binding`, `AdminComputer`, `Origin`, `OracleAction`, `HubError`, `VoiceDraft`, `AdminResourceOwner`, `OracleConversation`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `Sendable` to `Preferences`, `String`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `Workspace`, `String`, `View`, `Sendable`, `HubError`, `Origin`, `Profile`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2478 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.016676712879244524 - nodes in this community are weakly interconnected._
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
