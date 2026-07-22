import { dateKey } from './random';
import type { CheckInPlace } from './places';
import type { PlaceCategory, UnlockId } from './types';

/** A visit the user logged. */
export interface CheckIn {
  id: string;
  cityId: string;
  placeName: string;
  category: PlaceCategory;
  /** Local date key YYYY-MM-DD. */
  date: string;
  /** Optional map/search result metadata for rendering this exact place. */
  place?: CheckInPlace;
  note?: string;
}

export interface Progress {
  xp: number;
  level: number;
  /** XP still needed to reach the next level. */
  xpToNext: number;
  streakDays: number;
  unlocks: UnlockId[];
  badges: Badge[];
}

export interface Badge {
  id: string;
  label: string;
  emoji: string;
}

/** XP thresholds per level (cumulative). */
const LEVEL_XP = [0, 60, 150, 280, 450, 680, 980, 1360, 1840, 2440];

const LEVEL_UNLOCKS: Array<[number, UnlockId]> = [
  [2, 'blossom'],
  [3, 'boats'],
  [4, 'fountain'],
  [5, 'flags'],
  [6, 'streetlights'],
  [7, 'balloon'],
];

/**
 * XP for one check-in given everything logged before it.
 * Rewards novelty: new categories and new cities pay much more than repeats —
 * the "get out of your comfort zone" loop.
 */
export function xpForCheckIn(checkIn: CheckIn, prior: CheckIn[]): number {
  let xp = 10;
  if (!prior.some((c) => c.category === checkIn.category)) xp += 25; // brand-new kind of place
  if (!prior.some((c) => c.cityId === checkIn.cityId)) xp += 20; // brand-new city
  const inCity = prior.filter((c) => c.cityId === checkIn.cityId);
  if (!inCity.some((c) => c.category === checkIn.category)) xp += 10; // new kind here
  const today = prior.filter((c) => c.date === checkIn.date);
  if (today.length >= 3) xp -= 5; // diminishing returns for grinding one day
  return Math.max(5, xp);
}

export function computeProgress(checkIns: CheckIn[], today: string = dateKey()): Progress {
  const ordered = [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
  let xp = 0;
  ordered.forEach((c, i) => {
    xp += xpForCheckIn(c, ordered.slice(0, i));
  });

  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) {
    if (xp >= LEVEL_XP[i]) level = i + 1;
  }
  const nextThreshold = LEVEL_XP[Math.min(level, LEVEL_XP.length - 1)];
  const xpToNext = level >= LEVEL_XP.length ? 0 : Math.max(0, nextThreshold - xp);

  // Streak: consecutive days ending today (or yesterday, so a morning
  // check doesn't zero you out).
  const days = new Set(ordered.map((c) => c.date));
  let streak = 0;
  const cursor = new Date(today);
  if (!days.has(fmt(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(fmt(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const unlocks = LEVEL_UNLOCKS.filter(([lvl]) => level >= lvl).map(([, u]) => u);
  return { xp, level, xpToNext, streakDays: streak, unlocks, badges: computeBadges(ordered) };
}

function fmt(d: Date): string {
  return dateKey(d);
}

function computeBadges(ordered: CheckIn[]): Badge[] {
  const badges: Badge[] = [];
  const cities = new Set(ordered.map((c) => c.cityId));
  const cats = new Set(ordered.map((c) => c.category));
  if (ordered.length >= 1) badges.push({ id: 'first', label: 'First steps', emoji: '👟' });
  if (ordered.length >= 25) badges.push({ id: 'wanderer', label: 'Wanderer', emoji: '🧭' });
  if (cities.size >= 3) badges.push({ id: 'trio', label: 'Three cities', emoji: '🌍' });
  if (cities.size >= 7) badges.push({ id: 'globetrotter', label: 'Globetrotter', emoji: '✈️' });
  if (cats.size >= 5) badges.push({ id: 'curious', label: 'Curious mind', emoji: '🔭' });
  if (cats.size >= 9) badges.push({ id: 'omnivore', label: 'City omnivore', emoji: '🎒' });
  if (ordered.some((c) => c.category === 'museum') && ordered.some((c) => c.category === 'nightlife'))
    badges.push({ id: 'range', label: 'Day & night', emoji: '🌗' });
  return badges;
}
