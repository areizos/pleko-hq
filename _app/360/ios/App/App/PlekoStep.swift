import Capacitor
import WidgetKit

// A tiny bridge: the 360 web page tells the phone "this is the one next step",
// and the phone saves it where the Home Screen widget can read it (an "App Group" = a shared box).
@objc(PlekoStep)
public class PlekoStep: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PlekoStep"
    public let jsName = "PlekoStep"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]

    @objc func set(_ call: CAPPluginCall) {
        let box = UserDefaults(suiteName: "group.es.pleko.hq")
        box?.set(String((call.getString("title") ?? "").prefix(120)), forKey: "title")
        box?.set(call.getInt("more") ?? 0, forKey: "more")
        box?.set(Date().timeIntervalSince1970, forKey: "at")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}

// The window that shows the website. It also introduces our plugin to Capacitor.
class PlekoBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(PlekoStep())
    }
}
