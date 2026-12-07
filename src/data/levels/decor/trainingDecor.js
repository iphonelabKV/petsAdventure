/**
 * Decoración de Villa Patitas para el Campo de entrenamiento.
 *
 * SÓLO visual: sin cuerpos físicos, detrás de la mascota y del terreno.
 * Posiciones en tiles (x = centro, y = fila donde apoya, como spawn/signs).
 * Se eligieron tramos de suelo sin saltos, carteles, checkpoints, receptores
 * ni obstáculos de habilidad, para no tapar nada jugable ni sugerir apoyos.
 * Los nombres son cuadros del atlas `art-props` (scripts/art/world.mjs).
 */
export const TRAINING_DECOR = Object.freeze([
  // Inicio: la villa
  { prop: 'street_lamp', x: 1, y: 29 },
  { prop: 'barrel', x: 5.5, y: 29 },
  { prop: 'well', x: 13, y: 29 },
  { prop: 'flowers_pink', x: 16.5, y: 29 },
  { prop: 'fence_a', x: 23, y: 29 },
  { prop: 'bush_white', x: 24.6, y: 29 },
  // Tras el pozo del Impulso
  { prop: 'flowers_yellow', x: 39, y: 29 },
  { prop: 'crate', x: 43, y: 29 },
  { prop: 'lantern_pillar', x: 55.5, y: 29 },
  { prop: 'bush_green', x: 62, y: 29 },
  { prop: 'fence_b', x: 64.3, y: 29 },
  // Taller de Alma y plaza de Paloma
  { prop: 'apple_crate', x: 92, y: 29 },
  { prop: 'barrel_flowers', x: 95, y: 29 },
  { prop: 'hay', x: 104.5, y: 29 },
  { prop: 'market_stall', x: 109, y: 29 },
  { prop: 'flowers_blue', x: 115.5, y: 29 },
  { prop: 'fence_c', x: 124.2, y: 29 },
  { prop: 'bush_hydrangea', x: 130, y: 29 },
  { prop: 'stump', x: 133.3, y: 29 },
  // Repisa de Estanito / Manchis
  { prop: 'flowers_white', x: 137.2, y: 20 },
  { prop: 'lavender', x: 155, y: 20 },
  { prop: 'mushroom_red', x: 159.5, y: 20 },
  { prop: 'bush_pink', x: 163.5, y: 20 },
  // Pared de Poli
  { prop: 'barrel_small', x: 167.5, y: 29 },
  { prop: 'sunflowers', x: 177, y: 29 },
  { prop: 'fence_picket', x: 179.8, y: 29 },
  { prop: 'rock_moss', x: 182, y: 29 },
  // Meseta final
  { prop: 'street_lamp', x: 189, y: 12 },
  { prop: 'apple_basket', x: 194, y: 12 },
  { prop: 'barrel', x: 204.5, y: 12 },
  { prop: 'crate_small', x: 206.2, y: 12 },
  { prop: 'well', x: 212, y: 12 },
  { prop: 'bush_white', x: 218, y: 12 },
  { prop: 'sign_banner', x: 222, y: 12 },
  { prop: 'street_lamp', x: 230.5, y: 12 },
]);
