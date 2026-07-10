import SwiftUI
import WidgetKit

/// CityBlocks home-screen widget.
///
/// The app writes `city.png` (today's diorama) and `meta.json` into the
/// App Group container; this widget just frames them beautifully. If the
/// app hasn't run yet today we keep showing the last snapshot — the plate
/// only regrows when the app regenerates it.

private let appGroup = "group.es.scroobl.cityblocks"

struct CityMeta: Decodable {
  var cityName: String
  var temperatureC: Double
  var condition: String
  var dateKey: String
  var updatedAt: Double
}

struct CityEntry: TimelineEntry {
  let date: Date
  let image: UIImage?
  let meta: CityMeta?
}

func loadCityEntry() -> CityEntry {
  guard
    let container = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: appGroup)
  else { return CityEntry(date: Date(), image: nil, meta: nil) }
  let image = UIImage(contentsOfFile: container.appendingPathComponent("city.png").path)
  var meta: CityMeta? = nil
  if let data = try? Data(contentsOf: container.appendingPathComponent("meta.json")) {
    meta = try? JSONDecoder().decode(CityMeta.self, from: data)
  }
  return CityEntry(date: Date(), image: image, meta: meta)
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> CityEntry {
    CityEntry(date: Date(), image: nil, meta: nil)
  }

  func getSnapshot(in context: Context, completion: @escaping (CityEntry) -> Void) {
    completion(loadCityEntry())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<CityEntry>) -> Void) {
    // Refresh hourly; the clock/weather text stays fresh even if the art
    // only changes when the app next runs.
    let next = Calendar.current.date(byAdding: .hour, value: 1, to: Date())!
    completion(Timeline(entries: [loadCityEntry()], policy: .after(next)))
  }
}

func conditionEmoji(_ c: String) -> String {
  switch c {
  case "clear": return "☀️"
  case "partly": return "⛅"
  case "overcast": return "☁️"
  case "fog": return "🌫️"
  case "drizzle": return "🌦️"
  case "rain": return "🌧️"
  case "snow": return "🌨️"
  case "thunder": return "⛈️"
  default: return "🌤️"
  }
}

struct CityBlocksWidgetView: View {
  var entry: CityEntry
  @Environment(\.widgetFamily) var family

  var body: some View {
    ZStack(alignment: .bottomLeading) {
      if let image = entry.image {
        Image(uiImage: image)
          .resizable()
          .aspectRatio(contentMode: .fill)
      } else {
        LinearGradient(
          colors: [Color(white: 0.86), Color(white: 0.78)],
          startPoint: .top, endPoint: .bottom)
        VStack {
          Text("🏙️").font(.largeTitle)
          Text("Open CityBlocks").font(.caption).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
      }
      if let meta = entry.meta {
        HStack(spacing: 6) {
          Text(meta.cityName).font(.system(.caption, design: .rounded).weight(.bold))
          Text("\(conditionEmoji(meta.condition)) \(Int(meta.temperatureC))°")
            .font(.system(.caption2, design: .rounded).weight(.semibold))
          Spacer()
          Text(entry.date, style: .time)
            .font(.system(.caption2, design: .rounded).weight(.semibold))
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(.ultraThinMaterial, in: Capsule())
        .padding(8)
      }
    }
    .containerBackground(for: .widget) { Color(white: 0.85) }
  }
}

@main
struct CityBlocksWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "CityBlocksWidget", provider: Provider()) { entry in
      CityBlocksWidgetView(entry: entry)
    }
    .configurationDisplayName("Today's City")
    .description("Your city, regrown daily with live weather.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}
