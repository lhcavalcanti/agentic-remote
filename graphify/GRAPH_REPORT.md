# Agentic Remote - Graphify code map

Snapshot: `0f060000fcf8e13f4702adf78d0d24d633aab8ea0de3295f7467a60c1d8a122f`

Source checkout: `15c33ea06210c9682aa67386bb5bf57fab570180`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1057 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1057 files · ~1,815,114 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16044 nodes · 46475 edges · 363 communities (308 shown, 37 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3422 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- Workspace
- String
- PhoneModel
- KnowledgeBrowser
- api.ts
- SessionStore
- View
- Origin
- computer-manager.ts
- Hub
- SessionService
- AgentService
- oracle-voice-child.ts
- App.tsx
- Preferences
- .get
- manager-structured-memory-validation.ts
- SessionDetail
- sections.tsx
- ManagerAssistant.tsx
- AgenticKit
- HubSchedule
- app.ts
- sessionKey
- contracts.ts
- OracleVoiceCoordinator
- terminal-session.ts
- ManagedSession
- agent-service.ts
- ManagerStore
- agent-service.test.ts
- active-sessions.ts
- push-notification-service.ts
- schedules.ts
- react
- oracle-voice.ts
- hub-routes.ts
- .takeInTranscript
- oracle-voice-soak.ts
- transcription-model-routes.test.ts
- parakeet-worker.ts
- client.ts
- Binding
- claude-agent-service.ts
- manager-agent.ts
- notification-center.integration.test.ts
- SpeechModelId
- manager-tools.ts
- session-categories.ts
- TmuxTerminalSessionController
- workspace-fixtures.ts
- tmux-test-helpers.ts
- .sendInternal
- oracle-voice-security.test.ts
- transcription-service.ts
- agentic-remote-promotion-monitor
- send-matrix.integration.test.ts
- session-category-routes.test.ts
- Palette
- DialogFrame.tsx
- transcription-models.ts
- shared/settings-profile.ts
- src/settings-profile.ts
- VoiceCapture
- ConnectedSweep
- ComposerActions.tsx
- PanelLayout
- SchedulerStore
- Desk
- ui-locks.pw.ts
- manager.ts
- oracle-task-store.ts
- fake-voice.ts
- use-live-dictation.ts
- HubError
- multi-node.test.ts
- agentic-remote
- oracle-voice-integration.test.ts
- parakeet-child.ts
- NSObject
- session-resource-clear.test.ts
- notification-classifier.ts
- ASRAsset
- sampler.ts
- manager-agent.test.ts
- live-dictation-client.ts
- Attachment
- BrowserLogin
- V2ButtonStyle
- VoiceDraft
- .forkManagedSerialized
- live-dictation-session.ts
- PhoneUITests
- shared/audio-owners.ts
- cli-canary.ts
- dreamer-service.ts
- queued-dispatch.test.ts
- ResidentVoiceWorker
- oracle-voice-benchmark.ts
- DreamerService
- ScheduleRun
- agentic-remote-gate
- live-dictation-host.test.ts
- dreamer-store.ts
- oracle-voice-session.ts
- SentHistoryView
- session-unread.pw.ts
- server/skill-settings.ts
- dictation-routes.test.ts
- dreamer-progress.ts
- SchedulerDispatcher
- OracleDreamer.tsx
- workspace-fixtures.test.ts
- bundle
- transcript-window.ts
- DraftArchive
- background-task-adapter.ts
- live-dictation-benchmark.ts
- session-directory.ts
- DreamerStore
- VoicePlayback
- ScheduleForm.tsx
- dependencies
- mermaid-viewer.pw.ts
- dictation/capture.ts
- shell.ts
- LocalDocumentRenderer
- KnowledgeStore
- client.test.ts
- LocalDocumentRenderer
- Graphite
- devDependencies
- oracle-voice-config.ts
- dictation-routes.ts
- normalizeKnowledgeRelativePath
- DeviceSpeech
- agentic-remote-promotion-setup
- oracle-voice-routes.test.ts
- lib.rs
- response-compression.test.ts
- WebWorkspace
- ReaderWindow
- manager-context.ts
- use-markdown-document.test.tsx
- Composer
- ComposerEditor
- config.rs
- manager-proactive-inbox.ts
- terminal-session.test.ts
- session-prefetch.ts
- workspace-browser.ts
- UserInputReplyInput
- SessionOrderStore
- ChatMessage
- LoginIssue
- oracle-voice-segments.ts
- pipeline.ts
- LocalDocumentPanel
- Input
- node:fs/promises
- SessionKnowledgeStore
- session-launcher.ts
- alerts.test.ts
- DictationConnection
- session-knowledge-store.ts
- LocalSpeechModel
- SessionSheet
- capture-workspace.ts
- AgentProvider
- ASRInventory
- V2Controls.swift
- PromptCards.tsx
- host-telemetry.ts
- ASRDecoder
- session-patch-browser.ts
- dictation.ts
- ManagerAttachment
- scripts
- MermaidDiagram.tsx
- use-markdown-document.ts
- AdminResourceOwner
- Focus
- OraclePose
- full-gate.test.ts
- ManagerProactiveCoordinator
- ActivityRow.tsx
- compilerOptions
- ManagerSnapshot
- vite.config.ts
- recovery-resend-durability.test.ts
- HostTelemetrySampler
- oracle-voice-assets.test.ts
- oracle-voice-tickets.ts
- user-input-form.ts
- ASRSpeech
- SessionCategoryStore
- markdown-navigation.ts
- OracleConversation
- OfflinePreview
- compilerOptions
- LastOpenedSessionStore
- session-reply-durability.test.ts
- session-store-providers.test.ts
- BackgroundTasksDialog.tsx
- ReaderWorkspace
- SideComposer
- TableGrid
- sign-in-expired.pw.ts
- phone-login.ts
- compilerOptions
- transport.test.ts
- .toolHost
- ManagerProactiveInbox
- plan-approval.ts
- session-category-routes.ts
- OnlineRecognizer
- MessageTime.tsx
- compilerOptions
- Receiver
- phone-login-issuer.test.ts
- compilerOptions
- HostSnapshot
- ManagerMemory
- scripts
- dreamer-schedule.ts
- HostMonitorView.test.tsx
- phone-login-issuer.ts
- promotion-monitor.test.ts
- sent-message.ts
- BoundedQueue
- FixtureAudio
- session-reorder.pw.ts
- oracle-status.test.ts
- session-knowledge-routes.ts
- session-transcript.ts
- closed-session-sweeper.ts
- closed-sessions.ts
- ASRSession
- fake-vad.ts
- package.json
- terminal-send-uncertainty.test.ts
- registerSessionKnowledgeRoutes
- theme-contrast.test.ts
- ActivityDetails.tsx
- EnvironmentValues
- Handler
- desktop.json
- background-task-stop.test.ts
- session-scope.test.ts
- speech-model-archive.ts
- BackgroundTasksDialog.test.tsx
- pending-echo.ts
- document-render.pw.ts
- .oxlintrc.json
- settings-local.json
- dreamer-service.test.ts
- .observe
- manager-proactive-inbox.test.ts
- ComputersDialog.tsx
- Reply
- fixture.py
- boundedText
- dreamer-routes.ts
- loadPhoneLoginIssuer
- requireValid
- phone-login.test.ts
- html-preview.ts
- AppearancePreferences
- LocalDocument
- OracleMode
- TabSpeech
- recently-closed.pw.ts
- command-catalog-cache.test.ts
- isRecord
- SessionAdmissions
- session-knowledge-store.test.ts
- tmux-errors.test.ts
- ActivityRow.test.tsx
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
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- recovery-context.ts
- release-publication.test.ts
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- settings.ts
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- background-task-adapter.test.ts
- SessionCategoryLifecycle
- asr-bundle.sh
- ASRFault
- Directory.Item
- Phase
- BackgroundTaskProjector
- manager-structured-memory-intent.ts
- promotion-setup.test.ts
- session-category-store.test.ts
- document-bundle.sh
- Page
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- TranscriptBuilder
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
1. `AppWorkspace()` - 486 edges
2. `Workspace` - 403 edges
3. `AgentService` - 376 edges
4. `SessionDetail` - 363 edges
5. `SessionStore` - 242 edges
6. `ManagedSession` - 204 edges
7. `buildApp()` - 182 edges
8. `Desk` - 152 edges
9. `Hub` - 149 edges
10. `ClaudeAgentService` - 145 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `deliver()` --indirect_call--> `content()`  [INFERRED]
  server/agent-service-recovery.test.ts → e2e/session-patch-browser.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (363 total, 37 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (315): isManagerEvent(), terminalSendOptions(), sessionCategoryOf(), SettingsChange, SettingsProfileKey, submissionReceiptFromError(), saveHiddenSessionVisibility(), saveSessionHidden() (+307 more)

### Community 1 - "Workspace"
Cohesion: 0.02
Nodes (154): Target, .canAdminister, EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle (+146 more)

### Community 2 - "String"
Cohesion: 0.02
Nodes (232): OracleAvatar, orbit, pixel, CGFloat, TextDensity, compact, large, standard (+224 more)

### Community 3 - "PhoneModel"
Cohesion: 0.02
Nodes (181): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, Conversation, .body, FollowLatest (+173 more)

### Community 4 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (154): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+146 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (192): parseSubmissionReceipt(), activityArgumentFormats, activityDetailStatuses, activityKinds, addKnowledgeRoot(), askSession(), bootstrapSessionOrder(), cancelBackgroundTask() (+184 more)

### Community 6 - "SessionStore"
Cohesion: 0.02
Nodes (123): complete(), event(), sessionWithLog(), start(), fixture(), restart(), fixture(), connect() (+115 more)

### Community 7 - "View"
Cohesion: 0.02
Nodes (161): KnowledgeRoot, AttributedString, Self, LocalSpeechReply, Target, Block, Kind, addition (+153 more)

### Community 8 - "Origin"
Cohesion: 0.02
Nodes (136): DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription (+128 more)

### Community 9 - "computer-manager.ts"
Cohesion: 0.02
Nodes (92): RemoteResync, RemoteSessionListing, RemoteSessionRead, directories, disk, DurableRegisteredComputer, LegacyRegisteredComputer, LegacyRegistryState (+84 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (116): Key, SpeechModelPin, opened, Computers, Envelope, Hub, .authenticatedTunnel, .fresh (+108 more)

### Community 11 - "SessionService"
Cohesion: 0.03
Nodes (34): updateComputerForLaunchIdentity(), nodeVoiceCapabilities(), registerNodeRoutes(), owns(), ProviderSessionService, closable(), provider(), SessionKnowledgeBaseLocation (+26 more)

### Community 12 - "AgentService"
Cohesion: 0.04
Nodes (14): AgentService, eventAgentId(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isBackgroundTaskEvent(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), rootProcessStart() (+6 more)

### Community 13 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (86): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+78 more)

### Community 14 - "App.tsx"
Cohesion: 0.02
Nodes (139): WorkspaceEntry, eventReconnectDelay(), extension(), MAX_SESSION_FILE_BYTES, sessionFileValidationError(), supportedExtensions, supportsSessionFile(), TRANSCRIPT_WINDOW (+131 more)

### Community 15 - "Preferences"
Cohesion: 0.02
Nodes (123): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+115 more)

### Community 16 - ".get"
Cohesion: 0.04
Nodes (29): agentMode(), isTerminalNotReadyRefusal(), isUncertainDelivery(), lifecycleRefusal(), relaunchRuntime(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalAnswerRefused() (+21 more)

### Community 17 - "manager-structured-memory-validation.ts"
Cohesion: 0.03
Nodes (119): benchmarkState(), now(), openFixture(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext() (+111 more)

### Community 18 - "SessionDetail"
Cohesion: 0.04
Nodes (15): ClaudeAgentService, isClaudeAuthenticationError(), isMissingClaudeSessionError(), PendingClaudeReply, toolResultText(), observe(), answer(), claudeRequest() (+7 more)

### Community 19 - "sections.tsx"
Cohesion: 0.03
Nodes (121): parseAppVersion(), PushDeviceSummary, AppearanceSetting, NewSessionBackendSetting, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getProviderRuntimeOptions() (+113 more)

### Community 20 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (108): automaticTurns(), DICTATION_OWNER_CHANGED_MESSAGE, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+100 more)

### Community 21 - "AgenticKit"
Cohesion: 0.03
Nodes (49): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene (+41 more)

### Community 22 - "HubSchedule"
Cohesion: 0.03
Nodes (92): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+84 more)

### Community 23 - "app.ts"
Cohesion: 0.02
Nodes (84): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, event(), root, serve() (+76 more)

### Community 24 - "sessionKey"
Cohesion: 0.04
Nodes (110): closedSessionExpiresAt(), SessionProvenance, DEFAULT_SESSION_PROVIDER, activateSession(), listClosedSessions(), handleDragEnd(), reopenClosedSession(), sessionReopened() (+102 more)

### Community 25 - "contracts.ts"
Cohesion: 0.03
Nodes (82): snapshot(), backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+74 more)

### Community 26 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (42): ProactiveManager, ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect() (+34 more)

### Community 27 - "terminal-session.ts"
Cohesion: 0.03
Nodes (124): completedOperation, isNativeTerminalApproval(), oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+116 more)

### Community 28 - "ManagedSession"
Cohesion: 0.06
Nodes (22): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource, registerHubRoutes() (+14 more)

### Community 29 - "agent-service.ts"
Cohesion: 0.03
Nodes (108): AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind() (+100 more)

### Community 30 - "ManagerStore"
Cohesion: 0.04
Nodes (51): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, DreamerServiceOptions (+43 more)

### Community 31 - "agent-service.test.ts"
Cohesion: 0.02
Nodes (67): CopilotClientLike, CopilotSessionLike, deliver(), holdProbe(), fixtures, gate(), prepare(), releases (+59 more)

### Community 32 - "active-sessions.ts"
Cohesion: 0.04
Nodes (86): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+78 more)

### Community 33 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (62): RFC-8030, start(), NotificationRecorder, trusted, asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission (+54 more)

### Community 34 - "schedules.ts"
Cohesion: 0.04
Nodes (102): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+94 more)

### Community 35 - "react"
Cohesion: 0.05
Nodes (70): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+62 more)

### Community 36 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (80): sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay() (+72 more)

### Community 37 - "hub-routes.ts"
Cohesion: 0.03
Nodes (98): activityDetailsUnavailable(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema (+90 more)

### Community 38 - ".takeInTranscript"
Cohesion: 0.04
Nodes (65): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+57 more)

### Community 39 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (39): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+31 more)

### Community 40 - "transcription-model-routes.test.ts"
Cohesion: 0.04
Nodes (75): ENVIRONMENT, Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES (+67 more)

### Community 41 - "parakeet-worker.ts"
Cohesion: 0.04
Nodes (37): InstantChild, abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetDecodeOptions (+29 more)

### Community 42 - "client.ts"
Cohesion: 0.05
Nodes (35): ORACLE_VOICE_CONNECTION_TIMEOUT_MS, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord() (+27 more)

### Community 43 - "Binding"
Cohesion: 0.04
Nodes (67): Binding, dismiss, OracleAction, backend, confirm, edit, remove, Bool (+59 more)

### Community 44 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (65): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+57 more)

### Community 45 - "manager-agent.ts"
Cohesion: 0.07
Nodes (24): FakeVoiceState, DreamerProgressView, automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound() (+16 more)

### Community 46 - "notification-center.integration.test.ts"
Cohesion: 0.05
Nodes (49): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+41 more)

### Community 47 - "SpeechModelId"
Cohesion: 0.05
Nodes (46): SpeechModelAsset, SpeechModelLocation, choiceSchema, readSpeechModelChoice(), SpeechModelChoice, speechModelChoiceFile(), roots, writeSpeechModelChoice() (+38 more)

### Community 48 - "manager-tools.ts"
Cohesion: 0.04
Nodes (49): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+41 more)

### Community 49 - "session-categories.ts"
Cohesion: 0.04
Nodes (67): CategoryState, Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), CollapsedCategoryShows (+59 more)

### Community 50 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (36): operation, fixture(), afterExit(), awaitingRelaunch(), configuredRuntime(), copilotCommand(), endProbeSession(), listPaneTargets() (+28 more)

### Community 51 - "workspace-fixtures.ts"
Cohesion: 0.05
Nodes (56): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+48 more)

### Community 52 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (71): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), startAgentAfterClear(), exec (+63 more)

### Community 53 - ".sendInternal"
Cohesion: 0.06
Nodes (77): terminalComposerUnreadable(), activeBottomFrame(), backgroundShellsAllow(), busyRowStatus(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine() (+69 more)

### Community 54 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (44): FakeVoiceEngine, FakeVoiceEngineCall, identityKey(), isCancelled(), sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+36 more)

### Community 55 - "transcription-service.ts"
Cohesion: 0.04
Nodes (52): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+44 more)

### Community 56 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 57 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (66): appendLines(), cacheKey(), contiguousLogStart(), copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes, foregroundLifecycleTypes (+58 more)

### Community 58 - "session-category-routes.test.ts"
Cohesion: 0.04
Nodes (43): ServerRole, conversation, directories, hub, transcription, ClaudeAgentServiceEvents, connections, fixture() (+35 more)

### Community 59 - "Palette"
Cohesion: 0.03
Nodes (67): AppearanceChoiceStyle, Bool, Configuration, CategoryMenu, .body, .categories, .p, .space (+59 more)

### Community 60 - "DialogFrame.tsx"
Cohesion: 0.04
Nodes (56): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), defaultForkTitle() (+48 more)

### Community 61 - "transcription-models.ts"
Cohesion: 0.04
Nodes (61): DictationCapabilities, BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema (+53 more)

### Community 62 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (56): initializeAudioOwners(), LegacyAudioOwners, profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse() (+48 more)

### Community 63 - "src/settings-profile.ts"
Cohesion: 0.06
Nodes (34): applySettingsChanges(), sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileSnapshot, SettingsProfileValues, statuslineItems, Appearance (+26 more)

### Community 64 - "VoiceCapture"
Cohesion: 0.06
Nodes (24): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+16 more)

### Community 65 - "ConnectedSweep"
Cohesion: 0.10
Nodes (25): .body, ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel (+17 more)

### Community 66 - "ComposerActions.tsx"
Cohesion: 0.06
Nodes (41): families, modelFamily, shortModelName(), repositoryModels, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason() (+33 more)

### Community 67 - "PanelLayout"
Cohesion: 0.04
Nodes (50): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+42 more)

### Community 68 - "SchedulerStore"
Cohesion: 0.08
Nodes (21): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest() (+13 more)

### Community 69 - "Desk"
Cohesion: 0.04
Nodes (43): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown (+35 more)

### Community 70 - "ui-locks.pw.ts"
Cohesion: 0.04
Nodes (39): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+31 more)

### Community 71 - "manager.ts"
Cohesion: 0.05
Nodes (45): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+37 more)

### Community 72 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (47): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+39 more)

### Community 73 - "fake-voice.ts"
Cohesion: 0.05
Nodes (17): ActiveBackendSession, beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance (+9 more)

### Community 74 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (40): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan(), changedRange() (+32 more)

### Community 75 - "HubError"
Cohesion: 0.04
Nodes (61): LifecycleError, .errorDescription, notRetained, refused, HubError, access, changed, .endsConnection (+53 more)

### Community 76 - "multi-node.test.ts"
Cohesion: 0.04
Nodes (12): activityNotInLog(), ClaudeFakeSessionService, directories, FakeSessionService, routingFixture(), session(), temporaryDirectory(), voiceControlQueues (+4 more)

### Community 77 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 78 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (29): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+21 more)

### Community 79 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 80 - "NSObject"
Cohesion: 0.05
Nodes (37): PromptReceiver, async, Bool, MainActor, DevicePromptProtocol, Signature, Any, URL (+29 more)

### Community 81 - "session-resource-clear.test.ts"
Cohesion: 0.05
Nodes (49): ClaudeSdk, cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle(), deferred() (+41 more)

### Community 82 - "notification-classifier.ts"
Cohesion: 0.08
Nodes (34): attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, notificationIdentity() (+26 more)

### Community 83 - "ASRAsset"
Cohesion: 0.08
Nodes (36): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+28 more)

### Community 84 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 85 - "manager-agent.test.ts"
Cohesion: 0.06
Nodes (26): ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, capturePrompt(), computers (+18 more)

### Community 86 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (21): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps (+13 more)

### Community 87 - "Attachment"
Cohesion: 0.08
Nodes (36): Attachment, Bool, Int, Self, URL, ImageUse, paste, thumbnail (+28 more)

### Community 88 - "BrowserLogin"
Cohesion: 0.07
Nodes (34): AccessSignIn, .body, BrowserLabel, .body, LoginBrowserPicker, .body, Void, AccessBrowser (+26 more)

### Community 89 - "V2ButtonStyle"
Cohesion: 0.07
Nodes (40): Additional, ConnectionOffers, .body, .latest, .body, HubWebView, .body, .body (+32 more)

### Community 90 - "VoiceDraft"
Cohesion: 0.09
Nodes (34): AnyObject, LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+26 more)

### Community 91 - ".forkManagedSerialized"
Cohesion: 0.08
Nodes (18): removeCopilotSessionFiles(), RuntimeConfigurationError, sideQuestionTranscript(), foreground(), isForegroundPrompt(), LoggedEvent, SIDE_QUESTION_CLEANUP_MS, SIDE_QUESTION_RECORD_MAX_LENGTH (+10 more)

### Community 92 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 93 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 94 - "shared/audio-owners.ts"
Cohesion: 0.08
Nodes (35): pairBenchmarkNode(), unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes() (+27 more)

### Community 95 - "cli-canary.ts"
Cohesion: 0.07
Nodes (30): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+22 more)

### Community 96 - "dreamer-service.ts"
Cohesion: 0.08
Nodes (42): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+34 more)

### Community 97 - "queued-dispatch.test.ts"
Cohesion: 0.05
Nodes (30): acceptanceReceipt(), QueuedDelivery, accept(), deferred(), disk, fixtures, holdWrite(), prompt() (+22 more)

### Community 98 - "ResidentVoiceWorker"
Cohesion: 0.09
Nodes (13): combinedTranscript(), errorMessage(), float32ToPcm16(), matchesCancelled(), pcm16ToFloat32(), readBoundedText(), ResidentVoiceWorker, sherpaProfile() (+5 more)

### Community 99 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (41): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+33 more)

### Community 100 - "DreamerService"
Cohesion: 0.12
Nodes (11): boundedText(), DreamerService, DreamerUnavailableError, unavailableSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerProgressStatus, DreamerSnapshot (+3 more)

### Community 101 - "ScheduleRun"
Cohesion: 0.11
Nodes (20): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, NoopScheduleLauncher, ScheduleLauncher (+12 more)

### Community 102 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 103 - "live-dictation-host.test.ts"
Cohesion: 0.08
Nodes (26): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+18 more)

### Community 104 - "dreamer-store.ts"
Cohesion: 0.07
Nodes (41): DreamerHistoryEntry, assertInteger(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES, DREAMER_MAX_ZONES (+33 more)

### Community 105 - "oracle-voice-session.ts"
Cohesion: 0.12
Nodes (15): acquisitionCancelled(), ActiveUtterance, asSessionError(), capabilityFromConfig(), disconnectCause(), EngineVoiceBackendSession, isAcquisitionCancelled(), QueuedOutput (+7 more)

### Community 106 - "SentHistoryView"
Cohesion: 0.07
Nodes (34): SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session, Bool, Int (+26 more)

### Community 107 - "session-unread.pw.ts"
Cohesion: 0.06
Nodes (26): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+18 more)

### Community 108 - "server/skill-settings.ts"
Cohesion: 0.09
Nodes (29): instrument(), builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills() (+21 more)

### Community 109 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (23): apps, BlockingStartEngine, connect(), Inbox, open(), other, pair(), rawText() (+15 more)

### Community 110 - "dreamer-progress.ts"
Cohesion: 0.09
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 111 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (5): session(), SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 112 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (33): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+25 more)

### Community 113 - "workspace-fixtures.test.ts"
Cohesion: 0.05
Nodes (30): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+22 more)

### Community 114 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 115 - "transcript-window.ts"
Cohesion: 0.10
Nodes (22): changedInPlace(), diffMessages(), Publication, sameField(), sameMessage(), sameOrder(), sessionKey(), SessionPublications (+14 more)

### Community 116 - "DraftArchive"
Cohesion: 0.10
Nodes (25): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+17 more)

### Community 117 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (42): attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), booleanValue(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask(), createBackgroundTaskProjector() (+34 more)

### Community 118 - "live-dictation-benchmark.ts"
Cohesion: 0.08
Nodes (28): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+20 more)

### Community 119 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 120 - "DreamerStore"
Cohesion: 0.13
Nodes (11): assertUniqueJsonKeys(), clone(), DreamerCapacityError, DreamerConflictError, DreamerRecoveryError, DreamerStore, emptyState(), isMissing() (+3 more)

### Community 121 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 122 - "ScheduleForm.tsx"
Cohesion: 0.10
Nodes (31): scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), FolderPicker() (+23 more)

### Community 123 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 124 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (23): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openTwoDiagrams() (+15 more)

### Community 125 - "dictation/capture.ts"
Cohesion: 0.07
Nodes (19): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+11 more)

### Community 126 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 127 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 128 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 129 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 130 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 131 - "Graphite"
Cohesion: 0.06
Nodes (33): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+25 more)

### Community 132 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 133 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 134 - "dictation-routes.ts"
Cohesion: 0.13
Nodes (19): DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext (+11 more)

### Community 135 - "normalizeKnowledgeRelativePath"
Cohesion: 0.09
Nodes (31): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+23 more)

### Community 136 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 137 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 138 - "oracle-voice-routes.test.ts"
Cohesion: 0.07
Nodes (17): exactArrayBuffer(), rawDataBuffer(), receiveNodeVoiceMessage(), GatedVoiceEngineFactory, ObservedLocalVoiceBackend, openApps, openSockets, RouteManager (+9 more)

### Community 139 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 140 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 141 - "WebWorkspace"
Cohesion: 0.09
Nodes (24): Destination, allow, confirm, deny, Bool, Error, Key, MainActor (+16 more)

### Community 142 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 143 - "manager-context.ts"
Cohesion: 0.12
Nodes (29): DreamerProgressEntry, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine() (+21 more)

### Community 144 - "use-markdown-document.test.tsx"
Cohesion: 0.09
Nodes (18): render, scope, DocumentRenderEvent, documentRenderEvents(), RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer (+10 more)

### Community 145 - "Composer"
Cohesion: 0.08
Nodes (28): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .oracle (+20 more)

### Community 146 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 147 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 148 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 149 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (28): parseTerminalUpdateNotice(), RelaunchRuntime, terminalChecklistState(), terminalFormCommitKeys(), bracketedTabPane, clearFixture(), desktopInstallPane, directories (+20 more)

### Community 150 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (23): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, readsPassively() (+15 more)

### Community 151 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 152 - "UserInputReplyInput"
Cohesion: 0.12
Nodes (15): persistedFormAnswer(), TerminalFormContinuation, terminalFormSteps(), TerminalPermissionReplyState, terminalRefusedText(), Seen, PersistedCursor, NotificationCursor (+7 more)

### Community 153 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 154 - "ChatMessage"
Cohesion: 0.11
Nodes (27): ChatMessage, TranscriptWindow, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+19 more)

### Community 155 - "LoginIssue"
Cohesion: 0.09
Nodes (27): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+19 more)

### Community 156 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 157 - "pipeline.ts"
Cohesion: 0.11
Nodes (25): partlyHeldRenderer(), documentOpening(), documentParts(), documentUrlTransform(), drawSteps(), growable, htmlBlocks, isDiagram() (+17 more)

### Community 158 - "LocalDocumentPanel"
Cohesion: 0.11
Nodes (22): EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label, .p, .showingSource (+14 more)

### Community 159 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 160 - "node:fs/promises"
Cohesion: 0.07
Nodes (16): directories, actions, clippedPane(), closedPane, commitKeys, committed, openPane(), Phase (+8 more)

### Community 161 - "SessionKnowledgeStore"
Cohesion: 0.15
Nodes (6): bindingKey(), nextBindingRevision(), RootCatalog, SessionKnowledgeStore, stateSchema, SessionKnowledgeBinding

### Community 162 - "session-launcher.ts"
Cohesion: 0.10
Nodes (15): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLaunchInput (+7 more)

### Community 163 - "alerts.test.ts"
Cohesion: 0.10
Nodes (15): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), HostRequest (+7 more)

### Community 164 - "DictationConnection"
Cohesion: 0.16
Nodes (6): DictationConnection, elapsed(), errorMessage(), LiveDictationHost, host(), DictationFinalReason

### Community 165 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 166 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 167 - "SessionSheet"
Cohesion: 0.10
Nodes (26): Request, SessionSheet, .action, .body, .queue, .toolContent, .unavailable, SessionTools (+18 more)

### Community 168 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 169 - "AgentProvider"
Cohesion: 0.09
Nodes (19): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription (+11 more)

### Community 170 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 171 - "V2Controls.swift"
Cohesion: 0.12
Nodes (19): .mode, Bool, Configuration, Content, Value, View, Void, V2Confirmation (+11 more)

### Community 172 - "PromptCards.tsx"
Cohesion: 0.12
Nodes (23): PLAN_FEEDBACK_LIMIT, UserInputField, actionLabels, PlanApprovalCard(), PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues() (+15 more)

### Community 173 - "host-telemetry.ts"
Cohesion: 0.12
Nodes (25): aggregate, DiskSpaceSchema, HOST_TELEMETRY_INVALID_CLOSE_CODE, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema, HostMetrics (+17 more)

### Community 174 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 175 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (25): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), percentile() (+17 more)

### Community 176 - "dictation.ts"
Cohesion: 0.15
Nodes (23): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, exactArrayBuffer(), LiveDictationHostLimits, LiveDictationHostOptions, Phase, LiveDictationOptions (+15 more)

### Community 177 - "ManagerAttachment"
Cohesion: 0.15
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 178 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 179 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 180 - "use-markdown-document.ts"
Cohesion: 0.16
Nodes (19): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+11 more)

### Community 181 - "AdminResourceOwner"
Cohesion: 0.11
Nodes (18): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+10 more)

### Community 182 - "Focus"
Cohesion: 0.11
Nodes (19): Focus, oracle, search, session, side, Inspector, .body, .layout (+11 more)

### Community 183 - "OraclePose"
Cohesion: 0.10
Nodes (22): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+14 more)

### Community 184 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 185 - "ManagerProactiveCoordinator"
Cohesion: 0.20
Nodes (4): batchMessageId(), isTerminal(), lifecycles(), ManagerProactiveCoordinator

### Community 186 - "ActivityRow.tsx"
Cohesion: 0.21
Nodes (18): TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel() (+10 more)

### Community 187 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 188 - "ManagerSnapshot"
Cohesion: 0.11
Nodes (3): FakeManager, FakeManager, ManagerSnapshot

### Community 189 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 190 - "recovery-resend-durability.test.ts"
Cohesion: 0.11
Nodes (15): directories, disk, fixture(), gate(), gates, httpBoundary(), initialize(), PublicSessionValue (+7 more)

### Community 191 - "HostTelemetrySampler"
Cohesion: 0.12
Nodes (9): hubOptions(), prefixes, session, trusted, untrusted, HostTelemetrySampler, readingFixture(), HostMinuteAggregate (+1 more)

### Community 192 - "oracle-voice-assets.test.ts"
Cohesion: 0.13
Nodes (19): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+11 more)

### Community 193 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 194 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 195 - "ASRSpeech"
Cohesion: 0.14
Nodes (12): selectedSpeechSource(), ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale (+4 more)

### Community 196 - "SessionCategoryStore"
Cohesion: 0.24
Nodes (6): enableSchedulerTools(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 197 - "markdown-navigation.ts"
Cohesion: 0.17
Nodes (20): MarkdownImage(), navigateDocument(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource() (+12 more)

### Community 198 - "OracleConversation"
Cohesion: 0.13
Nodes (13): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, MacReplySpeaker, .body, Bool (+5 more)

### Community 199 - "OfflinePreview"
Cohesion: 0.12
Nodes (16): CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height, .name, .title (+8 more)

### Community 200 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 201 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 202 - "session-reply-durability.test.ts"
Cohesion: 0.15
Nodes (16): assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer (+8 more)

### Community 203 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (10): claude(), clearFixture(), copilot(), disk, event(), fixtures, holdOtherWrite(), releases (+2 more)

### Community 204 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 205 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 206 - "SideComposer"
Cohesion: 0.13
Nodes (17): .body, SideComposer, .canAsk, .compact, .p, .prompt, .space, .thread (+9 more)

### Community 207 - "TableGrid"
Cohesion: 0.18
Nodes (15): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Int, ProposedViewSize (+7 more)

### Community 208 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 209 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 210 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 211 - "transport.test.ts"
Cohesion: 0.15
Nodes (10): registerHostTelemetryRoutes(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, HostTelemetrySocket, empty, inventory (+2 more)

### Community 213 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 214 - "plan-approval.ts"
Cohesion: 0.17
Nodes (10): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PlanApproval, PlanApprovalAction (+2 more)

### Community 215 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 216 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 217 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 218 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 219 - "Receiver"
Cohesion: 0.15
Nodes (10): Anchor, NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session (+2 more)

### Community 220 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 221 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 222 - "HostSnapshot"
Cohesion: 0.16
Nodes (11): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit() (+3 more)

### Community 223 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 224 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 225 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 226 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 227 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), credential(), denyOnly (+8 more)

### Community 228 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 229 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 230 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 231 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 232 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 233 - "oracle-status.test.ts"
Cohesion: 0.21
Nodes (13): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+5 more)

### Community 234 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 235 - "session-transcript.ts"
Cohesion: 0.20
Nodes (13): TRANSCRIPT_CARRIED_LIMIT, prefetchCandidates(), carrySnapshotTranscripts(), holdsTranscript(), isRunning(), laterCopy(), mergeTranscriptWindow(), prependTranscriptPage() (+5 more)

### Community 236 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 237 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 238 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 239 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 240 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 241 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.14
Nodes (10): deliveredTextDigest(), composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued() (+2 more)

### Community 242 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 243 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 244 - "ActivityDetails.tsx"
Cohesion: 0.29
Nodes (13): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail() (+5 more)

### Community 245 - "EnvironmentValues"
Cohesion: 0.19
Nodes (11): AppearanceScope, EnvironmentValues, .appearanceValues, .v2Avatar, .v2Density, .v2Scheme, ColorScheme, Content (+3 more)

### Community 246 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 247 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 248 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 249 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 250 - "speech-model-archive.ts"
Cohesion: 0.22
Nodes (10): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+2 more)

### Community 251 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 252 - "pending-echo.ts"
Cohesion: 0.26
Nodes (10): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 254 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 255 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 256 - "dreamer-service.test.ts"
Cohesion: 0.15
Nodes (3): DreamerMemoryMetadataRecord, directories, enabledSettings()

### Community 257 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 258 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 259 - "ComputersDialog.tsx"
Cohesion: 0.24
Nodes (10): addComputer(), reconnectComputer(), replaceComputer(), ComputersBody(), reconnect(), remove(), submit(), submitReplacement() (+2 more)

### Community 260 - "Reply"
Cohesion: 0.30
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int

### Community 261 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 262 - "boundedText"
Cohesion: 0.27
Nodes (12): addActivity(), boundedText(), eventTask(), executionModeValue(), normalizeBackgroundTask(), normalizeBackgroundTaskStatus(), numberValue(), progressValue() (+4 more)

### Community 263 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 264 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (12): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+4 more)

### Community 265 - "requireValid"
Cohesion: 0.35
Nodes (11): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), publicPoint(), readProfile() (+3 more)

### Community 266 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 267 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 268 - "AppearancePreferences"
Cohesion: 0.29
Nodes (7): AppearancePreferences, .accent, .avatar, .density, URL, UserDefaults, UUID

### Community 269 - "LocalDocument"
Cohesion: 0.20
Nodes (7): LocalDocument, html, mermaid, Bool, LocalDocumentRendering, Bool, LocalDocumentRenderer

### Community 270 - "OracleMode"
Cohesion: 0.27
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 271 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 272 - "recently-closed.pw.ts"
Cohesion: 0.24
Nodes (8): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), row(), sessions()

### Community 273 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 274 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 276 - "session-knowledge-store.test.ts"
Cohesion: 0.20
Nodes (7): SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 277 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 278 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 279 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 280 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 281 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 282 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 283 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 284 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 285 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 286 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 287 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 288 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 289 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 290 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 291 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 292 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 293 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 294 - "recovery-context.ts"
Cohesion: 0.39
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 295 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 297 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 299 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 300 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 302 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 303 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 304 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 308 - "background-task-adapter.test.ts"
Cohesion: 0.40
Nodes (5): MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell()

### Community 310 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 311 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 312 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 313 - "Phase"
Cohesion: 0.40
Nodes (5): Phase, drawing, fallback, ready, waiting

### Community 315 - "manager-structured-memory-intent.ts"
Cohesion: 0.50
Nodes (3): hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

### Community 316 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 317 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 318 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2509 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2504 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4400 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **37 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `KnowledgeBrowser`, `OracleConversation`, `Origin`, `Hub`, `Binding`, `SentHistoryView`, `Preferences`, `DraftArchive`, `HubSchedule`, `VoiceDraft`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `AgentService` connect `AgentService` to `SessionStore`, `.takeInTranscript`, `SessionService`, `claude-agent-service.ts`, `multi-node.test.ts`, `.get`, `plan-approval.ts`, `session-directory.ts`, `UserInputReplyInput`, `.forkManagedSerialized`, `agent-service.ts`, `recovery-resend-durability.test.ts`, `agent-service.test.ts`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2509 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.01540864133263925 - nodes in this community are weakly interconnected._
- **Should `Workspace` be split into smaller, more focused modules?**
  _Cohesion score 0.02063876398016834 - nodes in this community are weakly interconnected._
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
