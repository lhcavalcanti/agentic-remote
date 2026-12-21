import SwiftUI
import AgenticKit
import LoginKit

struct TunnelSignIn: View {
    let desk: Desk
    let tunnel: DevTunnel
    @Environment(\.colorScheme) private var scheme
    @State private var showingAccountHelp = false

    var body: some View {
        let p = Palette(scheme)
        let ticket = desk.session.ticket
        let provider = desk.profile.tunnelProvider ?? .entra
        VStack(alignment: .leading, spacing: 12) {
            ProfilePicker(desk: desk).frame(maxWidth: 240)
            HStack {
                BrandTile(size: 40)
                Text("Private Dev Tunnel").font(.largeTitle.bold())
            }
            let details = VStack(alignment: .leading, spacing: 12) {
                Text(verbatim: tunnel.origin.url.absoluteString).font(.body.monospaced()).textSelection(.enabled)
                Text("Use \(provider.name) with Microsoft’s Dev Tunnels CLI. If sign-in is needed, finish it in your default browser, then return here.")
                    .foregroundStyle(p.muted)
                if let error = desk.signInError {
                    Notice(text: error.localizedDescription)
                    if error.offersAccountRetry {
                        Text("To switch accounts, sign in again and choose a different \(provider.name) account if prompted. The CLI shares its sign-in across profiles on this Mac.")
                        Button("Sign In Again with \(provider.name)…") {
                            desk.connectTunnel(from: ticket, chooseAccount: true)
                        }
                        DisclosureGroup("Still using the same account?", isExpanded: $showingAccountHelp) {
                            VStack(alignment: .leading, spacing: 6) {
                                Text("Switch accounts in your default browser. To clear your shared CLI sign-in, run this in Terminal, then choose Connect. This won’t clear browser cookies.")
                                Text(verbatim: "/opt/homebrew/bin/devtunnel user logout")
                                    .font(.body.monospaced()).textSelection(.enabled)
                            }.frame(maxWidth: .infinity, alignment: .leading)
                        }
                    }
                }
            }.frame(maxWidth: .infinity, alignment: .leading).fixedSize(horizontal: false, vertical: true)
            ViewThatFits(in: .vertical) {
                details
                ScrollView { details }
            }
            HStack {
                Button("Cancel") { desk.request(.disconnect, from: ticket) }.keyboardShortcut(.cancelAction)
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
            .frame(maxWidth: .infinity, maxHeight: .infinity).background(p.page)
            .v2Surface().navigationTitle("Connect · \(desk.profile.name)")
    }
}
