import type { CheckIn } from './rewards';
import type { CityLandmarkVariant, PlaceCategory } from './types';

export interface BuiltinLandmark {
  id: string;
  cityId: string;
  name: string;
  category: PlaceCategory;
  variant: CityLandmarkVariant;
  aliases: string[];
  w: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  accent: string;
  /** Only real clock towers render a clock face on a 'tower' variant. */
  hasClock?: boolean;
  /** 'stepped' variant crown style: plain setback+mast vs. radiating sunburst. */
  crownStyle?: 'mast' | 'sunburst';
  /** 'onionDomeCluster' variant: count of small domes flanking the central one. */
  domeCount?: number;
}

export interface LandmarkVisit {
  id: string;
  visits: number;
}

const L = (
  cityId: string,
  id: string,
  name: string,
  category: PlaceCategory,
  variant: CityLandmarkVariant,
  aliases: string[],
  colors: { wall: string; roof: string; accent: string },
  size: {
    w?: number;
    d?: number;
    h?: number;
    hasClock?: boolean;
    crownStyle?: 'mast' | 'sunburst';
    domeCount?: number;
  } = {}
): BuiltinLandmark => ({
  id,
  cityId,
  name,
  category,
  variant,
  aliases: [name, ...aliases],
  w: size.w ?? 2,
  d: size.d ?? 2,
  h: size.h ?? 4.4,
  hasClock: size.hasClock,
  crownStyle: size.crownStyle,
  domeCount: size.domeCount,
  ...colors,
});

/**
 * Real landmark visual research is tracked in docs/CITY_VISUAL_RESEARCH.md
 * (see "Landmark Silhouette Pass" section) — colors/proportions below are
 * sourced from that pass, not invented. `hasClock` is only set true for
 * landmarks with an actual public clock face.
 */
export const BUILTIN_LANDMARKS: BuiltinLandmark[] = [
  // --- Reykjavik ------------------------------------------------------------
  L('reykjavik', 'hallgrimskirkja', 'Hallgrimskirkja', 'viewpoint', 'cathedral', ['Hallgrímskirkja'], { wall: '#d8d6ce', roof: '#c9c7be', accent: '#8c8578' }, { h: 7.4 }),
  L('reykjavik', 'harpa', 'Harpa', 'music', 'crystalFacade', ['Harpa Concert Hall'], { wall: '#4a5a66', roof: '#4a5a66', accent: '#e8a33d' }, { w: 3, h: 4.4 }),
  L('reykjavik', 'perlan', 'Perlan', 'viewpoint', 'observatory', ['The Pearl'], { wall: '#b8bec2', roof: '#cfe3ea', accent: '#3a3f42' }, { h: 4.2 }),
  L('reykjavik', 'sun-voyager', 'Sun Voyager', 'viewpoint', 'monument', ['Solfar', 'Sólfar'], { wall: '#d6d9db', roof: '#d6d9db', accent: '#d6d9db' }, { w: 3, h: 1.8 }),
  L('reykjavik', 'althing', 'Althing Parliament House', 'museum', 'civic', ['Althingishusid', 'Alþingishúsið', 'Parliament House'], { wall: '#4b4e52', roof: '#3a3c3e', accent: '#3a3c3e' }, { h: 3 }),

  // --- Akureyri ---------------------------------------------------------------
  L('akureyri', 'akureyrarkirkja', 'Akureyrarkirkja', 'viewpoint', 'cathedral', ['Akureyri Church'], { wall: '#5b5d5e', roof: '#4a4c4d', accent: '#8c8e90' }, { h: 6 }),
  L('akureyri', 'hof', 'Hof', 'music', 'civic', ['Hof Cultural Center'], { wall: '#39393a', roof: '#39393a', accent: '#e0a868' }, { h: 3.6 }),
  L('akureyri', 'botanical-garden', 'Akureyri Botanical Garden', 'park', 'monument', ['Lystigardurinn'], { wall: '#9db77f', roof: '#6e8d6a', accent: '#e9c3d2' }, { h: 2.8 }),

  // --- Oslo ---------------------------------------------------------------
  L('oslo', 'oslo-opera-house', 'Oslo Opera House', 'music', 'opera', ['Operahuset'], { wall: '#ededE8', roof: '#f2f1ec', accent: '#b5865a' }, { w: 3, h: 4.2 }),
  L('oslo', 'akershus', 'Akershus Fortress', 'museum', 'castle', ['Akershus Castle'], { wall: '#8c8578', roof: '#3c4a42', accent: '#3e4a57' }, { w: 3, h: 4.2 }),
  L('oslo', 'oslo-city-hall', 'Oslo City Hall', 'gallery', 'civic', ['Radhuset', 'Rådhuset'], { wall: '#8b3a2e', roof: '#5a2e26', accent: '#b08d3e' }, { w: 3, h: 4.8 }),
  L('oslo', 'royal-palace', 'Royal Palace', 'museum', 'civic', ['Slottet', 'Det Kongelige Slott'], { wall: '#e8dfc8', roof: '#4a4a48', accent: '#f5f2e8' }, { w: 3, h: 3.6 }),
  L('oslo', 'vigeland-monolith', 'Vigeland Monolith', 'park', 'monument', ['Vigelandsanlegget', 'Frogner Park'], { wall: '#9b9690', roof: '#9b9690', accent: '#5c4a34' }, { w: 1, d: 1, h: 4.5 }),

  // --- Trondheim ------------------------------------------------------------
  L('trondheim', 'nidarosdomen', 'Nidaros Cathedral', 'museum', 'cathedral', ['Nidarosdomen'], { wall: '#7c8a7a', roof: '#4a8a72', accent: '#c9a227' }, { w: 3, h: 6.8 }),
  L('trondheim', 'old-town-bridge', 'Old Town Bridge', 'viewpoint', 'archBridge', ['Gamle Bybro'], { wall: '#8b2e24', roof: '#8b2e24', accent: '#2e2e2e' }, { h: 2.8 }),
  L('trondheim', 'kristiansten', 'Kristiansten Fortress', 'viewpoint', 'castle', ['Kristiansten'], { wall: '#9c9284', roof: '#3c4a42', accent: '#ddd9ce' }, { h: 4 }),
  L('trondheim', 'stiftsgarden', 'Stiftsgarden', 'museum', 'civic', ['Stiftsgården', 'Royal Residence Trondheim'], { wall: '#e8c547', roof: '#5a3230', accent: '#f5f2e8' }, { w: 3, h: 3.2 }),

  // --- Copenhagen -------------------------------------------------------------
  L('copenhagen', 'nyhavn', 'Nyhavn', 'cafe', 'civic', ['Nyhavn Harbor'], { wall: '#d9a73b', roof: '#4a2e28', accent: '#f0ead8' }, { h: 3.5 }),
  L('copenhagen', 'little-mermaid', 'Little Mermaid', 'viewpoint', 'standingFigure', ['Den Lille Havfrue'], { wall: '#8c8c88', roof: '#8c8c88', accent: '#5e6e5a' }, { w: 1, d: 1, h: 1.6 }),
  L('copenhagen', 'rosenborg-castle', 'Rosenborg Castle', 'museum', 'castle', ['Rosenborg Slot'], { wall: '#9c4234', roof: '#4a8a72', accent: '#c9a227' }, { w: 3, h: 4.6 }),
  L('copenhagen', 'christiansborg', 'Christiansborg Palace', 'museum', 'civic', ['Christiansborg Slot'], { wall: '#8e8e86', roof: '#5a5a52', accent: '#c9a227' }, { w: 3, h: 5.8 }),

  // --- Bergen ---------------------------------------------------------------
  L('bergen', 'bryggen', 'Bryggen', 'museum', 'civic', ['Bryggen Wharf'], { wall: '#8b3a2e', roof: '#4a3c34', accent: '#d9a73b' }, { h: 3.8 }),
  L('bergen', 'bergenhus', 'Bergenhus Fortress', 'museum', 'castle', ['Rosenkrantz Tower', 'Bergenhus Festning'], { wall: '#8c8578', roof: '#3c4a42', accent: '#8c8578' }, { h: 4.2 }),

  // --- Helsinki -------------------------------------------------------------
  L('helsinki', 'helsinki-cathedral', 'Helsinki Cathedral', 'museum', 'domedBasilica', ['Tuomiokirkko'], { wall: '#f2f0e8', roof: '#4a8a72', accent: '#b8b8b0' }, { w: 3, h: 5.8, domeCount: 4 }),
  L('helsinki', 'helsinki-central-station', 'Helsinki Central Station', 'station', 'station', ['Rautatieasema'], { wall: '#b08a78', roof: '#4a8a72', accent: '#e0a868' }, { w: 3, h: 4.8 }),
  L('helsinki', 'oodi', 'Oodi', 'gallery', 'museum', ['Oodi Library'], { wall: '#c9a876', roof: '#c9a876', accent: '#b5865a' }, { w: 3, h: 3.2 }),
  L('helsinki', 'temppeliaukio', 'Temppeliaukio Church', 'viewpoint', 'observatory', ['Rock Church', 'Church in the Rock'], { wall: '#7a7770', roof: '#5c7a6a', accent: '#a8c4cc' }, { h: 2.4 }),
  L('helsinki', 'uspenski', 'Uspenski Cathedral', 'museum', 'onionDomeCluster', ['Uspenskin katedraali'], { wall: '#9c4234', roof: '#c9a227', accent: '#3f4a44' }, { w: 3, h: 5.6, domeCount: 4 }),

  // --- Tallinn ---------------------------------------------------------------
  L('tallinn', 'alexander-nevsky', 'Alexander Nevsky Cathedral', 'museum', 'onionDomeCluster', ['Nevsky Cathedral'], { wall: '#a8493a', roof: '#2e3b34', accent: '#c9a227' }, { h: 5.8, domeCount: 4 }),
  L('tallinn', 'tallinn-town-hall', 'Tallinn Town Hall', 'museum', 'tower', ['Raekoda'], { wall: '#ede7d6', roof: '#3e4a44', accent: '#c9a227' }, { h: 6.2, hasClock: true }),
  L('tallinn', 'kumu', 'Kumu', 'gallery', 'museum', ['Kumu Art Museum'], { wall: '#d9d4c0', roof: '#5c7a6a', accent: '#a8c4cc' }, { h: 3.8 }),
  L('tallinn', 'st-olaf', "St. Olaf's Church", 'viewpoint', 'tower', ['Oleviste kirik'], { wall: '#e8e2d0', roof: '#3e4a44', accent: '#3e4a44' }, { h: 7.6 }),
  L('tallinn', 'toompea-castle', 'Toompea Castle', 'museum', 'castle', ['Toompea Loss', 'Pikk Hermann'], { wall: '#8c8578', roof: '#3a3a3a', accent: '#4a6da8' }, { h: 5.2 }),
  L('tallinn', 'kiek-in-de-kok', 'Kiek in de Kok', 'viewpoint', 'tower', ['Kiek in de Kök'], { wall: '#8c8a80', roof: '#4a3c34', accent: '#8c8a80' }, { h: 4 }),

  // --- Dutch canal cities: Amsterdam / Utrecht / The Hague -------------------
  L('amsterdam', 'rijksmuseum', 'Rijksmuseum', 'museum', 'museum', ['Rijks'], { wall: '#8b3a2e', roof: '#3c3c3e', accent: '#ede3c6' }, { w: 3, h: 4.8 }),
  L('amsterdam', 'centraal-station', 'Amsterdam Centraal', 'station', 'station', ['Centraal Station', 'Amsterdam Central'], { wall: '#8b3a2e', roof: '#33363b', accent: '#c9a227' }, { w: 3, h: 4.6 }),
  L('amsterdam', 'westerkerk', 'Westerkerk', 'viewpoint', 'tower', ['Westertoren'], { wall: '#8b4a3a', roof: '#4a4a4a', accent: '#2e4a7a' }, { h: 6.6, hasClock: true }),
  L('amsterdam', 'royal-palace', 'Royal Palace', 'museum', 'civic', ['Paleis op de Dam', 'Dam Palace'], { wall: '#e8e2ce', roof: '#5c7a6e', accent: '#6b6b6b' }, { w: 3, h: 4.2 }),
  L('amsterdam', 'oude-kerk', 'Oude Kerk', 'viewpoint', 'cathedral', ['Old Church'], { wall: '#8b5a45', roof: '#3a3a3a', accent: '#5c4a32' }, { w: 3, h: 5 }),
  L('amsterdam', 'zuiderkerk', 'Zuiderkerk', 'viewpoint', 'tower', ['South Church'], { wall: '#8b4a3a', roof: '#4a4a4a', accent: '#c9a227' }, { h: 5.6, hasClock: true }),
  L('amsterdam', 'munttoren', 'Munttoren', 'viewpoint', 'tower', ['Mint Tower'], { wall: '#8b4a3a', roof: '#4a4a4a', accent: '#c9a227' }, { h: 4.6, hasClock: true }),
  L('amsterdam', 'magere-brug', 'Magere Brug', 'viewpoint', 'drawbridge', ['Skinny Bridge'], { wall: '#f2efe6', roof: '#f2efe6', accent: '#ffd98a' }, { w: 3, h: 2 }),
  L('amsterdam', 'adam-tower', "A'DAM Tower", 'viewpoint', 'glassTower', ["A'DAM Toren", "A'DAM Lookout"], { wall: '#8c949b', roof: '#8c949b', accent: '#d94f3d' }, { h: 5.5 }),

  L('utrecht', 'dom-tower', 'Dom Tower', 'viewpoint', 'tower', ['Domtoren'], { wall: '#9c7a5a', roof: '#b0a78e', accent: '#c9a227' }, { h: 7.6, hasClock: true }),
  L('utrecht', 'dom-church', 'Dom Church', 'museum', 'cathedral', ['Domkerk', "St. Martin's Cathedral"], { wall: '#c2bba4', roof: '#3e3e3e', accent: '#4a6fa5' }, { w: 2, h: 4.6 }),
  L('utrecht', 'janskerk', 'Janskerk', 'viewpoint', 'cathedral', ["St. John's Church"], { wall: '#b8ae93', roof: '#4a4238', accent: '#4a4238' }, { w: 2, h: 4 }),
  L('utrecht', 'buurkerk', 'Buurkerk', 'viewpoint', 'tower', [], { wall: '#9c8564', roof: '#4a4238', accent: '#9c8564' }, { h: 3.6 }),

  L('the-hague', 'binnenhof', 'Binnenhof', 'museum', 'civic', ['Ridderzaal'], { wall: '#b4aa92', roof: '#3a3a3a', accent: '#7a1f1f' }, { w: 3, h: 4.4 }),
  L('the-hague', 'peace-palace', 'Peace Palace', 'museum', 'civic', ['Vredespaleis'], { wall: '#8b4438', roof: '#4a4238', accent: '#8a6a3a' }, { w: 3, h: 6.5 }),
  L('the-hague', 'mauritshuis', 'Mauritshuis', 'gallery', 'museum', ['Mauritshuis Museum'], { wall: '#9c4a34', roof: '#2e2e2e', accent: '#d8c48a' }, { h: 3.8 }),
  L('the-hague', 'grote-kerk', 'Grote Kerk', 'viewpoint', 'tower', ['Sint-Jacobskerk', 'Great Church'], { wall: '#8b5a3c', roof: '#3a3a3a', accent: '#c9a227' }, { h: 6.6, hasClock: true }),
  L('the-hague', 'city-hall', 'The Hague City Hall', 'museum', 'glassTower', ['Ice Palace', 'Stadhuis'], { wall: '#f5f5f2', roof: '#f5f5f2', accent: '#a8c6d8' }, { h: 5.5 }),
  L('the-hague', 'kurhaus', 'Kurhaus', 'restaurant', 'domedBasilica', ['Grand Hotel Amrath Kurhaus'], { wall: '#e8dfc4', roof: '#5c8770', accent: '#9c4a38' }, { w: 3, h: 4.6 }),
  L('the-hague', 'torentje', 'Torentje', 'viewpoint', 'tower', ['The Little Tower'], { wall: '#8b4a3a', roof: '#3a3a3a', accent: '#8b4a3a' }, { h: 2.4 }),

  // --- Alpine/Central European: Zurich / Innsbruck / Prague / Paris / London --
  L('zurich', 'grossmunster', 'Grossmunster', 'viewpoint', 'cathedral', ['Grossmünster'], { wall: '#8c9088', roof: '#2b2b2b', accent: '#b08d57' }, { h: 6.2 }),
  L('zurich', 'fraumunster', 'Fraumunster', 'museum', 'tower', ['Fraumünster'], { wall: '#c9c4b4', roof: '#4f7a6b', accent: '#3f6fa8' }, { h: 5.8 }),
  L('zurich', 'hauptbahnhof', 'Zurich Hauptbahnhof', 'station', 'station', ['Zürich HB', 'Zurich HB'], { wall: '#d3c4a0', roof: '#5a5a5a', accent: '#b08d57' }, { w: 3, h: 4.2 }),
  L('zurich', 'st-peter', 'St. Peterskirche', 'viewpoint', 'tower', ['St Peter Zurich'], { wall: '#d6d0c2', roof: '#3d3d3d', accent: '#1a1a1a' }, { h: 4.6, hasClock: true }),

  L('innsbruck', 'golden-roof', 'Golden Roof', 'museum', 'civic', ['Goldenes Dachl'], { wall: '#f0ead8', roof: '#d4af37', accent: '#8c1d1d' }, { h: 3 }),
  L('innsbruck', 'hofkirche', 'Hofkirche', 'museum', 'cathedral', ['Court Church'], { wall: '#b8b3a6', roof: '#4a4a4a', accent: '#2a2a2a' }, { w: 2, h: 4.8 }),
  L('innsbruck', 'hofburg', 'Hofburg Innsbruck', 'museum', 'civic', ['Imperial Palace'], { wall: '#e8c97d', roof: '#5b6b5e', accent: '#f5f0e1' }, { w: 3, h: 4 }),
  L('innsbruck', 'stadtturm', 'Stadtturm', 'viewpoint', 'tower', ['City Tower'], { wall: '#c7c2b3', roof: '#5e7a6a', accent: '#8c1d1d' }, { h: 4.4, hasClock: true }),
  L('innsbruck', 'triumphpforte', 'Triumphpforte', 'viewpoint', 'monument', ['Triumphal Arch'], { wall: '#dcd8cb', roof: '#dcd8cb', accent: '#5a5a52' }, { w: 3, h: 2.6 }),

  L('prague', 'charles-bridge', 'Charles Bridge', 'viewpoint', 'archBridge', ['Karluv Most'], { wall: '#c2a878', roof: '#c2a878', accent: '#8c7a5a' }, { w: 3, h: 3.6 }),
  L('prague', 'old-town-hall', 'Old Town Hall', 'viewpoint', 'tower', ['Astronomical Clock', 'Orloj'], { wall: '#d9c9a0', roof: '#3a3a3a', accent: '#b08d57' }, { h: 6.8, hasClock: true }),
  L('prague', 'st-vitus', 'St. Vitus Cathedral', 'museum', 'cathedral', ['Katedrala svateho Vita'], { wall: '#6e6e68', roof: '#4f7a6b', accent: '#b08d57' }, { w: 3, h: 6.8 }),
  L('prague', 'prague-castle', 'Prague Castle', 'museum', 'castle', ['Prazsky hrad', 'Hradcany'], { wall: '#e8dec0', roof: '#9c4a3a', accent: '#1a1a1a' }, { w: 3, h: 4.6 }),
  L('prague', 'dancing-house', 'Dancing House', 'viewpoint', 'glassTower', ['Tancici dum', 'Fred and Ginger'], { wall: '#7a8b94', roof: '#9c9c9c', accent: '#b8b4ac' }, { h: 4 }),
  L('prague', 'petrin-tower', 'Petrin Lookout Tower', 'viewpoint', 'latticeTower', ['Petrinska rozhledna'], { wall: '#6b6b6b', roof: '#6b6b6b', accent: '#6b6b6b' }, { h: 5.5 }),
  L('prague', 'vysehrad', 'Vysehrad', 'viewpoint', 'castle', ['Vysehrad Castle'], { wall: '#8a8a80', roof: '#8a8a80', accent: '#9c4a3a' }, { w: 3, h: 3.6 }),
  L('prague', 'vysehrad-basilica', 'Basilica of SS Peter and Paul', 'museum', 'cathedral', ['Vysehrad Basilica'], { wall: '#7a6e5e', roof: '#3a3a3a', accent: '#9c4a3a' }, { h: 4.8 }),

  L('paris', 'eiffel-tower', 'Eiffel Tower', 'viewpoint', 'latticeTower', ['Tour Eiffel'], { wall: '#5c4a32', roof: '#5c4a32', accent: '#d9a441' }, { h: 8 }),
  L('paris', 'notre-dame', 'Notre-Dame', 'museum', 'cathedral', ['Notre-Dame de Paris'], { wall: '#b7b0a0', roof: '#5a5f5e', accent: '#b08d57' }, { w: 3, h: 6.5 }),
  L('paris', 'arc-de-triomphe', 'Arc de Triomphe', 'viewpoint', 'monument', [], { wall: '#e0d9c4', roof: '#e0d9c4', accent: '#b5a98a' }, { w: 3, h: 2.8 }),
  L('paris', 'sacre-coeur', 'Sacre-Coeur', 'museum', 'domedBasilica', ['Sacré-Cœur', 'Basilique du Sacre-Coeur'], { wall: '#f5f1e4', roof: '#ede8d8', accent: '#5a6e5a' }, { w: 3, h: 5.2, domeCount: 4 }),
  L('paris', 'louvre', 'Louvre', 'museum', 'museum', ['Musee du Louvre'], { wall: '#d9cba3', roof: '#4a5560', accent: '#a9c6d8' }, { w: 3, h: 4.2 }),
  L('paris', 'palais-garnier', 'Palais Garnier', 'music', 'domedBasilica', ['Paris Opera'], { wall: '#ede6d3', roof: '#4c7a6d', accent: '#b08d57' }, { w: 3, h: 4.6 }),
  L('paris', 'pantheon', 'Pantheon', 'museum', 'domedBasilica', ['Panthéon'], { wall: '#d6d0c0', roof: '#8c8880', accent: '#c9c2ae' }, { w: 3, h: 5.6 }),
  L('paris', 'sainte-chapelle', 'Sainte-Chapelle', 'viewpoint', 'cathedral', [], { wall: '#d9cba3', roof: '#4a4a4a', accent: '#2a4a8c' }, { h: 4.8 }),
  L('paris', 'hotel-de-ville', "Hotel de Ville", 'museum', 'civic', ["Hôtel de Ville", 'Paris City Hall'], { wall: '#e3d9be', roof: '#3f4a52', accent: '#c9c2ae' }, { w: 3, h: 4.2 }),
  L('paris', 'centre-pompidou', 'Centre Pompidou', 'gallery', 'museum', ['Pompidou Centre', 'Beaubourg'], { wall: '#d9d9d4', roof: '#d9d9d4', accent: '#1b5fa8' }, { w: 3, h: 3.6 }),

  L('london', 'tower-bridge', 'Tower Bridge', 'viewpoint', 'bridge', ['London Tower Bridge'], { wall: '#c7c4b8', roof: '#1b3a6b', accent: '#8c8880' }, { w: 3, h: 5.2 }),
  L('london', 'big-ben', 'Big Ben', 'viewpoint', 'tower', ['Elizabeth Tower'], { wall: '#c9b896', roof: '#4a5248', accent: '#b08d57' }, { h: 7.4, hasClock: true }),
  L('london', 'st-pauls', "St Paul's Cathedral", 'museum', 'domedBasilica', ['Saint Pauls', "St Paul"], { wall: '#d8d2c0', roof: '#6e7b7f', accent: '#8c8880' }, { w: 3, h: 6 }),
  L('london', 'tower-of-london', 'Tower of London', 'museum', 'castle', ['White Tower'], { wall: '#dcd8cc', roof: '#3a3a3a', accent: '#b8b4a8' }, { w: 3, h: 3.6 }),
  L('london', 'westminster-abbey', 'Westminster Abbey', 'museum', 'cathedral', [], { wall: '#8c887c', roof: '#4a5560', accent: '#3f6fa8' }, { w: 3, h: 6.4 }),
  L('london', 'buckingham-palace', 'Buckingham Palace', 'museum', 'civic', [], { wall: '#dbd6c8', roof: '#dbd6c8', accent: '#b08d57' }, { w: 3, h: 3.6 }),
  L('london', 'the-shard', 'The Shard', 'viewpoint', 'glassTower', ['Shard London Bridge'], { wall: '#8fa3ae', roof: '#b8c6cc', accent: '#8fa3ae' }, { h: 8.6 }),
  L('london', 'gherkin', '30 St Mary Axe', 'viewpoint', 'glassTower', ['The Gherkin'], { wall: '#5a6e78', roof: '#8fa3ae', accent: '#d9d9d4' }, { h: 6.5 }),
  L('london', 'st-pancras', 'St Pancras Station', 'station', 'station', ['Midland Grand Hotel'], { wall: '#8c3a2e', roof: '#3a3a3a', accent: '#b08d57' }, { w: 3, h: 4.8 }),
  L('london', 'london-eye', 'London Eye', 'viewpoint', 'observationWheel', ['Millennium Wheel'], { wall: '#d9d9d4', roof: '#d9d9d4', accent: '#7a93a8' }, { w: 3, h: 5 }),

  // --- Mediterranean: Lisbon / Venice -----------------------------------------
  L('lisbon', 'belem-tower', 'Belem Tower', 'viewpoint', 'castle', ['Belém Tower', 'Torre de Belem'], { wall: '#e8dfc8', roof: '#b8ad98', accent: '#b22222' }, { h: 4.4 }),
  L('lisbon', 'jeronimos', 'Jeronimos Monastery', 'museum', 'museum', ['Mosteiro dos Jeronimos', 'Hieronymites Monastery'], { wall: '#e4d9b8', roof: '#c7bfa6', accent: '#8c8368' }, { w: 3, h: 3.6 }),
  L('lisbon', 'cristo-rei', 'Cristo Rei', 'viewpoint', 'standingFigure', ['Christ the King'], { wall: '#d8d3c4', roof: '#d8d3c4', accent: '#e6e2d6' }, { w: 1, d: 1, h: 6.5 }),
  L('lisbon', 'sao-jorge-castle', 'Sao Jorge Castle', 'museum', 'castle', ['Castelo de Sao Jorge', "St. George's Castle"], { wall: '#a99c86', roof: '#8f8370', accent: '#046a38' }, { w: 3, h: 4 }),
  L('lisbon', '25-abril-bridge', '25 de Abril Bridge', 'viewpoint', 'bridge', ['Ponte 25 de Abril'], { wall: '#c1440e', roof: '#6b6b6b', accent: '#d8d8d8' }, { w: 3, h: 5.8 }),
  L('lisbon', 'santa-justa', 'Santa Justa Lift', 'viewpoint', 'latticeTower', ['Elevador de Santa Justa', 'Carmo Lift'], { wall: '#3a3a3a', roof: '#2e2b27', accent: '#5c5852' }, { h: 4.2 }),
  L('lisbon', 'rua-augusta-arch', 'Rua Augusta Arch', 'viewpoint', 'monument', ['Arco da Rua Augusta'], { wall: '#eae1c8', roof: '#eae1c8', accent: '#6b6255' }, { w: 3, h: 2.6 }),
  L('lisbon', 'se-cathedral', 'Se de Lisboa', 'museum', 'cathedral', ['Lisbon Cathedral', 'Santa Maria Maior'], { wall: '#b0a78e', roof: '#a85d3a', accent: '#c9a45c' }, { w: 2, h: 4.2 }),
  L('lisbon', 'padrao-descobrimentos', 'Padrao dos Descobrimentos', 'viewpoint', 'monument', ['Monument to the Discoveries'], { wall: '#e3dac0', roof: '#e3dac0', accent: '#6e6455' }, { w: 3, h: 3.2 }),

  L('venice', 'rialto', 'Rialto Bridge', 'viewpoint', 'archBridge', ['Ponte di Rialto'], { wall: '#ede9dd', roof: '#ede9dd', accent: '#ede9dd' }, { w: 3, h: 3.6 }),
  L('venice', 'st-marks-basilica', "St Mark's Basilica", 'museum', 'domedBasilica', ['Basilica di San Marco'], { wall: '#ede6d6', roof: '#8c8c86', accent: '#d4af37' }, { w: 3, h: 4.6, domeCount: 4 }),
  L('venice', 'campanile', "St Mark's Campanile", 'viewpoint', 'tower', ['Campanile di San Marco'], { wall: '#a8543e', roof: '#4c7a6b', accent: '#d4af37' }, { h: 7.2 }),
  L('venice', 'doges-palace', "Doge's Palace", 'museum', 'civic', ['Palazzo Ducale'], { wall: '#e8b4a8', roof: '#d9cfae', accent: '#c9a227' }, { w: 3, h: 3.8 }),
  L('venice', 'salute', 'Santa Maria della Salute', 'museum', 'domedBasilica', ['La Salute'], { wall: '#ede9dd', roof: '#d6d2c4', accent: '#8c887a' }, { w: 3, h: 5 }),
  L('venice', 'ca-doro', "Ca' d'Oro", 'museum', 'museum', ['Palazzo Santa Sofia', 'Golden House'], { wall: '#ede4cc', roof: '#b5794f', accent: '#b08d3d' }, { h: 3.6 }),
  L('venice', 'ca-rezzonico', "Ca' Rezzonico", 'museum', 'museum', ['Museum of 18th-century Venice'], { wall: '#edeae0', roof: '#d6d2c4', accent: '#8c8880' }, { h: 3.6 }),
  L('venice', 'bridge-of-sighs', 'Bridge of Sighs', 'viewpoint', 'archBridge', ['Ponte dei Sospiri'], { wall: '#f0ecdf', roof: '#f0ecdf', accent: '#6b665c' }, { h: 2.4 }),

  // --- Global grid / Pacific: NYC / Tokyo / Sydney / Melbourne / Santiago -----
  L('nyc', 'empire-state', 'Empire State Building', 'viewpoint', 'stepped', ['Empire State'], { wall: '#d8cdb8', roof: '#b8bcc0', accent: '#d9a441' }, { h: 8.6, crownStyle: 'mast' }),
  L('nyc', 'chrysler-building', 'Chrysler Building', 'viewpoint', 'stepped', ['Chrysler Tower'], { wall: '#c9bfa8', roof: '#c0c0c8', accent: '#8c8880' }, { h: 8.2, crownStyle: 'sunburst' }),
  L('nyc', 'statue-of-liberty', 'Statue of Liberty', 'viewpoint', 'standingFigure', ['Lady Liberty'], { wall: '#9b9691', roof: '#9b9691', accent: '#4c9985' }, { w: 1, d: 1, h: 6 }),
  L('nyc', 'brooklyn-bridge', 'Brooklyn Bridge', 'viewpoint', 'bridge', [], { wall: '#a69c88', roof: '#6e7275', accent: '#a69c88' }, { w: 3, h: 5.5 }),
  L('nyc', 'one-world-trade', 'One World Trade Center', 'viewpoint', 'glassTower', ['Freedom Tower', '1 WTC'], { wall: '#a9c4d4', roof: '#a9c4d4', accent: '#a9c4d4' }, { h: 9 }),
  L('nyc', 'flatiron', 'Flatiron Building', 'viewpoint', 'wedgeTower', ['Fuller Building'], { wall: '#d6cdb8', roof: '#d6cdb8', accent: '#e8e2d0' }, { w: 3, d: 2, h: 5.2 }),

  L('tokyo', 'tokyo-tower', 'Tokyo Tower', 'viewpoint', 'latticeTower', [], { wall: '#da542e', roof: '#da542e', accent: '#ffffff' }, { h: 7.8 }),
  L('tokyo', 'tokyo-skytree', 'Tokyo Skytree', 'viewpoint', 'latticeTower', [], { wall: '#e8eaea', roof: '#e8eaea', accent: '#2255a4' }, { h: 9.5 }),
  L('tokyo', 'sensoji', 'Senso-ji Temple', 'museum', 'pagoda', ['Asakusa Kannon Temple'], { wall: '#b33a2e', roof: '#3a3a3a', accent: '#b33a2e' }, { w: 3, h: 3.6 }),
  L('tokyo', 'meiji-shrine', 'Meiji Shrine', 'viewpoint', 'toriiGate', ['Meiji Jingu'], { wall: '#8a7a66', roof: '#8a7a66', accent: '#8a7a66' }, { w: 3, h: 2.2 }),
  L('tokyo', 'imperial-palace', 'Imperial Palace', 'museum', 'castle', ['Kokyo'], { wall: '#7d7a72', roof: '#7d7a72', accent: '#3a3a3a' }, { w: 3, h: 3.6 }),

  L('sydney', 'sydney-opera-house', 'Sydney Opera House', 'music', 'opera', ['Opera House'], { wall: '#c9a398', roof: '#f2ead8', accent: '#ffffff' }, { w: 3, h: 4.5 }),
  L('sydney', 'harbour-bridge', 'Sydney Harbour Bridge', 'viewpoint', 'steelArchBridge', ['The Coathanger'], { wall: '#5b6670', roof: '#5b6670', accent: '#5b6670' }, { w: 3, h: 6 }),
  L('sydney', 'sydney-tower', 'Sydney Tower', 'viewpoint', 'tower', ['Sydney Tower Eye', 'Centrepoint Tower'], { wall: '#ededed', roof: '#c9a227', accent: '#8fa3ae' }, { h: 8.8 }),

  L('melbourne', 'flinders-street', 'Flinders Street Station', 'station', 'station', ['Flinders St Station'], { wall: '#e8c86b', roof: '#4e8b7c', accent: '#8b4433' }, { w: 3, h: 4.6 }),
  L('melbourne', 'fed-square', 'Federation Square', 'gallery', 'museum', ['Fed Square'], { wall: '#8a7a5c', roof: '#8a7a5c', accent: '#c98261' }, { w: 3, h: 3.8 }),
  L('melbourne', 'eureka-tower', 'Eureka Tower', 'viewpoint', 'glassTower', ['Eureka Skydeck'], { wall: '#1b3f73', roof: '#1b3f73', accent: '#d4af37' }, { h: 8.2 }),
  L('melbourne', 'royal-exhibition', 'Royal Exhibition Building', 'museum', 'domedBasilica', [], { wall: '#a8492e', roof: '#5c6b5e', accent: '#e4dcc8' }, { w: 3, h: 5.4 }),
  L('melbourne', 'shrine-of-remembrance', 'Shrine of Remembrance', 'viewpoint', 'monument', ['The Shrine'], { wall: '#a9a6a0', roof: '#a9a6a0', accent: '#5c4a34' }, { w: 3, h: 3.2 }),

  L('santiago', 'costanera-center', 'Costanera Center', 'viewpoint', 'glassTower', ['Gran Torre Santiago'], { wall: '#8fb6c4', roof: '#8fb6c4', accent: '#d4af37' }, { h: 8.5 }),
  L('santiago', 'la-moneda', 'La Moneda Palace', 'museum', 'civic', ['Palacio de La Moneda'], { wall: '#ede7d8', roof: '#ede7d8', accent: '#c9c2ae' }, { w: 3, h: 3.8 }),
  L('santiago', 'santa-lucia', 'Santa Lucia Hill', 'park', 'castle', ['Cerro Santa Lucia', 'Cerro Santa Lucía'], { wall: '#8c8577', roof: '#8c8577', accent: '#9db77f' }, { h: 4.2 }),
  L('santiago', 'san-cristobal', 'Cerro San Cristobal', 'park', 'standingFigure', ['San Cristobal Hill'], { wall: '#f5f3ee', roof: '#f5f3ee', accent: '#f5f3ee' }, { w: 1, d: 1, h: 5 }),
  L('santiago', 'metropolitan-cathedral', 'Santiago Metropolitan Cathedral', 'museum', 'cathedral', [], { wall: '#ede7d8', roof: '#8c8578', accent: '#8c8578' }, { w: 3, h: 4.6 }),
];

export function landmarksForCity(cityId: string): BuiltinLandmark[] {
  return BUILTIN_LANDMARKS.filter((l) => l.cityId === cityId);
}

export function findLandmark(cityId: string, id: string): BuiltinLandmark | undefined {
  return BUILTIN_LANDMARKS.find((l) => l.cityId === cityId && l.id === id);
}

export function landmarkVisitsForCheckIns(cityId: string, checkIns: CheckIn[]): LandmarkVisit[] {
  const counts = new Map<string, number>();
  for (const checkIn of checkIns) {
    if (checkIn.cityId !== cityId) continue;
    const match = matchLandmark(cityId, checkIn.placeName);
    if (!match) continue;
    counts.set(match.id, (counts.get(match.id) ?? 0) + 1);
  }
  return [...counts].map(([id, visits]) => ({ id, visits }));
}

export function matchLandmark(cityId: string, placeName: string): BuiltinLandmark | undefined {
  const normalized = normalize(placeName);
  if (!normalized) return undefined;
  return landmarksForCity(cityId).find((landmark) =>
    landmark.aliases.some((alias) => {
      const a = normalize(alias);
      return normalized === a || normalized.includes(a) || a.includes(normalized);
    })
  );
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
