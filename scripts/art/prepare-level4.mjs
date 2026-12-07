/**
 * Preparación reproducible del arte del paquete 04 (Mundo 2 · Nivel 4 —
 * Sendero Encantado) → public/assets/world2/level4/.
 *
 *   npm run art:level4      (también lo corre `npm run art`)
 *
 * Fuentes (PATARIA_LEVEL_04/docs/ART_INTEGRATION.md). Todas las láminas son
 * RGBA con un resplandor de fondo semitransparente: se binariza el alfa
 * (ALPHA_MIN) y se recortan las piezas por rectángulos medidos a mano.
 *  - enemies:   6 especies × 4 poses (thornSlime, whisperBat, sporeSprite,
 *               rootling, owlScout, fireflySwarm).
 *  - bosses:    Guardián Ciervo Místico, 5 poses (idle, run, cast, hurt, rest).
 *  - ui_fx:     llave, sello, runa, cristal, huella, corazón, moneda, jaula,
 *               santuario, niebla, polen, orbe y portal. El rayo eléctrico de
 *               Jumper Wire Estanito se deriva del orbe (cambio de tono).
 *  - props / tilesets: decoración y texturas repetibles del bosque.
 *  - backgrounds: fondo principal (sólo la parte superior: sin el suelo pintado).
 *  - cinematics: las DOS ilustraciones muestran mascotas que no son las del
 *    juego. No se usan tal cual: de `intro_sendero_encantado` se toma sólo el
 *    santuario (sin mascotas) y las escenas con equipo se componen con las
 *    poses de nuestras 7 mascotas (public/portal/img/pets/*-pose.webp, salidas
 *    del atlas del juego) sobre el fondo del bosque.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import {
  loadRGBA, crop, resize, scaled, seamless, savePNG,
} from './lib.mjs';
import { cut, normalizeImages, writeAtlas as writeAtlasTo } from './sheet.mjs';

const SRC = 'PATARIA_LEVEL_04/assets';
const OUT = 'public/assets/world2/level4';
const PUBLIC = 'assets/world2/level4';
const TILE = 48;
const ALPHA_MIN = 170;
const writeAtlas = (name, entries, opts) => writeAtlasTo(OUT, PUBLIC, name, entries, opts);
const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');

/** Alfa binario: fuera el resplandor de fondo. */
function binarize(img, min = ALPHA_MIN) {
  for (let i = 3; i < img.data.length; i += 4) {
    if (img.data[i] < min) img.data[i - 3] = img.data[i - 2] = img.data[i - 1] = img.data[i] = 0;
    else img.data[i] = 255;
  }
  return img;
}

/** Halos de color clave (azul / magenta) en el borde de la hoja del ciervo. */
function stripKeyHalo(img, passes = 3) {
  const { width: W, height: H, data } = img;
  const isKey = (r, g, b) => (b > 150 && r < 90 && g < 110) || (r > 170 && b > 170 && g < 110);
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

const identity = (p) => p;

// ─── 1. Enemigos ─────────────────────────────────────────────────────────

/** Celdas [x0, x1] por pose y franja [y0, y1] por especie (medidas sobre la hoja 1536×1024). */
const SPECIES = [
  { id: 'thornSlime', y: [100, 305], cols: [[8, 190], [190, 362], [362, 556], [556, 785]], poses: ['idle', 'move', 'telegraph', 'attack'], target: 46 },
  { id: 'whisperBat', y: [115, 300], cols: [[795, 978], [978, 1150], [1150, 1326], [1326, 1536]], poses: ['fly_0', 'fly_1', 'telegraph', 'dive'], target: 44 },
  { id: 'sporeSprite', y: [335, 565], cols: [[25, 200], [200, 362], [362, 532], [532, 772]], poses: ['idle_0', 'idle_1', 'telegraph', 'attack'], target: 50 },
  { id: 'rootling', y: [325, 560], cols: [[772, 940], [940, 1112], [1112, 1282], [1282, 1536]], poses: ['idle', 'walk', 'run', 'attack'], target: 50, ref: 'idle' },
  { id: 'owlScout', y: [595, 885], cols: [[0, 186], [186, 368], [368, 600], [600, 785]], poses: ['perch', 'alert', 'fly', 'dive'], target: 62, ref: 'perch' },
  { id: 'fireflySwarm', y: [640, 860], cols: [[790, 962], [962, 1150], [1150, 1342], [1342, 1536]], poses: ['idle_0', 'idle_1', 'telegraph', 'attack'], target: 46, keepAll: true },
];

// ─── 2. Guardián Ciervo Místico ─────────────────────────────────────────

const STAG = {
  idle: [20, 0, 385, 505],
  run: [398, 125, 535, 380],
  cast: [920, 5, 528, 555],
  hurt: [100, 535, 485, 500],
  rest: [575, 760, 830, 285],
};
const STAG_TARGET = 165; // alto del cuadro de referencia (idle) en px de pantalla ≈ 55 px lógicos

// ─── 3. Objetos, efectos y decoración ───────────────────────────────────

/** [x, y, w, h, altoDestino] */
const FX = {
  forest_key: [25, 25, 262, 340, 36],
  moon_seal: [318, 55, 338, 300, 54],
  rune_switch: [662, 78, 302, 320, 50],
  spirit_crystal: [984, 40, 256, 298, 44],
  forest_paw: [1255, 104, 262, 242, 32],
  forest_heart: [72, 470, 216, 174, 28],
  leaf_coin: [356, 455, 208, 212, 24],
  spirit_cage: [642, 383, 288, 372, 60],
  shrine: [975, 352, 528, 362, 132],
  fx_mist: [32, 738, 372, 245, 56],
  fx_pollen: [450, 788, 292, 150, 36],
  fx_orb: [782, 778, 358, 150, 26],
  portal: [1184, 735, 324, 254, 72],
};

const PROPS = {
  lantern_flower: [579, 15, 208, 165, 90],
  lantern_post: [830, 17, 133, 163, 84],
  chimes: [1204, 9, 139, 214, 70],
  rune_stone_spiral: [78, 196, 130, 175, 58],
  rune_stone_moon: [212, 196, 185, 175, 66],
  rune_stone_tree: [400, 236, 109, 132, 54],
  sign: [535, 199, 125, 177, 64],
  sign_arrows: [678, 226, 116, 150, 58],
  banner_post: [789, 190, 99, 182, 84],
  mushroom_big: [1009, 209, 183, 161, 110],
  mushroom_cluster: [1256, 186, 270, 185, 100],
  ruins_pillars: [11, 375, 382, 179, 120],
  ruins_arch: [398, 387, 422, 158, 100],
  log_hollow: [838, 390, 317, 158, 70],
  mushrooms_small: [17, 558, 133, 99, 40],
  fern: [287, 554, 188, 112, 44],
  bush_violet: [664, 557, 193, 102, 42],
  flowers_glow: [1203, 563, 158, 89, 34],
  firefly_jar: [19, 682, 112, 118, 36],
  crystal_violet: [331, 682, 155, 116, 52],
  crystal_teal: [500, 690, 126, 104, 46],
  waterfall_small: [801, 680, 180, 117, 66],
  waterfall: [1001, 665, 264, 127, 86],
  statue_stag: [1360, 673, 170, 326, 150],
  statue_owl: [1132, 788, 212, 212, 104],
  statue_fox: [932, 787, 178, 214, 104],
  roots_big: [298, 816, 383, 188, 86],
  roots_small: [716, 922, 197, 71, 32],
  cobweb: [11, 819, 163, 174, 64],
};

/** Piezas grandes del tileset usadas como decoración (no como terreno). */
const TILE_PROPS = {
  tree_arch: [697, 6, 347, 265, 210],
  ruin_arch: [1058, 17, 267, 248, 160],
  mushroom_tree: [8, 405, 245, 168, 130],
  vines_a: [1050, 595, 95, 139, 76],
  vines_b: [1158, 594, 100, 136, 76],
  vines_glow: [1273, 594, 69, 117, 64],
  stump_glow: [1226, 915, 195, 80, 40],
};

// ─── 4. Terreno repetible (franjas de 1 tile = 48 px de pantalla) ───────

/** [x, y, w, h] sobre el tileset. `top`: borde de pasto (con transparencia abajo). */
const TERRAIN = {
  forest_soil: { rect: [22, 92, 128, 54], opaque: true },
  forest_top: { rect: [16, 24, 143, 46], opaque: false },
  forest_ruin: { rect: [712, 300, 220, 68], opaque: true },
  forest_root: { rect: [618, 398, 280, 52], opaque: false },
  forest_water: { rect: [140, 812, 86, 58], opaque: true },
};

async function terrainTile(sheet, [x, y, w, h], { opaque }) {
  const piece = crop(sheet, { x, y, w, h });
  if (opaque) for (let i = 3; i < piece.data.length; i += 4) piece.data[i] = 255;
  const img = await resize(piece, Math.round((w * TILE) / h), TILE);
  return { img: seamless(img), factor: TILE / h };
}

async function fit(img, target) {
  const factor = target / img.height;
  return { img: Math.abs(factor - 1) < 0.02 ? img : await scaled(img, factor), factor };
}

// ─── Ejecución ──────────────────────────────────────────────────────────

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level4.mjs', zoom: 3, tilePx: TILE,
  sources: {}, atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, upscaled: [], notes: [],
};
const track = async (file) => { manifest.sources[file] = await sha(file); return file; };

// 1. Enemigos
{
  const sheet = binarize(await loadRGBA(await track(`${SRC}/enemies/level04_enemigos_bosque_sheet.png`)));
  const entries = [];
  for (const sp of SPECIES) {
    const raw = {};
    sp.poses.forEach((pose, i) => {
      const [x0, x1] = sp.cols[i];
      raw[pose] = cut(sheet, [x0, sp.y[0], x1 - x0, sp.y[1] - sp.y[0]], { clean: identity, keepAll: sp.keepAll });
    });
    const r = await normalizeImages(raw, sp.id, { target: sp.target, ref: sp.ref ?? sp.poses[0] });
    entries.push(...r.entries);
    manifest.enemies[sp.id] = r.meta;
    console.log(`· ${sp.id}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
  }
  manifest.atlases.enemies = await writeAtlas('enemies', entries);
}

// 2. Ciervo
{
  const sheet = stripKeyHalo(binarize(await loadRGBA(await track(`${SRC}/bosses/level04_guardian_ciervo_sheet.png`)), 200));
  const raw = Object.fromEntries(Object.entries(STAG).map(([pose, rect]) => [pose, cut(sheet, rect, { clean: identity })]));
  const r = await normalizeImages(raw, 'stag', { target: STAG_TARGET, ref: 'idle' });
  manifest.boss = r.meta;
  manifest.atlases.boss = await writeAtlas('boss', r.entries);
  console.log(`· stag: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}

// 3. Objetos y decoración
{
  const entries = [];
  const add = async (sheet, table, group, { keepAll = false } = {}) => {
    for (const [name, [x, y, w, h, target]] of Object.entries(table)) {
      const piece = cut(sheet, [x, y, w, h], { clean: identity, keepAll });
      const { img, factor } = await fit(piece, target);
      if (factor > 1.02) manifest.upscaled.push({ name, factor: +factor.toFixed(3) });
      entries.push({ name, img });
      manifest.objects[name] = { group, size: [img.width, img.height] };
    }
  };
  const fx = binarize(await loadRGBA(await track(`${SRC}/ui_fx/level04_objetos_fx_sheet.png`)), 140);
  await add(fx, FX, 'objects', { keepAll: true });
  const props = binarize(await loadRGBA(await track(`${SRC}/props/level04_props_bosque_encantado.png`)));
  await add(props, PROPS, 'props');
  const tiles = binarize(await loadRGBA(await track(`${SRC}/tilesets/level04_tileset_bosque_encantado.png`)));
  await add(tiles, TILE_PROPS, 'props', { keepAll: true });

  // Rayo eléctrico de Jumper Wire Estanito: el orbe con el tono girado al cian/amarillo.
  const orb = entries.find((e) => e.name === 'fx_orb').img;
  const { data, info } = await sharp(Buffer.from(orb.data), { raw: { width: orb.width, height: orb.height, channels: 4 } })
    .modulate({ hue: 250, saturation: 1.3, brightness: 1.15 }).raw().toBuffer({ resolveWithObject: true });
  entries.push({ name: 'fx_bolt', img: { data: new Uint8Array(data), width: info.width, height: info.height } });
  manifest.objects.fx_bolt = { group: 'objects', size: [info.width, info.height], derivedFrom: 'fx_orb (hue +250°)' };

  manifest.atlases.objects = await writeAtlas('objects', entries);

  // 4. Terreno
  for (const [name, { rect, opaque }] of Object.entries(TERRAIN)) {
    const { img, factor } = await terrainTile(tiles, rect, { opaque });
    if (factor > 1.02) manifest.upscaled.push({ name, factor: +factor.toFixed(3) });
    await savePNG(img, `${OUT}/${name}.png`);
    manifest.images[name] = { path: `${PUBLIC}/${name}.png`, size: [img.width, img.height] };
  }
}

// 5. Fondo del bosque: franja superior del fondo principal (sin el suelo de piedra pintado).
{
  const file = await track(`${SRC}/backgrounds/level04_bosque_susurros_main_bg.png`);
  await sharp(file).extract({ left: 0, top: 0, width: 1672, height: 700 }).resize(2006, 840, { kernel: 'lanczos3' })
    .webp({ quality: 88 }).toFile(`${OUT}/bg_forest.webp`);
  manifest.images.bg_forest = { path: `${PUBLIC}/bg_forest.webp`, size: [2006, 840], upscale: 1.2 };
  // Claro ritual: el santuario de la ilustración (sin las mascotas), oscurecido como fondo.
  const intro = await track(`${SRC}/cinematics/level04_intro_sendero_encantado.png`);
  await sharp(intro).extract({ left: 700, top: 0, width: 972, height: 520 }).resize(1555, 832, { kernel: 'lanczos3' })
    .modulate({ brightness: 0.7 }).webp({ quality: 86 }).toFile(`${OUT}/bg_shrine.webp`);
  manifest.images.bg_shrine = { path: `${PUBLIC}/bg_shrine.webp`, size: [1555, 832], upscale: 1.6 };
}

// 6. Ilustraciones de historia (1672×941).
{
  const W = 1672;
  const H = 941;
  const PETS = ['alma', 'zulu', 'lilo', 'paloma', 'jumperWireEstanito', 'manchis', 'poli'];
  const pets = await Promise.all(PETS.map(async (id) => sharp(await track(`public/portal/img/pets/${id}-pose.webp`)).png().toBuffer()));

  /** Fila de mascotas abajo, sobre una banda de niebla para asentarlas. */
  async function withTeam(base, { height = 250, y = H - 40, order = PETS.map((_, i) => i), flipFrom = 4 } = {}) {
    const sized = await Promise.all(order.map(async (i, k) => {
      let pipe = sharp(pets[i]).resize({ height, kernel: 'nearest' });
      if (k >= flipFrom) pipe = pipe.flop();
      const buf = await pipe.png().toBuffer();
      const { width } = await sharp(buf).metadata();
      return { buf, width };
    }));
    const span = W * 0.9;
    const step = span / sized.length;
    const fog = Buffer.from(`<svg width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stop-color="#0b1020" stop-opacity="0"/><stop offset="0.85" stop-color="#0b1020" stop-opacity="0.75"/>
      <stop offset="1" stop-color="#0b1020" stop-opacity="0.95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
    const layers = [{ input: fog, top: 0, left: 0 }, ...sized.map(({ buf, width }, k) => ({
      input: buf, top: Math.round(y - height + (k % 2) * 14), left: Math.round(W * 0.05 + step * k + step / 2 - width / 2),
    }))];
    return base.composite(layers);
  }

  const bg = `${SRC}/backgrounds/level04_bosque_susurros_main_bg.png`;
  // Intro: el equipo llega al bosque de noche.
  await (await withTeam(sharp(bg).modulate({ brightness: 0.85 })))
    .webp({ quality: 90 }).toFile(`${OUT}/cutscene_04_intro.webp`);
  // Antes del guardián: santuario de la ilustración del paquete (recorte sin mascotas).
  await sharp(`${SRC}/cinematics/level04_intro_sendero_encantado.png`).extract({ left: 700, top: 0, width: 972, height: 547 })
    .resize(W, H, { kernel: 'lanczos3' }).webp({ quality: 90 }).toFile(`${OUT}/cutscene_05_shrine.webp`);
  // Final: el cristal espiritual brilla sobre el equipo; el camino sigue al este.
  const crystal = await sharp(`${OUT}/objects.png`).png().toBuffer();
  const json = JSON.parse(await readFile(`${OUT}/objects.json`, 'utf8'));
  const f = json.frames.spirit_crystal.frame;
  const gem = await sharp(crystal).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).resize({ height: 220, kernel: 'nearest' }).png().toBuffer();
  const glow = Buffer.from(`<svg width="420" height="420"><defs><radialGradient id="r"><stop offset="0" stop-color="#7dffe0" stop-opacity="0.7"/>
    <stop offset="1" stop-color="#7dffe0" stop-opacity="0"/></radialGradient></defs><circle cx="210" cy="210" r="210" fill="url(#r)"/></svg>`);
  const after = await withTeam(sharp(bg).flop().modulate({ brightness: 1.05, hue: 12 }), { order: [4, 5, 3, 0, 2, 1, 6], flipFrom: 3 });
  const afterBuf = await after.png().toBuffer();
  await sharp(afterBuf).composite([
    { input: glow, top: 150, left: Math.round(W / 2 - 210) },
    { input: gem, top: 250, left: Math.round(W / 2 - 80) },
  ]).webp({ quality: 90 }).toFile(`${OUT}/cutscene_06_crystal.webp`);
  for (const name of ['cutscene_04_intro', 'cutscene_05_shrine', 'cutscene_06_crystal']) {
    manifest.images[name] = { path: `${PUBLIC}/${name}.webp`, size: [W, H] };
  }
  manifest.notes.push('Las ilustraciones del paquete muestran mascotas ajenas al juego: se usan sólo fondos y el santuario; el equipo se compone con las 7 mascotas reales.');
  manifest.notes.push('level04_equipo_bosque_moonlit.png no se usa (todas sus zonas incluyen mascotas que no son del juego).');
}

await writeFile(`${OUT}/level4-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT, `(${manifest.upscaled.length} piezas agrandadas, ${manifest.notes.length} notas)`);
