# City Visual Research

This document seeds the city-specific visual modules for CityBlocks. The goal is
not one generic canal/coastal/grid model with palette swaps. Each city should
extend shared modules with researched surfaces, architecture, landscape,
landmarks, and orientation rules.

## Profile Shape

Each city profile maps into the independent Blender scene builder with this
shape:

- `surfaces`: paving, road, curb, quay, plaza, bridge, tactile paving, rail.
- `architecture`: facade material, roof forms, wall colors, window rhythm,
  ornament, storefronts, building spacing.
- `landscape`: local trees, ground cover, shore/river/canal edge, rock, slope,
  snow/seasonal behavior.
- `streetFurniture`: lamps, benches, bollards, railings, signs, tram wires,
  bikes, boats.
- `landmarks`: hero silhouettes, secondary motifs, visit-based detail upgrades.
- `orientation`: composition presets and camera/layout bias, such as canal belt,
  fjord harbor, river bend, hill city, skyline grid, or bayfront.
- `sources`: source URLs and notes backing the choices.

Shared archetypes should provide defaults. City profiles should override only
what is visually meaningful.

## Shared Module Candidates

These are the first reusable building blocks that the researched city profiles
should compose.

### Surface Modules

- `dutchCanalBrickQuay`: reddish/brown brick or stone quay cap, narrow road band,
  canal tree strip, bike/street edge, low bridge rail.
- `utrechtLowerWharf`: upper street, lower waterside terrace, wharf cellar/cafe
  fronts, stair/edge connector.
- `portugueseCalçada`: black/white limestone-basalt mosaic flecks; variants for
  wave, geometric, and plaza medallion patterns.
- `venetianCanalEdge`: stone paving, canal steps, mooring poles, waterline stain,
  tiny arched bridge connections.
- `nordicHarborConcrete`: muted concrete/stone promenade, clean railings, ferry
  wharf edge, snow/frost wash.
- `melbourneBluestoneLaneway`: dark basalt/bluestone lane surface, narrow service
  passage, brick side walls, tram/arcade transition.
- `tokyoTransitPaving`: asphalt street, zebra crossing, yellow tactile paving,
  platform/rail adjacency.
- `parisLimestoneBoulevard`: broad pale sidewalk/quay, tree pits, regulated block
  frontage, formal curb line.
- `thamesEmbankment`: high river wall, broad pavement, bridge landing, rail/road
  infrastructure edge.

### Landscape Modules

- `fjordMountainBackdrop`: steep green/dark slopes behind compact waterfront.
- `alpineBackdrop`: large mountains, snow caps, fir slopes, old-town foreground.
- `andesBackdrop`: dry high mountains, haze, plaza/grid foreground.
- `harborHeadland`: blue harbor, sandstone/rock edge, botanical garden or cove.
- `centralParkBreak`: large rectangular park insertion interrupting dense grid.
- `formalEuropeanGreen`: tree rows, lawns, pond/square edge, high regularity.
- `volcanicCoast`: dark basalt/rock, sparse trees, grass/turf, low coastal houses.

### Architecture Modules

- `narrowDutchGables`: thin attached houses, stepped/bell gables, tall windows,
  brick or warm plaster.
- `icelandicCorrugatedLowrise`: low pitched-roof houses, colorful cladding,
  corrugated-metal/wood texture lines.
- `hanseaticTimberRow`: colorful narrow wooden waterfront warehouses with steep
  roofs.
- `medievalWallTown`: stone wall/tower segments, red roofs, winding cobbled lanes,
  church spire skyline.
- `haussmannBlock`: cream stone facade, mansard roof, aligned cornice, balconies,
  shop ground floor.
- `londonBrickTerrace`: London stock brick, sash windows, stoops/basements,
  slate/mansard roof.
- `melbourneVictorian`: polychrome brick, cast-iron balcony, bluestone base,
  ornate parapet.
- `manhattanArtDecoTower`: stepped high-rise massing, vertical window rhythm,
  rooftop spire/detail.
- `sydneyShellLandmark`: repeated white shell/sail roof forms on a harbor plinth.

### Composition Modules

- `heroLandmarkBreathingRoom`: reserve plaza/water/green space around a landmark
  so it reads as the subject, not another block.
- `waterfrontRow`: line a water edge with distinct buildings and boats before
  filling inland blocks.
- `riverBend`: curve/offset water through the plate instead of a straight canal.
- `hillCity`: stagger terraces, stairs, and viewpoints; avoid flat full-grid fill.
- `gridWithGreenInterruption`: dense grid plus one deliberate open natural void.
- `oldTownCore`: smaller irregular lanes and plazas rather than even street grid.

## Source Confidence Matrix

This pass separates implementation-ready direction from details that still need
better primary sources.

| City | Current confidence | Notes |
|---|---:|---|
| Amsterdam | High | UNESCO supports canal-ring planning, gabled ensemble, hydraulic/urban layout. |
| Utrecht | Medium | Oudegracht wharf-level identity is clear; needs stronger official source for material detail. |
| The Hague | Medium | Binnenhof/Peace Palace identity is clear; needs official city/heritage source for streets/greens. |
| Reykjavik | Medium | Icelandic architecture source supports corrugated/colorful low-rise; needs official city/landscape source. |
| Akureyri | Low | Shares Icelandic architecture source; needs Akureyri-specific official/heritage references. |
| Oslo | Medium | Opera/Barcode geometry is well supported; needs better official waterfront/public realm source. |
| Trondheim | Medium | Bakklandet/Old Town Bridge identity is clear; needs official source and Nidaros material detail. |
| Copenhagen | High | Official Visit Copenhagen source supports Nyhavn color, canal, cobbled street, cafe/harbor life. |
| Bergen | Medium | Bryggen identity is clear; needs official/UNESCO source linked directly in this doc. |
| Helsinki | Medium | Cityscape source is useful; needs official sources for granite/coast/street material. |
| Tallinn | High | UNESCO supports upper/lower town, limestone hill, wall/fortification, skyline, medieval fabric. |
| Lisbon | Medium | Portuguese pavement is well supported; needs Lisbon-specific city source for hills/tile/street modules. |
| Venice | High | UNESCO supports lagoon-city identity; needs deeper material/bridge/source detail before implementation. |
| Zurich | Low | Needs official/heritage source for Limmat/lake old-town modules and materials. |
| Innsbruck | Medium | Golden Roof/Helbling support old-town facade motifs; needs official alpine/streetscape source. |
| Prague | High | UNESCO + Charles Bridge support bridge/old-town/castle axis; material details need care. |
| Paris | Medium | Haussmann sources strongly support block/boulevard rules; needs official source for paving/quay modules. |
| London | Medium | Architecture/embankment sources support major modules; needs official source for streets/material palette. |
| Tokyo | Low | Tactile paving source is solid but generic; needs Tokyo-specific streets/neighborhood evidence. |
| New York | Medium | Grid/Central Park direction is clear; brownstone/material source needs strengthening. |
| Sydney | High | UNESCO and Opera House sources support shell/harbor landmark; needs sandstone/terrace source. |
| Melbourne | Medium | Laneway/bluestone/Victorian direction is clear; needs official city/heritage source. |
| Santiago | Medium | Plaza/grid/Andes direction is clear; needs official source for materials/landscape modules. |

Implementation should begin with high-confidence modules that are shared across
multiple cities, while low-confidence city overrides should remain conservative
until source hardening is done.

## Material and Ordinary-Street Pass

This pass focuses on what the average tile should look like, not only the hero
landmarks.

### Low-Confidence Cities: Follow-up Findings

#### Akureyri

- Ordinary fabric: keep density low and avoid a full house grid. Use detached or
  lightly attached Icelandic low-rise buildings with colorful cladding and simple
  pitched roofs.
- Landscape: the botanical garden is unusually important for city identity. It
  sits near Eyjafjordur and supports shrubs, trees, arctic plants, temperate
  plants, and high-mountain species, so Akureyri can justify more greenery than a
  generic Icelandic coastal scene.
- Composition rule: a compact waterfront/fjord town with a garden/green module
  and mountain/fjord framing should be preferred over a dense harbor block.
- Renderer implication: add `northernBotanicalGarden` as a green cluster with
  small paths, mixed tree sizes, shrubs, and optional greenhouse/wood-house cues.
- Source:
  - https://en.wikipedia.org/wiki/Akureyri_Botanical_Garden

#### Zurich

- Ordinary fabric: Altstadt should use tight pedestrian lanes, guild-house scale,
  old-town facades, church towers, and river-edge quays rather than generic
  riverside blocks.
- Surfaces: Limmatquai, bridges, Bahnhofstrasse/Burkliplatz, and tram corridors
  give a mix of pedestrian stone/cobble, clean quay edge, and modern transit
  street.
- Landscape: Lindenhof hill and the Limmat/Sihl/Lake Zurich water system should
  create small elevation and water-orientation cues.
- Composition rule: split the old town across the Limmat and let Grossmunster and
  Fraumunster read as paired verticals. Hauptbahnhof scenes should be broader and
  more infrastructural.
- Renderer implication: add `limmatOldTownQuay` with paired riverfront buildings,
  narrow bridges, tram line, and small hill/plaza insertion.
- Source:
  - https://en.wikipedia.org/wiki/Altstadt_(Zurich)

#### Tokyo

- Ordinary fabric: use dense but small mixed-use blocks with signage, balconies,
  rooftop equipment, rail adjacency, and frequent pedestrian crossings. Avoid
  making every Tokyo scene a downtown high-rise core.
- Surfaces: tactile paving is a key Japanese/Tokyo street cue: yellow guidance
  strips and warning blocks around station/crossing modules.
- Composition rule: station/transit check-ins should dominate Tokyo layout more
  than waterfront or plaza defaults. Use compact street canyons with rail and
  pedestrian modules.
- Renderer implication: `tokyoTransitPaving` should combine zebra crossings,
  yellow tactile strips, rail/station edge, utility poles/signage, and compact
  mixed-use facades.
- Sources:
  - https://en.wikipedia.org/wiki/Tactile_paving
  - https://time.com/5553290/seiichi-miyake-google-doodle/

### Medium-Confidence Cities: Material Detail

#### The Hague

- Ordinary fabric: The Hague differs from Amsterdam/Utrecht by being more spacious
  and greener, with small medieval streets mixed with broad streets, palaces,
  diplomatic/civic buildings, and parks/estates.
- Surfaces: use formal square paving, pond edges, and broad civic streets; avoid
  continuous canal-house compression.
- Composition rule: center many scenes around Hofvijver/Binnenhof or a formal
  green/civic setback rather than dense canals.
- Renderer implication: `dutchCivicPond` module: water pond, formal stone edge,
  courtyard block, fountain/statue accent, mature trees.
- Sources:
  - https://en.wikipedia.org/wiki/The_Hague
  - https://en.wikipedia.org/wiki/Binnenhof
  - https://en.wikipedia.org/wiki/Buitenhof_(The_Hague)

#### Lisbon

- Ordinary fabric: streets and plazas should visibly use calçada portuguesa: small
  white limestone and black basalt stones in mosaic/geometric/wave patterns.
- Surfaces: the renderer can imply the pattern with sparse black/white flecks,
  alternating diagonal bands, or small wave strokes on plazas and sidewalks.
- Architecture: add azulejo hints on facades as small blue/white tile flecks or
  strips, plus balconies and warm pastel walls.
- Composition rule: hill-city steps and miradouro/viewpoint terraces matter as
  much as waterfront.
- Renderer implication: `portugueseCalçada` should support plaza-scale patterns
  and sidewalk-scale flecks. `lisbonHillStreet` should add stair/terrace offsets.
- Source:
  - https://pt.wikipedia.org/wiki/Cal%C3%A7ada_portuguesa

#### Paris

- Ordinary fabric: Haussmann blocks are an implementation rule, not just a style:
  aligned cream stone facades, regulated cornice height, mansard roofs, balconies,
  and shop bases along broad boulevards.
- Surfaces: wide boulevards with tree rows, pale sidewalks/quays, formal squares,
  and bridge landings. Medieval/tight lanes should be rare in default scenes.
- Composition rule: boulevards should terminate in landmarks or domed/civic nodes
  when possible.
- Renderer implication: `haussmannBlock` can reuse a standard height and facade
  rhythm, while `parisBoulevardAxis` reserves a broad street with trees down the
  middle or sides.
- Sources:
  - https://en.wikipedia.org/wiki/Architecture_of_Paris
  - https://en.wikipedia.org/wiki/Haussmann%27s_renovation_of_Paris

#### London

- Ordinary fabric: use London stock brick terraces, sash windows, stoops/sunken
  basement hints, slate/mansard roofs, and formal garden-square breaks.
- Surfaces: Thames Embankment should be a high retaining wall with a riverside
  walk/road/rail infrastructure feel, not a natural riverbank.
- Composition rule: London can be a mixed old-modern city: brick terrace/garden
  square foreground, Thames/bridge/civic landmark edge, glass skyline accents.
- Renderer implication: `londonBrickTerrace` plus `thamesEmbankment` should be
  enough to make ordinary London scenes distinct before adding landmarks.
- Sources:
  - https://en.wikipedia.org/wiki/Architecture_of_London
  - https://en.wikipedia.org/wiki/Thames_Embankment

#### Melbourne

- Ordinary fabric: central scenes should use laneways and arcades as structure:
  narrow service lanes, cafes/bars, street art, heritage facades, and tram streets.
- Surfaces: bluestone is a strong signature. It appears as cobbles, kerbs, gutters,
  alleys, foundations, bridges, and wharf/riverfront elements.
- Composition rule: Hoddle Grid should be dense, but interrupted by narrow
  pedestrian lanes and tram corridors rather than large generic streets.
- Renderer implication: `melbourneBluestoneLaneway` should be a narrow dark lane
  with cobbled/gutter detail, brick sidewalls, and optional street-art flecks.
- Sources:
  - https://en.wikipedia.org/wiki/Lanes_and_arcades_of_Melbourne
  - https://en.wikipedia.org/wiki/Bluestone

#### Santiago

- Ordinary fabric: Plaza de Armas is the colonial core: surrounding cathedral,
  post office, historic government/civic buildings, monuments, plaques, and metro
  station underneath.
- Surfaces: plaza paving, monument/plaque markers, dry stone/concrete streets, and
  metro/civic hardscape should be more prominent than lush parks.
- Landscape: Andes backdrop and Santa Lucia hill should be persistent composition
  options, especially for viewpoint/park check-ins.
- Renderer implication: `andesCivicPlaza` should reserve a hardscape square with
  civic facades and a mountain horizon/edge cue.
- Source:
  - https://es.wikipedia.org/wiki/Plaza_de_Armas_de_Santiago

### Implementation Priority From Research

1. Build surface renderers first: `portugueseCalçada`,
   `melbourneBluestoneLaneway`, `tokyoTransitPaving`, `parisLimestoneBoulevard`,
   `thamesEmbankment`, and `dutchCanalBrickQuay`.
2. Build composition rules second: `heroLandmarkBreathingRoom`, `riverBend`,
   `hillCity`, `waterfrontRow`, and `gridWithGreenInterruption`.
3. Add ordinary architecture families third: `haussmannBlock`,
   `londonBrickTerrace`, `narrowDutchGables`, `icelandicCorrugatedLowrise`,
   `hanseaticTimberRow`, and `melbourneVictorian`.
4. Add landmark variants after ordinary fabric improves, so hero landmarks sit in
   credible local context instead of floating in generic blocks.

## Preview QA Notes

The current previews are built with `npm run demo` from the checked-in Blender
renders in `assets/cities/`. The source scenes and build script live in
`assets/cities/*.blend` and `scripts/blender/build_city_assets.py`.

### 2026-07-12 Profile Slice

- Amsterdam: composition is improved by tighter size, canal/plaza breathing room,
  and Dutch gable palettes. Remaining issue: landmark tower still dominates as a
  generic clock-tower form; canal-house rows need more narrow facade variation.
- Tokyo: central transit crossing/plaza now creates real negative space and makes
  tactile/crossing details visible. Remaining issue: Tokyo Tower is still rendered
  as a generic tower; add lattice/spire landmark variant before calling Tokyo
  premium.
- Lisbon: waterfront gives useful breathing room and calçada detail is present,
  but the city still needs hill/terrace geometry and stronger pastel/tile facade
  cues.
- Paris: Haussmann-style ordinary blocks improved city coherence with cream
  facades, mansard roofs, and boulevard tree/limestone cues. Remaining issue:
  Eiffel Tower needs a dedicated lattice landmark variant.
- Melbourne: Victorian/brick palette and lower-rise blocks improved identity;
  bluestone detail is present. Remaining issue: laneways/arcades need a stronger
  spatial module, not just surface marks.

Next premium pass should focus on landmark silhouettes and composition modules,
not simply adding more surface flecks.

## Research Seeds

### Amsterdam

- Orientation: concentric canal arcs, radial cross streets, bridges, narrow
  water corridors, gabled house rows.
- Surfaces: canal quays and embankments should be stronger than generic cobble;
  use brick/stone quay edges, bridge caps, and narrow street bands along water.
- Architecture: narrow gabled houses, 17th/18th-century facade rhythm, mixed but
  cohesive canal-house fronts.
- Landscape: rows of canal trees, small inner gardens, houseboats, compact
  planted edges rather than broad parks.
- Landmark bias: Rijksmuseum, Centraal Station, Westerkerk/Westertoren should
  receive more breathing room and canal alignment.
- Sources:
  - https://whc.unesco.org/en/list/1349/
  - https://en.wikipedia.org/wiki/Canals_of_Amsterdam

### Utrecht

- Orientation: a central old canal with lower wharf level; city composition
  should show vertical layering, not just water plus streets.
- Surfaces: upper street edge plus lower waterside quay; wharf stairs/ramps can
  become a small signature module.
- Architecture: medieval canal houses and warehouses, cafes/restaurants at lower
  wharf level.
- Landscape: tighter old-town green pockets; less formal canal belt than
  Amsterdam.
- Landmark bias: Dom Tower should be the dominant vertical anchor.
- Sources:
  - https://en.wikipedia.org/wiki/Oudegracht

### The Hague

- Orientation: civic/government city with formal ponds, palace/court complexes,
  museum blocks, generous greens, and a beach/Scheveningen secondary context.
- Surfaces: refined Dutch brick/stone streets, formal square paving, pond edges
  around the Binnenhof/Hofvijver, plus broader boulevards than Amsterdam/Utrecht.
- Architecture: Gothic Binnenhof/Ridderzaal forms, Neo-Renaissance Peace Palace,
  stately museum/civic buildings, less narrow-gabled density than Amsterdam.
- Landscape: formal lawns, mature trees, pond reflections, and optional dune/coast
  accents for Scheveningen-linked check-ins.
- Landmark bias: Binnenhof should sit by a pond edge; Peace Palace should use a
  formal garden/green setback instead of dense row-house adjacency.
- Sources:
  - https://en.wikipedia.org/wiki/Binnenhof
  - https://en.wikipedia.org/wiki/Peace_Palace
  - https://en.wikipedia.org/wiki/Buitenhof_(The_Hague)

### Reykjavik

- Orientation: low-rise coastal city, harbor edge, broad sky, volcanic/basalt
  landscape cues.
- Surfaces: muted asphalt/stone, harbor concrete, dark volcanic rock accents.
- Architecture: low-rise houses with pitched roofs, colorful facades, wood or
  corrugated metal cladding, plus modern concrete/glass landmarks.
- Landscape: sparse trees, dark rocks, grass/turf references, snow/fog/wind
  weathering.
- Landmark bias: Hallgrimskirkja should echo basalt cliff geometry; Harpa should
  use angular glass facets; Perlan should use dome/tank geometry.
- Sources:
  - https://en.wikipedia.org/wiki/Architecture_of_Iceland

### Akureyri

- Orientation: compact coastal/fjord town, lower density than Reykjavik, stronger
  mountain/fjord framing.
- Surfaces: harbor edge, simple roads, snowy or grassy slopes depending season.
- Architecture: pitched-roof low-rise Icelandic forms with colorful cladding.
- Landscape: botanical garden/greenhouse cues, fir/deciduous mix, slopes.
- Landmark bias: Akureyrarkirkja and botanical garden should pull the scene away
  from dense house blocks.
- Sources:
  - https://en.wikipedia.org/wiki/Architecture_of_Iceland

### Oslo

- Orientation: fjord-facing capital with a modern waterfront layer in Bjørvika,
  forested/hilly backdrop, and older fortress/civic anchors.
- Surfaces: white stone/marble/granite plaza language around the Opera House,
  harbor promenades, dark asphalt streets, and waterfront boardwalk/concrete.
- Architecture: contrast historic Akershus stone massing with contemporary
  angular/glass waterfront buildings; Opera House should read as a low sloping
  white plane rising from the fjord.
- Landscape: Oslofjord water, wooded hills/islands, winter snow on broad hardscape
  and rooftops.
- Landmark bias: Opera House belongs on the water edge with a walkable sloped
  roof; Akershus should be a stone fortress module; Barcode/Munch can form a
  thin high-rise waterfront strip.
- Sources:
  - https://en.wikipedia.org/wiki/Oslo_Opera_House
  - https://en.wikipedia.org/wiki/Barcode_Project

### Trondheim

- Orientation: Nidelva river bend, old wooden Bakklandet quarter, Old Town Bridge,
  cathedral/fortress verticals.
- Surfaces: narrow lanes, timber/stone bridge decks, river wharf edges, muted
  cobble/brick around older streets.
- Architecture: small colorful wooden houses in tight rows for Bakklandet; stone
  Gothic cathedral massing for Nidaros; fortress on raised ground.
- Landscape: river water should curve/edge the scene rather than appear as a
  straight canal; use green slopes and wet Nordic weathering.
- Landmark bias: Old Town Bridge should be a red portal bridge over Nidelva;
  Nidaros Cathedral should dominate with stone towers and a larger footprint.
- Sources:
  - https://en.wikipedia.org/wiki/Bakklandet
  - https://en.wikipedia.org/wiki/Old_Town_Bridge

### Copenhagen

- Orientation: harbor/canal city with clean public realm and bike-first streets.
- Surfaces: smooth harbor promenades, brick/cobble lanes, water-edge decks.
- Architecture: Nyhavn-style colorful 17th/18th-century townhouses for the
  historic module; cleaner modern harbor architecture for newer scenes.
- Landscape: harbor baths, street trees, small formal green spaces.
- Landmark bias: Nyhavn should be a colored waterfront-row module with old ships.
- Sources:
  - https://www.visitcopenhagen.com/copenhagen/planning/nyhavn-gdk474735
  - https://en.wikipedia.org/wiki/Nyhavn

### Bergen

- Orientation: fjord harbor surrounded by mountains; compact waterfront rows
  should sit against steep green/rocky background cues.
- Surfaces: wharf timber/stone, harbor water, narrow lanes.
- Architecture: Bryggen-style colorful wooden commercial buildings, steep roofs,
  repeated narrow warehouse fronts.
- Landscape: seven-mountain/fjord framing, wet weather, dark green slopes.
- Landmark bias: Bryggen should be a hero row rather than a single civic block.
- Sources:
  - https://en.wikipedia.org/wiki/Bryggen

### Helsinki

- Orientation: Baltic harbor, Senate Square/white neoclassical center, granite
  and island/coast cues.
- Surfaces: granite/stone plazas, clean tram/street corridors, harbor edges.
- Architecture: neoclassical white center, National Romantic/Jugend details,
  granite/stone churches, modern wood/glass civic forms.
- Landscape: esplanade park strips, rocky coastline, snow-friendly roofs/plazas.
- Landmark bias: Helsinki Cathedral and Central Station need separate silhouette
  modules; Oodi can use a modern wave/wood profile.
- Sources:
  - https://en.wikipedia.org/wiki/Helsinki

### Tallinn

- Orientation: intact medieval/Hanseatic old town, city walls, towers, sloped
  upper/lower town, red roofs, tight cobbled lanes.
- Surfaces: cobblestone should be heavy and irregular; use limestone/stone wall
  bases, small plaza stones, and fortified gate/threshold details.
- Architecture: gabled merchant houses, Gothic civic buildings, church spires,
  defensive wall/tower modules, red/brown pitched roofs.
- Landscape: compact old-town green pockets and views from upper town; snow/frost
  should collect on medieval roofs and wall tops.
- Landmark bias: Alexander Nevsky Cathedral uses onion/dome accents; Town Hall
  and walls should provide medieval skyline identity.
- Sources:
  - https://whc.unesco.org/en/list/822/
  - https://en.wikipedia.org/wiki/Tallinn_Old_Town
  - https://en.wikipedia.org/wiki/Architecture_of_Estonia
  - https://en.wikipedia.org/wiki/Walls_of_Tallinn

### Lisbon

- Orientation: hill city above river/harbor; streets should step and slope.
- Surfaces: Portuguese pavement modules: black/white limestone/basalt mosaic,
  wave/geometric plaza patterns, tiled sidewalks.
- Architecture: pastel facades, tile/azulejo hints, balconies, red/orange roofs.
- Landscape: river overlook, hills, palms/jacaranda where appropriate.
- Landmark bias: Belem Tower should sit on a water-edge stone platform.
- Sources:
  - https://en.wikipedia.org/wiki/Portuguese_pavement

### Venice

- Orientation: city-as-lagoon, narrow canals instead of roads, bridges as frequent
  connectors, campos as small paved openings, no car-street grid.
- Surfaces: stone paving, canal steps, brick/stone bridge edges, waterline stains,
  mooring poles, small docks.
- Architecture: Venetian Gothic/Renaissance palazzo fronts, warm brick, stucco,
  arched windows, terracotta roofs, balconies and loggias.
- Landscape: water is the landscape; use lagoon color, reflections, boats/gondola
  silhouettes, and almost no broad lawns.
- Landmark bias: Rialto Bridge should be a larger arched stone bridge module;
  Grand Canal scenes should prioritize palazzo rows over generic houses.
- Sources:
  - https://whc.unesco.org/en/list/394/
  - https://en.wikipedia.org/wiki/Grand_Canal_(Venice)_architecture

### Zurich

- Orientation: Limmat river and lake-edge old town, churches as twin verticals,
  compact pedestrian streets, hill viewpoints.
- Surfaces: stone/cobble pedestrian streets, river quays, bridge plazas, clean
  tram/street corridors.
- Architecture: old-town plaster/stone buildings, steep roofs, church towers,
  guild-house scale; station/museum blocks near the rail/river edge.
- Landscape: lake/river water, Lindenhof hill, controlled urban greenery, distant
  alpine hints when composition allows.
- Landmark bias: Grossmunster/Fraumunster towers should be paired across the river;
  Hauptbahnhof should use a wider station module.
- Sources:
  - https://en.wikipedia.org/wiki/Swiss_National_Museum
  - https://en.wikipedia.org/wiki/Weinplatz_(Zurich)

### Innsbruck

- Orientation: alpine old town compressed against mountains; medieval/Baroque
  street core with a constant mountain backdrop.
- Surfaces: old-town stone paving, compact plazas, Inn river edge, snowy roofs and
  mountain snowfields in winter.
- Architecture: colorful Tyrolean facades, oriel/bay windows, fresco/stucco detail,
  steep roofs; Golden Roof gets metallic roof-tile accent.
- Landscape: mountains are required for recognizability; add fir slopes, rock,
  snow caps, and river/bridge context.
- Landmark bias: Golden Roof should be a small but high-detail balcony/oriel module
  with gold tiles; Helbling House-like ornate facade can supply Baroque detail.
- Sources:
  - https://en.wikipedia.org/wiki/Goldenes_Dachl
  - https://en.wikipedia.org/wiki/Helbling_House

### Prague

- Orientation: Vltava crossing, Old Town to Lesser Town/Castle axis, medieval
  square plus stone bridge as composition spine.
- Surfaces: cobblestones, stone bridge paving, river quays, old square paving.
- Architecture: red/orange roofs, Gothic/Baroque towers, dense historic facades,
  bridge towers and statues.
- Landscape: river bend and castle hill should shape the scene; small courtyards
  and plazas beat generic parks.
- Landmark bias: Charles Bridge should be a long stone arch/statue bridge module;
  Old Town Square/Astronomical Clock can become a plaza-facing civic block.
- Sources:
  - https://whc.unesco.org/en/list/616/
  - https://en.wikipedia.org/wiki/Charles_Bridge
  - https://en.wikipedia.org/wiki/Old_Town_(Prague)

### Paris

- Orientation: Seine axis, Haussmann boulevard grid, formal parks/squares, landmark
  sightlines terminating streets.
- Surfaces: cream stone quays, broad boulevards, tree-lined sidewalks, plaza
  paving, bridges over a wider river.
- Architecture: cream limestone Haussmann blocks, regulated cornice height,
  mansard roofs, wrought-iron balconies, shop ground floors.
- Landscape: ordered street trees, formal parks, river embankments rather than
  wild green patches.
- Landmark bias: Eiffel Tower must be lattice/spire, not tower block; boulevards
  should be wide with matching facades; Seine scenes need stone embankments.
- Sources:
  - https://en.wikipedia.org/wiki/Haussmann%27s_renovation_of_Paris
  - https://en.wikipedia.org/wiki/Architecture_of_Paris

### London

- Orientation: Thames embankment, mixed historic-modern skyline, Georgian squares,
  brick terraces, bridges.
- Surfaces: river embankment walls, broad pavements, brick/stone squares, darker
  asphalt roads, rail/bridge infrastructure.
- Architecture: London stock brick terraces, Georgian/Regency stucco, slate roofs,
  Victorian civic/industrial details, modern glass skyline accents.
- Landscape: Thames river edge, formal squares/gardens, plane trees, damp/fog
  weathering.
- Landmark bias: Tower Bridge must be a bascule bridge with twin towers; Big Ben
  as Gothic clock tower; St Paul's as dome module.
- Sources:
  - https://en.wikipedia.org/wiki/Architecture_of_London
  - https://en.wikipedia.org/wiki/Thames_Embankment

### Tokyo

- Orientation: dense rail/street grid, small low-rise blocks mixed with towers,
  transit nodes as anchors.
- Surfaces: asphalt streets, painted lane/crosswalk markings, yellow tactile
  paving around stations and crossings.
- Architecture: compact mixed-use buildings, signage, balconies, rooftop units,
  glass/steel towers in grid scenes.
- Landscape: pocket parks, street trees, rivers/canals only when place context
  supports it.
- Landmark bias: Tokyo Tower should be a lattice/spire module, not a generic
  tower block.
- Sources:
  - https://en.wikipedia.org/wiki/Tactile_paving

### New York

- Orientation: Manhattan grid, high-rise core, Central Park interruption, waterfront
  edges, brownstone/low-rise neighborhood pockets.
- Surfaces: asphalt avenues, painted crosswalks, concrete sidewalks, stoops, park
  paths, river piers.
- Architecture: vertical skyline blocks, brick/brownstone row houses, water towers,
  rooftop mechanicals, fire escapes, glass/steel towers.
- Landscape: Central Park should create a strong green rectangular break; waterfront
  scenes use piers/railings rather than canals.
- Landmark bias: Empire State should use stepped Art Deco massing; park check-ins
  should open large green patches rather than adding isolated trees.
- Sources:
  - https://en.wikipedia.org/wiki/Commissioners%27_Plan_of_1811
  - https://en.wikipedia.org/wiki/Central_Park
  - https://www.newyorker.com/news/news-desk/unearthing-the-city-grid-that-would-have-been-in-central-park

### Sydney

- Orientation: harbor-first city, sandstone headlands, Opera House/Harbour Bridge,
  Royal Botanic Garden edge.
- Surfaces: sandstone steps/walls, harbor promenades, ferry wharves, road asphalt,
  coastal paths.
- Architecture: Opera House shell/sail forms, sandstone civic buildings, terrace
  houses, glass CBD towers.
- Landscape: blue harbor, coves, headlands, eucalyptus/fig tree cues, garden edge
  near Bennelong Point.
- Landmark bias: Opera House requires shell-like repeated roof forms on Bennelong
  Point; Harbour Bridge should be a steel arch backdrop/edge module.
- Sources:
  - https://whc.unesco.org/en/list/166/
  - https://en.wikipedia.org/wiki/Sydney_Opera_House

### Melbourne

- Orientation: Hoddle Grid, laneway network, tram streets, Yarra/Southbank,
  Victorian civic fabric plus high-rise core.
- Surfaces: bluestone laneways/kerbs, asphalt tram corridors, arcade floors,
  brick service lanes.
- Architecture: Victorian facades, polychrome brick, cast-iron balconies,
  bluestone institutional bases, modern towers.
- Landscape: Yarra river edge, plane trees, compact pocket parks; greenery should
  weave through laneways/plazas rather than dominate.
- Landmark bias: Flinders Street Station needs yellow facade/green dome cues;
  Federation Square can use angular patterned planes.
- Sources:
  - https://en.wikipedia.org/wiki/Lanes_and_arcades_of_Melbourne
  - https://en.wikipedia.org/wiki/Architecture_of_Melbourne

### Santiago

- Orientation: rectilinear colonial core with Plaza de Armas, Andes backdrop,
  Mapocho/park edges, modern Costanera skyline.
- Surfaces: plaza paving, dry-climate stone/concrete streets, metro/civic paving,
  park paths.
- Architecture: colonial/civic blocks around Plaza de Armas and La Moneda, modern
  glass towers, low-rise neighborhoods against a mountain skyline.
- Landscape: Andes must be a strong horizon cue; use dry Mediterranean planting,
  hills such as Santa Lucia, and broad plazas.
- Landmark bias: Costanera Center should be a slender glass tower but visually
  subordinate to the mountain backdrop; Santa Lucia should be a hill/monument
  landscape module.
- Sources:
  - https://en.wikipedia.org/wiki/Plaza_de_Armas_(Santiago)

## Open Research Passes

The tickets split the remaining research by city family:

- Dutch canal cities: Amsterdam, Utrecht, The Hague.
- Nordic/Baltic coastal cities: Reykjavik, Akureyri, Oslo, Trondheim,
  Copenhagen, Bergen, Tallinn, Helsinki.
- Alpine/central European river cities: Zurich, Innsbruck, Prague, Paris,
  London.
- Mediterranean canal/coastal cities: Lisbon, Venice.
- Global grid/Pacific cities: New York, Tokyo, Sydney, Melbourne, Santiago.

For each city, capture at least three visual facts that can become generator
parameters and at least one orientation rule that changes composition.

## Landmark Silhouette Pass (2026-07-28)

The five passes above were re-run with a much narrower brief: for each city's
real landmarks, get the actual wall/roof/accent colors, height/footprint
category, and 2-3 "must-have" silhouette details needed to tell it apart from
a generic building — the thing `landmarks.ts` was mostly not doing yet (every
"tower"-variant landmark, including the Eiffel Tower, was rendering as the
same walled clock tower). Full per-landmark writeups (sources included) live
in the session transcript; `src/engine/landmarks.ts` is the actionable output
— every entry's colors and dimensions trace back to that research.

### New render variants added

Six new `CityLandmarkVariant` shapes were implemented in `render.ts`, chosen
because each is reused by multiple researched landmarks (highest leverage
per unit of render code):

| Variant | Used for |
|---|---|
| `domedBasilica` | St Paul's, Sacré-Cœur, Panthéon, Palais Garnier, Helsinki Cathedral, Royal Exhibition Building (Melbourne), Santa Maria della Salute, St Mark's Basilica, Kurhaus |
| `onionDomeCluster` | Alexander Nevsky Cathedral, Uspenski Cathedral |
| `standingFigure` | Statue of Liberty, Cristo Rei, Little Mermaid, Cerro San Cristóbal |
| `steelArchBridge` | Sydney Harbour Bridge |
| `wedgeTower` | Flatiron Building |
| `crystalFacade` | Harpa |

Two existing variants gained parameters rather than new shapes: `stepped`
took a `crownStyle: 'mast' | 'sunburst'` field (Empire State vs. Chrysler
Building), and `tower`/`onionDomeCluster` take `hasClock`/`domeCount` so data
drives the shape instead of every instance looking identical.

### Deliberately not implemented

The research proposed ~20 more bespoke shapes (a torii gate, a ski-jump ramp,
an observation wheel, a giant onion-domed rock church, an "inside-out" frame
for Centre Pompidou, a wave-roofed library, etc.) that each fit exactly one
landmark. Building real geometry for a shape used once has a much worse
effort-to-recognizability ratio than the six above, so those landmarks were
still added to `landmarks.ts` with correct colors/height/footprint on the
*closest existing variant* rather than skipped — e.g. Meiji Shrine and
Temppeliaukio Church use `monument`/`observatory` as an approximation. A few
landmarks were left out entirely because no existing variant gets meaningfully
closer than a plain box would (Shibuya Crossing's video-screen facades, the
London Eye's wheel, Holmenkollen/Bergisel ski jumps) — adding those would cost
render code without paying off in recognizability at this diorama scale.

### Requested-city expansion (2026-07-28)

The follow-up pass adds 12 named landmarks each for Melbourne, Tallinn,
Zürich, Basel, Reykjavík/Keflavík, Geneva, Santiago, London, San Francisco,
New York, Amsterdam, Oslo, and Berlin: 156 records total. The additions are
weighted toward the visual anchors people actually recognize in a small
diorama: bridges, towers, domes, transit halls, arenas, civic buildings,
markets, memorials, and skyline silhouettes. Keflavík is represented inside
the Reykjavík collection as the airport/Blue Lagoon satellite landmarks so the
two-city travel corridor remains one coherent plate.

The selection was checked against destination-owner sources including
[Visit Melbourne](https://www.visitmelbourne.com/Regions/Melbourne/See-and-do/Art-and-culture/Architecture-and-design/Quirky-buildings),
[Visit Tallinn](https://www.visittallinn.ee/eng/visitor/see-do/),
[Switzerland Tourism on Basel](https://www.myswitzerland.com/en-gb/destinations/basel/),
[Geneva Tourism](https://www.geneve.com/en/see-do/attractions),
[SF Travel](https://www.sftravel.com/things-to-do/attractions), and
[visitBerlin](https://www.visitberlin.de/en/berlins-top-10-attractions),
alongside the existing city research above. Every record is assigned a
specialized silhouette variant and concrete wall/roof/accent palette; the
renderer then adds façade rhythm, domes, spires, cables, arches, glazing,
windows, and visit-driven detail.

`landmarksForCity()` now returns 156 entries for this requested-city set. The
remaining built-in cities retain their earlier researched coverage; ordinary
building typology (materials, roof color, window rhythm per city) continues
to come from `archetypes.ts` and `cityProfiles.ts`.
