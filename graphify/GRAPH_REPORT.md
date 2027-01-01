# Agentic Remote - Graphify code map

Snapshot: `3cc13bdd43df48a7b87413c28e397ae3c2e4aedeced6cc8bb0091d6754dad8d5`

Source checkout: `10a91e4ed0f8f0d45931bb75a22c8475be90c3ab`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1081 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1081 files · ~1,909,308 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16485 nodes · 48464 edges · 372 communities (314 shown, 40 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3680 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- AgentService
- Workspace
- String
- SessionDetail
- KnowledgeBrowser
- ClaudeAgentService
- api.ts
- App.tsx
- app.ts
- contracts.ts
- manager-structured-memory-validation.ts
- Foundation
- SessionNavigation.tsx
- Computer
- oracle-voice-session.ts
- react
- Hub
- Sendable
- terminal-session.ts
- agent-service.ts
- HubSchedule
- client.ts
- hub-routes.ts
- transcription-service.ts
- manager-agent.ts
- .takeInTranscript
- SessionService
- ManagedSession
- OracleVoiceCoordinator
- Binding
- Desk
- manager-tools.ts
- AgenticKit
- BackgroundTaskSnapshot
- Palette
- push-notification-service.ts
- oracle-voice-child.ts
- active-sessions.ts
- RemoteNodeClient
- claude-agent-service.ts
- PhonePairing
- ManagerStore
- controls.tsx
- View
- Identifiable
- pwa.ts
- notification-center.integration.test.ts
- VoiceClientControl
- dreamer-store.ts
- ui-locks.pw.ts
- dreamer-service.ts
- Message
- agentic-remote-promotion-monitor
- shared/settings-profile.ts
- oracle-voice-soak.ts
- background-task-adapter.ts
- tmux-test-helpers.ts
- PanelLayout
- session-directory.ts
- terminal-session.test.ts
- OracleDreamer.tsx
- ManagerAssistant.tsx
- UserInputReplyInput
- TmuxTerminalSessionController
- PhoneModel
- oracle-voice-worker.ts
- schedules.ts
- fake-voice.ts
- oracle-voice.ts
- oracle-voice-routes.ts
- KnowledgeStore
- transcription-models.ts
- PhoneDocument
- SpeechModelId
- Composer
- agent-service.test.ts
- .sendInternal
- oracle-task-store.ts
- oracle-voice-integration.test.ts
- oracle-voice-benchmark.ts
- Attachment
- setupWorkspaceFixture
- manager-agent.test.ts
- session-reply-durability.test.ts
- CopilotClientLike
- parakeet-child.ts
- session-prefetch.ts
- agentic-remote
- dreamer-progress.ts
- speech-model-downloads.ts
- ProfileSession
- workspace-fixtures.ts
- use-live-dictation.ts
- SchedulerStore
- TunnelGrant
- appChecks
- V2Accent
- V2ButtonStyle
- transcription-engine-config.ts
- ScheduleRun
- parakeet-worker.ts
- notification-classifier.ts
- PhoneUITests
- SessionAction
- src/settings-profile.ts
- Focus
- ScheduleForm.tsx
- node:fs/promises
- WebWorkspace
- manager-routes.ts
- NativeLogins
- agentic-remote-gate
- ManagedAccess
- manager-proactive-coordinator.ts
- VoiceDraft
- BrowserLogin
- PhoneRoot
- ASRAsset
- live-dictation-session.ts
- SchedulerDispatcher
- mermaid-viewer.pw.ts
- FakeSessionService
- VoicePlayback
- dependencies
- shell.ts
- FakeVoiceEngine
- Composer.tsx
- voice-recorder.ts
- devDependencies
- normalizeKnowledgeRelativePath
- session-categories.ts
- schedule-recurrence.ts
- Graphite
- agentic-remote-promotion-setup
- dictation-routes.test.ts
- tmux-socket-routing.ts
- live-dictation-host.test.ts
- event-log.ts
- ChatMessage
- transcription-model-routes.test.ts
- DeviceSpeech
- LocalDocumentPanel
- session-unread.pw.ts
- cli-canary.ts
- manager-context.ts
- manager-proactive-inbox.ts
- knowledge-tree.ts
- markdown-navigation.ts
- LoginIssue
- ReaderWindow
- dictation-routes.ts
- workspace-browser.ts
- BackgroundTasksDialog.tsx
- dreamer-planner.ts
- live-dictation-host.ts
- DialogFrame.tsx
- oracle-voice-segments.ts
- speech-model-manager.test.ts
- SessionOrderStore
- FixtureAudio
- Input
- host-telemetry.ts
- ComposerActions.tsx
- QueueRecoverySheet
- ScheduleWorktreeService
- capture-workspace.ts
- session-patch-browser.ts
- kept-audio.ts
- use-markdown-document.ts
- TranscriptTextView
- bottom-notices.pw.ts
- ParakeetWorker
- session-knowledge-store.ts
- pipeline.ts
- dictation/capture.ts
- live-dictation-client.test.ts
- ASRDecoder
- ManagerAttachment
- dictation.ts
- use-markdown-document.test.tsx
- ASRInventory
- HubSignal
- LocalDocumentRenderer
- oracle-voice-config.ts
- PromptCards.tsx
- compilerOptions
- full-gate.test.ts
- .toolHost
- vite.config.ts
- SessionCategoryStore
- session-category-routes.ts
- ScrollBoxWatch
- .request
- phone-login.ts
- live-dictation-benchmark.ts
- parsers.ts
- oracle-voice-tickets.ts
- response-compression.test.ts
- SessionKnowledgeStore
- user-input-form.ts
- ActivityRow.tsx
- TranscriptClipboard
- parakeet-transcription.ts
- session-store-providers.test.ts
- ReaderWorkspace
- ActivityRow.test.tsx
- ASRSpeech
- Error
- LocalDocumentRenderer
- compilerOptions
- HostTelemetrySampler
- LastOpenedSessionStore
- Avatar.tsx
- compilerOptions
- live-dictation-session.test.ts
- ManagerProactiveInbox
- OnlineRecognizer
- MermaidDiagram.tsx
- MessageTime.tsx
- PhoneSystemBrowser
- live-dictation.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- recovery-resend-durability.test.ts
- reader.ts
- ManagerMemory
- LiveDictationClient
- .webView
- ComposerInput
- scripts
- dreamer-schedule.ts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- ActivityDetails.tsx
- copyText
- BoundedQueue
- LocalSpeechModel
- AppDelegate
- TranscriptSelection
- oracle-automatic-turns.pw.ts
- session-reorder.pw.ts
- connection-record.ts
- session-knowledge-routes.ts
- session-knowledge-store.test.ts
- OracleAction
- .contextMenu
- launch-identity.test.ts
- closed-session-sweeper.ts
- plan-approval.ts
- registerSessionKnowledgeRoutes
- session-resource-routes.test.ts
- closed-sessions.ts
- ASRSession
- fake-vad.ts
- package.json
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- theme-contrast.test.ts
- HostMonitorView.test.tsx
- .webView
- Handler
- LargeSessionService
- RuntimeStatus.tsx
- document-render.pw.ts
- .oxlintrc.json
- sampler.ts
- .observe
- manager-proactive-inbox.test.ts
- session-scope.test.ts
- useOracleAttachments
- SidebarRows
- NSObject
- NoAudio
- fixture.py
- recently-closed.pw.ts
- phone-login.test.ts
- html-preview.ts
- DeviceLoginVault
- TableGrid
- Receiver
- WordAgreement
- isRecord
- SessionAdmissions
- PlanApprovalCard.tsx
- OracleConversation
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- FakeSocket
- terminal-approval-events.ts
- ChatStatusline
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- session-category-store.ts
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- recovery-context.ts
- release-publication.test.ts
- session-list-announcements.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- HostSnapshot
- DocumentViewControls.tsx
- NSView
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- worker-handler.ts
- asr-bundle.sh
- Directory.Item
- promotion-setup.test.ts
- session-category-store.test.ts
- FakeRecorder
- document-bundle.sh
- .step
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
1. `AppWorkspace()` - 512 edges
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

## Communities (372 total, 40 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (281): terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), submissionReceiptFromError(), askSession(), cancelBackgroundTask(), cancelSession() (+273 more)

### Community 1 - "AgentService"
Cohesion: 0.03
Nodes (18): agentMode(), AgentService, isTerminalNotReadyRefusal(), isUncertainDelivery(), lifecycleRefusal(), permissionTitle(), relaunchRuntime(), removeCopilotSessionFiles() (+10 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (156): Target, .canAdminister, Bool, Target, .canMarkUnread, Target, Session, Target (+148 more)

### Community 3 - "String"
Cohesion: 0.02
Nodes (168): String, LocalDocument, html, mermaid, AttributedString, Bool, Self, Block (+160 more)

### Community 4 - "SessionDetail"
Cohesion: 0.02
Nodes (114): fixture(), restart(), fixture(), connect(), createStore(), enqueue(), fixture(), recoveryFixture() (+106 more)

### Community 5 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (146): Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor (+138 more)

### Community 6 - "ClaudeAgentService"
Cohesion: 0.02
Nodes (68): CopilotSessionLike, ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services (+60 more)

### Community 7 - "api.ts"
Cohesion: 0.02
Nodes (172): AddKnowledgeRootInput, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary, SessionOpen, SessionResourceSource, SessionSkillSummary, SettingsChange (+164 more)

### Community 8 - "App.tsx"
Cohesion: 0.02
Nodes (179): hasForegroundTurn(), hasRunningBackgroundAgent(), eventReconnectDelay(), isManagerEvent(), notificationAllowed(), ScheduleShellNotifier, turnEnded(), AddressOrigin (+171 more)

### Community 9 - "app.ts"
Cohesion: 0.02
Nodes (117): RFC-9110, runtime(), hubOptions(), prefixes, session, trusted, untrusted, buildApp() (+109 more)

### Community 10 - "contracts.ts"
Cohesion: 0.03
Nodes (116): ClaudeAgentServiceEvents, RemoteSessionListing, directories, disk, DirectoryScope, withSessionCreateBoundary(), ClaudeFakeSessionService, directories (+108 more)

### Community 11 - "manager-structured-memory-validation.ts"
Cohesion: 0.03
Nodes (126): DreamerMemoryMetadataRecord, capturePrompt(), benchmarkState(), now(), openFixture(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, authorityRank (+118 more)

### Community 12 - "Foundation"
Cohesion: 0.02
Nodes (95): PhoneAuthorization, Bool, Date, TunnelProvider, entra, github, .name, DeviceSeal (+87 more)

### Community 13 - "SessionNavigation.tsx"
Cohesion: 0.03
Nodes (128): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionInterruptionCause, DEFAULT_SESSION_PROVIDER, activateSession(), createSession(), listHistory(), handleDragEnd() (+120 more)

### Community 14 - "Computer"
Cohesion: 0.02
Nodes (127): .supportsHostHistory, HubMinute, .date, .id, .valid, Metric, .valid, Bool (+119 more)

### Community 15 - "oracle-voice-session.ts"
Cohesion: 0.02
Nodes (83): ActiveBackendSession, clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics (+75 more)

### Community 16 - "react"
Cohesion: 0.03
Nodes (101): react, hub(), defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+93 more)

### Community 17 - "Hub"
Cohesion: 0.03
Nodes (95): SpeechModelPin, Computers, Connection, direct, signed, Hub, .authenticatedTunnel, .awaitingEventRenewal (+87 more)

### Community 18 - "Sendable"
Cohesion: 0.03
Nodes (129): Envelope, Order, Receipt, Opened, SessionInterruption, AuthenticationMethod, Registration, Rejection (+121 more)

### Community 19 - "terminal-session.ts"
Cohesion: 0.03
Nodes (145): activeBottomFrame(), afterExit(), ansiSequence, boxedComposerFrame(), captureTerminal(), cleanDialogLine(), COMPOSER_PLACEHOLDERS, composerFocusedPanes (+137 more)

### Community 20 - "agent-service.ts"
Cohesion: 0.03
Nodes (124): AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind() (+116 more)

### Community 21 - "HubSchedule"
Cohesion: 0.03
Nodes (97): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+89 more)

### Community 22 - "client.ts"
Cohesion: 0.03
Nodes (48): ManagerState, ManagerClientDefaults, VoiceCapabilities, VoiceServerControl, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError() (+40 more)

### Community 23 - "hub-routes.ts"
Cohesion: 0.02
Nodes (114): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), FileUploadError, registerFileUploadRoutes(), SessionParams (+106 more)

### Community 24 - "transcription-service.ts"
Cohesion: 0.03
Nodes (85): initializeAudioOwners(), LegacyAudioOwners, collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf() (+77 more)

### Community 25 - "manager-agent.ts"
Cohesion: 0.04
Nodes (40): DreamerProgressView, automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending() (+32 more)

### Community 26 - ".takeInTranscript"
Cohesion: 0.03
Nodes (79): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+71 more)

### Community 27 - "SessionService"
Cohesion: 0.03
Nodes (10): updateComputerForLaunchIdentity(), nodeVoiceCapabilities(), registerNodeRoutes(), OracleVoiceRouteOptions, VoiceBackend, owns(), ProviderSessionService, SessionService (+2 more)

### Community 28 - "ManagedSession"
Cohesion: 0.06
Nodes (22): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, registerHubRoutes(), pairedComputer() (+14 more)

### Community 29 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (41): ManagerEventSource, ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect() (+33 more)

### Community 30 - "Binding"
Cohesion: 0.03
Nodes (87): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+79 more)

### Community 31 - "Desk"
Cohesion: 0.05
Nodes (59): .body, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown, .oracleShown (+51 more)

### Community 32 - "manager-tools.ts"
Cohesion: 0.03
Nodes (72): oracleHostStatusFixture(), bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes() (+64 more)

### Community 33 - "AgenticKit"
Cohesion: 0.03
Nodes (41): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene (+33 more)

### Community 34 - "BackgroundTaskSnapshot"
Cohesion: 0.03
Nodes (57): snapshot(), backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+49 more)

### Community 35 - "Palette"
Cohesion: 0.03
Nodes (102): AppearanceChoiceStyle, Bool, Configuration, CategoryMenu, .body, .categories, .p, .space (+94 more)

### Community 36 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (61): RFC-8030, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision() (+53 more)

### Community 37 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (51): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+43 more)

### Community 38 - "active-sessions.ts"
Cohesion: 0.04
Nodes (74): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+66 more)

### Community 39 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (32): RemoteResync, RemoteSessionRead, keepEventSocketAlive(), HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty (+24 more)

### Community 40 - "claude-agent-service.ts"
Cohesion: 0.05
Nodes (72): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+64 more)

### Community 41 - "PhonePairing"
Cohesion: 0.03
Nodes (74): PhoneLoginKeys, NewPhoneSession, .body, .busy, .machine, .path, .ready, .space (+66 more)

### Community 42 - "ManagerStore"
Cohesion: 0.05
Nodes (38): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+30 more)

### Community 43 - "controls.tsx"
Cohesion: 0.04
Nodes (75): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), configureRuntime() (+67 more)

### Community 44 - "View"
Cohesion: 0.04
Nodes (65): dismiss, AppearanceSettings, .body, Void, FluidNotice, .body, CGFloat, View (+57 more)

### Community 45 - "Identifiable"
Cohesion: 0.03
Nodes (68): DevTunnel, .browserOnly, .tunnel, UInt16, LifecycleError, .errorDescription, notRetained, refused (+60 more)

### Community 46 - "pwa.ts"
Cohesion: 0.06
Nodes (77): AppVersion, parseAppVersion(), PushDeviceSummary, HubHealth, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices() (+69 more)

### Community 47 - "notification-center.integration.test.ts"
Cohesion: 0.05
Nodes (46): center(), directories, directory(), hub(), now, runtimes, start(), trusted (+38 more)

### Community 48 - "VoiceClientControl"
Cohesion: 0.05
Nodes (29): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+21 more)

### Community 49 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (47): DreamerHistoryEntry, assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+39 more)

### Community 50 - "ui-locks.pw.ts"
Cohesion: 0.04
Nodes (49): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+41 more)

### Community 51 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (37): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, projectDreamerMemory(), dispatchSchema, parse(), planSchema, registerDreamerRoutes() (+29 more)

### Community 52 - "Message"
Cohesion: 0.04
Nodes (54): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+46 more)

### Community 53 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 54 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (56): profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), profileStore() (+48 more)

### Community 55 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 56 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (73): addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue(), boundedText() (+65 more)

### Community 57 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (63): client(), delayQueueWrite(), disk, exec, gate(), holdQueueCommit(), NativeFixture, NativeRuntime (+55 more)

### Community 58 - "PanelLayout"
Cohesion: 0.04
Nodes (54): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+46 more)

### Community 59 - "session-directory.ts"
Cohesion: 0.06
Nodes (53): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+45 more)

### Community 60 - "terminal-session.test.ts"
Cohesion: 0.04
Nodes (67): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+59 more)

### Community 61 - "OracleDreamer.tsx"
Cohesion: 0.05
Nodes (62): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), parseSubmissionReceipt(), probeHubConnection(), responseError(), reconcileUnseenPairingReply(), unanswered(), causeFromError() (+54 more)

### Community 62 - "ManagerAssistant.tsx"
Cohesion: 0.04
Nodes (64): MANAGER_REMOVED_ATTACHMENTS_REASON, cancelManager(), editQueuedManagerMessage(), removeQueuedManagerMessage(), resetManager(), resolveManagerConfirmation(), retryManagerMessage(), sendManagerMessage() (+56 more)

### Community 63 - "UserInputReplyInput"
Cohesion: 0.06
Nodes (23): backgroundShellsEvidence(), createStatusTracker(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isLiveTask(), persistedFormAnswer() (+15 more)

### Community 64 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (32): sessionLaunchCommand(), isNativeTerminalApproval(), fixture(), awaitingRelaunch(), copilotCommand(), endProbeSession(), FormReplyDeadlineError, formReplyExpired() (+24 more)

### Community 65 - "PhoneModel"
Cohesion: 0.05
Nodes (46): PhoneLoginBrowser, AttentionTracker, Change, clearDrafts, connect, disconnect, forget, pick (+38 more)

### Community 66 - "oracle-voice-worker.ts"
Cohesion: 0.05
Nodes (34): benchmarkGroup(), VoiceEndUtterance, VoiceStartUtterance, VoiceSttEngine, VoiceTtsEngine, VoiceUtteranceAudioFrame, BlockingEngine, ActiveSynthesisIdentity (+26 more)

### Community 67 - "schedules.ts"
Cohesion: 0.05
Nodes (69): pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema, timestamp (+61 more)

### Community 68 - "fake-voice.ts"
Cohesion: 0.04
Nodes (15): beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeManager, FakeVoiceBackend, FakeVoiceController, FakeVoiceState (+7 more)

### Community 69 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (50): VoiceBackendDisconnectCause, VoiceBackendOutput, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError() (+42 more)

### Community 70 - "oracle-voice-routes.ts"
Cohesion: 0.07
Nodes (39): sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay() (+31 more)

### Community 71 - "KnowledgeStore"
Cohesion: 0.05
Nodes (36): ServerRole, SessionMetadataLookup, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions (+28 more)

### Community 72 - "transcription-models.ts"
Cohesion: 0.05
Nodes (60): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+52 more)

### Community 73 - "PhoneDocument"
Cohesion: 0.04
Nodes (59): .pages, .body, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions (+51 more)

### Community 74 - "SpeechModelId"
Cohesion: 0.06
Nodes (37): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+29 more)

### Community 75 - "Composer"
Cohesion: 0.05
Nodes (48): Composer, .action, .active, .delegate, .enabled, .field, .files, .foreground (+40 more)

### Community 76 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (37): holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), agentStartedOutOfWindow() (+29 more)

### Community 77 - ".sendInternal"
Cohesion: 0.06
Nodes (59): deliveredTextDigest(), terminalComposerUnreadable(), composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row (+51 more)

### Community 78 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (46): apps, directories, setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId() (+38 more)

### Community 79 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (33): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+25 more)

### Community 80 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (53): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond() (+45 more)

### Community 81 - "Attachment"
Cohesion: 0.06
Nodes (43): Attachment, Multipart, OracleFile, Bool, Int, Key, Self, URL (+35 more)

### Community 82 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (36): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+28 more)

### Community 83 - "manager-agent.test.ts"
Cohesion: 0.05
Nodes (34): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+26 more)

### Community 84 - "session-reply-durability.test.ts"
Cohesion: 0.04
Nodes (52): ClaudeSdk, deferred(), disk, fixtures, holdClaimWrite(), releases, deferred(), disk (+44 more)

### Community 85 - "CopilotClientLike"
Cohesion: 0.04
Nodes (42): complete(), event(), sessionWithLog(), start(), CopilotClientLike, at(), Catalog, deferred() (+34 more)

### Community 86 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (43): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+35 more)

### Community 87 - "session-prefetch.ts"
Cohesion: 0.06
Nodes (46): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), at(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler (+38 more)

### Community 88 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 89 - "dreamer-progress.ts"
Cohesion: 0.06
Nodes (24): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressEntry, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest (+16 more)

### Community 90 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (36): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+28 more)

### Community 91 - "ProfileSession"
Cohesion: 0.06
Nodes (42): Action, add, connect, disconnect, dismissGuide, install, openWeb, pick (+34 more)

### Community 92 - "workspace-fixtures.ts"
Cohesion: 0.05
Nodes (45): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+37 more)

### Community 93 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (32): DictationCapabilities, caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan (+24 more)

### Community 94 - "SchedulerStore"
Cohesion: 0.10
Nodes (13): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore (+5 more)

### Community 95 - "TunnelGrant"
Cohesion: 0.09
Nodes (39): URLRequest, TunnelGrant, .debugDescription, .description, .expired, .saved, URLRequest, .items (+31 more)

### Community 96 - "appChecks"
Cohesion: 0.12
Nodes (34): .loginWarning, .loginWarning, appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks() (+26 more)

### Community 97 - "V2Accent"
Cohesion: 0.05
Nodes (49): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+41 more)

### Community 98 - "V2ButtonStyle"
Cohesion: 0.05
Nodes (40): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, AppearanceScope, Content (+32 more)

### Community 99 - "transcription-engine-config.ts"
Cohesion: 0.07
Nodes (45): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+37 more)

### Community 100 - "ScheduleRun"
Cohesion: 0.09
Nodes (23): provenance(), SessionScheduleLauncher, NoopScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS (+15 more)

### Community 101 - "parakeet-worker.ts"
Cohesion: 0.06
Nodes (25): ENVIRONMENT, InstantChild, ParakeetChildOptions, ChildHandle, PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetWorkerDependencies, ParakeetWorkerOptions (+17 more)

### Community 102 - "notification-classifier.ts"
Cohesion: 0.08
Nodes (32): attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS, notificationIdentity() (+24 more)

### Community 103 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 104 - "SessionAction"
Cohesion: 0.05
Nodes (50): SessionAction, archiveAfter, ask, cancelTask, clear, close, command, deletePermanently (+42 more)

### Community 105 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (26): NewSessionRuntime, sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom() (+18 more)

### Community 106 - "Focus"
Cohesion: 0.04
Nodes (47): Focus, oracle, search, session, side, transcript, OracleNavIcon, .body (+39 more)

### Community 107 - "ScheduleForm.tsx"
Cohesion: 0.08
Nodes (36): scheduleProposalSummary(), getProviderRuntimeOptions(), FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), useNotifications(), mutate() (+28 more)

### Community 108 - "node:fs/promises"
Cohesion: 0.05
Nodes (31): fakeExecutables(), directories, reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions() (+23 more)

### Community 109 - "WebWorkspace"
Cohesion: 0.07
Nodes (33): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Result (+25 more)

### Community 110 - "manager-routes.ts"
Cohesion: 0.06
Nodes (21): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+13 more)

### Community 111 - "NativeLogins"
Cohesion: 0.09
Nodes (29): LoginVault, LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved (+21 more)

### Community 112 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 113 - "ManagedAccess"
Cohesion: 0.11
Nodes (26): EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess, .authorization (+18 more)

### Community 114 - "manager-proactive-coordinator.ts"
Cohesion: 0.09
Nodes (14): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, ProactiveManager, SessionLifecycle (+6 more)

### Community 115 - "VoiceDraft"
Cohesion: 0.11
Nodes (28): AnyObject, selectedSpeechSource(), LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration, Float (+20 more)

### Community 116 - "BrowserLogin"
Cohesion: 0.08
Nodes (28): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, Result (+20 more)

### Community 117 - "PhoneRoot"
Cohesion: 0.07
Nodes (39): ConnectionIssue, Launch, disconnected, .id, session, stale, unavailable, Page (+31 more)

### Community 118 - "ASRAsset"
Cohesion: 0.10
Nodes (26): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+18 more)

### Community 119 - "live-dictation-session.ts"
Cohesion: 0.09
Nodes (15): DecodedTokens, joinWords(), fixture, TimedWord, wordsFromTokens(), AudioChunk, DEFAULT_LIVE_DICTATION_OPTIONS, DictationLimitError (+7 more)

### Community 120 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 121 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 123 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 124 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 125 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 126 - "FakeVoiceEngine"
Cohesion: 0.08
Nodes (15): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine, BlockingEngine (+7 more)

### Community 127 - "Composer.tsx"
Cohesion: 0.11
Nodes (26): fillStatusRow(), AttachmentStrip(), Composer(), pressed(), QueuedPromptList(), DeliveryWaitLine(), QueueHoldAction, QueueHoldLine() (+18 more)

### Community 128 - "voice-recorder.ts"
Cohesion: 0.10
Nodes (24): KeptAudio, ORACLE, UNSAVED, keepAwake(), letGo(), locks, request(), returned() (+16 more)

### Community 129 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 130 - "normalizeKnowledgeRelativePath"
Cohesion: 0.10
Nodes (29): knowledgeFileSchema, knowledgeRelativePathSchema, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath(), slashPath() (+21 more)

### Community 131 - "session-categories.ts"
Cohesion: 0.11
Nodes (33): CategoryState, applySessionCategoryChange(), clamp(), CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), sameKeys(), SESSION_CATEGORY_LIMIT (+25 more)

### Community 132 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (35): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, ParsedCronExpression, parseField(), actualSpacingError(), addCalendarYears() (+27 more)

### Community 133 - "Graphite"
Cohesion: 0.06
Nodes (32): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+24 more)

### Community 134 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 135 - "dictation-routes.test.ts"
Cohesion: 0.07
Nodes (22): apps, BlockingStartEngine, connect(), Inbox, open(), other, outdatedNode(), pair() (+14 more)

### Community 136 - "tmux-socket-routing.ts"
Cohesion: 0.09
Nodes (31): listSocketPanePids(), listPaneTargets(), listTmuxSessions(), TerminalLaunchOptions, foreignSocketPlace(), noTmuxServer(), processGone(), procVisible() (+23 more)

### Community 137 - "live-dictation-host.test.ts"
Cohesion: 0.10
Nodes (17): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), FakeEngine, spoken(), LiveDictationEngine, LiveDictationEngineState (+9 more)

### Community 138 - "event-log.ts"
Cohesion: 0.09
Nodes (33): directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services, appendLines() (+25 more)

### Community 139 - "ChatMessage"
Cohesion: 0.09
Nodes (28): TranscriptBuilder, ChatMessage, TranscriptWindow, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout (+20 more)

### Community 140 - "transcription-model-routes.test.ts"
Cohesion: 0.08
Nodes (24): pairedNode(), client(), servers, session, apps, manage(), models(), olderNode() (+16 more)

### Community 141 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 142 - "LocalDocumentPanel"
Cohesion: 0.10
Nodes (26): EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label, .p, .showingSource (+18 more)

### Community 143 - "session-unread.pw.ts"
Cohesion: 0.07
Nodes (22): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+14 more)

### Community 144 - "cli-canary.ts"
Cohesion: 0.11
Nodes (17): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+9 more)

### Community 145 - "manager-context.ts"
Cohesion: 0.12
Nodes (27): ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine(), followUpLine() (+19 more)

### Community 146 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 147 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (32): WorkspaceEntry, listKnowledgeEntries(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain() (+24 more)

### Community 148 - "markdown-navigation.ts"
Cohesion: 0.11
Nodes (31): focusLeftWithReader(), followMarkdownLink(), KnowledgeReader(), MarkdownImage(), missingDocumentFragment(), WorkspaceDialog(), moveHere(), navigateDocument() (+23 more)

### Community 149 - "LoginIssue"
Cohesion: 0.08
Nodes (29): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Task (+21 more)

### Community 150 - "ReaderWindow"
Cohesion: 0.11
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 151 - "dictation-routes.ts"
Cohesion: 0.15
Nodes (14): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+6 more)

### Community 152 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 153 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 154 - "dreamer-planner.ts"
Cohesion: 0.12
Nodes (30): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+22 more)

### Community 155 - "live-dictation-host.ts"
Cohesion: 0.15
Nodes (14): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+6 more)

### Community 156 - "DialogFrame.tsx"
Cohesion: 0.10
Nodes (24): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+16 more)

### Community 157 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 158 - "speech-model-manager.test.ts"
Cohesion: 0.10
Nodes (13): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, LocalTranscriptionModelsOptions, SpeechWorker, SwitchableSpeechWorker, dataDirectory() (+5 more)

### Community 159 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 160 - "FixtureAudio"
Cohesion: 0.09
Nodes (14): LocalSpeechEvent, failed, text, FixtureAudio, Float, Locale, MainActor, Void (+6 more)

### Community 161 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 162 - "host-telemetry.ts"
Cohesion: 0.10
Nodes (28): emit(), aggregate, DiskSpaceSchema, HOST_TELEMETRY_INVALID_CLOSE_CODE, HOST_TELEMETRY_MAX_MINUTES, HostHistorySchema, HostInfoSchema, HostMetricAggregate (+20 more)

### Community 163 - "ComposerActions.tsx"
Cohesion: 0.10
Nodes (17): composerSteeringUnavailableReason(), ComposerActions(), dictationFinishingReason, startingAttachmentReason, ContextRing(), SendControl(), TriggerProps, ActiveDictationStatus (+9 more)

### Community 164 - "QueueRecoverySheet"
Cohesion: 0.09
Nodes (26): ChatNotice, .body, QueueStrip, .body, Bool, Session, Target, Conversation (+18 more)

### Community 165 - "ScheduleWorktreeService"
Cohesion: 0.17
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 166 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 167 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+19 more)

### Community 168 - "kept-audio.ts"
Cohesion: 0.19
Nodes (23): keepingAudio(), changed(), database(), discardRecording(), discardRecordings(), finishRecording(), keepAudio(), lookAgain() (+15 more)

### Community 169 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 170 - "TranscriptTextView"
Cohesion: 0.18
Nodes (11): Bool, Int, NSEvent, NSPoint, NSRange, NSScrollView, URL, TranscriptTextView (+3 more)

### Community 171 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 172 - "ParakeetWorker"
Cohesion: 0.18
Nodes (4): abortError(), errorMessage(), ParakeetUnavailableError, ParakeetWorker

### Community 173 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (25): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+17 more)

### Community 174 - "pipeline.ts"
Cohesion: 0.13
Nodes (24): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+16 more)

### Community 175 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 176 - "live-dictation-client.test.ts"
Cohesion: 0.09
Nodes (8): PcmCapture, ClientDeps, DictationSocket, fetchDictationCapabilities(), FakeCapture, FakeSocket, json(), setup()

### Community 177 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 178 - "ManagerAttachment"
Cohesion: 0.15
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 179 - "dictation.ts"
Cohesion: 0.14
Nodes (22): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_MAX_CLIENT_MESSAGE_BYTES, DICTATION_MAX_TEXT_BYTES (+14 more)

### Community 180 - "use-markdown-document.test.tsx"
Cohesion: 0.11
Nodes (11): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 181 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 182 - "HubSignal"
Cohesion: 0.10
Nodes (20): EventFeed, EventHeader, EventUpgradeError, unauthorized, HubSignal, catalog, opened, oracle (+12 more)

### Community 183 - "LocalDocumentRenderer"
Cohesion: 0.12
Nodes (17): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Never, NSEvent (+9 more)

### Community 184 - "oracle-voice-config.ts"
Cohesion: 0.14
Nodes (22): buildConfig(), boundedInteger(), canonicalPath(), espeakDataDirectory(), ExternalPiperVoiceConfig, isInside(), isRecord(), nonNegativeInteger() (+14 more)

### Community 185 - "PromptCards.tsx"
Cohesion: 0.13
Nodes (21): UserInputField, characterLimitHint(), initialUserInputValues(), PermissionCard(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question, request (+13 more)

### Community 186 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 187 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 188 - ".toolHost"
Cohesion: 0.13
Nodes (4): ManagerHub, hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

### Community 189 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 190 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 191 - "session-category-routes.ts"
Cohesion: 0.09
Nodes (15): createSchema, deleteSchema, keys(), moveSchema, name, paramsSchema, parse(), registerSessionCategoryRoutes() (+7 more)

### Community 192 - "ScrollBoxWatch"
Cohesion: 0.11
Nodes (10): box(), DOWN_KEYS, ScrollBoxWatch, following(), message(), pressButton(), resizeMessage(), setHeight() (+2 more)

### Community 193 - ".request"
Cohesion: 0.17
Nodes (12): Additional, Error, .editor, Profile, .connectionName, .connectionTitle, ProfileForm, ProfileSettings (+4 more)

### Community 194 - "phone-login.ts"
Cohesion: 0.10
Nodes (18): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+10 more)

### Community 195 - "live-dictation-benchmark.ts"
Cohesion: 0.16
Nodes (15): Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions, pairBenchmarkNode() (+7 more)

### Community 196 - "parsers.ts"
Cohesion: 0.17
Nodes (20): counter(), counterDelta(), CpuCounters, cpuUtilization(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+12 more)

### Community 197 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 198 - "response-compression.test.ts"
Cohesion: 0.13
Nodes (19): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+11 more)

### Community 199 - "SessionKnowledgeStore"
Cohesion: 0.21
Nodes (4): bindingKey(), SessionKnowledgeStore, stateWithMetadata(), SessionKnowledgeBinding

### Community 200 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 201 - "ActivityRow.tsx"
Cohesion: 0.23
Nodes (17): ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+9 more)

### Community 202 - "TranscriptClipboard"
Cohesion: 0.10
Nodes (16): .messages, SessionValueActions, .body, Any, MainActor, Never, Session, Target (+8 more)

### Community 203 - "parakeet-transcription.ts"
Cohesion: 0.15
Nodes (14): batchText(), joinChunkTexts(), meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, ParakeetSpeechEngine, pcm16WavToFloat32(), splitForDecode(), STREAMING_TRANSCRIPTION_FACTOR (+6 more)

### Community 204 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (11): claude(), clearFixture(), copilot(), disk, drained, event(), fixtures, releases (+3 more)

### Community 205 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 206 - "ActivityRow.test.tsx"
Cohesion: 0.14
Nodes (12): ActivityRow, bashDetail(), output, raw, runningDetail(), text(), UserMessage, PauseFollowingContext (+4 more)

### Community 207 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 208 - "Error"
Cohesion: 0.11
Nodes (19): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+11 more)

### Community 209 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (10): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, Never, Task, Void (+2 more)

### Community 210 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 211 - "HostTelemetrySampler"
Cohesion: 0.18
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 212 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 213 - "Avatar.tsx"
Cohesion: 0.12
Nodes (15): MessageRole, Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+7 more)

### Community 214 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 215 - "live-dictation-session.test.ts"
Cohesion: 0.14
Nodes (11): LiveDecoder, LiveDictationUpdate, contextDecoder(), decoded(), DecoderCall, feeder(), Reply, scriptDecoder() (+3 more)

### Community 216 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 217 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 218 - "MermaidDiagram.tsx"
Cohesion: 0.18
Nodes (18): externalLinkProps(), MarkdownLink(), markdownLinks, newTab, claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+10 more)

### Community 219 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 220 - "PhoneSystemBrowser"
Cohesion: 0.20
Nodes (13): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, Unavailable (+5 more)

### Community 221 - "live-dictation.pw.ts"
Cohesion: 0.14
Nodes (13): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+5 more)

### Community 222 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 223 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 224 - "recovery-resend-durability.test.ts"
Cohesion: 0.13
Nodes (14): directories, disk, fixture(), gate(), gates, httpBoundary(), initialize(), PublicSessionValue (+6 more)

### Community 225 - "reader.ts"
Cohesion: 0.17
Nodes (14): detectWsl(), parseDataMount(), createLinuxHostTelemetryReader(), errorCode(), HostTelemetryProcFile, hostTelemetryProcFiles, HostTelemetryReaderOptions, HostTelemetryReading (+6 more)

### Community 226 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 227 - "LiveDictationClient"
Cohesion: 0.28
Nodes (5): cancelled(), errorMessage(), FALLBACK_CODES, LiveDictationClient, LiveDictationStartError

### Community 228 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 229 - "ComposerInput"
Cohesion: 0.16
Nodes (11): ComposerInput, DraftEditor, Bool, CGSize, Color, Int, ProposedViewSize, Range (+3 more)

### Community 230 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 231 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 232 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+8 more)

### Community 233 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 234 - "ActivityDetails.tsx"
Cohesion: 0.23
Nodes (15): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+7 more)

### Community 235 - "copyText"
Cohesion: 0.18
Nodes (14): CopyTextButton(), copy(), copyText(), copyWithSelection(), MermaidPanel(), copy(), naturalSize(), AttachmentChip() (+6 more)

### Community 236 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 237 - "LocalSpeechModel"
Cohesion: 0.14
Nodes (9): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+1 more)

### Community 238 - "AppDelegate"
Cohesion: 0.15
Nodes (5): AppDelegate, NSMenu, URL, NSApplication, NSApplicationDelegate

### Community 239 - "TranscriptSelection"
Cohesion: 0.21
Nodes (8): FocusState, Void, TranscriptResponder, TranscriptSelection, .acceptsFirstResponder, .live, NSMenuItemValidation, ScrollPosition

### Community 240 - "oracle-automatic-turns.pw.ts"
Cohesion: 0.19
Nodes (13): automaticTurns(), event(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+5 more)

### Community 241 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 242 - "connection-record.ts"
Cohesion: 0.20
Nodes (11): dropSchema, registerConnectionDropRoute(), apps, route(), CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause (+3 more)

### Community 243 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+3 more)

### Community 244 - "session-knowledge-store.test.ts"
Cohesion: 0.15
Nodes (8): pairingStateFor(), SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 245 - "OracleAction"
Cohesion: 0.19
Nodes (11): OracleAction, backend, confirm, edit, remove, Bool, OracleControls, .body (+3 more)

### Community 246 - ".contextMenu"
Cohesion: 0.20
Nodes (7): SessionValue, id, path, title, NSMenu, .session, NSMenuItem

### Community 247 - "launch-identity.test.ts"
Cohesion: 0.13
Nodes (10): awaitTermination(), LaunchCreations, apps, directories, directory(), runtime(), sdkOnlyCopilot(), services (+2 more)

### Community 248 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 249 - "plan-approval.ts"
Cohesion: 0.22
Nodes (8): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PlanApproval, PlanApprovalAction

### Community 250 - "registerSessionKnowledgeRoutes"
Cohesion: 0.27
Nodes (13): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+5 more)

### Community 251 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 252 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 253 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 254 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 255 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 256 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 257 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 258 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 259 - "HostMonitorView.test.tsx"
Cohesion: 0.24
Nodes (11): HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics, snapshot, Socket, bytes() (+3 more)

### Community 260 - ".webView"
Cohesion: 0.14
Nodes (13): Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy, WKNavigationResponse (+5 more)

### Community 261 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 263 - "RuntimeStatus.tsx"
Cohesion: 0.32
Nodes (8): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), glyphs, ModelFamilyIcon(), RuntimeModelName()

### Community 265 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 266 - "sampler.ts"
Cohesion: 0.18
Nodes (12): HostTelemetryReader, HOST_TELEMETRY_ACTIVE_INTERVAL_MS, HOST_TELEMETRY_IDLE_INTERVAL_MS, HOST_TELEMETRY_SAMPLE_TIMEOUT_MS, HostTelemetrySamplerOptions, HostTelemetrySamplerStatus, MetricAccumulator, MinuteAccumulator (+4 more)

### Community 267 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 268 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 269 - "session-scope.test.ts"
Cohesion: 0.19
Nodes (9): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionScopeAvailable, sessionScopeProbe(), adapter, cleanEnv (+1 more)

### Community 270 - "useOracleAttachments"
Cohesion: 0.31
Nodes (12): attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), hasBlockingAttachments(), oracleFileValidationError(), uploadedReferences(), useOracleAttachments(), drain() (+4 more)

### Community 271 - "SidebarRows"
Cohesion: 0.24
Nodes (10): .remaining, Group, .id, SidebarRows, Bool, Category, Int, Key (+2 more)

### Community 272 - "NSObject"
Cohesion: 0.24
Nodes (9): MacReplySpeaker, .body, Bool, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance (+1 more)

### Community 273 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 274 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 275 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 276 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 277 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 278 - "DeviceLoginVault"
Cohesion: 0.42
Nodes (5): DeviceLoginVault, Any, Bool, URL, UUID

### Community 279 - "TableGrid"
Cohesion: 0.36
Nodes (7): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid

### Community 280 - "Receiver"
Cohesion: 0.29
Nodes (6): Receiver, Bool, Int, NSEvent, Session, WorkspaceNumberKeys

### Community 282 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 284 - "PlanApprovalCard.tsx"
Cohesion: 0.27
Nodes (7): PLAN_FEEDBACK_LIMIT, hasReviewablePlanMarkdown(), parser, actionLabels, PlanApprovalCard(), PlanMarkdown, promptImageText()

### Community 285 - "OracleConversation"
Cohesion: 0.27
Nodes (5): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 286 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 287 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 288 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 289 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 290 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 291 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 293 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 294 - "ChatStatusline"
Cohesion: 0.25
Nodes (7): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled

### Community 295 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 296 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 297 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 298 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 299 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 300 - "session-category-store.ts"
Cohesion: 0.39
Nodes (8): Fields, isRecord(), parseState(), validName(), isCollapsedCategoryShows(), isSessionCategoryId(), isSessionCategoryKey(), sessionCategoryNameKey()

### Community 301 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 302 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 303 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 304 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 305 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 306 - "recovery-context.ts"
Cohesion: 0.39
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 307 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 308 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 310 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 311 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 314 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 315 - "NSView"
Cohesion: 0.33
Nodes (3): NSPoint, NSPoint, NSView

### Community 316 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 320 - "worker-handler.ts"
Cohesion: 0.47
Nodes (4): render, scope, handleRenderRequest(), RenderRequest

### Community 321 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 322 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 323 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 324 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 326 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2489 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2484 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4421 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **40 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Desk` connect `Desk` to `V2Accent`, `Workspace`, `String`, `.request`, `KnowledgeBrowser`, `Palette`, `SessionAction`, `Focus`, `WebWorkspace`, `Computer`, `SidebarRows`, `AppDelegate`, `BrowserLogin`, `LoginIssue`, `Receiver`, `PanelLayout`, `ProfileSession`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `Workspace` connect `Workspace` to `String`, `KnowledgeBrowser`, `PhonePairing`, `Foundation`, `Computer`, `Hub`, `Sendable`, `VoiceDraft`, `Message`, `HubSchedule`, `OracleAction`, `OracleConversation`, `Binding`, `TunnelGrant`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `AgentService` connect `AgentService` to `recovery-resend-durability.test.ts`, `SessionDetail`, `ClaudeAgentService`, `claude-agent-service.ts`, `agent-service.test.ts`, `agent-service.ts`, `hub-routes.ts`, `launch-identity.test.ts`, `plan-approval.ts`, `.takeInTranscript`, `session-directory.ts`, `UserInputReplyInput`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `selectPanelTab()`) actually correct?**
  _`AppWorkspace()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2489 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.018929765886287624 - nodes in this community are weakly interconnected._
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
