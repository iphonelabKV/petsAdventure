/**
 * Interfaz medieval (ui/medieval_ui.png). Se extraen piezas individuales sin
 * texto horneado: todo número, nombre o estado se dibuja en el juego.
 * NO se usan los retratos genéricos (perro, conejo, pájaro) de la hoja.
 */
import { loadRGBA, createImage, thresholdAlpha, despeckle, crop, alphaBounds, scaled } from './lib.mjs';

/** Rectángulos (x, y, w, h) medidos con find-components.mjs y zoom visual. */
export const UI_RECTS = {
  heart_full: [541, 220, 41, 38],
  heart_empty: [541, 276, 40, 37],
  icon_coin: [868, 202, 73, 72],
  icon_paw: [965, 203, 78, 68],
  icon_bag: [1072, 196, 84, 93],
  icon_chest: [1162, 201, 103, 88],
  icon_lantern: [1358, 198, 56, 93],
  icon_flag: [1075, 304, 67, 103],
  icon_banner: [1150, 302, 56, 102],
  icon_signpost: [1219, 306, 63, 98],
  icon_portal: [1286, 306, 151, 100],
  counter_coin: [755, 38, 317, 121],
  counter_paw: [1100, 32, 312, 126],
  slot: [581, 390, 63, 66],
  slots_bar: [527, 344, 557, 159],
  frame_portrait: [28, 378, 156, 157],
  btn_play: [17, 551, 168, 73], btn_play_hover: [193, 558, 141, 66], btn_play_down: [341, 558, 157, 66],
  btn_ok: [17, 632, 168, 66], btn_ok_hover: [193, 632, 141, 66], btn_ok_down: [340, 632, 163, 66],
  btn_cancel: [16, 708, 169, 68], btn_cancel_hover: [193, 707, 141, 69], btn_cancel_down: [341, 708, 160, 67],
  btn_back: [16, 785, 169, 68], btn_back_hover: [192, 785, 142, 68], btn_back_down: [340, 785, 160, 68],
  panel_board: [19, 866, 490, 133],
  panel_dialog: [518, 498, 573, 217],
  panel_scroll: [1094, 417, 344, 434],
  divider_paw: [65, 1006, 393, 58],
  divider_paw_small: [498, 979, 276, 52],
  divider_flower: [797, 982, 273, 48],
  divider_lavender: [1100, 974, 333, 52],
};

/** Interior del marco de retrato (zona donde la hoja trae una silueta de gato). */
const PORTRAIT_INTERIOR = { x: 54, y: 402, w: 112, h: 112 };

/**
 * Borra la silueta del marco vacío pintando sólo los píxeles marrones del
 * interior (el dorado del marco, hojas y flores no se tocan). Corrección
 * localizada y documentada.
 */
function clearPortraitInterior(sheet) {
  const { x, y, w, h } = PORTRAIT_INTERIOR;
  const samples = [];
  const isBrown = (r, g, b) => r > 50 && r < 150 && g > 30 && g < 105 && b > 20 && b < 90 && r > g && g >= b - 5;
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * sheet.width + xx) * 4;
      const [r, g, b] = [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]];
      if (isBrown(r, g, b)) samples.push(r + g + b);
    }
  }
  samples.sort((a, b) => a - b);
  // Tono de fondo = el más claro de los marrones (la silueta es más oscura).
  const target = samples[Math.floor(samples.length * 0.8)];
  let ref = null;
  for (let yy = y; yy < y + h && !ref; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * sheet.width + xx) * 4;
      const [r, g, b] = [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]];
      if (isBrown(r, g, b) && r + g + b === target) { ref = [r, g, b]; break; }
    }
  }
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * sheet.width + xx) * 4;
      if (!isBrown(sheet.data[i], sheet.data[i + 1], sheet.data[i + 2])) continue;
      // Viñeta suave hacia los bordes para no quedar plano.
      const dx = (xx - (x + w / 2)) / (w / 2); const dy = (yy - (y + h / 2)) / (h / 2);
      const shade = 1 - 0.18 * Math.min(1, dx * dx + dy * dy);
      sheet.data[i] = ref[0] * shade; sheet.data[i + 1] = ref[1] * shade; sheet.data[i + 2] = ref[2] * shade;
    }
  }
}

/** Escala de cada pieza al empaquetar (1 = tamaño original en px de pantalla). */
const UI_SCALE = { slots_bar: 0.75, panel_scroll: 0.8, frame_portrait: 0.75, default: 1 };

export async function prepareUi(src) {
  const sheet = despeckle(thresholdAlpha(await loadRGBA(src), 128), 30);
  clearPortraitInterior(sheet);
  const pieces = await Promise.all(Object.entries(UI_RECTS).map(async ([name, [x, y, w, h]]) => {
    const piece = crop(sheet, { x, y, w, h });
    const img = crop(piece, alphaBounds(piece));
    const s = UI_SCALE[name] ?? UI_SCALE.default;
    return { name, img: s === 1 ? img : await scaled(img, s) };
  }));
  const byName = Object.fromEntries(pieces.map((p) => [p.name, p.img]));
  return [...pieces, ...blankButtons(byName), ...(await ninePanels())];
}

// ─── Piezas escalables (actualización de menú) ───────────────────────────

/** Ancho de la cápsula de botón sin las hojas (= cuadro "hover" de la hoja). */
const CAPSULE_WIDTH = 141;
/** Columnas fijas de cada extremo (esquinas octogonales del botón). */
export const BUTTON_CAP = 40;

/**
 * Botones sin ícono para escalar horizontalmente (3-slice): se toma la
 * cápsula de la hoja (sin las hojas laterales) y se reemplaza la zona central,
 * donde estaba el ícono, repitiendo una columna lisa del propio botón.
 * Estados: normal / hover / down, con los mismos colores de la hoja.
 */
function blankButtons(byName) {
  const out = [];
  for (const kind of ['play', 'ok', 'cancel', 'back']) {
    // El cuadro "normal" de la hoja trae hojas pegadas a la izquierda que no se
    // separan limpio: el normal se deriva del hover (sin hojas) un poco más oscuro.
    const sources = {
      '': [byName[`btn_${kind}_hover`], 0.88],
      _hover: [byName[`btn_${kind}_hover`], 1],
      _down: [byName[`btn_${kind}_down`], 1],
    };
    for (const [suffix, [img, light]] of Object.entries(sources)) {
      const capsule = crop(img, { x: 0, y: 0, w: CAPSULE_WIDTH, h: img.height });
      if (light !== 1) {
        for (let i = 0; i < capsule.data.length; i += 4) {
          for (let c = 0; c < 3; c++) capsule.data[i + c] = Math.round(capsule.data[i + c] * light);
        }
      }
      const blank = createImage(capsule.width, capsule.height);
      blank.data.set(capsule.data);
      const sampleX = BUTTON_CAP - 4;
      for (let yy = 0; yy < blank.height; yy++) {
        for (let xx = BUTTON_CAP - 2; xx < blank.width - BUTTON_CAP + 2; xx++) {
          const si = (yy * blank.width + sampleX) * 4;
          const di = (yy * blank.width + xx) * 4;
          for (let c = 0; c < 4; c++) blank.data[di + c] = capsule.data[si + c];
        }
      }
      out.push({ name: `btn9_${kind}${suffix}`, img: blank });
    }
  }
  return out;
}

/**
 * Paneles para Nine Slice, dibujados en px de pantalla con la paleta de la
 * hoja (madera, oro, pergamino). Los bordes son uniformes: se pueden estirar
 * a cualquier tamaño sin deformar las esquinas. Medidas de corte en
 * NINE_SLICES (src/ui/medievalUi.js usa los mismos valores).
 */
export const NINE_SLICES = {
  nine_wood: 30,
  nine_parchment: 24,
  nine_inset: 14,
  nine_glow: 20,
};

async function svgImage(width, height, body) {
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  return loadRGBA(Buffer.from(svg));
}

async function ninePanels() {
  const wood = await svgImage(96, 96, `
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe9a3"/><stop offset="0.45" stop-color="#f2b83f"/><stop offset="1" stop-color="#b8741e"/>
      </linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7d4b27"/><stop offset="1" stop-color="#5b3219"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="94" height="94" rx="16" fill="#2b1a10"/>
    <rect x="4" y="4" width="88" height="88" rx="13" fill="url(#gold)"/>
    <rect x="10" y="10" width="76" height="76" rx="8" fill="#3b2212"/>
    <rect x="12" y="12" width="72" height="72" rx="7" fill="url(#wood)"/>
    <rect x="12" y="12" width="72" height="3" rx="1.5" fill="#9a6538" opacity="0.6"/>
    <rect x="6" y="6" width="84" height="2" rx="1" fill="#fff4cc" opacity="0.7"/>`);
  const parchment = await svgImage(80, 80, `
    <defs>
      <linearGradient id="p" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f8ead0"/><stop offset="1" stop-color="#ead3a4"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="78" height="78" rx="11" fill="#3b2414"/>
    <rect x="3" y="3" width="74" height="74" rx="9" fill="#a9733f"/>
    <rect x="6" y="6" width="68" height="68" rx="7" fill="url(#p)"/>
    <rect x="9" y="9" width="62" height="62" rx="5" fill="none" stroke="#c79a62" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.8"/>`);
  const inset = await svgImage(40, 40, `
    <rect x="1" y="1" width="38" height="38" rx="7" fill="#d9a441"/>
    <rect x="3" y="3" width="34" height="34" rx="5" fill="#2e1b0e"/>
    <rect x="3" y="3" width="34" height="4" rx="2" fill="#000" opacity="0.25"/>`);
  const glow = await svgImage(64, 64, `
    <defs><radialGradient id="g" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.55" stop-color="#ffe08a" stop-opacity="0"/>
      <stop offset="0.8" stop-color="#ffe08a" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>
    <rect x="0" y="0" width="64" height="64" rx="18" fill="url(#g)"/>
    <rect x="8" y="8" width="48" height="48" rx="10" fill="none" stroke="#fff1b8" stroke-width="3"/>`);
  return [
    { name: 'nine_wood', img: wood },
    { name: 'nine_parchment', img: parchment },
    { name: 'nine_inset', img: inset },
    { name: 'nine_glow', img: glow },
  ];
}
