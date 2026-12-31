# Agentic Remote - Graphify code map

Snapshot: `0b88e9e73ca712d6da4957a2e1c20092dfec5e179691ccc3b81faa200c80f290`

Source checkout: `23290bea4379706e2507eafb61c8d9877a470536`; working-tree contents are hashed in `metadata.json`. Check freshness by content, not by comparing HEAD.

Run `python3 graphify/manage.py check` before querying and `python3 graphify/manage.py update` after source changes.

All 1101 tracked code files in scope have source nodes. Parsing, resolution, community labels, and queries are local; no model or external API is used. Imports can point to external package identifiers rather than local files.

Documentation, styles, images, and other non-code files are inventoried but **not semantically extracted**. Runtime routing and dynamic behavior must still be confirmed in source.


## Corpus Check
- 1101 files · ~1,926,181 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 16615 nodes · 48948 edges · 373 communities (316 shown, 38 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 3687 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- AppWorkspace
- Workspace
- AgentService
- String
- SessionStore
- Sendable
- App.tsx
- SessionNavigation.tsx
- App.test.tsx
- SessionDetail
- react
- manager-structured-memory-validation.ts
- Hub
- agent-service.ts
- app.ts
- Desk
- View
- HubSchedule
- oracle-voice.ts
- contracts.ts
- ManagedSession
- SessionService
- VoiceClientControl
- oracle-voice-child.ts
- manager.ts
- .takeInTranscript
- host-telemetry.ts
- push-notification-service.ts
- manager-agent.ts
- schedules.ts
- computer-manager.ts
- terminal-session.ts
- Palette
- RemoteNodeClient
- hub-routes.ts
- ProfileSession
- SpeechModelId
- AgenticKit
- PhoneRoot
- Foundation
- HubSettings
- OracleVoiceCoordinator
- client.ts
- dictation-routes.test.ts
- CopilotClientLike
- oracle-voice-security.test.ts
- session-knowledge-store.ts
- workspace-fixtures.ts
- claude-agent-service.ts
- ScheduleRun
- session-store-providers.test.ts
- Data
- AdminComputer
- Transcript
- notification-classifier.ts
- TmuxTerminalSessionController
- pwa.ts
- TranscriptSelection
- sampler.ts
- PhoneModel
- parakeet-worker.ts
- oracle-voice-soak.ts
- manager-tools.ts
- transcription-service.ts
- agentic-remote-promotion-monitor
- background-task-adapter.ts
- HubSignal
- Composer.tsx
- oracle-voice-routes.test.ts
- dreamer-store.ts
- oracle-voice-worker.ts
- OracleDreamer.tsx
- ui-locks.pw.ts
- active-sessions.ts
- terminal-session.test.ts
- shared/session-references.ts
- use-live-dictation.ts
- TranscriptExcerpt
- PanelLayout
- oracle-voice-integration.test.ts
- Attachment
- shared/audio-owners.ts
- Composer
- .withFormViewport
- agent-service.test.ts
- manager-store.ts
- ManagerStore
- oracle-voice-config.ts
- tmux-test-helpers.ts
- api.ts
- kept-audio.ts
- .sendAdmittedWithBackend
- parakeet-child.ts
- agentic-remote
- schedule-launcher.test.ts
- tmux-socket-routing.test.ts
- session-reply-durability.test.ts
- session-knowledge-routes.test.ts
- speech-model-downloads.ts
- activity-runs.ts
- SchedulerStore
- BrowserLogin
- DreamerService
- DocumentPane
- ReadingDocument
- oracle-voice-benchmark.ts
- appChecks
- DialogFrame.tsx
- live-dictation-session.ts
- live-dictation-client.ts
- PhoneUITests
- Codable
- oracle-task-store.ts
- NativeLogins
- FileView
- .inspect
- ManagerAssistant.tsx
- LocalDocument
- ChatMessage
- manager-agent.test.ts
- ManagedAccess
- agentic-remote-gate
- terminal-form-deadline.test.ts
- terminal-startup-queue.test.ts
- dictation.ts
- transcription-models.ts
- dreamer-progress.ts
- ASRAsset
- server/skill-settings.ts
- VoiceDraft
- QueueRecoverySheet
- HubError
- V2Controls.swift
- FakeVoiceController
- session-resource-routes.test.ts
- controls.tsx
- mermaid-viewer.pw.ts
- session-directory.ts
- KnowledgeStore
- FakeSessionService
- VoicePlayback
- ScheduleForm.tsx
- ManagedChecks.swift
- capture-workspace.ts
- shell.ts
- VoiceSessionError
- devDependencies
- PhoneSystemBrowser
- Graphite
- agentic-remote-promotion-setup
- shared/settings-profile.ts
- manager-context.ts
- ComposerActions.tsx
- dependencies
- settings-profile-store.ts
- dreamer-planner.ts
- NotificationCenterService
- session-prefetch.ts
- DeviceSpeech
- ReaderWindow
- cli-canary.ts
- manager-proactive-inbox.ts
- BackgroundTasksDialog.tsx
- FixtureAudio
- ComposerEditor
- Preferences
- workspace-browser.ts
- PromptCards.tsx
- use-markdown-document.test.tsx
- knowledge-tree.ts
- ManagerAssistant.test.tsx
- OraclePose
- oracle-voice-segments.ts
- SessionOrderStore
- src/settings-profile.ts
- Input
- ScheduleWorktreeService
- session-patch-browser.ts
- dreamer-service.ts
- TranscriptionSettings.tsx
- KnowledgeRootEditor
- bottom-notices.pw.ts
- pipeline.ts
- dictation/capture.ts
- use-markdown-document.ts
- ASRDecoder
- PhoneComposer
- check-workspace-review-regressions.ts
- PhonePairing
- session-categories.ts
- SettingsProfileClient
- MermaidDiagram.tsx
- session-unread.pw.ts
- compilerOptions
- full-gate.test.ts
- .request
- vite.config.ts
- SessionCategoryStore
- live-dictation-benchmark.ts
- oracle-voice-tickets.ts
- transcription-model-routes.test.ts
- LocalDocumentRenderer
- LastOpenedSessionStore
- user-input-form.ts
- markdown-navigation.ts
- Error
- BrowserTestSessionService
- compilerOptions
- session-category-store.test.ts
- use-oracle-settings.ts
- ASRSpeech
- Profiles
- phone-login.ts
- compilerOptions
- ManagerProactiveInbox
- session-resource-clear.test.ts
- schedule-notification-service.test.ts
- session-category-routes.ts
- OnlineRecognizer
- use-session-categories.ts
- MessageTime.tsx
- ScrollBoxWatch
- LocalSpeech.swift
- phone-login-issuer.test.ts
- compilerOptions
- ActivityDetails.tsx
- use-session-knowledge-root.ts
- ASRInventory
- scripts
- DictationRelay
- dreamer-schedule.ts
- ManagerMemory
- phone-login-issuer.ts
- promotion-monitor.test.ts
- use-oracle-attachments.ts
- BoundedQueue
- .webView
- session-reorder.pw.ts
- Avatar.tsx
- LocalDocumentRenderer
- closed-sessions.ts
- DraftArchive
- .webView
- Tool
- ASRSession
- fake-vad.ts
- manager-automatic.ts
- session-categories.pw.ts
- oracle-voice-assets.test.ts
- theme-contrast.test.ts
- pending-echo.ts
- Handler
- dreamer-service.test.ts
- LargeSessionService
- session-scope.test.ts
- normalizeKnowledgeRelativePath
- Receiver
- recently-closed.pw.ts
- .oxlintrc.json
- dreamer-routes.ts
- .observe
- manager-proactive-inbox.test.ts
- NoAudio
- fixture.py
- live-dictation.pw.ts
- loadPhoneLoginIssuer
- requireValid
- phone-login.test.ts
- recovery-seed-guards.test.ts
- terminal-send-uncertainty.test.ts
- html-preview.ts
- ReaderWorkspace
- OracleConversation
- Sample
- TabSpeech
- command-catalog-cache.test.ts
- server/connection-drops.ts
- isRecord
- SessionAdmissions
- sent-message.ts
- .init
- NewPhoneSession
- composer_extras_fixture.py
- connected_fixture.py
- phone_fixture.py
- installed-viewport.pw.ts
- sign-in-expired.pw.ts
- dataset
- generate-pwa-icons.ts
- ChatStatusline
- Browser
- logs-cli.test.ts
- ManagerProactiveInboxValidationError
- promotion-setup-execution.test.ts
- response-compression.ts
- terminal-approval-events.ts
- MermaidDiagram.test.tsx
- Phase
- parity_fixture.py
- Roster
- package.json
- build-ui-tokens.ts
- release-publication.test.ts
- UserInputFieldControl
- session-list-announcements.test.ts
- Launch
- Visit
- Gateway
- ffmpeg-static
- composer-layout.test.ts
- manager-tools.test.ts
- session-order-routes.test.ts
- PreviewFeaturesSettings.test.tsx
- DocumentViewControls.tsx
- ReaderWorkspace.test.tsx
- .transport
- hub_admin_fixture.py
- lifecycle_fixture.py
- Protected
- Reading
- SessionCategoryLifecycle
- use-foreground-handoff.ts
- asr-bundle.sh
- promotion-setup.test.ts
- appearance.ts
- document-bundle.sh
- PcmCaptureProcessor
- asr-proof.sh
- bundle.sh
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
1. `AppWorkspace()` - 523 edges
2. `Workspace` - 411 edges
3. `AgentService` - 389 edges
4. `SessionDetail` - 373 edges
5. `SessionStore` - 246 edges
6. `ManagedSession` - 214 edges
7. `buildApp()` - 188 edges
8. `Hub` - 167 edges
9. `Desk` - 154 edges
10. `ComputerManager` - 146 edges

## Surprising Connections (you probably didn't know these)
- `composerKeyDown()` --indirect_call--> `composer()`  [INFERRED]
  src/App.tsx → server/terminal-send-uncertainty.test.ts
- `handleDragEnd()` --indirect_call--> `computerOrder()`  [INFERRED]
  src/App.tsx → e2e/session-reorder.pw.ts
- `launch()` --indirect_call--> `document()`  [INFERRED]
  e2e/installed-viewport.pw.ts → server/skill-settings-jsonc.ts
- `instrument()` --indirect_call--> `document()`  [INFERRED]
  e2e/session-patch-browser.ts → server/skill-settings-jsonc.ts
- `AcceptedSdkReply` --references--> `SessionDetail`  [EXTRACTED]
  server/agent-service.ts → shared/contracts.ts

## Import Cycles
- 4-file cycle: `server/computer-manager.ts -> server/remote-node-client.ts -> server/node-routes.ts -> server/file-upload-routes.ts -> server/computer-manager.ts`

## Communities (373 total, 38 thin omitted)

### Community 0 - "AppWorkspace"
Cohesion: 0.02
Nodes (274): newSessionCategoryId(), sessionCategoryOf(), sessionFileValidationError(), submissionReceiptFromError(), clearConversation(), closeSession(), deleteSession(), recoverConversation() (+266 more)

### Community 1 - "Workspace"
Cohesion: 0.02
Nodes (135): Target, .canAdminister, Reference, .key, Bool, Key, Target, .canMarkUnread (+127 more)

### Community 2 - "AgentService"
Cohesion: 0.03
Nodes (19): agentMode(), AgentService, isRuntimeReasoningEffort(), lifecycleRefusal(), relaunchRuntime(), removeCopilotSessionFiles(), RuntimeConfigurationError, TerminalDiscoveryError (+11 more)

### Community 3 - "String"
Cohesion: 0.02
Nodes (146): String, DocumentRequest, Intent, back, open, refresh, KnowledgeBrowser, .anchor (+138 more)

### Community 4 - "SessionStore"
Cohesion: 0.02
Nodes (125): complete(), event(), sessionWithLog(), start(), fixture(), restart(), connect(), createStore() (+117 more)

### Community 5 - "Sendable"
Cohesion: 0.02
Nodes (168): OracleFile, Int, SentCursor, SentFilter, SentHistory, .remaining, SentPage, Session (+160 more)

### Community 6 - "App.tsx"
Cohesion: 0.02
Nodes (176): eventReconnectDelay(), SettingsProfileKey, SIDE_QUESTION_EARLIER_ANSWER_MAX_LENGTH, SIDE_QUESTION_EARLIER_LIMIT, ActivityFocusHandoff, AddressOrigin, IDENTITY_HOSTS, linkedFrom() (+168 more)

### Community 7 - "SessionNavigation.tsx"
Cohesion: 0.02
Nodes (141): CategoryState, CLOSED_SESSION_RETENTION_DAYS, closedSessionExpiresAt(), compactTokens(), contextSizeLabel(), ContextTier, CollapsedCategoryShows, SessionCategory (+133 more)

### Community 8 - "App.test.tsx"
Cohesion: 0.02
Nodes (138): addComputer(), addKnowledgeRoot(), askSession(), bootstrapSessionOrder(), cancelBackgroundTask(), cancelSession(), createOracleVoiceTicket(), createSessionReference() (+130 more)

### Community 9 - "SessionDetail"
Cohesion: 0.03
Nodes (15): ClaudeAgentService, isMissingClaudeSessionError(), toolResultText(), preparePrompt(), queueConflict(), observe(), copilotRequest(), assertSessionNotRetained() (+7 more)

### Community 10 - "react"
Cohesion: 0.03
Nodes (105): react, hub(), AppVersion, SessionProvenance, defaultHubFeatureFlags, effectivePreviewFeatures(), HubFeatureFlag, HubFeatureFlags (+97 more)

### Community 11 - "manager-structured-memory-validation.ts"
Cohesion: 0.03
Nodes (121): DreamerMemoryMetadataRecord, benchmarkState(), now(), openFixture(), authorityRank, compareRanked(), createStructuredMemorySearchIndex(), escapedJson() (+113 more)

### Community 12 - "Hub"
Cohesion: 0.02
Nodes (103): SpeechModelPin, Computers, Envelope, Hub, .authenticatedTunnel, .awaitingEventRenewal, .fresh, .signedIn (+95 more)

### Community 13 - "agent-service.ts"
Cohesion: 0.03
Nodes (126): ActiveCopilotSessions, AcceptedSdkReply, ActivePrompt, activityDetailArguments(), activityDetailFromEvents(), activityDetailText(), activityDuration(), activityGroupIdFor() (+118 more)

### Community 14 - "app.ts"
Cohesion: 0.03
Nodes (100): RFC-9110, event(), runtime(), buildApp(), BuildAppOptions, errorStatusCode(), namesComputer(), transcriptionComputerName() (+92 more)

### Community 15 - "Desk"
Cohesion: 0.04
Nodes (66): .body, AppDelegate, Desk, .backgroundPreview, .browserURL, .count, .guided, .knowledgeShown (+58 more)

### Community 16 - "View"
Cohesion: 0.03
Nodes (100): Binding, dismiss, .editor, ConnectionOffers, .body, DictationBar, .apple, .body (+92 more)

### Community 17 - "HubSchedule"
Cohesion: 0.03
Nodes (90): Feature, hosts, notifications, push, scheduler, HubAdminAccess, HubDeviceEdit, generic (+82 more)

### Community 18 - "oracle-voice.ts"
Cohesion: 0.04
Nodes (99): apps, directories, sendNodeVoiceOutput(), BrowserCaptureOptions, limits(), outputBytes(), ActiveConversation, availableCapabilities() (+91 more)

### Community 19 - "contracts.ts"
Cohesion: 0.03
Nodes (78): backgroundTaskSnapshot(), BackgroundTaskTracker, cloneSnapshot(), taskFingerprint(), ComputerManagerEvents, nextVoiceControl(), directories, fakeManager() (+70 more)

### Community 20 - "ManagedSession"
Cohesion: 0.05
Nodes (25): captureSessionCreationPairing(), ComputerManager, managedSession(), mapWithConcurrency(), sessionAtLeastAsNew(), RegisteredComputer, ManagerEventSource, registerHubRoutes() (+17 more)

### Community 21 - "SessionService"
Cohesion: 0.03
Nodes (17): SdkBackgroundTaskSync, BackgroundTaskUpdate, updateComputerForLaunchIdentity(), nodeVoiceCapabilities(), registerNodeRoutes(), tokenMatches(), owns(), ProviderSessionService (+9 more)

### Community 22 - "VoiceClientControl"
Cohesion: 0.03
Nodes (39): VoiceClientControl, HUB_SIGN_IN_EXPIRED_MESSAGE, BufferedFrame, captureFailure(), defaultAudioContext(), permissionError(), positiveLimit(), CaptureControl (+31 more)

### Community 23 - "oracle-voice-child.ts"
Cohesion: 0.03
Nodes (58): ActiveNativeSynthesis, ActivePiperSynthesis, ActiveSynthesis, ActiveSynthesisIdentity, ActiveUtterance, combinedTranscript(), createVoiceWorker(), defaultSpawnPiper() (+50 more)

### Community 24 - "manager.ts"
Cohesion: 0.03
Nodes (62): FakeManager, FakeVoiceState, installFakeBrowserVoice(), ScriptedUtterance, Window, CreationRuntime, ProactiveManager, FakeAgent (+54 more)

### Community 25 - ".takeInTranscript"
Cohesion: 0.03
Nodes (70): count, historyEvents(), message(), normal(), now(), Pending, percentile(), projection() (+62 more)

### Community 26 - "host-telemetry.ts"
Cohesion: 0.03
Nodes (85): HOST_ALERT_POLL_INTERVAL_MS, HostAlertMonitor, computer, observe(), snapshot(), start, sustained(), bytes() (+77 more)

### Community 27 - "push-notification-service.ts"
Cohesion: 0.04
Nodes (63): RFC-8030, start(), NotificationRecorder, asRecord(), brief(), canonicalEndpoint(), createDevice(), DeviceAdmission (+55 more)

### Community 28 - "manager-agent.ts"
Cohesion: 0.05
Nodes (27): DreamerProgressView, automaticPayload(), checkContent(), delay(), discover(), errorMessage(), isNotFound(), isPending() (+19 more)

### Community 29 - "schedules.ts"
Cohesion: 0.04
Nodes (103): proposalInput, pairingMetadata, pairingPins, pairingSnapshot, proposalTargets(), restorePairingPins(), SCHEDULE_RUN_LIMIT, State (+95 more)

### Community 30 - "computer-manager.ts"
Cohesion: 0.04
Nodes (64): activityDetailsUnavailable(), activityNotInLog(), refusal(), toolCallIdSchema, updateComputerForActivityDetails(), AgentServiceEvents, readBackgroundTaskFrom(), ClaudeAgentServiceEvents (+56 more)

### Community 31 - "terminal-session.ts"
Cohesion: 0.03
Nodes (111): ansiSequence, boxedComposerFrame(), captureTerminal(), compactComposer(), COMPOSER_PLACEHOLDERS, composerContradictsPaste(), composerFocusedPanes, composerFocusWitnessed() (+103 more)

### Community 32 - "Palette"
Cohesion: 0.02
Nodes (91): SidebarRows, .sidebarRows, Focus, oracle, search, session, side, transcript (+83 more)

### Community 33 - "RemoteNodeClient"
Cohesion: 0.03
Nodes (40): RemoteResync, RemoteSessionRead, outdatedNode(), keepEventSocketAlive(), pairedNode(), NodeDictationSocketOptions, openNodeDictationSocket(), REDIRECT_STATUSES (+32 more)

### Community 34 - "hub-routes.ts"
Cohesion: 0.02
Nodes (97): ClientPresence, PRESENCE_TTL_MS, addComputerSchema, cancelSessionSchema, configureRuntimeSchema, createSessionSchema, directoryQuerySchema, directoryValidationSchema (+89 more)

### Community 35 - "ProfileSession"
Cohesion: 0.04
Nodes (76): Action, add, connect, disconnect, dismissGuide, install, openWeb, pick (+68 more)

### Community 36 - "SpeechModelId"
Cohesion: 0.04
Nodes (55): BenchmarkProfile, OracleVoiceSttProfile, DecodeRequest, ParakeetDecodeOptions, ParakeetWorkerState, ParakeetDecodeResult, clipped(), CUSTOM_BUILD (+47 more)

### Community 37 - "AgenticKit"
Cohesion: 0.03
Nodes (57): Action, AgenticKit, AppKit, RemoteMenu, AppearanceScope, Content, View, View (+49 more)

### Community 38 - "PhoneRoot"
Cohesion: 0.03
Nodes (81): Conversation, .body, FollowLatest, .latest, Content, ScrollViewProxy, Target, Turn (+73 more)

### Community 39 - "Foundation"
Cohesion: 0.03
Nodes (55): TunnelProvider, entra, github, .name, LocalSpeechReply, Target, OracleAction, backend (+47 more)

### Community 40 - "HubSettings"
Cohesion: 0.03
Nodes (85): .line, HubSetting, appearance, .id, notificationScope, .options, oracleResponseStyle, sessionSort (+77 more)

### Community 41 - "OracleVoiceCoordinator"
Cohesion: 0.05
Nodes (30): ManagerEventSource, AudioCompletion, AudioGate, backendDisconnectFromError(), disconnectCause(), errorMessage(), isBackendDisconnect(), OperationTimeoutError (+22 more)

### Community 42 - "client.ts"
Cohesion: 0.05
Nodes (36): VoiceCapabilities, getOracleVoiceCapabilities(), captureClientError(), clientError(), closeError(), closeReason(), isCapabilities(), isRecord() (+28 more)

### Community 43 - "dictation-routes.test.ts"
Cohesion: 0.03
Nodes (50): FAKE_CLOCK_SECONDS, FakeDictationEngine, FakeDictationState, registerFakeDictationControls(), apps, BlockingStartEngine, connect(), FakeEngine (+42 more)

### Community 44 - "CopilotClientLike"
Cohesion: 0.02
Nodes (73): CopilotClientLike, directories, fakeClient(), fixture(), FixtureEvent, ForkRequest, forkSession(), logHead (+65 more)

### Community 45 - "oracle-voice-security.test.ts"
Cohesion: 0.03
Nodes (50): voiceBackend(), EnabledOracleVoiceConfig, FakeVoiceEngine, FakeVoiceEngineCall, FakeVoiceEngineFactory, identityKey(), isCancelled(), sameGeneration() (+42 more)

### Community 46 - "session-knowledge-store.ts"
Cohesion: 0.04
Nodes (61): errorStatusCode(), knowledgeBaseName(), Lineage, pathUpdateSchema, registerSessionKnowledgeRoutes(), finalizeLifecycleBinding(), generationFor(), knownPredecessors() (+53 more)

### Community 47 - "workspace-fixtures.ts"
Cohesion: 0.04
Nodes (57): desktop, devices, long, open(), phone, veryLong, oracleHostStatusFixture(), open() (+49 more)

### Community 48 - "claude-agent-service.ts"
Cohesion: 0.06
Nodes (69): ActiveClaudeQuery, AuthStatusRunner, ClaudeQuestion, ClaudeResources, execFileAsync, isClaudeAuthenticationError(), PendingClaudeElicitation, PendingClaudeInput (+61 more)

### Community 49 - "ScheduleRun"
Cohesion: 0.07
Nodes (27): provenance(), SessionScheduleLauncher, session(), NoopScheduleLauncher, ScheduleLauncher, ScheduleLaunchRefusedError, SCHEDULER_CONCURRENCY, SCHEDULER_LATE_MS (+19 more)

### Community 50 - "session-store-providers.test.ts"
Cohesion: 0.03
Nodes (53): CopilotSessionLike, CopilotTasksApi, openNodeVoiceSocket(), waitForEvent(), acceptanceReceipt(), errorMessage(), explicitlyRefused(), hasUncertainDelivery() (+45 more)

### Community 51 - "Data"
Cohesion: 0.04
Nodes (64): DevTunnel, .browserOnly, .tunnel, PhoneAuthorization, Bool, Date, UInt16, URLRequest (+56 more)

### Community 52 - "AdminComputer"
Cohesion: 0.04
Nodes (64): AdminChange, .computer, model, owner, reconnect, remove, skill, speech (+56 more)

### Community 53 - "Transcript"
Cohesion: 0.04
Nodes (72): Anchor, SentHistoryView, .body, async, Int, MainActor, Session, Target (+64 more)

### Community 54 - "notification-classifier.ts"
Cohesion: 0.05
Nodes (69): center(), directories, directory(), hub(), now, runtimes, trusted, attentionClosed() (+61 more)

### Community 55 - "TmuxTerminalSessionController"
Cohesion: 0.05
Nodes (43): startAgentAfterClear(), startCopilot(), afterExit(), awaitingRelaunch(), backgroundShellsAllow(), captureForReplacement(), capturePane(), configuredRuntime() (+35 more)

### Community 56 - "pwa.ts"
Cohesion: 0.05
Nodes (78): parseAppVersion(), PushDeviceSummary, RuntimeModelOption, claimPushDevice(), deleteKnowledgeRoot(), deletePushSubscription(), enrollPushDevice(), getPushDevices() (+70 more)

### Community 57 - "TranscriptSelection"
Cohesion: 0.05
Nodes (44): CGRect, TranscriptAutoscroll, SessionValue, id, path, title, SessionValueActions, .body (+36 more)

### Community 58 - "sampler.ts"
Cohesion: 0.05
Nodes (56): hubOptions(), prefixes, session, trusted, untrusted, counter(), counterDelta(), CpuCounters (+48 more)

### Community 59 - "PhoneModel"
Cohesion: 0.04
Nodes (57): PhoneLoginBrowser, AttentionTracker, Change, clearDrafts, connect, disconnect, forget, pick (+49 more)

### Community 60 - "parakeet-worker.ts"
Cohesion: 0.05
Nodes (37): ENVIRONMENT, InstantChild, ClipResult, firstSeconds(), Fixture, fixtureDirectory, main(), report() (+29 more)

### Community 61 - "oracle-voice-soak.ts"
Cohesion: 0.05
Nodes (34): childCleanupPassed(), childPids(), connectSoakSocket(), ControlledAcquisitionGate, ControlledSoakEngine, delay(), errorText(), GatedStartupRaceObservation (+26 more)

### Community 62 - "manager-tools.ts"
Cohesion: 0.05
Nodes (44): APPROVE_WORDS, AUTONOMOUS_CLOSE_LIMIT, BUSY_STATUS, busyReason(), computerField, ContextTier, createManagerTools(), categoryTools() (+36 more)

### Community 63 - "transcription-service.ts"
Cohesion: 0.05
Nodes (53): batchText(), collect(), oversized(), requireRecordingTarget(), statusCodeOf(), joinChunkTexts(), meanSquare(), PARAKEET_TRANSCRIPTION_TIMEOUT_MS (+45 more)

### Community 64 - "agentic-remote-promotion-monitor"
Cohesion: 0.05
Nodes (80): agentic-remote-promotion-monitor script, acquire_test_lock(), ALLOWED_ORIGINS, ALLOWED_ROOTS, assert_clean(), assert_disposable(), assert_repository(), base_url() (+72 more)

### Community 65 - "background-task-adapter.ts"
Cohesion: 0.06
Nodes (73): addActivity(), attachmentModeValue(), BackgroundAgentSeed, backgroundHandoff(), BackgroundTaskEventOptions, BackgroundTaskProjector, booleanValue(), boundedText() (+65 more)

### Community 66 - "HubSignal"
Cohesion: 0.03
Nodes (58): EventFeed, EventHeader, EventUpgradeError, unauthorized, HubSignal, catalog, opened, oracle (+50 more)

### Community 67 - "Composer.tsx"
Cohesion: 0.05
Nodes (56): sessionTask(), said(), MessageRole, parseSessionMessage(), SessionReferenceTarget, fillStatusRow(), PendingEchoMessage, AttachmentStrip() (+48 more)

### Community 68 - "oracle-voice-routes.test.ts"
Cohesion: 0.04
Nodes (34): ActiveBackendSession, clockTicksPerSecond(), execFileAsync, GenerationMetrics, InstrumentedRealEngine, processExists(), readWorkerProcessSample(), RealMetrics (+26 more)

### Community 69 - "dreamer-store.ts"
Cohesion: 0.06
Nodes (42): assertInteger(), assertUniqueJsonKeys(), clone(), DREAMER_LEASE_MS, DREAMER_MAX_HISTORY, DREAMER_MAX_ITEMS, DREAMER_MAX_RUNS, DREAMER_MAX_STATE_BYTES (+34 more)

### Community 70 - "oracle-voice-worker.ts"
Cohesion: 0.05
Nodes (34): benchmarkGroup(), buildConfig(), engine, integerEnvironment(), smokeEventLogLine(), requiredEnvironment(), voiceConfigFromEnvironment(), wave (+26 more)

### Community 71 - "OracleDreamer.tsx"
Cohesion: 0.06
Nodes (59): HUB_ERROR_RESPONSE_HEADER, isTransientHubReadStatus(), hubSnapshotRequest(), probeHubConnection(), unanswered(), causeFromError(), causeFromGatewayStatus(), causeFromNoAnswer() (+51 more)

### Community 72 - "ui-locks.pw.ts"
Cohesion: 0.04
Nodes (44): scale, { values }, fixtureNotifications, fixtureScheduleProposals, fixtureScheduleRuns, fixtureSchedules, chromeBudget, chromeTargets (+36 more)

### Community 73 - "active-sessions.ts"
Cohesion: 0.05
Nodes (55): ActiveCopilotProcesses, ActiveProcess, execFileAsync, findActiveCopilotProcesses(), findActiveCopilotSessions(), findActiveProcesses(), getBootTimeMs(), getClockTicks() (+47 more)

### Community 74 - "terminal-session.test.ts"
Cohesion: 0.04
Nodes (64): readSessionEvents(), sessionEventLogVersion(), BUSY, busyWithoutComposer, CLEAR_REFUSED, client(), dialogs, Draft (+56 more)

### Community 75 - "shared/session-references.ts"
Cohesion: 0.06
Nodes (42): readCurrentKnowledgeRoot(), storeReferenceSchema, requestBytes(), cut(), grantPath(), notMentioned(), REFERENCE_LIMITS, ReferenceTarget (+34 more)

### Community 76 - "use-live-dictation.ts"
Cohesion: 0.05
Nodes (44): caretLine(), MIRRORED, ActiveDictationStatus, DictationStatus(), dictationStatusLabel(), beginSpan(), cancelSpan(), changedRange() (+36 more)

### Community 77 - "TranscriptExcerpt"
Cohesion: 0.08
Nodes (45): Details, exact(), Frozen, .fields, Point, Bool, Int, NSRange (+37 more)

### Community 78 - "PanelLayout"
Cohesion: 0.05
Nodes (52): OracleMode, .delegate, Bool, URL, UserDefaults, UUID, Edge, reader (+44 more)

### Community 79 - "oracle-voice-integration.test.ts"
Cohesion: 0.04
Nodes (33): apps, availableBackend(), BrowserCapture, BrowserClient, BrowserClientConstructor, BrowserPlayback, BrowserPlaybackOptions, BrowserSocket (+25 more)

### Community 80 - "Attachment"
Cohesion: 0.06
Nodes (49): Attachment, Multipart, Bool, Key, Self, URL, ImageUse, paste (+41 more)

### Community 81 - "shared/audio-owners.ts"
Cohesion: 0.06
Nodes (49): DelegatedTranscriptionService, DictationComputers, DictationRouteOptions, DictationTarget, outdatedReason(), registerDictationRoutes(), RelayContext, RelayPhase (+41 more)

### Community 82 - "Composer"
Cohesion: 0.04
Nodes (53): AdminResourceOwner, AdminResources, Item, Kind, mcp, skills, Bool, Int (+45 more)

### Community 83 - ".withFormViewport"
Cohesion: 0.07
Nodes (59): activeBottomFrame(), captureBeforeDeadline(), cleanDialogLine(), clearAutomaticStartupPrompts(), containsCopiedInteractiveFrame(), desktopInstallPromptIdentity(), findTerminalWrappedText(), FormReplyDeadlineError (+51 more)

### Community 84 - "agent-service.test.ts"
Cohesion: 0.05
Nodes (37): holdProbe(), fixtures, gate(), prepare(), releases, sdkPermissionEvents(), sdkRecoveryEvents(), terminalFormSteps() (+29 more)

### Community 85 - "manager-store.ts"
Cohesion: 0.07
Nodes (24): JournalRecorder, JournalRecorderOptions, batchMessageId(), ComputerGenerations, isTerminal(), lifecycles(), ManagerProactiveCoordinator, ManagerProactiveCoordinatorOptions (+16 more)

### Community 86 - "ManagerStore"
Cohesion: 0.06
Nodes (20): openStore(), emptyState(), ManagerStore, projectProvenance(), open(), failure(), ManagerUploads, referenceId (+12 more)

### Community 87 - "oracle-voice-config.ts"
Cohesion: 0.06
Nodes (52): Check, checks(), exec, fixture(), fixtures, manifest, ExternalPiperVoiceConfig, isInside() (+44 more)

### Community 88 - "tmux-test-helpers.ts"
Cohesion: 0.06
Nodes (56): directories, exec, Screens, [root, token, label], assertFixturePath(), assertFixtureSocket(), assertSameIdentity(), createIsolatedTmuxRoot() (+48 more)

### Community 89 - "api.ts"
Cohesion: 0.05
Nodes (57): AddKnowledgeRootInput, LastOpenedSessionInput, LastOpenedSessionResponse, PushDeviceEnrollment, PushDeviceEnrollmentResult, PushSettings, SessionKnowledgeRootMutationInput, SessionMcpServerSummary (+49 more)

### Community 90 - "kept-audio.ts"
Cohesion: 0.07
Nodes (45): DICTATION_LIMITS, DICTATION_OWNER_CHANGED_MESSAGE, getTranscriptionOwner(), transcribeAudio(), keepingAudio(), changed(), database(), discardRecording() (+37 more)

### Community 91 - ".sendAdmittedWithBackend"
Cohesion: 0.07
Nodes (20): isTerminalNotReadyRefusal(), sessionInUseConflictMessage(), sessionInUseQueueMessage(), terminalComposerUnreadable(), BackgroundShellsEvidence, busyRowStatus(), composerHoldsText(), idleButForBackgroundShells() (+12 more)

### Community 92 - "parakeet-child.ts"
Cohesion: 0.06
Nodes (43): createParakeetChild(), Decoder, decodeResult(), errorMessage(), finiteNumbers(), hasCreateAsync(), isConstructor(), lowerCased() (+35 more)

### Community 93 - "agentic-remote"
Cohesion: 0.08
Nodes (59): agentic-remote script, acquire_release_lock(), activate_voice_profile(), append_preserved_voice_configuration(), clear_pending_stable_release(), COMMAND_LINK, CONFIG_DIR, config_value() (+51 more)

### Community 94 - "schedule-launcher.test.ts"
Cohesion: 0.05
Nodes (42): applications, directories, fixture(), releases, scheduledFixture(), session(), sockets, LaunchPrimitives (+34 more)

### Community 95 - "tmux-socket-routing.test.ts"
Cohesion: 0.06
Nodes (44): listSocketPanePids(), listTmuxPanePids(), parseProcessStat(), listReachablePanes(), listSocketPanes(), paneEntries(), SessionPaneRoots, Fixture (+36 more)

### Community 96 - "session-reply-durability.test.ts"
Cohesion: 0.06
Nodes (32): isUncertainDelivery(), PendingUserInputTracker, persistedFormAnswer(), terminalAnswerRefused(), TerminalFormContinuation, terminalRefusedText(), AdmittedSend, answer() (+24 more)

### Community 97 - "session-knowledge-routes.test.ts"
Cohesion: 0.05
Nodes (29): ServerRole, connections, fixture(), managers, releases, remote, replaceWorker(), session() (+21 more)

### Community 98 - "speech-model-downloads.ts"
Cohesion: 0.06
Nodes (36): abortError(), EXIT_WITH_SERVER, extractorReason(), extractVoiceArchive(), archive(), exec, roots, VOICE_ARCHIVE_EXTRACTOR (+28 more)

### Community 99 - "activity-runs.ts"
Cohesion: 0.08
Nodes (46): ActivityStatus, activityKindFromMessage(), activityPresentation(), activityStatusFromMessage(), activityStatusGlyph(), activityStatusLabel(), compactActivityText(), formatActivityDuration() (+38 more)

### Community 100 - "SchedulerStore"
Cohesion: 0.10
Nodes (12): fixture(), pairingGeneration(), deferUnboundWorktree(), encodeState(), failure(), occurrenceKey(), SchedulerStore, snapshotDigest() (+4 more)

### Community 101 - "BrowserLogin"
Cohesion: 0.06
Nodes (37): AccessSignIn, .body, BrowserLabel, .body, LoginBrowserPicker, .body, Void, TunnelSignIn (+29 more)

### Community 102 - "DreamerService"
Cohesion: 0.10
Nodes (15): activeDreamerMemoryIds(), DreamerMemoryMetadata, digest(), DreamerService, DreamerUnavailableError, planWithFingerprints(), publicSnapshot(), safeRunError() (+7 more)

### Community 103 - "DocumentPane"
Cohesion: 0.06
Nodes (39): Kind, addition, context, deletion, header, hunk, Line, ReadingPatch (+31 more)

### Community 104 - "ReadingDocument"
Cohesion: 0.07
Nodes (43): AttributedString, Self, Block, Picture, ReadingDocument, AttributedString, Int, TableLayout (+35 more)

### Community 105 - "oracle-voice-benchmark.ts"
Cohesion: 0.06
Nodes (43): execFileAsync, RealVoiceState, editsFor(), benchmarkFixture(), BenchmarkMetric, CliOptions, clockTicksPerSecond(), CorpusFixture (+35 more)

### Community 106 - "appChecks"
Cohesion: 0.13
Nodes (32): appChecks(), attempt(), Bench, concurrencyChecks(), directChecks(), disconnectChecks(), MemoryVault, orderingChecks() (+24 more)

### Community 107 - "DialogFrame.tsx"
Cohesion: 0.06
Nodes (44): modelSwitchTarget(), configureRuntime(), changed(), frames, innermostDialogFrame(), isolateDialogBackground(), reconcile(), releaseExternalClaims() (+36 more)

### Community 108 - "live-dictation-session.ts"
Cohesion: 0.07
Nodes (16): DecodedTokens, joinWords(), normalizeWord(), fixture, TimedWord, WordAgreement, wordsFromTokens(), AudioChunk (+8 more)

### Community 109 - "live-dictation-client.ts"
Cohesion: 0.07
Nodes (19): DICTATION_CLIENT_FINAL_TIMEOUT_MS, DICTATION_CLIENT_READY_TIMEOUT_MS, DictationClientMessage, PcmCapture, cancelled(), ClientDeps, ClientState, DictationClientError (+11 more)

### Community 110 - "PhoneUITests"
Cohesion: 0.09
Nodes (11): PhoneUITests, Bool, CGFloat, XCUIApplication, CompositionTests, Bool, XCUIApplication, Network (+3 more)

### Community 111 - "Codable"
Cohesion: 0.05
Nodes (48): AppearancePreferences, .accent, .avatar, .density, OracleAvatar, orbit, pixel, CGFloat (+40 more)

### Community 112 - "oracle-task-store.ts"
Cohesion: 0.09
Nodes (32): attemptId(), BeginOracleTaskAttemptInput, ConfirmOracleTaskCompletionInput, isId(), isMissing(), isText(), isTimestamp(), LEGACY_STATE_VERSION (+24 more)

### Community 113 - "NativeLogins"
Cohesion: 0.09
Nodes (30): LoginVault, LoginLease, .current, .focusKey, .hasFocus, .held, .superseded, .unsaved (+22 more)

### Community 114 - "FileView"
Cohesion: 0.06
Nodes (40): .pages, CodePanel, .body, CompactZoom, DocumentSurface, OfflinePreview, .actions, .body (+32 more)

### Community 115 - ".inspect"
Cohesion: 0.09
Nodes (18): createStatusTracker(), projected(), foregroundTurnOpen(), hasOtherPendingTerminalPermission(), isForegroundCompletionEvent(), isForegroundLifecycleEvent(), recoveredPermissionTitle(), rootProcessStart() (+10 more)

### Community 116 - "ManagerAssistant.tsx"
Cohesion: 0.07
Nodes (43): editQueuedManagerMessage(), resetManager(), ActivityRow, applyEvent(), boundWidth(), canTakeFocus(), ConfirmationCard, controlLabel() (+35 more)

### Community 117 - "LocalDocument"
Cohesion: 0.06
Nodes (37): LocalDocument, html, mermaid, Bool, Page, WKWebView, EnvironmentValues, .documentViewport (+29 more)

### Community 118 - "ChatMessage"
Cohesion: 0.08
Nodes (31): TranscriptBuilder, BriefMessage, buildRecoveryBrief(), formattedBytes(), formattedLength(), RecoveryBrief, withinBytes(), ChatMessage (+23 more)

### Community 119 - "manager-agent.test.ts"
Cohesion: 0.06
Nodes (24): ManagerAgentOptions, ManagerSdkClient, ManagerSdkEvent, ManagerSdkSession, ManagerSdkSessionConfig, Behavior, computers, fail() (+16 more)

### Community 120 - "ManagedAccess"
Cohesion: 0.11
Nodes (26): EventAccess, available, awaitingRenewal, refused, Grant, .renewal, ManagedAccess, .authorization (+18 more)

### Community 121 - "agentic-remote-gate"
Cohesion: 0.10
Nodes (47): agentic-remote-gate script, assert_tree(), bindable_host_dir(), browser_counts(), BROWSER_LIBS_DIR, BROWSERS_DIR, clear_status_response(), CLONE_BASE (+39 more)

### Community 122 - "terminal-form-deadline.test.ts"
Cohesion: 0.06
Nodes (31): fakeExecutables(), reportRefusal, allowFastTmuxMock(), createFastTmuxGuard(), execute, installFastTmuxWorker(), scopedOptions(), mocks (+23 more)

### Community 123 - "terminal-startup-queue.test.ts"
Cohesion: 0.06
Nodes (37): appendLines(), cacheKey(), CARRIED_FROM_BEFORE_WINDOW, copilotHome(), eventLogPath(), findFirstSessionEvent(), foregroundLifecycleResetTypes, foregroundLifecycleTypes (+29 more)

### Community 124 - "dictation.ts"
Cohesion: 0.11
Nodes (27): ConnectionContext, DEFAULT_LIMITS, DICTATION_CLOSE_CODES, DictationConnection, elapsed(), errorMessage(), exactArrayBuffer(), LiveDictationHostLimits (+19 more)

### Community 125 - "transcription-models.ts"
Cohesion: 0.07
Nodes (42): BenchmarkSource, describeQualityBenchmark(), describeSpeedBenchmark(), downloadProgressSchema, formatBenchmarkDate(), hubTranscriptionModelsSchema, MANAGEMENT_FAILURE_MESSAGE_MAX, managementFailureSchema (+34 more)

### Community 126 - "dreamer-progress.ts"
Cohesion: 0.08
Nodes (20): DEFAULT_DREAMER_PROGRESS_LIMITS, DreamerProgress, DreamerProgressLimits, DreamerProgressOptions, DreamerProgressRefresh, DreamerProgressReply, DreamerProgressRequest, DreamerProgressSnapshot (+12 more)

### Community 127 - "ASRAsset"
Cohesion: 0.10
Nodes (26): ASRAsset, .archiveName, .english, .files, .installedBytes, .locale, .streaming, .url (+18 more)

### Community 128 - "server/skill-settings.ts"
Cohesion: 0.10
Nodes (28): builtinSkillDirectories(), newestStableFirst(), frontmatterFields(), frontmatterReason(), document(), parseSkillSettings(), replaceDisabledSkills(), Token (+20 more)

### Community 129 - "VoiceDraft"
Cohesion: 0.12
Nodes (27): selectedSpeechSource(), LocalSpeechEvent, failed, text, LocalSpeechSource, .needsPermission, .streamingOnly, Bool (+19 more)

### Community 130 - "QueueRecoverySheet"
Cohesion: 0.06
Nodes (37): ChatNotice, .body, ChatStatusView, .body, .context, .p, .state, .tasks (+29 more)

### Community 131 - "HubError"
Cohesion: 0.05
Nodes (35): Approval, HubError, access, changed, .endsConnection, .errorDescription, gatewayChanged, guardedActionUnavailable (+27 more)

### Community 132 - "V2Controls.swift"
Cohesion: 0.07
Nodes (31): AdminLayoutNotice, .body, AdminLayoutSheet, CGFloat, Content, View, .mode, HubAdminMuteSheet (+23 more)

### Community 133 - "FakeVoiceController"
Cohesion: 0.09
Nodes (6): beginSpeech(), endSpeech(), expectOk(), FakeVoiceBackend, FakeVoiceController, startFixtureServer()

### Community 134 - "session-resource-routes.test.ts"
Cohesion: 0.05
Nodes (25): DelegatedTranscriptionOptions, hubComputer, workstation, apps, directories, hookApp(), jsonText(), largeCall (+17 more)

### Community 135 - "controls.tsx"
Cohesion: 0.09
Nodes (37): listDirectories(), validateSessionDirectory(), AddKnowledgeRootDialog(), browse(), shortcutKeys(), readStoredShortcuts(), AppShortcutBinding, binding() (+29 more)

### Community 136 - "mermaid-viewer.pw.ts"
Cohesion: 0.06
Nodes (24): ARCHITECTURE, DIAGRAM, expectTooltipUp(), fence(), HAND_DRAWN, LINKED, LONG, openConversation() (+16 more)

### Community 137 - "session-directory.ts"
Cohesion: 0.11
Nodes (27): DirectoryScope, displayPath(), listHomeDirectories(), resolveRequestedPath(), directories, allowedRoots(), assertOpenedDirectory(), assertOpenedDirectoryPath() (+19 more)

### Community 138 - "KnowledgeStore"
Cohesion: 0.10
Nodes (15): committedRevision(), KnowledgeConfinementClaim, KnowledgeRootConfinementConflictError, KnowledgeRootReference, KnowledgeRootReservation, KnowledgeRootReservationOptions, KnowledgeState, KnowledgeStore (+7 more)

### Community 140 - "VoicePlayback"
Cohesion: 0.09
Nodes (12): ORACLE_VOICE_MAX_PLAYABLE_SEGMENT_SECONDS, pcm16ToFloat(), ScheduledSource, SegmentDrain, audio(), FakeSource, harness(), splitAudio() (+4 more)

### Community 141 - "ScheduleForm.tsx"
Cohesion: 0.10
Nodes (31): scheduleProposalSummary(), validateRecurrence(), scheduleProviderUnavailableReason(), FeatureEvent, listeners, publishFeatureEvent(), subscribeFeatureEvents(), FolderPicker() (+23 more)

### Community 142 - "ManagedChecks.swift"
Cohesion: 0.13
Nodes (28): .items, AccessFixture, .body, approve(), authenticatedProfiles(), CheckFailure, coldLaunch(), connectTimeoutChecks() (+20 more)

### Community 143 - "capture-workspace.ts"
Cohesion: 0.08
Nodes (24): assertConversation(), assertLayout(), audit, capture(), desktop(), documentHeading(), expect, frames (+16 more)

### Community 144 - "shell.ts"
Cohesion: 0.10
Nodes (34): attentionCount(), bridge(), decodeSegment(), method(), nativeShell(), key(), label(), NotifiableSession (+26 more)

### Community 145 - "VoiceSessionError"
Cohesion: 0.15
Nodes (8): acquisitionCancelled(), asSessionError(), disconnectCause(), EngineVoiceBackendSession, isAcquisitionCancelled(), VoiceBackendAcquisitionCancelled, VoiceSessionError, waitForAcquisition()

### Community 146 - "devDependencies"
Cohesion: 0.05
Nodes (39): concurrently, jsdom, oxlint, devDependencies, concurrently, jsdom, oxlint, @playwright/test (+31 more)

### Community 147 - "PhoneSystemBrowser"
Cohesion: 0.08
Nodes (32): ProfileError, busy, duplicate, .errorDescription, invalidName, last, missingOrigin, privateOnly (+24 more)

### Community 148 - "Graphite"
Cohesion: 0.06
Nodes (32): Accent, agentic, .colors, ember, ocean, rose, teal, violet (+24 more)

### Community 149 - "agentic-remote-promotion-setup"
Cohesion: 0.12
Nodes (35): agentic-remote-promotion-setup script, CONFIG_DIR, create_runtime_worktree(), die(), disable_monitor(), disarm_timer(), enable_monitor(), EXAMPLE_PROFILE (+27 more)

### Community 150 - "shared/settings-profile.ts"
Cohesion: 0.09
Nodes (34): execute, resolveHubDisplayName(), deviceId, importSchema, parse(), registerSettingsProfileRoutes(), updateSchema, MAX_AUDIO_OWNER_LABEL_LENGTH (+26 more)

### Community 151 - "manager-context.ts"
Cohesion: 0.11
Nodes (31): DreamerProgressEntry, ago(), attentionRank(), buildTurnContext(), cachedReply(), changeLines(), clock(), closedLine() (+23 more)

### Community 152 - "ComposerActions.tsx"
Cohesion: 0.10
Nodes (19): families, modelFamily, shortModelName(), repositoryModels, composerSteeringUnavailableReason(), ComposerActions(), dictationFinishingReason, startingAttachmentReason (+11 more)

### Community 153 - "dependencies"
Cohesion: 0.05
Nodes (37): @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities, fastify, @fastify/multipart, @fastify/static, ffmpeg-static, @github/copilot-sdk (+29 more)

### Community 154 - "settings-profile-store.ts"
Cohesion: 0.11
Nodes (23): initializeAudioOwners(), LegacyAudioOwners, conversation, directories, hub, profile(), transcription, profileStore() (+15 more)

### Community 155 - "dreamer-planner.ts"
Cohesion: 0.10
Nodes (33): activeMemoryRecord(), addCountedCoverage(), addCoverage(), candidateForMemory(), candidateForSession(), carryItem(), carrySessionItem(), digest() (+25 more)

### Community 156 - "NotificationCenterService"
Cohesion: 0.12
Nodes (8): NotificationCenterService, emptyState(), matchesNotification(), NotificationStore, setup(), seal(), NotificationFilter, NotificationKindPreferences

### Community 157 - "session-prefetch.ts"
Cohesion: 0.09
Nodes (24): PASSIVE_READS_SINCE, versionReadsPassively(), browserConnection, ConnectionHints, connectionSparesData(), IdleScheduler, PREFETCH_PASS_BYTES, PREFETCH_SIDEBAR_ROWS (+16 more)

### Community 158 - "DeviceSpeech"
Cohesion: 0.11
Nodes (22): DeviceSpeech, .level, .needsPermission, SpeechMicrophone, .level, .running, AsyncThrowingStream, Bool (+14 more)

### Community 159 - "ReaderWindow"
Cohesion: 0.12
Nodes (22): PreviewRefresh, ReaderCheckFailure, ReaderWindow, .actionsEnabled, .elements, .showsReadFailure, .workspacePicker, RefreshCapture (+14 more)

### Community 160 - "cli-canary.ts"
Cohesion: 0.11
Nodes (17): assertProbesExited(), CliCanary, CliCanaryDependencies, CliCanaryResult, CliCanaryState, cliCanaryStateFile(), createCliCanary(), execFileAsync (+9 more)

### Community 161 - "manager-proactive-inbox.ts"
Cohesion: 0.08
Nodes (34): assertExactKeys(), cloneState(), DISPOSITIONS, hasExactKeys(), isDisposition(), isEventKind(), isId(), isOrigin() (+26 more)

### Community 162 - "BackgroundTasksDialog.tsx"
Cohesion: 0.11
Nodes (28): BackgroundTaskDetails(), BackgroundTaskList(), BackgroundTaskRow(), BackgroundTasksDialog(), elapsedPrefix(), messageDateTimeFormatter, messageTimeFormatter, stopUnavailableNote() (+20 more)

### Community 163 - "FixtureAudio"
Cohesion: 0.08
Nodes (15): SampleSpeech, Float, Locale, MainActor, LocalSpeechModel, downloading, installed, missing (+7 more)

### Community 164 - "ComposerEditor"
Cohesion: 0.11
Nodes (19): ComposerCaret, .range, ComposerEditor, Coordinator, MessageEditor, Bool, CGSize, FocusState (+11 more)

### Community 165 - "Preferences"
Cohesion: 0.09
Nodes (25): Preferences, .body, .detail, .hasHub, .hubOwner, .missingRoster, .p, .results (+17 more)

### Community 166 - "workspace-browser.ts"
Cohesion: 0.12
Nodes (27): assertOpenedFilePath(), fileKind(), hasOnlyVisibleCanonicalComponents(), hasOnlyVisibleRequestedComponents(), imageMimeTypes, isVisibleComponent(), isVisibleWorkspaceTarget(), isWithin() (+19 more)

### Community 167 - "PromptCards.tsx"
Cohesion: 0.09
Nodes (24): PLAN_FEEDBACK_LIMIT, USER_INPUT_REPLY_BODY_LIMIT, UserInputField, hasReviewablePlanMarkdown(), parser, externalLinkProps(), MarkdownLink(), markdownLinks (+16 more)

### Community 168 - "use-markdown-document.test.tsx"
Cohesion: 0.09
Nodes (16): render, scope, DocumentRenderEvent, RenderedDocumentTree, createWorkerRenderer(), defaultDocumentRenderer(), DocumentRenderer, DocumentRendererContext (+8 more)

### Community 169 - "knowledge-tree.ts"
Cohesion: 0.10
Nodes (30): WorkspaceEntry, applyRootChoice(), cancelKnowledgeRestore(), collapseKnowledgeTree(), createRoot(), loadKnowledgeChain(), loadKnowledgeFolder(), moveKnowledgeFolder() (+22 more)

### Community 170 - "ManagerAssistant.test.tsx"
Cohesion: 0.06
Nodes (18): cancelManager(), removeQueuedManagerMessage(), resolveManagerConfirmation(), retryManagerMessage(), sendManagerMessage(), sessionLinkTarget(), OracleControl, conversationCapability (+10 more)

### Community 171 - "OraclePose"
Cohesion: 0.08
Nodes (27): OracleNavIcon, .body, OracleOrbit, OraclePose, idle, .isWorking, .label, listening (+19 more)

### Community 172 - "oracle-voice-segments.ts"
Cohesion: 0.11
Nodes (24): alignCandidateRanges(), alignCandidateSequences(), alignSmallCandidateRanges(), CandidateAlignment, candidatePrefixScores(), candidateSubstitutionCost(), capSegment(), collectProseBlocks() (+16 more)

### Community 173 - "SessionOrderStore"
Cohesion: 0.15
Nodes (13): stores(), orderStore(), carried(), laneFrom(), retire(), sameLane(), sessionOrderKey(), SessionOrderState (+5 more)

### Community 174 - "src/settings-profile.ts"
Cohesion: 0.09
Nodes (22): NewSessionRuntime, SETTINGS_MAX_COMPUTERS, SettingsChange, settingsProfileKeys, SettingsProfileValues, statuslineItems, CachedProfile, defaultRetryDelaysMs (+14 more)

### Community 175 - "Input"
Cohesion: 0.15
Nodes (17): checkInterruptedStart(), checkLocalSpeech(), checkRecordingLimit(), Drafts, .oracleTarget, .selection, Input, .level (+9 more)

### Community 176 - "ScheduleWorktreeService"
Cohesion: 0.16
Nodes (14): execute, failure(), missing(), ScheduleWorktreeService, execute, git(), node(), folder (+6 more)

### Community 177 - "session-patch-browser.ts"
Cohesion: 0.12
Nodes (28): advance(), Connection, connections, content(), FrameMeasurement, instrument(), lastHeading(), message() (+20 more)

### Community 178 - "dreamer-service.ts"
Cohesion: 0.12
Nodes (27): DreamerPlanDraft, DreamerPlannerInput, boundedText(), DreamerFollowUp, DreamerPlannerExecutionInput, unavailableSnapshot(), DreamerStoreSnapshot, DreamerStoreState (+19 more)

### Community 179 - "TranscriptionSettings.tsx"
Cohesion: 0.12
Nodes (22): DictationCapabilities, speechModelFacts, fetchTranscriptionModels(), onIPhoneOrIPad(), downloading(), installed, listing(), model() (+14 more)

### Community 180 - "KnowledgeRootEditor"
Cohesion: 0.10
Nodes (24): Choice, absolute, relative, shared, unlink, workspace, KnowledgeRootEditor, .browser (+16 more)

### Community 181 - "bottom-notices.pw.ts"
Cohesion: 0.10
Nodes (14): barBounds(), bounds(), Box, devices, expectClearOfNotices(), expectInSight(), moveIntoReviews(), openList() (+6 more)

### Community 182 - "pipeline.ts"
Cohesion: 0.13
Nodes (24): partlyHeldRenderer(), documentOpening(), documentParts(), documentRenderEvents(), documentUrlTransform(), drawSteps(), growable, htmlBlocks (+16 more)

### Community 183 - "dictation/capture.ts"
Cohesion: 0.09
Nodes (13): CaptureDeps, createPcmCapture(), defaultDeps(), DICTATION_FRAME_SAMPLES, PageVisibility, PCM_CAPTURE_PROCESSOR, PcmCaptureError, PcmCaptureErrorCode (+5 more)

### Community 184 - "use-markdown-document.ts"
Cohesion: 0.14
Nodes (21): documentJsx(), build(), childrenOf(), DocumentDrawing, drawStep(), elementsFor(), emptyDrawing, finishDrawing() (+13 more)

### Community 185 - "ASRDecoder"
Cohesion: 0.14
Nodes (15): ASRAgreement, .end, .padded, Pass, Bool, Double, Float, Word (+7 more)

### Community 186 - "PhoneComposer"
Cohesion: 0.10
Nodes (19): ComposerInput, DraftEditor, PhoneComposer, .hint, .oracle, .queue, .unsupported, Session (+11 more)

### Community 187 - "check-workspace-review-regressions.ts"
Cohesion: 0.08
Nodes (21): frame(), geometry, output, pageFor(), scratch, screenshot(), { values }, accents (+13 more)

### Community 188 - "PhonePairing"
Cohesion: 0.12
Nodes (15): PhoneLogin, PhoneLoginKeys, Bool, Key, Keys, PhonePairing, .query, .supported (+7 more)

### Community 189 - "session-categories.ts"
Cohesion: 0.18
Nodes (22): Fields, isRecord(), parseState(), validName(), applySessionCategoryChange(), clamp(), existing(), isCollapsedCategoryShows() (+14 more)

### Community 190 - "SettingsProfileClient"
Cohesion: 0.19
Nodes (5): sameSettingValue(), errorText(), isRefusal(), samePending(), SettingsProfileClient

### Community 191 - "MermaidDiagram.tsx"
Cohesion: 0.14
Nodes (23): CopyTextButton(), copy(), copyText(), copyWithSelection(), claimTooltip(), describeTooltipNodes(), drawDiagram(), drawing (+15 more)

### Community 192 - "session-unread.pw.ts"
Cohesion: 0.10
Nodes (13): bounds(), devices, edgeState(), open(), screenshot(), UNFRAMED, unreadState(), fixtureBackgroundTasks (+5 more)

### Community 193 - "compilerOptions"
Cohesion: 0.08
Nodes (24): src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib (+16 more)

### Community 194 - "full-gate.test.ts"
Cohesion: 0.12
Nodes (16): calls(), failCloneAllocation(), Fixture, fixtures, gate(), git(), gitEnv, operatorEnv (+8 more)

### Community 195 - ".request"
Cohesion: 0.17
Nodes (11): Additional, Error, Profile, .connectionName, .connectionTitle, ProfileForm, ProfileSettings, .body (+3 more)

### Community 196 - "vite.config.ts"
Cohesion: 0.11
Nodes (13): brotliAsync, compress(), gzipAsync, precompressDirectory(), PrecompressedFile, directories, canaryTests, fastWorkersOverride (+5 more)

### Community 197 - "SessionCategoryStore"
Cohesion: 0.23
Nodes (7): categories(), members(), key(), refused(), remember(), SessionCategoryStore, SessionCategoriesSnapshot

### Community 198 - "live-dictation-benchmark.ts"
Cohesion: 0.16
Nodes (15): Clip, dictate(), fixtureDirectory, listen(), main(), median(), NoSessions, pairBenchmarkNode() (+7 more)

### Community 199 - "oracle-voice-tickets.ts"
Cohesion: 0.14
Nodes (15): ConsumedVoiceTicket, DEFAULT_MAX_VOICE_TICKETS, DEFAULT_VOICE_TICKET_TTL_MS, IssuedVoiceTicket, normalizeAddress(), normalizeClient(), normalizeOrigin(), requirePositiveInteger() (+7 more)

### Community 200 - "transcription-model-routes.test.ts"
Cohesion: 0.13
Nodes (14): apps, FakeParakeetChild, fakeParakeetWorker(), manage(), models(), olderNode(), pair(), requestJson() (+6 more)

### Community 201 - "LocalDocumentRenderer"
Cohesion: 0.17
Nodes (11): LocalDocumentRenderer, .shell, PreviewDeadline, Bool, CGFloat, CGSize, Never, Task (+3 more)

### Community 202 - "LastOpenedSessionStore"
Cohesion: 0.17
Nodes (14): directories, fakeManager(), hub(), lastOpenedStore(), local, isId(), isRecord(), LastOpenedSessionStore (+6 more)

### Community 203 - "user-input-form.ts"
Cohesion: 0.19
Nodes (21): fieldRules, hasOnlyKeys(), isRecord(), mcpUserInputFormFromSchema(), metadata, minimumMcpNumberBytes(), minimumMcpReplyFits(), minimumMcpValueBytes() (+13 more)

### Community 204 - "markdown-navigation.ts"
Cohesion: 0.17
Nodes (20): MarkdownImage(), navigateDocument(), BreadcrumbSegment, DocumentLink, headingSlug(), headingText(), inlineText(), isExternalSource() (+12 more)

### Community 205 - "Error"
Cohesion: 0.11
Nodes (19): ASRFault, capacity, interrupted, invalid, unavailable, ASRTransfer, AsyncThrowingStream, HTTPURLResponse (+11 more)

### Community 206 - "BrowserTestSessionService"
Cohesion: 0.11
Nodes (7): fixtureFrontendBuildCommand, fixtureFrontendDist, startFixtureFrontend(), BrowserTestSessionService, root, serve(), work

### Community 207 - "compilerOptions"
Cohesion: 0.10
Nodes (20): DOM.Iterable, e2e, playwright.config.ts, compilerOptions, lib, module, moduleResolution, noEmit (+12 more)

### Community 208 - "session-category-store.test.ts"
Cohesion: 0.12
Nodes (8): CLOSED_SESSION_SWEEP_INTERVAL_MS, ClosedSessionOwner, ClosedSessionSweeper, now, directories, folder(), store(), CLOSED_SESSION_RETENTION_MS

### Community 209 - "use-oracle-settings.ts"
Cohesion: 0.16
Nodes (14): ManagerSessionClosePolicy, getManager(), updateManagerSettings(), setup(), effortFrom(), efforts, OracleModelSettings(), OracleSettingsStatus() (+6 more)

### Community 210 - "ASRSpeech"
Cohesion: 0.16
Nodes (11): ASRSpeech, .level, .streamingOnly, Bool, Error, Float, Locale, MainActor (+3 more)

### Community 211 - "Profiles"
Cohesion: 0.18
Nodes (9): Profile, .address, ProfileOffer, Profiles, .active, Int, URL, UserDefaults (+1 more)

### Community 212 - "phone-login.ts"
Cohesion: 0.10
Nodes (15): suite, Attempt, attemptOf, continueScriptHash, Failure, phoneLoginCategories, PhoneLoginCategory, PhoneLoginStep (+7 more)

### Community 213 - "compilerOptions"
Cohesion: 0.10
Nodes (19): vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit (+11 more)

### Community 214 - "ManagerProactiveInbox"
Cohesion: 0.22
Nodes (4): ManagerProactiveInbox, ManagerProactiveInboxPersistenceError, nowIso(), openInbox()

### Community 215 - "session-resource-clear.test.ts"
Cohesion: 0.13
Nodes (13): apps, directories, directory(), obstructUploads(), pairedFixture(), providerFixture(), providers, seed() (+5 more)

### Community 216 - "schedule-notification-service.test.ts"
Cohesion: 0.18
Nodes (6): ScheduleNotificationService, input(), now, run(), ScheduleRunNotification, SchedulerChanged

### Community 217 - "session-category-routes.ts"
Cohesion: 0.13
Nodes (16): createSchema, deleteSchema, keys(), listedInSessionOrder(), moveSchema, name, paramsSchema, parse() (+8 more)

### Community 218 - "OnlineRecognizer"
Cohesion: 0.10
Nodes (7): GeneratedAudio, OfflineTts, OfflineTtsConfig, OnlineRecognizer, OnlineRecognizerConfig, OnlineStream, sherpa-onnx-node

### Community 219 - "use-session-categories.ts"
Cohesion: 0.16
Nodes (17): DEFAULT_COLLAPSED_CATEGORY_SHOWS, SessionCategoryChange, fetchSessionCategories(), saveCollapsedCategoryShows(), saveSessionCategoryChange(), sessionRefs(), FailureReport, message() (+9 more)

### Community 220 - "MessageTime.tsx"
Cohesion: 0.17
Nodes (17): calendarDay(), calendarKey(), dayFields, dayTime, full, messageTimeParts(), time, yearFields (+9 more)

### Community 221 - "ScrollBoxWatch"
Cohesion: 0.13
Nodes (7): DOWN_KEYS, ScrollBoxWatch, pressButton(), resizeMessage(), setHeight(), UP_KEYS, watchScrollBox()

### Community 222 - "LocalSpeech.swift"
Cohesion: 0.11
Nodes (15): App, AgenticPhoneApp, .body, Scene, AgenticRemoteApp, Scene, CompositionHost, .body (+7 more)

### Community 223 - "phone-login-issuer.test.ts"
Cohesion: 0.13
Nodes (15): PhoneGrantProfile, account, acl, attempt(), checks, ciphertext, configure(), details (+7 more)

### Community 224 - "compilerOptions"
Cohesion: 0.11
Nodes (18): server, compilerOptions, lib, module, moduleResolution, noEmit, noFallthroughCasesInSwitch, noUnusedLocals (+10 more)

### Community 225 - "ActivityDetails.tsx"
Cohesion: 0.22
Nodes (16): ACTIVITY_DETAIL_TEXT_LIMIT_BYTES, TOOL_CALL_ID_PATTERN, toolCallIdFromActivityId(), activityDetailFailure, detailKey(), formatBytes(), keep(), kept (+8 more)

### Community 226 - "use-session-knowledge-root.ts"
Cohesion: 0.18
Nodes (12): getSessionKnowledgeRoot(), requestSessionKnowledgeRoot(), SessionKnowledgeRequestError, updateSessionKnowledgeRoot(), binding, bindingKey(), knowledgePositionForBinding(), SessionIdentity (+4 more)

### Community 227 - "ASRInventory"
Cohesion: 0.18
Nodes (10): ASRInventory, .busy, .selectedModel, Bool, Error, Set, Task, Void (+2 more)

### Community 228 - "scripts"
Cohesion: 0.11
Nodes (18): scripts, build, check, check:production, dev, dev:server, dev:web, icons:pwa (+10 more)

### Community 229 - "DictationRelay"
Cohesion: 0.29
Nodes (3): DictationRelay, sendableCloseCode(), DictationErrorCode

### Community 230 - "dreamer-schedule.ts"
Cohesion: 0.25
Nodes (16): assertTimeZone(), DREAMER_CATCHUP_END_HOUR, DREAMER_RUN_HOUR, dreamerLocalDate(), dreamerLocalParts, dreamerScheduledAt(), dreamerScheduleDecision, DreamerScheduleReason (+8 more)

### Community 231 - "ManagerMemory"
Cohesion: 0.22
Nodes (5): MANAGER_MEMORY_INDEX, ManagerMemory, ManagerMemoryEntry, ManagerMemoryError, ManagerMemoryLimits

### Community 232 - "phone-login-issuer.ts"
Cohesion: 0.13
Nodes (16): accessRechecks, AccessSteps, account, cliProfile, commandOptions(), connectFor(), credential(), denyOnly (+8 more)

### Community 233 - "promotion-monitor.test.ts"
Cohesion: 0.24
Nodes (15): addDownstream(), advanceMain(), calls(), canaryRuns(), Fixture, fixtures, git(), healthyReleaseFixture() (+7 more)

### Community 234 - "use-oracle-attachments.ts"
Cohesion: 0.24
Nodes (16): fileUploadBody(), removeManagerFile(), uploadManagerFile(), attachmentSize(), OracleAttachmentChips(), OracleMessageAttachments(), DraftAttachment, hasBlockingAttachments() (+8 more)

### Community 235 - "BoundedQueue"
Cohesion: 0.16
Nodes (7): abortReason(), BoundedQueue, QueueEntry, QueueWaiter, removeAbortListener(), VoiceQueueClearedError, VoiceQueueOverflowError

### Community 236 - ".webView"
Cohesion: 0.12
Nodes (16): Error, MainActor, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+8 more)

### Community 237 - "session-reorder.pw.ts"
Cohesion: 0.13
Nodes (9): center(), computerOrder(), desktop, dropOnto(), longListState(), open(), phone, Point (+1 more)

### Community 238 - "Avatar.tsx"
Cohesion: 0.14
Nodes (13): Avatar(), AvatarProps, flatMouth, head, idle, openEyes, Pixel, poses (+5 more)

### Community 239 - "LocalDocumentRenderer"
Cohesion: 0.19
Nodes (10): LocalDocumentRenderer, .shell, CGFloat, Never, Task, Void, WKContentRuleList, WKWebView (+2 more)

### Community 240 - "closed-sessions.ts"
Cohesion: 0.19
Nodes (13): recentlyClosedFixture(), blockParents, closedCapitals(), closedSessionContext(), excerpt(), head(), htmlElements, htmlText() (+5 more)

### Community 241 - "DraftArchive"
Cohesion: 0.26
Nodes (9): DraftArchive, .directory, Entry, Bool, Key, URL, UUID, checkDraftRestart() (+1 more)

### Community 242 - ".webView"
Cohesion: 0.13
Nodes (14): CGSize, Error, URL, WKFrameInfo, WKMediaCaptureType, WKNavigation, WKNavigationAction, WKNavigationActionPolicy (+6 more)

### Community 243 - "Tool"
Cohesion: 0.13
Nodes (14): Tool, archive, clear, close, delete, fork, .id, queue (+6 more)

### Community 244 - "ASRSession"
Cohesion: 0.17
Nodes (12): asr_create(), asr_decode(), asr_destroy(), ASRSession, offline, online, stream, text (+4 more)

### Community 245 - "fake-vad.ts"
Cohesion: 0.13
Nodes (4): FakeVadOptions, FakeVadWindow, MicVAD, createMicVad()

### Community 246 - "manager-automatic.ts"
Cohesion: 0.20
Nodes (12): automaticTurns(), formatProactivePrompt(), MANAGER_PROACTIVE_EVENT_KINDS, ManagerProactiveEventKind, ProactivePromptEvent, proactivePromptEvents(), failed, finished (+4 more)

### Community 247 - "session-categories.pw.ts"
Cohesion: 0.18
Nodes (11): bounds(), build(), carry(), categorizedState(), devices, drag(), middle(), nextFrames() (+3 more)

### Community 248 - "oracle-voice-assets.test.ts"
Cohesion: 0.23
Nodes (13): archiveMetadata(), Asset, createArchive(), createBoundaryArchive(), exec, fixtures, installerFixture(), Profile (+5 more)

### Community 249 - "theme-contrast.test.ts"
Cohesion: 0.17
Nodes (13): retireUnreported(), accentSettings, accentTokens(), block(), contrast(), graphite, hex(), light (+5 more)

### Community 250 - "pending-echo.ts"
Cohesion: 0.24
Nodes (11): createPendingEcho(), nextPendingEchoDeadline(), normalize(), pairEchoes(), PENDING_ECHO_SETTLED_MS, PendingEcho, PendingEchoOwner, prunePendingEchoMap() (+3 more)

### Community 251 - "Handler"
Cohesion: 0.26
Nodes (4): Admin, Administrative contracts: synthetic hub and node, loopback only., Handler, BaseHTTPRequestHandler

### Community 252 - "dreamer-service.test.ts"
Cohesion: 0.15
Nodes (4): DreamerServiceOptions, directories, enabledSettings(), ManagerInternalSubmission

### Community 254 - "session-scope.test.ts"
Cohesion: 0.20
Nodes (10): execFileAsync, isSessionScopeLauncher(), ProbeRun, SESSION_SCOPE, sessionLaunchCommand(), sessionScopeAvailable, sessionScopeProbe(), adapter (+2 more)

### Community 255 - "normalizeKnowledgeRelativePath"
Cohesion: 0.35
Nodes (11): joinKnowledgeRelativePath(), knowledgeAbsolutePath(), knowledgeRelativePathFromAbsolute(), normalizeKnowledgeRelativePath(), rebaseKnowledgeRelativePath(), slashPath(), scopedKnowledgeRoot(), KnowledgeRootChoice (+3 more)

### Community 256 - "Receiver"
Cohesion: 0.23
Nodes (7): Receiver, Bool, Int, NSEvent, NSPoint, Session, WorkspaceNumberKeys

### Community 257 - "recently-closed.pw.ts"
Cohesion: 0.21
Nodes (10): bounds(), closedEarlier, closeFromRow(), devices, drawer(), expectUsable(), open(), row() (+2 more)

### Community 258 - ".oxlintrc.json"
Cohesion: 0.15
Nodes (12): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, graphify/.cache/**, graphify/vendor/** (+4 more)

### Community 259 - "dreamer-routes.ts"
Cohesion: 0.19
Nodes (11): dispatchSchema, parse(), planSchema, registerDreamerRoutes(), settingsSchema, taskCompletionSchema, taskDispositionSchema, taskParamsSchema (+3 more)

### Community 260 - ".observe"
Cohesion: 0.21
Nodes (7): canonicalHash(), eventId(), ManagerProactiveInboxCapacityError, ManagerProactiveInboxError, ManagerProactiveInboxReferenceError, ManagerProactiveInboxScopeError, namespaceId()

### Community 261 - "manager-proactive-inbox.test.ts"
Cohesion: 0.18
Nodes (8): ManagerProactiveInboxObservation, ManagerProactiveInboxOptions, fsHooks, ReadGate, readState(), statePath(), TestState, writeState()

### Community 262 - "NoAudio"
Cohesion: 0.21
Nodes (5): NoAudio, .level, Float, Locale, MainActor

### Community 263 - "fixture.py"
Cohesion: 0.21
Nodes (4): Events, Minimal HTTP/1.1 loopback upgrade, authoritative snapshots, no data received…, Run the actual Swift clients against a disposable, loopback-only hub., Interactive, loopback-only sign-in and native API checks through real WebKit.

### Community 264 - "live-dictation.pw.ts"
Cohesion: 0.20
Nodes (10): root, script, captureOutputDirectory(), installFakeDictationCapture(), desktop, open(), phone, shot() (+2 more)

### Community 265 - "loadPhoneLoginIssuer"
Cohesion: 0.38
Nodes (12): approving(), checkAccess(), checkCli(), dispatch(), exclusive(), live(), loadPhoneLoginIssuer(), precheckPhoneGrant() (+4 more)

### Community 266 - "requireValid"
Cohesion: 0.35
Nodes (11): categoryOf(), checkedCiphertext(), checkPhoneCredentials(), guarded(), preflightPhoneLogin(), provisionPhoneLoginKey(), publicPoint(), readProfile() (+3 more)

### Community 267 - "phone-login.test.ts"
Cohesion: 0.20
Nodes (6): PhoneLoginLiveness, PhoneLoginTrace, fixture(), keyPair(), point(), suite

### Community 268 - "recovery-seed-guards.test.ts"
Cohesion: 0.18
Nodes (8): bootLegacy(), directories, execute, pending, releases, SeedState, services, stores

### Community 269 - "terminal-send-uncertainty.test.ts"
Cohesion: 0.18
Nodes (8): composer(), processAdapter, quotesCurrent, quotesOtherMarker, quotesOwnMarker, Row, submitQueued(), withStdin()

### Community 270 - "html-preview.ts"
Cohesion: 0.29
Nodes (8): blockedAttributes, blockedElements, createHtmlPreviewDocument(), disabledControls, HTML_PREVIEW_CSP, isAllowedDataSource(), sanitizeTree(), HtmlPreview()

### Community 271 - "ReaderWorkspace"
Cohesion: 0.24
Nodes (10): READER_WIDTH_MIN, ReaderWorkspace(), commitWidth(), resizeEnd(), resizeKeyDown(), resizeMove(), readWidth(), SIDE_PANEL_MIN (+2 more)

### Community 272 - "OracleConversation"
Cohesion: 0.24
Nodes (6): AnyObject, LocalSpeechOutput, OracleConversation, .speaking, Bool, UUID

### Community 273 - "Sample"
Cohesion: 0.33
Nodes (5): Sample, .oracle, .phoneOracle, Bool, Int

### Community 274 - "TabSpeech"
Cohesion: 0.25
Nodes (5): Bool, Locale, MainActor, Void, TabSpeech

### Community 275 - "command-catalog-cache.test.ts"
Cohesion: 0.25
Nodes (9): at(), Catalog, deferred(), fixture(), fixtures, listed(), releases, runtime() (+1 more)

### Community 276 - "server/connection-drops.ts"
Cohesion: 0.27
Nodes (8): dropSchema, registerConnectionDropRoute(), apps, route(), CONNECTION_DROP_CAUSES, CONNECTION_DROP_MAX_SECONDS, CONNECTION_DROP_PATH, ConnectionDropCause

### Community 277 - "isRecord"
Cohesion: 0.29
Nodes (4): isAlreadyExists(), isMissing(), isRecord(), ManagerProactiveInboxRecoveryError

### Community 279 - "sent-message.ts"
Cohesion: 0.33
Nodes (6): UserMessage, PauseFollowingContext, RevealSentMessageContext, sentMessageLength, SentMessageContent(), thirteenLines

### Community 280 - ".init"
Cohesion: 0.22
Nodes (6): LocalPage, Bool, NSEvent, NSMenu, WKWebViewConfiguration, NSDraggingInfo

### Community 281 - "NewPhoneSession"
Cohesion: 0.20
Nodes (9): NewPhoneSession, .busy, .machine, .path, .ready, .space, Bool, Target (+1 more)

### Community 282 - "composer_extras_fixture.py"
Cohesion: 0.31
Nodes (5): check_statusline_route(), Composer, Synthetic, read-only loopback history and native composer routing checks., rows(), run()

### Community 283 - "connected_fixture.py"
Cohesion: 0.31
Nodes (5): activity_messages(), Connected, follow_messages(), Exercise the real connected windows without a user profile, credentials or a…, uneven_table()

### Community 284 - "phone_fixture.py"
Cohesion: 0.36
Nodes (5): check(), damaged_pdf(), main(), PhoneHandler, Drive the phone client against synthetic data on loopback only.

### Community 285 - "installed-viewport.pw.ts"
Cohesion: 0.29
Nodes (7): expectFillsWindow(), launch(), launchShortViewport(), layout(), message(), phones, Reported

### Community 286 - "sign-in-expired.pw.ts"
Cohesion: 0.20
Nodes (3): desktop, layouts, phone

### Community 287 - "dataset"
Cohesion: 0.20
Nodes (9): dataset, authors, datasetUrl, license, licenseUrl, name, paperUrl, fixtures (+1 more)

### Community 288 - "generate-pwa-icons.ts"
Cohesion: 0.27
Nodes (6): legacyAppleTouchIcons, renderIcon(), root, manifestIconSizes, root, appIconSvg()

### Community 289 - "ChatStatusline"
Cohesion: 0.25
Nodes (7): ChatStatusline, .hasContext, .hasState, .isEmpty, Bool, Session, .enabled

### Community 290 - "Browser"
Cohesion: 0.31
Nodes (3): Browser, entry(), Synthetic Knowledge navigator checks. No credentials, real hubs or persisted…

### Community 291 - "logs-cli.test.ts"
Cohesion: 0.28
Nodes (8): epoch, exec, Explanation, fixture(), journalLine(), journalRecord(), Log, roots

### Community 292 - "ManagerProactiveInboxValidationError"
Cohesion: 0.28
Nodes (6): emptyState(), ManagerProactiveInboxValidationError, publicEvent(), requireId(), validateLimit(), validateOptions()

### Community 293 - "promotion-setup-execution.test.ts"
Cohesion: 0.25
Nodes (4): Context, fixtures, run, setup()

### Community 294 - "response-compression.ts"
Cohesion: 0.42
Nodes (8): acceptsGzip(), eligible(), fastify, FastifyContextConfig, gzipAsync, header(), registerResponseCompression(), varyOnAcceptEncoding()

### Community 295 - "terminal-approval-events.ts"
Cohesion: 0.33
Nodes (8): completedOperation, oneLine(), Presentation, terminalApprovalPresentation(), terminalEventPermissionPrefix, TerminalNativeApproval, visibleDiff(), warning()

### Community 296 - "MermaidDiagram.test.tsx"
Cohesion: 0.22
Nodes (3): ganttLinks, mermaidModule, render_

### Community 297 - "Phase"
Cohesion: 0.25
Nodes (8): Phase, checking, confirm, failed, installing, recording, starting, transcribing

### Community 298 - "parity_fixture.py"
Cohesion: 0.50
Nodes (4): answer_window(), handoff_row(), Parity, recovery_row()

### Community 299 - "Roster"
Cohesion: 0.29
Nodes (4): Roster, Bool, URLRequest, URLProtocol

### Community 300 - "package.json"
Cohesion: 0.25
Nodes (7): engines, node, name, packageManager, private, type, version

### Community 301 - "build-ui-tokens.ts"
Cohesion: 0.32
Nodes (6): renderUiTokens(), rootRule(), TokenDeclarations, tokenOutput, tokenSource, tokenFile

### Community 302 - "release-publication.test.ts"
Cohesion: 0.29
Nodes (4): directories, exec, publicationFixture(), PublicationSyncEvent

### Community 303 - "UserInputFieldControl"
Cohesion: 0.57
Nodes (8): UserInputFieldControl(), chooseOption(), handleMenuKeyDown(), handleMultiSelectKeyDown(), handleTriggerKeyDown(), moveOption(), optionDirection(), toggleOption()

### Community 304 - "session-list-announcements.test.ts"
Cohesion: 0.29
Nodes (4): fallbacks, sessionListAnnouncements(), announce, names

### Community 305 - "Launch"
Cohesion: 0.29
Nodes (7): Launch, disconnected, .id, session, stale, unavailable, Self

### Community 307 - "Gateway"
Cohesion: 0.29
Nodes (3): Gateway, BaseHTTPRequestHandler, Exercise WebKit itself. No access to cookies through a WebKit or script bridge.

### Community 308 - "ffmpeg-static"
Cohesion: 0.29
Nodes (6): directory, { values }, workflows, pnpm, onlyBuiltDependencies, ffmpeg-static

### Community 309 - "composer-layout.test.ts"
Cohesion: 0.48
Nodes (4): atRule(), coarsePointerBlock(), composerPointerBlock(), pointerLayout()

### Community 310 - "manager-tools.test.ts"
Cohesion: 0.29
Nodes (5): claudeModels, computers, copilotModels, enableSchedulerTools(), interfere()

### Community 311 - "session-order-routes.test.ts"
Cohesion: 0.43
Nodes (6): directories, fakeManager(), hub(), settled(), until(), upserted()

### Community 312 - "PreviewFeaturesSettings.test.tsx"
Cohesion: 0.33
Nodes (5): applySettingsChanges(), clients, EffectiveState(), hub(), SchedulerDraft()

### Community 313 - "DocumentViewControls.tsx"
Cohesion: 0.33
Nodes (3): DocumentViewControls(), actions, outline

### Community 316 - "hub_admin_fixture.py"
Cohesion: 0.47
Nodes (3): Admin, Exercise native hub administration only against a disposable loopback hub., saved()

### Community 321 - "use-foreground-handoff.ts"
Cohesion: 0.47
Nodes (3): foregroundHandoffTimeoutMs, Handoff, useForegroundHandoff()

### Community 322 - "asr-bundle.sh"
Cohesion: 0.90
Nodes (4): fetch(), license(), asr-bundle.sh script, valid()

### Community 323 - "promotion-setup.test.ts"
Cohesion: 0.60
Nodes (4): exec, fixtures, setupFixture(), shellFunction()

### Community 324 - "appearance.ts"
Cohesion: 0.50
Nodes (3): Appearance, appearanceFrom(), appearanceStorageKey

### Community 325 - "document-bundle.sh"
Cohesion: 1.00
Nodes (3): asset(), document-bundle.sh script, verify()

## Knowledge Gaps
- **2494 isolated node(s):** `$schema`, `graphify/vendor/**`, `graphify/.venv/**`, `graphify/.cache/**`, `typescript` (+2489 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 4442 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **38 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Desk` connect `Desk` to `Palette`, `Workspace`, `Receiver`, `String`, `.request`, `BrowserLogin`, `ProfileSession`, `HubSettings`, `PanelLayout`, `Codable`, `Attachment`, `View`, `Data`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `Workspace` connect `Workspace` to `VoiceDraft`, `String`, `Sendable`, `PhoneRoot`, `Foundation`, `HubSettings`, `Hub`, `OracleConversation`, `DraftArchive`, `Composer`, `HubSchedule`, `AdminComputer`?**
  _High betweenness centrality (0.001) - this node is a cross-community bridge._
- **Why does `SessionStore` connect `SessionStore` to `session-reply-durability.test.ts`, `AgentService`, `SessionDetail`, `CopilotClientLike`, `.inspect`, `ChatMessage`, `.takeInTranscript`?**
  _High betweenness centrality (0.000) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `AppWorkspace()` (e.g. with `readTabMemory()` and `referToSession()`) actually correct?**
  _`AppWorkspace()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Workspace` (e.g. with `OracleConversation` and `Snapshot`) actually correct?**
  _`Workspace` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `graphify/vendor/**`, `graphify/.venv/**` to the rest of the system?**
  _2494 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AppWorkspace` be split into smaller, more focused modules?**
  _Cohesion score 0.01935574360652672 - nodes in this community are weakly interconnected._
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
