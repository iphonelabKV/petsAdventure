/**
 * Villa Patitas (Mundo 1): fondo, terreno, decoración, objetos, enemigos y jefe.
 * Todas las coordenadas fueron medidas sobre los originales con
 * scripts/art/find-components.mjs (contornos reales de alfa > 128) y
 * verificadas visualmente. No se asumen cuadrículas uniformes.
 */
import sharp from 'sharp';
import {
  loadRGBA, thresholdAlpha, despeckle, crop, scaled, resize, alphaBounds, makeOpaque,
  seamless, mirror, components, bands, medianX, baselineY, createImage, blit, desaturate,
} from './lib.mjs';

/** Escala común del arte "en el mundo" (px de pantalla por px del original). */
export const WORLD_ART_SCALE = 0.36;
/** Decoración algo mayor que las mascotas en la hoja original (proporción barril/perro). */
export const PROP_SCALE = 0.48;

// ─── Fondo ──────────────────────────────────────────────────────────────

/**
 * El fondo es un paisaje completo (no capas). Se reescala de 1672×941 a un
 * 10 % más que 1920×1080 para permitir un parallax muy suave sin bordes.
 * La parte baja (terrazas con pasto) recibe una bruma suave para que no se
 * lea como plataformas jugables.
 */
export async function prepareBackground(src, out, { width, height, haze }) {
  const base = sharp(src).resize(width, height, { kernel: 'lanczos3', fit: 'cover' });
  const layers = [];
  if (haze?.blur) {
    // Profundidad de campo: la franja baja (terrazas pintadas) se desenfoca de
    // forma gradual para que no se confunda con plataformas jugables.
    const blurred = await sharp(src).resize(width, height, { kernel: 'lanczos3', fit: 'cover' })
      .blur(haze.blur).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { data, info } = blurred;
    for (let y = 0; y < info.height; y++) {
      const t = Math.min(1, Math.max(0, (y / info.height - haze.from) / (1 - haze.from)));
      const a = Math.round(255 * Math.min(1, t * 1.6));
      for (let x = 0; x < info.width; x++) data[(y * info.width + x) * 4 + 3] = a;
    }
    layers.push({ input: data, raw: { width: info.width, height: info.height, channels: 4 } });
  }
  if (haze) {
    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#dceaff" stop-opacity="0"/>
        <stop offset="${haze.from}" stop-color="#dceaff" stop-opacity="0"/>
        <stop offset="1" stop-color="#c9dcf2" stop-opacity="${haze.opacity}"/>
      </linearGradient></defs>
      <rect width="100%" height="100%" fill="url(#g)"/></svg>`;
    layers.push({ input: Buffer.from(svg) });
  }
  await base.composite(layers).webp({ quality: 90, smartSubsample: true }).toFile(out);
}

// ─── Terreno ────────────────────────────────────────────────────────────

/** Borra el fondo claro de una pieza recortada, sólo desde los bordes hacia adentro. */
function removeLightBackground(img) {
  const { width: W, height: H, data } = img;
  const isBg = (i) => {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const max = Math.max(r, g, b); const min = Math.min(r, g, b);
    return min > 200 && max - min < 40;
  };
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
  for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }
  while (stack.length) {
    const p = stack.pop();
    if (seen[p]) continue;
    seen[p] = 1;
    if (!isBg(p * 4)) continue;
    data[p * 4 + 3] = 0;
    const x = p % W; const y = (p / W) | 0;
    if (x > 0) stack.push(p - 1); if (x < W - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - W); if (y < H - 1) stack.push(p + W);
  }
  return img;
}

/** Grietas dibujadas sobre la piedra (estado "rompible", legible para Lilo). */
async function crackOverlay(width, height) {
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <g fill="none" stroke="#2a1e1a" stroke-width="3" stroke-linecap="square">
      <path d="M${width * 0.2} 0 L${width * 0.35} ${height * 0.3} L${width * 0.25} ${height * 0.5} L${width * 0.45} ${height * 0.75} L${width * 0.4} ${height}"/>
      <path d="M${width} ${height * 0.25} L${width * 0.7} ${height * 0.45} L${width * 0.78} ${height * 0.62}"/>
      <path d="M${width * 0.35} ${height * 0.3} L${width * 0.55} ${height * 0.35}"/>
    </g></svg>`;
  const { data, info } = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

/**
 * Texturas repetibles para revestir la geometría existente (1 tile = 16 px
 * lógicos = 48 px de pantalla). No agregan ni cambian colisiones.
 */
export async function prepareTerrain(src, tile) {
  const sheet = await loadRGBA(src);
  const entries = [];
  const add = (name, img) => entries.push({ name, img });

  // Borde de pasto: tiles completos de la fila 1 (col 2 y 3), recortados por
  // dentro (sin el contorno de cada celda). El fondo claro de arriba de las
  // briznas se vuelve transparente. Secuencia [c2 c3 espejo(c3) espejo(c2)]:
  // las uniones con espejo no tienen costura y la variación evita repetición.
  const grassTile = (x) => {
    const piece = removeLightBackground(crop(sheet, { x, y: 10, w: 98, h: 106 }));
    for (let i = 0; i < piece.data.length; i += 4) piece.data[i + 3] = piece.data[i + 3] < 128 ? 0 : 255;
    return piece;
  };
  const g2 = grassTile(137); const g3 = grassTile(266);
  const grassStrip = createImage(98 * 4, 106);
  [g2, g3, mirror(g3, { h: true }), mirror(g2, { h: true })].forEach((g, i) => blit(grassStrip, g, i * 98, 0));
  add('grass', await resize(grassStrip, tile * 4, Math.round(tile * 4 * (106 / 392)), { alphaFloor: 128 }));

  // Relleno de tierra: zona baja de los mismos tiles (sin hojas), misma secuencia y espejo vertical.
  const dirtTile = (x) => makeOpaque(crop(sheet, { x, y: 82, w: 98, h: 44 }));
  const d2 = dirtTile(137); const d3 = dirtTile(266);
  const dirtStrip = createImage(98 * 4, 88);
  [d2, d3, mirror(d3, { h: true }), mirror(d2, { h: true })].forEach((d, i) => {
    blit(dirtStrip, d, i * 98, 0);
    blit(dirtStrip, mirror(d, { v: true }), i * 98, 44);
  });
  add('dirt', await resize(dirtStrip, tile * 4, Math.round(tile * 4 * (88 / 392)), { alphaFloor: 0 }));

  // Piedra (fila 5, col 2) y su versión agrietada para paredes rompibles.
  const stoneSrc = makeOpaque(crop(sheet, { x: 137, y: 528, w: 107, h: 105 }));
  const stone = await resize(seamless(stoneSrc, { vertical: true }), tile * 2, tile * 2, { alphaFloor: 0 });
  add('stone', stone);
  const cracked = createImage(stone.width, stone.height);
  blit(cracked, stone, 0, 0);
  blit(cracked, await crackOverlay(stone.width, stone.height), 0, 0);
  add('stone_cracked', cracked);

  // Tablón (tapa de la mesa, fila 7 col 1) para plataformas finas / ocultas.
  // Dos hileras de tablas (la segunda espejada) para cubrir 1 tile de alto sin estirar.
  const plank = makeOpaque(crop(sheet, { x: 26, y: 762, w: 80, h: 24 }));
  const planks = createImage(plank.width, plank.height * 2);
  blit(planks, plank, 0, 0);
  blit(planks, mirror(plank, { h: true }), 0, plank.height);
  add('plank', await resize(seamless(planks), tile * 2, tile, { alphaFloor: 0 }));

  // Escalera de madera (reja de Paloma) y escalera con enredadera (pared trepable de Poli).
  const ladder = removeLightBackground(crop(sheet, { x: 772, y: 760, w: 82, h: 110 }));
  add('ladder', await resize(ladder, tile, Math.round(tile * (110 / 82))));
  const vines = removeLightBackground(crop(sheet, { x: 1012, y: 760, w: 106, h: 110 }));
  add('vines', await resize(vines, tile * 2, Math.round(tile * 2 * (110 / 106))));
  return entries;
}

// ─── Decoración ─────────────────────────────────────────────────────────

/** Rectángulos (x, y, w, h) del original medieval_props.png. */
export const PROP_RECTS = {
  signpost: [22, 13, 92, 142], signpost_arrows: [137, 12, 94, 143], sign_paw: [258, 12, 94, 142],
  sign_banner: [372, 13, 113, 142], lamp_hanging_post: [517, 13, 93, 142], lantern_wall: [681, 32, 96, 111],
  lantern_chain: [918, 11, 53, 132], lantern_pillar: [1030, 11, 70, 143], street_lamp: [1139, 11, 76, 150],
  barrel: [18, 174, 103, 107], barrel_small: [136, 193, 82, 85], barrel_flowers: [234, 170, 84, 114],
  crate: [343, 184, 91, 91], crate_small: [444, 214, 69, 60], apple_crate: [538, 184, 121, 94],
  apple_basket: [664, 182, 110, 92], sacks: [782, 188, 104, 91], hay: [901, 197, 101, 75],
  logs: [1015, 197, 113, 75], wheel: [1139, 182, 92, 92],
  market_stall: [8, 292, 215, 144], awning_red: [236, 318, 148, 120], awning_striped: [393, 320, 151, 117],
  banner_cream: [941, 310, 74, 116], banner_red: [1017, 310, 71, 116], banner_purple: [1092, 310, 74, 116],
  banner_blue: [1168, 310, 74, 115],
  well: [19, 445, 171, 181], fountain: [205, 482, 148, 110], barrel_fountain: [374, 509, 111, 84],
  birdbath: [509, 477, 101, 116], waterfall_rocks: [622, 480, 183, 112],
  window_lit: [828, 453, 110, 159], window_shutters: [964, 453, 134, 155], window_lattice: [1122, 452, 116, 151],
  gate_door: [898, 614, 169, 91],
  fence_a: [16, 646, 121, 66], fence_b: [160, 636, 131, 76], fence_c: [315, 630, 130, 84], fence_x: [465, 635, 111, 74],
  fence_picket: [596, 632, 111, 72], stone_wall: [727, 640, 148, 65], stone_wall_moss: [1085, 634, 154, 71],
  planter_crate: [14, 737, 120, 98], planter_stone: [152, 746, 127, 80], planter_log: [295, 743, 127, 80],
  planter_stone_yellow: [437, 735, 109, 98], planter_log_lavender: [562, 731, 138, 94],
  hanging_basket: [713, 720, 78, 109], pot_flowers: [1095, 732, 66, 98], pot_lavender: [1178, 729, 60, 100],
  bush_white: [15, 854, 105, 77], bush_pink: [134, 853, 94, 78], bush_hydrangea: [243, 848, 107, 83],
  bush_berries: [364, 850, 96, 80], bush_green: [473, 859, 92, 71], bush_yellow: [578, 857, 86, 71],
  bush_round: [676, 852, 90, 75], plant_leafy: [779, 855, 88, 73], plant_small: [879, 864, 79, 60],
  fern: [965, 849, 88, 80], plant_red: [1064, 854, 83, 74], vine_arch: [1162, 852, 74, 89],
  flowers_white: [19, 949, 83, 64], flowers_pink: [119, 952, 87, 62], flowers_yellow: [222, 955, 76, 58],
  lavender: [315, 944, 77, 70], flowers_blue: [408, 955, 76, 58], flowers_red: [502, 955, 75, 57],
  lily_of_valley: [595, 954, 67, 59], sunflowers: [682, 940, 87, 74], flowers_pink_big: [786, 953, 85, 61],
  foxglove: [889, 941, 73, 74], lilies: [981, 946, 83, 68], flowers_blue_big: [1083, 944, 66, 68],
  mushroom_red: [18, 1028, 95, 79], mushrooms_brown: [130, 1040, 79, 60], mushrooms_orange: [227, 1038, 79, 60],
  mushrooms_purple: [323, 1037, 69, 62], mushrooms_blue: [409, 1052, 60, 46],
  pebble: [495, 1067, 50, 30], rocks: [695, 1037, 92, 65], rock_moss: [797, 1035, 140, 73],
  rock_tall: [948, 1033, 109, 71], rock_big: [1068, 1021, 172, 89],
  stump: [13, 1125, 100, 52], stump_moss: [125, 1118, 101, 60], stump_hollow: [239, 1114, 100, 64],
  stump_flowers: [352, 1121, 87, 56], log: [572, 1122, 144, 56],
};

async function cutRects(src, rects, scale, prefix = '') {
  const sheet = despeckle(thresholdAlpha(await loadRGBA(src), 128), 40);
  return Promise.all(Object.entries(rects).map(async ([name, [x, y, w, h]]) => {
    const piece = crop(sheet, { x: x - 2, y: y - 2, w: w + 4, h: h + 4 });
    const box = alphaBounds(piece);
    return { name: `${prefix}${name}`, img: await scaled(crop(piece, box), scale) };
  }));
}

export function prepareProps(src) {
  return cutRects(src, PROP_RECTS, PROP_SCALE);
}

// ─── Objetos ────────────────────────────────────────────────────────────

/** items.png: cada objeto con su base de pasto (unión de sus componentes). */
export const ITEM_RECTS = {
  coin: [85, 73, 267, 214], heart: [484, 85, 267, 200], paw_gold: [900, 75, 276, 212],
  chest_closed: [67, 358, 316, 216], chest_open: [474, 322, 313, 252], key: [891, 340, 280, 236],
  lever: [68, 615, 312, 269], flag: [472, 605, 298, 291], button: [856, 699, 331, 186],
  bell: [37, 923, 268, 299], apple: [354, 964, 238, 249], bone: [640, 997, 247, 214],
  crystal: [950, 921, 274, 303],
};

/** Escalas por objeto (la bandera es la meta y conserva su altura de 48 px lógicos). */
const ITEM_SCALE = { flag: 0.5, bell: 0.27, default: 0.2 };

export async function prepareItems(src) {
  const sheet = despeckle(thresholdAlpha(await loadRGBA(src), 128), 40);
  const out = [];
  for (const [name, [x, y, w, h]] of Object.entries(ITEM_RECTS)) {
    const piece = crop(sheet, { x, y, w, h });
    const img = await scaled(crop(piece, alphaBounds(piece)), ITEM_SCALE[name] ?? ITEM_SCALE.default);
    out.push({ name, img });
  }
  // Estados derivados: campana apagada (receptor sin activar).
  const bell = out.find((e) => e.name === 'bell');
  out.push({ name: 'bell_off', img: desaturate(bell.img, 0.7, 0.8) });
  return out;
}

// ─── Enemigos y jefe ────────────────────────────────────────────────────

const ENEMY_ROWS = ['crow', 'slime', 'mole', 'bee'];
const ENEMY_GROUPS = ['idle', 'move', 'attack'];

/**
 * enemies.png: 4 filas (cuervo, slime floral, topo, abeja) × 12 poses
 * (reposo ×4, locomoción ×4, ataque ×4). Cuadros uniformes por enemigo,
 * anclados en la base. Sólo galería: no hay enemigos en los niveles actuales.
 */
export async function prepareEnemies(src) {
  const sheet = despeckle(thresholdAlpha(await loadRGBA(src), 128), 300);
  const rows = bands(sheet, 'y', 30).filter((b) => b[1] - b[0] > 60);
  if (rows.length !== 4) throw new Error(`enemies.png: se esperaban 4 filas y hay ${rows.length}`);
  const { list } = components(sheet, { gap: 2, minPixels: 2000 });
  const entries = [];
  const meta = {};
  for (const [r, [y0, y1]] of rows.entries()) {
    const comps = list.filter((c) => c.y + c.h / 2 >= y0 && c.y + c.h / 2 <= y1).sort((a, b) => a.x - b.x);
    if (comps.length !== 12) throw new Error(`enemies.png fila ${r}: ${comps.length} poses (se esperaban 12)`);
    const frames = await Promise.all(comps.map(async (c) => {
      const box = { x: c.x, y: y0, w: c.w, h: y1 - y0 + 1 };
      const tight = alphaBounds(sheet, box);
      return { img: await scaled(crop(sheet, tight), WORLD_ART_SCALE * 0.9), anchorX: (medianX(sheet, tight) - tight.x) * WORLD_ART_SCALE * 0.9 };
    }));
    const half = Math.ceil(Math.max(...frames.map((f) => Math.max(f.anchorX, f.img.width - f.anchorX)))) + 1;
    const fh = Math.max(...frames.map((f) => f.img.height)) + 1;
    frames.forEach((f, i) => {
      const frame = createImage(half * 2, fh);
      blit(frame, f.img, Math.round(half - f.anchorX), fh - f.img.height);
      entries.push({ name: `${ENEMY_ROWS[r]}_${ENEMY_GROUPS[Math.floor(i / 4)]}_${i % 4}`, img: frame });
    });
    meta[ENEMY_ROWS[r]] = { frameSize: { w: half * 2, h: fh }, groups: ENEMY_GROUPS };
  }
  return { entries, meta };
}

const BOSS_ROWS = ['idle', 'walk', 'windup', 'attack', 'hurt', 'defeat'];

/**
 * scarecrow.png: hoja aprox. 6×6 con fondo semitransparente (alfa ~40–60) que
 * se descarta con el umbral. Las celdas se recortan por su contenido real.
 */
export async function prepareBoss(src) {
  const sheet = despeckle(thresholdAlpha(await loadRGBA(src), 128), 80);
  const rows = bands(sheet, 'y', 6).filter((b) => b[1] - b[0] > 60);
  if (rows.length !== 6) throw new Error(`scarecrow.png: se esperaban 6 filas y hay ${rows.length}`);
  const cellW = sheet.width / 6;
  const scale = 0.55;
  const raw = [];
  for (const [r, [y0, y1]] of rows.entries()) {
    for (let c = 0; c < 6; c++) {
      const cell = { x: Math.round(c * cellW), y: y0, w: Math.round(cellW), h: y1 - y0 + 1 };
      const box = alphaBounds(sheet, cell);
      raw.push({
        name: `scarecrow_${BOSS_ROWS[r]}_${c}`,
        img: await scaled(crop(sheet, box), scale),
        ax: (medianX(sheet, box) - box.x) * scale,
        ay: (baselineY(sheet, box, 6) + 1 - box.y) * scale,
      });
    }
  }
  const half = Math.ceil(Math.max(...raw.map((f) => Math.max(f.ax, f.img.width - f.ax)))) + 1;
  const up = Math.ceil(Math.max(...raw.map((f) => f.ay))) + 1;
  const down = Math.ceil(Math.max(...raw.map((f) => f.img.height - f.ay))) + 1;
  const entries = raw.map((f) => {
    const frame = createImage(half * 2, up + down);
    blit(frame, f.img, Math.round(half - f.ax), Math.round(up - f.ay));
    return { name: f.name, img: frame };
  });
  return { entries, meta: { frameSize: { w: half * 2, h: up + down }, origin: { x: 0.5, y: up / (up + down) }, rows: BOSS_ROWS } };
}
