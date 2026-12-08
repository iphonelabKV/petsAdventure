/**
 * Decoración del nivel 3-2 (nivel 8, Arrecifes Profundos). Sólo visual.
 * El paquete 08 no trae props submarinos: se reutilizan ruinas, cristales y
 * rocas de los paquetes 04/06 (pendiente: props nativos de ciudad sumergida).
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const ARRECIFES_PROFUNDOS_DECOR = Object.freeze([
  // A — Ciudad sumergida
  { obj: 'ruins_pillars', set: 'l4', x: 10, y: 35, alpha: 0.75 },
  { obj: 'ruin_arch', set: 'l4', x: 58, y: 35, alpha: 0.7 },
  { obj: 'rune_stone', set: 'l6', x: 84, y: 35, alpha: 0.85 },
  // B — Bosque de coral
  { obj: 'crystal_teal', set: 'l4', x: 120, y: 35, alpha: 0.85 },
  { obj: 'crystal_violet', set: 'l4', x: 133, y: 35, alpha: 0.8 },
  { obj: 'mossy_rock', set: 'l6', x: 145, y: 35, flip: true, alpha: 0.85 },
  // C — Cámara de presión
  { obj: 'gear_bronze', set: 'l3', x: 152, y: 35, alpha: 0.7 },
  { obj: 'ruins_pillars', set: 'l4', x: 184, y: 35, alpha: 0.7 },
  // D — Abismo silencioso
  { obj: 'crystal_blue', set: 'l6', x: 222, y: 35, alpha: 0.85 },
  { obj: 'ruin_arch', set: 'l4', x: 240, y: 35, alpha: 0.75 },
  { obj: 'crystal_blue', set: 'l6', x: 268, y: 35, flip: true, alpha: 0.85 },
  // E — Palacio
  { obj: 'ruins_pillars', set: 'l4', x: 286, y: 35, alpha: 0.7 },
  { obj: 'crystal_blue', set: 'l6', x: 332, y: 35, alpha: 0.85 },
]);
