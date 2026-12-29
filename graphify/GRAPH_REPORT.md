# Agentic Remote - Graphify code map

Snapshot: `2da3bef5b938d1dfda32f1502a36af193adce8d3945bbfdf666b002d4a946eea`

Source checkout: `66567b8d5722a88233f694e05de10a18ea4889a3`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1077 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1077 files · ~1,869,623 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16363 nodes · 47560 edges · 390 communities (332 shown, 40 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3512 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- AgentService
- Workspace
- String
- SessionDetail
- KnowledgeBrowser
- ClaudeAgentService
- PhoneModel
- Origin
- App.tsx
- Hub
- contracts.ts
- SessionNavigation.tsx
- app.ts
- terminal-session.ts
- oracle-voice-worker.ts
- App.test.tsx
- react
- HubSchedule
- agent-service.ts
- Desk
- hub-routes.ts
- AgenticKit
- View
- ManagedSession
- SessionService
- OracleVoiceCoordinator
- push-notification-service.ts
- schedules.ts
- transcription-service.ts
- oracle-voice-child.ts
- claude-agent-service.ts
- BackgroundTaskSnapshot
- .takeInTranscript
- HubSettings
- client.ts
- Palette
- schedule-launcher.test.ts
- ChatMessage
- notification-center.integration.test.ts
- ScheduleRun
- ReadingDocument
- Composer
- oracle-voice-soak.ts
- pwa.ts
- ManagerMessage
- RemoteNodeClient
- oracle-voice-integration.test.ts
- Equatable
- TmuxTerminalSessionController
- VoiceCapture
- active-sessions.ts
- TerminalSessionController
- KnowledgeStore
- manager-tools.ts
- CopilotSessionLike
- manager-agent.ts
- agentic-remote-promotion-monitor
- ManagerStore
- background-task-adapter.ts
- dreamer-store.ts
- Identifiable
- PanelLayout
- transcription-engine-config.ts
- send-matrix.integration.test.ts
- ReadingBlocks
- SpeechModelId
- OracleDreamer.tsx
- transcription-models.ts
- tmux-test-helpers.ts
- parakeet-worker.ts
- agent-service.test.ts
- oracle-voice-routes.ts
- oracle-voice.ts
- Composer.tsx
- Transcript
- ManagerAgent
- manager-agent.test.ts
- oracle-voice-benchmark.ts
- workspace-browser.ts
- oracle-task-store.ts
- ui-locks.pw.ts
- PromptCards.tsx
- SchedulerStore
- tmux-socket-routing.test.ts
- LocalDocument
- agentic-remote
- parakeet-child.ts
- manager-structured-memory-validation.ts
- VoiceDraft
- ASRAsset
- DialogFrame.tsx
- notification-classifier.ts
- speech-model-downloads.ts
- ManagerAssistant.tsx
- PhoneUITests
- setupWorkspaceFixture
- use-live-dictation.ts
- cli-canary.ts
- BrowserLogin
- server/skill-settings.ts
- workspace-fixtures.ts
- .handleSessionEvent
- V2Controls.swift
- DreamerService
- agentic-remote-gate
- session-store.ts
- request
- TranscriptSelection
- dreamer-progress.ts
- live-dictation-benchmark.ts
- bundle
- live-dictation-session.ts
- FakeVoiceController
- FakeSessionService
- dreamer-service.ts
- FakeVoiceEngine
- VoicePlayback
- dependencies
- LocalDocumentRenderer
- terminalInputReady
- client.test.ts
- shell.ts
- Attachment
- TunnelProvider
- V2ButtonStyle
- settings-profile-store.ts
- dictation-routes.test.ts
- V2Accent
- devDependencies
- DeviceSpeech
- LocalDocumentRenderer
- agentic-remote-promotion-setup
- dreamer-planner.ts
- manager-proactive-coordinator.ts
- lib.rs
- dictation-routes.ts
- terminal-session.test.ts
- LoginIssue
- manager-structured-memory.ts
- BackgroundTasksDialog.tsx
- session-prefetch.ts
- ReaderWindow
- oracle-voice-routes.test.ts
- config.rs
- shared/settings-profile.ts
- manager-proactive-inbox.ts
- VoiceSessionError
- knowledge-tree.ts
- OraclePose
- OfflinePreview
- SessionOrderStore
- ManagerAssistant.test.tsx
- KnowledgeBrowserTree
- ComposerTransfer
- live-dictation-host.ts
- oracle-voice-segments.ts
- TranscriptExcerpt
- TranscriptRowSource
- Input
- node:fs/promises
- oracle-voice-security.test.ts
- ScheduleWorktreeService
- TranscriptTextView
- live-dictation-host.test.ts
- speech-model-manager.test.ts
- session-categories.ts
- SettingsProfileClient
- LocalSpeechModel
- SessionSheet
- session-patch-browser.ts
- src/settings-profile.ts
- controls.tsx
- ManagedAccess
- HubError
- bottom-notices.pw.ts
- capture-workspace.ts
- dictation.ts
- session-knowledge-store.ts
- dictation/capture.ts
- RuntimeDialog.tsx
- live-dictation-client.test.ts
- ASRDecoder
- manager-structured-memory-search.ts
- scripts
- ASRInventory
- mermaid-viewer.pw.ts
- phone-login.ts
- HostTelemetrySampler
- parsers.ts
- host-telemetry.ts
- manager-tools.test.ts
- .applyProfile
- Graphite
- full-gate.test.ts
- sampler.ts
- ManagerAttachment
- use-session-categories.ts
- session-reply-durability.test.ts
- voice-recorder.ts
- use-markdown-document.ts
- compilerOptions
- HubSignal
- PhoneComposer
- vite.config.ts
- SessionCategoryStore
- renderer.ts
- HostMonitorView.test.tsx
- oracle-voice-tickets.ts
- response-compression.test.ts
- session-store-providers.test.ts
- transcription-model-routes.test.ts
- user-input-form.ts
- capture-workbench-review.ts
- .toolHost
- ManagerStructuredMemoryStore
- ReaderWorkspace
- OracleConversation
- ProfileError
- FileView
- compilerOptions
- .discoverSessions
- session-category-store.test.ts
- LastOpenedSessionStore
- live-dictation-session.test.ts
- phone-login-issuer.ts
- loadPhoneLoginIssuer
- SessionKnowledgeStore
- SessionKnowledgeBinding
- use-oracle-attachments.ts
- ASRSpeech
- NSObject
- sign-in-expired.pw.ts
- compilerOptions
- ManagerProactiveInbox
- session-clear-transcript.test.ts
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- phone-login-issuer.test.ts
- compilerOptions
- oracle-status.test.ts
- ManagerMemory
- LiveDictationClient
- PhoneSystemBrowser
- scripts
- dreamer-schedule.ts
- promotion-monitor.test.ts
- session-knowledge-store.test.ts
- Avatar.tsx
- BoundedQueue
- LocalSpeechReply
- transcriptSelectionChecks
- FixtureAudio
- live-dictation.pw.ts
- session-latency-benchmark.ts
- connection-record.ts
- normalizeKnowledgeRelativePath
- oracle-dock.pw.ts
- session-reorder.pw.ts
- session-unread.pw.ts
- registerSessionKnowledgeRoutes
- transcription-service.test.ts
- session-resource-routes.test.ts
- closed-sessions.ts
- Visit
- ASRSession
- fake-vad.ts
- package.json
- session-categories.pw.ts
- theme-contrast.test.ts
- use-oracle-settings.ts
- pipeline.ts
- use-markdown-document.test.tsx
- pending-echo.ts
- AppDelegate
- Handler
- check-workspace-review-regressions.ts
- BrowserTestSessionService
- desktop.json
- LargeSessionService
- session-scope.test.ts
- manager-automatic.ts
- ComputersDialog.tsx
- HubSafari
- document-render.pw.ts
- .oxlintrc.json
- settings-local.json
- .observe
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- manager-proactive-inbox.test.ts
- .initialize
- phone-login.test.ts
- html-preview.ts
- TabSpeech
- WordAgreement
- ManagerStructuredMemoryRuntime
- isRecord
- ScheduleNotificationService
- pipeline.test.tsx
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- static-files.ts
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- FakeSocket
- ChatStatusline
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-store-durability.test.ts
- terminal-approval-events.ts
- bridge.rs
- MermaidDiagram.test.tsx
- settings-profile.test.ts
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- HostSnapshot
- recovery-context.ts
- release-publication.test.ts
- session-list-announcements.test.ts
- TranscriptFragment
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- settings.ts
- .transport
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- manager-structured-memory-performance.test.ts
- SessionCategoryLifecycle
- asr-bundle.sh
- ASRFault
- promotion-setup.test.ts
- document-bundle.sh
- storedProvider
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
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
- external-link.test.ts
- agentic-remote-shell

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 496 edges
2. `Workspace` - 406 edges
3. `AgentService` - 388 edges
4. `SessionDetail` - 366 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 205 edges
7. `buildApp()` - 183 edges
8. `Desk` - 154 edges
9. `Hub` - 149 edges
10. `ClaudeAgentService` - 145 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `Connection` --references--> `PatchSocket`  [EXTRACTED]
  e2e/session-patch-browser.ts → server/session-patches.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (390 total, 40 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (278): terminalSendOptions(), sessionCategoryOf(), askSession(), clearConversation(), deleteSession(), getSession(), recoverConversation(), reorderQueuedPrompts() (+270 more)

### Community 1 - "AgentService"
Cohesion: 0.03
Nodes (31): agentMode(), AgentService, commandShortcut(), isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), lifecycleRefusal(), numberValue(), permissionTitle() (+23 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (124): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+116 more)

### Community 3 - "String"
Cohesion: 0.02
Nodes (171): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+163 more)

### Community 4 - "SessionDetail"
Cohesion: 0.02
Nodes (87): AcceptedSdkReply, fixture(), restart(), fixture(), PendingClaudeReply, connect(), createStore(), deferred() (+79 more)

### Community 5 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (133): Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor (+125 more)

### Community 6 - "ClaudeAgentService"
Cohesion: 0.02
Nodes (60): ClaudeAgentService, isClaudeAuthenticationError(), isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services (+52 more)

### Community 7 - "PhoneModel"
Cohesion: 0.02
Nodes (145): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, Conversation, .body, Target (+137 more)

### Community 8 - "Origin"
Cohesion: 0.02
Nodes (125): DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription (+117 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (160): MessageRole, eventReconnectDelay(), isManagerEvent(), executeCommand(), listWorkspace(), searchWorkspace(), SessionListing, ActivityRowStates (+152 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (119): SpeechModelPin, opened, Computers, Connection, direct, signed, Hub, .authenticatedTunnel (+111 more)

### Community 11 - "contracts.ts"
Cohesion: 0.03
Nodes (128): AgentServiceEvents, CreationRuntime, ClaudeAgentServiceEvents, DirectoryScope, efforts, managerRuntimeSettings, ClaudeFakeSessionService, directories (+120 more)

### Community 12 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (133): computerOrder(), closable(), provider(), DEFAULT_SESSION_PROVIDER, activateSession(), createSession(), listClosedSessions(), listHistory() (+125 more)

### Community 13 - "app.ts"
Cohesion: 0.02
Nodes (108): runtime(), buildApp(), BuildAppOptions, errorStatusCode(), ClientPresence, PRESENCE_TTL_MS, namesComputer(), transcriptionComputerName() (+100 more)

### Community 14 - "terminal-session.ts"
Cohesion: 0.03
Nodes (161): TerminalPlanDelivery, activeBottomFrame(), afterExit(), ansiSequence, BackgroundShellsEvidence, boxedComposerFrame(), busyRowStatus(), captureBeforeDeadline() (+153 more)

### Community 15 - "oracle-voice-worker.ts"
Cohesion: 0.03
Nodes (75): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+67 more)

### Community 16 - "App.test.tsx"
Cohesion: 0.02
Nodes (116): TRANSCRIPT_CARRIED_LIMIT, addKnowledgeRoot(), bootstrapSessionOrder(), cancelBackgroundTask(), cancelSession(), closeSession(), createOracleVoiceTicket(), fetchSessionOrder() (+108 more)

### Community 17 - "react"
Cohesion: 0.04
Nodes (95): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+87 more)

### Community 18 - "HubSchedule"
Cohesion: 0.03
Nodes (91): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+83 more)

### Community 19 - "agent-service.ts"
Cohesion: 0.02
Nodes (116): ActivePrompt, ActivityToolStart, ContextTier, CopilotClientLike, createContextEstimate(), createRuntimeTracker(), DeliveryBoundary, ElicitationContext (+108 more)

### Community 20 - "Desk"
Cohesion: 0.05
Nodes (65): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+57 more)

### Community 21 - "hub-routes.ts"
Cohesion: 0.02
Nodes (113): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), keepEventSocketAlive(), pairedNode(), FileUploadError (+105 more)

### Community 22 - "AgenticKit"
Cohesion: 0.03
Nodes (49): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene (+41 more)

### Community 23 - "View"
Cohesion: 0.03
Nodes (91): dismiss, ConnectionOffers, .body, .search, FluidNotice, .body, CGFloat, View (+83 more)

### Community 24 - "ManagedSession"
Cohesion: 0.06
Nodes (25): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), RemoteSessionListing, sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource (+17 more)

### Community 25 - "SessionService"
Cohesion: 0.03
Nodes (10): updateComputerForLaunchIdentity(), nodeVoiceCapabilities(), registerNodeRoutes(), OracleVoiceRouteOptions, VoiceBackend, owns(), ProviderSessionService, SessionService (+2 more)

### Community 26 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (40): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+32 more)

### Community 27 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (60): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+52 more)

### Community 28 - "schedules.ts"
Cohesion: 0.04
Nodes (101): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+93 more)

### Community 29 - "transcription-service.ts"
Cohesion: 0.04
Nodes (70): collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+62 more)

### Community 30 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (51): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+43 more)

### Community 31 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (78): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+70 more)

### Community 32 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (56): SdkBackgroundTaskSync, snapshot(), backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+48 more)

### Community 33 - ".takeInTranscript"
Cohesion: 0.04
Nodes (59): afterKey(), attachedWork(), backgroundShellsEvidence(), candidateMessage(), contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), deliveryOutcome() (+51 more)

### Community 34 - "HubSettings"
Cohesion: 0.03
Nodes (86): .line, HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort (+78 more)

### Community 35 - "client.ts"
Cohesion: 0.05
Nodes (36): ORACLE_VOICE_CONNECTION_TIMEOUT_MS, VoiceServerControl, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities() (+28 more)

### Community 36 - "Palette"
Cohesion: 0.03
Nodes (84): SidebarRows, .sidebarRows, Focus, oracle, search, session, side, transcript (+76 more)

### Community 37 - "schedule-launcher.test.ts"
Cohesion: 0.03
Nodes (69): TerminalFormContinuation, TerminalPermissionReplyState, ComputerManagerEvents, directories, disk, Seen, PersistedCursor, NotificationCursor (+61 more)

### Community 38 - "ChatMessage"
Cohesion: 0.05
Nodes (74): TranscriptBuilder, StoredSession, ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, ChatMessage, TranscriptWindow (+66 more)

### Community 39 - "notification-center.integration.test.ts"
Cohesion: 0.04
Nodes (51): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+43 more)

### Community 40 - "ScheduleRun"
Cohesion: 0.07
Nodes (28): provenance(), SessionScheduleLauncher, session(), NoopScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS (+20 more)

### Community 41 - "ReadingDocument"
Cohesion: 0.04
Nodes (68): AttributedString, Self, Block, Heading, Kind, addition, context, deletion (+60 more)

### Community 42 - "Composer"
Cohesion: 0.03
Nodes (66): Target, Composer, .action, .active, .body, .delegate, .enabled, .field (+58 more)

### Community 43 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (38): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+30 more)

### Community 44 - "pwa.ts"
Cohesion: 0.05
Nodes (79): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deleteKnowledgeRoot(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey() (+71 more)

### Community 45 - "ManagerMessage"
Cohesion: 0.04
Nodes (33): FakeManager, FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance, Window, ProactiveManager, FakeAgent, confirmationSchema (+25 more)

### Community 46 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (23): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+15 more)

### Community 47 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (41): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, fail(), FakeSession, reply(), start(), apps (+33 more)

### Community 48 - "Equatable"
Cohesion: 0.05
Nodes (62): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+54 more)

### Community 49 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (35): fixture(), startCopilot(), awaitingRelaunch(), backgroundShellsAllow(), captureForReplacement(), capturePane(), captureTerminal(), copilotCommand() (+27 more)

### Community 50 - "VoiceCapture"
Cohesion: 0.05
Nodes (29): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+21 more)

### Community 51 - "active-sessions.ts"
Cohesion: 0.05
Nodes (59): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+51 more)

### Community 52 - "TerminalSessionController"
Cohesion: 0.05
Nodes (14): hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isUncertainDelivery(), persistedFormAnswer(), terminalRefusedText(), markGeneratedPrompt(), isNativeTerminalApproval() (+6 more)

### Community 53 - "KnowledgeStore"
Cohesion: 0.04
Nodes (45): ServerRole, SessionMetadataLookup, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions (+37 more)

### Community 54 - "manager-tools.ts"
Cohesion: 0.05
Nodes (45): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+37 more)

### Community 55 - "CopilotSessionLike"
Cohesion: 0.03
Nodes (55): CopilotSessionLike, directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services (+47 more)

### Community 56 - "manager-agent.ts"
Cohesion: 0.05
Nodes (58): DreamerProgressEntry, DreamerProgressView, automaticPayload(), isPending(), isQueued(), ManagerAgentOptions, messagePriority(), Rung (+50 more)

### Community 57 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 58 - "ManagerStore"
Cohesion: 0.06
Nodes (27): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+19 more)

### Community 59 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (74): addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue(), boundedText() (+66 more)

### Community 60 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (42): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+34 more)

### Community 61 - "Identifiable"
Cohesion: 0.04
Nodes (60): .remaining, DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key (+52 more)

### Community 62 - "PanelLayout"
Cohesion: 0.05
Nodes (55): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+47 more)

### Community 63 - "transcription-engine-config.ts"
Cohesion: 0.05
Nodes (63): ENVIRONMENT, Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata() (+55 more)

### Community 64 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (64): appendLines(), cacheKey(), contiguousLogStart(), copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes, foregroundLifecycleTypes (+56 more)

### Community 65 - "ReadingBlocks"
Cohesion: 0.05
Nodes (57): ReadingPatch, Anchor, NSPoint, WindowProbe, ActivityDisclosure, ActivityFold, .body, ActivityRow (+49 more)

### Community 66 - "SpeechModelId"
Cohesion: 0.06
Nodes (39): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+31 more)

### Community 67 - "OracleDreamer.tsx"
Cohesion: 0.06
Nodes (57): HUB_ERROR_RESPONSE_HEADER, hubSnapshotRequest(), probeHubConnection(), reconcileUnseenPairingReply(), unanswered(), causeFromError(), causeFromGatewayStatus(), causeFromNoAnswer() (+49 more)

### Community 68 - "transcription-models.ts"
Cohesion: 0.04
Nodes (61): DictationCapabilities, BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema (+53 more)

### Community 69 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (63): exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens, deliveryFixture() (+55 more)

### Community 70 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (25): InstantChild, main(), abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetUnavailableError (+17 more)

### Community 71 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (40): holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), terminalFormSteps() (+32 more)

### Community 72 - "oracle-voice-routes.ts"
Cohesion: 0.05
Nodes (58): apps, directories, sendNodeVoiceOutput(), limits(), outputBytes(), playbackSequence(), ActiveConversation, availableCapabilities() (+50 more)

### Community 73 - "oracle-voice.ts"
Cohesion: 0.07
Nodes (46): VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient (+38 more)

### Community 74 - "Composer.tsx"
Cohesion: 0.06
Nodes (42): families, modelFamily, shortModelName(), repositoryModels, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason() (+34 more)

### Community 75 - "Transcript"
Cohesion: 0.04
Nodes (60): ChatNotice, .body, ChatStatusView, .body, .context, .p, .state, .tasks (+52 more)

### Community 76 - "ManagerAgent"
Cohesion: 0.08
Nodes (14): checkContent(), delay(), discover(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), TurnError (+6 more)

### Community 77 - "manager-agent.test.ts"
Cohesion: 0.05
Nodes (37): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+29 more)

### Community 78 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (55): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions (+47 more)

### Community 79 - "workspace-browser.ts"
Cohesion: 0.07
Nodes (54): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+46 more)

### Community 80 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (46): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+38 more)

### Community 81 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (41): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+33 more)

### Community 82 - "PromptCards.tsx"
Cohesion: 0.05
Nodes (55): UserInputField, CopyTextButton(), copy(), copyText(), copyWithSelection(), externalLinkProps(), MarkdownLink(), markdownLinks (+47 more)

### Community 83 - "SchedulerStore"
Cohesion: 0.09
Nodes (13): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest() (+5 more)

### Community 84 - "tmux-socket-routing.test.ts"
Cohesion: 0.06
Nodes (45): listSocketPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), Fixture, sandboxMenu, terminalApprovalFixtures, terminalApprovalPane() (+37 more)

### Community 85 - "LocalDocument"
Cohesion: 0.05
Nodes (43): LocalDocument, html, mermaid, Bool, Page, WKWebView, .body, EnvironmentValues (+35 more)

### Community 86 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 87 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (42): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+34 more)

### Community 88 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 89 - "VoiceDraft"
Cohesion: 0.08
Nodes (37): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+29 more)

### Community 90 - "ASRAsset"
Cohesion: 0.07
Nodes (37): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+29 more)

### Community 91 - "DialogFrame.tsx"
Cohesion: 0.06
Nodes (43): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims() (+35 more)

### Community 92 - "notification-classifier.ts"
Cohesion: 0.08
Nodes (38): computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed(), classifyHostNotification() (+30 more)

### Community 93 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 94 - "ManagerAssistant.tsx"
Cohesion: 0.06
Nodes (48): editQueuedManagerMessage(), resetManager(), sendManagerMessage(), useDictationKeyboard(), LiveDictationStatus, phoneEnterCreatesNewline(), ActivityRow, applyEvent() (+40 more)

### Community 95 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 96 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (26): desktop, devices, long, open(), phone, veryLong, open(), openRailOrder() (+18 more)

### Community 97 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (30): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+22 more)

### Community 98 - "cli-canary.ts"
Cohesion: 0.07
Nodes (30): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+22 more)

### Community 99 - "BrowserLogin"
Cohesion: 0.07
Nodes (30): LoginPreview, .provider, .guide, AccessBrowser, .waiting, async, Bool, CheckedContinuation (+22 more)

### Community 100 - "server/skill-settings.ts"
Cohesion: 0.08
Nodes (33): frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token, readBounded(), revision() (+25 more)

### Community 101 - "workspace-fixtures.ts"
Cohesion: 0.07
Nodes (32): oracleHostStatusFixture(), BACKGROUND_SESSION_ID, CONTEXT_EXAMPLE, documents, FIXTURE_NOW, fixtureActivityRunConversation(), fixtureActivityRunDetails, fixtureArguments() (+24 more)

### Community 102 - ".handleSessionEvent"
Cohesion: 0.08
Nodes (41): complete(), event(), sessionWithLog(), start(), activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration() (+33 more)

### Community 103 - "V2Controls.swift"
Cohesion: 0.06
Nodes (33): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, AppearanceScope, Content (+25 more)

### Community 104 - "DreamerService"
Cohesion: 0.13
Nodes (7): digest(), DreamerService, DreamerUnavailableError, uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot, OracleTaskAttempt

### Community 105 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 106 - "session-store.ts"
Cohesion: 0.07
Nodes (36): cloneSessionWindow(), emptyRetirements, isSameInterruption(), logInterruption(), logRecordedInterruptions(), PendingChange, QueueView, RecoveryResend (+28 more)

### Community 107 - "request"
Cohesion: 0.10
Nodes (37): scheduleProposalSummary(), validateRecurrence(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), getProviderRuntimeOptions(), listDirectories(), request(), AddKnowledgeRootDialog() (+29 more)

### Community 108 - "TranscriptSelection"
Cohesion: 0.09
Nodes (19): Any, FocusState, MainActor, Never, NSMenu, Task, Void, TranscriptClipboard (+11 more)

### Community 109 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 110 - "live-dictation-benchmark.ts"
Cohesion: 0.08
Nodes (29): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+21 more)

### Community 111 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 112 - "live-dictation-session.ts"
Cohesion: 0.10
Nodes (14): DecodedTokens, joinWords(), fixture, TimedWord, wordsFromTokens(), AudioChunk, DEFAULT_LIVE_DICTATION_OPTIONS, DictationLimitError (+6 more)

### Community 113 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 115 - "dreamer-service.ts"
Cohesion: 0.08
Nodes (28): DreamerMemoryMetadata, DreamerMemoryMetadataRecord, DreamerPlanDraft, DreamerPlannerInput, DreamerProgressLimits, boundedText(), DreamerPlannerExecutionInput, DreamerServiceOptions (+20 more)

### Community 116 - "FakeVoiceEngine"
Cohesion: 0.08
Nodes (16): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+8 more)

### Community 117 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 118 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 119 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (29): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+21 more)

### Community 120 - "terminalInputReady"
Cohesion: 0.08
Nodes (37): deliveredTextDigest(), composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued() (+29 more)

### Community 121 - "client.test.ts"
Cohesion: 0.07
Nodes (11): HUB_SIGN_IN_EXPIRED_MESSAGE, OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness() (+3 more)

### Community 122 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 123 - "Attachment"
Cohesion: 0.09
Nodes (25): Attachment, Multipart, OracleFile, Bool, Int, Key, Self, URL (+17 more)

### Community 124 - "TunnelProvider"
Cohesion: 0.08
Nodes (25): TunnelProvider, entra, github, .name, DevicePrompt, Bool, URL, Void (+17 more)

### Community 125 - "V2ButtonStyle"
Cohesion: 0.08
Nodes (29): Preferences, .body, .detail, .hasHub, .hubOwner, .missingRoster, .p, .results (+21 more)

### Community 126 - "settings-profile-store.ts"
Cohesion: 0.10
Nodes (25): initializeAudioOwners(), LegacyAudioOwners, profile(), directories, fakeManager(), hub(), local, profileStore() (+17 more)

### Community 127 - "dictation-routes.test.ts"
Cohesion: 0.07
Nodes (22): apps, BlockingStartEngine, connect(), FakeEngine, Inbox, open(), other, outdatedNode() (+14 more)

### Community 128 - "V2Accent"
Cohesion: 0.07
Nodes (32): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+24 more)

### Community 129 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 130 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 131 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+20 more)

### Community 132 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 133 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (34): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+26 more)

### Community 134 - "manager-proactive-coordinator.ts"
Cohesion: 0.12
Nodes (12): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle, directories (+4 more)

### Community 135 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 136 - "dictation-routes.ts"
Cohesion: 0.14
Nodes (17): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+9 more)

### Community 137 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (30): parseTerminalUpdateNotice(), reportOnce(), reportUnrecognisedComposer(), reportUnrecognisedComposerParts(), reportUnrecognisedFooter(), terminalFormCommitKeys(), bracketedTabPane, clearFixture() (+22 more)

### Community 138 - "LoginIssue"
Cohesion: 0.08
Nodes (30): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+22 more)

### Community 139 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (30): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+22 more)

### Community 140 - "BackgroundTasksDialog.tsx"
Cohesion: 0.11
Nodes (29): askToStopBackgroundTask(), BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter (+21 more)

### Community 141 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (24): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, prefetchCandidates() (+16 more)

### Community 142 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 143 - "oracle-voice-routes.test.ts"
Cohesion: 0.07
Nodes (17): ActiveBackendSession, exactArrayBuffer(), rawDataBuffer(), receiveNodeVoiceMessage(), OracleVoiceManager, ObservedLocalVoiceBackend, openApps, openSockets (+9 more)

### Community 144 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 145 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (30): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+22 more)

### Community 146 - "manager-proactive-inbox.ts"
Cohesion: 0.09
Nodes (33): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+25 more)

### Community 147 - "VoiceSessionError"
Cohesion: 0.19
Nodes (4): asSessionError(), disconnectCause(), EngineVoiceBackendSession, VoiceSessionError

### Community 148 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeBasePathFor(), loadKnowledgeChain(), loadKnowledgeFolder() (+23 more)

### Community 149 - "OraclePose"
Cohesion: 0.08
Nodes (27): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+19 more)

### Community 150 - "OfflinePreview"
Cohesion: 0.07
Nodes (26): .pages, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+18 more)

### Community 151 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 152 - "ManagerAssistant.test.tsx"
Cohesion: 0.06
Nodes (18): cancelManager(), removeQueuedManagerMessage(), resolveManagerConfirmation(), retryManagerMessage(), sessionLinkTarget(), OracleControl, conversationCapability, empty (+10 more)

### Community 153 - "KnowledgeBrowserTree"
Cohesion: 0.09
Nodes (21): Directory.Item, .directory, KnowledgeBranch, KnowledgeTreeRow, .id, Bool, Int, Self (+13 more)

### Community 154 - "ComposerTransfer"
Cohesion: 0.14
Nodes (23): AttachmentButton, .body, .oracle, BinaryPreview, .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing (+15 more)

### Community 155 - "live-dictation-host.ts"
Cohesion: 0.15
Nodes (13): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+5 more)

### Community 156 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 157 - "TranscriptExcerpt"
Cohesion: 0.20
Nodes (15): KnowledgeRoot, exact(), Frozen, .fields, Point, Bool, Int, TranscriptExcerpt (+7 more)

### Community 158 - "TranscriptRowSource"
Cohesion: 0.12
Nodes (19): Details, NSRange, Set, TranscriptCall, member, primary, summary, .text (+11 more)

### Community 159 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 160 - "node:fs/promises"
Cohesion: 0.07
Nodes (16): directories, actions, clippedPane(), closedPane, commitKeys, committed, openPane(), Phase (+8 more)

### Community 161 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (18): FakeVoiceEngineCall, apps, config, configFixture(), connect(), createManager(), Inbox, issueTicket() (+10 more)

### Community 162 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 163 - "TranscriptTextView"
Cohesion: 0.16
Nodes (12): Bool, Int, NSEvent, NSPoint, NSRange, NSScrollView, URL, TranscriptTextView (+4 more)

### Community 164 - "live-dictation-host.test.ts"
Cohesion: 0.11
Nodes (13): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), LiveDictationEngineState, LiveDictationHost, FakeEngine, host() (+5 more)

### Community 165 - "speech-model-manager.test.ts"
Cohesion: 0.11
Nodes (12): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, SpeechWorker, SwitchableSpeechWorker, dataDirectory(), decodeWith() (+4 more)

### Community 166 - "session-categories.ts"
Cohesion: 0.15
Nodes (26): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+18 more)

### Community 167 - "SettingsProfileClient"
Cohesion: 0.16
Nodes (7): sameSettingValue(), SettingsProfileSnapshot, errorText(), isRefusal(), samePending(), SettingsProfileClient, SettingsProfileTransport

### Community 168 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 169 - "SessionSheet"
Cohesion: 0.10
Nodes (26): Request, SessionSheet, .action, .body, .queue, .toolContent, .unavailable, SessionTools (+18 more)

### Community 170 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+19 more)

### Community 171 - "src/settings-profile.ts"
Cohesion: 0.10
Nodes (24): isSettingsRevision(), SETTINGS_MAX_COMPUTERS, SettingsChange, SettingsProfileKey, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance (+16 more)

### Community 172 - "controls.tsx"
Cohesion: 0.14
Nodes (26): validateSessionDirectory(), shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding(), bindingLabel(), capturableCode(), capturableCodes (+18 more)

### Community 173 - "ManagedAccess"
Cohesion: 0.17
Nodes (14): Grant, ManagedAccess, ManagedAuthorization, Registration, Server, Bool, Error, HTTPURLResponse (+6 more)

### Community 174 - "HubError"
Cohesion: 0.07
Nodes (28): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+20 more)

### Community 175 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 176 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 177 - "dictation.ts"
Cohesion: 0.14
Nodes (23): speak(), PINNED_DICTATION_TICKETS_PATH, boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_MAX_CLIENT_MESSAGE_BYTES, DICTATION_MAX_TEXT_BYTES (+15 more)

### Community 178 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (25): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+17 more)

### Community 179 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 180 - "RuntimeDialog.tsx"
Cohesion: 0.13
Nodes (24): appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), configureRuntime(), getRuntimeOptions(), isRuntimeReasoningEffort(), baseSettings(), ChangePlan (+16 more)

### Community 181 - "live-dictation-client.test.ts"
Cohesion: 0.09
Nodes (8): PcmCapture, ClientDeps, DictationSocket, fetchDictationCapabilities(), FakeCapture, FakeSocket, json(), setup()

### Community 182 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 183 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord(), ManagerStructuredMemoryFormattedContext (+15 more)

### Community 184 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 185 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 186 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (18): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+10 more)

### Community 187 - "phone-login.ts"
Cohesion: 0.09
Nodes (21): automaticTurns(), event(), suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories (+13 more)

### Community 188 - "HostTelemetrySampler"
Cohesion: 0.12
Nodes (11): hubOptions(), prefixes, session, trusted, untrusted, HostTelemetrySampler, makeSampler(), samplers (+3 more)

### Community 189 - "parsers.ts"
Cohesion: 0.16
Nodes (20): counter(), counterDelta(), CpuCounters, cpuUtilization(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+12 more)

### Community 190 - "host-telemetry.ts"
Cohesion: 0.11
Nodes (20): aggregate, DiskSpaceSchema, HOST_TELEMETRY_INVALID_CLOSE_CODE, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema, HostMetrics (+12 more)

### Community 191 - "manager-tools.test.ts"
Cohesion: 0.10
Nodes (20): claudeModels, computers, copilotModels, interfere(), createSchema, deleteSchema, keys(), listedInSessionOrder() (+12 more)

### Community 192 - ".applyProfile"
Cohesion: 0.16
Nodes (12): Additional, Error, .editor, Profile, .connectionName, .connectionTitle, ProfileForm, ProfileSettings (+4 more)

### Community 193 - "Graphite"
Cohesion: 0.09
Nodes (24): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+16 more)

### Community 194 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 195 - "sampler.ts"
Cohesion: 0.13
Nodes (21): detectWsl(), parseDataMount(), createLinuxHostTelemetryReader(), errorCode(), HostTelemetryProcFile, hostTelemetryProcFiles, HostTelemetryReader, HostTelemetryReaderOptions (+13 more)

### Community 196 - "ManagerAttachment"
Cohesion: 0.17
Nodes (14): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+6 more)

### Community 197 - "use-session-categories.ts"
Cohesion: 0.14
Nodes (22): CategoryState, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange() (+14 more)

### Community 198 - "session-reply-durability.test.ts"
Cohesion: 0.12
Nodes (18): AdmittedSend, assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), clearedAnswerFixture(), copilotFixture(), copilotRunFixture() (+10 more)

### Community 199 - "voice-recorder.ts"
Cohesion: 0.13
Nodes (15): DICTATION_OWNER_CHANGED_MESSAGE, getTranscriptionOwner(), transcribeAudio(), ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), createListeningLevelSource(), createPcmLevelMeter() (+7 more)

### Community 200 - "use-markdown-document.ts"
Cohesion: 0.16
Nodes (19): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+11 more)

### Community 201 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 202 - "HubSignal"
Cohesion: 0.11
Nodes (19): EventFeed, EventHeader, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster (+11 more)

### Community 203 - "PhoneComposer"
Cohesion: 0.11
Nodes (16): ComposerInput, DraftEditor, PhoneComposer, .hint, .oracle, .queue, .unsupported, Bool (+8 more)

### Community 204 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 205 - "SessionCategoryStore"
Cohesion: 0.22
Nodes (7): enableSchedulerTools(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 206 - "renderer.ts"
Cohesion: 0.14
Nodes (13): render, scope, DocumentRenderEvent, documentRenderEvents(), sameNode(), createWorkerRenderer(), defaultDocumentRenderer(), RendererWorker (+5 more)

### Community 207 - "HostMonitorView.test.tsx"
Cohesion: 0.16
Nodes (19): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+11 more)

### Community 208 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 209 - "response-compression.test.ts"
Cohesion: 0.13
Nodes (19): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+11 more)

### Community 210 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (12): claude(), clearFixture(), copilot(), disk, drained, event(), fixture(), fixtures (+4 more)

### Community 211 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 212 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 213 - "capture-workbench-review.ts"
Cohesion: 0.11
Nodes (15): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, fixtureSessions (+7 more)

### Community 215 - "ManagerStructuredMemoryStore"
Cohesion: 0.26
Nodes (5): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 216 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 217 - "OracleConversation"
Cohesion: 0.13
Nodes (13): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, MacReplySpeaker, .body (+5 more)

### Community 218 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 219 - "FileView"
Cohesion: 0.15
Nodes (17): Entry, file, folder, FileView, .body, .canAdd, .canToggle, .body (+9 more)

### Community 220 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 221 - ".discoverSessions"
Cohesion: 0.12
Nodes (3): normalizedTitle(), removeCopilotSessionFiles(), TerminalDiscoveryError

### Community 222 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 223 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 224 - "live-dictation-session.test.ts"
Cohesion: 0.15
Nodes (12): LiveDecodeOptions, LiveDecoder, LiveDictationUpdate, contextDecoder(), decoded(), DecoderCall, feeder(), Reply (+4 more)

### Community 225 - "phone-login-issuer.ts"
Cohesion: 0.12
Nodes (19): accessRechecks, AccessSteps, account, approving(), cliProfile, commandOptions(), connectFor(), denyOnly (+11 more)

### Community 226 - "loadPhoneLoginIssuer"
Cohesion: 0.28
Nodes (20): categoryOf(), checkAccess(), checkCli(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), live() (+12 more)

### Community 227 - "SessionKnowledgeStore"
Cohesion: 0.23
Nodes (3): bindingKey(), nextBindingRevision(), SessionKnowledgeStore

### Community 228 - "SessionKnowledgeBinding"
Cohesion: 0.17
Nodes (14): SessionKnowledgeEvents, SessionKnowledgeBinding, getSessionKnowledgeRoot(), requestSessionKnowledgeRoot(), SessionKnowledgeRequestError, updateSessionKnowledgeRoot(), binding, bindingKey() (+6 more)

### Community 229 - "use-oracle-attachments.ts"
Cohesion: 0.20
Nodes (18): fileUploadBody(), removeManagerFile(), uploadManagerFile(), uploadSessionFile(), devTunnelsUploadError(), attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments() (+10 more)

### Community 230 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 231 - "NSObject"
Cohesion: 0.13
Nodes (15): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Listener, LoginService, PromptLoopback (+7 more)

### Community 232 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 233 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 234 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 235 - "session-clear-transcript.test.ts"
Cohesion: 0.13
Nodes (6): SessionAdmissions, disk, fixtures, gate(), holdTurnWrite(), releases

### Community 236 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 237 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 238 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 239 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 240 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 241 - "oracle-status.test.ts"
Cohesion: 0.18
Nodes (15): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+7 more)

### Community 242 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 243 - "LiveDictationClient"
Cohesion: 0.28
Nodes (5): cancelled(), errorMessage(), FALLBACK_CODES, LiveDictationClient, LiveDictationStartError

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

### Community 248 - "session-knowledge-store.test.ts"
Cohesion: 0.14
Nodes (8): SessionKnowledgeConflictError, SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 249 - "Avatar.tsx"
Cohesion: 0.13
Nodes (14): OracleButton(), Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+6 more)

### Community 250 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 251 - "LocalSpeechReply"
Cohesion: 0.18
Nodes (12): LocalSpeechReply, Target, OracleVoiceControls, .conversation, .reply, .oracle, OracleControls, .body (+4 more)

### Community 252 - "transcriptSelectionChecks"
Cohesion: 0.21
Nodes (13): CGRect, TranscriptAutoscroll, TranscriptBlockID, base(), key(), live(), messages(), same() (+5 more)

### Community 253 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 254 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 255 - "session-latency-benchmark.ts"
Cohesion: 0.24
Nodes (16): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+8 more)

### Community 256 - "connection-record.ts"
Cohesion: 0.20
Nodes (11): dropSchema, registerConnectionDropRoute(), apps, route(), CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause (+3 more)

### Community 257 - "normalizeKnowledgeRelativePath"
Cohesion: 0.24
Nodes (14): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), pathRecordSchema, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath() (+6 more)

### Community 258 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 259 - "session-reorder.pw.ts"
Cohesion: 0.14
Nodes (8): center(), desktop, dropOnto(), longListState(), open(), phone, Point, studioLane()

### Community 260 - "session-unread.pw.ts"
Cohesion: 0.14
Nodes (8): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks

### Community 261 - "registerSessionKnowledgeRoutes"
Cohesion: 0.26
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 262 - "transcription-service.test.ts"
Cohesion: 0.17
Nodes (10): TRANSCRIPTION_TIMEOUT_MS, CommandRunner, MAX_AUDIO_DURATION_SECONDS, convertedWave(), decoded(), directories, fixture(), FixtureOptions (+2 more)

### Community 263 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 264 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 265 - "Visit"
Cohesion: 0.13
Nodes (13): SessionValue, id, path, title, SessionValueActions, .body, Session, Target (+5 more)

### Community 266 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 267 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 268 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 269 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 270 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 271 - "use-oracle-settings.ts"
Cohesion: 0.24
Nodes (12): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+4 more)

### Community 272 - "pipeline.ts"
Cohesion: 0.21
Nodes (14): partlyHeldRenderer(), documentParts(), documentUrlTransform(), drawSteps(), growable, htmlBlocks, isDiagram(), processor (+6 more)

### Community 273 - "use-markdown-document.test.tsx"
Cohesion: 0.15
Nodes (7): drawnInParts(), RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, components, Reader(), show()

### Community 274 - "pending-echo.ts"
Cohesion: 0.24
Nodes (11): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap() (+3 more)

### Community 275 - "AppDelegate"
Cohesion: 0.19
Nodes (4): AppDelegate, NSMenu, NSApplication, NSApplicationDelegate

### Community 276 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 277 - "check-workspace-review-regressions.ts"
Cohesion: 0.15
Nodes (11): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+3 more)

### Community 278 - "BrowserTestSessionService"
Cohesion: 0.15
Nodes (4): BrowserTestSessionService, root, serve(), work

### Community 279 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 281 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 282 - "manager-automatic.ts"
Cohesion: 0.22
Nodes (11): formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished, AutomaticTurn (+3 more)

### Community 283 - "ComputersDialog.tsx"
Cohesion: 0.24
Nodes (11): addComputer(), reconnectComputer(), removeComputer(), replaceComputer(), ComputersBody(), reconnect(), remove(), submit() (+3 more)

### Community 284 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 286 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 287 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 288 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 289 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 290 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 291 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 292 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxObservation, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 293 - ".initialize"
Cohesion: 0.24
Nodes (4): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 294 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 295 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 296 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 298 - "ManagerStructuredMemoryRuntime"
Cohesion: 0.24
Nodes (4): capturePrompt(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, ManagerStructuredMemoryStatus

### Community 299 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 301 - "pipeline.test.tsx"
Cohesion: 0.24
Nodes (8): documentOpening(), components, drawn(), drawnPage(), fixtures, html(), today(), rehypeDocumentHeadings()

### Community 302 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 303 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 304 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 305 - "static-files.ts"
Cohesion: 0.27
Nodes (6): RFC-9110, AcceptedEncodings, FILE_HEADERS, isApiPath(), isAppleTouchIconProbe(), registerStaticFiles()

### Community 306 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 307 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 308 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 310 - "ChatStatusline"
Cohesion: 0.25
Nodes (7): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled

### Community 311 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 312 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 313 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 314 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 315 - "session-store-durability.test.ts"
Cohesion: 0.31
Nodes (7): disk, fixture(), fixtures, prompt(), ready(), releases, session()

### Community 316 - "terminal-approval-events.ts"
Cohesion: 0.33
Nodes (8): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning()

### Community 317 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 318 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 319 - "settings-profile.test.ts"
Cohesion: 0.25
Nodes (4): resolveAppearance(), settingsProfileCacheKey, cached(), MemoryStorage

### Community 320 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 321 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 322 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 323 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 324 - "HostSnapshot"
Cohesion: 0.36
Nodes (3): emit(), HostSnapshot, HostTelemetryEndReason

### Community 325 - "recovery-context.ts"
Cohesion: 0.39
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 326 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 327 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 328 - "TranscriptFragment"
Cohesion: 0.38
Nodes (4): EnvironmentValues, .transcriptFragment, Self, TranscriptFragment

### Community 330 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 331 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 333 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 335 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 339 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.47
Nodes (3): benchmarkState(), now(), openFixture()

### Community 341 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 342 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 343 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 344 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 350 - "message"
Cohesion: 0.67
Nodes (3): message(), sendLikeTheApp(), pasteWarnings()

## Knowledge Gaps
- **2542 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2537 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4458 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **40 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `VoiceDraft`, `HubSettings`, `String`, `KnowledgeBrowser`, `Origin`, `Hub`, `Equatable`, `HubSchedule`, `View`, `OracleConversation`, `Identifiable`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `JobActions` connect `View` to `Workspace`, `String`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `Workspace`, `String`, `HubSettings`, `KnowledgeBrowser`, `Origin`, `HubSignal`, `ManagedAccess`, `HubSchedule`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2542 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.019843924191750278 - nodes in this community are weakly interconnected._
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
