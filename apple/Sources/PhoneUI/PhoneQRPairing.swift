#if os(iOS)
import AgenticKit
import AVFoundation
import SwiftUI
import VisionKit

struct PhoneEnrollmentLaunch {
    let invitation: PhoneEnrollment
    let keys: PhonePairing.Keys

    @MainActor func signIn(phone: PhoneModel, entry: PhoneModel.TunnelEntry, anchor: LoginAnchor.Reference) async throws {
        guard phone.tunnelEntry == entry, !phone.loggingIn, !phone.confirmingChange, !phone.space.busy else {
            throw ProfileError.stale
        }
        guard let window = anchor.view?.window, window.isKeyWindow else { throw PhoneSystemBrowser.Unavailable() }
        let browser = PhoneSystemBrowser(anchor: window, origin: entry.tunnel.origin.url)
        await phone.login(device: keys.device, issuer: keys.issuer, browser: browser,
                          resumeInPlace: phone.space.lastRefresh != nil, enrollment: invitation)
    }
}

struct PhoneQRCodeScanner: View {
    let scanned: (String) -> Void
    @PhoneState private var permitted = false
    @PhoneState private var issue: String?
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Group {
                if permitted {
                    QRCodeCapture(scanned: scanned) { text in
                        issue = text
                        permitted = false
                    }.ignoresSafeArea(edges: .bottom)
                } else if let issue {
                    ContentUnavailableView("Couldn't open the camera", systemImage: "camera",
                                           description: Text(issue))
                } else { ProgressView("Opening camera…") }
            }
            .navigationTitle("Scan pairing code").navigationBarTitleDisplayMode(.inline)
            .toolbar { Button("Cancel") { dismiss() } }
            .task {
                guard DataScannerViewController.isSupported else {
                    issue = "Scanning needs a supported iPhone. You can still pair with public keys in More options."
                    return
                }
                let status = AVCaptureDevice.authorizationStatus(for: .video)
                var allowed = status == .authorized
                if status == .notDetermined { allowed = await AVCaptureDevice.requestAccess(for: .video) }
                guard allowed, DataScannerViewController.isAvailable else {
                    issue = "Allow camera access for Agentic Remote in iPhone Settings, then scan again."
                    return
                }
                permitted = true
            }
        }
    }
}

private struct QRCodeCapture: UIViewControllerRepresentable {
    let scanned: (String) -> Void
    let failed: (String) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(scanned: scanned, failed: failed) }
    func makeUIViewController(context: Context) -> DataScannerViewController {
        let controller = DataScannerViewController(recognizedDataTypes: [.barcode(symbologies: [.qr])],
            qualityLevel: .balanced, recognizesMultipleItems: false, isHighFrameRateTrackingEnabled: false,
            isPinchToZoomEnabled: true, isGuidanceEnabled: true, isHighlightingEnabled: true)
        controller.delegate = context.coordinator
        return controller
    }
    func updateUIViewController(_ controller: DataScannerViewController, context: Context) {
        guard !controller.isScanning, !context.coordinator.finished else { return }
        do { try controller.startScanning() }
        catch {
            Task { @MainActor in context.coordinator.fail(error.localizedDescription) }
        }
    }
    static func dismantleUIViewController(_ controller: DataScannerViewController, coordinator: Coordinator) {
        controller.stopScanning()
    }
    @MainActor final class Coordinator: NSObject, DataScannerViewControllerDelegate {
        let scanned: (String) -> Void
        let failed: (String) -> Void
        var finished = false
        init(scanned: @escaping (String) -> Void, failed: @escaping (String) -> Void) {
            self.scanned = scanned
            self.failed = failed
        }
        func fail(_ text: String) {
            guard !finished else { return }
            finished = true
            failed(text)
        }
        func dataScanner(_ controller: DataScannerViewController,
                         becameUnavailableWithError error: DataScannerViewController.ScanningUnavailable) {
            controller.stopScanning()
            fail(error.localizedDescription)
        }
        func dataScanner(_ controller: DataScannerViewController, didAdd addedItems: [RecognizedItem],
                         allItems: [RecognizedItem]) {
            guard !finished else { return }
            for item in addedItems {
                if case .barcode(let code) = item, let value = code.payloadStringValue {
                    finished = true
                    controller.stopScanning()
                    scanned(value)
                    return
                }
            }
        }
    }
}
#endif
