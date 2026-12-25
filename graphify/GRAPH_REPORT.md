# Agentic Remote - Graphify code map

Snapshot: `6071140e4c949575f1e8e4681c3911b0b159d8d3e106450ecc0d88d0d31ee5ad`

Source checkout: `2773e2d7a6844002ff6f4cc65e63a4b53b8cf0a9`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1050 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1050 files · ~1,755,572 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15889 nodes · 45906 edges · 395 communities (334 shown, 43 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3387 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- PhoneModel
- AppWorkspace
- String
- Workspace
- api.ts
- KnowledgeBrowser
- Hub
- AgentService
- ReadingDocument
- App.tsx
- SessionDetail
- SessionNavigation.tsx
- oracle-voice-soak.ts
- AgenticKit
- ManagedSession
- ClaudeAgentService
- react
- agent-service.ts
- client.ts
- shared/settings-profile.ts
- HubSchedule
- OracleVoiceCoordinator
- BackgroundTaskSnapshot
- terminal-session.ts
- contracts.ts
- SessionService
- computer-manager.ts
- oracle-voice.ts
- manager-agent.ts
- oracle-voice-child.ts
- .get
- FakeSessionService
- ManagerStore
- app.ts
- hub-routes.ts
- claude-agent-service.ts
- background-task-adapter.ts
- RemoteNodeClient
- dreamer-service.ts
- .takeInTranscript
- tmux-test-helpers.ts
- active-sessions.ts
- pwa.ts
- transcription-service.ts
- manager-tools.ts
- parakeet-child.ts
- manager.ts
- scheduler.test.ts
- SpeechModelId
- Profile
- shared/audio-owners.ts
- agentic-remote-promotion-monitor
- PhonePairing
- parakeet-worker.ts
- session-directory.ts
- TmuxTerminalSessionController
- oracle-task-store.ts
- VoiceCapture
- .sendInternal
- Composer
- queued-dispatch.test.ts
- Data
- oracle-voice-worker.ts
- .replyUserInputInternal
- CopilotSessionLike
- session-prefetch.ts
- agentic-remote
- dreamer-progress.ts
- SchedulerStore
- oracle-voice-integration.test.ts
- Desk
- manager-structured-memory-validation.ts
- speech-model-downloads.ts
- ManagerAssistant.tsx
- ASRAsset
- TerminalSessionController
- DreamerService
- workspace-fixtures.ts
- normalizeKnowledgeRelativePath
- DialogFrame.tsx
- ConnectedSweep
- PhoneUITests
- FileView
- setupWorkspaceFixture
- oracle-voice-session.ts
- FakeVoiceEngine
- manager-agent.test.ts
- PanelLayout
- schedules.ts
- LocalDocument
- ui-locks.pw.ts
- manager-proactive-coordinator.ts
- OracleDreamer.tsx
- agentic-remote-gate
- transcription-models.ts
- push-notification-service.ts
- live-dictation-session.ts
- VoiceDraft
- QueueRecoverySheet
- bundle
- PushNotificationService
- schedule-recurrence.ts
- SchedulerDispatcher
- use-live-dictation.ts
- TunnelProvider
- FakeVoiceController
- oracle-voice-benchmark.ts
- tmux-socket-routing.test.ts
- shell.ts
- VoicePlayback
- pipeline.ts
- dependencies
- live-dictation-benchmark.ts
- dreamer-planner.ts
- LocalDocumentRenderer
- KnowledgeStore
- LocalDocumentRenderer
- devDependencies
- ScheduleRun
- DeviceSpeech
- agentic-remote-promotion-setup
- dictation-routes.ts
- host-telemetry.ts
- manager-context.ts
- terminal-session.test.ts
- lib.rs
- oracle-voice-assets.test.ts
- activity-runs.ts
- WebWorkspace
- LoginIssue
- session-unread.pw.ts
- manager-structured-memory.ts
- ReaderWindow
- config.rs
- event-log.ts
- manager-proactive-inbox.ts
- VoiceSessionError
- ScheduleForm.tsx
- SentHistoryView
- ComposerEditor
- live-dictation-client.test.ts
- workspace-browser.ts
- knowledge-tree.ts
- BackgroundTasksDialog.tsx
- live-dictation-host.test.ts
- reader.ts
- cli-canary.ts
- SessionOrderStore
- ComposerTransfer
- BrowserLogin
- controls.tsx
- Input
- node:fs/promises
- sampler.ts
- ScheduleWorktreeService
- SessionKnowledgeStore
- live-dictation-host.ts
- manager-structured-memory-search.ts
- send-matrix.integration.test.ts
- session-knowledge-store.ts
- .applyProfile
- HubError
- LocalSpeechModel
- capture-workspace.ts
- session-patch-browser.ts
- PromptCards.tsx
- startup-phases.test.ts
- notification-center.integration.test.ts
- notification-center-service.ts
- notification-classifier.ts
- dictation/capture.ts
- use-markdown-document.ts
- ASRDecoder
- ManagedAccess
- Graphite
- dictation-routes.test.ts
- ManagerAttachment
- tmux-socket-routing.ts
- scripts
- ASRInventory
- session-categories.ts
- dictation.ts
- MermaidDiagram.tsx
- ScheduleProposalCards.tsx
- compilerOptions
- vite.config.ts
- full-gate.test.ts
- HostTelemetrySampler
- SessionCategoryStore
- NotificationStore
- oracle-voice-segments.ts
- use-session-categories.ts
- mermaid-viewer.pw.ts
- phone-login.ts
- ManagerStructuredMemoryStore
- oracle-voice-tickets.ts
- transcription-model-routes.test.ts
- user-input-form.ts
- service.ts
- session-store-providers.test.ts
- ASRSpeech
- HubSignal
- ProfileError
- compilerOptions
- session-category-store.test.ts
- LastOpenedSessionStore
- session-reply-durability.test.ts
- markdown-navigation.ts
- composer/types.ts
- ReaderWorkspace
- NSObject
- sign-in-expired.pw.ts
- compilerOptions
- ManagerProactiveInbox
- session-category-routes.ts
- OnlineRecognizer
- use-oracle-settings.ts
- MessageTime.tsx
- compilerOptions
- phone-login-issuer.test.ts
- compilerOptions
- session-resource-routes.test.ts
- ManagerMemory
- LiveDictationClient
- PhoneSystemBrowser
- schedule-notification-service.test.ts
- scripts
- oracle-status.test.ts
- HostMonitorView.test.tsx
- live-dictation-session.test.ts
- manager-structured-memory-performance.test.ts
- ParakeetDecodeResult
- phone-login-issuer.ts
- promotion-monitor.test.ts
- sent-message.ts
- BoundedQueue
- AppDelegate
- FixtureAudio
- live-dictation.pw.ts
- session-reorder.pw.ts
- session-latency-benchmark.ts
- dreamer-schedule.ts
- alerts.test.ts
- session-knowledge-routes.ts
- Avatar.tsx
- Receiver
- oracle-dock.pw.ts
- closed-sessions.ts
- ActivityRow.tsx
- ComposerActions.tsx
- ASRSession
- fake-vad.ts
- package.json
- registerSessionKnowledgeRoutes
- loadPhoneLoginIssuer
- theme-contrast.test.ts
- pipeline.test.tsx
- SidebarRows
- .run
- AccessBrowser
- Handler
- check-workspace-review-regressions.ts
- desktop.json
- notifications.ts
- response-compression.test.ts
- LargeSessionService
- session-scope.test.ts
- RuntimeStatus.tsx
- ActivityDetails.tsx
- OraclePose
- HubSafari
- capture-workbench-review.ts
- document-render.pw.ts
- .oxlintrc.json
- settings-local.json
- transport.test.ts
- .observe
- manager-proactive-inbox.test.ts
- push-routes.ts
- DictationStatus.tsx
- Pcm16Resampler
- useOracleAttachments
- pending-echo.ts
- fixture.py
- recently-closed.pw.ts
- retargetedReplacement
- phone-login.test.ts
- LiveDictationCallbacks
- html-preview.ts
- TabSpeech
- Reply
- WordAgreement
- isRecord
- ScheduleNotificationService
- SessionAdmissions
- session-knowledge-store.test.ts
- session-store-serialization.test.ts
- ActivityRow.test.tsx
- OracleConversation
- MacReplySpeaker
- TableGrid
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- FakeSocket
- Browser
- activity-details.test.ts
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- session-store-durability.test.ts
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- LiveDictationHost
- release-publication.test.ts
- FakeWorker
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- KnowledgeTreeMove
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- manager-automatic.ts
- settings.ts
- DocumentViewControls.tsx
- Kind
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- asr-bundle.sh
- ASRFault
- Directory.Item
- Phase
- promotion-setup.test.ts
- terminal-send-uncertainty.test.ts
- document-bundle.sh
- Page
- oracle-automatic-turns.pw.ts
- MockMediaRecorder
- PcmCaptureProcessor
- OracleControl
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
1. `AppWorkspace()` - 472 edges
2. `Workspace` - 403 edges
3. `AgentService` - 364 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 237 edges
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
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (395 total, 43 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (321): Additional, Binding, dismiss, RuntimeChoice, HubSettings, Content, View, OracleNavIcon (+313 more)

### Community 1 - "PhoneModel"
Cohesion: 0.02
Nodes (195): DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription (+187 more)

### Community 2 - "AppWorkspace"
Cohesion: 0.02
Nodes (268): terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), submissionReceiptFromError(), deleteSession(), readKnowledgeFile(), saveSessionHidden(), saveSessionOrderLane() (+260 more)

### Community 3 - "String"
Cohesion: 0.02
Nodes (215): V2Accent, agentic, ember, ocean, rose, teal, violet, OracleFile (+207 more)

### Community 4 - "Workspace"
Cohesion: 0.02
Nodes (136): Target, .canAdminister, Bool, Target, .canMarkUnread, Target, Target, Session (+128 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (202): AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput, DICTATION_OWNER_CHANGED_MESSAGE, SubmissionError, TRANSCRIPT_WINDOW, activityArgumentFormats, activityDetailStatuses (+194 more)

### Community 6 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (137): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+129 more)

### Community 7 - "Hub"
Cohesion: 0.02
Nodes (129): SpeechModelPin, opened, Computers, Connection, direct, signed, Envelope, Hub (+121 more)

### Community 8 - "AgentService"
Cohesion: 0.03
Nodes (30): agentMode(), AgentService, isRuntimeReasoningEffort(), restart(), removeCopilotSessionFiles(), RuntimeConfigurationError, TerminalActivationSupersededError, TerminalDiscoveryError (+22 more)

### Community 9 - "ReadingDocument"
Cohesion: 0.02
Nodes (137): KnowledgeRoot, AttributedString, Block, Kind, addition, context, deletion, header (+129 more)

### Community 10 - "App.tsx"
Cohesion: 0.02
Nodes (148): hasRunningBackgroundAgent(), eventReconnectDelay(), isManagerEvent(), extension(), MAX_SESSION_FILE_BYTES, sessionFileValidationError(), supportedExtensions, supportsSessionFile() (+140 more)

### Community 11 - "SessionDetail"
Cohesion: 0.03
Nodes (60): sessionWithLog(), fixture(), fixture(), connect(), createStore(), deferred(), disk, enqueue() (+52 more)

### Community 12 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (125): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, SessionStatusline(), KnowledgeRootSelector(), root (+117 more)

### Community 13 - "oracle-voice-soak.ts"
Cohesion: 0.02
Nodes (71): ActiveBackendSession, clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics (+63 more)

### Community 14 - "AgenticKit"
Cohesion: 0.02
Nodes (82): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, LocalSpeechReply, Target (+74 more)

### Community 15 - "ManagedSession"
Cohesion: 0.04
Nodes (29): LegacyAudioOwners, ClientPresence, PRESENCE_TTL_MS, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew() (+21 more)

### Community 16 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (29): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+21 more)

### Community 17 - "react"
Cohesion: 0.04
Nodes (89): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+81 more)

### Community 18 - "agent-service.ts"
Cohesion: 0.02
Nodes (119): AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), ActivityToolStart, ansiSequence (+111 more)

### Community 19 - "client.ts"
Cohesion: 0.03
Nodes (45): VoiceCapabilities, VoiceServerControl, captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord() (+37 more)

### Community 20 - "shared/settings-profile.ts"
Cohesion: 0.03
Nodes (85): initializeAudioOwners(), profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+77 more)

### Community 21 - "HubSchedule"
Cohesion: 0.03
Nodes (87): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+79 more)

### Community 22 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (43): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+35 more)

### Community 23 - "BackgroundTaskSnapshot"
Cohesion: 0.03
Nodes (70): WorkspaceFixtureOptions, SdkBackgroundTaskSync, TranscriptBuilder, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot() (+62 more)

### Community 24 - "terminal-session.ts"
Cohesion: 0.03
Nodes (123): TerminalPlanDelivery, completedOperation, isNativeTerminalApproval(), oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval (+115 more)

### Community 25 - "contracts.ts"
Cohesion: 0.02
Nodes (106): TerminalFormContinuation, TerminalPermissionReplyState, ComputerManagerEvents, Seen, PersistedCursor, NotificationCursor, PlanRequest, SDK_PLAN_REQUEST_PREFIX (+98 more)

### Community 26 - "SessionService"
Cohesion: 0.03
Nodes (12): updateComputerForLaunchIdentity(), nodeVoiceCapabilities(), registerNodeRoutes(), owns(), ProviderSessionService, closable(), provider(), dispatchConfirmedQueuedPromptOnOwner() (+4 more)

### Community 27 - "computer-manager.ts"
Cohesion: 0.04
Nodes (73): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, ClaudeAgentServiceEvents, RemoteSessionListing (+65 more)

### Community 28 - "oracle-voice.ts"
Cohesion: 0.04
Nodes (88): registerDictationRoutes(), sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes() (+80 more)

### Community 29 - "manager-agent.ts"
Cohesion: 0.05
Nodes (32): FakeManager, FakeVoiceState, DreamerProgressView, automaticPayload(), checkContent(), delay(), discover(), errorMessage() (+24 more)

### Community 30 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (55): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+47 more)

### Community 31 - ".get"
Cohesion: 0.06
Nodes (13): isTerminalNotReadyRefusal(), isUncertainDelivery(), sessionInUseConflictMessage(), terminalAnswerRefused(), preparePrompt(), queueConflict(), QueuedSubmissionDeferredError, isRetainedRefusal() (+5 more)

### Community 32 - "FakeSessionService"
Cohesion: 0.03
Nodes (47): CreationRuntime, withSessionCreateBoundary(), FakeSessionService, delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch (+39 more)

### Community 33 - "ManagerStore"
Cohesion: 0.04
Nodes (42): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+34 more)

### Community 34 - "app.ts"
Cohesion: 0.03
Nodes (71): RFC-9110, BrowserTestSessionService, root, serve(), work, runtime(), apps, directories (+63 more)

### Community 35 - "hub-routes.ts"
Cohesion: 0.03
Nodes (91): outdatedNode(), keepEventSocketAlive(), pairedNode(), addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema (+83 more)

### Community 36 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (71): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+63 more)

### Community 37 - "background-task-adapter.ts"
Cohesion: 0.05
Nodes (88): at(), directories, finish(), launch(), projected(), services, sessionLog(), syncSessionTranscript() (+80 more)

### Community 38 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (25): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+17 more)

### Community 39 - "dreamer-service.ts"
Cohesion: 0.05
Nodes (58): validateDreamerTimeZone(), assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+50 more)

### Community 40 - ".takeInTranscript"
Cohesion: 0.05
Nodes (51): activityGroupIdFor(), activityKind(), activityResult(), backgroundShellsEvidence(), contextChangedInEvents(), contextTextLength(), createPendingUserInputTracker(), createTranscriptBuilder() (+43 more)

### Community 41 - "tmux-test-helpers.ts"
Cohesion: 0.04
Nodes (74): startAgentAfterClear(), exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens (+66 more)

### Community 42 - "active-sessions.ts"
Cohesion: 0.05
Nodes (67): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+59 more)

### Community 43 - "pwa.ts"
Cohesion: 0.05
Nodes (83): PushDeviceSummary, DEFAULT_SESSION_PROVIDER, NewSessionBackendSetting, activateSession(), claimPushDevice(), deletePushSubscription(), getProviderRuntimeOptions(), getPushDevices() (+75 more)

### Community 44 - "transcription-service.ts"
Cohesion: 0.04
Nodes (55): batchText(), collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer (+47 more)

### Community 45 - "manager-tools.ts"
Cohesion: 0.04
Nodes (49): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+41 more)

### Community 46 - "parakeet-child.ts"
Cohesion: 0.04
Nodes (64): ORACLE_VOICE_RECOGNIZER_FILES, createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor() (+56 more)

### Community 47 - "manager.ts"
Cohesion: 0.03
Nodes (48): installFakeBrowserVoice(), ScriptedUtterance, Window, execFileAsync, RealVoiceState, confirmationSchema, defaultsSchema, editSchema (+40 more)

### Community 48 - "scheduler.test.ts"
Cohesion: 0.03
Nodes (48): ServerRole, conversation, directories, hub, transcription, connections, fixture(), managers (+40 more)

### Community 49 - "SpeechModelId"
Cohesion: 0.06
Nodes (50): ParakeetWorkerState, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, LocalTranscriptionModelsOptions, realpathOrSelf() (+42 more)

### Community 50 - "Profile"
Cohesion: 0.03
Nodes (66): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+58 more)

### Community 51 - "shared/audio-owners.ts"
Cohesion: 0.05
Nodes (56): WorkspaceFixtureState, TranscriptionModelsSource, unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes() (+48 more)

### Community 52 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 53 - "PhonePairing"
Cohesion: 0.04
Nodes (55): PhoneLoginKeys, Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer (+47 more)

### Community 54 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (29): ENVIRONMENT, InstantChild, main(), ParakeetChildOptions, abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS (+21 more)

### Community 55 - "session-directory.ts"
Cohesion: 0.06
Nodes (53): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+45 more)

### Community 56 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (30): operation, fixture(), awaitingRelaunch(), copilotCommand(), endProbeSession(), listPaneTargets(), loadTmuxBuffer(), matchesTerminalOwner() (+22 more)

### Community 57 - "oracle-task-store.ts"
Cohesion: 0.06
Nodes (55): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+47 more)

### Community 58 - "VoiceCapture"
Cohesion: 0.06
Nodes (24): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+16 more)

### Community 59 - ".sendInternal"
Cohesion: 0.07
Nodes (63): sessionInUseQueueMessage(), terminalComposerUnreadable(), activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine() (+55 more)

### Community 60 - "Composer"
Cohesion: 0.04
Nodes (61): Focus, oracle, search, session, side, Composer, .action, .active (+53 more)

### Community 61 - "queued-dispatch.test.ts"
Cohesion: 0.05
Nodes (38): acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight(), QueuedDelivery, QueuedDispatches (+30 more)

### Community 62 - "Data"
Cohesion: 0.05
Nodes (42): Attachment, Multipart, Bool, Int, Key, Self, URL, ImageUse (+34 more)

### Community 63 - "oracle-voice-worker.ts"
Cohesion: 0.07
Nodes (26): benchmarkGroup(), VoiceSttEngine, VoiceTtsEngine, ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig(), ChildVoiceEngine, errorMessage() (+18 more)

### Community 64 - ".replyUserInputInternal"
Cohesion: 0.07
Nodes (10): foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), persistedFormAnswer(), recoveredPermissionTitle(), terminalRefusedText(), markGeneratedPrompt() (+2 more)

### Community 65 - "CopilotSessionLike"
Cohesion: 0.04
Nodes (38): CopilotSessionLike, DeferredSession, at(), Catalog, deferred(), fixture(), fixtures, listed() (+30 more)

### Community 66 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (48): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler (+40 more)

### Community 67 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 68 - "dreamer-progress.ts"
Cohesion: 0.06
Nodes (24): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressEntry, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest (+16 more)

### Community 69 - "SchedulerStore"
Cohesion: 0.09
Nodes (15): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), proposalTargets() (+7 more)

### Community 70 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (29): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+21 more)

### Community 71 - "Desk"
Cohesion: 0.05
Nodes (41): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+33 more)

### Community 72 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 73 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 74 - "ManagerAssistant.tsx"
Cohesion: 0.06
Nodes (51): proactivePromptEvents(), MANAGER_REMOVED_ATTACHMENTS_REASON, editQueuedManagerMessage(), removeQueuedManagerMessage(), resolveManagerConfirmation(), sessionLinkTarget(), ActivityRow, applyEvent() (+43 more)

### Community 75 - "ASRAsset"
Cohesion: 0.07
Nodes (37): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+29 more)

### Community 76 - "TerminalSessionController"
Cohesion: 0.04
Nodes (22): PendingUserInputTracker, deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents() (+14 more)

### Community 77 - "DreamerService"
Cohesion: 0.11
Nodes (13): DreamerMemoryMetadata, boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), safeRunError() (+5 more)

### Community 78 - "workspace-fixtures.ts"
Cohesion: 0.06
Nodes (39): oracleHostStatusFixture(), fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, fixtureAgo(), recentlyClosedFixture(), UIScene (+31 more)

### Community 79 - "normalizeKnowledgeRelativePath"
Cohesion: 0.06
Nodes (42): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+34 more)

### Community 80 - "DialogFrame.tsx"
Cohesion: 0.06
Nodes (39): fillStatusRow(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners (+31 more)

### Community 81 - "ConnectedSweep"
Cohesion: 0.15
Nodes (22): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel, .canBecomeKey (+14 more)

### Community 82 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 83 - "FileView"
Cohesion: 0.05
Nodes (43): .pages, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height (+35 more)

### Community 84 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (26): desktop, devices, long, open(), phone, veryLong, open(), openRailOrder() (+18 more)

### Community 85 - "oracle-voice-session.ts"
Cohesion: 0.06
Nodes (39): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+31 more)

### Community 86 - "FakeVoiceEngine"
Cohesion: 0.06
Nodes (24): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+16 more)

### Community 87 - "manager-agent.test.ts"
Cohesion: 0.06
Nodes (25): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, capturePrompt(), computers, fail() (+17 more)

### Community 88 - "PanelLayout"
Cohesion: 0.07
Nodes (33): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+25 more)

### Community 89 - "schedules.ts"
Cohesion: 0.07
Nodes (44): pairingMetadata, pairingPins, pairingSnapshot, State, stateSchema, timestamp, action, create (+36 more)

### Community 90 - "LocalDocument"
Cohesion: 0.06
Nodes (36): LocalDocument, html, mermaid, Bool, Self, EnvironmentValues, .documentViewport, LocalDocumentPanel (+28 more)

### Community 91 - "ui-locks.pw.ts"
Cohesion: 0.06
Nodes (27): scale, { values }, chromeBudget, chromeTargets, ComposerPart, expectTouchTargets(), headerStatusCases, lockedScreenshot (+19 more)

### Community 92 - "manager-proactive-coordinator.ts"
Cohesion: 0.08
Nodes (15): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, ProactiveManager, SessionLifecycle (+7 more)

### Community 93 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (37): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), parseSubmissionReceipt(), responseError(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request() (+29 more)

### Community 94 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 95 - "transcription-models.ts"
Cohesion: 0.07
Nodes (42): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+34 more)

### Community 96 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 97 - "live-dictation-session.ts"
Cohesion: 0.09
Nodes (15): DecodedTokens, joinWords(), fixture, TimedWord, wordsFromTokens(), AudioChunk, DEFAULT_LIVE_DICTATION_OPTIONS, DictationLimitError (+7 more)

### Community 98 - "VoiceDraft"
Cohesion: 0.12
Nodes (26): AnyObject, LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+18 more)

### Community 99 - "QueueRecoverySheet"
Cohesion: 0.06
Nodes (37): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, ChatNotice (+29 more)

### Community 100 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 101 - "PushNotificationService"
Cohesion: 0.09
Nodes (6): NotificationRecorder, HubEventSource, OracleEventSource, PushNotificationService, scoped(), hub()

### Community 102 - "schedule-recurrence.ts"
Cohesion: 0.09
Nodes (39): SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES (+31 more)

### Community 103 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 104 - "use-live-dictation.ts"
Cohesion: 0.10
Nodes (28): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+20 more)

### Community 105 - "TunnelProvider"
Cohesion: 0.08
Nodes (26): TunnelProvider, entra, github, .name, DevicePrompt, Bool, URL, Void (+18 more)

### Community 106 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 107 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (35): benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest, deferred() (+27 more)

### Community 108 - "tmux-socket-routing.test.ts"
Cohesion: 0.07
Nodes (29): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+21 more)

### Community 109 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 110 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 111 - "pipeline.ts"
Cohesion: 0.09
Nodes (29): partlyHeldRenderer(), render, scope, documentParts(), DocumentRenderEvent, documentRenderEvents(), documentUrlTransform(), drawSteps() (+21 more)

### Community 112 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 113 - "live-dictation-benchmark.ts"
Cohesion: 0.09
Nodes (30): Clip, dictate(), editsFor(), fixtureDirectory, listen(), main(), median(), NoSessions (+22 more)

### Community 114 - "dreamer-planner.ts"
Cohesion: 0.09
Nodes (37): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+29 more)

### Community 115 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 116 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 117 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 118 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 119 - "ScheduleRun"
Cohesion: 0.15
Nodes (15): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError (+7 more)

### Community 120 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 121 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 122 - "dictation-routes.ts"
Cohesion: 0.12
Nodes (18): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), RelayContext, RelayPhase, sendableCloseCode() (+10 more)

### Community 123 - "host-telemetry.ts"
Cohesion: 0.09
Nodes (33): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, aggregate (+25 more)

### Community 124 - "manager-context.ts"
Cohesion: 0.11
Nodes (31): ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine(), followUpLine() (+23 more)

### Community 125 - "terminal-session.test.ts"
Cohesion: 0.07
Nodes (31): composerHoldsOtherText(), composerTookPaste(), occurrences(), paneEvidenceCount(), paneShowsText(), parseTerminalUpdateNotice(), pasteCouldCollapse(), pastedPlaceholderCount() (+23 more)

### Community 126 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 127 - "oracle-voice-assets.test.ts"
Cohesion: 0.08
Nodes (31): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+23 more)

### Community 128 - "activity-runs.ts"
Cohesion: 0.11
Nodes (30): activityKindFromMessage(), activityStatusFromMessage(), activityDurationText(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+22 more)

### Community 129 - "WebWorkspace"
Cohesion: 0.09
Nodes (24): Destination, allow, confirm, deny, Bool, Error, Key, MainActor (+16 more)

### Community 130 - "LoginIssue"
Cohesion: 0.08
Nodes (30): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+22 more)

### Community 131 - "session-unread.pw.ts"
Cohesion: 0.07
Nodes (23): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+15 more)

### Community 132 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (30): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+22 more)

### Community 133 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 134 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 135 - "event-log.ts"
Cohesion: 0.09
Nodes (32): directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services, appendLines() (+24 more)

### Community 136 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 137 - "VoiceSessionError"
Cohesion: 0.18
Nodes (5): validatedAudioSender(), asSessionError(), disconnectCause(), EngineVoiceBackendSession, VoiceSessionError

### Community 138 - "ScheduleForm.tsx"
Cohesion: 0.13
Nodes (25): scheduleProposalSummary(), ScheduleRecurrence, FolderPicker(), browse(), editableSchedule(), recurrenceSummary(), runDuration(), scheduleError() (+17 more)

### Community 139 - "SentHistoryView"
Cohesion: 0.11
Nodes (23): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+15 more)

### Community 140 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 141 - "live-dictation-client.test.ts"
Cohesion: 0.08
Nodes (11): Inbox, rawText(), DictationServerMessage, PcmCapture, ClientDeps, DictationSocket, fetchDictationCapabilities(), FakeCapture (+3 more)

### Community 142 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 143 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder() (+23 more)

### Community 144 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 145 - "live-dictation-host.test.ts"
Cohesion: 0.11
Nodes (17): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngine (+9 more)

### Community 146 - "reader.ts"
Cohesion: 0.11
Nodes (25): hubOptions(), prefixes, session, trusted, untrusted, detectWsl(), parseDataMount(), createLinuxHostTelemetryReader() (+17 more)

### Community 147 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 148 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 149 - "ComposerTransfer"
Cohesion: 0.14
Nodes (23): AttachmentButton, .body, .oracle, BinaryPreview, .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing (+15 more)

### Community 150 - "BrowserLogin"
Cohesion: 0.12
Nodes (19): BrowserLogin, LoginBrowser, .name, LoginBrowsers, LoginChoice, device, standard, async (+11 more)

### Community 151 - "controls.tsx"
Cohesion: 0.13
Nodes (27): shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding(), bindingLabel(), capturableCode(), capturableCodes, isModifierCode() (+19 more)

### Community 152 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 153 - "node:fs/promises"
Cohesion: 0.07
Nodes (16): directories, actions, clippedPane(), closedPane, commitKeys, committed, openPane(), Phase (+8 more)

### Community 154 - "sampler.ts"
Cohesion: 0.11
Nodes (26): counter(), counterDelta(), CpuCounters, cpuUtilization(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+18 more)

### Community 155 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 156 - "SessionKnowledgeStore"
Cohesion: 0.15
Nodes (6): bindingKey(), nextBindingRevision(), RootCatalog, SessionKnowledgeStore, stateSchema, SessionKnowledgeBinding

### Community 157 - "live-dictation-host.ts"
Cohesion: 0.17
Nodes (11): ConnectionContext, DEFAULT_LIMITS, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits, LiveDictationHostOptions (+3 more)

### Community 158 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (25): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+17 more)

### Community 159 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (26): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+18 more)

### Community 160 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 161 - ".applyProfile"
Cohesion: 0.11
Nodes (15): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Error, HubWebView (+7 more)

### Community 162 - "HubError"
Cohesion: 0.07
Nodes (29): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+21 more)

### Community 163 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 164 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 165 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+19 more)

### Community 166 - "PromptCards.tsx"
Cohesion: 0.11
Nodes (23): UserInputField, PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues(), PermissionCard(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard() (+15 more)

### Community 167 - "startup-phases.test.ts"
Cohesion: 0.10
Nodes (17): phases, port, app(), directories, headers, launcher, createStartupPhases(), silentStartupPhases (+9 more)

### Community 168 - "notification-center.integration.test.ts"
Cohesion: 0.13
Nodes (13): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+5 more)

### Community 169 - "notification-center-service.ts"
Cohesion: 0.10
Nodes (22): booleanQuery, filters, params, cursorSchema, durableState(), identity, kind, NOTIFICATION_LIMIT (+14 more)

### Community 170 - "notification-classifier.ts"
Cohesion: 0.16
Nodes (21): attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, notificationIdentity() (+13 more)

### Community 171 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 172 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (21): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+13 more)

### Community 173 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 174 - "ManagedAccess"
Cohesion: 0.17
Nodes (14): Grant, ManagedAccess, ManagedAuthorization, Server, Bool, Error, HTTPURLResponse, ManagedBrowser (+6 more)

### Community 175 - "Graphite"
Cohesion: 0.08
Nodes (26): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+18 more)

### Community 176 - "dictation-routes.test.ts"
Cohesion: 0.09
Nodes (17): apps, connect(), open(), other, pair(), requestJson(), roots, Runtime (+9 more)

### Community 177 - "ManagerAttachment"
Cohesion: 0.15
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 178 - "tmux-socket-routing.ts"
Cohesion: 0.12
Nodes (23): foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace, containedServer() (+15 more)

### Community 179 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 180 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 181 - "session-categories.ts"
Cohesion: 0.18
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 182 - "dictation.ts"
Cohesion: 0.15
Nodes (21): TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_MAX_CLIENT_MESSAGE_BYTES, DICTATION_MAX_TEXT_BYTES, DICTATION_PROTOCOL (+13 more)

### Community 183 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 184 - "ScheduleProposalCards.tsx"
Cohesion: 0.17
Nodes (21): scheduleProviderUnavailableReason(), getSchedule(), listScheduleProposals(), resolveScheduleProposal(), days, labels, proposalChanges(), proposalConsequence() (+13 more)

### Community 185 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 186 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 187 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (15): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+7 more)

### Community 188 - "HostTelemetrySampler"
Cohesion: 0.13
Nodes (6): HostTelemetrySampler, emit(), HostMinuteAggregate, HostSample, HostSnapshot, HostTelemetryEndReason

### Community 189 - "SessionCategoryStore"
Cohesion: 0.22
Nodes (7): enableSchedulerTools(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 190 - "NotificationStore"
Cohesion: 0.16
Nodes (6): start(), emptyState(), matchesNotification(), NotificationStore, setup(), NotificationFilter

### Community 191 - "oracle-voice-segments.ts"
Cohesion: 0.14
Nodes (22): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+14 more)

### Community 192 - "use-session-categories.ts"
Cohesion: 0.14
Nodes (21): CategoryState, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange() (+13 more)

### Community 193 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (16): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+8 more)

### Community 194 - "phone-login.ts"
Cohesion: 0.10
Nodes (18): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+10 more)

### Community 195 - "ManagerStructuredMemoryStore"
Cohesion: 0.24
Nodes (5): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 196 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 197 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 198 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 199 - "service.ts"
Cohesion: 0.16
Nodes (9): HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget, HostTelemetrySocket, HOST_TELEMETRY_INVALID_CODE (+1 more)

### Community 200 - "session-store-providers.test.ts"
Cohesion: 0.12
Nodes (11): claude(), clearFixture(), copilot(), disk, event(), fixture(), fixtures, releases (+3 more)

### Community 201 - "ASRSpeech"
Cohesion: 0.15
Nodes (12): selectedSpeechSource(), ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale (+4 more)

### Community 202 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 203 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 204 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 205 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 206 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 207 - "session-reply-durability.test.ts"
Cohesion: 0.15
Nodes (16): assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer (+8 more)

### Community 208 - "markdown-navigation.ts"
Cohesion: 0.18
Nodes (19): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+11 more)

### Community 209 - "composer/types.ts"
Cohesion: 0.17
Nodes (10): AttachmentStrip(), Composer(), HeldMessageList(), QueuedPromptList(), SlashCommandMenu(), ComposerAttachment, ComposerDictation, ComposerProps (+2 more)

### Community 210 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 211 - "NSObject"
Cohesion: 0.13
Nodes (15): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Listener, LoginService, PromptLoopback (+7 more)

### Community 212 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 213 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 214 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 215 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 216 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 217 - "use-oracle-settings.ts"
Cohesion: 0.16
Nodes (13): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+5 more)

### Community 218 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 219 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 220 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 221 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 222 - "session-resource-routes.test.ts"
Cohesion: 0.13
Nodes (9): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription (+1 more)

### Community 223 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 224 - "LiveDictationClient"
Cohesion: 0.28
Nodes (5): cancelled(), errorMessage(), FALLBACK_CODES, LiveDictationClient, LiveDictationStartError

### Community 225 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 226 - "schedule-notification-service.test.ts"
Cohesion: 0.12
Nodes (10): RFC-8030, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture(), input(), now (+2 more)

### Community 227 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 228 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 229 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 230 - "live-dictation-session.test.ts"
Cohesion: 0.16
Nodes (9): LiveDecoder, contextDecoder(), decoded(), feeder(), Reply, scriptDecoder(), ScriptedDecoder, setup() (+1 more)

### Community 231 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.16
Nodes (8): benchmarkState(), now(), openFixture(), initializeManagerStructuredMemory(), isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 232 - "ParakeetDecodeResult"
Cohesion: 0.16
Nodes (6): DecodeRequest, ParakeetDecodeOptions, ParakeetDecodeResult, SpeechWorker, decodeWith(), FakeWorker

### Community 233 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+8 more)

### Community 234 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 235 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 236 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 237 - "AppDelegate"
Cohesion: 0.15
Nodes (5): AppDelegate, NSMenu, URL, NSApplication, NSApplicationDelegate

### Community 238 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 239 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 240 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 241 - "session-latency-benchmark.ts"
Cohesion: 0.24
Nodes (16): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+8 more)

### Community 242 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (15): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+7 more)

### Community 243 - "alerts.test.ts"
Cohesion: 0.15
Nodes (8): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), HOST_ALERT_COOLDOWN_MS

### Community 244 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 245 - "Avatar.tsx"
Cohesion: 0.14
Nodes (13): Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel, poses (+5 more)

### Community 246 - "Receiver"
Cohesion: 0.18
Nodes (9): NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session, WorkspaceNumberKeys (+1 more)

### Community 247 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 248 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 249 - "ActivityRow.tsx"
Cohesion: 0.28
Nodes (11): ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration(), ActivityDetailBody() (+3 more)

### Community 250 - "ComposerActions.tsx"
Cohesion: 0.20
Nodes (8): composerSteeringUnavailableReason(), ComposerActions(), dictationFinishingReason, startingAttachmentReason, ContextRing(), SendControl(), TriggerProps, useDictationKeyboard()

### Community 251 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 252 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 253 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 254 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 255 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 256 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 257 - "pipeline.test.tsx"
Cohesion: 0.19
Nodes (9): documentOpening(), components, drawn(), drawnPage(), fixtures, html(), today(), remarkSafeBreaks() (+1 more)

### Community 258 - "SidebarRows"
Cohesion: 0.22
Nodes (12): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+4 more)

### Community 259 - ".run"
Cohesion: 0.24
Nodes (3): ResizeSweep, Bool, Int

### Community 260 - "AccessBrowser"
Cohesion: 0.24
Nodes (9): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, URL (+1 more)

### Community 261 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 262 - "check-workspace-review-regressions.ts"
Cohesion: 0.15
Nodes (11): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+3 more)

### Community 263 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 264 - "notifications.ts"
Cohesion: 0.23
Nodes (10): genericPayload(), notificationAllowed(), NotificationCategory, NotificationPayload, notificationScopes, ORACLE_NOTIFICATION_URL, oracleNotificationTags, scheduleNotificationPayload() (+2 more)

### Community 265 - "response-compression.test.ts"
Cohesion: 0.15
Nodes (11): apps, directories, hookApp(), jsonText(), largeCall, largeCallOutput, largeFile, runtime() (+3 more)

### Community 267 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 268 - "RuntimeStatus.tsx"
Cohesion: 0.32
Nodes (8): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), glyphs, ModelFamilyIcon(), RuntimeModelName()

### Community 269 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 270 - "OraclePose"
Cohesion: 0.15
Nodes (13): OraclePose, idle, .isWorking, .label, listening, offline, recovering, replied (+5 more)

### Community 271 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 272 - "capture-workbench-review.ts"
Cohesion: 0.17
Nodes (10): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, fixtureSessions (+2 more)

### Community 274 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 275 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 276 - "transport.test.ts"
Cohesion: 0.18
Nodes (8): HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, empty, inventory, listen(), pair()

### Community 277 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 278 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 279 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 280 - "DictationStatus.tsx"
Cohesion: 0.26
Nodes (9): ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), createPcmLevelMeter(), ListeningLevelSource, ListeningVisual(), meterPath(), LiveDictationStatus (+1 more)

### Community 281 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 282 - "useOracleAttachments"
Cohesion: 0.31
Nodes (12): attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), hasBlockingAttachments(), oracleFileValidationError(), uploadedReferences(), useOracleAttachments(), drain() (+4 more)

### Community 283 - "pending-echo.ts"
Cohesion: 0.28
Nodes (9): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes(), sameText() (+1 more)

### Community 284 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 285 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 286 - "retargetedReplacement"
Cohesion: 0.20
Nodes (6): NoopScheduleLauncher, createInput(), fixture(), retargetedReplacement(), root(), settle()

### Community 287 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 288 - "LiveDictationCallbacks"
Cohesion: 0.18
Nodes (3): LiveDictationCallbacks, LiveDictationClientLike, FakeClient

### Community 289 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 290 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 291 - "Reply"
Cohesion: 0.35
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, Int, Result

### Community 293 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 296 - "session-knowledge-store.test.ts"
Cohesion: 0.20
Nodes (7): SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 297 - "session-store-serialization.test.ts"
Cohesion: 0.22
Nodes (6): encode(), directories, seedOffset, serializeSessions(), serializeState(), serializeStateChunks()

### Community 298 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 299 - "OracleConversation"
Cohesion: 0.27
Nodes (5): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 300 - "MacReplySpeaker"
Cohesion: 0.31
Nodes (7): MacReplySpeaker, .body, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 301 - "TableGrid"
Cohesion: 0.40
Nodes (7): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid

### Community 302 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 303 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 304 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 305 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 306 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 307 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 309 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 310 - "activity-details.test.ts"
Cohesion: 0.33
Nodes (6): complete(), event(), start(), ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId()

### Community 311 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 312 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 313 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 314 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 315 - "session-store-durability.test.ts"
Cohesion: 0.31
Nodes (7): disk, fixture(), fixtures, prompt(), ready(), releases, session()

### Community 316 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 317 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 318 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 319 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 320 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 322 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 325 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 326 - "KnowledgeTreeMove"
Cohesion: 0.29
Nodes (7): KnowledgeTreeMove, down, end, home, left, right, up

### Community 327 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 329 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 330 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 332 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 333 - "manager-automatic.ts"
Cohesion: 0.29
Nodes (5): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, failed, finished

### Community 334 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 335 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 336 - "Kind"
Cohesion: 0.33
Nodes (5): Kind, icon, primary, quiet, secondary

### Community 337 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 342 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 343 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 344 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 345 - "Phase"
Cohesion: 0.40
Nodes (5): Phase, drawing, fallback, ready, waiting

### Community 346 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 348 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 350 - "oracle-automatic-turns.pw.ts"
Cohesion: 0.83
Nodes (3): automaticTurns(), event(), formatProactivePrompt()

## Knowledge Gaps
- **2492 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2487 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4376 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **43 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `View`, `PhoneModel`, `VoiceDraft`, `String`, `KnowledgeBrowser`, `Hub`, `OracleConversation`, `SentHistoryView`, `AgenticKit`, `HubSchedule`, `Data`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `String` to `View`, `KnowledgeBrowser`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `ReadingDocument`, `Profile`, `String`, `Workspace`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2492 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.010560528792488345 - nodes in this community are weakly interconnected._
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
