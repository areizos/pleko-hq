import UIKit
import Capacitor

// The window that shows the pleko 360 website. Native touches added here:
// pull down to refresh (the website itself has no such thing).
class PlekoBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        guard let scroll = webView?.scrollView else { return }
        let refresh = UIRefreshControl()
        refresh.tintColor = UIColor(red: 0, green: 0.396, blue: 0.396, alpha: 1) // brand teal #006565
        refresh.addTarget(self, action: #selector(reload(_:)), for: .valueChanged)
        scroll.refreshControl = refresh
        scroll.bounces = true
    }

    @objc private func reload(_ sender: UIRefreshControl) {
        UIImpactFeedbackGenerator(style: .light).impactOccurred()
        webView?.reload()
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { sender.endRefreshing() }
    }
}
