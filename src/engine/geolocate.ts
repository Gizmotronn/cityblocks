import type { CityDef } from './gazetteer';
import { GAZETTEER } from './gazetteer';

const EARTH_RADIUS_KM = 6371;

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** The closest built-in city to a coordinate, however far away. */
export function nearestCity(lat: number, lon: number): { city: CityDef; distanceKm: number } {
  let best = GAZETTEER[0];
  let bestDist = haversineKm(lat, lon, best.lat, best.lon);
  for (const city of GAZETTEER.slice(1)) {
    const dist = haversineKm(lat, lon, city.lat, city.lon);
    if (dist < bestDist) {
      best = city;
      bestDist = dist;
    }
  }
  return { city: best, distanceKm: bestDist };
}

/** Within this radius of a built-in city, treat the user as being "in" it. */
export const SAME_CITY_RADIUS_KM = 60;

export interface ReverseGeocodedPlace {
  name: string;
  country?: string;
}

interface NominatimReverseResponse {
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    country?: string;
  };
}

/** Reverse-geocodes a coordinate to a city/town name via OSM/Nominatim (no API key). */
export async function reverseGeocodeCity(
  lat: number,
  lon: number,
  endpoint = process.env.EXPO_PUBLIC_PLACE_SEARCH_URL?.replace('/search', '/reverse') ??
    'https://nominatim.openstreetmap.org/reverse'
): Promise<ReverseGeocodedPlace | undefined> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: 'jsonv2',
    addressdetails: '1',
    zoom: '10',
  });
  const res = await fetch(`${endpoint}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      Referer: 'https://github.com/scroobz/cityblocks',
      'User-Agent': 'CityBlocks/1.0 reverse-geocode',
    },
  });
  if (!res.ok) throw new Error(`Reverse geocode failed (${res.status})`);
  const data = (await res.json()) as NominatimReverseResponse;
  const address = data.address;
  if (!address) return undefined;
  const name = address.city || address.town || address.village || address.municipality || address.county;
  if (!name) return undefined;
  return { name, country: address.country };
}
