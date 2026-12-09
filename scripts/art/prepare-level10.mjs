/**
 * Preparación reproducible del arte del paquete 10 (Mundo 4 · Nivel 10 —
 * La Ascensión de los Titanes) → public/assets/world4/level10/.
 *
 *   npm run art:level10      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_10/assets, láminas RGBA 1254×1254 con halo de color
 * semitransparente): el alfa se limpia (`cleanAlpha`) y cada pose se recorta
 * por su rectángulo en la lámina (medido una vez, ver abajo).
 *  - enemies: 6 especies × 7 cuadros (quieto, 3 de paso, ataque, golpe, caída).
 *  - boss: Caniche Cristalino Arcano (mira a la izquierda en la lámina → espejo):
 *    quieto ×8, carrera ×4, rugido ×4, salto ×5, golpe, caída ×3, conjuro ×3.
 *    Sus copias (`prismCopy`) usan los mismos cuadros en el atlas de enemigos;
 *    el color de cada copia lo pone el juego (tinte), sin cuadros extra.
 *  - fx: sólo efectos (onda sísmica, estallido, cristales, giro prismático,
 *    anillo, espejos, ola de hielo, púas, pilar, gema, proyectiles). La lámina
 *    dibuja a Alma como una chica humana: ESE dibujo no se usa (Alma es una
 *    salchicha; su sprite sigue siendo el del juego).
 *  - props: bloques, placas pesadas, vagonetas, puertas, estatuas, sello.
 *  - tileset: tiras de 1 tile de alto (nieve, roca de cristal, hielo, cristal, reactor).
 *  - fondo panorámico y escenas recompuestas con los retratos verdaderos.
 * La escena de entrada del jefe del paquete trae héroes genéricos: sólo se usa
 * su parte superior derecha (el caniche y el santuario), sin esos personajes.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { loadRGBA, crop, mirror, seamless, savePNG, resize } from './lib.mjs';
import { normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';
import { lean } from './procAnim.mjs';
import { CUT_W, CUT_H, loadPets, team, glow } from './cutsceneKit.mjs';

const SRC = 'PATARIA_LEVEL_10/assets';
const OUT = 'public/assets/world4/level10';
const PUBLIC = 'assets/world4/level10';
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');

/** Alfa limpio: el halo (< 110) desaparece, el cuerpo (> 200) queda opaco. */
function cleanAlpha(img, lo = 110, hi = 200) {
  const d = img.data;
  for (let i = 3; i < d.length; i += 4) {
    const a = d[i];
    d[i] = a <= lo ? 0 : a >= hi ? 255 : Math.round(((a - lo) / (hi - lo)) * 255);
  }
  return img;
}
/** Recorte justo al contenido (alfa > 0) con margen. */
function trim(img, pad = 2) {
  let x0 = img.width; let y0 = img.height; let x1 = -1; let y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (img.data[(y * img.width + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if (x1 < 0) return img;
  return crop(img, { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 1 + pad * 2, h: y1 - y0 + 1 + pad * 2 });
}
const cut = (sheet, [x, y, w, h], { flip = false, pad = 4 } = {}) => {
  const img = trim(cleanAlpha(crop(sheet, { x: x - pad, y: y - pad, w: w + pad * 2, h: h + pad * 2 })));
  return flip ? mirror(img, { h: true }) : img;
};

// ─── Rectángulos medidos en las láminas [x, y, w, h] ─────────────────────
// Enemigos: quieto, paso ×3, ataque, golpe, caída. Todos miran a la derecha.
const ENEMIES = {
  crystalWolf: { target: 54, rects: [[276, 120, 110, 72], [408, 120, 136, 72], [558, 120, 130, 72], [702, 126, 136, 66], [860, 100, 124, 84], [1008, 134, 108, 56], [1136, 148, 112, 38]] },
  glacierScorpion: { target: 46, rects: [[278, 302, 108, 88], [414, 294, 122, 90], [562, 298, 118, 86], [706, 278, 132, 104], [860, 300, 126, 86], [1010, 310, 102, 80], [1130, 348, 120, 36]] },
  spectralEagle: { target: 50, rects: [[268, 542, 112, 66], [398, 516, 136, 92], [552, 508, 128, 92], [696, 490, 134, 104], [840, 480, 126, 114], [1030, 516, 64, 86], [1120, 578, 124, 32]] },
  armoredYeti: { target: 84, rects: [[270, 702, 108, 98], [396, 696, 116, 102], [546, 694, 110, 106], [688, 680, 114, 118], [816, 708, 160, 92], [1002, 714, 104, 84], [1124, 742, 128, 56]] },
  prismElemental: { target: 56, rects: [[262, 852, 130, 136], [396, 852, 140, 136], [550, 852, 140, 136], [700, 852, 150, 136], [860, 852, 150, 136], [1010, 852, 120, 136], [1130, 852, 120, 136]] },
  ancientSentinel: { target: 92, rects: [[262, 1074, 106, 124], [390, 1074, 130, 124], [542, 1078, 114, 116], [686, 1050, 126, 144], [820, 1052, 164, 142], [1006, 1084, 106, 110], [1118, 1138, 126, 56]] },
};
// Retratos grandes de la lámina (columna izquierda): sólo para el bestiario del portal.
const PORTRAITS = {
  crystalWolf: [8, 10, 252, 183], glacierScorpion: [14, 215, 238, 190], spectralEagle: [5, 420, 257, 192],
  armoredYeti: [5, 624, 237, 183], prismElemental: [10, 811, 240, 178], ancientSentinel: [15, 999, 247, 249],
};
// Jefe (mira a la izquierda → espejo).
const POODLE = {
  idle: [[38, 336, 126, 150], [196, 336, 122, 150], [352, 336, 118, 150], [504, 336, 122, 150], [666, 336, 140, 150], [834, 336, 120, 150], [980, 336, 122, 150], [1124, 336, 118, 150]],
  run: [[20, 528, 134, 108], [156, 536, 146, 100], [306, 532, 140, 94], [484, 534, 144, 96]],
  roar: [[728, 528, 110, 120], [868, 530, 108, 120], [996, 506, 110, 144], [1130, 500, 110, 152]],
  leap: [[14, 696, 124, 108], [156, 688, 110, 88], [288, 678, 120, 76], [414, 678, 134, 92], [564, 706, 112, 98]],
  hurt: [[720, 692, 106, 112]],
  down: [[852, 716, 102, 88], [976, 710, 112, 94], [1110, 736, 130, 68]],
  cast: [[18, 828, 192, 142], [240, 824, 134, 154], [408, 822, 180, 156]],
};
const POODLE_TARGET = 192; // ≈ 64 px lógicos
// Efectos (`target`: alto del cuadro de referencia en px de pantalla; null = tamaño de la lámina).
const FX = {
  quake: { target: null, rects: [[134, 484, 154, 60], [302, 460, 218, 98], [534, 432, 302, 138]] },
  impact: { target: null, rects: [[210, 308, 210, 104], [450, 266, 324, 148], [794, 258, 416, 158]] },
  crystalBreak: { target: null, rects: [[868, 444, 64, 122], [966, 444, 94, 112], [1126, 468, 50, 56]] },
  prismSwirl: { target: null, rects: [[238, 586, 172, 108], [588, 580, 198, 108], [816, 582, 198, 108]] },
  cloneRing: { target: null, rects: [[94, 774, 102, 80], [206, 754, 136, 110]] },
  iceWave: { target: 130, rects: [[184, 908, 160, 90], [478, 878, 178, 134], [710, 882, 528, 130]] },
  crystalSpikes: { target: null, rects: [[14, 1180, 114, 44], [146, 1164, 140, 60], [458, 1180, 132, 48]] },
  prismPillar: { target: null, rects: [[974, 1030, 276, 212]] },
};
const SINGLE_FX = { gem: [440, 1038, 124, 120], shard: [106, 1082, 56, 48], orb: [192, 1086, 72, 36], comet: [288, 1058, 126, 86] };
// Objetos.
const PROPS = {
  plate_heavy: [18, 318, 136, 98], plate_heavy_on: [170, 314, 136, 102],
  block_stone: [652, 288, 130, 130], block_rune: [806, 284, 132, 134], block_ice: [954, 286, 134, 132], crate: [1104, 284, 136, 136],
  rail: [22, 470, 206, 90], cart: [644, 468, 126, 94], cart_crystal: [788, 446, 126, 116],
  statue_maiden: [16, 582, 102, 194], statue_knight: [150, 582, 124, 194], statue_eagle: [290, 582, 158, 194], statue_wolf: [442, 594, 118, 182],
  pedestal: [606, 624, 144, 136], pedestal_glow: [778, 586, 152, 174],
  key_crystal: [974, 620, 66, 124], titan_seal: [458, 790, 120, 174],
  door_closed: [634, 772, 202, 188], door_crystal: [852, 766, 182, 194], portal: [1046, 770, 192, 188],
  pillar_small: [32, 130, 86, 132], pillar: [162, 82, 98, 178], lantern: [802, 46, 72, 194],
  bush: [18, 992, 168, 102], grass_crystal: [538, 998, 140, 96],
  cluster_a: [26, 1116, 170, 128], cluster_b: [232, 1132, 172, 108], cluster_c: [440, 1140, 170, 100],
  sign_flag: [846, 980, 100, 136], sign_barrier: [982, 984, 112, 130], sign_warning: [1128, 978, 102, 140],
};
// Terreno: el tile CENTRAL de cada bloque 3×3 de la lámina (sin bordes) → 48×48, repetible.
const TILES = {
  snow: [107, 114, 82, 78], snow_top: [107, 24, 82, 78],
  crystalrock: [428, 114, 84, 78], crystalrock_top: [428, 24, 84, 78],
  ice: [741, 114, 72, 78], ice_top: [741, 24, 72, 78],
  crystal: [1048, 114, 78, 78], reactor: [150, 777, 112, 84],
};

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level10.mjs', zoom: 3, sources: {}, atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, tiles: {}, notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };
const sheet = async (file) => loadRGBA(await track(`${SRC}/${file}`));

// 1. Enemigos + copias del caniche
const poodleSheet = await sheet('boss/arcane_crystal_poodle_boss_sheet.png');
const poodle = Object.fromEntries(Object.entries(POODLE).map(([k, rects]) => [k, rects.map((r) => cut(poodleSheet, r, { flip: true }))]));
{
  const s = await sheet('enemies/world4_crystal_enemies_sheet.png');
  const entries = [];
  for (const [id, sp] of Object.entries(ENEMIES)) {
    const f = sp.rects.map((r) => cut(s, r));
    const raw = { idle: f[0], move_0: f[1], move_1: f[2], move_2: f[3], move_3: f[2], telegraph: lean(f[0], -0.12), attack: f[4], hurt: f[5], defeat: f[6] };
    const r = await normalizeImages(raw, id, { target: sp.target, ref: 'idle' });
    entries.push(...r.entries);
    manifest.enemies[id] = r.meta;
    console.log(`· ${id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
  }
  // Copias ilusorias del jefe: mismos cuadros (el juego las tiñe de otro color).
  const copy = { idle: poodle.idle[0], move_0: poodle.run[0], move_1: poodle.run[1], move_2: poodle.run[2], move_3: poodle.run[3], telegraph: poodle.roar[1], attack: poodle.leap[3], hurt: poodle.hurt[0], defeat: poodle.down[1] };
  const r = await normalizeImages(copy, 'prismCopy', { target: POODLE_TARGET, ref: 'idle' });
  entries.push(...r.entries);
  manifest.enemies.prismCopy = r.meta;
  manifest.atlases.enemies = await writeAtlas('enemies', entries);
  // Retratos del bestiario (atlas aparte: el juego no lo carga; lo usa scripts/portal).
  const portraits = Object.entries(PORTRAITS).map(([id, rect]) => ({ name: `portrait_${id}`, img: cut(s, rect) }));
  manifest.atlases.portraits = await writeAtlas('portraits', portraits);
}

// 2. Jefe
{
  const raw = {};
  // El primer cuadro quieto se llama `idle` (ScarecrowBoss lo usa de cuadro inicial).
  for (const [k, list] of Object.entries(poodle)) list.forEach((img, i) => { raw[k === 'idle' && i === 0 ? 'idle' : `${k}_${i}`] = img; });
  const r = await normalizeImages(raw, 'poodle', { target: POODLE_TARGET, ref: 'idle' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· poodle: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}

// 3. Efectos y objetos
{
  const fxSheet = await sheet('fx/world4_alma_poodle_fx_sheet.png');
  const props = await sheet('props/world4_crystal_props_sheet.png');
  const entries = [];
  for (const [name, fx] of Object.entries(FX)) {
    const raw = Object.fromEntries(fx.rects.map((rect, i) => [String(i), cut(fxSheet, rect)]));
    const r = await normalizeImages(raw, name, { target: fx.target ?? raw['0'].height, ref: '0' });
    entries.push(...r.entries);
    manifest.objects[name] = { group: 'fx', frames: fx.rects.length, cell: r.meta.cell };
  }
  for (const [name, rect] of Object.entries(SINGLE_FX)) {
    entries.push({ name: `fx_${name}`, img: cut(fxSheet, rect) });
    manifest.objects[`fx_${name}`] = { group: 'fx' };
  }
  for (const [name, rect] of Object.entries(PROPS)) {
    entries.push({ name, img: cut(props, rect) });
    manifest.objects[name] = { group: 'prop' };
  }
  manifest.atlases.objects = await writeAtlas('objects', entries);
}

// 4. Terreno: tiles repetibles de 48 px (1 tile lógico)
{
  const ts = await sheet('tilesets/world4_crystal_mountain_tileset.png');
  for (const [name, [x, y, w, h]] of Object.entries(TILES)) {
    const strip = cleanAlpha(crop(ts, { x, y, w, h }), 40, 120);
    const sized = await resize(strip, 48, 48);
    await savePNG(name.endsWith('_top') ? sized : seamless(sized), `${OUT}/tile_${name}.png`);
    manifest.tiles[name] = `${PUBLIC}/tile_${name}.png`;
  }
}

// 5. Fondo (1672×941 → ×1,155)
const PANO = await track(`${SRC}/backgrounds/world4_crystal_mountains_panorama.png`);
await sharp(PANO).resize(1932, 1087, { kernel: 'lanczos3' }).modulate({ brightness: 0.85 }).webp({ quality: 86 }).toFile(`${OUT}/bg_crystal.webp`);
manifest.images.bg_crystal = { path: `${PUBLIC}/bg_crystal.webp`, size: [1932, 1087], upscale: 1.155 };

// 6. Escenas con los retratos verdaderos
{
  const pets = await loadPets(track);
  const bg = (mod) => sharp(PANO).resize(CUT_W, CUT_H, { fit: 'cover', kernel: 'lanczos3' }).modulate(mod).png().toBuffer();
  // Entrada: el valle de las auroras; Alma al centro.
  await sharp(await bg({ brightness: 0.8, saturation: 1 })).composite(await team(pets, { order: [1, 2, 3, 0, 4, 5, 6], flipFrom: 4 }))
    .webp({ quality: 90 }).toFile(`${OUT}/cutscene_23_valley.webp`);
  // Jefe: parte superior derecha de la escena del paquete (sin los héroes genéricos).
  const CIN = await track(`${SRC}/cinematics/level10_boss_intro_scene.png`);
  const bossBg = await sharp(CIN).extract({ left: 600, top: 0, width: 1072, height: 603 }).resize(CUT_W, CUT_H, { kernel: 'lanczos3' }).modulate({ brightness: 0.9 }).png().toBuffer();
  await sharp(bossBg).composite(await team(pets, { height: 210, order: [0, 1, 2, 3, 4, 5, 6], flipFrom: 9 }))
    .webp({ quality: 90 }).toFile(`${OUT}/cutscene_24_poodle.webp`);
  // Final: el Sello del Titán sobre el santuario.
  const seal = await sharp(await savePNGBuffer(cut(await sheet('props/world4_crystal_props_sheet.png'), PROPS.titan_seal))).resize({ height: 360, kernel: 'lanczos3' }).png().toBuffer();
  const sealW = (await sharp(seal).metadata()).width;
  await sharp(await bg({ brightness: 1.05, saturation: 1.05 })).composite([
    { input: glow('#e6d0ff', 360), top: 20, left: Math.round(CUT_W / 2 - 360) },
    { input: seal, top: 200, left: Math.round(CUT_W / 2 - sealW / 2) },
    ...(await team(pets, { height: 210, order: [1, 2, 3, 0, 4, 5, 6], flipFrom: 4 })),
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_25_seal.webp`);
  for (const name of ['cutscene_23_valley', 'cutscene_24_poodle', 'cutscene_25_seal']) manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [CUT_W, CUT_H] };
}

async function savePNGBuffer(img) {
  return sharp(Buffer.from(img.data), { raw: { width: img.width, height: img.height, channels: 4 } }).png().toBuffer();
}

manifest.notes.push('Alma de la lámina de efectos (chica humana) no se usa: Alma es una salchicha.');
manifest.notes.push('Escena del jefe: recorte sin los héroes genéricos del paquete; equipo con retratos verdaderos.');
await writeFile(`${OUT}/level10-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT);
