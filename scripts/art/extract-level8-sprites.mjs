/**
 * Extracción ÚNICA de los sprites del paquete 08 (se corre a mano, no en `npm run art`):
 *
 *   node scripts/art/extract-level8-sprites.mjs <ruta>/references/concepto_alternativo.png
 *
 * El paquete trae las criaturas sólo como recortes de referencia con fondo
 * (PATARIA_LEVEL_08/README.md). Este script recorta del póster conceptual cada
 * criatura SIN su rótulo, quita el fondo oscuro (relleno desde los bordes con
 * el color medido en el borde), conserva la figura principal y le devuelve
 * un contorno oscuro de 1 px. Resultado (sin texto, sin póster):
 *   PATARIA_LEVEL_08/assets/enemies/<especie>.png
 *   PATARIA_LEVEL_08/assets/boss/abyssara.png y abyssara_rage.png
 * El póster y `references/` no se copian al repositorio.
 */
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const POSTER = process.argv[2];
if (!POSTER) throw new Error('Uso: node scripts/art/extract-level8-sprites.mjs <concepto_alternativo.png>');
const OUT = 'PATARIA_LEVEL_08/assets';

// [x, y, w, h] dentro del póster (1536×1024), por encima de cada rótulo; tolerancia del fondo.
const CUTS = {
  'enemies/electricEel': [368, 322, 110, 86, 45],
  'enemies/armoredSeahorse': [488, 322, 108, 90, 45],
  'enemies/abyssalOctopus': [603, 322, 108, 86, 45],
  'enemies/lanternFish': [372, 459, 104, 80, 45],
  'enemies/atlanteanSentinel': [491, 459, 97, 82, 45],
  'enemies/ghostShark': [603, 456, 108, 84, 45],
  'boss/abyssara': [745, 312, 282, 135, 100],
};

async function key(left, top, width, height, tol) {
  const { data, info } = await sharp(POSTER).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const N = W * H;
  const edge = [];
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
  const med = (c) => { const v = edge.map((i) => data[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; };
  const bgColor = [med(0), med(1), med(2)];
  const isBg = (i) => Math.hypot(data[i * 4] - bgColor[0], data[i * 4 + 1] - bgColor[1], data[i * 4 + 2] - bgColor[2]) < tol;
  const bg = new Uint8Array(N);
  const stack = [...edge];
  while (stack.length) {
    const i = stack.pop();
    if (bg[i] || !isBg(i)) continue;
    bg[i] = 1;
    const x = i % W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (i >= W) stack.push(i - W);
    if (i < N - W) stack.push(i + W);
  }
  // Figura principal (8 vecinos).
  const label = new Int32Array(N).fill(-1);
  let best = -1;
  let bestN = 0;
  for (let s = 0, id = 0; s < N; s++) {
    if (bg[s] || label[s] >= 0) continue;
    let n = 0;
    const st = [s];
    label[s] = id;
    while (st.length) {
      const i = st.pop();
      n++;
      const x = i % W;
      const y = (i / W) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!bg[j] && label[j] < 0) { label[j] = id; st.push(j); }
      }
    }
    if (n > bestN) { bestN = n; best = id; }
    id++;
  }
  for (let i = 0; i < N; i++) if (label[i] !== best) data[i * 4 + 3] = 0;
  // Contorno oscuro de 1 px (el recorte se come el borde original).
  const alpha = Uint8Array.from({ length: N }, (_, i) => data[i * 4 + 3]);
  for (let i = 0; i < N; i++) {
    if (alpha[i]) continue;
    const x = i % W;
    const near = (x > 0 && alpha[i - 1]) || (x < W - 1 && alpha[i + 1]) || (i >= W && alpha[i - W]) || (i < N - W && alpha[i + W]);
    if (near) { data[i * 4] = 14; data[i * 4 + 1] = 16; data[i * 4 + 2] = 36; data[i * 4 + 3] = 255; }
  }
  return sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 0 }).png();
}

await mkdir(`${OUT}/enemies`, { recursive: true });
await mkdir(`${OUT}/boss`, { recursive: true });
for (const [name, [x, y, w, h, tol]] of Object.entries(CUTS)) {
  const png = await key(x, y, w, h, tol);
  await png.toFile(`${OUT}/${name}.png`);
  console.log('·', name);
}
// Pose de furia (fase 2): misma figura, más oscura y saturada.
await sharp(`${OUT}/boss/abyssara.png`).modulate({ brightness: 0.85, saturation: 1.35, hue: -25 }).png().toFile(`${OUT}/boss/abyssara_rage.png`);
console.log('Listo →', OUT);
