/** Engine sanity tests. Run: npm test (uses tsx). */
import * as assert from 'node:assert/strict';
import { generateCity, rotateScene } from '../src/engine/generate';
import { renderCity } from '../src/engine/render';
import { conditionFromWmo } from '../src/engine/weather';
import { computeProgress, xpForCheckIn, type CheckIn } from '../src/engine/rewards';
import { buildProfile, recommend } from '../src/engine/recommend';
import { dateKey, hashString, Rng } from '../src/engine/random';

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

console.log(`\n${passed} tests passed`);
