import AgenticKit
import SwiftUI

struct ASRSettings: View {
    let space: Workspace
    private let inventory = ASRInventory.shared
    @LocalState private var pending: Action?
    @Environment(\.v2Scheme) private var scheme
    private var muted: Color { Palette(scheme).muted }
    private var locked: Bool { inventory.busy || space.voice != nil }

    private enum Action: Equatable {
        case download(String), remove(String)
    }

    var body: some View {
        V2Card(title: "Speech to text", badge: "This Mac") {
            Text("Choose a model for dictation across profiles. Downloads come from sherpa-onnx on GitHub. No hub connection is needed to transcribe.")
                .foregroundStyle(muted).fixedSize(horizontal: false, vertical: true)
            if !inventory.available {
                Text("This build doesn’t include the local ONNX runtime. Install the bundled Apple silicon build to use these downloads.")
                    .foregroundStyle(muted)
            }
            if let issue = inventory.issue { Text(verbatim: issue).foregroundStyle(Palette(scheme).danger) }
            if space.voice != nil { Text("Finish or cancel dictation to change models.").foregroundStyle(muted) }
            HStack {
                Text("Apple Speech").fontWeight(.medium)
                Spacer(minLength: 4)
                if inventory.selected == ASRInventory.apple {
                    V2Badge("Selected")
                } else {
                    Button("Use") { pending = nil; Task { await inventory.choose(nil) } }
                        .disabled(locked).accessibilityLabel("Use Apple Speech")
                }
            }
            ForEach(ASRAsset.all) { model in
                Divider()
                row(model)
            }
        }.controlSize(.small).onAppear { inventory.refresh() }
    }

    private func size(_ bytes: Int64) -> String {
        ByteCountFormatter.string(fromByteCount: bytes, countStyle: .file)
    }

    private func row(_ model: ASRAsset) -> some View {
        let selected = inventory.selected == model.id
        let installed = inventory.installed.contains(model.id)
        return VStack(alignment: .leading, spacing: 7) {
            HStack(spacing: 6) {
                Text(verbatim: model.name).fontWeight(.medium)
                if selected { V2Badge("Selected") }
                else if installed { V2Badge("Installed") }
            }
            Text(verbatim: model.description).foregroundStyle(muted).fixedSize(horizontal: false, vertical: true)
            Text(installed ? "\(size(model.installedBytes)) on disk" : "\(size(model.bytes)) download · \(size(model.installedBytes)) on disk")
                .font(.caption).foregroundStyle(muted)
            HStack(spacing: 8) {
                Link(model.license, destination: model.licenseURL)
                if model.id == "parakeet-ultra" {
                    Link("Moondream", destination: URL(string: "https://huggingface.co/moondream/parakeet-ultra")!)
                    Link("NVIDIA base", destination: URL(string: "https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3")!)
                }
            }.font(.caption)
            if inventory.downloading == model.id {
                HStack {
                    ProgressView(value: Double(inventory.percent), total: 100)
                    Text(inventory.percent == 100 ? "Verifying…" : "\(inventory.percent)%").monospacedDigit()
                    Button("Cancel") { inventory.cancel() }
                }
            } else if inventory.checking == model.id {
                Label("Checking local model…", systemImage: "checkmark.shield")
            } else if pending == .download(model.id) || pending == .remove(model.id) {
                let download = pending == .download(model.id)
                Text(download
                     ? "Download \(size(model.bytes)) from GitHub and verify the model? This won’t start the microphone."
                     : "Remove the model from this Mac? You can download it again.")
                    .fixedSize(horizontal: false, vertical: true)
                HStack {
                    if download {
                        Button("Download & Install") {
                            pending = nil
                            Task { try? await inventory.install(model) }
                        }.buttonStyle(V2ButtonStyle(.primary)).disabled(locked)
                    } else {
                        Button("Remove Model", role: .destructive) {
                            pending = nil
                            inventory.remove(model)
                        }.disabled(locked || selected)
                    }
                    Button("Cancel") { pending = nil }
                }
            } else {
                HStack {
                    if installed && !selected {
                        Button("Use") { pending = nil; Task { await inventory.choose(model) } }
                            .disabled(!inventory.available).accessibilityLabel("Use \(model.name)")
                        Button("Remove…", role: .destructive) { pending = .remove(model.id) }
                            .accessibilityLabel("Remove \(model.name)")
                    } else {
                        Button(installed ? "Reinstall…" : "Download…") { pending = .download(model.id) }
                            .disabled(!inventory.available)
                            .accessibilityLabel("\(installed ? "Reinstall" : "Download") \(model.name)")
                    }
                }.disabled(locked)
            }
        }
    }
}
