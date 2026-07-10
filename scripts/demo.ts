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
    name: 'amsterdam-clear',
    gen: { cityId: 'amsterdam', dateKey: '2026-07-10', archetype: 'canal', landmarks: ['museum', 'cafe'], unlocks: ['blossom', 'boats'] },
    ren: { weather: wx('clear'), hour: 14, minute: 25 },
  },
  {
    name: 'amsterdam-rain',
    gen: { cityId: 'amsterdam', dateKey: '2026-07-11', archetype: 'canal', landmarks: ['museum', 'cafe', 'market'], unlocks: ['blossom', 'boats'] },
    ren: { weather: wx('rain'), hour: 10, minute: 50 },
  },
  {
    name: 'amsterdam-night',
    gen: { cityId: 'amsterdam', dateKey: '2026-07-12', archetype: 'canal', landmarks: ['museum', 'nightlife'], unlocks: ['boats', 'flags'] },
    ren: { weather: wx('clear', false), hour: 22, minute: 10 },
  },
  {
    name: 'zurich-partly',
    gen: { cityId: 'zurich', dateKey: '2026-07-10', archetype: 'riverside', landmarks: ['station', 'gallery'], unlocks: [] },
    ren: { weather: wx('partly'), hour: 16, minute: 40 },
  },
  {
    name: 'innsbruck-snow',
    gen: { cityId: 'innsbruck', dateKey: '2026-07-10', archetype: 'alpine', landmarks: ['viewpoint'], unlocks: [] },
    ren: { weather: wx('snow'), hour: 9, minute: 15 },
  },
  {
    name: 'lisbon-fog',
    gen: { cityId: 'lisbon', dateKey: '2026-07-10', archetype: 'coastal', landmarks: ['restaurant'], unlocks: ['boats'] },
    ren: { weather: wx('fog'), hour: 8, minute: 5 },
  },
  {
    name: 'nyc-thunder',
    gen: { cityId: 'nyc', dateKey: '2026-07-10', archetype: 'grid', landmarks: ['music', 'museum'], unlocks: ['balloon'] },
    ren: { weather: wx('thunder'), hour: 18, minute: 30 },
  },
  {
    name: 'amsterdam-day2',
    gen: { cityId: 'amsterdam', dateKey: '2026-07-13', archetype: 'canal', landmarks: ['museum', 'cafe'], unlocks: ['blossom', 'boats', 'fountain'] },
    ren: { weather: wx('partly'), hour: 12, minute: 0 },
  },
];

const tiles: string[] = [];
for (const s of samples) {
  const scene = generateCity(s.gen);
  const svg = renderCity(scene, { ...s.ren, width: 512 });
  fs.writeFileSync(path.join(outDir, `${s.name}.svg`), svg);
  tiles.push(
    `<figure style="margin:0"><img src="${s.name}.svg" width="512" height="512" style="border-radius:24px"/><figcaption style="font:13px system-ui;color:#666;text-align:center">${s.name}</figcaption></figure>`
  );
  console.log(`rendered ${s.name} (${(svg.length / 1024).toFixed(0)} KB)`);
}

fs.writeFileSync(
  path.join(outDir, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>CityBlocks previews</title>` +
    `<body style="background:#efeeec;display:grid;grid-template-columns:repeat(2,512px);gap:20px;padding:20px;margin:0">${tiles.join('')}</body>`
);
console.log(`wrote ${outDir}/index.html`);
