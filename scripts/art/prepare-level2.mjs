/**
 * Preparación reproducible del arte del paquete 02 (Mundo 1 · Nivel 2 —
 * Los jardines perdidos) → public/assets/world1/level2/.
 *
 *   npm run art:level2      (también lo corre `npm run art`)
 *
 * Fuente: PATARIA_LEVEL_02/originals/board_05.png (variante elegida: es la
 * del manifiesto del paquete; un solo estilo por objeto). Los tableros son
 * RGB sin transparencia: se quita el fondo claro (inundación desde los bordes
 * + bolsillos encerrados), se recorta cada pieza por su rectángulo medido
 * (scripts/art/find-components.mjs) y se conserva sólo su componente
 * principal (evita que entren pedazos de vecinos).
 *
 * Animaciones: cuadros de cada especie normalizados a una celda común con
 * pivote de pies fijo (centro horizontal por mediana, base = línea de apoyo).
 * Escalas: se REDUCE al tamaño de pantalla de destino (lanczos) para dibujar
 * 1:1 en Full HD. Lo poco que se agranda queda anotado en el manifiesto
 * (agrandar no agrega detalle).
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import {
  loadRGBA, crop, createImage, blit, components, alphaBounds, medianX, baselineY,
  resize, scaled, mirror, packAtlas, savePNG, removeBoardBackground, removeEnclosedBackground, despeckle,
} from './lib.mjs';

const SRC_DIR = 'PATARIA_LEVEL_02';
const BOARD = `${SRC_DIR}/originals/board_05.png`;
const PANORAMA = `${SRC_DIR}/backgrounds/garden_panorama.png`;
const OUT = 'public/assets/world1/level2';
const TILE = 48; // 16 px lógicos × zoom 3

/** Rectángulos [x, y, w, h] en board_05.png (medidos con find-components.mjs). */
const ENEMY_FRAMES = {
  slime: {
    target: 46, ref: 'idle_0',
    frames: {
      idle_0: [33, 280, 71, 67], idle_1: [127, 283, 71, 64], telegraph: [221, 279, 74, 66],
      jump: [320, 262, 72, 61], air: [413, 261, 67, 62], land: [494, 272, 87, 63],
      hurt: [602, 274, 77, 73], defeat: [693, 306, 103, 41],
    },
  },
  crow: {
    target: 46, ref: 'idle_0',
    frames: {
      idle_0: [21, 373, 75, 66], telegraph: [106, 374, 78, 65], fly_0: [196, 366, 98, 66],
      fly_1: [303, 367, 86, 66], fly_2: [401, 364, 83, 69], dive: [497, 364, 110, 73],
      recover: [616, 379, 75, 57], defeat: [724, 397, 91, 38],
    },
  },
  mole: {
    target: 46, ref: 'peek',
    frames: {
      hidden: [17, 467, 80, 56], peek: [108, 456, 88, 67], telegraph: [209, 451, 87, 72],
      emerge_0: [307, 460, 91, 63], emerge_1: [407, 460, 91, 63], attack: [507, 452, 88, 71],
      recover: [604, 452, 87, 71], defeat: [703, 477, 109, 47],
    },
  },
  bee: {
    target: 42, ref: 'idle_0',
    frames: {
      idle_0: [24, 552, 63, 66], fly_0: [108, 552, 77, 66], fly_1: [208, 545, 71, 72],
      telegraph: [303, 543, 69, 66], charge_0: [397, 546, 79, 63], charge_1: [492, 547, 103, 66],
      recover: [614, 548, 80, 65], defeat: [729, 548, 72, 64],
    },
  },
};

/** Flor Devoradora: poses grandes nativas; las de la fila inferior vienen a otra escala. */
const BOSS_FRAMES = {
  target: 150, ref: 'idle',
  frames: {
    idle: [863, 257, 202, 165], windup: [1073, 257, 207, 165], attack: [1290, 252, 235, 170],
  },
  /** Poses chicas del tablero: se igualan al ancho de base de las grandes (agrandado). */
  small: {
    summon: [1134, 553, 133, 89], hurt: [870, 558, 114, 84],
    defeat_0: [1262, 576, 142, 65], defeat_1: [1410, 592, 118, 49],
  },
};

/** Piezas sueltas: [x, y, w, h, alto de destino en px de pantalla]. */
const OBJECTS = {
  // Mecanismos y objetos de misión
  key_gold: [936, 674, 58, 84, 36], key_rose: [995, 674, 58, 84, 36], key_sky: [1055, 674, 56, 84, 36],
  lever: [1110, 678, 89, 81, 54], plate: [1202, 695, 72, 66, 30], banner: [1267, 663, 79, 110, 96],
  cage: [1412, 659, 106, 121, 72], chest_open: [832, 688, 92, 84, 46], pedestal: [1348, 681, 60, 92, 70],
  gate: [11, 650, 173, 124, 192], arch: [185, 660, 92, 113, 150], arch_wide: [279, 662, 129, 111, 150],
  pillar: [414, 668, 49, 105, 130], fountain: [464, 662, 114, 111, 111], cat_statue: [582, 663, 81, 110, 110],
  lamp: [668, 659, 56, 115, 100], crates: [722, 685, 66, 89, 70], barrel: [778, 712, 52, 62, 50],
  // Decoración de terreno
  arch_flowers: [1315, 7, 136, 156, 160], pillar_tall: [1450, 10, 80, 161, 160], urn: [1230, 132, 80, 106, 90],
  ruin_block: [782, 162, 83, 78, 70], bush_flowers: [879, 160, 97, 77, 66], lavender: [981, 180, 76, 58, 50],
  urn_small: [1309, 172, 56, 65, 56], planter_wall: [1368, 171, 85, 67, 58],
  // Interfaz e íconos
  coin: [1285, 819, 58, 63, 27], quest: [1124, 809, 75, 87, 60], alert: [1043, 813, 71, 76, 48],
  map: [946, 810, 91, 87, 60], bag: [1209, 811, 70, 76, 48], gem: [1352, 820, 40, 61, 36],
  // Efectos
  seed: [872, 511, 56, 35, 24], seed_glow: [1241, 505, 48, 29, 24], seed_burst: [1443, 491, 79, 67, 54],
  root_0: [871, 447, 68, 38, 34], root_1: [950, 447, 86, 36, 34], root_2: [1048, 438, 90, 52, 48],
  root_3: [1145, 435, 91, 49, 46], root_4: [1245, 438, 113, 52, 48], root_5: [1371, 428, 152, 56, 52],
  fx_dust: [28, 959, 172, 48, 36], fx_impact: [209, 950, 95, 57, 48], fx_splash: [337, 949, 82, 60, 48],
  fx_leaves: [448, 950, 153, 57, 40], fx_sparkles: [767, 937, 108, 71, 54], fx_heal: [1106, 933, 117, 78, 54],
  fx_paw: [1243, 918, 113, 93, 66],
};

/** Texturas de terreno repetibles (TileSprite): rectángulo interior + alto de tile. */
const TERRAIN = {
  ruin_stone: { rect: [1244, 78, 52, 40], tiles: 1, mirror: 'h', opaque: true },
  moss_bridge: { rect: [1034, 110, 84, 31], tiles: 1, mirror: 'h' },
  wood_bridge: { rect: [1076, 185, 146, 25], tiles: 1, mirror: 'h' },
};

const sha = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');

/** Recorte limpio: rectángulo → componente principal (y lo que lo toca). */
function cut(board, [x, y, w, h]) {
  const piece = removeEnclosedBackground(crop(board, { x, y, w, h }));
  const { list, label } = components(piece, { gap: 3 });
  if (!list.length) return piece;
  const main = list.reduce((a, b) => (b.n > a.n ? b : a));
  // Conservar componentes chicos que estén dentro de la caja principal (brillos, hojitas).
  const keep = new Set(list.filter((c) => c.id === main.id
    || (c.x >= main.x - 6 && c.x + c.w <= main.x + main.w + 6 && c.y >= main.y - 6 && c.y + c.h <= main.y + main.h + 6)).map((c) => c.id));
  for (let i = 0; i < label.length; i++) if (label[i] >= 0 && !keep.has(label[i])) piece.data[i * 4 + 3] = 0;
  const b = alphaBounds(piece);
  return b ? crop(piece, b) : piece;
}

/**
 * Normaliza cuadros de animación a una celda común con pivote de pies fijo.
 * Devuelve entradas de atlas + meta (celda, pivote, escala).
 */
async function normalizeFrames(board, prefix, { frames, target, ref }) {
  const raw = Object.fromEntries(Object.entries(frames).map(([name, rect]) => [name, cut(board, rect)]));
  const scale = target / raw[ref].height;
  const scaledFrames = {};
  for (const [name, img] of Object.entries(raw)) scaledFrames[name] = await scaled(img, scale);
  const anchors = Object.fromEntries(Object.entries(scaledFrames).map(([name, img]) => {
    const r = { x: 0, y: 0, w: img.width, h: img.height };
    return [name, { x: medianX(img, r), y: baselineY(img, r, 2) }];
  }));
  const left = Math.max(...Object.entries(scaledFrames).map(([n]) => anchors[n].x));
  const right = Math.max(...Object.entries(scaledFrames).map(([n, img]) => img.width - anchors[n].x));
  const up = Math.max(...Object.entries(scaledFrames).map(([n]) => anchors[n].y));
  const down = Math.max(...Object.entries(scaledFrames).map(([n, img]) => img.height - 1 - anchors[n].y));
  const cell = { w: Math.ceil(left + right) + 2, h: Math.ceil(up + down) + 3 };
  const pivot = { x: Math.ceil(left) + 1, y: Math.ceil(up) + 1 };
  const entries = Object.entries(scaledFrames).map(([name, img]) => {
    const out = createImage(cell.w, cell.h);
    blit(out, img, pivot.x - anchors[name].x, pivot.y - anchors[name].y);
    return { name: `${prefix}_${name}`, img: out };
  });
  return {
    entries,
    meta: { cell, pivot: { x: +(pivot.x / cell.w).toFixed(4), y: +(pivot.y / cell.h).toFixed(4) }, scale: +scale.toFixed(4), frames: Object.keys(frames) },
  };
}

async function writeAtlas(name, entries, opts = {}) {
  const { image, json } = packAtlas(entries, `${name}.png`, { maxWidth: opts.maxWidth ?? 2048 });
  await savePNG(image, `${OUT}/${name}.png`);
  await writeFile(`${OUT}/${name}.json`, JSON.stringify(json, null, 1));
  return { image: `assets/world1/level2/${name}.png`, json: `assets/world1/level2/${name}.json`, size: json.meta.size, frames: Object.keys(json.frames).length };
}

/** Textura repetible sin costuras: rectángulo interior escalado a N tiles de alto + espejos. */
async function terrainTexture(board, { rect: [x, y, w, h], tiles, mirror: mode, opaque = false }) {
  const piece = crop(board, { x, y, w, h });
  // Bloques macizos: opacos. Puentes: conservan el borde irregular (alfa del recorte limpio).
  if (opaque) for (let i = 3; i < piece.data.length; i += 4) piece.data[i] = 255;
  const img = await resize(piece, Math.round((w * TILE * tiles) / h), TILE * tiles);
  const wide = createImage(img.width * 2, mode === 'both' ? img.height * 2 : img.height);
  blit(wide, img, 0, 0);
  blit(wide, mirror(img, { h: true }), img.width, 0);
  if (mode === 'both') {
    blit(wide, mirror(img, { v: true }), 0, img.height);
    blit(wide, mirror(img, { h: true, v: true }), img.width, img.height);
  }
  return wide;
}

await mkdir(OUT, { recursive: true });
const manifest = {
  generatedBy: 'scripts/art/prepare-level2.mjs', zoom: 3, tilePx: TILE,
  sources: { [BOARD]: await sha(BOARD), [PANORAMA]: await sha(PANORAMA) },
  atlases: {}, images: {}, enemies: {}, boss: null, objects: {}, upscaled: [],
};

const board = despeckle(removeBoardBackground(await loadRGBA(BOARD)), 40);

// 1. Enemigos (un atlas, celdas normalizadas por especie)
const enemyEntries = [];
for (const [species, def] of Object.entries(ENEMY_FRAMES)) {
  const r = await normalizeFrames(board, species, def);
  enemyEntries.push(...r.entries);
  manifest.enemies[species] = r.meta;
  console.log(`· ${species}: celda ${r.meta.cell.w}×${r.meta.cell.h}, escala ${r.meta.scale}`);
}
manifest.atlases.enemies = await writeAtlas('enemies', enemyEntries);

// 2. Flor Devoradora
const big = await normalizeFrames(board, 'flower', BOSS_FRAMES);
const smallEntries = [];
const baseWidth = cut(board, BOSS_FRAMES.frames.idle).width * big.meta.scale;
for (const [name, rect] of Object.entries(BOSS_FRAMES.small)) {
  const img = cut(board, rect);
  const factor = (baseWidth * (name.startsWith('defeat') ? 1 : 0.95)) / img.width;
  manifest.upscaled.push({ name: `flower_${name}`, factor: +factor.toFixed(3) });
  const up = await scaled(img, factor);
  const cell = createImage(big.meta.cell.w, big.meta.cell.h);
  const px = Math.round(big.meta.pivot.x * big.meta.cell.w);
  const py = Math.round(big.meta.pivot.y * big.meta.cell.h);
  const ax = medianX(up, { x: 0, y: 0, w: up.width, h: up.height });
  const ay = baselineY(up, { x: 0, y: 0, w: up.width, h: up.height }, 2);
  blit(cell, up, px - ax, py - ay);
  smallEntries.push({ name: `flower_${name}`, img: cell });
}
manifest.boss = { ...big.meta, frames: [...big.meta.frames, ...Object.keys(BOSS_FRAMES.small)] };
manifest.atlases.boss = await writeAtlas('boss', [...big.entries, ...smallEntries]);
console.log(`· flor: celda ${big.meta.cell.w}×${big.meta.cell.h}`);

// 3. Objetos, decoración, íconos y efectos
const objectEntries = [];
for (const [name, [x, y, w, h, target]] of Object.entries(OBJECTS)) {
  const img = cut(board, [x, y, w, h]);
  const factor = target / img.height;
  if (factor > 1.02) manifest.upscaled.push({ name, factor: +factor.toFixed(3) });
  const out = Math.abs(factor - 1) < 0.02 ? img : await scaled(img, factor);
  objectEntries.push({ name, img: out });
  manifest.objects[name] = { rect: [x, y, w, h], size: [out.width, out.height] };
}
manifest.atlases.objects = await writeAtlas('objects', objectEntries);

// 4. Terreno repetible
for (const [name, def] of Object.entries(TERRAIN)) {
  const img = await terrainTexture(board, def);
  await savePNG(img, `${OUT}/terrain_${name}.png`);
  manifest.images[`terrain_${name}`] = { path: `assets/world1/level2/terrain_${name}.png`, size: [img.width, img.height] };
}

// 5. Panorama del jardín: capa media de parallax (×2, sin deformar).
const pano = sharp(PANORAMA);
const { width: pw, height: ph } = await pano.metadata();
const PANO_SCALE = 2;
await sharp(PANORAMA).resize(pw * PANO_SCALE, ph * PANO_SCALE, { kernel: 'lanczos3' }).webp({ quality: 90 })
  .toFile(`${OUT}/bg_garden_panorama.webp`);
manifest.images.bg_garden_panorama = { path: 'assets/world1/level2/bg_garden_panorama.webp', size: [pw * PANO_SCALE, ph * PANO_SCALE], upscale: PANO_SCALE };

await writeFile(`${OUT}/level2-manifest.json`, JSON.stringify(manifest, null, 2));
console.log('Listo →', OUT, `(${manifest.upscaled.length} piezas agrandadas, ver manifiesto)`);
