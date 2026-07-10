// Drive the Expo web build and capture app screenshots.
// Usage: node scripts/webshots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright-core';
import * as fs from 'node:fs';
import * as path from 'node:path';

const base = process.argv[2] ?? 'http://localhost:8090';
const outDir = process.argv[3] ?? 'out/appshots';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({
  viewport: { width: 390, height: 844 }, // iPhone-ish
});
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});

const shot = async (name) => {
  await page.screenshot({ path: path.join(outDir, `${name}.png`) });
  console.log(`shot ${name}`);
};

await page.goto(base, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForTimeout(4000);
await shot('01-today');

// Check in flow.
await page.getByText('Check in somewhere', { exact: false }).first().click();
await page.waitForTimeout(800);
await page.getByText('museum', { exact: true }).first().click();
await page.getByPlaceholder('Place name (optional)').fill('Rijksmuseum');
await shot('02-checkin');
await page.getByText('Check in', { exact: true }).last().click();
await page.waitForTimeout(1200);
await shot('03-today-after-checkin');

// Cities tab + create custom city.
await page.getByText('Cities', { exact: true }).last().click();
await page.waitForTimeout(600);
await page.getByPlaceholder('City name (e.g. Teddyville)').fill('Teddyville');
await page.waitForTimeout(1200);
await shot('04-cities-create');
await page.getByText('Found this city', { exact: true }).click();
await page.waitForTimeout(600);

// Back to Today for the custom city.
await page.getByText('Today', { exact: true }).last().click();
await page.waitForTimeout(1500);
await shot('05-custom-city-today');

// Journal.
await page.getByText('Journal', { exact: true }).last().click();
await page.waitForTimeout(600);
await shot('06-journal');

// You tab.
await page.getByText('You', { exact: true }).last().click();
await page.waitForTimeout(600);
await shot('07-me');

await browser.close();
if (errors.length) {
  console.log('\nPage errors:');
  for (const e of errors.slice(0, 10)) console.log(' -', e);
  process.exitCode = 1;
} else {
  console.log('\nno page errors');
}
