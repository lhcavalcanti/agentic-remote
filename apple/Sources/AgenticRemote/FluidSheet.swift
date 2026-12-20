import SwiftUI

extension View {
    // Let the native sheet use the ideal size on opening, not as a permanent constraint.
    func fluidSheet(idealWidth: CGFloat, idealHeight: CGFloat, minWidth: CGFloat = 420, minHeight: CGFloat = 300) -> some View {
        frame(minWidth: minWidth, idealWidth: idealWidth, maxWidth: .infinity,
              minHeight: minHeight, idealHeight: idealHeight, maxHeight: .infinity)
            .v2Surface().presentationSizing(.fitted)
    }
}

struct FluidNotice: View {
    let text: String

    var body: some View {
        ViewThatFits(in: .vertical) {
            Notice(text: text)
            ScrollView { Notice(text: text) }
        }.frame(maxHeight: 84)
    }
}
