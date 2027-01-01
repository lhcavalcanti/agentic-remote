#if os(iOS)
import AgenticKit
import SwiftUI

struct TunnelAccess: View {
    let phone: PhoneModel
    let entry: PhoneModel.TunnelEntry
    let pairing: PhonePairing
    let compact: Bool
    @PhoneState private var anchor = LoginAnchor.Reference()
    @PhoneState private var reading = false
    @PhoneState private var showingPairing = false
    @PhoneState private var issue: String?
    @PhoneState private var details = false
    @PhoneState private var openWeb = false
    @PhoneState private var enrollment: PhoneEnrollmentLaunch?
    @Theme private var theme

    var body: some View {
        Group {
            if compact, let updated = phone.space.lastRefresh {
                resumeRow(updated)
                    .sheet(isPresented: $details, onDismiss: {
                        guard openWeb else { return }
                        openWeb = false
                        if phone.tunnelEntry == entry { phone.openSafari() }
                    }) { connectionDetails(updated) }
            } else {
                VStack(alignment: .leading, spacing: 12) {
                    if let issue { Notice(text: issue) }
                    if phone.needsHubOwner { BrowserLink(phone: phone, title: "Open web", primary: true) }
                    signIn
                    TunnelOptions(phone: phone, entry: entry, pairing: pairing, openWeb: phone.openSafari)
                }
                .disabled(reading || phone.space.busy || phone.confirmingChange)
            }
        }
        .sheet(isPresented: $showingPairing, onDismiss: {
            guard let next = enrollment else { return }
            enrollment = nil
            Task {
                do { try await next.signIn(phone: phone, entry: entry, anchor: anchor) }
                catch { if phone.tunnelEntry == entry { issue = error.localizedDescription } }
            }
        }) {
            PairingSheet(phone: phone, entry: entry, pairing: pairing) { next in
                enrollment = next
                showingPairing = false
            }
        }
        .onChange(of: phone.tunnelEntry) {
            showingPairing = false
            details = false
        }
    }

    private var signIn: some View {
        Button(action: login) {
            if compact {
                Text("Sign in").font(.subheadline.weight(.semibold)).foregroundStyle(theme.accent)
                    .padding(.horizontal, 12).frame(minWidth: 44, minHeight: 44)
            } else {
                ActionLabel(title: phone.tunnelSignInTitle, symbol: "person.badge.key", primary: !phone.needsHubOwner)
            }
        }
        .background(LoginAnchor(reference: anchor))
        .disabled(reading || phone.space.busy || phone.confirmingChange)
    }

    private func resumeRow(_ updated: Date) -> some View {
        let time = updated.formatted(date: Calendar.current.isDateInToday(updated) ? .omitted : .abbreviated,
                                     time: .shortened)
        let delivery = phone.deliveryWarning != nil
        let title = phone.tunnelNoticeTitle
        return HStack(spacing: 0) {
            Button { details = true } label: {
                HStack(spacing: 7) {
                    Image(systemName: delivery ? "exclamationmark.triangle.fill" : "person.badge.clock")
                        .foregroundStyle(theme.amber)
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 6) {
                            Text(title).fontWeight(.semibold).fixedSize()
                            Spacer(minLength: 0)
                            Text("As of \(time)").fixedSize()
                        }
                        VStack(alignment: .leading, spacing: 2) {
                            Text(title).fontWeight(.semibold)
                            Text("As of \(time)")
                        }.frame(maxWidth: .infinity, alignment: .leading)
                    }
                    Image(systemName: "chevron.right").font(.caption2.weight(.semibold))
                }
                .font(.caption).foregroundStyle(theme.muted)
                .padding(.horizontal, 10).frame(minHeight: 44).contentShape(Rectangle())
            }
            .accessibilityIdentifier("connection-status")
            .accessibilityLabel(delivery ? "\(title). Check delivery." : title)
            .accessibilityValue("As of \(time)")
            .accessibilityHint("Shows connection details and more options")
            if phone.space.origin == nil {
                Rectangle().fill(theme.line).frame(width: 1, height: 18)
                if phone.loggingIn {
                    Button("Cancel", action: phone.cancelLogin).padding(.horizontal, 10).frame(minHeight: 44)
                } else {
                    signIn.fixedSize(horizontal: true, vertical: false)
                }
            }
        }
        .background(theme.raised.opacity(0.5), in: RoundedRectangle(cornerRadius: 10))
    }

    private func connectionDetails(_ updated: Date) -> some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    if let error = phone.space.error { Notice(text: error) }
                    if let issue = issue ?? phone.issue { Notice(text: issue).textSelection(.enabled) }
                    if phone.needsHubOwner {
                        Button(action: leaveForWeb) { ActionLabel(title: "Open web", symbol: "safari", primary: true) }
                        Text("Open web stays in Safari. It doesn’t sign in to native Sessions.")
                            .font(.footnote).foregroundStyle(theme.muted)
                    }
                    Text(phone.space.origin == nil ? "Showing saved content. It may be out of date." :
                            "Your current sign-in is retained. Sign in only when it expires or is refused.")
                    Text("Last successful update: " + updated.formatted(date: .abbreviated, time: .standard))
                        .font(.footnote).foregroundStyle(theme.muted)
                    if phone.space.origin == nil {
                        TunnelOptions(phone: phone, entry: entry, pairing: pairing, openWeb: leaveForWeb)
                        .disabled(reading || phone.loggingIn || phone.space.busy || phone.confirmingChange)
                    } else {
                        RememberTunnel(phone: phone, visit: phone.visit)
                    }
                }.frame(maxWidth: .infinity, alignment: .leading).padding(20)
            }
            .background(theme.page).foregroundStyle(theme.ink)
            .navigationTitle("Connection details").navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Done") { details = false } }
        }
        .tint(theme.accent)
    }

    /// Safari opens once the sheet is gone.
    private func leaveForWeb() {
        openWeb = true
        details = false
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
                await phone.login(device: keys.device, issuer: keys.issuer, browser: browser, resumeInPlace: compact)
                if compact, phone.tunnelEntry == entry, phone.current.problem != nil { details = true }
            } catch {
                guard phone.tunnelEntry == entry else { return }
                issue = error.localizedDescription
                if compact { details = true }
            }
        }
    }
}

private struct TunnelOptions: View {
    let phone: PhoneModel
    let entry: PhoneModel.TunnelEntry
    let pairing: PhonePairing
    let openWeb: () -> Void
    @PhoneState private var expanded = false
    @PhoneState private var showingPairing = false
    @PhoneState private var enrollment: PhoneEnrollmentLaunch?
    @PhoneState private var anchor = LoginAnchor.Reference()
    @PhoneState private var issue: String?
    @Theme private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if let issue { Notice(text: issue) }
            Button { expanded.toggle() } label: {
                HStack {
                    Text("More options")
                    Spacer()
                    Image(systemName: expanded ? "chevron.up" : "chevron.down").accessibilityHidden(true)
                }.frame(minHeight: 44).contentShape(Rectangle())
            }
            .foregroundStyle(theme.accent)
            .accessibilityValue(expanded ? "Expanded" : "Collapsed")
            if expanded {
                if !phone.needsHubOwner {
                    Button { if entry == phone.tunnelEntry { openWeb() } } label: {
                        ActionLabel(title: "Open web", symbol: "safari")
                    }
                }
                Button { showingPairing = true } label: {
                    Label("Device pairing", systemImage: "key").frame(minHeight: 44)
                }
                .background(LoginAnchor(reference: anchor))
                .sheet(isPresented: $showingPairing, onDismiss: {
                    guard let next = enrollment else { return }
                    enrollment = nil
                    Task {
                        do { try await next.signIn(phone: phone, entry: entry, anchor: anchor) }
                        catch { if phone.tunnelEntry == entry { issue = error.localizedDescription } }
                    }
                }) {
                    PairingSheet(phone: phone, entry: entry, pairing: pairing) { next in
                        enrollment = next
                        showingPairing = false
                    }
                }
                RememberTunnel(phone: phone, visit: phone.visit)
            }
        }
    }
}

struct RememberTunnel: View {
    let phone: PhoneModel
    let visit: UUID
    @Theme private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Toggle("Remember this iPhone", isOn: Binding(
                get: { phone.remembersTunnel },
                set: { if phone.visit == visit { phone.rememberTunnel($0) } }
            ))
            Text("Reuse this sign-in until it expires. Turn off to limit reuse to one hour after sign-in.")
                .font(.footnote).foregroundStyle(theme.muted)
                .multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading)
        }.padding(.trailing, 4)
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
    let ready: (PhoneEnrollmentLaunch) -> Void
    @PhoneState private var saved: PublicKeys?
    @PhoneState private var pending: PhonePairing.DeviceKey?
    @PhoneState private var issuer = ""
    @PhoneState private var verified = false
    @PhoneState private var working = true
    @PhoneState private var unreadable = false
    @PhoneState private var issue: String?
    @PhoneState private var discarding = false
    @PhoneState private var forgetting = false
    @PhoneState private var scanning = false
    @PhoneState private var scanned: String?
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
                        Label("Device key saved on this iPhone", systemImage: "key").font(.headline)
                        publicKey("iPhone public key", saved.device)
                        publicKey("Trusted issuer public key", saved.issuer)
                        Text("Choose Connect to sign in. To change the trusted issuer, forget this pairing first.")
                        Button("Scan another pairing code") { scanning = true }.frame(minHeight: 44)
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
        .sheet(isPresented: $scanning, onDismiss: {
            guard let code = scanned else { return }
            scanned = nil
            scan(code)
        }) {
            PhoneQRCodeScanner { code in scanned = code; scanning = false }
        }
    }

    private func publicKey(_ label: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(label).font(.headline)
            Text(verbatim: text).font(.callout.monospaced()).textSelection(.enabled)
                .fixedSize(horizontal: false, vertical: true)
        }.modifier(Panel())
    }

    @ViewBuilder private var enrollment: some View {
        Button { scanning = true } label: {
            ActionLabel(title: "Scan pairing code", symbol: "qrcode.viewfinder", primary: true)
        }
        Text("Ask the hub owner to show a pairing code on that computer. Scan it, sign in, then confirm the matching code on the computer.")
            .font(.callout).foregroundStyle(theme.muted)
        DisclosureGroup("Pair with public keys") { manualEnrollment }
    }

    @ViewBuilder private var manualEnrollment: some View {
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

    private func scan(_ code: String) {
        perform {
            let invitation = try PhoneEnrollment(qr: code)
            guard invitation.origin.url == pairing.origin else { throw PhoneEnrollmentSession.Failure.pairingChanged }
            let existing = try await pairing.load()
            guard current else { throw ProfileError.stale }
            if let existing, existing.issuer != invitation.issuer { throw PhoneEnrollmentSession.Failure.issuerChanged }
            let keys: PhonePairing.Keys
            if let existing { keys = existing }
            else {
                keys = PhonePairing.Keys(device: try await PhonePairing.makeDeviceKey(), issuer: invitation.issuer)
                guard current else { throw ProfileError.stale }
                try await phone.changePairing(entry, changed: true) { try await pairing.save(keys) }
            }
            guard current else { throw ProfileError.stale }
            saved = PublicKeys(keys)
            pending = nil
            ready(PhoneEnrollmentLaunch(invitation: invitation, keys: keys))
            dismiss()
        }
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
