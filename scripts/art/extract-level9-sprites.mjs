/**
 * Extracción ÚNICA de los sprites del paquete 09 (se corre a mano, no en `npm run art`):
 *
 *   node scripts/art/extract-level9-sprites.mjs PATARIA_LEVEL_09/references
 *
 * El paquete trae las criaturas sólo como recortes de referencia con fondo
 * (PATARIA_LEVEL_09/README.md). Este script quita el fondo (relleno desde los
 * bordes con el color medido en el borde), conserva la figura principal y le
 * devuelve un contorno oscuro de 1 px. Resultado (sin texto ni paneles):
 *   PATARIA_LEVEL_09/assets/enemies/<especie>.png
 *   PATARIA_LEVEL_09/assets/boss/leviathor_<0..5>.png  (cabeza: de cerrada a rugido)
 *   PATARIA_LEVEL_09/assets/cutscene/purificacion.png   (ilustración, sin recortar)
 * `references/` no se copia al repositorio ni a dist.
 */
import { mkdir, copyFile } from 'node:fs/promises';
import sharp from 'sharp';

const REF = process.argv[2];
if (!REF) throw new Error('Uso: node scripts/art/extract-level9-sprites.mjs <PATARIA_LEVEL_09/references>');
const OUT = 'PATARIA_LEVEL_09/assets';

// Especie del juego ← recorte de referencia completo; tolerancia del fondo.
const ENEMIES = {
  abyssalManta: ['enemies/manta.png', 48],
  coralSnail: ['enemies/caracol.png', 48],
  spectralCorsair: ['enemies/corsario.png', 48],
  lionfish: ['enemies/pez_leon.png', 48],
  nauticalOrb: ['enemies/orbe.png', 48],
  tideGolem: ['enemies/golem.png', 48],
};
// Cabezas de Leviathor en la lámina (1536×1024): [x, y, w, h], de la boca cerrada al rugido.
const HEADS = [[18, 520, 100, 77], [120, 520, 107, 77], [234, 520, 113, 77], [348, 520, 122, 77], [470, 520, 122, 77], [594, 520, 122, 77]];

async function key(input, rect, tol) {
  let pipe = sharp(input);
  if (rect) pipe = pipe.extract({ left: rect[0], top: rect[1], width: rect[2], height: rect[3] });
  const { data, info } = await pipe.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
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
await mkdir(`${OUT}/cutscene`, { recursive: true });
for (const [id, [file, tol]] of Object.entries(ENEMIES)) {
  await (await key(`${REF}/${file}`, null, tol)).toFile(`${OUT}/enemies/${id}.png`);
  console.log('·', id);
}
for (const [i, rect] of HEADS.entries()) {
  await (await key(`${REF}/leviathor_sheet.png`, rect, 70)).toFile(`${OUT}/boss/leviathor_${i}.png`);
}
console.log('· leviathor (6 cabezas)');
await copyFile(`${REF}/cinematics/purificacion.png`, `${OUT}/cutscene/purificacion.png`);
console.log('Listo →', OUT);
