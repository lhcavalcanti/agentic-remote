# Agentic Remote - Graphify code map

Snapshot: `383f58d32ec21cb867adb89d4371fc48de73e8a5af7437311be4172db10557f3`

Source checkout: `c8779bc5129a8f0a4eef6d817f2178ebdb8af5d0`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1073 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1073 files · ~1,889,868 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16376 nodes · 48167 edges · 389 communities (335 shown, 39 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3666 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- String
- AgentService
- Workspace
- AppWorkspace
- PhoneModel
- View
- api.ts
- SessionStore
- ReadingDocument
- App.tsx
- SessionNavigation.tsx
- AgenticKit
- ProfileSession
- contracts.ts
- app.ts
- SessionDetail
- react
- HubSchedule
- hub-routes.ts
- agent-service.ts
- transcription-service.ts
- claude-agent-service.ts
- oracle-voice-child.ts
- OracleVoiceCoordinator
- ManagedSession
- ManagedAccess
- terminal-session.ts
- .takeInTranscript
- oracle-voice-worker.ts
- push-notification-service.ts
- oracle-voice-routes.ts
- ManagerAssistant.tsx
- HubEvent
- KnowledgeStore
- Data
- V2Accent
- oracle-voice-soak.ts
- SavedFixture
- client.test.ts
- RemoteNodeClient
- notification-center.integration.test.ts
- pwa.ts
- Palette
- ManagerStore
- session-store-providers.test.ts
- background-task-adapter.ts
- SpeechModelId
- Transcript
- ManagerMessage
- UserInputReplyInput
- manager-tools.ts
- dreamer-store.ts
- agentic-remote-promotion-monitor
- ManagerAgent
- CopilotClientLike
- tmux-test-helpers.ts
- Composer.tsx
- tmux-socket-routing.test.ts
- session-resources.ts
- workspace-fixtures.ts
- transcription-models.ts
- SessionAction
- .withFormViewport
- TmuxTerminalSessionController
- session-knowledge-store.ts
- agent-service.test.ts
- oracle-voice-integration.test.ts
- OracleDreamer.tsx
- active-sessions.ts
- ConnectedSweep
- ui-locks.pw.ts
- FakeSessionService
- SessionService
- ProviderSessionService
- KnowledgeBrowser
- parakeet-child.ts
- terminal-session.test.ts
- agentic-remote
- setupWorkspaceFixture
- live-dictation-client.ts
- oracle-voice-benchmark.ts
- PanelLayout
- oracle-task-store.ts
- manager-structured-memory-validation.ts
- ASRAsset
- live-dictation-host.test.ts
- manager-agent.ts
- manager.ts
- session-knowledge-routes.test.ts
- SchedulerStore
- Composer
- use-live-dictation.ts
- V2ButtonStyle
- ReadingScope
- FileView
- live-dictation-session.ts
- notification-classifier.ts
- scheduler-store.ts
- PhoneUITests
- terminal-startup-queue.test.ts
- cli-canary.ts
- transcription-engine-config.ts
- fake-voice.ts
- session-prefetch.ts
- TranscriptSelection
- BrowserLogin
- VoiceDraft
- Desk
- agentic-remote-gate
- dreamer-progress.ts
- DreamerService
- oracle-voice.ts
- parakeet-worker.ts
- HubSignal
- SchedulerDispatcher
- ScheduleForm.tsx
- normalizeKnowledgeRelativePath
- FakeVoiceEngine
- PromptCards.tsx
- VoicePlayback
- schedule-recurrence.ts
- dependencies
- dreamer-planner.ts
- use-oracle-attachments.ts
- shell.ts
- transcription-service.test.ts
- devDependencies
- ParakeetWorker
- ScheduleRun
- DeviceSpeech
- agentic-remote-promotion-setup
- .reveal
- WebWorkspace
- ChatMessage
- shared/settings-profile.ts
- voice-recorder.ts
- manager-proactive-coordinator.ts
- OracleVoiceClient
- TranscriptExcerpt
- manager-proactive-inbox.ts
- oracle-voice-routes.test.ts
- markdown-navigation.ts
- BackgroundTasksDialog.tsx
- ComposerEditor
- TranscriptTextView
- dictation-routes.ts
- sampler.ts
- manager-structured-memory.ts
- speech-model-manager.test.ts
- knowledge-tree.ts
- SentHistoryView
- transport.test.ts
- SessionOrderStore
- oracle-voice-security.test.ts
- transcription-model-routes.test.ts
- DialogFrame.tsx
- live-dictation-host.ts
- oracle-voice-segments.ts
- session-launcher.ts
- KnowledgeRootEditor
- Input
- ScheduleWorktreeService
- client.ts
- src/settings-profile.ts
- HubError
- sign-in-expired.pw.ts
- PreviewFeaturesSettings.test.tsx
- SettingsProfileClient
- capture-workspace.ts
- terminal-form-deadline.test.ts
- use-markdown-document.ts
- TranscriptRowSource
- bottom-notices.pw.ts
- session-patch-browser.ts
- schedules.ts
- .sendInternal
- session-reply-durability.test.ts
- dictation/capture.ts
- use-oracle-conversation.ts
- ASRInventory
- ASRDecoder
- reader.ts
- dictation-routes.test.ts
- host-telemetry.ts
- manager-structured-memory-search.ts
- session-categories.ts
- server/skill-settings.ts
- pipeline.ts
- LocalDocumentRenderer
- mermaid-viewer.pw.ts
- session-directory.ts
- dreamer-service.ts
- workspace-browser.ts
- Graphite
- compilerOptions
- full-gate.test.ts
- .toolHost
- ManagerStructuredMemoryStore
- oracle-voice-config.ts
- session-category-routes.ts
- speech-model-catalog.ts
- V2Controls.swift
- LocalDocumentRenderer
- vite.config.ts
- use-session-categories.ts
- ActivityRow.tsx
- ScheduleProposalCards.tsx
- live-dictation-benchmark.ts
- HostMonitorView.test.tsx
- ManagerSdkClient
- oracle-voice-tickets.ts
- ReadingFiles
- RemoteVoiceClient
- SessionCategoryStore
- user-input-form.ts
- ASRSpeech
- compilerOptions
- session-category-store.test.ts
- HostTelemetrySampler
- Avatar.tsx
- KnowledgeBrowserTree
- LoginIssue
- compilerOptions
- transcript-window.ts
- ManagerProactiveInbox
- OnlineRecognizer
- MessageTime.tsx
- PhoneSystemBrowser
- phone-login.ts
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- ReaderWorkspace
- KnowledgeTreeMove
- EnvironmentValues
- scripts
- dictation.ts
- dreamer-schedule.ts
- oracle-status.test.ts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- copyText
- renderer.test.ts
- BoundedQueue
- KnowledgeContext
- LocalSpeechModel
- FixtureAudio
- session-reorder.pw.ts
- SettingsProfileStore
- connection-record.ts
- phone-login.test.ts
- .webView
- oracle-dock.pw.ts
- session-unread.pw.ts
- LastOpenedSessionStore
- transcriptSelectionChecks
- ASRSession
- fake-vad.ts
- package.json
- session-categories.pw.ts
- oracle-voice-assets.test.ts
- loadPhoneLoginIssuer
- shared/skill-settings.ts
- theme-contrast.test.ts
- closed-sessions.ts
- use-markdown-document.test.tsx
- MermaidDiagram.tsx
- SidebarRows
- OracleAction
- .webView
- NSObject
- Handler
- LargeSessionService
- session-scope.test.ts
- ActivityDetails.tsx
- OracleVoiceClientDependencies
- pending-echo.ts
- document-render.pw.ts
- .oxlintrc.json
- .observe
- manager-proactive-inbox.test.ts
- speech-model-archive.ts
- terminal-send-uncertainty.test.ts
- DictationStatus.tsx
- Pcm16Resampler
- SampleSpeech
- fixture.py
- recently-closed.pw.ts
- dreamer-routes.ts
- schedule-notification-service.ts
- ActivityRow.test.tsx
- html-preview.ts
- Failure
- DeviceLoginVault
- composer_extras_fixture.py
- Receiver
- TabSpeech
- .fetch
- service.ts
- isRecord
- .initialize
- recovery-context.ts
- isWithin
- sent-message.ts
- OracleConversation
- OracleMode
- ProfileError
- connected_fixture.py
- phone_fixture.py
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- FakeSocket
- push-routes.ts
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- checkPhoneCredentials
- promotion-setup-execution.test.ts
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- build-ui-tokens.ts
- release-publication.test.ts
- workspace-browser.test.ts
- OracleVoicePlayback
- session-list-announcements.test.ts
- TranscriptFragment
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- registerHostTelemetryRoutes
- HostTelemetryClock
- manager-structured-memory-performance.test.ts
- manager-tools.test.ts
- DocumentViewControls.tsx
- NSView
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- asr-bundle.sh
- ASRFault
- Composer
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
1. `AppWorkspace()` - 498 edges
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
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `Connection` --references--> `PatchSocket`  [EXTRACTED]
  e2e/session-patch-browser.ts → server/session-patches.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (389 total, 39 thin omitted)

### Community 0 - "String"
Cohesion: 0.02
Nodes (226): OracleFile, Key, AdminChange, .computer, model, owner, reconnect, remove (+218 more)

### Community 1 - "AgentService"
Cohesion: 0.02
Nodes (30): agentMode(), AgentService, isTerminalNotReadyRefusal(), lifecycleRefusal(), permissionTitle(), relaunchRuntime(), removeCopilotSessionFiles(), RuntimeConfigurationError (+22 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (160): Target, .canAdminister, .browserOnly, URLRequest, Bool, Target, .canMarkUnread, Origin (+152 more)

### Community 3 - "AppWorkspace"
Cohesion: 0.02
Nodes (280): terminalSendOptions(), sessionCategoryOf(), submissionReceiptFromError(), clearConversation(), closeSession(), deleteSession(), recoverConversation(), reorderQueuedPrompts() (+272 more)

### Community 4 - "PhoneModel"
Cohesion: 0.01
Nodes (205): PhoneLogin, PhoneLoginBrowser, PhoneLoginKeys, Bool, Key, AdminLayoutNotice, .body, AdminLayoutSheet (+197 more)

### Community 5 - "View"
Cohesion: 0.02
Nodes (213): Binding, dismiss, .supportsHostHistory, Computer, HubSettings, Int, AppearanceChoiceStyle, AppearanceSettings (+205 more)

### Community 6 - "api.ts"
Cohesion: 0.02
Nodes (204): AddKnowledgeRootInput, ManagedSessionMcpServersSnapshot, ManagedSessionSkillsSnapshot, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary (+196 more)

### Community 7 - "SessionStore"
Cohesion: 0.02
Nodes (111): fixture(), restart(), runtimeInfoMatches(), fixture(), connect(), createStore(), enqueue(), fixture() (+103 more)

### Community 8 - "ReadingDocument"
Cohesion: 0.02
Nodes (160): LocalDocument, html, mermaid, AttributedString, Bool, Self, Block, Heading (+152 more)

### Community 9 - "App.tsx"
Cohesion: 0.02
Nodes (166): eventReconnectDelay(), extension(), MAX_SESSION_FILE_BYTES, sessionFileValidationError(), supportedExtensions, supportsSessionFile(), NewSessionBackendSetting, ActivityRowStates (+158 more)

### Community 10 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (152): closedSessionExpiresAt(), compactTokens(), contextSizeLabel(), ContextTier, DEFAULT_COLLAPSED_CATEGORY_SHOWS, DEFAULT_SESSION_PROVIDER, activateSession(), listHistory() (+144 more)

### Community 11 - "AgenticKit"
Cohesion: 0.02
Nodes (82): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, selectedSpeechSource(), LocalSpeechReply (+74 more)

### Community 12 - "ProfileSession"
Cohesion: 0.02
Nodes (112): DevTunnel, .tunnel, PhoneAuthorization, Bool, Date, UInt16, URLRequest, TunnelGrant (+104 more)

### Community 13 - "contracts.ts"
Cohesion: 0.03
Nodes (114): WorkspaceFixtureOptions, activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, conversation (+106 more)

### Community 14 - "app.ts"
Cohesion: 0.02
Nodes (97): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, BrowserTestSessionService, root, serve(), work, runtime() (+89 more)

### Community 15 - "SessionDetail"
Cohesion: 0.04
Nodes (33): AcceptedSdkReply, ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services (+25 more)

### Community 16 - "react"
Cohesion: 0.03
Nodes (94): react, hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+86 more)

### Community 17 - "HubSchedule"
Cohesion: 0.03
Nodes (95): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+87 more)

### Community 18 - "hub-routes.ts"
Cohesion: 0.02
Nodes (124): ClientPresence, PRESENCE_TTL_MS, outdatedNode(), keepEventSocketAlive(), pairedNode(), addComputerSchema, cancelSessionSchema, configureRuntimeSchema (+116 more)

### Community 19 - "agent-service.ts"
Cohesion: 0.03
Nodes (117): ActiveCopilotSessions, complete(), event(), sessionWithLog(), start(), ActivePrompt, activityDetailArguments(), activityDetailFromEvents() (+109 more)

### Community 20 - "transcription-service.ts"
Cohesion: 0.03
Nodes (77): collect(), DelegatedTranscriptionOptions, DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+69 more)

### Community 21 - "claude-agent-service.ts"
Cohesion: 0.02
Nodes (84): AuthStatusRunner, ClaudeQuestion, ClaudeSdk, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+76 more)

### Community 22 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (58): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+50 more)

### Community 23 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (40): AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError, OracleVoiceBackendConnection (+32 more)

### Community 24 - "ManagedSession"
Cohesion: 0.06
Nodes (22): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), fixture(), session(), sessionAtLeastAsNew(), RegisteredComputer (+14 more)

### Community 25 - "ManagedAccess"
Cohesion: 0.04
Nodes (70): LoginVault, AuthenticationMethod, EventAccess, available, awaitingRenewal, refused, Grant, .renewal (+62 more)

### Community 26 - "terminal-session.ts"
Cohesion: 0.03
Nodes (108): terminalEventPermissionPrefix, TerminalNativeApproval, ansiSequence, boxedComposerFrame(), captureTerminal(), compactComposer(), COMPOSER_PLACEHOLDERS, composerContradictsPaste() (+100 more)

### Community 27 - ".takeInTranscript"
Cohesion: 0.04
Nodes (76): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+68 more)

### Community 28 - "oracle-voice-worker.ts"
Cohesion: 0.04
Nodes (46): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+38 more)

### Community 29 - "push-notification-service.ts"
Cohesion: 0.05
Nodes (54): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+46 more)

### Community 30 - "oracle-voice-routes.ts"
Cohesion: 0.05
Nodes (63): ActiveBackendSession, sendNodeVoiceOutput(), limits(), outputBytes(), playbackSequence(), ActiveConversation, availableCapabilities(), backendOutputBytes() (+55 more)

### Community 31 - "ManagerAssistant.tsx"
Cohesion: 0.03
Nodes (78): automaticTurns(), event(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+70 more)

### Community 32 - "HubEvent"
Cohesion: 0.04
Nodes (52): ComputerManagerEvents, nextVoiceControl(), HubEventSource, Client, apps, directories, FakeManager, fixture() (+44 more)

### Community 33 - "KnowledgeStore"
Cohesion: 0.04
Nodes (59): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+51 more)

### Community 34 - "Data"
Cohesion: 0.04
Nodes (62): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+54 more)

### Community 35 - "V2Accent"
Cohesion: 0.03
Nodes (72): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+64 more)

### Community 36 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (37): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+29 more)

### Community 37 - "SavedFixture"
Cohesion: 0.06
Nodes (59): .loginWarning, .loginWarning, attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault (+51 more)

### Community 38 - "client.test.ts"
Cohesion: 0.04
Nodes (31): HUB_SIGN_IN_EXPIRED_MESSAGE, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl (+23 more)

### Community 39 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (26): RemoteResync, RemoteSessionRead, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, RemoteNodeClient (+18 more)

### Community 40 - "notification-center.integration.test.ts"
Cohesion: 0.04
Nodes (52): center(), directories, directory(), hub(), now, runtimes, trusted, NotificationCenterService (+44 more)

### Community 41 - "pwa.ts"
Cohesion: 0.05
Nodes (79): PushDeviceSummary, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, SubmissionError, SubmissionReceipt, claimPushDevice(), deletePushSubscription(), enrollPushDevice() (+71 more)

### Community 42 - "Palette"
Cohesion: 0.03
Nodes (82): CategoryMenu, .body, .categories, .p, .space, Bool, ChatStatusView, .body (+74 more)

### Community 43 - "ManagerStore"
Cohesion: 0.05
Nodes (32): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+24 more)

### Community 44 - "session-store-providers.test.ts"
Cohesion: 0.04
Nodes (42): CopilotSessionLike, CopilotTasksApi, acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery(), preflight() (+34 more)

### Community 45 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (78): sessionLog(), addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, backgroundTasksFromEvents() (+70 more)

### Community 46 - "SpeechModelId"
Cohesion: 0.05
Nodes (46): VoiceArchiveExtraction, SpeechModelAsset, SpeechModelLocation, choiceSchema, readSpeechModelChoice(), SpeechModelChoice, speechModelChoiceFile(), roots (+38 more)

### Community 47 - "Transcript"
Cohesion: 0.03
Nodes (66): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, ReadingRow (+58 more)

### Community 48 - "ManagerMessage"
Cohesion: 0.04
Nodes (31): FakeManager, FakeVoiceState, DreamerServiceOptions, directories, enabledSettings(), ProactiveManager, FakeAgent, confirmationSchema (+23 more)

### Community 49 - "UserInputReplyInput"
Cohesion: 0.05
Nodes (25): foregroundTurnOpen(), isForegroundLifecycleEvent(), isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), recoveredPermissionTitle(), rootProcessStart(), terminalAnswerRefused() (+17 more)

### Community 50 - "manager-tools.ts"
Cohesion: 0.05
Nodes (44): DreamerMemoryMetadataRecord, APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools() (+36 more)

### Community 51 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (46): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+38 more)

### Community 52 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 53 - "ManagerAgent"
Cohesion: 0.07
Nodes (15): automaticPayload(), checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), capturePrompt() (+7 more)

### Community 54 - "CopilotClientLike"
Cohesion: 0.03
Nodes (53): CopilotClientLike, directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services (+45 more)

### Community 55 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (65): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+57 more)

### Community 56 - "Composer.tsx"
Cohesion: 0.05
Nodes (44): families, modelFamily, shortModelName(), repositoryModels, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason() (+36 more)

### Community 57 - "tmux-socket-routing.test.ts"
Cohesion: 0.05
Nodes (52): listSocketPanePids(), listTmuxPanePids(), listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoots, Fixture, sandboxMenu (+44 more)

### Community 58 - "session-resources.ts"
Cohesion: 0.08
Nodes (49): ActiveClaudeQuery, ClaudeResources, releases, session, snapshot, claudeMcp(), claudeSkillNames(), copilotMcp (+41 more)

### Community 59 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (52): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+44 more)

### Community 60 - "transcription-models.ts"
Cohesion: 0.05
Nodes (61): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, managementFailureSchema, monthYear (+53 more)

### Community 61 - "SessionAction"
Cohesion: 0.04
Nodes (56): PreviousSession, .id, Session, .queueSize, .retained, SessionControls, .active, .canChangeRuntime (+48 more)

### Community 62 - ".withFormViewport"
Cohesion: 0.07
Nodes (61): activeBottomFrame(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), containsCopiedInteractiveFrame(), desktopInstallPromptIdentity(), findTerminalWrappedText(), FormReplyDeadlineError (+53 more)

### Community 63 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (32): afterExit(), awaitingRelaunch(), configuredRuntime(), copilotCommand(), endProbeSession(), formReplyExpired(), formReplyRefused(), inactivePermission() (+24 more)

### Community 64 - "session-knowledge-store.ts"
Cohesion: 0.06
Nodes (39): bindingKey(), bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, nextBindingRevision(), PairingPolicy, PairingRecord (+31 more)

### Community 65 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (37): deliver(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents() (+29 more)

### Community 66 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (35): make(), apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions (+27 more)

### Community 67 - "OracleDreamer.tsx"
Cohesion: 0.06
Nodes (54): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), parseSubmissionReceipt(), hubSnapshotRequest(), probeHubConnection(), responseError(), unanswered(), causeFromError() (+46 more)

### Community 68 - "active-sessions.ts"
Cohesion: 0.06
Nodes (49): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveProcesses(), getBootTimeMs(), getClockTicks(), groupLockCandidates() (+41 more)

### Community 69 - "ConnectedSweep"
Cohesion: 0.11
Nodes (27): ConnectedSweep, .endpoint, EnvironmentValues, .previewPaneVisible, NarrowComposer, .body, PreviewPanel, .canBecomeKey (+19 more)

### Community 70 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (42): scale, { values }, startFixtureFrontend(), fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget (+34 more)

### Community 71 - "FakeSessionService"
Cohesion: 0.04
Nodes (11): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+3 more)

### Community 72 - "SessionService"
Cohesion: 0.05
Nodes (15): nodeVoiceCapabilities(), registerNodeRoutes(), apps, directories, hookApp(), jsonText(), largeCall, largeCallOutput (+7 more)

### Community 73 - "ProviderSessionService"
Cohesion: 0.06
Nodes (3): updateComputerForLaunchIdentity(), owns(), ProviderSessionService

### Community 74 - "KnowledgeBrowser"
Cohesion: 0.08
Nodes (34): DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor, .branches (+26 more)

### Community 75 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (42): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+34 more)

### Community 76 - "terminal-session.test.ts"
Cohesion: 0.04
Nodes (52): BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained, exec (+44 more)

### Community 77 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 78 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (32): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+24 more)

### Community 79 - "live-dictation-client.ts"
Cohesion: 0.06
Nodes (24): Inbox, PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_PROTOCOL, DictationClientMessage, DictationServerMessage (+16 more)

### Community 80 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (47): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), benchmarkGroup(), BenchmarkMetric, BenchmarkProfile, buildConfig() (+39 more)

### Community 81 - "PanelLayout"
Cohesion: 0.06
Nodes (44): Edge, reader, sidebar, Geometry, Mode, docked, expanded, hidden (+36 more)

### Community 82 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (39): setup(), attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp() (+31 more)

### Community 83 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 84 - "ASRAsset"
Cohesion: 0.07
Nodes (38): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+30 more)

### Community 85 - "live-dictation-host.test.ts"
Cohesion: 0.06
Nodes (28): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BlockingStartEngine, FakeEngine, spoken(), LiveDictationEngineState (+20 more)

### Community 86 - "manager-agent.ts"
Cohesion: 0.07
Nodes (48): DreamerProgressEntry, DreamerProgressView, discover(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkSessionConfig, messagePriority() (+40 more)

### Community 87 - "manager.ts"
Cohesion: 0.06
Nodes (43): CreationRuntime, ManagerState, trusted, SessionLaunchInput, RelaunchRuntime, AgentMode, AgentProvider, RuntimeReasoningEffort (+35 more)

### Community 88 - "session-knowledge-routes.test.ts"
Cohesion: 0.05
Nodes (23): stopActiveCopilotSession(), SessionMetadataLookup, ComputerRegistry, directories, remoteSnapshotFixture(), NodeIdentityStore, directories, disk (+15 more)

### Community 89 - "SchedulerStore"
Cohesion: 0.10
Nodes (12): fixture(), pairingGeneration(), session(), deferUnboundWorktree(), encodeState(), failure(), SchedulerStore, snapshotDigest() (+4 more)

### Community 90 - "Composer"
Cohesion: 0.05
Nodes (45): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+37 more)

### Community 91 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (31): WorkspaceFixtureState, DictationCapabilities, caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp() (+23 more)

### Community 92 - "V2ButtonStyle"
Cohesion: 0.06
Nodes (40): Additional, Error, .editor, ConnectionOffers, .body, HubWebView, .body, .body (+32 more)

### Community 93 - "ReadingScope"
Cohesion: 0.10
Nodes (30): absoluteFolder(), CatalogSelection, KnowledgeCatalogKey, KnowledgeChoice, folder, saved, unlink, KnowledgeRoot (+22 more)

### Community 94 - "FileView"
Cohesion: 0.05
Nodes (43): .pages, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+35 more)

### Community 95 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 96 - "notification-classifier.ts"
Cohesion: 0.08
Nodes (37): computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed(), classifyHostNotification() (+29 more)

### Community 97 - "scheduler-store.ts"
Cohesion: 0.06
Nodes (39): proposalInput, NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, occurrenceKey(), pairingMetadata (+31 more)

### Community 98 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 99 - "terminal-startup-queue.test.ts"
Cohesion: 0.06
Nodes (41): findActiveCopilotSessions(), appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes (+33 more)

### Community 100 - "cli-canary.ts"
Cohesion: 0.07
Nodes (30): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+22 more)

### Community 101 - "transcription-engine-config.ts"
Cohesion: 0.08
Nodes (42): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, RECOGNIZER_FILES (+34 more)

### Community 102 - "fake-voice.ts"
Cohesion: 0.07
Nodes (9): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance, startFixtureServer() (+1 more)

### Community 103 - "session-prefetch.ts"
Cohesion: 0.07
Nodes (35): TRANSCRIPT_CARRIED_LIMIT, browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS (+27 more)

### Community 104 - "TranscriptSelection"
Cohesion: 0.07
Nodes (29): SessionValue, id, path, title, SessionValueActions, .body, FocusState, MainActor (+21 more)

### Community 105 - "BrowserLogin"
Cohesion: 0.08
Nodes (30): LoginBrowserPicker, .body, AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error (+22 more)

### Community 106 - "VoiceDraft"
Cohesion: 0.11
Nodes (28): AnyObject, LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+20 more)

### Community 107 - "Desk"
Cohesion: 0.06
Nodes (38): .body, Desk, .backgroundPreview, .browserURL, .count, .edge, .guided, .knowledgeShown (+30 more)

### Community 108 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 109 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 110 - "DreamerService"
Cohesion: 0.13
Nodes (13): digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), safeRunError(), unavailableSnapshot(), DreamerRunClaim (+5 more)

### Community 111 - "oracle-voice.ts"
Cohesion: 0.09
Nodes (36): capabilities, closeServers, exactArrayBuffer(), sockets, startFields, VoiceNode, decodeVoiceAudioFrame(), encodeVoiceAudioFrame() (+28 more)

### Community 112 - "parakeet-worker.ts"
Cohesion: 0.07
Nodes (23): InstantChild, ParakeetChildOptions, ChildHandle, PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetWorkerDependencies, ParakeetWorkerOptions, ParakeetChildMessage (+15 more)

### Community 113 - "HubSignal"
Cohesion: 0.06
Nodes (36): EventFeed, HubSignal, catalog, opened, oracle, roster, tail, tasks (+28 more)

### Community 114 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 115 - "ScheduleForm.tsx"
Cohesion: 0.10
Nodes (33): scheduleProposalSummary(), getProviderRuntimeOptions(), listDirectories(), AddKnowledgeRootDialog(), browse(), FolderPicker(), browse(), editableSchedule() (+25 more)

### Community 116 - "normalizeKnowledgeRelativePath"
Cohesion: 0.09
Nodes (29): knowledgeFileSchema, knowledgeRelativePathSchema, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath(), slashPath() (+21 more)

### Community 117 - "FakeVoiceEngine"
Cohesion: 0.08
Nodes (16): voiceBackend(), FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine (+8 more)

### Community 118 - "PromptCards.tsx"
Cohesion: 0.08
Nodes (32): PLAN_FEEDBACK_LIMIT, UserInputField, hasReviewablePlanMarkdown(), parser, externalLinkProps(), MarkdownLink(), markdownLinks, newTab (+24 more)

### Community 119 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 120 - "schedule-recurrence.ts"
Cohesion: 0.10
Nodes (38): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+30 more)

### Community 121 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 122 - "dreamer-planner.ts"
Cohesion: 0.09
Nodes (35): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+27 more)

### Community 123 - "use-oracle-attachments.ts"
Cohesion: 0.11
Nodes (27): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+19 more)

### Community 124 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 125 - "transcription-service.test.ts"
Cohesion: 0.08
Nodes (26): batchText(), joinChunkTexts(), meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS, ParakeetDecoder, ParakeetSpeechEngine, pcm16WavToFloat32(), splitForDecode() (+18 more)

### Community 126 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 127 - "ParakeetWorker"
Cohesion: 0.12
Nodes (14): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+6 more)

### Community 128 - "ScheduleRun"
Cohesion: 0.15
Nodes (14): LaunchPrimitives, provenance(), recordScheduleProvenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, ScheduleLauncher (+6 more)

### Community 129 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 130 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 131 - ".reveal"
Cohesion: 0.08
Nodes (14): AppDelegate, Focus, oracle, search, session, side, transcript, NSMenu (+6 more)

### Community 132 - "WebWorkspace"
Cohesion: 0.09
Nodes (24): Destination, allow, confirm, deny, Bool, Error, Key, MainActor (+16 more)

### Community 133 - "ChatMessage"
Cohesion: 0.09
Nodes (29): TranscriptBuilder, ChatMessage, TranscriptWindow, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout (+21 more)

### Community 134 - "shared/settings-profile.ts"
Cohesion: 0.08
Nodes (33): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+25 more)

### Community 135 - "voice-recorder.ts"
Cohesion: 0.10
Nodes (23): DICTATION_OWNER_CHANGED_MESSAGE, getTranscriptionOwner(), keepAwake(), letGo(), locks, request(), returned(), useKeepAwake() (+15 more)

### Community 136 - "manager-proactive-coordinator.ts"
Cohesion: 0.13
Nodes (10): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, directories, fixture() (+2 more)

### Community 137 - "OracleVoiceClient"
Cohesion: 0.17
Nodes (3): closeReason(), OracleVoiceClient, playbackClientError()

### Community 138 - "TranscriptExcerpt"
Cohesion: 0.16
Nodes (18): KnowledgeRoot, exact(), Frozen, .fields, Point, Int, NSRange, TranscriptExcerpt (+10 more)

### Community 139 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 140 - "oracle-voice-routes.test.ts"
Cohesion: 0.07
Nodes (13): OracleVoiceManager, GatedVoiceEngineFactory, ObservedLocalVoiceBackend, openApps, openSockets, RouteManager, RouteVoiceBackend, runtime() (+5 more)

### Community 141 - "markdown-navigation.ts"
Cohesion: 0.11
Nodes (31): focusLeftWithReader(), followMarkdownLink(), KnowledgeReader(), MarkdownImage(), missingDocumentFragment(), WorkspaceDialog(), moveHere(), navigateDocument() (+23 more)

### Community 142 - "BackgroundTasksDialog.tsx"
Cohesion: 0.11
Nodes (28): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+20 more)

### Community 143 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 144 - "TranscriptTextView"
Cohesion: 0.14
Nodes (12): Any, Bool, Int, NSEvent, NSPoint, NSRange, NSScrollView, URL (+4 more)

### Community 145 - "dictation-routes.ts"
Cohesion: 0.15
Nodes (14): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+6 more)

### Community 146 - "sampler.ts"
Cohesion: 0.11
Nodes (29): counter(), counterDelta(), CpuCounters, cpuUtilization(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+21 more)

### Community 147 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (28): ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryStoreOptions, open(), openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS (+20 more)

### Community 148 - "speech-model-manager.test.ts"
Cohesion: 0.10
Nodes (15): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, speechModelPaths, SpeechWorker, SwitchableSpeechWorker, dataDirectory() (+7 more)

### Community 149 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain(), loadKnowledgeFolder() (+23 more)

### Community 150 - "SentHistoryView"
Cohesion: 0.11
Nodes (23): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+15 more)

### Community 151 - "transport.test.ts"
Cohesion: 0.09
Nodes (20): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit() (+12 more)

### Community 152 - "SessionOrderStore"
Cohesion: 0.15
Nodes (14): categories(), stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey() (+6 more)

### Community 153 - "oracle-voice-security.test.ts"
Cohesion: 0.08
Nodes (20): FakeVoiceEngineCall, SocketMessage, apps, config, configFixture(), connect(), Inbox, issueTicket() (+12 more)

### Community 154 - "transcription-model-routes.test.ts"
Cohesion: 0.09
Nodes (18): performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode() (+10 more)

### Community 155 - "DialogFrame.tsx"
Cohesion: 0.10
Nodes (24): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+16 more)

### Community 156 - "live-dictation-host.ts"
Cohesion: 0.15
Nodes (13): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+5 more)

### Community 157 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 158 - "session-launcher.ts"
Cohesion: 0.09
Nodes (14): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLauncherOptions (+6 more)

### Community 159 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (26): knowledgePath(), Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor (+18 more)

### Community 160 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 161 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 162 - "client.ts"
Cohesion: 0.11
Nodes (19): ORACLE_VOICE_CONNECTION_TIMEOUT_MS, captureClientError(), clientError(), closeError(), isCapabilities(), isRecord(), isTicket(), OracleVoiceCapture (+11 more)

### Community 163 - "src/settings-profile.ts"
Cohesion: 0.10
Nodes (25): isSettingsDeviceId(), isSettingsRevision(), NewSessionRuntime, SETTINGS_MAX_COMPUTERS, SettingsChange, SettingsProfileKey, SettingsProfileValues, SettingsUpdateResult (+17 more)

### Community 164 - "HubError"
Cohesion: 0.07
Nodes (30): HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable, invalidAttachment (+22 more)

### Community 165 - "sign-in-expired.pw.ts"
Cohesion: 0.10
Nodes (17): Metrics, CGFloat, CGRect, CGSize, ProposedViewSize, Subviews, TableGrid, CGRect (+9 more)

### Community 166 - "PreviewFeaturesSettings.test.tsx"
Cohesion: 0.13
Nodes (17): SettingsProfileState, applySettingsChanges(), applySettingsImport(), isSettingsProfileKey(), SettingsProfileRecord, SettingsRequestError, sizeChecked(), validateSettingsChanges() (+9 more)

### Community 167 - "SettingsProfileClient"
Cohesion: 0.16
Nodes (7): sameSettingValue(), SettingsProfileSnapshot, errorText(), isRefusal(), samePending(), SettingsProfileClient, SettingsProfileTransport

### Community 168 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 169 - "terminal-form-deadline.test.ts"
Cohesion: 0.08
Nodes (16): question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+8 more)

### Community 170 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 171 - "TranscriptRowSource"
Cohesion: 0.13
Nodes (17): Details, Bool, Set, TranscriptBlockID, TranscriptCall, member, primary, summary (+9 more)

### Community 172 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 173 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+18 more)

### Community 174 - "schedules.ts"
Cohesion: 0.11
Nodes (25): CLAUDE_SCHEDULE_UNAVAILABLE_REASON, DEFAULT_SCHEDULE_TIMEZONE, identifier, SCHEDULE_DELETED_SESSION_REASON, SCHEDULE_PROMPT_MAX_LENGTH, scheduleAbandonSchema, scheduleActionSchema, scheduleArchivedSchema (+17 more)

### Community 175 - ".sendInternal"
Cohesion: 0.17
Nodes (21): startAgentAfterClear(), backgroundShellsAllow(), busyRowStatus(), captureForReplacement(), capturePane(), composerHoldsText(), composerText(), idleButForBackgroundShells() (+13 more)

### Community 176 - "session-reply-durability.test.ts"
Cohesion: 0.11
Nodes (21): AdmittedSend, answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), clearedAnswerFixture() (+13 more)

### Community 177 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 178 - "use-oracle-conversation.ts"
Cohesion: 0.12
Nodes (13): getOracleVoiceCapabilities(), OracleVoiceClientOptions, OracleVoiceTranscriptEvent, OracleVoiceUiState, OracleConversation, OracleConversationState, availableCapability, defaults (+5 more)

### Community 179 - "ASRInventory"
Cohesion: 0.11
Nodes (19): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+11 more)

### Community 180 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 181 - "reader.ts"
Cohesion: 0.13
Nodes (20): hubOptions(), prefixes, session, trusted, untrusted, detectWsl(), parseDataMount(), createLinuxHostTelemetryReader() (+12 more)

### Community 182 - "dictation-routes.test.ts"
Cohesion: 0.09
Nodes (17): apps, connect(), open(), other, pair(), requestJson(), roots, Runtime (+9 more)

### Community 183 - "host-telemetry.ts"
Cohesion: 0.11
Nodes (23): HostRequest, HOST_TELEMETRY_MAX_VIEWERS, aggregate, DiskSpaceSchema, HOST_TELEMETRY_INVALID_CLOSE_CODE, HOST_TELEMETRY_INVALID_CODE, HOST_TELEMETRY_MAX_LIVE_SAMPLES, HostHistorySchema (+15 more)

### Community 184 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord(), ManagerStructuredMemoryFormattedContext (+15 more)

### Community 185 - "session-categories.ts"
Cohesion: 0.17
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 186 - "server/skill-settings.ts"
Cohesion: 0.16
Nodes (17): frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token, readBounded(), revision() (+9 more)

### Community 187 - "pipeline.ts"
Cohesion: 0.13
Nodes (23): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+15 more)

### Community 188 - "LocalDocumentRenderer"
Cohesion: 0.12
Nodes (16): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, CGSize, Never, NSEvent (+8 more)

### Community 189 - "mermaid-viewer.pw.ts"
Cohesion: 0.10
Nodes (18): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+10 more)

### Community 190 - "session-directory.ts"
Cohesion: 0.17
Nodes (19): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+11 more)

### Community 191 - "dreamer-service.ts"
Cohesion: 0.14
Nodes (17): DreamerPlanDraft, DreamerPlannerInput, boundedText(), DreamerFollowUp, DreamerPlannerExecutionInput, uniqueSessionRefs(), DREAMER_PROGRESS_REFRESH_MS, DreamerPlanItemSource (+9 more)

### Community 192 - "workspace-browser.ts"
Cohesion: 0.18
Nodes (24): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+16 more)

### Community 193 - "Graphite"
Cohesion: 0.09
Nodes (24): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+16 more)

### Community 194 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 195 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 196 - ".toolHost"
Cohesion: 0.13
Nodes (4): ManagerHub, hasExplicitStructuredMemoryIntent(), memoryObject, StructuredMemoryMutationOperation

### Community 197 - "ManagerStructuredMemoryStore"
Cohesion: 0.22
Nodes (7): digest(), ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 198 - "oracle-voice-config.ts"
Cohesion: 0.14
Nodes (21): boundedInteger(), canonicalPath(), espeakDataDirectory(), ExternalPiperVoiceConfig, isInside(), isRecord(), nonNegativeInteger(), optionalValue() (+13 more)

### Community 199 - "session-category-routes.ts"
Cohesion: 0.10
Nodes (16): createSchema, deleteSchema, keys(), moveSchema, name, paramsSchema, parse(), registerSessionCategoryRoutes() (+8 more)

### Community 200 - "speech-model-catalog.ts"
Cohesion: 0.13
Nodes (16): clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels, realpathOrSelf(), sameDirectory(), SpeechModelInstallation (+8 more)

### Community 201 - "V2Controls.swift"
Cohesion: 0.15
Nodes (15): Bool, Configuration, Content, View, Void, V2Confirmation, .body, V2Field (+7 more)

### Community 202 - "LocalDocumentRenderer"
Cohesion: 0.15
Nodes (13): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Never, Task (+5 more)

### Community 203 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 204 - "use-session-categories.ts"
Cohesion: 0.14
Nodes (21): CategoryState, CollapsedCategoryShows, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange(), sessionRefs() (+13 more)

### Community 205 - "ActivityRow.tsx"
Cohesion: 0.22
Nodes (17): TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText() (+9 more)

### Community 206 - "ScheduleProposalCards.tsx"
Cohesion: 0.17
Nodes (20): getSchedule(), listScheduleProposals(), resolveScheduleProposal(), days, labels, proposalChanges(), proposalConsequence(), proposalSchedule (+12 more)

### Community 207 - "live-dictation-benchmark.ts"
Cohesion: 0.16
Nodes (15): Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions, pairBenchmarkNode() (+7 more)

### Community 208 - "HostMonitorView.test.tsx"
Cohesion: 0.16
Nodes (19): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+11 more)

### Community 209 - "ManagerSdkClient"
Cohesion: 0.10
Nodes (8): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, fail(), FakeClient, FakeSdk, FakeSession, reply()

### Community 210 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 211 - "ReadingFiles"
Cohesion: 0.16
Nodes (14): ReadingFiles, .body, .canEdit, .current, .linked, .online, .p, .path (+6 more)

### Community 212 - "RemoteVoiceClient"
Cohesion: 0.23
Nodes (7): VoiceBackendDisconnectCause, closeReason(), remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient, RemoteVoiceDisconnectError, sendSocket()

### Community 213 - "SessionCategoryStore"
Cohesion: 0.25
Nodes (6): members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 214 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 215 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 216 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 217 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 218 - "HostTelemetrySampler"
Cohesion: 0.15
Nodes (4): HostTelemetrySampler, makeSampler(), HostMinuteAggregate, HostSample

### Community 219 - "Avatar.tsx"
Cohesion: 0.12
Nodes (15): MessageRole, Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+7 more)

### Community 220 - "KnowledgeBrowserTree"
Cohesion: 0.17
Nodes (13): KnowledgeTreeRow, .id, Int, KnowledgeBrowserTree, .body, .current, .p, Bool (+5 more)

### Community 221 - "LoginIssue"
Cohesion: 0.10
Nodes (20): LoginIssue, access, accountChanged, browser, cancelled, connection, deviceLogin, .errorDescription (+12 more)

### Community 222 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 223 - "transcript-window.ts"
Cohesion: 0.22
Nodes (11): carriedBefore(), pageTranscript(), pageWholeSession(), row(), transcriptMoved(), transcriptOf(), TranscriptPage, TranscriptPageQuery (+3 more)

### Community 224 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 225 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 226 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 227 - "PhoneSystemBrowser"
Cohesion: 0.20
Nodes (13): Pending, PhoneSystemBrowser, CheckedContinuation, Error, Int, Result, URL, Unavailable (+5 more)

### Community 228 - "phone-login.ts"
Cohesion: 0.11
Nodes (14): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+6 more)

### Community 229 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 230 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 231 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 232 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 233 - "KnowledgeTreeMove"
Cohesion: 0.12
Nodes (15): Directory.Item, .directory, KnowledgeBranch, KnowledgeTree, KnowledgeTreeMove, down, end, home (+7 more)

### Community 234 - "EnvironmentValues"
Cohesion: 0.14
Nodes (13): AppearanceScope, EnvironmentValues, .appearanceValues, .v2Avatar, .v2Density, .v2Scheme, ColorScheme, Content (+5 more)

### Community 235 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 236 - "dictation.ts"
Cohesion: 0.24
Nodes (14): rawText(), boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_MAX_CLIENT_MESSAGE_BYTES, DICTATION_MAX_TEXT_BYTES, DictationProtocolError, ERROR_CODES, exceedsUtf8Bytes() (+6 more)

### Community 237 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 238 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 239 - "phone-login-issuer.ts"
Cohesion: 0.14
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), denyOnly, Liveness (+8 more)

### Community 240 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 241 - "copyText"
Cohesion: 0.18
Nodes (14): CopyTextButton(), copy(), copyText(), copyWithSelection(), MermaidPanel(), copy(), naturalSize(), AttachmentChip() (+6 more)

### Community 242 - "renderer.test.ts"
Cohesion: 0.15
Nodes (9): render, scope, createWorkerRenderer(), RendererWorker, synchronousRenderer, FakeWorker, startWorkers(), handleRenderRequest() (+1 more)

### Community 243 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 244 - "KnowledgeContext"
Cohesion: 0.15
Nodes (9): KnowledgeBookmarks, .bookmark, KnowledgeContext, KnowledgePosition, Session, Bool, Target, UserDefaults (+1 more)

### Community 245 - "LocalSpeechModel"
Cohesion: 0.14
Nodes (10): LocalSpeechModel, downloading, installed, missing, unsupported, NoAudio, .level, Float (+2 more)

### Community 246 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 247 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 248 - "SettingsProfileStore"
Cohesion: 0.21
Nodes (7): initializeAudioOwners(), LegacyAudioOwners, profile(), profileStore(), SettingsProfileStore, directories, store()

### Community 249 - "connection-record.ts"
Cohesion: 0.20
Nodes (11): dropSchema, registerConnectionDropRoute(), apps, route(), CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause (+3 more)

### Community 250 - "phone-login.test.ts"
Cohesion: 0.15
Nodes (11): PhoneLoginLiveness, PhoneLoginTrace, registerPhoneLogin(), seal(), tagged(), fixture(), keyPair(), point() (+3 more)

### Community 251 - ".webView"
Cohesion: 0.12
Nodes (15): Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 252 - "oracle-dock.pw.ts"
Cohesion: 0.15
Nodes (6): dreamerWithTasks, firstVisibleMessage(), launch(), longConversation(), phoneRoundTrip(), oracleLauncher()

### Community 253 - "session-unread.pw.ts"
Cohesion: 0.14
Nodes (8): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks

### Community 254 - "LastOpenedSessionStore"
Cohesion: 0.24
Nodes (9): lastOpenedStore(), isId(), isRecord(), LastOpenedSessionStore, parseRecord(), directories, folder(), store() (+1 more)

### Community 255 - "transcriptSelectionChecks"
Cohesion: 0.26
Nodes (12): CGRect, TranscriptAutoscroll, base(), key(), live(), messages(), same(), select() (+4 more)

### Community 256 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 257 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 258 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 259 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 260 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 261 - "loadPhoneLoginIssuer"
Cohesion: 0.33
Nodes (15): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+7 more)

### Community 262 - "shared/skill-settings.ts"
Cohesion: 0.23
Nodes (8): registerSkillSettingsRoutes(), SkillSettingsTarget, skillFrontmatterNameSchema, skillNameSchema, skillSettingsSchema, SkillSettingsSnapshot, SkillToggle, skillToggleSchema

### Community 263 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 264 - "closed-sessions.ts"
Cohesion: 0.21
Nodes (12): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), markdown (+4 more)

### Community 265 - "use-markdown-document.test.tsx"
Cohesion: 0.19
Nodes (6): DocumentRenderEvent, RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, components, show()

### Community 266 - "MermaidDiagram.tsx"
Cohesion: 0.25
Nodes (14): claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing, ExpandedMermaid(), hideMermaidTooltips(), keepTooltipInView(), measuringContainer() (+6 more)

### Community 267 - "SidebarRows"
Cohesion: 0.22
Nodes (12): .remaining, Group, .id, Lane, .id, SidebarRows, Bool, Category (+4 more)

### Community 268 - "OracleAction"
Cohesion: 0.21
Nodes (9): OracleAction, backend, confirm, edit, remove, Bool, OracleQueueDraft, Self (+1 more)

### Community 269 - ".webView"
Cohesion: 0.14
Nodes (13): Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy, WKNavigationResponse (+5 more)

### Community 270 - "NSObject"
Cohesion: 0.20
Nodes (9): Coordinator, HubSafari, URL, Void, Coordinator, NSObject, SFSafariViewController, SFSafariViewControllerDelegate (+1 more)

### Community 271 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 273 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 274 - "ActivityDetails.tsx"
Cohesion: 0.32
Nodes (12): activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail(), peekActivityDetail() (+4 more)

### Community 275 - "OracleVoiceClientDependencies"
Cohesion: 0.18
Nodes (3): OracleVoiceClientDependencies, FakePlayback, VoicePlaybackOptions

### Community 276 - "pending-echo.ts"
Cohesion: 0.25
Nodes (10): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap(), retainPendingEchoes() (+2 more)

### Community 278 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 279 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 280 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 281 - "speech-model-archive.ts"
Cohesion: 0.24
Nodes (9): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+1 more)

### Community 282 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.17
Nodes (8): composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin()

### Community 283 - "DictationStatus.tsx"
Cohesion: 0.26
Nodes (9): ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), createListeningLevelSource(), createPcmLevelMeter(), ListeningLevelSource, ListeningVisual(), meterPath() (+1 more)

### Community 284 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 285 - "SampleSpeech"
Cohesion: 0.21
Nodes (4): SampleSpeech, Float, Locale, MainActor

### Community 286 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 287 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 288 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 290 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 291 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 292 - "Failure"
Cohesion: 0.18
Nodes (11): LifecycleError, .errorDescription, notRetained, refused, Failure, .errorDescription, existing, invalidIssuer (+3 more)

### Community 293 - "DeviceLoginVault"
Cohesion: 0.42
Nodes (5): DeviceLoginVault, Any, Bool, URL, UUID

### Community 294 - "composer_extras_fixture.py"
Cohesion: 0.22
Nodes (9): CGRect, .body, .fill, .body, check_statusline_route(), Synthetic, read-only loopback history and native composer routing checks., rows(), run() (+1 more)

### Community 295 - "Receiver"
Cohesion: 0.29
Nodes (6): Receiver, Bool, Int, NSEvent, Session, WorkspaceNumberKeys

### Community 296 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 297 - ".fetch"
Cohesion: 0.36
Nodes (7): Flight, Reply, Any, CheckedContinuation, Error, Int, Result

### Community 298 - "service.ts"
Cohesion: 0.27
Nodes (6): HOST_ALERT_POLL_INTERVAL_MS, HOST_PROCESSES_INTERVAL_MS, hostTelemetryError(), HostTelemetryService, HostTelemetryTarget, HostProcesses

### Community 299 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 300 - ".initialize"
Cohesion: 0.27
Nodes (3): isMissing(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError

### Community 301 - "recovery-context.ts"
Cohesion: 0.25
Nodes (9): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, message(), withinBytes(), sendLikeTheApp() (+1 more)

### Community 302 - "isWithin"
Cohesion: 0.31
Nodes (8): isWithin(), createSessionForkWorktree(), execute, execute, unavailable(), ValidateDirectory, builtinSkillDirectories(), newestStableFirst()

### Community 303 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 304 - "OracleConversation"
Cohesion: 0.27
Nodes (5): LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 305 - "OracleMode"
Cohesion: 0.31
Nodes (6): OracleMode, .delegate, Bool, URL, UserDefaults, UUID

### Community 306 - "ProfileError"
Cohesion: 0.20
Nodes (10): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+2 more)

### Community 307 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 308 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 309 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 310 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 311 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 313 - "push-routes.ts"
Cohesion: 0.20
Nodes (9): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, testNotificationSchema (+1 more)

### Community 314 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 315 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 316 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 317 - "checkPhoneCredentials"
Cohesion: 0.42
Nodes (8): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), credential(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), main()

### Community 318 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 319 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 320 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 321 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 322 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 323 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 324 - "workspace-browser.test.ts"
Cohesion: 0.25
Nodes (3): directories, readdirWithFileTypes, swapAfterDiscovery()

### Community 326 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 327 - "TranscriptFragment"
Cohesion: 0.38
Nodes (4): EnvironmentValues, .transcriptFragment, Self, TranscriptFragment

### Community 328 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 330 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 331 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 334 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.38
Nodes (4): benchmarkState(), now(), openFixture(), MANAGER_STRUCTURED_MEMORY_MAX_STORE_BYTES

### Community 335 - "manager-tools.test.ts"
Cohesion: 0.29
Nodes (5): claudeModels, computers, copilotModels, enableSchedulerTools(), interfere()

### Community 336 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 337 - "NSView"
Cohesion: 0.33
Nodes (3): NSPoint, NSPoint, NSView

### Community 338 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 342 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 343 - "ASRFault"
Cohesion: 0.40
Nodes (5): ASRFault, capacity, interrupted, invalid, unavailable

### Community 345 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 347 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2484 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2479 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4393 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **39 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `Data`, `V2Accent`, `View`, `VoiceDraft`, `OracleAction`, `OracleConversation`, `HubSchedule`, `SessionAction`, `SentHistoryView`, `ReadingScope`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Why does `Hub` connect `String` to `Workspace`, `V2Accent`, `ProfileSession`, `HubSignal`, `HubSchedule`, `SessionAction`, `ManagedAccess`, `ReadingScope`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `Desk` connect `Desk` to `String`, `Workspace`, `V2Accent`, `.reveal`, `View`, `ConnectedSweep`, `Receiver`, `WebWorkspace`, `BrowserLogin`, `KnowledgeBrowser`, `SidebarRows`, `ProfileSession`, `Palette`, `OracleMode`, `PanelLayout`, `V2ButtonStyle`, `LoginIssue`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2484 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `String` be split into smaller, more focused modules?**
  _Cohesion score 0.016267486222975837 - nodes in this community are weakly interconnected._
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
