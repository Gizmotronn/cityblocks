// Screenshot out/preview SVGs to PNGs with the preinstalled Chromium.
// Usage: node scripts/shoot.mjs [names...]  (default: all svgs in out/preview)
import { chromium } from 'playwright-core';
import * as fs from 'node:fs';
import * as path from 'node:path';

const dir = 'out/preview';
const names =
  process.argv.length > 2
    ? process.argv.slice(2)
    : fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.replace(/\.svg$/, ''));

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
for (const name of names) {
  const svg = path.resolve(dir, `${name}.svg`);
  await page.goto(`file://${svg}`);
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
  console.log(`shot ${name}.png`);
}
await browser.close();
