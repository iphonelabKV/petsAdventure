/**
 * Decoración del nivel 2-3 (nivel 6, El Árbol Ancestral). Sólo visual, sin física.
 *  - `set: 'l4'`: props del bosque del paquete 04 (reutilizados).
 *  - `set: 'l6'`: piezas del paquete 06 (raíces, troncos, enredaderas, runas).
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const ARBOL_ANCESTRAL_DECOR = Object.freeze([
  // A — Raíces profundas
  { obj: 'twisted_tree', set: 'l6', x: 10, y: 29, alpha: 0.85 },
  { obj: 'ferns_teal', set: 'l6', x: 18, y: 29, front: true },
  { obj: 'roots_arch', set: 'l6', x: 34, y: 35, alpha: 0.8 },
  { obj: 'thorn_vine', set: 'l6', x: 56, y: 35, front: true, alpha: 0.9 },
  { obj: 'shroom_purple', set: 'l6', x: 65, y: 35 },
  { obj: 'rune_pillar', set: 'l6', x: 83, y: 35, alpha: 0.85 },
  // B — Ramas elevadas
  { obj: 'tree_trunk', set: 'l6', x: 93, y: 35, alpha: 0.8 },
  { obj: 'hanging_vines', set: 'l6', x: 110, y: 22, alpha: 0.75 },
  { obj: 'hanging_vines', set: 'l6', x: 119, y: 22, flip: true, alpha: 0.75 },
  { obj: 'flower_blue', set: 'l6', x: 130, y: 35, front: true },
  { obj: 'mossy_rock', set: 'l6', x: 145, y: 35 },
  { obj: 'crystal_blue', set: 'l6', x: 150, y: 20, alpha: 0.9 },
  { obj: 'tree_stump', set: 'l6', x: 168, y: 35, alpha: 0.9 },
  // C — Cámara de vitalidad
  { obj: 'root_branch', set: 'l6', x: 180, y: 28, alpha: 0.7 },
  { obj: 'crystal_rock', set: 'l6', x: 199, y: 35 },
  { obj: 'flower_purple', set: 'l6', x: 217, y: 35, front: true },
  { obj: 'rune_stone', set: 'l6', x: 231, y: 35, alpha: 0.9 },
  { obj: 'mushroom_cluster', set: 'l4', x: 188, y: 35, alpha: 0.8 },
  // D — Corazón del árbol
  { obj: 'crystal_blue', set: 'l6', x: 246, y: 35, alpha: 0.85 },
  { obj: 'crystal_blue', set: 'l6', x: 282, y: 35, flip: true, alpha: 0.85 },
  { obj: 'ferns_teal', set: 'l6', x: 288, y: 35, front: true },
]);
