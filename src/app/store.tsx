import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { ArchetypeId, PlaceCategory, WeatherInfo } from '../engine/types';
import type { CheckIn } from '../engine/rewards';
import { computeProgress, xpForCheckIn, type Progress } from '../engine/rewards';
import { dateKey, hashString } from '../engine/random';
import { fallbackWeather, fetchWeather } from '../engine/weather';
import { findCity, GAZETTEER, type CityDef } from '../engine/gazetteer';
import { landmarkVisitsForCheckIns, type LandmarkVisit } from '../engine/landmarks';
import { placeVisitsForCheckIns, type CheckInPlace, type PlaceVisit } from '../engine/places';

const STORAGE_KEY = 'cityblocks/v1';

/** A user-created city. Weather can be borrowed from a real "twin" city. */
export interface CustomCity {
  id: string;
  name: string;
  archetype: ArchetypeId;
  weatherTwinId?: string;
}

export interface AppState {
  selectedCityId: string;
  customCities: CustomCity[];
  checkIns: CheckIn[];
  goals: string[];
}

const initialState: AppState = {
  selectedCityId: 'amsterdam',
  customCities: [],
  checkIns: [],
  goals: [],
};

type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'selectCity'; id: string }
  | { type: 'addCustomCity'; city: CustomCity }
  | { type: 'removeCustomCity'; id: string }
  | { type: 'addCheckIn'; checkIn: CheckIn }
  | { type: 'removeCheckIn'; id: string }
  | { type: 'setGoals'; goals: string[] };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'selectCity':
      return { ...state, selectedCityId: action.id };
    case 'addCustomCity':
      return {
        ...state,
        customCities: [...state.customCities, action.city],
        selectedCityId: action.city.id,
      };
    case 'removeCustomCity': {
      const customCities = state.customCities.filter((c) => c.id !== action.id);
      return {
        ...state,
        customCities,
        selectedCityId:
          state.selectedCityId === action.id ? 'amsterdam' : state.selectedCityId,
      };
    }
    case 'addCheckIn':
      return { ...state, checkIns: [...state.checkIns, action.checkIn] };
    case 'removeCheckIn':
      return { ...state, checkIns: state.checkIns.filter((c) => c.id !== action.id) };
    case 'setGoals':
      return { ...state, goals: action.goals };
    default:
      return state;
  }
}

/** Anything selectable as "the current city". */
export interface CityLike {
  id: string;
  name: string;
  archetype: ArchetypeId;
  country?: string;
  lat?: number;
  lon?: number;
  tz?: string;
  custom?: boolean;
}

export interface Store {
  state: AppState;
  hydrated: boolean;
  city: CityLike;
  cities: CityLike[];
  progress: Progress;
  /** Check-ins in the selected city, newest first. */
  cityCheckIns: CheckIn[];
  /** Landmark categories earned in the selected city. */
  cityLandmarks: PlaceCategory[];
  /** Real-world city landmarks matched from place names, with visit counts. */
  cityLandmarkVisits: LandmarkVisit[];
  /** Searched/manual places in this city, aggregated for custom renderings. */
  cityPlaceVisits: PlaceVisit[];
  selectCity: (id: string) => void;
  addCustomCity: (name: string, archetype: ArchetypeId, weatherTwinId?: string) => void;
  removeCustomCity: (id: string) => void;
  /** Returns XP earned. */
  checkIn: (placeName: string, category: PlaceCategory, note?: string, place?: CheckInPlace) => number;
  removeCheckIn: (id: string) => void;
  setGoals: (goals: string[]) => void;
}

const StoreContext = createContext<Store | null>(null);

function toCityLike(def: CityDef): CityLike {
  return { ...def, custom: false };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) dispatch({ type: 'hydrate', state: { ...initialState, ...JSON.parse(raw) } });
      })
      .catch(() => undefined)
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [state, hydrated]);

  const cities = useMemo<CityLike[]>(
    () => [
      ...GAZETTEER.map(toCityLike),
      ...state.customCities.map((c) => {
        const twin = c.weatherTwinId ? findCity(c.weatherTwinId) : undefined;
        return {
          id: c.id,
          name: c.name,
          archetype: c.archetype,
          country: 'Your city',
          lat: twin?.lat,
          lon: twin?.lon,
          tz: twin?.tz,
          custom: true,
        };
      }),
    ],
    [state.customCities]
  );

  const city = useMemo(
    () => cities.find((c) => c.id === state.selectedCityId) ?? cities[0],
    [cities, state.selectedCityId]
  );

  const progress = useMemo(() => computeProgress(state.checkIns), [state.checkIns]);

  const cityCheckIns = useMemo(
    () =>
      state.checkIns
        .filter((c) => c.cityId === city.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.checkIns, city.id]
  );

  const cityLandmarks = useMemo(() => {
    const seen: PlaceCategory[] = [];
    for (const c of cityCheckIns) if (!seen.includes(c.category)) seen.push(c.category);
    return seen;
  }, [cityCheckIns]);

  const cityLandmarkVisits = useMemo(
    () => landmarkVisitsForCheckIns(city.id, cityCheckIns),
    [city.id, cityCheckIns]
  );

  const cityPlaceVisits = useMemo(
    () => placeVisitsForCheckIns(cityCheckIns),
    [cityCheckIns]
  );

  const checkIn = useCallback(
    (placeName: string, category: PlaceCategory, note?: string, place?: CheckInPlace) => {
      const entry: CheckIn = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        cityId: city.id,
        placeName,
        category,
        date: dateKey(),
        place,
        note,
      };
      const xp = xpForCheckIn(entry, state.checkIns);
      dispatch({ type: 'addCheckIn', checkIn: entry });
      return xp;
    },
    [city.id, state.checkIns]
  );

  const value: Store = {
    state,
    hydrated,
    city,
    cities,
    progress,
    cityCheckIns,
    cityLandmarks,
    cityLandmarkVisits,
    cityPlaceVisits,
    selectCity: (id) => dispatch({ type: 'selectCity', id }),
    addCustomCity: (name, archetype, weatherTwinId) =>
      dispatch({
        type: 'addCustomCity',
        city: {
          id: `custom-${hashString(name).toString(36)}-${Date.now().toString(36)}`,
          name,
          archetype,
          weatherTwinId,
        },
      }),
    removeCustomCity: (id) => dispatch({ type: 'removeCustomCity', id }),
    checkIn,
    removeCheckIn: (id) => dispatch({ type: 'removeCheckIn', id }),
    setGoals: (goals) => dispatch({ type: 'setGoals', goals }),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

/** Current weather for a city, with offline fallback. Refreshes every 15 min. */
export function useWeather(city: CityLike): WeatherInfo {
  const fallback = useMemo(
    () => fallbackWeather(hashString(city.id + dateKey()), new Date().getMonth()),
    [city.id]
  );
  const [weather, setWeather] = useState<WeatherInfo>(fallback);
  const cityRef = useRef(city.id);
  cityRef.current = city.id;

  useEffect(() => {
    setWeather(fallback);
    if (city.lat === undefined || city.lon === undefined) return;
    let cancelled = false;
    const load = () =>
      fetchWeather(city.lat!, city.lon!)
        .then((w) => {
          if (!cancelled && cityRef.current === city.id) setWeather(w);
        })
        .catch(() => undefined);
    load();
    const t = setInterval(load, 15 * 60 * 1000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [city.id, city.lat, city.lon, fallback]);

  return weather;
}

/** Local hour/minute in the city's timezone, ticking every 30s. */
export function useCityClock(tz: string | undefined): { hour: number; minute: number } {
  const compute = useCallback(() => {
    try {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
      const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
      return { hour: h % 24, minute: m };
    } catch {
      const d = new Date();
      return { hour: d.getHours(), minute: d.getMinutes() };
    }
  }, [tz]);
  const [time, setTime] = useState(compute);
  useEffect(() => {
    setTime(compute());
    const t = setInterval(() => setTime(compute()), 30 * 1000);
    return () => clearInterval(t);
  }, [compute]);
  return time;
}
