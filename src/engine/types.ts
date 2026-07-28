/** Shared data types for the CityBlocks app and asset catalog. */

/** Visual archetype of a city — biases layout + palette. */
export type ArchetypeId = 'canal' | 'riverside' | 'coastal' | 'alpine' | 'grid';

export type SurfaceModuleId =
  | 'dutchCanalBrickQuay'
  | 'portugueseCalcada'
  | 'melbourneBluestoneLaneway'
  | 'tokyoTransitPaving'
  | 'parisLimestoneBoulevard'
  | 'tallinnMedievalCobble';

export type LandscapeModuleId =
  | 'formalEuropeanGreen'
  | 'hillCity'
  | 'harborHeadland'
  | 'centralParkBreak'
  | 'volcanicCoast';

export type ArchitectureModuleId =
  | 'narrowDutchGables'
  | 'haussmannBlock'
  | 'melbourneVictorian'
  | 'compactTokyoMixedUse'
  | 'sydneyShellLandmark'
  | 'tallinnMedieval';

export type CompositionModuleId =
  | 'heroLandmarkBreathingRoom'
  | 'waterfrontRow'
  | 'hillCity'
  | 'gridWithGreenInterruption'
  | 'oldTownCore';

export interface CityVisualProfile {
  cityId: string;
  label: string;
  defaultSize?: number;
  surfaces: SurfaceModuleId[];
  landscapes: LandscapeModuleId[];
  architecture: ArchitectureModuleId[];
  composition: CompositionModuleId[];
  /** Landmark ids that should anchor a default daily plate even before check-ins. */
  signatureLandmarks?: string[];
  notes: string[];
  sources: string[];
}

/** Categories a user can check in to; they become landmarks on the plate. */
export type PlaceCategory =
  | 'museum'
  | 'gallery'
  | 'cafe'
  | 'restaurant'
  | 'park'
  | 'market'
  | 'music'
  | 'station'
  | 'viewpoint'
  | 'shop'
  | 'sport'
  | 'nightlife';

/** Decorations unlocked by earning XP. */
export type UnlockId =
  | 'blossom'
  | 'boats'
  | 'balloon'
  | 'fountain'
  | 'streetlights'
  | 'flags';

export type CityLandmarkVariant =
  | 'cathedral'
  | 'civic'
  | 'tower'
  | 'glassTower'
  | 'arena'
  | 'opera'
  | 'museum'
  | 'station'
  | 'castle'
  | 'monument'
  | 'observatory'
  | 'bridge'
  | 'latticeTower'
  | 'stepped'
  | 'archBridge'
  | 'domedBasilica'
  | 'onionDomeCluster'
  | 'standingFigure'
  | 'steelArchBridge'
  | 'wedgeTower'
  | 'crystalFacade';

export type WeatherCondition =
  | 'clear'
  | 'partly'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunder';

export interface WeatherInfo {
  condition: WeatherCondition;
  temperatureC: number;
  windKph: number;
  isDay: boolean;
}
