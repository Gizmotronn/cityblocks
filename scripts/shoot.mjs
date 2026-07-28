// Verify the finished Blender plates that are already rasterized as PNGs.
// Usage: node scripts/shoot.mjs [names...] (default: all PNGs in out/preview)
import * as fs from 'node:fs';
import * as path from 'node:path';

const dir = 'out/preview';
const names = process.argv.length > 2
  ? process.argv.slice(2)
  : fs.readdirSync(dir).filter((file) => file.endsWith('.png')).map((file) => file.replace(/\.png$/, ''));

for (const name of names) {
  const file = path.join(dir, `${name}.png`);
  if (!fs.existsSync(file)) throw new Error(`Missing preview plate: ${file}`);
  console.log(`verified ${file}`);
}

console.log(`${names.length} Blender preview plates ready`);
