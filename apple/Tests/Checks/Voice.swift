import AgenticKit
import Foundation
import HubWeb

@MainActor private final class Input: LocalSpeechSource {
    let english = Locale(identifier: "en-US")
    var model = LocalSpeechModel.installed
    var allowed = true
    var installs = 0
    var requests = 0
    var active = false
    var streamingOnly = false
    var level: Float { 0.5 }
    var final = ""
    var report: (@MainActor (LocalSpeechEvent) -> Void)?
    var beforeFinish: (() -> Void)?
    var pause: String?
    var pending: CheckedContinuation<Void, Never>?
    var starts = 0
    private func wait(_ step: String) async {
        if step == pause { await withCheckedContinuation { pending = $0 } }
    }

    func languages() async -> [Locale] { [english, Locale(identifier: "pt-BR")] }
    func status(_ locale: Locale) async -> LocalSpeechModel { await wait("model"); return model }
    func install(_ locale: Locale) async throws { installs += 1; model = .installed }
    func authorize() async -> Bool { requests += 1; await wait("permission"); return allowed }
    func start(_ locale: Locale, report: @escaping @MainActor (LocalSpeechEvent) -> Void) async throws {
        self.report = report
        starts += 1
        await wait("start")
        active = true
        await wait("capturing")
    }
    func finish() async throws {
        active = false
        beforeFinish?()
        report?(.text(final, final: true))
    }
    func cancel() { active = false }
}

@MainActor private final class Drafts: VoiceWorkspace {
    let sample = Workspace()
    let conversation = OracleConversation()
    var selection: Target? { sample.selection }
    var oracleTarget: Target { sample.oracleTarget }
    var voiceAvailable = true
    var voice: VoiceDraft?
    func draft(_ target: Target) -> String { sample.draft(target) }
    func edit(_ text: String, for target: Target) { sample.edit(text, for: target) }
    func cancelVoice() { voice?.cancel(); voice = nil }

    func prepare(_ input: Input, for target: Target) async -> VoiceDraft {
        let draft = VoiceDraft(target: target, space: self, source: input)
        voice = draft
        draft.prepare()
        await draft.operation?.value
        return draft
    }
}

@MainActor private final class Output: LocalSpeechOutput {
    var text: String?
    var completion: (@MainActor () -> Void)?
    func speak(_ text: String, finished: @escaping @MainActor () -> Void) -> Bool {
        self.text = text
        completion = finished
        return true
    }
    func stop() { text = nil }
}

@MainActor
func checkLocalSpeech() async throws {
    let profiles = ProfileSession(defaults: nil)
    let original = profiles.space
    let owner = try original.selection.unwrap()
    let mic = Input()
    original.prepareVoice(owner, selection: nil, source: mic)
    let capture = try original.voice.unwrap()
    await capture.operation?.value
    capture.start()
    await capture.operation?.value
    try check(mic.active, "synthetic capture did not begin")
    try profiles.apply(.pick(profiles.items[1].id), from: profiles.ticket)
    try check(!mic.active && original.voice == nil && !original.voiceAvailable, "profile switch left capture active")
    mic.report?(.text("late", final: true))
    try profiles.apply(.pick(profiles.items[0].id), from: profiles.ticket)
    try check(profiles.space === original && original.draft(owner).isEmpty && original.voiceAvailable,
              "late dictation resumed after a round trip")
    try await checkInterruptedStart()
    try await checkRecordingLimit()
    let space = Drafts()
    let target = try space.selection.unwrap()
    let input = Input()
    input.model = .missing
    var draft = await space.prepare(input, for: target)
    draft.start()
    draft.install(Locale(identifier: "fr-FR"))
    await draft.operation?.value
    try check(input.installs == 0 && input.requests == 0 && !input.active, "missing model triggered recording or install")
    draft.install(try draft.locale.unwrap())
    await draft.operation?.value
    try check(input.installs == 1 && draft.model == .installed && input.requests == 0, "install must not start capture")
    input.model = .downloading
    draft.start()
    await draft.operation?.value
    try check(!input.active && input.requests == 0, "model not rechecked before permission")
    space.cancelVoice()

    input.model = .installed
    input.allowed = false
    draft = await space.prepare(input, for: target)
    draft.start()
    await draft.operation?.value
    try check(draft.phase == .failed && !input.active && input.requests == 1, "microphone permission bypass")
    space.cancelVoice()

    input.allowed = true
    space.edit("Original", for: target)
    draft = await space.prepare(input, for: target)
    draft.start()
    await draft.operation?.value
    try check(input.active && draft.phase == .recording && draft.level == 0.5, "no microphone levels")
    input.report?(.text("wrong", final: false))
    input.report?(.text("Review", final: true))
    input.report?(.text(" that", final: false))
    try check(space.draft(target) == "Original" && draft.preview == "Review that", "partial leaked into editable text")
    space.edit("Still editing", for: target)
    input.final = " this."
    draft.transcribe()
    draft.transcribe()
    await draft.operation?.value
    try check(space.draft(target) == "Still editing Review this." && !input.active && space.voice == nil,
              "lost edits, duplicated text or used a non-final result")

    space.edit("a 🌍 here", for: target)
    draft = await space.prepare(input, for: target)
    draft.place(at: NSRange(location: 2, length: 2))
    draft.start()
    await draft.operation?.value
    input.report?(.text("test", final: false))
    try check(draft.displayed == "a test here" && space.draft(target) == "a 🌍 here", "partial replaced saved selection")
    draft.applyEdit(NSRange(location: 0, length: 1), replacement: "My")
    try check(draft.displayed == "My test here" && space.draft(target) == "My 🌍 here", "adjacent edit changed dictated span")
    input.final = "trip"
    var completions = [String]()
    draft.transcribe { completions.append($0) }
    draft.transcribe { completions.append($0) }
    await draft.operation?.value
    try check(completions == ["My trip here"] && space.draft(target) == "My trip here", "duplicate or lost final key intent")

    draft = await space.prepare(input, for: target)
    draft.start()
    await draft.operation?.value
    input.report?(.text("north", final: false))
    draft.applyEdit(NSRange(location: 15, length: 1), replacement: "X")
    try check(space.voice == nil && space.draft(target) == "My trip here noXth", "edited recognition did not transfer to user")

    draft = await space.prepare(input, for: target)
    draft.start()
    await draft.operation?.value
    input.report?(.text("confirmed", final: true))
    input.report?(.text(" provisional", final: false))
    draft.interrupt()
    try check(space.draft(target) == "My trip here noXth confirmed" && draft.phase == .failed,
              "audio failure must keep confirmed words only")
    space.cancelVoice()

    input.streamingOnly = true
    for event in ["interrupt", "failure", "cancel"] {
        space.edit("Field notes:  End.", for: target)
        draft = await space.prepare(input, for: target)
        draft.place(at: NSRange(location: 13, length: 0))
        draft.start()
        await draft.operation?.value
        input.report?(.text("go", final: false))
        input.report?(.text("go north", final: false))
        if event == "cancel" { space.cancelVoice() }
        else if event == "failure" { input.report?(.failed) }
        else { draft.interrupt() }
        input.report?(.text("late", final: true))
        let wanted = event == "cancel" ? "Field notes:  End." : "Field notes: go north End."
        try check(space.draft(target) == wanted && !input.active, "lost streaming preview on \(event)")
        space.cancelVoice()
    }

    input.streamingOnly = false

    let oracle = space.oracleTarget
    for mode in ["silent", "cancel", "interrupt", "late", "disconnect", "transient", "failure", "ok"] {
        space.edit("Question:\n", for: oracle)
        draft = await space.prepare(input, for: oracle)
        draft.start()
        await draft.operation?.value
        input.final = mode == "silent" ? "  " : "Where?"
        input.report?(.text("Draft", final: false))
        switch mode {
        case "cancel": space.cancelVoice()
        case "interrupt": draft.interrupt()
        case "late": input.beforeFinish = { space.cancelVoice() }
        case "disconnect": space.cancelVoice()
        case "transient": space.voiceAvailable = false
        case "failure": input.report?(.failed)
        default: break
        }
        draft.transcribe()
        await draft.operation?.value
        input.report?(.text("late result", final: true))
        let expected = ["ok","transient"].contains(mode) ? "Question:\nWhere?" : "Question:\n"
        try check(space.draft(oracle) == expected &&
                  !input.active && draft.preview.isEmpty, "unsafe Oracle capture: \(mode)")
        if mode == "silent" || mode == "interrupt" || mode == "failure" {
            try check(draft.phase == .failed && !draft.issue.isEmpty, "missing failure: \(mode)")
        }
        input.beforeFinish = nil
        space.voiceAvailable = true
        space.cancelVoice()
    }

    let conversation = space.conversation
    let output = Output()
    let data = """
        {"available":true,"status":"idle","messages":[
        {"id":"q","role":"user","content":"Where?","answerOnly":true,"createdAt":"1"},
        {"id":"r","role":"assistant","content":"Here.","createdAt":"2"}]}
        """
    var state = try JSONDecoder().decode(Oracle.self, from: Data(data.utf8))
    let reply = try LocalSpeechReply(state, for: oracle).unwrap()
    conversation.speak(reply, current: reply, using: output)
    try check(!conversation.speaking && output.text == nil, "spoken without opt-in")
    conversation.enable()
    state.messages[0].answerOnly = false
    try check(LocalSpeechReply(state, for: oracle) == nil, "delegation treated as Ask")
    state.messages[0].answerOnly = true
    state.messages[0].appGenerated = true
    try check(LocalSpeechReply(state, for: oracle) == nil, "activity treated as a user Ask")
    state.messages[0].appGenerated = false
    state.messages[1].activityStatus = "pending"
    try check(LocalSpeechReply(state, for: oracle) == nil, "pending reply treated as complete")
    state.messages[1].activityStatus = nil
    let changed = LocalSpeechReply(state, for: Workspace().oracleTarget)
    conversation.speak(reply, current: changed, using: output)
    try check(!conversation.speaking, "spoken across a workspace change")
    state.messages[1].streaming = true
    conversation.speak(reply, current: LocalSpeechReply(state, for: oracle), using: output)
    try check(!conversation.speaking && output.text == nil, "stale or streaming response spoken")
    conversation.speak(reply, current: reply, using: output)
    try check(output.text == "Here." && conversation.speaking, "missing explicit playback")
    draft = await space.prepare(input, for: oracle)
    draft.start()
    await draft.operation?.value
    try check(!input.active, "microphone live during playback")
    let staleCompletion = output.completion
    conversation.stop()
    conversation.speak(reply, current: reply, using: output)
    staleCompletion?()
    try check(conversation.speaking, "old playback completion released the microphone")
    conversation.reset()
    try check(!conversation.enabled && !conversation.speaking && output.text == nil, "playback survived reset")
}

@MainActor private func checkRecordingLimit() async throws {
    let space = Drafts()
    let target = try space.selection.unwrap()
    space.edit("Keep this", for: target)
    let input = Input()
    input.final = "last phrase"
    let voice = VoiceDraft(target: target, space: space, source: input, recordingLimit: .zero)
    space.voice = voice
    voice.prepare()
    await voice.operation?.value
    voice.start()
    await voice.operation?.value
    let deadline = ContinuousClock.now + .seconds(1)
    while voice.phase == .recording && ContinuousClock.now < deadline {
        try await Task.sleep(for: .milliseconds(1))
    }
    await voice.operation?.value
    try check(space.voice == nil && !input.active && voice.issue.isEmpty &&
              space.draft(target) == "Keep this last phrase", "recording limit did not finish the draft like Stop")
}

@MainActor private func checkInterruptedStart() async throws {
    for step in ["model", "permission", "start", "capturing"] {
        let space = Workspace()
        let target = try space.selection.unwrap()
        space.edit("Keep this draft", for: target)
        let source = Input()
        space.prepareVoice(target, selection: nil, source: source)
        let old = try space.voice.unwrap()
        await old.operation?.value
        source.pause = step
        old.start()
        let work = old.operation
        for _ in 0..<100 where source.pending == nil { await Task.yield() }
        let pending = try source.pending.unwrap()
        old.interrupt()
        let stopped = !source.active && old.phase == .failed
        old.start()
        pending.resume()
        await work?.value
        try check(stopped && !source.active && old.phase == .failed, "late capture after deactivation at \(step)")
        try check(source.requests == (step == "model" ? 0 : 1) &&
                  source.starts == (["model", "permission"].contains(step) ? 0 : 1), "startup resumed at \(step)")
        space.cancelVoice()
        let fresh = Input()
        space.prepareVoice(target, selection: nil, source: fresh)
        let current = try space.voice.unwrap()
        await current.operation?.value
        current.start()
        await current.operation?.value
        source.report?(.text("stale", final: true))
        source.report?(.failed)
        try check(fresh.active && current.phase == .recording && current.preview.isEmpty &&
                  space.draft(target) == "Keep this draft", "stale callback affected a renewed start")
        space.cancelVoice()
    }
}
