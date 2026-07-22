import { hashString } from './random';
import type { CityLandmarkVariant, PlaceCategory } from './types';

export interface CheckInPlace {
  id: string;
  name: string;
  displayName: string;
  lat?: number;
  lon?: number;
  osmClass?: string;
  osmType?: string;
  source: 'nominatim' | 'manual';
}

export interface PlaceSearchResult extends CheckInPlace {
  category?: PlaceCategory;
}

export interface PlaceVisit {
  id: string;
  name: string;
  category: PlaceCategory;
  visits: number;
  osmClass?: string;
  osmType?: string;
}

interface NominatimResult {
  place_id: number;
  osm_type?: string;
  osm_id?: number;
  lat?: string;
  lon?: string;
  display_name: string;
  name?: string;
  class?: string;
  type?: string;
}

const COUNTRY_CODES: Record<string, string> = {
  Australia: 'au',
  Austria: 'at',
  Chile: 'cl',
  Czechia: 'cz',
  Denmark: 'dk',
  Estonia: 'ee',
  Finland: 'fi',
  France: 'fr',
  Iceland: 'is',
  Italy: 'it',
  Netherlands: 'nl',
  Norway: 'no',
  Portugal: 'pt',
  Switzerland: 'ch',
  UK: 'gb',
  USA: 'us',
  Japan: 'jp',
};

export async function searchPlaces(
  query: string,
  cityName: string,
  country?: string,
  endpoint = process.env.EXPO_PUBLIC_PLACE_SEARCH_URL ?? 'https://nominatim.openstreetmap.org/search'
): Promise<PlaceSearchResult[]> {
  const term = query.trim();
  if (term.length < 3) return [];

  const params = new URLSearchParams({
    q: `${term}, ${cityName}`,
    format: 'jsonv2',
    addressdetails: '1',
    namedetails: '1',
    extratags: '1',
    limit: '6',
  });
  const countryCode = country ? COUNTRY_CODES[country] : undefined;
  if (countryCode) params.set('countrycodes', countryCode);

  const res = await fetch(`${endpoint}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      Referer: 'https://github.com/scroobz/cityblocks',
      'User-Agent': 'CityBlocks/1.0 place-search',
    },
  });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const data = (await res.json()) as NominatimResult[];
  return data.map(toPlaceSearchResult);
}

export function placeVisitsForCheckIns<T extends { placeName: string; category: PlaceCategory; place?: CheckInPlace }>(
  checkIns: T[]
): PlaceVisit[] {
  const visits = new Map<string, PlaceVisit>();
  for (const checkIn of checkIns) {
    const place = checkIn.place ?? manualPlace(checkIn.placeName);
    const current = visits.get(place.id);
    if (current) {
      current.visits++;
    } else {
      visits.set(place.id, {
        id: place.id,
        name: place.name,
        category: checkIn.category,
        visits: 1,
        osmClass: place.osmClass,
        osmType: place.osmType,
      });
    }
  }
  return [...visits.values()].sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name));
}

export function placeVariant(place: Pick<PlaceVisit, 'category' | 'osmClass' | 'osmType'>): CityLandmarkVariant {
  const c = place.osmClass;
  const t = place.osmType;
  if (c === 'railway' || place.category === 'station') return 'station';
  if (c === 'historic' && (t === 'castle' || t === 'fort' || t === 'ruins')) return 'castle';
  if (c === 'tourism' && (t === 'museum' || t === 'gallery')) return 'museum';
  if (c === 'amenity' && (t === 'theatre' || t === 'arts_centre' || t === 'cinema')) return 'opera';
  if (place.category === 'viewpoint') return 'tower';
  if (place.category === 'music') return 'opera';
  if (place.category === 'museum' || place.category === 'gallery') return 'museum';
  if (place.category === 'park' || place.category === 'sport') return 'monument';
  if (place.category === 'cafe' || place.category === 'restaurant' || place.category === 'shop' || place.category === 'market') return 'civic';
  return 'civic';
}

export function placeColors(id: string, category: PlaceCategory): { wall: string; roof: string; accent: string } {
  const palettes: Record<PlaceCategory, Array<{ wall: string; roof: string; accent: string }>> = {
    museum: [
      { wall: '#dfd2b8', roof: '#7d8a94', accent: '#b5443c' },
      { wall: '#e8e2d4', roof: '#9a968e', accent: '#3f7d8c' },
    ],
    gallery: [
      { wall: '#e8e2d4', roof: '#8a8780', accent: '#3f7d8c' },
      { wall: '#d9c9b2', roof: '#7d7468', accent: '#7c5cb0' },
    ],
    cafe: [
      { wall: '#e8d2b8', roof: '#a5624f', accent: '#c9524a' },
      { wall: '#efe7d8', roof: '#8a5a4a', accent: '#d9a441' },
    ],
    restaurant: [{ wall: '#e6d8c4', roof: '#8a4a5c', accent: '#d9a441' }],
    park: [{ wall: '#9db77f', roof: '#6e8d6a', accent: '#e9c3d2' }],
    market: [{ wall: '#d9b85f', roof: '#a26352', accent: '#4a7fb5' }],
    music: [{ wall: '#d8d2c6', roof: '#7c5cb0', accent: '#d9a441' }],
    station: [{ wall: '#d9b85f', roof: '#5f8f93', accent: '#b5443c' }],
    viewpoint: [{ wall: '#ded3bd', roof: '#7d8a94', accent: '#d0a73d' }],
    shop: [{ wall: '#dce4e4', roof: '#4a7fb5', accent: '#d9a441' }],
    sport: [{ wall: '#ccd0d4', roof: '#3f8a5f', accent: '#e8e2d4' }],
    nightlife: [{ wall: '#d8d2c6', roof: '#5b4a7a', accent: '#d9a441' }],
  };
  const choices = palettes[category];
  return choices[Math.abs(hashString(id)) % choices.length];
}

function toPlaceSearchResult(result: NominatimResult): PlaceSearchResult {
  const name = result.name || result.display_name.split(',')[0] || 'Unnamed place';
  const id =
    result.osm_type && result.osm_id
      ? `osm:${result.osm_type}:${result.osm_id}`
      : `nominatim:${result.place_id}`;
  return {
    id,
    name,
    displayName: result.display_name,
    lat: result.lat ? Number(result.lat) : undefined,
    lon: result.lon ? Number(result.lon) : undefined,
    osmClass: result.class,
    osmType: result.type,
    source: 'nominatim',
    category: inferCategory(result.class, result.type),
  };
}

function manualPlace(name: string): CheckInPlace {
  const clean = name.trim() || 'Unnamed place';
  return {
    id: `manual:${hashString(clean.toLowerCase()).toString(36)}`,
    name: clean,
    displayName: clean,
    source: 'manual',
  };
}

function inferCategory(osmClass?: string, osmType?: string): PlaceCategory | undefined {
  if (osmClass === 'railway') return 'station';
  if (osmClass === 'shop') return 'shop';
  if (osmClass === 'tourism' && (osmType === 'museum' || osmType === 'gallery')) return osmType;
  if (osmClass === 'tourism' && (osmType === 'viewpoint' || osmType === 'attraction')) return 'viewpoint';
  if (osmClass === 'leisure' && (osmType === 'park' || osmType === 'garden')) return 'park';
  if (osmClass === 'leisure' && (osmType === 'sports_centre' || osmType === 'stadium')) return 'sport';
  if (osmClass === 'amenity' && (osmType === 'cafe' || osmType === 'bar')) return 'cafe';
  if (osmClass === 'amenity' && (osmType === 'restaurant' || osmType === 'food_court')) return 'restaurant';
  if (osmClass === 'amenity' && (osmType === 'marketplace')) return 'market';
  if (osmClass === 'amenity' && (osmType === 'theatre' || osmType === 'arts_centre' || osmType === 'cinema')) return 'music';
  return undefined;
}
