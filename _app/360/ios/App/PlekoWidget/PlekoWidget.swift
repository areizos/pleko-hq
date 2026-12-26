import WidgetKit
import SwiftUI

// The Home Screen widget. It never goes online: it only shows what the app last saved in the shared box.
struct StepEntry: TimelineEntry {
    let date: Date
    let title: String
    let more: Int
}

struct StepProvider: TimelineProvider {
    private func read() -> StepEntry {
        let box = UserDefaults(suiteName: "group.es.pleko.hq")
        return StepEntry(date: Date(), title: box?.string(forKey: "title") ?? "", more: box?.integer(forKey: "more") ?? 0)
    }
    func placeholder(in context: Context) -> StepEntry { StepEntry(date: Date(), title: "Your one next step", more: 0) }
    func getSnapshot(in context: Context, completion: @escaping (StepEntry) -> Void) { completion(read()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<StepEntry>) -> Void) {
        // The app asks for a fresh picture whenever it saves a new step; this is only a safety refresh.
        completion(Timeline(entries: [read()], policy: .after(Date().addingTimeInterval(3600))))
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
