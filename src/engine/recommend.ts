import { combineSeeds, Rng } from './random';
import type { CheckIn } from './rewards';
import type { PlaceCategory } from './types';

/**
 * Local, explainable recommendation engine.
 *
 * It builds an interest profile from your check-in history, measures how
 * wide your comfort zone is, and suggests what to do next — weighted toward
 * gentle stretches beyond what you already do, and toward your stated goals.
 *
 * Deliberately deterministic per day. An LLM (e.g. the Claude API) can later
 * replace `describe()` with richer, personality-aware copy; the scoring
 * stays local so it works offline and is cheap.
 */

export const ALL_CATEGORIES: PlaceCategory[] = [
  'museum',
  'gallery',
  'cafe',
  'restaurant',
  'park',
  'market',
  'music',
  'station',
  'viewpoint',
  'shop',
  'sport',
  'nightlife',
];

export const CATEGORY_META: Record<PlaceCategory, { label: string; emoji: string; goals: string[] }> = {
  museum: { label: 'a museum', emoji: '🏛️', goals: ['learning', 'culture', 'history'] },
  gallery: { label: 'an art gallery', emoji: '🖼️', goals: ['creativity', 'culture', 'art'] },
  cafe: { label: 'a neighborhood café', emoji: '☕', goals: ['focus', 'work', 'writing', 'reading'] },
  restaurant: { label: 'a local restaurant', emoji: '🍽️', goals: ['food', 'social'] },
  park: { label: 'a park or green space', emoji: '🌳', goals: ['health', 'fitness', 'calm', 'nature'] },
  market: { label: 'a street market', emoji: '🧺', goals: ['food', 'people', 'photography'] },
  music: { label: 'live music', emoji: '🎶', goals: ['music', 'social', 'nightlife'] },
  station: { label: 'a grand station or a train ride', emoji: '🚂', goals: ['travel', 'architecture'] },
  viewpoint: { label: 'a viewpoint or tower', emoji: '🗼', goals: ['photography', 'fitness', 'perspective'] },
  shop: { label: 'an independent shop', emoji: '🛍️', goals: ['design', 'gifts'] },
  sport: { label: 'something active', emoji: '🚴', goals: ['health', 'fitness', 'energy'] },
  nightlife: { label: 'a night out', emoji: '🌙', goals: ['social', 'music', 'courage'] },
};

export interface Profile {
  /** Share of check-ins per category (0..1). */
  affinity: Partial<Record<PlaceCategory, number>>;
  /** 0 = narrow habits, 1 = tries everything. */
  comfortZoneBreadth: number;
  topCategories: PlaceCategory[];
  totalCheckIns: number;
}

export function buildProfile(checkIns: CheckIn[]): Profile {
  const counts = new Map<PlaceCategory, number>();
  for (const c of checkIns) counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
  const total = checkIns.length;
  const affinity: Partial<Record<PlaceCategory, number>> = {};
  for (const [cat, n] of counts) affinity[cat] = n / Math.max(1, total);
  const breadth = counts.size / ALL_CATEGORIES.length;
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat]) => cat);
  return {
    affinity,
    comfortZoneBreadth: breadth,
    topCategories: top,
    totalCheckIns: total,
  };
}

export interface Recommendation {
  category: PlaceCategory;
  title: string;
  reason: string;
  /** 'comfort' = you love this, 'stretch' = new for you, 'goal' = fits a goal. */
  kind: 'comfort' | 'stretch' | 'goal';
  xpHint: number;
}

/**
 * Daily recommendations: one comfort pick, one stretch pick, and — when the
 * user has stated goals — one goal-aligned pick.
 */
export function recommend(
  checkIns: CheckIn[],
  goals: string[],
  seedKey: string,
  cityName: string
): Recommendation[] {
  const profile = buildProfile(checkIns);
  const rng = new Rng(combineSeeds('recommend', seedKey));
  const recs: Recommendation[] = [];
  const goalWords = goals.map((g) => g.toLowerCase());

  // Comfort: something they demonstrably like (or a gentle default).
  const comfortCat = profile.topCategories[0] ?? rng.pick(['cafe', 'park'] as PlaceCategory[]);
  const cMeta = CATEGORY_META[comfortCat];
  recs.push({
    category: comfortCat,
    title: `${cMeta.emoji} Find ${cMeta.label} in ${cityName}`,
    reason:
      profile.totalCheckIns > 0
        ? `It's your most-visited kind of place — a reliable good time.`
        : `An easy first check-in to start your ${cityName} plate.`,
    kind: 'comfort',
    xpHint: 10,
  });

  // Stretch: least-explored category, biased away from the top ones.
  const untried = ALL_CATEGORIES.filter((cat) => !(cat in profile.affinity));
  const stretchPool = untried.length > 0 ? untried : ALL_CATEGORIES.filter((c) => !profile.topCategories.includes(c));
  const stretchCat = rng.pick(stretchPool);
  const sMeta = CATEGORY_META[stretchCat];
  recs.push({
    category: stretchCat,
    title: `${sMeta.emoji} Try ${sMeta.label}`,
    reason:
      untried.length > 0
        ? `You've never checked in to one — new categories earn bonus XP and a new building for your plate.`
        : `You rarely do this; today's a good day to widen the map.`,
    kind: 'stretch',
    xpHint: 35,
  });

  // Goal-aligned pick.
  if (goalWords.length > 0) {
    const matches = ALL_CATEGORIES.map((cat) => {
      const overlap = CATEGORY_META[cat].goals.filter((g) =>
        goalWords.some((gw) => gw.includes(g) || g.includes(gw))
      ).length;
      return { cat, overlap };
    })
      .filter((m) => m.overlap > 0)
      .sort((a, b) => b.overlap - a.overlap);
    if (matches.length > 0) {
      const pickFrom = matches.slice(0, Math.min(3, matches.length));
      const goalCat = pickFrom[rng.int(0, pickFrom.length - 1)].cat;
      const gMeta = CATEGORY_META[goalCat];
      const matchedGoal = goals.find((g) =>
        gMeta.goals.some((x) => g.toLowerCase().includes(x) || x.includes(g.toLowerCase()))
      );
      recs.push({
        category: goalCat,
        title: `${gMeta.emoji} ${capitalize(gMeta.label)} — for "${matchedGoal ?? goals[0]}"`,
        reason: `Fits your goal and still counts toward your streak.`,
        kind: 'goal',
        xpHint: 20,
      });
    }
  }

  return recs;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
