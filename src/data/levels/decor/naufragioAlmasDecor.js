/**
 * Decoración del nivel 3-1 (nivel 7, El naufragio de las almas). Sólo visual.
 * El paquete 07 no trae props de costa: se reutilizan rocas, cristales y
 * ruinas de los paquetes 04/06 (pendiente: props nativos de costa y barco).
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const NAUFRAGIO_ALMAS_DECOR = Object.freeze([
  // A — Playa
  { obj: 'mossy_rock', set: 'l6', x: 12, y: 35, alpha: 0.9 },
  { obj: 'crystal_rock', set: 'l6', x: 44, y: 35, alpha: 0.85 },
  { obj: 'mossy_rock', set: 'l6', x: 68, y: 35, flip: true },
  // B — Muelles
  { obj: 'gear_bronze', set: 'l3', x: 98, y: 35, alpha: 0.7 },
  { obj: 'crystal_teal', set: 'l4', x: 146, y: 35, alpha: 0.85 },
  // C — Gruta bioluminiscente
  { obj: 'waterfall_small', set: 'l4', x: 156, y: 35, alpha: 0.7 },
  { obj: 'crystal_blue', set: 'l6', x: 189, y: 35, alpha: 0.9 },
  { obj: 'crystal_violet', set: 'l4', x: 207, y: 35, alpha: 0.8 },
  { obj: 'crystal_blue', set: 'l6', x: 222, y: 35, flip: true, alpha: 0.85 },
  // D — Templo de las mareas
  { obj: 'ruins_pillars', set: 'l4', x: 232, y: 35, alpha: 0.75 },
  { obj: 'rune_stone', set: 'l6', x: 242, y: 35, alpha: 0.9 },
  { obj: 'ruin_arch', set: 'l4', x: 276, y: 35, alpha: 0.7 },
  // E — Abismo
  { obj: 'crystal_blue', set: 'l6', x: 290, y: 35, alpha: 0.85 },
  { obj: 'crystal_blue', set: 'l6', x: 314, y: 35, flip: true, alpha: 0.85 },
]);
