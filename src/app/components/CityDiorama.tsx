import React from 'react';
import { Image } from 'react-native';
import { cityAssetFor } from '../../engine/cityAssets';
import type { ArchetypeId, PlaceCategory, UnlockId, WeatherInfo } from '../../engine/types';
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
  dayKey?: string;
}

/**
 * The app-facing diorama is a finished Blender render, not a runtime drawing
 * operation. Props remain compatible with the existing screens and widget;
 * building geometry lives in scripts/blender/build_city_assets.py.
 */
export default function CityDiorama({ cityId, size }: CityDioramaProps) {
  return (
    <Image
      source={cityAssetFor(cityId)}
      resizeMode="contain"
      accessibilityLabel={`${cityId} city diorama`}
      style={{ width: size, height: size }}
    />
  );
}
