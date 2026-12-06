/**
 * Decoración del nivel 1-2 (sólo visual, sin física). Arte del paquete 02
 * (atlas de objetos `art-l2-objects`): `obj` = cuadro, `y` = fila donde apoya.
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable; los
 * arcos y columnas grandes van sobre el suelo, detrás del recorrido.
 */
export const JARDINES_PERDIDOS_DECOR = Object.freeze([
  // 1 — Entrada
  { obj: 'bush_flowers', x: 1, y: 35 },
  { obj: 'lamp', x: 9, y: 35 },
  { obj: 'lavender', x: 15, y: 35 },
  { obj: 'arch_flowers', x: 30, y: 35, alpha: 0.95 },
  { obj: 'urn', x: 38, y: 35 },
  { obj: 'lavender', x: 42, y: 35, flip: true },
  // 2 — Terrazas
  { obj: 'bush_flowers', x: 49, y: 35 },
  { obj: 'lavender', x: 55, y: 32 },
  { obj: 'urn_small', x: 62, y: 29 },
  { obj: 'cat_statue', x: 70, y: 26 },
  { obj: 'pillar_tall', x: 84, y: 35 },
  { obj: 'arch', x: 93, y: 35, alpha: 0.9 },
  // 3 — Ruinas
  { obj: 'pillar', x: 105, y: 21 },
  { obj: 'ruin_block', x: 116, y: 21 },
  { obj: 'urn_small', x: 122, y: 21 },
  { obj: 'crates', x: 132, y: 35 },
  { obj: 'barrel', x: 145, y: 35 },
  // 4 — Jardín de fuentes
  { obj: 'fountain', x: 151, y: 35 },
  { obj: 'lamp', x: 156, y: 35 },
  { obj: 'arch_wide', x: 170, y: 35, alpha: 0.9 },
  { obj: 'fountain', x: 175, y: 35, flip: true },
  { obj: 'bush_flowers', x: 185, y: 35 },
  { obj: 'lavender', x: 193, y: 35 },
  // 5 — Arena y salida
  { obj: 'pillar_tall', x: 204, y: 35 },
  { obj: 'arch_wide', x: 216, y: 35, alpha: 0.85 },
  { obj: 'pillar_tall', x: 228, y: 35 },
  { obj: 'lamp', x: 234, y: 35 },
  { obj: 'bush_flowers', x: 246, y: 35 },
  { obj: 'cat_statue', x: 248, y: 35 },
]);
