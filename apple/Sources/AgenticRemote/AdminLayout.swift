import SwiftUI

struct AdminLayoutSheet: ViewModifier {
    let idealWidth: CGFloat
    let idealHeight: CGFloat
    @Environment(\.colorScheme) private var scheme

    func body(content: Content) -> some View {
        content
            .padding(16)
            .frame(minWidth: 540, idealWidth: idealWidth, maxWidth: .infinity,
                   minHeight: 400, idealHeight: idealHeight, maxHeight: .infinity, alignment: .topLeading)
            .background(Palette(scheme).page).v2Surface()
    }
}

struct AdminLayoutNotice: View {
    let text: String

    var body: some View {
        ViewThatFits(in: .vertical) {
            Notice(text: text)
            ScrollView { Notice(text: text) }
        }.frame(maxHeight: 80)
    }
}
