# Agentic Remote - Graphify code map

Snapshot: `d97f6998e36bc3a9f4e968b7e32d8bd2f31fe1bbc1b41451d568309f0ee8b243`

Source checkout: `7c667296530eb860c9ba4a5a4b4b991c77206ab4`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 810 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 810 files · ~1,431,774 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 11184 nodes · 32466 edges · 310 communities (265 shown, 28 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 1478 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AgentService
- AppWorkspace
- api.ts
- SessionDetail
- terminal-session.ts
- claude-agent-service.ts
- App.tsx
- SessionNavigation.tsx
- ClaudeAgentService
- CopilotClientLike
- agent-service.ts
- transcription-service.ts
- manager-tools.ts
- client.ts
- ManagerStore
- oracle-voice-session.ts
- VoiceAudioFrame
- ComputerManager
- app.ts
- fake-voice.ts
- workspace-fixtures.ts
- OracleVoiceCoordinator
- ComputerSummary
- transcription-models.ts
- agentic-remote-promotion-monitor
- oracle-voice-child.ts
- manager-agent.ts
- ManagerAgent
- dictation.ts
- oracle-voice-soak.ts
- notification-center.integration.test.ts
- shared/settings-profile.ts
- live-dictation-session.ts
- oracle-voice-integration.test.ts
- CopilotSessionLike
- ManagedSession
- dictation-routes.test.ts
- oracle-voice-worker.ts
- remote-node-client.ts
- oracle-task-store.ts
- pwa.ts
- ChatMessage
- controls.tsx
- SpeechModelId
- agentic-remote
- ui-locks.pw.ts
- parakeet-child.ts
- OracleDreamer.tsx
- parakeet-worker.ts
- SchedulerStore
- shared/audio-owners.ts
- RemoteNodeClient
- manager-structured-memory-validation.ts
- ManagerAssistant.tsx
- ProviderSessionService
- use-live-dictation.ts
- computer-manager.ts
- background-task-adapter.ts
- hub-routes.ts
- speech-model-downloads.ts
- transcript-window.ts
- preview-features.ts
- sampler.ts
- schedules.ts
- oracle-voice.ts
- TmuxTerminalSessionController
- notification-classifier.ts
- src/settings-profile.ts
- session-transcript.ts
- BackgroundTaskSnapshot
- transcription-engine-config.ts
- FakeVoiceEngine
- tmux-test-helpers.ts
- node-routes.ts
- oracle-voice-benchmark.ts
- manager-routes.ts
- push-notification-service.ts
- send-matrix.integration.test.ts
- DreamerService
- terminal-startup-queue.test.ts
- SessionService
- agentic-remote-gate
- dreamer-store.ts
- PushNotificationService
- react
- FakeSessionService
- processes.ts
- bundle
- session-latency-benchmark.ts
- server/skill-settings.ts
- active-sessions.ts
- DreamerStore
- KnowledgeStore
- SchedulerDispatcher
- sections.tsx
- VoicePlayback
- contracts.ts
- client.test.ts
- shell.ts
- lib.rs
- agent-service.test.ts
- live-dictation-host.ts
- dependencies
- devDependencies
- ManagerAssistant.test.tsx
- SessionKnowledgeStore
- schedule-recurrence.ts
- agentic-remote-promotion-setup
- schedule-launcher.test.ts
- config.rs
- oracle-voice-config.ts
- dictation-routes.ts
- oracle-voice-routes.ts
- oracle-voice-security.test.ts
- response-compression.test.ts
- knowledge-tree.ts
- session-unread.pw.ts
- service.ts
- manager-proactive-inbox.ts
- session-prefetch.ts
- transcription-model-routes.test.ts
- BackgroundTasksDialog.tsx
- dreamer-planner.ts
- dreamer-service.ts
- VoiceSessionError
- ScheduleWorktreeService
- workspace-browser.ts
- manager-context.ts
- manager-structured-memory.ts
- oracle-voice-child.test.ts
- oracle-voice-segments.ts
- SessionOrderStore
- DialogFrame.tsx
- transcript-test-helpers.ts
- agent-service-event-projection.test.ts
- registerSessionKnowledgeRoutes
- speech-model-manager.test.ts
- session-knowledge-store.ts
- session-patch-browser.ts
- session-directory.ts
- ScheduleForm.tsx
- real-voice.ts
- ScheduleRun
- UserInputReplyInput
- manager-structured-memory-search.ts
- ManagerStructuredMemoryStore
- manager-proactive-coordinator.ts
- scheduler.test.ts
- tmux-errors.ts
- use-markdown-document.ts
- live-dictation-benchmark.ts
- SchedulerView.test.tsx
- capture-workspace.ts
- cli-canary.ts
- HubEvent
- scripts
- use-session-knowledge-root.ts
- use-markdown-document.test.tsx
- check-workspace-review-regressions.ts
- transport.test.ts
- ActivityDetails.tsx
- session-categories.ts
- HostMonitorView.test.tsx
- session-category-routes.ts
- session-resource-clear.test.ts
- ScheduleProposalCards.tsx
- compilerOptions
- DreamerProgress
- full-gate.test.ts
- oracle-voice-coordinator.test.ts
- vite.config.ts
- oracle-voice-tickets.ts
- host-telemetry.ts
- pipeline.ts
- ManagerSnapshot
- normalizeKnowledgeRelativePath
- SessionCategoryStore
- compilerOptions
- session-category-store.test.ts
- LastOpenedSessionStore
- use-session-categories.ts
- session-reply-durability.test.ts
- PromptCards.tsx
- Avatar.tsx
- session-reorder.pw.ts
- compilerOptions
- HostTelemetrySampler
- ManagerProactiveInbox
- OnlineRecognizer
- markdown-navigation.ts
- pipeline.test.tsx
- MessageTime.tsx
- compilerOptions
- compilerOptions
- ManagerMemory
- .correct
- scripts
- dreamer-schedule.ts
- alerts.test.ts
- promotion-monitor.test.ts
- LiveDictationClient
- sent-message.ts
- BoundedQueue
- ReaderWorkspace
- live-dictation.pw.ts
- .persist
- closed-sessions.ts
- manager-runtime.ts
- session-resource-routes.test.ts
- package.json
- terminal-form-deadline.test.ts
- session-knowledge-routes.test.ts
- oracle-voice-assets.test.ts
- theme-contrast.test.ts
- transcription-app.test.ts
- use-oracle-settings.ts
- pending-echo.ts
- fake-vad.ts
- desktop.json
- agent-service-recovery.test.ts
- background-task-stop.test.ts
- remote.ts
- RuntimeStatus.tsx
- ShellNavigation.tsx
- capture-workbench-review.ts
- .oxlintrc.json
- settings-local.json
- PhoneNavBar.tsx
- Pcm16Resampler
- useOracleAttachments
- RecentlyClosed.test.tsx
- recently-closed.pw.ts
- dreamer-routes.ts
- manager-proactive-inbox.test.ts
- recovery-seed-guards.test.ts
- session-scope.ts
- html-preview.ts
- sign-in-expired.pw.ts
- command-catalog-cache.test.ts
- SessionAdmissions
- installed-viewport.pw.ts
- dataset
- generate-pwa-icons.ts
- push-routes.ts
- bridge.rs
- history-projection.test.ts
- logs-cli.test.ts
- promotion-setup-execution.test.ts
- ScheduleNotificationService
- session-category-routes.test.ts
- SkillsSettings.tsx
- build-ui-tokens.ts
- manager-proactive-coordinator.test.ts
- ManagerProactiveInboxError
- manager-tools.test.ts
- release-publication.test.ts
- UserInputFieldControl
- session-list-collisions.test.ts
- composer-layout.test.ts
- HostTelemetryClock
- session-order-routes.test.ts
- settings.ts
- installedAsApp
- DocumentViewControls.tsx
- ManagerProactiveInboxValidationError
- recovery-context.ts
- use-foreground-handoff.ts
- MarkdownCodeBlock.tsx
- promotion-setup.test.ts
- MemoryStorage
- terminal-send-uncertainty.test.ts
- tmux-fixture-root.test.ts
- MockMediaRecorder
- PcmCaptureProcessor
- PendingUserInputTracker
- TranscriptBuilder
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
1. `AppWorkspace()` - 442 edges
2. `SessionDetail` - 335 edges
3. `AgentService` - 332 edges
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
- `FakeVoiceState` --references--> `ManagerMessage`  [EXTRACTED]
  e2e/fixtures/fake-voice.ts → shared/manager.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (310 total, 28 thin omitted)

### Community 0 - "AgentService"
Cohesion: 0.03
Nodes (22): agentMode(), AgentService, commandShortcut(), foregroundTurnOpen(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), isTerminalNotReadyRefusal(), recoveredPermissionTitle() (+14 more)

### Community 1 - "AppWorkspace"
Cohesion: 0.03
Nodes (215): terminalSendOptions(), newSessionCategoryId(), sessionCategoryName(), sessionCategoryOf(), sessionFileValidationError(), askSession(), getTranscriptionOwner(), saveSessionOrderLane() (+207 more)

### Community 2 - "api.ts"
Cohesion: 0.02
Nodes (180): SettingsChange, SettingsProfileKey, SettingsUpdateResult, httpDeliveryUncertain(), legacyDefinitiveHttpRefusals, parseSubmissionReceipt(), SubmissionError, submissionReceiptFromError() (+172 more)

### Community 3 - "SessionDetail"
Cohesion: 0.03
Nodes (94): fixture(), restart(), createStore(), fixtures, recoverAndSeed(), recoveryFixture(), releases, storeAt() (+86 more)

### Community 4 - "terminal-session.ts"
Cohesion: 0.03
Nodes (143): terminalComposerUnreadable(), sessionScopeAvailable, activeBottomFrame(), backgroundShellsAllow(), boxedComposerFrame(), busyRowStatus(), captureBeforeDeadline(), captureForReplacement() (+135 more)

### Community 5 - "claude-agent-service.ts"
Cohesion: 0.03
Nodes (101): AgentServiceEvents, CreationRuntime, isUncertainDelivery(), RuntimeConfigurationError, ActiveClaudeQuery, AuthStatusRunner, ClaudeAgentServiceEvents, ClaudeQuestion (+93 more)

### Community 6 - "App.tsx"
Cohesion: 0.02
Nodes (139): hasRunningBackgroundAgent(), EVENT_SOCKET_MAX_RECONNECT_MS, EVENT_SOCKET_PING_MS, eventReconnectDelay(), HUB_EVENT_KEEPALIVE, NODE_EVENT_IDENTITY_TYPE, isManagerEvent(), executeCommand() (+131 more)

### Community 7 - "SessionNavigation.tsx"
Cohesion: 0.03
Nodes (106): CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), SessionInterruptionCause, SessionMcpServerSummary, SessionProvenance, SessionResourceSource, SessionSkillSummary, DEFAULT_COLLAPSED_CATEGORY_SHOWS (+98 more)

### Community 8 - "ClaudeAgentService"
Cohesion: 0.04
Nodes (31): ClaudeAgentService, isMissingClaudeSessionError(), cleanupFixtures(), directories, fixture(), queryHandle(), services, waitForIdle() (+23 more)

### Community 9 - "CopilotClientLike"
Cohesion: 0.02
Nodes (73): complete(), event(), sessionWithLog(), start(), CopilotClientLike, directories, fakeClient(), fixture() (+65 more)

### Community 10 - "agent-service.ts"
Cohesion: 0.04
Nodes (91): activityNotInLog(), AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+83 more)

### Community 11 - "transcription-service.ts"
Cohesion: 0.04
Nodes (65): ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report(), repository, residentKiB() (+57 more)

### Community 12 - "manager-tools.ts"
Cohesion: 0.04
Nodes (44): APPROVE_WORDS, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools(), closeCapReached() (+36 more)

### Community 13 - "client.ts"
Cohesion: 0.06
Nodes (35): ManagerClientDefaults, VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities() (+27 more)

### Community 14 - "ManagerStore"
Cohesion: 0.05
Nodes (36): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, DreamerProgressEntry (+28 more)

### Community 15 - "oracle-voice-session.ts"
Cohesion: 0.03
Nodes (42): apps, directories, Runtime, testRoot(), TestSessionService, voiceBackend(), EnabledOracleVoiceConfig, FakeVoiceEngineFactory (+34 more)

### Community 16 - "VoiceAudioFrame"
Cohesion: 0.04
Nodes (29): QueuedAudio, BrowserCaptureOptions, AudioReservation, VoiceAudioFrame, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError() (+21 more)

### Community 17 - "ComputerManager"
Cohesion: 0.08
Nodes (9): captureSessionCreationPairing(), ComputerManager, managedSession(), registerHubRoutes(), SessionMuteCarrier, updateComputerForLaunchIdentity(), audioOwnerBinding, ManagedRemovedQueuedPrompt (+1 more)

### Community 18 - "app.ts"
Cohesion: 0.04
Nodes (56): RFC-9110, runtime(), buildApp(), errorStatusCode(), ClientPresence, PRESENCE_TTL_MS, namesComputer(), transcriptionComputerName() (+48 more)

### Community 19 - "fake-voice.ts"
Cohesion: 0.04
Nodes (17): beginSpeech(), BrowserTestSessionService, endSpeech(), expectOk(), FakeManager, FakeVoiceBackend, FakeVoiceController, FakeVoiceState (+9 more)

### Community 20 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (46): desktop, devices, long, open(), phone, veryLong, oracleHostStatusFixture(), devices (+38 more)

### Community 21 - "OracleVoiceCoordinator"
Cohesion: 0.06
Nodes (20): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+12 more)

### Community 22 - "ComputerSummary"
Cohesion: 0.05
Nodes (34): conversation, directories, hub, transcription, connections, fixture(), managers, releases (+26 more)

### Community 23 - "transcription-models.ts"
Cohesion: 0.04
Nodes (68): CUSTOM_BUILD, directoryBytes(), isFile(), realpathOrSelf(), SpeechModelInstallation, BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark() (+60 more)

### Community 24 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 25 - "oracle-voice-child.ts"
Cohesion: 0.05
Nodes (39): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), defaultSpawnPiper(), errorMessage() (+31 more)

### Community 26 - "manager-agent.ts"
Cohesion: 0.04
Nodes (48): automaticPayload(), isPending(), isQueued(), ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig (+40 more)

### Community 27 - "ManagerAgent"
Cohesion: 0.08
Nodes (14): DreamerProgressView, checkContent(), delay(), discover(), errorMessage(), isNotFound(), ManagerAgent, sameRuntime() (+6 more)

### Community 28 - "dictation.ts"
Cohesion: 0.04
Nodes (43): boundedText(), DICTATION_AUDIO_GENERATION, DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DICTATION_LIMITS, DICTATION_MAX_CLIENT_MESSAGE_BYTES, DICTATION_MAX_TEXT_BYTES, DICTATION_PROTOCOL (+35 more)

### Community 29 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (35): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+27 more)

### Community 30 - "notification-center.integration.test.ts"
Cohesion: 0.05
Nodes (40): center(), directories, directory(), hub(), now, runtimes, start(), trusted (+32 more)

### Community 31 - "shared/settings-profile.ts"
Cohesion: 0.06
Nodes (51): initializeAudioOwners(), profile(), execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes() (+43 more)

### Community 32 - "live-dictation-session.ts"
Cohesion: 0.05
Nodes (28): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+20 more)

### Community 33 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (35): apps, BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket, closeSocket() (+27 more)

### Community 34 - "CopilotSessionLike"
Cohesion: 0.05
Nodes (36): CopilotSessionLike, CopilotTasksApi, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery() (+28 more)

### Community 35 - "ManagedSession"
Cohesion: 0.04
Nodes (34): mapWithConcurrency(), DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot, DreamerProgressSource (+26 more)

### Community 36 - "dictation-routes.test.ts"
Cohesion: 0.05
Nodes (36): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), BuildAppOptions, apps, BlockingStartEngine, connect() (+28 more)

### Community 37 - "oracle-voice-worker.ts"
Cohesion: 0.06
Nodes (30): benchmarkGroup(), VoiceWorkerOptions, VoiceEndUtterance, VoiceSttEngine, capabilityFromConfig(), ChildVoiceEngine, errorMessage(), exactKeys() (+22 more)

### Community 38 - "remote-node-client.ts"
Cohesion: 0.07
Nodes (35): VoiceBackendDisconnectCause, NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES, repairedError(), closers, DEFINITE_DISPATCH_REFUSALS, headerSafe() (+27 more)

### Community 39 - "oracle-task-store.ts"
Cohesion: 0.07
Nodes (45): setup(), DreamerFollowUp, attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText() (+37 more)

### Community 40 - "pwa.ts"
Cohesion: 0.08
Nodes (60): parseAppVersion(), claimPushDevice(), deletePushSubscription(), enrollPushDevice(), getPushDevices(), getPushPublicKey(), revokePushDevice(), applyPwaUpdate() (+52 more)

### Community 41 - "ChatMessage"
Cohesion: 0.07
Nodes (49): toolCallIdFromActivityId(), ActivityStatus, ChatMessage, ActivityFocusHandoff, activityKindFromMessage(), activityPresentation(), activityStatusFromMessage(), activityStatusGlyph() (+41 more)

### Community 42 - "controls.tsx"
Cohesion: 0.07
Nodes (57): NewSessionBackendSetting, activateSession(), configureRuntime(), getRuntimeOptions(), listDirectories(), listHistory(), AddKnowledgeRootDialog(), browse() (+49 more)

### Community 43 - "SpeechModelId"
Cohesion: 0.07
Nodes (28): clipped(), LocalTranscriptionModels, sameDirectory(), SpeechModelLocation, speechModelLocations(), SpeechModelManagement, catalogue(), choiceSchema (+20 more)

### Community 44 - "agentic-remote"
Cohesion: 0.08
Nodes (58): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+50 more)

### Community 45 - "ui-locks.pw.ts"
Cohesion: 0.05
Nodes (39): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+31 more)

### Community 46 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (42): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+34 more)

### Community 47 - "OracleDreamer.tsx"
Cohesion: 0.07
Nodes (50): createBrowserUuid(), completeDreamerTask(), dispatchDreamerTask(), DreamerApiError, DreamerSettingsEdit, DreamerTaskCompletion, DreamerTaskDispatch, DreamerTaskDisposition (+42 more)

### Community 48 - "parakeet-worker.ts"
Cohesion: 0.07
Nodes (20): ENVIRONMENT, InstantChild, abortError(), ChildHandle, errorMessage(), PARAKEET_MAX_WINDOW_SECONDS, ParakeetChildProcess, ParakeetUnavailableError (+12 more)

### Community 49 - "SchedulerStore"
Cohesion: 0.10
Nodes (11): encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest(), retainedHistory(), ScheduleProposal, Schedule (+3 more)

### Community 50 - "shared/audio-owners.ts"
Cohesion: 0.06
Nodes (41): DelegatedTranscriptionOptions, unreachableTranscriptionModels(), messageOf(), modelIdOf(), ownerStillSelected(), registerNodeTranscriptionModelRoutes(), registerTranscriptionModelRoutes(), statusCodeOf() (+33 more)

### Community 51 - "RemoteNodeClient"
Cohesion: 0.05
Nodes (9): outdatedNode(), keepEventSocketAlive(), pairedNode(), RemoteNodeClient, RemoteNodeCapabilityError, RemoteNodeTransportError, NodeInfo, ProviderRuntimeOptions (+1 more)

### Community 52 - "manager-structured-memory-validation.ts"
Cohesion: 0.06
Nodes (53): appliedRequestSchema, auditSchema, boundedSearchQuery(), canonicalKeySchema, contentSchema, correctSchema, digestSchema, forgetSchema (+45 more)

### Community 53 - "ManagerAssistant.tsx"
Cohesion: 0.06
Nodes (50): proactivePromptEvents(), editQueuedManagerMessage(), removeQueuedManagerMessage(), resolveManagerConfirmation(), retryManagerMessage(), ActiveDictationStatus, DictationStatus(), dictationStatusLabel() (+42 more)

### Community 55 - "use-live-dictation.ts"
Cohesion: 0.07
Nodes (32): audioOwnerPin, DictationCapabilities, caretLine(), MIRRORED, beginSpan(), cancelSpan(), changedRange(), clamp() (+24 more)

### Community 56 - "computer-manager.ts"
Cohesion: 0.04
Nodes (32): activityDetailsUnavailable(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), RemoteResync, RemoteSessionListing, RemoteSessionRead, sessionAtLeastAsNew() (+24 more)

### Community 57 - "background-task-adapter.ts"
Cohesion: 0.10
Nodes (55): addActivity(), attachmentModeValue(), backgroundHandoff(), booleanValue(), boundedText(), CopilotClientTaskInfo, CopilotClientTaskProgress, CopilotTaskProgress (+47 more)

### Community 58 - "hub-routes.ts"
Cohesion: 0.04
Nodes (52): addComputerSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema, discardQueuedDispatchSchema, executeCommandSchema, hostAllowed() (+44 more)

### Community 59 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (34): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+26 more)

### Community 60 - "transcript-window.ts"
Cohesion: 0.07
Nodes (31): changedInPlace(), diffMessages(), Publication, sameField(), sameMessage(), sameOrder(), sessionKey(), SessionPublications (+23 more)

### Community 61 - "preview-features.ts"
Cohesion: 0.10
Nodes (35): hub(), AppVersion, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags, hubFlagCatalogue, isPreviewAvailable() (+27 more)

### Community 62 - "sampler.ts"
Cohesion: 0.08
Nodes (45): counter(), counterDelta(), CpuCounters, cpuUtilization(), detectWsl(), DeviceByteCounters, DeviceCounters, deviceRates() (+37 more)

### Community 63 - "schedules.ts"
Cohesion: 0.06
Nodes (45): proposalInput, ScheduleAttentionSession, deferUnboundWorktree(), pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins() (+37 more)

### Community 64 - "oracle-voice.ts"
Cohesion: 0.07
Nodes (41): VoiceFinalTranscript, VoiceFrameAcceptance, VoiceTurnPhase, VoiceTurnStateOptions, capabilities, closeServers, exactArrayBuffer(), sockets (+33 more)

### Community 65 - "TmuxTerminalSessionController"
Cohesion: 0.09
Nodes (17): startAgentAfterClear(), afterExit(), awaitingRelaunch(), copilotCommand(), endProbeSession(), execFileAsync, listTmuxSessions(), processAncestors() (+9 more)

### Community 66 - "notification-classifier.ts"
Cohesion: 0.08
Nodes (37): ManagerEventSource, attentionClosed(), attentionSeed(), classifyHostNotification(), classifyHubNotification(), classifyOracleNotification(), classifyScheduleNotification(), HOST_ALERT_MEMORY_DURATION_MS (+29 more)

### Community 67 - "src/settings-profile.ts"
Cohesion: 0.08
Nodes (27): isSettingsRevision(), NewSessionRuntime, sameSettingValue(), settingsProfileKeys, SettingsProfileValues, statuslineItems, Appearance, appearanceFrom() (+19 more)

### Community 68 - "session-transcript.ts"
Cohesion: 0.07
Nodes (46): TRANSCRIPT_CARRIED_LIMIT, applyComputerAddReply(), applyComputerReconnectReply(), applyComputerRemoveReply(), applyComputerSnapshot(), computerAdded(), computerRemoved(), computerReplaced() (+38 more)

### Community 69 - "BackgroundTaskSnapshot"
Cohesion: 0.07
Nodes (28): SdkBackgroundTaskSync, backgroundTaskNotFound(), backgroundTaskSnapshot(), BackgroundTaskTracker, BackgroundTaskUpdate, cloneSnapshot(), listedBackgroundTask(), readBackgroundTaskFrom() (+20 more)

### Community 70 - "transcription-engine-config.ts"
Cohesion: 0.08
Nodes (41): Check, checks(), exec, fixture(), fixtures, manifest, ORACLE_VOICE_RECOGNIZER_FILES, SPEECH_MODEL_ASSETS (+33 more)

### Community 71 - "FakeVoiceEngine"
Cohesion: 0.07
Nodes (23): FakeVoiceEngine, identityKey(), isCancelled(), sameGeneration(), VoiceUtteranceAudioFrame, BlockingCancelEngine, RejectingNodeEngine, SlowNodeEngine (+15 more)

### Community 72 - "tmux-test-helpers.ts"
Cohesion: 0.09
Nodes (46): [root, token], assertFixturePath(), assertFixtureSocket(), assertSameIdentity(), createIsolatedTmuxRoot(), execFileAsync, fixtureRoots, fixtureSocket() (+38 more)

### Community 73 - "node-routes.ts"
Cohesion: 0.05
Nodes (41): ActiveBackendSession, FileUploadError, registerFileUploadRoutes(), SessionParams, AUDIO_FILENAME_HEADER, AUDIO_TYPE_HEADER, closeReason(), closeVoiceSocket() (+33 more)

### Community 74 - "oracle-voice-benchmark.ts"
Cohesion: 0.08
Nodes (41): editsFor(), benchmarkFixture(), BenchmarkMetric, BenchmarkProfile, CliOptions, clockTicksPerSecond(), CorpusFixture, CorpusManifest (+33 more)

### Community 75 - "manager-routes.ts"
Cohesion: 0.07
Nodes (29): confirmationSchema, defaultsSchema, editSchema, effort, managerInputError(), ManagerRouteAgent, messageParams, registerManagerRoutes() (+21 more)

### Community 76 - "push-notification-service.ts"
Cohesion: 0.10
Nodes (36): asRecord(), canonicalEndpoint(), createDevice(), DeviceAdmission, deviceGrant(), endpointCollision(), hashEndpoint(), hashGrant() (+28 more)

### Community 77 - "send-matrix.integration.test.ts"
Cohesion: 0.06
Nodes (43): message(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft, drained (+35 more)

### Community 78 - "DreamerService"
Cohesion: 0.13
Nodes (11): boundedText(), digest(), DreamerService, DreamerUnavailableError, unavailableSnapshot(), uniqueSessionRefs(), DreamerCompletionCandidate, DreamerSnapshot (+3 more)

### Community 79 - "terminal-startup-queue.test.ts"
Cohesion: 0.07
Nodes (38): appendLines(), cacheKey(), copilotHome(), eventLogPath(), foregroundLifecycleResetTypes, foregroundLifecycleTypes, forgetSessionEvents(), isForegroundLifecycleEvent() (+30 more)

### Community 80 - "SessionService"
Cohesion: 0.07
Nodes (6): nodeVoiceCapabilities(), registerNodeRoutes(), obstructUploads(), isSessionResourceRoute(), SessionService, WorkspaceFile

### Community 81 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 82 - "dreamer-store.ts"
Cohesion: 0.07
Nodes (41): DreamerHistoryEntry, assertInteger(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES, DREAMER_MAX_ZONES (+33 more)

### Community 83 - "PushNotificationService"
Cohesion: 0.09
Nodes (11): RFC-8030, genericPayload(), OracleEventSource, PushNotificationService, directories, legacySnapshot(), openRollbackSnapshot(), pushFixture() (+3 more)

### Community 84 - "react"
Cohesion: 0.08
Nodes (22): react, AttachmentStrip(), Composer(), composerSteeringUnavailableReason(), ComposerActions(), dictationFinishingReason, startingAttachmentReason, ContextRing() (+14 more)

### Community 86 - "processes.ts"
Cohesion: 0.09
Nodes (27): createProcessProcReader(), isUnavailableProcess(), parseProcessParameters(), parseProcessStat(), ProcessProcReader, ProcessStat, expectProc(), ProcessFixture (+19 more)

### Community 87 - "bundle"
Cohesion: 0.05
Nodes (43): agentic, app, appimage, deb, desktop, dmg, icons/128x128@2x.png, icons/128x128.png (+35 more)

### Community 88 - "session-latency-benchmark.ts"
Cohesion: 0.09
Nodes (29): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+21 more)

### Community 89 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (26): frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token, readBounded(), revision() (+18 more)

### Community 90 - "active-sessions.ts"
Cohesion: 0.10
Nodes (31): ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks(), groupLockCandidates() (+23 more)

### Community 91 - "DreamerStore"
Cohesion: 0.13
Nodes (11): assertUniqueJsonKeys(), clone(), DreamerCapacityError, DreamerConflictError, DreamerRecoveryError, DreamerStore, emptyState(), isMissing() (+3 more)

### Community 92 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+7 more)

### Community 93 - "SchedulerDispatcher"
Cohesion: 0.17
Nodes (4): SchedulerDispatcher, registerSchedulerRoutes(), holdsSlot(), isInFlight()

### Community 94 - "sections.tsx"
Cohesion: 0.10
Nodes (24): PushDeviceSummary, AppearanceSetting, getHubHealth(), CollapsedCategoriesSetting(), SettingScope(), HealthCard(), accentThemes, appearanceOptions (+16 more)

### Community 95 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 96 - "contracts.ts"
Cohesion: 0.06
Nodes (32): LegacyAudioOwners, ActivityDetailArguments, ActivityDetailText, AddKnowledgeRootInput, BackgroundTaskAttachmentMode, BackgroundTaskExecutionMode, DispatchQueuedPromptInput, PermissionOption (+24 more)

### Community 97 - "client.test.ts"
Cohesion: 0.07
Nodes (11): HUB_SIGN_IN_EXPIRED_MESSAGE, OracleVoiceClientDependencies, OracleVoiceSocket, capabilities, FakePlayback, FakeScheduler, FakeSocket, harness() (+3 more)

### Community 98 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 99 - "lib.rs"
Cohesion: 0.14
Nodes (34): AppHandle, HubConfig, IntoIterator, Item, Mutex, bridge_ready(), build_tray(), config_dir() (+26 more)

### Community 100 - "agent-service.test.ts"
Cohesion: 0.08
Nodes (19): terminalFormSteps(), busyTerminal(), closableService(), configurableModel(), DeferredSession, directories, FakeCopilotClient, listen() (+11 more)

### Community 101 - "live-dictation-host.ts"
Cohesion: 0.11
Nodes (15): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHost (+7 more)

### Community 102 - "dependencies"
Cohesion: 0.05
Nodes (39): @anthropic-ai/claude-agent-sdk, @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities, fastify, @fastify/multipart, @fastify/websocket, ffmpeg-static (+31 more)

### Community 103 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 104 - "ManagerAssistant.test.tsx"
Cohesion: 0.06
Nodes (22): automaticTurns(), event(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, failed, finished (+14 more)

### Community 105 - "SessionKnowledgeStore"
Cohesion: 0.12
Nodes (12): bindingKey(), nextBindingRevision(), SessionKnowledgeConflictError, SessionKnowledgeRecoveryError, SessionKnowledgeStore, stateWithMetadata(), disk, fixture() (+4 more)

### Community 106 - "schedule-recurrence.ts"
Cohesion: 0.09
Nodes (35): CronField, cronMatchesDate(), DAY_NAMES, MONTH_NAMES, parseCronExpression(), ParsedCronExpression, parseField(), actualSpacingError() (+27 more)

### Community 107 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 108 - "schedule-launcher.test.ts"
Cohesion: 0.08
Nodes (30): directories, disk, LaunchPrimitives, ScheduleLauncherHost, ScheduleProvenance, scheduleSessionTitle(), directories, dispatchers (+22 more)

### Community 109 - "config.rs"
Cohesion: 0.11
Nodes (13): Duration, Fn, Path, HubConfig, normalize_origin(), normalize_url(), reachable(), Option (+5 more)

### Community 110 - "oracle-voice-config.ts"
Cohesion: 0.09
Nodes (26): buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave, boundedInteger() (+18 more)

### Community 111 - "dictation-routes.ts"
Cohesion: 0.14
Nodes (17): DictationComputers, DictationRelay, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+9 more)

### Community 112 - "oracle-voice-routes.ts"
Cohesion: 0.11
Nodes (32): sendNodeVoiceOutput(), OracleVoiceManager, limits(), outputBytes(), ActiveConversation, availableCapabilities(), backendOutputBytes(), backendOutputRelay() (+24 more)

### Community 113 - "oracle-voice-security.test.ts"
Cohesion: 0.07
Nodes (23): FakeVoiceEngineCall, VoiceStartUtterance, SocketMessage, apps, BlockingEngine, config, configFixture(), connect() (+15 more)

### Community 114 - "response-compression.test.ts"
Cohesion: 0.07
Nodes (20): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), apps (+12 more)

### Community 115 - "knowledge-tree.ts"
Cohesion: 0.09
Nodes (34): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), drawerOwnsFocus(), knowledgeBasePathFor(), knowledgeTreeKeyDown() (+26 more)

### Community 116 - "session-unread.pw.ts"
Cohesion: 0.08
Nodes (22): bounds(), build(), categorizedState(), devices, drag(), middle(), open(), Point (+14 more)

### Community 117 - "service.ts"
Cohesion: 0.10
Nodes (18): prefixes, session, trusted, untrusted, HostRequest, registerHostTelemetryRoutes(), HOST_PROCESSES_INTERVAL_MS, HOST_TELEMETRY_MAX_VIEWERS (+10 more)

### Community 118 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (35): assertExactKeys(), canonicalHash(), cloneState(), DISPOSITIONS, eventId(), hasExactKeys(), isDisposition(), isEventKind() (+27 more)

### Community 119 - "session-prefetch.ts"
Cohesion: 0.10
Nodes (24): browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PASSIVE_READS_SINCE, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS, PrefetchSkips (+16 more)

### Community 120 - "transcription-model-routes.test.ts"
Cohesion: 0.08
Nodes (19): TranscriptionModelsSource, performLocally(), apps, FakeModels, FakeParakeetChild, fakeParakeetWorker(), manage(), models() (+11 more)

### Community 121 - "BackgroundTasksDialog.tsx"
Cohesion: 0.12
Nodes (27): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+19 more)

### Community 122 - "dreamer-planner.ts"
Cohesion: 0.11
Nodes (29): activeDreamerMemoryIds(), activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem() (+21 more)

### Community 123 - "dreamer-service.ts"
Cohesion: 0.09
Nodes (18): DreamerMemoryMetadata, DreamerPlanDraft, DreamerPlannerInput, projectDreamerMemory(), projectDreamerRegistry(), projectRegistryEntry(), DreamerProgressLimits, DreamerPlannerExecutionInput (+10 more)

### Community 124 - "VoiceSessionError"
Cohesion: 0.19
Nodes (4): asSessionError(), disconnectCause(), EngineVoiceBackendSession, VoiceSessionError

### Community 125 - "ScheduleWorktreeService"
Cohesion: 0.14
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 126 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 127 - "manager-context.ts"
Cohesion: 0.13
Nodes (26): ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine(), followUpLine() (+18 more)

### Community 128 - "manager-structured-memory.ts"
Cohesion: 0.08
Nodes (28): isMissing(), ManagerStructuredMemoryStoreOptions, openWithPolicyGlobal(), openWithPolicyRecord(), MANAGER_STRUCTURED_MEMORY_MAX_APPLIED_REQUESTS, MANAGER_STRUCTURED_MEMORY_MAX_AUDIT_ENTRIES, MANAGER_STRUCTURED_MEMORY_MAX_CONTENT_CHARS, MANAGER_STRUCTURED_MEMORY_MAX_KEY_CHARS (+20 more)

### Community 129 - "oracle-voice-child.test.ts"
Cohesion: 0.09
Nodes (12): createVoiceWorker(), childHarness(), config, FakeChildProcess, FakePiperProcess, fakeSherpa(), FakeSherpaStream, initialize() (+4 more)

### Community 130 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 131 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 132 - "DialogFrame.tsx"
Cohesion: 0.10
Nodes (23): changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims(), listeners, openDialogFrame() (+15 more)

### Community 133 - "transcript-test-helpers.ts"
Cohesion: 0.15
Nodes (20): contextChangedInEvents(), createPendingUserInputTracker(), createStatusTracker(), foregroundCompletedSince(), isEmptyResponseNotice(), messagesFromHistory(), pendingUserInputFromEvents(), runtimeInfoFromEvents() (+12 more)

### Community 134 - "agent-service-event-projection.test.ts"
Cohesion: 0.10
Nodes (23): at(), directories, finish(), launch(), projected(), services, sessionLog(), syncSessionTranscript() (+15 more)

### Community 135 - "registerSessionKnowledgeRoutes"
Cohesion: 0.11
Nodes (22): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors() (+14 more)

### Community 136 - "speech-model-manager.test.ts"
Cohesion: 0.10
Nodes (16): DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, SpeechRecognizerKind, LocalTranscriptionModelsOptions, speechModelPaths, SpeechModelManagerOptions (+8 more)

### Community 137 - "session-knowledge-store.ts"
Cohesion: 0.07
Nodes (27): bindingRevisionKey(), bindingSchema, bindingVersionSchema, Identity, PairingPolicy, PairingRecord, pairingRecordSchema, PairingState (+19 more)

### Community 138 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (28): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+20 more)

### Community 139 - "session-directory.ts"
Cohesion: 0.17
Nodes (22): displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath(), assertSafeResolvedKnowledgePath() (+14 more)

### Community 140 - "ScheduleForm.tsx"
Cohesion: 0.14
Nodes (22): scheduleProposalSummary(), validateRecurrence(), ScheduleRecurrence, FolderPicker(), browse(), editableSchedule(), recurrenceSummary(), runDuration() (+14 more)

### Community 141 - "real-voice.ts"
Cohesion: 0.12
Nodes (13): clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics, registerControlRoutes() (+5 more)

### Community 142 - "ScheduleRun"
Cohesion: 0.22
Nodes (9): WorkspaceFixtureOptions, provenance(), recordScheduleProvenance(), SessionScheduleLauncher, ScheduleLaunchRefusedError, ScheduleReconciliation, ScheduleStopAcknowledgement, ScheduleTargetUnavailableError (+1 more)

### Community 143 - "UserInputReplyInput"
Cohesion: 0.17
Nodes (6): persistedFormAnswer(), TerminalFormContinuation, validateUserInputForm(), TerminalFormReplyError, PendingUserInput, UserInputReplyInput

### Community 144 - "manager-structured-memory-search.ts"
Cohesion: 0.12
Nodes (24): DreamerMemoryMetadataRecord, authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson(), formatStructuredMemoryContext(), IndexedRecord, indexRecord() (+16 more)

### Community 145 - "ManagerStructuredMemoryStore"
Cohesion: 0.12
Nodes (10): benchmarkState(), now(), openFixture(), searchSamples(), ManagerStructuredMemoryPersistenceError, ManagerStructuredMemoryRecoveryError, ManagerStructuredMemoryStore, open() (+2 more)

### Community 146 - "manager-proactive-coordinator.ts"
Cohesion: 0.17
Nodes (7): batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, SessionLifecycle, ManagerProactiveInboxEvent

### Community 147 - "scheduler.test.ts"
Cohesion: 0.11
Nodes (16): NoopScheduleLauncher, ScheduleLauncher, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS, SCHEDULER_POLL_MS, SchedulerDispatcherOptions, SCHEDULE_RUN_LIMIT, createInput() (+8 more)

### Community 148 - "tmux-errors.ts"
Cohesion: 0.10
Nodes (22): foreignSocketPlace(), noTmuxServer(), processGone(), procVisible(), samePlace(), socketIdentity(), SocketPlace, containedServer() (+14 more)

### Community 149 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (22): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+14 more)

### Community 150 - "live-dictation-benchmark.ts"
Cohesion: 0.13
Nodes (20): batchText(), Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions (+12 more)

### Community 151 - "SchedulerView.test.tsx"
Cohesion: 0.13
Nodes (19): FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), NotificationGroup, notificationGroups(), NotificationTab, kindIcon() (+11 more)

### Community 152 - "capture-workspace.ts"
Cohesion: 0.15
Nodes (22): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+14 more)

### Community 153 - "cli-canary.ts"
Cohesion: 0.14
Nodes (10): CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync, readCopilotVersion() (+2 more)

### Community 154 - "HubEvent"
Cohesion: 0.10
Nodes (15): ComputerManagerEvents, HubEventSource, headers, hub(), offlineOwner, offlineTarget, run(), sender (+7 more)

### Community 155 - "scripts"
Cohesion: 0.07
Nodes (26): dependencies, @tauri-apps/api, description, devDependencies, @tauri-apps/cli, typescript, vite, typescript (+18 more)

### Community 156 - "use-session-knowledge-root.ts"
Cohesion: 0.12
Nodes (16): getSessionKnowledgeRoot(), requestSessionKnowledgeRoot(), SessionKnowledgeRequestError, updateSessionKnowledgeRoot(), KnowledgePosition, knowledgeRestoreAction, KnowledgeRestoreState, base (+8 more)

### Community 157 - "use-markdown-document.test.tsx"
Cohesion: 0.11
Nodes (11): DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), DocumentRenderer, DocumentRendererContext, RendererWorker, synchronousRenderer, FakeWorker (+3 more)

### Community 158 - "check-workspace-review-regressions.ts"
Cohesion: 0.08
Nodes (13): accents, Measurement, originalDocument, output, report, save(), scratch, screenshot() (+5 more)

### Community 159 - "transport.test.ts"
Cohesion: 0.12
Nodes (18): bytes(), HOST_STATUS_MAX_COMPUTERS, HOST_STATUS_MAX_LENGTH, number(), oracleHostStatus(), owner(), processes(), summary() (+10 more)

### Community 160 - "ActivityDetails.tsx"
Cohesion: 0.15
Nodes (20): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, ActivityDetail, activityDetailFailure, detailKey(), formatBytes(), keep(), kept, keptActivityDetail() (+12 more)

### Community 161 - "session-categories.ts"
Cohesion: 0.17
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 162 - "HostMonitorView.test.tsx"
Cohesion: 0.14
Nodes (21): MinuteAccumulator, HostMetric, hostMetricNames, HostComputerView(), HostMonitorView(), Sparkline(), computer, metrics (+13 more)

### Community 163 - "session-category-routes.ts"
Cohesion: 0.10
Nodes (17): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+9 more)

### Community 164 - "session-resource-clear.test.ts"
Cohesion: 0.11
Nodes (20): apps, directories, directory(), pairedFixture(), providerFixture(), providers, seed(), sockets (+12 more)

### Community 165 - "ScheduleProposalCards.tsx"
Cohesion: 0.17
Nodes (22): nextOccurrences(), scheduleProviderUnavailableReason(), getSchedule(), listScheduleProposals(), resolveScheduleProposal(), days, labels, proposalChanges() (+14 more)

### Community 166 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+16 more)

### Community 167 - "DreamerProgress"
Cohesion: 0.18
Nodes (6): DreamerProgress, keyOf(), notOlder(), setup(), timeOf(), DreamerProgressStatus

### Community 168 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (15): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+7 more)

### Community 169 - "oracle-voice-coordinator.test.ts"
Cohesion: 0.12
Nodes (11): OracleVoiceBackendConnector, OracleVoiceBackendDisconnect, OracleVoiceBackendOutput, capabilities, confirm(), control(), defaults, FakeBackend (+3 more)

### Community 170 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 171 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 172 - "host-telemetry.ts"
Cohesion: 0.12
Nodes (20): aggregate, DiskSpaceSchema, HOST_TELEMETRY_CAPABILITY_VERSION, HOST_TELEMETRY_INVALID_CLOSE_CODE, HostHistorySchema, HostInfoSchema, HostMetricAggregate, HostMetricAggregateSchema (+12 more)

### Community 173 - "pipeline.ts"
Cohesion: 0.15
Nodes (20): partlyHeldRenderer(), render, scope, documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps() (+12 more)

### Community 174 - "ManagerSnapshot"
Cohesion: 0.10
Nodes (5): ProactiveManager, FakeAgent, FakeManager, SecurityManager, ManagerSnapshot

### Community 175 - "normalizeKnowledgeRelativePath"
Cohesion: 0.18
Nodes (18): knowledgeFileSchema, knowledgeRelativePathSchema, scopedKnowledgePath(), joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath() (+10 more)

### Community 176 - "SessionCategoryStore"
Cohesion: 0.26
Nodes (6): categories(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 177 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 178 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 179 - "LastOpenedSessionStore"
Cohesion: 0.18
Nodes (13): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+5 more)

### Community 180 - "use-session-categories.ts"
Cohesion: 0.17
Nodes (18): CategoryState, CollapsedCategoryShows, SessionCategory, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange(), sessionRefs() (+10 more)

### Community 181 - "session-reply-durability.test.ts"
Cohesion: 0.16
Nodes (16): assistantFixture(), claudeFixture(), claudeRunFixture(), copilotFixture(), copilotRunFixture(), disk, emptyComposer, fallbackFormFixture() (+8 more)

### Community 182 - "PromptCards.tsx"
Cohesion: 0.13
Nodes (14): PendingPermission, UserInputField, UserInputFieldValue, initialUserInputValues(), PermissionCard(), singleParagraphQuestionHeading(), StaleInteractionRecoveryCard(), question (+6 more)

### Community 183 - "Avatar.tsx"
Cohesion: 0.12
Nodes (15): MessageRole, Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel (+7 more)

### Community 184 - "session-reorder.pw.ts"
Cohesion: 0.11
Nodes (12): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+4 more)

### Community 185 - "compilerOptions"
Cohesion: 0.10
Nodes (19): ES2022, compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals (+11 more)

### Community 186 - "HostTelemetrySampler"
Cohesion: 0.19
Nodes (3): HostTelemetrySampler, HostMinuteAggregate, HostSample

### Community 187 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (7): ManagerProactiveInbox, ManagerProactiveInboxCapacityError, namespaceId(), nowIso(), publicEvent(), openInbox(), validateLimit()

### Community 188 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 189 - "markdown-navigation.ts"
Cohesion: 0.19
Nodes (18): MarkdownImage(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource(), MarkdownNode (+10 more)

### Community 190 - "pipeline.test.tsx"
Cohesion: 0.15
Nodes (12): components, drawn(), drawnPage(), fixtures, html(), today(), rehypeDocumentHeadings(), remarkSafeBreaks() (+4 more)

### Community 191 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 192 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+11 more)

### Community 193 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 194 - "ManagerMemory"
Cohesion: 0.20
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 195 - ".correct"
Cohesion: 0.26
Nodes (7): digest(), ManagerStructuredMemoryCapacityError, ManagerStructuredMemoryReferenceError, ManagerStructuredMemoryCorrectInput, ManagerStructuredMemoryMutationResult, ManagerStructuredMemoryRememberInput, ManagerStructuredMemoryState

### Community 196 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 197 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 198 - "alerts.test.ts"
Cohesion: 0.16
Nodes (9): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), HostTelemetryTarget (+1 more)

### Community 199 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 200 - "LiveDictationClient"
Cohesion: 0.30
Nodes (4): cancelled(), errorMessage(), LiveDictationClient, LiveDictationStartError

### Community 201 - "sent-message.ts"
Cohesion: 0.20
Nodes (11): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines, ConversationAttachmentParagraph(), conversationAttachmentPrefix (+3 more)

### Community 202 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 203 - "ReaderWorkspace"
Cohesion: 0.15
Nodes (9): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), storeWidth() (+1 more)

### Community 204 - "live-dictation.pw.ts"
Cohesion: 0.16
Nodes (11): root, script, captureOutputDirectory(), fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), installFakeDictationCapture(), desktop (+3 more)

### Community 205 - ".persist"
Cohesion: 0.21
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 206 - "closed-sessions.ts"
Cohesion: 0.18
Nodes (14): recordClosure(), blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText() (+6 more)

### Community 207 - "manager-runtime.ts"
Cohesion: 0.22
Nodes (11): COPILOT_SDK_SESSION_DISCOVERY, COPILOT_SDK_SESSION_INTERACTION, copilotSdkClientOptions(), CopilotSdkRuntimeDiagnostic, CopilotSdkRuntimeDiagnosticClient, createCopilotSdkClient(), readCopilotSdkRuntimeDiagnostic(), retireMissingCopilotSdkSession() (+3 more)

### Community 208 - "session-resource-routes.test.ts"
Cohesion: 0.16
Nodes (8): apps, dataDirectory(), directories, pairedFixture(), releases, rememberApp(), ResourceService, transcription

### Community 209 - "package.json"
Cohesion: 0.13
Nodes (13): directory, { values }, workflows, engines, node, name, packageManager, pnpm (+5 more)

### Community 210 - "terminal-form-deadline.test.ts"
Cohesion: 0.16
Nodes (11): question(), actions, clippedPane(), closedPane, commitKeys, committed, fixture(), openPane() (+3 more)

### Community 211 - "session-knowledge-routes.test.ts"
Cohesion: 0.15
Nodes (10): ServerRole, SessionMetadataLookup, disk, FakeManager, fixtures, gate(), holdWrite(), releases (+2 more)

### Community 212 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 213 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 214 - "transcription-app.test.ts"
Cohesion: 0.17
Nodes (6): convertedWave(), directories, fakeMediaTools(), FakeParakeetChild, installModel(), parakeetWorkers()

### Community 215 - "use-oracle-settings.ts"
Cohesion: 0.24
Nodes (12): getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus(), HarnessProps (+4 more)

### Community 216 - "pending-echo.ts"
Cohesion: 0.24
Nodes (11): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap() (+3 more)

### Community 217 - "fake-vad.ts"
Cohesion: 0.14
Nodes (3): FakeVadOptions, FakeVadWindow, MicVAD

### Community 218 - "desktop.json"
Cohesion: 0.14
Nodes (13): global-shortcut:default, linux, macOS, windows, description, identifier, main, settings (+5 more)

### Community 219 - "agent-service-recovery.test.ts"
Cohesion: 0.18
Nodes (8): holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), readyComposer()

### Community 220 - "background-task-stop.test.ts"
Cohesion: 0.25
Nodes (11): completed(), handoff(), launched(), nativeStart(), readExit(), reportedShell(), started(), stopAcknowledgement() (+3 more)

### Community 221 - "remote.ts"
Cohesion: 0.19
Nodes (11): HOST_TELEMETRY_REMOTE_TIMEOUT_MS, HOST_TELEMETRY_STALE_STREAM_MS, subscribeRemoteHost(), connect(), empty, servers, subscriptions, HOST_TELEMETRY_MAX_QUEUE_BYTES (+3 more)

### Community 222 - "RuntimeStatus.tsx"
Cohesion: 0.32
Nodes (8): families, modelFamily, shortModelName(), repositoryModels, RuntimeStatus(), glyphs, ModelFamilyIcon(), RuntimeModelName()

### Community 223 - "ShellNavigation.tsx"
Cohesion: 0.32
Nodes (6): ClientFeature, railEntries(), initials(), useDisplayName(), DisplayNameSetting(), ShellNavigation()

### Community 224 - "capture-workbench-review.ts"
Cohesion: 0.17
Nodes (10): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, fixtureSessions (+2 more)

### Community 225 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 226 - "settings-local.json"
Cohesion: 0.15
Nodes (12): allow-hub-config, allow-open-settings, allow-save-hub-config, core:default, description, identifier, main, settings (+4 more)

### Community 227 - "PhoneNavBar.tsx"
Cohesion: 0.27
Nodes (9): OracleButton(), OracleIndicator, SettingsPageNavigationContext, DesktopRail(), DesktopRailProps, oracleStateDot(), PhoneNavBar(), PhoneNavBarProps (+1 more)

### Community 228 - "Pcm16Resampler"
Cohesion: 0.26
Nodes (5): floatSampleToPcm16(), floatToPcm16(), Pcm16Resampler, validateSampleRate(), validateSamples()

### Community 229 - "useOracleAttachments"
Cohesion: 0.31
Nodes (12): attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), hasBlockingAttachments(), oracleFileValidationError(), uploadedReferences(), useOracleAttachments(), drain() (+4 more)

### Community 230 - "RecentlyClosed.test.tsx"
Cohesion: 0.19
Nodes (9): act(), audit(), closed, computers, now, observeResizes(), Row(), session() (+1 more)

### Community 231 - "recently-closed.pw.ts"
Cohesion: 0.23
Nodes (9): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+1 more)

### Community 232 - "dreamer-routes.ts"
Cohesion: 0.20
Nodes (10): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+2 more)

### Community 233 - "manager-proactive-inbox.test.ts"
Cohesion: 0.20
Nodes (7): ManagerProactiveInboxObservation, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 234 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 235 - "session-scope.ts"
Cohesion: 0.21
Nodes (8): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeProbe(), adapter, scope

### Community 236 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 237 - "sign-in-expired.pw.ts"
Cohesion: 0.18
Nodes (4): desktop, Layout, layouts, phone

### Community 238 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 240 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 241 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 242 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 243 - "push-routes.ts"
Cohesion: 0.20
Nodes (9): deviceLabelSchema, deviceParamsSchema, deviceUpdateSchema, enrollDeviceSchema, refreshDeviceSchema, sessionMuteSchema, subscriptionSchema, testNotificationSchema (+1 more)

### Community 244 - "bridge.rs"
Cohesion: 0.31
Nodes (7): deep_link_subscription_reports_readiness(), emit(), identity_cannot_break_out_of_the_script(), json_string(), String, script(), script_defines_the_bridge_and_carries_identity()

### Community 245 - "history-projection.test.ts"
Cohesion: 0.31
Nodes (7): eventsFor(), groupedEventsFor(), ModelMessage, questionEventsFor(), random(), seedOffset, terminalTypes

### Community 246 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 247 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 249 - "session-category-routes.test.ts"
Cohesion: 0.25
Nodes (6): directories, fakeManager(), host, hub(), members(), startHub()

### Community 250 - "SkillsSettings.tsx"
Cohesion: 0.39
Nodes (7): listComputerSkills(), toggleComputerSkill(), ComputerSkills(), save(), SkillsSettings(), computers, snapshot

### Community 251 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 252 - "manager-proactive-coordinator.test.ts"
Cohesion: 0.29
Nodes (4): directories, fixture(), managed(), ManagerProactiveInboxOptions

### Community 253 - "ManagerProactiveInboxError"
Cohesion: 0.25
Nodes (4): ManagerProactiveInboxError, ManagerProactiveInboxPersistenceError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError

### Community 254 - "manager-tools.test.ts"
Cohesion: 0.25
Nodes (6): ManagerTool, claudeModels, computers, copilotModels, enableSchedulerTools(), interfere()

### Community 255 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 256 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 257 - "session-list-collisions.test.ts"
Cohesion: 0.32
Nodes (4): kind(), sessionListCollisions(), Args, layout

### Community 258 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 260 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 261 - "settings.ts"
Cohesion: 0.38
Nodes (4): HubConfig, load(), showError(), showUnreachableNotice()

### Community 262 - "installedAsApp"
Cohesion: 0.48
Nodes (6): sidebarTouchStart(), installedAsApp(), DisplayDiagnostics(), DisplayMeasurements(), readDisplay(), rounded()

### Community 263 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 264 - "ManagerProactiveInboxValidationError"
Cohesion: 0.47
Nodes (4): emptyState(), ManagerProactiveInboxValidationError, requireId(), validateOptions()

### Community 265 - "recovery-context.ts"
Cohesion: 0.47
Nodes (4): BriefMessage, buildRecoveryBrief(), formattedLength(), RecoveryBrief

### Community 266 - "use-foreground-handoff.ts"
Cohesion: 0.47
Nodes (3): foregroundHandoffTimeoutMs, Handoff, useForegroundHandoff()

### Community 267 - "MarkdownCodeBlock.tsx"
Cohesion: 0.40
Nodes (3): MarkdownCodeBlock(), copy(), originalClipboard

### Community 268 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 272 - "tmux-fixture-root.test.ts"
Cohesion: 0.67
Nodes (3): execute, fixtureScript(), TmuxCall

## Knowledge Gaps
- **1741 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+1736 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 2997 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AgentService` connect `AgentService` to `CopilotSessionLike`, `SessionDetail`, `terminal-session.ts`, `claude-agent-service.ts`, `BackgroundTaskSnapshot`, `agent-service.ts`, `session-directory.ts`, `UserInputReplyInput`, `FakeSessionService`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `buildApp()` connect `app.ts` to `AgentService`, `SessionOrderStore`, `SessionDetail`, `claude-agent-service.ts`, `ClaudeAgentService`, `speech-model-manager.test.ts`, `transcription-service.ts`, `ManagerStore`, `oracle-voice-session.ts`, `ScheduleRun`, `ComputerManager`, `manager-proactive-coordinator.ts`, `ManagerStructuredMemoryStore`, `ComputerSummary`, `cli-canary.ts`, `manager-agent.ts`, `ManagerAgent`, `notification-center.integration.test.ts`, `shared/settings-profile.ts`, `session-category-routes.ts`, `oracle-voice-worker.ts`, `oracle-task-store.ts`, `pwa.ts`, `SpeechModelId`, `parakeet-worker.ts`, `SchedulerStore`, `SessionCategoryStore`, `LastOpenedSessionStore`, `shared/audio-owners.ts`, `ProviderSessionService`, `use-live-dictation.ts`, `HostTelemetrySampler`, `ManagerProactiveInbox`, `transcript-window.ts`, `speech-model-downloads.ts`, `preview-features.ts`, `alerts.test.ts`, `transcription-engine-config.ts`, `node-routes.ts`, `manager-routes.ts`, `push-notification-service.ts`, `DreamerService`, `manager-runtime.ts`, `SessionService`, `PushNotificationService`, `server/skill-settings.ts`, `KnowledgeStore`, `SchedulerDispatcher`, `live-dictation-host.ts`, `dreamer-routes.ts`, `SessionKnowledgeStore`, `oracle-voice-config.ts`, `dictation-routes.ts`, `response-compression.test.ts`, `service.ts`, `ScheduleNotificationService`, `ScheduleWorktreeService`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `SessionStore` connect `SessionDetail` to `AgentService`, `claude-agent-service.ts`, `ClaudeAgentService`, `UserInputReplyInput`, `FakeSessionService`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `AppWorkspace()` (e.g. with `prefersLightNow()` and `readOraclePlacement()`) actually correct?**
  _`AppWorkspace()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _1741 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AgentService` be split into smaller, more focused modules?**
  _Cohesion score 0.02629856468278087 - nodes in this community are weakly interconnected._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.025897802721837056 - nodes in this community are weakly interconnected._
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
