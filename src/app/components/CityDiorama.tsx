import React, { useMemo } from 'react';
import { Platform } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { generateCity } from '../../engine/generate';
import { renderCity } from '../../engine/render';
import { dateKey } from '../../engine/random';
import type {
  ArchetypeId,
  PlaceCategory,
  UnlockId,
  WeatherInfo,
} from '../../engine/types';
import type { LandmarkVisit } from '../../engine/landmarks';
import type { PlaceVisit } from '../../engine/places';

export interface CityDioramaProps {
  cityId: string;
  archetype: ArchetypeId;
  landmarks: PlaceCategory[];
  cityLandmarkVisits?: LandmarkVisit[];
  placeVisits?: PlaceVisit[];
  unlocks: UnlockId[];
  weather?: WeatherInfo;
  hour: number;
  minute: number;
  size: number;
  /** Override the daily seed (e.g. previews in the city creator). */
  dayKey?: string;
}

/** The daily diorama. Pure function of its props — same day, same city. */
export default function CityDiorama(props: CityDioramaProps) {
  const { cityId, archetype, landmarks, unlocks, weather, hour, minute, size, dayKey } = props;
  const cityLandmarkVisits = props.cityLandmarkVisits ?? [];
  const placeVisits = props.placeVisits ?? [];

  const svg = useMemo(() => {
    const scene = generateCity({
      cityId,
      dateKey: dayKey ?? dateKey(),
      archetype,
      landmarks,
      cityLandmarkVisits,
      placeVisits,
      unlocks,
    });
    return renderCity(scene, { weather, hour, minute, width: Math.round(size) });
  }, [cityId, archetype, landmarks, cityLandmarkVisits, placeVisits, unlocks, weather, hour, minute, size, dayKey]);

  if (Platform.OS === 'web') {
    // react-native-web's Image drops very large data URIs; render a real
    // <img> instead (react-native-svg's web build also works, but this
    // avoids parsing 100+ KB of XML into React elements on every day-roll).
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { unstable_createElement } = require('react-native-web');
    return unstable_createElement('img', {
      src: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
      width: size,
      height: size,
      style: { width: size, height: size },
    });
  }
  return <SvgXml xml={svg} width={size} height={size} />;
}
