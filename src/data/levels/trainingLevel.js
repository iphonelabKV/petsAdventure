/**
 * Campo de entrenamiento (Fase 3): una estación por habilidad, en orden 1–7.
 * Unidades en TILES (16 px). Suelo principal: fila 30 (los pies apoyan en la fila 29).
 *
 * Cada estación tiene un obstáculo que su habilidad resuelve:
 *  1 (Lilo)    pozo ancho          → Impulso de Lilo en el aire
 *  ·           túnel de 1 tile      → sólo las salchichas (Alma, Zulu, Lilo) entran
 *  2 Zulu      pozo sin apoyo       → Rastreo revela plataformas ocultas
 *  3 (Alma)    pared agrietada      → Embestida de Alma la rompe
 *
 * Desde la actualización 03 Alma y Lilo intercambiaron habilidades: las
 * estaciones quedaron en su lugar y los carteles nombran a quien corresponde.
 *  4 Paloma    reja + receptor      → Llamado abre la reja
 *  5 Estanito  repisa de 9 tiles    → Doble salto
 *  6 Manchis   zarzas               → Ronroneo cura
 *  7 Poli      pared con arañazos   → Trepar
 *
 * Algunas estaciones admiten soluciones alternativas (p. ej. el doble salto
 * cruza el pozo del Impulso): está bien, premia combinar habilidades.
 */
export const TRAINING_LEVEL = Object.freeze({
  id: 'training',
  name: 'Villa Patitas — Campo de entrenamiento',
  widthTiles: 232,
  heightTiles: 34,
  backgroundColor: '#8fd3f0',
  spawn: { x: 3, y: 29 },
  goal: { x: 226, y: 12 },

  solids: [
    { x: 0, y: 30, w: 26, h: 4 },
    // pozo del Impulso (Lilo): x 26..37 (12 tiles; salto normal ≈ 10)
    { x: 38, y: 30, w: 28, h: 4 },
    { x: 48, y: 0, w: 6, h: 29 },     // muro con túnel de 1 tile en la fila 29
    // pozo de Zulu: x 66..83 (18 tiles)
    { x: 84, y: 30, w: 148, h: 4 },
    { x: 98, y: 0, w: 2, h: 23 },     // columna sobre la pared agrietada
    { x: 118, y: 0, w: 1, h: 23 },    // columna sobre la reja
    { x: 136, y: 21, w: 30, h: 9 },   // repisa alta (doble salto)
    { x: 186, y: 13, w: 46, h: 17 },  // meseta final (se sube trepando)
  ],
  platforms: [],

  hiddenPlatforms: [
    { x: 69, y: 27, w: 4 },
    { x: 76, y: 25, w: 4 },
  ],
  breakables: [
    { x: 98, y: 23, w: 2, h: 7 },
  ],
  gates: [
    { id: 'gate-paloma', x: 118, y: 23, w: 1, h: 7 },
  ],
  receptors: [
    { x: 112, y: 29, targets: ['gate-paloma'] },
  ],
  climbables: [
    { x: 184, y: 13, w: 2, h: 17 },
  ],
  hazards: [
    { x: 147, y: 20, w: 4 },
  ],

  checkpoints: [
    { x: 41, y: 29 },
    { x: 58, y: 29 },
    { x: 86, y: 29 },
    { x: 102, y: 29 },
    { x: 122, y: 29 },
    { x: 139, y: 20 },
    { x: 170, y: 29 },
  ],

  signs: [
    { x: 8, y: 29, text: 'Q: habilidad · 1-7 / TAB: cambiar de mascota' },
    { x: 20, y: 29, text: '3 Lilo · Q: Impulso. Saltá y usalo en el aire para cruzar' },
    { x: 45, y: 29, text: 'Túnel: sólo entran las salchichas (1, 2, 3)' },
    { x: 60, y: 29, text: '2 Zulu · Q: Rastreo revela plataformas ocultas' },
    { x: 89, y: 29, text: '1 Alma · Q: Embestida rompe paredes agrietadas' },
    { x: 106, y: 29, text: '4 Paloma · Q junto al receptor abre la reja' },
    { x: 126, y: 29, text: '5 Jumper Wire Estanito · saltá otra vez en el aire' },
    { x: 142, y: 20, text: '6 Manchis · Q: Ronroneo cura 1 corazón (2 usos). ¡Ojo con las zarzas!' },
    { x: 174, y: 29, text: '7 Poli · trepá la pared con arañazos (↑ ↓, ESPACIO salta)' },
  ],
});
