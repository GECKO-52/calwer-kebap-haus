import SwiftUI
import WebKit

struct ContentView: View {
    @State private var isLoading = true
    @State private var loadError = false

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()

            WebView(isLoading: $isLoading, loadError: $loadError)
                .ignoresSafeArea()

            if isLoading {
                SplashView()
                    .transition(.opacity)
            }

            if loadError {
                ErrorView {
                    loadError = false
                    isLoading = true
                }
            }
        }
        .animation(.easeInOut(duration: 0.3), value: isLoading)
        .preferredColorScheme(.dark)
    }
}

// MARK: - WebView

struct WebView: UIViewRepresentable {
    @Binding var isLoading: Bool
    @Binding var loadError: Bool

    func makeCoordinator() -> Coordinator {
        Coordinator(self)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        // Enable JavaScript and WebRTC
        let prefs = WKWebpagePreferences()
        prefs.allowsContentJavaScript = true
        config.defaultWebpagePreferences = prefs
        config.preferences.javaScriptCanOpenWindowsAutomatically = true

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.scrollView.bounces = true
        webView.isOpaque = false
        webView.backgroundColor = .black
        webView.scrollView.backgroundColor = .black
        webView.scrollView.contentInsetAdjustmentBehavior = .never

        // Enable inspection for debugging
        #if DEBUG
        if #available(iOS 16.4, *) {
            webView.isInspectable = true
        }
        #endif

        // Load the web app
        let urlString = Bundle.main.object(forInfoDictionaryKey: "WebAppURL") as? String
            ?? "http://localhost:3001"
        if let url = URL(string: urlString) {
            webView.load(URLRequest(url: url))
        }

        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        var parent: WebView

        init(_ parent: WebView) {
            self.parent = parent
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                self.parent.isLoading = false
            }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            parent.isLoading = false
            parent.loadError = true
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            parent.isLoading = false
            parent.loadError = true
        }

        // MARK: - WKUIDelegate — Microphone/Camera permission

        func webView(_ webView: WKWebView,
                     requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                     initiatedByFrame frame: WKFrameInfo,
                     type: WKMediaCaptureType,
                     decisionHandler: @escaping (WKPermissionDecision) -> Void) {
            decisionHandler(.grant)
        }

        // Handle JavaScript alert/confirm/prompt dialogs
        func webView(_ webView: WKWebView,
                     runJavaScriptAlertPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo,
                     completionHandler: @escaping () -> Void) {
            completionHandler()
        }

        func webView(_ webView: WKWebView,
                     runJavaScriptConfirmPanelWithMessage message: String,
                     initiatedByFrame frame: WKFrameInfo,
                     completionHandler: @escaping (Bool) -> Void) {
            completionHandler(true)
        }

        // MARK: - WKNavigationDelegate — Link handling

        func webView(_ webView: WKWebView,
                     decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            if let url = navigationAction.request.url {
                let scheme = url.scheme ?? ""
                if ["tel", "mailto", "maps", "comgooglemaps"].contains(scheme) {
                    UIApplication.shared.open(url)
                    decisionHandler(.cancel)
                    return
                }
                if navigationAction.navigationType == .linkActivated,
                   url.host != "localhost" && url.host != "127.0.0.1" {
                    UIApplication.shared.open(url)
                    decisionHandler(.cancel)
                    return
                }
            }
            decisionHandler(.allow)
        }

        // Allow navigation to ElevenLabs WebRTC endpoints
        func webView(_ webView: WKWebView,
                     decidePolicyFor navigationResponse: WKNavigationResponse,
                     decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
            decisionHandler(.allow)
        }
    }
}

// MARK: - Splash Screen

struct SplashView: View {
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()

            VStack(spacing: 16) {
                Text("CALWER")
                    .font(.system(size: 42, weight: .black))
                    .foregroundColor(Color(red: 0.2, green: 0.7, blue: 0.3))

                Text("KEBAPHAUS")
                    .font(.system(size: 34, weight: .black))
                    .foregroundColor(Color(red: 0.2, green: 0.7, blue: 0.3))

                Text("Inselgasse 3, 75365 Calw")
                    .font(.subheadline)
                    .foregroundColor(.gray)
                    .padding(.top, 4)

                ProgressView()
                    .progressViewStyle(CircularProgressViewStyle(tint: Color(red: 0.2, green: 0.7, blue: 0.3)))
                    .padding(.top, 24)
            }
        }
    }
}

// MARK: - Error View

struct ErrorView: View {
    let onRetry: () -> Void

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()

            VStack(spacing: 20) {
                Image(systemName: "wifi.slash")
                    .font(.system(size: 50))
                    .foregroundColor(.red)

                Text("Keine Verbindung")
                    .font(.title2.bold())
                    .foregroundColor(.white)

                Text("Bitte prüfe deine Internetverbindung\nund versuche es erneut.")
                    .font(.body)
                    .foregroundColor(.gray)
                    .multilineTextAlignment(.center)

                Button(action: onRetry) {
                    Text("Erneut versuchen")
                        .font(.headline)
                        .foregroundColor(.white)
                        .padding(.horizontal, 30)
                        .padding(.vertical, 12)
                        .background(Color(red: 0.2, green: 0.7, blue: 0.3))
                        .cornerRadius(12)
                }
                .padding(.top, 10)
            }
        }
    }
}
