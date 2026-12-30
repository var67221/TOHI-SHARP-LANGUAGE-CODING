import SwiftUI
import WebKit

struct Program: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        let view = WKWebView(frame: .zero, configuration: config)
        if let file = Bundle.main.url(forResource: "index", withExtension: "html") {
            view.loadFileURL(file, allowingReadAccessTo: file)
        }
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
@main struct TohiApp: App {
    var body: some Scene { WindowGroup { Program() } }
}
