import type { CityVisualProfile } from './types';

export const CITY_VISUAL_PROFILES: Record<string, CityVisualProfile> = {
  amsterdam: {
    cityId: 'amsterdam',
    label: 'Amsterdam canal brick and gables',
    defaultSize: 10,
    surfaces: ['dutchCanalBrickQuay'],
    landscapes: ['formalEuropeanGreen'],
    architecture: ['narrowDutchGables'],
    composition: ['heroLandmarkBreathingRoom', 'waterfrontRow'],
    signatureLandmarks: ['rijksmuseum', 'centraal-station', 'westerkerk', 'magere-brug'],
    notes: [
      'Canal quays, bridge edges, rows of gabled houses, and canal trees should dominate over generic cobble blocks.',
    ],
    sources: ['https://whc.unesco.org/en/list/1349/'],
  },
  lisbon: {
    cityId: 'lisbon',
    label: 'Lisbon calçada hill city',
    defaultSize: 10,
    surfaces: ['portugueseCalcada'],
    landscapes: ['hillCity'],
    architecture: [],
    composition: ['hillCity', 'heroLandmarkBreathingRoom'],
    notes: [
      'Portuguese pavement, hills, miradouros, warm facades, balconies, and river-edge composition distinguish Lisbon.',
    ],
    sources: ['https://pt.wikipedia.org/wiki/Cal%C3%A7ada_portuguesa'],
  },
  melbourne: {
    cityId: 'melbourne',
    label: 'Melbourne bluestone lanes and trams',
    defaultSize: 11,
    surfaces: ['melbourneBluestoneLaneway'],
    landscapes: [],
    architecture: ['melbourneVictorian'],
    composition: ['oldTownCore'],
    signatureLandmarks: ['flinders-street', 'eureka-tower', 'melbourne-central-shot-tower', 'royal-exhibition'],
    notes: [
      'Laneways, bluestone kerbs/gutters, tram corridors, Victorian facades, cafes, and street-art flecks should break up the grid.',
    ],
    sources: ['https://en.wikipedia.org/wiki/Lanes_and_arcades_of_Melbourne'],
  },
  tallinn: {
    cityId: 'tallinn',
    label: 'Tallinn medieval old town and red-roof skyline',
    defaultSize: 11,
    surfaces: ['tallinnMedievalCobble'],
    landscapes: ['formalEuropeanGreen'],
    architecture: ['tallinnMedieval'],
    composition: ['oldTownCore', 'heroLandmarkBreathingRoom'],
    signatureLandmarks: ['tallinn-town-hall', 'alexander-nevsky', 'tallinn-tv-tower', 'niguliste'],
    notes: [
      'Medieval limestone walls, red tile roofs, church spires, cobbled lanes, timber edges, and compact courtyards should dominate the plate.',
    ],
    sources: ['https://www.visittallinn.ee/eng/visitor/see-do/'],
  },
  tokyo: {
    cityId: 'tokyo',
    label: 'Tokyo transit paving and compact mixed-use blocks',
    defaultSize: 11,
    surfaces: ['tokyoTransitPaving'],
    landscapes: [],
    architecture: ['compactTokyoMixedUse'],
    composition: ['oldTownCore'],
    notes: [
      'Station/transit adjacency, yellow tactile paving, zebra crossings, signage, balconies, and rooftop equipment should lead the grid scenes.',
    ],
    sources: ['https://en.wikipedia.org/wiki/Tactile_paving'],
  },
  paris: {
    cityId: 'paris',
    label: 'Paris limestone boulevard axis',
    defaultSize: 11,
    surfaces: ['parisLimestoneBoulevard'],
    landscapes: ['formalEuropeanGreen'],
    architecture: ['haussmannBlock'],
    composition: ['heroLandmarkBreathingRoom'],
    notes: [
      'Wide boulevards, tree rows, pale quays, aligned Haussmann facades, mansard roofs, and landmark terminations should replace generic riverside blocks.',
    ],
    sources: ['https://en.wikipedia.org/wiki/Architecture_of_Paris'],
  },
};

export function visualProfileForCity(cityId: string): CityVisualProfile | undefined {
  return CITY_VISUAL_PROFILES[cityId];
}
