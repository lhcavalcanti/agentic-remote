# Agentic Remote - Graphify code map

Snapshot: `b5a665357ffa31971902e4c2cd8c507c0206c6dfd0cd14ff24c32d7b72e3c9a2`

Source checkout: `86f2796c458f97aa1c00b6f294c198ab2545deab`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1124 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1124 files · ~1,978,737 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 17346 nodes · 51075 edges · 382 communities (321 shown, 42 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3919 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- View
- String
- api.ts
- SessionService
- AgentService
- KnowledgeBrowser
- Workspace
- SessionDetail
- host-telemetry.ts
- App.tsx
- PhoneModel
- Data
- Desk
- manager-structured-memory-validation.ts
- sessionKey
- ProfileSession
- Hub
- computer-manager.ts
- remote-node-client.ts
- ManagedSession
- app.ts
- agent-service.ts
- react
- ChatMessage
- ManagerAssistant.tsx
- contracts.ts
- HubSchedule
- ClaudeAgentService
- VoiceDraft
- oracle-voice-session.ts
- transcription-service.ts
- hub-routes.ts
- AgenticKit
- terminal-session.ts
- push-notification-service.ts
- PhonePairing
- TunnelProvider
- claude-agent-service.ts
- AdminComputer
- Preferences
- controls.tsx
- OracleVoiceCoordinator
- session-store-providers.test.ts
- TmuxTerminalSessionController
- active-sessions.ts
- DialogFrame.tsx
- SessionAction
- notification-center.integration.test.ts
- transcription-models.ts
- manager-tools.ts
- manager-agent.ts
- TranscriptSelection
- pwa.ts
- oracle-voice-integration.test.ts
- SpeechModelId
- VoiceClientControl
- oracle-voice-soak.ts
- client.ts
- ScheduleRun
- agentic-remote-promotion-monitor
- dreamer-store.ts
- oracle-voice.ts
- CopilotClientLike
- oracle-voice-worker.ts
- schedules.ts
- OracleDreamer.tsx
- PanelLayout
- ManagerAgent
- tmux-test-helpers.ts
- HubError
- agent-service.test.ts
- use-live-dictation.ts
- ui-locks.pw.ts
- phone-login-issuer.ts
- session-knowledge-store.ts
- ManagedAccess
- PhoneSystemBrowser
- ManagerMessage
- ManagerStore
- fake-voice.ts
- phone-enrollment-store.ts
- session-prefetch.ts
- parakeet-child.ts
- session-reply-durability.test.ts
- agentic-remote
- HubEvent
- appChecks
- Transcript
- speech-model-downloads.ts
- oracle-task-store.ts
- setupWorkspaceFixture
- SchedulerStore
- live-dictation-session.ts
- Graphite
- transcription-engine-config.ts
- send-matrix.integration.test.ts
- DreamerService
- live-dictation-benchmark.ts
- live-dictation-host.test.ts
- phone-login.ts
- parakeet-worker.ts
- oracle-voice-benchmark.ts
- RemoteVoiceClient
- Origin
- phone-enrollment-routes.ts
- ResidentVoiceWorker
- SideComposer
- agentic-remote-gate
- dreamer-progress.ts
- VoiceSessionError
- phone-login-v2.ts
- session-categories.ts
- kept-audio.ts
- ASRAsset
- session-directory.ts
- ReadingSource
- ScheduleForm.tsx
- LocalDocument
- workspace-fixtures.ts
- TerminalSessionController
- dreamer-planner.ts
- KnowledgeStore
- dictation/capture.ts
- dependencies
- devDependencies
- manager-proactive-coordinator.ts
- background-task-adapter.ts
- .withFormViewport
- shell.ts
- LocalDocumentRenderer
- LocalDocumentRenderer
- live-dictation-host.ts
- terminal-session.test.ts
- schedule-recurrence.ts
- LiveDictationClient
- client.test.ts
- ReadingDocument
- oracle-voice-config.ts
- SessionOrderStore
- agentic-remote-promotion-setup
- ParakeetWorker
- tmux-socket-routing.test.ts
- dictation-routes.ts
- SessionCategoryStore
- WebWorkspace
- dictation.ts
- TranscriptExcerpt
- Composer
- ReaderWindow
- recovery-resend-durability.test.ts
- FakeVoiceEngine
- VoicePlayback
- Attachment
- DeviceSpeech
- NewSession
- manager-context.ts
- manager-proactive-inbox.ts
- oracle-voice-child.test.ts
- shared/settings-profile.ts
- phone-enrollment.ts
- workspace-browser.ts
- pipeline.test.tsx
- ComposerEditor
- cli-canary.ts
- transcription-model-routes.test.ts
- use-markdown-document.test.tsx
- Hashable
- BrowserLogin
- ComposerTransfer
- dictation-routes.test.ts
- oracle-voice-segments.ts
- OrganizationEdit
- registerSessionKnowledgeRoutes
- activity-runs.ts
- OrganizationActions
- oracle-voice-security.test.ts
- phone-enrollment-root-entry.ts
- terminal-approval-events.ts
- OracleConversation
- check-workspace-review-regressions.ts
- terminal-form-deadline.test.ts
- event-log.ts
- tmux-socket-routing.ts
- ASRDecoder
- ASRStore
- TranscriptText
- bottom-notices.pw.ts
- capture-workspace.ts
- session-patch-browser.ts
- scheduler.test.ts
- OrganizationDrag
- FileView
- mermaid-viewer.pw.ts
- .toolHost
- session-category-routes.ts
- SettingsProfileClient
- compilerOptions
- full-gate.test.ts
- ManagerAttachment
- ActivityRow.tsx
- vite.config.ts
- dreamer-service.ts
- oracle-voice-coordinator.test.ts
- plan-approval.ts
- settings-profile-store.ts
- oracle-voice-tickets.ts
- PhoneGrantLedger
- user-input-form.ts
- HubSetting
- normalizeKnowledgeRelativePath
- pipeline.ts
- PhoneUITests
- SidebarRows
- ReadingBlocks
- OfflinePreview
- compilerOptions
- LastOpenedSessionStore
- BackgroundTasksDialog.tsx
- src/settings-profile.ts
- markdown-navigation.ts
- ASRSpeech
- MessageText
- compilerOptions
- ManagerProactiveInbox
- phone-enrollment-command.ts
- OnlineRecognizer
- PromptCards.tsx
- MermaidDiagram.tsx
- MessageTime.tsx
- .capture
- live-dictation.pw.ts
- scripts
- compilerOptions
- ManagerMemory
- ReaderWorkspace
- AppearancePreferences
- Error
- transcriptSelectionChecks
- Bool
- dreamer-schedule.ts
- promotion-monitor.test.ts
- copyText
- BoundedQueue
- HubSignal
- oracle-dock.pw.ts
- session-reorder.pw.ts
- SettingsProfileSnapshot
- closed-sessions.ts
- DeviceLoginVault
- Snapshot
- SessionForkRow
- session-unread.pw.ts
- closed-session-sweeper.ts
- session-resource-routes.test.ts
- RuntimeStatus.tsx
- CompositionTests
- ASRSession
- fake-vad.ts
- package.json
- session-categories.pw.ts
- oracle-voice-assets.test.ts
- theme-contrast.test.ts
- use-oracle-settings.ts
- DraftArchive
- Handler
- background-task-stop.test.ts
- LargeSessionService
- session-scope.test.ts
- ActivityDetails.tsx
- BackgroundTasksDialog.test.tsx
- .fetch
- document-render.pw.ts
- .oxlintrc.json
- dreamer-service.test.ts
- .observe
- manager-proactive-inbox.test.ts
- terminal-send-uncertainty.test.ts
- .conversation
- .body
- NoAudio
- fixture.py
- PhoneHandler
- recently-closed.pw.ts
- recordValue
- html-preview.ts
- ProfileFixture
- sign-in-expired.pw.ts
- build-phone-pair.ts
- command-catalog-cache.test.ts
- isRecord
- SessionAdmissions
- ForkSessionDialog.tsx
- ActivityRow.test.tsx
- DocumentHeading
- sent-message.ts
- Bool
- composer_extras_fixture.py
- connected_fixture.py
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- FakeSocket
- XCUIApplication
- ASRFault
- Browser
- dreamer-routes.ts
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- keep-awake.ts
- MermaidDiagram.test.tsx
- .forkGuide
- TableCell
- parity_fixture.py
- build-ui-tokens.ts
- recovery-context.ts
- release-publication.test.ts
- UserInputFieldControl
- scroll-box.test.ts
- session-list-announcements.test.ts
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- background-task-adapter.test.ts
- asr-bundle.sh
- Directory.Item
- BackgroundTaskProjector
- promotion-setup.test.ts
- MemoryStorage
- document-bundle.sh
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- simulator-relaunch.sh
- version-policy.test.ts
- tsconfig.json
- document-check.sh
- verify.sh
- local_speech_fixture.py
- relaunch.sh
- resize_fixture.py
- @dnd-kit/core
- ffprobe-static
- @github/copilot-sdk
- hast-util-to-jsx-runtime
- @hpke/core
- lucide-react
- mermaid
- qrcode
- react-dom
- unified
- unist-util-visit
- ws
- zod
- sw.js
- recovery-question-styles.test.ts
- external-link.test.ts

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 511 edges
2. `Workspace` - 430 edges
3. `AgentService` - 388 edges
4. `SessionDetail` - 366 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 205 edges
7. `buildApp()` - 185 edges
8. `Hub` - 184 edges
9. `Desk` - 154 edges
10. `ClaudeAgentService` - 145 edges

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

## Communities (382 total, 42 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (297): isManagerEvent(), terminalSendOptions(), sessionCategoryOf(), sessionFileValidationError(), askSession(), closeSession(), getTranscriptionOwner(), readKnowledgeFile() (+289 more)

### Community 1 - "View"
Cohesion: 0.01
Nodes (222): Additional, Binding, dismiss, Filter, all, needs, unread, working (+214 more)

### Community 2 - "String"
Cohesion: 0.02
Nodes (240): OracleAvatar, orbit, pixel, V2Accent, agentic, ember, ocean, rose (+232 more)

### Community 3 - "api.ts"
Cohesion: 0.02
Nodes (211): dropSchema, registerConnectionDropRoute(), apps, route(), CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause (+203 more)

### Community 4 - "SessionService"
Cohesion: 0.02
Nodes (74): WorkspaceFixtureOptions, updateComputerForLaunchIdentity(), ClaudeFakeSessionService, directories, FakeSessionService, openNodeVoiceSocket(), routingFixture(), session() (+66 more)

### Community 5 - "AgentService"
Cohesion: 0.03
Nodes (21): agentMode(), AgentService, isTerminalNotReadyRefusal(), isUncertainDelivery(), lifecycleRefusal(), relaunchRuntime(), RuntimeConfigurationError, sessionInUseConflictMessage() (+13 more)

### Community 6 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (159): Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor (+151 more)

### Community 7 - "Workspace"
Cohesion: 0.02
Nodes (125): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+117 more)

### Community 8 - "SessionDetail"
Cohesion: 0.02
Nodes (104): fixture(), restart(), fixture(), connect(), createStore(), enqueue(), fixture(), recoveryFixture() (+96 more)

### Community 9 - "host-telemetry.ts"
Cohesion: 0.02
Nodes (146): hubOptions(), prefixes, session, trusted, untrusted, HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer (+138 more)

### Community 10 - "App.tsx"
Cohesion: 0.02
Nodes (168): MessageRole, WorkspaceEntry, eventReconnectDelay(), AddressOrigin, IDENTITY_HOSTS, linkedFrom(), openName(), readAddressOrigin() (+160 more)

### Community 11 - "PhoneModel"
Cohesion: 0.02
Nodes (142): .items, Conversation, Target, UUID, NewPhoneSession, .busy, .machine, .path (+134 more)

### Community 12 - "Data"
Cohesion: 0.03
Nodes (106): DevTunnel, PhoneAuthorization, Bool, Date, MainActor, UInt16, URLRequest, TunnelGrant (+98 more)

### Community 13 - "Desk"
Cohesion: 0.03
Nodes (85): Notification, .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided (+77 more)

### Community 14 - "manager-structured-memory-validation.ts"
Cohesion: 0.03
Nodes (127): capturePrompt(), efforts, managerRuntimeSettings, benchmarkState(), now(), openFixture(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime (+119 more)

### Community 15 - "sessionKey"
Cohesion: 0.03
Nodes (127): CLOSED_SESSION_RETENTION_DAYS, SessionProvenance, listClosedSessions(), handleDragEnd(), sessionForkBlocked(), SessionStatusline(), foregroundHandoffTimeoutMs, Handoff (+119 more)

### Community 16 - "ProfileSession"
Cohesion: 0.03
Nodes (104): LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved, LoginRecord (+96 more)

### Community 17 - "Hub"
Cohesion: 0.02
Nodes (102): Key, SpeechModelPin, opened, Computers, Connection, direct, signed, Envelope (+94 more)

### Community 18 - "computer-manager.ts"
Cohesion: 0.02
Nodes (97): ServerRole, conversation, directories, hub, transcription, RemoteSessionListing, SessionMetadataLookup, directories (+89 more)

### Community 19 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (70): RemoteResync, RemoteSessionRead, keepEventSocketAlive(), pairedNode(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError() (+62 more)

### Community 20 - "ManagedSession"
Cohesion: 0.04
Nodes (38): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), connections, fixture(), managers, releases (+30 more)

### Community 21 - "app.ts"
Cohesion: 0.02
Nodes (106): RFC-9110, runtime(), buildApp(), BuildAppOptions, errorStatusCode(), applications, directories, fixture() (+98 more)

### Community 22 - "agent-service.ts"
Cohesion: 0.03
Nodes (125): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+117 more)

### Community 23 - "react"
Cohesion: 0.03
Nodes (99): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+91 more)

### Community 24 - "ChatMessage"
Cohesion: 0.03
Nodes (71): afterKey(), attachedWork(), backgroundShellsEvidence(), candidateMessage(), contextChangedInEvents(), createPendingUserInputTracker(), deliveryOutcome(), endsProcess() (+63 more)

### Community 25 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (109): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished, cancelManager(), editQueuedManagerMessage() (+101 more)

### Community 26 - "contracts.ts"
Cohesion: 0.03
Nodes (86): Connection, SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+78 more)

### Community 27 - "HubSchedule"
Cohesion: 0.03
Nodes (91): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+83 more)

### Community 28 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (29): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+21 more)

### Community 29 - "VoiceDraft"
Cohesion: 0.03
Nodes (83): AnyObject, selectedSpeechSource(), SampleSpeech, Float, Locale, MainActor, LocalSpeechEvent, failed (+75 more)

### Community 30 - "oracle-voice-session.ts"
Cohesion: 0.03
Nodes (92): ActiveBackendSession, clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics (+84 more)

### Community 31 - "transcription-service.ts"
Cohesion: 0.03
Nodes (83): initializeAudioOwners(), LegacyAudioOwners, collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf() (+75 more)

### Community 32 - "hub-routes.ts"
Cohesion: 0.02
Nodes (113): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), FileUploadError, registerFileUploadRoutes(), SessionParams (+105 more)

### Community 33 - "AgenticKit"
Cohesion: 0.03
Nodes (50): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, EventUpgradeError, unauthorized (+42 more)

### Community 34 - "terminal-session.ts"
Cohesion: 0.03
Nodes (121): startAgentAfterClear(), ansiSequence, backgroundShellsAllow(), boxedComposerFrame(), busyRowStatus(), captureForReplacement(), captureTerminal(), compactComposer() (+113 more)

### Community 35 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (63): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+55 more)

### Community 36 - "PhonePairing"
Cohesion: 0.03
Nodes (84): ActivityDisclosure, .body, FollowLatest, .latest, Configuration, ScrollViewProxy, Turn, .author (+76 more)

### Community 37 - "TunnelProvider"
Cohesion: 0.03
Nodes (79): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+71 more)

### Community 38 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (74): AgentServiceEvents, ActiveClaudeQuery, AuthStatusRunner, ClaudeAgentServiceEvents, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError() (+66 more)

### Community 39 - "AdminComputer"
Cohesion: 0.04
Nodes (69): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+61 more)

### Community 40 - "Preferences"
Cohesion: 0.04
Nodes (80): HubSettings, Catalog, EditorCatalog, FolderDefault, .body, .fields, .saved, HubOwner (+72 more)

### Community 41 - "controls.tsx"
Cohesion: 0.04
Nodes (83): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), DEFAULT_SESSION_PROVIDER (+75 more)

### Community 42 - "OracleVoiceCoordinator"
Cohesion: 0.05
Nodes (27): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+19 more)

### Community 43 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (50): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+42 more)

### Community 44 - "TmuxTerminalSessionController"
Cohesion: 0.05
Nodes (43): afterExit(), awaitingRelaunch(), capturePane(), configuredRuntime(), copilotCommand(), endProbeSession(), execFileAsync, hasTerminalOverlayKeys() (+35 more)

### Community 45 - "active-sessions.ts"
Cohesion: 0.05
Nodes (66): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+58 more)

### Community 46 - "DialogFrame.tsx"
Cohesion: 0.04
Nodes (60): refocusLostQueueHold(), fillStatusRow(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims() (+52 more)

### Community 47 - "SessionAction"
Cohesion: 0.04
Nodes (69): PreviousSession, .id, Session, .queueSize, .retained, SessionRetention, SessionRuntimeOptions, Bool (+61 more)

### Community 48 - "notification-center.integration.test.ts"
Cohesion: 0.05
Nodes (48): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+40 more)

### Community 49 - "transcription-models.ts"
Cohesion: 0.04
Nodes (71): choiceSchema, readSpeechModelChoice(), SpeechModelChoice, speechModelChoiceFile(), roots, writeSpeechModelChoice(), DictationCapabilities, BenchmarkSource (+63 more)

### Community 50 - "manager-tools.ts"
Cohesion: 0.04
Nodes (44): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+36 more)

### Community 51 - "manager-agent.ts"
Cohesion: 0.04
Nodes (62): CreationRuntime, DreamerProgressView, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkEvent (+54 more)

### Community 52 - "TranscriptSelection"
Cohesion: 0.05
Nodes (42): SessionValue, id, path, title, SessionValueActions, .body, Any, Bool (+34 more)

### Community 53 - "pwa.ts"
Cohesion: 0.06
Nodes (72): apps, directories, parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices() (+64 more)

### Community 54 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (37): ManagerSdkClient, apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback (+29 more)

### Community 55 - "SpeechModelId"
Cohesion: 0.05
Nodes (43): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, clipped(), CUSTOM_BUILD, directoryBytes(), isFile() (+35 more)

### Community 56 - "VoiceClientControl"
Cohesion: 0.05
Nodes (29): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+21 more)

### Community 57 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 58 - "client.ts"
Cohesion: 0.06
Nodes (29): SocketMessage, connect(), Inbox, rawBuffer(), ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, VoiceServerControl, captureClientError(), clientError() (+21 more)

### Community 59 - "ScheduleRun"
Cohesion: 0.09
Nodes (20): LaunchPrimitives, provenance(), recordScheduleProvenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, session() (+12 more)

### Community 60 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 61 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (45): publicSnapshot(), assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+37 more)

### Community 62 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (67): sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay() (+59 more)

### Community 63 - "CopilotClientLike"
Cohesion: 0.03
Nodes (52): complete(), event(), sessionWithLog(), start(), CopilotClientLike, directories, fakeClient(), FixtureEvent (+44 more)

### Community 64 - "oracle-voice-worker.ts"
Cohesion: 0.05
Nodes (29): benchmarkGroup(), HostTelemetryClock, VoiceEngineSession, VoiceSttEngine, VoiceTtsEngine, ActiveSynthesisIdentity, ActiveUtteranceIdentity, capabilityFromConfig() (+21 more)

### Community 65 - "schedules.ts"
Cohesion: 0.05
Nodes (67): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+59 more)

### Community 66 - "OracleDreamer.tsx"
Cohesion: 0.05
Nodes (60): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), probeHubConnection(), checkComputerConnections(), reconcileUnseenPairingReply(), unanswered(), causeFromError(), causeFromGatewayStatus() (+52 more)

### Community 67 - "PanelLayout"
Cohesion: 0.05
Nodes (53): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+45 more)

### Community 68 - "ManagerAgent"
Cohesion: 0.08
Nodes (10): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), TurnError, uniqueManagerSessionRefs() (+2 more)

### Community 69 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (64): exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens, startCopilot() (+56 more)

### Community 70 - "HubError"
Cohesion: 0.03
Nodes (68): LifecycleError, .errorDescription, notRetained, refused, HubError, access, changed, .endsConnection (+60 more)

### Community 71 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (39): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+31 more)

### Community 72 - "use-live-dictation.ts"
Cohesion: 0.06
Nodes (40): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan(), changedRange() (+32 more)

### Community 73 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (43): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+35 more)

### Community 74 - "phone-login-issuer.ts"
Cohesion: 0.07
Nodes (62): absent(), accessRechecks, AccessSteps, account, approving(), categoryOf(), checkAccess(), checkCli() (+54 more)

### Community 75 - "session-knowledge-store.ts"
Cohesion: 0.05
Nodes (38): bindingKey(), bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, nextBindingRevision(), PairingPolicy, PairingRecord (+30 more)

### Community 76 - "ManagedAccess"
Cohesion: 0.07
Nodes (40): EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess, .authorization (+32 more)

### Community 77 - "PhoneSystemBrowser"
Cohesion: 0.04
Nodes (37): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, Unavailable (+29 more)

### Community 78 - "ManagerMessage"
Cohesion: 0.05
Nodes (26): FakeManager, apps, directories, DreamerServiceOptions, ProactiveManager, FakeAgent, confirmationSchema, defaultsSchema (+18 more)

### Community 79 - "ManagerStore"
Cohesion: 0.07
Nodes (15): openStore(), JournalRecorder, sessionTask(), applySessionReplacement(), emptyState(), ManagerStore, messageSource(), projectProvenance() (+7 more)

### Community 80 - "fake-voice.ts"
Cohesion: 0.05
Nodes (14): beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, FakeVoiceState, installFakeBrowserVoice() (+6 more)

### Community 81 - "phone-enrollment-store.ts"
Cohesion: 0.10
Nodes (36): PhonePairingInvitation, atomicWrite(), checkedDirectory(), checkedFile(), checkedGroupDirectory(), checkedPoint(), confirmation, deviceRecord (+28 more)

### Community 82 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (49): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), at(), browserConnection, ConnectionHints, connectionSparesData() (+41 more)

### Community 83 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (43): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+35 more)

### Community 84 - "session-reply-durability.test.ts"
Cohesion: 0.06
Nodes (30): PendingUserInputTracker, persistedFormAnswer(), terminalAnswerRefused(), TerminalFormContinuation, terminalFormSteps(), terminalRefusedText(), AdmittedSend, answer() (+22 more)

### Community 85 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 86 - "HubEvent"
Cohesion: 0.07
Nodes (36): ComputerManagerEvents, attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_COOLDOWN_MS (+28 more)

### Community 87 - "appChecks"
Cohesion: 0.12
Nodes (37): Result, appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault (+29 more)

### Community 88 - "Transcript"
Cohesion: 0.04
Nodes (49): Focus, oracle, search, session, side, transcript, ChatNotice, .body (+41 more)

### Community 89 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 90 - "oracle-task-store.ts"
Cohesion: 0.09
Nodes (36): setup(), attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp() (+28 more)

### Community 91 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (29): desktop, devices, long, open(), phone, veryLong, open(), openRailOrder() (+21 more)

### Community 92 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), SchedulerStore, snapshotDigest(), ScheduleProposal (+3 more)

### Community 93 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 94 - "Graphite"
Cohesion: 0.05
Nodes (41): Coordinator, PhoneQRCodeScanner, .body, QRCodeCapture, Coordinator, Void, failed, Accent (+33 more)

### Community 95 - "transcription-engine-config.ts"
Cohesion: 0.08
Nodes (43): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+35 more)

### Community 96 - "send-matrix.integration.test.ts"
Cohesion: 0.05
Nodes (41): readSessionEvents(), sessionEventLogVersion(), message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs (+33 more)

### Community 97 - "DreamerService"
Cohesion: 0.12
Nodes (13): boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), safeRunError(), unavailableSnapshot(), uniqueSessionRefs() (+5 more)

### Community 98 - "live-dictation-benchmark.ts"
Cohesion: 0.07
Nodes (31): execFileAsync, RealVoiceState, batchText(), Clip, dictate(), fixtureDirectory, listen(), main() (+23 more)

### Community 99 - "live-dictation-host.test.ts"
Cohesion: 0.07
Nodes (26): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngineState (+18 more)

### Community 100 - "phone-login.ts"
Cohesion: 0.05
Nodes (36): suite, Attempt, attemptOf, continueScriptHash, escaped(), failurePage(), phoneLoginCategories, PhoneLoginLiveness (+28 more)

### Community 101 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (25): ENVIRONMENT, InstantChild, ParakeetChildOptions, ChildHandle, PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetWorkerDependencies, ParakeetWorkerOptions (+17 more)

### Community 102 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (42): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+34 more)

### Community 103 - "RemoteVoiceClient"
Cohesion: 0.08
Nodes (21): VoiceBackendDisconnectCause, closeReason(), remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient, RemoteVoiceDisconnectError, sendSocket(), VoiceCapabilities (+13 more)

### Community 104 - "Origin"
Cohesion: 0.07
Nodes (27): .browserOnly, .tunnel, Approval, Origin, PrivateLAN, Bool, Encoder, Key (+19 more)

### Community 105 - "phone-enrollment-routes.ts"
Cohesion: 0.07
Nodes (40): phonePairingProposalDigest(), phonePairingProposalSchema, approvalBody, Attempt, identifier, proofSchema, query, refuse() (+32 more)

### Community 106 - "ResidentVoiceWorker"
Cohesion: 0.10
Nodes (11): combinedTranscript(), matchesCancelled(), PiperProcess, ResidentVoiceWorker, SherpaRecognizer, SherpaStream, SherpaTts, waitForActivePiperExit() (+3 more)

### Community 107 - "SideComposer"
Cohesion: 0.08
Nodes (29): SideThread, .pending, Bool, Never, Target, Task, UUID, .messageField (+21 more)

### Community 108 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 109 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 110 - "VoiceSessionError"
Cohesion: 0.11
Nodes (9): exactArrayBuffer(), rawDataBuffer(), receiveNodeVoiceMessage(), RouteVoiceBackend, asSessionError(), disconnectCause(), EngineVoiceBackendSession, VoiceBackendSession (+1 more)

### Community 111 - "phone-login-v2.ts"
Cohesion: 0.08
Nodes (39): authenticatePhoneStart(), decodePhoneStart(), encodePhoneStart(), field(), invalid(), maximumPhoneSequence, PhoneStartContext, point() (+31 more)

### Community 112 - "session-categories.ts"
Cohesion: 0.09
Nodes (39): CategoryState, applySessionCategoryChange(), clamp(), CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), newSessionCategoryId(), sameKeys() (+31 more)

### Community 113 - "kept-audio.ts"
Cohesion: 0.11
Nodes (29): DICTATION_LIMITS, keepingAudio(), changed(), database(), discardRecording(), discardRecordings(), finishRecording(), keepAudio() (+21 more)

### Community 114 - "ASRAsset"
Cohesion: 0.07
Nodes (33): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+25 more)

### Community 115 - "session-directory.ts"
Cohesion: 0.11
Nodes (29): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+21 more)

### Community 116 - "ReadingSource"
Cohesion: 0.08
Nodes (28): Kind, addition, context, deletion, header, hunk, ReadingLink, ReadingPatch (+20 more)

### Community 117 - "ScheduleForm.tsx"
Cohesion: 0.10
Nodes (32): scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, listDirectories(), AddKnowledgeRootDialog(), browse(), FeatureEvent, listeners, subscribeFeatureEvents() (+24 more)

### Community 118 - "LocalDocument"
Cohesion: 0.07
Nodes (33): LocalDocument, html, mermaid, Bool, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body (+25 more)

### Community 119 - "workspace-fixtures.ts"
Cohesion: 0.08
Nodes (28): oracleHostStatusFixture(), BACKGROUND_SESSION_ID, CONTEXT_EXAMPLE, documents, FIXTURE_NOW, fixtureActivityRunConversation(), fixtureActivityRunDetails, fixtureArguments() (+20 more)

### Community 120 - "TerminalSessionController"
Cohesion: 0.05
Nodes (15): removeCopilotSessionFiles(), bootLegacy(), directories, execute, pending, releases, SeedState, services (+7 more)

### Community 121 - "dreamer-planner.ts"
Cohesion: 0.09
Nodes (35): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+27 more)

### Community 122 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+7 more)

### Community 123 - "dictation/capture.ts"
Cohesion: 0.08
Nodes (25): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+17 more)

### Community 124 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, @dnd-kit/sortable, @dnd-kit/utilities, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static (+33 more)

### Community 125 - "devDependencies"
Cohesion: 0.05
Nodes (41): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+33 more)

### Community 126 - "manager-proactive-coordinator.ts"
Cohesion: 0.11
Nodes (14): automaticTurns(), event(), batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions (+6 more)

### Community 127 - "background-task-adapter.ts"
Cohesion: 0.13
Nodes (40): addActivity(), attachmentModeValue(), BackgroundAgentSeed, booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+32 more)

### Community 128 - ".withFormViewport"
Cohesion: 0.12
Nodes (36): activeBottomFrame(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), containsCopiedInteractiveFrame(), desktopInstallPromptIdentity(), findTerminalWrappedText(), FormReplyDeadlineError (+28 more)

### Community 129 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 130 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (29): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+21 more)

### Community 131 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 132 - "live-dictation-host.ts"
Cohesion: 0.11
Nodes (15): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHost (+7 more)

### Community 133 - "terminal-session.test.ts"
Cohesion: 0.07
Nodes (30): parseTerminalUpdateNotice(), RelaunchRuntime, terminalChecklistState(), terminalFormCommitKeys(), bracketedTabPane, clearFixture(), desktopInstallPane, directories (+22 more)

### Community 134 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 135 - "LiveDictationClient"
Cohesion: 0.10
Nodes (11): PcmCapture, cancelled(), DictationSocket, errorMessage(), FALLBACK_CODES, LiveDictationClient, LiveDictationStartError, FakeCapture (+3 more)

### Community 136 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 137 - "ReadingDocument"
Cohesion: 0.10
Nodes (29): AttributedString, Self, Block, Heading, Mode, conversation, document, Picture (+21 more)

### Community 138 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 139 - "SessionOrderStore"
Cohesion: 0.12
Nodes (19): stores(), directories, fakeManager(), hub(), orderStore(), settled(), until(), upserted() (+11 more)

### Community 140 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 141 - "ParakeetWorker"
Cohesion: 0.12
Nodes (13): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+5 more)

### Community 142 - "tmux-socket-routing.test.ts"
Cohesion: 0.08
Nodes (26): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+18 more)

### Community 143 - "dictation-routes.ts"
Cohesion: 0.14
Nodes (18): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+10 more)

### Community 144 - "SessionCategoryStore"
Cohesion: 0.14
Nodes (18): categories(), members(), Fields, isRecord(), key(), parseState(), refused(), remember() (+10 more)

### Community 145 - "WebWorkspace"
Cohesion: 0.09
Nodes (25): Destination, allow, confirm, deny, Bool, Error, Key, MainActor (+17 more)

### Community 146 - "dictation.ts"
Cohesion: 0.09
Nodes (27): speak(), PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_MAX_CLIENT_MESSAGE_BYTES (+19 more)

### Community 147 - "TranscriptExcerpt"
Cohesion: 0.17
Nodes (18): KnowledgeRoot, exact(), Frozen, .fields, Point, Bool, Int, NSRange (+10 more)

### Community 148 - "Composer"
Cohesion: 0.08
Nodes (29): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .messageBar (+21 more)

### Community 149 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 150 - "recovery-resend-durability.test.ts"
Cohesion: 0.09
Nodes (30): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+22 more)

### Community 151 - "FakeVoiceEngine"
Cohesion: 0.09
Nodes (12): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine, BlockingStartEngine (+4 more)

### Community 152 - "VoicePlayback"
Cohesion: 0.11
Nodes (9): pcm16ToFloat(), SegmentDrain, audio(), FakeSource, harness(), splitAudio(), validateGeneration(), VoicePlayback (+1 more)

### Community 153 - "Attachment"
Cohesion: 0.11
Nodes (23): Attachment, Bool, Int, Self, URL, ImageUse, paste, thumbnail (+15 more)

### Community 154 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 155 - "NewSession"
Cohesion: 0.11
Nodes (21): RuntimeChoice, Launch, Lookup, defaults, folders, models, NewSession, .body (+13 more)

### Community 156 - "manager-context.ts"
Cohesion: 0.12
Nodes (28): DreamerProgressEntry, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine() (+20 more)

### Community 157 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 158 - "oracle-voice-child.test.ts"
Cohesion: 0.08
Nodes (13): createVoiceWorker(), childHarness(), config, FakeChildProcess, FakePiperProcess, fakeSherpa(), FakeSherpaStream, initialize() (+5 more)

### Community 159 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (30): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+22 more)

### Community 160 - "phone-enrollment.ts"
Cohesion: 0.11
Nodes (25): authenticate(), base45(), checkedPoint(), operator(), compact(), comparison(), failure(), identifier (+17 more)

### Community 161 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 162 - "pipeline.test.tsx"
Cohesion: 0.12
Nodes (24): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+16 more)

### Community 163 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 164 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 165 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (18): TranscriptionModelsSource, performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models() (+10 more)

### Community 166 - "use-markdown-document.test.tsx"
Cohesion: 0.09
Nodes (16): render, scope, DocumentRenderEvent, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker (+8 more)

### Community 167 - "Hashable"
Cohesion: 0.12
Nodes (19): Call, Details, Set, TranscriptCall, member, primary, summary, TranscriptPresentation (+11 more)

### Community 168 - "BrowserLogin"
Cohesion: 0.12
Nodes (18): .body, BrowserLogin, LoginBrowser, .name, LoginBrowsers, LoginChoice, device, standard (+10 more)

### Community 169 - "ComposerTransfer"
Cohesion: 0.14
Nodes (23): AttachmentButton, .body, .oracle, BinaryPreview, .body, ComposerAttachmentReceiver, ComposerTransfer, .preparing (+15 more)

### Community 170 - "dictation-routes.test.ts"
Cohesion: 0.08
Nodes (19): apps, connect(), Inbox, open(), other, outdatedNode(), pair(), rawText() (+11 more)

### Community 171 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 172 - "OrganizationEdit"
Cohesion: 0.13
Nodes (20): OrganizationDestination, category, categoryOrder, computer, row, OrganizationEdit, categoryIndex, collapse (+12 more)

### Community 173 - "registerSessionKnowledgeRoutes"
Cohesion: 0.11
Nodes (22): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors() (+14 more)

### Community 174 - "activity-runs.ts"
Cohesion: 0.12
Nodes (25): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode, activitySummaryLabel(), Category (+17 more)

### Community 175 - "OrganizationActions"
Cohesion: 0.13
Nodes (22): OrganizationItem, category, OrganizationActions, OrganizationAnchor, category, categoryHeader, computer, control (+14 more)

### Community 176 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (17): FakeVoiceEngineCall, apps, config, configFixture(), createManager(), issueTicket(), localRuntime(), otherAllowed (+9 more)

### Community 177 - "phone-enrollment-root-entry.ts"
Cohesion: 0.23
Nodes (28): embeddedPayload(), fail(), firstRunProfile(), loadRootPhonePairPayload(), localAccounts(), localPath(), parents(), phonePairFailureMessage() (+20 more)

### Community 178 - "terminal-approval-events.ts"
Cohesion: 0.11
Nodes (28): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning() (+20 more)

### Community 179 - "OracleConversation"
Cohesion: 0.10
Nodes (18): LocalSpeechOutput, LocalSpeechReply, OracleConversation, .speaking, Bool, Target, UUID, MacReplySpeaker (+10 more)

### Community 180 - "check-workspace-review-regressions.ts"
Cohesion: 0.08
Nodes (23): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+15 more)

### Community 181 - "terminal-form-deadline.test.ts"
Cohesion: 0.08
Nodes (16): question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+8 more)

### Community 182 - "event-log.ts"
Cohesion: 0.13
Nodes (27): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, contiguousLogStart(), copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes (+19 more)

### Community 183 - "tmux-socket-routing.ts"
Cohesion: 0.11
Nodes (25): TerminalLaunchOptions, foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace (+17 more)

### Community 184 - "ASRDecoder"
Cohesion: 0.13
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 185 - "ASRStore"
Cohesion: 0.19
Nodes (11): ASRStore, .fm, Bool, MainActor, URL, Failure, unexpected, Proof (+3 more)

### Community 186 - "TranscriptText"
Cohesion: 0.13
Nodes (21): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Color, Int (+13 more)

### Community 187 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 188 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 189 - "session-patch-browser.ts"
Cohesion: 0.14
Nodes (25): advance(), connections, content(), FrameMeasurement, instrument(), lastHeading(), message(), open() (+17 more)

### Community 190 - "scheduler.test.ts"
Cohesion: 0.12
Nodes (16): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, occurrenceKey(), SCHEDULE_RUN_LIMIT, createInput() (+8 more)

### Community 191 - "OrganizationDrag"
Cohesion: 0.15
Nodes (13): Hover, Lift, .guidance, session, OrganizationDrag, .edgeScrollOffset, .rowSpacing, .suppressTap (+5 more)

### Community 192 - "FileView"
Cohesion: 0.13
Nodes (20): Entry, file, folder, FileView, .body, .canAdd, .canToggle, FolderView (+12 more)

### Community 193 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (18): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+10 more)

### Community 194 - ".toolHost"
Cohesion: 0.12
Nodes (4): ManagerHub, hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

### Community 195 - "session-category-routes.ts"
Cohesion: 0.10
Nodes (17): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+9 more)

### Community 196 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 197 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 198 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 199 - "ManagerAttachment"
Cohesion: 0.17
Nodes (14): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+6 more)

### Community 200 - "ActivityRow.tsx"
Cohesion: 0.19
Nodes (18): TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel() (+10 more)

### Community 201 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 202 - "dreamer-service.ts"
Cohesion: 0.16
Nodes (21): DreamerPlanDraft, DreamerPlannerInput, DreamerFollowUp, DreamerPlannerExecutionInput, DreamerStoreSnapshot, OracleTaskFindingInput, DREAMER_PROGRESS_REFRESH_MS, DreamerPlan (+13 more)

### Community 203 - "oracle-voice-coordinator.test.ts"
Cohesion: 0.12
Nodes (11): OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults, FakeBackend (+3 more)

### Community 204 - "plan-approval.ts"
Cohesion: 0.15
Nodes (13): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PLAN_FEEDBACK_LIMIT, PlanApproval (+5 more)

### Community 205 - "settings-profile-store.ts"
Cohesion: 0.17
Nodes (13): SettingsProfileState, applySettingsChanges(), applySettingsImport(), isSettingsProfileKey(), SettingsProfileRecord, SettingsRequestError, sizeChecked(), validateSettingsChanges() (+5 more)

### Community 206 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 207 - "PhoneGrantLedger"
Cohesion: 0.19
Nodes (9): digest, failure(), lockOwner, missing(), PhoneGrantLedger, PhoneGrantState, record, removeTemporary() (+1 more)

### Community 208 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 209 - "HubSetting"
Cohesion: 0.11
Nodes (19): .line, HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort (+11 more)

### Community 210 - "normalizeKnowledgeRelativePath"
Cohesion: 0.18
Nodes (18): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+10 more)

### Community 211 - "pipeline.ts"
Cohesion: 0.15
Nodes (21): emit(), openKnowledgeReadme(), openSessionReadme(), partlyHeldRenderer(), render(), documentOpening(), documentParts(), documentRenderEvents() (+13 more)

### Community 213 - "SidebarRows"
Cohesion: 0.14
Nodes (19): .remaining, Group, .display, .id, Lane, .display, .id, SidebarRows (+11 more)

### Community 214 - "ReadingBlocks"
Cohesion: 0.15
Nodes (16): DocumentPicture, .body, ReadingBlocks, .blocks, .body, .size, .body, async (+8 more)

### Community 215 - "OfflinePreview"
Cohesion: 0.12
Nodes (16): CompactZoom, DocumentSurface, OfflinePreview, .actions, .body, .height, .name, .title (+8 more)

### Community 216 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 217 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 218 - "BackgroundTasksDialog.tsx"
Cohesion: 0.17
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 219 - "src/settings-profile.ts"
Cohesion: 0.13
Nodes (18): isSettingsDeviceId(), isSettingsRevision(), NewSessionRuntime, SETTINGS_MAX_COMPUTERS, settingsProfileKeys, statuslineItems, CachedProfile, cacheFrom() (+10 more)

### Community 220 - "markdown-navigation.ts"
Cohesion: 0.18
Nodes (19): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+11 more)

### Community 221 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 222 - "MessageText"
Cohesion: 0.15
Nodes (16): ActivityDisclosure, ActivityFold, .body, ActivityRow, .body, .loadable, MessageText, .richText (+8 more)

### Community 223 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 224 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 225 - "phone-enrollment-command.ts"
Cohesion: 0.17
Nodes (16): displayName(), displayPhoneEnrollmentQr(), options(), PhoneEnrollmentCommand, phoneEnrollmentHelp, PhoneEnrollmentIO, renderPhoneEnrollmentQr(), runPhoneEnrollmentCommand() (+8 more)

### Community 226 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 227 - "PromptCards.tsx"
Cohesion: 0.15
Nodes (14): UserInputField, PlanMarkdown, promptImageText(), characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question (+6 more)

### Community 228 - "MermaidDiagram.tsx"
Cohesion: 0.18
Nodes (18): externalLinkProps(), MarkdownLink(), markdownLinks, newTab, claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+10 more)

### Community 229 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 231 - "live-dictation.pw.ts"
Cohesion: 0.14
Nodes (13): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+5 more)

### Community 232 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, build, build:phone-pair, check, check:production, dev, dev:server, dev:web (+11 more)

### Community 233 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 234 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 235 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 236 - "AppearancePreferences"
Cohesion: 0.16
Nodes (12): AppearancePreferences, .accent, .avatar, .density, CGFloat, URL, UserDefaults, UUID (+4 more)

### Community 237 - "Error"
Cohesion: 0.14
Nodes (16): ASRTransfer, AsyncThrowingStream, HTTPURLResponse, Int64, URLRequest, URLSession, URLSessionTask, Fault (+8 more)

### Community 238 - "transcriptSelectionChecks"
Cohesion: 0.20
Nodes (14): CGPoint, CGRect, TranscriptAutoscroll, ExactText, base(), key(), live(), messages() (+6 more)

### Community 239 - "Bool"
Cohesion: 0.18
Nodes (9): Coordinator, OrganizationHold, Bool, Coordinator, CoordinateSpaceConverter, UIGestureRecognizer, UIGestureRecognizerDelegate, UIGestureRecognizerRepresentable (+1 more)

### Community 240 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 241 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 242 - "copyText"
Cohesion: 0.18
Nodes (14): CopyTextButton(), copy(), copyText(), copyWithSelection(), MermaidPanel(), copy(), naturalSize(), AttachmentChip() (+6 more)

### Community 243 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 244 - "HubSignal"
Cohesion: 0.15
Nodes (14): EventFeed, HubSignal, catalog, oracle, roster, tail, tasks, Never (+6 more)

### Community 245 - "oracle-dock.pw.ts"
Cohesion: 0.14
Nodes (7): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher(), fixtureKnowledgeFiles

### Community 246 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 247 - "SettingsProfileSnapshot"
Cohesion: 0.21
Nodes (6): profile(), SettingsProfileStore, directories, store(), SettingsProfileSnapshot, SettingsProfileTransport

### Community 248 - "closed-sessions.ts"
Cohesion: 0.19
Nodes (14): blockParents, closedCapitals(), closedSessionContext(), closedSessionExpiresAt(), excerpt(), head(), htmlElements, htmlText() (+6 more)

### Community 249 - "DeviceLoginVault"
Cohesion: 0.25
Nodes (9): DeviceLoginVault, Purpose, login, phoneEnrollment, phoneTunnel, Any, Bool, URL (+1 more)

### Community 250 - "Snapshot"
Cohesion: 0.16
Nodes (10): Snapshot, .canReorderSessions, .manualOrder, .sessionAlerts, Category, Set, OrganizationCapture, session (+2 more)

### Community 251 - "SessionForkRow"
Cohesion: 0.23
Nodes (12): Placement, SessionForkRow, .id, .indent, .relationship, Bool, Int, Key (+4 more)

### Community 252 - "session-unread.pw.ts"
Cohesion: 0.14
Nodes (8): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks

### Community 253 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 254 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 255 - "RuntimeStatus.tsx"
Cohesion: 0.27
Nodes (9): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), session, glyphs, ModelFamilyIcon() (+1 more)

### Community 256 - "CompositionTests"
Cohesion: 0.19
Nodes (7): CompositionTests, Bool, XCUIApplication, Network, os, XCTest, XCTestCase

### Community 257 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 258 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 259 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 260 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 261 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 262 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 263 - "use-oracle-settings.ts"
Cohesion: 0.24
Nodes (12): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+4 more)

### Community 264 - "DraftArchive"
Cohesion: 0.25
Nodes (9): DraftArchive, .directory, Entry, Bool, Key, URL, UUID, checkDraftRestart() (+1 more)

### Community 265 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 266 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 268 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 269 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 270 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 271 - ".fetch"
Cohesion: 0.28
Nodes (8): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Result

### Community 273 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 274 - "dreamer-service.test.ts"
Cohesion: 0.15
Nodes (3): DreamerMemoryMetadataRecord, directories, enabledSettings()

### Community 275 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 276 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 277 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.17
Nodes (8): composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin()

### Community 279 - ".body"
Cohesion: 0.23
Nodes (9): Item, .id, .last, .body, EnvironmentValues, .transcriptFragment, Self, TranscriptFragment (+1 more)

### Community 280 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 281 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 282 - "PhoneHandler"
Cohesion: 0.33
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 283 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 284 - "recordValue"
Cohesion: 0.27
Nodes (12): backgroundHandoff(), errorValue(), notificationKind(), parsedValue(), rawTailText(), recordValue(), shellStopAcknowledged(), shellTaskOutput() (+4 more)

### Community 285 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 286 - "ProfileFixture"
Cohesion: 0.27
Nodes (6): ProfileFixture, .snapshot, State, NWConnection, NWListener, XCTestExpectation

### Community 287 - "sign-in-expired.pw.ts"
Cohesion: 0.18
Nodes (4): desktop, Layout, layouts, phone

### Community 288 - "build-phone-pair.ts"
Cohesion: 0.33
Nodes (8): buildPhonePairArtifact(), bundled(), BundleItem, launcher(), phonePairNodeTrustShell(), shellQuote(), verifyPhonePairBundle(), phonePairNodeRepair

### Community 289 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 290 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 292 - "ForkSessionDialog.tsx"
Cohesion: 0.24
Nodes (7): defaultForkTitle(), ContextTier, ForkSessionDialog(), knownEfforts, startingContextTier(), models, parent

### Community 293 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 294 - "DocumentHeading"
Cohesion: 0.20
Nodes (6): DocumentViewControls(), actions, outline, RenderedDocumentTree, MarkdownDocumentView, DocumentHeading

### Community 295 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 297 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 298 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 299 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 300 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 301 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 304 - "ASRFault"
Cohesion: 0.22
Nodes (6): ASRFault, capacity, interrupted, invalid, unavailable, CNativeASR

### Community 305 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 306 - "dreamer-routes.ts"
Cohesion: 0.25
Nodes (8): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema

### Community 307 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 308 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 309 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 310 - "keep-awake.ts"
Cohesion: 0.44
Nodes (6): keepAwake(), letGo(), locks, request(), returned(), useKeepAwake()

### Community 311 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 312 - ".forkGuide"
Cohesion: 0.25
Nodes (6): CGRect, .body, CGFloat, Color, SessionForkRow, Path

### Community 313 - "TableCell"
Cohesion: 0.39
Nodes (6): CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure

### Community 314 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 315 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 316 - "recovery-context.ts"
Cohesion: 0.39
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 317 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 318 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 319 - "scroll-box.test.ts"
Cohesion: 0.32
Nodes (3): pressButton(), resizeMessage(), setHeight()

### Community 320 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 321 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 323 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 324 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 325 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 329 - "background-task-adapter.test.ts"
Cohesion: 0.40
Nodes (5): MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, lifecycleEvent(), subagentShell(), syntheticLog()

### Community 330 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 331 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 333 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 335 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2643 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2638 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4654 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **42 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `KnowledgeBrowser`, `AdminComputer`, `DraftArchive`, `Preferences`, `SideComposer`, `OrganizationEdit`, `NewSession`, `SessionAction`, `ProfileSession`, `Hub`, `OracleConversation`, `Snapshot`, `HubSchedule`, `VoiceDraft`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Why does `Desk` connect `Desk` to `View`, `String`, `PanelLayout`, `TunnelProvider`, `KnowledgeBrowser`, `Workspace`, `Preferences`, `BrowserLogin`, `SideComposer`, `AppearancePreferences`, `ManagedAccess`, `SessionAction`, `ProfileSession`, `WebWorkspace`, `SidebarRows`, `Transcript`, `Attachment`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `ConnectedSweep` connect `Desk` to `String`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `selectPanelTab()`) actually correct?**
  _`AppWorkspace()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2643 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.016903755728825666 - nodes in this community are weakly interconnected._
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
- `config/phone-pair-owner-setup.sh.example`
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
