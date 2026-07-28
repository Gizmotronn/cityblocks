import type { CheckIn } from './rewards';
import type { CityLandmarkVariant, PlaceCategory } from './types';

export interface BuiltinLandmark {
  id: string;
  cityId: string;
  name: string;
  category: PlaceCategory;
  variant: CityLandmarkVariant;
  aliases: string[];
  w: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  accent: string;
  /** Only real clock towers render a clock face on a 'tower' variant. */
  hasClock?: boolean;
}

export interface LandmarkVisit {
  id: string;
  visits: number;
}

const L = (
  cityId: string,
  id: string,
  name: string,
  category: PlaceCategory,
  variant: CityLandmarkVariant,
  aliases: string[],
  colors: { wall: string; roof: string; accent: string },
  size: { w?: number; d?: number; h?: number; hasClock?: boolean } = {}
): BuiltinLandmark => ({
  id,
  cityId,
  name,
  category,
  variant,
  aliases: [name, ...aliases],
  w: size.w ?? 2,
  d: size.d ?? 2,
  h: size.h ?? 4.4,
  hasClock: size.hasClock,
  ...colors,
});

const stone = { wall: '#ded3bd', roof: '#7d8a94', accent: '#b5443c' };
const copper = { wall: '#ddd0b6', roof: '#5f8f93', accent: '#d0a73d' };
const brick = { wall: '#c78768', roof: '#8a5a4a', accent: '#f0d58c' };
const pale = { wall: '#e8e2d4', roof: '#9a968e', accent: '#3f7d8c' };
const glass = { wall: '#aebdc4', roof: '#6f8792', accent: '#d9a441' };

export const BUILTIN_LANDMARKS: BuiltinLandmark[] = [
  L('reykjavik', 'hallgrimskirkja', 'Hallgrimskirkja', 'viewpoint', 'cathedral', ['Hallgrímskirkja'], stone, { h: 6.8 }),
  L('reykjavik', 'harpa', 'Harpa', 'music', 'opera', ['Harpa Concert Hall'], glass, { h: 4.2 }),
  L('reykjavik', 'perlan', 'Perlan', 'viewpoint', 'observatory', ['The Pearl'], pale, { h: 4.8 }),
  L('akureyri', 'akureyrarkirkja', 'Akureyrarkirkja', 'viewpoint', 'cathedral', ['Akureyri Church'], stone, { h: 5.8 }),
  L('akureyri', 'hof', 'Hof', 'music', 'civic', ['Hof Cultural Center'], pale, { h: 3.6 }),
  L('akureyri', 'botanical-garden', 'Akureyri Botanical Garden', 'park', 'monument', ['Lystigardurinn'], { wall: '#9db77f', roof: '#6e8d6a', accent: '#e9c3d2' }, { h: 2.8 }),
  L('oslo', 'oslo-opera-house', 'Oslo Opera House', 'music', 'opera', ['Operahuset'], pale, { w: 3, h: 4.2 }),
  L('oslo', 'akershus', 'Akershus Fortress', 'museum', 'castle', ['Akershus Castle'], stone, { w: 3, h: 4.2 }),
  L('oslo', 'oslo-city-hall', 'Oslo City Hall', 'gallery', 'civic', ['Radhuset', 'Rådhuset'], brick, { w: 3, h: 4.8 }),
  L('trondheim', 'nidarosdomen', 'Nidaros Cathedral', 'museum', 'cathedral', ['Nidarosdomen'], stone, { w: 3, h: 6.4 }),
  L('trondheim', 'old-town-bridge', 'Old Town Bridge', 'viewpoint', 'archBridge', ['Gamle Bybro'], { wall: '#b5443c', roof: '#8a5a4a', accent: '#efe7d8' }, { h: 2.8 }),
  L('trondheim', 'kristiansten', 'Kristiansten Fortress', 'viewpoint', 'castle', ['Kristiansten'], stone, { h: 4 }),
  L('melbourne', 'flinders-street', 'Flinders Street Station', 'station', 'station', ['Flinders St Station'], { wall: '#d9b85f', roof: '#5f8f93', accent: '#b5443c' }, { w: 3, h: 4.6 }),
  L('melbourne', 'fed-square', 'Federation Square', 'gallery', 'museum', ['Fed Square'], { wall: '#c98261', roof: '#8a8780', accent: '#3f7d8c' }, { w: 3, h: 3.8 }),
  L('melbourne', 'eureka-tower', 'Eureka Tower', 'viewpoint', 'glassTower', ['Eureka Skydeck'], glass, { h: 8.2 }),
  L('santiago', 'costanera-center', 'Costanera Center', 'viewpoint', 'glassTower', ['Gran Torre Santiago'], glass, { h: 8.5 }),
  L('santiago', 'la-moneda', 'La Moneda Palace', 'museum', 'civic', ['Palacio de La Moneda'], pale, { w: 3, h: 3.8 }),
  L('santiago', 'santa-lucia', 'Santa Lucia Hill', 'park', 'monument', ['Cerro Santa Lucia', 'Cerro Santa Lucía'], { wall: '#c8a37e', roof: '#7a5f4e', accent: '#9db77f' }, { h: 4.2 }),
  L('amsterdam', 'rijksmuseum', 'Rijksmuseum', 'museum', 'museum', ['Rijks'], brick, { w: 3, h: 4.8 }),
  L('amsterdam', 'centraal-station', 'Amsterdam Centraal', 'station', 'station', ['Centraal Station', 'Amsterdam Central'], brick, { w: 3, h: 4.6 }),
  L('amsterdam', 'westerkerk', 'Westerkerk', 'viewpoint', 'tower', ['Westertoren'], copper, { h: 6.6, hasClock: true }),
  L('the-hague', 'binnenhof', 'Binnenhof', 'museum', 'civic', ['Ridderzaal'], stone, { w: 3, h: 4.4 }),
  L('the-hague', 'peace-palace', 'Peace Palace', 'museum', 'civic', ['Vredespaleis'], brick, { w: 3, h: 5.2 }),
  L('the-hague', 'mauritshuis', 'Mauritshuis', 'gallery', 'museum', ['Mauritshuis Museum'], pale, { h: 3.8 }),
  L('london', 'tower-bridge', 'Tower Bridge', 'viewpoint', 'bridge', ['London Tower Bridge'], stone, { w: 3, h: 5.2 }),
  L('london', 'big-ben', 'Big Ben', 'viewpoint', 'tower', ['Elizabeth Tower'], stone, { h: 7.4, hasClock: true }),
  L('london', 'st-pauls', "St Paul's Cathedral", 'museum', 'cathedral', ['Saint Pauls', "St Paul"], pale, { w: 3, h: 5.4 }),
  L('zurich', 'grossmunster', 'Grossmunster', 'viewpoint', 'cathedral', ['Grossmünster'], stone, { h: 6.2 }),
  L('zurich', 'fraumunster', 'Fraumunster', 'museum', 'cathedral', ['Fraumünster'], copper, { h: 5.8 }),
  L('zurich', 'hauptbahnhof', 'Zurich Hauptbahnhof', 'station', 'station', ['Zürich HB', 'Zurich HB'], pale, { w: 3, h: 4.2 }),
  L('tallinn', 'alexander-nevsky', 'Alexander Nevsky Cathedral', 'museum', 'cathedral', ['Nevsky Cathedral'], { wall: '#e8d9c2', roof: '#5f4f44', accent: '#d9c06a' }, { h: 5.8 }),
  L('tallinn', 'tallinn-town-hall', 'Tallinn Town Hall', 'museum', 'tower', ['Raekoda'], stone, { h: 6.2, hasClock: true }),
  L('tallinn', 'kumu', 'Kumu', 'gallery', 'museum', ['Kumu Art Museum'], pale, { h: 3.8 }),
  L('helsinki', 'helsinki-cathedral', 'Helsinki Cathedral', 'museum', 'cathedral', ['Tuomiokirkko'], pale, { w: 3, h: 5.6 }),
  L('helsinki', 'helsinki-central-station', 'Helsinki Central Station', 'station', 'station', ['Rautatieasema'], { wall: '#c78768', roof: '#6e8794', accent: '#d9a441' }, { w: 3, h: 4.6 }),
  L('helsinki', 'oodi', 'Oodi', 'gallery', 'opera', ['Oodi Library'], { wall: '#e8ddc8', roof: '#a89884', accent: '#3f7d8c' }, { w: 3, h: 3.6 }),
  L('copenhagen', 'nyhavn', 'Nyhavn', 'cafe', 'civic', ['Nyhavn Harbor'], { wall: '#d9a441', roof: '#a5624f', accent: '#4a7fb5' }, { h: 3.5 }),
  L('lisbon', 'belem-tower', 'Belem Tower', 'viewpoint', 'tower', ['Belém Tower', 'Torre de Belem'], stone, { h: 5.6 }),
  L('innsbruck', 'golden-roof', 'Golden Roof', 'museum', 'civic', ['Goldenes Dachl'], { wall: '#d9c0a0', roof: '#d0a73d', accent: '#5f4f44' }, { h: 3.8 }),
  L('utrecht', 'dom-tower', 'Dom Tower', 'viewpoint', 'tower', ['Domtoren'], stone, { h: 7.2, hasClock: true }),
  L('prague', 'charles-bridge', 'Charles Bridge', 'viewpoint', 'archBridge', ['Karluv Most'], stone, { w: 3, h: 3.4 }),
  L('nyc', 'empire-state', 'Empire State Building', 'viewpoint', 'stepped', ['Empire State'], { wall: '#cfc9bd', roof: '#8a8780', accent: '#d9a441' }, { h: 8.4 }),
  L('tokyo', 'tokyo-tower', 'Tokyo Tower', 'viewpoint', 'latticeTower', ['Tokyo Skytree'], { wall: '#e8e2d4', roof: '#c9524a', accent: '#c9524a' }, { h: 7.8 }),
  L('sydney', 'sydney-opera-house', 'Sydney Opera House', 'music', 'opera', ['Opera House'], pale, { w: 3, h: 4.5 }),
  L('venice', 'rialto', 'Rialto Bridge', 'viewpoint', 'archBridge', ['Ponte di Rialto'], stone, { w: 3, h: 3.4 }),
  L('bergen', 'bryggen', 'Bryggen', 'museum', 'civic', ['Bryggen Wharf'], { wall: '#b06f5c', roof: '#8a5a4a', accent: '#d9a441' }, { h: 3.8 }),
  L('paris', 'eiffel-tower', 'Eiffel Tower', 'viewpoint', 'latticeTower', ['Tour Eiffel'], { wall: '#9a968e', roof: '#7d7b76', accent: '#d9a441' }, { h: 8 }),
];

export function landmarksForCity(cityId: string): BuiltinLandmark[] {
  return BUILTIN_LANDMARKS.filter((l) => l.cityId === cityId);
}

export function findLandmark(cityId: string, id: string): BuiltinLandmark | undefined {
  return BUILTIN_LANDMARKS.find((l) => l.cityId === cityId && l.id === id);
}

export function landmarkVisitsForCheckIns(cityId: string, checkIns: CheckIn[]): LandmarkVisit[] {
  const counts = new Map<string, number>();
  for (const checkIn of checkIns) {
    if (checkIn.cityId !== cityId) continue;
    const match = matchLandmark(cityId, checkIn.placeName);
    if (!match) continue;
    counts.set(match.id, (counts.get(match.id) ?? 0) + 1);
  }
  return [...counts].map(([id, visits]) => ({ id, visits }));
}

export function matchLandmark(cityId: string, placeName: string): BuiltinLandmark | undefined {
  const normalized = normalize(placeName);
  if (!normalized) return undefined;
  return landmarksForCity(cityId).find((landmark) =>
    landmark.aliases.some((alias) => {
      const a = normalize(alias);
      return normalized === a || normalized.includes(a) || a.includes(normalized);
    })
  );
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
