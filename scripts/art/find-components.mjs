/**
 * Herramienta de medición: lista los contornos (alfa > umbral) de una hoja y
 * guarda una vista con cajas numeradas.
 *   node scripts/art/find-components.mjs <png> <vista.png> [umbral=128] [minPx=400] [tolerancia=2]
 */
import sharp from 'sharp';
const [file, out, thrArg, minArg, gapArg] = process.argv.slice(2);
const THR = Number(thrArg ?? 128), MIN = Number(minArg ?? 400), GAP = Number(gapArg ?? 2);
const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const solid = new Uint8Array(W * H);
for (let i = 0; i < W * H; i++) solid[i] = data[i * 4 + 3] > THR ? 1 : 0;
// dilate by GAP to merge near pixels
const lab = new Int32Array(W * H).fill(-1);
const boxes = [];
for (let i = 0; i < W * H; i++) {
  if (!solid[i] || lab[i] >= 0) continue;
  const id = boxes.length; let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
  const st = [i]; lab[i] = id;
  while (st.length) {
    const p = st.pop(); const x = p % W, y = (p / W) | 0; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    for (let dy = -GAP; dy <= GAP; dy++) for (let dx = -GAP; dx <= GAP; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = ny * W + nx; if (solid[q] && lab[q] < 0) { lab[q] = id; st.push(q); }
    }
  }
  boxes.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, n });
}
const big = boxes.filter(b => b.n >= MIN).sort((a, b) => (Math.round(a.y / 60) - Math.round(b.y / 60)) || a.x - b.x);
big.forEach((b, i) => console.log(i, b.x, b.y, b.w, b.h, b.n));
const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${big.map((b, i) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="none" stroke="#00ffff" stroke-width="2"/><text x="${b.x + 2}" y="${b.y + 14}" font-size="16" fill="#ffff00" stroke="#000" stroke-width="3" paint-order="stroke">${i}</text>`).join('')}</svg>`;
await sharp({ create: { width: W, height: H, channels: 4, background: '#404048' } })
  .composite([{ input: file }, { input: Buffer.from(svg) }]).png().toFile(out);
