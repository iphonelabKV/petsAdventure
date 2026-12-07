/**
 * Utilidades de imagen para la preparación de arte (sólo Node, no van al bundle).
 * Trabajan sobre buffers RGBA crudos: { data: Uint8Array, width, height }.
 */
import sharp from 'sharp';

export async function loadRGBA(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

export function createImage(width, height) {
  return { data: new Uint8Array(width * height * 4), width, height };
}

export function crop(img, { x, y, w, h }) {
  const out = createImage(w, h);
  for (let row = 0; row < h; row++) {
    const sy = y + row;
    if (sy < 0 || sy >= img.height) continue;
    for (let col = 0; col < w; col++) {
      const sx = x + col;
      if (sx < 0 || sx >= img.width) continue;
      const si = (sy * img.width + sx) * 4;
      const di = (row * w + col) * 4;
      out.data[di] = img.data[si];
      out.data[di + 1] = img.data[si + 1];
      out.data[di + 2] = img.data[si + 2];
      out.data[di + 3] = img.data[si + 3];
    }
  }
  return out;
}

/** Copia `src` sobre `dst` en (x, y) con composición alfa "over". */
export function blit(dst, src, x, y) {
  for (let row = 0; row < src.height; row++) {
    const dy = y + row;
    if (dy < 0 || dy >= dst.height) continue;
    for (let col = 0; col < src.width; col++) {
      const dx = x + col;
      if (dx < 0 || dx >= dst.width) continue;
      const si = (row * src.width + col) * 4;
      const a = src.data[si + 3] / 255;
      if (a === 0) continue;
      const di = (dy * dst.width + dx) * 4;
      const da = dst.data[di + 3] / 255;
      const oa = a + da * (1 - a);
      for (let c = 0; c < 3; c++) {
        dst.data[di + c] = Math.round((src.data[si + c] * a + dst.data[di + c] * da * (1 - a)) / oa);
      }
      dst.data[di + 3] = Math.round(oa * 255);
    }
  }
}

/**
 * Alfa binario: elimina halos y fondos semitransparentes (alfa < thr) y vuelve
 * opaco el resto. No borra por color: el pelaje negro o blanco se conserva.
 */
export function thresholdAlpha(img, thr = 128) {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < thr) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; } else d[i + 3] = 255;
  }
  return img;
}

/** Fuerza opacidad total (para recortes interiores de tiles que traen alfa ~245). */
export function makeOpaque(img) {
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  return img;
}

/** Componentes conexas (8-vecinos, con tolerancia `gap`) sobre alfa > 0. */
export function components(img, { gap = 1, minPixels = 1 } = {}) {
  const { width: W, height: H, data } = img;
  const label = new Int32Array(W * H).fill(-1);
  const out = [];
  for (let i = 0; i < W * H; i++) {
    if (data[i * 4 + 3] === 0 || label[i] >= 0) continue;
    const id = out.length;
    let x0 = W; let y0 = H; let x1 = 0; let y1 = 0; let n = 0;
    const stack = [i];
    label[i] = id;
    while (stack.length) {
      const p = stack.pop();
      const x = p % W; const y = (p / W) | 0;
      n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -gap; dy <= gap; dy++) {
        for (let dx = -gap; dx <= gap; dx++) {
          const nx = x + dx; const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const q = ny * W + nx;
          if (data[q * 4 + 3] !== 0 && label[q] < 0) { label[q] = id; stack.push(q); }
        }
      }
    }
    out.push({ id, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n });
  }
  return { list: out.filter((c) => c.n >= minPixels), label };
}

/** Borra motas aisladas (componentes con menos de `minPixels` píxeles). */
export function despeckle(img, minPixels) {
  const { list, label } = components(img, { gap: 1 });
  const keep = new Set(list.filter((c) => c.n >= minPixels).map((c) => c.id));
  for (let i = 0; i < label.length; i++) {
    if (label[i] >= 0 && !keep.has(label[i])) img.data[i * 4 + 3] = 0;
  }
  return img;
}

/** Caja contenedora de los píxeles con alfa > 0 (o null si está vacía). */
export function alphaBounds(img, rect = { x: 0, y: 0, w: img.width, h: img.height }) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -1; let y1 = -1;
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] === 0) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Franjas (inicio, fin) donde la proyección de alfa supera 0, uniendo huecos < minGap. */
export function bands(img, axis, minGap = 8) {
  const len = axis === 'x' ? img.width : img.height;
  const counts = new Array(len).fill(0);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3]) counts[axis === 'x' ? x : y]++;
    }
  }
  const out = [];
  let start = -1;
  counts.forEach((c, i) => {
    if (c > 0 && start < 0) start = i;
    if (c === 0 && start >= 0) { out.push([start, i - 1]); start = -1; }
  });
  if (start >= 0) out.push([start, len - 1]);
  const merged = [];
  out.forEach((b) => {
    const last = merged[merged.length - 1];
    if (last && b[0] - last[1] < minGap) last[1] = b[1]; else merged.push([...b]);
  });
  return merged;
}

/** Mediana horizontal de los píxeles opacos (ancla estable, ignora estelas finas). */
export function medianX(img, rect) {
  const cols = [];
  for (let x = rect.x; x < rect.x + rect.w; x++) {
    let n = 0;
    for (let y = rect.y; y < rect.y + rect.h; y++) if (img.data[(y * img.width + x) * 4 + 3]) n++;
    cols.push(n);
  }
  const total = cols.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < cols.length; i++) {
    acc += cols[i];
    if (acc >= total / 2) return rect.x + i;
  }
  return rect.x + rect.w / 2;
}

/** Fila más baja con al menos `minCount` píxeles opacos (línea de apoyo de las patas). */
export function baselineY(img, rect, minCount = 4) {
  for (let y = rect.y + rect.h - 1; y >= rect.y; y--) {
    let n = 0;
    for (let x = rect.x; x < rect.x + rect.w; x++) if (img.data[(y * img.width + x) * 4 + 3]) n++;
    if (n >= minCount) return y;
  }
  return rect.y + rect.h - 1;
}

/** Redimensiona (lanczos3 con alfa premultiplicado) y limpia el alfa residual. */
export async function resize(img, width, height, { alphaFloor = 24, kernel = 'lanczos3' } = {}) {
  const { data, info } = await sharp(Buffer.from(img.data), {
    raw: { width: img.width, height: img.height, channels: 4 },
  }).resize(width, height, { kernel, fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const out = { data: new Uint8Array(data), width: info.width, height: info.height };
  for (let i = 3; i < out.data.length; i += 4) if (out.data[i] < alphaFloor) out.data[i] = 0;
  return out;
}

export function scaled(img, factor, opts) {
  return resize(img, Math.max(1, Math.round(img.width * factor)), Math.max(1, Math.round(img.height * factor)), opts);
}

/** Espejo horizontal y/o vertical. */
export function mirror(img, { h = false, v = false }) {
  const out = createImage(img.width, img.height);
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const sx = h ? img.width - 1 - x : x;
      const sy = v ? img.height - 1 - y : y;
      const si = (sy * img.width + sx) * 4;
      const di = (y * img.width + x) * 4;
      for (let c = 0; c < 4; c++) out.data[di + c] = img.data[si + c];
    }
  }
  return out;
}

/** Textura repetible sin costuras: [A | espejo(A)] (y opcionalmente también vertical). */
export function seamless(img, { vertical = false } = {}) {
  const w = img.width * 2;
  const h = vertical ? img.height * 2 : img.height;
  const out = createImage(w, h);
  blit(out, img, 0, 0);
  blit(out, mirror(img, { h: true }), img.width, 0);
  if (vertical) {
    blit(out, mirror(img, { v: true }), 0, img.height);
    blit(out, mirror(img, { h: true, v: true }), img.width, img.height);
  }
  return out;
}

/** Desatura y oscurece (estado "apagado" derivado, p. ej. checkpoint sin activar). */
export function desaturate(img, amount = 0.85, darken = 0.75) {
  const out = createImage(img.width, img.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const [r, g, b, a] = [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]];
    const l = 0.3 * r + 0.59 * g + 0.11 * b;
    out.data[i] = (r + (l - r) * amount) * darken;
    out.data[i + 1] = (g + (l - g) * amount) * darken;
    out.data[i + 2] = (b + (l - b) * amount) * darken;
    out.data[i + 3] = a;
  }
  return out;
}

export async function savePNG(img, file) {
  await sharp(Buffer.from(img.data), { raw: { width: img.width, height: img.height, channels: 4 } })
    .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
    .toFile(file);
}

/**
 * Empaqueta imágenes con nombre en un atlas (estantes) y devuelve
 * { image, json } con el formato "JSON Hash" que entiende Phaser.
 */
export function packAtlas(entries, imageName, { padding = 2, maxWidth = 2048 } = {}) {
  const sorted = [...entries].sort((a, b) => b.img.height - a.img.height);
  let x = padding; let y = padding; let rowH = 0; let width = 0;
  const placed = sorted.map((e) => {
    if (x + e.img.width + padding > maxWidth) { x = padding; y += rowH + padding; rowH = 0; }
    const p = { ...e, x, y };
    x += e.img.width + padding;
    rowH = Math.max(rowH, e.img.height);
    width = Math.max(width, x);
    return p;
  });
  const height = y + rowH + padding;
  const image = createImage(width, height);
  const frames = {};
  placed.forEach((p) => {
    blit(image, p.img, p.x, p.y);
    frames[p.name] = {
      frame: { x: p.x, y: p.y, w: p.img.width, h: p.img.height },
      rotated: false,
      trimmed: false,
      spriteSourceSize: { x: 0, y: 0, w: p.img.width, h: p.img.height },
      sourceSize: { w: p.img.width, h: p.img.height },
      ...(p.pivot ? { pivot: p.pivot } : {}),
    };
  });
  return { image, json: { frames, meta: { app: 'scripts/art/prepare-art.mjs', image: imageName, format: 'RGBA8888', size: { w: width, h: height }, scale: '1' } } };
}

/**
 * Quita el fondo claro de un tablero RGB (blanco o damero gris muy claro):
 * relleno por inundación desde los bordes sobre píxeles claros y poco
 * saturados. Los sprites tienen contorno oscuro, así el relleno no entra y
 * los blancos interiores (ojos, pétalos) se conservan.
 */
export function removeBoardBackground(img, { minLight = 168, maxSat = 22 } = {}) {
  const { width: W, height: H, data } = img;
  const passable = (i) => {
    const r = data[i * 4]; const g = data[i * 4 + 1]; const b = data[i * 4 + 2];
    const mx = Math.max(r, g, b); const mn = Math.min(r, g, b);
    return data[i * 4 + 3] > 0 && mn >= minLight && mx - mn <= maxSat;
  };
  const seen = new Uint8Array(W * H);
  const stack = [];
  const push = (i) => { if (!seen[i] && passable(i)) { seen[i] = 1; stack.push(i); } };
  for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (stack.length) {
    const p = stack.pop();
    const x = p % W; const y = (p / W) | 0;
    data[p * 4 + 3] = 0;
    if (x > 0) push(p - 1);
    if (x < W - 1) push(p + 1);
    if (y > 0) push(p - W);
    if (y < H - 1) push(p + W);
  }
  return img;
}

/**
 * Bolsillos de fondo encerrados dentro de un sprite (p. ej. huecos entre
 * hojas y raíces): componentes casi blancos y sin saturación de al menos
 * `minPixels`. Los brillos chicos (ojos) y los blancos con tinte (dientes,
 * pétalos crema) no se tocan.
 */
export function removeEnclosedBackground(img, { minLight = 238, maxSat = 10, minPixels = 30 } = {}) {
  const { width: W, height: H, data } = img;
  const isBg = (i) => {
    const r = data[i * 4]; const g = data[i * 4 + 1]; const b = data[i * 4 + 2];
    return data[i * 4 + 3] > 0 && Math.min(r, g, b) >= minLight && Math.max(r, g, b) - Math.min(r, g, b) <= maxSat;
  };
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !isBg(i)) continue;
    const region = [];
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const p = stack.pop();
      region.push(p);
      const x = p % W; const y = (p / W) | 0;
      const near = [x > 0 && p - 1, x < W - 1 && p + 1, y > 0 && p - W, y < H - 1 && p + W];
      near.forEach((q) => { if (q !== false && !seen[q] && isBg(q)) { seen[q] = 1; stack.push(q); } });
    }
    if (region.length >= minPixels) region.forEach((p) => { data[p * 4 + 3] = 0; });
  }
  return img;
}
