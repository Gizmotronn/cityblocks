import { ARCHETYPES } from './archetypes';
import { visualProfileForCity } from './cityProfiles';
import { landmarksForCity } from './landmarks';
import { placeColors, placeVariant } from './places';
import { combineSeeds, Rng } from './random';
import type {
  Axis,
  BuildingItem,
  CellKind,
  GenerateOptions,
  PlaceCategory,
  Scene,
  SceneItem,
  TowerItem,
} from './types';

const GRAND: PlaceCategory[] = ['museum', 'gallery', 'station', 'music'];
const AWNING: Partial<Record<PlaceCategory, string>> = {
  cafe: '#c9524a',
  restaurant: '#8a4a5c',
  shop: '#4a7fb5',
  market: '#d9a441',
  nightlife: '#7c5cb0',
};

/**
 * Generate a city diorama. Pure and deterministic: the same options always
 * produce the same scene. A new dateKey re-rolls layout AND camera angle,
 * which is what makes the widget feel alive day to day.
 */
export function generateCity(opts: GenerateOptions): Scene {
  const visualProfile = visualProfileForCity(opts.cityId);
  const N = opts.size ?? visualProfile?.defaultSize ?? 12;
  const seed = combineSeeds('cityblocks', opts.cityId, opts.dateKey);
  const rng = new Rng(seed);
  const arch = ARCHETYPES[opts.archetype];
  const surfaceModules = new Set(visualProfile?.surfaces ?? []);
  const landscapeModules = new Set(visualProfile?.landscapes ?? []);
  const architectureModules = new Set(visualProfile?.architecture ?? []);
  const compositionModules = new Set(visualProfile?.composition ?? []);
  const unlocks = new Set(opts.unlocks ?? []);
  const landmarks = (opts.landmarks ?? []).slice(0, 8);
  const landmarkVisits = new Map((opts.cityLandmarkVisits ?? []).map((v) => [v.id, v.visits]));
  const placeVisits = (opts.placeVisits ?? []).slice(0, 10);

  const cells: CellKind[][] = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => 'cobble' as CellKind)
  );
  // Cells that already host an item (building, tree cluster, ...).
  const occupied: boolean[][] = Array.from({ length: N }, () =>
    Array.from({ length: N }, () => false)
  );
  const items: SceneItem[] = [];

  const inGrid = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;
  const isBuildable = (x: number, y: number) =>
    inGrid(x, y) && cells[y][x] === 'cobble' && !occupied[y][x];
  const profileHas = (kind: 'surface' | 'landscape' | 'architecture' | 'composition', id: string): boolean => {
    if (kind === 'surface') return surfaceModules.has(id as never);
    if (kind === 'landscape') return landscapeModules.has(id as never);
    if (kind === 'architecture') return architectureModules.has(id as never);
    return compositionModules.has(id as never);
  };

  // -------------------------------------------------------------------------
  // 1. Water
  // -------------------------------------------------------------------------
  const waterCols: number[] = [];
  if (rng.chance(arch.waterChance) && arch.waterStyle !== 'none') {
    if (arch.waterStyle === 'canal') {
      const c1 = rng.int(3, N - 5);
      waterCols.push(c1);
      if (rng.chance(0.4)) {
        // Second canal, well separated.
        const c2 = c1 >= Math.floor(N / 2) ? rng.int(1, c1 - 3) : rng.int(c1 + 3, N - 2);
        waterCols.push(c2);
      }
    } else if (arch.waterStyle === 'river') {
      const c = rng.int(2, N - 4);
      waterCols.push(c, c + 1);
    } else {
      // Harbor: broad water along one edge.
      const width = rng.int(2, 3);
      for (let i = 0; i < width; i++) waterCols.push(N - 1 - i);
    }
    for (const c of waterCols) {
      for (let y = 0; y < N; y++) cells[y][c] = 'water';
    }
  }
  const hasWater = waterCols.length > 0;
  const minWater = hasWater ? Math.min(...waterCols) : -1;
  const maxWater = hasWater ? Math.max(...waterCols) : -1;
  // Contiguous water runs (two separate canals = two runs).
  const waterRuns: Array<{ start: number; end: number }> = [];
  for (const c of [...waterCols].sort((a, b) => a - b)) {
    const last = waterRuns[waterRuns.length - 1];
    if (last && c === last.end + 1) last.end = c;
    else waterRuns.push({ start: c, end: c });
  }

  // -------------------------------------------------------------------------
  // 2. Streets: vertical avenues + horizontal cross streets
  // -------------------------------------------------------------------------
  const vStreets: number[] = [];
  const hStreets: number[] = [];

  const vCandidates: number[] = [];
  for (let x = 1; x < N - 1; x++) {
    if (cells[0][x] === 'water') continue;
    // Quays: keep the column immediately next to water as street (nice edge).
    vCandidates.push(x);
  }
  // Quay streets alongside canals.
  if (hasWater && arch.waterStyle !== 'harbor') {
    if (minWater - 1 >= 0) vStreets.push(minWater - 1);
    if (maxWater + 1 < N) vStreets.push(maxWater + 1);
  } else if (arch.waterStyle === 'harbor' && hasWater) {
    if (minWater - 1 >= 0) vStreets.push(minWater - 1);
  }
  // One extra avenue away from the water.
  const farCandidates = vCandidates.filter(
    (x) => !vStreets.includes(x) && vStreets.every((s) => Math.abs(s - x) >= 3)
  );
  if (farCandidates.length > 0 && (vStreets.length === 0 || rng.chance(0.6))) {
    vStreets.push(rng.pick(farCandidates));
  }

  // 1-2 horizontal cross streets.
  const hCount = rng.int(1, 2);
  const hCandidates: number[] = [];
  for (let y = 2; y < N - 2; y++) hCandidates.push(y);
  for (let i = 0; i < hCount && hCandidates.length > 0; i++) {
    const pick = rng.pick(hCandidates);
    if (hStreets.every((s) => Math.abs(s - pick) >= 3)) hStreets.push(pick);
  }

  for (const x of vStreets) {
    for (let y = 0; y < N; y++) if (cells[y][x] === 'cobble') cells[y][x] = 'street';
  }
  for (const y of hStreets) {
    for (let x = 0; x < N; x++) {
      if (cells[y][x] === 'cobble') cells[y][x] = 'street';
      // A cross street over water becomes a bridge (one per water run).
      const run = waterRuns.find((r) => r.start === x);
      if (cells[y][x] === 'water' && run) {
        items.push({ kind: 'bridge', x, y, axis: 'x', span: run.end - run.start + 1 });
      }
    }
  }
  if (profileHas('surface', 'tokyoTransitPaving')) {
    const cx = Math.floor(N / 2);
    const cy = Math.floor(N / 2);
    for (let x = 1; x < N - 1; x++) if (cells[cy][x] === 'cobble') cells[cy][x] = 'street';
    for (let y = 1; y < N - 1; y++) if (cells[y][cx] === 'cobble') cells[y][cx] = 'street';
    for (let yy = Math.max(1, cy - 1); yy <= Math.min(N - 2, cy + 1); yy++) {
      for (let xx = Math.max(1, cx - 1); xx <= Math.min(N - 2, cx + 1); xx++) {
        if (cells[yy][xx] !== 'water') cells[yy][xx] = (xx === cx || yy === cy) ? 'street' : 'plaza';
      }
    }
  }

  // Street lamps along the avenues, one side chosen at random per lamp.
  for (const x of vStreets) {
    for (let y = 0; y < N; y++) {
      if (cells[y][x] === 'street' && rng.chance(0.3)) {
        items.push({ kind: 'lamp', x: x + (rng.chance(0.5) ? 0.14 : 0.86), y: y + 0.5 });
      }
    }
  }
  for (const y of hStreets) {
    for (let x = 0; x < N; x++) {
      if (cells[y][x] === 'street' && rng.chance(0.3)) {
        items.push({ kind: 'lamp', x: x + 0.5, y: y + (rng.chance(0.5) ? 0.14 : 0.86) });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3. Parks + plaza
  // -------------------------------------------------------------------------
  const wantsParks =
    1 +
    (landmarks.includes('park') || landmarks.includes('sport') ? 1 : 0) +
    (profileHas('landscape', 'formalEuropeanGreen') || profileHas('composition', 'hillCity') ? 1 : 0);
  let parksPlaced = 0;
  for (let attempt = 0; attempt < 40 && parksPlaced < wantsParks; attempt++) {
    const w = rng.int(2, 3);
    const d = rng.int(2, 2);
    const x = rng.int(0, N - w);
    const y = rng.int(0, N - d);
    let ok = true;
    for (let yy = y; yy < y + d; yy++)
      for (let xx = x; xx < x + w; xx++) if (!isBuildable(xx, yy)) ok = false;
    if (!ok) continue;
    for (let yy = y; yy < y + d; yy++)
      for (let xx = x; xx < x + w; xx++) cells[yy][xx] = 'park';
    parksPlaced++;
  }

  // Plaza: 2x2 open square, prefers to touch a street.
  let plaza: { x: number; y: number } | null = null;
  for (let attempt = 0; attempt < 40 && !plaza; attempt++) {
    const x = rng.int(1, N - 3);
    const y = rng.int(1, N - 3);
    let ok = true;
    for (let yy = y; yy < y + 2; yy++)
      for (let xx = x; xx < x + 2; xx++) if (!isBuildable(xx, yy)) ok = false;
    if (!ok) continue;
    plaza = { x, y };
    for (let yy = y; yy < y + 2; yy++)
      for (let xx = x; xx < x + 2; xx++) cells[yy][xx] = 'plaza';
  }

  // -------------------------------------------------------------------------
  // 4. Landmarks (before the generic fill claims the good spots)
  // -------------------------------------------------------------------------
  const claim = (x: number, y: number, w: number, d: number) => {
    for (let yy = y; yy < y + d; yy++) for (let xx = x; xx < x + w; xx++) occupied[yy][xx] = true;
  };
  const reserveBreathingRoom = (x: number, y: number, w: number, d: number) => {
    if (!profileHas('composition', 'heroLandmarkBreathingRoom')) return;
    for (let yy = Math.max(0, y - 1); yy < Math.min(N, y + d + 1); yy++) {
      for (let xx = Math.max(0, x - 1); xx < Math.min(N, x + w + 1); xx++) {
        const inside = xx >= x && xx < x + w && yy >= y && yy < y + d;
        if (inside || occupied[yy][xx] || cells[yy][xx] === 'water' || cells[yy][xx] === 'street') continue;
        const green =
          profileHas('landscape', 'formalEuropeanGreen') ||
          profileHas('landscape', 'hillCity') ||
          (profileHas('composition', 'waterfrontRow') && rng.chance(0.35));
        cells[yy][xx] = green && rng.chance(0.5) ? 'park' : 'plaza';
      }
    }
  };
  const findSpot = (w: number, d: number): { x: number; y: number } | null => {
    for (let attempt = 0; attempt < 80; attempt++) {
      const x = rng.int(0, N - w);
      const y = rng.int(0, N - d);
      let ok = true;
      for (let yy = y; yy < y + d; yy++)
        for (let xx = x; xx < x + w; xx++) if (!isBuildable(xx, yy)) ok = false;
      if (ok) return { x, y };
    }
    return null;
  };

  // Real city landmarks. Every built-in city can surface one or more named
  // landmarks, and logged visits weight those landmarks into more days.
  const cityLandmarks = landmarksForCity(opts.cityId);
  const selectedCityLandmarks = cityLandmarks
    .map((landmark) => {
      const visits = landmarkVisits.get(landmark.id) ?? 0;
      const chance = Math.min(0.92, 0.28 + visits * 0.18);
      return { landmark, visits, show: rng.chance(chance), score: visits * 10 + rng.next() };
    })
    .filter((entry) => entry.show)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.min(4, cityLandmarks.length));
  if (selectedCityLandmarks.length === 0 && cityLandmarks.length > 0) {
    const totalWeight = cityLandmarks.reduce((sum, landmark) => sum + 1 + (landmarkVisits.get(landmark.id) ?? 0) * 3, 0);
    let ticket = rng.next() * totalWeight;
    for (const landmark of cityLandmarks) {
      ticket -= 1 + (landmarkVisits.get(landmark.id) ?? 0) * 3;
      if (ticket <= 0) {
        selectedCityLandmarks.push({ landmark, visits: landmarkVisits.get(landmark.id) ?? 0, show: true, score: 0 });
        break;
      }
    }
  }
  for (const { landmark, visits } of selectedCityLandmarks) {
    const spot = findSpot(landmark.w, landmark.d);
    if (!spot) continue;
    claim(spot.x, spot.y, landmark.w, landmark.d);
    reserveBreathingRoom(spot.x, spot.y, landmark.w, landmark.d);
    items.push({
      kind: 'cityLandmark',
      id: landmark.id,
      name: landmark.name,
      variant: landmark.variant,
      x: spot.x,
      y: spot.y,
      w: landmark.w,
      d: landmark.d,
      h: landmark.h + Math.min(0.8, visits * 0.12),
      wall: landmark.wall,
      roof: landmark.roof,
      accent: landmark.accent,
      visits,
      hasClock: landmark.hasClock ?? false,
      crownStyle: landmark.crownStyle,
      domeCount: landmark.domeCount,
    });
  }

  const selectedPlaces = placeVisits
    .map((place) => {
      const chance = Math.min(0.96, 0.42 + place.visits * 0.18);
      return { place, show: rng.chance(chance), score: place.visits * 9 + rng.next() };
    })
    .filter((entry) => entry.show)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  if (selectedPlaces.length === 0 && placeVisits.length > 0) {
    const totalWeight = placeVisits.reduce((sum, place) => sum + 1 + place.visits * 3, 0);
    let ticket = rng.next() * totalWeight;
    for (const place of placeVisits) {
      ticket -= 1 + place.visits * 3;
      if (ticket <= 0) {
        selectedPlaces.push({ place, show: true, score: 0 });
        break;
      }
    }
  }
  for (const { place } of selectedPlaces) {
    const variant = placeVariant(place);
    const wide = variant === 'station' || variant === 'museum' || variant === 'opera';
    const w = wide && rng.chance(0.55) ? 2 : 1;
    const d = rng.chance(0.3) ? 2 : 1;
    const spot = findSpot(w, d);
    if (!spot) continue;
    claim(spot.x, spot.y, w, d);
    if (place.visits >= 3) reserveBreathingRoom(spot.x, spot.y, w, d);
    const colors = placeColors(place.id, place.category);
    const baseH = variant === 'tower' ? 5.8 : variant === 'station' || variant === 'museum' ? 3.6 : 3.1;
    items.push({
      kind: 'cityLandmark',
      id: place.id,
      name: place.name,
      variant,
      x: spot.x,
      y: spot.y,
      w,
      d,
      h: baseH + Math.min(1.2, place.visits * 0.18),
      wall: colors.wall,
      roof: colors.roof,
      accent: colors.accent,
      visits: place.visits,
    });
  }

  // Church with clock tower — the centerpiece on most plates.
  if (rng.chance(0.9)) {
    const spot = findSpot(3, 2);
    if (spot) {
      claim(spot.x, spot.y, 3, 2);
      const nave: BuildingItem = {
        kind: 'building',
        x: spot.x + 1,
        y: spot.y,
        w: 2,
        d: 2,
        floors: 2.4,
        wall: rng.pick(arch.walls.slice(0, 3)),
        roof: rng.pick(arch.roofs),
        roofType: 'gable',
        ridgeAxis: 'x',
      };
      const tower: TowerItem = {
        kind: 'tower',
        x: spot.x,
        y: spot.y + 0.5,
        w: 1,
        d: 1,
        h: rng.range(5.6, 7),
        spire: rng.chance(0.6) ? 'pyramid' : 'onion',
        clock: true,
        wall: nave.wall,
        roof: rng.chance(0.5) ? '#5e7d8c' : nave.roof,
      };
      items.push(nave, tower);
    }
  }

  // Check-in landmarks.
  let grandCount = 0;
  for (const cat of landmarks) {
    if (cat === 'park' || cat === 'sport') continue; // handled via parks
    if (cat === 'viewpoint') {
      const spot = findSpot(1, 1);
      if (spot) {
        claim(spot.x, spot.y, 1, 1);
        items.push({
          kind: 'tower',
          x: spot.x,
          y: spot.y,
          w: 1,
          d: 1,
          h: rng.range(4.5, 6),
          spire: 'flat',
          clock: false,
          wall: rng.pick(arch.walls),
          roof: rng.pick(arch.roofs),
        });
      }
      continue;
    }
    if (GRAND.includes(cat) && grandCount < 3) {
      const spot = findSpot(2, 2);
      if (spot) {
        claim(spot.x, spot.y, 2, 2);
        grandCount++;
        items.push({
          kind: 'building',
          x: spot.x,
          y: spot.y,
          w: 2,
          d: 2,
          floors: cat === 'station' ? 2.2 : 2.8,
          wall: cat === 'museum' ? '#e3d7be' : rng.pick(arch.walls),
          roof: cat === 'station' ? '#6e8794' : rng.pick(arch.roofs),
          roofType: cat === 'station' ? 'mansard' : rng.pick(['mansard', 'gable', 'hip']),
          ridgeAxis: rng.chance(0.5) ? 'x' : 'y',
          landmark: cat,
        });
      }
      continue;
    }
    const awning = AWNING[cat];
    if (awning) {
      const spot = findSpot(1, 1);
      if (spot) {
        claim(spot.x, spot.y, 1, 1);
        items.push({
          kind: 'building',
          x: spot.x,
          y: spot.y,
          w: 1,
          d: 1,
          floors: rng.int(2, 3),
          wall: rng.pick(arch.walls),
          roof: rng.pick(arch.roofs),
          roofType: 'gable',
          ridgeAxis: rng.chance(0.5) ? 'x' : 'y',
          landmark: cat,
          awning,
          fancyGable: rng.chance(arch.fancyGableChance),
        });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 5. Generic building fill (row houses)
  // -------------------------------------------------------------------------
  const openSpaceChance =
    0.19 +
    (profileHas('composition', 'heroLandmarkBreathingRoom') ? 0.04 : 0) +
    (profileHas('composition', 'oldTownCore') ? 0.05 : 0) +
    (profileHas('composition', 'hillCity') ? 0.07 : 0);
  const bigFootprintChance = profileHas('composition', 'oldTownCore') ? 0.08 : 0.18;
  const wideFootprintChance = profileHas('composition', 'oldTownCore') ? 0.2 : 0.3;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!isBuildable(x, y)) continue;
      // Leave breathing room: some cells become courtyards / trees.
      if (rng.chance(openSpaceChance)) {
        occupied[y][x] = true;
        const asPaving = rng.chance(profileHas('surface', 'tokyoTransitPaving') || profileHas('surface', 'melbourneBluestoneLaneway') ? 0.42 : 0.18);
        if (asPaving) {
          cells[y][x] = 'plaza';
        } else if (rng.chance(0.75)) {
          cells[y][x] = profileHas('landscape', 'hillCity') && rng.chance(0.5) ? 'park' : cells[y][x];
          items.push({
            kind: 'tree',
            x: x + rng.range(0.35, 0.65),
            y: y + rng.range(0.35, 0.65),
            size: rng.range(0.7, 1.05),
            variant: arch.firTrees ? 'fir' : 'round',
          });
        }
        continue;
      }
      // Try bigger footprints occasionally, otherwise narrow row house.
      let w = 1;
      let d = 1;
      if (rng.chance(bigFootprintChance) && isBuildable(x + 1, y) && isBuildable(x, y + 1) && isBuildable(x + 1, y + 1)) {
        w = 2;
        d = 2;
      } else if (rng.chance(wideFootprintChance) && isBuildable(x + 1, y)) {
        w = 2;
      } else if (rng.chance(wideFootprintChance) && isBuildable(x, y + 1)) {
        d = 2;
      }
      claim(x, y, w, d);
      // Row houses present their gable to the canal/street: ridge runs
      // perpendicular to the nearest water column when close, else random.
      let ridgeAxis: Axis = w > d ? 'x' : d > w ? 'y' : rng.chance(0.5) ? 'x' : 'y';
      if (hasWater && Math.abs(x - minWater) <= 2 && w === d) ridgeAxis = 'x';
      let floors =
        rng.int(arch.floorRange[0], arch.floorRange[1]) +
        (w * d > 1 ? 0 : rng.chance(0.3) ? 1 : 0);
      let wall = rng.pick(arch.walls);
      let roof = rng.pick(arch.roofs);
      let roofType: BuildingItem['roofType'] = rng.chance(0.12)
        ? 'flat'
        : w === d && w > 1 && rng.chance(0.35)
          ? 'hip'
          : 'gable';
      let fancyGable = rng.chance(arch.fancyGableChance);
      let awning = rng.chance(0.08) ? rng.pick(['#c9524a', '#4a7fb5', '#d9a441']) : undefined;

      if (profileHas('architecture', 'compactTokyoMixedUse')) {
        floors = rng.int(3, 6);
        wall = rng.pick(['#d8dadd', '#c8cdd2', '#e1ded6', '#bfc5ca', '#d4d0c7']);
        roof = rng.pick(['#6f7478', '#7f8386', '#5e666d', '#8a8175']);
        roofType = rng.chance(0.62) ? 'flat' : 'gable';
        fancyGable = false;
        awning = rng.chance(0.18) ? rng.pick(['#d9b63f', '#c9524a', '#4a7fb5', '#f2efe6']) : undefined;
      } else if (profileHas('architecture', 'haussmannBlock')) {
        floors = rng.int(4, 5);
        wall = rng.pick(['#e8dfcf', '#ded4c3', '#d8ccba', '#ece4d6']);
        roof = rng.pick(['#6f7a83', '#77828b', '#5f6870']);
        roofType = rng.chance(0.78) ? 'mansard' : 'flat';
        fancyGable = false;
        awning = rng.chance(0.12) ? rng.pick(['#263f5f', '#7d2f38', '#2f5c4a']) : undefined;
      } else if (profileHas('architecture', 'melbourneVictorian')) {
        floors = rng.int(2, 4);
        wall = rng.pick(['#c98261', '#b87458', '#d6c6ad', '#b9b1a6', '#d0b26a']);
        roof = rng.pick(['#666b6d', '#7b6f62', '#8a5a4a']);
        roofType = rng.chance(0.42) ? 'flat' : 'gable';
        fancyGable = false;
        awning = rng.chance(0.16) ? rng.pick(['#c9524a', '#2f5c4a', '#d9a441']) : undefined;
      } else if (profileHas('architecture', 'narrowDutchGables')) {
        floors = rng.int(3, 4);
        wall = rng.pick(['#d3b891', '#c9a97f', '#b98f6f', '#e8dbc2', '#dccaa9']);
        roof = rng.pick(['#8a5a4a', '#96604e', '#7d7468']);
        roofType = 'gable';
        fancyGable = rng.chance(0.82);
      }
      items.push({
        kind: 'building',
        x,
        y,
        w,
        d,
        floors,
        wall,
        roof,
        roofType,
        ridgeAxis,
        fancyGable,
        awning,
      });
    }
  }

  // -------------------------------------------------------------------------
  // 6. Life: trees, tram, boats, people, unlock decorations
  // -------------------------------------------------------------------------
  // Trees in parks + blossoms if unlocked.
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (cells[y][x] === 'park') {
        const n = rng.int(1, 2);
        for (let i = 0; i < n; i++) {
          items.push({
            kind: 'tree',
            x: x + rng.range(0.25, 0.75),
            y: y + rng.range(0.25, 0.75),
            size: rng.range(0.6, 1.0),
            variant:
              unlocks.has('blossom') && rng.chance(0.35)
                ? 'blossom'
                : arch.firTrees
                  ? 'fir'
                  : 'round',
          });
        }
      }
    }
  }
  // Trees along quays.
  if (hasWater && arch.waterStyle !== 'harbor') {
    for (const qx of [minWater - 1, maxWater + 1]) {
      if (qx < 0 || qx >= N) continue;
      for (let y = 0; y < N; y++) {
        if (cells[y][qx] === 'street' && rng.chance(0.22)) {
          items.push({
            kind: 'tree',
            x: qx + (qx < minWater ? 0.72 : 0.28),
            y: y + rng.range(0.3, 0.7),
            size: rng.range(0.55, 0.8),
            variant: unlocks.has('blossom') && rng.chance(0.4) ? 'blossom' : 'round',
          });
        }
      }
    }
  }

  // Tram rolling along a street.
  if (rng.chance(arch.tramChance)) {
    if (vStreets.length > 0 && (hStreets.length === 0 || rng.chance(0.5))) {
      const x = rng.pick(vStreets);
      items.push({ kind: 'tram', x: x + 0.5, y: rng.range(1.5, N - 1.5), axis: 'y', color: arch.tramColor });
    } else if (hStreets.length > 0) {
      const y = rng.pick(hStreets);
      items.push({ kind: 'tram', x: rng.range(1.5, N - 1.5), y: y + 0.5, axis: 'x', color: arch.tramColor });
    }
  }

  // Boats.
  if (hasWater) {
    const nBoats = unlocks.has('boats') ? rng.int(2, 3) : rng.int(0, 1) + (arch.waterStyle === 'harbor' ? 1 : 0);
    for (let i = 0; i < nBoats; i++) {
      const bx = rng.pick(waterCols);
      const by = rng.range(1.2, N - 1.2);
      // Keep boats away from the bridge row.
      if (hStreets.some((h) => Math.abs(h + 0.5 - by) < 1.2)) continue;
      items.push({
        kind: 'boat',
        x: bx + 0.5,
        y: by,
        axis: 'y',
        color: rng.pick(['#f0ede6', '#dfe6e8', '#e8ddc8']),
      });
    }
  }

  // People: plaza + quays + parks.
  const peopleSpots: Array<[number, number]> = [];
  if (plaza) {
    for (let i = 0; i < rng.int(3, 5); i++) {
      peopleSpots.push([plaza.x + rng.range(0.2, 1.8), plaza.y + rng.range(0.2, 1.8)]);
    }
  }
  if (hasWater && minWater - 1 >= 0) {
    for (let i = 0; i < rng.int(1, 3); i++) {
      peopleSpots.push([minWater - 1 + rng.range(0.2, 0.6), rng.range(1, N - 1)]);
    }
  }
  for (const [px, py] of peopleSpots) {
    items.push({
      kind: 'person',
      x: px,
      y: py,
      color: rng.pick(['#8a5c4a', '#4a6a8a', '#7c5cb0', '#3f7d5f', '#b0685c', '#5c5652']),
    });
  }

  // Unlock decorations.
  if (unlocks.has('fountain') && plaza) {
    items.push({ kind: 'fountain', x: plaza.x + 1, y: plaza.y + 1 });
  }
  if (unlocks.has('balloon')) {
    items.push({
      kind: 'balloon',
      x: rng.range(2, N - 2),
      y: rng.range(2, N - 2),
      color: rng.pick(['#c9524a', '#d9a441', '#4a7fb5']),
    });
  }
  if (unlocks.has('flags')) {
    for (const it of items) {
      if (it.kind === 'building' && it.landmark && rng.chance(0.8)) {
        items.push({ kind: 'flag', x: it.x + it.w / 2, y: it.y + it.d, color: '#c9524a' });
      }
    }
  }

  // -------------------------------------------------------------------------
  // 7. Daily camera: rotate the whole plate 0/90/180/270°
  // -------------------------------------------------------------------------
  const k = rng.int(0, 3);
  const scene: Scene = {
    size: N,
    cells,
    items,
    archetype: arch.id,
    visualProfileId: visualProfile?.cityId,
    surfaceModules: visualProfile?.surfaces,
    landscapeModules: visualProfile?.landscapes,
    architectureModules: visualProfile?.architecture,
    compositionModules: visualProfile?.composition,
    seed,
  };
  return rotateScene(scene, k);
}

/** Rotate the scene k*90° clockwise in grid space. */
export function rotateScene(scene: Scene, k: number): Scene {
  k = ((k % 4) + 4) % 4;
  if (k === 0) return scene;
  const N = scene.size;

  const rotPoint = (px: number, py: number): [number, number] => {
    switch (k) {
      case 1:
        return [N - py, px];
      case 2:
        return [N - px, N - py];
      default:
        return [py, N - px];
    }
  };
  const rotRect = (
    x: number,
    y: number,
    w: number,
    d: number
  ): { x: number; y: number; w: number; d: number } => {
    switch (k) {
      case 1:
        return { x: N - y - d, y: x, w: d, d: w };
      case 2:
        return { x: N - x - w, y: N - y - d, w, d };
      default:
        return { x: y, y: N - x - w, w: d, d: w };
    }
  };
  const rotAxis = (a: Axis): Axis => (k % 2 === 0 ? a : a === 'x' ? 'y' : 'x');

  const cells: CellKind[][] = Array.from({ length: N }, () => Array(N).fill('cobble'));
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const r = rotRect(x, y, 1, 1);
      cells[r.y][r.x] = scene.cells[y][x];
    }
  }

  const items = scene.items.map((it): typeof it => {
    switch (it.kind) {
      case 'building': {
        const r = rotRect(it.x, it.y, it.w, it.d);
        return { ...it, ...r, ridgeAxis: rotAxis(it.ridgeAxis) };
      }
      case 'cityLandmark':
      case 'tower': {
        const r = rotRect(it.x, it.y, it.w, it.d);
        return { ...it, ...r };
      }
      case 'bridge': {
        const r = rotRect(it.x, it.y, it.axis === 'x' ? it.span : 1, it.axis === 'x' ? 1 : it.span);
        return { ...it, x: r.x, y: r.y, axis: rotAxis(it.axis) };
      }
      case 'tram':
      case 'boat': {
        const [px, py] = rotPoint(it.x, it.y);
        return { ...it, x: px, y: py, axis: rotAxis(it.axis) };
      }
      default: {
        const [px, py] = rotPoint(it.x, it.y);
        return { ...it, x: px, y: py };
      }
    }
  });

  return { ...scene, cells, items };
}
