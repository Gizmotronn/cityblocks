# Melbourne modular entity assets

Every entity is authored and exported independently. The assembled and exploded
PNGs are visual QA only; neither is a fused runtime model.

## Coordinate contract

- Units: metres
- Longitudinal/forward axis: `+X`
- Vehicle centreline: `Y = 0`
- Top of rail and wheel contact plane: `Z = 0`
- Entity origins: centred on each component footprint

## E class 6007 — Route 109

Complete assembly:

- `e-class-6007-route-109-tram.blend`
- `e-class-6007-route-109-tram.glb`
- `e-class-6007-route-109-tram.png`

Reference dimensions and configuration:

- Length: 33.45 m
- Width: 2.65 m
- Three articulated passenger sections
- Two articulation joints
- Four bogies
- Bidirectional E1 cab design

The visual target is tram 6007 from the supplied reference. The model uses the
E class Bombardier Flexity Swift proportions, raked glazed E1 cab, vertical lamp
arrays, fleet identity, Route 109 displays, Melbourne green network livery,
yellow double doors, separate glazing and panel seams, interior handrails and
seats, roof HVAC equipment, and a raised pantograph.

## Independently exportable tram modules

- `e-class-front-cab-module.blend` / `.glb`
- `e-class-rear-cab-module.blend` / `.glb`
- `e-class-centre-passenger-module.blend` / `.glb`
- `e-class-articulation-module.blend` / `.glb`
- `e-class-bogie-module.blend` / `.glb`
- `e-class-pantograph-module.blend` / `.glb`

Doors, glazing, livery panels, lamps, wipers, mirrors, wheels, suspension,
interior parts, and roof equipment also remain separate named nodes inside their
own module hierarchy.

## Modular embedded track

Complete 12 m module:

- `embedded-track-straight-12m.blend`
- `embedded-track-straight-12m.glb`
- `embedded-track-straight-12m.png`

Independent submodules:

- `embedded-track-concrete-slab-12m.blend` / `.glb`
- `embedded-track-grooved-rail-12m.blend` / `.glb`

The track uses a nominal 1.435 m gauge measured between the inner rail-head
faces. Rail top is `Z = 0`. Longer track is assembled by repeating the 12 m
module; the tram preview uses three modules.

## QA renders

- `e-class-6007-cab-detail-preview.png` — raked cab and identity inspection
- `e-class-6007-modular-exploded-preview.png` — separated module inspection
- `e-class-6007-route-109-on-track-preview.png` — wheel/rail alignment

## Flinders Street Station

Complete landmark assembly:

- `flinders-street-station.blend`
- `flinders-street-station.glb`
- `flinders-street-station.png`

The station uses a 190 m by 58 m authored placement envelope. This is a
city-scene modelling contract rather than a cadastral survey. The model keeps
the heritage composition described by Heritage Victoria: a long, one-room-deep
administration wing; a 45-degree Swanston Street entrance beneath the main
copper-clad dome; the Elizabeth Street clock tower; and railway platforms
behind the street wall.

Independently exportable landmark modules:

- `flinders-administration-wing-bay.blend` / `.glb`
- `flinders-swanston-dome-entrance.blend` / `.glb`
- `flinders-elizabeth-clock-tower.blend` / `.glb`
- `flinders-indicator-clock-row.blend` / `.glb`
- `flinders-platform-canopy-24m.blend` / `.glb`

The complete assembly repeats seven street-wing bays and eighteen 24 m canopy
modules. Both street and platform façades contain separate recessed openings,
frames, mullions, rustication courses, pilasters, cornices and roof components.
The clocks, hands, doors, steps, balconies, dormers, dome ribs, flagpole,
benches, lamps and platform signage remain individually named geometry.

Station QA renders:

- `flinders-street-station-entrance-detail.png`
- `flinders-street-station-modular-exploded-preview.png`
- `flinders-street-station-platform-overview.png`

## Melbourne Cricket Ground

Complete landmark assembly:

- `melbourne-cricket-ground.blend`
- `melbourne-cricket-ground.glb`
- `melbourne-cricket-ground.png`

The MCG uses a 256 m by 228 m authored placement envelope centred on the
playing field. Its long field axis is `+X` and grade is `Z = 0`. The envelope
is a composition contract for the Melbourne diorama rather than a survey or
real-world placement coordinate.

Independently exportable modules:

- `mcg-field.blend` / `.glb`
- `mcg-stand-quadrant.blend` / `.glb`
- `mcg-roof-quadrant.blend` / `.glb`
- `mcg-external-facade-quadrant.blend` / `.glb`
- `mcg-85m-light-tower.blend` / `.glb`
- `mcg-scoreboard.blend` / `.glb`
- `mcg-gate.blend` / `.glb`
- `mcg-yarra-park-apron.blend` / `.glb`

The complete stadium has four stepped seating levels with separate seat rows,
aisles, vomitories and hospitality bands; four cantilever roof quadrants with
radial trusses; a layered curved exterior with recessed glazing, concrete
belts, projecting bays and fins; two scoreboards; four gate modules; and six
85 m light towers. The oval contains alternating mowing bands, a cricket
square and wickets, boundary rope and AFL markings. The park apron is a
removable context module so the MCG can be integrated into a separately
authored Melbourne landscape.

MCG QA renders:

- `melbourne-cricket-ground-field-bowl-preview.png`
- `melbourne-cricket-ground-exterior-detail-preview.png`
- `melbourne-cricket-ground-modular-exploded-preview.png`

## Additional Melbourne landmark packages

The following landmarks share the metre-scale, `Z = 0` grade and
composition-driven placement contract. Their local origins are intentionally
independent of real geography.

### Rialto Towers

Complete package:

- `rialto-towers.blend` / `.glb` / `.png`

Independent modules:

- `rialto-south-tower.blend` / `.glb`
- `rialto-north-tower.blend` / `.glb`
- `rialto-podium.blend` / `.glb`

The silhouette uses two interlinked, staggered dark-blue curtain-wall towers.
The south tower is authored at 251.1 m and 63 floors; the north tower uses the
43-floor companion proportion. Chamfered footprints, repeated floor bands,
vertical glazing bays, concrete corner structure, stepped crowns, roof plant,
antennae and the gridded entry canopy remain separate named geometry.

### Former BHP House — Bourke and William Streets

Complete package:

- `former-bhp-house-bourke-street.blend` / `.glb` / `.png`

Independent modules:

- `former-bhp-house-tower.blend` / `.glb`
- `former-bhp-house-plaza.blend` / `.glb`

This is the 40-storey former BHP House at 140 William Street, on the corner of
Bourke Street. The package preserves the black curtain wall, expressed black
perimeter frame, tapering piers, five full-height cross-braced structural bays
on every face, green-glazed plant levels, roof plant, historic BHP identity,
recessed lobby and raised plaza.

### Port Melbourne docks

Complete package:

- `port-melbourne-docks.blend` / `.glb` / `.png`

Independent modules:

- `port-melbourne-container-crane.blend` / `.glb`
- `port-melbourne-container-stack.blend` / `.glb`
- `port-melbourne-quay.blend` / `.glb`
- `port-melbourne-warehouse.blend` / `.glb`
- `port-melbourne-container-ship.blend` / `.glb`

The assembled terminal has three ship-to-shore portal cranes, hoist cables,
spreaders and operator cabs; repeated corrugated containers; crane rails,
bollards and quay wall; a ribbed industrial warehouse; water basin; and a
loaded container ship. Each system can be repeated or rearranged around the
future authored river and port landscape.

### Carlton Gardens

Complete package:

- `carlton-gardens.blend` / `.glb` / `.png`

Independent modules:

- `royal-exhibition-building.blend` / `.glb`
- `carlton-hochgurtel-fountain.blend` / `.glb`
- `carlton-gardens-landscape.blend` / `.glb`

The package combines the Royal Exhibition Building with its central dome,
lantern, cupola, drum windows and ribs; long masonry nave, transept, rhythmic
window bays, pilasters and cornices; the Hochgurtel Fountain; French Fountain;
ornamental lake; formal parterres; radial avenues; and twenty mature garden
trees. The landscape and building remain separable for free city composition.

## Reference sources

- [Australian Government BITRE — Trainline 12](https://www.bitre.gov.au/sites/default/files/documents/trainline-12.pdf)
- [Public Transport Victoria — Route 109](https://www.ptv.vic.gov.au/route/timetable/722/109/)
- [Yarra Trams — Tram Track Design](https://yarratrams.com.au/media/z22nde44/infrastructure-tram-track-design.pdf)
- [Victorian Heritage Database — Flinders Street Station](https://vhd.heritage.vic.gov.au/search/nattrust_result_detail/64960)
- [City of Melbourne — Flinders Street Railway Station](https://whatson.melbourne.vic.gov.au/things-to-do/flinders-street-railway-station)
- [Our Station Flinders Street — 1905 elevation and virtual tour](https://flindersstreetstation.com.au/index.php)
- [MCG — Light Towers](https://www.mcg.org.au/about/stadium-operations/light-towers)
- [MCG — Grandstands](https://www.mcg.org.au/about/history/grandstands)
- [Rialto — History and Architecture](https://rialto.com.au/discover/)
- [Council on Vertical Urbanism — Rialto Towers](https://www.skyscrapercenter.com/building/rialto-towers/839)
- [Victorian Heritage Database — Former BHP House](https://vhd-dr.heritage.vic.gov.au/places/65883/download-report)
- [Port of Melbourne — Port Infrastructure](https://www.portofmelbourne.com/about-us/about-the-port/port-infrastructure/)
- [Museums Victoria — Royal Exhibition Building History](https://museumsvictoria.com.au/reb/stories/history/)
- [City of Melbourne — Carlton Gardens](https://whatson.melbourne.vic.gov.au/things-to-do/carlton-gardens)

Regenerate all outputs with:

```sh
/Applications/Blender.app/Contents/MacOS/Blender \
  --background \
  --factory-startup \
  --python scripts/blender/build_melbourne_e_class_assets.py
```

Regenerate Flinders Street Station with:

```sh
/Applications/Blender.app/Contents/MacOS/Blender \
  --background \
  --factory-startup \
  --python scripts/blender/build_flinders_street_station.py
```

Regenerate the Melbourne Cricket Ground with:

```sh
/Applications/Blender.app/Contents/MacOS/Blender \
  --background \
  --factory-startup \
  --python scripts/blender/build_melbourne_cricket_ground.py
```

Regenerate Rialto Towers, former BHP House, Port Melbourne docks and Carlton
Gardens in one batch with:

```sh
/Applications/Blender.app/Contents/MacOS/Blender \
  --background \
  --factory-startup \
  --python scripts/blender/build_melbourne_landmark_batch.py
```
