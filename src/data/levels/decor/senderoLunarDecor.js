/**
 * Decoración del nivel 2-2 (nivel 5, Sendero Encantado II). Sólo visual, sin física.
 *  - `set: 'l4'`: props del bosque del paquete 04 (reutilizados).
 *  - `set: 'l5'`: piezas sueltas del paquete 05 (árbol, estandarte, faroles, piedras).
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const SENDERO_LUNAR_DECOR = Object.freeze([
  // A — Sendero lunar
  { obj: 'ancient_tree', set: 'l5', x: 8, y: 35, alpha: 0.8 },
  { obj: 'lantern_small', set: 'l5', x: 18, y: 35 },
  { obj: 'mushroom_big', set: 'l4', x: 24, y: 35 },
  { obj: 'fern', set: 'l4', x: 35, y: 35, front: true },
  { obj: 'stepping_stones', set: 'l5', x: 46, y: 35, alpha: 0.9 },
  { obj: 'rune_stone_moon', set: 'l4', x: 54, y: 35 },
  { obj: 'flowers_glow', set: 'l4', x: 68, y: 35 },
  { obj: 'moon_banner', set: 'l5', x: 82, y: 35 },
  // B — Terrazas y raíces
  { obj: 'ruins_pillars', set: 'l4', x: 92, y: 35, alpha: 0.8 },
  { obj: 'crystal_teal', set: 'l4', x: 111, y: 35 },
  { obj: 'root_island', set: 'l5', x: 121, y: 21, alpha: 0.85 },
  { obj: 'root_island', set: 'l5', x: 131, y: 21, flip: true, alpha: 0.85 },
  { obj: 'roots_big', set: 'l4', x: 136, y: 35, alpha: 0.85 },
  { obj: 'mushroom_cluster', set: 'l4', x: 142, y: 35 },
  { obj: 'lantern_small', set: 'l5', x: 152, y: 35 },
  { obj: 'ancient_tree', set: 'l5', x: 166, y: 35, flip: true, alpha: 0.75 },
  { obj: 'bush_violet', set: 'l4', x: 173, y: 35, front: true },
  // C — Antesala
  { obj: 'cobweb', set: 'l4', x: 184, y: 31, alpha: 0.7 },
  { obj: 'crystal_violet', set: 'l4', x: 192, y: 35 },
  { obj: 'lantern_small', set: 'l5', x: 201, y: 35 },
  { obj: 'statue_owl', set: 'l4', x: 211, y: 35, alpha: 0.9 },
  { obj: 'moon_banner', set: 'l5', x: 219, y: 35 },
  // D — Santuario aéreo
  { obj: 'ruins_arch', set: 'l4', x: 240, y: 35, alpha: 0.6 },
  { obj: 'waterfall', set: 'l4', x: 250, y: 35, alpha: 0.45 },
  { obj: 'moon_banner', set: 'l5', x: 261, y: 35, flip: true },
  { obj: 'flowers_glow', set: 'l4', x: 274, y: 35 },
]);
