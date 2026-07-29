import type { PlaceVisit } from './places';

/** Shared types for the CityBlocks diorama engine. */

/** What kind of ground occupies a grid cell. */
export type CellKind = 'cobble' | 'street' | 'water' | 'park' | 'plaza';

/** Visual archetype of a city — biases layout + palette. */
export type ArchetypeId = 'canal' | 'riverside' | 'coastal' | 'alpine' | 'grid';

export type SurfaceModuleId =
  | 'dutchCanalBrickQuay'
  | 'portugueseCalcada'
  | 'melbourneBluestoneLaneway'
  | 'tokyoTransitPaving'
  | 'parisLimestoneBoulevard';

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
  | 'sydneyShellLandmark';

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

export type RoofType = 'gable' | 'flat' | 'mansard' | 'hip';
export type Axis = 'x' | 'y';

export interface BuildingItem {
  kind: 'building';
  x: number;
  y: number;
  w: number;
  d: number;
  floors: number;
  wall: string;
  roof: string;
  roofType: RoofType;
  ridgeAxis: Axis;
  /** Which category landmark this represents, if any. */
  landmark?: PlaceCategory;
  /** Amsterdam-style raised gable trim on the front face. */
  fancyGable?: boolean;
  /** Ground-floor awning color (cafés, shops). */
  awning?: string;
}

export interface TowerItem {
  kind: 'tower';
  x: number;
  y: number;
  w: number;
  d: number;
  /** Body height in height-units. */
  h: number;
  spire: 'pyramid' | 'onion' | 'flat';
  clock: boolean;
  wall: string;
  roof: string;
}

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
  | 'crystalFacade'
  | 'pagoda'
  | 'toriiGate'
  | 'drawbridge'
  | 'observationWheel';

export interface CityLandmarkItem {
  kind: 'cityLandmark';
  id: string;
  name: string;
  variant: CityLandmarkVariant;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  accent: string;
  /** Repeated visits make the landmark more likely and slightly richer. */
  visits: number;
  /** Only clock towers (Big Ben, Westerkerk...) get a clock face on a 'tower' variant. */
  hasClock?: boolean;
  /** 'stepped' variant crown: plain setback + mast (Empire State) vs. radiating sunburst (Chrysler). */
  crownStyle?: 'mast' | 'sunburst';
  /** 'onionDomeCluster' variant: how many small domes flank the central one (Nevsky ~4, Uspenski ~12). */
  domeCount?: number;
}

export interface TreeItem {
  kind: 'tree';
  x: number; // fractional grid coords (center)
  y: number;
  size: number; // 0.6 .. 1.2
  variant: 'round' | 'fir' | 'blossom';
}

export interface TramItem {
  kind: 'tram';
  x: number;
  y: number;
  axis: Axis;
  color: string;
}

export interface BoatItem {
  kind: 'boat';
  x: number;
  y: number;
  axis: Axis;
  color: string;
}

export interface BridgeItem {
  kind: 'bridge';
  x: number;
  y: number;
  axis: Axis; // direction of travel across the water
  span: number;
}

export interface PersonItem {
  kind: 'person';
  x: number;
  y: number;
  color: string;
}

export interface FountainItem {
  kind: 'fountain';
  x: number;
  y: number;
}

export interface BalloonItem {
  kind: 'balloon';
  x: number;
  y: number;
  color: string;
}

export interface FlagItem {
  kind: 'flag';
  x: number;
  y: number;
  color: string;
}

export interface LampItem {
  kind: 'lamp';
  x: number;
  y: number;
}

export type SceneItem =
  | BuildingItem
  | TowerItem
  | CityLandmarkItem
  | TreeItem
  | TramItem
  | BoatItem
  | BridgeItem
  | PersonItem
  | FountainItem
  | BalloonItem
  | FlagItem
  | LampItem;

/** A fully generated city diorama, ready to render. */
export interface Scene {
  size: number; // grid is size x size
  cells: CellKind[][]; // cells[y][x]
  items: SceneItem[];
  archetype: ArchetypeId;
  visualProfileId?: string;
  surfaceModules?: SurfaceModuleId[];
  landscapeModules?: LandscapeModuleId[];
  architectureModules?: ArchitectureModuleId[];
  compositionModules?: CompositionModuleId[];
  /** Seed the scene was built from (for weather particle determinism). */
  seed: number;
}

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

export interface GenerateOptions {
  /** Stable id of the city, e.g. 'amsterdam' or a custom city uuid. */
  cityId: string;
  /** Local date key YYYY-MM-DD; a new one re-rolls the diorama. */
  dateKey: string;
  archetype: ArchetypeId;
  /** Landmarks earned via check-ins — always included on the plate. */
  landmarks?: PlaceCategory[];
  /** Matched real-world landmarks with visit counts for weighted daily placement. */
  cityLandmarkVisits?: Array<{ id: string; visits: number }>;
  /** Arbitrary searched/manual places with visit counts for custom renderings. */
  placeVisits?: PlaceVisit[];
  /** Reward unlocks that add decorations. */
  unlocks?: UnlockId[];
  /** Grid size (default 12). */
  size?: number;
}

export interface RenderOptions {
  /** Pixel width/height of the (square) SVG. */
  width?: number;
  weather?: WeatherInfo;
  /** Local hour 0-23 (drives night mode + the tower clock). */
  hour?: number;
  minute?: number;
  /** Background: 'soft' studio backdrop or 'transparent'. */
  background?: 'soft' | 'transparent';
}
