# Agentic Remote - Graphify code map

Snapshot: `bce40e4a91fba403c0ab8347d98a9baed586a8ba661e0d3c4a7891329e54cfa0`

Source checkout: `0bc8060c475730b8ecae74a87f8de1b0c8ab5dba`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1038 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1038 files · ~1,718,907 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15743 nodes · 45506 edges · 364 communities (304 shown, 42 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3379 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- AppWorkspace
- String
- Workspace
- Sendable
- AgentService
- api.ts
- App.tsx
- Desk
- SessionDetail
- Hub
- ManagerAssistant.tsx
- ManagedSession
- SessionNavigation.tsx
- HubSchedule
- oracle-voice-session.ts
- contracts.ts
- transcription-model-routes.test.ts
- OracleVoiceCoordinator
- ClaudeAgentService
- ComputerSummary
- SpeechModelId
- terminal-session.ts
- schedules.ts
- react
- hub-routes.ts
- push-notification-service.ts
- AgenticKit
- Preferences
- .takeInTranscript
- oracle-voice-child.ts
- manager-structured-memory.ts
- NewSessionDialog.tsx
- PanelLayout
- workspace-fixtures.ts
- manager-store.ts
- manager-tools.ts
- BackgroundTaskSnapshot
- notification-classifier.ts
- manager-agent.ts
- app.ts
- client.ts
- Origin
- pwa.ts
- CopilotClientLike
- AdminComputer
- claude-agent-service.ts
- RemoteNodeClient
- PhonePairing
- agent-service.ts
- manager-agent.test.ts
- dictation.ts
- oracle-voice-soak.ts
- TmuxTerminalSessionController
- active-sessions.ts
- agentic-remote-promotion-monitor
- shared/settings-profile.ts
- PhoneModel
- .sendInternal
- oracle-voice-benchmark.ts
- dreamer-store.ts
- transcription-models.ts
- live-dictation-session.ts
- workspace-browser.ts
- dictation-routes.test.ts
- oracle-voice-worker.ts
- ScheduleRun
- VoiceCapture
- oracle-voice.ts
- oracle-voice-security.test.ts
- tmux-test-helpers.ts
- ManagerAgent
- ManagerStore
- .replyUserInputInternal
- oracle-task-store.ts
- oracle-voice-integration.test.ts
- ui-locks.pw.ts
- CopilotSessionLike
- TerminalSessionController
- Attachment
- agentic-remote
- ManagerMessage
- ParakeetWorker
- session-store.ts
- ProviderSessionService
- TunnelProvider
- tmux-socket-routing.test.ts
- parakeet-child.ts
- manager-structured-memory-validation.ts
- VoiceDraft
- SchedulerStore
- ASRAsset
- Data
- live-dictation-client.ts
- sections.tsx
- PhoneRoot
- use-live-dictation.ts
- background-task-adapter.ts
- PhoneUITests
- sampler.ts
- src/settings-profile.ts
- live-dictation-benchmark.ts
- oracle-voice-routes.ts
- WebWorkspace
- DreamerService
- session-categories.ts
- SentHistoryView
- agentic-remote-gate
- terminal-startup-queue.test.ts
- HeldDetail
- server/skill-settings.ts
- dreamer-progress.ts
- OracleDreamer.tsx
- BrowserLogin
- terminal-form-deadline.test.ts
- bundle
- LocalDocument
- FakeSessionService
- dreamer-service.ts
- NotificationCenterService
- shell.ts
- VoicePlayback
- ComposerActions.tsx
- dependencies
- FakeVoiceController
- agent-service.test.ts
- HubError
- KnowledgeStore
- dictation/capture.ts
- client.test.ts
- devDependencies
- recovery-resend-durability.test.ts
- host-telemetry.ts
- manager-proactive-coordinator.ts
- DeviceSpeech
- LoginIssue
- agentic-remote-promotion-setup
- dreamer-planner.ts
- lib.rs
- OfflinePreview
- response-compression.test.ts
- session-prefetch.ts
- config.rs
- manager-proactive-inbox.ts
- VoiceSessionError
- Composer
- ReaderWindow
- ManagerSdkClient
- cli-canary.ts
- use-markdown-document.test.tsx
- ManagedAccess
- FixtureAudio
- PhoneSystemBrowser
- oracle-voice-segments.ts
- SessionOrderStore
- AdminResourceOwner
- Profile
- FileView
- Input
- session-reorder.pw.ts
- ScheduleWorktreeService
- SessionKnowledgeStore
- send-matrix.integration.test.ts
- session-knowledge-store.ts
- OracleConversation
- capture-workspace.ts
- startup-phases.test.ts
- use-markdown-document.ts
- session-patch-browser.ts
- session-resource-clear.test.ts
- activity-runs.ts
- ASRInventory
- ASRDecoder
- service.ts
- session-transcript.ts
- scripts
- pipeline.ts
- .toolHost
- ManagerAttachment
- knowledge-tree.ts
- OraclePose
- Graphite
- .forkManagedSerialized
- full-gate.test.ts
- ActivityDetails.tsx
- compilerOptions
- SessionCategoryStore
- vite.config.ts
- user-input-form.ts
- Decision
- LocalDocumentPanel
- capture-workbench-review.ts
- .isRetiredSession
- transport.test.ts
- ManagerProactiveInbox
- session-store-providers.test.ts
- ActivityRow.tsx
- HubSignal
- compilerOptions
- background-task-stop.test.ts
- session-category-store.test.ts
- LastOpenedSessionStore
- .observe
- ASRSpeech
- phone-login.ts
- compilerOptions
- scheduler.test.ts
- session-category-routes.ts
- OnlineRecognizer
- BackgroundTasksDialog.tsx
- PromptCards.tsx
- markdown-navigation.ts
- MessageTime.tsx
- compilerOptions
- ComposerEditor
- LocalDocumentRenderer
- Tool
- TableGrid
- sign-in-expired.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- normalizeKnowledgeRelativePath
- ReaderWorkspace
- LocalDocumentRenderer
- .webView
- scripts
- dreamer-schedule.ts
- oracle-status.test.ts
- HostMonitorView.test.tsx
- phone-login-issuer.ts
- promotion-monitor.test.ts
- sent-message.ts
- BoundedQueue
- live-dictation.pw.ts
- session-knowledge-routes.ts
- .webView
- oracle-dock.pw.ts
- alerts.test.ts
- HostTelemetrySampler
- session-resource-routes.test.ts
- closed-sessions.ts
- BackgroundTasksDialog.test.tsx
- MessageEditor
- ASRSession
- fake-vad.ts
- package.json
- session-categories.pw.ts
- projection-test-helpers.ts
- ChatMessage
- session-knowledge-routes.test.ts
- registerSessionKnowledgeRoutes
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- theme-contrast.test.ts
- OracleAction
- QueueRecoverySheet
- Handler
- desktop.json
- phone-login.test.ts
- session-scope.test.ts
- KnowledgeTreeMove
- .oxlintrc.json
- settings-local.json
- manager-proactive-inbox.test.ts
- NoAudio
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- html-preview.ts
- OracleMode
- TabSpeech
- document-render.pw.ts
- SessionAdmissions
- session-knowledge-store.test.ts
- tmux-errors.test.ts
- ActivityRow.test.tsx
- ChatStatusline
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- ScheduleNotificationService
- LocalSource
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- session-category-store.ts
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- UserInputFieldControl
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- settings.ts
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- asr-bundle.sh
- ASRFault
- Phase
- PreviewDeadline
- promotion-setup.test.ts
- document-bundle.sh
- EnvironmentKey
- storedProvider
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
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `deliver()` --indirect_call--> `content()`  [INFERRED]
  server/agent-service-recovery.test.ts → e2e/session-patch-browser.ts
- `AcceptedSdkReply` --references--> `SessionDetail`  [EXTRACTED]
  server/agent-service.ts → shared/contracts.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (364 total, 42 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (251): Additional, Binding, dismiss, RuntimeChoice, Error, AppearanceChoiceStyle, AppearanceSettings, .body (+243 more)

### Community 1 - "AppWorkspace"
Cohesion: 0.02
Nodes (260): terminalSendOptions(), sessionCategoryOf(), sessionFileValidationError(), deleteSession(), saveSessionHidden(), saveSessionUnread(), AppWorkspace(), adoptConversationReplacement() (+252 more)

### Community 2 - "String"
Cohesion: 0.02
Nodes (172): CGImage, Int, String, DocumentRequest, Intent, back, open, refresh (+164 more)

### Community 3 - "Workspace"
Cohesion: 0.02
Nodes (137): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+129 more)

### Community 4 - "Sendable"
Cohesion: 0.02
Nodes (197): OracleFile, Settings, Bool, Entry, Group, .id, .source, Bool (+189 more)

### Community 5 - "AgentService"
Cohesion: 0.04
Nodes (11): agentMode(), AgentService, isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), TerminalActivationSupersededError, terminalAnswerRefused(), queueConflict(), QueuedSubmissionDeferredError (+3 more)

### Community 6 - "api.ts"
Cohesion: 0.02
Nodes (177): SettingsChange, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), submissionReceiptFromError(), activityArgumentFormats, activityDetailStatuses, activityKinds (+169 more)

### Community 7 - "App.tsx"
Cohesion: 0.02
Nodes (161): MessageRole, isManagerEvent(), TRANSCRIPT_WINDOW, SessionListing, ActivityRowStates, sidebarTouchStart(), attachmentId(), bindingMatches() (+153 more)

### Community 8 - "Desk"
Cohesion: 0.03
Nodes (98): Notification, .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided (+90 more)

### Community 9 - "SessionDetail"
Cohesion: 0.03
Nodes (63): fixture(), restart(), fixture(), connect(), createStore(), enqueue(), fixture(), recoveryFixture() (+55 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (105): Key, SpeechModelPin, Computers, Hub, .authenticatedTunnel, .fresh, .signedIn, HubCall (+97 more)

### Community 11 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (121): DICTATION_OWNER_CHANGED_MESSAGE, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished (+113 more)

### Community 12 - "ManagedSession"
Cohesion: 0.04
Nodes (25): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), ManagerEventSource, registerHubRoutes(), pairedComputer() (+17 more)

### Community 13 - "SessionNavigation.tsx"
Cohesion: 0.03
Nodes (114): handleDragEnd(), SessionStatusline(), KnowledgeRootSelector(), root, kind(), sessionListCollisions(), sessionListKeyboardCoordinates(), Args (+106 more)

### Community 14 - "HubSchedule"
Cohesion: 0.03
Nodes (97): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+89 more)

### Community 15 - "oracle-voice-session.ts"
Cohesion: 0.02
Nodes (78): ActiveBackendSession, installFakeBrowserVoice(), ScriptedUtterance, Window, clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine (+70 more)

### Community 16 - "contracts.ts"
Cohesion: 0.03
Nodes (93): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, TerminalFormContinuation, ClaudeAgentServiceEvents (+85 more)

### Community 17 - "transcription-model-routes.test.ts"
Cohesion: 0.03
Nodes (95): ENVIRONMENT, InstantChild, Check, checks(), exec, fixture(), fixtures, manifest (+87 more)

### Community 18 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (42): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+34 more)

### Community 19 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (15): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+7 more)

### Community 20 - "ComputerSummary"
Cohesion: 0.03
Nodes (82): initializeAudioOwners(), LegacyAudioOwners, collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf() (+74 more)

### Community 21 - "SpeechModelId"
Cohesion: 0.03
Nodes (67): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+59 more)

### Community 22 - "terminal-session.ts"
Cohesion: 0.03
Nodes (122): TerminalPlanDelivery, completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+114 more)

### Community 23 - "schedules.ts"
Cohesion: 0.03
Nodes (110): proposalInput, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, pairingMetadata, pairingPins, pairingSnapshot (+102 more)

### Community 24 - "react"
Cohesion: 0.04
Nodes (82): react, hub(), AppVersion, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag (+74 more)

### Community 25 - "hub-routes.ts"
Cohesion: 0.02
Nodes (108): outdatedNode(), keepEventSocketAlive(), pairedNode(), FileUploadError, registerFileUploadRoutes(), SessionParams, addComputerSchema, configureRuntimeSchema (+100 more)

### Community 26 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (63): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+55 more)

### Community 27 - "AgenticKit"
Cohesion: 0.04
Nodes (25): AgenticKit, AppKit, PhoneLogin, EnvironmentValues, .previewPaneVisible, Session, .phoneRuntime, AuthenticationServices (+17 more)

### Community 28 - "Preferences"
Cohesion: 0.03
Nodes (95): .line, HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort (+87 more)

### Community 29 - ".takeInTranscript"
Cohesion: 0.04
Nodes (70): activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind(), activityResult(), backgroundShellsEvidence() (+62 more)

### Community 30 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (51): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+43 more)

### Community 31 - "manager-structured-memory.ts"
Cohesion: 0.04
Nodes (70): capturePrompt(), benchmarkState(), now(), openFixture(), searchSamples(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, authorityRank (+62 more)

### Community 32 - "NewSessionDialog.tsx"
Cohesion: 0.04
Nodes (90): RuntimeModelOption, scheduleProposalSummary(), DEFAULT_SESSION_PROVIDER, activateSession(), configureRuntime(), createSession(), getProviderRuntimeOptions(), listDirectories() (+82 more)

### Community 33 - "PanelLayout"
Cohesion: 0.03
Nodes (85): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+77 more)

### Community 34 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (61): desktop, devices, long, open(), phone, veryLong, automaticTurns(), event() (+53 more)

### Community 35 - "manager-store.ts"
Cohesion: 0.03
Nodes (82): TerminalPermissionReplyState, applications, directories, releases, sockets, ComputerManagerEvents, JournalRecorderOptions, Seen (+74 more)

### Community 36 - "manager-tools.ts"
Cohesion: 0.04
Nodes (54): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+46 more)

### Community 37 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (52): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+44 more)

### Community 38 - "notification-classifier.ts"
Cohesion: 0.04
Nodes (75): center(), directories, directory(), hub(), now, runtimes, trusted, attentionClosed() (+67 more)

### Community 39 - "manager-agent.ts"
Cohesion: 0.04
Nodes (70): CreationRuntime, DreamerProgressEntry, DreamerProgressView, automaticPayload(), isPending(), isQueued(), ManagerAgentOptions, messagePriority() (+62 more)

### Community 40 - "app.ts"
Cohesion: 0.03
Nodes (63): RFC-9110, BrowserTestSessionService, root, serve(), work, runtime(), buildApp(), BuildAppOptions (+55 more)

### Community 41 - "client.ts"
Cohesion: 0.05
Nodes (34): ORACLE_VOICE_CONNECTION_TIMEOUT_MS, captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord(), isTicket() (+26 more)

### Community 42 - "Origin"
Cohesion: 0.05
Nodes (67): .browserOnly, Approval, Origin, PrivateLAN, Bool, Encoder, Key, URL (+59 more)

### Community 43 - "pwa.ts"
Cohesion: 0.05
Nodes (86): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+78 more)

### Community 44 - "CopilotClientLike"
Cohesion: 0.03
Nodes (71): complete(), event(), sessionWithLog(), start(), CopilotClientLike, directories, fakeClient(), FixtureEvent (+63 more)

### Community 45 - "AdminComputer"
Cohesion: 0.04
Nodes (66): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+58 more)

### Community 46 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (68): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+60 more)

### Community 47 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (24): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+16 more)

### Community 48 - "PhonePairing"
Cohesion: 0.04
Nodes (68): PhoneLoginKeys, .body, FollowLatest, .latest, Content, ScrollViewProxy, NewPhoneSession, .body (+60 more)

### Community 49 - "agent-service.ts"
Cohesion: 0.03
Nodes (80): AcceptedSdkReply, ActivePrompt, ActivityToolStart, ansiSequence, commandShortcut(), createContextEstimate(), createRuntimeTracker(), createStatusTracker() (+72 more)

### Community 50 - "manager-agent.test.ts"
Cohesion: 0.04
Nodes (39): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+31 more)

### Community 51 - "dictation.ts"
Cohesion: 0.06
Nodes (43): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+35 more)

### Community 52 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (37): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+29 more)

### Community 53 - "TmuxTerminalSessionController"
Cohesion: 0.04
Nodes (49): startAgentAfterClear(), operation, exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec (+41 more)

### Community 54 - "active-sessions.ts"
Cohesion: 0.05
Nodes (59): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+51 more)

### Community 55 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 56 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (56): WorkspaceFixtureState, profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+48 more)

### Community 57 - "PhoneModel"
Cohesion: 0.05
Nodes (46): PhoneLoginBrowser, AttentionTracker, Change, clearDrafts, connect, disconnect, forget, pick (+38 more)

### Community 58 - ".sendInternal"
Cohesion: 0.07
Nodes (69): sessionInUseQueueMessage(), terminalComposerUnreadable(), activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine() (+61 more)

### Community 59 - "oracle-voice-benchmark.ts"
Cohesion: 0.04
Nodes (62): benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+54 more)

### Community 60 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (42): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+34 more)

### Community 61 - "transcription-models.ts"
Cohesion: 0.04
Nodes (64): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+56 more)

### Community 62 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (29): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+21 more)

### Community 63 - "workspace-browser.ts"
Cohesion: 0.06
Nodes (54): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+46 more)

### Community 64 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (38): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+30 more)

### Community 65 - "oracle-voice-worker.ts"
Cohesion: 0.06
Nodes (32): benchmarkGroup(), VoiceEndUtterance, VoiceStartUtterance, VoiceSttEngine, VoiceTtsEngine, ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig() (+24 more)

### Community 66 - "ScheduleRun"
Cohesion: 0.10
Nodes (13): provenance(), SessionScheduleLauncher, session(), ScheduleLauncher, ScheduleLaunchRefusedError, SchedulerDispatcher, ScheduleReconciliation, ScheduleStopAcknowledgement (+5 more)

### Community 67 - "VoiceCapture"
Cohesion: 0.06
Nodes (24): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+16 more)

### Community 68 - "oracle-voice.ts"
Cohesion: 0.07
Nodes (46): VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient (+38 more)

### Community 69 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (33): FakeVoiceEngine, sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine, SocketMessage, apps, BlockingEngine (+25 more)

### Community 70 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (61): foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace, UnixSocket (+53 more)

### Community 71 - "ManagerAgent"
Cohesion: 0.08
Nodes (13): checkContent(), delay(), discover(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), TurnError (+5 more)

### Community 72 - "ManagerStore"
Cohesion: 0.06
Nodes (18): fixture(), scheduledFixture(), session(), openStore(), JournalRecorder, sessionTask(), applySessionReplacement(), emptyState() (+10 more)

### Community 73 - ".replyUserInputInternal"
Cohesion: 0.07
Nodes (14): foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), recoveredPermissionTitle() (+6 more)

### Community 74 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (46): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+38 more)

### Community 75 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (31): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+23 more)

### Community 76 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (40): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+32 more)

### Community 77 - "CopilotSessionLike"
Cohesion: 0.05
Nodes (31): CopilotSessionLike, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight(), preparePrompt() (+23 more)

### Community 78 - "TerminalSessionController"
Cohesion: 0.04
Nodes (27): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+19 more)

### Community 79 - "Attachment"
Cohesion: 0.07
Nodes (41): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+33 more)

### Community 80 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 81 - "ManagerMessage"
Cohesion: 0.05
Nodes (21): FakeManager, FakeVoiceState, ProactiveManager, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError() (+13 more)

### Community 82 - "ParakeetWorker"
Cohesion: 0.07
Nodes (21): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+13 more)

### Community 83 - "session-store.ts"
Cohesion: 0.05
Nodes (48): idleDaysSchema, mergeSessionRetention(), sessionRetentionPatchSchema, sessionRetentionSchema, activityDuration(), activityResultPreview(), archivedMessage(), cloneSessionWindow() (+40 more)

### Community 85 - "TunnelProvider"
Cohesion: 0.05
Nodes (38): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+30 more)

### Community 86 - "tmux-socket-routing.test.ts"
Cohesion: 0.07
Nodes (35): listSocketPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), Fixture, sandboxMenu, terminalApprovalFixtures, terminalApprovalPane() (+27 more)

### Community 87 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 88 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 89 - "VoiceDraft"
Cohesion: 0.09
Nodes (36): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+28 more)

### Community 90 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), SchedulerStore, snapshotDigest(), ScheduleProposal (+3 more)

### Community 91 - "ASRAsset"
Cohesion: 0.08
Nodes (36): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+28 more)

### Community 92 - "Data"
Cohesion: 0.06
Nodes (36): DevTunnel, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription, .description (+28 more)

### Community 93 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (21): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps (+13 more)

### Community 94 - "sections.tsx"
Cohesion: 0.07
Nodes (37): AppearanceSetting, NewSessionBackendSetting, SettingsProfileKey, getHubHealth(), listComputerSkills(), toggleComputerSkill(), DefaultRuntimeSettings, DefaultSessionFolders (+29 more)

### Community 95 - "PhoneRoot"
Cohesion: 0.05
Nodes (50): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, ConnectionIssue, .body (+42 more)

### Community 96 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (32): DictationCapabilities, caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan (+24 more)

### Community 97 - "background-task-adapter.ts"
Cohesion: 0.11
Nodes (54): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, CopilotTasksApi (+46 more)

### Community 98 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 99 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 100 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (26): NewSessionRuntime, sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom() (+18 more)

### Community 101 - "live-dictation-benchmark.ts"
Cohesion: 0.08
Nodes (35): batchText(), Clip, dictate(), editsFor(), fixtureDirectory, listen(), main(), median() (+27 more)

### Community 102 - "oracle-voice-routes.ts"
Cohesion: 0.07
Nodes (40): OracleVoiceManager, availableCapabilities(), backendOutputBytes(), backendOutputRelay(), browserCloseCode(), closeReason(), disconnectCause(), errorMessage() (+32 more)

### Community 103 - "WebWorkspace"
Cohesion: 0.07
Nodes (31): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Destination (+23 more)

### Community 104 - "DreamerService"
Cohesion: 0.13
Nodes (7): digest(), DreamerService, DreamerUnavailableError, uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot, OracleTaskAttempt

### Community 105 - "session-categories.ts"
Cohesion: 0.08
Nodes (42): CategoryState, applySessionCategoryChange(), clamp(), CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), newSessionCategoryId(), sameKeys() (+34 more)

### Community 106 - "SentHistoryView"
Cohesion: 0.07
Nodes (35): SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session, Bool, Int (+27 more)

### Community 107 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 108 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (36): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+28 more)

### Community 109 - "HeldDetail"
Cohesion: 0.05
Nodes (30): opened, Connection, direct, signed, Policy, desktop, phone, reader (+22 more)

### Community 110 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (29): instrument(), builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills() (+21 more)

### Community 111 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 112 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (33): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+25 more)

### Community 113 - "BrowserLogin"
Cohesion: 0.09
Nodes (27): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, URL (+19 more)

### Community 114 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 115 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 116 - "LocalDocument"
Cohesion: 0.06
Nodes (35): KnowledgeRoot, LocalDocument, html, mermaid, Bool, Self, .body, LocalDocumentPreview (+27 more)

### Community 118 - "dreamer-service.ts"
Cohesion: 0.08
Nodes (28): DreamerMemoryMetadata, DreamerMemoryMetadataRecord, DreamerPlanDraft, DreamerPlannerInput, DreamerProgressLimits, boundedText(), DreamerPlannerExecutionInput, DreamerServiceOptions (+20 more)

### Community 119 - "NotificationCenterService"
Cohesion: 0.10
Nodes (8): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, NotificationCenterService, matchesNotification(), NotificationStore, setup(), seal(), NotificationFilter

### Community 120 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 121 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 122 - "ComposerActions.tsx"
Cohesion: 0.08
Nodes (19): AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason, startingAttachmentReason (+11 more)

### Community 123 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 124 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 125 - "agent-service.test.ts"
Cohesion: 0.08
Nodes (18): terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, FakeCopilotClient, listen() (+10 more)

### Community 126 - "HubError"
Cohesion: 0.05
Nodes (39): LifecycleError, .errorDescription, notRetained, refused, HubError, access, changed, .endsConnection (+31 more)

### Community 127 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 128 - "dictation/capture.ts"
Cohesion: 0.07
Nodes (18): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+10 more)

### Community 129 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 130 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 131 - "recovery-resend-durability.test.ts"
Cohesion: 0.08
Nodes (32): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+24 more)

### Community 132 - "host-telemetry.ts"
Cohesion: 0.09
Nodes (34): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit() (+26 more)

### Community 133 - "manager-proactive-coordinator.ts"
Cohesion: 0.11
Nodes (12): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle, directories (+4 more)

### Community 134 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 135 - "LoginIssue"
Cohesion: 0.07
Nodes (31): LoginClient, PromptReceiver, async, Bool, CheckedContinuation, Error, Int, MainActor (+23 more)

### Community 136 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 137 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (34): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+26 more)

### Community 138 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 139 - "OfflinePreview"
Cohesion: 0.07
Nodes (26): CodePanel, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height, .name (+18 more)

### Community 140 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 141 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (24): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, PrefetchSkips (+16 more)

### Community 142 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 143 - "manager-proactive-inbox.ts"
Cohesion: 0.09
Nodes (34): assertExactKeys(), canonicalHash(), DISPOSITIONS, eventId(), hasExactKeys(), isDisposition(), isEventKind(), isId() (+26 more)

### Community 144 - "VoiceSessionError"
Cohesion: 0.18
Nodes (5): asSessionError(), disconnectCause(), EngineVoiceBackendSession, sameUtterance(), VoiceSessionError

### Community 145 - "Composer"
Cohesion: 0.09
Nodes (28): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .oracle (+20 more)

### Community 146 - "ReaderWindow"
Cohesion: 0.11
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 147 - "ManagerSdkClient"
Cohesion: 0.07
Nodes (15): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, fail(), FakeClient, FakeSdk, FakeSession (+7 more)

### Community 148 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 149 - "use-markdown-document.test.tsx"
Cohesion: 0.09
Nodes (15): render, scope, DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker (+7 more)

### Community 150 - "ManagedAccess"
Cohesion: 0.14
Nodes (18): AuthenticationMethod, Grant, ManagedAccess, ManagedAuthorization, Registration, Resource, Server, Bool (+10 more)

### Community 151 - "FixtureAudio"
Cohesion: 0.08
Nodes (15): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+7 more)

### Community 152 - "PhoneSystemBrowser"
Cohesion: 0.10
Nodes (21): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+13 more)

### Community 153 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 154 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 155 - "AdminResourceOwner"
Cohesion: 0.10
Nodes (22): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+14 more)

### Community 156 - "Profile"
Cohesion: 0.10
Nodes (19): Profile, .address, ProfileError, busy, duplicate, .errorDescription, invalidName, last (+11 more)

### Community 157 - "FileView"
Cohesion: 0.09
Nodes (26): .pages, .body, BinaryPage, .body, Entry, file, folder, ExactSource (+18 more)

### Community 158 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 159 - "session-reorder.pw.ts"
Cohesion: 0.07
Nodes (20): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+12 more)

### Community 160 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 161 - "SessionKnowledgeStore"
Cohesion: 0.15
Nodes (6): bindingKey(), nextBindingRevision(), RootCatalog, SessionKnowledgeStore, stateSchema, SessionKnowledgeBinding

### Community 162 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (26): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+18 more)

### Community 163 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 164 - "OracleConversation"
Cohesion: 0.10
Nodes (19): AnyObject, LocalSpeechOutput, LocalSpeechReply, OracleConversation, .speaking, Bool, Target, UUID (+11 more)

### Community 165 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 166 - "startup-phases.test.ts"
Cohesion: 0.09
Nodes (18): ClaudeSdk, phases, port, app(), directories, headers, launcher, createStartupPhases() (+10 more)

### Community 167 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 168 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), open() (+18 more)

### Community 169 - "session-resource-clear.test.ts"
Cohesion: 0.10
Nodes (26): apps, directories, directory(), obstructUploads(), pairedFixture(), providerFixture(), providers, seed() (+18 more)

### Community 170 - "activity-runs.ts"
Cohesion: 0.12
Nodes (22): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, Category, categoryOf(), fileCategories (+14 more)

### Community 171 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 172 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 173 - "service.ts"
Cohesion: 0.13
Nodes (11): HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryService, HostTelemetryTarget, HOST_TELEMETRY_INVALID_CODE, HostMinuteAggregate (+3 more)

### Community 174 - "session-transcript.ts"
Cohesion: 0.14
Nodes (21): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), carrySnapshotTranscripts(), nextSessionEventSequence(), projectSessionResponse(), rememberSessionResponse(), responseSequences (+13 more)

### Community 175 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 176 - "pipeline.ts"
Cohesion: 0.13
Nodes (23): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+15 more)

### Community 177 - ".toolHost"
Cohesion: 0.12
Nodes (4): ManagerHub, hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

### Community 178 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 179 - "knowledge-tree.ts"
Cohesion: 0.14
Nodes (23): WorkspaceEntry, cancelKnowledgeRestore(), collapseKnowledgeTree(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder(), openKnowledgeFolder(), refreshKnowledgeFolder() (+15 more)

### Community 180 - "OraclePose"
Cohesion: 0.10
Nodes (22): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+14 more)

### Community 181 - "Graphite"
Cohesion: 0.09
Nodes (24): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+16 more)

### Community 182 - ".forkManagedSerialized"
Cohesion: 0.16
Nodes (4): isRuntimeReasoningEffort(), RuntimeConfigurationError, SideQuestionError, withSideQuestionTimeout()

### Community 183 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 184 - "ActivityDetails.tsx"
Cohesion: 0.16
Nodes (21): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+13 more)

### Community 185 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 186 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 187 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 188 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 189 - "Decision"
Cohesion: 0.10
Nodes (21): Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer, permission (+13 more)

### Community 190 - "LocalDocumentPanel"
Cohesion: 0.15
Nodes (17): EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label, .p, .showingSource (+9 more)

### Community 191 - "capture-workbench-review.ts"
Cohesion: 0.11
Nodes (15): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, fixtureSessions (+7 more)

### Community 193 - "transport.test.ts"
Cohesion: 0.14
Nodes (12): registerHostTelemetryRoutes(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, HostTelemetrySocket, empty, inventory (+4 more)

### Community 194 - "ManagerProactiveInbox"
Cohesion: 0.20
Nodes (6): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 195 - "session-store-providers.test.ts"
Cohesion: 0.12
Nodes (11): claude(), clearFixture(), copilot(), disk, event(), fixture(), fixtures, releases (+3 more)

### Community 196 - "ActivityRow.tsx"
Cohesion: 0.25
Nodes (16): ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+8 more)

### Community 197 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 198 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 199 - "background-task-stop.test.ts"
Cohesion: 0.16
Nodes (16): projected(), BackgroundTaskProjector, backgroundTasksFromEvents(), completed(), handoff(), launched(), nativeStart(), readExit() (+8 more)

### Community 200 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 201 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 202 - ".observe"
Cohesion: 0.17
Nodes (8): cloneState(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId(), nowIso()

### Community 203 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 204 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 205 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 206 - "scheduler.test.ts"
Cohesion: 0.16
Nodes (11): NoopScheduleLauncher, occurrenceKey(), createInput(), directories, dispatchers, FakeLauncher, fixture(), retainedHistory() (+3 more)

### Community 207 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 208 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 209 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (17): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+9 more)

### Community 210 - "PromptCards.tsx"
Cohesion: 0.15
Nodes (14): UserInputField, PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question (+6 more)

### Community 211 - "markdown-navigation.ts"
Cohesion: 0.19
Nodes (18): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+10 more)

### Community 212 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 213 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 214 - "ComposerEditor"
Cohesion: 0.16
Nodes (10): ComposerEditor, Coordinator, CGSize, FocusState, Int, NSScrollView, ProposedViewSize, NSObjectProtocol (+2 more)

### Community 215 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 216 - "Tool"
Cohesion: 0.13
Nodes (18): Request, SessionTools, Session, Target, Tool, archive, clear, close (+10 more)

### Community 217 - "TableGrid"
Cohesion: 0.18
Nodes (15): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Int, ProposedViewSize (+7 more)

### Community 218 - "sign-in-expired.pw.ts"
Cohesion: 0.13
Nodes (10): CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop, Layout (+2 more)

### Community 219 - "phone-login-issuer.test.ts"
Cohesion: 0.12
Nodes (14): PhoneGrantProfile, account, acl, checks, ciphertext, configure(), details, fakeCli() (+6 more)

### Community 220 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 221 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 222 - "normalizeKnowledgeRelativePath"
Cohesion: 0.22
Nodes (15): joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath(), slashPath(), scopedKnowledgeRoot(), KnowledgeRootChoice (+7 more)

### Community 223 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 224 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (11): LocalDocumentRenderer, .shell, Bool, CGFloat, Never, Task, Void, WKContentRuleList (+3 more)

### Community 225 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 226 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 227 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 228 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 229 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 230 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connect, denyOnly, Liveness (+8 more)

### Community 231 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 232 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 233 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 234 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 235 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 236 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 237 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 238 - "alerts.test.ts"
Cohesion: 0.15
Nodes (12): hubOptions(), prefixes, session, trusted, untrusted, computer, observe(), snapshot() (+4 more)

### Community 240 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 241 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 242 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.24
Nodes (11): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), orderTasksForReading(), backgroundTaskCountLabel() (+3 more)

### Community 243 - "MessageEditor"
Cohesion: 0.24
Nodes (9): ComposerCaret, .range, MessageEditor, Bool, NSEvent, NSRange, Void, .editing (+1 more)

### Community 244 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 245 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 246 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 247 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 248 - "projection-test-helpers.ts"
Cohesion: 0.17
Nodes (11): sessionLog(), BackgroundTaskEventOptions, MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell(), syntheticLog() (+3 more)

### Community 249 - "ChatMessage"
Cohesion: 0.16
Nodes (11): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief, StoredSession, ChatMessage, TranscriptWindow (+3 more)

### Community 250 - "session-knowledge-routes.test.ts"
Cohesion: 0.15
Nodes (9): SessionMetadataLookup, disk, FakeManager, fixtures, gate(), holdWrite(), releases, trusted (+1 more)

### Community 251 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 252 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 253 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 254 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 255 - "OracleAction"
Cohesion: 0.21
Nodes (9): OracleAction, backend, confirm, edit, remove, Bool, OracleQueueDraft, Self (+1 more)

### Community 256 - "QueueRecoverySheet"
Cohesion: 0.18
Nodes (13): QueueRecoverySheet, .actionLabel, .controls, .current, .dispatch, .edited, .row, .unavailable (+5 more)

### Community 257 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 258 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 259 - "phone-login.test.ts"
Cohesion: 0.18
Nodes (8): PhoneLoginLiveness, PhoneLoginTrace, registerPhoneLogin(), tagged(), fixture(), keyPair(), point(), suite

### Community 260 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 261 - "KnowledgeTreeMove"
Cohesion: 0.17
Nodes (11): Directory.Item, .directory, KnowledgeTreeMove, down, end, home, left, right (+3 more)

### Community 262 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 263 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 264 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 265 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 266 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 267 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 268 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 269 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 270 - "OracleMode"
Cohesion: 0.27
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 271 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 274 - "session-knowledge-store.test.ts"
Cohesion: 0.20
Nodes (7): SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 275 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 276 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 277 - "ChatStatusline"
Cohesion: 0.22
Nodes (8): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, chatChecks()

### Community 278 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 279 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 280 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 281 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 282 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 283 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 285 - "LocalSource"
Cohesion: 0.28
Nodes (5): Page, WKWebView, LocalSource, NSScrollView, NSViewRepresentable

### Community 286 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 287 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 288 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 289 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 290 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 291 - "session-category-store.ts"
Cohesion: 0.39
Nodes (8): Fields, isRecord(), parseState(), validName(), isCollapsedCategoryShows(), isSessionCategoryId(), isSessionCategoryKey(), sessionCategoryNameKey()

### Community 292 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 293 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 294 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 295 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 296 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 297 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 298 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 300 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 301 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 303 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 304 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 305 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 306 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 311 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 312 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 313 - "Phase"
Cohesion: 0.40
Nodes (5): Phase, drawing, fallback, ready, waiting

### Community 315 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 316 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 317 - "EnvironmentKey"
Cohesion: 0.50
Nodes (4): PreviewVisibility, PreviewViewport, SettingsPageVisible, EnvironmentKey

## Knowledge Gaps
- **2475 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2470 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4326 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `View`, `String`, `OracleConversation`, `Sendable`, `Hub`, `Origin`, `SentHistoryView`, `AdminComputer`, `HubSchedule`, `Preferences`, `PhonePairing`, `VoiceDraft`, `AdminResourceOwner`, `Data`, `OracleAction`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `Sendable` to `String`, `Hub`, `Preferences`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `String`, `Workspace`, `Hub`, `Origin`, `PhonePairing`, `LocalDocument`, `Profile`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2475 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.013155777996246313 - nodes in this community are weakly interconnected._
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
