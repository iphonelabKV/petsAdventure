/**
 * Recompresión SIN PÉRDIDA de los PNG del juego (public/assets).
 *
 *   node scripts/art/optimize-png.mjs [--dry]
 *
 * Reescribe cada PNG con zlib 9 + filtrado adaptativo, sin paleta. Sólo
 * reemplaza el archivo si (a) queda más chico y (b) los píxeles RGBA
 * decodificados son idénticos byte a byte. Nunca cuantiza colores.
 */
import sharp from 'sharp';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = 'public/assets';
const dry = process.argv.includes('--dry');

async function* pngs(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* pngs(p);
    else if (e.name.endsWith('.png')) yield p;
  }
}

const raw = (buf) => sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

let before = 0;
let after = 0;
let changed = 0;
for await (const file of pngs(ROOT)) {
  const src = await readFile(file);
  const out = await sharp(src).png({ compressionLevel: 9, adaptiveFiltering: true, palette: false }).toBuffer();
  before += src.length;
  if (out.length >= src.length) { after += src.length; continue; }
  const [a, b] = await Promise.all([raw(src), raw(out)]);
  const same = a.info.width === b.info.width && a.info.height === b.info.height && a.data.equals(b.data);
  if (!same) { console.warn(`píxeles distintos, se conserva: ${file}`); after += src.length; continue; }
  after += out.length;
  changed += 1;
  if (!dry) await writeFile(file, out);
}
const mb = (n) => (n / 1048576).toFixed(2);
console.log(`${changed} PNG recomprimidos · ${mb(before)} → ${mb(after)} MB${dry ? ' (simulación)' : ''}`);
