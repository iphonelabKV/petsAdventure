/**
 * Preparación reproducible del arte del paquete 09 (Mundo 3 · Nivel 9 —
 * El Faro del Equilibrio) → public/assets/world3/level9/.
 *
 *   npm run art:level9      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_09/README.md):
 *  - enemies/*.png, boss/leviathor_<0..5>.png y cutscene/purificacion.png:
 *    recortes sin fondo que genera UNA vez scripts/art/extract-level9-sprites.mjs
 *    desde `references/` (el paquete sólo trae criaturas con fondo). Una pose
 *    por especie; los cuadros de paso/nado, aviso y ataque se generan
 *    deformándola (scripts/art/procAnim.mjs). Leviathor: seis cabezas reales
 *    (boca cerrada → rugido) + nado generado; el color de cada fase lo pone el
 *    juego con un tinte (datos `phaseTints`), sin cuadros extra.
 *  - fx/*.png: diez tiras RGBA 6×128 → cuadros `<fx>_<n>`.
 *  - ui/*.png: cuatro íconos 64×64 (núcleo, fragmento, espejo, sello).
 *  - backgrounds/faro.png (1672×941): fondo del faro.
 *  - Terreno: tiles de costa (07) y arrecife (08) (tema `lighthouse` sobre `reef`).
 * `references/` (láminas y recortes con fondo) no se copia al repositorio ni a dist.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadRGBA, crop, mirror, scaled } from './lib.mjs';
import { normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';
import { walk, swim, lean } from './procAnim.mjs';
import { CUT_W, CUT_H, loadPets, team, glow } from './cutsceneKit.mjs';

const SRC = 'PATARIA_LEVEL_09/assets';
const OUT = 'public/assets/world3/level9';
const PUBLIC = 'assets/world3/level9';
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');

// Especie ← recorte; `target`: alto en px de pantalla (zoom 3); `flip`: el recorte mira a la izquierda.
const SPECIES = [
  { id: 'abyssalManta', target: 42, gait: 'swim', flip: true },
  { id: 'coralSnail', target: 40, gait: 'swim', flip: true },
  { id: 'spectralCorsair', target: 66, gait: 'walk', flip: true },
  { id: 'lionfish', target: 40, gait: 'swim', flip: true },
  { id: 'nauticalOrb', target: 44, gait: 'swim' },
  { id: 'tideGolem', target: 78, gait: 'walk' },
];
const LEVIATHOR_TARGET = 204; // ≈ 68 px lógicos
const FX = ['barrier', 'beam', 'core', 'heal', 'lightning', 'purify', 'revive', 'splash', 'warning', 'wave'];
const ICONS = ['core', 'fragment', 'mirror', 'seal'];
const MOVE_FRAMES = 4;

/** Pose → cuadros animados: idle, move_0..3, telegraph (atrás), attack (adelante). */
function animatedPoses(img, gait) {
  const step = gait === 'walk' ? walk : swim;
  const poses = { idle: img };
  for (let i = 0; i < MOVE_FRAMES; i++) poses[`move_${i}`] = step(img, i, MOVE_FRAMES);
  poses.telegraph = lean(img, -0.12);
  poses.attack = lean(img, 0.16);
  return poses;
}

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level9.mjs', zoom: 3, sources: {}, atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };
const loadPose = async (file, flip = false) => {
  const img = await loadRGBA(await track(file));
  return flip ? mirror(img, { h: true }) : img;
};

// 1. Enemigos
{
  const entries = [];
  for (const sp of SPECIES) {
    const r = await normalizeImages(animatedPoses(await loadPose(`${SRC}/enemies/${sp.id}.png`, sp.flip), sp.gait), sp.id, { target: sp.target, ref: 'idle' });
    entries.push(...r.entries);
    manifest.enemies[sp.id] = r.meta;
    console.log(`· ${sp.id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
  }
  manifest.atlases.enemies = await writeAtlas('enemies', entries);
}

// 2. Leviathor: cabezas reales (agrandadas ×2 al vecino más cercano antes de normalizar).
{
  const heads = [];
  for (let i = 0; i < 6; i++) heads.push(await scaled(await loadPose(`${SRC}/boss/leviathor_${i}.png`, true), 2, { kernel: 'nearest' }));
  const raw = { idle: heads[0], idle_b: heads[1], roar_0: heads[2], roar_1: heads[3], roar_2: heads[4], attack: heads[5] };
  for (let i = 0; i < MOVE_FRAMES; i++) raw[`move_${i}`] = swim(heads[1], i, MOVE_FRAMES);
  const r = await normalizeImages(raw, 'leviathor', { target: LEVIATHOR_TARGET, ref: 'idle' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· leviathor: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}

// 3. Efectos e íconos
{
  const entries = [];
  for (const name of FX) {
    const strip = await loadRGBA(await track(`${SRC}/fx/${name}.png`));
    for (let i = 0; i < 6; i++) entries.push({ name: `${name}_${i}`, img: crop(strip, { x: i * 128, y: 0, w: 128, h: 128 }) });
    manifest.objects[name] = { group: 'fx', frames: 6, size: [128, 128] };
  }
  for (const name of ICONS) {
    entries.push({ name: `icon_${name}`, img: await loadRGBA(await track(`${SRC}/ui/${name}.png`)) });
    manifest.objects[`icon_${name}`] = { group: 'icon', size: [64, 64] };
  }
  manifest.atlases.objects = await writeAtlas('objects', entries);
}

manifest.notes.push('Terreno: tiles de costa (07) y arrecife (08) con el tema lighthouse. Pendiente: tiles nativos del faro.');

// 4. Fondo (1672×941 → ×1,155 sin deformar)
const FARO = await track(`${SRC}/backgrounds/faro.png`);
await sharp(FARO).resize(1932, 1087, { kernel: 'lanczos3' }).modulate({ brightness: 0.82 }).webp({ quality: 86 }).toFile(`${OUT}/bg_lighthouse.webp`);
manifest.images.bg_lighthouse = { path: `${PUBLIC}/bg_lighthouse.webp`, size: [1932, 1087], upscale: 1.155 };
manifest.notes.push('Las seis zonas usan el mismo fondo teñido (backdrops): el paquete sólo trae un fondo.');

// 5. Escenas: fondo del faro, retratos verdaderos y Leviathor (cabeza real).
{
  const pets = await loadPets(track);
  /** Máscara: 'v' funde el borde inferior; 'oval' funde todos los bordes. */
  const fade = (w, h, kind) => Buffer.from(kind === 'v'
    ? `<svg width="${w}" height="${h}"><defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0.55" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#m)"/></svg>`
    : `<svg width="${w}" height="${h}"><defs><radialGradient id="m" cx="0.5" cy="0.5" r="0.5"><stop offset="0.62" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="url(#m)"/></svg>`);
  const bg = (mod) => sharp(FARO).resize(CUT_W, CUT_H, { fit: 'cover', kernel: 'lanczos3' }).modulate(mod).png().toBuffer();
  const head = async (i, height, mod = null) => {
    let pipe = sharp(await track(`${SRC}/boss/leviathor_${i}.png`)).flop().resize({ height, kernel: 'nearest' });
    if (mod) pipe = pipe.modulate(mod);
    const raw = await pipe.png().toBuffer();
    const { width, height: h } = await sharp(raw).metadata();
    // El cuello se funde con el mar (sin corte recto).
    const buf = await sharp(raw).composite([{ input: fade(width, h, 'v'), blend: 'dest-in' }]).png().toBuffer();
    return { buf, width };
  };
  // Entrada: el faro apagado en la tormenta.
  await sharp(await bg({ brightness: 0.62, saturation: 0.9 })).composite(await team(pets, { order: [3, 1, 4, 2, 0, 5, 6], flipFrom: 9 }))
    .webp({ quality: 90 }).toFile(`${OUT}/cutscene_19_storm.webp`);
  // Observatorio: Manchis al centro, luz del espejo.
  await sharp(await bg({ brightness: 0.5, saturation: 0.85 })).composite([
    { input: glow('#fff1b0', 340), top: 30, left: Math.round(CUT_W / 2 - 340) },
    ...(await team(pets, { height: 240, order: [4, 1, 3, 5, 2, 0, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_20_observatory.webp`);
  // Antes del jefe: Leviathor emerge.
  const roar = await head(5, 470, { brightness: 0.95, saturation: 1.1 });
  await sharp(await bg({ brightness: 0.45, saturation: 1.1, hue: -10 })).composite([
    { input: glow('#b06bff', 380, 0.5), top: 20, left: Math.round(CUT_W * 0.62 - 380) },
    { input: roar.buf, top: 40, left: Math.round(CUT_W * 0.62 - roar.width / 2) },
    ...(await team(pets, { height: 220, order: [5, 2, 1, 3, 4, 0, 6], flipFrom: 9 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_21_leviathor.webp`);
  // Final: la purificación (ilustración del paquete) sobre el faro encendido.
  const purRaw = await sharp(await track(`${SRC}/cutscene/purificacion.png`)).resize({ height: 640, kernel: 'lanczos3' }).png().toBuffer();
  const purW = (await sharp(purRaw).metadata()).width;
  const pur = await sharp(purRaw).composite([{ input: fade(purW, 640, 'oval'), blend: 'dest-in' }]).png().toBuffer();
  await sharp(await bg({ brightness: 1.05, saturation: 1.05 })).composite([
    { input: glow('#fff6c8', 420), top: 0, left: Math.round(CUT_W / 2 - 420) },
    { input: pur, top: 10, left: Math.round(CUT_W / 2 - purW / 2) },
    ...(await team(pets, { height: 210, order: [5, 1, 4, 3, 2, 0, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_22_purification.webp`);
  for (const name of ['cutscene_19_storm', 'cutscene_20_observatory', 'cutscene_21_leviathor', 'cutscene_22_purification']) {
    manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [CUT_W, CUT_H] };
  }
}

await writeFile(`${OUT}/level9-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
