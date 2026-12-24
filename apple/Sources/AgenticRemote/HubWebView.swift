import SwiftUI
import WebKit
import HubWeb

struct HubWebView: View {
    let desk: Desk
    let web: WebWorkspace

    var body: some View {
        let ticket = desk.session.ticket
        GeometryReader { bounds in
            let header = bounds.size.width < 780
                ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8))
                : AnyLayout(HStackLayout(spacing: 12))
            VStack(spacing: 0) {
                header {
                    HStack(spacing: 12) {
                        BrandTile(size: 30)
                        ProfilePicker(desk: desk).frame(maxWidth: 180)
                        VStack(alignment: .leading) {
                            Text(verbatim: web.current).font(.callout.monospaced()).textSelection(.enabled)
                                .lineLimit(2).truncationMode(.middle).help(web.current)
                            Text(web.isLogin ? "Native sign-in · Private session" : "Hub Web · Private web session")
                                .font(.caption).foregroundStyle(.secondary)
                        }.frame(maxWidth: .infinity, alignment: .leading)
                        if web.loading { ProgressView().controlSize(.small) }
                    }
                    HStack {
                        if web.isLogin {
                            Button("Check Sign-In") { web.start() }.disabled(web.loading || web.pending != nil)
                        } else { Button("Return to Hub") { web.start() } }
                        Button("Open in Browser", action: desk.handoff)
                        Button("Disconnect") { desk.request(.disconnect, from: ticket) }
                    }.fixedSize()
                }.padding(12)
                Divider()
                if let error = web.error { FluidNotice(text: error).padding(8) }
                if web.canContinue {
                    VStack(spacing: 12) {
                        Label("Hub verified", systemImage: "checkmark.shield").font(.title2.bold())
                        Text("Continue to read sessions in the native app. Disconnecting clears this private sign-in.")
                            .multilineTextAlignment(.center)
                        Button("Use Native") { desk.finishSignIn(web, from: ticket) }.buttonStyle(V2ButtonStyle(.primary))
                    }.padding().frame(maxWidth: 500, maxHeight: .infinity)
                } else {
                    if web.isLogin && web.pending == nil {
                        Text("Sign in here for native access. An external browser signs in only to the web app. Confirm only providers you recognize.")
                            .font(.callout).padding(10)
                    }
                    Page(web: web).id(ObjectIdentifier(web))
                        .frame(minWidth: 0, maxWidth: .infinity, minHeight: 0, maxHeight: .infinity)
                        .disabled(web.pending != nil).allowsHitTesting(web.pending == nil)
                        .accessibilityHidden(web.pending != nil)
                        .overlay { if let site = web.pending { siteConfirmation(site) } }
                }
            }
        }
        .v2Surface().navigationTitle("\(desk.profile.name) · \(web.isLogin ? "Sign In" : "Hub Web")")
        .navigationSubtitle(web.current)
    }

    private func siteConfirmation(_ site: String) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            ScrollView {
                VStack(alignment: .leading, spacing: 10) {
                    Text("Continue to another website?").font(.headline)
                    Text(verbatim: site).font(.body.monospaced()).textSelection(.enabled)
                    Text("Continue only if you recognize this sign-in provider. This may send the current web request to that site.")
                }.frame(maxWidth: .infinity, alignment: .leading)
            }.scrollBounceBehavior(.basedOnSize)
            HStack {
                Button("Cancel") { web.respond(allow: false) }.keyboardShortcut(.cancelAction)
                Button("Continue to Site") { web.respond(allow: true) }
            }
        }.padding().frame(maxWidth: 680).frame(maxWidth: .infinity)
            .background(.orange.opacity(0.12)).background(.background)
    }
}

private struct Page: NSViewRepresentable {
    let web: WebWorkspace
    func makeNSView(context: Context) -> WKWebView { web.view }
    func updateNSView(_ view: WKWebView, context: Context) {}
}
