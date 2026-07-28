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
  L('amsterdam', 'magere-brug', 'Magere Brug', 'viewpoint', 'bridge', ['Skinny Bridge'], { wall: '#f2efe6', roof: '#f2efe6', accent: '#ffd98a' }, { w: 3, h: 2 }),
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
  L('tokyo', 'sensoji', 'Senso-ji Temple', 'museum', 'civic', ['Asakusa Kannon Temple'], { wall: '#b33a2e', roof: '#3a3a3a', accent: '#b33a2e' }, { w: 3, h: 3.6 }),
  L('tokyo', 'meiji-shrine', 'Meiji Shrine', 'viewpoint', 'monument', ['Meiji Jingu'], { wall: '#8a7a66', roof: '#8a7a66', accent: '#8a7a66' }, { w: 3, h: 2.2 }),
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

  // --- Requested city landmark expansion -----------------------------------
  // The target set deliberately mixes skyline buildings, civic monuments,
  // transit architecture, bridges, churches, and public spaces. The renderer
  // uses the silhouette variant below rather than treating these as generic
  // palette-swapped blocks.
  L('melbourne', 'melbourne-central-shot-tower', "Coop's Shot Tower", 'museum', 'observatory', ['Melbourne Central Shot Tower'], { wall: '#8f6e5c', roof: '#a7c4d2', accent: '#e9d7ac' }, { h: 5.2 }),
  L('melbourne', 'melbourne-town-hall', 'Melbourne Town Hall', 'museum', 'civic', ['City Hall'], { wall: '#d7c5a5', roof: '#58636a', accent: '#b08d57' }, { w: 3, h: 4.8 }),
  L('melbourne', 'st-patricks-cathedral', "St Patrick's Cathedral", 'museum', 'cathedral', [], { wall: '#8b8179', roof: '#3e4b51', accent: '#b08d57' }, { w: 3, h: 6.1 }),
  L('melbourne', 'melbourne-cricket-ground', 'Melbourne Cricket Ground', 'sport', 'arena', ['MCG', 'The G'], { wall: '#7b8d6c', roof: '#c5c9c2', accent: '#d7b449' }, { w: 3, d: 3, h: 3.8 }),
  L('melbourne', 'arts-centre-spire', 'Arts Centre Melbourne', 'music', 'tower', ['Arts Centre Spire'], { wall: '#8d969b', roof: '#b9c2c8', accent: '#d7a74a' }, { h: 6.3 }),
  L('melbourne', 'carlton-gardens', 'Carlton Gardens', 'park', 'monument', ['Royal Exhibition Gardens'], { wall: '#6f8b6b', roof: '#9db77f', accent: '#d8bd70' }, { w: 3, h: 2.4 }),
  L('melbourne', 'anz-gothic-bank', 'ANZ Gothic Bank', 'museum', 'civic', ['ANZ Bank Building'], { wall: '#6e514b', roof: '#343f46', accent: '#d5b069' }, { w: 2, h: 4.1 }),

  L('tallinn', 'niguliste', 'Niguliste Museum', 'museum', 'cathedral', ['St Nicholas Church'], { wall: '#d5cbb7', roof: '#3f4547', accent: '#b08d57' }, { w: 3, h: 5.5 }),
  L('tallinn', 'fat-margaret', 'Fat Margaret Tower', 'museum', 'tower', ['Paks Margareeta'], { wall: '#9d8d78', roof: '#4b514d', accent: '#b08d57' }, { w: 2, h: 4.2 }),
  L('tallinn', 'viru-gate', 'Viru Gate', 'viewpoint', 'castle', ['Viru Värav'], { wall: '#b16c4d', roof: '#4b3e37', accent: '#d8bd70' }, { w: 3, h: 3.4 }),
  L('tallinn', 'kadriorg-palace', 'Kadriorg Palace', 'museum', 'civic', ['Kadrioru loss'], { wall: '#c56b4b', roof: '#4f665e', accent: '#e2c58a' }, { w: 3, h: 4.1 }),
  L('tallinn', 'tallinn-tv-tower', 'Tallinn TV Tower', 'viewpoint', 'glassTower', ['Teletorn'], { wall: '#8c9ea7', roof: '#c5d5dc', accent: '#d8a947' }, { h: 8.7 }),
  L('tallinn', 'estonian-national-opera', 'Estonian National Opera', 'music', 'opera', ['Rahvusooper Estonia'], { wall: '#d5c5a4', roof: '#4e554f', accent: '#bc9b59' }, { w: 3, h: 4.2 }),

  L('zurich', 'chagall-windows', 'Fraumünster Chagall Windows', 'museum', 'cathedral', ['Chagall Windows'], { wall: '#c9c4b4', roof: '#4f7a6b', accent: '#c5443e' }, { h: 6.2 }),
  L('zurich', 'bahnhofstrasse', 'Bahnhofstrasse', 'shop', 'civic', ['Bahnhofstrasse Zürich'], { wall: '#d7c7a8', roof: '#70675b', accent: '#c9a227' }, { w: 3, h: 3.2 }),
  L('zurich', 'museum-rietberg', 'Museum Rietberg', 'museum', 'civic', ['Rietberg Museum'], { wall: '#738b86', roof: '#3e4848', accent: '#b08d57' }, { w: 3, h: 3.8 }),
  L('zurich', 'le-corbusier-pavilion', 'Le Corbusier Pavilion', 'gallery', 'museum', ['Pavillon Le Corbusier'], { wall: '#d84e3e', roof: '#e0b43e', accent: '#2e6d91' }, { w: 3, h: 2.8 }),
  L('zurich', 'university-zurich', 'University of Zürich', 'museum', 'civic', ['Universität Zürich'], { wall: '#bdb09a', roof: '#4b514d', accent: '#c9a227' }, { w: 3, h: 4.8 }),
  L('zurich', 'uetliberg-tower', 'Uetliberg Lookout Tower', 'viewpoint', 'tower', ['Uetliberg'], { wall: '#88938b', roof: '#49534e', accent: '#d4b35f' }, { h: 6.8 }),
  L('zurich', 'giacometti-hall', 'Giesshübel Viaduct', 'viewpoint', 'archBridge', ['Viadukt Zürich'], { wall: '#a8583b', roof: '#a8583b', accent: '#e2c68b' }, { w: 3, h: 2.8 }),
  L('zurich', 'lake-zurich-quay', 'Lake Zürich Quay', 'park', 'monument', ['Quaibrücke'], { wall: '#8fa5a1', roof: '#8fa5a1', accent: '#d9c176' }, { w: 3, h: 2.2 }),

  L('reykjavik', 'reykjavik-city-hall', 'Reykjavík City Hall', 'museum', 'civic', ['Ráðhús Reykjavíkur'], { wall: '#7f8989', roof: '#586467', accent: '#d8a449' }, { w: 3, h: 3.4 }),
  L('reykjavik', 'landakotskirkja', 'Landakotskirkja', 'museum', 'cathedral', ['Christ the King Cathedral'], { wall: '#8b8d89', roof: '#3f4b4d', accent: '#c2a45f' }, { h: 5.1 }),
  L('reykjavik', 'frikirkjan', 'Fríkirkjan í Reykjavík', 'museum', 'cathedral', ['Free Church'], { wall: '#d9d6c8', roof: '#8b4d40', accent: '#8aa0a5' }, { h: 4.7 }),
  L('reykjavik', 'einar-jonsson-museum', 'Einar Jónsson Museum', 'museum', 'civic', ['Listasafn Einars Jónssonar'], { wall: '#c7b89a', roof: '#6c665c', accent: '#a7b58a' }, { h: 3.6 }),
  L('reykjavik', 'ithnothus', 'Iðnó Cultural House', 'music', 'civic', ['Iðnó'], { wall: '#bf7654', roof: '#4f514d', accent: '#e4bb69' }, { w: 2, h: 3.1 }),
  L('reykjavik', 'keflavik-airport', 'Keflavík Airport', 'station', 'station', ['KEF', 'Keflavíkurflugvöllur'], { wall: '#8b9da6', roof: '#d1d7d5', accent: '#dfac44' }, { w: 3, h: 3.6 }),
  L('reykjavik', 'blue-lagoon', 'Blue Lagoon', 'viewpoint', 'monument', ['Bláa lónið'], { wall: '#9cb9b5', roof: '#d6e5df', accent: '#74c5d1' }, { w: 3, h: 2.2 }),

  L('santiago', 'plaza-de-armas', 'Plaza de Armas', 'park', 'monument', ['Santiago Plaza de Armas'], { wall: '#a9a08c', roof: '#a9a08c', accent: '#7da270' }, { w: 3, h: 2.2 }),
  L('santiago', 'central-market', 'Mercado Central', 'market', 'station', ['Mercado Central Santiago'], { wall: '#6d7372', roof: '#49585c', accent: '#d49b4e' }, { w: 3, h: 3.2 }),
  L('santiago', 'national-library', 'National Library of Chile', 'museum', 'civic', ['Biblioteca Nacional'], { wall: '#d6c6a8', roof: '#6b675f', accent: '#b38d4e' }, { w: 3, h: 3.8 }),
  L('santiago', 'movistar-arena', 'Movistar Arena', 'sport', 'arena', ['Arena Santiago'], { wall: '#737d81', roof: '#c1c6c5', accent: '#d29a43' }, { w: 3, d: 3, h: 3.4 }),
  L('santiago', 'entel-tower', 'Torre Entel', 'viewpoint', 'tower', ['Entel Tower'], { wall: '#8e9aa0', roof: '#5a646a', accent: '#d4a344' }, { h: 8.4 }),
  L('santiago', 'neighborhood-lastarria', 'Centro Cultural Gabriela Mistral', 'gallery', 'crystalFacade', ['GAM', 'Centro GAM'], { wall: '#5f686c', roof: '#5f686c', accent: '#c89d4a' }, { w: 3, h: 3.4 }),
  L('santiago', 'museum-memory', 'Museum of Memory and Human Rights', 'museum', 'civic', ['Museo de la Memoria'], { wall: '#8d9999', roof: '#56666b', accent: '#c6a65b' }, { w: 3, h: 3.2 }),

  L('london', 'london-eye', 'London Eye', 'viewpoint', 'monument', ['The London Eye'], { wall: '#7e8f97', roof: '#7e8f97', accent: '#c9d9df' }, { w: 3, h: 5.4 }),
  L('london', 'royal-albert-hall', 'Royal Albert Hall', 'music', 'arena', ['Albert Hall'], { wall: '#b86f49', roof: '#687d70', accent: '#d2b35f' }, { w: 3, d: 3, h: 4.5 }),
  L('london', 'london-city-hall', 'City Hall London', 'gallery', 'wedgeTower', ['More London City Hall'], { wall: '#8aa7b1', roof: '#a9c5cb', accent: '#d6a84d' }, { w: 3, d: 2, h: 4.8 }),

  L('amsterdam', 'nemo', 'NEMO Science Museum', 'museum', 'wedgeTower', ['NEMO'], { wall: '#9b815d', roof: '#a98b61', accent: '#5d8fa4' }, { w: 3, d: 2, h: 4.2 }),
  L('amsterdam', 'eye-film-museum', 'EYE Film Museum', 'gallery', 'wedgeTower', ['EYE Filmmuseum'], { wall: '#d7d9d4', roof: '#d7d9d4', accent: '#61798b' }, { w: 3, d: 2, h: 3.6 }),
  L('amsterdam', 'de-gooyer', 'De Gooyer Windmill', 'viewpoint', 'tower', ['Molen de Gooyer'], { wall: '#8d745c', roof: '#39403e', accent: '#c9a227' }, { h: 5.2 }),

  L('oslo', 'munch-museum', 'MUNCH Museum', 'gallery', 'glassTower', ['Munchmuseet'], { wall: '#7c9298', roof: '#98b5bc', accent: '#d39d4b' }, { w: 3, h: 6.2 }),
  L('oslo', 'holmenskollen', 'Holmenkollen Ski Jump', 'sport', 'latticeTower', ['Holmenkollbakken'], { wall: '#7f8e8a', roof: '#aeb8b2', accent: '#d4a94f' }, { w: 2, h: 7.4 }),
  L('oslo', 'nobel-peace-center', 'Nobel Peace Center', 'gallery', 'civic', [], { wall: '#aa5e47', roof: '#515c5e', accent: '#d4af65' }, { w: 3, h: 3.2 }),
  L('oslo', 'astrup-fearnley', 'Astrup Fearnley Museum', 'gallery', 'museum', [], { wall: '#a7b4b2', roof: '#d5d7cf', accent: '#c88e48' }, { w: 3, h: 3.1 }),
  L('oslo', 'barcode-project', 'Barcode Project', 'viewpoint', 'crystalFacade', ['Barcode Buildings'], { wall: '#566a73', roof: '#78909a', accent: '#d3a24f' }, { w: 3, h: 5.8 }),
  L('oslo', 'national-theatre', 'National Theatre Oslo', 'music', 'civic', ['Nationaltheatret'], { wall: '#b88462', roof: '#48524f', accent: '#d7b15f' }, { w: 3, h: 3.7 }),
  L('oslo', 'damstredet', 'Damstredet Wooden Houses', 'museum', 'civic', ['Damstredet'], { wall: '#a85d42', roof: '#4a3c36', accent: '#e0b867' }, { w: 3, h: 2.8 }),

  // --- Basel ---------------------------------------------------------------
  L('basel', 'basel-minster', 'Basel Minster', 'museum', 'cathedral', ['Basler Münster'], { wall: '#a8483a', roof: '#39474a', accent: '#d2a54c' }, { w: 3, h: 6.4 }),
  L('basel', 'basel-town-hall', 'Basel Town Hall', 'museum', 'civic', ['Rathaus Basel'], { wall: '#a63f36', roof: '#48504c', accent: '#d7b25e' }, { w: 3, h: 4.6 }),
  L('basel', 'spalentor', 'Spalentor', 'viewpoint', 'castle', ['Spalen Gate'], { wall: '#9d4f3f', roof: '#3e4a44', accent: '#d8bc70' }, { w: 3, h: 4.2 }),
  L('basel', 'mittlere-brucke', 'Mittlere Brücke', 'viewpoint', 'archBridge', ['Middle Bridge'], { wall: '#d5d0c3', roof: '#d5d0c3', accent: '#b28b4e' }, { w: 3, h: 2.5 }),
  L('basel', 'tinguely-museum', 'Museum Tinguely', 'gallery', 'crystalFacade', ['Tinguely Museum'], { wall: '#777f80', roof: '#9ca9a7', accent: '#d4a546' }, { w: 3, h: 3.2 }),
  L('basel', 'fondation-beyeler', 'Fondation Beyeler', 'gallery', 'museum', [], { wall: '#c8c9c0', roof: '#8e9b93', accent: '#b78f52' }, { w: 3, h: 2.8 }),
  L('basel', 'messe-tower', 'Messeturm Basel', 'viewpoint', 'glassTower', ['Basel Trade Fair Tower'], { wall: '#7d9ca7', roof: '#a7c6ce', accent: '#d5a643' }, { h: 8.4 }),
  L('basel', 'st-jakob-park', 'St. Jakob-Park', 'sport', 'arena', ['Joggeli'], { wall: '#66797b', roof: '#c6d0ca', accent: '#d4a94e' }, { w: 3, d: 3, h: 3.5 }),
  L('basel', 'elisabethenkirche', 'Elisabethenkirche', 'museum', 'cathedral', [], { wall: '#d2c2a7', roof: '#46504c', accent: '#c99b4f' }, { h: 5.8 }),
  L('basel', 'sankt-alban-tor', 'St. Alban-Tor', 'viewpoint', 'castle', ['St Alban Gate'], { wall: '#9c5545', roof: '#47504b', accent: '#d9bb6d' }, { h: 3.8 }),
  L('basel', 'museum-kunst', 'Kunstmuseum Basel', 'gallery', 'museum', ['Basel Art Museum'], { wall: '#b8b9b2', roof: '#6b7775', accent: '#d4a54b' }, { w: 3, h: 3.8 }),
  L('basel', 'dreilandereck', 'Dreiländereck', 'viewpoint', 'monument', ['Three Countries Corner'], { wall: '#8b9ba0', roof: '#8b9ba0', accent: '#d9b75f' }, { h: 3.8 }),

  // --- Geneva --------------------------------------------------------------
  L('geneva', 'jet-deau', 'Jet d’Eau', 'viewpoint', 'monument', ['Jet dEau', 'Water Jet'], { wall: '#a9cbd0', roof: '#a9cbd0', accent: '#e6f4f4' }, { w: 1, d: 1, h: 7.5 }),
  L('geneva', 'st-pierre-cathedral', 'St. Pierre Cathedral', 'museum', 'cathedral', ['Cathédrale Saint-Pierre'], { wall: '#c6b69b', roof: '#4b5652', accent: '#c69b4e' }, { w: 3, h: 6.2 }),
  L('geneva', 'palais-des-nations', 'Palais des Nations', 'museum', 'civic', ['Palace of Nations', 'UN Geneva'], { wall: '#c4b294', roof: '#52635f', accent: '#d6ad5b' }, { w: 3, h: 4.2 }),
  L('geneva', 'reformation-wall', 'Reformation Wall', 'viewpoint', 'monument', ['Mur des Réformateurs'], { wall: '#b0a794', roof: '#b0a794', accent: '#788a77' }, { w: 3, h: 2.8 }),
  L('geneva', 'flower-clock', 'L’Horloge Fleurie', 'park', 'monument', ['Flower Clock'], { wall: '#6f8c6c', roof: '#6f8c6c', accent: '#dc9d55' }, { w: 2, d: 1, h: 1.8 }),
  L('geneva', 'broken-chair', 'Broken Chair', 'viewpoint', 'monument', ['Chaise cassée'], { wall: '#a95846', roof: '#a95846', accent: '#d4a34f' }, { w: 2, h: 3.2 }),
  L('geneva', 'cern-globe', 'CERN Globe of Science and Innovation', 'museum', 'observatory', ['CERN Globe'], { wall: '#8196a0', roof: '#c3d5d7', accent: '#d6aa4a' }, { w: 3, h: 3.8 }),
  L('geneva', 'geneva-water-fountain', 'Bâtiment des Forces Motrices', 'music', 'civic', ['BFM', 'Usine des Forces Motrices'], { wall: '#a8a59b', roof: '#666e6c', accent: '#d0a34e' }, { w: 3, h: 3.4 }),
  L('geneva', 'university-geneva', 'University of Geneva', 'museum', 'civic', ['Uni Mail'], { wall: '#a88d70', roof: '#545e5b', accent: '#d0a552' }, { w: 3, h: 4.2 }),
  L('geneva', 'victoria-hall', 'Victoria Hall', 'music', 'domedBasilica', [], { wall: '#d0bea3', roof: '#65756e', accent: '#c9934b' }, { w: 3, h: 4.6, domeCount: 2 }),
  L('geneva', 'maison-tavel', 'Maison Tavel', 'museum', 'civic', ['Tavel House'], { wall: '#9f6b50', roof: '#4d4841', accent: '#d1ab5a' }, { w: 2, h: 3.4 }),
  L('geneva', 'carouge-arcades', 'Carouge Market Square', 'market', 'civic', ['Carouge'], { wall: '#c68c61', roof: '#6d5144', accent: '#d6b267' }, { w: 3, h: 2.8 }),

  // --- San Francisco -------------------------------------------------------
  L('san-francisco', 'golden-gate', 'Golden Gate Bridge', 'viewpoint', 'bridge', ['Golden Gate'], { wall: '#a34c32', roof: '#a34c32', accent: '#e0a34f' }, { w: 3, h: 7.8 }),
  L('san-francisco', 'transamerica-pyramid', 'Transamerica Pyramid', 'viewpoint', 'wedgeTower', [], { wall: '#d6d8d0', roof: '#d6d8d0', accent: '#7d9b9b' }, { w: 2, d: 2, h: 8.2 }),
  L('san-francisco', 'coit-tower', 'Coit Tower', 'viewpoint', 'tower', [], { wall: '#d5d0c2', roof: '#56625f', accent: '#c89b4e' }, { h: 6.7 }),
  L('san-francisco', 'ferry-building', 'Ferry Building', 'market', 'civic', ['San Francisco Ferry Building'], { wall: '#d7d1bd', roof: '#3f5658', accent: '#c99848' }, { w: 3, h: 5.2 }),
  L('san-francisco', 'palace-fine-arts', 'Palace of Fine Arts', 'museum', 'domedBasilica', [], { wall: '#b0a58e', roof: '#8b887d', accent: '#d3b461' }, { w: 3, h: 5.3, domeCount: 4 }),
  L('san-francisco', 'alcatraz', 'Alcatraz Island', 'museum', 'castle', ['Alcatraz Federal Penitentiary', 'The Rock'], { wall: '#8b8e88', roof: '#4d5553', accent: '#c9a04e' }, { w: 3, h: 4.1 }),
  L('san-francisco', 'grace-cathedral', 'Grace Cathedral', 'museum', 'cathedral', [], { wall: '#b1ab9b', roof: '#46534f', accent: '#b98d4c' }, { w: 3, h: 6.1 }),
  L('san-francisco', 'cable-car-turntable', 'Powell Street Cable Car Turntable', 'station', 'station', ['Cable Car Turnaround'], { wall: '#8f624d', roof: '#525d59', accent: '#d1a34f' }, { w: 2, h: 2.8 }),
  L('san-francisco', 'salesforce-tower', 'Salesforce Tower', 'viewpoint', 'crystalFacade', ['Salesforce Transit Center'], { wall: '#7699a6', roof: '#9cbac1', accent: '#d3a34d' }, { h: 9 }),
  L('san-francisco', 'lombard-street', 'Lombard Street', 'viewpoint', 'monument', ['Crookedest Street'], { wall: '#899b71', roof: '#899b71', accent: '#d7a44d' }, { w: 3, h: 2.4 }),
  L('san-francisco', 'oracle-park', 'Oracle Park', 'sport', 'arena', ['AT&T Park'], { wall: '#687678', roof: '#c6c9c3', accent: '#b94934' }, { w: 3, d: 3, h: 3.6 }),
  L('san-francisco', 'sf-moma', 'SFMOMA', 'gallery', 'museum', ['San Francisco Museum of Modern Art'], { wall: '#d1d3ce', roof: '#6e858e', accent: '#d0a34f' }, { w: 3, h: 4.2 }),

  // --- New York ------------------------------------------------------------
  L('nyc', 'rockefeller-center', 'Rockefeller Center', 'museum', 'civic', ['30 Rockefeller Plaza'], { wall: '#b8a88e', roof: '#5b5d5e', accent: '#d8aa4c' }, { w: 3, h: 5.8 }),
  L('nyc', 'grand-central', 'Grand Central Terminal', 'station', 'station', ['Grand Central'], { wall: '#c6ae87', roof: '#7d6d56', accent: '#d6ad54' }, { w: 3, h: 4.7 }),
  L('nyc', 'metropolitan-museum', 'The Metropolitan Museum of Art', 'museum', 'civic', ['The Met'], { wall: '#c9b99c', roof: '#596466', accent: '#d0a54c' }, { w: 3, h: 4.2 }),
  L('nyc', 'solomon-guggenheim', 'Solomon R. Guggenheim Museum', 'gallery', 'observatory', ['Guggenheim Museum'], { wall: '#d8d4c7', roof: '#d8d4c7', accent: '#a18d67' }, { w: 3, h: 3.4 }),
  L('nyc', 'woolworth-building', 'Woolworth Building', 'viewpoint', 'stepped', [], { wall: '#8b8175', roof: '#5c504b', accent: '#c3a55a' }, { h: 7.3, crownStyle: 'mast' }),
  L('nyc', 'grand-army-plaza', 'Grand Army Plaza Arch', 'viewpoint', 'monument', ['Soldiers and Sailors Arch'], { wall: '#d2c7b4', roof: '#d2c7b4', accent: '#b19560' }, { w: 3, h: 3.2 }),

  // --- Berlin --------------------------------------------------------------
  L('berlin', 'brandenburg-gate', 'Brandenburg Gate', 'viewpoint', 'monument', ['Brandenburger Tor'], { wall: '#d8cfbb', roof: '#d8cfbb', accent: '#b48f4c' }, { w: 3, h: 3.7 }),
  L('berlin', 'reichstag', 'Reichstag Building', 'museum', 'civic', ['Reichstagsgebäude'], { wall: '#b8b2a4', roof: '#82969a', accent: '#d0a54c' }, { w: 3, h: 4.6 }),
  L('berlin', 'tv-tower', 'Berlin TV Tower', 'viewpoint', 'observatory', ['Fernsehturm', 'Berliner Fernsehturm'], { wall: '#8f9b9d', roof: '#c8d2d3', accent: '#d9aa48' }, { h: 9.2 }),
  L('berlin', 'berlin-cathedral', 'Berlin Cathedral', 'museum', 'domedBasilica', ['Berliner Dom'], { wall: '#8e968f', roof: '#536e68', accent: '#c69f50' }, { w: 3, h: 6.6, domeCount: 4 }),
  L('berlin', 'museum-island', 'Museum Island', 'museum', 'civic', ['Museumsinsel'], { wall: '#c4b49c', roof: '#566361', accent: '#cda653' }, { w: 3, h: 3.8 }),
  L('berlin', 'charlottenburg-palace', 'Charlottenburg Palace', 'museum', 'civic', ['Schloss Charlottenburg'], { wall: '#d5aa60', roof: '#4a5d58', accent: '#d9bc72' }, { w: 3, h: 4.8 }),
  L('berlin', 'victory-column', 'Berlin Victory Column', 'viewpoint', 'tower', ['Siegessäule', 'Goldelse'], { wall: '#9d874f', roof: '#c9a84f', accent: '#d7b962' }, { h: 7.3 }),
  L('berlin', 'kaiser-wilhelm', 'Kaiser Wilhelm Memorial Church', 'museum', 'cathedral', ['Gedächtniskirche'], { wall: '#6c7270', roof: '#4f5b5a', accent: '#4d7182' }, { h: 6.5 }),
  L('berlin', 'oberbaum-bridge', 'Oberbaum Bridge', 'viewpoint', 'bridge', ['Oberbaumbrücke'], { wall: '#a04d3f', roof: '#8a483d', accent: '#d5ab51' }, { w: 3, h: 5.5 }),
  L('berlin', 'east-side-gallery', 'East Side Gallery', 'viewpoint', 'monument', ['Berlin Wall'], { wall: '#a1a29a', roof: '#a1a29a', accent: '#d15b4e' }, { w: 3, h: 2.2 }),
  L('berlin', 'potsdamer-platz', 'Potsdamer Platz', 'viewpoint', 'crystalFacade', [], { wall: '#738b98', roof: '#9eb1ba', accent: '#d1a34e' }, { w: 3, h: 6.2 }),
  L('berlin', 'konzerthaus', 'Konzerthaus Berlin', 'music', 'civic', ['Berlin Concert Hall'], { wall: '#d0c5ad', roof: '#626a64', accent: '#c6a14f' }, { w: 3, h: 4.5 }),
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
