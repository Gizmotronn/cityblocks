/** Build a contact sheet of the finished Blender city plates. */
import * as fs from 'node:fs';
import * as path from 'node:path';

const outDir = process.argv[2] ?? path.join('out', 'preview');
const assetDir = path.join('assets', 'cities');
const cities = ['melbourne', 'tallinn', 'zurich', 'basel', 'reykjavik', 'geneva', 'santiago', 'london', 'san-francisco', 'nyc', 'amsterdam', 'oslo', 'berlin'];
fs.mkdirSync(outDir, { recursive: true });

const cards: string[] = [];
for (const city of cities) {
  fs.copyFileSync(path.join(assetDir, `${city}.png`), path.join(outDir, `${city}.png`));
  cards.push(`<article><h2>${city}</h2><img src="${city}.png" /></article>`);
  console.log(`copied Blender asset ${city}`);
}

fs.writeFileSync(
  path.join(outDir, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>CityBlocks Blender assets</title>` +
    `<style>body{font:16px system-ui;background:#d6e6eb;margin:24px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:24px}article{background:white;border-radius:20px;padding:16px;box-shadow:0 8px 24px #0002}img{width:100%;display:block}</style>` +
    `<main>${cards.join('')}</main>`
);
console.log(`wrote ${path.join(outDir, 'index.html')}`);
