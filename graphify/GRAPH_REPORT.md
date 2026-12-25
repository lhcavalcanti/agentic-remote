# Agentic Remote - Graphify code map

Snapshot: `08fcf0d26a34dfd0880c45a1bd210d93e87dc0c5cd679fa0cbab942a879ee4db`

Source checkout: `7271b32aab5d0f0fd4ad5d803553b2e23dce152b`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1052 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1052 files · ~1,773,184 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15931 nodes · 46072 edges · 371 communities (319 shown, 34 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3403 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- AppWorkspace
- String
- Workspace
- PhoneModel
- KnowledgeBrowser
- api.ts
- workspace-fixtures.ts
- ReadingDocument
- SessionDetail
- react
- Hub
- App.tsx
- AgentService
- AgenticKit
- sessionKey
- ManagerAssistant.tsx
- ClaudeAgentService
- ManagedSession
- shared/settings-profile.ts
- contracts.ts
- HubSchedule
- oracle-voice-soak.ts
- agent-service.ts
- PhonePairing
- SessionService
- oracle-voice-child.ts
- hub-routes.ts
- .publish
- RemoteNodeClient
- BackgroundTaskSnapshot
- OracleVoiceCoordinator
- client.ts
- terminal-session.ts
- claude-agent-service.ts
- ManagerStore
- Composer
- app.ts
- VoiceAudioFrame
- oracle-voice-routes.ts
- manager-tools.ts
- .get
- Data
- oracle-voice.ts
- dreamer-store.ts
- TmuxTerminalSessionController
- pwa.ts
- agentic-remote-promotion-monitor
- ManagerMessage
- oracle-voice-benchmark.ts
- schedule-recurrence.ts
- CopilotSessionLike
- active-sessions.ts
- ManagerAgent
- transcription-models.ts
- tmux-test-helpers.ts
- workspace-browser.ts
- schedules.ts
- oracle-voice-integration.test.ts
- SpeechModelId
- session-knowledge-routes.test.ts
- Profile
- buildApp
- transcription-engine-config.ts
- CopilotClientLike
- Desk
- oracle-task-store.ts
- ScheduleRun
- tmux-socket-routing.test.ts
- FakeVoiceEngine
- agentic-remote
- FakeSessionService
- .withFormViewport
- ComposerActions.tsx
- recovery-resend-durability.test.ts
- Attachment
- terminal-startup-queue.test.ts
- manager-structured-memory-validation.ts
- parakeet-child.ts
- AdminComputer
- ManagerEvent
- dictation-routes.test.ts
- parakeet-worker.ts
- oracle-voice-worker.ts
- manager-agent.ts
- SchedulerStore
- speech-model-downloads.ts
- DeviceSpeech
- dreamer-service.ts
- normalizeKnowledgeRelativePath
- live-dictation-client.ts
- background-task-adapter.ts
- live-dictation-session.ts
- DreamerService
- use-live-dictation.ts
- PhoneUITests
- sampler.ts
- transcription-service.ts
- controls.tsx
- AgentProvider
- live-dictation-host.test.ts
- session-store.ts
- PanelLayout
- agent-service.test.ts
- dictation-routes.ts
- VoiceDraft
- ConnectedSweep
- BrowserLogin
- manager.ts
- agentic-remote-gate
- terminal-form-deadline.test.ts
- push-notification-service.ts
- terminal-session.test.ts
- shared/audio-owners.ts
- dreamer-progress.ts
- QueueRecoverySheet
- SchedulerDispatcher
- server/skill-settings.ts
- ASRAsset
- bundle
- notification-store.ts
- .reveal
- FileView
- ParakeetWorker
- VoicePlayback
- dependencies
- OracleDreamer.tsx
- shell.ts
- LocalDocumentRenderer
- KnowledgeStore
- live-dictation-host.ts
- manager-structured-memory.ts
- client.test.ts
- devDependencies
- oracle-voice-config.ts
- PushNotificationService
- session-knowledge-store.ts
- LocalDocumentRenderer
- agentic-remote-promotion-setup
- lib.rs
- notification-classifier.ts
- session-launcher.ts
- activity-runs.ts
- LoginIssue
- oracle-voice-routes.test.ts
- .handleSessionEvent
- full-gate.test.ts
- ReaderWindow
- config.rs
- manager-proactive-inbox.ts
- session-prefetch.ts
- ComposerEditor
- document-render.pw.ts
- cli-canary.ts
- alerts.test.ts
- SessionOrderStore
- NewPhoneSession
- HostTelemetrySampler
- oracle-voice-segments.ts
- sign-in-expired.pw.ts
- Input
- ScheduleWorktreeService
- session-patch-browser.ts
- host-telemetry.ts
- manager-structured-memory-search.ts
- send-matrix.integration.test.ts
- DialogFrame.tsx
- HubError
- oracle-voice-security.test.ts
- LocalSpeechModel
- dictation/capture.ts
- ASRDecoder
- Graphite
- session-categories.ts
- knowledge-tree.ts
- scripts
- use-markdown-document.ts
- ManagedAccess
- .toolHost
- session-category-routes.ts
- MermaidDiagram.tsx
- OraclePose
- manager-uploads.ts
- compilerOptions
- vite.config.ts
- ManagerStructuredMemoryStore
- speech-model-manager.test.ts
- terminal-approval-events.ts
- mermaid-viewer.pw.ts
- HubEvent
- oracle-voice-tickets.ts
- transcription-model-routes.test.ts
- user-input-form.ts
- notification-center.ts
- ChatMessage
- service.ts
- SessionCategoryStore
- session-reply-durability.test.ts
- session-store-providers.test.ts
- ProfileError
- compilerOptions
- projection-test-helpers.ts
- HostSnapshot
- LastOpenedSessionStore
- SessionKnowledgeStore
- transcription-model-routes.ts
- BackgroundTasksDialog.tsx
- ASRSpeech
- NSObject
- compilerOptions
- ManagerProactiveInbox
- OnlineRecognizer
- markdown-navigation.ts
- MessageTime.tsx
- compilerOptions
- Receiver
- phone-login.ts
- phone-login-issuer.test.ts
- compilerOptions
- .replyUserInputInternal
- ReaderWorkspace
- PhoneSystemBrowser
- scripts
- dreamer-schedule.ts
- oracle-status.test.ts
- HostMonitorView.test.tsx
- ManagerMemory
- phone-login-issuer.ts
- promotion-monitor.test.ts
- sent-message.ts
- BoundedQueue
- FixtureAudio
- live-dictation.pw.ts
- session-reorder.pw.ts
- session-latency-benchmark.ts
- session-knowledge-routes.ts
- registerSessionKnowledgeRoutes
- phone-login.test.ts
- pipeline.ts
- renderer.test.ts
- use-markdown-document.test.tsx
- ASRInventory
- oracle-dock.pw.ts
- closed-session-sweeper.ts
- closed-sessions.ts
- pipeline.test.tsx
- ASRSession
- fake-vad.ts
- package.json
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- theme-contrast.test.ts
- SidebarRows
- Tool
- Handler
- desktop.json
- background-task-stop.test.ts
- LargeSessionService
- session-scope.test.ts
- ActivityDetails.tsx
- BackgroundTasksDialog.test.tsx
- HubSafari
- .oxlintrc.json
- settings-local.json
- dreamer-service.test.ts
- .observe
- manager-proactive-inbox.test.ts
- push-routes.ts
- pending-echo.ts
- OracleConversation
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- ActivityRow.test.tsx
- html-preview.ts
- OracleMode
- TabSpeech
- push-notification-service.test.ts
- command-catalog-cache.test.ts
- isRecord
- .initialize
- notification-center.integration.test.ts
- SessionAdmissions
- MacReplySpeaker
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- static-files.ts
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- agent-service-event-projection.test.ts
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- ScheduleNotificationService
- session-category-routes.test.ts
- session-knowledge-store.test.ts
- bridge.rs
- UserInputFieldControl
- ASRSettings
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- transport.test.ts
- release-publication.test.ts
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- Appearance.swift
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- settings.ts
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- asr-bundle.sh
- Directory.Item
- promotion-setup.test.ts
- session-category-store.test.ts
- document-bundle.sh
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- version-policy.test.ts
- shared/activity-details.ts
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
3. `AgentService` - 371 edges
4. `SessionDetail` - 356 edges
5. `SessionStore` - 239 edges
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
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (371 total, 34 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (321): Additional, Binding, dismiss, .supportsHostHistory, Computer, .options, RuntimeChoice, RuntimeModel (+313 more)

### Community 1 - "AppWorkspace"
Cohesion: 0.02
Nodes (265): terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), submissionReceiptFromError(), AppWorkspace(), adoptConversationReplacement(), announceCategory(), announceForkOutcome() (+257 more)

### Community 2 - "String"
Cohesion: 0.02
Nodes (219): V2Accent, agentic, ember, ocean, rose, teal, violet, Multipart (+211 more)

### Community 3 - "Workspace"
Cohesion: 0.02
Nodes (152): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+144 more)

### Community 4 - "PhoneModel"
Cohesion: 0.02
Nodes (171): DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant, .debugDescription (+163 more)

### Community 5 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (147): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+139 more)

### Community 6 - "api.ts"
Cohesion: 0.02
Nodes (202): CategoryState, SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory, activateSession() (+194 more)

### Community 7 - "workspace-fixtures.ts"
Cohesion: 0.02
Nodes (145): scale, { values }, frame(), geometry, output, pageFor(), scratch, screenshot() (+137 more)

### Community 8 - "ReadingDocument"
Cohesion: 0.02
Nodes (160): LocalDocument, html, mermaid, AttributedString, Bool, Self, Block, Heading (+152 more)

### Community 9 - "SessionDetail"
Cohesion: 0.03
Nodes (73): complete(), event(), sessionWithLog(), start(), fixture(), TerminalDiscoveryError, connect(), createStore() (+65 more)

### Community 10 - "react"
Cohesion: 0.03
Nodes (125): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+117 more)

### Community 11 - "Hub"
Cohesion: 0.02
Nodes (120): Key, Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel (+112 more)

### Community 12 - "App.tsx"
Cohesion: 0.02
Nodes (157): eventReconnectDelay(), isManagerEvent(), extension(), sessionFileValidationError(), supportedExtensions, supportsSessionFile(), TRANSCRIPT_CARRIED_LIMIT, TRANSCRIPT_WINDOW (+149 more)

### Community 13 - "AgentService"
Cohesion: 0.04
Nodes (13): agentMode(), AgentService, isRuntimeReasoningEffort(), lifecycleRefusal(), restart(), relaunchRuntime(), removeCopilotSessionFiles(), RuntimeConfigurationError (+5 more)

### Community 14 - "AgenticKit"
Cohesion: 0.02
Nodes (65): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, PhoneLogin, AgenticRemoteApp (+57 more)

### Community 15 - "sessionKey"
Cohesion: 0.03
Nodes (130): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), DEFAULT_SESSION_PROVIDER, listClosedSessions(), cancelSelectedBackgroundTask(), deleteClosedSession(), handleDragEnd(), requestSessionClose() (+122 more)

### Community 16 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (114): automaticTurns(), event(), DICTATION_OWNER_CHANGED_MESSAGE, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents() (+106 more)

### Community 17 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (29): ClaudeAgentService, isClaudeAuthenticationError(), isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services (+21 more)

### Community 18 - "ManagedSession"
Cohesion: 0.04
Nodes (35): LegacyAudioOwners, ClientPresence, PRESENCE_TTL_MS, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), RemoteSessionListing (+27 more)

### Community 19 - "shared/settings-profile.ts"
Cohesion: 0.03
Nodes (90): initializeAudioOwners(), profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+82 more)

### Community 20 - "contracts.ts"
Cohesion: 0.04
Nodes (100): AgentServiceEvents, ClaudeAgentServiceEvents, directories, disk, awaitTermination(), LaunchCreations, apps, directories (+92 more)

### Community 21 - "HubSchedule"
Cohesion: 0.03
Nodes (87): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+79 more)

### Community 22 - "oracle-voice-soak.ts"
Cohesion: 0.03
Nodes (54): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+46 more)

### Community 23 - "agent-service.ts"
Cohesion: 0.02
Nodes (110): AcceptedSdkReply, ActivePrompt, ActivityToolStart, ansiSequence, commandShortcut(), ContextTier, createContextEstimate(), createRuntimeTracker() (+102 more)

### Community 24 - "PhonePairing"
Cohesion: 0.03
Nodes (91): PhoneLoginKeys, .body, FollowLatest, .latest, Content, ScrollViewProxy, Turn, .author (+83 more)

### Community 25 - "SessionService"
Cohesion: 0.03
Nodes (19): updateComputerForLaunchIdentity(), registerNodeRoutes(), owns(), ProviderSessionService, apps, directories, directory(), obstructUploads() (+11 more)

### Community 26 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (59): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+51 more)

### Community 27 - "hub-routes.ts"
Cohesion: 0.02
Nodes (105): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), outdatedNode(), keepEventSocketAlive(), pairedNode() (+97 more)

### Community 28 - ".publish"
Cohesion: 0.04
Nodes (41): backgroundShellsEvidence(), contextChangedInEvents(), createPendingUserInputTracker(), foregroundCompletedSince(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isEmptyResponseNotice(), isForegroundCompletionEvent() (+33 more)

### Community 29 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (36): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+28 more)

### Community 30 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (54): WorkspaceFixtureOptions, SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+46 more)

### Community 31 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (31): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+23 more)

### Community 32 - "client.ts"
Cohesion: 0.05
Nodes (39): SocketMessage, connect(), Inbox, rawBuffer(), VoiceServerControl, getOracleVoiceCapabilities(), captureClientError(), clientError() (+31 more)

### Community 33 - "terminal-session.ts"
Cohesion: 0.03
Nodes (98): TerminalPlanDelivery, composer(), processAdapter, BackgroundShellsEvidence, boxedComposerFrame(), busyRowStatus(), captureTerminal(), COMPOSER_PLACEHOLDERS (+90 more)

### Community 34 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (70): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+62 more)

### Community 35 - "ManagerStore"
Cohesion: 0.05
Nodes (41): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+33 more)

### Community 36 - "Composer"
Cohesion: 0.03
Nodes (75): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+67 more)

### Community 37 - "app.ts"
Cohesion: 0.03
Nodes (65): BuildAppOptions, ClaudeSdk, FileUploadError, registerFileUploadRoutes(), SessionParams, phases, port, LiveDictationEngine (+57 more)

### Community 38 - "VoiceAudioFrame"
Cohesion: 0.04
Nodes (33): QueuedAudio, BrowserCaptureOptions, AudioReservation, VoiceAudioFrame, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError() (+25 more)

### Community 39 - "oracle-voice-routes.ts"
Cohesion: 0.05
Nodes (50): nodeVoiceCapabilities(), sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes() (+42 more)

### Community 40 - "manager-tools.ts"
Cohesion: 0.04
Nodes (48): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+40 more)

### Community 41 - ".get"
Cohesion: 0.06
Nodes (14): isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalAnswerRefused(), terminalComposerUnreadable(), storedProvider(), preparePrompt(), queueConflict() (+6 more)

### Community 42 - "Data"
Cohesion: 0.04
Nodes (55): TunnelProvider, entra, github, .name, DraftArchive, .directory, Entry, Envelope (+47 more)

### Community 43 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (57): config, VoiceBackendDisconnectCause, VoiceBackendOutput, VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions, closeReason() (+49 more)

### Community 44 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (48): publicSnapshot(), assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+40 more)

### Community 45 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (36): afterExit(), awaitingRelaunch(), backgroundShellsAllow(), captureForReplacement(), capturePane(), composerHoldsText(), composerText(), configuredRuntime() (+28 more)

### Community 46 - "pwa.ts"
Cohesion: 0.06
Nodes (73): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), revokePushDevice() (+65 more)

### Community 47 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 48 - "ManagerMessage"
Cohesion: 0.04
Nodes (17): beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeManager, FakeVoiceBackend, FakeVoiceController, FakeVoiceState (+9 more)

### Community 49 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (61): execFileAsync, RealVoiceState, batchText(), Clip, dictate(), editsFor(), fixtureDirectory, listen() (+53 more)

### Community 50 - "schedule-recurrence.ts"
Cohesion: 0.05
Nodes (67): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), scheduleProposalSummary() (+59 more)

### Community 51 - "CopilotSessionLike"
Cohesion: 0.04
Nodes (44): CopilotSessionLike, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery() (+36 more)

### Community 52 - "active-sessions.ts"
Cohesion: 0.05
Nodes (58): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+50 more)

### Community 53 - "ManagerAgent"
Cohesion: 0.08
Nodes (12): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), TurnError, uniqueManagerSessionRefs() (+4 more)

### Community 54 - "transcription-models.ts"
Cohesion: 0.04
Nodes (62): TranscriptionModelsSource, FakeModels, BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema (+54 more)

### Community 55 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (64): startAgentAfterClear(), exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens (+56 more)

### Community 56 - "workspace-browser.ts"
Cohesion: 0.06
Nodes (54): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+46 more)

### Community 57 - "schedules.ts"
Cohesion: 0.05
Nodes (66): ScheduleAttentionSession, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+58 more)

### Community 58 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (35): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+27 more)

### Community 59 - "SpeechModelId"
Cohesion: 0.06
Nodes (38): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+30 more)

### Community 60 - "session-knowledge-routes.test.ts"
Cohesion: 0.04
Nodes (38): ServerRole, conversation, directories, hub, transcription, connections, fixture(), managers (+30 more)

### Community 61 - "Profile"
Cohesion: 0.04
Nodes (48): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+40 more)

### Community 62 - "buildApp"
Cohesion: 0.05
Nodes (35): apps, directories, buildApp(), errorStatusCode(), directories, runtimes, trusted, ManagerSdkClient (+27 more)

### Community 63 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (51): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+43 more)

### Community 64 - "CopilotClientLike"
Cohesion: 0.03
Nodes (24): CopilotClientLike, fixture(), holdProbe(), fixtures, gate(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+16 more)

### Community 65 - "Desk"
Cohesion: 0.05
Nodes (46): .body, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown, .messageField (+38 more)

### Community 66 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (43): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+35 more)

### Community 67 - "ScheduleRun"
Cohesion: 0.08
Nodes (30): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, NoopScheduleLauncher, ScheduleLauncher (+22 more)

### Community 68 - "tmux-socket-routing.test.ts"
Cohesion: 0.05
Nodes (44): listSocketPanePids(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoots, Fixture, sandboxMenu (+36 more)

### Community 69 - "FakeVoiceEngine"
Cohesion: 0.05
Nodes (26): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceSttEngine, VoiceTtsEngine, VoiceUtteranceAudioFrame, BlockingCancelEngine (+18 more)

### Community 70 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 71 - "FakeSessionService"
Cohesion: 0.05
Nodes (15): FakeSessionService, RelaunchRuntime, compactTokens(), contextSizeLabel(), ContextTier, AgentMode, RuntimeModelOption, defaultForkTitle() (+7 more)

### Community 72 - ".withFormViewport"
Cohesion: 0.08
Nodes (54): activeBottomFrame(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusWitnessed(), containsCopiedInteractiveFrame(), desktopInstallPromptIdentity(), findTerminalWrappedText() (+46 more)

### Community 73 - "ComposerActions.tsx"
Cohesion: 0.06
Nodes (30): families, modelFamily, shortModelName(), repositoryModels, AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages() (+22 more)

### Community 74 - "recovery-resend-durability.test.ts"
Cohesion: 0.04
Nodes (45): directories, directories, disk, fixture(), gate(), gates, initialize(), PublicSessionValue (+37 more)

### Community 75 - "Attachment"
Cohesion: 0.07
Nodes (40): Attachment, Bool, Int, Self, URL, ImageUse, paste, thumbnail (+32 more)

### Community 76 - "terminal-startup-queue.test.ts"
Cohesion: 0.05
Nodes (47): directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services, appendLines() (+39 more)

### Community 77 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 78 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (39): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+31 more)

### Community 79 - "AdminComputer"
Cohesion: 0.07
Nodes (34): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+26 more)

### Community 80 - "ManagerEvent"
Cohesion: 0.07
Nodes (17): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, ProactiveManager, SessionLifecycle (+9 more)

### Community 81 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (34): apps, connect(), Inbox, open(), other, pair(), rawText(), requestJson() (+26 more)

### Community 82 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (30): ENVIRONMENT, InstantChild, ParakeetChildOptions, meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, pcm16WavToFloat32(), splitForDecode(), STREAMING_TRANSCRIPTION_FACTOR (+22 more)

### Community 83 - "oracle-voice-worker.ts"
Cohesion: 0.08
Nodes (24): benchmarkGroup(), ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), exactKeys(), isCancelledEvent() (+16 more)

### Community 84 - "manager-agent.ts"
Cohesion: 0.07
Nodes (47): DreamerProgressEntry, DreamerProgressView, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, messagePriority() (+39 more)

### Community 85 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), SchedulerStore, snapshotDigest(), ScheduleProposal (+3 more)

### Community 86 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 87 - "DeviceSpeech"
Cohesion: 0.06
Nodes (41): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+33 more)

### Community 88 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (46): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+38 more)

### Community 89 - "normalizeKnowledgeRelativePath"
Cohesion: 0.06
Nodes (41): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+33 more)

### Community 90 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (20): DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_PROTOCOL, DictationClientMessage, PcmCapture, cancelled(), ClientDeps, ClientState (+12 more)

### Community 91 - "background-task-adapter.ts"
Cohesion: 0.11
Nodes (54): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, CopilotTasksApi (+46 more)

### Community 92 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 93 - "DreamerService"
Cohesion: 0.11
Nodes (15): boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), safeRunError(), unavailableSnapshot(), uniqueSessionRefs() (+7 more)

### Community 94 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (31): DictationCapabilities, caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan (+23 more)

### Community 95 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 96 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 97 - "transcription-service.ts"
Cohesion: 0.06
Nodes (32): ParakeetDecoder, ParakeetSpeechEngine, TRANSCRIPTION_TIMEOUT_MS, CommandOptions, CommandResult, CommandRunner, defaultCommandRunner(), elapsedMs() (+24 more)

### Community 98 - "controls.tsx"
Cohesion: 0.07
Nodes (47): appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding(), bindingLabel() (+39 more)

### Community 99 - "AgentProvider"
Cohesion: 0.05
Nodes (35): TerminalPermissionReplyState, Seen, PersistedCursor, NotificationCursor, Row, apps, dataDirectory(), directories (+27 more)

### Community 100 - "live-dictation-host.test.ts"
Cohesion: 0.07
Nodes (27): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngineState (+19 more)

### Community 101 - "session-store.ts"
Cohesion: 0.07
Nodes (39): idleDaysSchema, mergeSessionRetention(), sessionRetentionPatchSchema, sessionRetentionSchema, cloneSessionWindow(), emptyRetirements, interruptionMessage(), isSameInterruption() (+31 more)

### Community 102 - "PanelLayout"
Cohesion: 0.07
Nodes (37): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+29 more)

### Community 103 - "agent-service.test.ts"
Cohesion: 0.07
Nodes (24): terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, externalTerminalService(), FakeCopilotClient (+16 more)

### Community 104 - "dictation-routes.ts"
Cohesion: 0.09
Nodes (29): DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext (+21 more)

### Community 105 - "VoiceDraft"
Cohesion: 0.10
Nodes (29): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+21 more)

### Community 106 - "ConnectedSweep"
Cohesion: 0.17
Nodes (18): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, Bool, CGFloat (+10 more)

### Community 107 - "BrowserLogin"
Cohesion: 0.07
Nodes (31): PreviewPanel, .canBecomeKey, .canBecomeMain, AccessBrowser, .waiting, async, Bool, CheckedContinuation (+23 more)

### Community 108 - "manager.ts"
Cohesion: 0.07
Nodes (31): CreationRuntime, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams (+23 more)

### Community 109 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 110 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 111 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 112 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (37): prepare(), composerHoldsOtherText(), composerTookPaste(), occurrences(), paneEvidenceCount(), paneShowsText(), parseTerminalUpdateNotice(), pasteCouldCollapse() (+29 more)

### Community 113 - "shared/audio-owners.ts"
Cohesion: 0.08
Nodes (27): collect(), DelegatedTranscriptionService, namesComputer(), oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+19 more)

### Community 114 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 115 - "QueueRecoverySheet"
Cohesion: 0.06
Nodes (38): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, ChatNotice (+30 more)

### Community 116 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (5): session(), SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 117 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 118 - "ASRAsset"
Cohesion: 0.10
Nodes (25): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+17 more)

### Community 119 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 120 - "notification-store.ts"
Cohesion: 0.08
Nodes (24): start(), booleanQuery, filters, params, registerNotificationRoutes(), cursorSchema, durableState(), emptyState() (+16 more)

### Community 121 - ".reveal"
Cohesion: 0.07
Nodes (9): Notification, AppDelegate, NSMenu, URL, ResizeSweep, Bool, Int, NSApplication (+1 more)

### Community 122 - "FileView"
Cohesion: 0.07
Nodes (33): CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height, .name, .title (+25 more)

### Community 123 - "ParakeetWorker"
Cohesion: 0.10
Nodes (15): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+7 more)

### Community 124 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 125 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 126 - "OracleDreamer.tsx"
Cohesion: 0.10
Nodes (29): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+21 more)

### Community 127 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 128 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (29): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+21 more)

### Community 129 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 130 - "live-dictation-host.ts"
Cohesion: 0.11
Nodes (15): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHost (+7 more)

### Community 131 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (32): benchmarkState(), now(), openFixture(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord() (+24 more)

### Community 132 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 133 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 134 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 135 - "PushNotificationService"
Cohesion: 0.11
Nodes (7): genericPayload(), OracleEventSource, PushNotificationService, scoped(), hub(), NotificationCategory, NotificationPayload

### Community 136 - "session-knowledge-store.ts"
Cohesion: 0.06
Nodes (29): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+21 more)

### Community 137 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+20 more)

### Community 138 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 139 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 140 - "notification-classifier.ts"
Cohesion: 0.12
Nodes (28): attentionClosed(), attentionSeed(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_COOLDOWN_MS, HOST_ALERT_MEMORY_DURATION_MS, notificationIdentity() (+20 more)

### Community 141 - "session-launcher.ts"
Cohesion: 0.08
Nodes (18): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLaunchInput (+10 more)

### Community 142 - "activity-runs.ts"
Cohesion: 0.14
Nodes (29): ActivityFocusHandoff, activityKindFromMessage(), activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+21 more)

### Community 143 - "LoginIssue"
Cohesion: 0.08
Nodes (30): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+22 more)

### Community 144 - "oracle-voice-routes.test.ts"
Cohesion: 0.07
Nodes (17): ActiveBackendSession, exactArrayBuffer(), rawDataBuffer(), rawDataByteLength(), receiveNodeVoiceMessage(), ObservedLocalVoiceBackend, openApps, openSockets (+9 more)

### Community 145 - ".handleSessionEvent"
Cohesion: 0.12
Nodes (32): activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind(), activityResult(), CALL_ENDING_FAILURES (+24 more)

### Community 146 - "full-gate.test.ts"
Cohesion: 0.09
Nodes (22): Flight, Reply, Any, CheckedContinuation, Error, Int, calls(), failCloneAllocation() (+14 more)

### Community 147 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 148 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 149 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 150 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (23): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, readsPassively() (+15 more)

### Community 151 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 152 - "document-render.pw.ts"
Cohesion: 0.09
Nodes (17): assertConversation(), assertLayout(), capture(), desktop(), documentHeading(), expect, openGuide(), phone() (+9 more)

### Community 153 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 154 - "alerts.test.ts"
Cohesion: 0.12
Nodes (11): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), NotificationCenterService (+3 more)

### Community 155 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 156 - "NewPhoneSession"
Cohesion: 0.07
Nodes (27): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, opened, oracle, roster (+19 more)

### Community 157 - "HostTelemetrySampler"
Cohesion: 0.11
Nodes (12): hubOptions(), prefixes, session, trusted, untrusted, HostTelemetrySampler, HostTelemetryService, readingFixture() (+4 more)

### Community 158 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 159 - "sign-in-expired.pw.ts"
Cohesion: 0.09
Nodes (19): Metrics, CGFloat, CGRect, CGSize, Int, ProposedViewSize, Subviews, TableGrid (+11 more)

### Community 160 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 161 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): configuredScheduleWorktreeRoots(), execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node() (+7 more)

### Community 162 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (28): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+20 more)

### Community 163 - "host-telemetry.ts"
Cohesion: 0.11
Nodes (27): emit(), aggregate, DiskSpaceSchema, HOST_TELEMETRY_CAPABILITY_VERSION, HOST_TELEMETRY_INVALID_CLOSE_CODE, HostHistorySchema, HostInfoSchema, HostMetricAggregate (+19 more)

### Community 164 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (25): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+17 more)

### Community 165 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (26): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+18 more)

### Community 166 - "DialogFrame.tsx"
Cohesion: 0.11
Nodes (22): fillStatusRow(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners (+14 more)

### Community 167 - "HubError"
Cohesion: 0.07
Nodes (29): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+21 more)

### Community 168 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (15): FakeVoiceEngineCall, apps, config, configFixture(), createManager(), issueTicket(), localRuntime(), otherAllowed (+7 more)

### Community 169 - "LocalSpeechModel"
Cohesion: 0.09
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 170 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 171 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 172 - "Graphite"
Cohesion: 0.08
Nodes (26): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+18 more)

### Community 173 - "session-categories.ts"
Cohesion: 0.18
Nodes (23): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+15 more)

### Community 174 - "knowledge-tree.ts"
Cohesion: 0.13
Nodes (24): WorkspaceEntry, cancelKnowledgeRestore(), collapseKnowledgeTree(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder(), openKnowledgeFolder() (+16 more)

### Community 175 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 176 - "use-markdown-document.ts"
Cohesion: 0.15
Nodes (20): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+12 more)

### Community 177 - "ManagedAccess"
Cohesion: 0.18
Nodes (13): Grant, ManagedAccess, ManagedAuthorization, Server, Bool, Error, HTTPURLResponse, ManagedBrowser (+5 more)

### Community 178 - ".toolHost"
Cohesion: 0.12
Nodes (4): ManagerHub, hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

### Community 179 - "session-category-routes.ts"
Cohesion: 0.10
Nodes (17): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+9 more)

### Community 180 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 181 - "OraclePose"
Cohesion: 0.10
Nodes (22): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+14 more)

### Community 182 - "manager-uploads.ts"
Cohesion: 0.16
Nodes (13): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+5 more)

### Community 183 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 184 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 185 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 186 - "speech-model-manager.test.ts"
Cohesion: 0.13
Nodes (12): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, LocalTranscriptionModelsOptions, SpeechWorker, dataDirectory(), decodeWith() (+4 more)

### Community 187 - "terminal-approval-events.ts"
Cohesion: 0.13
Nodes (21): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+13 more)

### Community 188 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (16): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+8 more)

### Community 189 - "HubEvent"
Cohesion: 0.11
Nodes (9): ComputerManagerEvents, NotificationRecorder, HubEventSource, input(), now, run(), HubEvent, ScheduleRunNotification (+1 more)

### Community 190 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 191 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 192 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 193 - "notification-center.ts"
Cohesion: 0.18
Nodes (16): defaultNotificationKindPreference, NotificationKind, NotificationKindPreference, NotificationRecord, NotificationsChanged, NotificationSeverity, NotificationGroup, notificationGroups() (+8 more)

### Community 194 - "ChatMessage"
Cohesion: 0.12
Nodes (16): TranscriptBuilder, StoredSession, ChatMessage, TranscriptWindow, activityFoldOpen(), activityLayout, ActivityNode, itemCovering() (+8 more)

### Community 195 - "service.ts"
Cohesion: 0.16
Nodes (9): HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget, HostTelemetrySocket, HOST_TELEMETRY_INVALID_CODE (+1 more)

### Community 196 - "SessionCategoryStore"
Cohesion: 0.26
Nodes (5): key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 197 - "session-reply-durability.test.ts"
Cohesion: 0.15
Nodes (17): assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer (+9 more)

### Community 198 - "session-store-providers.test.ts"
Cohesion: 0.12
Nodes (11): claude(), clearFixture(), copilot(), disk, event(), fixture(), fixtures, releases (+3 more)

### Community 199 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 200 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 201 - "projection-test-helpers.ts"
Cohesion: 0.14
Nodes (15): sessionLog(), BackgroundTaskEventOptions, BackgroundTaskProjector, backgroundTasksFromEvents(), MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent() (+7 more)

### Community 202 - "HostSnapshot"
Cohesion: 0.14
Nodes (14): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HOST_TELEMETRY_MAX_QUEUE_BYTES (+6 more)

### Community 203 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 204 - "SessionKnowledgeStore"
Cohesion: 0.24
Nodes (3): bindingKey(), SessionKnowledgeStore, SessionKnowledgeBinding

### Community 205 - "transcription-model-routes.ts"
Cohesion: 0.19
Nodes (13): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+5 more)

### Community 206 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 207 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 208 - "NSObject"
Cohesion: 0.13
Nodes (15): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Listener, LoginService, PromptLoopback (+7 more)

### Community 209 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 210 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 211 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 212 - "markdown-navigation.ts"
Cohesion: 0.19
Nodes (18): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+10 more)

### Community 213 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 214 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 215 - "Receiver"
Cohesion: 0.15
Nodes (10): Anchor, NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session (+2 more)

### Community 216 - "phone-login.ts"
Cohesion: 0.11
Nodes (14): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+6 more)

### Community 217 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 218 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 219 - ".replyUserInputInternal"
Cohesion: 0.22
Nodes (4): isUncertainDelivery(), persistedFormAnswer(), terminalRefusedText(), TerminalFormReplyError

### Community 220 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 221 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 222 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 223 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 224 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 225 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 226 - "ManagerMemory"
Cohesion: 0.22
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 227 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+8 more)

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

### Community 232 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 233 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 234 - "session-latency-benchmark.ts"
Cohesion: 0.24
Nodes (16): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+8 more)

### Community 235 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 236 - "registerSessionKnowledgeRoutes"
Cohesion: 0.24
Nodes (13): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+5 more)

### Community 237 - "phone-login.test.ts"
Cohesion: 0.15
Nodes (11): PhoneLoginLiveness, PhoneLoginTrace, registerPhoneLogin(), seal(), tagged(), fixture(), keyPair(), point() (+3 more)

### Community 238 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 239 - "renderer.test.ts"
Cohesion: 0.16
Nodes (8): render, scope, createWorkerRenderer(), RendererWorker, FakeWorker, startWorkers(), handleRenderRequest(), RenderRequest

### Community 240 - "use-markdown-document.test.tsx"
Cohesion: 0.16
Nodes (8): DocumentRenderEvent, RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, synchronousRenderer, components, Reader(), show()

### Community 241 - "ASRInventory"
Cohesion: 0.21
Nodes (9): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+1 more)

### Community 242 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 243 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 244 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 245 - "pipeline.test.tsx"
Cohesion: 0.18
Nodes (10): components, drawn(), drawnPage(), fixtures, html(), today(), wholePage(), rehypeDocumentHeadings() (+2 more)

### Community 246 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 247 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 248 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 249 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 250 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 251 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 252 - "SidebarRows"
Cohesion: 0.22
Nodes (12): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+4 more)

### Community 253 - "Tool"
Cohesion: 0.14
Nodes (14): Tool, archive, clear, close, delete, fork, .id, queue (+6 more)

### Community 254 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 255 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 256 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 258 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 259 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 260 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 261 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 262 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 263 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 264 - "dreamer-service.test.ts"
Cohesion: 0.15
Nodes (3): DreamerMemoryMetadataRecord, directories, enabledSettings()

### Community 265 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 266 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 267 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 268 - "pending-echo.ts"
Cohesion: 0.28
Nodes (9): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes(), sameText() (+1 more)

### Community 269 - "OracleConversation"
Cohesion: 0.23
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 270 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 271 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 272 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 273 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 274 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 275 - "OracleMode"
Cohesion: 0.27
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 276 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 277 - "push-notification-service.test.ts"
Cohesion: 0.20
Nodes (7): RFC-8030, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture(), NotificationScope

### Community 278 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 279 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 280 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 281 - "notification-center.integration.test.ts"
Cohesion: 0.20
Nodes (7): center(), directories, directory(), hub(), now, runtimes, trusted

### Community 283 - "MacReplySpeaker"
Cohesion: 0.31
Nodes (7): MacReplySpeaker, .body, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 284 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 285 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 286 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 287 - "static-files.ts"
Cohesion: 0.27
Nodes (6): RFC-9110, AcceptedEncodings, FILE_HEADERS, isApiPath(), isAppleTouchIconProbe(), registerStaticFiles()

### Community 288 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 289 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 290 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 291 - "agent-service-event-projection.test.ts"
Cohesion: 0.29
Nodes (8): at(), directories, finish(), launch(), projected(), services, syncSessionTranscript(), terminalService()

### Community 292 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 293 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 294 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 295 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 296 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 298 - "session-category-routes.test.ts"
Cohesion: 0.25
Nodes (6): directories, fakeManager(), host, hub(), members(), startHub()

### Community 299 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 300 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 301 - "UserInputFieldControl"
Cohesion: 0.47
Nodes (9): characterLimitHint(), UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection() (+1 more)

### Community 302 - "ASRSettings"
Cohesion: 0.25
Nodes (7): Action, ASRSettings, .locked, .muted, Bool, Color, Int64

### Community 303 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 304 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 305 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 306 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 307 - "transport.test.ts"
Cohesion: 0.29
Nodes (4): empty, inventory, listen(), pair()

### Community 308 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 310 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 311 - "Appearance.swift"
Cohesion: 0.38
Nodes (4): AppearanceScope, Content, View, View

### Community 312 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 314 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 315 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 317 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 318 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 319 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 323 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 324 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 325 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 326 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 327 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2500 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2495 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4385 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **34 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `View`, `String`, `Composer`, `KnowledgeBrowser`, `PhoneModel`, `VoiceDraft`, `Data`, `Hub`, `OracleConversation`, `AdminComputer`, `QueueRecoverySheet`, `HubSchedule`, `PhonePairing`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `String` to `View`, `KnowledgeBrowser`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `View`, `String`, `Workspace`, `Profile`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2500 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.011177977855614847 - nodes in this community are weakly interconnected._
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
