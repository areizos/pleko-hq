import WidgetKit
import SwiftUI

// The Home Screen widget. It never goes online: it only shows what the app last saved in the shared box.
struct StepEntry: TimelineEntry {
    let date: Date
    let title: String
    let more: Int
}

// The widget asks the pleko 360 server by itself (no shared box with the app, which a free Apple account cannot have).
// The key is in Secrets.swift, a file that exists only on Alex's Mac and is never committed (see Secrets.example.swift).
struct StepProvider: TimelineProvider {
    private let memory = UserDefaults.standard   // the widget's own notebook: last answer, shown when offline

    private func remembered() -> StepEntry {
        StepEntry(date: Date(), title: memory.string(forKey: "title") ?? "", more: memory.integer(forKey: "more"))
    }
    private func fetch() async -> StepEntry {
        guard let url = URL(string: PlekoSecrets.url) else { return remembered() }
        var req = URLRequest(url: url, timeoutInterval: 15)
        req.setValue(PlekoSecrets.key, forHTTPHeaderField: "X-Widget-Key")
        do {
            let (data, resp) = try await URLSession.shared.data(for: req)
            guard (resp as? HTTPURLResponse)?.statusCode == 200,
                  let j = try JSONSerialization.jsonObject(with: data) as? [String: Any] else { return remembered() }
            let title = (j["title"] as? String) ?? "", more = (j["more"] as? Int) ?? 0
            memory.set(title, forKey: "title"); memory.set(more, forKey: "more")
            return StepEntry(date: Date(), title: title, more: more)
        } catch { return remembered() }
    }
    func placeholder(in context: Context) -> StepEntry { StepEntry(date: Date(), title: "Your one next step", more: 0) }
    func getSnapshot(in context: Context, completion: @escaping (StepEntry) -> Void) { completion(remembered()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<StepEntry>) -> Void) {
        Task {
            let entry = await fetch()
            // iPhone decides how often a widget really refreshes; this only asks for roughly every 15 minutes.
            completion(Timeline(entries: [entry], policy: .after(Date().addingTimeInterval(900))))
        }
    }
}

struct StepView: View {
    @Environment(\.widgetFamily) var family
    let entry: StepEntry
    let teal = Color(red: 0, green: 0.396, blue: 0.396)   // #006565
    let orange = Color(red: 0.8, green: 0.333, blue: 0)    // #CC5500
    var body: some View {
        switch family {
        case .accessoryCircular:
            // Lock screen circle: how many steps are waiting (this one + the rest).
            ZStack {
                AccessoryWidgetBackground()
                Text(entry.title.isEmpty ? "–" : "\(entry.more + 1)").font(.title2.weight(.semibold))
            }
        case .accessoryInline:
            // Lock screen strip above the clock.
            Text(entry.title.isEmpty ? "pleko 360" : "Next: " + entry.title)
        case .accessoryRectangular:
            // Lock screen rectangle under the clock.
            VStack(alignment: .leading, spacing: 2) {
                Text("Next step").font(.caption2.weight(.semibold)).widgetAccentable()
                Text(entry.title.isEmpty ? "Open pleko 360 once." : entry.title).font(.footnote).lineLimit(2)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            homeView
        }
    }

    var homeView: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 6) {
                Circle().fill(orange).frame(width: 7, height: 7)
                Text("Next step").font(.caption.weight(.semibold)).foregroundColor(.white.opacity(0.8))
            }
            Text(entry.title.isEmpty ? "Open pleko 360 once to see it here." : entry.title)
                .font(.system(.headline, design: .serif))
                .foregroundColor(.white)
                .lineLimit(4)
                .minimumScaleFactor(0.8)
            Spacer(minLength: 0)
            if entry.more > 0 {
                Text("+\(entry.more) after this").font(.caption2).foregroundColor(.white.opacity(0.7))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .widgetBackground(teal)
    }
}

extension View {
    // iOS 17 wants the background set this way; iOS 16 uses a plain background.
    @ViewBuilder func widgetBackground(_ color: Color) -> some View {
        if #available(iOS 17.0, *) { containerBackground(color, for: .widget) } else { padding().background(color) }
    }
}

@main
struct PlekoWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PlekoNextStep", provider: StepProvider()) { entry in
            StepView(entry: entry)
        }
        .configurationDisplayName("Next step")
        .description("The one next step from pleko 360.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}
