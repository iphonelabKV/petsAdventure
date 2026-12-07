/**
 * Recortes de láminas de arte compartidos por los scripts de preparación
 * (prepare-level2.mjs, prepare-level3.mjs). Sólo Node.
 */
import { writeFile } from 'node:fs/promises';
import {
  crop, createImage, blit, components, alphaBounds, medianX, baselineY, scaled, packAtlas, savePNG, removeEnclosedBackground,
} from './lib.mjs';

/** Recorte limpio: rectángulo → componente principal (y lo que lo toca). */
export function cut(board, [x, y, w, h], { clean = removeEnclosedBackground, keepAll = false } = {}) {
  const piece = clean(crop(board, { x, y, w, h }));
  if (keepAll) {
    // Figuras formadas por varias piezas (enjambres, efectos): se conserva todo.
    const b = alphaBounds(piece);
    return b ? crop(piece, b) : piece;
  }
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
export async function normalizeFrames(board, prefix, { frames, target, ref }, cutOpts = {}) {
  const raw = Object.fromEntries(Object.entries(frames).map(([name, rect]) => [name, cut(board, rect, cutOpts)]));
  return normalizeImages(raw, prefix, { target, ref });
}

/** Igual que normalizeFrames, con los cuadros ya recortados ({ pose: imagen }). */
export async function normalizeImages(raw, prefix, { target, ref }) {
  const frames = raw;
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

/** Escribe un atlas PNG + JSON (formato JSON Hash de Phaser) en `outDir`. */
export async function writeAtlas(outDir, publicDir, name, entries, opts = {}) {
  const { image, json } = packAtlas(entries, `${name}.png`, { maxWidth: opts.maxWidth ?? 2048 });
  await savePNG(image, `${outDir}/${name}.png`);
  await writeFile(`${outDir}/${name}.json`, JSON.stringify(json, null, 1));
  return { image: `${publicDir}/${name}.png`, json: `${publicDir}/${name}.json`, size: json.meta.size, frames: Object.keys(json.frames).length };
}
