#if os(macOS)
import CNativeASR
import Foundation
import Observation

// Selection is local to this app container, never to a hub. A missing selected
// model stays selected until the user explicitly switches or repairs it.
@MainActor @Observable package final class ASRInventory {
    package static let shared = ASRInventory()
    package static let apple = "apple"
    package let available = asr_available() != 0
    package private(set) var selected: String
    package private(set) var installed: Set<String> = []
    package private(set) var downloading: String?
    package private(set) var percent = 0
    package private(set) var checking: String?
    package private(set) var issue: String?
    private let preference = "localSpeechModel.v1"
    let store = ASRStore(root: URL.applicationSupportDirectory.appending(path: "SpeechModels-v1"))
    @ObservationIgnored private var operation: Task<Void, Error>?

    private init() {
        selected = UserDefaults.standard.string(forKey: preference) ?? Self.apple
        refresh()
    }

    package var busy: Bool { downloading != nil || checking != nil }
    var selectedModel: ASRAsset? { ASRAsset.all.first { $0.id == selected } }

    package func refresh() {
        installed = Set(ASRAsset.all.filter { store.present($0) }.map(\.id))
    }

    package func choose(_ model: ASRAsset?) async {
        guard !busy else { return }
        issue = nil
        if let model {
            checking = model.id
            defer { checking = nil }
            do {
                // Keep the previous choice until the pinned data loads successfully.
                _ = try await ASRDecoder(model: model, store: store)
                try Task.checkCancellation()
            } catch {
                issue = "Couldn’t load \(model.name). Reinstall the model and try again."
                return
            }
        }
        selected = model?.id ?? Self.apple
        UserDefaults.standard.set(selected, forKey: preference)
    }

    package func install(_ model: ASRAsset) async throws {
        guard available, !busy else { throw ASRFault.unavailable }
        issue = nil
        percent = 0
        downloading = model.id
        let task = Task { [store, weak self] in
            try await store.download(model) { progress in self?.percent = progress }
        }
        operation = task
        defer { operation = nil; downloading = nil; refresh() }
        do {
            try await withTaskCancellationHandler { try await task.value } onCancel: { task.cancel() }
        } catch {
            if !task.isCancelled {
                issue = error as? ASRFault == .capacity
                    ? "Not enough free space for the download and its extracted files."
                    : "Couldn’t download or verify \(model.name). Check the connection and disk space, then retry."
            }
            throw error
        }
    }

    package func cancel() { operation?.cancel() }

    package func remove(_ model: ASRAsset) {
        guard !busy, selected != model.id else { return }
        issue = nil
        do { try store.remove(model) } catch { issue = "Couldn’t remove \(model.name)." }
        refresh()
    }
}

@MainActor package var selectedSpeechName: String {
    let inventory = ASRInventory.shared
    return inventory.selected == ASRInventory.apple ? "Apple Speech" : inventory.selectedModel?.name ?? "Unavailable model"
}

@MainActor package func selectedSpeechSource() -> any LocalSpeechSource {
    let inventory = ASRInventory.shared
    if inventory.selected == ASRInventory.apple { return DeviceSpeech() }
    return ASRSpeech(model: inventory.selectedModel)
}
#endif
