import Foundation

package struct PreviewDeadline {
    private static let budget = Duration.seconds(10)
    package private(set) var expiry: ContinuousClock.Instant
    private var admitted = false

    package init(start: ContinuousClock.Instant) {
        expiry = start + Self.budget
    }

    package func expired(at now: ContinuousClock.Instant) -> Bool { now >= expiry }

    package mutating func acceptShell(at now: ContinuousClock.Instant) -> Bool {
        guard !admitted, !expired(at: now) else { return false }
        admitted = true
        // The sole trusted navigation marks WebContent startup, not completion of the drawing.
        // Give loading and rendering one bounded window; page activity cannot renew it.
        expiry = now + Self.budget
        return true
    }
}

#if os(iOS)
import AgenticKit
import CryptoKit
import WebKit

/// One document per ephemeral view. Never use the hub's web view, origin, cookies or handlers.
@MainActor
final class LocalDocumentRenderer: NSObject, WKNavigationDelegate, WKUIDelegate {
    let view: WKWebView
    private let source: String
    private let kind: LocalDocument
    private let dark: Bool
    private let inline: Bool
    private let world = WKContentWorld.world(name: "LocalDocument")
    private var appliedZoom: CGFloat = 1
    private var loadingShell = false
    private var work: Task<Void, Never>?
    private var timeout: Task<Void, Never>?
    private var deadline: PreviewDeadline?
    private var completion: ((Bool) -> Void)?
    private static var blocker: WKContentRuleList?
    var terminated: (() -> Void)?
    var diagramSize: ((CGSize) -> Void)?

    init(source: String, kind: LocalDocument, dark: Bool, inline: Bool) {
        self.source = source
        self.kind = kind
        self.dark = dark
        self.inline = inline
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.defaultWebpagePreferences.allowsContentJavaScript = false
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.preferences.isElementFullscreenEnabled = false
        config.mediaTypesRequiringUserActionForPlayback = .all
        config.allowsAirPlayForMediaPlayback = false
        config.allowsPictureInPictureMediaPlayback = false
        config.dataDetectorTypes = []
        view = WKWebView(frame: CGRect(x: 0, y: 0, width: 360, height: 240), configuration: config)
        super.init()
        view.navigationDelegate = self
        view.uiDelegate = self
        view.allowsLinkPreview = false
        view.allowsBackForwardNavigationGestures = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
    }

    func start(_ completion: @escaping (Bool) -> Void) {
        guard kind.permits(source) else { completion(false); return }
        self.completion = completion
        deadline = PreviewDeadline(start: .now)
        timeout = Task { [weak self] in
            while let expiry = self?.deadline?.expiry {
                do { try await Task.sleep(until: expiry, clock: .continuous) } catch { return }
                guard !Task.isCancelled else { return }
                if self?.deadline?.expired(at: .now) == true {
                    self?.finish(false)
                    return
                }
            }
        }
        work = Task { [weak self] in
            guard let self else { return }
            do {
                if Self.blocker == nil {
                    Self.blocker = try await WKContentRuleListStore.default().compileContentRuleList(
                        forIdentifier: "LocalDocument-v1", encodedContentRuleList: Self.rules)
                }
                guard let blocker = Self.blocker else { finish(false); return }
                let controller = view.configuration.userContentController
                controller.add(blocker)
                if kind == .mermaid {
                    guard let script = await Self.mermaid() else { finish(false); return }
                    controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd,
                                                           forMainFrameOnly: true, in: world))
                }
                guard !Task.isCancelled else { return }
                loadingShell = true
                if view.loadHTMLString(shell, baseURL: nil) == nil { finish(false) }
            } catch { finish(false) }
        }
    }

    func stop() {
        work?.cancel()
        deadline = nil
        timeout?.cancel()
        completion = nil
        terminated = nil
        diagramSize = nil
        loadingShell = false
        view.stopLoading()
        view.configuration.userContentController.removeAllUserScripts()
    }

    func zoom(_ factor: CGFloat) {
        guard factor != appliedZoom else { return }
        appliedZoom = factor
        if kind == .html {
            view.pageZoom = factor
        } else {
            view.callAsyncJavaScript("document.body.style.setProperty('--scale', factor)",
                                     arguments: ["factor": factor], in: nil, in: world, completionHandler: nil)
        }
    }

    private func finish(_ success: Bool) {
        guard let completion else { return }
        self.completion = nil
        deadline = nil
        timeout?.cancel()
        if !success { stop() }
        completion(success)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard loadingShell, action.navigationType == .other, action.targetFrame?.isMainFrame == true,
              !action.shouldPerformDownload, action.request.url?.absoluteString == "about:blank",
              deadline?.acceptShell(at: .now) == true else { return .cancel }
        loadingShell = false
        return .allow
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        response.isForMainFrame && response.canShowMIMEType && response.response.url?.absoluteString == "about:blank"
            ? .allow : .cancel
    }

    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin,
                 initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision { .deny }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? { nil }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo) async -> [URL]? { nil }

    func webView(_ webView: WKWebView, contextMenuConfigurationForElement elementInfo: WKContextMenuElementInfo,
                 completionHandler: @escaping @MainActor (UIContextMenuConfiguration?) -> Void) {
        completionHandler(nil)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { finish(false) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        finish(false)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if completion != nil { finish(false) } else { terminated?() }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loadingShell = false
        guard completion != nil, webView.url?.absoluteString == "about:blank" else { finish(false); return }
        // The source is a structured argument, never part of an executable string or the loaded document.
        let arguments: [String: Any] = ["source": source, "dark": dark, "diagram": kind == .mermaid, "inline": inline]
        webView.callAsyncJavaScript(Self.draw, arguments: arguments, in: nil, in: world) { [weak self] result in
            guard let self, let value = try? result.get() else { self?.finish(false); return }
            if let rect = value as? [Double], rect.count == 2,
               rect.allSatisfy({ $0.isFinite && $0 > 0 && $0 <= 32_000 }) {
                self.diagramSize?(CGSize(width: rect[0], height: rect[1]))
                self.finish(true)
            } else { self.finish(value as? Bool == true && self.kind == .html) }
        }
    }

    @concurrent private static func mermaid() async -> String? { sdk }
    nonisolated private static let sdk: String? = {
        guard let url = Bundle.module.url(forResource: "mermaid.min", withExtension: "js", subdirectory: "Renderer"),
              let data = try? Data(contentsOf: url),
              SHA256.hash(data: data).map({ String(format: "%02x", $0) }).joined() ==
                "9b5293fd4b93ee841010d1089147c585d2a29a7f9605070d2a0d8d3c32f90820" else { return nil }
        return String(data: data, encoding: .utf8)
    }()

    private static let rules = """
    [
      {"trigger":{"url-filter":".*"},"action":{"type":"block"}},
      {"trigger":{"url-filter":"^about:blank$","resource-type":["document"]},"action":{"type":"ignore-previous-rules"}},
      {"trigger":{"url-filter":"^data:","resource-type":["image","font"]},"action":{"type":"ignore-previous-rules"}}
    ]
    """

    private var shell: String {
        let assets = kind == .html ? "data:" : "'none'"
        return """
        <!doctype html><html><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline';
        img-src \(assets); font-src \(assets); media-src 'none'; object-src 'none'; frame-src 'none'; child-src 'none';
        worker-src 'none'; connect-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'; navigate-to 'none'">
        <meta name="referrer" content="no-referrer"><meta http-equiv="x-dns-prefetch-control" content="off">
        <style>
        html {color-scheme:\(dark ? "dark" : "light");background:\(dark ? "#181d24" : "#ffffff")}
        body {font:15px/1.5 system-ui;margin:12px;overflow-wrap:anywhere}
        * {animation:none!important;transition:none!important;-webkit-user-drag:none!important}
        img {max-width:100%;height:auto}
        </style></head><body></body></html>
        """
    }

    // A template has inert contents, including malformed markup, nested documents and resource tags.
    // Retain only presentation elements and attributes before moving any nodes into the live DOM.
    private static let draw = #"""
    if (location.href !== 'about:blank' || origin !== 'null') return false;
    const staging = document.createElement('template');
    if (diagram) {
        if (/^\s*---/.test(source) || source.includes('%%{')) return false;
        mermaid.initialize({startOnLoad:false, securityLevel:'strict', theme:dark?'dark':'default',
            htmlLabels:false, suppressErrorRendering:true, maxTextSize:50000, maxEdges:500});
        const result = await mermaid.render('localDiagram', source);
        if (!result.svg || result.svg.length > 4000000) return false;
        staging.innerHTML = result.svg;
    } else {
        // Parse in the template's inert owner document. A template fragment alone drops body styles.
        const root = staging.content.ownerDocument.createElement('html');
        root.innerHTML = source;
        const body = root.querySelector(':scope > body');
        if (!body) return false;
        for (const name of ['style', 'id', 'class', 'lang', 'dir']) {
            if (body.hasAttribute(name)) document.body.setAttribute(name, body.getAttribute(name));
        }
        staging.content.append(...root.querySelectorAll(':scope > head > style'), ...body.childNodes);
    }
    const words = s => new Set(s.split(/\s+/));
    const tags = words(`a abbr address article aside b bdi bdo blockquote br button caption cite code col colgroup
      dd del div dl dt em fieldset figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup hr i img input ins kbd
      label legend li main mark meter nav ol option p pre progress q rp rt ruby s samp section select small span
      strong style sub sup table tbody td textarea tfoot th thead time tr u ul var wbr`);
    const shapes = words(`svg g a title desc style path rect circle ellipse line polyline polygon text tspan textpath
      defs marker clippath lineargradient radialgradient stop pattern mask symbol foreignobject`);
    const attrs = words(`alt aria-label aria-hidden aria-labelledby aria-describedby class colspan dir height hidden
      id lang placeholder role rowspan scope span start style title width value`);
    const geometry = words(`x y x1 y1 x2 y2 cx cy r rx ry d dx dy points viewbox preserveaspectratio transform
      fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset
      stroke-opacity opacity color font-size font-weight font-family text-anchor dominant-baseline alignment-baseline
      lengthadjust textlength clip-path clip-rule mask marker-start marker-mid marker-end markerwidth markerheight
      markerunits refx refy orient offset stop-color stop-opacity gradientunits gradienttransform patternunits
      patterncontentunits patterntransform vector-effect paint-order`);
    const controls = words('input button select textarea fieldset');
    const nodes = staging.content.querySelectorAll('*');
    if (nodes.length > 25000) return false;
    for (const node of nodes) {
        const tag = node.localName.toLowerCase();
        const svg = node.namespaceURI === 'http://www.w3.org/2000/svg';
        if (tag === 'form') { node.replaceWith(...node.childNodes); continue; }
        if (svg ? (!diagram || !shapes.has(tag)) : node.namespaceURI !== 'http://www.w3.org/1999/xhtml' || !tags.has(tag)) {
            node.remove();
            continue;
        }
        for (const attr of Array.from(node.attributes)) {
            const name = attr.name.toLowerCase();
            if (attrs.has(name) || (svg && geometry.has(name))) continue;
            if (!diagram && tag === 'img' && name === 'src' &&
                /^data:image\/(png|gif|jpeg|webp|avif);base64,/i.test(attr.value)) continue;
            node.removeAttributeNode(attr);
        }
        if (controls.has(tag)) node.disabled = true;
    }
    if (diagram) {
        const svg = staging.content.firstElementChild;
        if (!(svg instanceof SVGSVGElement)) return false;
        const {width, height} = svg.viewBox.baseVal;
        if (!(width > 0 && height > 0 && width <= 32000 && height <= 32000)) return false;
        const target = inline ? `${width}px` : '100%';
        svg.style.cssText = `display:block;margin:auto;height:auto;max-width:none;width:calc(min(${target}, (100vh - 26px) * ${width/height}) * var(--scale,1))`;
        document.body.replaceChildren(staging.content);
        return [width, height];
    }
    document.body.replaceChildren(staging.content);
    document.body.inert = true;
    return true;
    """#
}

#endif
