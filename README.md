# CityBlocks 🏙️

A personal, procedurally-grown miniature city for every place you visit —
a minimal, self-owned take on [Day City](https://theday.city). Built with
Expo / React Native so it installs on iPhone today and Android next, with
home-screen widgets.

| | | |
|---|---|---|
| ![Amsterdam](docs/images/amsterdam-day2.png) | ![Night](docs/images/amsterdam-night.png) | ![Snow](docs/images/innsbruck-snow.png) |
| ![Zürich](docs/images/zurich-partly.png) | ![Thunder](docs/images/nyc-thunder.png) | ![Fog](docs/images/lisbon-fog.png) |

*All of these are generated — no image assets. Same engine renders the app
screen, previews, and the widget.*

## What it does

- **A living diorama per city.** Every day each city regrows from a seed of
  `(city, date)`: new camera angle, new canals and streets, new row houses,
  church clock tower, trams, boats, trees, people. Deterministic — the app
  and the widget always agree on today's city.
- **Live weather & clock.** Weather comes from Open-Meteo (no API key):
  rain streaks, snow that settles on roofs, fog banks, thunder, drifting
  clouds. At night windows light up, stars and the moon come out. The
  church clock shows the city's real local time.
- **Check-ins build *your* city.** Check in to a museum, café, market,
  viewpoint… and that category becomes a permanent landmark building on the
  city's plate. Your Amsterdam ends up different from anyone else's.
- **Rewards for stretching.** XP pays out most for *new* kinds of places
  and *new* cities. Levels unlock plate decorations (blossom trees, boats,
  a fountain, flags, a hot-air balloon). Streaks and badges track the habit.
- **It learns who you are.** A local profile (top categories, comfort-zone
  breadth) drives three daily suggestions: a comfort pick, a comfort-zone
  stretch, and — if you've told it your goals (fitness, writing, career…) —
  a goal-aligned pick.
- **Invent cities.** Found your own city: name it, pick a style (canal
  town, riverside, harbor, alpine, downtown), optionally borrow live
  weather from a real "twin" city.

## Run it

```bash
npm install
npm start            # scan QR with Expo Go on your iPhone
npm run web          # or run in the browser
```

- **iPhone (instant):** install [Expo Go](https://expo.dev/go), run
  `npm start`, scan the QR code. Everything except home-screen widgets
  works in Expo Go.
- **iPhone (standalone + widgets):** create a development build — see
  [docs/WIDGETS.md](docs/WIDGETS.md). Distribution via TestFlight/EAS:
  `npx eas build -p ios`.
- **Android:** the app itself already runs (`npm start`, Expo Go on
  Android). Widgets are planned; the snapshot pipeline is platform-gated
  and documented in docs/WIDGETS.md.

## Development

```bash
npm run typecheck    # strict TS across app + engine + scripts
npm test             # engine test suite (determinism, geometry, rewards…)
npm run demo         # render sample dioramas to out/preview/*.svg
npm run shots        # rasterize previews to PNG (headless Chromium)
```

## How it's put together

```
src/engine/          pure TypeScript, zero dependencies — the whole product
  random.ts          seeded RNG + date keys (determinism everywhere)
  generate.ts        seed → city layout (water, streets, blocks, landmarks)
  render.ts          scene → SVG (isometric projection, light, weather)
  archetypes.ts      city styles & palettes
  weather.ts         Open-Meteo fetch + WMO code mapping + offline fallback
  rewards.ts         XP, levels, streaks, badges, unlocks
  recommend.ts       interest profile + daily comfort/stretch/goal picks
  gazetteer.ts       built-in cities

src/app/             Expo app (Today / Cities / Journal / You tabs)
  store.tsx          state + AsyncStorage persistence + weather/clock hooks
  widget.ts          snapshot pipeline → App Group container
  components/, screens/

targets/widget/      SwiftUI WidgetKit extension (reads the snapshot)
scripts/             demo renderer, screenshot tool, tests
```

Design choices worth knowing:

- **Everything visual is a pure function.** `generateCity(options)` →
  `Scene` → `renderCity(scene, weather/time)` → SVG string. No hidden
  state; a scene is fully reproducible from `(cityId, dateKey, check-ins,
  unlocks)`.
- **SVG as the single art format.** Rendered by `react-native-svg` in-app,
  by any browser for previews, and rasterized to PNG for widgets.
- **Recommendations are local and explainable** (and free). The scoring
  hooks are deliberately separated so an LLM can later write the copy or
  a travel-API can supply concrete venues.

## Roadmap

- [ ] Android Glance widget (pipeline ready, consumer missing)
- [ ] Check-in place autocomplete (Foursquare/OSM) + auto-detect city from
      location
- [ ] Time-lapse: replay your city growing check-in by check-in
- [ ] Claude-written daily recommendation copy & trip digests
- [ ] Shareable plate cards (already just an SVG → PNG away)
