/**
 * Preparación reproducible del arte del paquete 05 (Mundo 2 · Nivel 5 —
 * Sendero Encantado II) → public/assets/world2/level5/.
 *
 *   npm run art:level5      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_05/docs/IMPLEMENTACION.md). Sólo arte nuevo: enemigos,
 * terreno y props del bosque se reutilizan del paquete 04 (ya instalado).
 *  - bosses/liria_source: lámina no uniforme; cuadros medidos (columnas con
 *    contenido por franja) y limpiados de halos de color clave.
 *  - tilesets/sendero_tiles_source: sólo piezas sueltas (santuario de viento,
 *    cristal conductor, brasero de la corriente, santuario de Liria, decoración).
 *  - fx: cuatro tiras 6×128 (escudo, reflejo, viento, conductor) → cuadros `<fx>_<n>`.
 *  - backgrounds/sendero_lunar: fondo del nivel y base de las escenas.
 * Las referencias de cinemática (mascotas incorrectas) no se usan: las escenas
 * se componen con el fondo lunar, Liria y las poses de nuestras 7 mascotas.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadRGBA, crop, scaled } from './lib.mjs';
import { cut, normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';

const SRC = 'PATARIA_LEVEL_05/assets';
const OUT = 'public/assets/world2/level5';
const PUBLIC = 'assets/world2/level5';
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');
const identity = (p) => p;

function binarize(img, min = 170) {
  for (let i = 3; i < img.data.length; i += 4) {
    if (img.data[i] < min) img.data[i - 3] = img.data[i - 2] = img.data[i - 1] = img.data[i] = 0;
    else img.data[i] = 255;
  }
  return img;
}

/** Halos de color clave (azul, magenta, verde) en los bordes de las piezas. */
function stripKeyHalo(img, passes = 4) {
  const { width: W, height: H, data } = img;
  const isKey = (r, g, b) => (b > 150 && r < 90 && g < 110) || (r > 170 && b > 170 && g < 110) || (g > 200 && r < 120 && b < 120);
  for (let pass = 0; pass < passes; pass++) {
    const kill = [];
    for (let p = 0; p < W * H; p++) {
      if (!data[p * 4 + 3] || !isKey(data[p * 4], data[p * 4 + 1], data[p * 4 + 2])) continue;
      const x = p % W;
      const edge = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W].some((q) => q < 0 || q >= W * H || !data[q * 4 + 3]);
      if (edge) kill.push(p);
    }
    kill.forEach((p) => { data[p * 4 + 3] = 0; });
  }
  return img;
}

// ─── Liria (cuadros [x, y, w, h] sobre la lámina 1448×1086) ─────────────
const LIRIA = {
  idle_0: [513, 201, 93, 117],
  idle_1: [893, 201, 86, 120],
  glide_0: [216, 345, 125, 127],
  glide_1: [715, 355, 184, 103],
  dive_0: [878, 497, 93, 96],
  dive_1: [1006, 503, 105, 97],
  cast_0: [401, 635, 166, 145],
  cast_1: [596, 635, 173, 134],
  hurt: [192, 795, 153, 123],
  rest: [900, 835, 133, 74],
  defeat: [665, 974, 166, 73],
};
const LIRIA_TARGET = 126; // alto de idle_0 en px de pantalla ≈ 42 px lógicos

// ─── Piezas de la lámina de tiles [x, y, w, h, altoDestino] ─────────────
const PROPS = {
  wind_shrine: [494, 991, 125, 246, 84],
  conductor_crystal: [380, 991, 111, 150, 66],
  wind_vent: [394, 1158, 87, 79, 36],
  liria_shrine: [16, 976, 355, 261, 200],
  lantern_small: [623, 1029, 66, 109, 50],
  moon_banner: [725, 975, 95, 170, 84],
  root_island: [11, 244, 190, 121, 72],
  ancient_tree: [858, 387, 138, 255, 270],
  stepping_stones: [699, 667, 201, 153, 60],
};

const FX_STRIPS = ['shield', 'reflect', 'wind', 'conductor'];

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level5.mjs', zoom: 3, sources: {}, atlases: {}, images: {}, boss: null, objects: {}, notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };

// 1. Liria
{
  const sheet = stripKeyHalo(binarize(await loadRGBA(await track(`${SRC}/bosses/liria_source.png`)), 200));
  const raw = Object.fromEntries(Object.entries(LIRIA).map(([pose, rect]) => [pose, cut(sheet, rect, { clean: identity })]));
  const r = await normalizeImages(raw, 'liria', { target: LIRIA_TARGET, ref: 'idle_0' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· liria: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}

// 2. Objetos: piezas del tileset + tiras de efectos
{
  const entries = [];
  const tiles = stripKeyHalo(binarize(await loadRGBA(await track(`${SRC}/tilesets/sendero_tiles_source.png`))));
  for (const [name, [x, y, w, h, target]] of Object.entries(PROPS)) {
    const piece = cut(tiles, [x, y, w, h], { clean: identity });
    const img = await scaled(piece, target / piece.height);
    entries.push({ name, img });
    manifest.objects[name] = { group: 'props', size: [img.width, img.height] };
  }
  for (const fx of FX_STRIPS) {
    const strip = await loadRGBA(await track(`${SRC}/fx/${fx}.png`));
    for (let i = 0; i < 6; i++) {
      entries.push({ name: `${fx}_${i}`, img: crop(strip, { x: i * 128, y: 0, w: 128, h: 128 }) });
    }
    manifest.objects[fx] = { group: 'fx', frames: 6, size: [128, 128] };
  }
  manifest.atlases.objects = await writeAtlas('objects', entries);
}

// 3. Fondo lunar (1672×941 → ×1.2, algo oscurecido para leer las plataformas)
const BG = await track(`${SRC}/backgrounds/sendero_lunar.png`);
await sharp(BG).resize(2006, 1129, { kernel: 'lanczos3' }).modulate({ brightness: 0.82 })
  .webp({ quality: 88 }).toFile(`${OUT}/bg_lunar.webp`);
manifest.images.bg_lunar = { path: `${PUBLIC}/bg_lunar.webp`, size: [2006, 1129], upscale: 1.2 };

// 4. Escenas (1672×941): fondo lunar + equipo real + Liria
{
  const W = 1672;
  const H = 941;
  const PETS = ['alma', 'zulu', 'lilo', 'paloma', 'jumperWireEstanito', 'manchis', 'poli'];
  const pets = await Promise.all(PETS.map(async (id) => sharp(await track(`public/portal/img/pets/${id}-pose.webp`)).png().toBuffer()));
  const fog = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0.55" stop-color="#0b1020" stop-opacity="0"/><stop offset="0.85" stop-color="#0b1020" stop-opacity="0.75"/>
    <stop offset="1" stop-color="#0b1020" stop-opacity="0.95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const glow = (color, r) => Buffer.from(`<svg width="${r * 2}" height="${r * 2}"><defs><radialGradient id="r"><stop offset="0" stop-color="${color}" stop-opacity="0.65"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${r}" cy="${r}" r="${r}" fill="url(#r)"/></svg>`);

  async function team({ height = 250, y = H - 40, order = PETS.map((_, i) => i), flipFrom = 4 } = {}) {
    const sized = await Promise.all(order.map(async (i, k) => {
      let pipe = sharp(pets[i]).resize({ height, kernel: 'nearest' });
      if (k >= flipFrom) pipe = pipe.flop();
      const buf = await pipe.png().toBuffer();
      const { width } = await sharp(buf).metadata();
      return { buf, width };
    }));
    const step = (W * 0.9) / sized.length;
    return [{ input: fog, top: 0, left: 0 }, ...sized.map(({ buf, width }, k) => ({
      input: buf, top: Math.round(y - height + (k % 2) * 14), left: Math.round(W * 0.05 + step * k + step / 2 - width / 2),
    }))];
  }
  const boss = JSON.parse(await readFile(`${OUT}/boss.json`, 'utf8'));
  const liria = async (frame, height, { flop = false, tint = null } = {}) => {
    const f = boss.frames[`liria_${frame}`].frame;
    let pipe = sharp(`${OUT}/boss.png`).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).resize({ height, kernel: 'nearest' });
    if (flop) pipe = pipe.flop();
    if (tint) pipe = pipe.modulate(tint);
    const buf = await pipe.png().toBuffer();
    return { buf, width: (await sharp(buf).metadata()).width };
  };

  // Entrada: el equipo en el sendero lunar.
  await sharp(BG).modulate({ brightness: 0.9 }).composite(await team()).webp({ quality: 90 }).toFile(`${OUT}/cutscene_07_path.webp`);
  // Antes de Liria: la lechuza atrapada por la tormenta, sobre el sendero oscurecido.
  const angry = await liria('cast_1', 520, { tint: { brightness: 0.9, saturation: 1.2 } });
  await sharp(BG).modulate({ brightness: 0.6, hue: 20 }).composite([
    { input: glow('#7a5cff', 360), top: 60, left: Math.round(W / 2 - 360) },
    { input: angry.buf, top: 150, left: Math.round(W / 2 - angry.width / 2) },
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_08_liria.webp`);
  // Final: Liria purificada junto al equipo; el camino sube hacia el Árbol Ancestral.
  const calm = await liria('idle_0', 300, { flop: true, tint: { brightness: 1.15 } });
  await sharp(BG).flop().modulate({ brightness: 1.0, hue: -10 }).composite([
    ...(await team({ order: [3, 5, 4, 0, 2, 1, 6], flipFrom: 3 })),
    { input: glow('#9ffcff', 230), top: 120, left: Math.round(W / 2 - 230) },
    { input: calm.buf, top: 200, left: Math.round(W / 2 - calm.width / 2) },
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_09_dawn.webp`);
  for (const name of ['cutscene_07_path', 'cutscene_08_liria', 'cutscene_09_dawn']) {
    manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [W, H] };
  }
  manifest.notes.push('references/*_NO_PUBLICAR.png no se usan (mascotas ajenas al juego).');
  manifest.notes.push('Enemigos, terreno y props del bosque se reutilizan de public/assets/world2/level4.');
}

await writeFile(`${OUT}/level5-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
