# Agentic Remote - Graphify code map

Snapshot: `6fedd725702b9d337f0f7f86fd45dbdad3084d70032fc58d156bad8c61aee964`

Source checkout: `633fdcf36f00577d377edf357a5ee639b52ab3b0`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1076 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1076 files · ~1,865,802 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16357 nodes · 47641 edges · 355 communities (296 shown, 41 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3585 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- String
- AgentService
- Workspace
- Desk
- AppWorkspace
- api.ts
- KnowledgeBrowser
- SessionDetail
- AgenticKit
- Palette
- Hub
- App.tsx
- react
- transcription-models.ts
- manager-structured-memory-validation.ts
- View
- SessionNavigation.tsx
- terminal-session.ts
- oracle-voice-integration.test.ts
- app.ts
- contracts.ts
- ManagerAssistant.tsx
- ClaudeAgentService
- HubSchedule
- client.ts
- ManagedSession
- agent-service.ts
- VoiceDraft
- oracle-voice-routes.ts
- Preferences
- hub-routes.ts
- host-telemetry.ts
- PhoneModel
- OracleVoiceCoordinator
- ReadingDocument
- oracle-voice-child.ts
- remote-node-client.ts
- .takeInTranscript
- oracle-voice-worker.ts
- notification-classifier.ts
- transcription-model-routes.test.ts
- controls.tsx
- TmuxTerminalSessionController
- Transcript
- HubEvent
- oracle-voice.ts
- ManagerStore
- Data
- oracle-voice-soak.ts
- transcription-service.ts
- tmux-test-helpers.ts
- claude-agent-service.ts
- dictation-routes.ts
- ProfileSession
- session-categories.ts
- CopilotClientLike
- agentic-remote-promotion-monitor
- ui-locks.pw.ts
- sampler.ts
- manager-tools.ts
- send-matrix.integration.test.ts
- session-directory.ts
- background-task-adapter.ts
- computer-pairing.test.ts
- ManagerAgent
- schedules.ts
- active-sessions.ts
- CopilotSessionLike
- dreamer-store.ts
- shared/settings-profile.ts
- live-dictation-session.ts
- oracle-voice-benchmark.ts
- Composer.tsx
- VoiceCapture
- dictation-routes.test.ts
- manager-agent.ts
- pwa.ts
- transcription-engine-config.ts
- setupWorkspaceFixture
- SessionService
- oracle-task-store.ts
- session-unread.pw.ts
- workspace-fixtures.ts
- .sendInternal
- PhonePairing
- agentic-remote
- ProviderSessionService
- PhoneUITests
- normalizeKnowledgeRelativePath
- parakeet-child.ts
- DialogFrame.tsx
- Attachment
- fake-voice.ts
- BackgroundTaskSnapshot
- speech-model-downloads.ts
- ManagerMessage
- DreamerService
- SchedulerStore
- src/settings-profile.ts
- cli-canary.ts
- BrowserLogin
- SentHistoryView
- NativeLogins
- ManagerEvent
- SavedFixture
- dreamer-planner.ts
- WebWorkspace
- agentic-remote-gate
- PhoneUI/Style.swift
- SchedulerDispatcher
- FakeSessionService
- .sendAdmittedWithBackend
- bundle
- ScheduleRun
- ASRAsset
- .inspect
- mermaid-viewer.pw.ts
- KnowledgeStore
- manager-agent.test.ts
- shell.ts
- VoicePlayback
- dependencies
- schedule-recurrence.ts
- devDependencies
- lib.rs
- agentic-remote-promotion-setup
- ManagedAccess
- OracleDreamer.tsx
- terminal-session.test.ts
- pipeline.test.tsx
- PhoneSystemBrowser
- config.rs
- ChatMessage
- shared/audio-owners.ts
- TunnelProvider
- DeviceSpeech
- ReaderWindow
- manager-proactive-inbox.ts
- PushNotificationService
- terminal-approval-events.ts
- session-prefetch.ts
- Profiles
- ScheduleWorktreeService
- session-knowledge-store.ts
- workspace-browser.ts
- ScheduleForm.tsx
- ComposerEditor
- session-launcher.ts
- UserInputReplyInput
- closed-sessions.ts
- SessionOrderStore
- node:fs/promises
- DreamerProgress
- ActivityDetails.tsx
- MermaidDiagram.tsx
- useLiveDictation
- HubError
- capture-workspace.ts
- use-markdown-document.test.tsx
- ASRStore
- session-resource-routes.test.ts
- push-notification-service.ts
- dictation/capture.ts
- ASRDecoder
- DocumentSurface
- bottom-notices.pw.ts
- session-patch-browser.ts
- scripts
- pipeline.ts
- oracle-voice-config.ts
- RuntimeReasoningEffort
- ManagerAttachment
- AppearancePreferences
- full-gate.test.ts
- plan-approval.ts
- scheduler.test.ts
- session-reply-durability.test.ts
- compilerOptions
- vite.config.ts
- oracle-voice-segments.ts
- .toolHost
- oracle-voice-tickets.ts
- registerPushRoutes
- SessionKnowledgeStore
- session-store-providers.test.ts
- user-input-form.ts
- use-live-dictation.ts
- ASRSpeech
- Error
- HubSignal
- FileView
- compilerOptions
- LastOpenedSessionStore
- schedule-notification-service.test.ts
- sign-in-expired.pw.ts
- phone-login.ts
- compilerOptions
- dreamer-service.ts
- ManagerProactiveInbox
- OnlineRecognizer
- live-dictation-client.ts
- PromptCards.tsx
- ActivityRow.test.tsx
- markdown-navigation.ts
- MessageTime.tsx
- compilerOptions
- LocalDocumentRenderer
- phone-login-issuer.test.ts
- compilerOptions
- ManagerMemory
- notifications.ts
- LiveDictationClient
- ReaderWorkspace
- LocalDocumentRenderer
- .webView
- scripts
- dreamer-schedule.ts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- live-dictation-client.test.ts
- sent-message.ts
- BoundedQueue
- FixtureAudio
- live-dictation.pw.ts
- session-latency-benchmark.ts
- session-knowledge-routes.ts
- .webView
- dreamer-progress.ts
- registerSessionKnowledgeRoutes
- ASRSession
- fake-vad.ts
- package.json
- theme-contrast.test.ts
- OracleAction
- Handler
- desktop.json
- LargeSessionService
- session-resource-clear.test.ts
- session-scope.test.ts
- session-transcript.ts
- CompositionHost
- document-render.pw.ts
- .oxlintrc.json
- settings-local.json
- agent-service-recovery.test.ts
- connection-record.ts
- .observe
- manager-proactive-inbox.test.ts
- push-routes.ts
- DictationStatus.tsx
- Pcm16Resampler
- pending-echo.ts
- SampleSpeech
- fixture.py
- DeferredSession
- loadPhoneLoginIssuer
- requireValid
- phone-login.test.ts
- recovery-seed-guards.test.ts
- session-knowledge-store.test.ts
- html-preview.ts
- DeviceLoginVault
- TabSpeech
- isRecord
- SessionAdmissions
- tmux-errors.test.ts
- ProfileError
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- dataset
- generate-pwa-icons.ts
- Browser
- push-notification-service.test.ts
- dreamer-routes.ts
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- bridge.rs
- SkillsSettings.tsx
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- Roster
- build-ui-tokens.ts
- recovery-context.ts
- release-publication.test.ts
- UserInputFieldControl
- Launch
- Visit
- Gateway
- composer-layout.test.ts
- session-order-routes.test.ts
- settings.ts
- DocumentViewControls.tsx
- Failure
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- asr-bundle.sh
- LifecycleError
- PreviewDeadline
- promotion-setup.test.ts
- HubEventSource
- FakeManager
- document-bundle.sh
- MockMediaRecorder
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- .willOpenMenu
- simulator-relaunch.sh
- NotificationRecorder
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
- agentic-remote-shell

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 495 edges
2. `Workspace` - 407 edges
3. `AgentService` - 388 edges
4. `SessionDetail` - 366 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 205 edges
7. `buildApp()` - 183 edges
8. `Hub` - 166 edges
9. `Desk` - 152 edges
10. `ClaudeAgentService` - 145 edges

## Surprising Connections (you probably didn't know these)
- `make()` --indirect_call--> `reader()`  [INFERRED]
  server/host-telemetry/transport.test.ts → shared/transcript-window.test.ts
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `copy()` --indirect_call--> `source()`  [INFERRED]
  src/MarkdownCodeBlock.tsx → server/session-resources.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (355 total, 41 thin omitted)

### Community 0 - "String"
Cohesion: 0.02
Nodes (252): OracleAvatar, orbit, pixel, V2Accent, agentic, ember, ocean, rose (+244 more)

### Community 1 - "AgentService"
Cohesion: 0.02
Nodes (47): agentMode(), AgentService, isMissingSessionError(), isRuntimeReasoningEffort(), lifecycleRefusal(), normalizedTitle(), numberValue(), restart() (+39 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (157): Target, .canAdminister, AdminResourceOwner, Target, .browserOnly, DraftArchive, .directory, Entry (+149 more)

### Community 3 - "Desk"
Cohesion: 0.02
Nodes (179): Additional, Edge, reader, sidebar, Geometry, Mode, docked, expanded (+171 more)

### Community 4 - "AppWorkspace"
Cohesion: 0.02
Nodes (276): terminalSendOptions(), newSessionCategoryId(), sessionCategoryOf(), answersFailure(), AppWorkspace(), adoptConversationReplacement(), announceCategory(), announceForkOutcome() (+268 more)

### Community 5 - "api.ts"
Cohesion: 0.02
Nodes (227): DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategoryChange, SettingsChange, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError, submissionReceiptFromError() (+219 more)

### Community 6 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (155): Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor (+147 more)

### Community 7 - "SessionDetail"
Cohesion: 0.02
Nodes (109): fixture(), PendingClaudeReply, connect(), createStore(), deferred(), disk, enqueue(), fixture() (+101 more)

### Community 8 - "AgenticKit"
Cohesion: 0.02
Nodes (102): AgenticKit, AppKit, LocalDocument, html, mermaid, AttributedString, Bool, Self (+94 more)

### Community 9 - "Palette"
Cohesion: 0.01
Nodes (168): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, AppearanceScope, Content (+160 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (123): Key, Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel (+115 more)

### Community 11 - "App.tsx"
Cohesion: 0.02
Nodes (159): eventReconnectDelay(), isManagerEvent(), extension(), MAX_SESSION_FILE_BYTES, sessionFileValidationError(), supportedExtensions, supportsSessionFile(), turnEnded() (+151 more)

### Community 12 - "react"
Cohesion: 0.03
Nodes (117): react, hub(), AppVersion, PushDeviceSummary, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags (+109 more)

### Community 13 - "transcription-models.ts"
Cohesion: 0.02
Nodes (115): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, clipped(), CUSTOM_BUILD, directoryBytes(), isFile() (+107 more)

### Community 14 - "manager-structured-memory-validation.ts"
Cohesion: 0.03
Nodes (123): benchmarkState(), now(), openFixture(), initializeManagerStructuredMemory(), ManagerStructuredMemoryRuntime, authorityRank, compareRanked(), createStructuredMemorySearchIndex() (+115 more)

### Community 15 - "View"
Cohesion: 0.02
Nodes (136): Binding, opened, dismiss, Decision, cancel, choices, feedback, form (+128 more)

### Community 16 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (126): CategoryState, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionInterruptionCause, SessionProvenance, SessionCategory, DEFAULT_SESSION_PROVIDER, SessionStatusline() (+118 more)

### Community 17 - "terminal-session.ts"
Cohesion: 0.03
Nodes (147): operation, activeBottomFrame(), ansiSequence, boxedComposerFrame(), captureBeforeDeadline(), captureTerminal(), cleanDialogLine(), clearAutomaticStartupPrompts() (+139 more)

### Community 18 - "oracle-voice-integration.test.ts"
Cohesion: 0.02
Nodes (79): apps, directories, voiceBackend(), EnabledOracleVoiceConfig, FakeVoiceEngine, FakeVoiceEngineCall, FakeVoiceEngineFactory, identityKey() (+71 more)

### Community 19 - "app.ts"
Cohesion: 0.02
Nodes (99): RFC-9110, BrowserTestSessionService, event(), root, serve(), work, runtime(), hubOptions() (+91 more)

### Community 20 - "contracts.ts"
Cohesion: 0.03
Nodes (99): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), ClaudeAgentServiceEvents, ClaudeSdk, RemoteSessionListing (+91 more)

### Community 21 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (114): automaticTurns(), DICTATION_OWNER_CHANGED_MESSAGE, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+106 more)

### Community 22 - "ClaudeAgentService"
Cohesion: 0.03
Nodes (34): ClaudeAgentService, isClaudeAuthenticationError(), isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services (+26 more)

### Community 23 - "HubSchedule"
Cohesion: 0.03
Nodes (93): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+85 more)

### Community 24 - "client.ts"
Cohesion: 0.03
Nodes (45): ManagerClientDefaults, VoiceCapabilities, captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord() (+37 more)

### Community 25 - "ManagedSession"
Cohesion: 0.05
Nodes (26): ClientPresence, PRESENCE_TTL_MS, captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), RegisteredComputer, ManagerEventSource (+18 more)

### Community 26 - "agent-service.ts"
Cohesion: 0.03
Nodes (117): complete(), event(), sessionWithLog(), start(), AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents() (+109 more)

### Community 27 - "VoiceDraft"
Cohesion: 0.03
Nodes (83): AnyObject, selectedSpeechSource(), LocalSpeechOutput, LocalSpeechReply, OracleConversation, .speaking, Bool, Target (+75 more)

### Community 28 - "oracle-voice-routes.ts"
Cohesion: 0.04
Nodes (69): ActiveBackendSession, exactArrayBuffer(), nodeVoiceCapabilities(), rawDataBuffer(), receiveNodeVoiceMessage(), sendNodeVoiceOutput(), OracleVoiceBackendConnector, OracleVoiceManager (+61 more)

### Community 29 - "Preferences"
Cohesion: 0.03
Nodes (96): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+88 more)

### Community 30 - "hub-routes.ts"
Cohesion: 0.02
Nodes (111): addComputerSchema, cancelSessionSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema, executeCommandSchema (+103 more)

### Community 31 - "host-telemetry.ts"
Cohesion: 0.03
Nodes (86): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner() (+78 more)

### Community 32 - "PhoneModel"
Cohesion: 0.03
Nodes (83): PhoneLoginBrowser, Conversation, .body, FollowLatest, .latest, Content, ScrollViewProxy, Target (+75 more)

### Community 33 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (40): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+32 more)

### Community 34 - "ReadingDocument"
Cohesion: 0.03
Nodes (93): Block, Heading, Kind, addition, context, deletion, header, hunk (+85 more)

### Community 35 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (57): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+49 more)

### Community 36 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (44): RemoteResync, RemoteSessionRead, outdatedNode(), keepEventSocketAlive(), pairedNode(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES (+36 more)

### Community 37 - ".takeInTranscript"
Cohesion: 0.04
Nodes (67): afterKey(), attachedWork(), backgroundShellsEvidence(), candidateMessage(), contextChangedInEvents(), createPendingUserInputTracker(), deliveryOutcome(), endsProcess() (+59 more)

### Community 38 - "oracle-voice-worker.ts"
Cohesion: 0.04
Nodes (46): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+38 more)

### Community 39 - "notification-classifier.ts"
Cohesion: 0.04
Nodes (63): computer, observe(), snapshot(), start, sustained(), center(), directories, directory() (+55 more)

### Community 40 - "transcription-model-routes.test.ts"
Cohesion: 0.04
Nodes (44): ENVIRONMENT, InstantChild, ParakeetChildOptions, abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess (+36 more)

### Community 41 - "controls.tsx"
Cohesion: 0.04
Nodes (78): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, appOnlyNames, isModelSwitchCommand(), modelSwitchTarget(), defaultForkTitle() (+70 more)

### Community 42 - "TmuxTerminalSessionController"
Cohesion: 0.05
Nodes (50): listSocketPanePids(), listTmuxPanePids(), BoundPaneRoot, listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoot, SessionPaneRoots (+42 more)

### Community 43 - "Transcript"
Cohesion: 0.03
Nodes (77): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled, Page (+69 more)

### Community 44 - "HubEvent"
Cohesion: 0.04
Nodes (55): Connection, ComputerManagerEvents, nextVoiceControl(), Client, apps, directories, FakeManager, fixture() (+47 more)

### Community 45 - "oracle-voice.ts"
Cohesion: 0.05
Nodes (65): VoiceBackendDisconnectCause, VoiceBackendOutput, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError() (+57 more)

### Community 46 - "ManagerStore"
Cohesion: 0.05
Nodes (34): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+26 more)

### Community 47 - "Data"
Cohesion: 0.04
Nodes (68): DevTunnel, .tunnel, PhoneAuthorization, Bool, Date, UInt16, URLRequest, TunnelGrant (+60 more)

### Community 48 - "oracle-voice-soak.ts"
Cohesion: 0.04
Nodes (36): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+28 more)

### Community 49 - "transcription-service.ts"
Cohesion: 0.04
Nodes (61): batchText(), ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository (+53 more)

### Community 50 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (77): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+69 more)

### Community 51 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (65): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, PendingClaudeElicitation, PendingClaudeInput, PendingClaudePermission (+57 more)

### Community 52 - "dictation-routes.ts"
Cohesion: 0.05
Nodes (45): DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext (+37 more)

### Community 53 - "ProfileSession"
Cohesion: 0.05
Nodes (63): Action, add, connect, disconnect, install, openWeb, pick, remove (+55 more)

### Community 54 - "session-categories.ts"
Cohesion: 0.05
Nodes (54): ManagerTool, categories(), claudeModels, computers, copilotModels, enableSchedulerTools(), interfere(), createSchema (+46 more)

### Community 55 - "CopilotClientLike"
Cohesion: 0.03
Nodes (60): CopilotClientLike, directories, fakeClient(), FixtureEvent, ForkRequest, forkSession(), logHead, services (+52 more)

### Community 56 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 57 - "ui-locks.pw.ts"
Cohesion: 0.04
Nodes (47): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+39 more)

### Community 58 - "sampler.ts"
Cohesion: 0.05
Nodes (53): prefixes, session, trusted, untrusted, counter(), counterDelta(), CpuCounters, cpuUtilization() (+45 more)

### Community 59 - "manager-tools.ts"
Cohesion: 0.05
Nodes (41): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+33 more)

### Community 60 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (67): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, contiguousLogStart(), copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes (+59 more)

### Community 61 - "session-directory.ts"
Cohesion: 0.06
Nodes (52): instrument(), DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory() (+44 more)

### Community 62 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (72): addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue(), boundedText() (+64 more)

### Community 63 - "computer-pairing.test.ts"
Cohesion: 0.04
Nodes (45): ServerRole, conversation, directories, hub, profile(), transcription, connections, fixture() (+37 more)

### Community 64 - "ManagerAgent"
Cohesion: 0.07
Nodes (13): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), TurnError, uniqueManagerSessionRefs() (+5 more)

### Community 65 - "schedules.ts"
Cohesion: 0.05
Nodes (68): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+60 more)

### Community 66 - "active-sessions.ts"
Cohesion: 0.05
Nodes (59): ActiveCopilotProcesses, ActiveCopilotSessions, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs() (+51 more)

### Community 67 - "CopilotSessionLike"
Cohesion: 0.04
Nodes (43): CopilotSessionLike, CopilotTasksApi, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery() (+35 more)

### Community 68 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (41): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+33 more)

### Community 69 - "shared/settings-profile.ts"
Cohesion: 0.06
Nodes (51): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, SettingsProfileState (+43 more)

### Community 70 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (28): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+20 more)

### Community 71 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (57): Clip, dictate(), editsFor(), fixtureDirectory, listen(), main(), median(), NoSessions (+49 more)

### Community 72 - "Composer.tsx"
Cohesion: 0.06
Nodes (43): families, modelFamily, shortModelName(), repositoryModels, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason() (+35 more)

### Community 73 - "VoiceCapture"
Cohesion: 0.06
Nodes (24): BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl, harness() (+16 more)

### Community 74 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (35): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+27 more)

### Community 75 - "manager-agent.ts"
Cohesion: 0.06
Nodes (58): DreamerProgressEntry, DreamerProgressView, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, messagePriority() (+50 more)

### Community 76 - "pwa.ts"
Cohesion: 0.07
Nodes (64): parseAppVersion(), claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushPublicKey(), revokePushDevice(), applyPwaUpdate(), sidebarTouchStart() (+56 more)

### Community 77 - "transcription-engine-config.ts"
Cohesion: 0.06
Nodes (56): Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata(), Asset (+48 more)

### Community 78 - "setupWorkspaceFixture"
Cohesion: 0.05
Nodes (39): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported, desktop (+31 more)

### Community 79 - "SessionService"
Cohesion: 0.05
Nodes (17): closeReason(), closeVoiceSocket(), registerNodeRoutes(), apps, directories, hookApp(), jsonText(), largeCall (+9 more)

### Community 80 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 81 - "session-unread.pw.ts"
Cohesion: 0.04
Nodes (37): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+29 more)

### Community 82 - "workspace-fixtures.ts"
Cohesion: 0.05
Nodes (47): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+39 more)

### Community 83 - ".sendInternal"
Cohesion: 0.06
Nodes (53): deliveredTextDigest(), terminalComposerUnreadable(), composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row (+45 more)

### Community 84 - "PhonePairing"
Cohesion: 0.06
Nodes (42): PhoneLoginKeys, .action, Keys, PhonePairing, .query, .supported, Any, Bool (+34 more)

### Community 85 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 86 - "ProviderSessionService"
Cohesion: 0.06
Nodes (3): updateComputerForLaunchIdentity(), owns(), ProviderSessionService

### Community 87 - "PhoneUITests"
Cohesion: 0.08
Nodes (15): PhoneUITests, Bool, CGFloat, XCUIApplication, RenewalBudget, MainActor, Sendable, Void (+7 more)

### Community 88 - "normalizeKnowledgeRelativePath"
Cohesion: 0.06
Nodes (53): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), WorkspaceEntry, joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath() (+45 more)

### Community 89 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 90 - "DialogFrame.tsx"
Cohesion: 0.06
Nodes (42): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+34 more)

### Community 91 - "Attachment"
Cohesion: 0.07
Nodes (39): Attachment, Multipart, Bool, Int, Self, URL, ImageUse, paste (+31 more)

### Community 92 - "fake-voice.ts"
Cohesion: 0.06
Nodes (11): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance, startFixtureServer() (+3 more)

### Community 93 - "BackgroundTaskSnapshot"
Cohesion: 0.06
Nodes (37): backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom(), taskFingerprint() (+29 more)

### Community 94 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 95 - "ManagerMessage"
Cohesion: 0.06
Nodes (22): FakeManager, FakeVoiceState, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent (+14 more)

### Community 96 - "DreamerService"
Cohesion: 0.11
Nodes (12): DreamerMemoryMetadata, boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), uniqueSessionRefs() (+4 more)

### Community 97 - "SchedulerStore"
Cohesion: 0.11
Nodes (8): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), ScheduleProposal, Schedule

### Community 98 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (28): sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, settingsValuesFrom(), statuslineItems, Appearance, appearanceFrom() (+20 more)

### Community 99 - "cli-canary.ts"
Cohesion: 0.07
Nodes (32): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+24 more)

### Community 100 - "BrowserLogin"
Cohesion: 0.08
Nodes (31): ManagedAuthorization, URL, AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error (+23 more)

### Community 101 - "SentHistoryView"
Cohesion: 0.06
Nodes (39): SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session, Bool, Int (+31 more)

### Community 102 - "NativeLogins"
Cohesion: 0.09
Nodes (32): LoginVault, LoginLease, .current, .hasFocus, .held, .superseded, .unsaved, LoginRecord (+24 more)

### Community 103 - "ManagerEvent"
Cohesion: 0.08
Nodes (17): apps, directories, DreamerServiceOptions, batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator (+9 more)

### Community 104 - "SavedFixture"
Cohesion: 0.14
Nodes (30): appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault, orderingChecks() (+22 more)

### Community 105 - "dreamer-planner.ts"
Cohesion: 0.07
Nodes (37): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+29 more)

### Community 106 - "WebWorkspace"
Cohesion: 0.07
Nodes (32): Flight, Reply, Any, CheckedContinuation, Error, HTTPURLResponse, Int, Result (+24 more)

### Community 107 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 108 - "PhoneUI/Style.swift"
Cohesion: 0.06
Nodes (40): .title, Accent, agentic, .colors, ember, ocean, rose, teal (+32 more)

### Community 109 - "SchedulerDispatcher"
Cohesion: 0.15
Nodes (5): ScheduleLauncher, SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 110 - "FakeSessionService"
Cohesion: 0.06
Nodes (6): ClaudeFakeSessionService, FakeSessionService, routingFixture(), session(), temporaryDirectory(), ConfigureRuntimeInput

### Community 111 - ".sendAdmittedWithBackend"
Cohesion: 0.07
Nodes (10): commandShortcut(), isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), slashCommandParts(), terminalAnswerRefused(), typedSlashCommand(), QueuedSubmissionDeferredError, queueStoppedAt() (+2 more)

### Community 112 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 113 - "ScheduleRun"
Cohesion: 0.12
Nodes (23): LaunchPrimitives, provenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, directories, dispatchers (+15 more)

### Community 114 - "ASRAsset"
Cohesion: 0.07
Nodes (33): Action, ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task (+25 more)

### Community 115 - ".inspect"
Cohesion: 0.10
Nodes (7): hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), TerminalPlanDelivery, isTerminalFolderTrustPermission(), TerminalApprovalRequest, TerminalPlanObservation

### Community 116 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 117 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+7 more)

### Community 118 - "manager-agent.test.ts"
Cohesion: 0.08
Nodes (21): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, capturePrompt(), computers, fail() (+13 more)

### Community 119 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 120 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 121 - "dependencies"
Cohesion: 0.05
Nodes (41): @anthropic-ai/claude-agent-sdk, fastify, @fastify/multipart, @fastify/static, @fastify/websocket, ffmpeg-static, ffprobe-static, @github/copilot-sdk (+33 more)

### Community 122 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 123 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 124 - "lib.rs"
Cohesion: 0.14
Nodes (32): AppHandle, HubConfig, IntoIterator, Item, bridge_ready(), build_tray(), config_dir(), create_main_window() (+24 more)

### Community 125 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 126 - "ManagedAccess"
Cohesion: 0.15
Nodes (20): EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess, .authorization (+12 more)

### Community 127 - "OracleDreamer.tsx"
Cohesion: 0.11
Nodes (26): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), DreamerApiError, DreamerSettingsEdit, getDreamer(), request(), saveDreamerSettings(), snapshot (+18 more)

### Community 128 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (28): RelaunchRuntime, terminalFormCommitKeys(), bracketedTabPane, deliveryFixture(), desktopInstallPane, directories, downloadedUpdateFooter, execFileAsync (+20 more)

### Community 129 - "pipeline.test.tsx"
Cohesion: 0.11
Nodes (27): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+19 more)

### Community 130 - "PhoneSystemBrowser"
Cohesion: 0.09
Nodes (25): PromptReceiver, async, Bool, MainActor, TunnelLoginProtocol, Pending, PhoneSystemBrowser, CheckedContinuation (+17 more)

### Community 131 - "config.rs"
Cohesion: 0.09
Nodes (12): Fn, HubConfig, normalize_origin(), normalize_url(), reachable(), Duration, Path, PathBuf (+4 more)

### Community 132 - "ChatMessage"
Cohesion: 0.09
Nodes (28): TranscriptBuilder, ChatMessage, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates, activityLayout, ActivityNode (+20 more)

### Community 133 - "shared/audio-owners.ts"
Cohesion: 0.12
Nodes (22): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), performLocally(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+14 more)

### Community 134 - "TunnelProvider"
Cohesion: 0.10
Nodes (20): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+12 more)

### Community 135 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 136 - "ReaderWindow"
Cohesion: 0.12
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 137 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 138 - "PushNotificationService"
Cohesion: 0.13
Nodes (4): start(), PushNotificationService, scoped(), hub()

### Community 139 - "terminal-approval-events.ts"
Cohesion: 0.09
Nodes (27): completedOperation, isNativeTerminalApproval(), oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+19 more)

### Community 140 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (23): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, readsPassively() (+15 more)

### Community 141 - "Profiles"
Cohesion: 0.10
Nodes (16): Approval, PrivateLAN, Encoder, Key, URL, Profile, .address, ProfileOffer (+8 more)

### Community 142 - "ScheduleWorktreeService"
Cohesion: 0.14
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 143 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (28): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+20 more)

### Community 144 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 145 - "ScheduleForm.tsx"
Cohesion: 0.14
Nodes (24): scheduleProposalSummary(), FolderPicker(), browse(), editableSchedule(), recurrenceSummary(), runDuration(), scheduleError(), scheduleTime() (+16 more)

### Community 146 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 147 - "session-launcher.ts"
Cohesion: 0.09
Nodes (14): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLauncherOptions (+6 more)

### Community 148 - "UserInputReplyInput"
Cohesion: 0.14
Nodes (8): isUncertainDelivery(), persistedFormAnswer(), TerminalFormContinuation, terminalFormSteps(), terminalRefusedText(), TerminalFormReplyError, UserInputReplyInput, deliveryUncertaintyFromError()

### Community 149 - "closed-sessions.ts"
Cohesion: 0.09
Nodes (18): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, blockParents, CLOSED_SESSION_RETENTION_MS, closedCapitals(), closedSessionContext() (+10 more)

### Community 150 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 151 - "node:fs/promises"
Cohesion: 0.08
Nodes (16): directories, actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+8 more)

### Community 152 - "DreamerProgress"
Cohesion: 0.13
Nodes (8): DreamerProgress, DreamerProgressSource, keyOf(), notOlder(), FakeSource, setup(), timeOf(), withTimeout()

### Community 153 - "ActivityDetails.tsx"
Cohesion: 0.16
Nodes (24): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityStatus, activityDetailFailure, detailKey(), formatBytes(), keep() (+16 more)

### Community 154 - "MermaidDiagram.tsx"
Cohesion: 0.11
Nodes (27): CopyTextButton(), copy(), copyText(), copyWithSelection(), externalLinkProps(), MarkdownLink(), markdownLinks, newTab (+19 more)

### Community 155 - "useLiveDictation"
Cohesion: 0.10
Nodes (11): LiveDictationCallbacks, lineMeasure(), LiveDictation, LiveDictationClientLike, LiveDictationDependencies, FakeClient, layOut(), setup() (+3 more)

### Community 156 - "HubError"
Cohesion: 0.07
Nodes (30): HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable, invalidAttachment (+22 more)

### Community 157 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 158 - "use-markdown-document.test.tsx"
Cohesion: 0.10
Nodes (13): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker, synchronousRenderer (+5 more)

### Community 159 - "ASRStore"
Cohesion: 0.19
Nodes (11): ASRStore, .fm, Bool, MainActor, URL, Failure, unexpected, Proof (+3 more)

### Community 160 - "session-resource-routes.test.ts"
Cohesion: 0.08
Nodes (13): hubComputer, workstation, apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp() (+5 more)

### Community 161 - "push-notification-service.ts"
Cohesion: 0.12
Nodes (23): asRecord(), DeviceAdmission, legacyCheckpoint(), LegacyPushCheckpoint, LegacyPushState, legacySubscriptions(), OracleEventSource, parseCurrentState() (+15 more)

### Community 162 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (14): DICTATION_LIMITS, CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError (+6 more)

### Community 163 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 164 - "DocumentSurface"
Cohesion: 0.10
Nodes (17): DocumentSurface, Bool, CGFloat, CGSize, LocalDocumentRenderer, Void, WKWebView, ComposerInput (+9 more)

### Community 165 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 166 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (25): advance(), connections, content(), FrameMeasurement, lastHeading(), message(), open(), percentile() (+17 more)

### Community 167 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 168 - "pipeline.ts"
Cohesion: 0.13
Nodes (24): emit(), openKnowledgeReadme(), openSessionReadme(), partlyHeldRenderer(), render(), render, scope, documentOpening() (+16 more)

### Community 169 - "oracle-voice-config.ts"
Cohesion: 0.14
Nodes (22): buildConfig(), boundedInteger(), canonicalPath(), espeakDataDirectory(), ExternalPiperVoiceConfig, isInside(), isRecord(), nonNegativeInteger() (+14 more)

### Community 170 - "RuntimeReasoningEffort"
Cohesion: 0.13
Nodes (17): efforts, managerRuntimeSettings, RuntimeReasoningEffort, NewSessionRuntime, getManager(), updateManagerSettings(), setup(), effortFrom() (+9 more)

### Community 171 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 172 - "AppearancePreferences"
Cohesion: 0.11
Nodes (19): AppearancePreferences, .accent, .avatar, .density, CGFloat, URL, UserDefaults, UUID (+11 more)

### Community 173 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 174 - "plan-approval.ts"
Cohesion: 0.14
Nodes (14): PlanRequest, SDK_PLAN_REQUEST_PREFIX, SdkPlanApprovals, stalePlan(), verifiedPlanMarkdown(), retryPromptSettlement(), PLAN_FEEDBACK_LIMIT, PlanApproval (+6 more)

### Community 175 - "scheduler.test.ts"
Cohesion: 0.13
Nodes (15): NoopScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput(), directories (+7 more)

### Community 176 - "session-reply-durability.test.ts"
Cohesion: 0.13
Nodes (18): AdmittedSend, assistantFixture(), claudeFixture(), claudeRunFixture(), clearedAnswerFixture(), copilotFixture(), copilotRunFixture(), disk (+10 more)

### Community 177 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 178 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 179 - "oracle-voice-segments.ts"
Cohesion: 0.14
Nodes (22): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+14 more)

### Community 180 - ".toolHost"
Cohesion: 0.13
Nodes (3): ManagerHub, PermissionReplyInput, RenameSessionInput

### Community 181 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 182 - "registerPushRoutes"
Cohesion: 0.22
Nodes (14): canonicalEndpoint(), createDevice(), deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant(), isKnownEndpoint(), migrateLegacyState() (+6 more)

### Community 183 - "SessionKnowledgeStore"
Cohesion: 0.21
Nodes (4): bindingKey(), nextBindingRevision(), SessionKnowledgeStore, SessionKnowledgeBinding

### Community 184 - "session-store-providers.test.ts"
Cohesion: 0.11
Nodes (12): claude(), clearFixture(), copilot(), disk, drained, event(), fixture(), fixtures (+4 more)

### Community 185 - "user-input-form.ts"
Cohesion: 0.19
Nodes (22): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+14 more)

### Community 186 - "use-live-dictation.ts"
Cohesion: 0.19
Nodes (18): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+10 more)

### Community 187 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 188 - "Error"
Cohesion: 0.11
Nodes (19): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+11 more)

### Community 189 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 190 - "FileView"
Cohesion: 0.15
Nodes (17): Entry, file, folder, FileView, .body, .canAdd, .canToggle, .body (+9 more)

### Community 191 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 192 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 193 - "schedule-notification-service.test.ts"
Cohesion: 0.17
Nodes (7): ScheduleNotificationService, input(), now, run(), ScheduleRunNotification, SchedulerChanged, ScheduleRunStatus

### Community 194 - "sign-in-expired.pw.ts"
Cohesion: 0.12
Nodes (11): .body, CGRect, CGSize, ProposedViewSize, Subviews, TableCell, .measure, desktop (+3 more)

### Community 195 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 196 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 197 - "dreamer-service.ts"
Cohesion: 0.16
Nodes (18): DreamerPlanDraft, DreamerPlannerInput, DreamerPlannerExecutionInput, safeRunError(), unavailableSnapshot(), DreamerCoverageIncrement, DreamerPlanWithFingerprints, DreamerRunClaim (+10 more)

### Community 198 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 199 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 200 - "live-dictation-client.ts"
Cohesion: 0.11
Nodes (11): PINNED_DICTATION_TICKETS_PATH, TRANSCRIPTION_PIN_PROTOCOL_UNAVAILABLE, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, PcmCapture, ClientDeps, ClientState, DictationClientError (+3 more)

### Community 201 - "PromptCards.tsx"
Cohesion: 0.15
Nodes (14): USER_INPUT_REPLY_BODY_LIMIT, UserInputField, promptImageText(), characterLimitHint(), initialUserInputValues(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question (+6 more)

### Community 202 - "ActivityRow.test.tsx"
Cohesion: 0.16
Nodes (13): ActivityFocusHandoff, activityStatusFromMessage(), activityDurationText(), activitySummaryLabel(), runningActivityTitle(), ActivityFold(), useRunningTime(), ActivityRow (+5 more)

### Community 203 - "markdown-navigation.ts"
Cohesion: 0.19
Nodes (18): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+10 more)

### Community 204 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 205 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 206 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 207 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 208 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 209 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 210 - "notifications.ts"
Cohesion: 0.18
Nodes (11): genericPayload(), notificationAllowed(), NotificationCategory, NotificationPayload, notificationScopes, ORACLE_NOTIFICATION_URL, oracleNotificationTags, OracleNotifier (+3 more)

### Community 211 - "LiveDictationClient"
Cohesion: 0.27
Nodes (5): DictationClientMessage, cancelled(), errorMessage(), LiveDictationClient, LiveDictationStartError

### Community 212 - "ReaderWorkspace"
Cohesion: 0.14
Nodes (11): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+3 more)

### Community 213 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (11): LocalDocumentRenderer, .shell, Bool, CGFloat, Never, Task, Void, WKContentRuleList (+3 more)

### Community 214 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 215 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 216 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 217 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), credential(), denyOnly (+8 more)

### Community 218 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 219 - "live-dictation-client.test.ts"
Cohesion: 0.15
Nodes (5): DictationSocket, FakeCapture, FakeSocket, json(), setup()

### Community 220 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 221 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 222 - "FixtureAudio"
Cohesion: 0.16
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 223 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 224 - "session-latency-benchmark.ts"
Cohesion: 0.24
Nodes (16): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+8 more)

### Community 225 - "session-knowledge-routes.ts"
Cohesion: 0.12
Nodes (11): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, RegistrationGeneration, ReplacementEvidence, rootUpdateSchema, SessionKnowledgeLifecycle (+3 more)

### Community 226 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 227 - "dreamer-progress.ts"
Cohesion: 0.16
Nodes (12): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, progressExcerpt() (+4 more)

### Community 228 - "registerSessionKnowledgeRoutes"
Cohesion: 0.26
Nodes (12): registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors(), knownSessionGuard(), markRemoved(), reconcileReplacement(), reconcileSession() (+4 more)

### Community 229 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 230 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 231 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 232 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 233 - "OracleAction"
Cohesion: 0.21
Nodes (9): OracleAction, backend, confirm, edit, remove, Bool, OracleQueueDraft, Self (+1 more)

### Community 234 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 235 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 237 - "session-resource-clear.test.ts"
Cohesion: 0.19
Nodes (12): apps, directories, directory(), obstructUploads(), pairedFixture(), providerFixture(), providers, seed() (+4 more)

### Community 238 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 239 - "session-transcript.ts"
Cohesion: 0.25
Nodes (10): TRANSCRIPT_CARRIED_LIMIT, isRunning(), laterCopy(), mergeTranscriptWindow(), prependTranscriptPage(), progress(), reconcileEarlier(), stillCarried() (+2 more)

### Community 240 - "CompositionHost"
Cohesion: 0.15
Nodes (13): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, SimulatorRelaunch, .body (+5 more)

### Community 242 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 243 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 244 - "agent-service-recovery.test.ts"
Cohesion: 0.19
Nodes (8): fixture(), holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents()

### Community 245 - "connection-record.ts"
Cohesion: 0.27
Nodes (8): dropSchema, CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause, postConnectionDrop(), noteConnectionDrop(), sendConnectionDrop()

### Community 246 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 247 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 248 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 249 - "DictationStatus.tsx"
Cohesion: 0.24
Nodes (9): ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), createListeningLevelSource(), createPcmLevelMeter(), ListeningLevelSource, ListeningVisual(), meterPath() (+1 more)

### Community 250 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 251 - "pending-echo.ts"
Cohesion: 0.28
Nodes (9): nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, prunePendingEchoMap(), retainPendingEchoes(), sameText() (+1 more)

### Community 252 - "SampleSpeech"
Cohesion: 0.21
Nodes (4): SampleSpeech, Float, Locale, MainActor

### Community 253 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 255 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (12): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+4 more)

### Community 256 - "requireValid"
Cohesion: 0.35
Nodes (11): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), publicPoint(), readProfile() (+3 more)

### Community 257 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 258 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 259 - "session-knowledge-store.test.ts"
Cohesion: 0.21
Nodes (6): SessionKnowledgeRecoveryError, disk, fixture(), fixtures, releases, root()

### Community 260 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 261 - "DeviceLoginVault"
Cohesion: 0.42
Nodes (5): DeviceLoginVault, Any, Bool, URL, UUID

### Community 262 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 263 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 265 - "tmux-errors.test.ts"
Cohesion: 0.24
Nodes (9): containedServer(), directories, errno(), { execute }, files, links, listener(), places() (+1 more)

### Community 266 - "ProfileError"
Cohesion: 0.20
Nodes (10): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+2 more)

### Community 267 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 268 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 269 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 270 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 271 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 272 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 273 - "push-notification-service.test.ts"
Cohesion: 0.25
Nodes (5): RFC-8030, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture()

### Community 274 - "dreamer-routes.ts"
Cohesion: 0.25
Nodes (8): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema

### Community 275 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 276 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 277 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 278 - "bridge.rs"
Cohesion: 0.31
Nodes (4): deep_link_subscription_reports_readiness(), identity_cannot_break_out_of_the_script(), script(), script_defines_the_bridge_and_carries_identity()

### Community 279 - "SkillsSettings.tsx"
Cohesion: 0.39
Nodes (7): listComputerSkills(), toggleComputerSkill(), ComputerSkills(), save(), SkillsSettings(), computers, snapshot

### Community 280 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 281 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 282 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 283 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 284 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 285 - "recovery-context.ts"
Cohesion: 0.39
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 286 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 287 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 288 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 290 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 291 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 292 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 293 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 294 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 295 - "Failure"
Cohesion: 0.33
Nodes (6): Failure, .errorDescription, existing, invalidIssuer, storage, unsupported

### Community 296 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 300 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 301 - "LifecycleError"
Cohesion: 0.40
Nodes (5): LifecycleError, .errorDescription, notRetained, refused, LocalizedError

### Community 303 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 306 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2550 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2545 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4481 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Workspace` connect `Workspace` to `String`, `SentHistoryView`, `KnowledgeBrowser`, `OracleAction`, `Hub`, `Profiles`, `View`, `HubSchedule`, `VoiceDraft`, `Preferences`?**
  _High betweenness centrality (0.007) - this node is a cross-community bridge._
- **Why does `Hub` connect `Hub` to `String`, `Workspace`, `KnowledgeBrowser`, `NativeLogins`, `Data`, `HubSchedule`, `HubSignal`, `ManagedAccess`?**
  _High betweenness centrality (0.003) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `AppWorkspace()` (e.g. with `selectPanelTab()` and `prefersLightNow()`) actually correct?**
  _`AppWorkspace()` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2550 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `String` be split into smaller, more focused modules?**
  _Cohesion score 0.015670811849155798 - nodes in this community are weakly interconnected._
- **Should `AgentService` be split into smaller, more focused modules?**
  _Cohesion score 0.022777720153511045 - nodes in this community are weakly interconnected._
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
