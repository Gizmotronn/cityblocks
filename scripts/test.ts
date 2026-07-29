/** Engine/data sanity tests. Run: npm test (uses tsx). */
import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { conditionFromWmo } from '../src/engine/weather';
import { computeProgress, xpForCheckIn, type CheckIn } from '../src/engine/rewards';
import { buildProfile, recommend } from '../src/engine/recommend';
import { dateKey, hashString, Rng } from '../src/engine/random';
import { GAZETTEER } from '../src/engine/gazetteer';
import { landmarksForCity } from '../src/engine/landmarks';
import { visualProfileForCity } from '../src/engine/cityProfiles';
import { haversineKm, nearestCity, SAME_CITY_RADIUS_KM } from '../src/engine/geolocate';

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

test('Blender asset set contains the requested city plates', () => {
  const cities = ['melbourne', 'tallinn', 'zurich', 'basel', 'reykjavik', 'geneva', 'santiago', 'london', 'san-francisco', 'nyc', 'amsterdam', 'oslo', 'berlin'];
  for (const city of cities) {
    const file = path.join(process.cwd(), 'assets', 'cities', `${city}.png`);
    assert.ok(fs.existsSync(file), `${city} PNG missing`);
    const png = fs.readFileSync(file);
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${city} is not a PNG`);
    assert.equal(png.readUInt32BE(16), 768, `${city} should be 768px wide`);
    assert.equal(png.readUInt32BE(20), 768, `${city} should be 768px high`);
  }
});

test('Blender source declares independent city scenes', () => {
  const source = fs.readFileSync(path.join(process.cwd(), 'scripts', 'blender', 'build_city_assets.py'), 'utf8');
  assert.match(source, /def make_house/);
  assert.match(source, /def make_landmark/);
  assert.match(source, /bpy\.ops\.render\.render/);
  assert.match(source, /flinders/);
  assert.match(source, /rijksmuseum/);
});

test('Melbourne E class tram and track are modular, scale-locked assets', () => {
  const entityDir = path.join(process.cwd(), 'assets', 'melbourne', 'entities');
  const expected = [
    'e-class-6007-route-109-tram.blend',
    'e-class-6007-route-109-tram.glb',
    'e-class-6007-route-109-tram.png',
    'e-class-front-cab-module.glb',
    'e-class-rear-cab-module.glb',
    'e-class-centre-passenger-module.glb',
    'e-class-articulation-module.glb',
    'e-class-bogie-module.glb',
    'e-class-pantograph-module.glb',
    'embedded-track-concrete-slab-12m.glb',
    'embedded-track-grooved-rail-12m.glb',
    'embedded-track-straight-12m.blend',
    'embedded-track-straight-12m.glb',
    'embedded-track-straight-12m.png',
    'e-class-6007-cab-detail-preview.png',
    'e-class-6007-modular-exploded-preview.png',
    'e-class-6007-route-109-on-track-preview.png',
  ];

  for (const name of expected) {
    assert.ok(fs.existsSync(path.join(entityDir, name)), `${name} missing`);
  }

  for (const name of expected.filter((name) => name.endsWith('.glb'))) {
    const glb = fs.readFileSync(path.join(entityDir, name));
    assert.equal(glb.toString('ascii', 0, 4), 'glTF', `${name} is not a GLB`);
    assert.equal(glb.readUInt32LE(4), 2, `${name} should use glTF 2`);
  }

  for (const name of expected.filter((name) => name.endsWith('.png'))) {
    const png = fs.readFileSync(path.join(entityDir, name));
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${name} is not a PNG`);
    assert.equal(png.readUInt32BE(16), 1400, `${name} should be 1400px wide`);
    assert.equal(png.readUInt32BE(20), 900, `${name} should be 900px high`);
  }

  const source = fs.readFileSync(
    path.join(process.cwd(), 'scripts', 'blender', 'build_melbourne_e_class_assets.py'),
    'utf8',
  );
  assert.match(source, /TRAM_LENGTH = 33\.45/);
  assert.match(source, /TRAM_WIDTH = 2\.65/);
  assert.match(source, /TRACK_MODULE_LENGTH = 12\.0/);
  assert.match(source, /TRACK_GAUGE = 1\.435/);
  assert.match(source, /Melbourne_E1_6007_Route_109_Tram/);
  assert.match(source, /Melbourne_Embedded_Track_12m/);
  assert.match(source, /Front_Cab_Module/);
  assert.match(source, /Centre_Passenger_Module/);
  assert.match(source, /Articulation_Module/);
  assert.match(source, /Bogie_Module/);
  assert.match(source, /Pantograph_Module/);
});

test('Flinders Street Station is a modular, two-sided Blender landmark', () => {
  const entityDir = path.join(process.cwd(), 'assets', 'melbourne', 'entities');
  const expected = [
    'flinders-street-station.blend',
    'flinders-street-station.glb',
    'flinders-street-station.png',
    'flinders-administration-wing-bay.blend',
    'flinders-administration-wing-bay.glb',
    'flinders-swanston-dome-entrance.blend',
    'flinders-swanston-dome-entrance.glb',
    'flinders-elizabeth-clock-tower.blend',
    'flinders-elizabeth-clock-tower.glb',
    'flinders-indicator-clock-row.blend',
    'flinders-indicator-clock-row.glb',
    'flinders-platform-canopy-24m.blend',
    'flinders-platform-canopy-24m.glb',
    'flinders-street-station-entrance-detail.png',
    'flinders-street-station-modular-exploded-preview.png',
    'flinders-street-station-platform-overview.png',
  ];

  for (const name of expected) {
    assert.ok(fs.existsSync(path.join(entityDir, name)), `${name} missing`);
  }

  for (const name of expected.filter((name) => name.endsWith('.glb'))) {
    const glb = fs.readFileSync(path.join(entityDir, name));
    assert.equal(glb.toString('ascii', 0, 4), 'glTF', `${name} is not a GLB`);
    assert.equal(glb.readUInt32LE(4), 2, `${name} should use glTF 2`);
  }

  const previewSizes = new Map([
    ['flinders-street-station.png', [1600, 1000]],
    ['flinders-street-station-entrance-detail.png', [1400, 1000]],
    ['flinders-street-station-modular-exploded-preview.png', [1600, 1000]],
    ['flinders-street-station-platform-overview.png', [1600, 1000]],
  ]);
  for (const [name, [width, height]] of previewSizes) {
    const png = fs.readFileSync(path.join(entityDir, name));
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${name} is not a PNG`);
    assert.equal(png.readUInt32BE(16), width, `${name} has the wrong width`);
    assert.equal(png.readUInt32BE(20), height, `${name} has the wrong height`);
  }

  const source = fs.readFileSync(
    path.join(process.cwd(), 'scripts', 'blender', 'build_flinders_street_station.py'),
    'utf8',
  );
  assert.match(source, /STATION_LENGTH = 190\.0/);
  assert.match(source, /Swanston_Street_Dome_Entrance_Module/);
  assert.match(source, /Elizabeth_Street_Clock_Tower_Module/);
  assert.match(source, /Administration_Wing_Bay/);
  assert.match(source, /Indicator_Clock_Row_Module/);
  assert.match(source, /Platform_Canopy_24m_Module/);
  assert.match(source, /Rear_Masonry_Course/);
  assert.match(source, /FLINDERS STREET STATION/);
});

test('Melbourne Cricket Ground is a modular, composition-ready Blender landmark', () => {
  const entityDir = path.join(process.cwd(), 'assets', 'melbourne', 'entities');
  const expected = [
    'melbourne-cricket-ground.blend',
    'melbourne-cricket-ground.glb',
    'melbourne-cricket-ground.png',
    'mcg-field.blend',
    'mcg-field.glb',
    'mcg-stand-quadrant.blend',
    'mcg-stand-quadrant.glb',
    'mcg-roof-quadrant.blend',
    'mcg-roof-quadrant.glb',
    'mcg-external-facade-quadrant.blend',
    'mcg-external-facade-quadrant.glb',
    'mcg-85m-light-tower.blend',
    'mcg-85m-light-tower.glb',
    'mcg-scoreboard.blend',
    'mcg-scoreboard.glb',
    'mcg-gate.blend',
    'mcg-gate.glb',
    'mcg-yarra-park-apron.blend',
    'mcg-yarra-park-apron.glb',
    'melbourne-cricket-ground-field-bowl-preview.png',
    'melbourne-cricket-ground-exterior-detail-preview.png',
    'melbourne-cricket-ground-modular-exploded-preview.png',
  ];

  for (const name of expected) {
    assert.ok(fs.existsSync(path.join(entityDir, name)), `${name} missing`);
  }

  for (const name of expected.filter((name) => name.endsWith('.glb'))) {
    const glb = fs.readFileSync(path.join(entityDir, name));
    assert.equal(glb.toString('ascii', 0, 4), 'glTF', `${name} is not a GLB`);
    assert.equal(glb.readUInt32LE(4), 2, `${name} should use glTF 2`);
  }

  const previewSizes = new Map([
    ['melbourne-cricket-ground.png', [1600, 1000]],
    ['melbourne-cricket-ground-field-bowl-preview.png', [1600, 1000]],
    ['melbourne-cricket-ground-exterior-detail-preview.png', [1500, 1000]],
    ['melbourne-cricket-ground-modular-exploded-preview.png', [1600, 1000]],
  ]);
  for (const [name, [width, height]] of previewSizes) {
    const png = fs.readFileSync(path.join(entityDir, name));
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${name} is not a PNG`);
    assert.equal(png.readUInt32BE(16), width, `${name} has the wrong width`);
    assert.equal(png.readUInt32BE(20), height, `${name} has the wrong height`);
  }

  const source = fs.readFileSync(
    path.join(process.cwd(), 'scripts', 'blender', 'build_melbourne_cricket_ground.py'),
    'utf8',
  );
  assert.match(source, /STADIUM_LENGTH = 256\.0/);
  assert.match(source, /LIGHT_TOWER_HEIGHT = 85\.0/);
  assert.match(source, /LIGHT_TOWER_COUNT = 6/);
  assert.match(source, /MCG_Field_Module/);
  assert.match(source, /MCG_Stand_Quadrant_Module/);
  assert.match(source, /MCG_85m_Light_Tower_Module/);
  assert.match(source, /Continuous_Curved_Glass_Band/);
  assert.match(source, /Melbourne_Cricket_Ground_Assembly/);
});

test('additional Melbourne landmarks export as independent modular Blender packages', () => {
  const entityDir = path.join(process.cwd(), 'assets', 'melbourne', 'entities');
  const expected = [
    'rialto-towers.blend',
    'rialto-towers.glb',
    'rialto-towers.png',
    'rialto-south-tower.glb',
    'rialto-north-tower.glb',
    'rialto-podium.glb',
    'former-bhp-house-bourke-street.blend',
    'former-bhp-house-bourke-street.glb',
    'former-bhp-house-bourke-street.png',
    'former-bhp-house-tower.glb',
    'former-bhp-house-plaza.glb',
    'port-melbourne-docks.blend',
    'port-melbourne-docks.glb',
    'port-melbourne-docks.png',
    'port-melbourne-container-crane.glb',
    'port-melbourne-container-stack.glb',
    'port-melbourne-quay.glb',
    'port-melbourne-warehouse.glb',
    'port-melbourne-container-ship.glb',
    'carlton-gardens.blend',
    'carlton-gardens.glb',
    'carlton-gardens.png',
    'royal-exhibition-building.glb',
    'carlton-hochgurtel-fountain.glb',
    'carlton-gardens-landscape.glb',
  ];

  for (const name of expected) {
    assert.ok(fs.existsSync(path.join(entityDir, name)), `${name} missing`);
  }

  for (const name of expected.filter((name) => name.endsWith('.glb'))) {
    const glb = fs.readFileSync(path.join(entityDir, name));
    assert.equal(glb.toString('ascii', 0, 4), 'glTF', `${name} is not a GLB`);
    assert.equal(glb.readUInt32LE(4), 2, `${name} should use glTF 2`);
  }

  for (const name of expected.filter((name) => name.endsWith('.png'))) {
    const png = fs.readFileSync(path.join(entityDir, name));
    assert.equal(png.toString('ascii', 1, 4), 'PNG', `${name} is not a PNG`);
    assert.equal(png.readUInt32BE(16), 1500, `${name} should be 1500px wide`);
    assert.equal(png.readUInt32BE(20), 1000, `${name} should be 1000px high`);
  }

  const source = fs.readFileSync(
    path.join(process.cwd(), 'scripts', 'blender', 'build_melbourne_landmark_batch.py'),
    'utf8',
  );
  assert.match(source, /RIALTO_SOUTH_HEIGHT = 251\.1/);
  assert.match(source, /RIALTO_SOUTH_FLOORS = 63/);
  assert.match(source, /BHP_HOUSE_FLOORS = 40/);
  assert.match(source, /Port_Melbourne_Container_Crane_Module/);
  assert.match(source, /Former_BHP_House_Bourke_Street_Assembly/);
  assert.match(source, /Royal_Exhibition_Building_Module/);
  assert.match(source, /Carlton_Hochgurtel_Fountain_Module/);
});

test('requested landmark pass covers 150+ named places', () => {
  const ids = ['melbourne', 'tallinn', 'zurich', 'basel', 'reykjavik', 'geneva', 'santiago', 'london', 'san-francisco', 'nyc', 'amsterdam', 'oslo', 'berlin'];
  const requested = ids.flatMap((id) => landmarksForCity(id));
  assert.ok(requested.length >= 150, `expected at least 150 landmarks, got ${requested.length}`);
  for (const id of ids) {
    assert.ok(GAZETTEER.some((city) => city.id === id), `${id} missing from gazetteer`);
    assert.ok(landmarksForCity(id).length >= 12, `${id} should have 12+ landmarks`);
  }
});

test('visual profiles carry city material language', () => {
  assert.ok(visualProfileForCity('amsterdam')?.surfaces.includes('dutchCanalBrickQuay'));
  assert.ok(visualProfileForCity('melbourne')?.surfaces.includes('melbourneBluestoneLaneway'));
  assert.ok(visualProfileForCity('tallinn')?.architecture.includes('tallinnMedieval'));
});

test('weather mapping covers key WMO codes', () => {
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
  const repeat = xpForCheckIn({ ...base, id: '2', date: '2026-07-02' }, [base]);
  assert.ok(first > repeat);
});

test('progress levels and streak', () => {
  const days = ['2026-07-08', '2026-07-09', '2026-07-10'];
  const checkIns: CheckIn[] = days.flatMap((date, i) => [
    { id: `a${i}`, cityId: 'amsterdam', placeName: `p${i}`, category: 'cafe', date },
    { id: `b${i}`, cityId: 'zurich', placeName: `q${i}`, category: 'museum', date },
  ]);
  const progress = computeProgress(checkIns, '2026-07-10');
  assert.equal(progress.streakDays, 3);
  assert.ok(progress.level >= 2);
});

test('recommendations include comfort, stretch, and goal', () => {
  const checkIns: CheckIn[] = [
    { id: '1', cityId: 'amsterdam', placeName: 'Cafe X', category: 'cafe', date: '2026-07-01' },
    { id: '2', cityId: 'amsterdam', placeName: 'Cafe Y', category: 'cafe', date: '2026-07-02' },
  ];
  const recs = recommend(checkIns, ['fitness'], '2026-07-10', 'Amsterdam');
  assert.ok(recs.some((r) => r.kind === 'comfort'));
  assert.ok(recs.some((r) => r.kind === 'stretch'));
  assert.ok(recs.some((r) => r.kind === 'goal'));
  assert.equal(buildProfile(checkIns).topCategories[0], 'cafe');
});

test('dateKey format', () => assert.match(dateKey(new Date(2026, 0, 5)), /^2026-01-05$/));

test('geolocation helpers', () => {
  assert.equal(haversineKm(52.37, 4.9, 52.37, 4.9), 0);
  const ab = haversineKm(52.3676, 4.9041, 51.5074, -0.1278);
  assert.ok(ab > 350 && ab < 370);
  const near = nearestCity(52.3702, 4.8952);
  assert.equal(near.city.id, 'amsterdam');
  assert.ok(near.distanceKm < SAME_CITY_RADIUS_KM);
  assert.ok(nearestCity(0, 0).distanceKm > SAME_CITY_RADIUS_KM);
});

console.log(`\n${passed} tests passed`);
