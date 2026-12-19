import SwiftUI
import AgenticKit

struct TunnelSignIn: View {
    let desk: Desk
    let tunnel: DevTunnel
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        let ticket = desk.session.ticket
        VStack(alignment: .leading, spacing: 12) {
            ProfilePicker(desk: desk).frame(maxWidth: 240)
            HStack {
                BrandTile(size: 40)
                Text("Private Dev Tunnel").font(.largeTitle.bold())
            }
            let details = VStack(alignment: .leading, spacing: 12) {
                Text(verbatim: tunnel.origin.url.absoluteString).font(.body.monospaced()).textSelection(.enabled)
                Text("Use \((desk.profile.tunnelProvider ?? .entra).name) with Microsoft’s Dev Tunnels CLI. If sign-in is needed, finish it in your default browser, then return here.")
                    .foregroundStyle(p.muted)
                if let error = desk.signInError { Notice(text: error) }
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
                    Button("Connect") { desk.connectTunnel() }.buttonStyle(V2ButtonStyle(.primary))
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
