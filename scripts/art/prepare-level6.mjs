/**
 * Preparación reproducible del arte del paquete 06 (Mundo 2 · Nivel 6 —
 * El Árbol Ancestral) → public/assets/world2/level6/.
 *
 *   npm run art:level6      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_06/docs/IMPLEMENTACION.md). Las láminas de revisión
 * (`frames_review`) son RGB con damero DIBUJADO: se quita por inundación desde
 * los bordes (removeBoardBackground) y se recorta cada pieza por su componente
 * (rectángulos medidos con lib.components sobre la lámina limpia).
 *  - enemies.png: 6 especies × 4 poses (no son ciclos completos).
 *  - boss.png: 6 estados ilustrados del Guardián de las Raíces.
 *  - terrain / terrain_alt: núcleo de vitalidad, puerta, semilla, fragmento y decoración.
 *  - fx: seis tiras RGBA 6×128 → cuadros `<fx>_<n>`.
 *  - backgrounds: recortes panorámicos (no Full HD): se agrandan sin deformar.
 * No se usan `assets/source` (láminas originales) ni `references/` (póster con
 * datos incorrectos): no se copian al repositorio ni a dist.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadRGBA, crop, scaled, removeBoardBackground, removeEnclosedBackground } from './lib.mjs';
import { cut, normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';

const SRC = 'PATARIA_LEVEL_06/assets';
const OUT = 'public/assets/world2/level6';
const PUBLIC = 'assets/world2/level6';
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');
const identity = (p) => p;
const pad = ([x, y, w, h], p = 4) => [Math.max(0, x - p), Math.max(0, y - p), w + 2 * p, h + 2 * p];

// ─── Enemigos: [x, y, w, h] por pose (lámina 623×626) ───────────────────
const SPECIES = [
  { id: 'corruptedRoot', poses: ['idle', 'walk', 'telegraph', 'attack'], target: 50,
    rects: [[24, 8, 128, 84], [169, 8, 122, 83], [312, 11, 127, 79], [456, 8, 128, 82]] },
  { id: 'sleepShroom', poses: ['idle_0', 'idle_1', 'telegraph', 'attack'], target: 48,
    rects: [[40, 111, 97, 78], [180, 109, 97, 79], [318, 108, 106, 80], [458, 107, 148, 80]], keepAll: true },
  { id: 'runeBeetle', poses: ['idle', 'walk', 'telegraph', 'attack'], target: 42,
    rects: [[35, 211, 104, 65], [174, 210, 105, 66], [314, 203, 111, 73], [453, 200, 118, 76]], keepAll: true },
  { id: 'vineTrap', poses: ['idle', 'telegraph', 'attack_0', 'attack'], target: 54,
    rects: [[33, 293, 103, 86], [170, 291, 106, 88], [309, 291, 110, 88], [449, 288, 121, 90]], keepAll: true },
  { id: 'forestSpirit', poses: ['idle_0', 'idle_1', 'telegraph', 'attack'], target: 44, ref: 'idle_0',
    rects: [[67, 392, 57, 79], [199, 392, 58, 79], [322, 392, 71, 79], [439, 392, 123, 78]], keepAll: true },
  { id: 'treeGuard', poses: ['idle', 'telegraph', 'walk', 'attack'], target: 72,
    rects: [[28, 486, 113, 111], [166, 485, 120, 112], [302, 499, 121, 100], [437, 486, 167, 113]], keepAll: true },
];

// ─── Guardián de las Raíces: 6 estados (lámina 890×626) ─────────────────
const GUARDIAN = {
  idle: [21, 13, 273, 253],
  attack: [312, 8, 273, 258],
  slam: [578, 31, 297, 238],
  cast: [12, 307, 327, 277],
  hurt: [306, 311, 291, 269],
  purified: [593, 330, 293, 250],
};
const GUARDIAN_TARGET = 190; // alto de idle en px de pantalla ≈ 63 px lógicos

// ─── Objetos y decoración [lámina, x, y, w, h, altoDestino] ─────────────
const PIECES = {
  vitality_core: ['terrain', 286, 73, 238, 144, 96],
  ancient_seed: ['terrain_alt', 330, 274, 68, 62, 40],
  balance_fragment: ['terrain', 22, 289, 74, 79, 50],
  tree_door: ['terrain_alt', 0, 244, 206, 152, 200],
  crystal_blue: ['terrain', 12, 196, 79, 82, 56],
  roots_arch: ['terrain', 7, 88, 168, 98, 96],
  tree_stump: ['terrain', 182, 115, 125, 63, 60],
  hanging_vines: ['terrain', 485, 93, 136, 89, 80],
  rune_pillar: ['terrain', 700, 88, 50, 119, 84],
  rune_stone: ['terrain', 176, 203, 84, 70, 50],
  mossy_rock: ['terrain', 274, 232, 83, 43, 34],
  shroom_purple: ['terrain', 370, 224, 90, 75, 56],
  flower_blue: ['terrain', 471, 231, 58, 53, 36],
  flower_purple: ['terrain', 650, 196, 88, 74, 48],
  thorn_vine: ['terrain', 128, 292, 251, 72, 50],
  rope_bridge: ['terrain', 448, 290, 274, 78, 56],
  twisted_tree: ['terrain_alt', 388, 84, 93, 91, 110],
  tree_trunk: ['terrain_alt', 491, 91, 79, 84, 100],
  root_branch: ['terrain_alt', 2, 108, 233, 67, 70],
  ferns_teal: ['terrain_alt', 7, 184, 79, 52, 36],
  crystal_rock: ['terrain_alt', 640, 164, 114, 84, 60],
};

const FX_STRIPS = { shockwave: 'shockwave', corruption_orb: 'corruption_orb', root_warning: 'root_warning', purify: 'purify', core_pulse: 'core_pulse', root_strike: 'root_strike' };

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level6.mjs', zoom: 3, sources: {}, atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };
/** Damero dibujado: primero desde los bordes; después los bolsillos encerrados (huecos entre raíces). */
const board = async (name) => removeEnclosedBackground(
  removeBoardBackground(await loadRGBA(await track(`${SRC}/frames_review/${name}.png`))),
  { minLight: 205, maxSat: 12, minPixels: 40 },
);

// 1. Enemigos
{
  const sheet = await board('enemies');
  const entries = [];
  for (const sp of SPECIES) {
    const raw = {};
    sp.poses.forEach((pose, i) => { raw[pose] = cut(sheet, pad(sp.rects[i]), { clean: identity, keepAll: sp.keepAll }); });
    const r = await normalizeImages(raw, sp.id, { target: sp.target, ref: sp.ref ?? sp.poses[0] });
    entries.push(...r.entries);
    manifest.enemies[sp.id] = r.meta;
    console.log(`· ${sp.id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
  }
  manifest.atlases.enemies = await writeAtlas('enemies', entries);
}

// 2. Guardián de las Raíces
{
  const sheet = await board('boss');
  const raw = Object.fromEntries(Object.entries(GUARDIAN).map(([pose, rect]) => [pose, cut(sheet, pad(rect, 0), { clean: identity, keepAll: true })]));
  const r = await normalizeImages(raw, 'guardian', { target: GUARDIAN_TARGET, ref: 'idle' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· guardian: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}

// 3. Objetos, decoración y efectos
{
  const sheets = { terrain: await board('terrain'), terrain_alt: await board('terrain_alt') };
  const entries = [];
  for (const [name, [sheet, x, y, w, h, target]] of Object.entries(PIECES)) {
    const piece = cut(sheets[sheet], pad([x, y, w, h], 3), { clean: identity, keepAll: true });
    const img = await scaled(piece, target / piece.height);
    entries.push({ name, img });
    manifest.objects[name] = { group: 'props', size: [img.width, img.height] };
  }
  for (const [name, file] of Object.entries(FX_STRIPS)) {
    const strip = await loadRGBA(await track(`${SRC}/fx/${file}.png`));
    for (let i = 0; i < 6; i++) entries.push({ name: `${name}_${i}`, img: crop(strip, { x: i * 128, y: 0, w: 128, h: 128 }) });
    manifest.objects[name] = { group: 'fx', frames: 6, size: [128, 128] };
  }
  manifest.atlases.objects = await writeAtlas('objects', entries);
}

// 4. Fondos (recortes; se agrandan conservando la proporción)
const RAICES = await track(`${SRC}/backgrounds/raices.png`);
const CORAZON = await track(`${SRC}/backgrounds/corazon.png`);
const ARENA = await track(`${SRC}/backgrounds/arena.png`);
await sharp(RAICES).resize(1932, 1028, { kernel: 'lanczos3' }).modulate({ brightness: 0.8 }).webp({ quality: 86 }).toFile(`${OUT}/bg_roots.webp`);
await sharp(ARENA).resize(3456, 866, { kernel: 'lanczos3' }).modulate({ brightness: 0.72 }).webp({ quality: 86 }).toFile(`${OUT}/bg_heart.webp`);
manifest.images.bg_roots = { path: `${PUBLIC}/bg_roots.webp`, size: [1932, 1028], upscale: 2.55 };
manifest.images.bg_heart = { path: `${PUBLIC}/bg_heart.webp`, size: [3456, 866], upscale: 2.25 };
manifest.notes.push('Fondos: recortes de baja resolución agrandados ×2,25–2,55 (sin deformar); conviene reemplazarlos por capas nativas.');

// 5. Escenas (1672×941): fondos del árbol + equipo real + Guardián
{
  const W = 1672;
  const H = 941;
  const PETS = ['alma', 'zulu', 'lilo', 'paloma', 'jumperWireEstanito', 'manchis', 'poli'];
  const pets = await Promise.all(PETS.map(async (id) => sharp(await track(`public/portal/img/pets/${id}-pose.webp`)).png().toBuffer()));
  const fog = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0.55" stop-color="#0b1020" stop-opacity="0"/><stop offset="0.85" stop-color="#0b1020" stop-opacity="0.75"/>
    <stop offset="1" stop-color="#0b1020" stop-opacity="0.95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const glow = (color, r) => Buffer.from(`<svg width="${r * 2}" height="${r * 2}"><defs><radialGradient id="r"><stop offset="0" stop-color="${color}" stop-opacity="0.6"/>
    <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${r}" cy="${r}" r="${r}" fill="url(#r)"/></svg>`);
  async function team({ height = 250, y = H - 40, order = PETS.map((_, i) => i), flipFrom = 4 } = {}) {
    const sized = await Promise.all(order.map(async (i, k) => {
      let pipe = sharp(pets[i]).resize({ height, kernel: 'nearest' });
      if (k >= flipFrom) pipe = pipe.flop();
      const buf = await pipe.png().toBuffer();
      return { buf, width: (await sharp(buf).metadata()).width };
    }));
    const step = (W * 0.9) / sized.length;
    return [{ input: fog, top: 0, left: 0 }, ...sized.map(({ buf, width }, k) => ({
      input: buf, top: Math.round(y - height + (k % 2) * 14), left: Math.round(W * 0.05 + step * k + step / 2 - width / 2),
    }))];
  }
  const boss = JSON.parse(await readFile(`${OUT}/boss.json`, 'utf8'));
  const guardian = async (frame, height, { tint = null } = {}) => {
    const f = boss.frames[`guardian_${frame}`].frame;
    let pipe = sharp(`${OUT}/boss.png`).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).resize({ height, kernel: 'nearest' });
    if (tint) pipe = pipe.modulate(tint);
    const buf = await pipe.png().toBuffer();
    return { buf, width: (await sharp(buf).metadata()).width };
  };
  const bg = (file) => sharp(file).resize(W, H, { fit: 'cover', kernel: 'lanczos3' });

  // Entrada: el equipo entre las raíces enfermas.
  const roots = await bg(RAICES).modulate({ brightness: 0.85 }).png().toBuffer();
  await sharp(roots).composite(await team()).webp({ quality: 90 }).toFile(`${OUT}/cutscene_10_roots.webp`);
  // Antes del jefe: el Guardián corrompido en el corazón del árbol.
  const angry = await guardian('cast', 640, { tint: { brightness: 0.85, saturation: 1.2 } });
  const heart = await bg(CORAZON).modulate({ brightness: 0.55, hue: 25 }).png().toBuffer();
  await sharp(heart).composite([
    { input: glow('#a05cff', 380), top: 60, left: Math.round(W / 2 - 380) },
    { input: angry.buf, top: 150, left: Math.round(W / 2 - angry.width / 2) },
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_11_guardian.webp`);
  // Final: el Guardián purificado junto al equipo.
  const calm = await guardian('purified', 380, { tint: { brightness: 1.1 } });
  const dawn = await bg(CORAZON).modulate({ brightness: 1.0 }).png().toBuffer();
  await sharp(dawn).composite([
    { input: glow('#9ffcff', 300), top: 40, left: Math.round(W / 2 - 300) },
    { input: calm.buf, top: 110, left: Math.round(W / 2 - calm.width / 2) },
    ...(await team({ height: 220, order: [3, 5, 4, 0, 2, 1, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_12_balance.webp`);
  for (const name of ['cutscene_10_roots', 'cutscene_11_guardian', 'cutscene_12_balance']) {
    manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [W, H] };
  }
  manifest.notes.push('references/concepto_NO_PUBLICAR.png y assets/source no se usan ni se publican.');
}

await writeFile(`${OUT}/level6-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
