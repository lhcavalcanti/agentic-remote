# Agentic Remote - Graphify code map

Snapshot: `cc07d679253f2a3d338b734d36287de27f412916cb5a90b2912136146650b462`

Source checkout: `e5b7725e6e0201f70573c33fddfa95a13a19550f`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1028 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1028 files · ~1,688,748 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 15468 nodes · 44673 edges · 343 communities (289 shown, 36 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3241 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- View
- String
- AppWorkspace
- api.ts
- Workspace
- KnowledgeBrowser
- AgentService
- PhoneModel
- ReadingDocument
- SessionStore
- Hub
- SessionDetail
- transcription-models.ts
- App.tsx
- oracle-voice.ts
- Computer
- AgenticKit
- HubSchedule
- ManagerAssistant.tsx
- app.ts
- SessionNavigation.tsx
- contracts.ts
- react
- ProfileSession
- transcription-service.ts
- .takeInTranscript
- ManagedSession
- hub-routes.ts
- sections.tsx
- oracle-voice-child.ts
- ManagerStore
- BackgroundTaskSnapshot
- SessionService
- workspace-fixtures.ts
- Data
- push-notification-service.ts
- agent-service.ts
- manager-structured-memory.ts
- manager.ts
- KnowledgeStore
- claude-agent-service.ts
- terminal-session.ts
- transcription-model-routes.test.ts
- OracleVoiceCoordinator
- RemoteNodeClient
- schedules.ts
- TmuxTerminalSessionController
- session-store-providers.test.ts
- dictation.ts
- VoiceCapture
- dreamer-store.ts
- manager-tools.ts
- live-dictation-client.ts
- agentic-remote-promotion-monitor
- oracle-voice-benchmark.ts
- shared/settings-profile.ts
- .sendInternal
- oracle-voice-soak.ts
- oracle-voice-integration.test.ts
- parakeet-worker.ts
- pwa.ts
- notification-center.integration.test.ts
- send-matrix.integration.test.ts
- CopilotClientLike
- tmux-test-helpers.ts
- live-dictation-session.ts
- active-sessions.ts
- oracle-voice-security.test.ts
- dictation-routes.test.ts
- AgentProvider
- background-task-adapter.ts
- oracle-voice-routes.test.ts
- ScheduleRun
- session-knowledge-store.ts
- manager-agent.ts
- oracle-voice-worker.ts
- use-live-dictation.ts
- phone-login-issuer.ts
- ManagerAgent
- session-category-routes.test.ts
- ui-locks.pw.ts
- AdminComputer
- ASRAsset
- SchedulerStore
- agentic-remote
- live-dictation-benchmark.ts
- Composer
- UserInputReplyInput
- parakeet-child.ts
- speech-model-downloads.ts
- cli-canary.ts
- manager-structured-memory-validation.ts
- sampler.ts
- Desk
- PreviewFeaturesSettings.test.tsx
- oracle-task-store.ts
- notification-classifier.ts
- PhoneUITests
- recovery-resend-durability.test.ts
- agent-service.test.ts
- launch-identity.test.ts
- VoiceDraft
- DeviceSpeech
- session-prefetch.ts
- Profile
- VoiceSessionError
- agentic-remote-gate
- DialogFrame.tsx
- ConnectedSweep
- ManagerMessage
- dreamer-progress.ts
- DreamerService
- bundle
- PanelLayout
- manager-proactive-inbox.ts
- FakeSessionService
- manager-context.ts
- shell.ts
- VoicePlayback
- dependencies
- FakeVoiceController
- terminal-session.test.ts
- LocalDocumentRenderer
- LocalDocumentRenderer
- schedule-recurrence.ts
- devDependencies
- dreamer-planner.ts
- ManagerSnapshot
- agentic-remote-promotion-setup
- ScheduleForm.tsx
- client.test.ts
- response-compression.test.ts
- full-gate.test.ts
- ReaderWindow
- config.rs
- markdown-navigation.ts
- BackgroundTasksDialog.tsx
- session-unread.pw.ts
- knowledge-tree.ts
- ComposerEditor
- SessionOrderStore
- OracleDreamer.tsx
- FileView
- ManagerProactiveInbox
- oracle-voice-segments.ts
- sign-in-expired.pw.ts
- Input
- oracle-dock.pw.ts
- dreamer-service.ts
- service.ts
- ScheduleWorktreeService
- activity-runs.ts
- server/skill-settings.ts
- tmux-errors.ts
- PromptCards.tsx
- use-markdown-document.test.tsx
- ASRDecoder
- LocalSpeechModel
- capture-workspace.ts
- session-patch-browser.ts
- dreamer-service.test.ts
- ManagerProactiveCoordinator
- Graphite
- session-categories.ts
- host-telemetry.ts
- scripts
- OracleConversation
- session-directory.ts
- manager-tools.test.ts
- ManagerAttachment
- workspace-browser.ts
- use-markdown-document.ts
- dreamer-schedule.ts
- compilerOptions
- SessionCategoryStore
- scheduler.test.ts
- pipeline.ts
- HubError
- vite.config.ts
- oracle-voice-tickets.ts
- PhoneSystemBrowser
- transcript-window.ts
- normalizeKnowledgeRelativePath
- session-reply-durability.test.ts
- user-input-form.ts
- ASRSpeech
- Receiver
- compilerOptions
- session-category-store.test.ts
- oracle-status.test.ts
- ReaderWorkspace
- AppDelegate
- .reveal
- compilerOptions
- .toolHost
- plan-approval.ts
- OnlineRecognizer
- ActivityRow.tsx
- MessageTime.tsx
- compilerOptions
- terminal-form-deadline.test.ts
- compilerOptions
- HostTelemetrySampler
- ManagerMemory
- scripts
- HostMonitorView.test.tsx
- promotion-monitor.test.ts
- tmux-socket-routing.test.ts
- ActivityDetails.tsx
- BoundedQueue
- DocumentSurface
- session-reorder.pw.ts
- ChatMessage
- closed-sessions.ts
- lib.rs
- FixtureAudio
- Service
- NSObject
- transport.test.ts
- LastOpenedSessionStore
- QueueRecoverySheet
- ASRSession
- LoginIssue
- fake-vad.ts
- package.json
- shared/skill-settings.ts
- theme-contrast.test.ts
- SidebarRows
- desktop.json
- scheduler-routes.test.ts
- ConversationAttachment.tsx
- pipeline.test.tsx
- LoginClient
- HubSafari
- Handler
- ShellState
- .oxlintrc.json
- settings-local.json
- isRecord
- manager-proactive-inbox.test.ts
- session-scope.test.ts
- pending-echo.ts
- SampleSpeech
- fixture.py
- recently-closed.pw.ts
- html-preview.ts
- session-prefetch.test.ts
- document-render.pw.ts
- command-catalog-cache.test.ts
- SessionAdmissions
- isWithin
- ActivityRow.test.tsx
- sent-message.ts
- CompositionHost
- ProfileError
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- alerts.test.ts
- HostSnapshot
- terminal-approval-events.ts
- .splitter
- Browser
- logs-cli.test.ts
- promotion-setup-execution.test.ts
- bridge.rs
- SkillsSettings.tsx
- Phase
- parity_fixture.py
- Roster
- handle_deep_links
- build-ui-tokens.ts
- release-publication.test.ts
- workspace-browser.test.ts
- session-list-collisions.test.ts
- Launch
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- manager-automatic.ts
- settings.ts
- DocumentViewControls.tsx
- KnowledgePosition
- Events
- hub_admin_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- markdownComponentsFor
- asr-bundle.sh
- Directory.Item
- promotion-setup.test.ts
- appearance.ts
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
- EnvironmentValues
- .fluidSheet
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
1. `AppWorkspace()` - 458 edges
2. `Workspace` - 395 edges
3. `AgentService` - 359 edges
4. `SessionDetail` - 353 edges
5. `SessionStore` - 234 edges
6. `ManagedSession` - 198 edges
7. `buildApp()` - 181 edges
8. `Desk` - 145 edges
9. `ClaudeAgentService` - 144 edges
10. `ComputerManager` - 142 edges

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

## Communities (343 total, 36 thin omitted)

### Community 0 - "View"
Cohesion: 0.01
Nodes (283): Binding, dismiss, AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View (+275 more)

### Community 1 - "String"
Cohesion: 0.02
Nodes (234): OracleAvatar, orbit, pixel, V2Accent, agentic, ember, ocean, rose (+226 more)

### Community 2 - "AppWorkspace"
Cohesion: 0.02
Nodes (259): terminalSendOptions(), newSessionCategoryId(), sessionCategoryName(), sessionCategoryOf(), sessionFileValidationError(), askSession(), readKnowledgeFile(), saveSessionHidden() (+251 more)

### Community 3 - "api.ts"
Cohesion: 0.02
Nodes (222): AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus() (+214 more)

### Community 4 - "Workspace"
Cohesion: 0.02
Nodes (131): Target, .canAdminister, .browserOnly, EventFeed, HubSignal, catalog, oracle, roster (+123 more)

### Community 5 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (163): Int, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+155 more)

### Community 6 - "AgentService"
Cohesion: 0.03
Nodes (24): agentMode(), AgentService, commandShortcut(), isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), normalizedTitle(), removeCopilotSessionFiles(), RuntimeConfigurationError (+16 more)

### Community 7 - "PhoneModel"
Cohesion: 0.02
Nodes (168): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+160 more)

### Community 8 - "ReadingDocument"
Cohesion: 0.02
Nodes (153): LocalDocument, html, mermaid, AttributedString, Bool, Self, Block, Kind (+145 more)

### Community 9 - "SessionStore"
Cohesion: 0.03
Nodes (100): complete(), event(), sessionWithLog(), start(), fixture(), restart(), directories, fakeClient() (+92 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (117): Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel, .fresh (+109 more)

### Community 11 - "SessionDetail"
Cohesion: 0.03
Nodes (32): ClaudeAgentService, isMissingClaudeSessionError(), preparePrompt(), observe(), answer(), claudeRequest(), copilotRequest(), claudeFixture() (+24 more)

### Community 12 - "transcription-models.ts"
Cohesion: 0.03
Nodes (112): ParakeetWorkerState, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, LocalTranscriptionModelsOptions, realpathOrSelf() (+104 more)

### Community 13 - "App.tsx"
Cohesion: 0.02
Nodes (126): hasForegroundTurn(), hasRunningBackgroundAgent(), MessageRole, eventReconnectDelay(), isManagerEvent(), turnEnded(), listClosedSessions(), ActivityRowStates (+118 more)

### Community 14 - "oracle-voice.ts"
Cohesion: 0.03
Nodes (111): ActiveBackendSession, installFakeBrowserVoice(), ScriptedUtterance, Window, execFileAsync, RealVoiceState, apps, directories (+103 more)

### Community 15 - "Computer"
Cohesion: 0.02
Nodes (120): opened, .supportsHostHistory, .line, Computer, .options, Models, RuntimeChoice, RuntimeModel (+112 more)

### Community 16 - "AgenticKit"
Cohesion: 0.02
Nodes (67): Action, AgenticKit, AppKit, OracleAction, backend, confirm, edit, remove (+59 more)

### Community 17 - "HubSchedule"
Cohesion: 0.03
Nodes (96): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+88 more)

### Community 18 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (109): DICTATION_OWNER_CHANGED_MESSAGE, proactivePromptEvents(), MANAGER_REMOVED_ATTACHMENTS_REASON, cancelManager(), editQueuedManagerMessage(), fileUploadBody(), getTranscriptionOwner(), removeManagerFile() (+101 more)

### Community 19 - "app.ts"
Cohesion: 0.02
Nodes (77): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, root, serve(), work (+69 more)

### Community 20 - "SessionNavigation.tsx"
Cohesion: 0.03
Nodes (108): CategoryState, CollapsedCategoryShows, SessionCategory, defaultForkTitle(), getProviderRuntimeOptions(), handleDragEnd(), SessionStatusline(), KnowledgeRootSelector() (+100 more)

### Community 21 - "contracts.ts"
Cohesion: 0.04
Nodes (86): AgentServiceEvents, ClaudeAgentServiceEvents, RemoteSessionListing, directories, disk, DirectoryScope, withSessionCreateBoundary(), ClaudeFakeSessionService (+78 more)

### Community 22 - "react"
Cohesion: 0.03
Nodes (83): react, hub(), CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags (+75 more)

### Community 23 - "ProfileSession"
Cohesion: 0.03
Nodes (78): Additional, AppearancePreferences, .accent, .avatar, .density, CGFloat, URL, UserDefaults (+70 more)

### Community 24 - "transcription-service.ts"
Cohesion: 0.03
Nodes (80): initializeAudioOwners(), LegacyAudioOwners, collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf() (+72 more)

### Community 25 - ".takeInTranscript"
Cohesion: 0.04
Nodes (57): contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), at(), directories, finish(), launch(), projected() (+49 more)

### Community 26 - "ManagedSession"
Cohesion: 0.05
Nodes (24): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, HOST_ALERT_POLL_INTERVAL_MS, HostTelemetryTarget (+16 more)

### Community 27 - "hub-routes.ts"
Cohesion: 0.02
Nodes (110): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), outdatedNode(), keepEventSocketAlive(), pairedNode() (+102 more)

### Community 28 - "sections.tsx"
Cohesion: 0.04
Nodes (95): RuntimeModelOption, AppearanceSetting, DEFAULT_SESSION_PROVIDER, NewSessionBackendSetting, activateSession(), getHubHealth(), getManager(), getRuntimeOptions() (+87 more)

### Community 29 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (56): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+48 more)

### Community 30 - "ManagerStore"
Cohesion: 0.04
Nodes (56): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, Behavior (+48 more)

### Community 31 - "BackgroundTaskSnapshot"
Cohesion: 0.03
Nodes (58): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+50 more)

### Community 32 - "SessionService"
Cohesion: 0.04
Nodes (6): updateComputerForLaunchIdentity(), registerNodeRoutes(), owns(), ProviderSessionService, dispatchConfirmedQueuedPromptOnOwner(), SessionService

### Community 33 - "workspace-fixtures.ts"
Cohesion: 0.03
Nodes (71): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, expectFillsWindow() (+63 more)

### Community 34 - "Data"
Cohesion: 0.03
Nodes (73): Attachment, Multipart, Bool, Int, Key, Self, URL, ImageUse (+65 more)

### Community 35 - "push-notification-service.ts"
Cohesion: 0.05
Nodes (60): RFC-8030, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision() (+52 more)

### Community 36 - "agent-service.ts"
Cohesion: 0.03
Nodes (96): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+88 more)

### Community 37 - "manager-structured-memory.ts"
Cohesion: 0.04
Nodes (70): benchmarkState(), now(), openFixture(), searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson() (+62 more)

### Community 38 - "manager.ts"
Cohesion: 0.05
Nodes (41): ManagerClientDefaults, ManagerMessageRole, ManagerMessageState, ManagerSubmissionSource, ResolveManagerConfirmationInput, VoiceCapabilities, VoiceServerControl, captureClientError() (+33 more)

### Community 39 - "KnowledgeStore"
Cohesion: 0.03
Nodes (60): SessionMetadataLookup, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState (+52 more)

### Community 40 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (72): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+64 more)

### Community 41 - "terminal-session.ts"
Cohesion: 0.03
Nodes (91): composer(), processAdapter, afterExit(), boxedComposerFrame(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFocusedPanes, composerFrameText() (+83 more)

### Community 42 - "transcription-model-routes.test.ts"
Cohesion: 0.04
Nodes (74): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+66 more)

### Community 43 - "OracleVoiceCoordinator"
Cohesion: 0.05
Nodes (28): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+20 more)

### Community 44 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (18): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, RemoteNodeClient (+10 more)

### Community 45 - "schedules.ts"
Cohesion: 0.05
Nodes (73): proposalInput, LaunchPrimitives, recordScheduleReplacement(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), pairingMetadata, pairingPins (+65 more)

### Community 46 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (39): listSocketPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), sessionLaunchCommand(), awaitingRelaunch(), copilotCommand(), endProbeSession() (+31 more)

### Community 47 - "session-store-providers.test.ts"
Cohesion: 0.04
Nodes (42): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+34 more)

### Community 48 - "dictation.ts"
Cohesion: 0.06
Nodes (45): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+37 more)

### Community 49 - "VoiceCapture"
Cohesion: 0.05
Nodes (29): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+21 more)

### Community 50 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (48): DreamerHistoryEntry, assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+40 more)

### Community 51 - "manager-tools.ts"
Cohesion: 0.05
Nodes (43): APPROVE_WORDS, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools(), closeCapReached() (+35 more)

### Community 52 - "live-dictation-client.ts"
Cohesion: 0.04
Nodes (34): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_LIMITS, DICTATION_PROTOCOL, DictationClientMessage, CaptureDeps, createPcmCapture(), defaultDeps() (+26 more)

### Community 53 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 54 - "oracle-voice-benchmark.ts"
Cohesion: 0.04
Nodes (63): benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, buildConfig(), CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+55 more)

### Community 55 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (55): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+47 more)

### Community 56 - ".sendInternal"
Cohesion: 0.06
Nodes (69): activeBottomFrame(), backgroundShellsAllow(), busyRowStatus(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine(), clearAutomaticStartupPrompts() (+61 more)

### Community 57 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (35): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+27 more)

### Community 58 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (36): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+28 more)

### Community 59 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (30): InstantChild, ParakeetChildOptions, abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess (+22 more)

### Community 60 - "pwa.ts"
Cohesion: 0.06
Nodes (69): AppVersion, parseAppVersion(), PushDeviceSummary, HubHealth, claimPushDevice(), deletePushSubscription(), getPushDevices(), getPushPublicKey() (+61 more)

### Community 61 - "notification-center.integration.test.ts"
Cohesion: 0.05
Nodes (39): center(), directories, directory(), hub(), now, runtimes, start(), trusted (+31 more)

### Community 62 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (63): findActiveCopilotSessions(), appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents() (+55 more)

### Community 63 - "CopilotClientLike"
Cohesion: 0.03
Nodes (50): CopilotClientLike, directories, fixtures, recoverAndSeed(), releases, sdkRecoveryService(), bootLegacy(), directories (+42 more)

### Community 64 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (65): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), startAgentAfterClear(), exec (+57 more)

### Community 65 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (28): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+20 more)

### Community 66 - "active-sessions.ts"
Cohesion: 0.06
Nodes (51): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveProcesses(), getBootTimeMs(), getClockTicks(), groupLockCandidates() (+43 more)

### Community 67 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (34): FakeVoiceEngine, FakeVoiceEngineCall, identityKey(), isCancelled(), sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+26 more)

### Community 68 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (37): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+29 more)

### Community 69 - "AgentProvider"
Cohesion: 0.04
Nodes (43): TerminalPermissionReplyState, PersistedCursor, NotificationCursor, Row, delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy (+35 more)

### Community 70 - "background-task-adapter.ts"
Cohesion: 0.08
Nodes (67): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+59 more)

### Community 71 - "oracle-voice-routes.test.ts"
Cohesion: 0.05
Nodes (29): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+21 more)

### Community 72 - "ScheduleRun"
Cohesion: 0.11
Nodes (12): provenance(), SessionScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, SchedulerDispatcher, ScheduleReconciliation, ScheduleStopAcknowledgement, ScheduleTargetUnavailableError (+4 more)

### Community 73 - "session-knowledge-store.ts"
Cohesion: 0.06
Nodes (39): bindingKey(), bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, nextBindingRevision(), PairingPolicy, PairingRecord (+31 more)

### Community 74 - "manager-agent.ts"
Cohesion: 0.04
Nodes (36): CreationRuntime, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent (+28 more)

### Community 75 - "oracle-voice-worker.ts"
Cohesion: 0.06
Nodes (28): benchmarkGroup(), VoiceEndUtterance, VoiceGenerationIdentity, VoiceStartUtterance, VoiceSttEngine, VoiceTtsEngine, ActiveSynthesisIdentity, ActiveUtteranceIdentity (+20 more)

### Community 76 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (41): DictationCapabilities, caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan() (+33 more)

### Community 77 - "phone-login-issuer.ts"
Cohesion: 0.06
Nodes (53): phases, port, Attempt, account, checkAccess(), checkCli(), checkedCiphertext(), checkPhoneCredentials() (+45 more)

### Community 78 - "ManagerAgent"
Cohesion: 0.09
Nodes (11): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, capturePrompt(), TurnError, uniqueManagerSessionRefs() (+3 more)

### Community 79 - "session-category-routes.test.ts"
Cohesion: 0.05
Nodes (34): stopActiveCopilotSession(), conversation, directories, hub, transcription, connections, fixture(), managers (+26 more)

### Community 80 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (40): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+32 more)

### Community 81 - "AdminComputer"
Cohesion: 0.06
Nodes (42): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+34 more)

### Community 82 - "ASRAsset"
Cohesion: 0.07
Nodes (36): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+28 more)

### Community 83 - "SchedulerStore"
Cohesion: 0.09
Nodes (13): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore (+5 more)

### Community 84 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 85 - "live-dictation-benchmark.ts"
Cohesion: 0.06
Nodes (45): batchText(), Clip, dictate(), editsFor(), fixtureDirectory, listen(), main(), median() (+37 more)

### Community 86 - "Composer"
Cohesion: 0.05
Nodes (46): Composer, .action, .active, .body, .delegate, .enabled, .field, .foreground (+38 more)

### Community 87 - "UserInputReplyInput"
Cohesion: 0.06
Nodes (11): isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), TerminalFormContinuation, TerminalFormReplyError, TerminalSessionController, PendingPermission, PendingUserInput (+3 more)

### Community 88 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (39): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+31 more)

### Community 89 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 90 - "cli-canary.ts"
Cohesion: 0.06
Nodes (33): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+25 more)

### Community 91 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (52): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+44 more)

### Community 92 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 93 - "Desk"
Cohesion: 0.06
Nodes (42): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+34 more)

### Community 94 - "PreviewFeaturesSettings.test.tsx"
Cohesion: 0.08
Nodes (27): WorkspaceFixtureState, profile(), profileStore(), SettingsProfileState, SettingsProfileStore, directories, store(), applySettingsChanges() (+19 more)

### Community 95 - "oracle-task-store.ts"
Cohesion: 0.09
Nodes (33): setup(), attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp() (+25 more)

### Community 96 - "notification-classifier.ts"
Cohesion: 0.08
Nodes (31): attentionClosed(), attentionSeed(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, notificationIdentity(), record() (+23 more)

### Community 97 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 98 - "recovery-resend-durability.test.ts"
Cohesion: 0.06
Nodes (34): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+26 more)

### Community 99 - "agent-service.test.ts"
Cohesion: 0.06
Nodes (26): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+18 more)

### Community 100 - "launch-identity.test.ts"
Cohesion: 0.05
Nodes (33): ClaudeSdk, cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle(), awaitTermination() (+25 more)

### Community 101 - "VoiceDraft"
Cohesion: 0.10
Nodes (30): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+22 more)

### Community 102 - "DeviceSpeech"
Cohesion: 0.07
Nodes (37): ASRFault, capacity, interrupted, invalid, unavailable, HTTPURLResponse, URLRequest, URLSession (+29 more)

### Community 103 - "session-prefetch.ts"
Cohesion: 0.07
Nodes (36): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE (+28 more)

### Community 104 - "Profile"
Cohesion: 0.06
Nodes (31): Approval, PrivateLAN, Encoder, Key, URL, Appearance, graphite, light (+23 more)

### Community 105 - "VoiceSessionError"
Cohesion: 0.11
Nodes (11): exactArrayBuffer(), rawDataBuffer(), receiveNodeVoiceMessage(), RouteVoiceBackend, validatedAudioSender(), asSessionError(), disconnectCause(), EngineVoiceBackendSession (+3 more)

### Community 106 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 107 - "DialogFrame.tsx"
Cohesion: 0.07
Nodes (34): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+26 more)

### Community 108 - "ConnectedSweep"
Cohesion: 0.19
Nodes (16): ConnectedSweep, .endpoint, NarrowComposer, .body, Bool, CGFloat, CGRect, Int (+8 more)

### Community 109 - "ManagerMessage"
Cohesion: 0.07
Nodes (18): FakeManager, FakeVoiceState, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent (+10 more)

### Community 110 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 111 - "DreamerService"
Cohesion: 0.14
Nodes (6): digest(), DreamerService, DreamerUnavailableError, uniqueSessionRefs(), DreamerSnapshot, OracleTaskAttempt

### Community 112 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 113 - "PanelLayout"
Cohesion: 0.08
Nodes (30): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+22 more)

### Community 114 - "manager-proactive-inbox.ts"
Cohesion: 0.07
Nodes (40): assertExactKeys(), canonicalHash(), cloneState(), DISPOSITIONS, emptyState(), eventId(), hasExactKeys(), isDisposition() (+32 more)

### Community 116 - "manager-context.ts"
Cohesion: 0.10
Nodes (31): DreamerProgressEntry, DreamerProgressView, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock() (+23 more)

### Community 117 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 118 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 119 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 120 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 121 - "terminal-session.test.ts"
Cohesion: 0.07
Nodes (35): composerHoldsOtherText(), composerTookPaste(), occurrences(), paneEvidenceCount(), paneShowsText(), parseTerminalUpdateNotice(), pasteCouldCollapse(), pastedPlaceholderCount() (+27 more)

### Community 122 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 123 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 124 - "schedule-recurrence.ts"
Cohesion: 0.09
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 125 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 126 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (33): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+25 more)

### Community 127 - "ManagerSnapshot"
Cohesion: 0.07
Nodes (14): ProactiveManager, OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults (+6 more)

### Community 128 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 129 - "ScheduleForm.tsx"
Cohesion: 0.12
Nodes (28): recordScheduleProposals(), scheduleTools(), scheduleProposalSummary(), validateRecurrence(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, FolderPicker(), browse(), editableSchedule() (+20 more)

### Community 130 - "client.test.ts"
Cohesion: 0.07
Nodes (9): OracleVoiceClientDependencies, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode(), jsonResponse() (+1 more)

### Community 131 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 132 - "full-gate.test.ts"
Cohesion: 0.09
Nodes (22): Flight, Reply, Any, CheckedContinuation, Error, Int, calls(), failCloneAllocation() (+14 more)

### Community 133 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 134 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 135 - "markdown-navigation.ts"
Cohesion: 0.11
Nodes (31): focusLeftWithReader(), followMarkdownLink(), KnowledgeReader(), MarkdownImage(), missingDocumentFragment(), WorkspaceDialog(), moveHere(), navigateDocument() (+23 more)

### Community 136 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 137 - "session-unread.pw.ts"
Cohesion: 0.08
Nodes (21): bounds(), build(), categorizedState(), devices, drag(), middle(), open(), Point (+13 more)

### Community 138 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder() (+23 more)

### Community 139 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 140 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 141 - "OracleDreamer.tsx"
Cohesion: 0.10
Nodes (25): HUB_SNAPSHOT_TIMEOUT_MS, hubReadErrorMessage(), hubUnreachable(), isHubReadTimeout(), isHubReadUnavailable(), isHubUnreachable(), preferredRefreshFailure(), withinHubSnapshotTimeout() (+17 more)

### Community 142 - "FileView"
Cohesion: 0.09
Nodes (26): .pages, .body, BinaryPage, .body, Entry, file, folder, ExactSource (+18 more)

### Community 143 - "ManagerProactiveInbox"
Cohesion: 0.14
Nodes (11): ManagerProactiveInbox, ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId(), nowIso() (+3 more)

### Community 144 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 145 - "sign-in-expired.pw.ts"
Cohesion: 0.09
Nodes (19): Metrics, CGFloat, CGRect, CGSize, Int, ProposedViewSize, Subviews, TableGrid (+11 more)

### Community 146 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 147 - "oracle-dock.pw.ts"
Cohesion: 0.08
Nodes (17): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+9 more)

### Community 148 - "dreamer-service.ts"
Cohesion: 0.12
Nodes (27): DreamerPlanDraft, DreamerProgressLimits, boundedText(), DreamerFollowUp, DreamerPlannerExecutionInput, DreamerServiceOptions, unavailableSnapshot(), DreamerStoreSnapshot (+19 more)

### Community 149 - "service.ts"
Cohesion: 0.11
Nodes (20): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HostRequest (+12 more)

### Community 150 - "ScheduleWorktreeService"
Cohesion: 0.17
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 151 - "activity-runs.ts"
Cohesion: 0.12
Nodes (24): activityKindFromMessage(), activityPresentation(), compactActivityText(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, Category (+16 more)

### Community 152 - "server/skill-settings.ts"
Cohesion: 0.15
Nodes (19): instrument(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token, readBounded() (+11 more)

### Community 153 - "tmux-errors.ts"
Cohesion: 0.10
Nodes (22): foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace, containedServer() (+14 more)

### Community 154 - "PromptCards.tsx"
Cohesion: 0.12
Nodes (24): PLAN_FEEDBACK_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, UserInputField, actionLabels, PlanApprovalCard(), PlanMarkdown, promptImageText(), characterLimitHint() (+16 more)

### Community 155 - "use-markdown-document.test.tsx"
Cohesion: 0.10
Nodes (13): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker, synchronousRenderer (+5 more)

### Community 156 - "ASRDecoder"
Cohesion: 0.13
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 157 - "LocalSpeechModel"
Cohesion: 0.09
Nodes (15): LocalSpeechModel, downloading, installed, missing, unsupported, Bool, Locale, MainActor (+7 more)

### Community 158 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 159 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), open() (+18 more)

### Community 160 - "dreamer-service.test.ts"
Cohesion: 0.08
Nodes (15): DreamerMemoryMetadataRecord, dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema (+7 more)

### Community 161 - "ManagerProactiveCoordinator"
Cohesion: 0.17
Nodes (6): batchMessageId(), isTerminal(), lifecycles(), ManagerProactiveCoordinator, fixture(), managed()

### Community 162 - "Graphite"
Cohesion: 0.08
Nodes (26): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+18 more)

### Community 163 - "session-categories.ts"
Cohesion: 0.16
Nodes (23): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing() (+15 more)

### Community 164 - "host-telemetry.ts"
Cohesion: 0.12
Nodes (24): aggregate, DiskSpaceSchema, HOST_TELEMETRY_CAPABILITY_VERSION, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema, HostMetrics (+16 more)

### Community 165 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 166 - "OracleConversation"
Cohesion: 0.10
Nodes (17): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, DictationBar, .apple (+9 more)

### Community 167 - "session-directory.ts"
Cohesion: 0.17
Nodes (19): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+11 more)

### Community 168 - "manager-tools.test.ts"
Cohesion: 0.10
Nodes (20): claudeModels, computers, copilotModels, interfere(), createSchema, deleteSchema, keys(), listedInSessionOrder() (+12 more)

### Community 169 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 170 - "workspace-browser.ts"
Cohesion: 0.18
Nodes (24): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+16 more)

### Community 171 - "use-markdown-document.ts"
Cohesion: 0.16
Nodes (19): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+11 more)

### Community 172 - "dreamer-schedule.ts"
Cohesion: 0.16
Nodes (21): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+13 more)

### Community 173 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 174 - "SessionCategoryStore"
Cohesion: 0.22
Nodes (7): enableSchedulerTools(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 175 - "scheduler.test.ts"
Cohesion: 0.13
Nodes (15): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput(), directories (+7 more)

### Community 176 - "pipeline.ts"
Cohesion: 0.14
Nodes (21): partlyHeldRenderer(), render, scope, documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps() (+13 more)

### Community 177 - "HubError"
Cohesion: 0.09
Nodes (23): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+15 more)

### Community 178 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 179 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 180 - "PhoneSystemBrowser"
Cohesion: 0.15
Nodes (17): LifecycleError, .errorDescription, notRetained, refused, Pending, PhoneSystemBrowser, CheckedContinuation, Error (+9 more)

### Community 181 - "transcript-window.ts"
Cohesion: 0.19
Nodes (13): storedTranscript(), carriedBefore(), pageTranscript(), pageWholeSession(), row(), transcriptMoved(), transcriptOf(), TranscriptPage (+5 more)

### Community 182 - "normalizeKnowledgeRelativePath"
Cohesion: 0.18
Nodes (18): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+10 more)

### Community 183 - "session-reply-durability.test.ts"
Cohesion: 0.14
Nodes (17): assistantFixture(), claudeFixture(), claudeQuestions(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer (+9 more)

### Community 184 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 185 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 186 - "Receiver"
Cohesion: 0.13
Nodes (11): Anchor, NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session (+3 more)

### Community 187 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 188 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 189 - "oracle-status.test.ts"
Cohesion: 0.16
Nodes (15): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+7 more)

### Community 190 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 191 - "AppDelegate"
Cohesion: 0.13
Nodes (6): Notification, AppDelegate, NSMenu, captureSample(), NSApplication, NSApplicationDelegate

### Community 192 - ".reveal"
Cohesion: 0.16
Nodes (3): ResizeSweep, Bool, Int

### Community 193 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 195 - "plan-approval.ts"
Cohesion: 0.17
Nodes (10): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PlanApproval, PlanApprovalAction (+2 more)

### Community 196 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 197 - "ActivityRow.tsx"
Cohesion: 0.26
Nodes (14): ActivityStatus, ActivityFocusHandoff, activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), formatActivityDuration(), activityDurationText(), activitySummaryLabel() (+6 more)

### Community 198 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 199 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 200 - "terminal-form-deadline.test.ts"
Cohesion: 0.13
Nodes (13): question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+5 more)

### Community 201 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 202 - "HostTelemetrySampler"
Cohesion: 0.17
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 203 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 204 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 205 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (14): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+6 more)

### Community 206 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 207 - "tmux-socket-routing.test.ts"
Cohesion: 0.13
Nodes (10): Fixture, sandboxMenu, terminalApprovalFixtures, terminalApprovalPane(), write, writeMenu, fakePermission(), fakeTmux() (+2 more)

### Community 208 - "ActivityDetails.tsx"
Cohesion: 0.23
Nodes (15): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+7 more)

### Community 209 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 210 - "DocumentSurface"
Cohesion: 0.15
Nodes (11): DocumentSurface, Bool, CGFloat, CGSize, LocalDocumentRenderer, Void, WKWebView, LoginAnchor (+3 more)

### Community 211 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 212 - "ChatMessage"
Cohesion: 0.14
Nodes (13): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief, message(), sendLikeTheApp(), pasteWarnings() (+5 more)

### Community 213 - "closed-sessions.ts"
Cohesion: 0.18
Nodes (14): recordClosure(), blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText() (+6 more)

### Community 214 - "lib.rs"
Cohesion: 0.29
Nodes (15): AppHandle, build_tray(), config_dir(), notification_id(), NotificationRequest, notifications_allowed(), notify(), open_settings() (+7 more)

### Community 215 - "FixtureAudio"
Cohesion: 0.17
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 216 - "Service"
Cohesion: 0.17
Nodes (10): Signature, Any, URL, Service, Int32, NSXPCConnection, TimeInterval, URL (+2 more)

### Community 217 - "NSObject"
Cohesion: 0.18
Nodes (10): ComposerInput, DraftEditor, Bool, CGSize, Color, Int, ProposedViewSize, UITextView (+2 more)

### Community 218 - "transport.test.ts"
Cohesion: 0.14
Nodes (11): prefixes, session, trusted, untrusted, readingFixture(), empty, inventory, listen() (+3 more)

### Community 219 - "LastOpenedSessionStore"
Cohesion: 0.24
Nodes (9): lastOpenedStore(), isId(), isRecord(), LastOpenedSessionStore, parseRecord(), directories, folder(), store() (+1 more)

### Community 220 - "QueueRecoverySheet"
Cohesion: 0.17
Nodes (13): QueueRecoverySheet, .actionLabel, .controls, .current, .dispatch, .edited, .row, .unavailable (+5 more)

### Community 221 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 222 - "LoginIssue"
Cohesion: 0.13
Nodes (15): LoginIssue, access, cancelled, connection, .errorDescription, execution, grant, invalidCLI (+7 more)

### Community 223 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 224 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 225 - "shared/skill-settings.ts"
Cohesion: 0.20
Nodes (8): registerSkillSettingsRoutes(), SkillSettingsTarget, SKILL_SETTINGS_CAPABILITY, skillFrontmatterNameSchema, skillNameSchema, skillSettingsSchema, SkillToggle, skillToggleSchema

### Community 226 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 227 - "SidebarRows"
Cohesion: 0.22
Nodes (12): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+4 more)

### Community 228 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 229 - "scheduler-routes.test.ts"
Cohesion: 0.18
Nodes (9): app(), directories, headers, launcher, createStartupPhases(), silentStartupPhases, StartupPhaseEvent, StartupPhaseRecord (+1 more)

### Community 230 - "ConversationAttachment.tsx"
Cohesion: 0.25
Nodes (11): CopyTextButton(), copy(), copyText(), copyWithSelection(), AttachmentChip(), copy(), ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 231 - "pipeline.test.tsx"
Cohesion: 0.21
Nodes (8): components, drawn(), drawnPage(), fixtures, html(), today(), remarkSafeBreaks(), markdown()

### Community 232 - "LoginClient"
Cohesion: 0.24
Nodes (8): LoginClient, Bool, CheckedContinuation, Error, Never, NSXPCConnection, Task, Void

### Community 233 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, URL, Void, Coordinator, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 234 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 235 - "ShellState"
Cohesion: 0.27
Nodes (10): HubConfig, create_main_window(), grant_hub_capability(), hub_config(), platform(), Self, save_hub_config(), ShellState (+2 more)

### Community 236 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 237 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 238 - "isRecord"
Cohesion: 0.24
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 239 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 240 - "session-scope.test.ts"
Cohesion: 0.19
Nodes (9): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionScopeAvailable, sessionScopeProbe(), adapter, cleanEnv (+1 more)

### Community 241 - "pending-echo.ts"
Cohesion: 0.28
Nodes (9): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes(), sameText() (+1 more)

### Community 242 - "SampleSpeech"
Cohesion: 0.21
Nodes (4): SampleSpeech, Float, Locale, MainActor

### Community 243 - "fixture.py"
Cohesion: 0.17
Nodes (4): Run the actual Swift clients against a disposable, loopback-only hub., Lifecycle, Synthetic lifecycle admissions, identity checks, and delivery receipts., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 244 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 245 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 246 - "session-prefetch.test.ts"
Cohesion: 0.20
Nodes (9): harness(), hub, listed(), message, node, Read, rows(), settle() (+1 more)

### Community 248 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 250 - "isWithin"
Cohesion: 0.31
Nodes (8): isWithin(), createSessionForkWorktree(), execute, execute, unavailable(), ValidateDirectory, builtinSkillDirectories(), newestStableFirst()

### Community 251 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 252 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 253 - "CompositionHost"
Cohesion: 0.20
Nodes (10): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, CompositionHost, .body (+2 more)

### Community 254 - "ProfileError"
Cohesion: 0.20
Nodes (10): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+2 more)

### Community 255 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 256 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 257 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 258 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 259 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 260 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 261 - "alerts.test.ts"
Cohesion: 0.27
Nodes (7): computer, observe(), snapshot(), start, sustained(), classifyHostNotification(), HOST_ALERT_COOLDOWN_MS

### Community 262 - "HostSnapshot"
Cohesion: 0.29
Nodes (3): emit(), HostSnapshot, HostTelemetryEndReason

### Community 263 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 264 - ".splitter"
Cohesion: 0.36
Nodes (7): PaneEdge, .body, Bool, CGFloat, Void, View, GestureState

### Community 265 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 266 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 267 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 268 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 269 - "SkillsSettings.tsx"
Cohesion: 0.39
Nodes (7): listComputerSkills(), toggleComputerSkill(), ComputerSkills(), save(), SkillsSettings(), computers, snapshot

### Community 270 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 271 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 272 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 273 - "handle_deep_links"
Cohesion: 0.25
Nodes (6): IntoIterator, Item, bridge_ready(), deliver(), handle_deep_links(), Vec

### Community 274 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 275 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 276 - "workspace-browser.test.ts"
Cohesion: 0.25
Nodes (3): directories, readdirWithFileTypes, swapAfterDiscovery()

### Community 277 - "session-list-collisions.test.ts"
Cohesion: 0.32
Nodes (4): kind(), sessionListCollisions(), Args, layout

### Community 278 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 279 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 280 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 282 - "manager-automatic.ts"
Cohesion: 0.29
Nodes (5): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, failed, finished

### Community 283 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 284 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 285 - "KnowledgePosition"
Cohesion: 0.43
Nodes (3): KnowledgePosition, KnowledgeRestoreState, base

### Community 287 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 291 - "markdownComponentsFor"
Cohesion: 0.53
Nodes (6): codeFenceProps(), fencedSource(), flatChildren(), markdownComponentsFor(), mermaidFencedSource(), drawnInParts()

### Community 292 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 293 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 294 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 295 - "appearance.ts"
Cohesion: 0.50
Nodes (3): Appearance, appearanceFrom(), appearanceStorageKey

### Community 296 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 297 - "PreviewPanel"
Cohesion: 0.50
Nodes (4): PreviewPanel, .canBecomeKey, .canBecomeMain, NSPanel

## Knowledge Gaps
- **2434 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2429 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4243 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `View`, `String`, `KnowledgeBrowser`, `OracleConversation`, `PhoneModel`, `VoiceDraft`, `Profile`, `Hub`, `Computer`, `AgenticKit`, `AdminComputer`, `HubSchedule`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `String`, `Data`, `Workspace`, `KnowledgeBrowser`, `Computer`, `HubSchedule`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2434 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `View` be split into smaller, more focused modules?**
  _Cohesion score 0.011188745895644326 - nodes in this community are weakly interconnected._
- **Should `String` be split into smaller, more focused modules?**
  _Cohesion score 0.015643415836279866 - nodes in this community are weakly interconnected._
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
