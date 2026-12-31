import AgenticKit
import SwiftUI

struct NewPhoneSession: View {
    let phone: PhoneModel
    let visit: UUID
    let opened: () -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var type
    @Theme private var theme
    @PhoneState private var owner: Target?
    @PhoneState private var provider = ""
    @PhoneState private var folder = ""
    @PhoneState private var listing: Folders?
    @PhoneState private var issue: String?
    @PhoneState private var loading = false
    private var space: Workspace { phone.space }
    private var machine: Computer? { phone.launchChoices.first { space.launchTarget($0) == owner } }
    private var path: String { folder.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var busy: Bool { loading || space.busy }
    private var ready: Bool {
        space.ready && !busy && !space.creationBlocked && !space.actionUncertain &&
        machine?.options.contains(provider) == true && !path.isEmpty && path.utf16.count <= 4096 &&
        path.rangeOfCharacter(from: .controlCharacters) == nil && space.draftWarning == nil
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    if type.isAccessibilitySize {
                        SourceTag(phone: phone)
                        Text("Interactive · Ask before tools. Your draft won’t be sent.").font(.footnote)
                    } else {
                        HStack {
                            Label("Interactive", systemImage: "hand.raised").font(.callout.weight(.semibold))
                            Spacer()
                            SourceTag(phone: phone)
                        }
                    }
                    VStack(alignment: .leading, spacing: 10) {
                        Menu {
                            ForEach(phone.launchChoices) { computer in
                                Button(computer.name) { choose(computer) }
                            }
                        } label: {
                            ActionLabel(title: machine?.name ?? "Choose a computer", symbol: "desktopcomputer")
                        }
                        if let machine {
                            Picker("Provider", selection: $provider) {
                                ForEach(machine.options, id: \.self) { id in
                                    Text(id == "copilot" ? "Copilot SDK" : "Claude SDK").tag(id)
                                }
                            }.pickerStyle(.segmented)
                        }
                        Label("Working folder", systemImage: "folder").font(.subheadline.weight(.medium))
                        TextField("Folder on this computer", text: $folder, axis: .vertical)
                            .lineLimit(1...3).textFieldStyle(.plain).autocorrectionDisabled()
                            #if os(iOS)
                            .textInputAutocapitalization(.never)
                            #endif
                            .padding(12).background(theme.page, in: RoundedRectangle(cornerRadius: 10))
                            .onChange(of: folder) { if listing?.path != path { listing = nil } }
                        if !space.isSample && machine != nil {
                            Button { browse(path.isEmpty ? "~" : path) } label: {
                                ActionLabel(title: "Browse folders", symbol: "folder")
                            }
                            if let listing {
                                if let parent = listing.parent {
                                    Button("Up one level") { browse(parent) }.frame(minHeight: 44)
                                }
                                ForEach(listing.directories, id: \.path) { item in
                                    Button { browse(item.path) } label: {
                                        Label(item.name, systemImage: "folder").frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                                    }
                                }
                            }
                        }
                    }.modifier(Panel()).disabled(busy)
                    if let owner, machine != nil {
                        Text("First draft").font(.headline)
                        TextField("Optional message", text: Binding(get: { space.draft(owner) },
                            set: { space.editLaunch($0, for: owner) }), axis: .vertical)
                            .lineLimit(2...6).textFieldStyle(.plain).modifier(Panel()).disabled(busy)
                    }
                    if let error = issue ?? space.createError ?? space.draftWarning ?? space.actionError {
                        Notice(text: error)
                    }
                    if space.creationBlocked {
                        Button("I checked the session list") { space.acknowledgeCreation() }.frame(minHeight: 44)
                    }
                    if space.actionUncertain {
                        Notice(text: "Check the previous request on the hub before starting another session.")
                        Button("I checked the request") { space.acknowledgeAction() }.frame(minHeight: 44)
                    }
                }.padding(16)
            }
            .safeAreaInset(edge: .bottom) {
                VStack(spacing: 8) {
                    if busy { ProgressView(space.creating ? "Starting session…" : loading ? "Reading folders…" : "Waiting for the current request…") }
                    else if !type.isAccessibilitySize { Text("Ask before tools · Your draft won’t be sent.").font(.footnote).foregroundStyle(theme.muted) }
                    Button(action: start) {
                        ActionLabel(title: type.isAccessibilitySize ? "Start" : "Start session", symbol: "plus", primary: true)
                    }.accessibilityLabel("Start session").disabled(!ready).opacity(ready ? 1 : 0.5)
                }.padding(.horizontal, 16).padding(.vertical, 10).background(theme.page)
            }
            .scrollDismissesKeyboard(.interactively)
            .navigationTitle("New session")
            #if os(iOS)
            .navigationBarTitleDisplayMode(.inline)
            #endif
            .background(theme.page)
            .toolbar { Button("Close") { dismiss() }.disabled(space.creating) }
            .onAppear {
                let current = phone.launchChoices.first { $0.id == space.selection?.key?.computer }
                if owner == nil, let initial = current ?? phone.launchChoices.first { choose(initial) }
            }
            .onChange(of: machine?.id) {
                if machine == nil { issue = "The computer changed. Select a current computer." }
            }
        }
        .interactiveDismissDisabled(space.creating)
        .tint(theme.accent).buttonStyle(Press())
    }

    private func choose(_ computer: Computer) {
        owner = space.launchTarget(computer)
        let current = space.selection?.key.flatMap { $0.computer == computer.id ? space.data.session($0)?.cwd : nil }
        folder = space.data.settings?.values.newSessionFolders?[computer.id] ?? current ??
            space.data.sessions.first(where: { $0.computerId == computer.id })?.cwd ?? ""
        provider = computer.options.first ?? ""
        listing = nil
        issue = nil
    }

    private func browse(_ path: String) {
        guard let machine, !busy else { return }
        loading = true
        issue = nil
        Task { [space] in
            defer { loading = false }
            guard phone.visit == visit else { return }
            let result = await space.directories(machine, path: path)
            guard phone.visit == visit else { return }
            guard space.launchTarget(machine) == owner, let result else {
                issue = space.actionError ?? "This folder is unavailable."
                return
            }
            folder = result.path
            listing = result
        }
    }

    private func start() {
        guard ready, let machine, let owner else { return }
        let epoch = space.epoch
        let selectedProvider = provider, selectedPath = path
        issue = nil
        Task { [space] in
            guard phone.visit == visit, ready, space.launchTarget(machine) == owner, self.owner == owner else { return }
            let success = await space.create(machine, cwd: selectedPath, provider: selectedProvider, in: epoch)
            guard phone.visit == visit, epoch == space.epoch else { return }
            if success { opened() }
            else { issue = space.createError ?? "Check the current computer and folder before starting." }
        }
    }
}
