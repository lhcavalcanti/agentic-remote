import AgenticKit
import Observation
import WebKit

@MainActor @Observable
package final class WebWorkspace: NSObject, WKNavigationDelegate, WKUIDelegate {
    package enum Destination: Equatable { case allow, deny, confirm(String) }
    package let view: WKWebView
    package let origin: Origin
    package let home: URL
    package let isLogin: Bool
    var health: URL { origin.url.appending(path: "health") }
    let world = WKContentWorld.world(name: "AgenticRemote.Native")
    private var navigationID = UUID()
    private var healthResponse = false
    private(set) var document: String?
    private(set) var sealed = false
    var invalidated: (() -> Void)?
    package var canContinue: Bool {
        isLogin && !closed && !sealed && !loading && pending == nil && document != nil &&
        view.url == health && !view.isLoading
    }
    package private(set) var current: String
    package private(set) var pending: String?
    package private(set) var error: String?
    package private(set) var loading = false
    private var permitted: String?
    private var closed = false
    private var decision: (@MainActor @Sendable (WKNavigationActionPolicy) -> Void)?

    package init(origin: Origin, key: Key?, login: Bool = false) {
        self.origin = origin
        isLogin = login
        home = origin.link(key)
        current = origin.url.absoluteString
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.userContentController = WKUserContentController()
        view = WKWebView(frame: .zero, configuration: configuration)
        super.init()
        view.navigationDelegate = self
        view.uiDelegate = self
        view.allowsLinkPreview = false
    }

    package func start() {
        guard !closed, !sealed else { return }
        guard !origin.browserOnly else {
            error = HubError.unsupportedTunnel.localizedDescription
            return
        }
        respond(allow: false)
        permitted = nil
        error = nil
        resetDocument()
        loading = true
        view.load(URLRequest(url: isLogin ? health : home, cachePolicy: .reloadIgnoringLocalCacheData))
    }

    func suspendMedia() {
        view.pauseAllMediaPlayback(completionHandler: nil)
        view.setMicrophoneCaptureState(.none, completionHandler: nil)
        view.setCameraCaptureState(.none, completionHandler: nil)
    }

    package func close() {
        guard !closed else { return }
        closed = true
        invalidated = nil
        resetDocument()
        view.isHidden = true
        respond(allow: false)
        view.stopLoading()
        view.navigationDelegate = nil
        view.uiDelegate = nil
        view.loadHTMLString("", baseURL: nil)
        let store = view.configuration.websiteDataStore
        store.removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast) {}
    }

    private func resetDocument() {
        document = nil
        navigationID = UUID()
        healthResponse = false
    }

    func seal() throws {
        guard canContinue else { throw ProfileError.stale }
        sealed = true
        view.isHidden = true
    }

    func invalidate() {
        let callback = invalidated
        close()
        callback?()
    }

    private static func site(_ url: URL) -> Origin? {
        guard var parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.user == nil, parts.password == nil else { return nil }
        parts.path = ""
        parts.query = nil
        parts.fragment = nil
        guard let address = parts.string else { return nil }
        return try? Origin(address)
    }

    package func destination(_ url: URL) -> Destination {
        guard !closed, !origin.browserOnly, let site = Self.site(url), !site.browserOnly else { return .deny }
        if site == origin { return .allow }
        guard site.url.scheme == "https", origin.url.scheme == "https" else { return .deny }
        return permitted == site.url.absoluteString ? .allow : .confirm(site.url.absoluteString)
    }

    package func respond(allow: Bool) {
        guard let decision else { return }
        self.decision = nil
        if allow && !closed {
            permitted = pending
            pending = nil
            decision(.allow)
        } else {
            pending = nil
            loading = false
            decision(.cancel)
        }
    }

    package func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                         decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        if sealed {
            decisionHandler(.cancel)
            invalidate()
            return
        }
        guard !closed, let url = action.request.url, pending == nil else {
            decisionHandler(.cancel)
            return
        }
        guard let frame = action.targetFrame, !action.shouldPerformDownload else {
            error = "Popups and downloads are blocked in Hub Web. Open the hub in your browser instead."
            loading = false
            decisionHandler(.cancel)
            return
        }
        if frame.isMainFrame { resetDocument() }
        switch destination(url) {
        case .allow:
            if frame.isMainFrame {
                if Self.site(url) == origin { permitted = nil }
                error = nil
                loading = true
            }
            decisionHandler(.allow)
        case .confirm(let host) where frame.isMainFrame:
            decision = decisionHandler
            pending = host
        default:
            if frame.isMainFrame {
                error = "Blocked navigation outside the trusted web workspace."
                loading = false
            }
            decisionHandler(.cancel)
        }
    }

    package func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        guard !sealed, let url = response.response.url, destination(url) == .allow, response.canShowMIMEType else {
            if response.isForMainFrame {
                error = "This page or download cannot be opened here. Use the browser for unsupported flows."
                loading = false
            }
            return .cancel
        }
        if isLogin && response.isForMainFrame {
            healthResponse = url == health && response.response.mimeType == "application/json" &&
                (response.response as? HTTPURLResponse)?.statusCode == 200
            if !healthResponse && Self.site(url) == origin && url.path == "/" {
                error = "Sign-in returned to the website. Choose Check Sign-In to verify the hub."
                loading = false
                return .cancel
            }
        }
        return .allow
    }

    package func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        if sealed { invalidate(); return }
        guard let url = webView.url, let site = Self.site(url) else { return }
        current = site.url.absoluteString
    }

    package func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loading = false
        guard !closed, !sealed, isLogin, healthResponse, webView.url == health else { return }
        let id = navigationID
        let marker = UUID().uuidString
        Task {
            guard navigationID == id else { return }
            do {
                let result = try await view.callAsyncJavaScript(Self.checkHealth,
                    arguments: ["expected": health.absoluteString, "marker": marker], in: nil, contentWorld: world)
                guard id == navigationID, !closed, view.url == health else { return }
                guard result as? Bool == true else { throw HubError.malformed }
                document = marker
            } catch {
                if id == navigationID { self.error = "The sign-in page did not return a valid hub health response." }
            }
        }
    }

    private static let checkHealth = """
        if (window !== top || location.href !== expected || document.contentType !== "application/json" ||
            navigator.serviceWorker?.controller) return false;
        const health = JSON.parse(document.body.textContent);
        if (health?.ok !== true || health.role !== "hub") return false;
        globalThis.agenticDocument = marker;
        return true;
        """
    package func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        failed(error)
    }
    package func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        failed(error)
    }
    private func failed(_ failure: Error) {
        guard !closed, (failure as? URLError)?.code != .cancelled else { return }
        let cause = failure as NSError
        if cause.domain == "WebKitErrorDomain", cause.code == 102 { return } // Navigation policy cancelled this load.
        loading = false
        error = "The page couldn’t load securely. Return to the hub or open it in your browser."
    }

    package func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if sealed { invalidate(); return }
        resetDocument()
        loading = false
        error = "Web content stopped. Return to the hub and check any work before retrying."
    }

    package func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin,
                         initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        .deny
    }
}
