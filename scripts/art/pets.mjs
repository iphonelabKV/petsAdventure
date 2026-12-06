/**
 * Mascotas: hojas 1254×1254 con poses en una disposición aproximada de 4×4.
 * No se asume un tamaño de celda: las filas/columnas se detectan por los
 * huecos transparentes reales y cada pose se recorta por su propio contorno.
 *
 * Cada mascota produce un atlas con cuadros del MISMO tamaño y la misma ancla
 * (patas al centro inferior), así una animación no "salta" entre cuadros.
 */
import {
  loadRGBA, thresholdAlpha, despeckle, bands, alphaBounds, medianX, baselineY,
  crop, scaled, createImage, blit, packAtlas,
} from './lib.mjs';

/** Nombre semántico de cada pose (fila, columna) verificado visualmente en las 7 hojas. */
export const POSE_GRID = [
  ['idle_0', 'idle_1', 'idle_2', 'idle_blink'],
  ['walk_0', 'walk_1', 'walk_2', 'walk_3'],
  ['jump_prep', 'jump_up', 'jump_fall', 'land'],
  ['ability_a', 'ability_b', 'hurt', 'victory'],
];

/**
 * Altura en el mundo (px lógicos) de la pose de reposo. Se elige para que el
 * dibujo acompañe la hitbox existente (que NO cambia) sin tapar el nivel.
 */
export const PETS = [
  { id: 'alma', file: 'alma.png', idleHeight: 24 },
  { id: 'zulu', file: 'zulu.png', idleHeight: 24 },
  { id: 'lilo', file: 'lilo.png', idleHeight: 24 },
  { id: 'paloma', file: 'paloma.png', idleHeight: 28 },
  { id: 'jumperWireEstanito', file: 'jumper_wire_estanito.png', idleHeight: 26, portrait: { cx: 0.68, cy: 0.36, size: 0.74 } },
  { id: 'manchis', file: 'manchis.png', idleHeight: 25, portrait: { cx: 0.68, cy: 0.36, size: 0.74 } },
  { id: 'poli', file: 'poli.png', idleHeight: 26, portrait: { cx: 0.68, cy: 0.36, size: 0.74 } },
];

/** Retrato: recorte cuadrado de la cabeza en la pose idle_0 (fracciones de su caja). */
const PORTRAIT = { cx: 0.7, cy: 0.33, size: 0.66 };
// Gatos: orejas altas → recorte algo mayor (override por mascota en PETS).

async function extractPoses(file) {
  const sheet = despeckle(thresholdAlpha(await loadRGBA(file), 128), 40);
  const rows = bands(sheet, 'y', 2).filter((b) => b[1] - b[0] > 40);
  const cols = bands(sheet, 'x', 2).filter((b) => b[1] - b[0] > 40);
  if (rows.length !== 4 || cols.length !== 4) {
    throw new Error(`${file}: se esperaban 4×4 poses y se detectaron ${rows.length}×${cols.length}`);
  }
  const poses = [];
  rows.forEach(([y0, y1], r) => cols.forEach(([x0, x1], c) => {
    const cell = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    const box = alphaBounds(sheet, cell);
    poses.push({
      name: POSE_GRID[r][c],
      box,
      anchorX: medianX(sheet, box),
      baseline: baselineY(sheet, box),
    });
  }));
  return { sheet, poses };
}

/**
 * @param zoom  píxeles de pantalla por píxel lógico (presentación Full HD = 3)
 */
export async function preparePet(pet, srcDir, zoom) {
  const { sheet, poses } = await extractPoses(`${srcDir}/${pet.file}`);
  const idle = poses.find((p) => p.name === 'idle_0');
  const scale = (pet.idleHeight * zoom) / (idle.baseline - idle.box.y + 1);

  // Escalar cada pose y medir su extensión respecto del ancla.
  const scaledPoses = await Promise.all(poses.map(async (p) => {
    const img = await scaled(crop(sheet, p.box), scale);
    const ax = (p.anchorX - p.box.x) * scale;
    const ay = (p.baseline + 1 - p.box.y) * scale;
    return { ...p, img, ax, ay };
  }));
  const half = Math.ceil(Math.max(...scaledPoses.map((p) => Math.max(p.ax, p.img.width - p.ax)))) + 2;
  const up = Math.ceil(Math.max(...scaledPoses.map((p) => p.ay))) + 2;
  const down = Math.ceil(Math.max(...scaledPoses.map((p) => p.img.height - p.ay))) + 1;
  const frameW = half * 2;
  const frameH = up + down;

  const entries = scaledPoses.map((p) => {
    const frame = createImage(frameW, frameH);
    blit(frame, p.img, Math.round(half - p.ax), Math.round(up - p.ay));
    return { name: p.name, img: frame };
  });
  // Orden fijo (no por altura) para que el atlas sea legible.
  const atlas = packAtlas(entries.map((e, i) => ({ ...e, order: i })), `${pet.id}.png`, { maxWidth: frameW * 4 + 12 });

  // Retrato de alta calidad desde la hoja original (escala media).
  const b = idle.box;
  const pc = { ...PORTRAIT, ...pet.portrait };
  const side = Math.round(b.h * pc.size);
  const portraitSrc = crop(sheet, {
    x: Math.round(b.x + b.w * pc.cx - side / 2),
    y: Math.max(b.y - 6, Math.round(b.y + b.h * pc.cy - side / 2)),
    w: side, h: side,
  });
  const portrait = await scaled(portraitSrc, 120 / side);

  // Versión grande de reposo/victoria para menú y selección (~70 px lógicos).
  const hiScale = (70 * zoom) / (idle.baseline - idle.box.y + 1);
  const hiNames = ['idle_0', 'idle_1', 'idle_2', 'idle_blink', 'victory'];
  const hi = await Promise.all(poses.filter((p) => hiNames.includes(p.name)).map(async (p) => {
    const img = await scaled(crop(sheet, p.box), hiScale);
    return { ...p, img, ax: (p.anchorX - p.box.x) * hiScale, ay: (p.baseline + 1 - p.box.y) * hiScale };
  }));
  const hiHalf = Math.ceil(Math.max(...hi.map((p) => Math.max(p.ax, p.img.width - p.ax)))) + 2;
  const hiUp = Math.ceil(Math.max(...hi.map((p) => p.ay))) + 2;
  const hiDown = Math.ceil(Math.max(...hi.map((p) => p.img.height - p.ay))) + 1;
  const hiEntries = hi.map((p) => {
    const frame = createImage(hiHalf * 2, hiUp + hiDown);
    blit(frame, p.img, Math.round(hiHalf - p.ax), Math.round(hiUp - p.ay));
    return { name: `${pet.id}_hi_${p.name}`, img: frame };
  });

  return {
    atlas,
    portrait,
    hiEntries,
    meta: {
      id: pet.id,
      source: `characters/${pet.file}`,
      scale: Number(scale.toFixed(4)),
      frameSize: { w: frameW, h: frameH },
      origin: { x: 0.5, y: Number((up / frameH).toFixed(4)) },
      hiOrigin: { x: 0.5, y: Number((hiUp / (hiUp + hiDown)).toFixed(4)) },
      poses: Object.fromEntries(poses.map((p) => [p.name, { sourceRect: p.box, anchor: { x: p.anchorX, y: p.baseline } }])),
    },
  };
}
