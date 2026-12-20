import AgenticKit
import Observation
import SwiftUI
import UniformTypeIdentifiers

@MainActor @Observable private final class ComposerTransfer {
    struct Offer {
        let owner: Target
        let file: Attachment
    }
    var offer: Offer?
    var error: String?
    var picking = false
    private var pending: UUID?
    private var progress: Progress?
    private var preparation: Task<Void, Never>?
    var preparing: Bool { pending != nil }

    func available(_ space: Workspace, _ owner: Target) -> Bool {
        guard !space.isSample, !space.signedIn, space.ready, !space.busy, !space.actionUncertain,
              !space.blocked(owner) else { return false }
        if let key = owner.key {
            return owner == space.selection && !space.sideThread(owner).open && space.detail?.key == key && space.detailError == nil &&
                space.data.current(key.computer)
        }
        return owner == space.oracleTarget && space.origin != nil && space.oracle?.available == true &&
            space.oracleFiles.count < 20
    }

    func canReceive(_ space: Workspace, _ owner: Target) -> Bool {
        pending == nil && offer == nil && !picking && error == nil && available(space, owner)
    }

    func reset() {
        pending = nil
        progress?.cancel()
        preparation?.cancel()
        progress = nil
        preparation = nil
        picking = false
        offer = nil
        error = nil
    }

    func receive(_ providers: [NSItemProvider], space: Workspace, owner: Target) {
        guard canReceive(space, owner) else { return }
        guard providers.count == 1, let provider = providers.first,
              let type = Attachment.pasteTypes.first(where: { provider.registeredTypeIdentifiers.contains($0.identifier) })
        else { error = "Choose one supported file or image at a time."; return }
        let id = UUID()
        pending = id
        progress = provider.loadDataRepresentation(forTypeIdentifier: type.identifier) { [weak self] data, _ in
            Task { @MainActor in
                guard let self, self.pending == id else { return }
                self.progress = nil
                self.pending = nil
                self.prepare(space, owner) { tunnel, oracle in
                    guard let data else { throw HubError.invalidAttachment }
                    return try await Attachment.transferred(data, type: type, tunnel: tunnel, oracle: oracle)
                }
            }
        }
    }

    func paste(_ space: Workspace, _ owner: Target) {
        guard canReceive(space, owner) else { return }
        // Only the explicit Paste button reads the general pasteboard. Never probe it for button state.
        guard let items = NSPasteboard.general.pasteboardItems, items.count == 1, let item = items.first,
              let type = Attachment.pasteTypes.first(where: { item.types.contains(.init($0.identifier)) }),
              let data = item.data(forType: .init(type.identifier))
        else { error = "Copy one supported file or image, then paste it here."; return }
        prepare(space, owner) { tunnel, oracle in
            try await Attachment.transferred(data, type: type, tunnel: tunnel, oracle: oracle)
        }
    }

    func prepare(_ space: Workspace, _ owner: Target,
                 load: @escaping @MainActor (_ tunnel: Bool, _ oracle: Bool) async throws -> Attachment) {
        guard canReceive(space, owner) else { return }
        let id = UUID()
        pending = id
        preparation = Task {
            defer { if pending == id { pending = nil; preparation = nil } }
            guard pending == id, available(space, owner) else { return }
            do {
                let file = try await load(space.tunnelConnected, owner.key == nil)
                guard pending == id, available(space, owner) else { return }
                offer = Offer(owner: owner, file: file)
            } catch {
                guard pending == id, available(space, owner) else { return }
                self.error = HubError.invalidAttachment.localizedDescription +
                    " Images must fit 8,192 pixels per side and 16 megapixels total. Paste one still image." +
                    (owner.key == nil ? " Oracle text and code must be UTF-8 and at most 1 MiB." : "")
            }
        }
    }
}

private struct ComposerAttachmentReceiver: ViewModifier {
    let space: Workspace
    let owner: Target
    let focused: Bool
    @LocalState private var transfer = ComposerTransfer()
    @LocalState private var targeted = false

    func body(content: Content) -> some View {
        let enabled = transfer.canReceive(space, owner)
        content.environment(transfer)
            .onPasteCommand(of: enabled && focused ? Attachment.pasteTypes : []) { providers in
                transfer.receive(providers, space: space, owner: owner)
            }
            .onDrop(of: enabled ? Attachment.pasteTypes : [], isTargeted: $targeted) { providers in
                guard enabled else { return false }
                transfer.receive(providers, space: space, owner: owner)
                return true
            }
            .overlay {
                if targeted {
                    RoundedRectangle(cornerRadius: 14).stroke(Color.accentColor, lineWidth: 2).allowsHitTesting(false)
                }
            }
            .onChange(of: owner) { transfer.reset() }
            .onDisappear { transfer.reset() }
    }
}

extension View {
    func composerAttachments(space: Workspace, owner: Target, focused: Bool) -> some View {
        modifier(ComposerAttachmentReceiver(space: space, owner: owner, focused: focused))
    }
}

struct AttachmentButton: View {
    let space: Workspace
    let owner: Target
    @Environment(ComposerTransfer.self) private var shared: ComposerTransfer?
    @LocalState private var local = ComposerTransfer()
    @LocalState private var menu = false
    private static let types = Attachment.extensions.compactMap { UTType(filenameExtension: $0) }
    private static let oracleTypes = Attachment.oracleExtensions.compactMap { UTType(filenameExtension: $0) }
    private var oracle: Bool { owner.key == nil }

    var body: some View {
        @Bindable var transfer = shared ?? local
        ZStack {
            if transfer.preparing {
                Button { transfer.reset() } label: {
                    ZStack {
                        ProgressView().controlSize(.small)
                        Image(systemName: "xmark").font(.system(size: 8, weight: .bold))
                    }
                }.buttonStyle(.plain).accessibilityLabel("Cancel attachment").help("Cancel attachment preparation")
            } else {
                Button { menu = true } label: {
                    Image(systemName: oracle ? "paperclip" : "plus").frame(width: 27, height: 28).contentShape(Rectangle())
                }
                .popover(isPresented: $menu) {
                    VStack(alignment: .leading, spacing: 4) {
                        Button("Attach file", systemImage: "paperclip") { menu = false; transfer.picking = true }
                        Button("Paste file or image", systemImage: "doc.on.clipboard") {
                            menu = false
                            transfer.paste(space, owner)
                        }
                    }.padding(8).v2Surface().buttonStyle(V2ButtonStyle(.quiet))
                }
                .accessibilityLabel("Attach or paste a file").help("Choose or paste a file for review")
                .disabled(!transfer.canReceive(space, owner))
            }
        }
            .frame(width: 28, height: 28)
            .fileImporter(isPresented: $transfer.picking, allowedContentTypes: oracle ? Self.oracleTypes : Self.types) { result in
                transfer.picking = false
                transfer.prepare(space, owner) { tunnel, oracle in
                    try await Attachment.selected(result.get(), tunnel: tunnel, oracle: oracle)
                }
            }
            .popover(isPresented: Binding(get: { transfer.offer?.owner == owner }, set: { if !$0 { transfer.offer = nil } })) {
                if let selected = transfer.offer, selected.owner == owner {
                    VStack(alignment: .leading, spacing: 12) {
                        Text(oracle ? "Upload to Oracle on \(space.address?.host ?? "the hub")?" :
                            "Upload to \(space.detail?.computerName ?? "computer") · \(space.detail?.title ?? "")?").font(.headline)
                        Text("\(selected.file.name) · \(ByteCountFormatter.string(fromByteCount: Int64(selected.file.size), countStyle: .file))\nThe file is stored remotely. Only a reference is added to the draft; nothing is sent to the agent yet.\(space.origin == nil ? "\nWarning: unencrypted LAN transfer." : "")")
                        HStack {
                            Button("Cancel") { transfer.offer = nil }.keyboardShortcut(.cancelAction)
                            Button("Upload file") {
                                transfer.offer = nil
                                Task {
                                    guard selected.owner == owner, transfer.available(space, owner) else { return }
                                    await space.upload(selected.file, target: selected.owner)
                                }
                            }.buttonStyle(V2ButtonStyle(.primary))
                        }
                    }.padding(16).frame(width: 320).v2Surface()
                }
            }
            .popover(isPresented: Binding(get: { transfer.error != nil }, set: { if !$0 { transfer.error = nil } })) {
                Notice(text: transfer.error ?? "").padding(10).frame(width: 300).v2Surface()
            }
            .onDisappear { transfer.reset() }
    }
}

struct BinaryPreview: View {
    let file: AgenticKit.Preview
    @LocalState private var pages = 0
    @LocalState private var page = 0
    @LocalState private var image: CGImage?
    @LocalState private var loading = true
    @LocalState private var zoom: CGFloat = 1
    @LocalState private var selectable = false
    @LocalState private var pageText: String?
    var body: some View {
        VStack {
            if loading { ProgressView() }
            else if selectable {
                ScrollView {
                    Text(verbatim: pageText ?? "No selectable text on this page, or copying is restricted.")
                        .textSelection(.enabled).frame(maxWidth: .infinity, alignment: .leading)
                }
            } else if let image {
                GeometryReader { bounds in
                    ScrollView([.vertical, .horizontal]) {
                        Image(decorative: image, scale: 1).resizable().scaledToFit()
                            .frame(width: bounds.size.width * zoom, height: bounds.size.height * zoom)
                            .accessibilityLabel(file.name)
                    }
                }
            }
            else { Text("This file cannot be previewed.") }
            HStack(spacing: 8) {
                if !selectable {
                    Button("Zoom out", systemImage: "minus.magnifyingglass") { zoom -= 0.5 }.disabled(zoom <= 1)
                    Button("\(Int(zoom * 100))%") { zoom = 1 }.help("Reset zoom")
                    Button("Zoom in", systemImage: "plus.magnifyingglass") { zoom += 0.5 }.disabled(zoom >= 4)
                }
                if file.kind == "pdf" {
                    Button(selectable ? "Show page" : "Select text", systemImage: selectable ? "doc" : "textformat") {
                        selectable.toggle()
                    }.help(selectable ? "Show page" : "Show selectable page text")
                }
            }.labelStyle(.iconOnly).buttonStyle(V2ButtonStyle(.quiet)).controlSize(.small)
                .task(id: selectable ? page : nil) {
                    pageText = nil
                    if selectable {
                        let text = await file.pageText(page)
                        if !Task.isCancelled { pageText = text }
                    }
                }
            if pages > 1 {
                HStack {
                    Button("Previous") { page -= 1 }.disabled(page == 0)
                    Text("\(page + 1) of \(pages)")
                    Button("Next") { page += 1 }.disabled(page + 1 >= pages)
                }
            }
        }.frame(maxWidth: .infinity, maxHeight: .infinity)
            .task(id: page) {
                loading = true
                if file.kind == "pdf" {
                    let result = await file.renderPage(page)
                    guard !Task.isCancelled else { return }
                    image = result?.image
                    if let result { pages = result.pages }
                } else {
                    let thumbnail = await file.rasterThumbnail()
                    guard !Task.isCancelled else { return }
                    image = thumbnail
                }
                loading = false
            }
    }
}
