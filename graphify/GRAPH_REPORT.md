# Agentic Remote - Graphify code map

Snapshot: `55fc7bbfa43fa681ba2b992d9ce00bb2fbfca299d7b849248244c639aee2c355`

Source checkout: `44916d8242ce56b2c671f7e52d2a8bdf8b983ab6`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1093 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1093 files · ~1,917,545 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16545 nodes · 48674 edges · 380 communities (321 shown, 41 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3681 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- Workspace
- AgentService
- SessionStore
- String
- KnowledgeBrowser
- api.ts
- ManagedSession
- SessionNavigation.tsx
- App.tsx
- dictation-routes.test.ts
- react
- contracts.ts
- terminal-session.ts
- Hub
- Binding
- hub-routes.ts
- ManagerStore
- ManagerAssistant.tsx
- manager.ts
- HubSchedule
- ClaudeAgentService
- .takeInTranscript
- app.ts
- oracle-voice-routes.ts
- agent-service.ts
- claude-agent-service.ts
- View
- Preferences
- Desk
- Palette
- ComputerManager
- oracle-voice-child.ts
- AgenticKit
- KnowledgeStore
- push-notification-service.ts
- RemoteNodeClient
- SessionService
- ReadingDocument
- BackgroundTaskSnapshot
- OracleVoiceCoordinator
- DialogFrame.tsx
- SessionDetail
- transcription-service.ts
- SpeechModelId
- Foundation
- host-telemetry.ts
- PhoneModel
- TranscriptSelection
- oracle-voice-worker.ts
- PhonePairing
- AdminComputer
- active-sessions.ts
- session-resources.ts
- sampler.ts
- oracle-voice.ts
- agentic-remote-promotion-monitor
- oracle-voice-soak.ts
- controls.tsx
- oracle-voice-security.test.ts
- CopilotSessionLike
- pwa.ts
- TmuxTerminalSessionController
- ProfileSession
- Hashable
- background-task-adapter.ts
- NewPhoneSession
- parakeet-worker.ts
- dreamer-store.ts
- send-matrix.integration.test.ts
- oracle-voice-integration.test.ts
- tmux-test-helpers.ts
- transcription-models.ts
- oracle-voice/capture.ts
- agent-service.test.ts
- live-dictation-benchmark.ts
- Composer
- PhoneDocument
- ui-locks.pw.ts
- LiveDictationSession
- Attachment
- PanelLayout
- notification-classifier.ts
- parakeet-child.ts
- oracle-task-store.ts
- agentic-remote
- oracle-voice-benchmark.ts
- SchedulerStore
- OracleDreamer.tsx
- execTmux
- manager-structured-memory-validation.ts
- setupWorkspaceFixture
- .sendInternal
- speech-model-downloads.ts
- ASRAsset
- CopilotClientLike
- appChecks
- schedules.ts
- PhoneUITests
- NativeLogins
- transcription-engine-config.ts
- ManagedAccess
- V2Accent
- PhoneRoot
- workspace-fixtures.ts
- FakeVoiceEngine
- WebWorkspace
- DreamerService
- agentic-remote-gate
- dreamer-progress.ts
- normalizeKnowledgeRelativePath
- notification-center.integration.test.ts
- DeviceSpeech
- ScheduleRun
- Graphite
- notification-center.ts
- Origin
- dreamer-planner.ts
- VoicePlayback
- dependencies
- manager-proactive-inbox.ts
- shell.ts
- Data
- VoiceDraft
- schedule-recurrence.ts
- LocalDocumentPanel
- devDependencies
- FakeVoiceController
- ManagerAgent
- PromptCards.tsx
- agentic-remote-promotion-setup
- tmux-socket-routing.test.ts
- session-prefetch.ts
- ScheduleForm.tsx
- oracle-voice-config.ts
- OraclePose
- VoiceSessionError
- BrowserLogin
- ReaderWindow
- recovery-resend-durability.test.ts
- cli-canary.ts
- speech-model-manager.test.ts
- .request
- LoginIssue
- ManagedChecks.swift
- shared/settings-profile.ts
- manager-structured-memory.ts
- BackgroundTasksDialog.tsx
- NSObject
- HubEvent
- server/skill-settings.ts
- useLiveDictation
- V2Controls.swift
- ManagerMessage
- node:fs/promises
- oracle-voice-segments.ts
- SessionOrderStore
- activity-runs.ts
- SentHistoryView
- Input
- ScheduleWorktreeService
- kept-audio.ts
- session-knowledge-store.ts
- user-input-form.ts
- session-transcript.ts
- HubError
- capture-workspace.ts
- manager-structured-memory-search.ts
- live-dictation-client.ts
- LocalSpeechModel
- bottom-notices.pw.ts
- check-workspace-review-regressions.ts
- session-patch-browser.ts
- dreamer-service.ts
- withTimeout
- ManagerProactiveCoordinator
- session-categories.ts
- knowledge-tree.ts
- dictation/capture.ts
- live-dictation-client.test.ts
- use-live-dictation.ts
- ASRInventory
- ASRDecoder
- BrowserTestSessionService
- scheduler.test.ts
- workspace-browser.ts
- src/settings-profile.ts
- voice-recorder.ts
- renderer.ts
- Focus
- mermaid-viewer.pw.ts
- session-directory.ts
- manager-tools.test.ts
- ManagerAttachment
- isTerminalComposerFooter
- SettingsProfileClient
- compilerOptions
- full-gate.test.ts
- .observe
- SessionScheduleLauncher
- session-category-routes.ts
- session-reply-durability.test.ts
- ActivityRow.tsx
- phone-login.ts
- session-unread.pw.ts
- vite.config.ts
- ManagerStructuredMemoryStore
- SessionCategoryStore
- settings-profile-store.ts
- ScheduleProposalCards.tsx
- HostMonitorView.test.tsx
- oracle-voice-tickets.ts
- transcription-model-routes.test.ts
- markdown-navigation.ts
- pipeline.test.tsx
- ManagerProactiveInbox
- use-session-categories.ts
- use-markdown-document.ts
- ASRSpeech
- compilerOptions
- session-category-store.test.ts
- .updateMessage
- SessionKnowledgeStore
- session-store-providers.test.ts
- compilerOptions
- LastOpenedSessionStore
- session-clear-transcript.test.ts
- OnlineRecognizer
- MessageTime.tsx
- LocalDocumentRenderer
- PhoneSystemBrowser
- live-dictation.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- MermaidDiagram.tsx
- ReaderWorkspace
- LocalDocumentRenderer
- .webView
- scripts
- SettingsProfileSnapshot
- dreamer-schedule.ts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- BoundedQueue
- FixtureAudio
- oracle-dock.pw.ts
- session-reorder.pw.ts
- connection-record.ts
- pipeline.ts
- .webView
- AccessBrowser
- session-resource-routes.test.ts
- draft-span.ts
- ASRSession
- fake-vad.ts
- package.json
- session-categories.pw.ts
- registerSessionKnowledgeRoutes
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- session-knowledge-routes.ts
- theme-contrast.test.ts
- ConversationAttachment.tsx
- Handler
- dreamer-routes.ts
- LargeSessionService
- session-scope.test.ts
- ActivityDetails.tsx
- pending-echo.ts
- ProfileError
- Receiver
- document-render.pw.ts
- .oxlintrc.json
- manager-proactive-inbox.test.ts
- closed-sessions.ts
- Pcm16Resampler
- SidebarRows
- fixture.py
- recently-closed.pw.ts
- dreamer-service.test.ts
- phone-login.test.ts
- ComputersDialog.tsx
- html-preview.ts
- OracleConversation
- TabSpeech
- .initialize
- isWithin
- sent-message.ts
- PromptLoopback
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- push-routes.ts
- .persist
- terminal-approval-events.ts
- ActivityRow.test.tsx
- Browser
- logs-cli.test.ts
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- session-knowledge-store.test.ts
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- workspace-browser.test.ts
- Appearance.swift
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- ProactiveManager
- manager-structured-memory-performance.test.ts
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- skill-settings-jsonc.ts
- use-foreground-handoff.ts
- asr-bundle.sh
- ASRFault
- Directory.Item
- PreviewDeadline
- .snapshot
- promotion-setup.test.ts
- MemoryStorage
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
- .perform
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
1. `AppWorkspace()` - 522 edges
2. `Workspace` - 411 edges
3. `AgentService` - 388 edges
4. `SessionDetail` - 368 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 211 edges
7. `buildApp()` - 184 edges
8. `Hub` - 167 edges
9. `Desk` - 154 edges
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
- `Connection` --references--> `PatchSocket`  [EXTRACTED]
  e2e/session-patch-browser.ts → server/session-patches.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (380 total, 41 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (328): hasForegroundTurn(), hasRunningBackgroundAgent(), isManagerEvent(), terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), SettingsChange (+320 more)

### Community 1 - "Workspace"
Cohesion: 0.02
Nodes (166): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+158 more)

### Community 2 - "AgentService"
Cohesion: 0.03
Nodes (22): agentMode(), AgentService, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), lifecycleRefusal(), normalizedTitle(), relaunchRuntime(), removeCopilotSessionFiles() (+14 more)

### Community 3 - "SessionStore"
Cohesion: 0.02
Nodes (125): storage(), fixture(), restart(), runtimeInfoMatches(), fixture(), TranscriptBuilder, connect(), createStore() (+117 more)

### Community 4 - "String"
Cohesion: 0.02
Nodes (184): OracleFile, ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, Settings (+176 more)

### Community 5 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (152): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+144 more)

### Community 6 - "api.ts"
Cohesion: 0.02
Nodes (193): WorkspaceFixtureState, AddKnowledgeRootInput, LastOpenedSession, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary, SessionOpen, SessionResourceSource (+185 more)

### Community 7 - "ManagedSession"
Cohesion: 0.02
Nodes (114): RemoteSessionListing, DreamerProgressView, DreamerServiceOptions, updateComputerForLaunchIdentity(), ManagerAgentOptions, ManagerHub, Rung, ago() (+106 more)

### Community 8 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (144): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), defaultForkTitle(), DEFAULT_SESSION_PROVIDER, activateSession(), getProviderRuntimeOptions(), listHistory(), handleDragEnd() (+136 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (147): MessageRole, eventReconnectDelay(), notificationAllowed(), ScheduleShellNotifier, TRANSCRIPT_WINDOW, AddressOrigin, IDENTITY_HOSTS, linkedFrom() (+139 more)

### Community 10 - "dictation-routes.test.ts"
Cohesion: 0.02
Nodes (90): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BuildAppOptions, DictationComputers, DictationRelay, DictationRouteOptions (+82 more)

### Community 11 - "react"
Cohesion: 0.03
Nodes (111): react, hub(), defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+103 more)

### Community 12 - "contracts.ts"
Cohesion: 0.03
Nodes (112): AgentServiceEvents, CreationRuntime, conversation, directories, hub, transcription, ClaudeAgentServiceEvents, connections (+104 more)

### Community 13 - "terminal-session.ts"
Cohesion: 0.03
Nodes (139): terminalComposerUnreadable(), activeBottomFrame(), ansiSequence, captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusedPanes, composerFocusWitnessed() (+131 more)

### Community 14 - "Hub"
Cohesion: 0.03
Nodes (99): Computers, Hub, .authenticatedTunnel, .awaitingEventRenewal, .fresh, .signedIn, HubCall, Bool (+91 more)

### Community 15 - "Binding"
Cohesion: 0.02
Nodes (115): Binding, dismiss, OracleAction, backend, confirm, edit, remove, Bool (+107 more)

### Community 16 - "hub-routes.ts"
Cohesion: 0.02
Nodes (127): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), addComputerSchema, cancelSessionSchema, configureRuntimeSchema (+119 more)

### Community 17 - "ManagerStore"
Cohesion: 0.03
Nodes (75): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, ManagerSdkEvent (+67 more)

### Community 18 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (106): automaticTurns(), event(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+98 more)

### Community 19 - "manager.ts"
Cohesion: 0.03
Nodes (50): ManagerClientDefaults, ManagerMessageRole, ManagerMessageState, ManagerSubmissionSource, ResolveManagerConfirmationInput, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError() (+42 more)

### Community 20 - "HubSchedule"
Cohesion: 0.03
Nodes (87): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+79 more)

### Community 21 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (33): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+25 more)

### Community 22 - ".takeInTranscript"
Cohesion: 0.04
Nodes (60): attachedWork(), backgroundShellsEvidence(), contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), at(), directories, finish() (+52 more)

### Community 23 - "app.ts"
Cohesion: 0.03
Nodes (87): buildApp(), errorStatusCode(), ClientPresence, PRESENCE_TTL_MS, COPILOT_SDK_SESSION_DISCOVERY, COPILOT_SDK_SESSION_INTERACTION, copilotSdkClientOptions(), CopilotSdkRuntimeDiagnostic (+79 more)

### Community 24 - "oracle-voice-routes.ts"
Cohesion: 0.03
Nodes (85): ActiveBackendSession, installFakeBrowserVoice(), ScriptedUtterance, Window, DictationTarget, outdatedReason(), registerDictationRoutes(), validateTarget() (+77 more)

### Community 25 - "agent-service.ts"
Cohesion: 0.03
Nodes (110): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+102 more)

### Community 26 - "claude-agent-service.ts"
Cohesion: 0.02
Nodes (90): AuthStatusRunner, ClaudeQuestion, ClaudeSdk, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+82 more)

### Community 27 - "View"
Cohesion: 0.03
Nodes (105): ChatNotice, .body, QueueStrip, .body, Bool, Session, Target, Anchor (+97 more)

### Community 28 - "Preferences"
Cohesion: 0.03
Nodes (103): HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort, statusline (+95 more)

### Community 29 - "Desk"
Cohesion: 0.05
Nodes (58): .body, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown, .oracleShown (+50 more)

### Community 30 - "Palette"
Cohesion: 0.02
Nodes (111): AppearanceChoiceStyle, Bool, Configuration, CategoryMenu, .body, .categories, .p, .space (+103 more)

### Community 31 - "ComputerManager"
Cohesion: 0.06
Nodes (20): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource, registerHubRoutes() (+12 more)

### Community 32 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (58): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+50 more)

### Community 33 - "AgenticKit"
Cohesion: 0.03
Nodes (42): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene (+34 more)

### Community 34 - "KnowledgeStore"
Cohesion: 0.03
Nodes (52): ServerRole, SessionMetadataLookup, ComputerRegistry, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation (+44 more)

### Community 35 - "push-notification-service.ts"
Cohesion: 0.05
Nodes (56): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+48 more)

### Community 36 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (29): RemoteResync, RemoteSessionRead, pairedNode(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers (+21 more)

### Community 37 - "SessionService"
Cohesion: 0.04
Nodes (6): registerNodeRoutes(), owns(), ProviderSessionService, dispatchConfirmedQueuedPromptOnOwner(), SessionService, skipFailedPromptOnOwner()

### Community 38 - "ReadingDocument"
Cohesion: 0.03
Nodes (77): .line, LocalDocument, html, mermaid, AttributedString, Self, Block, Heading (+69 more)

### Community 39 - "BackgroundTaskSnapshot"
Cohesion: 0.04
Nodes (53): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+45 more)

### Community 40 - "OracleVoiceCoordinator"
Cohesion: 0.05
Nodes (30): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+22 more)

### Community 41 - "DialogFrame.tsx"
Cohesion: 0.04
Nodes (65): refocusLostQueueHold(), fillStatusRow(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims() (+57 more)

### Community 42 - "SessionDetail"
Cohesion: 0.04
Nodes (13): isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), TerminalFormContinuation, terminalFormSteps(), terminalRefusedText(), FakeSessionService, TerminalFormReplyError (+5 more)

### Community 43 - "transcription-service.ts"
Cohesion: 0.04
Nodes (56): initializeAudioOwners(), LegacyAudioOwners, collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf() (+48 more)

### Community 44 - "SpeechModelId"
Cohesion: 0.05
Nodes (56): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+48 more)

### Community 45 - "Foundation"
Cohesion: 0.03
Nodes (43): TunnelProvider, entra, github, .name, Session, .phoneQuestion, DevicePrompt, Bool (+35 more)

### Community 46 - "host-telemetry.ts"
Cohesion: 0.04
Nodes (63): fixtureScheduleRuns, fixtureSchedules, bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner() (+55 more)

### Community 47 - "PhoneModel"
Cohesion: 0.04
Nodes (58): PhoneLogin, PhoneLoginBrowser, Bool, Key, .body, AttentionTracker, Change, clearDrafts (+50 more)

### Community 48 - "TranscriptSelection"
Cohesion: 0.05
Nodes (46): CGRect, TranscriptAutoscroll, NSPoint, SessionValue, id, path, title, SessionValueActions (+38 more)

### Community 49 - "oracle-voice-worker.ts"
Cohesion: 0.05
Nodes (37): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+29 more)

### Community 50 - "PhonePairing"
Cohesion: 0.04
Nodes (67): PhoneLoginKeys, .body, FollowLatest, .latest, Content, ScrollViewProxy, Turn, .author (+59 more)

### Community 51 - "AdminComputer"
Cohesion: 0.05
Nodes (57): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+49 more)

### Community 52 - "active-sessions.ts"
Cohesion: 0.05
Nodes (61): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+53 more)

### Community 53 - "session-resources.ts"
Cohesion: 0.06
Nodes (56): ActiveClaudeQuery, ClaudeResources, releases, session, snapshot, claudeMcp(), claudeSkillNames(), copilotMcp (+48 more)

### Community 54 - "sampler.ts"
Cohesion: 0.05
Nodes (57): hubOptions(), prefixes, session, trusted, untrusted, counter(), counterDelta(), CpuCounters (+49 more)

### Community 55 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (51): apps, directories, config, VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES (+43 more)

### Community 56 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 57 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (35): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+27 more)

### Community 58 - "controls.tsx"
Cohesion: 0.05
Nodes (64): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, modelSwitchTarget(), configureRuntime(), getManager(), updateManagerSettings() (+56 more)

### Community 59 - "oracle-voice-security.test.ts"
Cohesion: 0.03
Nodes (47): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), messageParams, sendSchema, settingsSchema (+39 more)

### Community 60 - "CopilotSessionLike"
Cohesion: 0.04
Nodes (40): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), QueuedDelivery (+32 more)

### Community 61 - "pwa.ts"
Cohesion: 0.06
Nodes (70): AppVersion, parseAppVersion(), PushDeviceSummary, HubHealth, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices() (+62 more)

### Community 62 - "TmuxTerminalSessionController"
Cohesion: 0.05
Nodes (43): startAgentAfterClear(), afterExit(), awaitingRelaunch(), configuredRuntime(), copilotCommand(), parseTerminalUpdateNotice(), processAncestors(), processCommand() (+35 more)

### Community 63 - "ProfileSession"
Cohesion: 0.05
Nodes (55): Bool, URLRequest, TunnelGrant, .debugDescription, .description, .expired, .saved, Action (+47 more)

### Community 64 - "Hashable"
Cohesion: 0.07
Nodes (47): KnowledgeRoot, Call, Details, exact(), ExactText, Frozen, .fields, Point (+39 more)

### Community 65 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (71): addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue(), boundedText() (+63 more)

### Community 66 - "NewPhoneSession"
Cohesion: 0.03
Nodes (58): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, opened, oracle, roster (+50 more)

### Community 67 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (28): ENVIRONMENT, InstantChild, main(), ParakeetChildOptions, abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS (+20 more)

### Community 68 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (40): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+32 more)

### Community 69 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (62): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents() (+54 more)

### Community 70 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (35): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+27 more)

### Community 71 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (62): exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens, startCopilot() (+54 more)

### Community 72 - "transcription-models.ts"
Cohesion: 0.05
Nodes (61): DictationCapabilities, BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema (+53 more)

### Community 73 - "oracle-voice/capture.ts"
Cohesion: 0.06
Nodes (24): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+16 more)

### Community 74 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (38): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+30 more)

### Community 75 - "live-dictation-benchmark.ts"
Cohesion: 0.05
Nodes (44): execFileAsync, RealVoiceState, batchText(), Clip, dictate(), fixtureDirectory, listen(), main() (+36 more)

### Community 76 - "Composer"
Cohesion: 0.05
Nodes (47): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .oracle (+39 more)

### Community 77 - "PhoneDocument"
Cohesion: 0.04
Nodes (54): .pages, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+46 more)

### Community 78 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (42): scale, { values }, oracleHostStatusFixture(), fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget (+34 more)

### Community 79 - "LiveDictationSession"
Cohesion: 0.05
Nodes (21): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), DictationLimitError (+13 more)

### Community 80 - "Attachment"
Cohesion: 0.06
Nodes (43): Attachment, Multipart, Bool, Int, Key, Self, URL, ImageUse (+35 more)

### Community 81 - "PanelLayout"
Cohesion: 0.05
Nodes (48): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+40 more)

### Community 82 - "notification-classifier.ts"
Cohesion: 0.07
Nodes (38): computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed(), classifyHostNotification() (+30 more)

### Community 83 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (43): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+35 more)

### Community 84 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (42): DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp() (+34 more)

### Community 85 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 86 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (51): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+43 more)

### Community 87 - "SchedulerStore"
Cohesion: 0.09
Nodes (11): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), SchedulerStore, snapshotDigest() (+3 more)

### Community 88 - "OracleDreamer.tsx"
Cohesion: 0.07
Nodes (47): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), probeHubConnection(), unanswered(), causeFromError(), causeFromGatewayStatus(), causeFromNoAnswer(), connectionNoticeDelay() (+39 more)

### Community 89 - "execTmux"
Cohesion: 0.07
Nodes (43): listSocketPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), endProbeSession(), inactivePermission(), listPaneTargets(), listTmuxSessions() (+35 more)

### Community 90 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 91 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (30): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, open() (+22 more)

### Community 92 - ".sendInternal"
Cohesion: 0.07
Nodes (48): deliveredTextDigest(), composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued() (+40 more)

### Community 93 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 94 - "ASRAsset"
Cohesion: 0.07
Nodes (37): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+29 more)

### Community 95 - "CopilotClientLike"
Cohesion: 0.04
Nodes (38): complete(), event(), sessionWithLog(), start(), CopilotClientLike, directories, fakeClient(), FixtureEvent (+30 more)

### Community 96 - "appChecks"
Cohesion: 0.14
Nodes (32): appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault, orderingChecks() (+24 more)

### Community 97 - "schedules.ts"
Cohesion: 0.06
Nodes (48): pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema, timestamp (+40 more)

### Community 98 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 99 - "NativeLogins"
Cohesion: 0.09
Nodes (32): LoginVault, LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved (+24 more)

### Community 100 - "transcription-engine-config.ts"
Cohesion: 0.07
Nodes (43): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+35 more)

### Community 101 - "ManagedAccess"
Cohesion: 0.10
Nodes (29): T, EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess (+21 more)

### Community 102 - "V2Accent"
Cohesion: 0.05
Nodes (45): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+37 more)

### Community 103 - "PhoneRoot"
Cohesion: 0.06
Nodes (43): Conversation, Target, ConnectionIssue, .body, Launch, disconnected, .id, session (+35 more)

### Community 104 - "workspace-fixtures.ts"
Cohesion: 0.06
Nodes (32): desktop, devices, long, phone, veryLong, devices, BACKGROUND_SESSION_ID, documents (+24 more)

### Community 105 - "FakeVoiceEngine"
Cohesion: 0.06
Nodes (18): FakeVoiceEngine, FakeVoiceEngineCall, identityKey(), isCancelled(), sameGeneration(), VoiceSttEngine, VoiceTtsEngine, VoiceUtteranceAudioFrame (+10 more)

### Community 106 - "WebWorkspace"
Cohesion: 0.07
Nodes (33): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Result (+25 more)

### Community 107 - "DreamerService"
Cohesion: 0.12
Nodes (12): boundedText(), digest(), DreamerService, DreamerUnavailableError, unavailableSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+4 more)

### Community 108 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 109 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 110 - "normalizeKnowledgeRelativePath"
Cohesion: 0.08
Nodes (34): knowledgeFileSchema, knowledgeRelativePathSchema, SessionKnowledgeBinding, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+26 more)

### Community 111 - "notification-center.integration.test.ts"
Cohesion: 0.09
Nodes (14): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+6 more)

### Community 112 - "DeviceSpeech"
Cohesion: 0.08
Nodes (31): selectedSpeechSource(), DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone (+23 more)

### Community 113 - "ScheduleRun"
Cohesion: 0.18
Nodes (6): ScheduleLauncher, SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight(), ScheduleRun

### Community 114 - "Graphite"
Cohesion: 0.05
Nodes (37): CGRect, .body, Accent, agentic, .colors, ember, ocean, rose (+29 more)

### Community 115 - "notification-center.ts"
Cohesion: 0.08
Nodes (33): booleanQuery, filters, params, cursorSchema, identity, kind, NOTIFICATION_LIMIT, NOTIFICATION_RETENTION_MS (+25 more)

### Community 116 - "Origin"
Cohesion: 0.08
Nodes (24): DevTunnel, .browserOnly, .tunnel, UInt16, Origin, Profile, .address, ProfileOffer (+16 more)

### Community 117 - "dreamer-planner.ts"
Cohesion: 0.09
Nodes (35): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+27 more)

### Community 118 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 119 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 120 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (38): assertExactKeys(), canonicalHash(), DISPOSITIONS, emptyState(), eventId(), hasExactKeys(), isEventKind(), isId() (+30 more)

### Community 121 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 122 - "Data"
Cohesion: 0.11
Nodes (21): PhoneAuthorization, Date, DeviceSeal, DraftArchive, .directory, Entry, Envelope, Keys (+13 more)

### Community 123 - "VoiceDraft"
Cohesion: 0.13
Nodes (23): LocalSpeechEvent, failed, text, Bool, Duration, Float, Int, Locale (+15 more)

### Community 124 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 125 - "LocalDocumentPanel"
Cohesion: 0.08
Nodes (28): Bool, Page, WKWebView, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height (+20 more)

### Community 126 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 127 - "FakeVoiceController"
Cohesion: 0.10
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 128 - "ManagerAgent"
Cohesion: 0.12
Nodes (5): errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), uniqueManagerSessionRefs()

### Community 129 - "PromptCards.tsx"
Cohesion: 0.09
Nodes (30): PLAN_FEEDBACK_LIMIT, UserInputField, externalLinkProps(), MarkdownLink(), markdownLinks, newTab, actionLabels, PlanApprovalCard() (+22 more)

### Community 130 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 131 - "tmux-socket-routing.test.ts"
Cohesion: 0.08
Nodes (25): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+17 more)

### Community 132 - "session-prefetch.ts"
Cohesion: 0.09
Nodes (24): PASSIVE_READS_SINCE, versionReadsPassively(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS (+16 more)

### Community 133 - "ScheduleForm.tsx"
Cohesion: 0.12
Nodes (28): scheduleProposalSummary(), FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), FolderPicker(), browse(), editableSchedule() (+20 more)

### Community 134 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (26): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+18 more)

### Community 135 - "OraclePose"
Cohesion: 0.07
Nodes (32): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+24 more)

### Community 136 - "VoiceSessionError"
Cohesion: 0.18
Nodes (6): validatedAudioSender(), asSessionError(), disconnectCause(), EngineVoiceBackendSession, sameUtterance(), VoiceSessionError

### Community 137 - "BrowserLogin"
Cohesion: 0.11
Nodes (21): LoginBrowserPicker, .body, .body, BrowserLogin, LoginBrowser, .name, LoginBrowsers, LoginChoice (+13 more)

### Community 138 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 139 - "recovery-resend-durability.test.ts"
Cohesion: 0.08
Nodes (29): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+21 more)

### Community 140 - "cli-canary.ts"
Cohesion: 0.11
Nodes (17): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+9 more)

### Community 141 - "speech-model-manager.test.ts"
Cohesion: 0.09
Nodes (15): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, speechModelPaths, SpeechWorker, SwitchableSpeechWorker, dataDirectory() (+7 more)

### Community 142 - ".request"
Cohesion: 0.11
Nodes (18): Additional, OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Error (+10 more)

### Community 143 - "LoginIssue"
Cohesion: 0.08
Nodes (29): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Task (+21 more)

### Community 144 - "ManagedChecks.swift"
Cohesion: 0.14
Nodes (23): AccessFixture, .body, approve(), CheckFailure, connectTimeoutChecks(), directRestoreChecks(), FixtureVault, interruptionChecks() (+15 more)

### Community 145 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (30): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+22 more)

### Community 146 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (28): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS (+20 more)

### Community 147 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 148 - "NSObject"
Cohesion: 0.08
Nodes (16): AppDelegate, NSMenu, ComposerInput, DraftEditor, Bool, CGSize, Color, Int (+8 more)

### Community 149 - "HubEvent"
Cohesion: 0.08
Nodes (25): TerminalPermissionReplyState, ComputerManagerEvents, DreamerProgressEntry, PersistedCursor, NotificationCursor, Row, SdkRestartRecovery, FinishedSession (+17 more)

### Community 150 - "server/skill-settings.ts"
Cohesion: 0.13
Nodes (20): frontmatterFields(), frontmatterReason(), readBounded(), revision(), registerSkillSettingsRoutes(), applications, directories, fixture() (+12 more)

### Community 151 - "useLiveDictation"
Cohesion: 0.09
Nodes (11): LiveDictationCallbacks, lineMeasure(), LiveDictation, LiveDictationClientLike, LiveDictationDependencies, FakeClient, layOut(), setup() (+3 more)

### Community 152 - "V2Controls.swift"
Cohesion: 0.10
Nodes (22): .mode, Bool, Configuration, Content, Value, View, Void, V2Badge (+14 more)

### Community 153 - "ManagerMessage"
Cohesion: 0.11
Nodes (6): FakeManager, FakeVoiceState, ManagerRouteAgent, registerManagerRoutes(), unavailableSnapshot(), ManagerMessage

### Community 154 - "node:fs/promises"
Cohesion: 0.07
Nodes (17): directories, question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture() (+9 more)

### Community 155 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 156 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 157 - "activity-runs.ts"
Cohesion: 0.11
Nodes (26): activityKindFromMessage(), activityPresentation(), compactActivityText(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+18 more)

### Community 158 - "SentHistoryView"
Cohesion: 0.12
Nodes (22): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+14 more)

### Community 159 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 160 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 161 - "kept-audio.ts"
Cohesion: 0.17
Nodes (24): DICTATION_LIMITS, keepingAudio(), changed(), database(), discardRecording(), discardRecordings(), finishRecording(), keepAudio() (+16 more)

### Community 162 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 163 - "user-input-form.ts"
Cohesion: 0.12
Nodes (24): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+16 more)

### Community 164 - "session-transcript.ts"
Cohesion: 0.12
Nodes (24): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), prefetchCandidates(), carrySnapshotTranscripts(), currentSessionEventSequence(), nextSessionEventSequence() (+16 more)

### Community 165 - "HubError"
Cohesion: 0.07
Nodes (29): HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable, invalidAttachment (+21 more)

### Community 166 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 167 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (24): authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord(), ManagerStructuredMemoryFormattedContext (+16 more)

### Community 168 - "live-dictation-client.ts"
Cohesion: 0.16
Nodes (13): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, cancelled(), ClientState, DictationClientError (+5 more)

### Community 169 - "LocalSpeechModel"
Cohesion: 0.09
Nodes (14): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+6 more)

### Community 170 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 171 - "check-workspace-review-regressions.ts"
Cohesion: 0.08
Nodes (22): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+14 more)

### Community 172 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+18 more)

### Community 173 - "dreamer-service.ts"
Cohesion: 0.12
Nodes (22): DreamerPlanDraft, DreamerPlannerInput, projectDreamerRegistry(), projectRegistryEntry(), DreamerPlannerExecutionInput, planWithFingerprints(), publicSnapshot(), safeRunError() (+14 more)

### Community 174 - "withTimeout"
Cohesion: 0.12
Nodes (7): delay(), discover(), ManagerSdkClient, TURN_ACTIVITY, TurnError, withTimeout(), ManagerSkillSummary

### Community 175 - "ManagerProactiveCoordinator"
Cohesion: 0.17
Nodes (6): batchMessageId(), isTerminal(), lifecycles(), ManagerProactiveCoordinator, fixture(), managed()

### Community 176 - "session-categories.ts"
Cohesion: 0.16
Nodes (24): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing() (+16 more)

### Community 177 - "knowledge-tree.ts"
Cohesion: 0.12
Nodes (25): WorkspaceEntry, cancelKnowledgeRestore(), collapseKnowledgeTree(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder(), openKnowledgeFolder() (+17 more)

### Community 178 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 179 - "live-dictation-client.test.ts"
Cohesion: 0.09
Nodes (8): PcmCapture, ClientDeps, DictationSocket, fetchDictationCapabilities(), FakeCapture, FakeSocket, json(), setup()

### Community 180 - "use-live-dictation.ts"
Cohesion: 0.13
Nodes (19): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), createListeningLevelSource(), createPcmLevelMeter(), ListeningLevelSource (+11 more)

### Community 181 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 182 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 183 - "BrowserTestSessionService"
Cohesion: 0.09
Nodes (11): RFC-9110, BrowserTestSessionService, root, serve(), work, runtime(), AcceptedEncodings, FILE_HEADERS (+3 more)

### Community 184 - "scheduler.test.ts"
Cohesion: 0.12
Nodes (16): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, occurrenceKey(), SCHEDULE_RUN_LIMIT, createInput() (+8 more)

### Community 185 - "workspace-browser.ts"
Cohesion: 0.17
Nodes (25): validateKnowledgeRoot(), assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget() (+17 more)

### Community 186 - "src/settings-profile.ts"
Cohesion: 0.11
Nodes (22): isSettingsDeviceId(), isSettingsRevision(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom() (+14 more)

### Community 187 - "voice-recorder.ts"
Cohesion: 0.15
Nodes (18): KeptAudio, ORACLE, UNSAVED, CONSTRAINTS, forget(), keepReady(), letGo(), microphonePermission() (+10 more)

### Community 188 - "renderer.ts"
Cohesion: 0.11
Nodes (14): render, scope, DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker (+6 more)

### Community 189 - "Focus"
Cohesion: 0.09
Nodes (21): Focus, oracle, search, session, side, transcript, Inspector, .body (+13 more)

### Community 190 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (18): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+10 more)

### Community 191 - "session-directory.ts"
Cohesion: 0.18
Nodes (18): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+10 more)

### Community 192 - "manager-tools.test.ts"
Cohesion: 0.13
Nodes (10): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits, claudeModels, computers, copilotModels (+2 more)

### Community 193 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 194 - "isTerminalComposerFooter"
Cohesion: 0.11
Nodes (24): boxedComposerFrame(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFrameText(), composerHasFocus(), composerHasRightSide(), composerRowText(), cursorComposerFrame() (+16 more)

### Community 195 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 196 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 197 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 198 - ".observe"
Cohesion: 0.14
Nodes (11): cloneState(), isDisposition(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId() (+3 more)

### Community 199 - "SessionScheduleLauncher"
Cohesion: 0.22
Nodes (6): provenance(), SessionScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation, ScheduleStopAcknowledgement, ScheduleTargetUnavailableError

### Community 200 - "session-category-routes.ts"
Cohesion: 0.10
Nodes (16): createSchema, deleteSchema, keys(), moveSchema, name, paramsSchema, parse(), registerSessionCategoryRoutes() (+8 more)

### Community 201 - "session-reply-durability.test.ts"
Cohesion: 0.12
Nodes (18): AdmittedSend, assistantFixture(), claudeFixture(), claudeRunFixture(), clearedAnswerFixture(), copilotFixture(), copilotRunFixture(), disk (+10 more)

### Community 202 - "ActivityRow.tsx"
Cohesion: 0.19
Nodes (18): TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, ActivityFocusHandoff, activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), formatActivityDuration() (+10 more)

### Community 203 - "phone-login.ts"
Cohesion: 0.09
Nodes (19): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginIssuer (+11 more)

### Community 204 - "session-unread.pw.ts"
Cohesion: 0.10
Nodes (12): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks (+4 more)

### Community 205 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 206 - "ManagerStructuredMemoryStore"
Cohesion: 0.23
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 207 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 208 - "settings-profile-store.ts"
Cohesion: 0.17
Nodes (13): SettingsProfileState, applySettingsChanges(), applySettingsImport(), isSettingsProfileKey(), SettingsProfileRecord, SettingsRequestError, sizeChecked(), validateSettingsChanges() (+5 more)

### Community 209 - "ScheduleProposalCards.tsx"
Cohesion: 0.17
Nodes (21): scheduleProviderUnavailableReason(), getSchedule(), listScheduleProposals(), resolveScheduleProposal(), days, labels, proposalChanges(), proposalConsequence() (+13 more)

### Community 210 - "HostMonitorView.test.tsx"
Cohesion: 0.16
Nodes (19): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+11 more)

### Community 211 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 212 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 213 - "markdown-navigation.ts"
Cohesion: 0.16
Nodes (21): followMarkdownLink(), MarkdownImage(), BreadcrumbSegment, breadcrumbSegments(), DocumentLink, headingSlug(), headingText(), inlineText() (+13 more)

### Community 214 - "pipeline.test.tsx"
Cohesion: 0.15
Nodes (17): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+9 more)

### Community 215 - "ManagerProactiveInbox"
Cohesion: 0.20
Nodes (6): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 216 - "use-session-categories.ts"
Cohesion: 0.16
Nodes (19): CategoryState, CollapsedCategoryShows, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange(), sessionRefs() (+11 more)

### Community 217 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (13): drawnInParts(), isDrawnInParts(), DrawStep, defaultDocumentRenderer(), MarkdownDocumentView, nothing, notStarted, onPage() (+5 more)

### Community 218 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 219 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 220 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 221 - ".updateMessage"
Cohesion: 0.18
Nodes (4): automaticPayload(), checkContent(), messagePriority(), ManagerStatus

### Community 222 - "SessionKnowledgeStore"
Cohesion: 0.22
Nodes (3): bindingKey(), nextBindingRevision(), SessionKnowledgeStore

### Community 223 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (10): claude(), clearFixture(), copilot(), disk, drained, event(), fixtures, releases (+2 more)

### Community 224 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 225 - "LastOpenedSessionStore"
Cohesion: 0.17
Nodes (12): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+4 more)

### Community 226 - "session-clear-transcript.test.ts"
Cohesion: 0.13
Nodes (6): SessionAdmissions, disk, fixtures, gate(), holdTurnWrite(), releases

### Community 227 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 228 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 229 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 230 - "PhoneSystemBrowser"
Cohesion: 0.20
Nodes (13): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, Unavailable (+5 more)

### Community 231 - "live-dictation.pw.ts"
Cohesion: 0.14
Nodes (13): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+5 more)

### Community 232 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 233 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 234 - "MermaidDiagram.tsx"
Cohesion: 0.18
Nodes (17): claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing, ExpandedMermaid(), hideMermaidTooltips(), keepTooltipInView(), measuringContainer() (+9 more)

### Community 235 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 236 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (11): LocalDocumentRenderer, .shell, Bool, CGFloat, Never, Task, Void, WKContentRuleList (+3 more)

### Community 237 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 238 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 239 - "SettingsProfileSnapshot"
Cohesion: 0.20
Nodes (7): profile(), profileStore(), SettingsProfileStore, directories, store(), SettingsProfileSnapshot, SettingsProfileTransport

### Community 240 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 241 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+8 more)

### Community 242 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 243 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 244 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 245 - "oracle-dock.pw.ts"
Cohesion: 0.14
Nodes (7): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher(), fixtureKnowledgeFiles

### Community 246 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 247 - "connection-record.ts"
Cohesion: 0.20
Nodes (11): dropSchema, registerConnectionDropRoute(), apps, route(), CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause (+3 more)

### Community 248 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 249 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 250 - "AccessBrowser"
Cohesion: 0.21
Nodes (10): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, Result (+2 more)

### Community 251 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 252 - "draft-span.ts"
Cohesion: 0.23
Nodes (14): beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText(), paragraphSeparator(), rebaseSpan() (+6 more)

### Community 253 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 254 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 255 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 256 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 257 - "registerSessionKnowledgeRoutes"
Cohesion: 0.29
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 258 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 259 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 260 - "session-knowledge-routes.ts"
Cohesion: 0.13
Nodes (10): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+2 more)

### Community 261 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 262 - "ConversationAttachment.tsx"
Cohesion: 0.24
Nodes (12): CopyTextButton(), copy(), copyText(), copyWithSelection(), AttachmentChip(), copy(), ConversationAttachmentParagraph(), conversationAttachmentPrefix (+4 more)

### Community 263 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 264 - "dreamer-routes.ts"
Cohesion: 0.18
Nodes (11): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+3 more)

### Community 266 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 267 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 268 - "pending-echo.ts"
Cohesion: 0.26
Nodes (10): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 269 - "ProfileError"
Cohesion: 0.15
Nodes (13): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+5 more)

### Community 270 - "Receiver"
Cohesion: 0.23
Nodes (7): Receiver, Bool, Int, NSEvent, NSPoint, Session, WorkspaceNumberKeys

### Community 272 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 273 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 274 - "closed-sessions.ts"
Cohesion: 0.24
Nodes (12): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), markdown (+4 more)

### Community 275 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 276 - "SidebarRows"
Cohesion: 0.24
Nodes (10): .remaining, Group, .id, SidebarRows, Bool, Category, Int, Key (+2 more)

### Community 277 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 278 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 280 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 281 - "ComputersDialog.tsx"
Cohesion: 0.27
Nodes (9): addComputer(), reconnectComputer(), replaceComputer(), ComputersBody(), reconnect(), submit(), submitReplacement(), ComputersBodyProps (+1 more)

### Community 282 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 283 - "OracleConversation"
Cohesion: 0.24
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 284 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 285 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 286 - "isWithin"
Cohesion: 0.31
Nodes (8): isWithin(), createSessionForkWorktree(), execute, execute, unavailable(), ValidateDirectory, builtinSkillDirectories(), newestStableFirst()

### Community 287 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 288 - "PromptLoopback"
Cohesion: 0.27
Nodes (7): TunnelLoginProtocol, PromptLoopback, Bool, NSXPCConnection, NSXPCListener, Sendable, XPCChecks

### Community 289 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 290 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 291 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 292 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 293 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 294 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 295 - "push-routes.ts"
Cohesion: 0.20
Nodes (9): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, testNotificationSchema (+1 more)

### Community 296 - ".persist"
Cohesion: 0.24
Nodes (3): pairingStateFor(), SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError

### Community 297 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 298 - "ActivityRow.test.tsx"
Cohesion: 0.24
Nodes (5): bashDetail(), output, raw, runningDetail(), text()

### Community 299 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 300 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 301 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 302 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 303 - "session-knowledge-store.test.ts"
Cohesion: 0.25
Nodes (6): SessionKnowledgeConflictError, disk, fixture(), fixtures, releases, root()

### Community 304 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 305 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 306 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 307 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 308 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 309 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 310 - "workspace-browser.test.ts"
Cohesion: 0.25
Nodes (3): directories, readdirWithFileTypes, swapAfterDiscovery()

### Community 311 - "Appearance.swift"
Cohesion: 0.38
Nodes (4): AppearanceScope, Content, View, View

### Community 313 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 314 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 317 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.38
Nodes (4): benchmarkState(), now(), openFixture(), MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES

### Community 318 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 319 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 323 - "skill-settings-jsonc.ts"
Cohesion: 0.60
Nodes (4): document(), parseSkillSettings(), replaceDisabledSkills(), Token

### Community 324 - "use-foreground-handoff.ts"
Cohesion: 0.47
Nodes (3): foregroundHandoffTimeoutMs, Handoff, useForegroundHandoff()

### Community 325 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 326 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 327 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 330 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 333 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2492 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2487 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4434 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Desk` connect `Desk` to `Workspace`, `String`, `KnowledgeBrowser`, `V2Accent`, `BrowserLogin`, `WebWorkspace`, `.request`, `Binding`, `Attachment`, `PanelLayout`, `Receiver`, `LoginIssue`, `SidebarRows`, `AccessBrowser`, `Focus`, `ProfileSession`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `Workspace` connect `Workspace` to `Hashable`, `String`, `KnowledgeBrowser`, `VoiceDraft`, `Hub`, `Binding`, `DeviceSpeech`, `AdminComputer`, `HubSchedule`, `Data`, `OracleConversation`, `Preferences`, `SentHistoryView`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `Workspace`, `NewPhoneSession`, `NativeLogins`, `String`, `ManagedAccess`, `KnowledgeBrowser`, `ReadingDocument`, `HubSchedule`, `ProfileSession`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `referToSession()`) actually correct?**
  _`AppWorkspace()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2492 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.015547792150568092 - nodes in this community are weakly interconnected._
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
- `docs/superpowers/specs/2026-12-31-session-references-design.md`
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
