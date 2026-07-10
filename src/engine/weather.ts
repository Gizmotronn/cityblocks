import type { WeatherCondition, WeatherInfo } from './types';

/**
 * Weather via Open-Meteo (free, no API key).
 * https://open-meteo.com/en/docs
 */

/** Map WMO weather codes to our render conditions. */
export function conditionFromWmo(code: number): WeatherCondition {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 55) || code === 56 || code === 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'thunder';
  return 'partly';
}

export interface CurrentWeather extends WeatherInfo {
  fetchedAt: number;
}

export async function fetchWeather(lat: number, lon: number): Promise<CurrentWeather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&current=temperature_2m,weather_code,wind_speed_10m,is_day&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`weather http ${res.status}`);
  const json = (await res.json()) as {
    current: {
      temperature_2m: number;
      weather_code: number;
      wind_speed_10m: number;
      is_day: number;
    };
  };
  return {
    condition: conditionFromWmo(json.current.weather_code),
    temperatureC: Math.round(json.current.temperature_2m),
    windKph: Math.round(json.current.wind_speed_10m),
    isDay: json.current.is_day === 1,
    fetchedAt: Date.now(),
  };
}

/** Deterministic offline fallback so the diorama always renders. */
export function fallbackWeather(seed: number, month: number): WeatherInfo {
  const conds: WeatherCondition[] =
    month >= 11 || month <= 1
      ? ['overcast', 'snow', 'clear', 'fog']
      : month >= 5 && month <= 8
        ? ['clear', 'partly', 'rain']
        : ['partly', 'overcast', 'drizzle', 'clear'];
  const hourNow = new Date().getHours();
  return {
    condition: conds[seed % conds.length],
    temperatureC: month >= 5 && month <= 8 ? 21 : 8,
    windKph: 12,
    isDay: hourNow >= 7 && hourNow < 21,
  };
}
