import AgenticKit
import HubWeb
import SwiftUI

extension Profile {
    var connectionName: String { origin?.browserOnly == true ? "Dev Tunnel" : mode.rawValue }
    var connectionTitle: String { origin?.browserOnly == true ? "Connect · \((tunnelProvider ?? .entra).name)" : mode.connectTitle }
}

@Observable @MainActor
final class ProfileForm {
    let id: UUID
    var name: String
    var address: String
    var mode: Profile.Mode
    var provider: TunnelProvider

    init(_ profile: Profile) {
        id = profile.id
        name = profile.name
        address = profile.address?.absoluteString ?? ""
        mode = profile.mode
        provider = profile.tunnelProvider ?? .entra
    }

    func dirty(_ active: Profile) -> Bool {
        id != active.id || name != active.name || address != (active.address?.absoluteString ?? "") ||
        mode != active.mode || provider != (active.tunnelProvider ?? .entra)
    }

    func edited(_ active: Profile) throws -> Profile {
        guard id == active.id else { throw ProfileError.stale }
        var next = active
        next.name = name
        next.mode = mode
        try next.setAddress(address)
        next.tunnelProvider = next.origin?.tunnel != nil ? provider : nil
        return next
    }
}

struct ProfileStrip: View {
    let desk: Desk
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let profiles = desk.session.items
        let active = desk.profile.id
        let ticket = desk.session.ticket
        let p = Palette(scheme)
        GeometryReader { bounds in
            let share = (bounds.size.width - 4) / CGFloat(max(1, profiles.count)) - 4
            let width = max(profiles.count > 2 ? 144 : 92, share)
            ScrollViewReader { reader in
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 4) {
                        ForEach(profiles.enumerated(), id: \.element.id) { index, item in
                            let selected = item.id == active
                            let keys = index < 9 ? "⌥⌘\(index + 1)" : ""
                            Button {
                                desk.chooseProfile(item.id, from: ticket)
                            } label: {
                                HStack(spacing: 5) {
                                    if selected {
                                        Image(systemName: "checkmark").font(.caption.weight(.bold)).foregroundStyle(p.green)
                                    }
                                    Text(verbatim: item.name).font(.system(size: 12.5, weight: selected ? .semibold : .medium))
                                        .lineLimit(1).minimumScaleFactor(0.9).truncationMode(.middle)
                                    if width >= 125 && !keys.isEmpty {
                                        Text(keys).font(.caption2).foregroundStyle(p.muted).fixedSize()
                                    }
                                }.padding(.horizontal, 6).frame(width: width, height: 30)
                                    .foregroundStyle(selected ? p.text : p.strongText)
                                    .background(selected ? p.soft : .clear, in: RoundedRectangle(cornerRadius: 7))
                                    .contentShape(Rectangle())
                            }.buttonStyle(.plain).accessibilityLabel("Profile: \(item.name)")
                                .accessibilityAddTraits(selected ? .isSelected : [])
                                .help(keys.isEmpty ? item.name : "\(item.name) · \(keys)")
                                .sampleFrame("profileSlot\(index + 1)").id(item.id)
                        }
                    }.padding(4)
                }
                .onChange(of: active, initial: true) { reader.scrollTo(active, anchor: .center) }
                .onChange(of: bounds.size.width) { reader.scrollTo(active, anchor: .center) }
            }
        }.frame(height: 38)
            .background(p.page, in: RoundedRectangle(cornerRadius: 10))
            .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(p.line).allowsHitTesting(false))
            .disabled(desk.session.storageError != nil)
            .accessibilityElement(children: .contain).accessibilityLabel("Profiles")
    }
}

struct ProfilePicker: View {
    let desk: Desk
    var compact = false
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var expanded = false

    var body: some View {
        let p = Palette(scheme)
        let current = desk.profile
        let ticket = desk.session.ticket
        Button { expanded.toggle() } label: {
            HStack(spacing: 9) {
                Text(String(current.name.prefix(1)).uppercased()).font(.system(size: 13, weight: .bold, design: .rounded))
                    .foregroundStyle(p.contrast).frame(width: 28, height: 28)
                    .background(p.accent, in: RoundedRectangle(cornerRadius: 8))
                if !compact {
                    VStack(alignment: .leading, spacing: 1) {
                        Text("PROFILE").font(.system(size: 9, weight: .semibold)).tracking(0.7).foregroundStyle(p.muted)
                        Text(verbatim: current.name).font(.headline).foregroundStyle(p.text).lineLimit(1).truncationMode(.middle)
                    }
                    Spacer(minLength: 5)
                    Image(systemName: "chevron.up.chevron.down").font(.caption).foregroundStyle(p.muted)
                }
            }.padding(compact ? 0 : 8).background(p.raised.opacity(0.85), in: RoundedRectangle(cornerRadius: 11))
                .contentShape(Rectangle())
        }.buttonStyle(.plain)
            .disabled(desk.session.storageError != nil)
            .accessibilityLabel("Profile: \(current.name). Switch profile.")
            .help("Switch profile · \(current.name)")
            .popover(isPresented: $expanded, arrowEdge: compact ? .top : .bottom) {
                VStack(alignment: .leading, spacing: 10) {
                    Text("Switch profile").font(.headline)
                    ScrollView {
                        VStack(alignment: .leading, spacing: 5) {
                            ForEach(desk.session.items) { item in
                                Button {
                                    expanded = false
                                    desk.chooseProfile(item.id, from: ticket)
                                } label: {
                                    HStack {
                                        VStack(alignment: .leading, spacing: 3) {
                                            Text(verbatim: item.name).fontWeight(.medium)
                                            Text(item.address.map { "\($0.absoluteString) · \(item.connectionName)" } ?? "No saved hub")
                                                .font(.caption).foregroundStyle(.secondary)
                                        }.fixedSize(horizontal: false, vertical: true)
                                        Spacer()
                                        if item.id == current.id { Image(systemName: "checkmark").foregroundStyle(p.green) }
                                    }.padding(8).background(item.id == current.id ? p.green.opacity(0.13) : .clear,
                                                            in: RoundedRectangle(cornerRadius: 8)).contentShape(Rectangle())
                                }.buttonStyle(.plain)
                            }
                        }
                    }.frame(idealHeight: min(CGFloat(desk.session.items.count) * 74, 220), maxHeight: 220)
                        .scrollBounceBehavior(.basedOnSize)
                    Divider()
                    if current.address != nil {
                        Button("Connect · \(current.connectionName)") {
                            expanded = false
                            desk.request(.connect, from: ticket)
                        }.disabled(desk.space.busy)
                    }
                    if desk.session.reconnecting || desk.session.suspendedLogin || desk.guided ||
                        desk.web != nil || desk.space.handoffOrigin != nil || desk.space.address != nil {
                        Button("Disconnect") { expanded = false; desk.request(.disconnect, from: ticket) }
                            .disabled(desk.space.busy)
                    }
                    if !desk.space.isSample {
                        Button("Try Offline Sample") { expanded = false; desk.request(.sample, from: ticket) }
                            .disabled(desk.space.busy)
                    }
                    Button("Manage profiles", systemImage: "gearshape") {
                        expanded = false
                        guard ticket == desk.session.ticket else { return }
                        desk.openPreferences("Profiles")
                    }
                }.buttonStyle(V2ButtonStyle(.quiet)).padding(14).frame(width: 320).v2Surface()
            }
            .onChange(of: ticket) { expanded = false }
    }
}

struct ProfileSettings<Additional: View>: View {
    let desk: Desk
    @Bindable var form: ProfileForm
    @ViewBuilder var additional: () -> Additional
    @Environment(\.v2Scheme) private var scheme
    @LocalState private var adding = false
    @LocalState private var name = ""
    @FocusState private var naming: Bool
    private var p: Palette { Palette(scheme) }

    var body: some View {
        let profile = desk.profile
        let ticket = desk.session.ticket
        let space = desk.space
        return VStack(spacing: 0) {
            ScrollView {
                fields(profile, ticket: ticket, space: space)
                    .padding(.horizontal, 20).padding(.bottom, 20)
                    .frame(minWidth: 0, maxWidth: 880, alignment: .leading)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
                .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
                .clipped()
            Divider()
            HStack {
                if form.dirty(profile) {
                    Button("Revert") { desk.form = ProfileForm(profile) }
                    Button("Save") { save(connect: false, ticket: ticket) }
                }
                Spacer()
                Button(form.dirty(profile) ? "Save and Connect" : profile.connectionTitle) {
                    save(connect: true, ticket: ticket)
                }.buttonStyle(V2ButtonStyle(.primary)).disabled(form.address.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    .sampleFrame("saveProfile")
            }.padding(.horizontal, 20).padding(.vertical, 12)
                .background(p.page)
        }.disabled(space.busy || desk.session.storageError != nil)
            .preference(key: SettingsEdits.self, value: adding && !name.isEmpty)
    }

    private func fields(_ profile: Profile, ticket: ProfileSession.Ticket, space: Workspace) -> some View {
        let external = (try? Origin(form.address))?.browserOnly == true
        return VStack(alignment: .leading, spacing: 12) {
            V2Card(title: "Active profile", badge: "This Mac") {
                let items = desk.session.items
                let select = Binding(get: { profile.id }, set: { id in
                    if profile.id != id { desk.request(.pick(id), from: ticket) }
                })
                if items.count <= 3 && items.allSatisfy({ $0.name.count <= 15 }) {
                    V2Tabs(options: items.map(\.id), selection: select) { id in
                        items.first { $0.id == id }?.name ?? ""
                    }
                } else {
                    SettingsChoice(title: "Active profile", selection: select, options: items.map(\.id)) { id in
                        items.first { $0.id == id }?.name ?? ""
                    }
                }
                if adding {
                    HStack {
                        TextField("New profile name", text: $name).focused($naming)
                            .onSubmit { add(from: ticket) }
                            .onExitCommand { adding = false; name = "" }
                        Button("Cancel") { adding = false; name = "" }
                        Button("Add") { add(from: ticket) }
                            .buttonStyle(V2ButtonStyle(.primary))
                            .disabled(name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    }
                    Text("The new profile starts disconnected with its own settings.").font(.callout).foregroundStyle(p.muted)
                } else {
                    HStack { profileActions(ticket) }.controlSize(.small)
                }
                Text("Profiles keep Mac preferences separate. They don’t change your account on the hub.")
                    .font(.callout).foregroundStyle(p.muted).fixedSize(horizontal: false, vertical: true)
            }.id(SettingAnchor.top)
            V2Card(title: "Connection", badge: "Profile") {
                VStack(alignment: .leading, spacing: 6) {
                    Text("Name").font(.callout.weight(.medium))
                    TextField("Profile name", text: $form.name)
                }
                VStack(alignment: .leading, spacing: 6) {
                    Text("Hub address").font(.callout.weight(.medium))
                    HStack {
                        TextField("Hub origin", text: $form.address, prompt: Text("https://hub.example.com"), axis: .vertical)
                            .textFieldStyle(.plain).lineLimit(1...4).autocorrectionDisabled().textContentType(.URL)
                        if !form.address.isEmpty {
                            Button("Clear", systemImage: "xmark.circle.fill") { form.address = "" }
                                .buttonStyle(.plain).labelStyle(.iconOnly).help("Forget this address when saved")
                        }
                    }.v2Field().sampleFrame("profileAddress")
                }
                if external {
                    Text("Tunnel account").font(.callout.weight(.medium))
                    V2Tabs(options: TunnelProvider.allCases, selection: $form.provider) { $0.name }
                    Text("Connect uses the shared Dev Tunnels CLI account. When sign-in is needed, choose a browser. Changing providers can change the CLI’s shared login.")
                        .font(.callout).foregroundStyle(p.muted)
                } else {
                    V2Tabs(options: Profile.Mode.allCases, selection: $form.mode) { $0.rawValue }
                    Group {
                        switch form.mode {
                        case .native:
                            Text("Connect directly or choose a browser for Cloudflare Access. Private HTTP requires a LAN IPv4 address, port and confirmation on every connection.")
                        case .signedIn:
                            Text("Sign in here to your HTTPS gateway, then choose Use Native. An external browser can’t sign this private session in.")
                        case .web:
                            Text("Use the hub’s full website in an isolated private session instead of the native client.")
                        }
                    }.font(.callout).foregroundStyle(p.muted)
                }
            }
            additional()
            V2Card(title: "Current workspace") {
                Group {
                    if desk.session.reconnecting { Text("Reconnecting") }
                    else if desk.signIn?.choices != nil { Text("Dev Tunnel · Choose a browser") }
                    else if desk.guided { Text(desk.signInTask != nil ? "Dev Tunnel · Connecting" : "Dev Tunnel · Sign in") }
                    else if let web = desk.web { Text("\(web.isLogin ? "Sign In" : "Hub Web") · \(web.origin.url.absoluteString)") }
                    else if space.isSample { Label("Offline sample", systemImage: "shippingbox") }
                    else if let address = space.address {
                        Label("\(space.ready ? "Native" : space.refreshing ? "Connecting" : "Unavailable") · \(address.absoluteString)",
                              systemImage: space.ready ? "checkmark.circle" : "network.slash").foregroundStyle(p.strongText)
                    } else if desk.session.suspendedLogin { Text("Saved sign-in paused") }
                    else { Text("Disconnected") }
                }.fixedSize(horizontal: false, vertical: true)
                HStack {
                    if !space.isSample { Button("Try Sample") { desk.request(.sample, from: ticket) } }
                    if desk.session.reconnecting || desk.session.suspendedLogin || desk.guided || space.isSample ||
                        space.address != nil || space.webURL != nil || desk.web != nil {
                        Button("Disconnect") { desk.request(.disconnect, from: ticket) }
                            .sampleFrame("profileLast")
                    }
                }
                if let problem = space.error { Notice(text: problem) }
                if profile.origin?.tunnel != nil {
                    Button("Open Web App in Browser", action: desk.handoff)
                } else if space.webURL != nil || desk.web != nil {
                    ViewThatFits(in: .horizontal) {
                        HStack { webActions(ticket) }
                        VStack(alignment: .leading) { webActions(ticket) }
                    }
                }
            }
        }
    }

    @ViewBuilder private func profileActions(_ ticket: ProfileSession.Ticket) -> some View {
        Button("Add profile", systemImage: "plus") { adding = true; naming = true }
        Button("Remove", systemImage: "minus", role: .destructive) {
            desk.request(.remove, from: ticket)
        }.disabled(desk.session.items.count == 1)
    }

    @ViewBuilder private func webActions(_ ticket: ProfileSession.Ticket) -> some View {
        if desk.web == nil && !desk.space.signedIn {
            Button("Sign In for Native") { desk.request(.signIn, from: ticket) }
        }
        if desk.web == nil { Button("Open Hub Web") { desk.request(.openWeb, from: ticket) } }
        Button("Continue in Browser", action: desk.handoff)
    }

    private func save(connect: Bool, ticket: ProfileSession.Ticket) {
        do {
            let item = try form.edited(desk.profile)
            desk.request(.save(item, connect: connect), from: ticket)
        } catch { desk.showError(error) }
    }

    private func add(from ticket: ProfileSession.Ticket) {
        guard !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        desk.request(.add(name), from: ticket)
    }
}
