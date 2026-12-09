/**
 * Cuadros de animación generados desde UNA pose (paquetes que sólo traen una
 * imagen por criatura). Deforma la imagen por mapeo inverso con vecino más
 * cercano, así el pixel art no se suaviza. El arte mira a la derecha.
 *
 *  - walk(img, i, n): paso con piernas en tijera y cuerpo que sube y baja.
 *  - swim(img, i, n): onda que recorre el cuerpo hacia la cola (izquierda).
 *  - lean(img, amount): inclinación de todo el cuerpo (+ adelante, − atrás).
 */
import { createImage, crop } from './lib.mjs';

/** Recorta al rectángulo con pixeles visibles. */
function trim(img) {
  let x0 = img.width; let y0 = img.height; let x1 = -1; let y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (!img.data[(y * img.width + x) * 4 + 3]) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return x1 < 0 ? img : crop(img, { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
}

function warp(img, fn) {
  const m = Math.ceil(Math.max(img.width, img.height) * 0.12);
  const out = createImage(img.width + m * 2, img.height + m);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const [sx, sy] = fn(x - m, y - m);
      const ix = Math.round(sx);
      const iy = Math.round(sy);
      if (ix < 0 || iy < 0 || ix >= img.width || iy >= img.height) continue;
      const s = (iy * img.width + ix) * 4;
      const d = (y * out.width + x) * 4;
      for (let c = 0; c < 4; c++) out.data[d + c] = img.data[s + c];
    }
  }
  return trim(out);
}

export function walk(img, i, n) {
  const { width: W, height: H } = img;
  const p = (i / n) * Math.PI * 2;
  const leg = Math.sin(p) * W * 0.09;
  const bob = Math.abs(Math.cos(p)) * H * 0.07;
  const sway = Math.sin(p) * W * 0.03;
  return warp(img, (x, y) => {
    const rel = y / H;
    let dx = 0;
    if (rel > 0.62) dx = (x < W / 2 ? leg : -leg) * ((rel - 0.62) / 0.38);
    else dx = sway * (1 - rel / 0.62);
    const dy = -bob * Math.max(0, 1 - rel);
    return [x - dx, y - dy];
  });
}

export function swim(img, i, n) {
  const { width: W, height: H } = img;
  const p = (i / n) * Math.PI * 2;
  const amp = H * 0.07;
  return warp(img, (x, y) => {
    const tail = Math.max(0, 1 - x / W);
    const dy = Math.sin(p - (x / W) * Math.PI * 1.6) * amp * (0.25 + tail) + Math.sin(p) * H * 0.02;
    return [x, y - dy];
  });
}

export function lean(img, amount) {
  const { width: W, height: H } = img;
  return warp(img, (x, y) => {
    const dx = amount * W * Math.max(0, 1 - y / H);
    return [x - dx, y];
  });
}
