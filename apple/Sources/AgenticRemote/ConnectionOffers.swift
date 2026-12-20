import AgenticKit
import SwiftUI

struct ConnectionOffers: View {
    let desk: Desk
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let p = Palette(scheme)
        let ticket = desk.session.ticket
        let offers = desk.offers
        let additions = offers.filter { item in
            !desk.session.items.contains { $0.name.caseInsensitiveCompare(item.name) == .orderedSame }
        }
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 13) {
                BrandTile(size: 40)
                VStack(alignment: .leading, spacing: 3) {
                    Text("Add hub profiles").font(.largeTitle.bold())
                    Text("Review the addresses before saving. Nothing connects yet.").foregroundStyle(p.muted)
                }
            }
            ScrollView {
                VStack(spacing: 10) {
                    ForEach(offers) { offer in
                        let secure = offer.url.scheme == "https"
                        let external = (try? Origin(offer.url.absoluteString))?.browserOnly == true
                        let exists = !additions.contains { $0.id == offer.id }
                        VStack(alignment: .leading, spacing: 9) {
                            let name = Label(offer.name, systemImage: secure ? "lock.shield" : "network").font(.headline)
                            let status = Text(exists ? "Already saved · unchanged" : external ? "Dev Tunnel" : offer.mode.rawValue)
                                .font(.callout.weight(.semibold)).foregroundStyle(secure ? p.green : p.amber)
                            ViewThatFits(in: .horizontal) {
                                HStack { name; Spacer(); status }
                                VStack(alignment: .leading) { name; status }
                            }
                            Text(verbatim: offer.url.absoluteString).font(.system(.body, design: .monospaced))
                                .textSelection(.enabled).fixedSize(horizontal: false, vertical: true)
                            Text(external ? "Connect directly. Complete sign-in in your browser if prompted." : secure ? "Sign in privately, then switch to native sessions."
                                 : "Unencrypted HTTP. Use only on a trusted LAN. You’ll be asked each time.")
                                .font(.callout).foregroundStyle(p.muted)
                        }.frame(maxWidth: .infinity, alignment: .leading)
                            .padding(16).background(p.panel, in: RoundedRectangle(cornerRadius: 13))
                            .overlay(RoundedRectangle(cornerRadius: 13).stroke(p.line))
                    }
                }.padding(1)
            }.scrollBounceBehavior(.basedOnSize)
            Text("Existing profiles stay unchanged. Sign-ins, drafts and conversations are not saved in the profile.")
                .foregroundStyle(p.muted).font(.callout)
            HStack {
                Spacer()
                Button("Not Now") { desk.offers = [] }.keyboardShortcut(.cancelAction)
                Button(additions.count == 1 ? "Add Profile" : "Add Profiles") {
                    desk.request(.install(additions), from: ticket)
                }.buttonStyle(V2ButtonStyle(.primary)).disabled(additions.isEmpty || desk.session.storageError != nil)
            }.controlSize(.large)
        }.padding(20).frame(maxWidth: 720).frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(p.page).v2Surface().navigationTitle("Agentic Remote · Profile Setup")
    }
}
