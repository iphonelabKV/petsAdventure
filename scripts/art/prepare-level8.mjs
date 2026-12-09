/**
 * Preparación reproducible del arte del paquete 08 (Mundo 3 · Nivel 8 —
 * Arrecifes Profundos) → public/assets/world3/level8/.
 *
 *   npm run art:level8      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_08/README.md):
 *  - enemies/*.png y boss/abyssara*.png: recortes sin fondo ni rótulo que
 *    genera UNA vez scripts/art/extract-level8-sprites.mjs a partir del póster
 *    conceptual (el paquete sólo trae referencias con fondo). Una pose por
 *    especie; los cuadros de paso/nado y de ataque se generan deformando esa
 *    pose (scripts/art/procAnim.mjs): `move_0..3`, `telegraph`, `attack`.
 *  - fx/*.png: ocho tiras RGBA 6×128 → cuadros `<fx>_<n>`.
 *  - ui/*.png: cuatro íconos 128×128 (aire, llave del faro, sello, válvula).
 *  - backgrounds/ciudad.png (1672×941): fondo de la ciudad sumergida.
 *  - Terreno: reutiliza los tiles del nivel 7 (tema `reef` sobre `coast`).
 * `references/` (pósteres y recortes) no se copia al repositorio ni a dist.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadRGBA, crop } from './lib.mjs';
import { normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';
import { walk, swim, lean } from './procAnim.mjs';

const SRC = 'PATARIA_LEVEL_08/assets';
const OUT = 'public/assets/world3/level8';
const PUBLIC = 'assets/world3/level8';
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');

// Especie del juego ← recorte; `target`: alto en px de pantalla (zoom 3);
// `flip`: el recorte mira a la izquierda y el juego espera arte mirando a la derecha.
const SPECIES = [
  { id: 'electricEel', target: 42, gait: 'swim' },
  { id: 'armoredSeahorse', target: 50, gait: 'swim', flip: true },
  { id: 'abyssalOctopus', target: 48, gait: 'walk' },
  { id: 'lanternFish', target: 40, gait: 'swim', flip: true },
  { id: 'atlanteanSentinel', target: 62, gait: 'walk' },
  { id: 'ghostShark', target: 48, gait: 'swim', flip: true },
];
const ABYSSARA = { idle: 'abyssara', rage: 'abyssara_rage' };
const MOVE_FRAMES = 4;
function mirror(img) {
  const out = { width: img.width, height: img.height, data: new Uint8Array(img.data.length) };
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const s = (y * img.width + x) * 4;
    const d = (y * img.width + (img.width - 1 - x)) * 4;
    for (let c = 0; c < 4; c++) out.data[d + c] = img.data[s + c];
  }
  return out;
}
/** Pose → cuadros animados: idle, move_0..3, telegraph (atrás), attack (adelante). */
function animatedPoses(img, gait) {
  const step = gait === 'walk' ? walk : swim;
  const poses = { idle: img };
  for (let i = 0; i < MOVE_FRAMES; i++) poses[`move_${i}`] = step(img, i, MOVE_FRAMES);
  poses.telegraph = lean(img, -0.12);
  poses.attack = lean(img, 0.16);
  return poses;
}
const ABYSSARA_TARGET = 186; // ≈ 62 px lógicos
const FX = ['bubbles', 'current', 'dash', 'parry', 'pressure_warning', 'seal_pulse', 'slash', 'tail_warning'];
const ICONS = ['air', 'lighthouse_key', 'seal', 'valve'];

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level8.mjs', zoom: 3, sources: {}, atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };
const loadPose = async (file) => loadRGBA(await track(file));

// 1. Enemigos (una pose por especie)
{
  const entries = [];
  for (const sp of SPECIES) {
    const r = await normalizeImages(animatedPoses(sp.flip ? mirror(await loadPose(`${SRC}/enemies/${sp.id}.png`)) : await loadPose(`${SRC}/enemies/${sp.id}.png`), sp.gait), sp.id, { target: sp.target, ref: 'idle' });
    entries.push(...r.entries);
    manifest.enemies[sp.id] = r.meta;
    console.log(`· ${sp.id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
  }
  manifest.atlases.enemies = await writeAtlas('enemies', entries);
}

// 2. Abyssara (nado move_0..3; furia de la fase 2 con otro color, rage_0..3)
{
  const raw = {};
  for (const [name, file] of Object.entries(ABYSSARA)) raw[name] = await loadPose(`${SRC}/boss/${file}.png`);
  Object.assign(raw, Object.fromEntries(Object.entries(animatedPoses(raw.idle, 'swim')).filter(([k]) => k !== 'idle')));
  for (let i = 0; i < MOVE_FRAMES; i++) raw[`rage_${i}`] = swim(raw.rage, i, MOVE_FRAMES);
  const r = await normalizeImages(raw, 'abyssara', { target: ABYSSARA_TARGET, ref: 'idle' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· abyssara: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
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
    entries.push({ name, img: await loadRGBA(await track(`${SRC}/ui/${name}.png`)) });
    manifest.objects[name] = { group: 'icon', size: [128, 128] };
  }
  manifest.atlases.objects = await writeAtlas('objects', entries);
}

manifest.notes.push('Terreno: tiles de costa del nivel 7 (tema reef). Pendiente: tiles nativos submarinos.');

// 5. Fondo (arte original 1672×941; se agranda ×1,155 sin deformar)
const COSTA = await track(`${SRC}/backgrounds/ciudad.png`);
await sharp(COSTA).resize(1932, 1087, { kernel: 'lanczos3' }).modulate({ brightness: 0.78 }).webp({ quality: 86 }).toFile(`${OUT}/bg_reef.webp`);
manifest.images.bg_reef = { path: `${PUBLIC}/bg_reef.webp`, size: [1932, 1087], upscale: 1.155 };
manifest.notes.push('Coral, presión, abismo y palacio usan el mismo fondo teñido por zona (backdrops): el paquete sólo trae un fondo.');

// 6. Escenas (1672×941): sólo fondo sin texto + retratos verdaderos (pose del juego).
{
  const W = 1672;
  const H = 941;
  const PETS = ['alma', 'zulu', 'lilo', 'paloma', 'jumperWireEstanito', 'manchis', 'poli'];
  const pets = await Promise.all(PETS.map(async (id) => sharp(await track(`public/portal/img/pets/${id}-pose.webp`)).png().toBuffer()));
  const fog = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0.55" stop-color="#06101e" stop-opacity="0"/><stop offset="0.85" stop-color="#06101e" stop-opacity="0.75"/>
    <stop offset="1" stop-color="#06101e" stop-opacity="0.95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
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
  const bossPose = async (frame, height, tint = null) => {
    const f = boss.frames[`abyssara_${frame}`].frame;
    let pipe = sharp(`${OUT}/boss.png`).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).resize({ height, kernel: 'nearest' });
    if (tint) pipe = pipe.modulate(tint);
    const buf = await pipe.png().toBuffer();
    return { buf, width: (await sharp(buf).metadata()).width };
  };
  const bg = (mod) => sharp(COSTA).resize(W, H, { fit: 'cover', kernel: 'lanczos3' }).modulate(mod).png().toBuffer();

  // Entrada: Lilo al frente, Zulu con el prisma (ciudad sumergida).
  await sharp(await bg({ brightness: 0.9 })).composite(await team({ order: [2, 1, 3, 4, 0, 5, 6], flipFrom: 9 })).webp({ quality: 90 }).toFile(`${OUT}/cutscene_16_city.webp`);
  // El archivo: la ciudad en penumbra, luz del archivo y el equipo.
  await sharp(await bg({ brightness: 0.5, saturation: 0.85 })).composite([
    { input: glow('#7fe6ff', 360), top: 40, left: Math.round(W / 2 - 360) },
    ...(await team({ height: 230, order: [4, 3, 1, 2, 0, 5, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_17_archive.webp`);
  // Salida: Abyssara liberada sobre el equipo.
  const calm = await bossPose('idle', 360, { brightness: 1.1, saturation: 0.8 });
  await sharp(await bg({ brightness: 1.0 })).composite([
    { input: glow('#bff4ff', 300), top: 40, left: Math.round(W / 2 - 300) },
    { input: calm.buf, top: 90, left: Math.round(W / 2 - calm.width / 2) },
    ...(await team({ height: 220, order: [5, 2, 1, 3, 4, 0, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_18_lighthouse.webp`);
  for (const name of ['cutscene_16_city', 'cutscene_17_archive', 'cutscene_18_lighthouse']) manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [W, H] };
}

await writeFile(`${OUT}/level8-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
