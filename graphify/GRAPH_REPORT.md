# Agentic Remote - Graphify code map

Snapshot: `217d6b24f18c1a100f862dfad8d8699e88c544a6f9217e9ef06cf781664a489d`

Source checkout: `ca983e61ce129049d5de608880ffd39156f80a93`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 809 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 809 files · ~1,433,448 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 11189 nodes · 32497 edges · 308 communities (264 shown, 27 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 1484 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- api.ts
- AgentService
- SessionStore
- agent-service.ts
- SessionDetail
- App.tsx
- remote-node-client.ts
- BackgroundTaskSnapshot
- app.ts
- sections.tsx
- ComputerSummary
- multi-node.test.ts
- transcription-service.ts
- SessionService
- ManagedSession
- KnowledgeStore
- dictation-routes.test.ts
- SpeechModelId
- computer-manager.ts
- manager-tools.ts
- transcription-models.ts
- contracts.ts
- transcription-engine-config.ts
- background-task-adapter.ts
- ManagerAssistant.tsx
- agentic-remote-promotion-monitor
- session-store-providers.test.ts
- hub-routes.ts
- oracle-voice-child.ts
- active-sessions.ts
- oracle-voice-benchmark.ts
- oracle-voice-soak.ts
- manager-store.ts
- ManagerMessage
- agent-service.test.ts
- dreamer-store.ts
- ManagerAgent
- pwa.ts
- VoiceClientControl
- OracleDreamer.tsx
- .sendInternal
- session-knowledge-store.ts
- oracle-voice-routes.test.ts
- terminal-session.ts
- CopilotClientLike
- controls.tsx
- oracle-voice-integration.test.ts
- parakeet-worker.ts
- FakeVoiceEngine
- OracleVoiceCoordinator
- ChatMessage
- ui-locks.pw.ts
- manager-agent.ts
- client.ts
- TmuxTerminalSessionController
- oracle-voice-worker.ts
- agentic-remote
- .sendAdmittedWithBackend
- oracle-voice-session.ts
- parakeet-child.ts
- speech-model-downloads.ts
- tmux-test-helpers.ts
- manager-structured-memory-validation.ts
- node-routes.ts
- SchedulerStore
- ManagerStore
- sampler.ts
- oracle-voice-coordinator.ts
- schedules.ts
- oracle-task-store.ts
- tmux-errors.integration.test.ts
- DreamerService
- agentic-remote-gate
- setupWorkspaceFixture
- UserInputReplyInput
- dreamer-progress.ts
- terminal-startup-queue.test.ts
- push-notification-service.ts
- oracle-voice.ts
- session-categories.ts
- ScheduleRun
- bundle
- SchedulerDispatcher
- FakeVoiceController
- terminal-session.test.ts
- shell.ts
- VoicePlayback
- manager-proactive-coordinator.ts
- oracle-voice-config.ts
- manager-structured-memory.ts
- send-matrix.integration.test.ts
- client.test.ts
- lib.rs
- dreamer-planner.ts
- PushNotificationService
- schedule-recurrence.ts
- dependencies
- devDependencies
- workspace-fixtures.ts
- shared/settings-profile.ts
- notification-store.ts
- agentic-remote-promotion-setup
- config.rs
- react
- dreamer-service.ts
- response-compression.test.ts
- scheduler.test.ts
- manager-agent.test.ts
- manager-proactive-inbox.ts
- BackgroundTasksDialog.tsx
- session-prefetch.ts
- session-unread.pw.ts
- ScheduleForm.tsx
- notification-classifier.ts
- markdown-navigation.ts
- knowledge-tree.ts
- cli-canary.ts
- SessionOrderStore
- oracle-voice-child.test.ts
- oracle-voice-segments.ts
- real-voice.ts
- ManagerStructuredMemoryStore
- settings-profile-store.ts
- remote-voice-client.ts
- useLiveDictation
- src/settings-profile.ts
- use-markdown-document.ts
- capture-workspace.ts
- session-directory.ts
- startup-phases.test.ts
- manager-structured-memory-search.ts
- session-transcript.ts
- use-markdown-document.test.tsx
- notifications.ts
- check-workspace-review-regressions.ts
- session-patch-browser.ts
- ManagerAttachment
- oracle-voice-security.test.ts
- scripts
- dictation/capture.ts
- use-oracle-conversation.test.tsx
- HubEvent
- service.ts
- workspace-browser.ts
- SettingsProfileClient
- session-patches.test.ts
- HostMonitorView.test.tsx
- LiveDictationSession
- notification-center.ts
- VoiceAudioFrame
- session-category-routes.ts
- server/skill-settings.ts
- compilerOptions
- full-gate.test.ts
- session-reply-durability.test.ts
- tmux-errors.ts
- vite.config.ts
- BackgroundTask
- transport.test.ts
- transcription-model-routes.test.ts
- pipeline.ts
- use-live-dictation.ts
- host-telemetry.ts
- ManagerProactiveInbox
- SessionCategoryStore
- ActivityDetails.tsx
- compilerOptions
- transcript-window.ts
- LastOpenedSessionStore
- .observe
- schedule-notification-service.test.ts
- Avatar.tsx
- composer/types.ts
- live-dictation-client.test.ts
- oracle-status.test.ts
- compilerOptions
- live-dictation-session.test.ts
- OnlineRecognizer
- use-oracle-settings.ts
- pipeline.test.tsx
- MessageTime.tsx
- compilerOptions
- LiveDecodeResult
- compilerOptions
- HostTelemetrySampler
- ScheduleProposalCards.tsx
- use-session-knowledge-root.ts
- session-reorder.pw.ts
- scripts
- dreamer-schedule.ts
- ManagerMemory
- promotion-monitor.test.ts
- session-resource-clear.test.ts
- PromptCards.tsx
- LiveDictationClient
- sent-message.ts
- BoundedQueue
- ReaderWorkspace
- settings-profile.test.ts
- live-dictation-session.ts
- SessionPublications
- launch-identity.test.ts
- closed-session-sweeper.ts
- manager-runtime.ts
- .toolHost
- package.json
- terminal-form-deadline.test.ts
- queued-dispatch.test.ts
- queued-provider-dispatch.test.ts
- server/session-patches.ts
- theme-contrast.test.ts
- background-tasks.ts
- closed-sessions.ts
- pending-echo.ts
- fake-vad.ts
- desktop.json
- session-category-store.ts
- shared/skill-settings.ts
- RuntimeStatus.tsx
- capture-workbench-review.ts
- .oxlintrc.json
- settings-local.json
- dreamer-routes.ts
- push-routes.ts
- PhoneNavBar.tsx
- Pcm16Resampler
- useOracleAttachments
- recently-closed.pw.ts
- manager-proactive-inbox.test.ts
- recovery-seed-guards.test.ts
- SchedulerView.test.tsx
- html-preview.ts
- sign-in-expired.pw.ts
- WordAgreement
- notification-center.integration.test.ts
- SessionAdmissions
- live-dictation.pw.ts
- dataset
- generate-pwa-icons.ts
- remote.ts
- bridge.rs
- WorkspaceFixtureOptions
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- session-category-routes.test.ts
- SkillsSettings.tsx
- build-ui-tokens.ts
- FakeEngine
- release-publication.test.ts
- session-patch-routes.test.ts
- workspace-browser.test.ts
- UserInputFieldControl
- session-list-collisions.test.ts
- composer-layout.test.ts
- HostTelemetryClock
- manager-tools.test.ts
- settings.ts
- DocumentViewControls.tsx
- HostAlertMonitor
- recovery-context.ts
- skill-settings-jsonc.ts
- SentMessages.tsx
- MarkdownCodeBlock.tsx
- api-origin.test.ts
- manager-structured-memory-performance.test.ts
- promotion-setup.test.ts
- markdownComponentsFor
- terminal-send-uncertainty.test.ts
- tmux-fixture-root.test.ts
- PcmCaptureProcessor
- TranscriptBuilder
- DictationLimitError
- version-policy.test.ts
- MermaidDiagram.test.tsx
- tsconfig.json
- @fastify/static
- ffprobe-static
- @github/copilot-sdk
- hast-util-to-jsx-runtime
- lucide-react
- mermaid
- pdfjs-dist
- react-dom
- remark-parse
- web-push
- ws
- sw.js
- recovery-question-styles.test.ts
- agentic-remote-shell

## God Nodes (most connected - your core abstractions)
1. `AppWorkspace()` - 441 edges
2. `SessionDetail` - 335 edges
3. `AgentService` - 333 edges
4. `SessionStore` - 222 edges
5. `ManagedSession` - 192 edges
6. `buildApp()` - 180 edges
7. `ComputerManager` - 136 edges
8. `ClaudeAgentService` - 133 edges
9. `registerHubRoutes()` - 126 edges
10. `RemoteNodeClient` - 105 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts
- `deliver()` --indirect_call--> `content()`  [INFERRED]
  server/agent-service-recovery.test.ts → e2e/session-patch-browser.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (308 total, 27 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (232): terminalSendOptions(), sessionFileValidationError(), askSession(), deleteSession(), getTranscriptionOwner(), saveSessionHidden(), saveSessionUnread(), AppWorkspace() (+224 more)

### Community 1 - "api.ts"
Cohesion: 0.02
Nodes (180): SettingsChange, SettingsProfileKey, TRANSCRIPT_WINDOW, activityArgumentFormats, activityDetailStatuses, activityKinds, addComputer(), addKnowledgeRoot() (+172 more)

### Community 2 - "AgentService"
Cohesion: 0.03
Nodes (6): agentMode(), AgentService, removeCopilotSessionFiles(), RuntimeConfigurationError, isRetainedRefusal(), isAppOnlyQueuedCommand()

### Community 3 - "SessionStore"
Cohesion: 0.03
Nodes (97): complete(), event(), sessionWithLog(), start(), fixture(), restart(), directories, fakeClient() (+89 more)

### Community 4 - "agent-service.ts"
Cohesion: 0.02
Nodes (133): AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor(), activityKind() (+125 more)

### Community 5 - "SessionDetail"
Cohesion: 0.04
Nodes (28): ClaudeAgentService, isMissingClaudeSessionError(), claudeOwner(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery(), ownsDispatchRecovery() (+20 more)

### Community 6 - "App.tsx"
Cohesion: 0.02
Nodes (119): eventReconnectDelay(), isManagerEvent(), listClosedSessions(), ActivityRowStates, sidebarResizeMove(), attachmentId(), bindingMatches(), CapturedTranscriptionOwner (+111 more)

### Community 7 - "remote-node-client.ts"
Cohesion: 0.03
Nodes (56): RemoteResync, RemoteSessionRead, outdatedNode(), keepEventSocketAlive(), pairedNode(), AUDIO_FILENAME_HEADER, AUDIO_TYPE_HEADER, NodeDictationSocketOptions (+48 more)

### Community 8 - "BackgroundTaskSnapshot"
Cohesion: 0.03
Nodes (103): SdkBackgroundTaskSync, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), BackgroundTaskSnapshot, SessionMcpServerSummary, SessionResourceSource, SessionSkillSummary, DEFAULT_COLLAPSED_CATEGORY_SHOWS (+95 more)

### Community 9 - "app.ts"
Cohesion: 0.03
Nodes (78): RFC-9110, fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, root, serve(), work (+70 more)

### Community 10 - "sections.tsx"
Cohesion: 0.04
Nodes (79): hub(), AppVersion, SessionProvenance, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue (+71 more)

### Community 11 - "ComputerSummary"
Cohesion: 0.04
Nodes (83): DelegatedTranscriptionOptions, DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext (+75 more)

### Community 12 - "multi-node.test.ts"
Cohesion: 0.03
Nodes (45): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, CreationRuntime, ClaudeAgentServiceEvents (+37 more)

### Community 13 - "transcription-service.ts"
Cohesion: 0.03
Nodes (66): batchText(), collect(), DelegatedTranscriptionService, oversized(), requireRecordingTarget(), statusCodeOf(), hubComputer, workstation (+58 more)

### Community 14 - "SessionService"
Cohesion: 0.04
Nodes (8): updateComputerForLaunchIdentity(), registerNodeRoutes(), owns(), ProviderSessionService, SessionService, WorkspaceFile, WorkspaceListing, KnowledgeFolderState

### Community 15 - "ManagedSession"
Cohesion: 0.07
Nodes (16): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, registerHubRoutes(), pairedOracleWorker() (+8 more)

### Community 16 - "KnowledgeStore"
Cohesion: 0.03
Nodes (58): ServerRole, SessionMetadataLookup, SessionMuteCarrier, committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation (+50 more)

### Community 17 - "dictation-routes.test.ts"
Cohesion: 0.04
Nodes (55): apps, connect(), Inbox, open(), other, pair(), rawText(), requestJson() (+47 more)

### Community 18 - "SpeechModelId"
Cohesion: 0.04
Nodes (53): BenchmarkProfile, OracleVoiceSttProfile, ParakeetWorkerState, clipped(), CUSTOM_BUILD, directoryBytes(), isFile(), LocalTranscriptionModels (+45 more)

### Community 19 - "computer-manager.ts"
Cohesion: 0.06
Nodes (69): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeInput, PendingClaudePermission (+61 more)

### Community 20 - "manager-tools.ts"
Cohesion: 0.04
Nodes (44): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+36 more)

### Community 21 - "transcription-models.ts"
Cohesion: 0.04
Nodes (73): unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf(), Target (+65 more)

### Community 22 - "contracts.ts"
Cohesion: 0.03
Nodes (61): Seen, PersistedCursor, NotificationCursor, closable(), provider(), Row, apps, dataDirectory() (+53 more)

### Community 23 - "transcription-engine-config.ts"
Cohesion: 0.04
Nodes (60): ENVIRONMENT, Check, checks(), exec, fixture(), fixtures, manifest, archiveMetadata() (+52 more)

### Community 24 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (76): sessionLog(), addActivity(), attachmentModeValue(), backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue(), boundedText() (+68 more)

### Community 25 - "ManagerAssistant.tsx"
Cohesion: 0.04
Nodes (62): MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished, editQueuedManagerMessage(), removeQueuedManagerMessage() (+54 more)

### Community 26 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 27 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (57): ClaudeSdk, cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle(), deferred() (+49 more)

### Community 28 - "hub-routes.ts"
Cohesion: 0.04
Nodes (74): addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema, executeCommandSchema, hostAllowed() (+66 more)

### Community 29 - "oracle-voice-child.ts"
Cohesion: 0.05
Nodes (39): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), defaultSpawnPiper(), errorMessage() (+31 more)

### Community 30 - "active-sessions.ts"
Cohesion: 0.05
Nodes (56): ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks(), groupLockCandidates() (+48 more)

### Community 31 - "oracle-voice-benchmark.ts"
Cohesion: 0.05
Nodes (63): Clip, dictate(), editsFor(), fixtureDirectory, listen(), main(), median(), NoSessions (+55 more)

### Community 32 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 33 - "manager-store.ts"
Cohesion: 0.05
Nodes (51): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, DreamerProgressEntry (+43 more)

### Community 34 - "ManagerMessage"
Cohesion: 0.04
Nodes (28): FakeManager, FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance, Window, execFileAsync, RealVoiceState, ProactiveManager (+20 more)

### Community 35 - "agent-service.test.ts"
Cohesion: 0.04
Nodes (45): CopilotSessionLike, foregroundTurnOpen(), deliver(), holdProbe(), fixtures, gate(), prepare(), releases (+37 more)

### Community 36 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (40): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+32 more)

### Community 37 - "ManagerAgent"
Cohesion: 0.08
Nodes (13): DreamerProgressView, checkContent(), delay(), discover(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime() (+5 more)

### Community 38 - "pwa.ts"
Cohesion: 0.07
Nodes (70): parseAppVersion(), PushDeviceSummary, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError, submissionReceiptFromError(), claimPushDevice() (+62 more)

### Community 39 - "VoiceClientControl"
Cohesion: 0.06
Nodes (25): VoiceClientControl, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), QueuedAudio, CaptureControl (+17 more)

### Community 40 - "OracleDreamer.tsx"
Cohesion: 0.06
Nodes (61): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), createBrowserUuid(), completeDreamerTask(), dispatchDreamerTask(), DreamerApiError, DreamerPlanEdit, DreamerSettingsEdit (+53 more)

### Community 41 - ".sendInternal"
Cohesion: 0.08
Nodes (59): terminalComposerUnreadable(), activeBottomFrame(), backgroundShellsAllow(), captureBeforeDeadline(), captureForReplacement(), capturePane(), cleanDialogLine(), clearAutomaticStartupPrompts() (+51 more)

### Community 42 - "session-knowledge-store.ts"
Cohesion: 0.06
Nodes (39): bindingKey(), bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, nextBindingRevision(), PairingPolicy, PairingRecord (+31 more)

### Community 43 - "oracle-voice-routes.test.ts"
Cohesion: 0.04
Nodes (28): ActiveBackendSession, voiceBackend(), exactArrayBuffer(), nodeVoiceCapabilities(), rawDataBuffer(), rawDataByteLength(), receiveNodeVoiceMessage(), EnabledOracleVoiceConfig (+20 more)

### Community 44 - "terminal-session.ts"
Cohesion: 0.05
Nodes (63): boxedComposerFrame(), busyRowStatus(), captureTerminal(), COMPOSER_PLACEHOLDERS, composerFocusedPanes, composerFrameText(), composerHasFocus(), composerRowText() (+55 more)

### Community 45 - "CopilotClientLike"
Cohesion: 0.05
Nodes (43): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+35 more)

### Community 46 - "controls.tsx"
Cohesion: 0.07
Nodes (59): NewSessionBackendSetting, activateSession(), createSession(), getProviderRuntimeOptions(), getRuntimeOptions(), listDirectories(), listHistory(), AddKnowledgeRootDialog() (+51 more)

### Community 47 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (32): apps, BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket, closeSocket() (+24 more)

### Community 48 - "parakeet-worker.ts"
Cohesion: 0.07
Nodes (24): InstantChild, main(), abortError(), ChildHandle, DecodeRequest, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess (+16 more)

### Community 49 - "FakeVoiceEngine"
Cohesion: 0.05
Nodes (31): apps, directories, FakeVoiceEngine, FakeVoiceEngineCall, identityKey(), isCancelled(), sameGeneration(), config (+23 more)

### Community 50 - "OracleVoiceCoordinator"
Cohesion: 0.09
Nodes (6): errorMessage(), OracleVoiceCoordinator, PendingFinalTurn, withTimeout(), ActiveConversation, VoiceTurnState

### Community 51 - "ChatMessage"
Cohesion: 0.07
Nodes (49): toolCallIdFromActivityId(), ActivityStatus, ChatMessage, ActivityFocusHandoff, activityKindFromMessage(), activityPresentation(), activityStatusFromMessage(), activityStatusGlyph() (+41 more)

### Community 52 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (42): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+34 more)

### Community 53 - "manager-agent.ts"
Cohesion: 0.04
Nodes (41): DreamerMemoryMetadataRecord, DreamerServiceOptions, directories, enabledSettings(), automaticPayload(), isPending(), isQueued(), ManagerAgentOptions (+33 more)

### Community 54 - "client.ts"
Cohesion: 0.09
Nodes (21): ORACLE_VOICE_CONNECTION_TIMEOUT_MS, captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord(), isTicket() (+13 more)

### Community 55 - "TmuxTerminalSessionController"
Cohesion: 0.07
Nodes (24): startAgentAfterClear(), afterExit(), awaitingRelaunch(), copilotCommand(), endProbeSession(), execFileAsync, formReplyExpired(), matchesRenderedFolder() (+16 more)

### Community 56 - "oracle-voice-worker.ts"
Cohesion: 0.07
Nodes (29): benchmarkGroup(), VoiceWorkerOptions, VoiceEndUtterance, VoiceStartUtterance, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), exactKeys() (+21 more)

### Community 57 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 58 - ".sendAdmittedWithBackend"
Cohesion: 0.05
Nodes (13): commandShortcut(), isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalAnswerRefused(), QueuedSubmissionDeferredError, terminalRefused(), isTerminalSessionInUsePrompt() (+5 more)

### Community 59 - "oracle-voice-session.ts"
Cohesion: 0.09
Nodes (27): sendNodeVoiceOutput(), limits(), outputBytes(), backendOutputBytes(), sendBrowserOutput(), shutdownBackendOutput(), validatedAudioSender(), acquisitionCancelled() (+19 more)

### Community 60 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (42): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+34 more)

### Community 61 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (35): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+27 more)

### Community 62 - "tmux-test-helpers.ts"
Cohesion: 0.07
Nodes (50): [root, token], assertFixturePath(), assertFixtureSocket(), assertSameIdentity(), createIsolatedTmuxRoot(), execFileAsync, fixtureRoots, fixtureSocket() (+42 more)

### Community 63 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 64 - "node-routes.ts"
Cohesion: 0.07
Nodes (41): closeReason(), closeVoiceSocket(), configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema, executeCommandSchema (+33 more)

### Community 65 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), retainedHistory(), ScheduleProposal (+3 more)

### Community 66 - "ManagerStore"
Cohesion: 0.07
Nodes (10): capturePrompt(), openStore(), ManagerStore, open(), createManager(), StoredManager, createManager(), SecurityManager (+2 more)

### Community 67 - "sampler.ts"
Cohesion: 0.08
Nodes (44): counter(), counterDelta(), CpuCounters, detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates(), isWholeDisk() (+36 more)

### Community 68 - "oracle-voice-coordinator.ts"
Cohesion: 0.06
Nodes (31): ManagerEventSource, ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), isBackendDisconnect(), OperationTimeoutError (+23 more)

### Community 69 - "schedules.ts"
Cohesion: 0.06
Nodes (45): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), State, stateSchema (+37 more)

### Community 70 - "oracle-task-store.ts"
Cohesion: 0.09
Nodes (32): attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp(), LEGACY_STATE_VERSION (+24 more)

### Community 71 - "tmux-errors.integration.test.ts"
Cohesion: 0.06
Nodes (26): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+18 more)

### Community 72 - "DreamerService"
Cohesion: 0.12
Nodes (12): boundedText(), digest(), DreamerService, DreamerUnavailableError, unavailableSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+4 more)

### Community 73 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 74 - "setupWorkspaceFixture"
Cohesion: 0.06
Nodes (23): expectFillsWindow(), launch(), layout(), message(), phones, Reported, desktop, devices (+15 more)

### Community 75 - "UserInputReplyInput"
Cohesion: 0.09
Nodes (11): isForegroundLifecycleEvent(), isUncertainDelivery(), persistedFormAnswer(), recoveredPermissionTitle(), TerminalFormContinuation, markGeneratedPrompt(), isTerminalFolderTrustPermission(), TerminalFormReplyError (+3 more)

### Community 76 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 77 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (37): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, isForegroundLifecycleEvent(), lifecycleEvent() (+29 more)

### Community 78 - "push-notification-service.ts"
Cohesion: 0.11
Nodes (34): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+26 more)

### Community 79 - "oracle-voice.ts"
Cohesion: 0.09
Nodes (37): capabilities, closeServers, exactArrayBuffer(), sockets, startFields, VoiceNode, decodeVoiceAudioFrame(), encodeVoiceAudioFrame() (+29 more)

### Community 80 - "session-categories.ts"
Cohesion: 0.09
Nodes (41): CategoryState, applySessionCategoryChange(), clamp(), CollapsedCategoryShows, existing(), newSessionCategoryId(), sameKeys(), SESSION_CATEGORY_LIMIT (+33 more)

### Community 81 - "ScheduleRun"
Cohesion: 0.12
Nodes (23): LaunchPrimitives, provenance(), recordScheduleProvenance(), ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), SessionScheduleLauncher, directories (+15 more)

### Community 82 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 83 - "SchedulerDispatcher"
Cohesion: 0.16
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 84 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 85 - "terminal-session.test.ts"
Cohesion: 0.06
Nodes (32): message(), sendLikeTheApp(), execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable (+24 more)

### Community 86 - "shell.ts"
Cohesion: 0.09
Nodes (35): ScheduleShellNotifier, attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label() (+27 more)

### Community 87 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 88 - "manager-proactive-coordinator.ts"
Cohesion: 0.11
Nodes (14): automaticTurns(), event(), batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions (+6 more)

### Community 89 - "oracle-voice-config.ts"
Cohesion: 0.08
Nodes (29): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+21 more)

### Community 90 - "manager-structured-memory.ts"
Cohesion: 0.07
Nodes (33): isMissing(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES (+25 more)

### Community 91 - "send-matrix.integration.test.ts"
Cohesion: 0.07
Nodes (34): BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained, exec (+26 more)

### Community 92 - "client.test.ts"
Cohesion: 0.07
Nodes (11): HUB_SIGN_IN_EXPIRED_MESSAGE, OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness() (+3 more)

### Community 93 - "lib.rs"
Cohesion: 0.14
Nodes (34): AppHandle, HubConfig, IntoIterator, Item, Mutex, bridge_ready(), build_tray(), config_dir() (+26 more)

### Community 94 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (34): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+26 more)

### Community 95 - "PushNotificationService"
Cohesion: 0.11
Nodes (7): start(), genericPayload(), OracleEventSource, PushNotificationService, scoped(), NotificationCategory, NotificationPayload

### Community 96 - "schedule-recurrence.ts"
Cohesion: 0.11
Nodes (36): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+28 more)

### Community 97 - "dependencies"
Cohesion: 0.05
Nodes (39): @anthropic-ai/claude-agent-sdk, @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities, fastify, @fastify/multipart, @fastify/websocket, ffmpeg-static (+31 more)

### Community 98 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 99 - "workspace-fixtures.ts"
Cohesion: 0.08
Nodes (22): devices, documents, FIXTURE_NOW, fixtureActivityRunConversation(), fixtureActivityRunDetails, fixtureArguments(), FixtureCall, fixtureCalls() (+14 more)

### Community 100 - "shared/settings-profile.ts"
Cohesion: 0.08
Nodes (34): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+26 more)

### Community 101 - "notification-store.ts"
Cohesion: 0.09
Nodes (21): booleanQuery, filters, params, cursorSchema, durableState(), emptyState(), identity, kind (+13 more)

### Community 102 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 103 - "config.rs"
Cohesion: 0.11
Nodes (13): Duration, Fn, Path, HubConfig, normalize_origin(), normalize_url(), reachable(), Option (+5 more)

### Community 104 - "react"
Cohesion: 0.09
Nodes (19): react, composerSteeringUnavailableReason(), ComposerActions(), dictationFinishingReason, startingAttachmentReason, ContextRing(), SendControl(), TriggerProps (+11 more)

### Community 105 - "dreamer-service.ts"
Cohesion: 0.09
Nodes (31): DREAMER_MAX_ITEMS, DreamerPlanDraft, DreamerPlannerInput, DreamerFollowUp, DreamerPlannerExecutionInput, planWithFingerprints(), publicSnapshot(), safeRunError() (+23 more)

### Community 106 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 107 - "scheduler.test.ts"
Cohesion: 0.08
Nodes (23): headers, hub(), offlineOwner, offlineTarget, run(), sender, stubOfflineOwner(), NoopScheduleLauncher (+15 more)

### Community 108 - "manager-agent.test.ts"
Cohesion: 0.08
Nodes (18): ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, computers, fail(), FakeClient (+10 more)

### Community 109 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (35): assertExactKeys(), canonicalHash(), DISPOSITIONS, eventId(), hasExactKeys(), isDisposition(), isEventKind(), isId() (+27 more)

### Community 110 - "BackgroundTasksDialog.tsx"
Cohesion: 0.11
Nodes (28): BackgroundTaskProgressLine, BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter (+20 more)

### Community 111 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (24): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, PrefetchSkips (+16 more)

### Community 112 - "session-unread.pw.ts"
Cohesion: 0.08
Nodes (22): bounds(), build(), categorizedState(), devices, drag(), middle(), open(), Point (+14 more)

### Community 113 - "ScheduleForm.tsx"
Cohesion: 0.12
Nodes (23): RuntimeModelOption, scheduleProposalSummary(), CLAUDE_SCHEDULE_UNAVAILABLE_REASON, scheduleProviderUnavailableReason(), FolderPicker(), browse(), editableSchedule(), recurrenceSummary() (+15 more)

### Community 114 - "notification-classifier.ts"
Cohesion: 0.12
Nodes (26): HOST_ALERT_POLL_INTERVAL_MS, computer, observe(), snapshot(), start, sustained(), attentionClosed(), attentionSeed() (+18 more)

### Community 115 - "markdown-navigation.ts"
Cohesion: 0.12
Nodes (30): followMarkdownLink(), KnowledgeReader(), MarkdownImage(), missingDocumentFragment(), WorkspaceDialog(), moveHere(), navigateDocument(), submitSearch() (+22 more)

### Community 116 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (30): WorkspaceEntry, listKnowledgeEntries(), applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), knowledgeTreeKeyDown(), loadKnowledgeChain() (+22 more)

### Community 117 - "cli-canary.ts"
Cohesion: 0.12
Nodes (13): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+5 more)

### Community 118 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): categories(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 119 - "oracle-voice-child.test.ts"
Cohesion: 0.09
Nodes (12): createVoiceWorker(), childHarness(), config, FakeChildProcess, FakePiperProcess, fakeSherpa(), FakeSherpaStream, initialize() (+4 more)

### Community 120 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 121 - "real-voice.ts"
Cohesion: 0.11
Nodes (12): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+4 more)

### Community 122 - "ManagerStructuredMemoryStore"
Cohesion: 0.17
Nodes (7): digest(), ManagerStructuredMemoryRecoveryError, ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryStore, open(), ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryState

### Community 123 - "settings-profile-store.ts"
Cohesion: 0.14
Nodes (18): profile(), profileStore(), SettingsProfileState, SettingsProfileStore, directories, store(), applySettingsChanges(), applySettingsImport() (+10 more)

### Community 124 - "remote-voice-client.ts"
Cohesion: 0.18
Nodes (12): VoiceBackendDisconnectCause, closeReason(), exactArrayBuffer(), rawDataBuffer(), REDIRECT_STATUSES, remoteSocketCloseError(), remoteSocketError(), RemoteVoiceClient (+4 more)

### Community 125 - "useLiveDictation"
Cohesion: 0.10
Nodes (11): LiveDictationCallbacks, lineMeasure(), LiveDictation, LiveDictationClientLike, LiveDictationDependencies, FakeClient, layOut(), setup() (+3 more)

### Community 126 - "src/settings-profile.ts"
Cohesion: 0.10
Nodes (24): isSettingsDeviceId(), isSettingsRevision(), NewSessionRuntime, SETTINGS_MAX_COMPUTERS, settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance (+16 more)

### Community 127 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 128 - "capture-workspace.ts"
Cohesion: 0.14
Nodes (23): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+15 more)

### Community 129 - "session-directory.ts"
Cohesion: 0.19
Nodes (20): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+12 more)

### Community 130 - "startup-phases.test.ts"
Cohesion: 0.10
Nodes (17): phases, port, app(), directories, headers, launcher, createStartupPhases(), silentStartupPhases (+9 more)

### Community 131 - "manager-structured-memory-search.ts"
Cohesion: 0.13
Nodes (23): searchSamples(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+15 more)

### Community 132 - "session-transcript.ts"
Cohesion: 0.13
Nodes (22): TRANSCRIPT_CARRIED_LIMIT, sortSessions(), upsertSessionSnapshot(), carrySnapshotTranscripts(), currentSessionEventSequence(), nextSessionEventSequence(), projectSessionResponse(), rememberSessionResponse() (+14 more)

### Community 133 - "use-markdown-document.test.tsx"
Cohesion: 0.11
Nodes (12): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker, synchronousRenderer (+4 more)

### Community 134 - "notifications.ts"
Cohesion: 0.11
Nodes (16): RFC-8030, PushPolicy, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture(), notificationAllowed(), notificationPlainText() (+8 more)

### Community 135 - "check-workspace-review-regressions.ts"
Cohesion: 0.08
Nodes (14): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+6 more)

### Community 136 - "session-patch-browser.ts"
Cohesion: 0.14
Nodes (25): advance(), connections, content(), FrameMeasurement, instrument(), lastHeading(), message(), open() (+17 more)

### Community 137 - "ManagerAttachment"
Cohesion: 0.15
Nodes (15): failure(), ManagerUploads, referenceId, storedFile, safeUploadName(), writePrivateUpload(), codeExtensions, fileTypes (+7 more)

### Community 138 - "oracle-voice-security.test.ts"
Cohesion: 0.09
Nodes (15): apps, BlockingEngine, config, configFixture(), issueTicket(), localRuntime(), otherAllowed, requestJson() (+7 more)

### Community 139 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 140 - "dictation/capture.ts"
Cohesion: 0.10
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 141 - "use-oracle-conversation.test.tsx"
Cohesion: 0.12
Nodes (12): OracleVoiceClientOptions, OracleVoiceTranscriptEvent, OracleVoiceUiState, OracleConversation, OracleConversationState, availableCapability, defaults, FakeVoiceClient (+4 more)

### Community 142 - "HubEvent"
Cohesion: 0.14
Nodes (5): ComputerManagerEvents, NotificationCenterService, NotificationRecorder, HubEventSource, HubEvent

### Community 143 - "service.ts"
Cohesion: 0.14
Nodes (11): HostRequest, HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS, hostTelemetryError(), HostTelemetryService, HostTelemetryTarget, HOST_TELEMETRY_INVALID_CODE, HostMinuteAggregate (+3 more)

### Community 144 - "workspace-browser.ts"
Cohesion: 0.18
Nodes (24): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+16 more)

### Community 145 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 146 - "session-patches.test.ts"
Cohesion: 0.14
Nodes (13): Connection, nextVoiceControl(), Client, PatchSocket, Browser, seedOffset, BackgroundTasksPatch, HubResyncRequest (+5 more)

### Community 147 - "HostMonitorView.test.tsx"
Cohesion: 0.14
Nodes (21): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+13 more)

### Community 148 - "LiveDictationSession"
Cohesion: 0.18
Nodes (3): LiveDictationError, LiveDictationSession, samplesFor()

### Community 149 - "notification-center.ts"
Cohesion: 0.16
Nodes (18): NotificationState, defaultNotificationKindPreference, NotificationKind, NotificationKindPreference, NotificationKindPreferences, NotificationRecord, NotificationsChanged, NotificationSeverity (+10 more)

### Community 150 - "VoiceAudioFrame"
Cohesion: 0.08
Nodes (10): OracleVoiceBackendConnection, QueuedAudio, BrowserCaptureOptions, AudioReservation, VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions (+2 more)

### Community 151 - "session-category-routes.ts"
Cohesion: 0.10
Nodes (17): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+9 more)

### Community 152 - "server/skill-settings.ts"
Cohesion: 0.17
Nodes (16): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), readBounded(), revision(), applications, directories (+8 more)

### Community 153 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 154 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (15): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+7 more)

### Community 155 - "session-reply-durability.test.ts"
Cohesion: 0.13
Nodes (19): answer(), assistantFixture(), claudeFixture(), claudeQuestions(), claudeRequest(), claudeRunFixture(), copilotFixture(), copilotRunFixture() (+11 more)

### Community 156 - "tmux-errors.ts"
Cohesion: 0.13
Nodes (20): listTmuxSessions(), foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace (+12 more)

### Community 157 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 158 - "BackgroundTask"
Cohesion: 0.14
Nodes (11): snapshot(), backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+3 more)

### Community 159 - "transport.test.ts"
Cohesion: 0.13
Nodes (13): registerHostTelemetryRoutes(), HOST_TELEMETRY_MAX_QUEUE_BYTES, HOST_TELEMETRY_MAX_QUEUE_MESSAGES, HOST_TELEMETRY_SEND_TIMEOUT_MS, HostSocket, HostTelemetrySocket, readingFixture(), empty (+5 more)

### Community 160 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 161 - "pipeline.ts"
Cohesion: 0.15
Nodes (20): partlyHeldRenderer(), render, scope, documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps() (+12 more)

### Community 162 - "use-live-dictation.ts"
Cohesion: 0.17
Nodes (19): caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp(), DictationSpan, insertedText() (+11 more)

### Community 163 - "host-telemetry.ts"
Cohesion: 0.14
Nodes (18): aggregate, DiskSpaceSchema, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema, HostMetrics, HostMetricsSchema (+10 more)

### Community 164 - "ManagerProactiveInbox"
Cohesion: 0.20
Nodes (6): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInbox, ManagerProactiveInboxRecoveryError, openInbox()

### Community 165 - "SessionCategoryStore"
Cohesion: 0.25
Nodes (6): stores(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 166 - "ActivityDetails.tsx"
Cohesion: 0.18
Nodes (18): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail(), loadActivityDetail() (+10 more)

### Community 167 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 168 - "transcript-window.ts"
Cohesion: 0.20
Nodes (12): carriedBefore(), pageTranscript(), pageWholeSession(), row(), transcriptMoved(), transcriptOf(), TranscriptPage, TranscriptPageQuery (+4 more)

### Community 169 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 170 - ".observe"
Cohesion: 0.17
Nodes (8): cloneState(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId(), nowIso()

### Community 171 - "schedule-notification-service.test.ts"
Cohesion: 0.18
Nodes (7): classifyScheduleNotification(), ScheduleNotificationService, input(), now, run(), ScheduleRunNotification, SchedulerChanged

### Community 172 - "Avatar.tsx"
Cohesion: 0.12
Nodes (15): MessageRole, Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+7 more)

### Community 173 - "composer/types.ts"
Cohesion: 0.17
Nodes (10): AttachmentStrip(), Composer(), HeldMessageList(), QueuedPromptList(), SlashCommandMenu(), ComposerAttachment, ComposerDictation, ComposerProps (+2 more)

### Community 174 - "live-dictation-client.test.ts"
Cohesion: 0.13
Nodes (6): PcmCapture, DictationSocket, FakeCapture, FakeSocket, json(), setup()

### Community 175 - "oracle-status.test.ts"
Cohesion: 0.17
Nodes (16): oracleHostStatusFixture(), bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes() (+8 more)

### Community 176 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 177 - "live-dictation-session.test.ts"
Cohesion: 0.16
Nodes (11): LiveDecodeOptions, LiveDecoder, contextDecoder(), decoded(), DecoderCall, feeder(), Reply, scriptDecoder() (+3 more)

### Community 178 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 179 - "use-oracle-settings.ts"
Cohesion: 0.16
Nodes (13): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+5 more)

### Community 180 - "pipeline.test.tsx"
Cohesion: 0.15
Nodes (12): components, drawn(), drawnPage(), fixtures, html(), today(), rehypeDocumentHeadings(), remarkSafeBreaks() (+4 more)

### Community 181 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 182 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 183 - "LiveDecodeResult"
Cohesion: 0.18
Nodes (9): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), LiveDictationEngineState, FakeEngine, LazyEngine, words() (+1 more)

### Community 184 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 185 - "HostTelemetrySampler"
Cohesion: 0.18
Nodes (3): cpuUtilization(), HostTelemetrySampler, HostSample

### Community 186 - "ScheduleProposalCards.tsx"
Cohesion: 0.22
Nodes (16): getSchedule(), listScheduleProposals(), resolveScheduleProposal(), days, labels, proposalChanges(), proposalConsequence(), proposalSchedule (+8 more)

### Community 187 - "use-session-knowledge-root.ts"
Cohesion: 0.18
Nodes (12): getSessionKnowledgeRoot(), requestSessionKnowledgeRoot(), SessionKnowledgeRequestError, updateSessionKnowledgeRoot(), binding, bindingKey(), knowledgePositionForBinding(), SessionIdentity (+4 more)

### Community 188 - "session-reorder.pw.ts"
Cohesion: 0.12
Nodes (10): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+2 more)

### Community 189 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 190 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 191 - "ManagerMemory"
Cohesion: 0.22
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 192 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 193 - "session-resource-clear.test.ts"
Cohesion: 0.15
Nodes (13): apps, directories, directory(), obstructUploads(), pairedFixture(), providerFixture(), providers, seed() (+5 more)

### Community 194 - "PromptCards.tsx"
Cohesion: 0.15
Nodes (13): UserInputField, UserInputFieldValue, initialUserInputValues(), PermissionCard(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question, request (+5 more)

### Community 195 - "LiveDictationClient"
Cohesion: 0.30
Nodes (4): cancelled(), errorMessage(), LiveDictationClient, LiveDictationStartError

### Community 196 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 197 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 198 - "ReaderWorkspace"
Cohesion: 0.15
Nodes (9): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), storeWidth() (+1 more)

### Community 199 - "settings-profile.test.ts"
Cohesion: 0.16
Nodes (5): settingsProfileCacheKey, SettingsProfileTransport, cached(), FakeHub, MemoryStorage

### Community 200 - "live-dictation-session.ts"
Cohesion: 0.18
Nodes (11): DecodedTokens, joinWords(), fixture, TimedWord, wordsFromTokens(), AudioChunk, DEFAULT_LIVE_DICTATION_OPTIONS, LiveDictationClock (+3 more)

### Community 202 - "launch-identity.test.ts"
Cohesion: 0.16
Nodes (10): awaitTermination(), LaunchCreations, apps, directories, directory(), runtime(), services, storedProvider() (+2 more)

### Community 203 - "closed-session-sweeper.ts"
Cohesion: 0.17
Nodes (5): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, CLOSED_SESSION_RETENTION_MS

### Community 204 - "manager-runtime.ts"
Cohesion: 0.22
Nodes (11): COPILOT_SDK_SESSION_DISCOVERY, COPILOT_SDK_SESSION_INTERACTION, copilotSdkClientOptions(), CopilotSdkRuntimeDiagnostic, CopilotSdkRuntimeDiagnosticClient, createCopilotSdkClient(), readCopilotSdkRuntimeDiagnostic(), retireMissingCopilotSdkSession() (+3 more)

### Community 206 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 207 - "terminal-form-deadline.test.ts"
Cohesion: 0.16
Nodes (11): question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+3 more)

### Community 208 - "queued-dispatch.test.ts"
Cohesion: 0.14
Nodes (8): accept(), deferred(), disk, fixtures, holdWrite(), prompt(), releases, target

### Community 209 - "queued-provider-dispatch.test.ts"
Cohesion: 0.17
Nodes (9): claudeFixture(), copilotFixture(), copilotSession(), fixtures, gate(), originalQueue, pause(), releases (+1 more)

### Community 210 - "server/session-patches.ts"
Cohesion: 0.17
Nodes (12): changedInPlace(), diffMessages(), Publication, PublishedTask, sameField(), sameMessage(), sameOrder(), SessionTasksUpdated (+4 more)

### Community 211 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 212 - "background-tasks.ts"
Cohesion: 0.29
Nodes (12): BACKGROUND_TASK_TAIL, hasActiveBackgroundTasks(), hasForegroundTurn(), hasRunningBackgroundAgent(), head(), isLowSurrogate(), latestActivity(), summarizeBackgroundTask() (+4 more)

### Community 213 - "closed-sessions.ts"
Cohesion: 0.21
Nodes (12): blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText(), markdown (+4 more)

### Community 214 - "pending-echo.ts"
Cohesion: 0.24
Nodes (11): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap() (+3 more)

### Community 215 - "fake-vad.ts"
Cohesion: 0.14
Nodes (3): FakeVadOptions, FakeVadWindow, MicVAD

### Community 216 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 217 - "session-category-store.ts"
Cohesion: 0.22
Nodes (11): Fields, isRecord(), parseState(), directories, folder(), store(), validName(), isCollapsedCategoryShows() (+3 more)

### Community 218 - "shared/skill-settings.ts"
Cohesion: 0.23
Nodes (8): registerSkillSettingsRoutes(), SkillSettingsTarget, SKILL_SETTINGS_CAPABILITY, skillFrontmatterNameSchema, skillNameSchema, skillSettingsSchema, SkillSettingsSnapshot, skillToggleSchema

### Community 219 - "RuntimeStatus.tsx"
Cohesion: 0.32
Nodes (8): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), glyphs, ModelFamilyIcon(), RuntimeModelName()

### Community 220 - "capture-workbench-review.ts"
Cohesion: 0.17
Nodes (10): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, fixtureSessions (+2 more)

### Community 221 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 222 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 223 - "dreamer-routes.ts"
Cohesion: 0.19
Nodes (11): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+3 more)

### Community 224 - "push-routes.ts"
Cohesion: 0.15
Nodes (11): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, directories (+3 more)

### Community 225 - "PhoneNavBar.tsx"
Cohesion: 0.27
Nodes (9): OracleButton(), OracleIndicator, SettingsPageNavigationContext, DesktopRail(), DesktopRailProps, oracleStateDot(), PhoneNavBar(), PhoneNavBarProps (+1 more)

### Community 226 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 227 - "useOracleAttachments"
Cohesion: 0.31
Nodes (12): attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), hasBlockingAttachments(), oracleFileValidationError(), uploadedReferences(), useOracleAttachments(), drain() (+4 more)

### Community 228 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 229 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 230 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 231 - "SchedulerView.test.tsx"
Cohesion: 0.24
Nodes (9): FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), computer, definition, schedule, startDelayedEditReload() (+1 more)

### Community 232 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 233 - "sign-in-expired.pw.ts"
Cohesion: 0.18
Nodes (4): desktop, Layout, layouts, phone

### Community 235 - "notification-center.integration.test.ts"
Cohesion: 0.20
Nodes (7): center(), directories, directory(), hub(), now, runtimes, trusted

### Community 237 - "live-dictation.pw.ts"
Cohesion: 0.24
Nodes (8): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot()

### Community 238 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 239 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 240 - "remote.ts"
Cohesion: 0.27
Nodes (8): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HOST_TELEMETRY_INVALID_CLOSE_CODE

### Community 241 - "bridge.rs"
Cohesion: 0.31
Nodes (7): deep_link_subscription_reports_readiness(), emit(), identity_cannot_break_out_of_the_script(), json_string(), String, script(), script_defines_the_bridge_and_carries_identity()

### Community 242 - "WorkspaceFixtureOptions"
Cohesion: 0.33
Nodes (5): WorkspaceFixtureOptions, KnowledgePosition, knowledgeRestoreAction, KnowledgeRestoreState, base

### Community 243 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 244 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 245 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 246 - "session-category-routes.test.ts"
Cohesion: 0.25
Nodes (6): directories, fakeManager(), host, hub(), members(), startHub()

### Community 247 - "SkillsSettings.tsx"
Cohesion: 0.39
Nodes (7): listComputerSkills(), toggleComputerSkill(), ComputerSkills(), save(), SkillsSettings(), computers, snapshot

### Community 248 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 249 - "FakeEngine"
Cohesion: 0.29
Nodes (3): BlockingStartEngine, FakeEngine, spoken()

### Community 250 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 251 - "session-patch-routes.test.ts"
Cohesion: 0.29
Nodes (5): apps, directories, FakeManager, fixture(), trusted

### Community 252 - "workspace-browser.test.ts"
Cohesion: 0.25
Nodes (3): directories, readdirWithFileTypes, swapAfterDiscovery()

### Community 253 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 254 - "session-list-collisions.test.ts"
Cohesion: 0.32
Nodes (4): kind(), sessionListCollisions(), Args, layout

### Community 255 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 257 - "manager-tools.test.ts"
Cohesion: 0.29
Nodes (5): claudeModels, computers, copilotModels, enableSchedulerTools(), interfere()

### Community 258 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 259 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 261 - "recovery-context.ts"
Cohesion: 0.47
Nodes (4): BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief

### Community 262 - "skill-settings-jsonc.ts"
Cohesion: 0.60
Nodes (4): document(), parseSkillSettings(), replaceDisabledSkills(), Token

### Community 263 - "SentMessages.tsx"
Cohesion: 0.47
Nodes (4): filterSentMessages(), SentHistoryContext, SentMessages(), messages

### Community 264 - "MarkdownCodeBlock.tsx"
Cohesion: 0.40
Nodes (3): MarkdownCodeBlock(), copy(), originalClipboard

### Community 265 - "api-origin.test.ts"
Cohesion: 0.40
Nodes (4): prefixes, session, trusted, untrusted

### Community 266 - "manager-structured-memory-performance.test.ts"
Cohesion: 0.60
Nodes (3): benchmarkState(), now(), openFixture()

### Community 267 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 268 - "markdownComponentsFor"
Cohesion: 0.70
Nodes (5): codeFenceProps(), fencedSource(), flatChildren(), markdownComponentsFor(), mermaidFencedSource()

### Community 271 - "tmux-fixture-root.test.ts"
Cohesion: 0.67
Nodes (3): execute, fixtureScript(), TmuxCall

## Knowledge Gaps
- **1742 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+1737 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 2999 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `RemoteNodeClient` connect `remote-node-client.ts` to `SessionStore`, `transcript-window.ts`, `UserInputReplyInput`, `multi-node.test.ts`, `ComputerSummary`, `SessionService`, `computer-manager.ts`, `contracts.ts`, `.sendAdmittedWithBackend`, `remote-voice-client.ts`, `BackgroundTask`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Why does `SessionStore` connect `SessionStore` to `AgentService`, `agent-service.ts`, `SessionDetail`, `transcript-window.ts`, `launch-identity.test.ts`, `UserInputReplyInput`, `multi-node.test.ts`, `.sendAdmittedWithBackend`, `session-store-providers.test.ts`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Why does `TmuxTerminalSessionController` connect `TmuxTerminalSessionController` to `.sendInternal`, `.sendAdmittedWithBackend`, `send-matrix.integration.test.ts`, `tmux-errors.ts`, `active-sessions.ts`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `AppWorkspace()` (e.g. with `prefersLightNow()` and `readOraclePlacement()`) actually correct?**
  _`AppWorkspace()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _1742 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.02390438247011952 - nodes in this community are weakly interconnected._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.01959358461600614 - nodes in this community are weakly interconnected._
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
- `.github/workflows/light-check.yml`
- `.gitignore`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-10-report.md`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-11-report.md`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-12-report.md`
- `.superpowers/sdd/2026-10-16-oracle-conversation-mode/task-9-report.md`
- `LICENSE`
- `README.md`
- `SECURITY.md`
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
- `docs/usage.md`
- `docs/voice.md`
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
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-conversation-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-dialogs-close-session-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-dialogs-new-session-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-oracle-launcher-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-oracle-panel-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-header-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-list-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/desktop-v2-sessions-list-light-chromium-linux.png`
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
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-conversation-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-dialogs-close-session-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/foldable-v2-dialogs-new-session-chromium-linux.png`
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
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-conversation-permission-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-dialogs-close-session-light-chromium-linux.png`
- `e2e/ui-locks.pw.ts-snapshots/phone-v2-dialogs-new-session-chromium-linux.png`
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
- `src/host-monitor/host-monitor.css`
- `src/index.css`
- `src/notifications/notifications.css`
- `src/rail/rail.css`
- `src/schedule-proposals.css`
- `src/scheduler/scheduler.css`
- `src/settings/README.md`
- `src/ui/tokens/tokens.css`
- `src/ui/v2/base.css`
- `src/ui/v2/composer.css`
- `src/ui/v2/conversation.css`
- `src/ui/v2/dialogs.css`
- `src/ui/v2/index.css`
- `src/ui/v2/oracle.css`
- `src/ui/v2/sessions.css`
- `src/ui/v2/settings.css`
- `src/ui/v2/shell.css`
- `config/oracle-voice-profiles.json`
- `fixtures/voice/parakeet-result-pt-BR-short.json`
- `src/ui/tokens/tokens.json`
