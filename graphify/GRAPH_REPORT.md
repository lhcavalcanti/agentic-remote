# Agentic Remote - Graphify code map

Snapshot: `c272f5d9ae86a05931dda1a5a3a39dac24e29115cf493fe4e1f104d4b7273273`

Source checkout: `2219f4d2409a0ea3404e75bf3af63c28f1684f50`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1081 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1081 files · ~1,904,401 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16450 nodes · 48430 edges · 380 communities (325 shown, 37 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3678 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- AgentService
- Workspace
- AppWorkspace
- String
- api.ts
- KnowledgeBrowser
- SessionDetail
- PhoneModel
- ClaudeAgentService
- SessionService
- AgenticKit
- Message
- App.tsx
- Hub
- sessionKey
- ReadingDocument
- sections.tsx
- remote-node-client.ts
- agent-service.ts
- HubSchedule
- Desk
- notification-classifier.ts
- ManagedSession
- terminal-session.ts
- hub-routes.ts
- oracle-voice-child.ts
- .takeInTranscript
- push-notification-service.ts
- VoiceAudioFrame
- ProfileSession
- oracle-voice-routes.ts
- CopilotClientLike
- claude-agent-service.ts
- contracts.ts
- ManagerStore
- client.ts
- AdminComputer
- ManagerAgent
- react
- transcription-service.ts
- setupWorkspaceFixture
- manager-tools.ts
- oracle-voice-soak.ts
- computer-manager.ts
- OracleVoiceCoordinator
- tmux-test-helpers.ts
- agentic-remote-promotion-monitor
- shared/settings-profile.ts
- SpeechModelId
- manager.ts
- session-categories.ts
- transcription-models.ts
- app.ts
- OracleDreamer.tsx
- Profiles
- dreamer-store.ts
- execTmux
- oracle-voice-integration.test.ts
- workspace-fixtures.ts
- FakeVoiceEngine
- BrowserLogin
- fake-voice.ts
- schedules.ts
- ScheduleForm.tsx
- agent-service.test.ts
- Data
- session-patch-browser.ts
- active-sessions.ts
- transcription-engine-config.ts
- preview-features.ts
- ui-locks.pw.ts
- oracle-voice-routes.test.ts
- oracle-task-store.ts
- oracle-voice-security.test.ts
- manager-agent.ts
- session-prefetch.ts
- session-reply-durability.test.ts
- KnowledgeStore
- agentic-remote
- parakeet-child.ts
- kept-audio.ts
- TmuxTerminalSessionController
- ASRAsset
- HubError
- oracle-voice-worker.ts
- manager-structured-memory-validation.ts
- SchedulerStore
- normalizeKnowledgeRelativePath
- speech-model-downloads.ts
- V2ButtonStyle
- appChecks
- VoiceDraft
- phone-login-issuer.test.ts
- live-dictation-session.ts
- PhoneUITests
- NativeLogins
- sampler.ts
- oracle-voice.ts
- background-task-adapter.ts
- ScheduleRun
- .sendInternal
- DialogFrame.tsx
- src/settings-profile.ts
- oracle-voice-benchmark.ts
- terminal-startup-queue.test.ts
- tmux-errors.integration.test.ts
- PanelLayout
- live-dictation-host.test.ts
- parakeet-worker.ts
- dreamer-planner.ts
- DreamerService
- terminal-session.test.ts
- ManagedAccess
- agentic-remote-gate
- FakeSessionService
- session-category-routes.test.ts
- terminal-form-deadline.test.ts
- dictation-routes.test.ts
- dreamer-progress.ts
- LiveDictationClient
- shared/audio-owners.ts
- server/skill-settings.ts
- .withFormViewport
- schedule-recurrence.ts
- mermaid-viewer.pw.ts
- live-dictation-benchmark.ts
- manager-proactive-coordinator.ts
- SessionNavigation.test.tsx
- PhoneSystemBrowser
- session-directory.ts
- phone-login-issuer.ts
- VoicePlayback
- use-live-dictation.ts
- dependencies
- Decision
- manager-context.ts
- shell.ts
- TranscriptSelection
- NSObject
- oracle-voice-config.ts
- host-telemetry.ts
- devDependencies
- dictation-routes.ts
- LoginIssue
- agentic-remote-promotion-setup
- ParakeetWorker
- BrowserTestSessionService
- response-compression.test.ts
- BackgroundTasksDialog.tsx
- DeviceSpeech
- LocalDocumentPanel
- ChatMessage
- manager-proactive-inbox.ts
- manager-structured-memory.ts
- ScheduleWorktreeService
- TranscriptTextView
- ComposerEditor
- ReaderWindow
- cli-canary.ts
- workspace-browser.ts
- pipeline.ts
- closed-sessions.ts
- oracle-voice-segments.ts
- session-launcher.ts
- Input
- HostTelemetrySampler
- dreamer-service.ts
- schedule-launcher.ts
- session-knowledge-store.ts
- LocalSpeechModel
- DictationConnection
- send-matrix.integration.test.ts
- use-markdown-document.ts
- bottom-notices.pw.ts
- capture-workspace.ts
- knowledge-tree.ts
- dictation/capture.ts
- ASRDecoder
- transport.test.ts
- startup-phases.test.ts
- dictation.ts
- manager-structured-memory-search.ts
- ManagerAssistant
- ManagerAttachment
- transcription-model-routes.test.ts
- PromptCards.tsx
- MermaidDiagram.tsx
- ManagerAssistant.test.tsx
- OracleConversation
- V2Controls.swift
- Graphite
- compilerOptions
- full-gate.test.ts
- oracle-status.test.ts
- transcription-model-routes.ts
- ManagerAssistant.tsx
- Attachment
- ComposerTransfer
- vite.config.ts
- recovery-resend-durability.test.ts
- ManagerStructuredMemoryStore
- LocalDocumentRenderer
- oracle-voice-tickets.ts
- Sidebar
- scheduler.test.ts
- session-store-providers.test.ts
- user-input-form.ts
- markdown-navigation.ts
- Error
- HubSignal
- compilerOptions
- LastOpenedSessionStore
- SessionKnowledgeStore
- Avatar.tsx
- ActivityRow.tsx
- ASRSpeech
- compilerOptions
- ManagerProactiveInbox
- RemoteVoiceClient
- schedule-notification-service.test.ts
- OnlineRecognizer
- MessageTime.tsx
- LocalDocumentRenderer
- compilerOptions
- ManagerMemory
- ActivityDetails.tsx
- ReaderWorkspace
- scripts
- dreamer-schedule.ts
- HostMonitorView.test.tsx
- ParakeetDecodeResult
- promotion-monitor.test.ts
- sent-message.ts
- BoundedQueue
- AppDelegate
- FixtureAudio
- Visit
- .webView
- session-reorder.pw.ts
- renderer.test.ts
- OracleAction
- .webView
- session-categories.pw.ts
- session-unread.pw.ts
- session-resource-routes.test.ts
- RuntimeStatus.tsx
- use-oracle-attachments.ts
- scroll-box.test.ts
- NavigationRail
- ASRSession
- fake-vad.ts
- manager-automatic.ts
- package.json
- registerSessionKnowledgeRoutes
- session-knowledge-routes.ts
- pipeline.test.tsx
- DraftArchive
- Handler
- background-task-stop.test.ts
- RailOrderSetting.tsx
- theme-contrast.test.ts
- pending-echo.ts
- HubSafari
- document-render.pw.ts
- .oxlintrc.json
- connection-record.ts
- .observe
- manager-proactive-inbox.test.ts
- .initialize
- Pcm16Resampler
- RecentlyClosed.test.tsx
- .init
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- ActivityRow.test.tsx
- html-preview.ts
- composer_extras_fixture.py
- TableGrid
- Receiver
- TabSpeech
- isRecord
- recovery-context.ts
- tmux-errors.test.ts
- connected_fixture.py
- phone_fixture.py
- dataset
- generate-pwa-icons.ts
- backgroundTaskSnapshot
- .persist
- ComposerExtras.swift
- AdminLayoutSheet
- NSView
- TableCell
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-knowledge-store.test.ts
- keep-awake.ts
- PhoneNavBar.tsx
- MermaidDiagram.test.tsx
- Phase
- AttachmentButton
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- background-task-adapter.test.ts
- release-publication.test.ts
- UserInputFieldControl
- session-list-announcements.test.ts
- ImageUse
- Appearance.swift
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- manager-structured-memory-performance.test.ts
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- HostSnapshot
- asr-bundle.sh
- Directory.Item
- QueueStrip
- NSViewRepresentable
- Composer
- BackgroundTaskProjector
- promotion-setup.test.ts
- FakeRecorder
- document-bundle.sh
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
1. `AppWorkspace()` - 509 edges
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
- `make()` --indirect_call--> `reader()`  [INFERRED]
  server/host-telemetry/transport.test.ts → shared/transcript-window.test.ts
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `FakeVoiceState` --references--> `ManagerMessage`  [EXTRACTED]
  e2e/fixtures/fake-voice.ts → shared/manager.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (380 total, 37 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (302): Action, Binding, dismiss, RuntimeChoice, Focus, oracle, search, session (+294 more)

### Community 1 - "AgentService"
Cohesion: 0.02
Nodes (28): agentMode(), AgentService, hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isTerminalNotReadyRefusal(), lifecycleRefusal(), recoveredPermissionTitle() (+20 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (189): Target, .canAdminister, .browserOnly, Bool, Target, .canMarkUnread, Origin, Target (+181 more)

### Community 3 - "AppWorkspace"
Cohesion: 0.02
Nodes (271): isManagerEvent(), terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), SettingsChange, SettingsProfileKey, askSession() (+263 more)

### Community 4 - "String"
Cohesion: 0.02
Nodes (211): V2Accent, agentic, ember, ocean, rose, teal, violet, OracleFile (+203 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (210): CategoryState, SessionMcpServerSummary, SessionOpen, SessionResourceSource, SessionSkillSummary, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, SessionCategoryChange (+202 more)

### Community 6 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (163): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+155 more)

### Community 7 - "SessionDetail"
Cohesion: 0.02
Nodes (108): fixture(), restart(), fixture(), connect(), createStore(), deferred(), disk, enqueue() (+100 more)

### Community 8 - "PhoneModel"
Cohesion: 0.02
Nodes (156): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, Conversation, .body, FollowLatest (+148 more)

### Community 9 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (53): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+45 more)

### Community 10 - "SessionService"
Cohesion: 0.02
Nodes (41): AgentServiceEvents, backgroundTaskNotFound(), BackgroundTaskUpdate, listedBackgroundTask(), readBackgroundTaskFrom(), ClaudeAgentServiceEvents, updateComputerForLaunchIdentity(), ClaudeFakeSessionService (+33 more)

### Community 11 - "AgenticKit"
Cohesion: 0.02
Nodes (71): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, selectedSpeechSource(), AgenticRemoteApp (+63 more)

### Community 12 - "Message"
Cohesion: 0.03
Nodes (117): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+109 more)

### Community 13 - "App.tsx"
Cohesion: 0.02
Nodes (149): eventReconnectDelay(), notificationAllowed(), ScheduleShellNotifier, AddressOrigin, IDENTITY_HOSTS, linkedFrom(), openName(), readAddressOrigin() (+141 more)

### Community 14 - "Hub"
Cohesion: 0.02
Nodes (101): Key, Computers, Envelope, Hub, .authenticatedTunnel, .awaitingEventRenewal, .fresh, .signedIn (+93 more)

### Community 15 - "sessionKey"
Cohesion: 0.03
Nodes (130): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionProvenance, DEFAULT_SESSION_PROVIDER, activateSession(), createSession(), listClosedSessions(), listHistory() (+122 more)

### Community 16 - "ReadingDocument"
Cohesion: 0.02
Nodes (114): LocalDocument, html, mermaid, AttributedString, Bool, Self, Block, Kind (+106 more)

### Community 17 - "sections.tsx"
Cohesion: 0.03
Nodes (122): parseAppVersion(), PushDeviceSummary, CollapsedCategoryShows, AppearanceSetting, NewSessionBackendSetting, claimPushDevice(), deletePushSubscription(), enrollPushDevice() (+114 more)

### Community 18 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (68): directories, disk, DurableRegisteredComputer, LegacyRegisteredComputer, LegacyRegistryState, RegistryPublication, RegistryState, outdatedNode() (+60 more)

### Community 19 - "agent-service.ts"
Cohesion: 0.03
Nodes (122): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+114 more)

### Community 20 - "HubSchedule"
Cohesion: 0.03
Nodes (89): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+81 more)

### Community 21 - "Desk"
Cohesion: 0.05
Nodes (64): .body, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown, .messageField (+56 more)

### Community 22 - "notification-classifier.ts"
Cohesion: 0.04
Nodes (74): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), center() (+66 more)

### Community 23 - "ManagedSession"
Cohesion: 0.06
Nodes (24): LegacyAudioOwners, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource (+16 more)

### Community 24 - "terminal-session.ts"
Cohesion: 0.03
Nodes (122): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning() (+114 more)

### Community 25 - "hub-routes.ts"
Cohesion: 0.03
Nodes (108): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), addComputerSchema, cancelSessionSchema, configureRuntimeSchema (+100 more)

### Community 26 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (58): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+50 more)

### Community 27 - ".takeInTranscript"
Cohesion: 0.03
Nodes (80): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+72 more)

### Community 28 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (63): RFC-8030, NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant() (+55 more)

### Community 29 - "VoiceAudioFrame"
Cohesion: 0.03
Nodes (39): QueuedAudio, BrowserCaptureOptions, AudioReservation, VoiceAudioFrame, VoiceClientControl, HUB_SIGN_IN_EXPIRED_MESSAGE, BufferedFrame, captureFailure() (+31 more)

### Community 30 - "ProfileSession"
Cohesion: 0.04
Nodes (77): Action, add, connect, disconnect, dismissGuide, install, openWeb, pick (+69 more)

### Community 31 - "oracle-voice-routes.ts"
Cohesion: 0.04
Nodes (62): nodeVoiceCapabilities(), sendNodeVoiceOutput(), OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, OracleVoiceManager, FakeBackend, Harness (+54 more)

### Community 32 - "CopilotClientLike"
Cohesion: 0.02
Nodes (73): complete(), event(), sessionWithLog(), start(), CopilotClientLike, CopilotSessionLike, directories, fakeClient() (+65 more)

### Community 33 - "claude-agent-service.ts"
Cohesion: 0.03
Nodes (73): AuthStatusRunner, ClaudeQuestion, ClaudeSdk, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+65 more)

### Community 34 - "contracts.ts"
Cohesion: 0.03
Nodes (66): BackgroundAgentSeed, nextVoiceControl(), Client, apps, directories, FakeManager, fixture(), trusted (+58 more)

### Community 35 - "ManagerStore"
Cohesion: 0.04
Nodes (39): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+31 more)

### Community 36 - "client.ts"
Cohesion: 0.05
Nodes (35): VoiceCapabilities, captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord(), isTicket() (+27 more)

### Community 37 - "AdminComputer"
Cohesion: 0.04
Nodes (65): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+57 more)

### Community 38 - "ManagerAgent"
Cohesion: 0.06
Nodes (14): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, ManagerHub, sameRuntime(), TurnError (+6 more)

### Community 39 - "react"
Cohesion: 0.04
Nodes (55): react, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions() (+47 more)

### Community 40 - "transcription-service.ts"
Cohesion: 0.04
Nodes (51): collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+43 more)

### Community 41 - "setupWorkspaceFixture"
Cohesion: 0.03
Nodes (47): captureOutputDirectory(), installFakeDictationCapture(), expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones (+39 more)

### Community 42 - "manager-tools.ts"
Cohesion: 0.05
Nodes (45): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+37 more)

### Community 43 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (35): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+27 more)

### Community 44 - "computer-manager.ts"
Cohesion: 0.07
Nodes (57): ActiveClaudeQuery, ClaudeResources, ComputerManagerEvents, RemoteResync, RemoteSessionListing, RemoteSessionRead, normalizeNodeUrl(), releases (+49 more)

### Community 45 - "OracleVoiceCoordinator"
Cohesion: 0.06
Nodes (19): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+11 more)

### Community 46 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (70): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+62 more)

### Community 47 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 48 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (56): profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), profileStore() (+48 more)

### Community 49 - "SpeechModelId"
Cohesion: 0.06
Nodes (45): ParakeetWorkerState, RECOGNIZER_FILES, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, LocalTranscriptionModelsOptions (+37 more)

### Community 50 - "manager.ts"
Cohesion: 0.04
Nodes (57): CreationRuntime, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams (+49 more)

### Community 51 - "session-categories.ts"
Cohesion: 0.06
Nodes (53): categories(), claudeModels, computers, copilotModels, enableSchedulerTools(), interfere(), createSchema, deleteSchema (+45 more)

### Community 52 - "transcription-models.ts"
Cohesion: 0.04
Nodes (65): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+57 more)

### Community 53 - "app.ts"
Cohesion: 0.04
Nodes (54): buildApp(), BuildAppOptions, errorStatusCode(), initializeAudioOwners(), ClientPresence, PRESENCE_TTL_MS, registerConnectionDropRoute(), apps (+46 more)

### Community 54 - "OracleDreamer.tsx"
Cohesion: 0.06
Nodes (60): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), hubSnapshotRequest(), probeHubConnection(), reconcileUnseenPairingReply(), unanswered(), causeFromError(), causeFromGatewayStatus() (+52 more)

### Community 55 - "Profiles"
Cohesion: 0.04
Nodes (54): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+46 more)

### Community 56 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (40): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+32 more)

### Community 57 - "execTmux"
Cohesion: 0.05
Nodes (50): listSocketPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoots, Fixture, sandboxMenu, terminalApprovalFixtures (+42 more)

### Community 58 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (35): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+27 more)

### Community 59 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (53): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+45 more)

### Community 60 - "FakeVoiceEngine"
Cohesion: 0.05
Nodes (32): apps, directories, EnabledOracleVoiceConfig, FakeVoiceEngine, FakeVoiceEngineCall, FakeVoiceEngineFactory, identityKey(), isCancelled() (+24 more)

### Community 61 - "BrowserLogin"
Cohesion: 0.05
Nodes (48): TunnelProvider, entra, github, .name, LoginPreview, .provider, AccessSignIn, .body (+40 more)

### Community 62 - "fake-voice.ts"
Cohesion: 0.05
Nodes (13): beginSpeech(), endSpeech(), expectOk(), FakeManager, FakeVoiceBackend, FakeVoiceController, FakeVoiceState, installFakeBrowserVoice() (+5 more)

### Community 63 - "schedules.ts"
Cohesion: 0.05
Nodes (63): pairingMetadata, pairingPins, pairingSnapshot, State, stateSchema, timestamp, action, create (+55 more)

### Community 64 - "ScheduleForm.tsx"
Cohesion: 0.06
Nodes (50): compactTokens(), contextSizeLabel(), ContextTier, defaultForkTitle(), FORK_REFUSAL_STATUSES, forkSessionSchema, getProviderRuntimeOptions(), FeatureEvent (+42 more)

### Community 65 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (39): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+31 more)

### Community 66 - "Data"
Cohesion: 0.05
Nodes (39): DevTunnel, .tunnel, PhoneAuthorization, Bool, Date, UInt16, URLRequest, TunnelGrant (+31 more)

### Community 67 - "session-patch-browser.ts"
Cohesion: 0.05
Nodes (48): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+40 more)

### Community 68 - "active-sessions.ts"
Cohesion: 0.06
Nodes (51): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+43 more)

### Community 69 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (56): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+48 more)

### Community 70 - "preview-features.ts"
Cohesion: 0.08
Nodes (38): hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+30 more)

### Community 71 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (41): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+33 more)

### Community 72 - "oracle-voice-routes.test.ts"
Cohesion: 0.04
Nodes (27): ActiveBackendSession, clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics (+19 more)

### Community 73 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 74 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (30): ProactiveManager, trusted, capabilities, confirm(), control(), defaults, FakeManager, startControl() (+22 more)

### Community 75 - "manager-agent.ts"
Cohesion: 0.05
Nodes (35): automaticPayload(), discover(), isPending(), isQueued(), ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig (+27 more)

### Community 76 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (49): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), at(), browserConnection, ConnectionHints, connectionSparesData() (+41 more)

### Community 77 - "session-reply-durability.test.ts"
Cohesion: 0.05
Nodes (33): isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), terminalAnswerRefused(), TerminalFormContinuation, terminalFormSteps(), terminalRefusedText(), AdmittedSend (+25 more)

### Community 78 - "KnowledgeStore"
Cohesion: 0.06
Nodes (29): ServerRole, SessionMetadataLookup, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions (+21 more)

### Community 79 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 80 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (41): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+33 more)

### Community 81 - "kept-audio.ts"
Cohesion: 0.08
Nodes (43): DICTATION_LIMITS, getTranscriptionOwner(), transcribeAudio(), releaseRecording(), startRecording(), stopRecording(), keepingAudio(), changed() (+35 more)

### Community 82 - "TmuxTerminalSessionController"
Cohesion: 0.08
Nodes (19): isSessionScopeLauncher(), sessionLaunchCommand(), startCopilot(), awaitingRelaunch(), copilotCommand(), hasTerminalOverlayKeys(), matchesCompletedTerminalPlan(), matchesTerminalOwner() (+11 more)

### Community 83 - "ASRAsset"
Cohesion: 0.08
Nodes (34): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+26 more)

### Community 84 - "HubError"
Cohesion: 0.04
Nodes (51): opened, Connection, direct, signed, HubCall, NoContent, HTTPURLResponse, Int (+43 more)

### Community 85 - "oracle-voice-worker.ts"
Cohesion: 0.08
Nodes (25): benchmarkGroup(), VoiceEngineSession, ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), exactKeys() (+17 more)

### Community 86 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 87 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), proposalTargets(), restorePairingPins(), SchedulerStore, snapshotDigest() (+3 more)

### Community 88 - "normalizeKnowledgeRelativePath"
Cohesion: 0.07
Nodes (42): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), SessionKnowledgeBinding, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath() (+34 more)

### Community 89 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 90 - "V2ButtonStyle"
Cohesion: 0.06
Nodes (40): Additional, Error, .editor, ConnectionOffers, .body, HubWebView, .body, MainWindow (+32 more)

### Community 91 - "appChecks"
Cohesion: 0.13
Nodes (32): appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault, orderingChecks() (+24 more)

### Community 92 - "VoiceDraft"
Cohesion: 0.09
Nodes (34): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration (+26 more)

### Community 93 - "phone-login-issuer.test.ts"
Cohesion: 0.05
Nodes (40): event(), suite, Attempt, attemptOf, continueScriptHash, Failure, PhoneGrantProfile, phoneLoginCategories (+32 more)

### Community 94 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 95 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 96 - "NativeLogins"
Cohesion: 0.09
Nodes (33): LoginVault, LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved (+25 more)

### Community 97 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 98 - "oracle-voice.ts"
Cohesion: 0.08
Nodes (41): VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions, capabilities, closeServers, exactArrayBuffer(), sockets (+33 more)

### Community 99 - "background-task-adapter.ts"
Cohesion: 0.11
Nodes (52): addActivity(), attachmentModeValue(), backgroundHandoff(), BackgroundTaskEventOptions, booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress (+44 more)

### Community 100 - "ScheduleRun"
Cohesion: 0.14
Nodes (10): fixture(), pairingGeneration(), session(), ScheduleLauncher, SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight() (+2 more)

### Community 101 - ".sendInternal"
Cohesion: 0.08
Nodes (44): composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin() (+36 more)

### Community 102 - "DialogFrame.tsx"
Cohesion: 0.07
Nodes (43): modelSwitchTarget(), configureRuntime(), getRuntimeOptions(), refocusLostQueueHold(), changed(), frames, innermostDialogFrame(), isolateDialogBackground() (+35 more)

### Community 103 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (24): sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom(), appearanceStorageKey (+16 more)

### Community 104 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (42): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+34 more)

### Community 105 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (39): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, contiguousLogStart(), copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes (+31 more)

### Community 106 - "tmux-errors.integration.test.ts"
Cohesion: 0.06
Nodes (23): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+15 more)

### Community 107 - "PanelLayout"
Cohesion: 0.07
Nodes (34): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+26 more)

### Community 108 - "live-dictation-host.test.ts"
Cohesion: 0.08
Nodes (27): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+19 more)

### Community 109 - "parakeet-worker.ts"
Cohesion: 0.07
Nodes (23): ENVIRONMENT, InstantChild, ParakeetChildOptions, ChildHandle, PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetWorkerDependencies, ParakeetWorkerOptions (+15 more)

### Community 110 - "dreamer-planner.ts"
Cohesion: 0.07
Nodes (34): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+26 more)

### Community 111 - "DreamerService"
Cohesion: 0.13
Nodes (11): boundedText(), digest(), DreamerService, DreamerUnavailableError, unavailableSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+3 more)

### Community 112 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (35): execFileAsync, ProbeRun, SESSION_SCOPE, sessionScopeAvailable, sessionScopeProbe(), adapter, cleanEnv, scope (+27 more)

### Community 113 - "ManagedAccess"
Cohesion: 0.11
Nodes (26): EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess, .authorization (+18 more)

### Community 114 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 115 - "FakeSessionService"
Cohesion: 0.06
Nodes (5): SdkBackgroundTaskSync, FakeSessionService, BackgroundTaskSnapshot, ConfigureRuntimeInput, RuntimeOptions

### Community 116 - "session-category-routes.test.ts"
Cohesion: 0.09
Nodes (25): directories, fakeManager(), host, hub(), members(), startHub(), stores(), directories (+17 more)

### Community 117 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (30): reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks, scopedPath() (+22 more)

### Community 118 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (23): apps, BlockingStartEngine, connect(), Inbox, open(), other, pair(), rawText() (+15 more)

### Community 119 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 120 - "LiveDictationClient"
Cohesion: 0.08
Nodes (13): PcmCapture, cancelled(), ClientDeps, DictationSocket, errorMessage(), FALLBACK_CODES, fetchDictationCapabilities(), LiveDictationClient (+5 more)

### Community 121 - "shared/audio-owners.ts"
Cohesion: 0.07
Nodes (25): transcriptionMultipartOptions, audioOwnerPin, AudioOwnerValidation, isAudioOwnerBinding(), PINNED_DICTATION_TICKETS_PATH, PINNED_TRANSCRIPTION_PATH, TRANSCRIPTION_OWNER_HEADER, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE (+17 more)

### Community 122 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 123 - ".withFormViewport"
Cohesion: 0.10
Nodes (41): activeBottomFrame(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusWitnessed(), containsCopiedInteractiveFrame(), desktopInstallPromptIdentity(), findTerminalWrappedText() (+33 more)

### Community 124 - "schedule-recurrence.ts"
Cohesion: 0.09
Nodes (39): SCHEDULER_CONCURRENCY, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression() (+31 more)

### Community 125 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (25): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+17 more)

### Community 126 - "live-dictation-benchmark.ts"
Cohesion: 0.09
Nodes (29): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+21 more)

### Community 127 - "manager-proactive-coordinator.ts"
Cohesion: 0.10
Nodes (14): DreamerServiceOptions, batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle (+6 more)

### Community 128 - "SessionNavigation.test.tsx"
Cohesion: 0.06
Nodes (27): forkBlockedReason(), forkUnsupported, kind(), sessionListCollisions(), sessionListKeyboardCoordinates(), Args, layout, dragsRow (+19 more)

### Community 129 - "PhoneSystemBrowser"
Cohesion: 0.07
Nodes (36): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+28 more)

### Community 130 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 131 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (39): accessRechecks, AccessSteps, account, approving(), categoryOf(), checkAccess(), checkCli(), checkedCiphertext() (+31 more)

### Community 132 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 133 - "use-live-dictation.ts"
Cohesion: 0.10
Nodes (27): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+19 more)

### Community 134 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 135 - "Decision"
Cohesion: 0.06
Nodes (32): Decision, cancel, choices, feedback, form, freeform, .isPhoneAnswer, permission (+24 more)

### Community 136 - "manager-context.ts"
Cohesion: 0.11
Nodes (34): DreamerProgressEntry, DreamerProgressView, ManagerAgentOptions, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines() (+26 more)

### Community 137 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 138 - "TranscriptSelection"
Cohesion: 0.10
Nodes (18): .messages, EnvironmentValues, .transcriptFragment, FocusState, MainActor, Never, NSMenu, Task (+10 more)

### Community 139 - "NSObject"
Cohesion: 0.08
Nodes (26): PromptReceiver, async, Bool, MainActor, DevicePromptProtocol, Signature, Any, URL (+18 more)

### Community 140 - "oracle-voice-config.ts"
Cohesion: 0.08
Nodes (27): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+19 more)

### Community 141 - "host-telemetry.ts"
Cohesion: 0.08
Nodes (35): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit() (+27 more)

### Community 142 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 143 - "dictation-routes.ts"
Cohesion: 0.12
Nodes (19): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+11 more)

### Community 144 - "LoginIssue"
Cohesion: 0.07
Nodes (33): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Task (+25 more)

### Community 145 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 146 - "ParakeetWorker"
Cohesion: 0.12
Nodes (13): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+5 more)

### Community 147 - "BrowserTestSessionService"
Cohesion: 0.07
Nodes (16): RFC-9110, root, script, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, root (+8 more)

### Community 148 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 149 - "BackgroundTasksDialog.tsx"
Cohesion: 0.11
Nodes (28): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter (+20 more)

### Community 150 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 151 - "LocalDocumentPanel"
Cohesion: 0.09
Nodes (26): EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label, .p, .showingSource (+18 more)

### Community 152 - "ChatMessage"
Cohesion: 0.10
Nodes (27): TranscriptBuilder, ChatMessage, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+19 more)

### Community 153 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 154 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (29): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+21 more)

### Community 155 - "ScheduleWorktreeService"
Cohesion: 0.14
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 156 - "TranscriptTextView"
Cohesion: 0.13
Nodes (13): CGRect, TranscriptAutoscroll, Bool, Int, NSEvent, NSPoint, NSRange, NSScrollView (+5 more)

### Community 157 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 158 - "ReaderWindow"
Cohesion: 0.11
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 159 - "cli-canary.ts"
Cohesion: 0.12
Nodes (16): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+8 more)

### Community 160 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (26): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+18 more)

### Community 161 - "pipeline.ts"
Cohesion: 0.11
Nodes (23): partlyHeldRenderer(), documentOpening(), documentParts(), DocumentRenderEvent, documentRenderEvents(), documentUrlTransform(), drawSteps(), growable (+15 more)

### Community 162 - "closed-sessions.ts"
Cohesion: 0.09
Nodes (18): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, blockParents, CLOSED_SESSION_RETENTION_MS, closedCapitals(), closedSessionContext() (+10 more)

### Community 163 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 164 - "session-launcher.ts"
Cohesion: 0.09
Nodes (14): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLauncherOptions (+6 more)

### Community 165 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 166 - "HostTelemetrySampler"
Cohesion: 0.12
Nodes (11): hubOptions(), prefixes, session, trusted, untrusted, HostTelemetrySampler, HostTelemetryService, readingFixture() (+3 more)

### Community 167 - "dreamer-service.ts"
Cohesion: 0.11
Nodes (23): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, projectDreamerMemory(), projectDreamerRegistry(), projectRegistryEntry(), DreamerPlannerExecutionInput, planWithFingerprints() (+15 more)

### Community 168 - "schedule-launcher.ts"
Cohesion: 0.18
Nodes (10): LaunchPrimitives, provenance(), ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation, ScheduleStopAcknowledgement (+2 more)

### Community 169 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 170 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 171 - "DictationConnection"
Cohesion: 0.17
Nodes (5): DictationConnection, elapsed(), errorMessage(), LiveDictationHost, DictationFinalReason

### Community 172 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (25): BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained, exec (+17 more)

### Community 173 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 174 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 175 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 176 - "knowledge-tree.ts"
Cohesion: 0.12
Nodes (25): WorkspaceEntry, listKnowledgeEntries(), cancelKnowledgeRestore(), collapseKnowledgeTree(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder() (+17 more)

### Community 177 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 178 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 179 - "transport.test.ts"
Cohesion: 0.12
Nodes (15): HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS (+7 more)

### Community 180 - "startup-phases.test.ts"
Cohesion: 0.10
Nodes (16): phases, port, app(), directories, headers, launcher, createStartupPhases(), startManagedServer() (+8 more)

### Community 181 - "dictation.ts"
Cohesion: 0.15
Nodes (23): ConnectionContext, DEFAULT_LIMITS, exactArrayBuffer(), LiveDictationHostLimits, LiveDictationHostOptions, Phase, LiveDictationOptions, boundedText() (+15 more)

### Community 182 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord(), ManagerStructuredMemoryFormattedContext (+15 more)

### Community 183 - "ManagerAssistant"
Cohesion: 0.11
Nodes (23): editQueuedManagerMessage(), applyEvent(), canTakeFocus(), controlLabel(), conversationStateLabel(), ManagerAssistant(), announce(), cancelEdit() (+15 more)

### Community 184 - "ManagerAttachment"
Cohesion: 0.16
Nodes (14): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+6 more)

### Community 185 - "transcription-model-routes.test.ts"
Cohesion: 0.11
Nodes (16): TranscriptionModelsSource, apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode() (+8 more)

### Community 186 - "PromptCards.tsx"
Cohesion: 0.12
Nodes (20): PLAN_FEEDBACK_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, UserInputField, externalLinkProps(), MarkdownLink(), markdownLinks, newTab, actionLabels (+12 more)

### Community 187 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 188 - "ManagerAssistant.test.tsx"
Cohesion: 0.08
Nodes (16): cancelManager(), removeQueuedManagerMessage(), resolveManagerConfirmation(), retryManagerMessage(), OracleControl, conversationCapability, empty, FakeLiveDictationClient (+8 more)

### Community 189 - "OracleConversation"
Cohesion: 0.12
Nodes (15): AnyObject, LocalSpeechOutput, LocalSpeechReply, OracleConversation, .speaking, Bool, Target, UUID (+7 more)

### Community 190 - "V2Controls.swift"
Cohesion: 0.14
Nodes (16): Bool, Configuration, Content, View, Void, V2Confirmation, .body, V2Field (+8 more)

### Community 191 - "Graphite"
Cohesion: 0.09
Nodes (24): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+16 more)

### Community 192 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 193 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 194 - "oracle-status.test.ts"
Cohesion: 0.13
Nodes (16): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+8 more)

### Community 195 - "transcription-model-routes.ts"
Cohesion: 0.15
Nodes (17): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+9 more)

### Community 196 - "ManagerAssistant.tsx"
Cohesion: 0.11
Nodes (22): sessionLinkTarget(), ActivityRow, boundWidth(), ConfirmationCard, DeferredOracleSend, MarkdownMessage, ORACLE_CONVERSATION_WIDTH_MIN, ORACLE_PANEL_WIDTH_MIN (+14 more)

### Community 197 - "Attachment"
Cohesion: 0.18
Nodes (13): Attachment, Multipart, Bool, Int, Self, URL, Bool, Self (+5 more)

### Community 198 - "ComposerTransfer"
Cohesion: 0.19
Nodes (16): .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing, Offer, Bool, Content, MainActor (+8 more)

### Community 199 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 200 - "recovery-resend-durability.test.ts"
Cohesion: 0.11
Nodes (15): directories, disk, fixture(), gate(), gates, httpBoundary(), initialize(), PublicSessionValue (+7 more)

### Community 201 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (5): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 202 - "LocalDocumentRenderer"
Cohesion: 0.15
Nodes (13): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Never, Task (+5 more)

### Community 203 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 204 - "Sidebar"
Cohesion: 0.12
Nodes (17): .remaining, Group, .id, SidebarRows, Bool, Category, Int, Key (+9 more)

### Community 205 - "scheduler.test.ts"
Cohesion: 0.13
Nodes (13): NoopScheduleLauncher, SCHEDULER_LATE_MS, SCHEDULE_RUN_LIMIT, createInput(), directories, dispatchers, FakeLauncher, fixture() (+5 more)

### Community 206 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (11): claude(), clearFixture(), copilot(), disk, drained, event(), fixtures, releases (+3 more)

### Community 207 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 208 - "markdown-navigation.ts"
Cohesion: 0.17
Nodes (20): MarkdownImage(), BreadcrumbSegment, breadcrumbSegments(), DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource() (+12 more)

### Community 209 - "Error"
Cohesion: 0.11
Nodes (19): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+11 more)

### Community 210 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 211 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 212 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 213 - "SessionKnowledgeStore"
Cohesion: 0.22
Nodes (3): bindingKey(), nextBindingRevision(), SessionKnowledgeStore

### Community 214 - "Avatar.tsx"
Cohesion: 0.12
Nodes (15): MessageRole, Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+7 more)

### Community 215 - "ActivityRow.tsx"
Cohesion: 0.26
Nodes (15): ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration(), activityDurationText() (+7 more)

### Community 216 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 217 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 218 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 219 - "RemoteVoiceClient"
Cohesion: 0.26
Nodes (6): closeReason(), remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient, RemoteVoiceDisconnectError, sendSocket()

### Community 220 - "schedule-notification-service.test.ts"
Cohesion: 0.18
Nodes (6): ScheduleNotificationService, input(), now, run(), ScheduleRunNotification, SchedulerChanged

### Community 221 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 222 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 223 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 224 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 225 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 226 - "ActivityDetails.tsx"
Cohesion: 0.22
Nodes (16): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityDetail, activityDetailFailure, detailKey(), formatBytes(), keep() (+8 more)

### Community 227 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 228 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 229 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 230 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 231 - "ParakeetDecodeResult"
Cohesion: 0.16
Nodes (6): DecodeRequest, ParakeetDecodeOptions, ParakeetDecodeResult, SpeechWorker, decodeWith(), FakeWorker

### Community 232 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 233 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 234 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 235 - "AppDelegate"
Cohesion: 0.15
Nodes (5): AppDelegate, NSMenu, URL, NSApplication, NSApplicationDelegate

### Community 236 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 237 - "Visit"
Cohesion: 0.12
Nodes (14): SessionValue, id, path, title, SessionValueActions, .body, Any, Session (+6 more)

### Community 238 - ".webView"
Cohesion: 0.12
Nodes (16): Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+8 more)

### Community 239 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 240 - "renderer.test.ts"
Cohesion: 0.16
Nodes (8): render, scope, createWorkerRenderer(), RendererWorker, FakeWorker, startWorkers(), handleRenderRequest(), RenderRequest

### Community 241 - "OracleAction"
Cohesion: 0.19
Nodes (11): OracleAction, backend, confirm, edit, remove, Bool, OracleControls, .body (+3 more)

### Community 242 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 243 - "session-categories.pw.ts"
Cohesion: 0.17
Nodes (12): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+4 more)

### Community 244 - "session-unread.pw.ts"
Cohesion: 0.14
Nodes (8): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks

### Community 245 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 246 - "RuntimeStatus.tsx"
Cohesion: 0.27
Nodes (9): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), session, glyphs, ModelFamilyIcon() (+1 more)

### Community 247 - "use-oracle-attachments.ts"
Cohesion: 0.28
Nodes (14): removeManagerFile(), attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), DraftAttachment, hasBlockingAttachments(), oracleFileValidationError(), uploadedReferences() (+6 more)

### Community 248 - "scroll-box.test.ts"
Cohesion: 0.17
Nodes (7): DOWN_KEYS, ScrollBoxWatch, pressButton(), resizeMessage(), setHeight(), UP_KEYS, watchScrollBox()

### Community 249 - "NavigationRail"
Cohesion: 0.19
Nodes (11): NavigationRail, .body, .live, RailButtonStyle, SessionFilters, .body, Bool, CGFloat (+3 more)

### Community 250 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 251 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 252 - "manager-automatic.ts"
Cohesion: 0.20
Nodes (12): automaticTurns(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished (+4 more)

### Community 253 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 254 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 255 - "session-knowledge-routes.ts"
Cohesion: 0.13
Nodes (10): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+2 more)

### Community 256 - "pipeline.test.tsx"
Cohesion: 0.20
Nodes (9): components, drawn(), drawnPage(), fixtures, html(), today(), rehypeDocumentHeadings(), remarkSafeBreaks() (+1 more)

### Community 257 - "DraftArchive"
Cohesion: 0.25
Nodes (9): DraftArchive, .directory, Entry, Bool, Key, URL, UUID, checkDraftRestart() (+1 more)

### Community 258 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 259 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 260 - "RailOrderSetting.tsx"
Cohesion: 0.30
Nodes (11): defaultRailOrder, isRailEntryId(), known, moveRailEntry(), normalizeRailOrder(), RAIL_ORDER_MAX_ENTRIES, RAIL_ORDER_MAX_ID_LENGTH, RailEntryId (+3 more)

### Community 261 - "theme-contrast.test.ts"
Cohesion: 0.19
Nodes (12): accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light, lightForeground (+4 more)

### Community 262 - "pending-echo.ts"
Cohesion: 0.26
Nodes (10): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 263 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 265 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 266 - "connection-record.ts"
Cohesion: 0.27
Nodes (8): dropSchema, CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause, postConnectionDrop(), noteConnectionDrop(), sendConnectionDrop()

### Community 267 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 268 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 269 - ".initialize"
Cohesion: 0.22
Nodes (5): initializeManagerStructuredMemory(), isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, open()

### Community 270 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 271 - "RecentlyClosed.test.tsx"
Cohesion: 0.19
Nodes (9): act(), audit(), closed, computers, now, observeResizes(), Row(), session() (+1 more)

### Community 272 - ".init"
Cohesion: 0.24
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 273 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 274 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 275 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 276 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 277 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 278 - "composer_extras_fixture.py"
Cohesion: 0.22
Nodes (9): CGRect, .body, .fill, .body, check_statusline_route(), Synthetic, read-only loopback history and native composer routing checks., rows(), run() (+1 more)

### Community 279 - "TableGrid"
Cohesion: 0.36
Nodes (7): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid

### Community 280 - "Receiver"
Cohesion: 0.29
Nodes (6): Receiver, Bool, Int, NSEvent, Session, WorkspaceNumberKeys

### Community 281 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 282 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 283 - "recovery-context.ts"
Cohesion: 0.25
Nodes (9): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, message(), withinBytes(), sendLikeTheApp() (+1 more)

### Community 284 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 285 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 286 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 287 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 288 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 289 - "backgroundTaskSnapshot"
Cohesion: 0.29
Nodes (4): backgroundTaskSnapshot(), BackgroundTaskTracker, cloneSnapshot(), taskFingerprint()

### Community 290 - ".persist"
Cohesion: 0.24
Nodes (3): pairingStateFor(), SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError

### Community 291 - "ComposerExtras.swift"
Cohesion: 0.25
Nodes (7): picture(), Int, UTType, CoreText, ImageIO, PDFKit, UniformTypeIdentifiers

### Community 292 - "AdminLayoutSheet"
Cohesion: 0.25
Nodes (7): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, .body

### Community 293 - "NSView"
Cohesion: 0.25
Nodes (4): Anchor, NSPoint, NSPoint, NSView

### Community 294 - "TableCell"
Cohesion: 0.33
Nodes (7): CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, Layout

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

### Community 299 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 300 - "keep-awake.ts"
Cohesion: 0.44
Nodes (6): keepAwake(), letGo(), locks, request(), returned(), useKeepAwake()

### Community 301 - "PhoneNavBar.tsx"
Cohesion: 0.36
Nodes (6): OracleIndicator, SettingsPageNavigationContext, DesktopRailProps, PhoneNavBar(), PhoneNavBarProps, phoneSessionsId

### Community 302 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 303 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 304 - "AttachmentButton"
Cohesion: 0.32
Nodes (7): AttachmentButton, .oracle, BinaryPreview, .body, CGFloat, CGImage, View

### Community 305 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 306 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 307 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 308 - "background-task-adapter.test.ts"
Cohesion: 0.32
Nodes (7): sessionLog(), MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell(), syntheticLog(), seededRandom()

### Community 309 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 310 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 311 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 312 - "ImageUse"
Cohesion: 0.24
Nodes (6): ImageUse, paste, thumbnail, upload, CGImage, Int

### Community 313 - "Appearance.swift"
Cohesion: 0.38
Nodes (4): AppearanceScope, Content, View, View

### Community 314 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 316 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 317 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 319 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.38
Nodes (4): benchmarkState(), now(), openFixture(), MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES

### Community 320 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 321 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 326 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 327 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 328 - "QueueStrip"
Cohesion: 0.40
Nodes (5): QueueStrip, .body, Bool, Session, Target

### Community 329 - "NSViewRepresentable"
Cohesion: 0.50
Nodes (3): Page, WKWebView, NSViewRepresentable

### Community 332 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 334 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2487 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2482 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4405 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **37 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `DraftArchive`, `String`, `AdminComputer`, `KnowledgeBrowser`, `PhoneModel`, `Message`, `Hub`, `OracleAction`, `HubSchedule`, `Profiles`, `VoiceDraft`, `OracleConversation`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `NativeLogins`, `Data`, `Workspace`, `String`, `KnowledgeBrowser`, `ManagedAccess`, `HubSignal`, `HubError`, `HubSchedule`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `TranscriptLive` connect `Message` to `ReadingDocument`, `String`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `selectPanelTab()`) actually correct?**
  _`AppWorkspace()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2487 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.0102067868504772 - nodes in this community are weakly interconnected._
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
