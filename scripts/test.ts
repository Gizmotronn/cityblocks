/** Engine sanity tests. Run: npm test (uses tsx). */
import * as assert from 'node:assert/strict';
import { generateCity, rotateScene } from '../src/engine/generate';
import { renderCity, skyWarmth, sunShadow, sunTimePhase } from '../src/engine/render';
import { conditionFromWmo } from '../src/engine/weather';
import { computeProgress, xpForCheckIn, type CheckIn } from '../src/engine/rewards';
import { buildProfile, recommend } from '../src/engine/recommend';
import { dateKey, hashString, Rng } from '../src/engine/random';
import { GAZETTEER } from '../src/engine/gazetteer';
import { landmarkVisitsForCheckIns, landmarksForCity } from '../src/engine/landmarks';
import { placeVisitsForCheckIns } from '../src/engine/places';
import { visualProfileForCity } from '../src/engine/cityProfiles';
import { haversineKm, nearestCity, SAME_CITY_RADIUS_KM } from '../src/engine/geolocate';
import type { CityLandmarkVariant } from '../src/engine/types';

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test('rng is deterministic', () => {
  const a = new Rng(hashString('x'));
  const b = new Rng(hashString('x'));
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('same city + date → identical scene and svg', () => {
  const opts = { cityId: 'amsterdam', dateKey: '2026-07-10', archetype: 'canal' as const };
  const s1 = generateCity(opts);
  const s2 = generateCity(opts);
  assert.deepEqual(s1, s2);
  assert.equal(renderCity(s1, { hour: 9, minute: 30 }), renderCity(s2, { hour: 9, minute: 30 }));
});

test('different dates → different scenes', () => {
  const a = generateCity({ cityId: 'amsterdam', dateKey: '2026-07-10', archetype: 'canal' });
  const b = generateCity({ cityId: 'amsterdam', dateKey: '2026-07-11', archetype: 'canal' });
  assert.notDeepEqual(a.items, b.items);
});

test('scene geometry stays inside the grid', () => {
  for (const day of ['2026-01-01', '2026-06-15', '2026-11-30']) {
    for (const arch of ['canal', 'riverside', 'coastal', 'alpine', 'grid'] as const) {
      const s = generateCity({
        cityId: `t-${arch}`,
        dateKey: day,
        archetype: arch,
        landmarks: ['museum', 'cafe', 'viewpoint', 'station'],
        unlocks: ['blossom', 'boats', 'fountain', 'balloon', 'flags'],
      });
      assert.equal(s.cells.length, s.size);
      for (const it of s.items) {
        if (it.kind === 'building' || it.kind === 'tower') {
          assert.ok(it.x >= 0 && it.y >= 0 && it.x + it.w <= s.size && it.y + it.d <= s.size,
            `${arch} ${day}: ${it.kind} out of bounds (${it.x},${it.y},${it.w},${it.d})`);
        } else if (it.kind === 'cityLandmark') {
          assert.ok(it.x >= 0 && it.y >= 0 && it.x + it.w <= s.size && it.y + it.d <= s.size,
            `${arch} ${day}: ${it.name} out of bounds (${it.x},${it.y},${it.w},${it.d})`);
        } else if (it.kind === 'tree' || it.kind === 'person') {
          assert.ok(it.x >= 0 && it.y >= 0 && it.x <= s.size && it.y <= s.size,
            `${arch} ${day}: ${it.kind} out of bounds (${it.x},${it.y})`);
        }
      }
    }
  }
});

test('rotation preserves item count and cell multiset', () => {
  const s = generateCity({ cityId: 'utrecht', dateKey: '2026-03-03', archetype: 'canal' });
  for (const k of [1, 2, 3]) {
    const r = rotateScene(s, k);
    assert.equal(r.items.length, s.items.length);
    const count = (sc: typeof s) =>
      sc.cells.flat().reduce((m, c) => m.set(c, (m.get(c) ?? 0) + 1), new Map<string, number>());
    assert.deepEqual(count(r), count(s));
  }
});

test('minimum requested cities are built in and have real landmarks', () => {
  const ids = [
    'reykjavik',
    'akureyri',
    'oslo',
    'trondheim',
    'melbourne',
    'santiago',
    'amsterdam',
    'the-hague',
    'london',
    'zurich',
    'tallinn',
    'helsinki',
  ];
  for (const id of ids) {
    assert.ok(GAZETTEER.some((c) => c.id === id), `${id} missing from gazetteer`);
    assert.ok(landmarksForCity(id).length >= 3, `${id} missing landmark coverage`);
  }
});

test('city visual profiles attach modules to generated scenes', () => {
  const profile = visualProfileForCity('lisbon');
  assert.ok(profile);
  assert.ok(profile.surfaces.includes('portugueseCalcada'));
  const s = generateCity({ cityId: 'lisbon', dateKey: '2026-07-10', archetype: 'coastal' });
  assert.equal(s.visualProfileId, 'lisbon');
  assert.deepEqual(s.surfaceModules, ['portugueseCalcada']);
  assert.equal(s.size, profile.defaultSize);
});

test('profile surface modules render into the svg', () => {
  const cases = [
    ['amsterdam', 'canal', 'dutchCanalBrickQuay'],
    ['lisbon', 'coastal', 'portugueseCalcada'],
    ['melbourne', 'grid', 'melbourneBluestoneLaneway'],
    ['tokyo', 'grid', 'tokyoTransitPaving'],
    ['paris', 'riverside', 'parisLimestoneBoulevard'],
  ] as const;
  for (const [cityId, archetype, moduleId] of cases) {
    const s = generateCity({ cityId, dateKey: '2026-07-10', archetype });
    const svg = renderCity(s, { hour: 12, minute: 0 });
    assert.ok(svg.includes(`city-visual-profile:${cityId}`), cityId);
    assert.ok(svg.includes(`data-surface="${moduleId}"`), `${cityId} missing ${moduleId}`);
  }
});

test('landmark check-ins are matched and weighted into scenes', () => {
  const checkIns: CheckIn[] = [
    { id: '1', cityId: 'london', placeName: 'Big Ben', category: 'viewpoint', date: '2026-07-01' },
    { id: '2', cityId: 'london', placeName: 'Elizabeth Tower', category: 'viewpoint', date: '2026-07-02' },
  ];
  assert.deepEqual(landmarkVisitsForCheckIns('london', checkIns), [{ id: 'big-ben', visits: 2 }]);
  const s = generateCity({
    cityId: 'london',
    dateKey: '2026-07-10',
    archetype: 'riverside',
    cityLandmarkVisits: [{ id: 'big-ben', visits: 8 }],
  });
  assert.ok(s.items.some((it) => it.kind === 'cityLandmark' && it.id === 'big-ben' && it.visits === 8));
});

test('searched places aggregate into custom renderable landmarks', () => {
  const checkIns: CheckIn[] = [
    {
      id: '1',
      cityId: 'reykjavik',
      placeName: 'Harpa',
      category: 'music',
      date: '2026-07-01',
      place: {
        id: 'osm:way:123',
        name: 'Harpa',
        displayName: 'Harpa, Reykjavik, Iceland',
        osmClass: 'amenity',
        osmType: 'arts_centre',
        source: 'nominatim',
      },
    },
    {
      id: '2',
      cityId: 'reykjavik',
      placeName: 'Harpa',
      category: 'music',
      date: '2026-07-02',
      place: {
        id: 'osm:way:123',
        name: 'Harpa',
        displayName: 'Harpa, Reykjavik, Iceland',
        osmClass: 'amenity',
        osmType: 'arts_centre',
        source: 'nominatim',
      },
    },
  ];
  const visits = placeVisitsForCheckIns(checkIns);
  assert.equal(visits[0].id, 'osm:way:123');
  assert.equal(visits[0].visits, 2);
  const s = generateCity({
    cityId: 'reykjavik',
    dateKey: '2026-07-10',
    archetype: 'coastal',
    placeVisits: visits,
  });
  assert.ok(s.items.some((it) => it.kind === 'cityLandmark' && it.id === 'osm:way:123' && it.visits === 2));
});

test('render output is a plausible svg for all weathers', () => {
  const s = generateCity({ cityId: 'zurich', dateKey: '2026-07-10', archetype: 'riverside' });
  for (const condition of ['clear', 'partly', 'overcast', 'fog', 'drizzle', 'rain', 'snow', 'thunder'] as const) {
    for (const isDay of [true, false]) {
      const svg = renderCity(s, {
        weather: { condition, temperatureC: 10, windKph: 5, isDay },
        hour: isDay ? 13 : 23,
        minute: 45,
      });
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), condition);
      assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), `${condition} has NaN/undefined`);
    }
  }
});

test('cast shadows: present in clear daylight, absent at night and under overcast', () => {
  const s = generateCity({ cityId: 'zurich', dateKey: '2026-07-10', archetype: 'riverside' });
  const clearDay = renderCity(s, { weather: { condition: 'clear', temperatureC: 18, windKph: 5, isDay: true }, hour: 9, minute: 0 });
  const clearNight = renderCity(s, { weather: { condition: 'clear', temperatureC: 12, windKph: 5, isDay: false }, hour: 23, minute: 0 });
  const overcastDay = renderCity(s, { weather: { condition: 'overcast', temperatureC: 15, windKph: 5, isDay: true }, hour: 9, minute: 0 });
  assert.ok(clearDay.includes('fill="#12151c"'), 'expected shadow polygons in clear daylight');
  assert.ok(!clearNight.includes('fill="#12151c"'), 'expected no shadow polygons at night');
  assert.ok(!overcastDay.includes('fill="#12151c"'), 'expected no shadow polygons under overcast');
});

test('street lamps and tram rails render without breaking the svg', () => {
  const scene = {
    size: 6,
    cells: Array.from({ length: 6 }, (_, y) =>
      Array.from({ length: 6 }, (_, x) => (x === 2 ? ('street' as const) : ('cobble' as const)))
    ),
    items: [
      { kind: 'lamp' as const, x: 2.14, y: 1.5 },
      { kind: 'lamp' as const, x: 2.86, y: 3.5 },
      { kind: 'tram' as const, x: 2.5, y: 2.5, axis: 'y' as const, color: '#4a6a8a' },
    ],
    archetype: 'grid' as const,
    seed: hashString('lamp-rail-test'),
  };
  const day = renderCity(scene, { weather: { condition: 'clear', temperatureC: 16, windKph: 5, isDay: true }, hour: 12, minute: 0 });
  const nightSvg = renderCity(scene, { weather: { condition: 'clear', temperatureC: 10, windKph: 5, isDay: false }, hour: 22, minute: 0 });
  for (const svg of [day, nightSvg]) {
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
    assert.ok(!svg.includes('NaN') && !svg.includes('undefined'));
  }
  assert.ok(nightSvg.includes('#ffdb8a'), 'expected lamps to glow warm at night');
});

test('hip roofs render as plausible svg for all footprints/heights', () => {
  const scene = {
    size: 6,
    cells: Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => 'cobble' as const)),
    items: [
      { kind: 'building' as const, x: 1, y: 1, w: 2, d: 2, floors: 3, wall: '#d3b891', roof: '#8a5a4a', roofType: 'hip' as const, ridgeAxis: 'x' as const },
    ],
    archetype: 'grid' as const,
    seed: hashString('hip-roof-test'),
  };
  const svg = renderCity(scene, { weather: { condition: 'clear', temperatureC: 18, windKph: 5, isDay: true }, hour: 12, minute: 0 });
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  assert.ok(!svg.includes('NaN') && !svg.includes('undefined'));
});

test('every built-in landmark, forced to appear, renders valid bounded geometry', () => {
  for (const city of GAZETTEER) {
    const landmarks = landmarksForCity(city.id);
    if (landmarks.length === 0) continue;
    // Heavily-visited so the weighted selection in generateCity surfaces all of them.
    const cityLandmarkVisits = landmarks.map((l) => ({ id: l.id, visits: 20 }));
    const scene = generateCity({
      cityId: city.id,
      dateKey: '2026-07-10',
      archetype: city.archetype,
      cityLandmarkVisits,
      size: 16,
    });
    const svg = renderCity(scene, { weather: { condition: 'clear', temperatureC: 16, windKph: 5, isDay: true }, hour: 12, minute: 0 });
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), city.id);
    assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), `${city.id} has NaN/undefined`);
    for (const it of scene.items) {
      if (it.kind !== 'cityLandmark') continue;
      assert.ok(
        it.x >= 0 && it.y >= 0 && it.x + it.w <= scene.size && it.y + it.d <= scene.size,
        `${city.id}: landmark ${it.name} out of bounds (${it.x},${it.y},${it.w},${it.d}) on a ${scene.size}x${scene.size} grid`
      );
    }
  }
});

test('new landmark shape variants all render as plausible svg', () => {
  const variants: Array<CityLandmarkVariant> = [
    'domedBasilica',
    'onionDomeCluster',
    'standingFigure',
    'steelArchBridge',
    'wedgeTower',
    'crystalFacade',
    'pagoda',
    'toriiGate',
    'drawbridge',
    'observationWheel',
  ];
  for (const variant of variants) {
    const scene = {
      size: 8,
      cells: Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => 'cobble' as const)),
      items: [
        {
          kind: 'cityLandmark' as const,
          id: `test-${variant}`,
          name: `Test ${variant}`,
          variant,
          x: 2,
          y: 2,
          w: 3,
          d: 2,
          h: 6,
          wall: '#d3b891',
          roof: '#8a5a4a',
          accent: '#b5443c',
          visits: 2,
          domeCount: 4,
        },
      ],
      archetype: 'grid' as const,
      seed: hashString(`variant-${variant}`),
    };
    for (const [hour, isDay] of [[12, true], [22, false]] as const) {
      const svg = renderCity(scene, {
        weather: { condition: 'clear', temperatureC: 16, windKph: 5, isDay },
        hour,
        minute: 0,
      });
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), variant);
      assert.ok(!svg.includes('NaN') && !svg.includes('undefined'), `${variant} has NaN/undefined`);
    }
  }
});

test('canal-front buildings reflect in the water', () => {
  const s = generateCity({ cityId: 'amsterdam', dateKey: '2026-07-10', archetype: 'canal' });
  const svg = renderCity(s, { weather: { condition: 'clear', temperatureC: 16, windKph: 5, isDay: true }, hour: 14, minute: 0 });
  assert.ok(svg.includes('mask="url(#reflFade)"'), 'expected at least one canal-front reflection');
});

test('sunShadow: longer near sunrise/sunset than solar noon, null at night', () => {
  const dawn = sunShadow(6, 30)!;
  const noon = sunShadow(13, 0)!;
  const dusk = sunShadow(19, 30)!;
  assert.ok(dawn.lenFactor > noon.lenFactor, 'dawn shadows should reach farther than noon');
  assert.ok(dusk.lenFactor > noon.lenFactor, 'dusk shadows should reach farther than noon');
  assert.equal(sunShadow(2, 0), null);
  assert.equal(sunShadow(23, 0), null);
});

test('skyWarmth peaks at dawn/dusk, zero at midday and deep night', () => {
  assert.ok(skyWarmth(6, 18) > 0.9, 'expected near-full warmth right at sunrise');
  assert.ok(skyWarmth(19, 42) > 0.9, 'expected near-full warmth right at sunset');
  assert.equal(skyWarmth(13, 0), 0);
  assert.equal(skyWarmth(2, 0), 0);
});

test('sunTimePhase: frac sweeps 0..1 across the day, elevation peaks at noon', () => {
  assert.equal(sunTimePhase(5, 0).frac, 0);
  assert.equal(sunTimePhase(21, 0).frac, 1);
  assert.ok(sunTimePhase(13, 0).elevation > sunTimePhase(6, 0).elevation);
  assert.ok(sunTimePhase(13, 0).elevation > sunTimePhase(20, 0).elevation);
});

test('sky gradient: warm horizon stops present at sunset, absent at midday and under overcast', () => {
  const s = generateCity({ cityId: 'oslo', dateKey: '2026-07-10', archetype: 'coastal' });
  const sunset = renderCity(s, { weather: { condition: 'clear', temperatureC: 14, windKph: 5, isDay: true }, hour: 19, minute: 30 });
  const midday = renderCity(s, { weather: { condition: 'clear', temperatureC: 20, windKph: 5, isDay: true }, hour: 13, minute: 0 });
  const overcastSunset = renderCity(s, { weather: { condition: 'overcast', temperatureC: 14, windKph: 5, isDay: true }, hour: 19, minute: 30 });
  assert.ok(sunset.includes('offset="0.62"'), 'expected a warm mid-sky gradient stop at sunset');
  assert.ok(!midday.includes('offset="0.62"'), 'expected a flat two-stop gradient at midday');
  assert.ok(!overcastSunset.includes('offset="0.62"'), 'expected no warm banding under overcast skies');
});

test('wmo mapping covers key codes', () => {
  assert.equal(conditionFromWmo(0), 'clear');
  assert.equal(conditionFromWmo(3), 'overcast');
  assert.equal(conditionFromWmo(45), 'fog');
  assert.equal(conditionFromWmo(53), 'drizzle');
  assert.equal(conditionFromWmo(63), 'rain');
  assert.equal(conditionFromWmo(75), 'snow');
  assert.equal(conditionFromWmo(95), 'thunder');
});

test('xp rewards novelty', () => {
  const base: CheckIn = { id: '1', cityId: 'amsterdam', placeName: 'Rijksmuseum', category: 'museum', date: '2026-07-01' };
  const first = xpForCheckIn(base, []);
  const repeat = xpForCheckIn(
    { ...base, id: '2', date: '2026-07-02' },
    [base]
  );
  assert.ok(first > repeat, `first ${first} should beat repeat ${repeat}`);
});

test('progress levels + streak', () => {
  const days = ['2026-07-08', '2026-07-09', '2026-07-10'];
  const checkIns: CheckIn[] = days.flatMap((date, i) => [
    { id: `a${i}`, cityId: 'amsterdam', placeName: `p${i}`, category: 'cafe', date },
    { id: `b${i}`, cityId: 'zurich', placeName: `q${i}`, category: 'museum', date },
  ]);
  const p = computeProgress(checkIns, '2026-07-10');
  assert.equal(p.streakDays, 3);
  assert.ok(p.xp > 0);
  assert.ok(p.level >= 2, `expected level>=2 got ${p.level} (xp ${p.xp})`);
  assert.ok(p.unlocks.includes('blossom'));
});

test('recommendations: comfort + stretch, goal when goals set', () => {
  const checkIns: CheckIn[] = [
    { id: '1', cityId: 'amsterdam', placeName: 'Cafe X', category: 'cafe', date: '2026-07-01' },
    { id: '2', cityId: 'amsterdam', placeName: 'Cafe Y', category: 'cafe', date: '2026-07-02' },
  ];
  const recs = recommend(checkIns, ['fitness'], '2026-07-10', 'Amsterdam');
  assert.ok(recs.some((r) => r.kind === 'comfort' && r.category === 'cafe'));
  assert.ok(recs.some((r) => r.kind === 'stretch' && r.category !== 'cafe'));
  assert.ok(recs.some((r) => r.kind === 'goal'));
  const profile = buildProfile(checkIns);
  assert.equal(profile.topCategories[0], 'cafe');
});

test('dateKey format', () => {
  assert.match(dateKey(new Date(2026, 0, 5)), /^2026-01-05$/);
});

test('haversineKm: zero for identical points, symmetric', () => {
  assert.equal(haversineKm(52.37, 4.9, 52.37, 4.9), 0);
  const ab = haversineKm(52.3676, 4.9041, 51.5074, -0.1278);
  const ba = haversineKm(51.5074, -0.1278, 52.3676, 4.9041);
  assert.ok(Math.abs(ab - ba) < 1e-9);
  assert.ok(ab > 350 && ab < 370, `Amsterdam-London should be ~358km, got ${ab}`);
});

test('nearestCity finds Amsterdam near central Amsterdam, within same-city radius', () => {
  const { city, distanceKm } = nearestCity(52.3702, 4.8952);
  assert.equal(city.id, 'amsterdam');
  assert.ok(distanceKm < SAME_CITY_RADIUS_KM);
});

test('nearestCity falls back to closest known city when far from all of them', () => {
  const { city, distanceKm } = nearestCity(0, 0);
  assert.ok(distanceKm > SAME_CITY_RADIUS_KM);
  assert.ok(GAZETTEER.some((c) => c.id === city.id));
});

console.log(`\n${passed} tests passed`);
