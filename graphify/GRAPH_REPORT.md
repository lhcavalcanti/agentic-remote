# Agentic Remote - Graphify code map

Snapshot: `1cd2e47956f042ab8a3840292276e5383c0cee67b4e1362670f189a4acdcb6d9`

Source checkout: `c00a5eeba6c9eed67f874c8210ea11868a0ac8e6`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1092 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1092 files · ~1,914,109 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16535 nodes · 48645 edges · 359 communities (302 shown, 39 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3681 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- AgentService
- Workspace
- KnowledgeBrowser
- String
- SessionDetail
- agent-service.ts
- api.ts
- remote-node-client.ts
- sessionKey
- Hub
- transcription-models.ts
- App.tsx
- sections.tsx
- ReadingDocument
- Binding
- ManagerAssistant.tsx
- HubSchedule
- terminal-session.ts
- View
- hub-routes.ts
- ClaudeAgentService
- workspace-fixtures.ts
- app.ts
- Desk
- oracle-voice-routes.ts
- OracleVoiceCoordinator
- PhoneModel
- push-notification-service.ts
- oracle-voice-worker.ts
- oracle-voice-child.ts
- ManagedSession
- oracle-voice-integration.test.ts
- claude-agent-service.ts
- shared/audio-owners.ts
- ProfileSession
- AgenticKit
- KnowledgeStore
- AdminComputer
- PhonePairing
- pwa.ts
- TmuxTerminalSessionController
- client.ts
- BackgroundTask
- active-sessions.ts
- session-categories.ts
- react
- session-store-providers.test.ts
- ScheduleRun
- transcription-model-routes.test.ts
- RemoteNodeClient
- Foundation
- transcription-service.ts
- V2Accent
- manager-tools.ts
- .sendAdmittedWithBackend
- TranscriptSelection
- dreamer-store.ts
- computer-manager.ts
- oracle-voice.ts
- shared/settings-profile.ts
- agentic-remote-promotion-monitor
- dictation-routes.test.ts
- CopilotClientLike
- tmux-test-helpers.ts
- ManagerStore
- ManagerAgent
- schedules.ts
- contracts.ts
- oracle-voice-soak.ts
- send-matrix.integration.test.ts
- transcription-engine-config.ts
- notification-classifier.ts
- OracleDreamer.tsx
- TunnelProvider
- live-dictation-session.ts
- TranscriptExcerpt
- schedule-recurrence.ts
- TunnelGrant
- PanelLayout
- Composer
- notification-center.ts
- session-knowledge-store.ts
- ui-locks.pw.ts
- UserInputReplyInput
- ManagerMessage
- oracle-task-store.ts
- controls.tsx
- agentic-remote
- dictation.ts
- V2ButtonStyle
- manager-structured-memory-validation.ts
- parakeet-child.ts
- speech-model-downloads.ts
- appChecks
- manager-agent.ts
- oracle-voice-benchmark.ts
- recovery-resend-durability.test.ts
- dreamer-service.ts
- sampler.ts
- live-dictation-client.ts
- Message
- DreamerService
- SchedulerStore
- PhoneUITests
- fake-voice.ts
- src/settings-profile.ts
- ManagedAccess
- NativeLogins
- VoiceDraft
- Transcript
- manager-proactive-coordinator.ts
- agentic-remote-gate
- terminal-form-deadline.test.ts
- background-task-adapter.ts
- FakeSessionService
- session-category-routes.test.ts
- Data
- TranscriptText
- ComputerRegistry
- dreamer-progress.ts
- server/skill-settings.ts
- SideComposer
- V2Controls.swift
- Preferences
- BrowserLogin
- kept-audio.ts
- ASRAsset
- mermaid-viewer.pw.ts
- live-dictation-benchmark.ts
- session-directory.ts
- normalizeKnowledgeRelativePath
- VoicePlayback
- use-live-dictation.ts
- LocalDocumentPanel
- shell.ts
- LoginIssue
- devDependencies
- manager-agent.test.ts
- manager-structured-memory.ts
- DeviceSpeech
- Graphite
- agentic-remote-promotion-setup
- terminal-session.test.ts
- VoiceCapture
- client.test.ts
- dependencies
- oracle-voice-config.ts
- ChatMessage
- session-prefetch.ts
- manager.ts
- session-unread.pw.ts
- manager-proactive-inbox.ts
- oracle-voice-security.test.ts
- session-launcher.ts
- tmux-socket-routing.ts
- oracle-voice/capture.ts
- ReaderWindow
- host-telemetry.ts
- workspace-browser.ts
- knowledge-tree.ts
- pipeline.test.tsx
- cli-canary.ts
- Sidebar
- closed-sessions.ts
- oracle-voice-segments.ts
- terminal-send-uncertainty.test.ts
- PhoneSystemBrowser
- Input
- session-reorder.pw.ts
- ScheduleWorktreeService
- PromptCards.tsx
- PhoneComposer
- session-transcript.ts
- capture-workspace.ts
- ASRDecoder
- bottom-notices.pw.ts
- session-patch-browser.ts
- session-reply-durability.test.ts
- DialogFrame.tsx
- dictation/capture.ts
- transport.test.ts
- manager-structured-memory-search.ts
- ASRInventory
- Focus
- service.ts
- ManagerAttachment
- Profiles
- compilerOptions
- full-gate.test.ts
- session-scope.test.ts
- vite.config.ts
- ActivityRow.tsx
- Error
- .toolHost
- markdown-navigation.ts
- transcript-window.ts
- user-input-form.ts
- BackgroundTasksDialog.tsx
- renderer.ts
- ASRSpeech
- HubSignal
- OraclePose
- compilerOptions
- LastOpenedSessionStore
- schedule-notification-service.test.ts
- ReaderWorkspace
- phone-login.ts
- compilerOptions
- ManagerProactiveInbox
- ManagerStructuredMemoryStore
- OnlineRecognizer
- HostMonitorView.test.tsx
- MessageTime.tsx
- ProfileError
- LocalDocumentRenderer
- live-dictation.pw.ts
- phone-login-issuer.test.ts
- compilerOptions
- HostTelemetrySampler
- ManagerMemory
- .correct
- MermaidDiagram.tsx
- LocalDocumentRenderer
- .webView
- scripts
- dreamer-schedule.ts
- oracle-status.test.ts
- phone-login-issuer.ts
- promotion-monitor.test.ts
- session-reference.ts
- pipeline.ts
- BoundedQueue
- microphone.ts
- OracleConversation
- LocalSpeechModel
- FixtureAudio
- .webView
- ReadingBlocks
- multi-node.test.ts
- session-resource-routes.test.ts
- ActivityDetails.tsx
- ASRSession
- fake-vad.ts
- theme-contrast.test.ts
- ConversationAttachment.tsx
- use-markdown-document.test.tsx
- AppDelegate
- Handler
- background-task-stop.test.ts
- LargeSessionService
- RuntimeStatus.tsx
- BackgroundTasksDialog.test.tsx
- document-render.pw.ts
- .oxlintrc.json
- dreamer-service.test.ts
- .observe
- manager-proactive-inbox.test.ts
- LiveDictationCallbacks
- Pcm16Resampler
- SampleSpeech
- fixture.py
- DeferredSession
- background-task-adapter.test.ts
- dreamer-routes.ts
- loadPhoneLoginIssuer
- requireValid
- phone-login.test.ts
- ActivityRow.test.tsx
- DictationStatus.tsx
- MacReplySpeaker
- TabSpeech
- isRecord
- sent-message.ts
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- terminal-approval-events.ts
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- recovery-context.ts
- keep-awake.ts
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- Roster
- package.json
- build-ui-tokens.ts
- release-publication.test.ts
- UserInputFieldControl
- scroll-box.test.ts
- Visit
- Gateway
- composer-layout.test.ts
- HostTelemetryClock
- DocumentViewControls.tsx
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- asr-bundle.sh
- Directory.Item
- PreviewDeadline
- BackgroundTaskProjector
- promotion-setup.test.ts
- document-bundle.sh
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
- .willOpenMenu
- simulator-relaunch.sh
- version-policy.test.ts
- tsconfig.json
- @anthropic-ai/claude-agent-sdk
- document-check.sh
- verify.sh
- local_speech_fixture.py
- relaunch.sh
- resize_fixture.py
- @fastify/websocket
- ffprobe-static
- hast-util-to-jsx-runtime
- html-url-attributes
- lucide-react
- mermaid
- react
- remark-gfm
- remark-parse
- @ricky0123/vad-web
- sherpa-onnx-node
- unified
- zod
- sw.js
- recovery-question-styles.test.ts
- external-link.test.ts

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 519 edges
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
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (359 total, 39 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (309): AgentProviderCapability, isManagerEvent(), terminalSendOptions(), newSessionCategoryId(), sessionCategoryName(), sessionCategoryOf(), sessionFileValidationError(), SettingsChange (+301 more)

### Community 1 - "AgentService"
Cohesion: 0.02
Nodes (54): agentMode(), AgentService, attachedWork(), handoffStarted(), isRuntimeReasoningEffort(), lifecycleRefusal(), normalizedTitle(), restart() (+46 more)

### Community 2 - "Workspace"
Cohesion: 0.02
Nodes (130): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+122 more)

### Community 3 - "KnowledgeBrowser"
Cohesion: 0.02
Nodes (147): CGImage, Int, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser (+139 more)

### Community 4 - "String"
Cohesion: 0.02
Nodes (183): File, Int64, OracleFile, ChatStatusline, .hasContext, .hasState, .isEmpty, Bool (+175 more)

### Community 5 - "SessionDetail"
Cohesion: 0.03
Nodes (104): fixture(), fixture(), connect(), createStore(), deferred(), disk, enqueue(), fixture() (+96 more)

### Community 6 - "agent-service.ts"
Cohesion: 0.02
Nodes (168): ActiveCopilotSessions, activityNotInLog(), AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration() (+160 more)

### Community 7 - "api.ts"
Cohesion: 0.02
Nodes (169): dropSchema, CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause, SessionMcpServerSummary, SessionOpen, SessionResourceSource (+161 more)

### Community 8 - "remote-node-client.ts"
Cohesion: 0.02
Nodes (54): AgentServiceEvents, ClaudeAgentServiceEvents, HOST_TELEMETRY_REMOTE_TIMEOUT_MS, updateComputerForLaunchIdentity(), AUDIO_FILENAME_HEADER, AUDIO_TYPE_HEADER, registerNodeRoutes(), owns() (+46 more)

### Community 9 - "sessionKey"
Cohesion: 0.02
Nodes (152): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), defaultForkTitle(), DEFAULT_SESSION_PROVIDER, activateSession(), createSession(), getProviderRuntimeOptions(), listClosedSessions() (+144 more)

### Community 10 - "Hub"
Cohesion: 0.02
Nodes (124): Computers, Connection, direct, signed, Envelope, Hub, .authenticatedTunnel, .awaitingEventRenewal (+116 more)

### Community 11 - "transcription-models.ts"
Cohesion: 0.03
Nodes (114): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, clipped(), CUSTOM_BUILD, directoryBytes(), isFile() (+106 more)

### Community 12 - "App.tsx"
Cohesion: 0.02
Nodes (141): eventReconnectDelay(), AddressOrigin, IDENTITY_HOSTS, linkedFrom(), openName(), readAddressOrigin(), readTabMemory(), rememberInTab() (+133 more)

### Community 13 - "sections.tsx"
Cohesion: 0.03
Nodes (108): hub(), AppVersion, SessionProvenance, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+100 more)

### Community 14 - "ReadingDocument"
Cohesion: 0.02
Nodes (123): LocalDocument, html, mermaid, AttributedString, Self, Block, Kind, addition (+115 more)

### Community 15 - "Binding"
Cohesion: 0.02
Nodes (123): Binding, opened, dismiss, RuntimeChoice, .search, FluidNotice, .body, View (+115 more)

### Community 16 - "ManagerAssistant.tsx"
Cohesion: 0.02
Nodes (113): automaticTurns(), MessageRole, formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed (+105 more)

### Community 17 - "HubSchedule"
Cohesion: 0.03
Nodes (99): .path, Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit (+91 more)

### Community 18 - "terminal-session.ts"
Cohesion: 0.03
Nodes (140): activeBottomFrame(), ansiSequence, boxedComposerFrame(), cleanDialogLine(), COMPOSER_PLACEHOLDERS, composerFocusedPanes, composerFocusWitnessed(), composerFrameText() (+132 more)

### Community 19 - "View"
Cohesion: 0.02
Nodes (127): PixelFace, .body, CGFloat, AppearanceChoiceStyle, Bool, Configuration, ChatStatusView, .body (+119 more)

### Community 20 - "hub-routes.ts"
Cohesion: 0.02
Nodes (116): activityDetailsUnavailable(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), ClientPresence, PRESENCE_TTL_MS, pairedNode(), addComputerSchema (+108 more)

### Community 21 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (29): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+21 more)

### Community 22 - "workspace-fixtures.ts"
Cohesion: 0.03
Nodes (80): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, desktop (+72 more)

### Community 23 - "app.ts"
Cohesion: 0.03
Nodes (88): RFC-9110, BrowserTestSessionService, event(), root, serve(), work, runtime(), buildApp() (+80 more)

### Community 24 - "Desk"
Cohesion: 0.05
Nodes (61): .body, Desk, .backgroundPreview, .browserURL, .compact, .count, .guided, .inspectorShown (+53 more)

### Community 25 - "oracle-voice-routes.ts"
Cohesion: 0.04
Nodes (67): ActiveBackendSession, nodeVoiceCapabilities(), receiveNodeVoiceMessage(), sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation (+59 more)

### Community 26 - "OracleVoiceCoordinator"
Cohesion: 0.04
Nodes (41): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+33 more)

### Community 27 - "PhoneModel"
Cohesion: 0.04
Nodes (78): .items, .body, AttentionTracker, Change, clearDrafts, connect, disconnect, forget (+70 more)

### Community 28 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (64): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+56 more)

### Community 29 - "oracle-voice-worker.ts"
Cohesion: 0.04
Nodes (44): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+36 more)

### Community 30 - "oracle-voice-child.ts"
Cohesion: 0.04
Nodes (55): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+47 more)

### Community 31 - "ManagedSession"
Cohesion: 0.06
Nodes (20): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource, registerHubRoutes() (+12 more)

### Community 32 - "oracle-voice-integration.test.ts"
Cohesion: 0.03
Nodes (55): voiceBackend(), FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, apps, availableBackend() (+47 more)

### Community 33 - "claude-agent-service.ts"
Cohesion: 0.03
Nodes (83): isUncertainDelivery(), AuthStatusRunner, ClaudeQuestion, ClaudeSdk, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+75 more)

### Community 34 - "shared/audio-owners.ts"
Cohesion: 0.04
Nodes (74): initializeAudioOwners(), LegacyAudioOwners, DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason() (+66 more)

### Community 35 - "ProfileSession"
Cohesion: 0.03
Nodes (78): Action, add, connect, disconnect, dismissGuide, install, openWeb, pick (+70 more)

### Community 36 - "AgenticKit"
Cohesion: 0.03
Nodes (35): AgenticKit, App, AppKit, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene (+27 more)

### Community 37 - "KnowledgeStore"
Cohesion: 0.03
Nodes (63): ServerRole, SessionMetadataLookup, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions (+55 more)

### Community 38 - "AdminComputer"
Cohesion: 0.04
Nodes (70): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+62 more)

### Community 39 - "PhonePairing"
Cohesion: 0.03
Nodes (79): PhoneLoginKeys, .action, .body, Keys, PhonePairing, .query, .supported, Record (+71 more)

### Community 40 - "pwa.ts"
Cohesion: 0.05
Nodes (88): parseAppVersion(), PushDeviceSummary, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError, SubmissionReceipt, submissionReceiptFromError() (+80 more)

### Community 41 - "TmuxTerminalSessionController"
Cohesion: 0.06
Nodes (55): startAgentAfterClear(), backgroundShellsAllow(), busyRowStatus(), captureBeforeDeadline(), captureForReplacement(), capturePane(), captureTerminal(), clearAutomaticStartupPrompts() (+47 more)

### Community 42 - "client.ts"
Cohesion: 0.05
Nodes (38): ManagerClientDefaults, VoiceCapabilities, VoiceServerControl, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason() (+30 more)

### Community 43 - "BackgroundTask"
Cohesion: 0.04
Nodes (54): Connection, BackgroundAgentSeed, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask() (+46 more)

### Community 44 - "active-sessions.ts"
Cohesion: 0.04
Nodes (71): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+63 more)

### Community 45 - "session-categories.ts"
Cohesion: 0.05
Nodes (68): categories(), createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema (+60 more)

### Community 46 - "react"
Cohesion: 0.04
Nodes (62): react, fillStatusRow(), AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), filterSentMessages(), SentHistoryContext, ComposerActions() (+54 more)

### Community 47 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (54): CopilotSessionLike, CopilotTasksApi, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery() (+46 more)

### Community 48 - "ScheduleRun"
Cohesion: 0.07
Nodes (26): provenance(), SessionScheduleLauncher, NoopScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS (+18 more)

### Community 49 - "transcription-model-routes.test.ts"
Cohesion: 0.04
Nodes (40): InstantChild, ParakeetChildOptions, abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetUnavailableError (+32 more)

### Community 50 - "RemoteNodeClient"
Cohesion: 0.04
Nodes (23): RemoteResync, RemoteSessionRead, keepEventSocketAlive(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers (+15 more)

### Community 51 - "Foundation"
Cohesion: 0.04
Nodes (57): Attachment, Multipart, Bool, Int, Key, Self, URL, ImageUse (+49 more)

### Community 52 - "transcription-service.ts"
Cohesion: 0.04
Nodes (56): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+48 more)

### Community 53 - "V2Accent"
Cohesion: 0.03
Nodes (71): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+63 more)

### Community 54 - "manager-tools.ts"
Cohesion: 0.04
Nodes (50): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+42 more)

### Community 55 - ".sendAdmittedWithBackend"
Cohesion: 0.04
Nodes (21): commandShortcut(), isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), slashCommandParts(), terminalAnswerRefused(), terminalComposerUnreadable(), typedSlashCommand() (+13 more)

### Community 56 - "TranscriptSelection"
Cohesion: 0.05
Nodes (45): CGRect, TranscriptAutoscroll, .messages, SessionValue, id, path, title, SessionValueActions (+37 more)

### Community 57 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (48): publicSnapshot(), assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS (+40 more)

### Community 58 - "computer-manager.ts"
Cohesion: 0.07
Nodes (56): ActiveClaudeQuery, ClaudeResources, ComputerManagerEvents, RemoteSessionListing, RemoteNodeRedirectError, releases, session, snapshot (+48 more)

### Community 59 - "oracle-voice.ts"
Cohesion: 0.06
Nodes (53): apps, directories, DEFAULT_VOICE_BACKEND_LIMITS, VoiceBackendDisconnectCause, VoiceBackendOutput, closeReason(), exactArrayBuffer(), rawDataBuffer() (+45 more)

### Community 60 - "shared/settings-profile.ts"
Cohesion: 0.05
Nodes (57): WorkspaceFixtureState, profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+49 more)

### Community 61 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 62 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (40): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+32 more)

### Community 63 - "CopilotClientLike"
Cohesion: 0.03
Nodes (59): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+51 more)

### Community 64 - "tmux-test-helpers.ts"
Cohesion: 0.05
Nodes (69): directories, execFileAsync, processExists(), procStatReads, tmuxSessions, waitForProcessExit(), exec, formFixture() (+61 more)

### Community 65 - "ManagerStore"
Cohesion: 0.06
Nodes (29): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, openStore() (+21 more)

### Community 66 - "ManagerAgent"
Cohesion: 0.07
Nodes (14): checkContent(), delay(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime(), capturePrompt(), start() (+6 more)

### Community 67 - "schedules.ts"
Cohesion: 0.05
Nodes (69): JournalRecorderOptions, recordScheduleProposals(), proposalInput, ScheduleAttentionSession, recordScheduleReplacement(), pairingMetadata, pairingPins, pairingSnapshot (+61 more)

### Community 68 - "contracts.ts"
Cohesion: 0.04
Nodes (64): directories, disk, StoredNodeIdentity, StoredNodeIdentityV1, LaunchPrimitives, ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle() (+56 more)

### Community 69 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 70 - "send-matrix.integration.test.ts"
Cohesion: 0.04
Nodes (65): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, contiguousLogStart(), copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes (+57 more)

### Community 71 - "transcription-engine-config.ts"
Cohesion: 0.05
Nodes (62): ENVIRONMENT, Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata() (+54 more)

### Community 72 - "notification-classifier.ts"
Cohesion: 0.06
Nodes (44): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), center() (+36 more)

### Community 73 - "OracleDreamer.tsx"
Cohesion: 0.05
Nodes (59): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), probeHubConnection(), responseError(), unanswered(), causeFromError(), causeFromGatewayStatus(), causeFromNoAnswer() (+51 more)

### Community 74 - "TunnelProvider"
Cohesion: 0.04
Nodes (49): TunnelProvider, entra, github, .name, LoginPreview, .provider, DevicePrompt, Bool (+41 more)

### Community 75 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (28): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+20 more)

### Community 76 - "TranscriptExcerpt"
Cohesion: 0.08
Nodes (45): KnowledgeRoot, Details, exact(), Frozen, .fields, Point, Bool, Int (+37 more)

### Community 77 - "schedule-recurrence.ts"
Cohesion: 0.06
Nodes (61): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+53 more)

### Community 78 - "TunnelGrant"
Cohesion: 0.04
Nodes (52): DevTunnel, .browserOnly, .tunnel, PhoneAuthorization, Bool, Date, UInt16, URLRequest (+44 more)

### Community 79 - "PanelLayout"
Cohesion: 0.05
Nodes (51): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+43 more)

### Community 80 - "Composer"
Cohesion: 0.05
Nodes (50): Composer, .action, .active, .delegate, .enabled, .field, .foreground, .messageBar (+42 more)

### Community 81 - "notification-center.ts"
Cohesion: 0.06
Nodes (43): booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity, kind (+35 more)

### Community 82 - "session-knowledge-store.ts"
Cohesion: 0.05
Nodes (38): bindingKey(), bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema (+30 more)

### Community 83 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (41): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+33 more)

### Community 84 - "UserInputReplyInput"
Cohesion: 0.07
Nodes (18): createStatusTracker(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), persistedFormAnswer(), statusFromEvents(), TerminalFormContinuation (+10 more)

### Community 85 - "ManagerMessage"
Cohesion: 0.05
Nodes (23): FakeManager, FakeVoiceState, confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent (+15 more)

### Community 86 - "oracle-task-store.ts"
Cohesion: 0.08
Nodes (43): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+35 more)

### Community 87 - "controls.tsx"
Cohesion: 0.06
Nodes (51): compactTokens(), contextSizeLabel(), ContextTier, RuntimeModelOption, modelSwitchTarget(), configureRuntime(), getRuntimeOptions(), shortcutKeys() (+43 more)

### Community 88 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 89 - "dictation.ts"
Cohesion: 0.07
Nodes (36): directory, { values }, workflows, pnpm, onlyBuiltDependencies, ffmpeg-static, ConnectionContext, DEFAULT_LIMITS (+28 more)

### Community 90 - "V2ButtonStyle"
Cohesion: 0.06
Nodes (40): Additional, Error, CategoryMenu, .body, .categories, .editor, .p, .space (+32 more)

### Community 91 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (54): appliedRequestSchema, auditSchema, authorityOrigin, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema (+46 more)

### Community 92 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (40): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+32 more)

### Community 93 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (35): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+27 more)

### Community 94 - "appChecks"
Cohesion: 0.12
Nodes (36): Result, appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault (+28 more)

### Community 95 - "manager-agent.ts"
Cohesion: 0.07
Nodes (46): DreamerProgressEntry, DreamerProgressView, automaticPayload(), discover(), isPending(), isQueued(), ManagerAgentOptions, messagePriority() (+38 more)

### Community 96 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (45): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond() (+37 more)

### Community 97 - "recovery-resend-durability.test.ts"
Cohesion: 0.04
Nodes (34): directories, directories, disk, gate(), gates, initialize(), PublicSessionValue, runtimes (+26 more)

### Community 98 - "dreamer-service.ts"
Cohesion: 0.07
Nodes (46): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+38 more)

### Community 99 - "sampler.ts"
Cohesion: 0.08
Nodes (47): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+39 more)

### Community 100 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (20): DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_PROTOCOL, DictationClientMessage, PcmCapture, cancelled(), ClientDeps, ClientState (+12 more)

### Community 101 - "Message"
Cohesion: 0.06
Nodes (34): SentCursor, SentFilter, SentHistory, SentPage, Session, Bool, Int, MainActor (+26 more)

### Community 102 - "DreamerService"
Cohesion: 0.11
Nodes (15): boundedText(), digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), safeRunError(), unavailableSnapshot(), uniqueSessionRefs() (+7 more)

### Community 103 - "SchedulerStore"
Cohesion: 0.11
Nodes (10): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), retainedHistory(), ScheduleProposal (+2 more)

### Community 104 - "PhoneUITests"
Cohesion: 0.09
Nodes (9): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, XCTest (+1 more)

### Community 105 - "fake-voice.ts"
Cohesion: 0.07
Nodes (9): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, installFakeBrowserVoice(), ScriptedUtterance, startFixtureServer() (+1 more)

### Community 106 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (23): sameSettingValue(), SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom(), appearanceStorageKey (+15 more)

### Community 107 - "ManagedAccess"
Cohesion: 0.10
Nodes (28): EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess, .authorization (+20 more)

### Community 108 - "NativeLogins"
Cohesion: 0.09
Nodes (31): LoginVault, LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved (+23 more)

### Community 109 - "VoiceDraft"
Cohesion: 0.10
Nodes (30): LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool, Duration (+22 more)

### Community 110 - "Transcript"
Cohesion: 0.06
Nodes (41): QueueStrip, .body, Bool, Session, Target, Conversation, .body, .space (+33 more)

### Community 111 - "manager-proactive-coordinator.ts"
Cohesion: 0.08
Nodes (15): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions, ProactiveManager, SessionLifecycle (+7 more)

### Community 112 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 113 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (30): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+22 more)

### Community 114 - "background-task-adapter.ts"
Cohesion: 0.12
Nodes (47): addActivity(), backgroundHandoff(), BackgroundTaskEventOptions, booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, copyTask() (+39 more)

### Community 115 - "FakeSessionService"
Cohesion: 0.06
Nodes (4): FakeSessionService, RelaunchRuntime, AgentMode, ConfigureRuntimeInput

### Community 116 - "session-category-routes.test.ts"
Cohesion: 0.09
Nodes (25): directories, fakeManager(), host, hub(), members(), startHub(), stores(), directories (+17 more)

### Community 117 - "Data"
Cohesion: 0.09
Nodes (23): DeviceSeal, DraftArchive, .directory, Entry, Envelope, Keys, Bool, Key (+15 more)

### Community 118 - "TranscriptText"
Cohesion: 0.07
Nodes (34): Anchor, NSPoint, WindowProbe, Metrics, AttributedString, Bool, CGFloat, CGRect (+26 more)

### Community 119 - "ComputerRegistry"
Cohesion: 0.07
Nodes (20): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+12 more)

### Community 120 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (19): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+11 more)

### Community 121 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 122 - "SideComposer"
Cohesion: 0.08
Nodes (29): SideThread, .pending, Bool, Never, Target, Task, UUID, .messageField (+21 more)

### Community 123 - "V2Controls.swift"
Cohesion: 0.07
Nodes (31): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, AppearanceScope, Content (+23 more)

### Community 124 - "Preferences"
Cohesion: 0.06
Nodes (35): Preferences, .appDetails, .body, .detail, .hasHub, .missingRoster, .p, .pages (+27 more)

### Community 125 - "BrowserLogin"
Cohesion: 0.08
Nodes (28): AccessBrowser, .waiting, async, Bool, CheckedContinuation, Error, MainActor, Result (+20 more)

### Community 126 - "kept-audio.ts"
Cohesion: 0.12
Nodes (29): getTranscriptionOwner(), transcribeAudio(), keepingAudio(), changed(), database(), discardRecording(), discardRecordings(), finishRecording() (+21 more)

### Community 127 - "ASRAsset"
Cohesion: 0.11
Nodes (25): .selectedModel, ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming (+17 more)

### Community 128 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 129 - "live-dictation-benchmark.ts"
Cohesion: 0.09
Nodes (28): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+20 more)

### Community 130 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 131 - "normalizeKnowledgeRelativePath"
Cohesion: 0.09
Nodes (33): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+25 more)

### Community 132 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 133 - "use-live-dictation.ts"
Cohesion: 0.10
Nodes (27): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+19 more)

### Community 134 - "LocalDocumentPanel"
Cohesion: 0.08
Nodes (29): Bool, Page, WKWebView, EnvironmentValues, .documentViewport, LocalDocumentPanel, .body, .height (+21 more)

### Community 135 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 136 - "LoginIssue"
Cohesion: 0.07
Nodes (33): LoginClient, CheckedContinuation, Error, Int, Never, NSXPCConnection, Result, Task (+25 more)

### Community 137 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 138 - "manager-agent.test.ts"
Cohesion: 0.07
Nodes (18): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, computers, fail(), FakeClient (+10 more)

### Community 139 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (31): benchmarkState(), now(), openFixture(), isMissing(), ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS (+23 more)

### Community 140 - "DeviceSpeech"
Cohesion: 0.10
Nodes (25): DeviceSpeech, .level, .needsPermission, Fault, interrupted, unavailable, SpeechMicrophone, .level (+17 more)

### Community 141 - "Graphite"
Cohesion: 0.06
Nodes (32): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+24 more)

### Community 142 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 143 - "terminal-session.test.ts"
Cohesion: 0.08
Nodes (30): parseTerminalUpdateNotice(), terminalChecklistState(), terminalFormCommitKeys(), bracketedTabPane, clearFixture(), deliveryFixture(), desktopInstallPane, directories (+22 more)

### Community 144 - "VoiceCapture"
Cohesion: 0.13
Nodes (7): captureFailure(), permissionError(), harness(), VoiceCapture, VoiceCaptureError, VoiceCaptureOptions, FakeCapture

### Community 145 - "client.test.ts"
Cohesion: 0.07
Nodes (9): OracleVoiceClientDependencies, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness(), isBrowserClientCloseCode(), jsonResponse() (+1 more)

### Community 146 - "dependencies"
Cohesion: 0.05
Nodes (37): @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities, fastify, @fastify/multipart, @fastify/static, ffmpeg-static, @github/copilot-sdk (+29 more)

### Community 147 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (26): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+18 more)

### Community 148 - "ChatMessage"
Cohesion: 0.09
Nodes (29): TranscriptBuilder, StoredSession, ChatMessage, TranscriptWindow, activityKindFromMessage(), activityFoldOpen(), ActivityFoldState, ActivityFoldStates (+21 more)

### Community 149 - "session-prefetch.ts"
Cohesion: 0.09
Nodes (24): PASSIVE_READS_SINCE, versionReadsPassively(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS (+16 more)

### Community 150 - "manager.ts"
Cohesion: 0.09
Nodes (27): CreationRuntime, ManagerState, trusted, RuntimeReasoningEffort, MANAGER_REMOVED_ATTACHMENTS_REASON, ManagerAutomaticContext, ManagerMessageRole, ManagerMessageState (+19 more)

### Community 151 - "session-unread.pw.ts"
Cohesion: 0.07
Nodes (22): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+14 more)

### Community 152 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 153 - "oracle-voice-security.test.ts"
Cohesion: 0.07
Nodes (21): FakeVoiceEngineCall, VoiceStartUtterance, apps, BlockingEngine, config, configFixture(), connect(), createManager() (+13 more)

### Community 154 - "session-launcher.ts"
Cohesion: 0.08
Nodes (16): delay(), requireFolderTrust(), sameFolder(), SessionFolderTrustPolicy, SessionLaunch, SessionLauncher, SessionLauncherHost, SessionLauncherOptions (+8 more)

### Community 155 - "tmux-socket-routing.ts"
Cohesion: 0.09
Nodes (27): safeWindowName(), foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace (+19 more)

### Community 156 - "oracle-voice/capture.ts"
Cohesion: 0.07
Nodes (17): BufferedFrame, defaultAudioContext(), positiveLimit(), QueuedAudio, CaptureControl, validateIdentity(), VoiceCaptureDependencies, VoiceCaptureErrorCode (+9 more)

### Community 157 - "ReaderWindow"
Cohesion: 0.11
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 158 - "host-telemetry.ts"
Cohesion: 0.09
Nodes (29): HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, emit(), aggregate (+21 more)

### Community 159 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 160 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (31): WorkspaceEntry, listKnowledgeEntries(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain() (+23 more)

### Community 161 - "pipeline.test.tsx"
Cohesion: 0.12
Nodes (25): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+17 more)

### Community 162 - "cli-canary.ts"
Cohesion: 0.12
Nodes (15): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+7 more)

### Community 163 - "Sidebar"
Cohesion: 0.09
Nodes (22): .remaining, Group, .id, SidebarRows, Bool, Category, Int, Key (+14 more)

### Community 164 - "closed-sessions.ts"
Cohesion: 0.09
Nodes (18): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, blockParents, CLOSED_SESSION_RETENTION_MS, closedCapitals(), closedSessionContext() (+10 more)

### Community 165 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 166 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.09
Nodes (27): composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin() (+19 more)

### Community 167 - "PhoneSystemBrowser"
Cohesion: 0.10
Nodes (21): PhoneLogin, PhoneLoginBrowser, Bool, Key, Pending, PhoneSystemBrowser, CheckedContinuation, Error (+13 more)

### Community 168 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 169 - "session-reorder.pw.ts"
Cohesion: 0.07
Nodes (20): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+12 more)

### Community 170 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (15): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), launchIdentitySchema (+7 more)

### Community 171 - "PromptCards.tsx"
Cohesion: 0.10
Nodes (22): PLAN_FEEDBACK_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, UserInputField, externalLinkProps(), MarkdownLink(), markdownLinks, newTab, actionLabels (+14 more)

### Community 172 - "PhoneComposer"
Cohesion: 0.09
Nodes (22): ComposerInput, DraftEditor, PhoneComposer, .hint, .oracle, .queue, .unsupported, PhoneQuestion (+14 more)

### Community 173 - "session-transcript.ts"
Cohesion: 0.12
Nodes (24): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), slowFork(), upsertSessionSnapshot(), prefetchCandidates(), carrySnapshotTranscripts(), currentSessionEventSequence(), nextSessionEventSequence() (+16 more)

### Community 174 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 175 - "ASRDecoder"
Cohesion: 0.13
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 176 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 177 - "session-patch-browser.ts"
Cohesion: 0.13
Nodes (26): advance(), connections, content(), FrameMeasurement, instrument(), lastHeading(), message(), open() (+18 more)

### Community 178 - "session-reply-durability.test.ts"
Cohesion: 0.11
Nodes (21): AdmittedSend, answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), clearedAnswerFixture() (+13 more)

### Community 179 - "DialogFrame.tsx"
Cohesion: 0.12
Nodes (21): refocusLostQueueHold(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners (+13 more)

### Community 180 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 181 - "transport.test.ts"
Cohesion: 0.10
Nodes (18): hubOptions(), prefixes, session, trusted, untrusted, ProcessScanContext, HostTelemetryService, HOST_TELEMETRY_MAX_QUEUE_BYTES (+10 more)

### Community 182 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord(), ManagerStructuredMemoryFormattedContext (+15 more)

### Community 183 - "ASRInventory"
Cohesion: 0.12
Nodes (18): Action, ASRInventory, .busy, Bool, Error, Set, Task, Void (+10 more)

### Community 184 - "Focus"
Cohesion: 0.09
Nodes (21): Focus, oracle, search, session, side, transcript, Inspector, .body (+13 more)

### Community 185 - "service.ts"
Cohesion: 0.14
Nodes (11): HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryTarget, HostTelemetrySocket, HOST_TELEMETRY_INVALID_CODE (+3 more)

### Community 186 - "ManagerAttachment"
Cohesion: 0.16
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 187 - "Profiles"
Cohesion: 0.13
Nodes (14): Mode, .connectTitle, native, signedIn, web, Profile, .address, ProfileOffer (+6 more)

### Community 188 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 189 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 190 - "session-scope.test.ts"
Cohesion: 0.13
Nodes (15): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+7 more)

### Community 191 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 192 - "ActivityRow.tsx"
Cohesion: 0.22
Nodes (17): TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), ActivityFocusHandoff, activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText() (+9 more)

### Community 193 - "Error"
Cohesion: 0.10
Nodes (18): selectedSpeechSource(), ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream (+10 more)

### Community 194 - ".toolHost"
Cohesion: 0.13
Nodes (3): ManagerHub, PermissionReplyInput, RenameSessionInput

### Community 195 - "markdown-navigation.ts"
Cohesion: 0.16
Nodes (21): followMarkdownLink(), MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource() (+13 more)

### Community 196 - "transcript-window.ts"
Cohesion: 0.21
Nodes (11): carriedBefore(), pageTranscript(), pageWholeSession(), row(), transcriptMoved(), transcriptOf(), TranscriptPage, TranscriptPageQuery (+3 more)

### Community 197 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 198 - "BackgroundTasksDialog.tsx"
Cohesion: 0.16
Nodes (18): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+10 more)

### Community 199 - "renderer.ts"
Cohesion: 0.14
Nodes (11): render, scope, DocumentRenderEvent, createWorkerRenderer(), defaultDocumentRenderer(), RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 200 - "ASRSpeech"
Cohesion: 0.15
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 201 - "HubSignal"
Cohesion: 0.12
Nodes (17): EventFeed, EventUpgradeError, unauthorized, HubSignal, catalog, oracle, roster, tail (+9 more)

### Community 202 - "OraclePose"
Cohesion: 0.10
Nodes (20): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+12 more)

### Community 203 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 204 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 205 - "schedule-notification-service.test.ts"
Cohesion: 0.17
Nodes (6): ScheduleNotificationService, input(), now, run(), ScheduleRunNotification, SchedulerChanged

### Community 206 - "ReaderWorkspace"
Cohesion: 0.12
Nodes (13): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+5 more)

### Community 207 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 208 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 209 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 210 - "ManagerStructuredMemoryStore"
Cohesion: 0.19
Nodes (4): ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, ManagerStructuredMemoryStore, open()

### Community 211 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 212 - "HostMonitorView.test.tsx"
Cohesion: 0.19
Nodes (16): HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics, snapshot, Socket, bytes() (+8 more)

### Community 213 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 214 - "ProfileError"
Cohesion: 0.11
Nodes (19): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+11 more)

### Community 215 - "LocalDocumentRenderer"
Cohesion: 0.18
Nodes (11): LocalDocumentRenderer, .shell, LocalPage, Bool, CGFloat, Never, Task, Void (+3 more)

### Community 216 - "live-dictation.pw.ts"
Cohesion: 0.14
Nodes (13): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+5 more)

### Community 217 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 218 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 219 - "HostTelemetrySampler"
Cohesion: 0.20
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 220 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 221 - ".correct"
Cohesion: 0.26
Nodes (7): digest(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 222 - "MermaidDiagram.tsx"
Cohesion: 0.18
Nodes (17): claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing, ExpandedMermaid(), hideMermaidTooltips(), keepTooltipInView(), measuringContainer() (+9 more)

### Community 223 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (11): LocalDocumentRenderer, .shell, Bool, CGFloat, Never, Task, Void, WKContentRuleList (+3 more)

### Community 224 - ".webView"
Cohesion: 0.11
Nodes (17): CGSize, Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction (+9 more)

### Community 225 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 226 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 227 - "oracle-status.test.ts"
Cohesion: 0.20
Nodes (14): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+6 more)

### Community 228 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), credential(), denyOnly (+8 more)

### Community 229 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 230 - "session-reference.ts"
Cohesion: 0.20
Nodes (14): cut(), literal(), quoted(), renderSessionReference(), states, at(), message(), render() (+6 more)

### Community 231 - "pipeline.ts"
Cohesion: 0.19
Nodes (17): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+9 more)

### Community 232 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 233 - "microphone.ts"
Cohesion: 0.24
Nodes (13): layOut(), CONSTRAINTS, forget(), keepReady(), letGo(), microphonePermission(), openMicrophone, stopTracks() (+5 more)

### Community 234 - "OracleConversation"
Cohesion: 0.17
Nodes (9): AnyObject, LocalSpeechOutput, LocalSpeechReply, OracleConversation, .speaking, Bool, Target, UUID (+1 more)

### Community 235 - "LocalSpeechModel"
Cohesion: 0.15
Nodes (10): LocalSpeechModel, downloading, installed, missing, unsupported, NoAudio, .level, Float (+2 more)

### Community 236 - "FixtureAudio"
Cohesion: 0.17
Nodes (6): FixtureAudio, Float, Locale, MainActor, Void, .report

### Community 237 - ".webView"
Cohesion: 0.12
Nodes (15): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+7 more)

### Community 238 - "ReadingBlocks"
Cohesion: 0.20
Nodes (14): DocumentPicture, .body, ReadingBlocks, .blocks, .body, async, Bool, CGFloat (+6 more)

### Community 239 - "multi-node.test.ts"
Cohesion: 0.17
Nodes (9): ClaudeFakeSessionService, directories, pairedHub(), routingFixture(), session(), temporaryDirectory(), voiceControlQueues, voiceControlWaiters (+1 more)

### Community 240 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 241 - "ActivityDetails.tsx"
Cohesion: 0.28
Nodes (14): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, ActivityDetail, activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail() (+6 more)

### Community 242 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 243 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 244 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 245 - "ConversationAttachment.tsx"
Cohesion: 0.24
Nodes (12): CopyTextButton(), copy(), copyText(), copyWithSelection(), AttachmentChip(), copy(), ConversationAttachmentParagraph(), conversationAttachmentPrefix (+4 more)

### Community 246 - "use-markdown-document.test.tsx"
Cohesion: 0.15
Nodes (7): drawnInParts(), RenderedDocumentTree, DocumentRenderer, DocumentRendererContext, components, Reader(), show()

### Community 247 - "AppDelegate"
Cohesion: 0.19
Nodes (4): AppDelegate, NSMenu, NSApplication, NSApplicationDelegate

### Community 248 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 249 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 251 - "RuntimeStatus.tsx"
Cohesion: 0.32
Nodes (8): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), glyphs, ModelFamilyIcon(), RuntimeModelName()

### Community 252 - "BackgroundTasksDialog.test.tsx"
Cohesion: 0.29
Nodes (10): BackgroundTasksDialog(), ago(), NOW, SheetProps, task(), BackgroundTasksStatus(), backgroundTaskCountLabel(), backgroundTaskCounts (+2 more)

### Community 254 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 255 - "dreamer-service.test.ts"
Cohesion: 0.15
Nodes (3): DreamerMemoryMetadataRecord, directories, enabledSettings()

### Community 256 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 257 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 258 - "LiveDictationCallbacks"
Cohesion: 0.17
Nodes (3): LiveDictationCallbacks, LiveDictationClientLike, FakeClient

### Community 259 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 260 - "SampleSpeech"
Cohesion: 0.21
Nodes (4): SampleSpeech, Float, Locale, MainActor

### Community 261 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 263 - "background-task-adapter.test.ts"
Cohesion: 0.20
Nodes (11): attachmentModeValue(), MAX_BACKGROUND_TASKS, MAX_TASK_ACTIVITY_LINES, MAX_TASK_TEXT_LENGTH, normalizeBackgroundTask(), normalizeBackgroundTaskStatus(), numberValue(), progressValue() (+3 more)

### Community 264 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 265 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (12): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+4 more)

### Community 266 - "requireValid"
Cohesion: 0.35
Nodes (11): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), publicPoint(), readProfile() (+3 more)

### Community 267 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 268 - "ActivityRow.test.tsx"
Cohesion: 0.20
Nodes (7): ActivityStatus, ActivityRow, bashDetail(), output, raw, runningDetail(), text()

### Community 269 - "DictationStatus.tsx"
Cohesion: 0.27
Nodes (8): ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), createPcmLevelMeter(), ListeningLevelSource, ListeningVisual(), meterPath(), LiveDictationStatus

### Community 270 - "MacReplySpeaker"
Cohesion: 0.27
Nodes (8): MacReplySpeaker, .body, Bool, MainActor, Void, AVSpeechSynthesizer, AVSpeechSynthesizerDelegate, AVSpeechUtterance

### Community 271 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 272 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 273 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 274 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 275 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 276 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 277 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 278 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 279 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 280 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 281 - "terminal-approval-events.ts"
Cohesion: 0.29
Nodes (9): completedOperation, oneLine(), operation, Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff() (+1 more)

### Community 282 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 283 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 284 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 285 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 286 - "recovery-context.ts"
Cohesion: 0.33
Nodes (6): BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes()

### Community 287 - "keep-awake.ts"
Cohesion: 0.44
Nodes (6): keepAwake(), letGo(), locks, request(), returned(), useKeepAwake()

### Community 288 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 289 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 290 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 291 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 292 - "package.json"
Cohesion: 0.25
Nodes (7): engines, node, name, packageManager, private, type, version

### Community 293 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 294 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 295 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 296 - "scroll-box.test.ts"
Cohesion: 0.32
Nodes (3): pressButton(), resizeMessage(), setHeight()

### Community 298 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 299 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 301 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 302 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 306 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 307 - "Directory.Item"
Cohesion: 0.50
Nodes (4): Directory.Item, .directory, Bool, Self

### Community 310 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 311 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2490 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2485 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4430 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **39 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Desk` connect `Desk` to `Workspace`, `Sidebar`, `KnowledgeBrowser`, `String`, `SideComposer`, `ProfileSession`, `LoginIssue`, `TunnelGrant`, `PanelLayout`, `Binding`, `Foundation`, `V2Accent`, `AppDelegate`, `Focus`, `V2ButtonStyle`, `BrowserLogin`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `Workspace` connect `Workspace` to `KnowledgeBrowser`, `String`, `Message`, `AdminComputer`, `Hub`, `OracleConversation`, `VoiceDraft`, `Binding`, `HubSchedule`, `Data`, `V2Accent`, `SideComposer`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `buildApp()` connect `app.ts` to `AgentService`, `SessionDetail`, `dreamer-routes.ts`, `remote-node-client.ts`, `transcription-models.ts`, `sections.tsx`, `oracle-voice-config.ts`, `hub-routes.ts`, `ClaudeAgentService`, `push-notification-service.ts`, `oracle-voice-worker.ts`, `ManagedSession`, `oracle-voice-integration.test.ts`, `claude-agent-service.ts`, `cli-canary.ts`, `shared/audio-owners.ts`, `KnowledgeStore`, `pwa.ts`, `ScheduleWorktreeService`, `session-categories.ts`, `ScheduleRun`, `transcription-model-routes.test.ts`, `transcription-service.ts`, `transport.test.ts`, `service.ts`, `shared/settings-profile.ts`, `dictation-routes.test.ts`, `ManagerStore`, `ManagerAgent`, `schedules.ts`, `transcription-engine-config.ts`, `notification-classifier.ts`, `OracleDreamer.tsx`, `LastOpenedSessionStore`, `schedule-notification-service.test.ts`, `ManagerProactiveInbox`, `ManagerStructuredMemoryStore`, `notification-center.ts`, `session-knowledge-store.ts`, `ManagerMessage`, `oracle-task-store.ts`, `HostTelemetrySampler`, `speech-model-downloads.ts`, `DreamerService`, `SchedulerStore`, `manager-proactive-coordinator.ts`, `session-category-routes.test.ts`, `ComputerRegistry`, `server/skill-settings.ts`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `referToSession()`) actually correct?**
  _`AppWorkspace()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2490 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.015842189494884105 - nodes in this community are weakly interconnected._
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
