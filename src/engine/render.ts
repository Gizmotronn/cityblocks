import { ARCHETYPES } from './archetypes';
import { combineSeeds, Rng } from './random';
import { convexHull, HU, iso, mix, poly, pts, round1, shade, TILE_H, TILE_W } from './iso';
import type {
  BoatItem,
  BridgeItem,
  BuildingItem,
  CityLandmarkItem,
  LampItem,
  PersonItem,
  RenderOptions,
  Scene,
  SceneItem,
  SurfaceModuleId,
  TowerItem,
  TramItem,
  TreeItem,
  WeatherInfo,
} from './types';

const FLOOR = 0.62; // height units per building floor
const WD = 0.34; // water recess depth (hu)
const PD = 1.3; // plate thickness (hu)

const EARTH = '#9c8a76';
const QUAY = '#98a0a6';
const WINDOW = '#3d4650';
const WINDOW_LIT = '#f6d488';

function escapeText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

interface Mood {
  grayT: number; // wash toward gray (overcast/rain/fog)
  nightT: number; // wash toward night blue
  snow: boolean;
}

/**
 * Sun direction + reach for cast shadows. The sun arcs from one side of the
 * plate to the other over the day; shadows are long and shallow at the
 * edges of daylight, short near solar noon. Returns null outside daylight
 * hours (night shadows would need moonlight, which we skip as too subtle
 * to read at this scale).
 */
/**
 * Where the sun sits along the sky band (0 = east edge, 1 = west edge) and
 * how high it is (0 = on the horizon, 1 = overhead), for the sky gradient
 * and horizon glow. Clamped to a 5am-9pm band so early dawn/late dusk still
 * place a low sun rather than snapping to an edge.
 */
export function sunTimePhase(hour: number, minute: number): { frac: number; elevation: number } {
  const t = hour + minute / 60;
  const clamped = Math.min(21, Math.max(5, t));
  const frac = (clamped - 5) / 16;
  const noon = 13;
  const elevation = 1 - Math.min(1, Math.abs(t - noon) / 8);
  return { frac, elevation };
}

/** 0..1 warmth of sunrise/sunset horizon banding, peaking near dawn and dusk. */
export function skyWarmth(hour: number, minute: number): number {
  const t = hour + minute / 60;
  const d = Math.min(Math.abs(t - 6.3), Math.abs(t - 19.7));
  return Math.max(0, 1 - d / 2.4);
}

export function sunShadow(hour: number, minute: number): { dx: number; dy: number; lenFactor: number } | null {
  const t = hour + minute / 60;
  if (t < 6 || t > 20) return null;
  const frac = Math.min(1, Math.max(0, (t - 6) / 14));
  const azimuth = Math.PI * (0.12 + frac * 0.76);
  const noon = 13;
  const elevation = 1 - Math.min(1, Math.abs(t - noon) / 7);
  return {
    dx: Math.cos(azimuth),
    dy: Math.sin(azimuth),
    lenFactor: 0.45 + (1 - elevation) * 1.7,
  };
}

function moodFor(weather: WeatherInfo | undefined, hour: number): Mood {
  const cond = weather?.condition ?? 'clear';
  const isNight = weather ? !weather.isDay : hour < 6 || hour >= 21;
  const dusk = !isNight && (hour < 8 || hour >= 19) ? 0.22 : 0;
  let grayT = 0;
  if (cond === 'partly') grayT = 0.06;
  if (cond === 'overcast' || cond === 'drizzle') grayT = 0.16;
  if (cond === 'rain' || cond === 'fog') grayT = 0.22;
  if (cond === 'thunder') grayT = 0.32;
  return { grayT, nightT: isNight ? 0.52 : dusk, snow: cond === 'snow' };
}

/**
 * Render a generated scene to a self-contained SVG string.
 * Works in the browser, in react-native-svg (SvgXml), and for widget PNGs.
 */
export function renderCity(scene: Scene, opts: RenderOptions = {}): string {
  const N = scene.size;
  const width = opts.width ?? 1024;
  const hour = opts.hour ?? 12;
  const minute = opts.minute ?? 0;
  const mood = moodFor(opts.weather, hour);
  const cond = opts.weather?.condition ?? 'clear';
  const night = mood.nightT > 0.4;
  const rng = new Rng(combineSeeds(scene.seed, 'render'));
  const arch = ARCHETYPES[scene.archetype];
  const surfaceModules = new Set(scene.surfaceModules ?? []);

  const out: string[] = [];
  const put = (s: string) => out.push(s);

  /** Color pipeline: face shade → snow wash (tops) → weather wash → night wash. */
  const C = (base: string, faceShade = 1, snowTop = false): string => {
    let c = shade(base, faceShade);
    if (mood.snow && snowTop) c = mix(c, '#eef1f4', 0.72);
    if (mood.grayT > 0) c = mix(c, '#8f959d', mood.grayT);
    if (mood.nightT > 0) c = mix(c, '#2f3747', mood.nightT);
    return c;
  };
  const face = (corners: Array<[number, number, number]>, fill: string) =>
    put(poly(corners, fill));
  const hasSurface = (id: SurfaceModuleId): boolean => surfaceModules.has(id);

  // --- viewBox ----------------------------------------------------------
  const contentW = N * TILE_W + 90;
  const headroom = 10.2 * HU;
  const contentH = headroom + N * TILE_H + PD * HU + 70;
  const side = Math.max(contentW, contentH);
  const vbX = -side / 2;
  const vbY = -headroom - (side - contentH) / 2;
  put(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width}" viewBox="${round1(vbX)} ${round1(vbY)} ${side} ${side}">`
  );
  if (scene.visualProfileId) {
    put(`<!-- city-visual-profile:${escapeText(scene.visualProfileId)} surfaces:${escapeText((scene.surfaceModules ?? []).join(','))} -->`);
  }
  put(
    `<defs><filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>` +
      `<filter id="soft2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>` +
      `<linearGradient id="reflGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="reflFade" maskContentUnits="objectBoundingBox"><rect x="0" y="0" width="1" height="1" fill="url(#reflGrad)"/></mask></defs>`
  );

  // --- background --------------------------------------------------------
  if (opts.background !== 'transparent') {
    const bgTop = night ? '#262c3a' : C('#dbd9d6', 1);
    const bgBot = night ? '#1d222d' : C('#c9c7c3', 1);
    // Sunrise/sunset banding: only under open sky, where a horizon glow
    // would actually be visible (not under overcast/fog/rain).
    const warmth = cond === 'clear' || cond === 'partly' || cond === 'snow' ? skyWarmth(hour, minute) : 0;
    const stops: Array<[number, string]> = [[0, bgTop]];
    if (warmth > 0.03) {
      const horizonWarm = night ? '#6e5566' : '#f3ad70';
      const midWarm = mix(bgTop, night ? '#584a63' : '#e88e69', Math.min(1, warmth * 0.75));
      stops.push([0.62, midWarm], [1, mix(bgBot, horizonWarm, Math.min(1, warmth * 1.15))]);
    } else {
      stops.push([1, bgBot]);
    }
    put(
      `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">${stops
        .map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`)
        .join('')}</linearGradient>` +
        `<rect x="${vbX}" y="${vbY}" width="${side}" height="${side}" fill="url(#bg)"/>`
    );
    if (warmth > 0.15 && (cond === 'clear' || cond === 'partly')) {
      const { frac, elevation } = sunTimePhase(hour, minute);
      const sunX = vbX + side * (0.1 + frac * 0.8);
      const sunY = vbY + headroom * (1 - Math.min(1, elevation + 0.1)) * 0.94;
      const glow = night ? '#e8c9a0' : '#ffdca0';
      put(
        `<circle cx="${round1(sunX)}" cy="${round1(sunY)}" r="34" fill="${glow}" opacity="${round1(0.5 * warmth)}" filter="url(#soft2)"/>` +
          `<circle cx="${round1(sunX)}" cy="${round1(sunY)}" r="13" fill="${glow}" opacity="${round1(0.85 * warmth)}"/>`
      );
    }
    if (night && (cond === 'clear' || cond === 'partly')) {
      // Stars + moon.
      for (let i = 0; i < 26; i++) {
        const sx = vbX + rng.next() * side;
        const sy = vbY + rng.next() * headroom * 0.9;
        put(`<circle cx="${round1(sx)}" cy="${round1(sy)}" r="${rng.chance(0.3) ? 1.6 : 1}" fill="#dfe6f2" opacity="${round1(rng.range(0.4, 0.95))}"/>`);
      }
      const mx = vbX + side * 0.78;
      const my = vbY + side * 0.14;
      put(`<circle cx="${mx}" cy="${my}" r="26" fill="#e8e4d8" opacity="0.9"/><circle cx="${mx - 11}" cy="${my - 5}" r="24" fill="#262c3a" opacity="0.9"/>`);
    }
    // Distant skyline: a hazy row of silhouettes hinting the plate sits
    // inside a bigger city, for depth beyond the diorama itself.
    if (cond !== 'fog') {
      const skylineY = vbY + headroom * 0.9;
      const silhouette = night ? '#171b26' : mix(C('#9aa3ad', 1), bgBot, 0.3);
      const n = 16;
      const segW = (side + 60) / n;
      let sx = vbX - 30;
      for (let i = 0; i < n; i++) {
        const h = rng.range(6, 32);
        const w2 = segW * rng.range(0.55, 0.95);
        put(`<rect x="${round1(sx)}" y="${round1(skylineY - h)}" width="${round1(w2)}" height="${round1(h + 4)}" fill="${silhouette}" opacity="0.38"/>`);
        sx += segW;
      }
    }
  }

  // --- plate drop shadow ---------------------------------------------------
  const shadowY = N * TILE_H + PD * HU + 16;
  put(
    `<ellipse cx="0" cy="${shadowY}" rx="${N * (TILE_W / 2) * 1.02}" ry="${N * TILE_H * 0.17}" fill="#000" opacity="${night ? 0.3 : 0.16}" filter="url(#soft2)"/>`
  );

  // --- plate side faces (per-edge-cell, water-aware "sliced" look) -------
  const isWater = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < N && y < N && scene.cells[y][x] === 'water';

  // Front-left face: along y = N.
  for (let x = 0; x < N; x++) {
    const water = isWater(x, N - 1);
    const top = water ? -WD : 0;
    if (water) {
      // Water cross-section, then earth below the channel bed.
      face(
        [
          [x, N, top],
          [x + 1, N, top],
          [x + 1, N, -0.62],
          [x, N, -0.62],
        ],
        C(arch.water, 0.68)
      );
      face(
        [
          [x, N, -0.62],
          [x + 1, N, -0.62],
          [x + 1, N, -PD],
          [x, N, -PD],
        ],
        C(EARTH, 0.84)
      );
    } else {
      face(
        [
          [x, N, 0],
          [x + 1, N, 0],
          [x + 1, N, -0.14],
          [x, N, -0.14],
        ],
        C(arch.cobble, 0.7)
      );
      face(
        [
          [x, N, -0.14],
          [x + 1, N, -0.14],
          [x + 1, N, -PD],
          [x, N, -PD],
        ],
        C(EARTH, 0.84)
      );
    }
  }
  // Front-right face: along x = N.
  for (let y = 0; y < N; y++) {
    const water = isWater(N - 1, y);
    const top = water ? -WD : 0;
    if (water) {
      face(
        [
          [N, y, top],
          [N, y + 1, top],
          [N, y + 1, -0.62],
          [N, y, -0.62],
        ],
        C(arch.water, 0.55)
      );
      face(
        [
          [N, y, -0.62],
          [N, y + 1, -0.62],
          [N, y + 1, -PD],
          [N, y, -PD],
        ],
        C(EARTH, 0.62)
      );
    } else {
      face(
        [
          [N, y, 0],
          [N, y + 1, 0],
          [N, y + 1, -0.14],
          [N, y, -0.14],
        ],
        C(arch.cobble, 0.56)
      );
      face(
        [
          [N, y, -0.14],
          [N, y + 1, -0.14],
          [N, y + 1, -PD],
          [N, y, -PD],
        ],
        C(EARTH, 0.62)
      );
    }
  }

  // --- ground cells --------------------------------------------------------
  const groundColor = (kind: string): string => {
    switch (kind) {
      case 'street':
        return arch.street;
      case 'water':
        return arch.water;
      case 'park':
        return arch.park;
      case 'plaza':
        return mix(arch.cobble, '#d8cbb2', 0.35);
      default:
        return arch.cobble;
    }
  };
  const tramItem = scene.items.find((it): it is TramItem => it.kind === 'tram');
  const tramLine: { axis: 'x' | 'y'; index: number } | null = tramItem
    ? tramItem.axis === 'y'
      ? { axis: 'y', index: Math.round(tramItem.x - 0.5) }
      : { axis: 'x', index: Math.round(tramItem.y - 0.5) }
    : null;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const kind = scene.cells[y][x];
      const z = kind === 'water' ? -WD : 0;
      const snowTop = kind !== 'water';
      face(
        [
          [x, y, z],
          [x + 1, y, z],
          [x + 1, y + 1, z],
          [x, y + 1, z],
        ],
        C(groundColor(kind), 1, snowTop)
      );
      if (kind === 'water' && !mood.snow) {
        // Little wave glints.
        const p1 = iso(x + rng.range(0.15, 0.4), y + rng.range(0.2, 0.8), z);
        put(
          `<path d="M ${round1(p1.x)} ${round1(p1.y)} q 6 -2.4 12 0 q 6 2.4 12 0" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.42"/>`
        );
      } else if ((kind === 'cobble' || kind === 'plaza') && rng.chance(0.5)) {
        // Subtle cobblestone flecks.
        const p = iso(x + rng.range(0.2, 0.8), y + rng.range(0.2, 0.8), 0);
        put(
          `<ellipse cx="${round1(p.x)}" cy="${round1(p.y)}" rx="3.4" ry="1.7" fill="${C(arch.cobble, rng.chance(0.5) ? 0.92 : 1.08, true)}"/>`
        );
      } else if (kind === 'park' && rng.chance(0.6)) {
        const p = iso(x + rng.range(0.2, 0.8), y + rng.range(0.2, 0.8), 0);
        put(`<ellipse cx="${round1(p.x)}" cy="${round1(p.y)}" rx="4.5" ry="2.2" fill="${C(arch.park, 1.1, true)}"/>`);
      } else if (kind === 'street' && tramLine) {
        const onLine = tramLine.axis === 'y' ? x === tramLine.index : y === tramLine.index;
        if (onLine) drawTramRails(x, y, tramLine.axis, z);
      }
      drawSurfaceModuleDetail(kind, x, y, z);
    }
  }
  // Quay walls where land meets recessed water (visible walls face +x / +y).
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (scene.cells[y][x] !== 'water') continue;
      if (x > 0 && scene.cells[y][x - 1] !== 'water') {
        face(
          [
            [x, y, 0],
            [x, y + 1, 0],
            [x, y + 1, -WD - 0.06],
            [x, y, -WD - 0.06],
          ],
          C(QUAY, 0.62)
        );
      }
      if (y > 0 && scene.cells[y - 1][x] !== 'water') {
        face(
          [
            [x, y, 0],
            [x + 1, y, 0],
            [x + 1, y, -WD - 0.06],
            [x, y, -WD - 0.06],
          ],
          C(QUAY, 0.8)
        );
      }
    }
  }

  // --- cast shadows (directional sun light) --------------------------------
  const flatLight = night || cond === 'overcast' || cond === 'rain' || cond === 'drizzle' || cond === 'thunder' || cond === 'fog';
  const sun = flatLight ? null : sunShadow(hour, minute);
  if (sun) {
    const reach = 0.6 * sun.lenFactor;
    const shadowOpacity = cond === 'partly' ? 0.1 : cond === 'snow' ? 0.13 : 0.17;
    for (const it of scene.items) {
      let x: number, y: number, w: number, d: number, h: number;
      if (it.kind === 'building') {
        x = it.x;
        y = it.y;
        w = it.w;
        d = it.d;
        h = it.floors * FLOOR + 0.5;
      } else if (it.kind === 'tower') {
        x = it.x;
        y = it.y;
        w = it.w;
        d = it.d;
        h = it.h + 2.2;
      } else if (it.kind === 'cityLandmark') {
        x = it.x;
        y = it.y;
        w = it.w;
        d = it.d;
        h = it.h + 0.6;
      } else {
        continue;
      }
      const dx = sun.dx * reach * h;
      const dy = sun.dy * reach * h;
      const corners: Array<[number, number]> = [
        [x, y],
        [x + w, y],
        [x + w, y + d],
        [x, y + d],
      ];
      const hull = convexHull([...corners, ...corners.map(([cx, cy]) => [cx + dx, cy + dy] as [number, number])]);
      const projected = hull.map(([gx, gy]) => iso(gx, gy, 0));
      put(`<polygon points="${pts(projected)}" fill="#12151c" opacity="${shadowOpacity}"/>`);
    }
  }

  // --- items, painter-sorted ----------------------------------------------
  const depthOf = (it: SceneItem): number => {
    switch (it.kind) {
      case 'building':
      case 'cityLandmark':
      case 'tower':
        return it.x + it.y + (it.w + it.d) / 2;
      case 'bridge':
        return it.x + it.y + (it.axis === 'x' ? it.span : 1) / 2 + 0.5;
      case 'balloon':
        return 1000;
      default:
        return it.x + it.y;
    }
  };
  const sorted = [...scene.items].sort((a, b) => depthOf(a) - depthOf(b));
  for (const it of sorted) {
    switch (it.kind) {
      case 'building':
        drawBuilding(it);
        break;
      case 'cityLandmark':
        drawCityLandmark(it);
        break;
      case 'tower':
        drawTower(it);
        break;
      case 'tree':
        drawTree(it);
        break;
      case 'tram':
        drawTram(it);
        break;
      case 'boat':
        drawBoat(it);
        break;
      case 'bridge':
        drawBridge(it);
        break;
      case 'person':
        drawPerson(it);
        break;
      case 'fountain': {
        const c = iso(it.x, it.y, 0);
        put(`<ellipse cx="${round1(c.x)}" cy="${round1(c.y)}" rx="14" ry="7" fill="${C('#aab4ba', 0.9)}"/>`);
        put(`<ellipse cx="${round1(c.x)}" cy="${round1(c.y) - 2}" rx="10" ry="5" fill="${C(arch.water, 1.15)}"/>`);
        put(`<circle cx="${round1(c.x)}" cy="${round1(c.y) - 9}" r="2.4" fill="#ffffff" opacity="0.85"/>`);
        put(`<circle cx="${round1(c.x) - 4}" cy="${round1(c.y) - 6}" r="1.4" fill="#ffffff" opacity="0.7"/>`);
        put(`<circle cx="${round1(c.x) + 4}" cy="${round1(c.y) - 6}" r="1.4" fill="#ffffff" opacity="0.7"/>`);
        break;
      }
      case 'balloon': {
        const c = iso(it.x, it.y, 8.2);
        put(`<line x1="${round1(c.x)}" y1="${round1(c.y) + 14}" x2="${round1(c.x)}" y2="${round1(c.y) + 24}" stroke="${C('#7a6a58', 1)}" stroke-width="1.2"/>`);
        put(`<circle cx="${round1(c.x)}" cy="${round1(c.y)}" r="15" fill="${C(it.color, 1)}"/>`);
        put(`<path d="M ${round1(c.x) - 15} ${round1(c.y)} a 15 15 0 0 1 30 0" fill="${C(it.color, 1.25)}" opacity="0.5"/>`);
        put(`<rect x="${round1(c.x) - 4}" y="${round1(c.y) + 23}" width="8" height="6" rx="1.4" fill="${C('#8a6f4d', 1)}"/>`);
        break;
      }
      case 'flag': {
        const c = iso(it.x, it.y, 0);
        const top = c.y - 1.9 * HU;
        put(`<line x1="${round1(c.x)}" y1="${round1(c.y)}" x2="${round1(c.x)}" y2="${round1(top)}" stroke="${C('#6a655e', 1)}" stroke-width="1.6"/>`);
        put(`<polygon points="${round1(c.x)},${round1(top)} ${round1(c.x) + 14},${round1(top) + 4} ${round1(c.x)},${round1(top) + 8}" fill="${C(it.color, 1)}"/>`);
        break;
      }
      case 'lamp':
        drawLamp(it);
        break;
    }
  }

  // --- clouds ---------------------------------------------------------------
  if (cond === 'partly' || cond === 'overcast') {
    const n = cond === 'partly' ? 2 : 4;
    for (let i = 0; i < n; i++) {
      const cx = vbX + side * rng.range(0.22, 0.78);
      const cy = vbY + headroom * rng.range(0.3, 0.75);
      const s = rng.range(0.8, 1.3);
      const fill = night ? '#3a4152' : '#f4f4f2';
      put(
        `<g opacity="${cond === 'overcast' ? 0.92 : 0.85}" filter="url(#soft)">` +
          `<ellipse cx="${round1(cx)}" cy="${round1(cy)}" rx="${round1(52 * s)}" ry="${round1(17 * s)}" fill="${fill}"/>` +
          `<ellipse cx="${round1(cx - 26 * s)}" cy="${round1(cy + 4 * s)}" rx="${round1(30 * s)}" ry="${round1(13 * s)}" fill="${fill}"/>` +
          `<ellipse cx="${round1(cx + 24 * s)}" cy="${round1(cy + 3 * s)}" rx="${round1(34 * s)}" ry="${round1(14 * s)}" fill="${fill}"/></g>`
      );
    }
  }

  // --- weather particles ------------------------------------------------------
  if (cond === 'rain' || cond === 'drizzle' || cond === 'thunder') {
    const n = cond === 'drizzle' ? 70 : 130;
    const len = cond === 'drizzle' ? 9 : 15;
    const op = cond === 'drizzle' ? 0.4 : 0.55;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
      const x = vbX + rng.next() * side;
      const y = vbY + rng.next() * side;
      const l = len * rng.range(0.7, 1.3);
      parts.push(`M ${round1(x)} ${round1(y)} l ${round1(l * 0.22)} ${round1(l)}`);
    }
    put(`<path d="${parts.join(' ')}" stroke="${night ? '#aebacc' : '#ffffff'}" stroke-width="1.5" stroke-linecap="round" opacity="${op}" fill="none"/>`);
    if (cond === 'thunder') {
      const bx = vbX + side * rng.range(0.3, 0.7);
      const by = vbY + side * 0.12;
      put(
        `<polygon points="${round1(bx)},${round1(by)} ${round1(bx - 14)},${round1(by + 52)} ${round1(bx + 2)},${round1(by + 52)} ${round1(bx - 10)},${round1(by + 96)} ${round1(bx + 22)},${round1(by + 40)} ${round1(bx + 6)},${round1(by + 40)} ${round1(bx + 18)},${round1(by)}" fill="#ffe9a8" opacity="0.9"/>`
      );
    }
  } else if (cond === 'snow') {
    for (let i = 0; i < 110; i++) {
      const x = vbX + rng.next() * side;
      const y = vbY + rng.next() * side;
      put(`<circle cx="${round1(x)}" cy="${round1(y)}" r="${round1(rng.range(1.1, 2.6))}" fill="#ffffff" opacity="${round1(rng.range(0.5, 0.95))}"/>`);
    }
  } else if (cond === 'fog') {
    for (let i = 0; i < 3; i++) {
      const y = N * TILE_H * (0.25 + 0.25 * i);
      put(
        `<ellipse cx="${round1(vbX + side * rng.range(0.35, 0.65))}" cy="${round1(y)}" rx="${round1(side * 0.42)}" ry="${round1(26 + 8 * i)}" fill="${night ? '#3c4354' : '#e8e9ea'}" opacity="0.5" filter="url(#soft2)"/>`
      );
    }
  }

  put('</svg>');
  return out.join('');

  // ==========================================================================
  // Item painters (closures over the color pipeline)
  // ==========================================================================

  /** Twin rails down the street the tram runs on. */
  function drawTramRails(x: number, y: number, axis: 'x' | 'y', z: number) {
    const railColor = C('#6b6b6b', 0.85);
    const a = axis === 'y' ? [iso(x + 0.38, y, z + 0.008), iso(x + 0.38, y + 1, z + 0.008)] : [iso(x, y + 0.38, z + 0.008), iso(x + 1, y + 0.38, z + 0.008)];
    const b = axis === 'y' ? [iso(x + 0.62, y, z + 0.008), iso(x + 0.62, y + 1, z + 0.008)] : [iso(x, y + 0.62, z + 0.008), iso(x + 1, y + 0.62, z + 0.008)];
    put(`<path d="M ${round1(a[0].x)} ${round1(a[0].y)} L ${round1(a[1].x)} ${round1(a[1].y)}" stroke="${railColor}" stroke-width="1.4" opacity="0.55"/>`);
    put(`<path d="M ${round1(b[0].x)} ${round1(b[0].y)} L ${round1(b[1].x)} ${round1(b[1].y)}" stroke="${railColor}" stroke-width="1.4" opacity="0.55"/>`);
  }

  function drawSurfaceModuleDetail(kind: string, x: number, y: number, z: number) {
    if (hasSurface('dutchCanalBrickQuay')) {
      const nearWater =
        (x > 0 && scene.cells[y][x - 1] === 'water') ||
        (x + 1 < N && scene.cells[y][x + 1] === 'water') ||
        (y > 0 && scene.cells[y - 1][x] === 'water') ||
        (y + 1 < N && scene.cells[y + 1][x] === 'water');
      if ((kind === 'street' || kind === 'cobble') && nearWater) {
        const a = iso(x + 0.12, y + 0.24, z + 0.015);
        const b = iso(x + 0.88, y + 0.24, z + 0.015);
        const c = iso(x + 0.18, y + 0.72, z + 0.015);
        const d = iso(x + 0.82, y + 0.72, z + 0.015);
        put(`<path data-surface="dutchCanalBrickQuay" d="M ${round1(a.x)} ${round1(a.y)} L ${round1(b.x)} ${round1(b.y)} M ${round1(c.x)} ${round1(c.y)} L ${round1(d.x)} ${round1(d.y)}" stroke="${C('#8f6f5a', 0.95)}" stroke-width="1" opacity="0.42"/>`);
      }
    }

    if (hasSurface('portugueseCalcada') && (kind === 'street' || kind === 'plaza' || kind === 'cobble')) {
      const count = kind === 'plaza' ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const p = iso(x + rng.range(0.18, 0.82), y + rng.range(0.18, 0.82), z + 0.01);
        const dark = rng.chance(0.42);
        put(`<ellipse data-surface="portugueseCalcada" cx="${round1(p.x)}" cy="${round1(p.y)}" rx="${dark ? 2.2 : 1.8}" ry="${dark ? 1 : 0.8}" fill="${dark ? C('#262626', 1) : C('#f6f1e8', 1)}" opacity="${dark ? 0.42 : 0.68}"/>`);
      }
      if (kind === 'plaza') {
        const p1 = iso(x + 0.22, y + 0.52, z + 0.012);
        put(`<path data-surface="portugueseCalcada" d="M ${round1(p1.x - 7)} ${round1(p1.y)} q 6 -3 12 0 q 6 3 12 0" stroke="${C('#262626', 1)}" stroke-width="0.9" fill="none" opacity="0.36"/>`);
      }
    }

    if (hasSurface('melbourneBluestoneLaneway') && (kind === 'street' || kind === 'cobble')) {
      if (kind === 'street' || rng.chance(0.35)) {
        const p1 = iso(x + 0.1, y + 0.78, z + 0.012);
        const p2 = iso(x + 0.9, y + 0.78, z + 0.012);
        put(`<path data-surface="melbourneBluestoneLaneway" d="M ${round1(p1.x)} ${round1(p1.y)} L ${round1(p2.x)} ${round1(p2.y)}" stroke="${C('#4f5960', 0.9)}" stroke-width="2" opacity="0.38"/>`);
        const p = iso(x + rng.range(0.22, 0.78), y + rng.range(0.22, 0.78), z + 0.012);
        put(`<rect data-surface="melbourneBluestoneLaneway" x="${round1(p.x - 2)}" y="${round1(p.y - 1)}" width="4" height="2" rx="0.4" fill="${C('#59646b', rng.range(0.82, 1.05))}" opacity="0.42"/>`);
      }
    }

    if (hasSurface('tokyoTransitPaving') && kind === 'street') {
      const p1 = iso(x + 0.18, y + 0.5, z + 0.014);
      const p2 = iso(x + 0.82, y + 0.5, z + 0.014);
      put(`<path data-surface="tokyoTransitPaving" d="M ${round1(p1.x)} ${round1(p1.y)} L ${round1(p2.x)} ${round1(p2.y)}" stroke="${C('#d9b63f', 1.05)}" stroke-width="2.2" opacity="0.72"/>`);
      if (rng.chance(0.38)) {
        for (let i = 0; i < 3; i++) {
          const a = iso(x + 0.28 + i * 0.16, y + 0.18, z + 0.016);
          const b = iso(x + 0.28 + i * 0.16, y + 0.82, z + 0.016);
          put(`<path data-surface="tokyoTransitPaving" d="M ${round1(a.x)} ${round1(a.y)} L ${round1(b.x)} ${round1(b.y)}" stroke="${C('#f4f1e8', 1)}" stroke-width="1.4" opacity="0.58"/>`);
        }
      }
    }

    if (hasSurface('parisLimestoneBoulevard') && (kind === 'street' || kind === 'plaza')) {
      const p = iso(x + 0.5, y + 0.5, z + 0.012);
      put(`<ellipse data-surface="parisLimestoneBoulevard" cx="${round1(p.x)}" cy="${round1(p.y)}" rx="3.1" ry="1.3" fill="${C('#eadfc9', 1)}" opacity="0.52"/>`);
      if (kind === 'street' && rng.chance(0.3)) {
        const trunk = iso(x + rng.range(0.22, 0.78), y + rng.range(0.22, 0.78), z);
        put(`<circle data-surface="parisLimestoneBoulevard" cx="${round1(trunk.x)}" cy="${round1(trunk.y - 11)}" r="5.4" fill="${C('#8ea36f', 1, true)}" opacity="0.76"/>`);
      }
    }
  }

  /** Does this footprint have a water cell directly across its front-left and/or front-right face? */
  function waterAdjacent(x: number, y: number, w: number, d: number): { left: boolean; right: boolean } {
    let left = false;
    let right = false;
    const edgeY = Math.floor(y + d);
    const edgeX = Math.floor(x + w);
    for (let cx = Math.floor(x); cx < Math.ceil(x + w); cx++) if (isWater(cx, edgeY)) left = true;
    for (let cy = Math.floor(y); cy < Math.ceil(y + d); cy++) if (isWater(edgeX, cy)) right = true;
    return { left, right };
  }

  /**
   * Canal reflection: mirrors the wall silhouette through the water plane
   * (z = -WD) using the same iso() projection, so it lines up with the real
   * building. Faded and water-tinted, plus a few soft glowing smears for lit
   * windows at night — a cheap stand-in for crisp mirrored windows that
   * reads better at this scale (Amsterdam/Venice canals at dusk).
   */
  function drawReflection(x: number, y: number, w: number, d: number, z1: number, wall: string) {
    const { left, right } = waterAdjacent(x, y, w, d);
    if (!left && !right) return;
    const mirrorPts = (corners: Array<[number, number, number]>) =>
      pts(corners.map(([gx, gy, z]) => iso(gx, gy, -2 * WD - z)));
    if (left) {
      const fill = mix(C(wall, 0.9), arch.water, 0.55);
      put(`<polygon points="${mirrorPts([[x, y + d, z1], [x + w, y + d, z1], [x + w, y + d, 0], [x, y + d, 0]])}" fill="${fill}" opacity="0.42" mask="url(#reflFade)"/>`);
      if (night) drawReflectedGlow(x, y + d, w, z1, 'x');
    }
    if (right) {
      const fill = mix(C(wall, 0.73), arch.water, 0.55);
      put(`<polygon points="${mirrorPts([[x + w, y, z1], [x + w, y + d, z1], [x + w, y + d, 0], [x + w, y, 0]])}" fill="${fill}" opacity="0.36" mask="url(#reflFade)"/>`);
      if (night) drawReflectedGlow(x + w, y, d, z1, 'y');
    }
  }

  function drawReflectedGlow(gx: number, gy: number, span: number, z1: number, along: 'x' | 'y') {
    const n = Math.max(1, Math.round(span * 1.5));
    for (let i = 0; i < n; i++) {
      if (!rng.chance(0.55)) continue;
      const t = (i + 0.5) / n;
      const zc = rng.range(0.15, Math.max(0.2, z1 * 0.7));
      const gx2 = along === 'x' ? gx + t * span : gx;
      const gy2 = along === 'y' ? gy + t * span : gy;
      const p = iso(gx2, gy2, -2 * WD - zc);
      put(`<ellipse cx="${round1(p.x)}" cy="${round1(p.y)}" rx="4" ry="6.6" fill="${WINDOW_LIT}" opacity="${round1(rng.range(0.22, 0.45))}" filter="url(#soft)"/>`);
    }
  }

  /**
   * Ambient-occlusion contact shadow: a thin dark strip hugging the ground
   * where a wall meets the plate, so buildings read as planted rather than
   * floating. Skipped on water-adjacent sides — the quay wall and canal
   * reflection already ground the building there.
   */
  function drawGroundContact(x: number, y: number, w: number, d: number) {
    const { left, right } = waterAdjacent(x, y, w, d);
    const inset = 0.04;
    const reach = 0.15;
    const fillC = C('#10131a', 1);
    if (!left) {
      const p = pts(
        [
          [x - inset, y + d, 0],
          [x + w + inset, y + d, 0],
          [x + w + inset, y + d + reach, 0],
          [x - inset, y + d + reach, 0],
        ].map(([gx, gy, z]) => iso(gx, gy, z))
      );
      put(`<polygon points="${p}" fill="${fillC}" opacity="0.16"/>`);
    }
    if (!right) {
      const p = pts(
        [
          [x + w, y - inset, 0],
          [x + w, y + d + inset, 0],
          [x + w + reach, y + d + inset, 0],
          [x + w + reach, y - inset, 0],
        ].map(([gx, gy, z]) => iso(gx, gy, z))
      );
      put(`<polygon points="${p}" fill="${fillC}" opacity="0.13"/>`);
    }
  }

  function wallsAndWindows(
    x: number,
    y: number,
    w: number,
    d: number,
    z1: number,
    wall: string,
    floors: number,
    withDoor: boolean
  ) {
    face(
      [
        [x, y + d, z1],
        [x + w, y + d, z1],
        [x + w, y + d, 0],
        [x, y + d, 0],
      ],
      C(wall, 0.9)
    );
    face(
      [
        [x + w, y, z1],
        [x + w, y + d, z1],
        [x + w, y + d, 0],
        [x + w, y, 0],
      ],
      C(wall, 0.73)
    );
    // Windows on both visible faces. Soft contrast: window color derives
    // from the wall so facades read calm from a distance (Day City look).
    const wholeFloors = Math.max(1, Math.floor(floors));
    const litChance = night ? 0.55 : 0;
    const winBase = mix(shade(wall, 0.52), WINDOW, 0.55);
    const drawFaceWindows = (along: 'x' | 'y') => {
      const spanLen = along === 'x' ? w : d;
      const cols = Math.max(1, Math.round(spanLen * 2));
      const pitch = spanLen / cols;
      const ww = 0.27 * pitch;
      for (let f = 0; f < wholeFloors; f++) {
        const zc = (f + 0.58) * FLOOR;
        if (zc + 0.2 > z1) break;
        for (let cI = 0; cI < cols; cI++) {
          const center = (cI + 0.5) * pitch;
          if (withDoor && f === 0 && along === 'x' && cI === Math.floor(cols / 2)) continue;
          const lit = litChance > 0 && rng.chance(litChance);
          const fill = lit ? WINDOW_LIT : C(winBase, along === 'x' ? 1 : 0.82);
          const wh = 0.2;
          if (along === 'x') {
            face(
              [
                [x + center - ww, y + d, zc + wh],
                [x + center + ww, y + d, zc + wh],
                [x + center + ww, y + d, zc - wh],
                [x + center - ww, y + d, zc - wh],
              ],
              fill
            );
          } else {
            face(
              [
                [x + w, y + center - ww, zc + wh],
                [x + w, y + center + ww, zc + wh],
                [x + w, y + center + ww, zc - wh],
                [x + w, y + center - ww, zc - wh],
              ],
              fill
            );
          }
          if (f <= 1 && rng.chance(0.14)) {
            const gx = along === 'x' ? x + center : x + w;
            const gy = along === 'x' ? y + d : y + center;
            drawWindowBox(gx, gy, zc - wh);
          }
        }
      }
    };
    drawFaceWindows('x');
    drawFaceWindows('y');
    if (withDoor) {
      const cols = Math.max(1, Math.round(w * 2));
      const pitch = w / cols;
      const center = (Math.floor(cols / 2) + 0.5) * pitch;
      face(
        [
          [x + center - 0.3 * pitch, y + d, 0.52],
          [x + center + 0.3 * pitch, y + d, 0.52],
          [x + center + 0.3 * pitch, y + d, 0],
          [x + center - 0.3 * pitch, y + d, 0],
        ],
        C('#5a4a3c', 0.9)
      );
    }
    drawWeatherStreak('left', x, y, w, d, z1);
    drawWeatherStreak('right', x, y, w, d, z1);
  }

  /** A faint vertical rain/soot stain on a facade — breaks up perfectly clean walls. */
  function drawWeatherStreak(side: 'left' | 'right', x: number, y: number, w: number, d: number, z1: number) {
    if (!rng.chance(0.3)) return;
    const span = side === 'left' ? w : d;
    const t = rng.range(0.12, 0.88) * span;
    const topZ = z1 * (1 - rng.range(0.2, 0.6));
    const sw = 0.045;
    const corners: Array<[number, number, number]> =
      side === 'left'
        ? [[x + t - sw, y + d, topZ], [x + t + sw, y + d, topZ], [x + t + sw, y + d, 0], [x + t - sw, y + d, 0]]
        : [[x + w, y + t - sw, topZ], [x + w, y + t + sw, topZ], [x + w, y + t + sw, 0], [x + w, y + t - sw, 0]];
    const p = pts(corners.map(([gx, gy, z]) => iso(gx, gy, z)));
    put(`<polygon points="${p}" fill="#000" opacity="${round1(rng.range(0.06, 0.13))}"/>`);
  }

  /** A tiny flower box on the sill below a lower-floor window. */
  function drawWindowBox(gx: number, gy: number, z: number) {
    const p = iso(gx, gy, z);
    put(`<rect x="${round1(p.x - 5)}" y="${round1(p.y - 2)}" width="10" height="3.4" rx="0.8" fill="${C('#5c6b4a', 1)}"/>`);
    const flowerColors = ['#d96b8a', '#e8c34a', '#e8e8e8'];
    for (let i = 0; i < 3; i++) {
      put(`<circle cx="${round1(p.x + (i - 1) * 3.2)}" cy="${round1(p.y - 3)}" r="1.4" fill="${flowerColors[i]}"/>`);
    }
  }

  function gableFrontPoints(
    from: number,
    to: number,
    z1: number,
    z2: number,
    stepped: boolean
  ): Array<[number, number]> {
    // 2D profile (t, z) from `from` to `to` with apex in the middle.
    const mid = (from + to) / 2;
    if (!stepped) {
      return [
        [from, z1],
        [mid, z2],
        [to, z1],
      ];
    }
    const n = 3;
    const dt = (mid - from) / n;
    const dz = (z2 - z1) / n;
    const left: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      left.push([from + i * dt, z1 + i * dz]);
      left.push([from + i * dt, z1 + (i + 1) * dz]);
    }
    left.push([mid, z2]);
    const right: Array<[number, number]> = left
      .slice(0, -1)
      .map(([t, z]) => [2 * mid - t, z] as [number, number])
      .reverse();
    return [...left, ...right];
  }

  function drawBuilding(b: BuildingItem) {
    const z1 = b.floors * FLOOR;
    drawReflection(b.x, b.y, b.w, b.d, z1, b.wall);
    drawGroundContact(b.x, b.y, b.w, b.d);
    wallsAndWindows(b.x, b.y, b.w, b.d, z1, b.wall, b.floors, b.w >= 1 && b.d >= 1);
    const rh = 0.55 + 0.3 * Math.min(b.w, b.d);
    const z2 = z1 + rh;

    if (b.roofType === 'flat') {
      face(
        [
          [b.x, b.y, z1],
          [b.x + b.w, b.y, z1],
          [b.x + b.w, b.y + b.d, z1],
          [b.x, b.y + b.d, z1],
        ],
        C(b.wall, 0.98, true)
      );
      face(
        [
          [b.x + 0.14, b.y + 0.14, z1],
          [b.x + b.w - 0.14, b.y + 0.14, z1],
          [b.x + b.w - 0.14, b.y + b.d - 0.14, z1],
          [b.x + 0.14, b.y + b.d - 0.14, z1],
        ],
        C(b.roof, 0.9, true)
      );
    } else if (b.roofType === 'mansard') {
      const i = 0.2;
      face(
        [
          [b.x, b.y + b.d, z1],
          [b.x + b.w, b.y + b.d, z1],
          [b.x + b.w - i, b.y + b.d - i, z2],
          [b.x + i, b.y + b.d - i, z2],
        ],
        C(b.roof, 0.85, true)
      );
      face(
        [
          [b.x + b.w, b.y, z1],
          [b.x + b.w, b.y + b.d, z1],
          [b.x + b.w - i, b.y + b.d - i, z2],
          [b.x + b.w - i, b.y + i, z2],
        ],
        C(b.roof, 0.62, true)
      );
      face(
        [
          [b.x + i, b.y + i, z2],
          [b.x + b.w - i, b.y + i, z2],
          [b.x + b.w - i, b.y + b.d - i, z2],
          [b.x + i, b.y + b.d - i, z2],
        ],
        C(b.roof, 1.02, true)
      );
    } else if (b.roofType === 'hip') {
      // Pyramidal hip: all four eaves slope up to a single overhanging apex.
      const eave = 0.16;
      const apex: [number, number, number] = [b.x + b.w / 2, b.y + b.d / 2, z2 + 0.3];
      face(
        [
          [b.x - eave, b.y + b.d + eave, z1],
          [b.x + b.w + eave, b.y + b.d + eave, z1],
          apex,
        ],
        C(b.roof, 0.9, true)
      );
      face(
        [
          [b.x + b.w + eave, b.y - eave, z1],
          [b.x + b.w + eave, b.y + b.d + eave, z1],
          apex,
        ],
        C(b.roof, 0.68, true)
      );
      const ap = iso(...apex);
      const c1 = iso(b.x - eave, b.y + b.d + eave, z1);
      const c2 = iso(b.x + b.w + eave, b.y + b.d + eave, z1);
      const c3 = iso(b.x + b.w + eave, b.y - eave, z1);
      const hipStroke = C(b.roof, 1.15, true);
      put(`<line x1="${round1(ap.x)}" y1="${round1(ap.y)}" x2="${round1(c1.x)}" y2="${round1(c1.y)}" stroke="${hipStroke}" stroke-width="1"/>`);
      put(`<line x1="${round1(ap.x)}" y1="${round1(ap.y)}" x2="${round1(c2.x)}" y2="${round1(c2.y)}" stroke="${hipStroke}" stroke-width="1"/>`);
      put(`<line x1="${round1(ap.x)}" y1="${round1(ap.y)}" x2="${round1(c3.x)}" y2="${round1(c3.y)}" stroke="${hipStroke}" stroke-width="1"/>`);
    } else if (b.ridgeAxis === 'x') {
      // Ridge runs along x; visible slope faces front-left, gable faces right.
      face(
        [
          [b.x, b.y + b.d, z1],
          [b.x + b.w, b.y + b.d, z1],
          [b.x + b.w, b.y + b.d / 2, z2],
          [b.x, b.y + b.d / 2, z2],
        ],
        C(b.roof, 0.92, true)
      );
      const profile = gableFrontPoints(b.y, b.y + b.d, z1, z2, !!b.fancyGable);
      face(
        profile.map(([t, z]) => [b.x + b.w, t, z] as [number, number, number]),
        C(b.wall, 0.73)
      );
      const r1 = iso(b.x, b.y + b.d / 2, z2);
      const r2 = iso(b.x + b.w, b.y + b.d / 2, z2);
      put(`<line x1="${round1(r1.x)}" y1="${round1(r1.y)}" x2="${round1(r2.x)}" y2="${round1(r2.y)}" stroke="${C(b.roof, 1.18, true)}" stroke-width="1.6"/>`);
    } else {
      // Ridge along y; visible slope faces front-right, gable faces front-left.
      face(
        [
          [b.x + b.w, b.y, z1],
          [b.x + b.w, b.y + b.d, z1],
          [b.x + b.w / 2, b.y + b.d, z2],
          [b.x + b.w / 2, b.y, z2],
        ],
        C(b.roof, 0.75, true)
      );
      const profile = gableFrontPoints(b.x, b.x + b.w, z1, z2, !!b.fancyGable);
      face(
        profile.map(([t, z]) => [t, b.y + b.d, z] as [number, number, number]),
        C(b.wall, 0.9)
      );
      const r1 = iso(b.x + b.w / 2, b.y, z2);
      const r2 = iso(b.x + b.w / 2, b.y + b.d, z2);
      put(`<line x1="${round1(r1.x)}" y1="${round1(r1.y)}" x2="${round1(r2.x)}" y2="${round1(r2.y)}" stroke="${C(b.roof, 1.18, true)}" stroke-width="1.6"/>`);
    }

    drawChimney(b, z1, z2);
    drawRoofClutter(b, z2);

    // Awning over the front (left) face's ground floor.
    if (b.awning) {
      const stripes = 5;
      const aw = b.w * 0.72;
      const ax0 = b.x + (b.w - aw) / 2;
      const zTopA = 0.72;
      const zBotA = 0.5;
      for (let sI = 0; sI < stripes; sI++) {
        const sx0 = ax0 + (aw * sI) / stripes;
        const sx1 = ax0 + (aw * (sI + 1)) / stripes;
        face(
          [
            [sx0, b.y + b.d, zTopA],
            [sx1, b.y + b.d, zTopA],
            [sx1, b.y + b.d + 0.22, zBotA],
            [sx0, b.y + b.d + 0.22, zBotA],
          ],
          C(sI % 2 === 0 ? b.awning : '#f2efe6', 0.95)
        );
      }
    }

    // Landmark banner for grand buildings.
    if (b.landmark && (b.w >= 2 || b.d >= 2)) {
      const bannerColors: Record<string, string> = {
        museum: '#b5443c',
        gallery: '#3f7d8c',
        station: '#4a6a8a',
        music: '#7c5cb0',
      };
      const bc = bannerColors[b.landmark] ?? '#b5443c';
      const cx0 = b.x + b.w * 0.32;
      face(
        [
          [cx0 - 0.09, b.y + b.d + 0.01, z1 - 0.25],
          [cx0 + 0.09, b.y + b.d + 0.01, z1 - 0.25],
          [cx0 + 0.09, b.y + b.d + 0.01, 0.85],
          [cx0 - 0.09, b.y + b.d + 0.01, 0.85],
        ],
        C(bc, 0.95)
      );
    }
  }

  function drawTower(t: TowerItem) {
    const { x, y, w, d, h } = t;
    drawReflection(x, y, w, d, h, t.wall);
    drawGroundContact(x, y, w, d);
    wallsAndWindows(x, y, w, d, h, t.wall, Math.min(3, Math.floor(h / FLOOR)), false);
    // Ledge.
    face(
      [
        [x - 0.07, y + d + 0.07, h + 0.13],
        [x + w + 0.07, y + d + 0.07, h + 0.13],
        [x + w + 0.07, y + d + 0.07, h],
        [x - 0.07, y + d + 0.07, h],
      ],
      C(t.wall, 0.74)
    );
    face(
      [
        [x + w + 0.07, y - 0.07, h + 0.13],
        [x + w + 0.07, y + d + 0.07, h + 0.13],
        [x + w + 0.07, y + d + 0.07, h],
        [x + w + 0.07, y - 0.07, h],
      ],
      C(t.wall, 0.58)
    );
    face(
      [
        [x - 0.07, y - 0.07, h + 0.13],
        [x + w + 0.07, y - 0.07, h + 0.13],
        [x + w + 0.07, y + d + 0.07, h + 0.13],
        [x - 0.07, y + d + 0.07, h + 0.13],
      ],
      C(t.wall, 0.95, true)
    );
    // Clocks on both visible faces.
    if (t.clock) {
      const zc = h - 0.55;
      drawClock(iso(x + w / 2, y + d + 0.02, zc), 5.4);
      drawClock(iso(x + w + 0.02, y + d / 2, zc), 5.4);
    }
    // Spire.
    const hb = h + 0.13;
    if (t.spire === 'flat') {
      face(
        [
          [x + 0.2, y + d - 0.2, hb + 0.5],
          [x + w - 0.2, y + d - 0.2, hb + 0.5],
          [x + w - 0.2, y + d - 0.2, hb],
          [x + 0.2, y + d - 0.2, hb],
        ],
        C(t.roof, 0.84, true)
      );
      face(
        [
          [x + 0.2, y + 0.2, hb + 0.5],
          [x + w - 0.2, y + 0.2, hb + 0.5],
          [x + w - 0.2, y + d - 0.2, hb + 0.5],
          [x + 0.2, y + d - 0.2, hb + 0.5],
        ],
        C(t.roof, 1.0, true)
      );
    } else {
      const inset = t.spire === 'onion' ? 0.16 : 0;
      const sh = t.spire === 'onion' ? 2.6 : 2.0;
      const apex: [number, number, number] = [x + w / 2, y + d / 2, hb + sh];
      face(
        [
          [x - 0.07 + inset, y + d + 0.07 - inset, hb],
          [x + w + 0.07 - inset, y + d + 0.07 - inset, hb],
          apex,
        ],
        C(t.roof, 0.88, true)
      );
      face(
        [
          [x + w + 0.07 - inset, y - 0.07 + inset, hb],
          [x + w + 0.07 - inset, y + d + 0.07 - inset, hb],
          apex,
        ],
        C(t.roof, 0.66, true)
      );
      const ap = iso(...apex);
      put(`<circle cx="${round1(ap.x)}" cy="${round1(ap.y) - 2}" r="2.2" fill="${C('#d9c06a', 1.1)}"/>`);
    }
  }

  function drawCityLandmark(l: CityLandmarkItem) {
    const visits = Math.max(0, l.visits);
    const detail = Math.min(4, 1 + visits);
    drawReflection(l.x, l.y, l.w, l.d, l.h, l.wall);
    drawGroundContact(l.x, l.y, l.w, l.d);
    const labelP = iso(l.x + l.w / 2, l.y + l.d, 0.02);
    put(`<ellipse cx="${round1(labelP.x)}" cy="${round1(labelP.y)}" rx="${round1((l.w + l.d) * 13)}" ry="${round1((l.w + l.d) * 4.8)}" fill="#000" opacity="0.13"/>`);
    if (visits > 0) {
      put(`<ellipse cx="${round1(labelP.x)}" cy="${round1(labelP.y - 2)}" rx="${round1((l.w + l.d) * 9)}" ry="${round1((l.w + l.d) * 3.2)}" fill="${C(l.accent, 1.08)}" opacity="${round1(Math.min(0.34, 0.12 + visits * 0.04))}"/>`);
    }

    if (l.variant === 'glassTower') {
      boxFaces(l.x + l.w * 0.18, l.y + l.d * 0.18, l.w * 0.64, l.d * 0.64, 0, l.h, l.wall);
      const top = iso(l.x + l.w / 2, l.y + l.d / 2, l.h + 0.8);
      const base = iso(l.x + l.w / 2, l.y + l.d / 2, l.h);
      put(`<line x1="${round1(base.x)}" y1="${round1(base.y)}" x2="${round1(top.x)}" y2="${round1(top.y)}" stroke="${C(l.accent, 1)}" stroke-width="2"/>`);
      for (let i = 1; i <= detail + 2; i++) {
        const z = (l.h * i) / (detail + 3);
        const a = iso(l.x + l.w * 0.2, l.y + l.d, z);
        const b = iso(l.x + l.w * 0.8, l.y + l.d, z + 0.15);
        put(`<line x1="${round1(a.x)}" y1="${round1(a.y)}" x2="${round1(b.x)}" y2="${round1(b.y)}" stroke="${C('#f5f7f5', 1)}" stroke-width="1" opacity="0.45"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'tower') {
      const t: TowerItem = {
        kind: 'tower',
        x: l.x + l.w * 0.22,
        y: l.y + l.d * 0.18,
        w: l.w * 0.56,
        d: l.d * 0.56,
        h: l.h,
        spire: l.h > 7.6 ? 'flat' : 'pyramid',
        clock: !!l.hasClock,
        wall: l.wall,
        roof: l.roof,
      };
      drawTower(t);
      for (let i = 0; i < detail; i++) {
        const p = iso(l.x + l.w * (0.2 + i * 0.18), l.y + l.d + 0.05, 0.75);
        put(`<circle cx="${round1(p.x)}" cy="${round1(p.y)}" r="2" fill="${C(l.accent, 1)}"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'latticeTower') {
      // Eiffel/Tokyo-Tower silhouette: tapering open lattice on four splayed
      // legs, not a walled building — the single biggest "generic box" fix.
      const cx = l.x + l.w / 2;
      const cy = l.y + l.d / 2;
      const gauge = Math.min(l.w, l.d);
      const boundaries = [
        { t: 0, w: gauge * 0.74 },
        { t: 0.35, w: gauge * 0.42 },
        { t: 0.68, w: gauge * 0.22 },
        { t: 1, w: gauge * 0.06 },
      ];
      for (let i = 0; i < boundaries.length - 1; i++) {
        const a = boundaries[i];
        const b = boundaries[i + 1];
        const z0 = a.t * l.h;
        const z1 = b.t * l.h;
        const shadeTone = 0.82 - i * 0.05;
        face(
          [
            [cx - a.w / 2, cy + a.w / 2, z0],
            [cx + a.w / 2, cy + a.w / 2, z0],
            [cx + b.w / 2, cy + b.w / 2, z1],
            [cx - b.w / 2, cy + b.w / 2, z1],
          ],
          C(l.wall, shadeTone, true)
        );
        face(
          [
            [cx + a.w / 2, cy - a.w / 2, z0],
            [cx + a.w / 2, cy + a.w / 2, z0],
            [cx + b.w / 2, cy + b.w / 2, z1],
            [cx + b.w / 2, cy - b.w / 2, z1],
          ],
          C(l.wall, shadeTone * 0.78, true)
        );
        const p0a = iso(cx - a.w / 2, cy + a.w / 2, z0);
        const p0b = iso(cx + a.w / 2, cy + a.w / 2, z0);
        const p1a = iso(cx - b.w / 2, cy + b.w / 2, z1);
        const p1b = iso(cx + b.w / 2, cy + b.w / 2, z1);
        const braceColor = C(l.accent, 1);
        put(`<line x1="${round1(p0a.x)}" y1="${round1(p0a.y)}" x2="${round1(p1b.x)}" y2="${round1(p1b.y)}" stroke="${braceColor}" stroke-width="0.8" opacity="0.55"/>`);
        put(`<line x1="${round1(p0b.x)}" y1="${round1(p0b.y)}" x2="${round1(p1a.x)}" y2="${round1(p1a.y)}" stroke="${braceColor}" stroke-width="0.8" opacity="0.55"/>`);
      }
      // Splayed legs at the base — the tell-tale silhouette cue.
      const b0 = boundaries[0];
      const legOut = gauge * 0.4;
      const legTop = iso(cx - b0.w / 2, cy + b0.w / 2, b0.t * l.h);
      const legGround = iso(cx - b0.w / 2 - legOut, cy + b0.w / 2 + legOut, 0);
      const legTop2 = iso(cx + b0.w / 2, cy + b0.w / 2, b0.t * l.h);
      const legGround2 = iso(cx + b0.w / 2 + legOut, cy + b0.w / 2 + legOut, 0);
      put(`<line x1="${round1(legTop.x)}" y1="${round1(legTop.y)}" x2="${round1(legGround.x)}" y2="${round1(legGround.y)}" stroke="${C(l.wall, 0.8)}" stroke-width="1.8"/>`);
      put(`<line x1="${round1(legTop2.x)}" y1="${round1(legTop2.y)}" x2="${round1(legGround2.x)}" y2="${round1(legGround2.y)}" stroke="${C(l.wall, 0.6)}" stroke-width="1.8"/>`);
      // Mast + aviation light at the tip.
      const mastBase = iso(cx, cy, l.h);
      const mastTop = iso(cx, cy, l.h + 0.9);
      put(`<line x1="${round1(mastBase.x)}" y1="${round1(mastBase.y)}" x2="${round1(mastTop.x)}" y2="${round1(mastTop.y)}" stroke="${C(l.wall, 1)}" stroke-width="1.3"/>`);
      put(`<circle cx="${round1(mastTop.x)}" cy="${round1(mastTop.y)}" r="2" fill="${night ? '#ff6a55' : C(l.accent, 1)}"/>`);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'stepped') {
      // Art-Deco setback skyscraper (Empire State Building): tiers narrow as
      // they rise, capped with a spire mast rather than a flat glass box.
      const tiers = [
        { frac: 1, hFrac: 0.5 },
        { frac: 0.72, hFrac: 0.24 },
        { frac: 0.48, hFrac: 0.16 },
        { frac: 0.26, hFrac: 0.1 },
      ];
      let z = 0;
      for (const tier of tiers) {
        const tw = l.w * tier.frac;
        const td = l.d * tier.frac;
        const th = l.h * tier.hFrac;
        boxFaces(l.x + (l.w - tw) / 2, l.y + (l.d - td) / 2, tw, td, z, z + th, l.wall);
        z += th;
      }
      const cx = l.x + l.w / 2;
      const cy = l.y + l.d / 2;
      if (l.crownStyle === 'sunburst') {
        // Chrysler Building: a radiating fan of stainless-steel triangular
        // vaults instead of a plain setback + mast.
        const apex = iso(cx, cy, z + 0.85);
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2;
          const fx = cx + Math.cos(ang) * l.w * 0.16;
          const fy = cy + Math.sin(ang) * l.d * 0.16;
          const base = iso(fx, fy, z);
          put(`<polygon points="${round1(base.x)},${round1(base.y)} ${round1(apex.x)},${round1(apex.y)} ${round1(base.x + 2.4)},${round1(base.y - 3.4)}" fill="${C(l.roof, i % 2 === 0 ? 1.15 : 0.9, true)}"/>`);
        }
        put(`<circle cx="${round1(apex.x)}" cy="${round1(apex.y)}" r="1.6" fill="${C(l.accent, 1)}"/>`);
      } else {
        const mastBase = iso(cx, cy, z);
        const mastTop = iso(cx, cy, z + 0.9);
        put(`<line x1="${round1(mastBase.x)}" y1="${round1(mastBase.y)}" x2="${round1(mastTop.x)}" y2="${round1(mastTop.y)}" stroke="${C(l.roof, 1)}" stroke-width="1.8"/>`);
        put(`<circle cx="${round1(mastTop.x)}" cy="${round1(mastTop.y)}" r="1.8" fill="${night ? '#ff6a55' : C(l.accent, 1)}"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'domedBasilica') {
      // A single grand dome on a drum (St Paul's, Sacré-Cœur, Panthéon),
      // optionally with small subsidiary domes around it (quincunx layout).
      const bodyH = l.h * 0.42;
      boxFaces(l.x, l.y, l.w, l.d, 0, bodyH, l.wall);
      const cols = Math.max(3, Math.round(l.w * 1.5));
      for (let i = 0; i < cols; i++) {
        const x0 = l.x + ((i + 0.5) * l.w) / cols;
        face(
          [
            [x0 - 0.035, l.y + l.d + 0.01, bodyH * 0.85],
            [x0 + 0.035, l.y + l.d + 0.01, bodyH * 0.85],
            [x0 + 0.035, l.y + l.d + 0.01, 0.1],
            [x0 - 0.035, l.y + l.d + 0.01, 0.1],
          ],
          C(l.wall, 1.1)
        );
      }
      const cx = l.x + l.w / 2;
      const cy = l.y + l.d / 2;
      const drumH = bodyH + l.h * 0.12;
      boxFaces(cx - l.w * 0.28, cy - l.d * 0.28, l.w * 0.56, l.d * 0.56, bodyH, drumH, l.wall);
      const domeC = iso(cx, cy, drumH + l.h * 0.02);
      const domeR = l.w * 16;
      put(`<ellipse cx="${round1(domeC.x)}" cy="${round1(domeC.y)}" rx="${round1(domeR)}" ry="${round1(domeR * 0.6)}" fill="${C(l.roof, 1, true)}"/>`);
      put(`<path d="M ${round1(domeC.x - domeR)} ${round1(domeC.y)} Q ${round1(domeC.x)} ${round1(domeC.y - l.h * 7)} ${round1(domeC.x + domeR)} ${round1(domeC.y)}" fill="${C(l.roof, 1.1, true)}"/>`);
      const lanternTop = iso(cx, cy, drumH + l.h * 0.32);
      put(`<circle cx="${round1(lanternTop.x)}" cy="${round1(lanternTop.y)}" r="2.2" fill="${C(l.accent, 1)}"/>`);
      const subCount = Math.min(4, l.domeCount ?? 0);
      for (let i = 0; i < subCount; i++) {
        const ang = (i / subCount) * Math.PI * 2;
        const sx = cx + Math.cos(ang) * l.w * 0.3;
        const sy = cy + Math.sin(ang) * l.d * 0.3;
        boxFaces(sx - 0.12, sy - 0.12, 0.24, 0.24, bodyH, bodyH + 0.2, l.wall);
        const sc = iso(sx, sy, bodyH + 0.22);
        put(`<ellipse cx="${round1(sc.x)}" cy="${round1(sc.y)}" rx="5" ry="3" fill="${C(l.roof, 1, true)}"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'onionDomeCluster') {
      // Russian Orthodox silhouette (Alexander Nevsky, Uspenski): one large
      // bulbous onion dome plus several smaller flanking ones.
      const bodyH = l.h * 0.42;
      boxFaces(l.x, l.y, l.w, l.d, 0, bodyH, l.wall);
      const drawOnion = (cx: number, cy: number, scale: number, baseZ: number) => {
        const bulbR = l.w * 10 * scale;
        const bulbH = l.h * 0.22 * scale;
        const c = iso(cx, cy, baseZ + bulbH * 0.5);
        put(`<ellipse cx="${round1(c.x)}" cy="${round1(c.y)}" rx="${round1(bulbR)}" ry="${round1(bulbR * 1.15)}" fill="${C(l.roof, 1, true)}"/>`);
        const tip = iso(cx, cy, baseZ + bulbH * 1.5);
        const base = iso(cx, cy, baseZ + bulbH * 0.75);
        put(`<path d="M ${round1(base.x - bulbR * 0.5)} ${round1(base.y)} Q ${round1(tip.x)} ${round1(tip.y)} ${round1(base.x + bulbR * 0.5)} ${round1(base.y)} Z" fill="${C(l.roof, 1.1, true)}"/>`);
        put(`<circle cx="${round1(tip.x)}" cy="${round1(tip.y) - 1}" r="1.4" fill="${C(l.accent, 1)}"/>`);
      };
      const cx = l.x + l.w / 2;
      const cy = l.y + l.d / 2;
      drawOnion(cx, cy, 1.3, bodyH);
      const domeN = Math.min(4, l.domeCount ?? 4);
      for (let i = 0; i < domeN; i++) {
        const ang = (i / domeN) * Math.PI * 2 + Math.PI / 4;
        const sx = cx + Math.cos(ang) * l.w * 0.32;
        const sy = cy + Math.sin(ang) * l.d * 0.32;
        boxFaces(sx - 0.1, sy - 0.1, 0.2, 0.2, 0, bodyH * 0.7, l.wall);
        drawOnion(sx, sy, 0.6, bodyH * 0.7);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'standingFigure') {
      // A robed figure on a pedestal (Statue of Liberty, hilltop Christ
      // statues): tapered body, raised arm, small head — not a building.
      const pedH = l.h * 0.35;
      boxFaces(l.x + l.w * 0.2, l.y + l.d * 0.2, l.w * 0.6, l.d * 0.6, 0, pedH, l.wall);
      const cx = l.x + l.w / 2;
      const cy = l.y + l.d / 2;
      const figH = l.h - pedH;
      const bw = l.w * 0.32;
      const topW = l.w * 0.16;
      face(
        [
          [cx - bw / 2, cy + bw / 2, pedH],
          [cx + bw / 2, cy + bw / 2, pedH],
          [cx + topW / 2, cy + topW / 2, pedH + figH * 0.85],
          [cx - topW / 2, cy + topW / 2, pedH + figH * 0.85],
        ],
        C(l.accent, 0.92, true)
      );
      face(
        [
          [cx + bw / 2, cy - bw / 2, pedH],
          [cx + bw / 2, cy + bw / 2, pedH],
          [cx + topW / 2, cy + topW / 2, pedH + figH * 0.85],
          [cx + topW / 2, cy - topW / 2, pedH + figH * 0.85],
        ],
        C(l.accent, 0.7, true)
      );
      const headC = iso(cx, cy, pedH + figH * 0.92);
      put(`<circle cx="${round1(headC.x)}" cy="${round1(headC.y)}" r="2.6" fill="${C(l.accent, 1)}"/>`);
      const armBase = iso(cx + topW * 0.6, cy, pedH + figH * 0.7);
      const armTop = iso(cx + topW * 1.4, cy, pedH + figH * 1.05);
      put(`<line x1="${round1(armBase.x)}" y1="${round1(armBase.y)}" x2="${round1(armTop.x)}" y2="${round1(armTop.y)}" stroke="${C(l.accent, 0.9)}" stroke-width="1.6"/>`);
      put(`<circle cx="${round1(armTop.x)}" cy="${round1(armTop.y) - 1}" r="1.6" fill="${night ? '#ffd98a' : C(l.wall, 1)}"/>`);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'steelArchBridge') {
      // Sydney Harbour Bridge: one massive parabolic steel through-arch,
      // not suspension towers/cables.
      boxFaces(l.x, l.y + l.d * 0.42, l.w, l.d * 0.16, 0.04, 0.22, l.wall);
      const a = iso(l.x + l.w * 0.06, l.y + l.d * 0.5, 0.22);
      const b = iso(l.x + l.w * 0.94, l.y + l.d * 0.5, 0.22);
      const apex = iso(l.x + l.w * 0.5, l.y + l.d * 0.5, l.h);
      put(`<path d="M ${round1(a.x)} ${round1(a.y)} Q ${round1(apex.x)} ${round1(apex.y)} ${round1(b.x)} ${round1(b.y)}" stroke="${C(l.accent, 1)}" stroke-width="3" fill="none"/>`);
      for (let i = 1; i < 6; i++) {
        const t = i / 6;
        const gx = l.x + l.w * (0.06 + 0.88 * t);
        const archZ = (1 - t) ** 2 * 0.22 + 2 * t * (1 - t) * l.h + t ** 2 * 0.22;
        const top = iso(gx, l.y + l.d * 0.5, archZ);
        const bottom = iso(gx, l.y + l.d * 0.5, 0.22);
        put(`<line x1="${round1(top.x)}" y1="${round1(top.y)}" x2="${round1(bottom.x)}" y2="${round1(bottom.y)}" stroke="${C(l.accent, 0.85)}" stroke-width="1.3"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'wedgeTower') {
      // Flatiron Building: a triangular-footprint prism narrowing to a
      // knife-edge prow, not a rectangular box.
      const z1 = l.h;
      const apexX = l.x;
      const apexY = l.y + l.d / 2;
      const backLX = l.x + l.w;
      const backLY = l.y;
      const backRX = l.x + l.w;
      const backRY = l.y + l.d;
      face(
        [
          [apexX, apexY, z1],
          [backLX, backLY, z1],
          [backRX, backRY, z1],
        ],
        C(l.wall, 1, true)
      );
      face(
        [
          [apexX, apexY, z1],
          [backLX, backLY, z1],
          [backLX, backLY, 0],
          [apexX, apexY, 0],
        ],
        C(l.wall, 0.85)
      );
      face(
        [
          [apexX, apexY, z1],
          [backRX, backRY, z1],
          [backRX, backRY, 0],
          [apexX, apexY, 0],
        ],
        C(l.wall, 0.68)
      );
      const p1 = iso(apexX, apexY, z1);
      const p2 = iso(backLX, backLY, z1);
      const p3 = iso(backRX, backRY, z1);
      put(`<line x1="${round1(p1.x)}" y1="${round1(p1.y)}" x2="${round1(p2.x)}" y2="${round1(p2.y)}" stroke="${C(l.accent, 1)}" stroke-width="1"/>`);
      put(`<line x1="${round1(p1.x)}" y1="${round1(p1.y)}" x2="${round1(p3.x)}" y2="${round1(p3.y)}" stroke="${C(l.accent, 1)}" stroke-width="1"/>`);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'crystalFacade') {
      // Harpa: a faceted honeycomb glass skin — scattered irregular glints
      // across both visible faces rather than a uniform curtain wall.
      const bodyH = l.h * 0.7;
      boxFaces(l.x, l.y, l.w, l.d, 0, bodyH, l.wall);
      const facetsFace = (along: 'x' | 'y') => {
        const span = along === 'x' ? l.w : l.d;
        const n = Math.max(4, Math.round(span * 3));
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const zc = rng.range(0.15, Math.max(0.2, bodyH - 0.1));
          const gx = along === 'x' ? l.x + t * l.w : l.x + l.w;
          const gy = along === 'x' ? l.y + l.d : l.y + t * l.d;
          const p = iso(gx, gy, zc);
          const tone = rng.chance(0.5) ? 1.2 : 0.7;
          put(`<polygon points="${round1(p.x - 3)},${round1(p.y - 2)} ${round1(p.x + 3)},${round1(p.y - 3)} ${round1(p.x + 2)},${round1(p.y + 3)} ${round1(p.x - 2)},${round1(p.y + 2)}" fill="${C(l.accent, tone)}" opacity="0.55"/>`);
        }
      };
      facetsFace('x');
      facetsFace('y');
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'pagoda') {
      // Senso-ji: stacked tiers narrowing upward, each with its own wide
      // overhanging eave — not a single continuous roof like 'stepped'.
      const tiers = 3;
      const tierH = l.h / tiers;
      for (let i = 0; i < tiers; i++) {
        const frac = 1 - i * 0.16;
        const z0 = i * tierH;
        const bodyH = tierH * 0.55;
        const tw = l.w * frac;
        const td = l.d * frac;
        const tx = l.x + (l.w - tw) / 2;
        const ty = l.y + (l.d - td) / 2;
        boxFaces(tx, ty, tw, td, z0, z0 + bodyH, l.wall);
        const eave = 0.16;
        face(
          [
            [tx - eave, ty + td + eave, z0 + bodyH],
            [tx + tw + eave, ty + td + eave, z0 + bodyH],
            [tx + tw * 0.5, ty + td * 0.3, z0 + tierH],
          ],
          C(l.roof, 0.88, true)
        );
        face(
          [
            [tx + tw + eave, ty - eave, z0 + bodyH],
            [tx + tw + eave, ty + td + eave, z0 + bodyH],
            [tx + tw * 0.5, ty + td * 0.3, z0 + tierH],
          ],
          C(l.roof, 0.66, true)
        );
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'toriiGate') {
      // Meiji Shrine: two pillars and two crossbeams — no enclosed volume
      // at all, unlike every wall-based variant.
      const legW = 0.16;
      const gapW = l.w * 0.6;
      const cx = l.x + l.w / 2;
      const cy = l.y + l.d / 2;
      const x0 = cx - gapW / 2 - legW / 2;
      const x1 = cx + gapW / 2 - legW / 2;
      const legH = l.h * 0.8;
      boxFaces(x0, cy - l.d * 0.1, legW, l.d * 0.2, 0, legH, l.wall);
      boxFaces(x1, cy - l.d * 0.1, legW, l.d * 0.2, 0, legH, l.wall);
      boxFaces(x0 + legW * 0.5, cy - l.d * 0.06, x1 - x0 + legW * 0.5, l.d * 0.12, legH * 0.8, legH * 0.9, l.wall);
      boxFaces(x0 - 0.14, cy - l.d * 0.14, x1 - x0 + legW + 0.28, l.d * 0.28, legH, legH + l.h * 0.1, l.wall);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'drawbridge') {
      // Magere Brug: a low flat timber deck with twin A-frame lifting
      // towers and counterweight beams, not a stone arch or suspension span.
      boxFaces(l.x, l.y + l.d * 0.4, l.w, l.d * 0.2, 0.05, 0.16, l.wall);
      for (const tx of [l.x + l.w * 0.32, l.x + l.w * 0.68]) {
        const baseL = iso(tx - 0.12, l.y + l.d * 0.5, 0.16);
        const baseR = iso(tx + 0.12, l.y + l.d * 0.5, 0.16);
        const top = iso(tx, l.y + l.d * 0.5, l.h);
        put(`<path d="M ${round1(baseL.x)} ${round1(baseL.y)} L ${round1(top.x)} ${round1(top.y)} L ${round1(baseR.x)} ${round1(baseR.y)}" stroke="${C(l.wall, 0.8)}" stroke-width="2" fill="none"/>`);
        const beamTip = iso(tx + 0.42, l.y + l.d * 0.5, l.h * 0.82);
        put(`<line x1="${round1(top.x)}" y1="${round1(top.y)}" x2="${round1(beamTip.x)}" y2="${round1(beamTip.y)}" stroke="${C('#3a3226', 1)}" stroke-width="1.6"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'observationWheel') {
      // London Eye: a thin ring on a single-sided A-frame support, with
      // small capsule pods around the rim — no rectilinear building at all.
      const cx = l.x + l.w * 0.5;
      const cy = l.y + l.d * 0.5;
      const groundClearance = 0.1;
      const centerZ = groundClearance + (l.h - groundClearance) / 2;
      const r = (l.h - groundClearance) * 0.5 * HU;
      const c = iso(cx, cy, centerZ);
      const base1 = iso(cx + l.w * 0.32, cy, 0);
      const base2 = iso(cx + l.w * 0.08, cy, 0);
      put(`<line x1="${round1(base1.x)}" y1="${round1(base1.y)}" x2="${round1(c.x)}" y2="${round1(c.y)}" stroke="${C(l.wall, 0.85)}" stroke-width="2"/>`);
      put(`<line x1="${round1(base2.x)}" y1="${round1(base2.y)}" x2="${round1(c.x)}" y2="${round1(c.y)}" stroke="${C(l.wall, 0.7)}" stroke-width="2"/>`);
      put(`<circle cx="${round1(c.x)}" cy="${round1(c.y)}" r="${round1(r)}" fill="none" stroke="${C(l.wall, 1)}" stroke-width="1.6"/>`);
      const pods = 10;
      for (let i = 0; i < pods; i++) {
        const ang = (i / pods) * Math.PI * 2;
        put(`<circle cx="${round1(c.x + Math.cos(ang) * r)}" cy="${round1(c.y + Math.sin(ang) * r)}" r="2" fill="${C(l.accent, 1)}"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'archBridge') {
      // Solid masonry span (Charles Bridge, Rialto): arch cutouts and lamp
      // posts along the deck, not suspension towers/cables.
      boxFaces(l.x, l.y + l.d * 0.38, l.w, l.d * 0.24, 0.02, 0.3, l.wall);
      const archCount = Math.max(2, Math.round(l.w));
      for (let i = 0; i < archCount; i++) {
        const ax = l.x + ((i + 0.5) * l.w) / archCount;
        const p = iso(ax, l.y + l.d * 0.62, 0.16);
        put(`<path d="M ${round1(p.x - 7)} ${round1(p.y + 4)} a 7 5 0 0 1 14 0 Z" fill="${C(arch.water, 0.55)}"/>`);
      }
      for (let i = 0; i <= archCount; i++) {
        const lx = l.x + (i * l.w) / archCount;
        const p = iso(lx, l.y + l.d * 0.5, 0.3);
        put(`<line x1="${round1(p.x)}" y1="${round1(p.y)}" x2="${round1(p.x)}" y2="${round1(p.y - 6)}" stroke="${C('#3d3a35', 1)}" stroke-width="1"/>`);
        put(`<circle cx="${round1(p.x)}" cy="${round1(p.y - 6)}" r="1.6" fill="${night ? '#ffdb8a' : '#e8e2d2'}"/>`);
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'bridge') {
      boxFaces(l.x, l.y + l.d * 0.38, l.w, l.d * 0.24, 0.04, 0.26, l.wall);
      drawSmallTower(l.x + 0.16, l.y + l.d * 0.18, l.d * 0.56, l.h, true);
      drawSmallTower(l.x + l.w - l.d * 0.72, l.y + l.d * 0.18, l.d * 0.56, l.h, true);
      const a = iso(l.x + l.d * 0.55, l.y + l.d * 0.38, l.h * 0.72);
      const b = iso(l.x + l.w - l.d * 0.55, l.y + l.d * 0.38, l.h * 0.72);
      put(`<path d="M ${round1(a.x)} ${round1(a.y)} Q ${round1((a.x + b.x) / 2)} ${round1(Math.min(a.y, b.y) - 34)} ${round1(b.x)} ${round1(b.y)}" stroke="${C(l.accent, 1)}" stroke-width="2.2" fill="none"/>`);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'opera') {
      boxFaces(l.x, l.y + l.d * 0.18, l.w, l.d * 0.64, 0, 0.42, l.wall);
      for (let i = 0; i < Math.min(3, detail + 1); i++) {
        const x0 = l.x + l.w * (0.15 + i * 0.22);
        face(
          [
            [x0, l.y + l.d * 0.75, 0.42],
            [x0 + l.w * 0.24, l.y + l.d * 0.66, 0.42],
            [x0 + l.w * 0.16, l.y + l.d * 0.32, l.h * (0.72 + i * 0.08)],
          ],
          C(i % 2 === 0 ? l.roof : l.wall, 1.05, true)
        );
      }
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'observatory') {
      boxFaces(l.x + l.w * 0.18, l.y + l.d * 0.18, l.w * 0.64, l.d * 0.64, 0, l.h * 0.55, l.wall);
      const c = iso(l.x + l.w / 2, l.y + l.d / 2, l.h * 0.78);
      put(`<ellipse cx="${round1(c.x)}" cy="${round1(c.y)}" rx="${round1(l.w * 17)}" ry="${round1(l.d * 9)}" fill="${C(l.roof, 1, true)}"/>`);
      put(`<path d="M ${round1(c.x - l.w * 17)} ${round1(c.y)} Q ${round1(c.x)} ${round1(c.y - l.h * 8)} ${round1(c.x + l.w * 17)} ${round1(c.y)}" fill="${C(l.roof, 1.12, true)}"/>`);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'monument') {
      boxFaces(l.x + l.w * 0.18, l.y + l.d * 0.28, l.w * 0.64, l.d * 0.48, 0, 0.45, l.wall);
      boxFaces(l.x + l.w * 0.38, l.y + l.d * 0.4, l.w * 0.24, l.d * 0.24, 0.45, l.h, l.wall);
      const p = iso(l.x + l.w / 2, l.y + l.d / 2, l.h + 0.25);
      put(`<circle cx="${round1(p.x)}" cy="${round1(p.y)}" r="4" fill="${C(l.accent, 1)}"/>`);
      drawLandmarkSignature();
      return;
    }

    if (l.variant === 'castle') {
      boxFaces(l.x, l.y + 0.25, l.w, l.d - 0.25, 0, l.h * 0.58, l.wall);
      drawSmallTower(l.x + 0.05, l.y + 0.1, 0.62, l.h * 0.95, true);
      drawSmallTower(l.x + l.w - 0.7, l.y + 0.1, 0.62, l.h * 0.9, true);
      crenellate(l.x + 0.18, l.y + l.d, l.w - 0.36, l.h * 0.58);
      drawLandmarkSignature();
      return;
    }

    const bodyH = l.variant === 'cathedral' ? l.h * 0.52 : l.h * 0.68;
    boxFaces(l.x, l.y, l.w, l.d, 0, bodyH, l.wall);

    if (l.variant === 'cathedral') {
      drawSmallTower(l.x + 0.1, l.y + 0.08, 0.62, l.h, true);
      drawSmallTower(l.x + l.w - 0.72, l.y + 0.08, 0.62, l.h * 0.92, true);
      const mid = l.x + l.w / 2;
      face(
        [
          [l.x + 0.35, l.y + l.d, bodyH],
          [l.x + l.w - 0.35, l.y + l.d, bodyH],
          [mid, l.y + l.d, l.h * 0.74],
        ],
        C(l.roof, 0.9, true)
      );
    } else {
      const roofH = l.variant === 'station' ? 0.9 : 0.55;
      face(
        [
          [l.x, l.y + l.d, bodyH],
          [l.x + l.w, l.y + l.d, bodyH],
          [l.x + l.w - 0.2, l.y + l.d - 0.28, bodyH + roofH],
          [l.x + 0.2, l.y + l.d - 0.28, bodyH + roofH],
        ],
        C(l.roof, 0.86, true)
      );
      face(
        [
          [l.x + l.w, l.y, bodyH],
          [l.x + l.w, l.y + l.d, bodyH],
          [l.x + l.w - 0.2, l.y + l.d - 0.28, bodyH + roofH],
          [l.x + l.w - 0.2, l.y + 0.28, bodyH + roofH],
        ],
        C(l.roof, 0.64, true)
      );
      if (l.variant === 'civic' || l.variant === 'museum' || l.variant === 'station') {
        const cols = Math.max(3, Math.round(l.w * 2));
        for (let i = 0; i < cols; i++) {
          const x0 = l.x + ((i + 0.5) * l.w) / cols;
          face(
            [
              [x0 - 0.035, l.y + l.d + 0.01, bodyH * 0.72],
              [x0 + 0.035, l.y + l.d + 0.01, bodyH * 0.72],
              [x0 + 0.035, l.y + l.d + 0.01, 0.15],
              [x0 - 0.035, l.y + l.d + 0.01, 0.15],
            ],
            C(l.accent, 0.95)
          );
        }
      }
    }

    for (let i = 0; i < detail; i++) {
      const p = iso(l.x + l.w * (0.18 + i * 0.16), l.y + l.d + 0.03, bodyH * 0.82);
      put(`<rect x="${round1(p.x - 2.2)}" y="${round1(p.y - 3.2)}" width="4.4" height="6.4" rx="1" fill="${C(l.accent, 1)}" opacity="0.9"/>`);
    }
    if (detail >= 3) {
      for (let i = 0; i < Math.min(3, l.w + 1); i++) {
        const p = iso(l.x + l.w * (0.24 + i * 0.22), l.y + l.d * 0.36, bodyH + 0.05);
        put(`<ellipse cx="${round1(p.x)}" cy="${round1(p.y)}" rx="4.8" ry="2.2" fill="${C('#f6f0d6', 1)}" opacity="0.58"/>`);
      }
    }
    drawLandmarkSignature();

    function drawLandmarkSignature() {
      const p = iso(l.x + l.w / 2, l.y + l.d + 0.05, 0.08);
      const shortName = l.name.length > 16 ? `${l.name.slice(0, 14)}...` : l.name;
      put(`<rect x="${round1(p.x - 28)}" y="${round1(p.y - 8)}" width="56" height="12" rx="3" fill="${C('#f7f1e3', 1)}" opacity="0.92"/>`);
      put(`<rect x="${round1(p.x - 28)}" y="${round1(p.y - 8)}" width="${round1(12 + Math.min(36, visits * 7))}" height="12" rx="3" fill="${C(l.accent, 1)}" opacity="0.38"/>`);
      put(`<text x="${round1(p.x)}" y="${round1(p.y + 1)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="6.5" font-weight="700" fill="${C('#3d4046', 1)}">${escapeText(shortName)}</text>`);
      for (let i = 0; i < Math.min(3, visits); i++) {
        const s = iso(l.x + l.w * (0.25 + i * 0.22), l.y + l.d * 0.82, l.h * 0.22 + i * 0.22);
        put(`<circle cx="${round1(s.x)}" cy="${round1(s.y)}" r="2.2" fill="${C(l.accent, 1.18)}" opacity="0.88"/>`);
      }
    }

    function drawSmallTower(x: number, y: number, s: number, h: number, spire: boolean) {
      boxFaces(x, y, s, s, 0, h * 0.78, l.wall);
      crenellate(x, y + s, s, h * 0.78);
      if (spire) {
        const apex: [number, number, number] = [x + s / 2, y + s / 2, h];
        face(
          [
            [x - 0.04, y + s + 0.04, h * 0.78],
            [x + s + 0.04, y + s + 0.04, h * 0.78],
            apex,
          ],
          C(l.roof, 0.9, true)
        );
        face(
          [
            [x + s + 0.04, y - 0.04, h * 0.78],
            [x + s + 0.04, y + s + 0.04, h * 0.78],
            apex,
          ],
          C(l.roof, 0.68, true)
        );
      }
    }

    function crenellate(x: number, y: number, w: number, z: number) {
      const n = Math.max(2, Math.round(w * 3));
      for (let i = 0; i < n; i++) {
        const x0 = x + (i * w) / n;
        face(
          [
            [x0, y + 0.03, z + 0.18],
            [x0 + w / n * 0.55, y + 0.03, z + 0.18],
            [x0 + w / n * 0.55, y + 0.03, z],
            [x0, y + 0.03, z],
          ],
          C(l.wall, 0.78)
        );
      }
    }
  }

  function drawClock(p: { x: number; y: number }, r: number) {
    put(`<circle cx="${round1(p.x)}" cy="${round1(p.y)}" r="${r}" fill="${night ? '#f4e9c8' : '#f7f4ea'}" stroke="${C('#8a8478', 0.95)}" stroke-width="0.9"/>`);
    const ha = ((hour % 12) + minute / 60) * (Math.PI / 6) - Math.PI / 2;
    const ma = minute * (Math.PI / 30) - Math.PI / 2;
    put(`<line x1="${round1(p.x)}" y1="${round1(p.y)}" x2="${round1(p.x + Math.cos(ha) * r * 0.48)}" y2="${round1(p.y + Math.sin(ha) * r * 0.48)}" stroke="#3d4046" stroke-width="1.7" stroke-linecap="round"/>`);
    put(`<line x1="${round1(p.x)}" y1="${round1(p.y)}" x2="${round1(p.x + Math.cos(ma) * r * 0.72)}" y2="${round1(p.y + Math.sin(ma) * r * 0.72)}" stroke="#3d4046" stroke-width="1.2" stroke-linecap="round"/>`);
  }

  function drawTree(t: TreeItem) {
    const base = iso(t.x, t.y, 0);
    const s = t.size;
    put(`<ellipse cx="${round1(base.x)}" cy="${round1(base.y)}" rx="${round1(7 * s)}" ry="${round1(3 * s)}" fill="#000" opacity="0.12"/>`);
    put(`<rect x="${round1(base.x - 1.6 * s)}" y="${round1(base.y - 9 * s)}" width="${round1(3.2 * s)}" height="${round1(9 * s)}" fill="${C('#7a5f46', 0.9)}"/>`);
    if (t.variant === 'fir') {
      const g = C('#5d7a54', 1, true);
      const g2 = C('#4e6a47', 1, true);
      put(`<polygon points="${round1(base.x - 9 * s)},${round1(base.y - 8 * s)} ${round1(base.x + 9 * s)},${round1(base.y - 8 * s)} ${round1(base.x)},${round1(base.y - 26 * s)}" fill="${g}"/>`);
      put(`<polygon points="${round1(base.x - 7 * s)},${round1(base.y - 16 * s)} ${round1(base.x + 7 * s)},${round1(base.y - 16 * s)} ${round1(base.x)},${round1(base.y - 32 * s)}" fill="${g2}"/>`);
    } else {
      const col = t.variant === 'blossom' ? '#e9c3d2' : arch.park;
      put(`<circle cx="${round1(base.x - 4 * s)}" cy="${round1(base.y - 13 * s)}" r="${round1(7.5 * s)}" fill="${C(col, 0.88, true)}"/>`);
      put(`<circle cx="${round1(base.x + 4 * s)}" cy="${round1(base.y - 14 * s)}" r="${round1(7 * s)}" fill="${C(col, 0.96, true)}"/>`);
      put(`<circle cx="${round1(base.x)}" cy="${round1(base.y - 18 * s)}" r="${round1(7.5 * s)}" fill="${C(col, 1.1, true)}"/>`);
    }
  }

  function drawTram(t: TramItem) {
    const L = 1.5;
    const W2 = 0.42;
    const H = 0.78;
    const x0 = t.axis === 'x' ? t.x - L / 2 : t.x - W2 / 2;
    const y0 = t.axis === 'x' ? t.y - W2 / 2 : t.y - L / 2;
    const w = t.axis === 'x' ? L : W2;
    const d = t.axis === 'x' ? W2 : L;
    const sh = iso(t.x, t.y, 0);
    put(`<ellipse cx="${round1(sh.x)}" cy="${round1(sh.y)}" rx="${round1((w + d) * 14)}" ry="${round1((w + d) * 5)}" fill="#000" opacity="0.14"/>`);
    // Lower body (colored) + upper (cream) + roof.
    boxFaces(x0, y0, w, d, 0.06, H * 0.55, t.color);
    boxFaces(x0, y0, w, d, H * 0.55, H, '#efe9da');
    face(
      [
        [x0 - 0.03, y0 - 0.03, H + 0.07],
        [x0 + w + 0.03, y0 - 0.03, H + 0.07],
        [x0 + w + 0.03, y0 + d + 0.03, H + 0.07],
        [x0 - 0.03, y0 + d + 0.03, H + 0.07],
      ],
      C(t.color, 0.8, true)
    );
    // Window band on both visible faces.
    const nWin = 4;
    for (let i = 0; i < nWin; i++) {
      const t0 = 0.12 + (i * 0.8) / nWin;
      const t1 = t0 + 0.8 / nWin - 0.06;
      const zA = H * 0.62;
      const zB = H * 0.92;
      if (t.axis === 'x') {
        face(
          [
            [x0 + t0 * w, y0 + d, zB],
            [x0 + t1 * w, y0 + d, zB],
            [x0 + t1 * w, y0 + d, zA],
            [x0 + t0 * w, y0 + d, zA],
          ],
          C('#46525c', 0.95)
        );
      } else {
        face(
          [
            [x0 + w, y0 + t0 * d, zB],
            [x0 + w, y0 + t1 * d, zB],
            [x0 + w, y0 + t1 * d, zA],
            [x0 + w, y0 + t0 * d, zA],
          ],
          C('#46525c', 0.78)
        );
      }
    }
    // Pantograph.
    const pc = iso(t.x, t.y, H + 0.07);
    put(`<path d="M ${round1(pc.x - 5)} ${round1(pc.y)} L ${round1(pc.x)} ${round1(pc.y - 7)} L ${round1(pc.x + 5)} ${round1(pc.y)}" stroke="${C('#55504a', 1)}" stroke-width="1.2" fill="none"/>`);
  }

  function boxFaces(x: number, y: number, w: number, d: number, z0: number, z1: number, color: string) {
    face(
      [
        [x, y, z1],
        [x + w, y, z1],
        [x + w, y + d, z1],
        [x, y + d, z1],
      ],
      C(color, 1, true)
    );
    face(
      [
        [x, y + d, z1],
        [x + w, y + d, z1],
        [x + w, y + d, z0],
        [x, y + d, z0],
      ],
      C(color, 0.84)
    );
    face(
      [
        [x + w, y, z1],
        [x + w, y + d, z1],
        [x + w, y + d, z0],
        [x + w, y, z0],
      ],
      C(color, 0.66)
    );
  }

  /** A small brick chimney stack on some pitched roofs, with a night-time smoke wisp. */
  function drawChimney(b: BuildingItem, z1: number, z2: number) {
    if (b.roofType === 'flat') return;
    if (!rng.chance(0.22)) return;
    const cx = b.x + rng.range(0.28, 0.72) * b.w;
    const cy = b.y + rng.range(0.2, 0.42) * b.d;
    const h0 = z1 + (z2 - z1) * rng.range(0.35, 0.6);
    const h1 = h0 + rng.range(0.4, 0.55);
    boxFaces(cx - 0.09, cy - 0.09, 0.18, 0.18, h0, h1, '#8a7466');
    const cap = iso(cx, cy, h1 + 0.04);
    put(`<rect x="${round1(cap.x - 5.5)}" y="${round1(cap.y - 2)}" width="11" height="3.6" rx="1" fill="${C('#4d4640', 1)}"/>`);
    if (night && rng.chance(0.5)) {
      const s1 = iso(cx, cy, h1 + 0.35);
      const s2 = iso(cx + 0.16, cy + 0.1, h1 + 0.85);
      put(`<ellipse cx="${round1(s1.x)}" cy="${round1(s1.y)}" rx="2.6" ry="4" fill="#cfd2d6" opacity="0.22" filter="url(#soft)"/>`);
      put(`<ellipse cx="${round1(s2.x)}" cy="${round1(s2.y)}" rx="4.2" ry="6" fill="#cfd2d6" opacity="0.16" filter="url(#soft)"/>`);
    }
  }

  /** AC units, vents, or a water tank scattered on flat/hip rooftops. */
  function drawRoofClutter(b: BuildingItem, z2: number) {
    if (b.roofType !== 'flat' && b.roofType !== 'hip') return;
    if (!rng.chance(0.3)) return;
    const n = rng.int(1, 2);
    for (let i = 0; i < n; i++) {
      const cx = b.x + rng.range(0.22, 0.78) * b.w;
      const cy = b.y + rng.range(0.22, 0.78) * b.d;
      const item = rng.pick(['ac', 'vent', 'tank'] as const);
      if (item === 'ac') {
        boxFaces(cx - 0.11, cy - 0.08, 0.22, 0.16, z2, z2 + 0.14, '#9aa1a6');
      } else if (item === 'vent') {
        const p = iso(cx, cy, z2 + 0.1);
        put(`<rect x="${round1(p.x - 4)}" y="${round1(p.y - 7)}" width="8" height="9" rx="1.4" fill="${C('#7d746a', 1)}"/>`);
        put(`<ellipse cx="${round1(p.x)}" cy="${round1(p.y - 7)}" rx="4" ry="1.6" fill="${C('#5c554c', 1)}"/>`);
      } else {
        boxFaces(cx - 0.1, cy - 0.1, 0.2, 0.2, z2, z2 + 0.32, '#b7a98f');
        const p = iso(cx, cy, z2 + 0.32 + 0.03);
        put(`<ellipse cx="${round1(p.x)}" cy="${round1(p.y)}" rx="6" ry="2.6" fill="${C('#a8987a', 1)}"/>`);
      }
    }
  }

  function drawBoat(b: BoatItem) {
    const L = 1.05;
    const W2 = 0.4;
    const x0 = b.axis === 'x' ? b.x - L / 2 : b.x - W2 / 2;
    const y0 = b.axis === 'x' ? b.y - W2 / 2 : b.y - L / 2;
    const w = b.axis === 'x' ? L : W2;
    const d = b.axis === 'x' ? W2 : L;
    const zb = -WD;
    boxFaces(x0, y0, w, d, zb, zb + 0.16, b.color);
    // Cabin.
    const cx0 = x0 + w * 0.3;
    const cy0 = y0 + d * 0.3;
    boxFaces(cx0, cy0, w * 0.4, d * 0.4, zb + 0.16, zb + 0.38, '#8fa8b5');
  }

  function drawBridge(br: BridgeItem) {
    const along = br.axis;
    const ext = 0.22;
    const x0 = along === 'x' ? br.x - ext : br.x + 0.12;
    const y0 = along === 'x' ? br.y + 0.12 : br.y - ext;
    const w = along === 'x' ? br.span + ext * 2 : 0.76;
    const d = along === 'x' ? 0.76 : br.span + ext * 2;
    boxFaces(x0, y0, w, d, -0.05, 0.14, '#b4aa9a');
    // Railings.
    boxFaces(x0, y0, along === 'x' ? w : 0.05, along === 'x' ? 0.05 : d, 0.14, 0.3, '#a09684');
    if (along === 'x') boxFaces(x0, y0 + d - 0.05, w, 0.05, 0.14, 0.3, '#a09684');
    else boxFaces(x0 + w - 0.05, y0, 0.05, d, 0.14, 0.3, '#a09684');
  }

  function drawPerson(p: PersonItem) {
    const b = iso(p.x, p.y, 0);
    put(`<ellipse cx="${round1(b.x)}" cy="${round1(b.y)}" rx="2.6" ry="1.3" fill="#000" opacity="0.15"/>`);
    put(`<line x1="${round1(b.x)}" y1="${round1(b.y)}" x2="${round1(b.x)}" y2="${round1(b.y - 6.4)}" stroke="${C(p.color, 1)}" stroke-width="3.4" stroke-linecap="round"/>`);
    put(`<circle cx="${round1(b.x)}" cy="${round1(b.y - 9)}" r="2.1" fill="${C('#e8c8a8', 1)}"/>`);
  }

  function drawLamp(l: LampItem) {
    const base = iso(l.x, l.y, 0);
    const topZ = 2.1;
    const top = iso(l.x, l.y, topZ);
    put(`<ellipse cx="${round1(base.x)}" cy="${round1(base.y)}" rx="2.2" ry="1.1" fill="#000" opacity="0.14"/>`);
    put(`<line x1="${round1(base.x)}" y1="${round1(base.y)}" x2="${round1(top.x)}" y2="${round1(top.y)}" stroke="${C('#3d3a35', 1)}" stroke-width="1.4"/>`);
    const glow = night ? '#ffdb8a' : '#e8e2d2';
    if (night) {
      put(`<circle cx="${round1(top.x)}" cy="${round1(top.y)}" r="9" fill="${glow}" opacity="0.28" filter="url(#soft)"/>`);
    }
    put(`<circle cx="${round1(top.x)}" cy="${round1(top.y)}" r="2.4" fill="${glow}" opacity="${night ? 0.95 : 0.85}"/>`);
  }
}
