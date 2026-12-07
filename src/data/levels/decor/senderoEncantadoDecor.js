/**
 * Decoración del nivel 2-1 (nivel 4, Sendero Encantado). Sólo visual, sin física.
 *  - `obj` + `set: 'l4'`: atlas de objetos y decoración del paquete 04.
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const SENDERO_ENCANTADO_DECOR = Object.freeze([
  // A — Entrada al bosque
  { obj: 'tree_arch', set: 'l4', x: 9, y: 35, alpha: 0.85 },
  { obj: 'mushroom_big', set: 'l4', x: 24, y: 35 },
  { obj: 'lantern_flower', set: 'l4', x: 37, y: 35 },
  { obj: 'fern', set: 'l4', x: 42, y: 35, front: true },
  { obj: 'rune_stone_spiral', set: 'l4', x: 55, y: 35 },
  { obj: 'mushroom_cluster', set: 'l4', x: 63, y: 35 },
  { obj: 'vines_glow', set: 'l4', x: 47, y: 26, alpha: 0.8 },
  { obj: 'flowers_glow', set: 'l4', x: 69, y: 35 },
  { obj: 'statue_owl', set: 'l4', x: 30, y: 23, alpha: 0.9 },
  // B — Plataformas vivas y ruinas
  { obj: 'ruins_pillars', set: 'l4', x: 80, y: 35, alpha: 0.8 },
  { obj: 'waterfall_small', set: 'l4', x: 92, y: 35, alpha: 0.85 },
  { obj: 'lantern_post', set: 'l4', x: 99, y: 35 },
  { obj: 'ruin_arch', set: 'l4', x: 108, y: 29, alpha: 0.7 },
  { obj: 'crystal_teal', set: 'l4', x: 119, y: 35 },
  { obj: 'mushroom_tree', set: 'l4', x: 125, y: 35, alpha: 0.75 },
  { obj: 'firefly_jar', set: 'l4', x: 137, y: 25 },
  { obj: 'log_hollow', set: 'l4', x: 140, y: 35, alpha: 0.9 },
  { obj: 'bush_violet', set: 'l4', x: 145, y: 35, front: true },
  // C — Sendero profundo
  { obj: 'roots_big', set: 'l4', x: 152, y: 35, alpha: 0.85 },
  { obj: 'crystal_violet', set: 'l4', x: 157, y: 35 },
  { obj: 'vines_a', set: 'l4', x: 170, y: 31, alpha: 0.85 },
  { obj: 'vines_b', set: 'l4', x: 180, y: 31, alpha: 0.85 },
  { obj: 'rune_stone_tree', set: 'l4', x: 174, y: 29 },
  { obj: 'cobweb', set: 'l4', x: 190, y: 31, alpha: 0.7 },
  { obj: 'statue_fox', set: 'l4', x: 203, y: 35, alpha: 0.85 },
  { obj: 'waterfall', set: 'l4', x: 197, y: 35, alpha: 0.8 },
  { obj: 'chimes', set: 'l4', x: 211, y: 27, alpha: 0.9 },
  { obj: 'mushrooms_small', set: 'l4', x: 219, y: 35, front: true },
  // D — Claro ritual
  { obj: 'banner_post', set: 'l4', x: 228, y: 35 },
  { obj: 'statue_stag', set: 'l4', x: 237, y: 35, alpha: 0.75 },
  { obj: 'rune_stone_moon', set: 'l4', x: 245, y: 35, alpha: 0.85 },
  { obj: 'rune_stone_spiral', set: 'l4', x: 256, y: 35, alpha: 0.85 },
  { obj: 'crystal_teal', set: 'l4', x: 265, y: 35 },
  { obj: 'lantern_flower', set: 'l4', x: 275, y: 35 },
  { obj: 'stump_glow', set: 'l4', x: 288, y: 35 },
  { obj: 'mushroom_cluster', set: 'l4', x: 297, y: 35 },
]);
