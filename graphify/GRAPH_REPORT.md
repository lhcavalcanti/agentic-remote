# Agentic Remote - Graphify code map

Snapshot: `62b5623883df7786212fa4be9dd8392c02f964a6e57b30c88e5ae91e1c01fe4c`

Source checkout: `e8f23dfd6d8b1405a5d76d01ea900201a84b7d53`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1038 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1038 files · ~1,722,338 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15751 nodes · 45529 edges · 390 communities (333 shown, 39 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3379 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- String
- Workspace
- AppWorkspace
- PhoneModel
- AgentService
- api.ts
- KnowledgeBrowser
- Origin
- App.tsx
- Hub
- remote-node-client.ts
- SessionNavigation.tsx
- oracle-voice-worker.ts
- SessionDetail
- AgenticKit
- app.ts
- ClaudeAgentService
- Preferences
- ManagerAssistant.tsx
- oracle-voice-routes.ts
- ManagedSession
- .takeInTranscript
- manager-structured-memory-validation.ts
- SessionService
- HubSchedule
- contracts.ts
- VoiceAudioFrame
- oracle-voice-child.ts
- Binding
- terminal-session.ts
- hub-routes.ts
- react
- agent-service.ts
- client.ts
- AdminComputer
- claude-agent-service.ts
- manager-tools.ts
- oracle-voice-integration.test.ts
- ManagerStore
- sections.tsx
- oracle-voice-soak.ts
- session-store.ts
- pwa.ts
- oracle-voice.ts
- SpeechModelId
- OracleVoiceCoordinator
- agentic-remote-promotion-monitor
- ManagerAgent
- session-resources.ts
- active-sessions.ts
- manager-agent.ts
- session-store-providers.test.ts
- .sendAdmittedWithBackend
- CopilotSessionLike
- transcription-service.ts
- live-dictation-session.ts
- tmux-test-helpers.ts
- NewSessionDialog.tsx
- dictation-routes.test.ts
- BackgroundTaskSnapshot
- use-live-dictation.ts
- .sendInternal
- Profile
- ui-locks.pw.ts
- oracle-task-store.ts
- session-knowledge-routes.test.ts
- dreamer-service.ts
- fake-voice.ts
- shared/audio-owners.ts
- agent-service.test.ts
- parakeet-child.ts
- agentic-remote
- transcription-engine-config.ts
- speech-model-downloads.ts
- Data
- Composer
- AdminResourceOwner
- ASRAsset
- TmuxTerminalSessionController
- oracle-voice-benchmark.ts
- live-dictation-client.ts
- Desk
- PhoneUITests
- ConnectedSweep
- transcript-window.ts
- background-task-adapter.ts
- SchedulerStore
- PanelLayout
- terminal-startup-queue.test.ts
- schedules.ts
- session-prefetch.ts
- workspace-fixtures.ts
- dictation.ts
- ManagerStructuredMemoryStore
- transcription-models.ts
- agentic-remote-gate
- setupWorkspaceFixture
- execTmux
- VoiceDraft
- dreamer-progress.ts
- push-notification-service.ts
- session-category-routes.test.ts
- LocalDocument
- DreamerService
- OracleDreamer.tsx
- SchedulerDispatcher
- transcription-model-routes.test.ts
- terminal-session.test.ts
- normalizeKnowledgeRelativePath
- bundle
- notification-center-service.ts
- ComposerActions.tsx
- dreamer-planner.ts
- FakeSessionService
- manager.ts
- parakeet-worker.ts
- KnowledgeStore
- VoicePlayback
- dependencies
- transcription-service.test.ts
- DreamerStore
- dictation/capture.ts
- shared/settings-profile.ts
- ScheduleForm.tsx
- shell.ts
- LocalDocumentRenderer
- session-launcher.ts
- schedule-recurrence.ts
- devDependencies
- dictation-routes.ts
- manager-context.ts
- DeviceSpeech
- LocalDocumentRenderer
- agentic-remote-promotion-setup
- ParakeetWorker
- HubEvent
- manager-routes.ts
- PushNotificationService
- lib.rs
- tmux-socket-routing.test.ts
- pipeline.test.tsx
- LoginIssue
- notification-classifier.ts
- full-gate.test.ts
- ReaderWindow
- config.rs
- manager-proactive-coordinator.ts
- manager-proactive-inbox.ts
- pipeline.ts
- ComposerEditor
- ScheduleWorktreeService
- BrowserLogin
- cli-canary.ts
- schedule-proposals.ts
- ComposerTransfer
- oracle-voice-security.test.ts
- oracle-voice-segments.ts
- Input
- ManagerSnapshot
- server/skill-settings.ts
- PromptCards.tsx
- sampler.ts
- send-matrix.integration.test.ts
- session-knowledge-store.ts
- HubError
- LocalSpeechModel
- SettingsProfileSnapshot
- capture-workspace.ts
- session-patch-browser.ts
- dreamer-service.test.ts
- reader.ts
- knowledge-tree.ts
- activity-runs.ts
- ASRDecoder
- ManagedAccess
- Graphite
- phone-login-issuer.ts
- session-categories.ts
- workspace-browser.ts
- scripts
- SettingsProfileClient
- ASRInventory
- ManagerAttachment
- ScheduleRun
- terminal-form-deadline.test.ts
- session-directory.ts
- scheduler.test.ts
- session-reply-durability.test.ts
- notification-center.ts
- compilerOptions
- phone-login.ts
- SessionCategoryStore
- session-resource-clear.test.ts
- host-telemetry.ts
- HubSignal
- live-dictation-benchmark.ts
- vite.config.ts
- oracle-voice-tickets.ts
- ActivityRow.tsx
- transport.test.ts
- use-session-categories.ts
- user-input-form.ts
- ProfileError
- .reveal
- .chooseProfile
- compilerOptions
- oracle-status.test.ts
- LastOpenedSessionStore
- SessionKnowledgeStore
- BackgroundTasksDialog.tsx
- ActivityDetails.tsx
- markdown-navigation.ts
- ASRSpeech
- NSObject
- sign-in-expired.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- background-task-stop.test.ts
- .toolHost
- ManagerProactiveInbox
- session-category-routes.ts
- OnlineRecognizer
- HostMonitorView.test.tsx
- MessageTime.tsx
- compilerOptions
- AppDelegate
- session-categories.pw.ts
- compilerOptions
- HostTelemetrySampler
- ManagerMemory
- ReaderWorkspace
- PhoneSystemBrowser
- scripts
- dreamer-schedule.ts
- promotion-monitor.test.ts
- PreviewFeaturesSettings.test.tsx
- BoundedQueue
- FixtureAudio
- live-dictation.pw.ts
- session-reorder.pw.ts
- session-latency-benchmark.ts
- renderer.test.ts
- oracle-dock.pw.ts
- session-unread.pw.ts
- DeferredSession
- closed-session-sweeper.ts
- closed-sessions.ts
- QueueRecoverySheet
- ASRSession
- fake-vad.ts
- package.json
- projection-test-helpers.ts
- registerSessionKnowledgeRoutes
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- session-knowledge-routes.ts
- theme-contrast.test.ts
- SidebarRows
- AccessBrowser
- ComposerInput
- Handler
- check-workspace-review-regressions.ts
- desktop.json
- ChatMessage
- service.ts
- LargeSessionService
- session-scope.test.ts
- BackgroundTasksDialog.test.tsx
- pending-echo.ts
- HubSafari
- .oxlintrc.json
- settings-local.json
- .observe
- manager-proactive-inbox.test.ts
- push-routes.ts
- session-prefetch.test.ts
- OracleMode
- DocumentSurface
- fixture.py
- recently-closed.pw.ts
- phone-login.test.ts
- html-preview.ts
- settings-profile.test.ts
- OracleConversation
- TableGrid
- TabSpeech
- document-render.pw.ts
- settings-profile-routes.ts
- isRecord
- notification-center.integration.test.ts
- ScheduleNotificationService
- isWithin
- tmux-errors.test.ts
- ActivityRow.test.tsx
- sent-message.ts
- CompositionHost
- MacReplySpeaker
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- .persist
- terminal-approval-events.ts
- .transport
- Browser
- HostSnapshot
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-knowledge-store.test.ts
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- LiveDictationHost
- release-publication.test.ts
- workspace-browser.test.ts
- UserInputFieldControl
- session-list-announcements.test.ts
- KnowledgeTreeMove
- Launch
- Visit
- Gateway
- skill-settings-jsonc.ts
- composer-layout.test.ts
- settings.ts
- DocumentViewControls.tsx
- ConversationAttachment.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- HostTelemetryClock
- SessionCategoryLifecycle
- asr-bundle.sh
- ASRFault
- Directory.Item
- promotion-setup.test.ts
- session-category-store.test.ts
- appearance.ts
- FakeRecorder
- document-bundle.sh
- PreviewPanel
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
1. `AppWorkspace()` - 467 edges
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

## Communities (390 total, 39 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (306): Kind, addition, context, deletion, header, hunk, Mode, conversation (+298 more)

### Community 1 - "String"
Cohesion: 0.02
Nodes (218): V2Accent, agentic, ember, ocean, rose, teal, violet, OracleFile (+210 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (141): Target, .canAdminister, Bool, Target, .canMarkUnread, Target, Target, Session (+133 more)

### Community 3 - "AppWorkspace"
Cohesion: 0.02
Nodes (253): terminalSendOptions(), newSessionCategoryId(), sessionCategoryName(), sessionCategoryOf(), sessionFileValidationError(), askSession(), clearConversation(), closeSession() (+245 more)

### Community 4 - "PhoneModel"
Cohesion: 0.02
Nodes (185): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, .pages, Conversation, .body (+177 more)

### Community 5 - "AgentService"
Cohesion: 0.03
Nodes (20): ActiveCopilotSessions, agentMode(), AgentService, isRuntimeReasoningEffort(), normalizedTitle(), restart(), removeCopilotSessionFiles(), RuntimeConfigurationError (+12 more)

### Community 6 - "api.ts"
Cohesion: 0.02
Nodes (175): AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput, DICTATION_OWNER_CHANGED_MESSAGE, SettingsChange, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt() (+167 more)

### Community 7 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (130): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+122 more)

### Community 8 - "Origin"
Cohesion: 0.02
Nodes (123): Additional, DevTunnel, .browserOnly, .tunnel, Bool, UInt16, URLRequest, TunnelGrant (+115 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (154): MessageRole, eventReconnectDelay(), isManagerEvent(), executeCommand(), listWorkspace(), searchWorkspace(), ActivityRowStates, composerChanged() (+146 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (114): Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel, .fresh (+106 more)

### Community 11 - "remote-node-client.ts"
Cohesion: 0.02
Nodes (88): RemoteResync, RemoteSessionRead, directories, disk, outdatedNode(), keepEventSocketAlive(), pairedNode(), HOST_TELEMETRY_REMOTE_TIMEOUT_MS (+80 more)

### Community 12 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (127): closedSessionExpiresAt(), SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, DEFAULT_SESSION_PROVIDER, SessionStatusline(), KnowledgeRootSelector(), root (+119 more)

### Community 13 - "oracle-voice-worker.ts"
Cohesion: 0.03
Nodes (81): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+73 more)

### Community 14 - "SessionDetail"
Cohesion: 0.04
Nodes (34): persistedFormAnswer(), fixture(), TerminalFormContinuation, createStore(), recoveryFixture(), fixture(), enqueue(), channels (+26 more)

### Community 15 - "AgenticKit"
Cohesion: 0.02
Nodes (68): AgenticKit, AppKit, TunnelProvider, entra, github, .name, AppearanceChoiceStyle, Bool (+60 more)

### Community 16 - "app.ts"
Cohesion: 0.02
Nodes (100): RFC-9110, runtime(), buildApp(), BuildAppOptions, errorStatusCode(), ClientPresence, PRESENCE_TTL_MS, namesComputer() (+92 more)

### Community 17 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (31): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+23 more)

### Community 18 - "Preferences"
Cohesion: 0.03
Nodes (115): .line, HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort (+107 more)

### Community 19 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (104): automaticTurns(), event(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+96 more)

### Community 20 - "oracle-voice-routes.ts"
Cohesion: 0.04
Nodes (72): ActiveBackendSession, sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), playbackSequence(), ActiveConversation, availableCapabilities() (+64 more)

### Community 21 - "ManagedSession"
Cohesion: 0.05
Nodes (27): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource, registerHubRoutes() (+19 more)

### Community 22 - ".takeInTranscript"
Cohesion: 0.04
Nodes (58): contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), at(), directories, finish(), launch(), projected() (+50 more)

### Community 23 - "manager-structured-memory-validation.ts"
Cohesion: 0.03
Nodes (108): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+100 more)

### Community 24 - "SessionService"
Cohesion: 0.03
Nodes (11): nodeVoiceCapabilities(), registerNodeRoutes(), owns(), ProviderSessionService, closable(), provider(), obstructUploads(), dispatchConfirmedQueuedPromptOnOwner() (+3 more)

### Community 25 - "HubSchedule"
Cohesion: 0.04
Nodes (79): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+71 more)

### Community 26 - "contracts.ts"
Cohesion: 0.03
Nodes (83): WorkspaceFixtureOptions, activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, ClaudeAgentServiceEvents (+75 more)

### Community 27 - "VoiceAudioFrame"
Cohesion: 0.03
Nodes (38): QueuedAudio, BrowserCaptureOptions, AudioReservation, VoiceAudioFrame, VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext() (+30 more)

### Community 28 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (53): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+45 more)

### Community 29 - "Binding"
Cohesion: 0.03
Nodes (84): Binding, dismiss, Decision, cancel, choices, feedback, form, freeform (+76 more)

### Community 30 - "terminal-session.ts"
Cohesion: 0.04
Nodes (103): boxedComposerFrame(), busyRowStatus(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFocusedPanes, composerFrameText(), composerHasFocus(), composerRowText() (+95 more)

### Community 31 - "hub-routes.ts"
Cohesion: 0.03
Nodes (95): addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema, executeCommandSchema, hostAllowed() (+87 more)

### Community 32 - "react"
Cohesion: 0.04
Nodes (64): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+56 more)

### Community 33 - "agent-service.ts"
Cohesion: 0.04
Nodes (90): complete(), event(), sessionWithLog(), start(), AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents() (+82 more)

### Community 34 - "client.ts"
Cohesion: 0.05
Nodes (38): ManagerClientDefaults, ORACLE_VOICE_CONNECTION_TIMEOUT_MS, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason() (+30 more)

### Community 35 - "AdminComputer"
Cohesion: 0.04
Nodes (68): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+60 more)

### Community 36 - "claude-agent-service.ts"
Cohesion: 0.03
Nodes (57): isUncertainDelivery(), AuthStatusRunner, ClaudeQuestion, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+49 more)

### Community 37 - "manager-tools.ts"
Cohesion: 0.04
Nodes (51): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+43 more)

### Community 38 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (40): FakeVoiceEngine, sameGeneration(), apps, availableBackend(), BlockingCancelEngine, BrowserCapture, BrowserClient, BrowserClientConstructor (+32 more)

### Community 39 - "ManagerStore"
Cohesion: 0.05
Nodes (29): fixture(), openStore(), JournalRecorder, JournalRecorderOptions, sessionTask(), proposalInput, SessionLifecycle, applySessionReplacement() (+21 more)

### Community 40 - "sections.tsx"
Cohesion: 0.05
Nodes (67): PushDeviceSummary, AppearanceSetting, NewSessionBackendSetting, SettingsProfileKey, getManager(), updateManagerSettings(), validateSessionDirectory(), shortcutKeys() (+59 more)

### Community 41 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (37): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+29 more)

### Community 42 - "session-store.ts"
Cohesion: 0.03
Nodes (65): fixture(), holdProbe(), fixtures, gate(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), at() (+57 more)

### Community 43 - "pwa.ts"
Cohesion: 0.06
Nodes (76): parseAppVersion(), claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice(), requestVoid() (+68 more)

### Community 44 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (54): apps, directories, VoiceBackendDisconnectCause, VoiceBackendOutput, VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions (+46 more)

### Community 45 - "SpeechModelId"
Cohesion: 0.05
Nodes (42): BenchmarkProfile, OracleVoiceSttProfile, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, clipped(), CUSTOM_BUILD, directoryBytes() (+34 more)

### Community 46 - "OracleVoiceCoordinator"
Cohesion: 0.06
Nodes (19): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+11 more)

### Community 47 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 48 - "ManagerAgent"
Cohesion: 0.07
Nodes (15): FakeVoiceState, DreamerProgressView, checkContent(), delay(), discover(), errorMessage(), isNotFound(), ManagerAgent (+7 more)

### Community 49 - "session-resources.ts"
Cohesion: 0.07
Nodes (54): ActiveClaudeQuery, ClaudeResources, releases, session, snapshot, claudeMcp(), claudeSkillNames(), copilotMcp (+46 more)

### Community 50 - "active-sessions.ts"
Cohesion: 0.05
Nodes (58): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+50 more)

### Community 51 - "manager-agent.ts"
Cohesion: 0.04
Nodes (37): FakeManager, CreationRuntime, automaticPayload(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent (+29 more)

### Community 52 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (55): ClaudeSdk, deferred(), disk, enqueue(), fixture(), fixtures, holdClaimWrite(), releases (+47 more)

### Community 53 - ".sendAdmittedWithBackend"
Cohesion: 0.05
Nodes (15): commandShortcut(), isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalAnswerRefused(), terminalComposerUnreadable(), BackgroundShellsEvidence, isTerminalAgentWorking() (+7 more)

### Community 54 - "CopilotSessionLike"
Cohesion: 0.04
Nodes (36): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+28 more)

### Community 55 - "transcription-service.ts"
Cohesion: 0.05
Nodes (40): collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+32 more)

### Community 56 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (28): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+20 more)

### Community 57 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (63): exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens, startCopilot() (+55 more)

### Community 58 - "NewSessionDialog.tsx"
Cohesion: 0.05
Nodes (59): defaultForkTitle(), activateSession(), createSession(), fetchSessionOrder(), getProviderRuntimeOptions(), listHistory(), confirmHubOrder(), reopenInterruptedSession() (+51 more)

### Community 59 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (37): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+29 more)

### Community 60 - "BackgroundTaskSnapshot"
Cohesion: 0.05
Nodes (39): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+31 more)

### Community 61 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (44): WorkspaceFixtureState, audioOwnerPin, DictationCapabilities, caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel() (+36 more)

### Community 62 - ".sendInternal"
Cohesion: 0.07
Nodes (58): activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusWitnessed() (+50 more)

### Community 63 - "Profile"
Cohesion: 0.04
Nodes (48): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+40 more)

### Community 64 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (40): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+32 more)

### Community 65 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (44): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+36 more)

### Community 66 - "session-knowledge-routes.test.ts"
Cohesion: 0.05
Nodes (31): ServerRole, connections, fixture(), managers, releases, remote, replaceWorker(), session() (+23 more)

### Community 67 - "dreamer-service.ts"
Cohesion: 0.06
Nodes (53): DreamerHistoryEntry, boundedText(), planWithFingerprints(), publicSnapshot(), safeRunError(), unavailableSnapshot(), assertInteger(), DREAMER_LEASE_MS (+45 more)

### Community 68 - "fake-voice.ts"
Cohesion: 0.05
Nodes (13): beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance (+5 more)

### Community 69 - "shared/audio-owners.ts"
Cohesion: 0.06
Nodes (45): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf(), Target (+37 more)

### Community 70 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (40): CopilotClientLike, directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), services, terminalFormSteps() (+32 more)

### Community 71 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (42): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+34 more)

### Community 72 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 73 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (46): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+38 more)

### Community 74 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (36): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+28 more)

### Community 75 - "Data"
Cohesion: 0.06
Nodes (36): Attachment, Multipart, Bool, Int, Key, Self, URL, ImageUse (+28 more)

### Community 76 - "Composer"
Cohesion: 0.05
Nodes (46): LocalSpeechReply, Target, OracleAction, backend, confirm, edit, remove, Bool (+38 more)

### Community 77 - "AdminResourceOwner"
Cohesion: 0.05
Nodes (42): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+34 more)

### Community 78 - "ASRAsset"
Cohesion: 0.07
Nodes (37): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+29 more)

### Community 79 - "TmuxTerminalSessionController"
Cohesion: 0.08
Nodes (17): startAgentAfterClear(), composer(), processAdapter, afterExit(), awaitingRelaunch(), copilotCommand(), formReplyExpired(), matchesCompletedTerminalPlan() (+9 more)

### Community 80 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (43): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, CliOptions, clockTicksPerSecond(), CorpusFixture (+35 more)

### Community 81 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (21): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps (+13 more)

### Community 82 - "Desk"
Cohesion: 0.06
Nodes (40): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+32 more)

### Community 83 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 84 - "ConnectedSweep"
Cohesion: 0.16
Nodes (19): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, Bool, CGFloat (+11 more)

### Community 85 - "transcript-window.ts"
Cohesion: 0.08
Nodes (25): changedInPlace(), diffMessages(), Publication, PublishedTask, sameField(), sameMessage(), sameOrder(), sessionKey() (+17 more)

### Community 86 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (51): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+43 more)

### Community 87 - "SchedulerStore"
Cohesion: 0.11
Nodes (9): fixture(), pairingGeneration(), session(), failure(), occurrenceKey(), SchedulerStore, ScheduleProposal, Schedule (+1 more)

### Community 88 - "PanelLayout"
Cohesion: 0.07
Nodes (37): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+29 more)

### Community 89 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (40): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+32 more)

### Community 90 - "schedules.ts"
Cohesion: 0.07
Nodes (41): ScheduleAttentionSession, deferUnboundWorktree(), encodeState(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins() (+33 more)

### Community 91 - "session-prefetch.ts"
Cohesion: 0.08
Nodes (35): TRANSCRIPT_CARRIED_LIMIT, browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS (+27 more)

### Community 92 - "workspace-fixtures.ts"
Cohesion: 0.06
Nodes (37): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, oracleHostStatusFixture() (+29 more)

### Community 93 - "dictation.ts"
Cohesion: 0.10
Nodes (27): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+19 more)

### Community 94 - "ManagerStructuredMemoryStore"
Cohesion: 0.10
Nodes (16): capturePrompt(), benchmarkState(), now(), openFixture(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, digest(), ManagerStructuredMemoryCapacityError (+8 more)

### Community 95 - "transcription-models.ts"
Cohesion: 0.07
Nodes (43): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+35 more)

### Community 96 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 97 - "setupWorkspaceFixture"
Cohesion: 0.06
Nodes (22): desktop, devices, long, open(), phone, veryLong, devices, markedState() (+14 more)

### Community 98 - "execTmux"
Cohesion: 0.10
Nodes (33): listSocketPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoots, endProbeSession(), listPaneTargets(), listTmuxSessions() (+25 more)

### Community 99 - "VoiceDraft"
Cohesion: 0.11
Nodes (28): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+20 more)

### Community 100 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 101 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 102 - "session-category-routes.test.ts"
Cohesion: 0.09
Nodes (24): directories, fakeManager(), host, hub(), startHub(), stores(), directories, fakeManager() (+16 more)

### Community 103 - "LocalDocument"
Cohesion: 0.06
Nodes (33): LocalDocument, html, mermaid, Bool, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body (+25 more)

### Community 104 - "DreamerService"
Cohesion: 0.14
Nodes (6): digest(), DreamerService, DreamerUnavailableError, uniqueSessionRefs(), DreamerSnapshot, OracleTaskAttempt

### Community 105 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (34): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+26 more)

### Community 106 - "SchedulerDispatcher"
Cohesion: 0.15
Nodes (5): ScheduleLauncher, SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 107 - "transcription-model-routes.test.ts"
Cohesion: 0.07
Nodes (27): TranscriptionModelsSource, choiceSchema, readSpeechModelChoice(), SpeechModelChoice, speechModelChoiceFile(), roots, writeSpeechModelChoice(), performLocally() (+19 more)

### Community 108 - "terminal-session.test.ts"
Cohesion: 0.07
Nodes (37): deliver(), prepare(), composerHoldsOtherText(), composerTookPaste(), occurrences(), paneEvidenceCount(), paneShowsText(), parseTerminalUpdateNotice() (+29 more)

### Community 109 - "normalizeKnowledgeRelativePath"
Cohesion: 0.09
Nodes (31): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), SessionKnowledgeBinding, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath() (+23 more)

### Community 110 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 111 - "notification-center-service.ts"
Cohesion: 0.08
Nodes (25): NotificationCursors, booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity (+17 more)

### Community 112 - "ComposerActions.tsx"
Cohesion: 0.08
Nodes (20): AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason, startingAttachmentReason (+12 more)

### Community 113 - "dreamer-planner.ts"
Cohesion: 0.09
Nodes (37): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+29 more)

### Community 115 - "manager.ts"
Cohesion: 0.07
Nodes (24): RFC-8030, ProactiveManager, trusted, OracleEventSource, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot() (+16 more)

### Community 116 - "parakeet-worker.ts"
Cohesion: 0.08
Nodes (21): ENVIRONMENT, InstantChild, ParakeetChildOptions, ChildHandle, DecodeRequest, PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetWorkerDependencies (+13 more)

### Community 117 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+7 more)

### Community 118 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 119 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 120 - "transcription-service.test.ts"
Cohesion: 0.08
Nodes (27): batchText(), joinChunkTexts(), meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, ParakeetDecoder, ParakeetSpeechEngine, pcm16WavToFloat32(), splitForDecode() (+19 more)

### Community 121 - "DreamerStore"
Cohesion: 0.13
Nodes (11): assertUniqueJsonKeys(), clone(), DreamerCapacityError, DreamerConflictError, DreamerRecoveryError, DreamerStore, isMissing(), publicPlan() (+3 more)

### Community 122 - "dictation/capture.ts"
Cohesion: 0.07
Nodes (19): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+11 more)

### Community 123 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (38): PreviewFeatures, AccentSetting, appearanceSettings, isRecord(), isSettingsDeviceId(), isSettingsRevision(), newSessionBackendSettings, NewSessionFoldersSetting (+30 more)

### Community 124 - "ScheduleForm.tsx"
Cohesion: 0.11
Nodes (31): scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), ScheduleTarget, listDirectories(), AddKnowledgeRootDialog(), browse(), FolderPicker() (+23 more)

### Community 125 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 126 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (29): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+21 more)

### Community 127 - "session-launcher.ts"
Cohesion: 0.07
Nodes (22): applications, directories, releases, scheduledFixture(), session(), sockets, recordScheduleProvenance(), delay() (+14 more)

### Community 128 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 129 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 130 - "dictation-routes.ts"
Cohesion: 0.13
Nodes (19): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+11 more)

### Community 131 - "manager-context.ts"
Cohesion: 0.11
Nodes (31): DreamerProgressEntry, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine() (+23 more)

### Community 132 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 133 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+20 more)

### Community 134 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 135 - "ParakeetWorker"
Cohesion: 0.12
Nodes (13): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+5 more)

### Community 136 - "HubEvent"
Cohesion: 0.09
Nodes (11): ComputerManagerEvents, NotificationCenterService, NotificationRecorder, HubEventSource, input(), now, run(), HubEvent (+3 more)

### Community 137 - "manager-routes.ts"
Cohesion: 0.08
Nodes (19): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+11 more)

### Community 138 - "PushNotificationService"
Cohesion: 0.12
Nodes (6): start(), genericPayload(), PushNotificationService, scoped(), NotificationCategory, NotificationPayload

### Community 139 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 140 - "tmux-socket-routing.test.ts"
Cohesion: 0.08
Nodes (25): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+17 more)

### Community 141 - "pipeline.test.tsx"
Cohesion: 0.11
Nodes (28): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+20 more)

### Community 142 - "LoginIssue"
Cohesion: 0.08
Nodes (30): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+22 more)

### Community 143 - "notification-classifier.ts"
Cohesion: 0.11
Nodes (27): computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed(), classifyHostNotification() (+19 more)

### Community 144 - "full-gate.test.ts"
Cohesion: 0.09
Nodes (22): Flight, Reply, Any, CheckedContinuation, Error, Int, calls(), failCloneAllocation() (+14 more)

### Community 145 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 146 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 147 - "manager-proactive-coordinator.ts"
Cohesion: 0.13
Nodes (9): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, directories, fixture(), managed() (+1 more)

### Community 148 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 149 - "pipeline.ts"
Cohesion: 0.10
Nodes (24): partlyHeldRenderer(), drawnInParts(), documentOpening(), documentParts(), DocumentRenderEvent, documentRenderEvents(), documentUrlTransform(), drawSteps() (+16 more)

### Community 150 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 151 - "ScheduleWorktreeService"
Cohesion: 0.14
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 152 - "BrowserLogin"
Cohesion: 0.13
Nodes (19): BrowserLogin, LoginBrowser, .name, LoginBrowsers, LoginChoice, device, standard, async (+11 more)

### Community 153 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 154 - "schedule-proposals.ts"
Cohesion: 0.12
Nodes (28): action, create, existing, metadata, scheduleProposalInputSchema, ScheduleProposalsChanged, scheduleProposalSchema, update (+20 more)

### Community 155 - "ComposerTransfer"
Cohesion: 0.14
Nodes (23): AttachmentButton, .body, .oracle, BinaryPreview, .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing (+15 more)

### Community 156 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (19): SocketMessage, apps, config, configFixture(), connect(), Inbox, issueTicket(), localRuntime() (+11 more)

### Community 157 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 158 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 159 - "ManagerSnapshot"
Cohesion: 0.09
Nodes (13): OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults, FakeBackend (+5 more)

### Community 160 - "server/skill-settings.ts"
Cohesion: 0.14
Nodes (19): frontmatterFields(), frontmatterReason(), readBounded(), revision(), applications, directories, fixture(), scalar() (+11 more)

### Community 161 - "PromptCards.tsx"
Cohesion: 0.10
Nodes (20): PLAN_FEEDBACK_LIMIT, UserInputField, actionLabels, PlanApprovalCard(), PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues() (+12 more)

### Community 162 - "sampler.ts"
Cohesion: 0.12
Nodes (26): counter(), counterDelta(), CpuCounters, cpuUtilization(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+18 more)

### Community 163 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (26): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+18 more)

### Community 164 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 165 - "HubError"
Cohesion: 0.07
Nodes (29): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+21 more)

### Community 166 - "LocalSpeechModel"
Cohesion: 0.08
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 167 - "SettingsProfileSnapshot"
Cohesion: 0.12
Nodes (17): initializeAudioOwners(), LegacyAudioOwners, conversation, directories, hub, profile(), transcription, directories (+9 more)

### Community 168 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 169 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), open() (+18 more)

### Community 170 - "dreamer-service.test.ts"
Cohesion: 0.08
Nodes (15): DreamerMemoryMetadataRecord, dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema (+7 more)

### Community 171 - "reader.ts"
Cohesion: 0.14
Nodes (21): detectWsl(), parseDataMount(), createLinuxHostTelemetryReader(), errorCode(), HostTelemetryProcFile, hostTelemetryProcFiles, HostTelemetryReader, HostTelemetryReaderOptions (+13 more)

### Community 172 - "knowledge-tree.ts"
Cohesion: 0.12
Nodes (25): WorkspaceEntry, cancelKnowledgeRestore(), collapseKnowledgeTree(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder(), openKnowledgeFolder() (+17 more)

### Community 173 - "activity-runs.ts"
Cohesion: 0.12
Nodes (22): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, Category, categoryOf(), fileCategories (+14 more)

### Community 174 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 175 - "ManagedAccess"
Cohesion: 0.17
Nodes (14): Grant, ManagedAccess, ManagedAuthorization, Server, Bool, Error, HTTPURLResponse, ManagedBrowser (+6 more)

### Community 176 - "Graphite"
Cohesion: 0.08
Nodes (26): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+18 more)

### Community 177 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (25): accessRechecks, AccessSteps, account, approving(), checkAccess(), cliProfile, commandOptions(), connectFor() (+17 more)

### Community 178 - "session-categories.ts"
Cohesion: 0.16
Nodes (23): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing() (+15 more)

### Community 179 - "workspace-browser.ts"
Cohesion: 0.17
Nodes (25): validateKnowledgeRoot(), assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget() (+17 more)

### Community 180 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 181 - "SettingsProfileClient"
Cohesion: 0.17
Nodes (6): errorText(), isRefusal(), newDeviceId(), samePending(), SettingsCacheStorage, SettingsProfileClient

### Community 182 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 183 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 184 - "ScheduleRun"
Cohesion: 0.26
Nodes (7): provenance(), SessionScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation, ScheduleStopAcknowledgement, ScheduleTargetUnavailableError, ScheduleRun

### Community 185 - "terminal-form-deadline.test.ts"
Cohesion: 0.09
Nodes (16): question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+8 more)

### Community 186 - "session-directory.ts"
Cohesion: 0.17
Nodes (18): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+10 more)

### Community 187 - "scheduler.test.ts"
Cohesion: 0.13
Nodes (15): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput(), directories (+7 more)

### Community 188 - "session-reply-durability.test.ts"
Cohesion: 0.13
Nodes (20): answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), copilotFixture(), copilotRunFixture() (+12 more)

### Community 189 - "notification-center.ts"
Cohesion: 0.17
Nodes (17): NotificationKindPreference, NotificationRecord, NotificationSeverity, FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), NotificationGroup (+9 more)

### Community 190 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 191 - "phone-login.ts"
Cohesion: 0.09
Nodes (19): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginIssuer (+11 more)

### Community 192 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 193 - "session-resource-clear.test.ts"
Cohesion: 0.12
Nodes (20): apps, directories, directory(), pairedFixture(), providerFixture(), providers, seed(), sockets (+12 more)

### Community 194 - "host-telemetry.ts"
Cohesion: 0.12
Nodes (21): aggregate, DiskSpaceSchema, HOST_TELEMETRY_INVALID_CLOSE_CODE, HOST_TELEMETRY_MAX_LIVE_SAMPLES, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema (+13 more)

### Community 195 - "HubSignal"
Cohesion: 0.11
Nodes (18): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, opened, oracle, roster (+10 more)

### Community 196 - "live-dictation-benchmark.ts"
Cohesion: 0.16
Nodes (15): Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions, pairBenchmarkNode() (+7 more)

### Community 197 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 198 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 199 - "ActivityRow.tsx"
Cohesion: 0.23
Nodes (17): toolCallIdFromActivityId(), ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText() (+9 more)

### Community 200 - "transport.test.ts"
Cohesion: 0.11
Nodes (16): hubOptions(), prefixes, session, trusted, untrusted, HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS (+8 more)

### Community 201 - "use-session-categories.ts"
Cohesion: 0.16
Nodes (19): CategoryState, CollapsedCategoryShows, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange(), sessionRefs() (+11 more)

### Community 202 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 203 - "ProfileError"
Cohesion: 0.10
Nodes (21): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+13 more)

### Community 204 - ".reveal"
Cohesion: 0.17
Nodes (4): .body, ResizeSweep, Bool, Int

### Community 205 - ".chooseProfile"
Cohesion: 0.13
Nodes (11): Anchor, NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session (+3 more)

### Community 206 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 207 - "oracle-status.test.ts"
Cohesion: 0.16
Nodes (15): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+7 more)

### Community 208 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 209 - "SessionKnowledgeStore"
Cohesion: 0.22
Nodes (3): bindingKey(), nextBindingRevision(), SessionKnowledgeStore

### Community 210 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 211 - "ActivityDetails.tsx"
Cohesion: 0.20
Nodes (18): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+10 more)

### Community 212 - "markdown-navigation.ts"
Cohesion: 0.18
Nodes (19): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+11 more)

### Community 213 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 214 - "NSObject"
Cohesion: 0.13
Nodes (15): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Listener, LoginService, PromptLoopback (+7 more)

### Community 215 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 216 - "phone-login-issuer.test.ts"
Cohesion: 0.12
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 217 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 218 - "background-task-stop.test.ts"
Cohesion: 0.17
Nodes (15): BackgroundTaskProjector, backgroundTasksFromEvents(), completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell() (+7 more)

### Community 220 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 221 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 222 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 223 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (16): HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics, snapshot, Socket, bytes() (+8 more)

### Community 224 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 225 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 226 - "AppDelegate"
Cohesion: 0.13
Nodes (5): AppDelegate, NSMenu, URL, NSApplication, NSApplicationDelegate

### Community 227 - "session-categories.pw.ts"
Cohesion: 0.15
Nodes (14): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+6 more)

### Community 228 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 229 - "HostTelemetrySampler"
Cohesion: 0.17
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 230 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 231 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 232 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 233 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 234 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 235 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 236 - "PreviewFeaturesSettings.test.tsx"
Cohesion: 0.20
Nodes (13): SettingsProfileState, applySettingsChanges(), applySettingsImport(), isSettingsProfileKey(), SettingsProfileRecord, SettingsRequestError, SettingsUpdateResult, sizeChecked() (+5 more)

### Community 237 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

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

### Community 242 - "renderer.test.ts"
Cohesion: 0.16
Nodes (8): render, scope, createWorkerRenderer(), RendererWorker, FakeWorker, startWorkers(), handleRenderRequest(), RenderRequest

### Community 243 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 244 - "session-unread.pw.ts"
Cohesion: 0.14
Nodes (8): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks

### Community 245 - "DeferredSession"
Cohesion: 0.14
Nodes (5): SdkBackgroundTaskRoster, DeferredSession, CopilotTaskInfo, CopilotTaskProgress, BackgroundTaskKind

### Community 246 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 247 - "closed-sessions.ts"
Cohesion: 0.19
Nodes (13): blockParents, CLOSED_SESSION_RETENTION_DAYS, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText() (+5 more)

### Community 248 - "QueueRecoverySheet"
Cohesion: 0.17
Nodes (13): QueueRecoverySheet, .actionLabel, .controls, .current, .dispatch, .edited, .row, .unavailable (+5 more)

### Community 249 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 250 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 251 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 252 - "projection-test-helpers.ts"
Cohesion: 0.17
Nodes (11): sessionLog(), BackgroundTaskEventOptions, MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell(), syntheticLog() (+3 more)

### Community 253 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 254 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 255 - "loadPhoneLoginIssuer"
Cohesion: 0.34
Nodes (14): categoryOf(), checkCli(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), loadPhoneLoginIssuer(), preflightPhoneLogin() (+6 more)

### Community 256 - "session-knowledge-routes.ts"
Cohesion: 0.13
Nodes (10): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+2 more)

### Community 257 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 258 - "SidebarRows"
Cohesion: 0.22
Nodes (12): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+4 more)

### Community 259 - "AccessBrowser"
Cohesion: 0.24
Nodes (9): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, URL (+1 more)

### Community 260 - "ComposerInput"
Cohesion: 0.22
Nodes (8): ComposerInput, DraftEditor, CGSize, Color, Int, ProposedViewSize, UITextView, UITextViewDelegate

### Community 261 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 262 - "check-workspace-review-regressions.ts"
Cohesion: 0.15
Nodes (11): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+3 more)

### Community 263 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 264 - "ChatMessage"
Cohesion: 0.18
Nodes (10): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief, ChatMessage, TranscriptWindow, ActivityNode (+2 more)

### Community 265 - "service.ts"
Cohesion: 0.27
Nodes (7): HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetrySocket, HOST_TELEMETRY_INVALID_CODE

### Community 267 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 268 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 269 - "pending-echo.ts"
Cohesion: 0.26
Nodes (10): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 270 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 271 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 272 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 273 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 274 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 275 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 276 - "session-prefetch.test.ts"
Cohesion: 0.18
Nodes (10): PrefetchSkips, harness(), hub, listed(), message, node, Read, rows() (+2 more)

### Community 277 - "OracleMode"
Cohesion: 0.24
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 278 - "DocumentSurface"
Cohesion: 0.21
Nodes (8): DocumentSurface, Bool, CGFloat, CGSize, LocalDocumentRenderer, Void, WKWebView, UIViewRepresentable

### Community 279 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 280 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 281 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 282 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 283 - "settings-profile.test.ts"
Cohesion: 0.20
Nodes (6): legacyRuntime(), readJson(), readLegacySettings(), settingsProfileCacheKey, cached(), MemoryStorage

### Community 284 - "OracleConversation"
Cohesion: 0.24
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 285 - "TableGrid"
Cohesion: 0.35
Nodes (8): Metrics, CGFloat, CGRect, CGSize, Int, ProposedViewSize, Subviews, TableGrid

### Community 286 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 288 - "settings-profile-routes.ts"
Cohesion: 0.25
Nodes (8): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, SETTINGS_DEVICE_ID_MAX_LENGTH

### Community 289 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 290 - "notification-center.integration.test.ts"
Cohesion: 0.20
Nodes (7): center(), directories, directory(), hub(), now, runtimes, trusted

### Community 292 - "isWithin"
Cohesion: 0.31
Nodes (8): isWithin(), createSessionForkWorktree(), execute, execute, unavailable(), ValidateDirectory, builtinSkillDirectories(), newestStableFirst()

### Community 293 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 294 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 295 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 296 - "CompositionHost"
Cohesion: 0.20
Nodes (10): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, CompositionHost, .body (+2 more)

### Community 297 - "MacReplySpeaker"
Cohesion: 0.31
Nodes (7): MacReplySpeaker, .body, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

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

### Community 304 - ".persist"
Cohesion: 0.24
Nodes (3): pairingStateFor(), SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError

### Community 305 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 307 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 308 - "HostSnapshot"
Cohesion: 0.33
Nodes (3): emit(), HostSnapshot, HostTelemetryEndReason

### Community 309 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 310 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 311 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 312 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 313 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 314 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 315 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 316 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 317 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 319 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 320 - "workspace-browser.test.ts"
Cohesion: 0.25
Nodes (3): directories, readdirWithFileTypes, swapAfterDiscovery()

### Community 321 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 322 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 323 - "KnowledgeTreeMove"
Cohesion: 0.29
Nodes (7): KnowledgeTreeMove, down, end, home, left, right, up

### Community 324 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 326 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 327 - "skill-settings-jsonc.ts"
Cohesion: 0.48
Nodes (5): instrument(), document(), parseSkillSettings(), replaceDisabledSkills(), Token

### Community 328 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 329 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 330 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 331 - "ConversationAttachment.tsx"
Cohesion: 0.52
Nodes (5): ConversationAttachmentParagraph(), conversationAttachmentPrefix, isConversationAttachmentPath(), remarkConversationAttachmentLines(), splitAttachmentLines()

### Community 332 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 338 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 339 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 340 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 341 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 342 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 343 - "appearance.ts"
Cohesion: 0.50
Nodes (3): Appearance, appearanceFrom(), appearanceStorageKey

### Community 345 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 346 - "PreviewPanel"
Cohesion: 0.50
Nodes (4): PreviewPanel, .canBecomeKey, .canBecomeMain, NSPanel

## Knowledge Gaps
- **2474 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2469 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4328 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **39 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `AdminComputer`, `VoiceDraft`, `KnowledgeBrowser`, `Origin`, `Hub`, `Data`, `Composer`, `Preferences`, `HubSchedule`, `OracleConversation`, `Binding`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `Snapshot` connect `String` to `Preferences`, `KnowledgeBrowser`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `Origin`, `String`, `Workspace`, `Profile`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2474 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.0100794348815457 - nodes in this community are weakly interconnected._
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
