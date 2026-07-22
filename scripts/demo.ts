/**
 * Render a grid of sample dioramas to out/preview/*.svg + an index.html.
 * Usage: npx tsx scripts/demo.ts [outDir]
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { generateCity } from '../src/engine/generate';
import { renderCity } from '../src/engine/render';
import type { GenerateOptions, RenderOptions, WeatherInfo } from '../src/engine/types';

const outDir = process.argv[2] ?? path.join('out', 'preview');
fs.mkdirSync(outDir, { recursive: true });

const wx = (condition: WeatherInfo['condition'], isDay = true): WeatherInfo => ({
  condition,
  temperatureC: 14,
  windKph: 10,
  isDay,
});

interface Sample {
  name: string;
  gen: GenerateOptions;
  ren: RenderOptions;
}

const samples: Sample[] = [
  {
    name: 'amsterdam-canal-rijksmuseum',
    gen: {
      cityId: 'amsterdam',
      dateKey: '2026-07-10',
      archetype: 'canal',
      landmarks: ['museum', 'cafe'],
      cityLandmarkVisits: [{ id: 'rijksmuseum', visits: 5 }],
      placeVisits: [{ id: 'osm:node:amsterdam-cafe', name: 'Canal Cafe', category: 'cafe', visits: 3, osmClass: 'amenity', osmType: 'cafe' }],
      unlocks: ['blossom', 'boats'],
    },
    ren: { weather: wx('clear'), hour: 14, minute: 25 },
  },
  {
    name: 'reykjavik-harbor-harpa',
    gen: {
      cityId: 'reykjavik',
      dateKey: '2026-07-11',
      archetype: 'coastal',
      landmarks: ['music', 'viewpoint'],
      cityLandmarkVisits: [{ id: 'harpa', visits: 4 }],
      unlocks: ['boats'],
    },
    ren: { weather: wx('overcast'), hour: 10, minute: 50 },
  },
  {
    name: 'oslo-coastal-opera',
    gen: {
      cityId: 'oslo',
      dateKey: '2026-07-12',
      archetype: 'coastal',
      landmarks: ['music', 'museum'],
      cityLandmarkVisits: [{ id: 'oslo-opera-house', visits: 4 }],
      unlocks: ['boats', 'flags'],
    },
    ren: { weather: wx('partly'), hour: 16, minute: 10 },
  },
  {
    name: 'trondheim-riverside-nidaros',
    gen: {
      cityId: 'trondheim',
      dateKey: '2026-07-10',
      archetype: 'riverside',
      landmarks: ['museum', 'viewpoint'],
      cityLandmarkVisits: [{ id: 'nidarosdomen', visits: 5 }],
      unlocks: [],
    },
    ren: { weather: wx('drizzle'), hour: 12, minute: 40 },
  },
  {
    name: 'melbourne-grid-flinders',
    gen: {
      cityId: 'melbourne',
      dateKey: '2026-07-10',
      archetype: 'grid',
      landmarks: ['station', 'gallery'],
      cityLandmarkVisits: [{ id: 'flinders-street', visits: 5 }],
      unlocks: ['flags'],
    },
    ren: { weather: wx('clear'), hour: 9, minute: 15 },
  },
  {
    name: 'tokyo-grid-transit',
    gen: {
      cityId: 'tokyo',
      dateKey: '2026-07-10',
      archetype: 'grid',
      landmarks: ['station', 'shop', 'cafe'],
      cityLandmarkVisits: [{ id: 'tokyo-tower', visits: 5 }],
      placeVisits: [{ id: 'osm:node:tokyo-station-cafe', name: 'Station Coffee', category: 'cafe', visits: 3, osmClass: 'amenity', osmType: 'cafe' }],
      unlocks: ['flags'],
    },
    ren: { weather: wx('clear'), hour: 20, minute: 20 },
  },
  {
    name: 'lisbon-hills-belem',
    gen: {
      cityId: 'lisbon',
      dateKey: '2026-07-10',
      archetype: 'coastal',
      landmarks: ['viewpoint', 'restaurant'],
      cityLandmarkVisits: [{ id: 'belem-tower', visits: 5 }],
      unlocks: ['flags'],
    },
    ren: { weather: wx('clear'), hour: 17, minute: 35 },
  },
  {
    name: 'paris-riverside-eiffel',
    gen: {
      cityId: 'paris',
      dateKey: '2026-07-10',
      archetype: 'riverside',
      landmarks: ['viewpoint', 'museum', 'cafe'],
      cityLandmarkVisits: [{ id: 'eiffel-tower', visits: 6 }],
      unlocks: ['fountain', 'flags'],
    },
    ren: { weather: wx('partly'), hour: 15, minute: 5 },
  },
  {
    name: 'santiago-grid-costanera',
    gen: {
      cityId: 'santiago',
      dateKey: '2026-07-10',
      archetype: 'grid',
      landmarks: ['viewpoint', 'park'],
      cityLandmarkVisits: [{ id: 'costanera-center', visits: 6 }],
      unlocks: ['balloon'],
    },
    ren: { weather: wx('clear'), hour: 18, minute: 5 },
  },
  {
    name: 'london-riverside-tower-bridge',
    gen: {
      cityId: 'london',
      dateKey: '2026-07-10',
      archetype: 'riverside',
      landmarks: ['viewpoint', 'museum'],
      cityLandmarkVisits: [{ id: 'tower-bridge', visits: 5 }],
      unlocks: ['flags'],
    },
    ren: { weather: wx('rain'), hour: 18, minute: 30 },
  },
  {
    name: 'helsinki-harbor-cathedral',
    gen: {
      cityId: 'helsinki',
      dateKey: '2026-07-13',
      archetype: 'coastal',
      landmarks: ['museum', 'station'],
      cityLandmarkVisits: [{ id: 'helsinki-cathedral', visits: 5 }],
      unlocks: ['blossom', 'boats', 'fountain'],
    },
    ren: { weather: wx('snow'), hour: 12, minute: 0 },
  },
];

const tiles: string[] = [];
for (const s of samples) {
  const scene = generateCity(s.gen);
  const svg = renderCity(scene, { ...s.ren, width: 512 });
  fs.writeFileSync(path.join(outDir, `${s.name}.svg`), svg);
  const modules = [
    ...(scene.surfaceModules ?? []),
    ...(scene.landscapeModules ?? []),
    ...(scene.architectureModules ?? []),
    ...(scene.compositionModules ?? []),
  ];
  tiles.push(
    `<figure style="margin:0;background:#f8f7f4;border:1px solid #ddd8cf;padding:12px">` +
      `<img src="${s.name}.svg" width="512" height="512" style="display:block;border-radius:12px"/>` +
      `<figcaption style="font:13px system-ui;color:#514c45;padding-top:10px;line-height:1.35">` +
      `<strong>${s.name}</strong><br/>` +
      `${scene.visualProfileId ? `profile: ${scene.visualProfileId}<br/>` : ''}` +
      `${modules.length ? `modules: ${modules.join(', ')}` : 'modules: archetype defaults'}` +
      `</figcaption></figure>`
  );
  console.log(`rendered ${s.name} (${(svg.length / 1024).toFixed(0)} KB)`);
}

fs.writeFileSync(
  path.join(outDir, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>CityBlocks previews</title>` +
    `<body style="background:#efeeec;margin:0;padding:24px">` +
    `<main style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,512px));gap:20px;align-items:start">${tiles.join('')}</main>` +
    `</body>`
);
console.log(`wrote ${outDir}/index.html`);
