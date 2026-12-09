/**
 * Piezas para componer ilustraciones de escenas (1672×941) con los retratos
 * VERDADEROS del juego (pose del portal), nunca mascotas genéricas de las láminas.
 * Usado por prepare-level9.mjs (el 08 tiene su versión propia, anterior).
 */
import sharp from 'sharp';

export const CUT_W = 1672;
export const CUT_H = 941;
export const PET_ORDER = ['alma', 'zulu', 'lilo', 'paloma', 'jumperWireEstanito', 'manchis', 'poli'];

export async function loadPets(track = async (f) => f) {
  return Promise.all(PET_ORDER.map(async (id) => sharp(await track(`public/portal/img/pets/${id}-pose.webp`)).png().toBuffer()));
}

export const fog = () => Buffer.from(`<svg width="${CUT_W}" height="${CUT_H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0.55" stop-color="#06101e" stop-opacity="0"/><stop offset="0.85" stop-color="#06101e" stop-opacity="0.75"/>
  <stop offset="1" stop-color="#06101e" stop-opacity="0.95"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);

export const glow = (color, r, opacity = 0.6) => Buffer.from(`<svg width="${r * 2}" height="${r * 2}"><defs><radialGradient id="r"><stop offset="0" stop-color="${color}" stop-opacity="${opacity}"/>
  <stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${r}" cy="${r}" r="${r}" fill="url(#r)"/></svg>`);

/** Fila del equipo al pie de la escena. `order`: índices de PET_ORDER; desde `flipFrom` miran a la izquierda. */
export async function team(pets, { height = 250, y = CUT_H - 40, order = PET_ORDER.map((_, i) => i), flipFrom = 4 } = {}) {
  const sized = await Promise.all(order.map(async (i, k) => {
    let pipe = sharp(pets[i]).resize({ height, kernel: 'nearest' });
    if (k >= flipFrom) pipe = pipe.flop();
    const buf = await pipe.png().toBuffer();
    return { buf, width: (await sharp(buf).metadata()).width };
  }));
  const step = (CUT_W * 0.9) / sized.length;
  return [{ input: fog(), top: 0, left: 0 }, ...sized.map(({ buf, width }, k) => ({
    input: buf, top: Math.round(y - height + (k % 2) * 14), left: Math.round(CUT_W * 0.05 + step * k + step / 2 - width / 2),
  }))];
}
