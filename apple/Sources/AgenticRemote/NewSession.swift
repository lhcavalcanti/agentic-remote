import AgenticKit
import SwiftUI

struct NewSession: View {
    let desk: Desk
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var scheme
    @LocalState private var previous = false
    @LocalState private var target: Target?
    @LocalState private var provider = ""
    @LocalState private var folder = ""
    @LocalState private var directories: Folders?
    @LocalState private var lookup: Lookup?
    @LocalState private var folderError: String?
    @LocalState private var expanded = false
    @LocalState private var models = [RuntimeModel]()
    @LocalState private var runtime = RuntimeChoice()
    @LocalState private var terminal = false
    private var defaults: HubSettings? { space.data.settings }
    @LocalState private var pending: SharedConfirmation?
    @LocalState private var saved = false
    @LocalState private var runtimeError: String?
    @LocalState private var approval: Launch?
    @LocalState private var fieldsHeight: CGFloat = 96
    @LocalState private var optionsHeight: CGFloat = 96

    private enum Lookup: Equatable {
        case folders(String, select: Bool), models, defaults(folder: String?)
    }

    private struct Launch {
        let machine: Computer
        let folder, provider: String
        let runtime: RuntimeChoice
        let terminal: Bool
        let epoch: UUID
    }

    private var space: Workspace { desk.space }
    private var p: Palette { Palette(scheme) }
    private var path: String { folder.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var computer: Computer? { machine(for: target) }
    private var supportsTmux: Bool {
        !space.isSample && provider == "copilot" && computer?.capability(provider)?.terminalBacked == true
    }
    private var busy: Bool { space.busy || lookup != nil }
    private var canCreate: Bool {
        !previous && !busy && space.ready && !space.actionUncertain && !space.creationBlocked &&
            computer?.options.contains(provider) == true && valid(path) &&
            (!terminal || (supportsTmux && runtime.mode != "autopilot"))
    }

    var body: some View {
        GeometryReader { bounds in
            let gap = min(10, max(6, (bounds.size.height - 310) / 30)).rounded()
            VStack(spacing: 0) {
                header(gap)
                if previous {
                    PreviousSessionList(desk: desk, epoch: space.epoch)
                        .padding(.horizontal, 20).padding(.top, gap)
                } else {
                    setup(gap)
                }
                footer(gap)
            }
        }
        .fluidSheet(idealWidth: 540, idealHeight: space.isSample ? 420 : 620, minHeight: 340)
        .interactiveDismissDisabled(space.creating)
        .v2Confirm("Start in Autopilot?", message: approval.map {
            "\($0.machine.name) · \($0.provider) · \($0.folder)\nAutopilot can keep working without waiting for follow-ups. Blanket permissions remain off. Your draft won’t be sent."
        } ?? "", presented: Binding(get: { approval != nil }, set: { if !$0 { approval = nil } }),
                   action: "Start in Autopilot") {
            if let approval { create(approval, confirmed: true) }
        }
        .v2Confirm("Change shared defaults?", message: pending?.title ?? "",
                   presented: Binding(get: { pending != nil }, set: { if !$0 { pending = nil } }), action: "Apply to hub") {
            if let pending { Task { await apply(pending) } }
        }
        .onAppear {
            let preferred = space.choices.first { $0.id == space.selection?.key?.computer } ?? space.choices.first
            choose(preferred.flatMap { space.launchTarget($0) })
        }
        .onChange(of: computer?.id) { if computer == nil { choose(nil) } }
        .onChange(of: computer?.options) {
            if let computer, !computer.options.contains(provider) { chooseProvider(computer.options.first ?? "") }
        }
        .onChange(of: supportsTmux) { if !supportsTmux { terminal = false } }
        .onChange(of: runtime.mode) { if runtime.mode == "autopilot" { terminal = false } }
        .task(id: lookup) { [lookup] in
            if let lookup { await load(lookup) }
        }
        #if DEBUG
        .onReceive(NotificationCenter.default.publisher(for: ConnectedSweep.route)) { event in
            guard ConnectedSweep.endpoint != nil else { return }
            switch event.object as? String {
            case "previous": previous = true
            case "runtime": previous = false; showDefaults(true)
            case "many": previous = false; showDefaults(false); browse("~")
            case "long": editPath("/home/demo/workspaces/" + String(repeating: "long-folder-name/", count: 12) + "handbook")
            default: break
            }
        }
        #endif
    }

    private func header(_ gap: CGFloat) -> some View {
        VStack(spacing: gap + 2) {
            HStack {
                Text(space.isSample ? "New sample session" : "New session")
                    .font(.system(size: 17, weight: .semibold)).sampleFrame("launchTitle")
                Spacer()
                Button("Close", systemImage: "xmark") { dismiss() }
                    .labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon)).help("Close")
                    .disabled(space.creating)
            }
            if !space.isSample {
                SessionTabs(second: $previous, firstTab: ("New session", "plus"),
                            secondTab: ("Open previous", "clock.arrow.circlepath"), height: 32 + gap)
                    .sampleFrame("launchTabs").disabled(busy)
            }
        }.padding(.horizontal, 20).padding(.top, gap + 6)
    }

    private func setup(_ gap: CGFloat) -> some View {
        GeometryReader { viewport in
            // Give spare room to actual folder rows first, then to the draft. Short sheets scroll as a unit.
            let rowHeight = min(38, 14 + 3 * gap)
            let pathHeight = 24 + 2 * gap
            let available = viewport.size.height - fieldsHeight - optionsHeight - pathHeight - 4 * gap - 2
            let count = space.isSample ? 0 : max(1, directories?.directories.count ?? 0)
            let rowsHeight = min(CGFloat(count) * rowHeight, max(2 * rowHeight, available - 55))
            ScrollViewReader { scroll in
                ScrollView {
                    VStack(alignment: .leading, spacing: gap) {
                        fields(gap)
                            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { fieldsHeight = $0 }
                        browser(pathHeight: pathHeight, rowHeight: rowHeight, rowsHeight: rowsHeight)
                        options(gap)
                            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { optionsHeight = $0 }
                        if let target, computer != nil {
                            draft(target, height: max(34, available - rowsHeight - 21)).id(target)
                        }
                    }.padding(.horizontal, 20).padding(.top, gap)
                }.scrollBounceBehavior(.basedOnSize)
                    .onChange(of: space.creating) {
                        if space.creating, let target { scroll.scrollTo(target, anchor: .bottom) }
                    }
            }
        }
    }

    private func fields(_ gap: CGFloat) -> some View {
        let height = min(44, 20 + 2 * gap)
        return VStack(alignment: .leading, spacing: gap) {
            if space.choices.isEmpty { Notice(text: "No verified online computer advertises an available provider.") }
            HStack(spacing: 10) {
                SessionField(title: "Computer", selection: Binding(get: { target }, set: choose),
                             options: [nil] + space.choices.map { space.launchTarget($0) }, height: height) {
                    machine(for: $0)?.name ?? "Select a computer"
                }.sampleFrame("launchComputer")
                SessionField(title: "Agent provider", selection: Binding(get: { provider }, set: { chooseProvider($0) }),
                             options: computer?.options ?? [], height: height) {
                    $0 == "claude" ? "Claude" : $0 == "copilot" ? "Copilot" : "Select a computer first"
                }.disabled(computer == nil).sampleFrame("launchProvider")
            }
            if let computer, !space.isSample {
                Button { showDefaults(!expanded) } label: {
                    HStack(spacing: 8) {
                        Text(verbatim: modelSummary).lineLimit(1).truncationMode(.middle)
                        Text("\(runtime.mode.capitalized) mode").fixedSize()
                        Spacer(minLength: 0)
                        Image(systemName: expanded ? "chevron.up" : "chevron.down").font(.system(size: 10, weight: .medium))
                    }.font(.system(size: 12.5)).foregroundStyle(p.muted)
                        .padding(.horizontal, 9).frame(minHeight: 14 + 2 * gap).contentShape(Rectangle())
                }.buttonStyle(.plain).help(modelSummary)
                    .accessibilityValue(expanded ? "Expanded" : "Collapsed")
                if expanded { runtimeControls(computer) }
            }
        }.disabled(busy)
    }

    private var modelSummary: String {
        guard let model = runtime.model else { return "Defaults" }
        let name = models.first { $0.id == model }?.name ?? model
        let context = runtime.contextTier == "long_context" ? "long" : "default"
        return "Defaults: \(name) · \(runtime.reasoningEffort ?? "default") effort · \(context) context"
    }

    private func runtimeControls(_ computer: Computer) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            RuntimeFields(models: models, choice: $runtime)
            HStack(spacing: 10) {
                Button(models.isEmpty ? "Load models" : "Refresh models") { lookup = .models }
                if lookup == .models { ProgressView().controlSize(.small) }
                if let defaults {
                    Menu("Shared defaults") {
                        let choice = defaults.runtime(provider, available: models)
                        Button("Use hub model: \(choice.model ?? "unavailable")") { runtime = choice }
                            .disabled(choice.model == nil)
                        Divider()
                        Button("Save folder for \(computer.name)…") {
                            pending = SharedConfirmation(title: "Start new sessions in \(path) on \(computer.name) across this hub?",
                                edit: .folder(computer, path), base: defaults, epoch: space.epoch)
                        }.disabled(!valid(path))
                        Button("Save \(provider) runtime…") {
                            pending = SharedConfirmation(title: "Replace the \(provider) model, effort, context and mode across this hub with \(runtime.model ?? ""), \(runtime.reasoningEffort ?? "default"), \(runtime.contextTier), \(runtime.mode)?",
                                edit: .runtime(computer, provider, runtime), base: defaults, epoch: space.epoch)
                        }.disabled(runtime.model == nil || runtime.mode == "autopilot")
                    }.menuStyle(.button).fixedSize()
                    if saved { V2Badge("Saved to hub") }
                }
            }.controlSize(.small)
            if defaults?.values.newSessionRuntimes?[provider]?.mode == "autopilot" {
                Text("Autopilot is never selected from shared defaults. Choose it explicitly for this session.")
                    .font(.callout).foregroundStyle(p.muted).fixedSize(horizontal: false, vertical: true)
            }
            if let runtimeError { Notice(text: runtimeError) }
        }.padding(12).overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.line))
    }

    private func browser(pathHeight: CGFloat, rowHeight: CGFloat, rowsHeight: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 6) {
                if !space.isSample {
                    Button("Up", systemImage: "chevron.left") {
                        if let parent = directories?.parent { browse(parent) }
                    }.help("Parent folder").disabled(directories?.parent == nil || busy)
                }
                Image(systemName: "folder").foregroundStyle(p.muted).accessibilityHidden(true)
                TextField("Folder on computer", text: Binding(get: { folder }, set: editPath), prompt: Text("/path/to/project"))
                    .textFieldStyle(.plain).font(.system(size: 12.5, weight: .semibold, design: .monospaced))
                    .lineLimit(1).truncationMode(.middle).frame(minWidth: 0, maxWidth: .infinity)
                    .help(folder).onSubmit { if !space.isSample { browse(path) } }.sampleFrame("launchPath")
                if !space.isSample {
                    Button("Home", systemImage: "house") { browse("~") }.help("Browse home").disabled(busy)
                    if case .folders = lookup {
                        ProgressView().controlSize(.small).frame(width: 32).accessibilityLabel("Loading folders")
                    } else {
                        Button("Browse", systemImage: "chevron.down") { browse(path) }
                            .help("Browse this folder (Return)").disabled(!valid(path) || busy)
                    }
                }
            }.labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.icon))
                .padding(.horizontal, 8).frame(minHeight: pathHeight)
            if !space.isSample {
                p.strongLine.frame(height: 1)
                if let folderError { Notice(text: folderError).padding(6) }
                if let listing = directories, !listing.directories.isEmpty {
                    ScrollView {
                        LazyVStack(spacing: 0) {
                            ForEach(listing.directories, id: \.path) { item in
                                Button { browse(item.path) } label: {
                                    HStack(spacing: 12) {
                                        Image(systemName: "folder").foregroundStyle(p.strongText)
                                        Text(verbatim: item.name).lineLimit(1).truncationMode(.middle)
                                        Spacer(minLength: 0)
                                        Image(systemName: "chevron.right").font(.system(size: 11)).foregroundStyle(p.muted)
                                    }.font(.system(size: 14)).padding(.horizontal, 16)
                                        .frame(height: rowHeight).contentShape(Rectangle())
                                }.buttonStyle(.plain).help(item.path)
                            }
                        }
                    }.id(listing.path).frame(height: rowsHeight).scrollBounceBehavior(.basedOnSize)
                        .sampleFrame("folderRows")
                        .disabled(busy)
                } else if folderError == nil {
                    if directories != nil {
                        Text("No subfolders").font(.callout).foregroundStyle(p.muted)
                            .padding(.horizontal, 16).frame(minHeight: rowHeight)
                    } else if case .folders = lookup {
                        Text("Loading folders…").font(.callout).foregroundStyle(p.muted)
                            .padding(.horizontal, 16).frame(minHeight: rowHeight)
                    } else {
                        Button(path.isEmpty ? "Browse home" : "Browse this folder") { browse(path.isEmpty ? "~" : path) }
                            .buttonStyle(V2ButtonStyle(.quiet)).padding(.horizontal, 8).frame(minHeight: rowHeight)
                            .disabled(busy || (!path.isEmpty && !valid(path)))
                    }
                }
            }
        }.background(p.page, in: RoundedRectangle(cornerRadius: 10))
            .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.strongLine))
            .disabled(computer == nil || space.creating)
    }

    private func options(_ gap: CGFloat) -> some View {
        let height = 28 + 2 * gap
        return VStack(alignment: .leading, spacing: gap) {
            if supportsTmux {
                Toggle(isOn: $terminal) {
                    option("Create in tmux", runtime.mode == "autopilot"
                           ? "Unavailable in Autopilot." : "Window stays accessible from SSH.")
                }.toggleStyle(V2ToggleStyle()).disabled(busy || runtime.mode == "autopilot")
                    .padding(.horizontal, 10).frame(minHeight: height)
                    .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.line))
            }
            HStack(spacing: 9) {
                Image(systemName: "lock").foregroundStyle(p.strongText).frame(width: 16)
                option("Ask for permissions", space.isSample ? "Local sample only. No process starts." : "No blanket grants.")
            }.padding(.horizontal, 10).frame(minHeight: height)
                .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.line))
                .accessibilityElement(children: .combine).sampleFrame("launchAccess")
        }
    }

    private func option(_ title: String, _ detail: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(verbatim: title).font(.system(size: 13, weight: .semibold))
            Text(verbatim: detail).font(.system(size: 12)).foregroundStyle(p.muted)
        }.frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
    }

    private func draft(_ owner: Target, height: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("First draft").font(.system(size: 12.5, weight: .semibold)).foregroundStyle(p.strongText)
                Text(space.creating ? "Keep typing · review before sending" : "Optional · not sent automatically")
                    .font(.system(size: 12)).foregroundStyle(p.muted)
            }
            TextField("First draft", text: Binding(
                get: { space.draft(owner) }, set: { space.editLaunch($0, for: owner) }
            ), prompt: Text("Write a message…"), axis: .vertical)
                .textFieldStyle(.plain).lineLimit(1...max(5, Int(height / 16)))
                .frame(minHeight: height - 10, alignment: height > 44 ? .topLeading : .leading)
                .v2Field().sampleFrame("launchDraft")
        }
    }

    private func footer(_ gap: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            if !previous {
                if let error = space.createError ?? (space.actionUncertain ? space.actionError : nil) {
                    FluidNotice(text: error)
                }
                if space.creationBlocked { Button("I checked the session list") { space.acknowledgeCreation() } }
            }
            HStack(spacing: 10) {
                if !previous {
                    Button(space.isSample ? "Add locally" : "Create session") {
                        guard canCreate, let computer else { return }
                        let launch = Launch(machine: computer, folder: path, provider: provider,
                                            runtime: runtime, terminal: terminal, epoch: space.epoch)
                        if runtime.mode == "autopilot" { approval = launch }
                        else { create(launch, confirmed: false) }
                    }.buttonStyle(V2ButtonStyle(.primary)).disabled(!canCreate).sampleFrame("createSession")
                }
                Button("Cancel") { dismiss() }.keyboardShortcut(.cancelAction).buttonStyle(V2ButtonStyle(.secondary))
                    .disabled(space.creating).sampleFrame("launchCancel")
                if space.creating { ProgressView().controlSize(.small) }
                Spacer(minLength: 0)
            }.controlSize(gap < 9 ? .regular : .large)
        }.padding(.horizontal, 20).padding(.top, gap).padding(.bottom, gap + 6)
            .background(p.panel)
    }

    private func machine(for owner: Target?) -> Computer? {
        guard let owner else { return nil }
        return space.choices.first { space.launchTarget($0) == owner }
    }

    private func choose(_ owner: Target?) {
        target = owner
        directories = nil
        folderError = nil
        guard let computer else { folder = ""; chooseProvider(""); return }
        folder = defaults?.values.newSessionFolders?[computer.id] ??
            (space.detail?.computerId == computer.id ? space.detail?.cwd ?? "" : "")
        chooseProvider(computer.options.first ?? "", browse: valid(path) ? path : nil)
    }

    private func chooseProvider(_ value: String, browse destination: String? = nil) {
        provider = value
        approval = nil
        pending = nil
        lookup = nil
        runtimeError = nil
        expanded = false
        saved = false
        terminal = false
        models = []
        runtime = defaults?.runtime(value, available: []) ?? RuntimeChoice()
        if !space.isSample, defaults?.values.newSessionRuntimes?[value]?.model.isEmpty == false {
            lookup = .defaults(folder: destination)
        } else if let destination { browse(destination, select: false) }
    }

    private func showDefaults(_ open: Bool) {
        expanded = open
        if open && models.isEmpty && !busy { lookup = .models }
    }

    private func valid(_ value: String) -> Bool {
        !value.isEmpty && value.utf16.count <= 4096 && value.rangeOfCharacter(from: .controlCharacters) == nil
    }

    private func editPath(_ text: String) {
        guard text != folder else { return }
        if case .folders = lookup { lookup = nil }
        directories = nil
        folderError = nil
        folder = text
    }

    private func browse(_ destination: String, select: Bool = true) {
        guard !space.isSample, !busy, computer != nil, valid(destination) else { return }
        folderError = nil
        lookup = .folders(destination, select: select)
    }

    private func load(_ request: Lookup) async {
        guard !Task.isCancelled, request == lookup else { return }
        defer { if !Task.isCancelled && lookup == request { lookup = nil } }
        guard let computer, let owner = target, !space.isSample, space.ready, !space.actionUncertain else { return }
        let agent = provider
        let original = folder
        func current() -> Bool {
            !Task.isCancelled && request == lookup && owner == target && machine(for: owner) != nil && agent == provider
        }
        switch request {
        case .defaults(let destination):
            let initial = await space.launchDefaults(computer, provider: agent)
            guard current() else { return }
            models = initial.models
            runtime = initial.runtime
            if runtime.model == nil {
                runtimeError = "The saved model is unavailable on this computer. Using the provider default."
                expanded = true
            }
            if let destination, path == destination { lookup = .folders(destination, select: false) }
        case .folders(let destination, let select):
            let result = await space.directories(computer, path: destination)
            guard current(), folder == original else { return }
            guard let result, valid(result.path) else {
                folderError = space.actionError ?? "Couldn’t open that folder. Check the path and try again."
                return
            }
            directories = result
            if select { folder = result.path }
        case .models:
            saved = false
            runtimeError = nil
            let available = await space.models(computer, provider: agent)
            guard current() else { return }
            models = available
            if let id = runtime.model {
                let model = models.first { $0.id == id }
                if model == nil { runtime.model = nil }
                if model?.reasoningEfforts.contains(runtime.reasoningEffort ?? "") != true { runtime.reasoningEffort = nil }
                if model?.contextTiers.contains(runtime.contextTier) != true { runtime.contextTier = "default" }
            }
            if models.isEmpty { runtimeError = space.actionError ?? "No available models. Using the provider default." }
        }
    }

    private func apply(_ change: SharedConfirmation) async {
        guard let target, change.epoch == space.epoch, computer != nil else { return }
        switch change.edit {
        case .folder(let machine, _): guard space.launchTarget(machine) == target else { return }
        case .runtime(let machine, let agent, _):
            guard space.launchTarget(machine) == target, agent == provider else { return }
        default: return
        }
        let agent = provider
        let result = await space.changeSetting(change.edit, base: change.base, epoch: change.epoch)
        guard change.epoch == space.epoch, target == self.target, computer != nil, provider == agent else { return }
        saved = result
        runtimeError = result ? nil : space.actionError
    }

    private func create(_ launch: Launch, confirmed: Bool) {
        Task {
            var selected: Key?
            guard canCreate, let target, space.epoch == launch.epoch, target == space.launchTarget(launch.machine),
                  launch.provider == provider, launch.folder == path,
                  await space.create(launch.machine, cwd: launch.folder, provider: launch.provider, in: launch.epoch,
                                     runtime: launch.runtime, terminal: launch.terminal, autopilotConfirmed: confirmed,
                                     onSelected: { selected = $0 }),
                  space.epoch == launch.epoch else { return }
            desk.search = ""
            desk.filter = .all
            dismiss()
            if let selected, selected == space.selection?.key {
                desk.showChat()
                await space.open(selected)
            }
        }
    }
}
