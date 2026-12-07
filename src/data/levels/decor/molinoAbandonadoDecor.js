/**
 * Decoración del nivel 1-3 (sólo visual, sin física).
 *  - `obj`: atlas de objetos del paquete 02 (faroles, barriles, cajas, columnas…)
 *  - `obj` + `set: 'l3'`: atlas de objetos del paquete 03 (engranajes, plataforma colgante…)
 * Regla: nada decorativo se ubica donde parezca una plataforma pisable.
 */
export const MOLINO_ABANDONADO_DECOR = Object.freeze([
  // 1 — Campos dorados
  { obj: 'bush_flowers', x: 1, y: 35 },
  { obj: 'lamp', x: 10, y: 35 },
  { obj: 'crates', x: 36, y: 35 },
  { obj: 'barrel', x: 41, y: 35 },
  { obj: 'lavender', x: 47, y: 35 },
  { obj: 'urn_small', x: 63, y: 29 },
  // 2 — Interior del molino
  { obj: 'barrel', x: 77, y: 35 },
  { obj: 'gear_bronze', set: 'l3', x: 92, y: 30, scale: 1.6, alpha: 0.55 },
  { obj: 'hanging_platform', set: 'l3', x: 116, y: 22, alpha: 0.7 },
  { obj: 'crates', x: 111, y: 23 },
  { obj: 'gear_silver', set: 'l3', x: 138, y: 29, scale: 1.4, alpha: 0.5 },
  // 3 — Catacumbas
  { obj: 'pillar', x: 147, y: 35 },
  { obj: 'urn', x: 165, y: 35 },
  { obj: 'gear_bronze', set: 'l3', x: 184, y: 27, scale: 1.3, alpha: 0.5 },
  { obj: 'pillar', x: 196, y: 35 },
  { obj: 'barrel', x: 210, y: 35 },
  // 4 — Torre
  { obj: 'gear_silver', set: 'l3', x: 238, y: 30, scale: 2, alpha: 0.45 },
  { obj: 'lamp', x: 226, y: 12 },
  { obj: 'crates', x: 256, y: 35 },
  // 5 — Arena y salida
  { obj: 'pillar_tall', x: 266, y: 35 },
  { obj: 'pillar_tall', x: 298, y: 35 },
  { obj: 'lamp', x: 304, y: 35 },
  { obj: 'bush_flowers', x: 314, y: 35 },
  { obj: 'lavender', x: 321, y: 35 },
]);
