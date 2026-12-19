#if LOCAL_DOCUMENT_RENDER_CHECK
import AgenticKit
import AppKit
import WebKit

// Built alongside the actual app renderer by scripts/document-check.sh. No hub or user profile.
@main @MainActor
struct LocalDocumentRendering {
    static func main() async throws {
        _ = NSApplication.shared
        let html = """
        <!DOCTYPE html><html><head><style>.card { color: rgb(12, 34, 56) }</style></head>
        <body style="padding: 17px" onload="void 0"><form><article class="card" onclick="void 0">Café &amp; tea</article>
        <input type="file"><button>Send</button></form><a href="#other">Link</a>
        <script>document.title = 'not inert'</script><iframe srcdoc="nested"></iframe>
        <audio><source></audio><template><video></video></template><meta http-equiv="refresh" content="0;url=#other">
        </body></html>
        """
        let page = try await render(html, .html)
        defer { page.stop() }
        let safe = try await page.view.evaluateJavaScript("""
            document.querySelector('.card').textContent === 'Café & tea' &&
            getComputedStyle(document.querySelector('.card')).color === 'rgb(12, 34, 56)' &&
            getComputedStyle(document.body).paddingTop === '17px' &&
            !document.querySelector('script, form, iframe, template, audio, video, source, [href], [onclick], [onload], input[type=file], meta[http-equiv=refresh]') &&
            !document.querySelector('button:not(:disabled)') && document.title !== 'not inert' &&
            location.href === 'about:blank' && origin === 'null'
            """)
        guard safe as? Bool == true else { print("FAIL retaining styles on static content"); exit(1) }
        for (source, dark) in [("flowchart LR\nA[Start] --> B{Ready?}\nB -->|Yes| C[Finish]", false),
                               ("sequenceDiagram\nA->>B: Start\nB-->>A: Finish", true),
                               ("classDiagram\nStart --> Finish", false)] {
            let diagram = try await render(source, .mermaid, dark: dark)
            defer { diagram.stop() }
            let visible = try await diagram.view.evaluateJavaScript("""
                document.querySelector('svg path') && document.querySelector('svg')?.getBoundingClientRect().width > 1 &&
                document.querySelector('svg').textContent.includes('Finish') &&
                !document.querySelector('script, iframe, [onclick], a[href]') && typeof window.mermaid === 'undefined'
                """)
            precondition(visible as? Bool == true, "expected an offline drawing, not source or a page-context script")
            let before = try await diagram.view.evaluateJavaScript("document.querySelector('svg').getBoundingClientRect().width")
            let fits = try await diagram.view.evaluateJavaScript("""
                (() => { const b = document.querySelector('svg').getBoundingClientRect();
                return b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 })()
                """)
            guard fits as? Bool == true else { print("FAIL diagram overflows the viewport before zoom"); exit(1) }
            diagram.zoom(1.5)
            let after = try await diagram.view.evaluateJavaScript("document.querySelector('svg').getBoundingClientRect().width")
            precondition((after as? Double ?? 0) > (before as? Double ?? 0), "diagram zoom should enlarge the drawn SVG")
        }
        let invalid = try await render("flowchart LR\nA-->>[\n", .mermaid, expected: false)
        invalid.stop()
        print("PASS isolated HTML, light flowchart, dark sequence, class, zoom, malformed diagram fallback")
    }

    static func render(_ source: String, _ kind: LocalDocument, dark: Bool = false,
                       expected: Bool = true) async throws -> LocalDocumentRenderer {
        let renderer = LocalDocumentRenderer(source: source, kind: kind, dark: dark)
        let configuration = renderer.view.configuration
        precondition(!configuration.websiteDataStore.isPersistent && !configuration.defaultWebpagePreferences.allowsContentJavaScript)
        let result = await withCheckedContinuation { continuation in
            renderer.start { continuation.resume(returning: $0) }
        }
        guard result == expected else { throw CocoaError(.fileReadCorruptFile) }
        return renderer
    }
}
#endif
