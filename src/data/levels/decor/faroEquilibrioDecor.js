/**
 * Decoración del nivel 3-3 (nivel 9, El Faro del Equilibrio). Sólo visual.
 * El paquete 09 no trae props separados: se reutilizan ruinas, rocas,
 * cristales y engranajes de los paquetes 03/04/06 (pendiente: props nativos
 * del faro, barcos y observatorio).
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const FARO_EQUILIBRIO_DECOR = Object.freeze([
  // 1 — Acantilados
  { obj: 'mossy_rock', set: 'l6', x: 4, y: 35, alpha: 0.85 },
  { obj: 'crystal_rock', set: 'l6', x: 66, y: 35, alpha: 0.85 },
  { obj: 'waterfall_small', set: 'l4', x: 79, y: 35, alpha: 0.65 },
  // 2 — Observatorio
  { obj: 'ruins_pillars', set: 'l4', x: 88, y: 35, alpha: 0.7 },
  { obj: 'gear_bronze', set: 'l3', x: 118, y: 35, alpha: 0.75 },
  { obj: 'ruin_arch', set: 'l4', x: 124, y: 35, alpha: 0.7 },
  { obj: 'crystal_violet', set: 'l4', x: 158, y: 35, alpha: 0.8 },
  // 3 — Fosa Nautilus
  { obj: 'crystal_teal', set: 'l4', x: 166, y: 35, alpha: 0.85 },
  { obj: 'crystal_blue', set: 'l6', x: 210, y: 38, alpha: 0.8 },
  { obj: 'mossy_rock', set: 'l6', x: 238, y: 35, flip: true, alpha: 0.85 },
  // 4 — Cementerio de barcos
  { obj: 'ruin_arch', set: 'l4', x: 248, y: 35, alpha: 0.6 },
  { obj: 'gear_bronze', set: 'l3', x: 282, y: 35, alpha: 0.65 },
  { obj: 'rune_stone', set: 'l6', x: 322, y: 35, alpha: 0.85 },
  // 5 — Ascenso del faro
  { obj: 'ruins_pillars', set: 'l4', x: 368, y: 35, alpha: 0.7 },
  // 6 — Cúpula del equilibrio
  { obj: 'crystal_blue', set: 'l6', x: 381, y: 35, alpha: 0.85 },
  { obj: 'ruins_pillars', set: 'l4', x: 446, y: 35, alpha: 0.7 },
  { obj: 'crystal_violet', set: 'l4', x: 460, y: 35, flip: true, alpha: 0.8 },
]);
