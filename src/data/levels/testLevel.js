/**
 * Nivel de prueba de la Fase 1 (Villa Patitas).
 *
 * Formato propio y simple, en unidades de TILE (16 px). Es intencionalmente
 * parecido a lo que exportará Tiled: más adelante LevelBuilder podrá leer
 * un tilemap JSON y producir la misma estructura (solids/platforms/spawn).
 *
 *  - solids:    bloques de suelo sólidos { x, y, w, h }
 *  - platforms: plataformas flotantes de madera { x, y, w } (1 tile de alto)
 *  - spawn:     punto de aparición del jugador (tile donde apoya los pies)
 *  - goal:      meta del nivel (tile donde apoya el mástil)
 */
export const TEST_LEVEL = Object.freeze({
  id: 'test-level',
  name: 'Villa Patitas — Zona de prueba',
  widthTiles: 220,
  heightTiles: 34,
  backgroundColor: '#8fd3f0',
  spawn: { x: 4, y: 29 },
  goal: { x: 214, y: 21 },

  solids: [
    { x: 0, y: 30, w: 38, h: 4 },
    // pozo 1 (3 tiles)
    { x: 41, y: 30, w: 24, h: 4 },
    { x: 52, y: 27, w: 6, h: 3 },   // escalón
    { x: 58, y: 24, w: 7, h: 6 },   // escalón alto
    // pozo 2 (grande, se cruza con plataformas)
    { x: 78, y: 30, w: 30, h: 4 },
    { x: 96, y: 26, w: 12, h: 4 },
    // pozo 3
    { x: 112, y: 30, w: 40, h: 4 },
    { x: 125, y: 22, w: 2, h: 8 },  // pared para probar colisión lateral
    // tramo final escalonado
    { x: 158, y: 30, w: 62, h: 4 },
    { x: 170, y: 28, w: 4, h: 2 },
    { x: 174, y: 26, w: 4, h: 4 },
    { x: 178, y: 24, w: 4, h: 6 },
    { x: 182, y: 22, w: 38, h: 8 },
  ],

  platforms: [
    { x: 14, y: 26, w: 5 },
    { x: 22, y: 22, w: 4 },
    { x: 29, y: 18, w: 6 },
    { x: 67, y: 24, w: 4 },
    { x: 73, y: 21, w: 3 },
    { x: 87, y: 24, w: 4 },
    { x: 116, y: 26, w: 4 },
    { x: 120, y: 22, w: 4 },
    { x: 132, y: 24, w: 6 },
    { x: 141, y: 20, w: 5 },
    { x: 152, y: 25, w: 4 },
    { x: 195, y: 18, w: 6 },
    { x: 204, y: 14, w: 5 },
  ],
});
