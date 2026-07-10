# Home-screen widgets

The widget shows **today's diorama** for your selected city, with the city
name, live weather and a clock over it — the Day City experience on your
home screen.

## How it works

```
┌───────────── app (React Native) ─────────────┐
│ generateCity(city, date) → renderCity → SVG  │
│ SvgXml view → react-native-view-shot → PNG   │
│ PNG + meta.json → App Group shared container │
└──────────────────────┬───────────────────────┘
                       │ group.es.scroobl.cityblocks
┌──────────────────────▼───────────────────────┐
│ WidgetKit extension (targets/widget/)        │
│ reads city.png + meta.json, renders SwiftUI  │
│ timeline refreshes hourly (clock stays live) │
└──────────────────────────────────────────────┘
```

The app-side pipeline already ships in `src/app/widget.ts` and runs
automatically from the Today screen on iOS. It silently no-ops until the
native pieces below exist, so nothing here blocks day-to-day development.

## iOS setup (one-time, needs macOS + Xcode)

Widgets require an app extension, which Expo Go can't host — you need a
**development build**.

1. Install the target generator:

   ```bash
   npx expo install @bacons/apple-targets
   ```

2. Add the plugin to `app.json`:

   ```json
   "plugins": [["@bacons/apple-targets", { "appleTeamId": "YOUR_TEAM_ID" }]]
   ```

3. The widget target already lives in `targets/widget/` (config + SwiftUI
   code). Prebuild and run:

   ```bash
   npx expo prebuild -p ios --clean
   npx expo run:ios --device
   ```

4. In your Apple Developer account, make sure the App Group
   `group.es.scroobl.cityblocks` exists and is enabled for both the app id
   and the widget extension id. (`app.json` and
   `targets/widget/expo-target.config.js` already declare it.)

5. Open the app once (this writes the first snapshot), then add the
   CityBlocks widget from the home-screen widget gallery. Small, medium and
   large families are supported.

The widget updates whenever you open the app; its timeline also re-renders
hourly so the clock and "last updated" stay honest between opens. For
fully app-independent daily refreshes, a later step is moving city
generation into the extension itself or using Background App Refresh to
re-snapshot once a day.

## Android (planned)

Same pipeline, different consumer: a Glance `AppWidget` reading the PNG +
JSON from app-private storage shared via `FileProvider`. The
react-native-android-widget package can host this without hand-written
Kotlin; wire it to the identical snapshot files. The app side
(`saveWidgetSnapshot`) is already platform-gated and just needs the
Android branch filled in.

## Why image-based widgets?

WidgetKit and Glance can't run JS or render SVG. Rasterizing in the app
and treating the widget as a dumb picture frame is the same approach Day
City-style apps use — it keeps the entire art pipeline in one place (the
TypeScript engine) and both widgets trivially simple.
