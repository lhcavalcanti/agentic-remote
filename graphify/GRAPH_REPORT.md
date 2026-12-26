# Agentic Remote - Graphify code map

Snapshot: `1feec6877732a870c2181bde6be14fb694d4ad9380a44a24c8290f1e31927fae`

Source checkout: `f85b9e21bf7f01dc2b9ebcaa413b8738e59ff483`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1055 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1055 files · ~1,802,882 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16029 nodes · 46438 edges · 372 communities (318 shown, 36 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 3423 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- String
- Workspace
- AppWorkspace
- AgentService
- SessionDetail
- KnowledgeBrowser
- View
- api.ts
- agent-service.ts
- App.tsx
- react
- Hub
- SessionService
- setupWorkspaceFixture
- PhoneModel
- SessionNavigation.tsx
- AgenticKit
- Palette
- contracts.ts
- HubSchedule
- oracle-voice-child.ts
- CopilotClientLike
- ManagedSession
- terminal-session.ts
- ManagerAssistant.tsx
- remote-node-client.ts
- hub-routes.ts
- oracle-voice-soak.ts
- OracleVoiceCoordinator
- ClaudeAgentService
- push-notification-service.ts
- computer-manager.ts
- client.ts
- SpeechModelId
- app.ts
- tmux-test-helpers.ts
- DocumentPane
- manager-tools.ts
- manager-agent.ts
- AdminComputer
- Preferences
- PhoneDocument
- oracle-voice.ts
- ScheduleRun
- SchedulerStore
- dreamer-store.ts
- FakeSessionService
- manager-agent.test.ts
- Transcript
- Desk
- agentic-remote-promotion-monitor
- .sendInternal
- VoiceCapture
- ManagerStore
- oracle-voice-integration.test.ts
- background-task-adapter.ts
- pwa.ts
- ManagerMessage
- sampler.ts
- ProfileSession
- workspace-fixtures.ts
- transport.test.ts
- execTmux
- transcription-service.ts
- FakeVoiceEngine
- manager.ts
- queued-dispatch.test.ts
- .sendAdmittedWithBackend
- active-sessions.ts
- oracle-task-store.ts
- notification-center.ts
- Attachment
- transcription-engine-config.ts
- ComposerActions.tsx
- ParakeetWorker
- agentic-remote
- transcription-model-routes.ts
- parakeet-child.ts
- BrowserLogin
- notification-classifier.ts
- manager-structured-memory-validation.ts
- speech-model-downloads.ts
- OraclePose
- VoiceDraft
- normalizeKnowledgeRelativePath
- Composer
- ConnectedSweep
- oracle-voice-benchmark.ts
- dreamer-service.ts
- host-telemetry.ts
- PhoneUITests
- agent-service.test.ts
- live-dictation-session.ts
- DreamerService
- live-dictation-host.test.ts
- UserInputReplyInput
- TmuxTerminalSessionController
- oracle-voice-session.ts
- use-live-dictation.ts
- PanelLayout
- WebWorkspace
- session-resource-routes.test.ts
- agentic-remote-gate
- terminal-form-deadline.test.ts
- ChildVoiceEngine
- .recoverSdkSession
- dreamer-progress.ts
- DialogFrame.tsx
- V2ButtonStyle
- OracleDreamer.tsx
- server/skill-settings.ts
- ASRAsset
- bundle
- transcription-models.ts
- FakeVoiceController
- terminal-session.test.ts
- dictation-routes.test.ts
- launch-identity.test.ts
- capture-workspace.ts
- live-dictation-benchmark.ts
- session-directory.ts
- shell.ts
- VoicePlayback
- schedule-recurrence.ts
- dependencies
- shared/audio-owners.ts
- controls.tsx
- event-log.ts
- manager-context.ts
- client.test.ts
- devDependencies
- oracle-voice-config.ts
- dictation-routes.ts
- agentic-remote-promotion-setup
- lib.rs
- schedule-proposals.ts
- Profile
- LocalDocumentRenderer
- LoginIssue
- use-markdown-document.ts
- DeviceSpeech
- ReaderWindow
- config.rs
- manager-proactive-inbox.ts
- ScheduleForm.tsx
- session-categories.ts
- session-prefetch.ts
- SentHistoryView
- ComposerEditor
- transcript-window.ts
- cli-canary.ts
- shared/settings-profile.ts
- manager-structured-memory-search.ts
- manager-structured-memory.ts
- workspace-browser.ts
- BackgroundTasksDialog.tsx
- SessionOrderStore
- knowledge-tree.ts
- FixtureAudio
- startup-phases.test.ts
- oracle-voice-segments.ts
- Input
- send-matrix.integration.test.ts
- session-knowledge-store.ts
- session-patch-browser.ts
- DictationConnection
- activity-runs.ts
- HubError
- KnowledgeStore
- LocalDocumentPanel
- server/side-question.ts
- ManagerStructuredMemoryStore
- settings-profile-store.ts
- dictation/capture.ts
- RuntimeDialog.tsx
- live-dictation-client.test.ts
- ASRDecoder
- dictation.ts
- plan-approval.ts
- SessionKnowledgeStore
- scripts
- renderer.ts
- ASRInventory
- ASRTransfer
- ManagerAttachment
- oracle-voice-security.test.ts
- SettingsProfileClient
- MermaidDiagram.tsx
- Graphite
- SettingsProfileSnapshot
- full-gate.test.ts
- src/settings-profile.ts
- compilerOptions
- vite.config.ts
- SessionCategoryStore
- mermaid-viewer.pw.ts
- phone-login.ts
- oracle-voice-tickets.ts
- transcription-model-routes.test.ts
- user-input-form.ts
- OracleConversation
- LocalDocumentRenderer
- RemoteVoiceClient
- markdown-navigation.ts
- ASRSpeech
- sign-in-expired.pw.ts
- real-voice.ts
- compilerOptions
- LastOpenedSessionStore
- loadPhoneLoginIssuer
- ActivityRow.tsx
- compilerOptions
- .toolHost
- ManagerProactiveInbox
- schedule-notification-service.test.ts
- session-category-routes.ts
- session-store-providers.test.ts
- OnlineRecognizer
- PromptCards.tsx
- LiveDictationClient
- MessageTime.tsx
- compilerOptions
- Receiver
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- .correct
- ActivityDetails.tsx
- ReaderWorkspace
- PhoneSystemBrowser
- scripts
- dreamer-schedule.ts
- promotion-monitor.test.ts
- sent-message.ts
- BoundedQueue
- DraftArchive
- .login
- .webView
- session-reorder.pw.ts
- session-knowledge-routes.ts
- pipeline.ts
- oracle-dock.pw.ts
- closed-session-sweeper.ts
- copilot-sdk-client.ts
- registerSessionKnowledgeRoutes
- LargeSessionService
- closed-sessions.ts
- ProfileError
- ASRSession
- fake-vad.ts
- package.json
- knowledge-store.ts
- oracle-voice-assets.test.ts
- phone-login-issuer.ts
- theme-contrast.test.ts
- use-oracle-settings.ts
- pipeline.test.tsx
- NSObject
- Handler
- desktop.json
- pending-echo.ts
- .oxlintrc.json
- settings-local.json
- dreamer-service.test.ts
- ManagerSdkEvent
- .observe
- manager-proactive-inbox.test.ts
- .permits
- OracleMode
- NoAudio
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- phone-login.test.ts
- terminal-send-uncertainty.test.ts
- ActivityRow.test.tsx
- html-preview.ts
- AppearancePreferences
- TabSpeech
- isRecord
- SessionAdmissions
- session-knowledge-store.test.ts
- tmux-errors.test.ts
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- push-routes.ts
- ManagedAccess
- TableCell
- Browser
- PromptLoopback
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-category-store.ts
- bridge.rs
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- release-publication.test.ts
- MermaidDiagram.test.tsx
- session-list-announcements.test.ts
- KnowledgeTreeMove
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- manager-automatic.ts
- settings.ts
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- manager-tools.test.ts
- checkPhoneCredentials
- SessionCategoryLifecycle
- use-foreground-handoff.ts
- asr-bundle.sh
- manager-structured-memory-intent.ts
- promotion-setup.test.ts
- session-category-store.test.ts
- document-bundle.sh
- server/index.ts
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- .willOpenMenu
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
1. `AppWorkspace()` - 480 edges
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
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts
- `AcceptedSdkReply` --references--> `SessionDetail`  [EXTRACTED]
  server/agent-service.ts → shared/contracts.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (372 total, 36 thin omitted)

### Community 0 - "String"
Cohesion: 0.02
Nodes (233): OracleAvatar, orbit, pixel, CGFloat, TextDensity, compact, large, standard (+225 more)

### Community 1 - "Workspace"
Cohesion: 0.02
Nodes (155): Target, .canAdminister, EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle (+147 more)

### Community 2 - "AppWorkspace"
Cohesion: 0.02
Nodes (273): composer(), terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), askSession(), cancelBackgroundTask(), cancelSession() (+265 more)

### Community 3 - "AgentService"
Cohesion: 0.03
Nodes (20): agentMode(), AgentService, isRuntimeReasoningEffort(), lifecycleRefusal(), normalizedTitle(), relaunchRuntime(), removeCopilotSessionFiles(), RuntimeConfigurationError (+12 more)

### Community 4 - "SessionDetail"
Cohesion: 0.02
Nodes (103): fixture(), restart(), fixture(), isMissingClaudeSessionError(), connect(), createStore(), deferred(), disk (+95 more)

### Community 5 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (136): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+128 more)

### Community 6 - "View"
Cohesion: 0.02
Nodes (167): Binding, dismiss, PhoneLoginKeys, Decision, cancel, choices, feedback, form (+159 more)

### Community 7 - "api.ts"
Cohesion: 0.02
Nodes (170): SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, SettingsChange, SettingsUpdateResult, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt() (+162 more)

### Community 8 - "agent-service.ts"
Cohesion: 0.02
Nodes (149): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+141 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (166): MessageRole, isManagerEvent(), executeCommand(), listWorkspace(), renameSession(), searchWorkspace(), ActivityRowStates, composerPasted() (+158 more)

### Community 10 - "react"
Cohesion: 0.03
Nodes (129): react, hub(), PushPolicy, AppVersion, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), defaultHubFeatureFlags, effectivePreviewFeatures() (+121 more)

### Community 11 - "Hub"
Cohesion: 0.02
Nodes (125): Key, opened, Computers, Connection, direct, signed, Envelope, Hub (+117 more)

### Community 12 - "SessionService"
Cohesion: 0.02
Nodes (44): WorkspaceFixtureOptions, activityNotInLog(), ClaudeFakeSessionService, directories, routingFixture(), session(), temporaryDirectory(), voiceControlQueues (+36 more)

### Community 13 - "setupWorkspaceFixture"
Cohesion: 0.02
Nodes (105): scale, { values }, expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones (+97 more)

### Community 14 - "PhoneModel"
Cohesion: 0.02
Nodes (128): DevTunnel, .browserOnly, .tunnel, UInt16, Origin, Encoder, Key, PhoneLogin (+120 more)

### Community 15 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (135): CategoryState, compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, SessionInterruptionCause, SessionProvenance, CollapsedCategoryShows (+127 more)

### Community 16 - "AgenticKit"
Cohesion: 0.02
Nodes (89): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, Bool, TunnelProvider (+81 more)

### Community 17 - "Palette"
Cohesion: 0.02
Nodes (135): Group, .id, Lane, .id, SidebarRows, Bool, Category, Int (+127 more)

### Community 18 - "contracts.ts"
Cohesion: 0.02
Nodes (94): SdkBackgroundTaskSync, TranscriptBuilder, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+86 more)

### Community 19 - "HubSchedule"
Cohesion: 0.03
Nodes (103): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+95 more)

### Community 20 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (75): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+67 more)

### Community 21 - "CopilotClientLike"
Cohesion: 0.02
Nodes (109): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+101 more)

### Community 22 - "ManagedSession"
Cohesion: 0.05
Nodes (33): ClientPresence, PRESENCE_TTL_MS, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer (+25 more)

### Community 23 - "terminal-session.ts"
Cohesion: 0.03
Nodes (137): completedOperation, isNativeTerminalApproval(), oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval (+129 more)

### Community 24 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (105): proactivePromptEvents(), cancelManager(), editQueuedManagerMessage(), fileUploadBody(), getTranscriptionOwner(), removeManagerFile(), removeQueuedManagerMessage(), resetManager() (+97 more)

### Community 25 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (59): RemoteResync, RemoteSessionRead, directories, disk, keepEventSocketAlive(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES (+51 more)

### Community 26 - "hub-routes.ts"
Cohesion: 0.02
Nodes (114): activityDetailsUnavailable(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), outdatedNode(), pairedNode(), FileUploadError, registerFileUploadRoutes() (+106 more)

### Community 27 - "oracle-voice-soak.ts"
Cohesion: 0.03
Nodes (50): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+42 more)

### Community 28 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (40): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+32 more)

### Community 29 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (27): ClaudeAgentService, isClaudeAuthenticationError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+19 more)

### Community 30 - "push-notification-service.ts"
Cohesion: 0.05
Nodes (52): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+44 more)

### Community 31 - "computer-manager.ts"
Cohesion: 0.05
Nodes (76): AgentServiceEvents, ActiveClaudeQuery, AuthStatusRunner, ClaudeAgentServiceEvents, ClaudeQuestion, ClaudeResources, execFileAsync, PendingClaudeElicitation (+68 more)

### Community 32 - "client.ts"
Cohesion: 0.05
Nodes (40): SocketMessage, connect(), Inbox, rawBuffer(), VoiceCapabilities, VoiceServerControl, getOracleVoiceCapabilities(), captureClientError() (+32 more)

### Community 33 - "SpeechModelId"
Cohesion: 0.04
Nodes (56): ChildHandle, DecodeRequest, ParakeetDecodeOptions, ParakeetUnavailableError, ParakeetWorkerDependencies, ParakeetWorkerState, ParakeetDecodeResult, Startup (+48 more)

### Community 34 - "app.ts"
Cohesion: 0.03
Nodes (62): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, root, serve(), work (+54 more)

### Community 35 - "tmux-test-helpers.ts"
Cohesion: 0.04
Nodes (80): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+72 more)

### Community 36 - "DocumentPane"
Cohesion: 0.03
Nodes (75): Kind, addition, context, deletion, header, hunk, ReadingPatch, WindowProbe (+67 more)

### Community 37 - "manager-tools.ts"
Cohesion: 0.04
Nodes (49): APPROVE_WORDS, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools(), closeCapReached() (+41 more)

### Community 38 - "manager-agent.ts"
Cohesion: 0.06
Nodes (25): automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending(), isQueued() (+17 more)

### Community 39 - "AdminComputer"
Cohesion: 0.04
Nodes (64): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+56 more)

### Community 40 - "Preferences"
Cohesion: 0.04
Nodes (72): FluidNotice, .body, CGFloat, View, Catalog, FolderDefault, .body, .saved (+64 more)

### Community 41 - "PhoneDocument"
Cohesion: 0.03
Nodes (70): .pages, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+62 more)

### Community 42 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (73): sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay() (+65 more)

### Community 43 - "ScheduleRun"
Cohesion: 0.08
Nodes (24): LaunchPrimitives, provenance(), recordScheduleProvenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, NoopScheduleLauncher (+16 more)

### Community 44 - "SchedulerStore"
Cohesion: 0.06
Nodes (33): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), pairingMetadata (+25 more)

### Community 45 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (48): publicSnapshot(), assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+40 more)

### Community 46 - "FakeSessionService"
Cohesion: 0.04
Nodes (29): CreationRuntime, withSessionCreateBoundary(), FakeSessionService, requireFolderTrust(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncherHost, SessionLaunchInput (+21 more)

### Community 47 - "manager-agent.test.ts"
Cohesion: 0.04
Nodes (46): ServerRole, conversation, directories, hub, transcription, connections, fixture(), managers (+38 more)

### Community 48 - "Transcript"
Cohesion: 0.03
Nodes (63): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, Sample (+55 more)

### Community 49 - "Desk"
Cohesion: 0.04
Nodes (44): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown (+36 more)

### Community 50 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 51 - ".sendInternal"
Cohesion: 0.06
Nodes (66): activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine(), clearAutomaticStartupPrompts(), composerFocusWitnessed() (+58 more)

### Community 52 - "VoiceCapture"
Cohesion: 0.05
Nodes (27): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), harness(), validateIdentity(), VoiceCapture (+19 more)

### Community 53 - "ManagerStore"
Cohesion: 0.06
Nodes (27): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+19 more)

### Community 54 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (39): ManagerSdkClient, ManagerSdkSessionConfig, FakeClient, FakeSdk, ManagerTool, apps, availableBackend(), BrowserCapture (+31 more)

### Community 55 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (72): sessionLog(), addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue() (+64 more)

### Community 56 - "pwa.ts"
Cohesion: 0.06
Nodes (71): parseAppVersion(), PushDeviceSummary, claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), refreshPushDevice() (+63 more)

### Community 57 - "ManagerMessage"
Cohesion: 0.04
Nodes (30): FakeManager, FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance, Window, FakeAgent, confirmationSchema, defaultsSchema (+22 more)

### Community 58 - "sampler.ts"
Cohesion: 0.06
Nodes (53): hubOptions(), prefixes, session, trusted, untrusted, counter(), counterDelta(), CpuCounters (+45 more)

### Community 59 - "ProfileSession"
Cohesion: 0.05
Nodes (51): URLRequest, TunnelGrant, .debugDescription, .description, Approval, PrivateLAN, Bool, URL (+43 more)

### Community 60 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (63): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+55 more)

### Community 61 - "transport.test.ts"
Cohesion: 0.05
Nodes (40): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner() (+32 more)

### Community 62 - "execTmux"
Cohesion: 0.06
Nodes (44): listSocketPanePids(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoot, SessionPaneRoots, Fixture (+36 more)

### Community 63 - "transcription-service.ts"
Cohesion: 0.05
Nodes (41): collect(), DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), ParakeetDecoder, ParakeetSpeechEngine, TRANSCRIPTION_TIMEOUT_MS (+33 more)

### Community 64 - "FakeVoiceEngine"
Cohesion: 0.05
Nodes (32): ActiveBackendSession, apps, directories, voiceBackend(), FakeVoiceEngine, FakeVoiceEngineFactory, identityKey(), isCancelled() (+24 more)

### Community 65 - "manager.ts"
Cohesion: 0.06
Nodes (28): automaticTurns(), event(), batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions (+20 more)

### Community 66 - "queued-dispatch.test.ts"
Cohesion: 0.05
Nodes (40): openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+32 more)

### Community 67 - ".sendAdmittedWithBackend"
Cohesion: 0.05
Nodes (23): isTerminalNotReadyRefusal(), PendingUserInputTracker, sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalComposerUnreadable(), busyRowStatus(), composerHoldsText(), idleButForBackgroundShells() (+15 more)

### Community 68 - "active-sessions.ts"
Cohesion: 0.06
Nodes (49): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+41 more)

### Community 69 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (43): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+35 more)

### Community 70 - "notification-center.ts"
Cohesion: 0.06
Nodes (31): NotificationCenterService, booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity (+23 more)

### Community 71 - "Attachment"
Cohesion: 0.07
Nodes (45): Attachment, Bool, Int, Self, URL, ImageUse, paste, thumbnail (+37 more)

### Community 72 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (48): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+40 more)

### Community 73 - "ComposerActions.tsx"
Cohesion: 0.06
Nodes (37): fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions(), dictationFinishingReason (+29 more)

### Community 74 - "ParakeetWorker"
Cohesion: 0.06
Nodes (25): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+17 more)

### Community 75 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 76 - "transcription-model-routes.ts"
Cohesion: 0.06
Nodes (42): unreachableTranscriptionModels(), choiceSchema, readSpeechModelChoice(), speechModelChoiceFile(), roots, writeSpeechModelChoice(), messageOf(), modelIdOf() (+34 more)

### Community 77 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (41): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+33 more)

### Community 78 - "BrowserLogin"
Cohesion: 0.06
Nodes (38): PreviewPanel, .canBecomeKey, .canBecomeMain, AccessSignIn, .body, BrowserLabel, .body, LoginBrowserPicker (+30 more)

### Community 79 - "notification-classifier.ts"
Cohesion: 0.07
Nodes (41): computer, observe(), snapshot(), start, sustained(), center(), directories, directory() (+33 more)

### Community 80 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 81 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 82 - "OraclePose"
Cohesion: 0.05
Nodes (45): LocalSpeechReply, Target, OracleAction, backend, confirm, edit, remove, Bool (+37 more)

### Community 83 - "VoiceDraft"
Cohesion: 0.09
Nodes (36): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration (+28 more)

### Community 84 - "normalizeKnowledgeRelativePath"
Cohesion: 0.06
Nodes (43): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), SessionKnowledgeBinding, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath() (+35 more)

### Community 85 - "Composer"
Cohesion: 0.05
Nodes (44): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+36 more)

### Community 86 - "ConnectedSweep"
Cohesion: 0.15
Nodes (18): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, Bool, CGFloat (+10 more)

### Community 87 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (44): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond() (+36 more)

### Community 88 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (46): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+38 more)

### Community 89 - "host-telemetry.ts"
Cohesion: 0.07
Nodes (47): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, MinuteAccumulator (+39 more)

### Community 90 - "PhoneUITests"
Cohesion: 0.08
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 91 - "agent-service.test.ts"
Cohesion: 0.07
Nodes (27): agentStartedOutOfWindow(), busyTerminal(), closableService(), configurableModel(), DeferredSession, deliveredBehindTurn(), directories, externalTerminalService() (+19 more)

### Community 92 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 93 - "DreamerService"
Cohesion: 0.11
Nodes (15): boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), safeRunError(), unavailableSnapshot(), uniqueSessionRefs() (+7 more)

### Community 94 - "live-dictation-host.test.ts"
Cohesion: 0.07
Nodes (27): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngine (+19 more)

### Community 95 - "UserInputReplyInput"
Cohesion: 0.07
Nodes (29): isUncertainDelivery(), persistedFormAnswer(), terminalAnswerRefused(), TerminalFormContinuation, terminalFormSteps(), terminalRefusedText(), answer(), assistantFixture() (+21 more)

### Community 96 - "TmuxTerminalSessionController"
Cohesion: 0.09
Nodes (20): startAgentAfterClear(), afterExit(), awaitingRelaunch(), configuredRuntime(), copilotCommand(), parseTerminalUpdateNotice(), processAncestors(), processCommand() (+12 more)

### Community 97 - "oracle-voice-session.ts"
Cohesion: 0.11
Nodes (17): acquisitionCancelled(), ActiveUtterance, asSessionError(), capabilityFromConfig(), disconnectCause(), EngineVoiceBackendSession, isAcquisitionCancelled(), outputBytes() (+9 more)

### Community 98 - "use-live-dictation.ts"
Cohesion: 0.08
Nodes (32): caretLine(), MIRRORED, ActiveDictationStatus, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan (+24 more)

### Community 99 - "PanelLayout"
Cohesion: 0.07
Nodes (34): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+26 more)

### Community 100 - "WebWorkspace"
Cohesion: 0.07
Nodes (31): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Destination (+23 more)

### Community 101 - "session-resource-routes.test.ts"
Cohesion: 0.05
Nodes (31): hubComputer, workstation, acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header() (+23 more)

### Community 102 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 103 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (29): reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks, scopedPath() (+21 more)

### Community 104 - "ChildVoiceEngine"
Cohesion: 0.10
Nodes (12): benchmarkGroup(), VoiceTtsEngine, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), isCancelledEvent(), matchesCancelled(), matchesSynthesis() (+4 more)

### Community 105 - ".recoverSdkSession"
Cohesion: 0.11
Nodes (9): foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), TerminalPlanDelivery, isEventBackedTerminalPermission(), isTerminalFolderTrustPermission(), TerminalApprovalRequest (+1 more)

### Community 106 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 107 - "DialogFrame.tsx"
Cohesion: 0.08
Nodes (32): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+24 more)

### Community 108 - "V2ButtonStyle"
Cohesion: 0.08
Nodes (30): Additional, ConnectionOffers, .body, HubWebView, .body, .body, .body, .body (+22 more)

### Community 109 - "OracleDreamer.tsx"
Cohesion: 0.09
Nodes (33): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), reconcileUnseenPairingReply(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings() (+25 more)

### Community 110 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 111 - "ASRAsset"
Cohesion: 0.10
Nodes (26): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+18 more)

### Community 112 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 113 - "transcription-models.ts"
Cohesion: 0.08
Nodes (38): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+30 more)

### Community 114 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 115 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (31): prepare(), execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe() (+23 more)

### Community 116 - "dictation-routes.test.ts"
Cohesion: 0.06
Nodes (22): apps, connect(), Inbox, open(), other, pair(), rawText(), requestJson() (+14 more)

### Community 117 - "launch-identity.test.ts"
Cohesion: 0.10
Nodes (24): awaitTermination(), LaunchCreations, apps, directories, directory(), runtime(), sdkOnlyCopilot(), services (+16 more)

### Community 118 - "capture-workspace.ts"
Cohesion: 0.08
Nodes (25): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+17 more)

### Community 119 - "live-dictation-benchmark.ts"
Cohesion: 0.09
Nodes (28): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+20 more)

### Community 120 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 121 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 122 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 123 - "schedule-recurrence.ts"
Cohesion: 0.10
Nodes (38): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+30 more)

### Community 124 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 125 - "shared/audio-owners.ts"
Cohesion: 0.07
Nodes (24): AudioOwnerValidation, isAudioOwnerBinding(), PINNED_DICTATION_TICKETS_PATH, PINNED_TRANSCRIPTION_PATH, TRANSCRIPTION_OWNER_HEADER, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, UnresolvedAudioOwner, DICTATION_CLIENT_FINAL_TIMEOUT_MS (+16 more)

### Community 126 - "controls.tsx"
Cohesion: 0.10
Nodes (33): NewSessionBackendSetting, shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding(), bindingLabel(), capturableCode(), capturableCodes (+25 more)

### Community 127 - "event-log.ts"
Cohesion: 0.09
Nodes (36): directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services, appendLines() (+28 more)

### Community 128 - "manager-context.ts"
Cohesion: 0.10
Nodes (32): DreamerProgressEntry, DreamerProgressView, ManagerAgentOptions, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines() (+24 more)

### Community 129 - "client.test.ts"
Cohesion: 0.07
Nodes (10): OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode() (+2 more)

### Community 130 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 131 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (28): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+20 more)

### Community 132 - "dictation-routes.ts"
Cohesion: 0.13
Nodes (19): DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext (+11 more)

### Community 133 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 134 - "lib.rs"
Cohesion: 0.14
Nodes (31): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+23 more)

### Community 135 - "schedule-proposals.ts"
Cohesion: 0.10
Nodes (30): proposalInput, action, create, existing, metadata, ScheduleProposalInput, scheduleProposalInputSchema, ScheduleProposalsChanged (+22 more)

### Community 136 - "Profile"
Cohesion: 0.08
Nodes (24): Appearance, graphite, light, system, Mode, .connectTitle, native, signedIn (+16 more)

### Community 137 - "LocalDocumentRenderer"
Cohesion: 0.08
Nodes (27): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Error, Never (+19 more)

### Community 138 - "LoginIssue"
Cohesion: 0.08
Nodes (30): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Task, Void (+22 more)

### Community 139 - "use-markdown-document.ts"
Cohesion: 0.11
Nodes (24): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+16 more)

### Community 140 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 141 - "ReaderWindow"
Cohesion: 0.11
Nodes (23): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+15 more)

### Community 142 - "config.rs"
Cohesion: 0.09
Nodes (11): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+3 more)

### Community 143 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 144 - "ScheduleForm.tsx"
Cohesion: 0.13
Nodes (25): scheduleProposalSummary(), scheduleProviderUnavailableReason(), FolderPicker(), browse(), editableSchedule(), recurrenceSummary(), runDuration(), scheduleError() (+17 more)

### Community 145 - "session-categories.ts"
Cohesion: 0.12
Nodes (29): applySessionCategoryChange(), clamp(), DEFAULT_COLLAPSED_CATEGORY_SHOWS, existing(), sameKeys(), SESSION_CATEGORY_LIMIT, SESSION_CATEGORY_NAME_MAX_LENGTH, SessionCategoryChange (+21 more)

### Community 146 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (23): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, readsPassively() (+15 more)

### Community 147 - "SentHistoryView"
Cohesion: 0.10
Nodes (24): SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session, Bool, Int (+16 more)

### Community 148 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 149 - "transcript-window.ts"
Cohesion: 0.12
Nodes (21): carriedBefore(), pageTranscript(), pageWholeSession(), row(), TRANSCRIPT_CARRIED_LIMIT, transcriptMoved(), transcriptOf(), TranscriptPage (+13 more)

### Community 150 - "cli-canary.ts"
Cohesion: 0.12
Nodes (16): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+8 more)

### Community 151 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (30): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+22 more)

### Community 152 - "manager-structured-memory-search.ts"
Cohesion: 0.11
Nodes (27): benchmarkState(), now(), openFixture(), searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson() (+19 more)

### Community 153 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (29): ManagerStructuredMemorySearchIndex, isMissing(), ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS (+21 more)

### Community 154 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 155 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 156 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 157 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (30): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder() (+22 more)

### Community 158 - "FixtureAudio"
Cohesion: 0.08
Nodes (15): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+7 more)

### Community 159 - "startup-phases.test.ts"
Cohesion: 0.08
Nodes (17): ClaudeSdk, app(), directories, headers, launcher, createStartupPhases(), silentStartupPhases, startManagedServer() (+9 more)

### Community 160 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 161 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 162 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (27): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+19 more)

### Community 163 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (27): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+19 more)

### Community 164 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (28): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+20 more)

### Community 165 - "DictationConnection"
Cohesion: 0.16
Nodes (6): DictationConnection, elapsed(), errorMessage(), LiveDictationHost, host(), DictationFinalReason

### Community 166 - "activity-runs.ts"
Cohesion: 0.11
Nodes (24): activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode, ActivitySummary, Category (+16 more)

### Community 167 - "HubError"
Cohesion: 0.07
Nodes (28): HubError, access, changed, .endsConnection, .errorDescription, guardedActionUnavailable, invalidAttachment, invalidInput (+20 more)

### Community 168 - "KnowledgeStore"
Cohesion: 0.17
Nodes (5): KnowledgeStore, readOptional(), fixture(), createHub(), KnowledgeRoot

### Community 169 - "LocalDocumentPanel"
Cohesion: 0.11
Nodes (22): EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height, .label, .p, .showingSource (+14 more)

### Community 170 - "server/side-question.ts"
Cohesion: 0.16
Nodes (17): sideQuestionTranscript(), foreground(), isForegroundPrompt(), LoggedEvent, SIDE_QUESTION_CLEANUP_MS, SIDE_QUESTION_RECORD_MAX_LENGTH, SIDE_QUESTION_RUNTIME_IDLE_MS, SIDE_QUESTION_TIMEOUT_MS (+9 more)

### Community 171 - "ManagerStructuredMemoryStore"
Cohesion: 0.14
Nodes (8): capturePrompt(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, ManagerStructuredMemoryStore, open(), ManagerStructuredMemoryStatus

### Community 172 - "settings-profile-store.ts"
Cohesion: 0.14
Nodes (15): SettingsProfileState, applySettingsChanges(), applySettingsImport(), isSettingsProfileKey(), SettingsProfileRecord, SettingsRequestError, sizeChecked(), validateSettingsChanges() (+7 more)

### Community 173 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 174 - "RuntimeDialog.tsx"
Cohesion: 0.13
Nodes (24): appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), configureRuntime(), getRuntimeOptions(), isRuntimeReasoningEffort(), baseSettings(), ChangePlan (+16 more)

### Community 175 - "live-dictation-client.test.ts"
Cohesion: 0.09
Nodes (8): PcmCapture, ClientDeps, DictationSocket, fetchDictationCapabilities(), FakeCapture, FakeSocket, json(), setup()

### Community 176 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 177 - "dictation.ts"
Cohesion: 0.15
Nodes (23): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, exactArrayBuffer(), LiveDictationHostLimits, LiveDictationHostOptions, Phase, LiveDictationOptions (+15 more)

### Community 178 - "plan-approval.ts"
Cohesion: 0.13
Nodes (15): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PLAN_FEEDBACK_LIMIT, PlanApproval (+7 more)

### Community 179 - "SessionKnowledgeStore"
Cohesion: 0.17
Nodes (4): bindingKey(), nextBindingRevision(), pairingStateFor(), SessionKnowledgeStore

### Community 180 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 181 - "renderer.ts"
Cohesion: 0.11
Nodes (14): render, scope, DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, RendererWorker (+6 more)

### Community 182 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 183 - "ASRTransfer"
Cohesion: 0.09
Nodes (21): selectedSpeechSource(), ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream (+13 more)

### Community 184 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 185 - "oracle-voice-security.test.ts"
Cohesion: 0.10
Nodes (15): FakeVoiceEngineCall, apps, config, configFixture(), createManager(), issueTicket(), localRuntime(), otherAllowed (+7 more)

### Community 186 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 187 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 188 - "Graphite"
Cohesion: 0.08
Nodes (25): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+17 more)

### Community 189 - "SettingsProfileSnapshot"
Cohesion: 0.14
Nodes (11): initializeAudioOwners(), LegacyAudioOwners, profile(), profileStore(), SettingsProfileStore, directories, store(), migrateLegacyAudioOwner() (+3 more)

### Community 190 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 191 - "src/settings-profile.ts"
Cohesion: 0.11
Nodes (20): isSettingsRevision(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, statuslineItems, Appearance, appearanceFrom(), appearanceStorageKey, CachedProfile (+12 more)

### Community 192 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 193 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 194 - "SessionCategoryStore"
Cohesion: 0.22
Nodes (7): enableSchedulerTools(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 195 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (16): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+8 more)

### Community 196 - "phone-login.ts"
Cohesion: 0.10
Nodes (18): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+10 more)

### Community 197 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 198 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 199 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 200 - "OracleConversation"
Cohesion: 0.13
Nodes (13): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID, MacReplySpeaker, .body (+5 more)

### Community 201 - "LocalDocumentRenderer"
Cohesion: 0.16
Nodes (12): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Never, Task (+4 more)

### Community 202 - "RemoteVoiceClient"
Cohesion: 0.23
Nodes (7): VoiceBackendDisconnectCause, closeReason(), remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient, RemoteVoiceDisconnectError, sendSocket()

### Community 203 - "markdown-navigation.ts"
Cohesion: 0.17
Nodes (20): MarkdownImage(), BreadcrumbSegment, breadcrumbSegments(), DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource() (+12 more)

### Community 204 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 205 - "sign-in-expired.pw.ts"
Cohesion: 0.14
Nodes (11): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid, desktop (+3 more)

### Community 206 - "real-voice.ts"
Cohesion: 0.18
Nodes (10): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+2 more)

### Community 207 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 208 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 209 - "loadPhoneLoginIssuer"
Cohesion: 0.25
Nodes (20): approving(), categoryOf(), checkAccess(), checkCli(), dispatch(), exclusive(), guarded(), live() (+12 more)

### Community 210 - "ActivityRow.tsx"
Cohesion: 0.26
Nodes (15): ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration(), activityDurationText() (+7 more)

### Community 211 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 213 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 214 - "schedule-notification-service.test.ts"
Cohesion: 0.18
Nodes (6): ScheduleNotificationService, input(), now, run(), ScheduleRunNotification, SchedulerChanged

### Community 215 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 216 - "session-store-providers.test.ts"
Cohesion: 0.12
Nodes (9): claude(), clearFixture(), copilot(), disk, event(), fixtures, releases, sdkSession() (+1 more)

### Community 217 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 218 - "PromptCards.tsx"
Cohesion: 0.17
Nodes (18): UserInputField, characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question, request, UserInputCard() (+10 more)

### Community 219 - "LiveDictationClient"
Cohesion: 0.26
Nodes (6): DictationClientMessage, cancelled(), errorMessage(), FALLBACK_CODES, LiveDictationClient, LiveDictationStartError

### Community 220 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 221 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 222 - "Receiver"
Cohesion: 0.15
Nodes (10): Anchor, NSPoint, Receiver, Bool, Int, NSEvent, NSPoint, Session (+2 more)

### Community 223 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 224 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 225 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 226 - ".correct"
Cohesion: 0.26
Nodes (7): digest(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 227 - "ActivityDetails.tsx"
Cohesion: 0.21
Nodes (16): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+8 more)

### Community 228 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 229 - "PhoneSystemBrowser"
Cohesion: 0.22
Nodes (12): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, URL, Unavailable, .errorDescription (+4 more)

### Community 230 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 231 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 232 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 233 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 234 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 235 - "DraftArchive"
Cohesion: 0.22
Nodes (12): DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key, URL (+4 more)

### Community 236 - ".login"
Cohesion: 0.29
Nodes (8): Grant, ManagedAuthorization, Server, Bool, HTTPURLResponse, ManagedBrowser, T, URL

### Community 237 - ".webView"
Cohesion: 0.12
Nodes (16): Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+8 more)

### Community 238 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 239 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): KnowledgeRootConfinementConflictError, errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema (+3 more)

### Community 240 - "pipeline.ts"
Cohesion: 0.21
Nodes (16): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+8 more)

### Community 241 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 242 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 243 - "copilot-sdk-client.ts"
Cohesion: 0.23
Nodes (12): COPILOT_SDK_SESSION_DISCOVERY, COPILOT_SDK_SESSION_INTERACTION, copilotSdkClientOptions(), CopilotSdkRuntimeDiagnostic, CopilotSdkRuntimeDiagnosticClient, createCopilotSdkClient(), readCopilotSdkRuntimeDiagnostic(), retireMissingCopilotSdkSession() (+4 more)

### Community 244 - "registerSessionKnowledgeRoutes"
Cohesion: 0.26
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 246 - "closed-sessions.ts"
Cohesion: 0.20
Nodes (13): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), isClosedSessionContext() (+5 more)

### Community 247 - "ProfileError"
Cohesion: 0.13
Nodes (15): LifecycleError, .errorDescription, notRetained, refused, ProfileError, busy, duplicate, .errorDescription (+7 more)

### Community 248 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 249 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 250 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 251 - "knowledge-store.ts"
Cohesion: 0.13
Nodes (10): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, PairingRetirement, parseMetadata() (+2 more)

### Community 252 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 253 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (14): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+6 more)

### Community 254 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 255 - "use-oracle-settings.ts"
Cohesion: 0.24
Nodes (12): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+4 more)

### Community 256 - "pipeline.test.tsx"
Cohesion: 0.20
Nodes (9): components, drawn(), drawnPage(), fixtures, html(), today(), rehypeDocumentHeadings(), remarkSafeBreaks() (+1 more)

### Community 257 - "NSObject"
Cohesion: 0.20
Nodes (9): Coordinator, HubSafari, URL, Void, Coordinator, NSObject, SFSafariViewController, SFSafariViewControllerDelegate (+1 more)

### Community 258 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 259 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 260 - "pending-echo.ts"
Cohesion: 0.26
Nodes (10): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 261 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 262 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 263 - "dreamer-service.test.ts"
Cohesion: 0.15
Nodes (3): DreamerMemoryMetadataRecord, directories, enabledSettings()

### Community 264 - "ManagerSdkEvent"
Cohesion: 0.19
Nodes (8): ManagerSdkEvent, fail(), FakeSession, reply(), session(), start(), startedByOracle(), stopTaskWhileItStartsAWorker()

### Community 265 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 266 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 267 - ".permits"
Cohesion: 0.20
Nodes (7): Bool, Page, WKWebView, .body, LocalSource, NSScrollView, NSViewRepresentable

### Community 268 - "OracleMode"
Cohesion: 0.24
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 269 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 270 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 271 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 272 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 273 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 274 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.18
Nodes (7): processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin()

### Community 275 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 276 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 277 - "AppearancePreferences"
Cohesion: 0.29
Nodes (7): AppearancePreferences, .accent, .avatar, .density, URL, UserDefaults, UUID

### Community 278 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 279 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 281 - "session-knowledge-store.test.ts"
Cohesion: 0.20
Nodes (7): SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 282 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 283 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 284 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 285 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 286 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 287 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 288 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 289 - "push-routes.ts"
Cohesion: 0.20
Nodes (9): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, testNotificationSchema (+1 more)

### Community 290 - "ManagedAccess"
Cohesion: 0.31
Nodes (5): ManagedAccess, Error, Task, URLRequest, URLSession

### Community 291 - "TableCell"
Cohesion: 0.33
Nodes (7): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure

### Community 292 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 293 - "PromptLoopback"
Cohesion: 0.31
Nodes (6): PromptLoopback, Bool, NSXPCConnection, NSXPCListener, Sendable, XPCChecks

### Community 294 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 295 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 296 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 297 - "session-category-store.ts"
Cohesion: 0.39
Nodes (8): Fields, isRecord(), parseState(), validName(), isCollapsedCategoryShows(), isSessionCategoryId(), isSessionCategoryKey(), sessionCategoryNameKey()

### Community 298 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 299 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 300 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 301 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 302 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 303 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 305 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 306 - "KnowledgeTreeMove"
Cohesion: 0.29
Nodes (7): KnowledgeTreeMove, down, end, home, left, right, up

### Community 308 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 309 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 311 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 312 - "manager-automatic.ts"
Cohesion: 0.29
Nodes (5): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, failed, finished

### Community 313 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 314 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 315 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 319 - "manager-tools.test.ts"
Cohesion: 0.33
Nodes (4): claudeModels, computers, copilotModels, interfere()

### Community 320 - "checkPhoneCredentials"
Cohesion: 0.60
Nodes (5): checkedCiphertext(), checkPhoneCredentials(), credential(), provisionPhoneLoginKey(), main()

### Community 322 - "use-foreground-handoff.ts"
Cohesion: 0.47
Nodes (3): foregroundHandoffTimeoutMs, Handoff, useForegroundHandoff()

### Community 323 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 324 - "manager-structured-memory-intent.ts"
Cohesion: 0.50
Nodes (3): hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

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
- **2509 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2504 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4397 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **36 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `KnowledgeBrowser`, `View`, `AdminComputer`, `OracleConversation`, `Hub`, `DraftArchive`, `PhoneModel`, `OraclePose`, `HubSchedule`, `VoiceDraft`, `SentHistoryView`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Why does `PhoneModel` connect `PhoneModel` to `String`, `Workspace`, `Profile`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2509 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `String` be split into smaller, more focused modules?**
  _Cohesion score 0.01615771991856852 - nodes in this community are weakly interconnected._
- **Should `Workspace` be split into smaller, more focused modules?**
  _Cohesion score 0.019887834339948233 - nodes in this community are weakly interconnected._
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
