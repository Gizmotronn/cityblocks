# CityBlocks 🏙️

A personal, miniature city for every place you visit —
a minimal, self-owned take on [Day City](https://theday.city). Built with
Expo / React Native so it installs on iPhone today and Android next, with
home-screen widgets.

| | | |
|---|---|---|
| ![Amsterdam](docs/images/amsterdam-day2.png) | ![Night](docs/images/amsterdam-night.png) | ![Snow](docs/images/innsbruck-snow.png) |
| ![Zürich](docs/images/zurich-partly.png) | ![Thunder](docs/images/nyc-thunder.png) | ![Fog](docs/images/lisbon-fog.png) |

*The city plates are authored and rendered independently in Blender, then
bundled as raster assets for the app and widget.*

## What it does

- **A city-specific diorama per city.** Each built-in city has its own Blender
  scene with authored building geometry, varied heights, facades, roofs,
  streets, landscaping, water, and local landmark cues. The app and widget
  use the same bundled plate.
- **Live weather & clock.** Weather comes from Open-Meteo (no API key):
  rain streaks, snow that settles on roofs, fog banks, thunder, drifting
  clouds. At night windows light up, stars and the moon come out. The
  church clock shows the city's real local time.
- **Check-ins build *your* city.** Check in to a museum, café, market,
  viewpoint… and that category becomes a permanent landmark building on the
  city's plate. Your Amsterdam ends up different from anyone else's.
- **Real landmarks show up too.** Built-in cities have named landmarks
  with more detailed silhouettes — cathedrals, stations, bridges, opera
  houses, fortresses, glass towers, civic halls. If you check in to
  "Big Ben", "Rijksmuseum", "Harpa", "Flinders Street Station", etc., that
  place is matched by name/alias; the more often you visit it, the more
  often it appears in that day's block.
- **Map-backed place search.** Check-in search can call a configurable place
  search endpoint. By default it uses OpenStreetMap/Nominatim only when the
  user taps Search, not as autocomplete, and stores the selected place
  metadata so the engine can generate a custom miniature for that exact
  place.
- **Finds your city for you.** "📍 Use my location" on the Cities tab asks
  for one-time location access, matches you to the nearest built-in city if
  you're close enough, or reverse-geocodes your town/city name so you can
  found it in one tap.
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

## Built-in cities & landscapes

| Landscape | Cities |
|---|---|
| **Canal town** | Amsterdam, The Hague, Utrecht, Venice |
| **Harbor / coastal** | Reykjavík / Keflavík, Akureyri, Oslo, Copenhagen, Tallinn, Helsinki, Lisbon, Sydney, Bergen, San Francisco |
| **Riverside old town** | Trondheim, Zürich, Basel, Geneva, Prague, London, Paris, Berlin |
| **Downtown grid** | Melbourne, Santiago, New York, Tokyo |
| **Alpine village** | Innsbruck |

Every built-in city has named, researched landmarks in
`src/engine/landmarks.ts` (156 in the requested-city pass, across 27 built-in
cities) — real colors, heights, and silhouette-specific rendering, not
palette-swapped boxes. The Eiffel
Tower and Tokyo Tower are open lattice towers on splayed legs, the Empire
State Building and Chrysler Building are tiered Art-Deco setbacks with
different crowns, St Paul's/Sacré-Cœur/the Panthéon get real domes, the
Statue of Liberty and Cristo Rei are standing figures on a pedestal, and the
Sydney Harbour Bridge is a steel through-arch rather than a suspension
bridge. The current Blender pass provides independently modeled hero scenes
for the 13 primary cities, with city-specific ordinary buildings and local
landmark forms. The `.blend` files are retained beside the PNGs so the plates
can be regenerated and refined without reviving the old renderer. See
`docs/CITY_VISUAL_RESEARCH.md` for the sourced research behind the city cues.

## Run it

```bash
npm install
npm start            # scan QR with Expo Go on your iPhone
npm run web          # or run in the browser
```

Or use the Makefile:

```bash
make frontend-start  # host Expo dev server on http://localhost:8083
make frontend-stop
make backend-start   # Docker Compose service on http://localhost:8081
make backend-stop
make status
```

`make start` runs both the host frontend and the Compose service. The repo
does not yet have a separate API process; `backend-*` currently controls the
Compose-managed service layer, ready for a future API/proxy service.

- **iPhone (instant):** install [Expo Go](https://expo.dev/go), run
  `npm start`, scan the QR code. Everything except home-screen widgets
  works in Expo Go.
- **iPhone (standalone + widgets):** create a development build — see
  [docs/WIDGETS.md](docs/WIDGETS.md). Distribution via TestFlight/EAS:
  `npx eas build -p ios`.
- **Android:** the app itself already runs (`npm start`, Expo Go on
  Android). Widgets are planned; the snapshot pipeline is platform-gated
  and documented in docs/WIDGETS.md.

### Run with Docker

```bash
docker compose up --build
```

Then open `http://localhost:8081` in a browser. Expo SDK 57 serves the
development server on port `8081`, and the compose file publishes that port.

For Expo Go on a physical phone, advertise your computer's LAN address to
Expo before starting the container:

```bash
EXPO_PACKAGER_PROXY_URL=http://192.168.1.23:8081 docker compose up --build
```

Replace `192.168.1.23` with your Mac's Wi-Fi/LAN IP. The phone and computer
need to be on the same network. Native iOS/Android compilation still belongs
on the host machine or EAS; this container is for the Expo/Metro development
server, web preview, tests, and scripts.

## Development

```bash
npm run typecheck    # strict TS across app + engine + scripts
npm test             # engine test suite (determinism, geometry, rewards…)
npm run demo         # copy Blender-rendered plates to out/preview/
npm run shots        # make browser screenshots of the preview plates
```

## How it's put together

```
src/engine/          TypeScript data, lookup, weather, rewards, and asset mapping
  random.ts          seeded RNG + date keys (determinism everywhere)
  archetypes.ts      city styles & palettes
  landmarks.ts       built-in real landmarks + check-in name matching
  places.ts          place search, OSM classification, custom render inputs
  weather.ts         Open-Meteo fetch + WMO code mapping + offline fallback
  rewards.ts         XP, levels, streaks, badges, unlocks
  recommend.ts       interest profile + daily comfort/stretch/goal picks
  gazetteer.ts       built-in cities

src/app/             Expo app (Today / Cities / Journal / You tabs)
  store.tsx          state + AsyncStorage persistence + weather/clock hooks
  widget.ts          snapshot pipeline → App Group container
  components/, screens/

targets/widget/      SwiftUI WidgetKit extension (reads the snapshot)
scripts/blender/     independent Blender scene builder and render pipeline
scripts/             asset preview, screenshot tool, and tests
assets/cities/       checked-in PNG plates plus source .blend scenes
```

Design choices worth knowing:

- **Blender is the visual source of truth.**
  `scripts/blender/build_city_assets.py` clears each scene, builds the
  buildings and environment from geometry/material helpers, renders a PNG,
  and saves the `.blend` source. `src/engine/cityAssets.ts` maps the finished
  plates to the app, where `CityDiorama` displays them with React Native
  `Image`.
- **Raster plates are shared by the app and widget.** The widget snapshot code
  captures the same rendered plate, so the native consumer does not need a JS
  or Blender scene renderer.
- **Recommendations are local and explainable** (and free). The scoring
  hooks are deliberately separated so an LLM can later write the copy or
  a travel-API can supply concrete venues.

## Roadmap

- [ ] Android Glance widget (pipeline ready, consumer missing)
- [ ] Check-in place autocomplete (Foursquare/OSM)
- [x] Auto-detect city from location — "📍 Use my location" on the Cities tab
- [ ] Time-lapse: replay your city growing check-in by check-in
- [ ] Claude-written daily recommendation copy & trip digests
- [ ] Shareable plate cards from the bundled Blender plates
