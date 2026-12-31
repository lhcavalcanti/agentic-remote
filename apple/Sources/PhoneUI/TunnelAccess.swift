#if os(iOS)
import AgenticKit
import SwiftUI

struct TunnelAccess: View {
    let phone: PhoneModel
    let entry: PhoneModel.TunnelEntry
    let pairing: PhonePairing
    let settings: Bool
    @PhoneState private var anchor = LoginAnchor.Reference()
    @PhoneState private var reading = false
    @PhoneState private var showingPairing = false
    @PhoneState private var issue: String?
    @PhoneState private var moreOptions = false
    @Theme private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let issue { Notice(text: issue) }
            Button(action: login) {
                ActionLabel(title: phone.tunnelSignInTitle, symbol: "person.badge.key", primary: true)
            }
            .background(LoginAnchor(reference: anchor))
            DisclosureGroup("More options", isExpanded: $moreOptions) {
                BrowserLink(phone: phone, title: "Open web")
                Button { showingPairing = true } label: {
                    Label("Device pairing", systemImage: "key").frame(minHeight: 44)
                }
                Toggle("Remember this iPhone", isOn: Binding(
                    get: { phone.remembersTunnel }, set: { value in
                        guard entry == phone.tunnelEntry else { return }
                        phone.rememberTunnel(value)
                    }))
                Text("Reuse this sign-in until it expires or is refused. Turn off to limit reuse to one hour after sign-in.")
                    .font(.footnote).foregroundStyle(theme.muted)
            }
        }
        .disabled(reading || phone.space.busy || phone.confirmingChange)
        .sheet(isPresented: $showingPairing) {
            PairingSheet(phone: phone, entry: entry, pairing: pairing)
        }
        .onChange(of: phone.tunnelEntry) { showingPairing = false }
    }

    private func login() {
        guard !reading, !phone.loggingIn, entry == phone.tunnelEntry else { return }
        reading = true
        issue = nil
        Task {
            defer { reading = false }
            do {
                let keys = try await pairing.load()
                guard entry == phone.tunnelEntry, !phone.confirmingChange, !phone.loggingIn, !phone.space.busy else { return }
                guard let keys else { showingPairing = true; return }
                guard let window = anchor.view?.window, window.isKeyWindow else { throw PhoneSystemBrowser.Unavailable() }
                let browser = PhoneSystemBrowser(anchor: window, origin: pairing.origin)
                await phone.login(device: keys.device, issuer: keys.issuer, browser: browser)
            } catch { issue = error.localizedDescription }
        }
    }
}

private struct PairingSheet: View {
    private struct PublicKeys: Equatable {
        let device: String
        let issuer: String

        init(_ keys: PhonePairing.Keys) {
            device = PhoneLoginKeys.encode(keys.device.publicKey)
            issuer = keys.issuer
        }
    }

    let phone: PhoneModel
    let entry: PhoneModel.TunnelEntry
    let pairing: PhonePairing
    @PhoneState private var saved: PublicKeys?
    @PhoneState private var pending: PhonePairing.DeviceKey?
    @PhoneState private var issuer = ""
    @PhoneState private var verified = false
    @PhoneState private var working = true
    @PhoneState private var unreadable = false
    @PhoneState private var issue: String?
    @PhoneState private var discarding = false
    @PhoneState private var forgetting = false
    @Environment(\.dismiss) private var dismiss
    @Theme private var theme

    private var current: Bool {
        entry == phone.tunnelEntry && !phone.loggingIn && !phone.confirmingChange && !phone.space.busy
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    SourceTag(phone: phone)
                    Text(verbatim: pairing.origin.absoluteString).font(.callout.monospaced())
                    if let issue { Notice(text: issue) }
                    if working {
                        ProgressView("Checking device pairing…")
                    } else if let saved {
                        Label("Paired on this iPhone", systemImage: "checkmark.shield").font(.headline)
                        publicKey("iPhone public key", saved.device)
                        publicKey("Trusted issuer public key", saved.issuer)
                        Text("Choose Login to connect. To change the trusted issuer, forget this pairing first.")
                    } else if !unreadable {
                        enrollment
                    }
                    if !working && PhonePairing.supported && (saved != nil || unreadable) {
                        Button("Forget pairing", role: .destructive) { forgetting = true }
                            .frame(minHeight: 44)
                            .alert("Forget this pairing?", isPresented: $forgetting) {
                                Button("Forget pairing", role: .destructive, action: forget)
                                Button("Cancel", role: .cancel) {}
                            } message: {
                                Text("This deletes the device key and trusted issuer for this tunnel and profile. Remove the iPhone public key on Linux too.")
                            }
                    }
                }
                .disabled(!current)
                .frame(maxWidth: .infinity, alignment: .leading).padding(20)
            }
            .scrollDismissesKeyboard(.interactively)
            .background(theme.page).navigationTitle("Device pairing").navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(pending == nil ? "Close" : "Cancel") {
                        if pending == nil { dismiss() } else { discarding = true }
                    }.disabled(working)
                }
            }
            .alert("Discard this device key?", isPresented: $discarding) {
                Button("Discard key", role: .destructive) { pending = nil; dismiss() }
                Button("Keep pairing", role: .cancel) {}
            } message: {
                Text("The key won’t be saved. If you already registered its public key on Linux, remove it there too.")
            }
        }
        .interactiveDismissDisabled(working || pending != nil)
        .task {
            defer { working = false }
            do { saved = try await pairing.load().map(PublicKeys.init) }
            catch { unreadable = true; issue = error.localizedDescription }
        }
        .onDisappear { pending = nil }
    }

    private func publicKey(_ label: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(label).font(.headline)
            Text(verbatim: text).font(.callout.monospaced()).textSelection(.enabled)
                .fixedSize(horizontal: false, vertical: true)
        }.modifier(Panel())
    }

    @ViewBuilder private var enrollment: some View {
        Text("Pair this iPhone before your first login. Exchange only public keys directly with your trusted Linux operator, outside the tunnel.")
        if let pending {
            let device = PhoneLoginKeys.encode(pending.publicKey)
            publicKey("iPhone public key", device)
            Text("Select and copy this public key for the operator to register for this exact tunnel.")
                .font(.callout).foregroundStyle(theme.muted)
            Text("Issuer public key").font(.headline)
            TextField("87-character public key", text: $issuer, axis: .vertical)
                .font(.body.monospaced()).autocorrectionDisabled().textInputAutocapitalization(.never)
                .keyboardType(.asciiCapable).accessibilityLabel("Issuer public key").modifier(Panel())
                .onChange(of: issuer) { verified = false }
            let valid = PhonePairing.validIssuer(issuer) && issuer != device
            if !issuer.isEmpty && !valid { Notice(text: PhonePairing.Failure.invalidIssuer.localizedDescription) }
            Toggle("I verified this issuer key with the operator, not a web page.", isOn: $verified)
                .disabled(!valid)
            Button { save(pending) } label: {
                ActionLabel(title: "Save pairing", symbol: "checkmark.shield", primary: true)
            }.disabled(!valid || !verified).opacity(valid && verified ? 1 : 0.5)
        } else {
            Button(action: generate) {
                ActionLabel(title: "Create device key", symbol: "key", primary: true)
            }
            Text("The private key stays in this iPhone’s Secure Enclave. Never enter a password, token or private key here.")
                .font(.callout).foregroundStyle(theme.muted)
        }
    }

    private func generate() {
        perform { pending = try await PhonePairing.makeDeviceKey() }
    }

    private func save(_ device: PhonePairing.DeviceKey) {
        guard verified else { return }
        let keys = PhonePairing.Keys(device: device, issuer: issuer)
        perform {
            try await phone.changePairing(entry, changed: saved != PublicKeys(keys)) {
                try await pairing.save(keys)
                saved = PublicKeys(keys)
                pending = nil
            }
        }
    }

    private func forget() {
        perform {
            phone.cancelLogin()
            try await phone.changePairing(entry, changed: true) { try await pairing.forget() }
            dismiss()
        }
    }

    private func perform(_ action: @escaping @MainActor () async throws -> Void) {
        guard !working, current else { return }
        working = true
        issue = nil
        Task {
            defer { working = false }
            guard current else { return }
            do { try await action() }
            catch { issue = error.localizedDescription }
        }
    }
}
#endif
