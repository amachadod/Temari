import UIKit
import WebKit

/// The object on the screen, plus what only the phone can give it: touch feedback, the share sheet and a screen that stays awake.
final class Device: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply {
    private var web: WKWebView!
    private let tick = UISelectionFeedbackGenerator()
    private let soft = UIImpactFeedbackGenerator(style: .soft)
    private let firm = UIImpactFeedbackGenerator(style: .medium)
    private var out: FileHandle?
    private var outURL: URL?

    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }
    /// The first swipe on the bottom keys belongs to the instrument, not to the system.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .bottom }

    override func viewDidLoad() {
        super.viewDidLoad()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Files(), forURLScheme: "temari")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "temari")

        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(named: "Launch")
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif
        view.backgroundColor = UIColor(named: "Launch")
        view.addSubview(web)
        web.load(URLRequest(url: Files.home))
    }

    // MARK: messages from the instrument

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let m = message.body as? [String: Any], let kind = m["do"] as? String else { return replyHandler(nil, "unknown") }
        switch kind {
        case "feel":
            let n = m["n"] as? Int ?? 5
            if n < 4 { tick.selectionChanged() } else if n < 12 { soft.impactOccurred(intensity: 0.7) } else { firm.impactOccurred() }
            replyHandler(true, nil)
        case "awake":
            UIApplication.shared.isIdleTimerDisabled = m["on"] as? Bool ?? false
            replyHandler(true, nil)
        case "open":
            let name = (m["name"] as? String ?? "Temari").components(separatedBy: CharacterSet(charactersIn: "/\\:")).joined(separator: " ")
            let dir = FileManager.default.temporaryDirectory.appendingPathComponent("share", isDirectory: true)
            try? out?.close()
            try? FileManager.default.removeItem(at: dir)
            try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
            let url = dir.appendingPathComponent(name)
            FileManager.default.createFile(atPath: url.path, contents: nil)
            out = try? FileHandle(forWritingTo: url)
            outURL = url
            out == nil ? replyHandler(nil, "nofile") : replyHandler(true, nil)
        case "write":
            guard let out, let s = m["data"] as? String, let d = Data(base64Encoded: s) else { return replyHandler(nil, "nodata") }
            do { try out.write(contentsOf: d); replyHandler(true, nil) } catch { replyHandler(nil, "full") }
        case "share":
            try? out?.close()
            out = nil
            guard let url = outURL else { return replyHandler(nil, "nofile") }
            let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            sheet.completionWithItemsHandler = { _, done, _, _ in replyHandler(done, nil) }
            sheet.popoverPresentationController?.sourceView = view
            sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 40, width: 1, height: 1)
            present(sheet, animated: true)
        default:
            replyHandler(nil, "unknown")
        }
    }

    // MARK: the web view

    /// iOS still asks the person the first time; this only avoids asking the same thing twice.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.protocol == "temari" ? .grant : .deny)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.scheme == "temari" { return decisionHandler(.allow) }
        if url.scheme == "https", action.navigationType == .linkActivated { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: Files.home)) }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        #if DEBUG
        if CommandLine.arguments.contains("-selfcheck") { check() }
        #endif
    }

    #if DEBUG
    /// Used by the build machine: plays the instrument for a few seconds and prints what works.
    private func check() {
        let js = """
        const w = ms => new Promise(r => setTimeout(r, ms)), E = window.TEMARI; await w(4500);
        const o = { secure: isSecureContext, mic: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), native: !!window.webkit.messageHandlers.temari, lang: navigator.language, w: innerWidth, h: innerHeight, session: 'audioSession' in navigator, fonts: document.fonts.check('800 20px Doto') };
        const st = document.querySelector('#stage').getBoundingClientRect(), dv = document.querySelector('#dev').getBoundingClientRect(); o.free = [st.top, innerHeight - st.bottom].map(Math.round); o.body = [dv.left, dv.top, dv.right, dv.bottom].map(Math.round);
        o.mp4 = !!window.MediaRecorder && MediaRecorder.isTypeSupported('video/mp4'); o.capture = !!HTMLCanvasElement.prototype.captureStream;
        document.querySelector('#play').click(); await w(12500); o.state = E.ac.state; o.rate = E.ac.sampleRate; o.worklet = E.nodes.worklet; o.heard = E.heard(); o.level = E.level;
        document.querySelector('#keep').click(); await w(1500);
        const a = await window.__T.store.run('pieces', 'readonly', s => s.count()); o.kept = a; o.toast = document.querySelector('#toast').textContent;
        document.querySelector('#listen').click(); await w(4500); o.listening = document.querySelector('#s3').textContent; o.asked = document.querySelector('#sheet').classList.contains('on');
        if (!o.asked) { document.querySelector('#listen').click(); await w(5000); o.sound = !!E.S.sound; o.said = document.querySelector('#toast').textContent; } else document.querySelector('#shX').click();
        document.querySelector('#shelf').click(); await w(1200); document.querySelector('.it').click(); await w(800); const v = [...document.querySelectorAll('.act button')][1]; v.click(); await w(21000); o.video = v.textContent; document.querySelector('#shX').click();
        return JSON.stringify(o);
        """
        web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
            switch r {
            case .success(let v): print("TEMARI-CHECK \(v)")
            case .failure(let e): print("TEMARI-CHECK FAILED \(e)")
            }
            fflush(stdout)
        }
    }
    #endif
}
