import SwiftUI
import AgenticKit
import LoginKit

struct TunnelSignIn: View {
    let desk: Desk
    let tunnel: DevTunnel
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let ticket = desk.session.ticket
        ZStack {
            if let login = desk.signIn, login.choices != nil || login.browser != nil {
                LoginBrowserPicker(login: login) { desk.cancelSignIn(login) }
            } else {
                guide
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity).background(Palette(scheme).page)
        .v2Surface().navigationTitle("Connect · \(desk.profile.name)")
        .onDisappear {
            if ticket == desk.session.ticket, let login = desk.signIn { desk.cancelSignIn(login) }
        }
    }

    private var guide: some View {
        let p = Palette(scheme)
        let ticket = desk.session.ticket
        let provider = desk.profile.tunnelProvider ?? .entra
        return VStack(alignment: .leading, spacing: 12) {
            ProfilePicker(desk: desk).frame(maxWidth: 240)
            HStack {
                BrandTile(size: 40)
                Text("Private Dev Tunnel").font(.largeTitle.bold())
            }
            let details = VStack(alignment: .leading, spacing: 12) {
                Text(verbatim: tunnel.origin.url.absoluteString).font(.body.monospaced()).textSelection(.enabled)
                Text("Connect with \(provider.name). If you need to sign in, choose a browser to continue.")
                    .foregroundStyle(p.muted)
                if desk.signInTask == nil, let error = desk.signInError {
                    Notice(text: error.localizedDescription)
                    if error.offersAccountRetry {
                        Text("To switch accounts, sign in again and choose a different \(provider.name) account if prompted. The CLI shares its sign-in across profiles on this Mac.")
                        Button("Sign In Again with \(provider.name)…") {
                            desk.connectTunnel(from: ticket, chooseAccount: true)
                        }
                    }
                }
            }.frame(maxWidth: .infinity, alignment: .leading).fixedSize(horizontal: false, vertical: true)
            ViewThatFits(in: .vertical) {
                details
                ScrollView { details }
            }
            HStack {
                let login = desk.signIn
                Button("Cancel") {
                    if let login { desk.cancelSignIn(login) }
                    else { desk.request(.dismissGuide, from: ticket) }
                }.keyboardShortcut(.cancelAction)
                Button("Account Settings") { desk.openPreferences("Profiles") }
                Spacer()
                if desk.signInTask != nil {
                    ProgressView().controlSize(.small)
                    Text("Connecting…")
                } else {
                    Button("Connect") { desk.connectTunnel(from: ticket) }.buttonStyle(V2ButtonStyle(.primary))
                }
            }.controlSize(.large)
            Divider()
            Button(desk.edge == nil ? "Open Web App" : "Open Web App in Edge",
                   systemImage: "arrow.up.right.square", action: desk.handoff).buttonStyle(.link)
        }.padding(20).frame(maxWidth: 620).background(p.panel, in: RoundedRectangle(cornerRadius: 20))
    }
}

struct LoginBrowserPicker: View {
    let login: BrowserLogin
    let cancel: () -> Void
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 10) {
                BrandTile(size: 34)
                Text("Sign in with \(login.provider.name)").font(.title2.bold())
            }
            if let choices = login.choices {
                let options = VStack(alignment: .leading, spacing: 9) {
                    if let problem = login.problem { Notice(text: problem.localizedDescription) }
                    if let handler = choices.standard {
                        Text("Standard sign-in").font(.headline)
                        row(.standard(handler))
                        Text("The Dev Tunnels CLI controls which browser opens. No device code needed.")
                            .foregroundStyle(p.muted).fixedSize(horizontal: false, vertical: true)
                        if !choices.installed.isEmpty { Divider().padding(.vertical, 3) }
                    }
                    if choices.installed.isEmpty && choices.standard == nil {
                        Notice(text: "No supported browser is available. Install a browser, then try again.")
                    } else if !choices.installed.isEmpty {
                        Text("Choose a browser").font(.headline)
                        Text("Enter the one-time device code shown here in the browser you choose.")
                            .foregroundStyle(p.muted).fixedSize(horizontal: false, vertical: true)
                        ForEach(choices.installed) { app in row(.device(app)) }
                    }
                }.fixedSize(horizontal: false, vertical: true)
                ViewThatFits(in: .vertical) {
                    options
                    ScrollView { options.padding(3) }
                }
            } else if let browser = login.browser {
                if let code = login.code {
                    Text("Enter this code in \(browser.name) at \(login.provider.verificationPage.host() ?? "").")
                    Text(verbatim: code).font(.system(.largeTitle, design: .monospaced).bold())
                        .textSelection(.enabled).foregroundStyle(p.green).privacySensitive()
                    Text("Don’t share this code. Return here after signing in.").foregroundStyle(p.muted)
                } else {
                    Text("Getting a one-time code for \(browser.name)…")
                }
            }
            HStack {
                if login.browser != nil { ProgressView().controlSize(.small) }
                Spacer()
                Button("Cancel", action: cancel).keyboardShortcut(.cancelAction)
            }
        }
        .padding(22).frame(maxWidth: 440).v2Surface()
        .clipShape(RoundedRectangle(cornerRadius: 18)).padding(12)
    }

    private func row(_ choice: LoginChoice) -> some View {
        Button { login.choose(choice) } label: {
            HStack(spacing: 10) {
                switch choice {
                case .standard:
                    Image(systemName: "globe").font(.title2)
                        .frame(width: 28, height: 28).accessibilityHidden(true)
                    Text("Use default browser")
                case .device(let app):
                    BrowserLabel(app: app)
                }
                Spacer()
                Image(systemName: "arrow.up.right").foregroundStyle(Palette(scheme).green).accessibilityHidden(true)
            }.padding(.vertical, 6)
        }.controlSize(.large)
    }
}

private struct BrowserLabel: View {
    let app: LoginBrowser

    var body: some View {
        Image(nsImage: NSWorkspace.shared.icon(forFile: app.url.path)).resizable()
            .frame(width: 28, height: 28).accessibilityHidden(true)
        Text(verbatim: app.name)
    }
}

struct AccessSignIn: View {
    let origin: String
    let installed: [LoginBrowser]
    let selected: LoginBrowser?
    let choose: (LoginBrowser) -> Void
    let cancel: () -> Void
    @Environment(\.v2Scheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                BrandTile(size: 34)
                Text("Cloudflare Access").font(.title2.bold())
            }
            Text(verbatim: origin).textSelection(.enabled).foregroundStyle(p.muted)
            if let selected {
                ProgressView("Finish signing in with \(selected.name), then return here.")
            } else {
                Text("Choose a browser to sign in and return to Sessions.")
                ScrollView {
                    VStack(spacing: 9) {
                        ForEach(installed) { app in
                            Button { choose(app) } label: {
                                HStack(spacing: 10) {
                                    BrowserLabel(app: app)
                                    Spacer()
                                    Image(systemName: "arrow.up.right").foregroundStyle(p.green).accessibilityHidden(true)
                                }.padding(.vertical, 6)
                            }.controlSize(.large)
                        }
                    }.padding(3)
                }.frame(maxHeight: CGFloat(installed.count) * 60)
            }
            HStack {
                Spacer()
                Button("Cancel", action: cancel).keyboardShortcut(.cancelAction)
            }
        }
        .padding(22).frame(maxWidth: 440).v2Surface()
        .clipShape(RoundedRectangle(cornerRadius: 18)).padding(12)
        .frame(maxWidth: .infinity, maxHeight: .infinity).background(p.page)
    }
}
