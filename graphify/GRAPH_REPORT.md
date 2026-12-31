# Agentic Remote - Graphify code map

Snapshot: `5fe03061fc4dea0859eb6147095a66e14fd57934873cdc8fdc5357bce61fea88`

Source checkout: `602bbd46db1b8ee6802a4a33c70023360dc88c10`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1088 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1088 files · ~1,925,420 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16744 nodes · 49229 edges · 375 communities (320 shown, 37 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3760 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Workspace
- AppWorkspace
- String
- View
- AgentService
- PhoneModel
- PhonePairing
- api.ts
- SessionStore
- ReadingDocument
- agent-service.ts
- AgenticKit
- Hub
- App.tsx
- transcription-models.ts
- SessionNavigation.tsx
- terminal-session.ts
- react
- HubSchedule
- app.ts
- SessionDetail
- Data
- transcription-service.ts
- ManagedSession
- OrganizationDrag
- SessionService
- oracle-voice-child.ts
- computer-manager.ts
- ChatMessage
- VoiceClientControl
- controls.tsx
- HubEvent
- push-notification-service.ts
- hub-routes.ts
- host-telemetry.ts
- AdminComputer
- manager-structured-memory.ts
- RemoteNodeClient
- client.ts
- parakeet-worker.ts
- oracle-voice-routes.ts
- dictation-routes.test.ts
- session-store-providers.test.ts
- workspace-fixtures.ts
- oracle-voice.ts
- claude-agent-service.ts
- PhoneUITests
- active-sessions.ts
- ManagerStore
- pwa.ts
- shared/settings-profile.ts
- OracleVoiceCoordinator
- ManagerAssistant.tsx
- sampler.ts
- setupWorkspaceFixture
- ManagerMessage
- Palette
- agentic-remote-promotion-monitor
- manager-tools.ts
- appChecks
- oracle-voice-soak.ts
- Composer.tsx
- Composer
- OracleDreamer.tsx
- TmuxTerminalSessionController
- agent-service.test.ts
- dreamer-store.ts
- manager-agent.ts
- send-matrix.integration.test.ts
- tmux-test-helpers.ts
- ManagerAgent
- live-dictation-session.ts
- fake-voice.ts
- session-category-routes.test.ts
- workspace-browser.ts
- oracle-voice-security.test.ts
- Desk
- dictation.ts
- CopilotClientLike
- manager-structured-memory-validation.ts
- ui-locks.pw.ts
- oracle-voice-integration.test.ts
- transcription-engine-config.ts
- Attachment
- oracle-task-store.ts
- KnowledgeBrowser
- live-dictation-benchmark.ts
- agentic-remote
- tmux-socket-routing.test.ts
- live-dictation-client.ts
- ConnectedSweep
- background-task-adapter.ts
- .sendInternal
- parakeet-child.ts
- speech-model-downloads.ts
- oracle-voice-benchmark.ts
- V2Accent
- oracle-voice-worker.ts
- use-live-dictation.ts
- cli-canary.ts
- PanelLayout
- contracts.ts
- FakeVoiceEngine
- VoiceDraft
- ReadingScope
- TerminalSessionController
- live-dictation-host.test.ts
- DreamerService
- SchedulerStore
- src/settings-profile.ts
- BrowserLogin
- schedules.ts
- agentic-remote-gate
- normalizeKnowledgeRelativePath
- DialogFrame.tsx
- ManagedAccess
- MainWindow
- launch-identity.test.ts
- manager-context.ts
- FakeSessionService
- session-prefetch.ts
- ASRAsset
- server/skill-settings.ts
- ScheduleRun
- WebWorkspace
- PromptCards.tsx
- mermaid-viewer.pw.ts
- VoicePlayback
- dependencies
- dreamer-service.ts
- SchedulerDispatcher
- shell.ts
- LocalDocumentRenderer
- .inspect
- KnowledgeStore
- schedule-recurrence.ts
- dictation/capture.ts
- voice-recorder.ts
- LocalDocumentRenderer
- devDependencies
- schedule-proposals.ts
- session-resource-clear.test.ts
- LoginIssue
- agentic-remote-promotion-setup
- oracle-voice-config.ts
- DreamerProgress
- response-compression.test.ts
- terminal-session.test.ts
- manager-proactive-coordinator.ts
- ScheduleForm.tsx
- DeviceSpeech
- dreamer-planner.ts
- manager-proactive-inbox.ts
- BackgroundTasksDialog.tsx
- ReaderWindow
- session-launcher.ts
- HubError
- ComposerEditor
- oracle-voice-segments.ts
- SessionOrderStore
- LocalDocumentPanel
- Input
- node:fs/promises
- ScheduleWorktreeService
- activity-runs.ts
- TranscriptTextView
- scheduler.test.ts
- capture-workspace.ts
- session-patch-browser.ts
- session-knowledge-store.ts
- kept-audio.ts
- use-markdown-document.ts
- ASRDecoder
- bottom-notices.pw.ts
- session-reply-durability.test.ts
- ASRInventory
- AppDelegate
- TabSpeech
- KnowledgeRootEditor
- TranscriptText
- ManagerAttachment
- knowledge-tree.ts
- OracleConversation
- compilerOptions
- full-gate.test.ts
- session-categories.ts
- Graphite
- vite.config.ts
- transcription-model-routes.test.ts
- ProfileError
- WindowProbe
- phone-login.ts
- SessionCategoryStore
- NotificationStore
- oracle-voice-tickets.ts
- ASRSpeech
- KnowledgeBrowserTree
- ReadingFiles
- SessionKnowledgeStore
- user-input-form.ts
- renderer.ts
- Error
- compilerOptions
- ActivityRow.tsx
- markdown-navigation.ts
- ReaderWorkspace
- DocumentPane
- TranscriptClipboard
- sign-in-expired.pw.ts
- compilerOptions
- .toolHost
- ManagerProactiveInbox
- session-category-routes.ts
- OnlineRecognizer
- use-oracle-settings.ts
- MessageTime.tsx
- ScrollBoxWatch
- .contextMenu
- PhoneSystemBrowser
- live-dictation.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- session-knowledge-store.test.ts
- session-prefetch.test.ts
- pipeline.test.tsx
- KnowledgeTreeMove
- scripts
- dreamer-schedule.ts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- ActivityDetails.tsx
- Avatar.tsx
- copyText
- BoundedQueue
- LocalSpeechModel
- session-reorder.pw.ts
- background-task-tracker.ts
- alerts.test.ts
- session-knowledge-routes.ts
- registerSessionKnowledgeRoutes
- plan-approval.ts
- pipeline.ts
- ProfileSettings
- TranscriptSelection
- agent-service-event-projection.test.ts
- closed-session-sweeper.ts
- LastOpenedSessionStore
- session-resource-routes.test.ts
- closed-sessions.ts
- ASRSession
- NSObject
- protected_fixture.py
- fake-vad.ts
- package.json
- session-categories.pw.ts
- background-task-stop.test.ts
- loadPhoneLoginIssuer
- theme-contrast.test.ts
- MermaidDiagram.tsx
- KnowledgeContext
- EnvironmentValues
- Handler
- session-scope.test.ts
- manager-automatic.ts
- HubSafari
- document-render.pw.ts
- .oxlintrc.json
- connection-record.ts
- .observe
- manager-proactive-inbox.test.ts
- session-clear-transcript.test.ts
- Pcm16Resampler
- useOracleAttachments
- FixtureAudio
- PhoneHandler
- file-upload-routes.ts
- phone-login.test.ts
- terminal-approval-events.ts
- html-preview.ts
- use-markdown-document.test.tsx
- DeviceLoginVault
- .forkGuide
- .fetch
- command-catalog-cache.test.ts
- isRecord
- ScheduleNotificationService
- recovery-context.ts
- SessionAdmissions
- ActivityRow.test.tsx
- sent-message.ts
- KnowledgeCatalogKey
- composer_extras_fixture.py
- connected_fixture.py
- dataset
- generate-pwa-icons.ts
- push-routes.ts
- .run
- fixture.py
- Browser
- dreamer-routes.ts
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- build-ui-tokens.ts
- release-publication.test.ts
- schedule-notifications.integration.test.ts
- session-list-announcements.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- manager-tools.test.ts
- session-order-routes.test.ts
- hub_admin_fixture.py
- Reading
- SessionCategoryLifecycle
- asr-bundle.sh
- Preview
- .step
- Phase
- BackgroundTaskProjector
- promotion-setup.test.ts
- session-category-store.test.ts
- FakeRecorder
- document-bundle.sh
- EventAccess
- Page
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
1. `AppWorkspace()` - 511 edges
2. `Workspace` - 428 edges
3. `AgentService` - 388 edges
4. `SessionDetail` - 366 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 205 edges
7. `buildApp()` - 183 edges
8. `Hub` - 172 edges
9. `Desk` - 154 edges
10. `ClaudeAgentService` - 145 edges

## Surprising Connections (you probably didn't know these)
- `make()` --indirect_call--> `reader()`  [INFERRED]
  server/host-telemetry/transport.test.ts → shared/transcript-window.test.ts
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `AcceptedSdkReply` --references--> `SessionDetail`  [EXTRACTED]
  server/agent-service.ts → shared/contracts.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (375 total, 37 thin omitted)

### Community 0 - "Workspace"
Cohesion: 0.02
Nodes (188): Target, .canAdminister, EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle (+180 more)

### Community 1 - "AppWorkspace"
Cohesion: 0.02
Nodes (288): terminalSendOptions(), newSessionCategoryId(), sessionCategoryName(), sessionCategoryOf(), sessionFileValidationError(), deleteSession(), getTranscriptionOwner(), readKnowledgeFile() (+280 more)

### Community 2 - "String"
Cohesion: 0.02
Nodes (215): OracleFile, ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, SentCursor (+207 more)

### Community 3 - "View"
Cohesion: 0.01
Nodes (218): Binding, dismiss, Decision, cancel, choices, feedback, form, freeform (+210 more)

### Community 4 - "AgentService"
Cohesion: 0.03
Nodes (26): agentMode(), AgentService, DeliveryBoundary, isRuntimeReasoningEffort(), isTerminalNotReadyRefusal(), isUncertainDelivery(), lifecycleRefusal(), numberValue() (+18 more)

### Community 5 - "PhoneModel"
Cohesion: 0.02
Nodes (169): Bool, URLRequest, TunnelGrant, .debugDescription, .description, .expired, .saved, LoginVault (+161 more)

### Community 6 - "PhonePairing"
Cohesion: 0.01
Nodes (203): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, ActivityDisclosure, Conversation, .body (+195 more)

### Community 7 - "api.ts"
Cohesion: 0.02
Nodes (207): ManagedSessionMcpServersSnapshot, ManagedSessionSkillsSnapshot, SessionMcpServerSummary, SessionOpen, SessionSkillSummary, SessionCategoryChange, SettingsChange, SettingsProfileKey (+199 more)

### Community 8 - "SessionStore"
Cohesion: 0.02
Nodes (117): complete(), event(), sessionWithLog(), start(), fixture(), restart(), fixture(), connect() (+109 more)

### Community 9 - "ReadingDocument"
Cohesion: 0.02
Nodes (155): KnowledgeRoot, LocalDocument, html, mermaid, AttributedString, Self, Block, Kind (+147 more)

### Community 10 - "agent-service.ts"
Cohesion: 0.02
Nodes (160): AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind() (+152 more)

### Community 11 - "AgenticKit"
Cohesion: 0.02
Nodes (82): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, KnowledgePosition, LocalSpeechReply (+74 more)

### Community 12 - "Hub"
Cohesion: 0.02
Nodes (125): Key, SpeechModelPin, opened, Computers, Connection, direct, signed, Envelope (+117 more)

### Community 13 - "App.tsx"
Cohesion: 0.02
Nodes (159): eventReconnectDelay(), isManagerEvent(), turnEnded(), AddressOrigin, IDENTITY_HOSTS, linkedFrom(), openName(), readAddressOrigin() (+151 more)

### Community 14 - "transcription-models.ts"
Cohesion: 0.03
Nodes (119): ORACLE_VOICE_RECOGNIZER_FILES, ParakeetWorkerState, RECOGNIZER_FILES, SPEECH_MODEL_ASSETS, PinnedAsset, clipped(), CUSTOM_BUILD, directoryBytes() (+111 more)

### Community 15 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (130): CategoryState, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), BackgroundTaskSnapshot, SessionProvenance, CollapsedCategoryShows, DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategory (+122 more)

### Community 16 - "terminal-session.ts"
Cohesion: 0.03
Nodes (152): activeBottomFrame(), afterExit(), ansiSequence, boxedComposerFrame(), captureBeforeDeadline(), captureTerminal(), cleanDialogLine(), clearAutomaticStartupPrompts() (+144 more)

### Community 17 - "react"
Cohesion: 0.03
Nodes (95): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+87 more)

### Community 18 - "HubSchedule"
Cohesion: 0.03
Nodes (94): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+86 more)

### Community 19 - "app.ts"
Cohesion: 0.02
Nodes (87): RFC-9110, BrowserTestSessionService, root, serve(), work, runtime(), buildApp(), BuildAppOptions (+79 more)

### Community 20 - "SessionDetail"
Cohesion: 0.04
Nodes (17): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+9 more)

### Community 21 - "Data"
Cohesion: 0.02
Nodes (87): DevTunnel, .browserOnly, .tunnel, PhoneAuthorization, Date, UInt16, TunnelProvider, entra (+79 more)

### Community 22 - "transcription-service.ts"
Cohesion: 0.03
Nodes (89): initializeAudioOwners(), LegacyAudioOwners, collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf() (+81 more)

### Community 23 - "ManagedSession"
Cohesion: 0.05
Nodes (29): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource, registerHubRoutes() (+21 more)

### Community 24 - "OrganizationDrag"
Cohesion: 0.04
Nodes (85): Placement, SessionForkRow, .id, .indent, .relationship, Bool, Int, Key (+77 more)

### Community 25 - "SessionService"
Cohesion: 0.03
Nodes (12): updateComputerForLaunchIdentity(), registerNodeRoutes(), owns(), ProviderSessionService, closable(), provider(), dispatchConfirmedQueuedPromptOnOwner(), SessionService (+4 more)

### Community 26 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (59): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+51 more)

### Community 27 - "computer-manager.ts"
Cohesion: 0.04
Nodes (69): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, ClaudeAgentServiceEvents, RemoteSessionListing (+61 more)

### Community 28 - "ChatMessage"
Cohesion: 0.04
Nodes (62): TranscriptBuilder, BackgroundAgentSeed, nextVoiceControl(), Client, apps, directories, FakeManager, fixture() (+54 more)

### Community 29 - "VoiceClientControl"
Cohesion: 0.03
Nodes (34): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl, harness() (+26 more)

### Community 30 - "controls.tsx"
Cohesion: 0.04
Nodes (88): PushPolicy, compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, NotificationScope, appOnlyNames, isModelSwitchCommand() (+80 more)

### Community 31 - "HubEvent"
Cohesion: 0.04
Nodes (70): ComputerManagerEvents, center(), directories, directory(), hub(), now, runtimes, trusted (+62 more)

### Community 32 - "push-notification-service.ts"
Cohesion: 0.05
Nodes (50): RFC-8030, start(), asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant() (+42 more)

### Community 33 - "hub-routes.ts"
Cohesion: 0.03
Nodes (93): ClientPresence, PRESENCE_TTL_MS, addComputerSchema, cancelSessionSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema (+85 more)

### Community 34 - "host-telemetry.ts"
Cohesion: 0.04
Nodes (77): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+69 more)

### Community 35 - "AdminComputer"
Cohesion: 0.04
Nodes (68): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+60 more)

### Community 36 - "manager-structured-memory.ts"
Cohesion: 0.05
Nodes (60): benchmarkState(), now(), openFixture(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext() (+52 more)

### Community 37 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (25): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, headerSafe() (+17 more)

### Community 38 - "client.ts"
Cohesion: 0.05
Nodes (35): VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord() (+27 more)

### Community 39 - "parakeet-worker.ts"
Cohesion: 0.04
Nodes (36): ENVIRONMENT, InstantChild, ParakeetChildOptions, abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS (+28 more)

### Community 40 - "oracle-voice-routes.ts"
Cohesion: 0.05
Nodes (57): sendNodeVoiceOutput(), limits(), outputBytes(), playbackSequence(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay() (+49 more)

### Community 41 - "dictation-routes.test.ts"
Cohesion: 0.03
Nodes (43): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+35 more)

### Community 42 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (51): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), QueuedDelivery (+43 more)

### Community 43 - "workspace-fixtures.ts"
Cohesion: 0.03
Nodes (62): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+54 more)

### Community 44 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (57): apps, directories, config, VoiceBackendDisconnectCause, VoiceBackendOutput, VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase (+49 more)

### Community 45 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (62): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeInput, PendingClaudePermission (+54 more)

### Community 46 - "PhoneUITests"
Cohesion: 0.05
Nodes (18): PhoneUITests, ProfileFixture, .snapshot, State, Bool, CGFloat, XCUIApplication, CompositionTests (+10 more)

### Community 47 - "active-sessions.ts"
Cohesion: 0.05
Nodes (64): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+56 more)

### Community 48 - "ManagerStore"
Cohesion: 0.05
Nodes (32): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+24 more)

### Community 49 - "pwa.ts"
Cohesion: 0.06
Nodes (75): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+67 more)

### Community 50 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (58): WorkspaceFixtureState, profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+50 more)

### Community 51 - "OracleVoiceCoordinator"
Cohesion: 0.06
Nodes (22): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+14 more)

### Community 52 - "ManagerAssistant.tsx"
Cohesion: 0.04
Nodes (67): cancelManager(), editQueuedManagerMessage(), removeQueuedManagerMessage(), resetManager(), resolveManagerConfirmation(), retryManagerMessage(), sendManagerMessage(), ORACLE (+59 more)

### Community 53 - "sampler.ts"
Cohesion: 0.05
Nodes (54): hubOptions(), prefixes, session, trusted, untrusted, counter(), counterDelta(), CpuCounters (+46 more)

### Community 54 - "setupWorkspaceFixture"
Cohesion: 0.04
Nodes (48): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+40 more)

### Community 55 - "ManagerMessage"
Cohesion: 0.04
Nodes (30): FakeManager, FakeVoiceState, DreamerMemoryMetadataRecord, apps, directories, DreamerServiceOptions, directories, enabledSettings() (+22 more)

### Community 56 - "Palette"
Cohesion: 0.03
Nodes (72): Content, View, CategoryMenu, .body, .categories, .p, .space, Bool (+64 more)

### Community 57 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 58 - "manager-tools.ts"
Cohesion: 0.05
Nodes (43): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+35 more)

### Community 59 - "appChecks"
Cohesion: 0.07
Nodes (49): .loginWarning, Result, .loginWarning, appChecks(), attempt(), Bench, concurrencyChecks(), directChecks() (+41 more)

### Community 60 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (35): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+27 more)

### Community 61 - "Composer.tsx"
Cohesion: 0.05
Nodes (47): families, modelFamily, shortModelName(), repositoryModels, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason() (+39 more)

### Community 62 - "Composer"
Cohesion: 0.04
Nodes (63): AdminResourceOwner, AdminResources, Target, AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Composer (+55 more)

### Community 63 - "OracleDreamer.tsx"
Cohesion: 0.05
Nodes (60): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), hubSnapshotRequest(), probeHubConnection(), reconcileUnseenPairingReply(), unanswered(), causeFromError(), causeFromGatewayStatus() (+52 more)

### Community 64 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (31): fixture(), awaitingRelaunch(), copilotCommand(), endProbeSession(), inactivePermission(), loadTmuxBuffer(), matchesCompletedTerminalPlan(), matchesTerminalOwner() (+23 more)

### Community 65 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (39): holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), terminalFormSteps() (+31 more)

### Community 66 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (40): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+32 more)

### Community 67 - "manager-agent.ts"
Cohesion: 0.04
Nodes (44): automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession (+36 more)

### Community 68 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (62): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes, foregroundLifecycleTypes (+54 more)

### Community 69 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (64): startAgentAfterClear(), exec, formFixture(), horizontalFormFixture(), textFieldFormFixture(), directories, exec, Screens (+56 more)

### Community 70 - "ManagerAgent"
Cohesion: 0.08
Nodes (13): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), capturePrompt(), start() (+5 more)

### Community 71 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (27): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+19 more)

### Community 72 - "fake-voice.ts"
Cohesion: 0.05
Nodes (19): ActiveBackendSession, beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance (+11 more)

### Community 73 - "session-category-routes.test.ts"
Cohesion: 0.04
Nodes (38): ServerRole, conversation, directories, hub, transcription, connections, fixture(), managers (+30 more)

### Community 74 - "workspace-browser.ts"
Cohesion: 0.06
Nodes (54): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+46 more)

### Community 75 - "oracle-voice-security.test.ts"
Cohesion: 0.04
Nodes (37): OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults, FakeBackend (+29 more)

### Community 76 - "Desk"
Cohesion: 0.06
Nodes (42): .body, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown, .oracleShown (+34 more)

### Community 77 - "dictation.ts"
Cohesion: 0.07
Nodes (32): DictationRelay, sendableCloseCode(), ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage() (+24 more)

### Community 78 - "CopilotClientLike"
Cohesion: 0.05
Nodes (39): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+31 more)

### Community 79 - "manager-structured-memory-validation.ts"
Cohesion: 0.05
Nodes (62): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+54 more)

### Community 80 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (41): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+33 more)

### Community 81 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (33): apps, availableBackend(), BrowserCapture, BrowserCaptureOptions, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+25 more)

### Community 82 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (57): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+49 more)

### Community 83 - "Attachment"
Cohesion: 0.07
Nodes (43): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+35 more)

### Community 84 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (43): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+35 more)

### Community 85 - "KnowledgeBrowser"
Cohesion: 0.08
Nodes (34): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+26 more)

### Community 86 - "live-dictation-benchmark.ts"
Cohesion: 0.05
Nodes (41): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+33 more)

### Community 87 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 88 - "tmux-socket-routing.test.ts"
Cohesion: 0.06
Nodes (46): listSocketPanePids(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoot, Fixture, sandboxMenu (+38 more)

### Community 89 - "live-dictation-client.ts"
Cohesion: 0.06
Nodes (23): Inbox, rawText(), TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationCapabilities, DictationServerMessage, PcmCapture (+15 more)

### Community 90 - "ConnectedSweep"
Cohesion: 0.13
Nodes (23): .held, ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel (+15 more)

### Community 91 - "background-task-adapter.ts"
Cohesion: 0.10
Nodes (58): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+50 more)

### Community 92 - ".sendInternal"
Cohesion: 0.07
Nodes (48): terminalComposerUnreadable(), composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued() (+40 more)

### Community 93 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (39): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+31 more)

### Community 94 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 95 - "oracle-voice-benchmark.ts"
Cohesion: 0.07
Nodes (43): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond() (+35 more)

### Community 96 - "V2Accent"
Cohesion: 0.05
Nodes (43): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+35 more)

### Community 97 - "oracle-voice-worker.ts"
Cohesion: 0.09
Nodes (23): benchmarkGroup(), capabilityFromConfig(), ChildVoiceEngine, defaultDependencies(), errorMessage(), exactKeys(), isCancelledEvent(), isEnabledConfig() (+15 more)

### Community 98 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (30): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+22 more)

### Community 99 - "cli-canary.ts"
Cohesion: 0.07
Nodes (32): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+24 more)

### Community 100 - "PanelLayout"
Cohesion: 0.06
Nodes (34): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+26 more)

### Community 101 - "contracts.ts"
Cohesion: 0.05
Nodes (44): TerminalPermissionReplyState, PendingClaudeElicitation, Seen, PersistedCursor, NotificationCursor, Row, SdkRestartRecovery, FinishedSession (+36 more)

### Community 102 - "FakeVoiceEngine"
Cohesion: 0.06
Nodes (19): FakeVoiceEngine, FakeVoiceEngineCall, identityKey(), isCancelled(), sameGeneration(), VoiceSttEngine, VoiceTtsEngine, VoiceUtteranceAudioFrame (+11 more)

### Community 103 - "VoiceDraft"
Cohesion: 0.10
Nodes (31): AnyObject, LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+23 more)

### Community 104 - "ReadingScope"
Cohesion: 0.11
Nodes (24): absoluteFolder(), CatalogSelection, KnowledgeChoice, folder, saved, unlink, knowledgePath(), KnowledgeRoot (+16 more)

### Community 105 - "TerminalSessionController"
Cohesion: 0.04
Nodes (18): removeCopilotSessionFiles(), fixtures, recoverAndSeed(), releases, sdkRecoveryService(), bootLegacy(), directories, execute (+10 more)

### Community 106 - "live-dictation-host.test.ts"
Cohesion: 0.07
Nodes (20): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngine (+12 more)

### Community 107 - "DreamerService"
Cohesion: 0.13
Nodes (9): DreamerMemoryMetadata, projectDreamerMemory(), digest(), DreamerService, DreamerUnavailableError, uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+1 more)

### Community 108 - "SchedulerStore"
Cohesion: 0.12
Nodes (6): failure(), occurrenceKey(), SchedulerStore, ScheduleProposal, Schedule, ScheduleRunStatus

### Community 109 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (24): NewSessionRuntime, sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom() (+16 more)

### Community 110 - "BrowserLogin"
Cohesion: 0.08
Nodes (30): LoginBrowserPicker, Void, AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error (+22 more)

### Community 111 - "schedules.ts"
Cohesion: 0.07
Nodes (39): deferUnboundWorktree(), encodeState(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), snapshotDigest() (+31 more)

### Community 112 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 113 - "normalizeKnowledgeRelativePath"
Cohesion: 0.08
Nodes (38): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+30 more)

### Community 114 - "DialogFrame.tsx"
Cohesion: 0.07
Nodes (34): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+26 more)

### Community 115 - "ManagedAccess"
Cohesion: 0.11
Nodes (24): Grant, .renewal, ManagedAccess, .authorization, .awaitingEventRenewal, .renewal, ManagedAuthorization, Refused (+16 more)

### Community 116 - "MainWindow"
Cohesion: 0.05
Nodes (44): Focus, oracle, search, session, side, transcript, OracleNavIcon, .body (+36 more)

### Community 117 - "launch-identity.test.ts"
Cohesion: 0.06
Nodes (34): ClaudeSdk, deferred(), disk, fixtures, holdClaimWrite(), releases, awaitTermination(), LaunchCreations (+26 more)

### Community 118 - "manager-context.ts"
Cohesion: 0.10
Nodes (33): DreamerProgressEntry, DreamerProgressView, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock() (+25 more)

### Community 120 - "session-prefetch.ts"
Cohesion: 0.08
Nodes (33): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE (+25 more)

### Community 121 - "ASRAsset"
Cohesion: 0.10
Nodes (25): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+17 more)

### Community 122 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (27): instrument(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token, readBounded() (+19 more)

### Community 123 - "ScheduleRun"
Cohesion: 0.12
Nodes (23): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, directories, dispatchers (+15 more)

### Community 124 - "WebWorkspace"
Cohesion: 0.08
Nodes (28): HubWebView, .body, HTTPURLResponse, Destination, allow, confirm, deny, Bool (+20 more)

### Community 125 - "PromptCards.tsx"
Cohesion: 0.08
Nodes (33): PLAN_FEEDBACK_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, UserInputField, hasReviewablePlanMarkdown(), parser, externalLinkProps(), MarkdownLink(), markdownLinks (+25 more)

### Community 126 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 127 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 128 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 129 - "dreamer-service.ts"
Cohesion: 0.08
Nodes (35): DREAMER_MAX_ITEMS, DreamerPlanDraft, DreamerPlannerInput, DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply (+27 more)

### Community 130 - "SchedulerDispatcher"
Cohesion: 0.18
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 131 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 132 - "LocalDocumentRenderer"
Cohesion: 0.07
Nodes (30): Bool, LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error (+22 more)

### Community 133 - ".inspect"
Cohesion: 0.12
Nodes (8): foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), statusFromEvents(), backgroundTasksFromEvents(), TerminalPlanDelivery, TerminalPlanObservation

### Community 134 - "KnowledgeStore"
Cohesion: 0.11
Nodes (14): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore, PairingRetirement (+6 more)

### Community 135 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 136 - "dictation/capture.ts"
Cohesion: 0.07
Nodes (21): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+13 more)

### Community 137 - "voice-recorder.ts"
Cohesion: 0.10
Nodes (24): KeptAudio, UNSAVED, keepAwake(), letGo(), locks, request(), returned(), useKeepAwake() (+16 more)

### Community 138 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (28): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Error, MainActor (+20 more)

### Community 139 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 140 - "schedule-proposals.ts"
Cohesion: 0.09
Nodes (31): proposalInput, action, create, existing, metadata, ScheduleProposalInput, scheduleProposalInputSchema, ScheduleProposalsChanged (+23 more)

### Community 141 - "session-resource-clear.test.ts"
Cohesion: 0.08
Nodes (34): apps, directories, directory(), obstructUploads(), pairedFixture(), providerFixture(), providers, seed() (+26 more)

### Community 142 - "LoginIssue"
Cohesion: 0.07
Nodes (32): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Task (+24 more)

### Community 143 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 144 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (27): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+19 more)

### Community 145 - "DreamerProgress"
Cohesion: 0.10
Nodes (11): DreamerProgress, DreamerProgressSource, keyOf(), notOlder(), progressExcerpt(), Detail, FakeSource, setup() (+3 more)

### Community 146 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 147 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (30): parseTerminalUpdateNotice(), RelaunchRuntime, terminalChecklistState(), terminalFormCommitKeys(), bracketedTabPane, deliveryFixture(), desktopInstallPane, directories (+22 more)

### Community 148 - "manager-proactive-coordinator.ts"
Cohesion: 0.13
Nodes (10): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, SessionLifecycle, directories (+2 more)

### Community 149 - "ScheduleForm.tsx"
Cohesion: 0.13
Nodes (26): scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), FolderPicker(), browse(), editableSchedule(), recurrenceSummary(), runDuration() (+18 more)

### Community 150 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 151 - "dreamer-planner.ts"
Cohesion: 0.11
Nodes (32): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+24 more)

### Community 152 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 153 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 154 - "ReaderWindow"
Cohesion: 0.11
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 155 - "session-launcher.ts"
Cohesion: 0.09
Nodes (16): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLauncherOptions (+8 more)

### Community 156 - "HubError"
Cohesion: 0.06
Nodes (33): HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable, invalidAttachment (+25 more)

### Community 157 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 158 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 159 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 160 - "LocalDocumentPanel"
Cohesion: 0.11
Nodes (22): EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label, .p, .showingSource (+14 more)

### Community 161 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 162 - "node:fs/promises"
Cohesion: 0.07
Nodes (16): directories, actions, clippedPane(), closedPane, commitKeys, committed, openPane(), Phase (+8 more)

### Community 163 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 164 - "activity-runs.ts"
Cohesion: 0.12
Nodes (25): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode, activitySummaryLabel(), Category (+17 more)

### Community 165 - "TranscriptTextView"
Cohesion: 0.16
Nodes (12): Bool, Int, NSEvent, NSPoint, NSRange, NSScrollView, URL, TranscriptTextView (+4 more)

### Community 166 - "scheduler.test.ts"
Cohesion: 0.11
Nodes (16): NoopScheduleLauncher, ScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput() (+8 more)

### Community 167 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 168 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (27): advance(), Connection, connections, content(), FrameMeasurement, lastHeading(), message(), open() (+19 more)

### Community 169 - "session-knowledge-store.ts"
Cohesion: 0.08
Nodes (26): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+18 more)

### Community 170 - "kept-audio.ts"
Cohesion: 0.19
Nodes (23): DICTATION_LIMITS, keepingAudio(), changed(), database(), discardRecording(), discardRecordings(), finishRecording(), keepAudio() (+15 more)

### Community 171 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 172 - "ASRDecoder"
Cohesion: 0.13
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 173 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 174 - "session-reply-durability.test.ts"
Cohesion: 0.11
Nodes (21): AdmittedSend, answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), clearedAnswerFixture() (+13 more)

### Community 175 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 176 - "AppDelegate"
Cohesion: 0.10
Nodes (11): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, AppDelegate, NSMenu (+3 more)

### Community 177 - "TabSpeech"
Cohesion: 0.09
Nodes (10): SampleSpeech, Float, Locale, MainActor, .report, Bool, Locale, MainActor (+2 more)

### Community 178 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (24): Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor, .browser (+16 more)

### Community 179 - "TranscriptText"
Cohesion: 0.13
Nodes (21): Metrics, AttributedString, Bool, CGFloat, CGRect, CGSize, Color, Int (+13 more)

### Community 180 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 181 - "knowledge-tree.ts"
Cohesion: 0.13
Nodes (23): WorkspaceEntry, cancelKnowledgeRestore(), collapseKnowledgeTree(), knowledgeTreeKeyDown(), loadKnowledgeChain(), moveKnowledgeFolder(), openKnowledgeFolder(), refreshKnowledgeFolder() (+15 more)

### Community 182 - "OracleConversation"
Cohesion: 0.11
Nodes (16): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, DictationBar, .apple, MacReplySpeaker (+8 more)

### Community 183 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 184 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 185 - "session-categories.ts"
Cohesion: 0.18
Nodes (21): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+13 more)

### Community 186 - "Graphite"
Cohesion: 0.09
Nodes (23): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+15 more)

### Community 187 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 188 - "transcription-model-routes.test.ts"
Cohesion: 0.12
Nodes (15): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), parakeetComputer() (+7 more)

### Community 189 - "ProfileError"
Cohesion: 0.09
Nodes (23): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+15 more)

### Community 190 - "WindowProbe"
Cohesion: 0.13
Nodes (13): Anchor, NSPoint, WindowProbe, Receiver, Bool, Int, NSEvent, NSPoint (+5 more)

### Community 191 - "phone-login.ts"
Cohesion: 0.10
Nodes (18): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+10 more)

### Community 192 - "SessionCategoryStore"
Cohesion: 0.25
Nodes (6): categories(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 193 - "NotificationStore"
Cohesion: 0.17
Nodes (5): emptyState(), matchesNotification(), NotificationStore, setup(), NotificationFilter

### Community 194 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 195 - "ASRSpeech"
Cohesion: 0.14
Nodes (12): selectedSpeechSource(), ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale (+4 more)

### Community 196 - "KnowledgeBrowserTree"
Cohesion: 0.15
Nodes (14): KnowledgeTreeRow, .id, Int, KnowledgeBrowserTree, .body, .current, .p, Bool (+6 more)

### Community 197 - "ReadingFiles"
Cohesion: 0.16
Nodes (14): ReadingFiles, .body, .canEdit, .current, .linked, .online, .p, .path (+6 more)

### Community 198 - "SessionKnowledgeStore"
Cohesion: 0.23
Nodes (3): bindingKey(), SessionKnowledgeStore, SessionKnowledgeBinding

### Community 199 - "user-input-form.ts"
Cohesion: 0.20
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 200 - "renderer.ts"
Cohesion: 0.14
Nodes (11): render, scope, DocumentRenderEvent, createWorkerRenderer(), defaultDocumentRenderer(), RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 201 - "Error"
Cohesion: 0.11
Nodes (19): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+11 more)

### Community 202 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 203 - "ActivityRow.tsx"
Cohesion: 0.24
Nodes (15): ActivityStatus, ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+7 more)

### Community 204 - "markdown-navigation.ts"
Cohesion: 0.18
Nodes (19): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+11 more)

### Community 205 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 206 - "DocumentPane"
Cohesion: 0.14
Nodes (15): DocumentPane, .crumbs, .displayable, .footer, .library, .localDocument, .p, .space (+7 more)

### Community 207 - "TranscriptClipboard"
Cohesion: 0.12
Nodes (15): .messages, SessionValueActions, .body, MainActor, Never, Session, Target, Task (+7 more)

### Community 208 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 209 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 211 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 212 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 213 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 214 - "use-oracle-settings.ts"
Cohesion: 0.16
Nodes (13): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+5 more)

### Community 215 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 216 - "ScrollBoxWatch"
Cohesion: 0.13
Nodes (7): DOWN_KEYS, ScrollBoxWatch, pressButton(), resizeMessage(), setHeight(), UP_KEYS, watchScrollBox()

### Community 217 - ".contextMenu"
Cohesion: 0.17
Nodes (8): SessionValue, id, path, title, Any, NSMenu, .session, NSMenuItem

### Community 218 - "PhoneSystemBrowser"
Cohesion: 0.20
Nodes (13): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, Unavailable (+5 more)

### Community 219 - "live-dictation.pw.ts"
Cohesion: 0.14
Nodes (13): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+5 more)

### Community 220 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 221 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 222 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 223 - "session-knowledge-store.test.ts"
Cohesion: 0.13
Nodes (9): pairingStateFor(), SessionKnowledgeConflictError, SessionKnowledgePersistenceError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases (+1 more)

### Community 224 - "session-prefetch.test.ts"
Cohesion: 0.13
Nodes (14): at(), PrefetchSkips, harness(), hub, listed(), message, node, Read (+6 more)

### Community 225 - "pipeline.test.tsx"
Cohesion: 0.15
Nodes (11): components, drawn(), drawnPage(), fixtures, html(), today(), remarkSafeBreaks(), markdown() (+3 more)

### Community 226 - "KnowledgeTreeMove"
Cohesion: 0.12
Nodes (15): Directory.Item, .directory, KnowledgeBranch, KnowledgeTree, KnowledgeTreeMove, down, end, home (+7 more)

### Community 227 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 228 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 229 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+8 more)

### Community 230 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 231 - "ActivityDetails.tsx"
Cohesion: 0.23
Nodes (15): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+7 more)

### Community 232 - "Avatar.tsx"
Cohesion: 0.13
Nodes (13): MessageRole, Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+5 more)

### Community 233 - "copyText"
Cohesion: 0.18
Nodes (14): CopyTextButton(), copy(), copyText(), copyWithSelection(), MermaidPanel(), copy(), naturalSize(), AttachmentChip() (+6 more)

### Community 234 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 235 - "LocalSpeechModel"
Cohesion: 0.14
Nodes (10): LocalSpeechModel, downloading, installed, missing, unsupported, NoAudio, .level, Float (+2 more)

### Community 236 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 237 - "background-task-tracker.ts"
Cohesion: 0.20
Nodes (8): backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom(), taskFingerprint()

### Community 238 - "alerts.test.ts"
Cohesion: 0.15
Nodes (8): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), HOST_ALERT_COOLDOWN_MS

### Community 239 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 240 - "registerSessionKnowledgeRoutes"
Cohesion: 0.24
Nodes (13): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+5 more)

### Community 241 - "plan-approval.ts"
Cohesion: 0.20
Nodes (8): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PlanApproval, PlanApprovalAction

### Community 242 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 243 - "ProfileSettings"
Cohesion: 0.20
Nodes (11): Additional, .detail, Profile, .connectionName, .connectionTitle, ProfileForm, ProfileSettings, .body (+3 more)

### Community 244 - "TranscriptSelection"
Cohesion: 0.23
Nodes (8): FocusState, Void, TranscriptResponder, TranscriptSelection, .acceptsFirstResponder, .live, NSMenuItemValidation, ScrollPosition

### Community 245 - "agent-service-event-projection.test.ts"
Cohesion: 0.18
Nodes (13): at(), directories, finish(), launch(), projected(), services, sessionLog(), syncSessionTranscript() (+5 more)

### Community 246 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 247 - "LastOpenedSessionStore"
Cohesion: 0.25
Nodes (9): lastOpenedStore(), isId(), isRecord(), LastOpenedSessionStore, parseRecord(), directories, folder(), store() (+1 more)

### Community 248 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 249 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 250 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 251 - "NSObject"
Cohesion: 0.17
Nodes (11): TunnelLoginProtocol, Listener, LoginService, PromptLoopback, Bool, NSXPCConnection, NSXPCListener, Sendable (+3 more)

### Community 252 - "protected_fixture.py"
Cohesion: 0.19
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Protected, Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 253 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 254 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 255 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 256 - "background-task-stop.test.ts"
Cohesion: 0.23
Nodes (12): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), snapshot(), started() (+4 more)

### Community 257 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 258 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 259 - "MermaidDiagram.tsx"
Cohesion: 0.25
Nodes (14): claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing, ExpandedMermaid(), hideMermaidTooltips(), keepTooltipInView(), measuringContainer() (+6 more)

### Community 260 - "KnowledgeContext"
Cohesion: 0.19
Nodes (8): KnowledgeBookmarks, .bookmark, KnowledgeContext, Session, Bool, Target, UserDefaults, UUID

### Community 261 - "EnvironmentValues"
Cohesion: 0.19
Nodes (11): AppearanceScope, EnvironmentValues, .appearanceValues, .v2Avatar, .v2Density, .v2Scheme, ColorScheme, Content (+3 more)

### Community 262 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 263 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 264 - "manager-automatic.ts"
Cohesion: 0.22
Nodes (11): formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished, AutomaticTurn (+3 more)

### Community 265 - "HubSafari"
Cohesion: 0.22
Nodes (8): Coordinator, HubSafari, Coordinator, URL, Void, SFSafariViewController, SFSafariViewControllerDelegate, UIViewControllerRepresentable

### Community 267 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 268 - "connection-record.ts"
Cohesion: 0.27
Nodes (8): dropSchema, CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause, postConnectionDrop(), noteConnectionDrop(), sendConnectionDrop()

### Community 269 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 270 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 271 - "session-clear-transcript.test.ts"
Cohesion: 0.17
Nodes (8): Admission, ExclusiveAdmission, PendingQueueAdmission, disk, fixtures, gate(), holdTurnWrite(), releases

### Community 272 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 273 - "useOracleAttachments"
Cohesion: 0.31
Nodes (12): attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), hasBlockingAttachments(), oracleFileValidationError(), uploadedReferences(), useOracleAttachments(), drain() (+4 more)

### Community 274 - "FixtureAudio"
Cohesion: 0.24
Nodes (5): FixtureAudio, Float, Locale, MainActor, Void

### Community 275 - "PhoneHandler"
Cohesion: 0.33
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 276 - "file-upload-routes.ts"
Cohesion: 0.27
Nodes (7): FileUploadError, registerFileUploadRoutes(), SessionParams, extension(), MAX_SESSION_FILE_BYTES, supportedExtensions, supportsSessionFile()

### Community 277 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 278 - "terminal-approval-events.ts"
Cohesion: 0.23
Nodes (11): completedOperation, isNativeTerminalApproval(), oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval (+3 more)

### Community 279 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 280 - "use-markdown-document.test.tsx"
Cohesion: 0.18
Nodes (5): RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, components, show()

### Community 281 - "DeviceLoginVault"
Cohesion: 0.42
Nodes (5): DeviceLoginVault, Any, Bool, URL, UUID

### Community 282 - ".forkGuide"
Cohesion: 0.20
Nodes (9): OracleOrbit, CGRect, .body, CGFloat, Color, SessionForkRow, View, Path (+1 more)

### Community 283 - ".fetch"
Cohesion: 0.36
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, Int, Result

### Community 284 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 285 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 287 - "recovery-context.ts"
Cohesion: 0.25
Nodes (9): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, message(), withinBytes(), sendLikeTheApp() (+1 more)

### Community 289 - "ActivityRow.test.tsx"
Cohesion: 0.22
Nodes (6): ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 290 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 291 - "KnowledgeCatalogKey"
Cohesion: 0.24
Nodes (8): KnowledgeCatalogKey, URL, UUID, .readerKey, ReaderKey, Int, Target, UUID

### Community 292 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 293 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 294 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 295 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 296 - "push-routes.ts"
Cohesion: 0.20
Nodes (9): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, testNotificationSchema (+1 more)

### Community 297 - ".run"
Cohesion: 0.36
Nodes (4): ResizeSweep, Bool, Int, View

### Community 298 - "fixture.py"
Cohesion: 0.22
Nodes (3): Run the actual Swift clients against a disposable, loopback-only hub., Lifecycle, Synthetic lifecycle admissions, identity checks, and delivery receipts.

### Community 299 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 300 - "dreamer-routes.ts"
Cohesion: 0.25
Nodes (8): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema

### Community 301 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 302 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 303 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 304 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 305 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 306 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 307 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 308 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 309 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 310 - "schedule-notifications.integration.test.ts"
Cohesion: 0.29
Nodes (7): headers, hub(), offlineOwner, offlineTarget, run(), sender, stubOfflineOwner()

### Community 311 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 313 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 314 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 315 - "manager-tools.test.ts"
Cohesion: 0.29
Nodes (5): claudeModels, computers, copilotModels, enableSchedulerTools(), interfere()

### Community 316 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 317 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 320 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 321 - "Preview"
Cohesion: 0.50
Nodes (3): Int, Preview, .binary

### Community 322 - ".step"
Cohesion: 0.40
Nodes (3): CGPoint, CGRect, TranscriptAutoscroll

### Community 323 - "Phase"
Cohesion: 0.40
Nodes (5): Phase, drawing, fallback, ready, waiting

### Community 325 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 326 - "session-category-store.test.ts"
Cohesion: 0.50
Nodes (3): directories, folder(), store()

### Community 328 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

### Community 329 - "EventAccess"
Cohesion: 0.50
Nodes (4): EventAccess, available, awaitingRenewal, refused

## Knowledge Gaps
- **2533 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2528 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4494 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **37 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `V2Accent`, `String`, `AdminComputer`, `VoiceDraft`, `ReadingScope`, `AgenticKit`, `Hub`, `HubSchedule`, `Data`, `OracleConversation`, `OrganizationDrag`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `Transcript` connect `ReadingDocument` to `Workspace`, `String`, `View`, `TranscriptClipboard`, `MainWindow`, `TranscriptSelection`?**
  _High betweenness centrality (0.002) - this node is a cross-community bridge._
- **Why does `SentHistoryView` connect `String` to `Workspace`, `View`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `selectPanelTab()`) actually correct?**
  _`AppWorkspace()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2533 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Workspace` be split into smaller, more focused modules?**
  _Cohesion score 0.01717547258731738 - nodes in this community are weakly interconnected._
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
