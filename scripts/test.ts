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
