import type { ArchetypeId } from './types';

/** A city the user can add to their collection. */
export interface CityDef {
  id: string;
  name: string;
  country: string;
  lat: number;
  lon: number;
  archetype: ArchetypeId;
  /** IANA timezone for local clock on the diorama. */
  tz: string;
}

/** Built-in cities. Custom cities are stored alongside these in the app. */
export const GAZETTEER: CityDef[] = [
  { id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lon: 4.9041, archetype: 'canal', tz: 'Europe/Amsterdam' },
  { id: 'zurich', name: 'Zürich', country: 'Switzerland', lat: 47.3769, lon: 8.5417, archetype: 'riverside', tz: 'Europe/Zurich' },
  { id: 'copenhagen', name: 'Copenhagen', country: 'Denmark', lat: 55.6761, lon: 12.5683, archetype: 'coastal', tz: 'Europe/Copenhagen' },
  { id: 'lisbon', name: 'Lisbon', country: 'Portugal', lat: 38.7223, lon: -9.1393, archetype: 'coastal', tz: 'Europe/Lisbon' },
  { id: 'innsbruck', name: 'Innsbruck', country: 'Austria', lat: 47.2692, lon: 11.4041, archetype: 'alpine', tz: 'Europe/Vienna' },
  { id: 'utrecht', name: 'Utrecht', country: 'Netherlands', lat: 52.0907, lon: 5.1214, archetype: 'canal', tz: 'Europe/Amsterdam' },
  { id: 'prague', name: 'Prague', country: 'Czechia', lat: 50.0755, lon: 14.4378, archetype: 'riverside', tz: 'Europe/Prague' },
  { id: 'nyc', name: 'New York', country: 'USA', lat: 40.7128, lon: -74.006, archetype: 'grid', tz: 'America/New_York' },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503, archetype: 'grid', tz: 'Asia/Tokyo' },
  { id: 'sydney', name: 'Sydney', country: 'Australia', lat: -33.8688, lon: 151.2093, archetype: 'coastal', tz: 'Australia/Sydney' },
  { id: 'melbourne', name: 'Melbourne', country: 'Australia', lat: -37.8136, lon: 144.9631, archetype: 'grid', tz: 'Australia/Melbourne' },
  { id: 'venice', name: 'Venice', country: 'Italy', lat: 45.4408, lon: 12.3155, archetype: 'canal', tz: 'Europe/Rome' },
  { id: 'bergen', name: 'Bergen', country: 'Norway', lat: 60.3913, lon: 5.3221, archetype: 'coastal', tz: 'Europe/Oslo' },
  { id: 'london', name: 'London', country: 'UK', lat: 51.5074, lon: -0.1278, archetype: 'riverside', tz: 'Europe/London' },
  { id: 'paris', name: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522, archetype: 'riverside', tz: 'Europe/Paris' },
];

export function findCity(id: string): CityDef | undefined {
  return GAZETTEER.find((c) => c.id === id);
}
