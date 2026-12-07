/**
 * Preparación reproducible del arte del paquete 03 (Mundo 1 · Nivel 3 —
 * El molino abandonado) → public/assets/world1/level3/.
 *
 *   npm run art:level3      (también lo corre `npm run art`)
 *
 * Fuentes (ver PATARIA_LEVEL_03/ART_INTEGRATION.md):
 *  - originals/enemies.png: 6 especies × 8 poses, RGBA con halos de color
 *    (rojo/magenta/azul) y efectos que cruzan los límites de celda. Se limpia
 *    el alfa, se recortan los bordes de color clave y se conserva por celda la
 *    figura principal y lo que la toca. Celdas medidas a mano (no es una grilla
 *    exacta: ver COLUMNS).
 *  - sections/*_strip.png: recortes de referencia sobre pergamino. Se quita el
 *    fondo por color, se ignoran títulos y etiquetas (sólo la franja de íconos)
 *    y se separan las piezas por componentes.
 *  - cutscenes/*.png: ilustraciones estáticas (se convierten a WebP, sin tocar).
 *  - concepts/*.png: SÓLO referencia. De `fields.png` se usa el cielo y el
 *    horizonte lejano como fondo; nunca las plataformas pintadas.
 *  - reuse/*: idénticos al pack 1 (ya integrados por prepare-art.mjs: el
 *    Espantapájaros usa el atlas `art-boss`).
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import {
  loadRGBA, crop, createImage, blit, components, alphaBounds, resize, scaled, mirror, savePNG,
} from './lib.mjs';
import { normalizeFrames, writeAtlas as writeAtlasTo } from './sheet.mjs';

const SRC = 'PATARIA_LEVEL_03';
const OUT = 'public/assets/world1/level3';
const PUBLIC = 'assets/world1/level3';
const TILE = 48;
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');

// ─── 1. Enemigos ─────────────────────────────────────────────────────────

/** Filas (y0, y1) y cortes de columna medidos sobre originals/enemies.png. */
const ROWS = [[8, 184], [195, 373], [386, 547], [555, 715], [732, 891], [909, 1057]];
const COLUMNS = [0, 200, 378, 553, 735, 915, 1092, 1258, 1448];

/** Especie por fila: nombre de cada una de las 8 poses, alto destino (px de pantalla) y cuadro de referencia. */
const SPECIES = [
  { id: 'armoredSlime', target: 50, ref: 'idle_0', poses: ['idle_0', 'idle_1', 'idle_2', 'telegraph', 'jump', 'land', 'hurt', 'defeat'] },
  { id: 'veteranCrow', target: 50, ref: 'idle_0', poses: ['idle_0', 'idle_1', 'walk', 'fly', 'dive', 'recover', 'hurt', 'defeat'] },
  { id: 'armoredMole', target: 50, ref: 'peek', poses: ['peek', 'idle', 'telegraph', 'hidden', 'emerge', 'attack', 'hurt', 'defeat'] },
  { id: 'strawPuppet', target: 58, ref: 'idle', poses: ['idle', 'walk_0', 'walk_1', 'attack', 'attack_1', 'telegraph', 'hurt', 'defeat'] },
  { id: 'livingGear', target: 52, ref: 'idle_0', poses: ['idle_0', 'idle_1', 'idle_2', 'spin_0', 'spin_1', 'recover', 'hurt', 'defeat'] },
  { id: 'millSpirit', target: 48, ref: 'idle_0', poses: ['idle_0', 'idle_1', 'idle_2', 'telegraph', 'attack', 'idle_3', 'hurt', 'defeat'] },
];

const isKeyColor = (r, g, b) => (r > 170 && g < 90 && b < 90) // halo rojo
  || (r > 160 && b > 160 && g < 90 && Math.abs(r - b) < 70) // halo magenta
  || (b > 170 && r < 90 && g < 90); // halo azul

/**
 * Limpia el alfa: quita el halo semitransparente y, en dos pasadas, los
 * píxeles de color clave que tocan el fondo (el interior del sprite no se toca).
 */
function cleanSheet(img, { alphaMin = 110, passes = 2 } = {}) {
  const { width: W, height: H, data } = img;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < alphaMin) data[i - 3] = data[i - 2] = data[i - 1] = data[i] = 0;
    else data[i] = 255;
  }
  for (let pass = 0; pass < passes; pass++) {
    const kill = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        if (!data[p * 4 + 3] || !isKeyColor(data[p * 4], data[p * 4 + 1], data[p * 4 + 2])) continue;
        const edge = [p - 1, p + 1, p - W, p + W].some((q) => q < 0 || q >= W * H || !data[q * 4 + 3]);
        if (edge) kill.push(p);
      }
    }
    kill.forEach((p) => { data[p * 4 + 3] = 0; });
  }
  return img;
}

/** Celda → figura principal + piezas chicas que la rodean (efectos, polvo). */
function keepMain(piece) {
  const { list, label } = components(piece, { gap: 2 });
  if (!list.length) return piece;
  const main = list.reduce((a, b) => (b.n > a.n ? b : a));
  const pad = 14;
  const keep = new Set(list.filter((c) => c.id === main.id || (c.n >= 12
    && c.x >= main.x - pad && c.x + c.w <= main.x + main.w + pad
    && c.y >= main.y - pad && c.y + c.h <= main.y + main.h + pad)).map((c) => c.id));
  for (let i = 0; i < label.length; i++) if (label[i] >= 0 && !keep.has(label[i])) piece.data[i * 4 + 3] = 0;
  return piece;
}

// ─── 2. Recortes sobre pergamino (armas, efectos, mecanismos) ────────────

/** Quita el pergamino por inundación desde los bordes (color parecido al de la esquina). */
function removeParchment(img, { tolerance = 46 } = {}) {
  const { width: W, height: H, data } = img;
  const ref = [data[0], data[1], data[2]];
  const near = (p) => data[p * 4 + 3] > 0
    && Math.abs(data[p * 4] - ref[0]) + Math.abs(data[p * 4 + 1] - ref[1]) + Math.abs(data[p * 4 + 2] - ref[2]) < tolerance * 1.8
    && data[p * 4] > 150;
  const seen = new Uint8Array(W * H);
  const stack = [];
  const push = (p) => { if (!seen[p] && near(p)) { seen[p] = 1; stack.push(p); } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (stack.length) {
    const p = stack.pop();
    data[p * 4 + 3] = 0;
    const x = p % W;
    if (x > 0) push(p - 1);
    if (x < W - 1) push(p + 1);
    if (p >= W) push(p - W);
    if (p < W * (H - 1)) push(p + W);
  }
  return img;
}

/**
 * Piezas de una franja de íconos: [y0, y1] excluye títulos y etiquetas.
 * Devuelve las `count` piezas más grandes ordenadas de izquierda a derecha.
 */
async function stripPieces(file, { y0, y1, x0 = 0, x1, count, minPixels = 120, gap = 2 }) {
  const full = await loadRGBA(file);
  const band = removeParchment(crop(full, { x: x0, y: y0, w: (x1 ?? full.width) - x0, h: y1 - y0 }));
  const { list, label } = components(band, { gap, minPixels: 1 });
  // Fuera: líneas divisorias (muy finas) y motas.
  const pieces = list.filter((c) => c.n >= minPixels && c.w >= 8 && c.h >= 8 && c.w / c.h < 6 && c.h / c.w < 6)
    .sort((a, b) => b.n - a.n).slice(0, count).sort((a, b) => a.x - b.x);
  return pieces.map((c) => {
    const img = createImage(c.w, c.h);
    for (let y = 0; y < c.h; y++) {
      for (let x = 0; x < c.w; x++) {
        const p = (c.y + y) * band.width + c.x + x;
        if (label[p] !== c.id) continue;
        img.data.set(band.data.subarray(p * 4, p * 4 + 4), (y * c.w + x) * 4);
      }
    }
    return img;
  });
}

async function fitHeight(img, target) {
  const factor = target / img.height;
  return { img: Math.abs(factor - 1) < 0.02 ? img : await scaled(img, factor), factor };
}

// ─── 3. Terreno repetible ───────────────────────────────────────────────

async function terrainTile(file, [x, y, w, h], { opaque = true } = {}) {
  const piece = crop(await loadRGBA(file), { x, y, w, h });
  if (opaque) for (let i = 3; i < piece.data.length; i += 4) piece.data[i] = 255;
  const img = await resize(piece, Math.round((w * TILE) / h), TILE);
  const wide = createImage(img.width * 2, img.height);
  blit(wide, img, 0, 0);
  blit(wide, mirror(img, { h: true }), img.width, 0);
  return { img: wide, factor: TILE / h };
}

// ─── Ejecución ──────────────────────────────────────────────────────────

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level3.mjs', zoom: 3, tilePx: TILE,
  sources: {}, atlases: {}, images: {}, enemies: {}, objects: {}, upscaled: [], notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };

// 1. Enemigos
const sheet = cleanSheet(await loadRGBA(await track(`${SRC}/originals/enemies.png`)));
const enemyEntries = [];
for (const [row, species] of SPECIES.entries()) {
  const [y0, y1] = ROWS[row];
  // Cada celda se limpia por separado; luego se ponen en fila para normalizar pivotes.
  const cells = {};
  species.poses.forEach((pose, col) => {
    const rect = { x: COLUMNS[col], y: y0, w: COLUMNS[col + 1] - COLUMNS[col], h: y1 - y0 };
    const piece = keepMain(crop(sheet, rect));
    const b = alphaBounds(piece);
    cells[pose] = b ? crop(piece, b) : piece;
  });
  const frames = {};
  const strip = createImage(Object.values(cells).reduce((n, c) => n + c.width + 4, 0), Math.max(...Object.values(cells).map((c) => c.height)));
  let x = 0;
  for (const [pose, img] of Object.entries(cells)) {
    blit(strip, img, x, 0);
    frames[pose] = [x, 0, img.width, img.height];
    x += img.width + 4;
  }
  const r = await normalizeFrames(strip, species.id, { frames, target: species.target, ref: species.ref }, { clean: (p) => p });
  enemyEntries.push(...r.entries);
  manifest.enemies[species.id] = r.meta;
  console.log(`· ${species.id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}
manifest.atlases.enemies = await writeAtlas('enemies', enemyEntries);

// 2. Objetos: armas, efectos, mecanismos.
const objectEntries = [];
const addPieces = async (names, pieces, target, group) => {
  for (const [i, name] of names.entries()) {
    if (!pieces[i]) { manifest.notes.push(`Falta pieza ${group}/${name}`); continue; }
    const { img, factor } = await fitHeight(pieces[i], typeof target === 'function' ? target(name) : target);
    if (factor > 1.02) manifest.upscaled.push({ name, factor: +factor.toFixed(3) });
    objectEntries.push({ name, img });
    manifest.objects[name] = { group, size: [img.width, img.height] };
  }
};

const WEAPONS = ['weapon_hammer', 'weapon_daggers', 'weapon_crossbow', 'weapon_shield', 'weapon_sword', 'weapon_orbs', 'weapon_claws'];
await addPieces(WEAPONS, await stripPieces(await track(`${SRC}/sections/weapons_strip.png`), { y0: 24, y1: 88, count: 7 }), 48, 'weapons');

const FX_TOP = ['fx_slash', 'fx_burst', 'fx_magic', 'fx_spark'];
await addPieces(FX_TOP, await stripPieces(await track(`${SRC}/sections/effects_strip.png`), { y0: 24, y1: 80, count: 4 }), 48, 'effects');
const FX_BOTTOM = ['fx_wind', 'fx_leaf_0', 'fx_leaf_1', 'fx_leaf_2', 'fx_leaf_3', 'fx_dust'];
await addPieces(FX_BOTTOM, await stripPieces(`${SRC}/sections/effects_strip.png`, { y0: 82, y1: 132, count: 6, minPixels: 60 }), (n) => (n.startsWith('fx_leaf') ? 18 : 42), 'effects');

const MECHS = ['lever', 'gear_bronze', 'chest', 'key', 'gear_silver', 'door', 'fan', 'hanging_platform'];
await addPieces(MECHS, await stripPieces(await track(`${SRC}/sections/mechanisms_strip.png`), { y0: 4, y1: 93, count: 8 }),
  (n) => ({ door: 96, hanging_platform: 72, fan: 72, lever: 42, chest: 40, key: 36 }[n] ?? 40), 'mechanisms');
// Esmeralda de la Vida: el paquete no trae una gema verde. Se deriva de la gema
// violeta del paquete 02 rotando el tono (mismo dibujo, color de esmeralda).
{
  const l2 = JSON.parse(await readFile('public/assets/world1/level2/objects.json', 'utf8'));
  const f = l2.frames.gem.frame;
  const { data, info } = await sharp(await track('public/assets/world1/level2/objects.png'))
    .extract({ left: f.x, top: f.y, width: f.w, height: f.h })
    .modulate({ hue: 225, saturation: 1.05 })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const img = { data: new Uint8Array(data), width: info.width, height: info.height };
  objectEntries.push({ name: 'emerald', img });
  manifest.objects.emerald = { group: 'collectibles', size: [img.width, img.height], derivedFrom: 'level2/objects.png#gem (hue +225°)' };
}
manifest.atlases.objects = await writeAtlas('objects', objectEntries);

// 3. Terreno repetible (franja de terreno): ladrillo violeta (catacumbas/torre) y placa de engranajes (interior).
const TERRAIN = {
  terrain_purple_brick: [198, 16, 64, 42],
  terrain_gear_plate: [357, 73, 45, 32],
};
await track(`${SRC}/sections/terrain_strip.png`);
for (const [name, rect] of Object.entries(TERRAIN)) {
  const { img, factor } = await terrainTile(`${SRC}/sections/terrain_strip.png`, rect);
  if (factor > 1.02) manifest.upscaled.push({ name, factor: +factor.toFixed(3) });
  await savePNG(img, `${OUT}/${name}.png`);
  manifest.images[name] = { path: `${PUBLIC}/${name}.png`, size: [img.width, img.height] };
}

// 4. Ilustraciones de historia (estáticas) → WebP, resolución nativa.
for (const name of ['01_gardens_to_mill', '02_mill_entrance', '03_victory']) {
  const file = await track(`${SRC}/cutscenes/${name}.png`);
  const { width, height } = await sharp(file).metadata();
  await sharp(file).webp({ quality: 90 }).toFile(`${OUT}/cutscene_${name}.webp`);
  manifest.images[`cutscene_${name}`] = { path: `${PUBLIC}/cutscene_${name}.webp`, size: [width, height] };
}
manifest.notes.push('Ilustraciones 1672×941: en 1920×1080 se muestran a ×1,15 (cubren la pantalla; leve suavizado).');

// 5. Fondos lejanos recortados de los conceptos (sólo cielo / horizonte / muros lejanos, sin plataformas).
const BACKDROPS = {
  // Campos: cielo, sol y molino lejano (franja superior).
  bg_mill_fields: { file: 'concepts/fields.png', rect: [0, 0, 1672, 470], scale: 1.6 },
  // Interior: muro del fondo con ventanas y engranajes (franja superior, sin pisos).
  bg_mill_interior: { file: 'concepts/mill_interior.png', rect: [0, 0, 1672, 300], scale: 1.2, darken: 0.55 },
  // Catacumbas: bóvedas lejanas (mitad izquierda, franja superior).
  bg_catacombs: { file: 'concepts/catacombs_tower.png', rect: [0, 0, 760, 300], scale: 1.6, darken: 0.5 },
};
for (const [name, { file, rect: [x, y, w, h], scale, darken }] of Object.entries(BACKDROPS)) {
  const src = await track(`${SRC}/${file}`);
  let pipe = sharp(src).extract({ left: x, top: y, width: w, height: h }).resize(Math.round(w * scale), Math.round(h * scale), { kernel: 'lanczos3' });
  if (darken) pipe = pipe.modulate({ brightness: darken, saturation: 0.8 });
  await pipe.webp({ quality: 88 }).toFile(`${OUT}/${name}.webp`);
  manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [Math.round(w * scale), Math.round(h * scale)], upscale: scale };
  if (scale > 1) manifest.upscaled.push({ name, factor: scale });
}

await writeFile(`${OUT}/level3-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT, `(${manifest.upscaled.length} piezas agrandadas, ${manifest.notes.length} notas)`);
