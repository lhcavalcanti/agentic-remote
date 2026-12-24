# Agentic Remote - Graphify code map

Snapshot: `5837f2c8cf5f044bb669cc83b3502186969b565ecbac9eefbc4b0f867c5cf2b3`

Source checkout: `91b2d073cce26e207289d3fec32a2d9513231e27`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1041 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1041 files · ~1,729,524 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15779 nodes · 45560 edges · 380 communities (326 shown, 36 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3378 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- Workspace
- AgentService
- SessionDetail
- api.ts
- SessionNavigation.tsx
- contracts.ts
- View
- dreamer-service.ts
- App.tsx
- Hub
- Sendable
- manager-agent.ts
- String
- markdown-navigation.ts
- KnowledgeBrowser
- HubSchedule
- Desk
- app.ts
- ProfileSession
- ClaudeAgentService
- terminal-session.ts
- ManagedSession
- agent-service.ts
- SessionService
- remote-node-client.ts
- push-notification-service.ts
- PhoneModel
- HubEvent
- Palette
- AgenticKit
- ChatMessage
- ManagerStore
- RemoteNodeClient
- UserInputReplyInput
- computer-manager.ts
- dreamer-store.ts
- transcription-service.ts
- pwa.ts
- session-reply-durability.test.ts
- .takeInTranscript
- Data
- OracleVoiceCoordinator
- HubSettings
- ReadingDocument
- PhonePairing
- agentic-remote-promotion-monitor
- multi-node.test.ts
- TmuxTerminalSessionController
- BackgroundTask
- fake-voice.ts
- active-sessions.ts
- claude-agent-service.ts
- oracle-voice-soak.ts
- hub-routes.ts
- schedules.ts
- client.ts
- live-dictation-client.ts
- tmux-test-helpers.ts
- oracle-task-store.ts
- Transcript
- workspace-fixtures.test.ts
- CopilotSessionLike
- shared/settings-profile.ts
- VoiceCapture
- ScheduleRun
- Message
- use-live-dictation.ts
- ui-locks.pw.ts
- CopilotClientLike
- oracle-voice-integration.test.ts
- .sendInternal
- AdminComputer
- PanelLayout
- speech-model-manager.ts
- react
- ComputerSummary
- session-prefetch.ts
- Foundation
- agentic-remote
- oracle-voice-security.test.ts
- SessionAction
- Preferences
- parakeet-child.ts
- shared/audio-owners.ts
- manager-structured-memory-validation.ts
- HubError
- parakeet-worker.ts
- oracle-voice-engine.ts
- oracle-voice-benchmark.ts
- oracle-voice-worker.ts
- transcription-model-routes.ts
- sampler.ts
- OracleDreamer.tsx
- SchedulerStore
- PhoneUITests
- live-dictation-session.ts
- preview-features.ts
- V2Controls.swift
- agent-service.test.ts
- oracle-voice.ts
- terminal-session.test.ts
- src/settings-profile.ts
- manager-routes.ts
- background-task-adapter.ts
- Identifiable
- sections.tsx
- SpeechModelId
- VoiceDraft
- manager-context.ts
- tmux-errors.integration.test.ts
- VoiceAudioFrame
- ManagerAssistant.tsx
- PhoneDocument
- normalizeKnowledgeRelativePath
- oracle-voice-session.ts
- OfflinePreview
- agentic-remote-gate
- live-dictation-host.test.ts
- oracle-voice-routes.ts
- dictation-routes.test.ts
- transcription-engine-config.ts
- terminal-startup-queue.test.ts
- ResidentVoiceWorker
- setupWorkspaceFixture
- SchedulerDispatcher
- ASRAsset
- session-directory.ts
- transcription-models.ts
- bundle
- KnowledgeStore
- request
- AccessBrowser
- V2ButtonStyle
- BrowserLogin
- terminal-form-deadline.test.ts
- oracle-voice-child.ts
- FakeVoiceEngine
- server/skill-settings.ts
- dependencies
- LocalDocumentPanel
- recovery-resend-durability.test.ts
- client.test.ts
- shell.ts
- QueueRecoverySheet
- ParakeetWorker
- schedule-recurrence.ts
- devDependencies
- oracle-voice-config.ts
- DeviceSpeech
- agentic-remote-promotion-setup
- speech-model-catalog.ts
- lib.rs
- Composer
- WebWorkspace
- session-unread.pw.ts
- ReaderWindow
- config.rs
- cli-canary.ts
- host-telemetry.ts
- manager-proactive-inbox.ts
- oracle-voice-child.test.ts
- ManagerAssistant.test.tsx
- OraclePose
- ComposerEditor
- workspace-fixtures.ts
- manager-structured-memory.ts
- session-knowledge-store.ts
- workspace-browser.ts
- knowledge-tree.ts
- FixtureAudio
- SessionOrderStore
- transcription-model-routes.test.ts
- HostTelemetrySampler
- oracle-voice-segments.ts
- MermaidDiagram.tsx
- Input
- send-matrix.integration.test.ts
- DictationConnection
- remote-voice-client.ts
- session-patch-browser.ts
- dictation.ts
- session-launcher.ts
- controls.tsx
- check-workspace-review-regressions.ts
- capture-workspace.ts
- user-input-form.ts
- use-oracle-conversation.test.tsx
- ASRDecoder
- LocalDocumentRenderer
- .run
- Graphite
- manager-structured-memory-search.ts
- phone-login-issuer.ts
- scripts
- ASRInventory
- session-categories.ts
- LocalVoiceBackend
- phone-login.ts
- html-preview.ts
- live-dictation-benchmark.ts
- full-gate.test.ts
- session-category-routes.ts
- compilerOptions
- vite.config.ts
- ManagerStructuredMemoryStore
- oracle-voice-coordinator.test.ts
- use-session-categories.ts
- Avatar.tsx
- SessionCategoryStore
- oracle-voice-tickets.ts
- response-compression.test.ts
- PromptCards.tsx
- AdminResourceOwner
- HubSignal
- transcript-window.ts
- ManagerProactiveInbox
- SessionKnowledgeStore
- BackgroundTasksDialog.tsx
- ASRSpeech
- ASRTransfer
- ProfileError
- .request
- LocalDocumentRenderer
- compilerOptions
- .askSession
- session-category-store.test.ts
- LastOpenedSessionStore
- .observe
- ReaderWorkspace
- phone-login-issuer.test.ts
- compilerOptions
- transport.test.ts
- ScheduleWorktreeService
- OnlineRecognizer
- HostMonitorView.test.tsx
- MessageTime.tsx
- compilerOptions
- compilerOptions
- service.ts
- ManagerMemory
- tmux-socket-routing.test.ts
- .webView
- NSObject
- PhoneSystemBrowser
- scripts
- dreamer-schedule.ts
- promotion-monitor.test.ts
- BoundedQueue
- LoginIssue
- live-dictation.pw.ts
- oracle-automatic-turns.pw.ts
- oracle-dock.pw.ts
- session-reorder.pw.ts
- oracle-status.test.ts
- manager-structured-memory-performance.test.ts
- session-knowledge-routes.ts
- session-knowledge-routes.test.ts
- registerSessionKnowledgeRoutes
- session-resource-routes.test.ts
- RuntimeStatus.tsx
- ASRSession
- fake-vad.ts
- mermaid-viewer.pw.ts
- package.json
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- theme-contrast.test.ts
- closed-sessions.ts
- .webView
- Handler
- desktop.json
- background-task-stop.test.ts
- LargeSessionService
- session-scope.test.ts
- BackgroundTasksDialog.test.tsx
- Receiver
- HubSafari
- document-render.pw.ts
- settings-local.json
- backgroundTaskSnapshot
- manager-proactive-inbox.test.ts
- speech-model-archive.ts
- useOracleAttachments
- Pcm16Resampler
- RecentlyClosed.test.tsx
- Reply
- NoAudio
- fixture.py
- recently-closed.pw.ts
- phone-login.test.ts
- session-knowledge-store.test.ts
- OracleConversation
- TabSpeech
- sign-in-expired.pw.ts
- command-catalog-cache.test.ts
- tmux-errors.test.ts
- MacReplySpeaker
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-category-routes.test.ts
- bridge.rs
- SkillsSettings.tsx
- session-list-collisions.ts
- Phase
- ResizeSweep
- parity_fixture.py
- build-ui-tokens.ts
- release-publication.test.ts
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- settings.ts
- .transport
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- background-task-adapter.test.ts
- asr-bundle.sh
- promotion-setup.test.ts
- appearance.ts
- MemoryStorage
- FakeRecorder
- document-bundle.sh
- terminal-send-uncertainty.test.ts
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
1. `AppWorkspace()` - 461 edges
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

## Communities (380 total, 36 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (263): newSessionCategoryId(), sessionCategoryOf(), deleteSession(), saveSessionHidden(), saveSessionOrderLane(), saveSessionUnread(), setSessionNotificationsMuted(), AppWorkspace() (+255 more)

### Community 1 - "Workspace"
Cohesion: 0.02
Nodes (147): Target, .canAdminister, .browserOnly, Bool, Target, .canMarkUnread, Origin, Session (+139 more)

### Community 2 - "AgentService"
Cohesion: 0.03
Nodes (20): agentMode(), AgentService, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), RuntimeConfigurationError, sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalAnswerRefused() (+12 more)

### Community 3 - "SessionDetail"
Cohesion: 0.03
Nodes (96): fixture(), restart(), fixture(), connect(), createStore(), enqueue(), fixture(), recoveryFixture() (+88 more)

### Community 4 - "api.ts"
Cohesion: 0.02
Nodes (171): sameAudioOwnerPin(), AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, SideQuestionAnswer (+163 more)

### Community 5 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (156): SdkBackgroundTaskSync, closedSessionExpiresAt(), BackgroundTaskSnapshot, defaultForkTitle(), DEFAULT_SESSION_PROVIDER, activateSession(), createSession(), getRuntimeOptions() (+148 more)

### Community 6 - "contracts.ts"
Cohesion: 0.02
Nodes (110): CreationRuntime, ManagerAgentOptions, APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier (+102 more)

### Community 7 - "View"
Cohesion: 0.03
Nodes (126): Binding, dismiss, AppearanceSettings, .body, Void, ComputerManagement, .body, ComputerSkills (+118 more)

### Community 8 - "dreamer-service.ts"
Cohesion: 0.03
Nodes (79): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+71 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (123): SessionParams, isManagerEvent(), extension(), MAX_SESSION_FILE_BYTES, sessionFileValidationError(), supportedExtensions, supportsSessionFile(), ActivityRowStates (+115 more)

### Community 10 - "Hub"
Cohesion: 0.03
Nodes (90): SpeechModelPin, opened, Computers, Connection, direct, signed, Hub, .authenticatedTunnel (+82 more)

### Community 11 - "Sendable"
Cohesion: 0.03
Nodes (125): AdminSpeech, .active, .failedModel, .models, Engine, Failure, Model, .compatible (+117 more)

### Community 12 - "manager-agent.ts"
Cohesion: 0.03
Nodes (45): automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending(), isQueued() (+37 more)

### Community 13 - "String"
Cohesion: 0.03
Nodes (90): Int, String, .bookmark, KnowledgeRoot, absoluteFolder(), CatalogSelection, KnowledgeCatalogKey, KnowledgeChoice (+82 more)

### Community 14 - "markdown-navigation.ts"
Cohesion: 0.03
Nodes (105): ManagerStructuredMemorySearchResult, executeCommand(), listWorkspace(), searchWorkspace(), ChangeDirectoryDialog(), browseDirectory(), submit(), focusLeftWithReader() (+97 more)

### Community 15 - "KnowledgeBrowser"
Cohesion: 0.03
Nodes (83): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+75 more)

### Community 16 - "HubSchedule"
Cohesion: 0.03
Nodes (89): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+81 more)

### Community 17 - "Desk"
Cohesion: 0.05
Nodes (60): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown (+52 more)

### Community 18 - "app.ts"
Cohesion: 0.03
Nodes (80): RFC-9110, apps, directories, buildApp(), BuildAppOptions, errorStatusCode(), directories, disk (+72 more)

### Community 19 - "ProfileSession"
Cohesion: 0.03
Nodes (87): DevTunnel, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription, .description (+79 more)

### Community 20 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (17): ClaudeAgentService, isClaudeAuthenticationError(), isMissingClaudeSessionError(), cleanupFixtures(), waitForIdle(), toolResultText(), QueuedDispatchTarget, answer() (+9 more)

### Community 21 - "terminal-session.ts"
Cohesion: 0.03
Nodes (114): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning() (+106 more)

### Community 22 - "ManagedSession"
Cohesion: 0.06
Nodes (18): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, FakeSource, registerHubRoutes() (+10 more)

### Community 23 - "agent-service.ts"
Cohesion: 0.03
Nodes (101): ActiveCopilotSessions, complete(), event(), sessionWithLog(), start(), AcceptedSdkReply, ActivePrompt, activityDetailArguments() (+93 more)

### Community 24 - "SessionService"
Cohesion: 0.03
Nodes (14): updateComputerForLaunchIdentity(), closeReason(), closeVoiceSocket(), nodeVoiceCapabilities(), registerNodeRoutes(), owns(), ProviderSessionService, obstructUploads() (+6 more)

### Community 25 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (82): AgentServiceEvents, backgroundTaskNotFound(), BackgroundTaskUpdate, listedBackgroundTask(), readBackgroundTaskFrom(), ClaudeAgentServiceEvents, outdatedNode(), keepEventSocketAlive() (+74 more)

### Community 26 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (58): RFC-8030, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision() (+50 more)

### Community 27 - "PhoneModel"
Cohesion: 0.04
Nodes (74): Conversation, Target, NewPhoneSession, .busy, .machine, .path, .ready, .space (+66 more)

### Community 28 - "HubEvent"
Cohesion: 0.04
Nodes (60): ComputerManagerEvents, computer, observe(), snapshot(), start, sustained(), center(), directories (+52 more)

### Community 29 - "Palette"
Cohesion: 0.03
Nodes (95): Focus, oracle, search, session, side, OracleNavIcon, .body, CategoryMenu (+87 more)

### Community 30 - "AgenticKit"
Cohesion: 0.04
Nodes (36): AgenticKit, App, AppKit, AgenticRemoteApp, Scene, EnvironmentValues, .previewPaneVisible, PreviewVisibility (+28 more)

### Community 31 - "ChatMessage"
Cohesion: 0.05
Nodes (72): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief, toolCallIdFromActivityId(), ActivityStatus, ChatMessage (+64 more)

### Community 32 - "ManagerStore"
Cohesion: 0.05
Nodes (42): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+34 more)

### Community 33 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (26): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+18 more)

### Community 34 - "UserInputReplyInput"
Cohesion: 0.05
Nodes (21): createStatusTracker(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), PendingUserInputTracker, persistedFormAnswer(), statusFromEvents() (+13 more)

### Community 35 - "computer-manager.ts"
Cohesion: 0.06
Nodes (62): ActiveClaudeQuery, ClaudeResources, RemoteSessionListing, RemoteNodeRedirectError, releases, session, snapshot, readClaudeMcp() (+54 more)

### Community 36 - "dreamer-store.ts"
Cohesion: 0.05
Nodes (53): DreamerHistoryEntry, assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+45 more)

### Community 37 - "transcription-service.ts"
Cohesion: 0.04
Nodes (49): collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+41 more)

### Community 38 - "pwa.ts"
Cohesion: 0.05
Nodes (78): parseAppVersion(), PushDeviceSummary, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionReceipt, submissionReceiptFromError(), claimPushDevice() (+70 more)

### Community 39 - "session-reply-durability.test.ts"
Cohesion: 0.03
Nodes (62): ClaudeSdk, directories, fixture(), queryHandle(), services, deferred(), disk, fixtures (+54 more)

### Community 40 - ".takeInTranscript"
Cohesion: 0.05
Nodes (45): contextChangedInEvents(), createPendingUserInputTracker(), at(), directories, finish(), launch(), projected(), services (+37 more)

### Community 41 - "Data"
Cohesion: 0.05
Nodes (55): Attachment, Multipart, OracleFile, Bool, Int, Key, Self, URL (+47 more)

### Community 42 - "OracleVoiceCoordinator"
Cohesion: 0.06
Nodes (20): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+12 more)

### Community 43 - "HubSettings"
Cohesion: 0.04
Nodes (69): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+61 more)

### Community 44 - "ReadingDocument"
Cohesion: 0.04
Nodes (60): LocalDocument, html, mermaid, AttributedString, Self, Block, Heading, Kind (+52 more)

### Community 45 - "PhonePairing"
Cohesion: 0.04
Nodes (58): PhoneLoginKeys, OraclePage, .body, Bool, Key, Void, Today, .action (+50 more)

### Community 46 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 47 - "multi-node.test.ts"
Cohesion: 0.03
Nodes (20): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), ClaudeFakeSessionService, directories, FakeSessionService (+12 more)

### Community 48 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (33): listReachablePanes(), listSocketPanes(), paneEntries(), startAgentAfterClear(), operation, afterExit(), awaitingRelaunch(), copilotCommand() (+25 more)

### Community 49 - "BackgroundTask"
Cohesion: 0.05
Nodes (43): nextVoiceControl(), Client, apps, directories, FakeManager, fixture(), trusted, changedInPlace() (+35 more)

### Community 50 - "fake-voice.ts"
Cohesion: 0.04
Nodes (16): beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeManager, FakeVoiceBackend, FakeVoiceController, FakeVoiceState (+8 more)

### Community 51 - "active-sessions.ts"
Cohesion: 0.05
Nodes (59): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+51 more)

### Community 52 - "claude-agent-service.ts"
Cohesion: 0.04
Nodes (46): isUncertainDelivery(), AuthStatusRunner, ClaudeQuestion, execFileAsync, PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission, PendingClaudeReply (+38 more)

### Community 53 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 54 - "hub-routes.ts"
Cohesion: 0.03
Nodes (60): ClientPresence, PRESENCE_TTL_MS, addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema (+52 more)

### Community 55 - "schedules.ts"
Cohesion: 0.05
Nodes (68): proposalInput, recordScheduleReplacement(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State (+60 more)

### Community 56 - "client.ts"
Cohesion: 0.07
Nodes (27): SocketMessage, connect(), Inbox, rawBuffer(), ORACLE_VOICE_CONNECTION_TIMEOUT_MS, VoiceServerControl, captureClientError(), clientError() (+19 more)

### Community 57 - "live-dictation-client.ts"
Cohesion: 0.05
Nodes (30): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCapture (+22 more)

### Community 58 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (66): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), foreignSocketPlace(), noTmuxServer() (+58 more)

### Community 59 - "oracle-task-store.ts"
Cohesion: 0.06
Nodes (54): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+46 more)

### Community 60 - "Transcript"
Cohesion: 0.05
Nodes (60): Anchor, WindowProbe, CGFloat, Target, UUID, Transcript, .body, .pendingConfirmations (+52 more)

### Community 61 - "workspace-fixtures.test.ts"
Cohesion: 0.05
Nodes (45): WorkspaceFixtureOptions, start(), booleanQuery, filters, params, cursorSchema, durableState(), emptyState() (+37 more)

### Community 62 - "CopilotSessionLike"
Cohesion: 0.05
Nodes (34): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+26 more)

### Community 63 - "shared/settings-profile.ts"
Cohesion: 0.06
Nodes (55): profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), directories (+47 more)

### Community 64 - "VoiceCapture"
Cohesion: 0.06
Nodes (23): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness(), validateIdentity() (+15 more)

### Community 65 - "ScheduleRun"
Cohesion: 0.07
Nodes (38): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, directories, dispatchers (+30 more)

### Community 66 - "Message"
Cohesion: 0.05
Nodes (55): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+47 more)

### Community 67 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (41): DictationCapabilities, caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan() (+33 more)

### Community 68 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (42): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+34 more)

### Community 69 - "CopilotClientLike"
Cohesion: 0.04
Nodes (48): CopilotClientLike, directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), services, fixtures (+40 more)

### Community 70 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (33): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+25 more)

### Community 71 - ".sendInternal"
Cohesion: 0.08
Nodes (56): activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusWitnessed() (+48 more)

### Community 72 - "AdminComputer"
Cohesion: 0.06
Nodes (43): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, AdminChange, .computer (+35 more)

### Community 73 - "PanelLayout"
Cohesion: 0.05
Nodes (49): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+41 more)

### Community 74 - "speech-model-manager.ts"
Cohesion: 0.06
Nodes (28): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, SpeechRecognizerKind, LocalTranscriptionModelsOptions, sameDirectory(), SpeechModelLocation (+20 more)

### Community 75 - "react"
Cohesion: 0.05
Nodes (30): react, AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason (+22 more)

### Community 76 - "ComputerSummary"
Cohesion: 0.06
Nodes (25): initializeAudioOwners(), LegacyAudioOwners, conversation, directories, hub, transcription, batchMessageId(), ComputerGenerations (+17 more)

### Community 77 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (45): TRANSCRIPT_CARRIED_LIMIT, browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS (+37 more)

### Community 78 - "Foundation"
Cohesion: 0.04
Nodes (31): AgenticPhoneApp, .body, Scene, LocalSpeechReply, Target, OracleAction, backend, confirm (+23 more)

### Community 79 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 80 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (27): FakeManager, FakeVoiceEngineCall, StoredManager, openApps, openSockets, RouteManager, runtime(), testRoot() (+19 more)

### Community 81 - "SessionAction"
Cohesion: 0.05
Nodes (51): Models, RuntimeChoice, RuntimeModel, SessionAction, archiveAfter, ask, cancelTask, clear (+43 more)

### Community 82 - "Preferences"
Cohesion: 0.05
Nodes (48): FluidNotice, .body, CGFloat, View, HubPreferences, .p, .space, Preferences (+40 more)

### Community 83 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 84 - "shared/audio-owners.ts"
Cohesion: 0.08
Nodes (36): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+28 more)

### Community 85 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 86 - "HubError"
Cohesion: 0.04
Nodes (43): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Approval, HubError (+35 more)

### Community 87 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (31): ENVIRONMENT, InstantChild, ParakeetChildOptions, meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, pcm16WavToFloat32(), splitForDecode(), STREAMING_TRANSCRIPTION_FACTOR (+23 more)

### Community 88 - "oracle-voice-engine.ts"
Cohesion: 0.06
Nodes (20): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+12 more)

### Community 89 - "oracle-voice-benchmark.ts"
Cohesion: 0.07
Nodes (43): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond() (+35 more)

### Community 90 - "oracle-voice-worker.ts"
Cohesion: 0.08
Nodes (24): benchmarkGroup(), ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), exactKeys(), isCancelledEvent() (+16 more)

### Community 91 - "transcription-model-routes.ts"
Cohesion: 0.06
Nodes (38): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+30 more)

### Community 92 - "sampler.ts"
Cohesion: 0.08
Nodes (47): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+39 more)

### Community 93 - "OracleDreamer.tsx"
Cohesion: 0.07
Nodes (42): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), checkHubSignIn(), responseError(), reconcileUnseenPairingReply(), DreamerApiError, DreamerSettingsEdit, getDreamer() (+34 more)

### Community 94 - "SchedulerStore"
Cohesion: 0.11
Nodes (11): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), retainedHistory(), ScheduleProposal (+3 more)

### Community 95 - "PhoneUITests"
Cohesion: 0.08
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 96 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 97 - "preview-features.ts"
Cohesion: 0.09
Nodes (34): hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+26 more)

### Community 98 - "V2Controls.swift"
Cohesion: 0.05
Nodes (38): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, AppearanceScope, Content (+30 more)

### Community 99 - "agent-service.test.ts"
Cohesion: 0.06
Nodes (26): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+18 more)

### Community 100 - "oracle-voice.ts"
Cohesion: 0.08
Nodes (41): VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions, capabilities, closeServers, exactArrayBuffer(), sockets (+33 more)

### Community 101 - "terminal-session.test.ts"
Cohesion: 0.07
Nodes (44): exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens, startCopilot() (+36 more)

### Community 102 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (26): sameSettingValue(), SETTINGS_MAX_COMPUTERS, SettingsChange, SettingsProfileKey, settingsProfileKeys, SettingsProfileValues, statuslineItems, CachedProfile (+18 more)

### Community 103 - "manager-routes.ts"
Cohesion: 0.07
Nodes (30): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+22 more)

### Community 104 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (51): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+43 more)

### Community 105 - "Identifiable"
Cohesion: 0.06
Nodes (38): .remaining, Appearance, graphite, light, system, Mode, .connectTitle, native (+30 more)

### Community 106 - "sections.tsx"
Cohesion: 0.08
Nodes (32): PushPolicy, NotificationScope, AppearanceSetting, NewSessionBackendSetting, getHubHealth(), DefaultRuntimeSettings, DefaultSessionFolders, CollapsedCategoriesSetting() (+24 more)

### Community 107 - "SpeechModelId"
Cohesion: 0.08
Nodes (29): VoiceArchiveExtraction, SPEECH_MODEL_ASSETS, SpeechModelAsset, DownloadCancellation, DownloadError, DownloadFailure, DownloadFile, exclusiveFile() (+21 more)

### Community 108 - "VoiceDraft"
Cohesion: 0.10
Nodes (29): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+21 more)

### Community 109 - "manager-context.ts"
Cohesion: 0.08
Nodes (41): TerminalPermissionReplyState, DreamerProgressEntry, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock() (+33 more)

### Community 110 - "tmux-errors.integration.test.ts"
Cohesion: 0.06
Nodes (23): connections, fixture(), managers, releases, remote, replaceWorker(), session(), ComputerRegistry (+15 more)

### Community 111 - "VoiceAudioFrame"
Cohesion: 0.07
Nodes (17): QueuedAudio, BrowserCaptureOptions, AudioReservation, ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, VoiceAudioFrame, QueuedAudio, pcm16ToFloat(), ScheduledSource (+9 more)

### Community 112 - "ManagerAssistant.tsx"
Cohesion: 0.07
Nodes (44): resetManager(), ActivityRow, applyEvent(), boundWidth(), canTakeFocus(), ConfirmationCard, controlLabel(), conversationStateLabel() (+36 more)

### Community 113 - "PhoneDocument"
Cohesion: 0.06
Nodes (40): .pages, CodePanel, .body, MarkdownPicture, .body, MarkdownTable, .body, PhoneDocument (+32 more)

### Community 114 - "normalizeKnowledgeRelativePath"
Cohesion: 0.07
Nodes (34): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+26 more)

### Community 115 - "oracle-voice-session.ts"
Cohesion: 0.12
Nodes (16): acquisitionCancelled(), ActiveUtterance, asSessionError(), capabilityFromConfig(), disconnectCause(), EngineVoiceBackendSession, isAcquisitionCancelled(), outputBytes() (+8 more)

### Community 116 - "OfflinePreview"
Cohesion: 0.05
Nodes (35): AppearanceChoiceStyle, Bool, Configuration, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+27 more)

### Community 117 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 118 - "live-dictation-host.test.ts"
Cohesion: 0.08
Nodes (26): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+18 more)

### Community 119 - "oracle-voice-routes.ts"
Cohesion: 0.08
Nodes (40): sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), playbackSequence(), ActiveConversation, availableCapabilities(), backendOutputBytes() (+32 more)

### Community 120 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (23): apps, BlockingStartEngine, connect(), Inbox, open(), other, pair(), rawText() (+15 more)

### Community 121 - "transcription-engine-config.ts"
Cohesion: 0.08
Nodes (36): Check, checks(), exec, fixture(), fixtures, manifest, convertedWave(), directories (+28 more)

### Community 122 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (36): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+28 more)

### Community 123 - "ResidentVoiceWorker"
Cohesion: 0.11
Nodes (10): combinedTranscript(), matchesCancelled(), PiperProcess, ResidentVoiceWorker, SherpaRecognizer, SherpaStream, waitForActivePiperExit(), waitForPiperExit() (+2 more)

### Community 124 - "setupWorkspaceFixture"
Cohesion: 0.06
Nodes (21): desktop, devices, long, open(), phone, veryLong, devices, markedState() (+13 more)

### Community 125 - "SchedulerDispatcher"
Cohesion: 0.15
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 126 - "ASRAsset"
Cohesion: 0.10
Nodes (26): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+18 more)

### Community 127 - "session-directory.ts"
Cohesion: 0.11
Nodes (29): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+21 more)

### Community 128 - "transcription-models.ts"
Cohesion: 0.07
Nodes (39): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), managementFailureSchema, monthYear, MOONDREAM_CARD (+31 more)

### Community 129 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 130 - "KnowledgeStore"
Cohesion: 0.10
Nodes (16): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+8 more)

### Community 131 - "request"
Cohesion: 0.10
Nodes (34): getProviderRuntimeOptions(), listDirectories(), request(), AddKnowledgeRootDialog(), browse(), FolderPicker(), browse(), editableSchedule() (+26 more)

### Community 132 - "AccessBrowser"
Cohesion: 0.10
Nodes (24): Grant, ManagedAccess, ManagedAuthorization, Server, Bool, Error, HTTPURLResponse, Int (+16 more)

### Community 133 - "V2ButtonStyle"
Cohesion: 0.09
Nodes (25): Additional, Error, .editor, ConnectionOffers, .body, .latest, HubWebView, .body (+17 more)

### Community 134 - "BrowserLogin"
Cohesion: 0.09
Nodes (28): .body, AccessSignIn, .body, BrowserLabel, .body, LoginBrowserPicker, .body, Void (+20 more)

### Community 135 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (29): reportRefusal, createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks, scopedPath(), scopeVariable (+21 more)

### Community 136 - "oracle-voice-child.ts"
Cohesion: 0.07
Nodes (35): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, defaultSpawnPiper(), errorMessage(), float32ToPcm16() (+27 more)

### Community 137 - "FakeVoiceEngine"
Cohesion: 0.08
Nodes (16): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+8 more)

### Community 138 - "server/skill-settings.ts"
Cohesion: 0.11
Nodes (26): frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token, readBounded(), revision() (+18 more)

### Community 139 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 140 - "LocalDocumentPanel"
Cohesion: 0.08
Nodes (29): Bool, Page, WKWebView, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height (+21 more)

### Community 141 - "recovery-resend-durability.test.ts"
Cohesion: 0.07
Nodes (34): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+26 more)

### Community 142 - "client.test.ts"
Cohesion: 0.07
Nodes (11): HUB_SIGN_IN_EXPIRED_MESSAGE, OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness() (+3 more)

### Community 143 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 144 - "QueueRecoverySheet"
Cohesion: 0.06
Nodes (36): ChatNotice, .body, ChatStatusView, .body, .context, .p, .state, .tasks (+28 more)

### Community 145 - "ParakeetWorker"
Cohesion: 0.12
Nodes (15): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+7 more)

### Community 146 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 147 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 148 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 149 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 150 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 151 - "speech-model-catalog.ts"
Cohesion: 0.08
Nodes (25): ORACLE_VOICE_RECOGNIZER_FILES, PinnedAsset, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf() (+17 more)

### Community 152 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 153 - "Composer"
Cohesion: 0.08
Nodes (30): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .oracle (+22 more)

### Community 154 - "WebWorkspace"
Cohesion: 0.09
Nodes (24): Destination, allow, confirm, deny, Bool, Error, Key, MainActor (+16 more)

### Community 155 - "session-unread.pw.ts"
Cohesion: 0.07
Nodes (23): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+15 more)

### Community 156 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 157 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 158 - "cli-canary.ts"
Cohesion: 0.11
Nodes (17): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+9 more)

### Community 159 - "host-telemetry.ts"
Cohesion: 0.08
Nodes (30): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit() (+22 more)

### Community 160 - "manager-proactive-inbox.ts"
Cohesion: 0.09
Nodes (34): assertExactKeys(), canonicalHash(), DISPOSITIONS, eventId(), hasExactKeys(), isDisposition(), isEventKind(), isId() (+26 more)

### Community 161 - "oracle-voice-child.test.ts"
Cohesion: 0.08
Nodes (13): createVoiceWorker(), childHarness(), config, FakeChildProcess, FakePiperProcess, fakeSherpa(), FakeSherpaStream, initialize() (+5 more)

### Community 162 - "ManagerAssistant.test.tsx"
Cohesion: 0.06
Nodes (20): cancelManager(), editQueuedManagerMessage(), removeQueuedManagerMessage(), resolveManagerConfirmation(), retryManagerMessage(), sendManagerMessage(), sessionLinkTarget(), OracleControl (+12 more)

### Community 163 - "OraclePose"
Cohesion: 0.07
Nodes (29): OracleOrbit, OraclePose, idle, .isWorking, .label, listening, offline, recovering (+21 more)

### Community 164 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 165 - "workspace-fixtures.ts"
Cohesion: 0.09
Nodes (24): oracleHostStatusFixture(), CONTEXT_EXAMPLE, documents, FIXTURE_NOW, fixtureActivityRunConversation(), fixtureActivityRunDetails, fixtureArguments(), FixtureCall (+16 more)

### Community 166 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (28): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+20 more)

### Community 167 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (28): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+20 more)

### Community 168 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 169 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, listKnowledgeEntries(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain() (+23 more)

### Community 170 - "FixtureAudio"
Cohesion: 0.08
Nodes (15): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+7 more)

### Community 171 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 172 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (21): choiceSchema, readSpeechModelChoice(), SpeechModelChoice, speechModelChoiceFile(), roots, writeSpeechModelChoice(), apps, FakeParakeetChild (+13 more)

### Community 173 - "HostTelemetrySampler"
Cohesion: 0.12
Nodes (11): hubOptions(), prefixes, session, trusted, untrusted, HostTelemetrySampler, HostTelemetryService, readingFixture() (+3 more)

### Community 174 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 175 - "MermaidDiagram.tsx"
Cohesion: 0.11
Nodes (27): CopyTextButton(), copy(), copyText(), copyWithSelection(), describeTooltipNodes(), drawDiagram(), drawing, ExpandedMermaid() (+19 more)

### Community 176 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 177 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (27): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+19 more)

### Community 178 - "DictationConnection"
Cohesion: 0.16
Nodes (6): DictationConnection, elapsed(), errorMessage(), LiveDictationHost, host(), DictationFinalReason

### Community 179 - "remote-voice-client.ts"
Cohesion: 0.18
Nodes (13): VoiceBackendDisconnectCause, VoiceBackendOutput, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError() (+5 more)

### Community 180 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+19 more)

### Community 181 - "dictation.ts"
Cohesion: 0.13
Nodes (25): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, exactArrayBuffer(), LiveDictationHostLimits, LiveDictationHostOptions, Phase, LiveDictationOptions (+17 more)

### Community 182 - "session-launcher.ts"
Cohesion: 0.09
Nodes (18): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncherHost, SessionLauncherOptions, SessionLaunchPreparationError (+10 more)

### Community 183 - "controls.tsx"
Cohesion: 0.15
Nodes (25): shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding(), bindingLabel(), capturableCode(), capturableCodes, isModifierCode() (+17 more)

### Community 184 - "check-workspace-review-regressions.ts"
Cohesion: 0.08
Nodes (22): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+14 more)

### Community 185 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 186 - "user-input-form.ts"
Cohesion: 0.14
Nodes (26): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+18 more)

### Community 187 - "use-oracle-conversation.test.tsx"
Cohesion: 0.12
Nodes (13): getOracleVoiceCapabilities(), OracleVoiceClientOptions, OracleVoiceTranscriptEvent, OracleVoiceUiState, OracleConversation, OracleConversationState, availableCapability, defaults (+5 more)

### Community 188 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 189 - "LocalDocumentRenderer"
Cohesion: 0.11
Nodes (17): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Never, NSEvent (+9 more)

### Community 190 - ".run"
Cohesion: 0.13
Nodes (17): DevicePromptProtocol, LoginMode, cached, device, standard, Signature, Any, URL (+9 more)

### Community 191 - "Graphite"
Cohesion: 0.08
Nodes (26): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+18 more)

### Community 192 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+15 more)

### Community 193 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (25): accessRechecks, AccessSteps, account, approving(), checkAccess(), cliProfile, commandOptions(), connectFor() (+17 more)

### Community 194 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 195 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 196 - "session-categories.ts"
Cohesion: 0.18
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 197 - "LocalVoiceBackend"
Cohesion: 0.09
Nodes (8): ActiveBackendSession, voiceBackend(), ObservedLocalVoiceBackend, RouteVoiceBackend, CreateVoiceBackendSessionOptions, LocalVoiceBackend, VoiceBackend, VoiceBackendSessionOpenOptions

### Community 198 - "phone-login.ts"
Cohesion: 0.09
Nodes (20): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginIssuer (+12 more)

### Community 199 - "html-preview.ts"
Cohesion: 0.10
Nodes (20): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+12 more)

### Community 200 - "live-dictation-benchmark.ts"
Cohesion: 0.15
Nodes (17): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+9 more)

### Community 201 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 202 - "session-category-routes.ts"
Cohesion: 0.09
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 203 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 204 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 205 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 206 - "oracle-voice-coordinator.test.ts"
Cohesion: 0.12
Nodes (11): OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults, FakeBackend (+3 more)

### Community 207 - "use-session-categories.ts"
Cohesion: 0.14
Nodes (21): CategoryState, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange() (+13 more)

### Community 208 - "Avatar.tsx"
Cohesion: 0.10
Nodes (17): PermissionCard(), OracleButton(), Avatar(), AvatarProps, flatMouth, head, idle, openEyes (+9 more)

### Community 209 - "SessionCategoryStore"
Cohesion: 0.24
Nodes (6): enableSchedulerTools(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 210 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 211 - "response-compression.test.ts"
Cohesion: 0.13
Nodes (19): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+11 more)

### Community 212 - "PromptCards.tsx"
Cohesion: 0.15
Nodes (20): USER_INPUT_REPLY_BODY_LIMIT, PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question (+12 more)

### Community 213 - "AdminResourceOwner"
Cohesion: 0.15
Nodes (15): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+7 more)

### Community 214 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventHeader, HubSignal, catalog, oracle, roster, tail, tasks (+9 more)

### Community 215 - "transcript-window.ts"
Cohesion: 0.19
Nodes (13): carriedBefore(), pageTranscript(), pageWholeSession(), row(), TRANSCRIPT_WINDOW, transcriptMoved(), transcriptOf(), TranscriptPage (+5 more)

### Community 216 - "ManagerProactiveInbox"
Cohesion: 0.20
Nodes (6): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 217 - "SessionKnowledgeStore"
Cohesion: 0.23
Nodes (4): bindingKey(), nextBindingRevision(), SessionKnowledgeStore, SessionKnowledgeBinding

### Community 218 - "BackgroundTasksDialog.tsx"
Cohesion: 0.16
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 219 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 220 - "ASRTransfer"
Cohesion: 0.11
Nodes (18): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+10 more)

### Community 221 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 222 - ".request"
Cohesion: 0.15
Nodes (14): LoginClient, PromptReceiver, async, Bool, CheckedContinuation, Error, Int, MainActor (+6 more)

### Community 223 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (10): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, Never, Task, Void (+2 more)

### Community 224 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 225 - ".askSession"
Cohesion: 0.16
Nodes (5): removeCopilotSessionFiles(), sideQuestionBoundary(), SideQuestionError, sideQuestionPrompt(), withSideQuestionTimeout()

### Community 226 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 227 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 228 - ".observe"
Cohesion: 0.17
Nodes (8): cloneState(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId(), nowIso()

### Community 229 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 230 - "phone-login-issuer.test.ts"
Cohesion: 0.12
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 231 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 232 - "transport.test.ts"
Cohesion: 0.15
Nodes (10): registerHostTelemetryRoutes(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, HostTelemetrySocket, empty, inventory (+2 more)

### Community 233 - "ScheduleWorktreeService"
Cohesion: 0.29
Nodes (6): execute, failure(), missing(), ScheduleWorktreeService, ScheduleWorktreeInput, ScheduleWorktreeRecord

### Community 234 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 235 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (16): HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics, snapshot, Socket, bytes() (+8 more)

### Community 236 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 237 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 238 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 239 - "service.ts"
Cohesion: 0.16
Nodes (9): HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget, HOST_TELEMETRY_INVALID_CODE, HostMinuteAggregate, HostProcesses (+1 more)

### Community 240 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 241 - "tmux-socket-routing.test.ts"
Cohesion: 0.12
Nodes (11): Fixture, sandboxMenu, terminalApprovalFixtures, terminalApprovalPane(), write, writeMenu, mcpPermissionPane(), fakePermission() (+3 more)

### Community 242 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 243 - "NSObject"
Cohesion: 0.14
Nodes (12): Listener, LoginService, PromptLoopback, Bool, NSXPCConnection, NSXPCListener, Sendable, XPCChecks (+4 more)

### Community 244 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 245 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 246 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 247 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 248 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 249 - "LoginIssue"
Cohesion: 0.12
Nodes (17): LoginIssue, access, browser, cancelled, connection, deviceLogin, .errorDescription, execution (+9 more)

### Community 250 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 251 - "oracle-automatic-turns.pw.ts"
Cohesion: 0.19
Nodes (13): automaticTurns(), event(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+5 more)

### Community 252 - "oracle-dock.pw.ts"
Cohesion: 0.14
Nodes (7): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher(), KNOWLEDGE_DOCUMENT_TITLE

### Community 253 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 254 - "oracle-status.test.ts"
Cohesion: 0.21
Nodes (13): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+5 more)

### Community 255 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.17
Nodes (7): benchmarkState(), now(), openFixture(), isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 256 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+3 more)

### Community 257 - "session-knowledge-routes.test.ts"
Cohesion: 0.14
Nodes (10): ServerRole, SessionMetadataLookup, disk, FakeManager, fixtures, gate(), holdWrite(), releases (+2 more)

### Community 258 - "registerSessionKnowledgeRoutes"
Cohesion: 0.26
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 259 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 260 - "RuntimeStatus.tsx"
Cohesion: 0.27
Nodes (9): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), session, glyphs, ModelFamilyIcon() (+1 more)

### Community 261 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 262 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 263 - "mermaid-viewer.pw.ts"
Cohesion: 0.14
Nodes (8): ARCHITECTURE, DIAGRAM, LINKED, LONG, openConversation(), swipe(), swipeBack(), WIDE

### Community 264 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 265 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 266 - "loadPhoneLoginIssuer"
Cohesion: 0.34
Nodes (14): categoryOf(), checkCli(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), loadPhoneLoginIssuer(), preflightPhoneLogin() (+6 more)

### Community 267 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 268 - "closed-sessions.ts"
Cohesion: 0.21
Nodes (12): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), markdown (+4 more)

### Community 269 - ".webView"
Cohesion: 0.14
Nodes (13): Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy, WKNavigationResponse (+5 more)

### Community 270 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 271 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 272 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 274 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 275 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 276 - "Receiver"
Cohesion: 0.23
Nodes (7): Receiver, Bool, Int, NSEvent, NSPoint, Session, WorkspaceNumberKeys

### Community 277 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 279 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 280 - "backgroundTaskSnapshot"
Cohesion: 0.22
Nodes (5): snapshot(), backgroundTaskSnapshot(), BackgroundTaskTracker, cloneSnapshot(), taskFingerprint()

### Community 281 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 282 - "speech-model-archive.ts"
Cohesion: 0.24
Nodes (9): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+1 more)

### Community 283 - "useOracleAttachments"
Cohesion: 0.32
Nodes (12): removeManagerFile(), attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), oracleFileValidationError(), uploadedReferences(), useOracleAttachments(), drain() (+4 more)

### Community 284 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 285 - "RecentlyClosed.test.tsx"
Cohesion: 0.19
Nodes (9): act(), audit(), closed, computers, now, observeResizes(), Row(), session() (+1 more)

### Community 286 - "Reply"
Cohesion: 0.30
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int

### Community 287 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 288 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 289 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 290 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 291 - "session-knowledge-store.test.ts"
Cohesion: 0.21
Nodes (6): SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 292 - "OracleConversation"
Cohesion: 0.24
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 293 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 294 - "sign-in-expired.pw.ts"
Cohesion: 0.18
Nodes (4): desktop, Layout, layouts, phone

### Community 295 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 296 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 297 - "MacReplySpeaker"
Cohesion: 0.27
Nodes (7): MacReplySpeaker, Bool, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 298 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 299 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 300 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 301 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 302 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 303 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 304 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 305 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 306 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 307 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 308 - "session-category-routes.test.ts"
Cohesion: 0.25
Nodes (6): directories, fakeManager(), host, hub(), members(), startHub()

### Community 309 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 310 - "SkillsSettings.tsx"
Cohesion: 0.39
Nodes (7): listComputerSkills(), toggleComputerSkill(), ComputerSkills(), save(), SkillsSettings(), computers, snapshot

### Community 311 - "session-list-collisions.ts"
Cohesion: 0.31
Nodes (5): kind(), sessionListCollisions(), sessionListKeyboardCoordinates(), Args, layout

### Community 312 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 313 - "ResizeSweep"
Cohesion: 0.32
Nodes (4): ResizeSweep, Bool, Int, View

### Community 314 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 315 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 316 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 318 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 320 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 321 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 323 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 324 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 326 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 330 - "background-task-adapter.test.ts"
Cohesion: 0.40
Nodes (5): MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell()

### Community 331 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 332 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 333 - "appearance.ts"
Cohesion: 0.50
Nodes (3): Appearance, appearanceFrom(), appearanceStorageKey

### Community 336 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2481 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2476 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4348 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `Message`, `OracleConversation`, `AdminComputer`, `Data`, `Hub`, `Sendable`, `HubSettings`, `String`, `Foundation`, `VoiceDraft`, `HubSchedule`, `SessionAction`, `AdminResourceOwner`, `HubError`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `buildApp()` connect `app.ts` to `AgentService`, `KnowledgeStore`, `SessionDetail`, `dreamer-service.ts`, `server/skill-settings.ts`, `manager-agent.ts`, `ParakeetWorker`, `ClaudeAgentService`, `oracle-voice-config.ts`, `ManagedSession`, `speech-model-catalog.ts`, `SessionService`, `push-notification-service.ts`, `HubEvent`, `cli-canary.ts`, `ManagerStore`, `transcription-service.ts`, `pwa.ts`, `SessionOrderStore`, `transcription-model-routes.test.ts`, `HostTelemetrySampler`, `DictationConnection`, `claude-agent-service.ts`, `hub-routes.ts`, `schedules.ts`, `oracle-task-store.ts`, `workspace-fixtures.test.ts`, `shared/settings-profile.ts`, `ScheduleRun`, `LocalVoiceBackend`, `phone-login.ts`, `speech-model-manager.ts`, `ComputerSummary`, `SessionCategoryStore`, `response-compression.test.ts`, `shared/audio-owners.ts`, `ManagerProactiveInbox`, `SessionKnowledgeStore`, `oracle-voice-worker.ts`, `transcription-model-routes.ts`, `OracleDreamer.tsx`, `SchedulerStore`, `preview-features.ts`, `LastOpenedSessionStore`, `manager-routes.ts`, `transport.test.ts`, `ScheduleWorktreeService`, `SpeechModelId`, `tmux-errors.integration.test.ts`, `transcription-engine-config.ts`, `SchedulerDispatcher`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `Sendable` to `HubSettings`, `String`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2481 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.020872769490926528 - nodes in this community are weakly interconnected._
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
