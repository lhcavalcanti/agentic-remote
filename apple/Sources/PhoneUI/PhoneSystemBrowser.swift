#if os(iOS)
import AgenticKit
import AuthenticationServices
import SwiftUI

// Use the window containing the tapped Login button, not another scene's key window.
struct LoginAnchor: UIViewRepresentable {
    @MainActor final class Reference {
        weak var view: UIView?
    }

    let reference: Reference

    func makeUIView(context: Context) -> UIView {
        let view = UIView()
        view.isUserInteractionEnabled = false
        reference.view = view
        return view
    }

    func updateUIView(_ view: UIView, context: Context) {}
}

@MainActor
final class PhoneSystemBrowser: NSObject, PhoneLoginBrowser, ASWebAuthenticationPresentationContextProviding {
    struct Unavailable: LocalizedError {
        var errorDescription: String? { "Couldn’t open system sign-in. Return to this iPhone app and choose Login again." }
    }

    private struct Pending {
        let round: Int
        let session: ASWebAuthenticationSession
        let continuation: CheckedContinuation<URL, Error>
    }

    private let anchor: UIWindow
    private let origin: URL
    private var pending: Pending?
    private var round = 0
    private var cancelled = false

    init(anchor: UIWindow, origin: URL) {
        self.anchor = anchor
        self.origin = origin
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { anchor }

    func authenticate(_ url: URL, proof: String?) async throws -> URL {
        guard !cancelled else { throw CancellationError() }
        guard pending == nil, round < 2, (proof == nil) == (round == 0),
              url.scheme == "https", url.host == origin.host, url.port == origin.port,
              url.user == nil, url.password == nil, url.fragment == nil,
              !anchor.isHidden, let scene = anchor.windowScene,
              scene.activationState == .foregroundActive || scene.activationState == .foregroundInactive
        else { throw Unavailable() }

        round += 1
        let current = round
        return try await withTaskCancellationHandler {
            try Task.checkCancellation()
            return try await withCheckedThrowingContinuation { continuation in
                let session = ASWebAuthenticationSession(url: url, callback: .customScheme("agenticremote-login")) {
                    [weak self] callback, error in
                    Task { @MainActor in
                        if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                            self?.finish(current, .failure(CancellationError()))
                        } else if let callback, error == nil {
                            self?.finish(current, .success(callback))
                        } else {
                            self?.finish(current, .failure(Unavailable()))
                        }
                    }
                }
                session.presentationContextProvider = self
                session.prefersEphemeralWebBrowserSession = false
                if let proof { session.additionalHeaderFields = ["X-Agentic-Phone-Proof": proof] }
                pending = Pending(round: current, session: session, continuation: continuation)
                if !session.start() { finish(current, .failure(Unavailable())) }
            }
        } onCancel: {
            Task { @MainActor [weak self] in
                if self?.pending?.round == current { self?.cancel() }
            }
        }
    }

    func cancel() {
        cancelled = true
        guard let pending else { return }
        self.pending = nil
        pending.session.cancel()
        pending.continuation.resume(throwing: CancellationError())
    }

    private func finish(_ round: Int, _ result: Result<URL, Error>) {
        // A delayed completion, including one from cancel(), must never resume the next round.
        guard let pending, pending.round == round else { return }
        self.pending = nil
        if case .failure = result { cancelled = true }
        pending.continuation.resume(with: result)
    }
}
#endif
