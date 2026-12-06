/**
 * Mundo 1 · Nivel 2 — Los jardines perdidos (paquete 02).
 * Progresión: `world1-level2` (data/progression/worlds.js). Geometría: 'jardines-perdidos'.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Para objetos e ítems, `y` es la fila donde apoyan los pies.
 * Enemigos voladores: `y` es la fila de su centro.
 *
 * Saltos reales (gravedad 1100): Lilo ≈ 4,3 tiles de alto · Alma ≈ 4,6 · resto ≈ 5 ·
 * Jumper Wire Estanito ≈ 6,5 (+ doble salto). Alcance horizontal ≥ 7 tiles.
 * Hitbox: salchichas 15 px de alto (entran en túneles de 1 tile), resto 19–20 px.
 * El CAMINO PRINCIPAL sube de a 3 tiles como máximo y salta huecos de ≤ 4:
 * lo recorre cualquier mascota. `mainRoute` lo describe y las pruebas lo verifican.
 *
 * Secciones (izquierda → derecha):
 *  1  0–46    Entrada: cartel con el objetivo, babosas (salto anunciado), monedas.
 *  2  47–99   Terrazas: escalones de ruina, cuervo (picada anunciada), LLAVE 1.
 *             RUTA ALTA: puentes de musgo → plataformas ocultas (Zulu) o salto
 *             alto (Estanito) → huella dorada 1.
 *  3  100–146 Ruinas: MECANISMO 1 (palanca E → ascensor) a la cima: LLAVE 2.
 *             TÚNEL opcional de salchichas bajo las ruinas → huella dorada 2.
 *             Escalera de regreso al este, cornisa con la jaula (RESCATE).
 *             Pared agrietada (Lilo) → huella dorada 3. Checkpoint.
 *  4  147–200 Jardín de fuentes: topo (aviso en el suelo) y abejas (carga).
 *             MECANISMO 2: placa → reja temporal (se traba al cruzarla).
 *             LLAVE 3 en terrazas altas. Columna de Poli → cofre. Checkpoints.
 *  5  201–249 Arena de la FLOR DEVORADORA (checkpoint antes) y puerta final
 *             (se abre con 3 llaves + 2 mecanismos + Flor), bandera.
 *
 * Patrones: cada enemigo se presenta solo antes de combinarse con otros
 * (babosa → cuervo → babosa veterana → abeja → topo → topo veterano + abeja →
 * élite). Ninguna mascota "equivocada" bloquea: todos los mecanismos los usa
 * cualquiera y lo que pide una habilidad concreta es opcional.
 */

/** Fila de monedas sobre una superficie: ids estables `coin-<prefijo>-<i>`. */
function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

export const JARDINES_PERDIDOS = Object.freeze({
  id: 'jardines-perdidos',
  name: 'Villa Patitas — Los jardines perdidos',
  artTheme: 'garden',
  widthTiles: 250,
  heightTiles: 40,
  backgroundColor: '#9fd8ef',
  spawn: { x: 3, y: 35 },
  goal: { x: 244, y: 35 },

  solids: [
    // Suelo
    { x: 0, y: 36, w: 44, h: 4 },
    { x: 47, y: 36, w: 54, h: 4 },
    { x: 101, y: 37, w: 3, h: 3 },                 // foso del ascensor (1 tile)
    { x: 104, y: 36, w: 98, h: 4 },
    { x: 202, y: 36, w: 48, h: 4 },
    // 2 — Terrazas de ruina
    { x: 52, y: 33, w: 6, h: 3, style: 'ruin' },
    { x: 58, y: 30, w: 6, h: 6, style: 'ruin' },
    { x: 64, y: 27, w: 12, h: 9, style: 'ruin' },
    { x: 76, y: 31, w: 4, h: 5, style: 'ruin' },
    // 3 — Ruinas (túnel de 1 tile debajo, fila 35)
    { x: 104, y: 22, w: 20, h: 13, style: 'ruin' },
    // 3 — Cuarto de la pared agrietada (techo + pared derecha)
    { x: 138, y: 32, w: 6, h: 1, style: 'ruin' },
    { x: 143, y: 33, w: 1, h: 3, style: 'ruin' },
    // 4 — Columna sobre la reja temporal
    { x: 178, y: 8, w: 1, h: 20, style: 'ruin' },
    // 5 — Muros de la arena y dintel de la puerta
    { x: 202, y: 0, w: 1, h: 31, style: 'ruin' },
    { x: 230, y: 0, w: 1, h: 31, style: 'ruin' },
    { x: 236, y: 0, w: 2, h: 32, style: 'ruin' },
  ],

  platforms: [
    // 1 — Entrada
    { x: 12, y: 32, w: 4 },
    { x: 18, y: 29, w: 4, style: 'moss' },
    { x: 25, y: 32, w: 3 },
    // 2 — Ruta alta
    { x: 80, y: 24, w: 5, style: 'moss' },
    { x: 87, y: 22, w: 4, style: 'moss' },
    { x: 95, y: 16, w: 3, style: 'moss' },         // cornisa de la huella 1
    // 3 — Escalera de regreso (este de las ruinas) y cornisa del rescate
    { x: 125, y: 33, w: 3, style: 'bridge' },
    { x: 129, y: 30, w: 3, style: 'bridge' },
    { x: 125, y: 27, w: 3, style: 'bridge' },
    { x: 128, y: 24, w: 3, style: 'bridge' },
    { x: 133, y: 21, w: 3, style: 'moss' },
    { x: 135, y: 33, w: 2 },                       // escalón al techo del cuarto
    // 4 — Cornisa del cofre (columna de Poli) y terrazas de la llave 3
    { x: 159, y: 24, w: 3, style: 'moss' },
    { x: 182, y: 33, w: 3, style: 'bridge' },
    { x: 186, y: 30, w: 3, style: 'bridge' },
    { x: 190, y: 27, w: 3, style: 'moss' },
    // 5 — Arena: plataformas para esquivar y pisar a la Flor
    { x: 206, y: 32, w: 3, style: 'moss' },
    { x: 212, y: 29, w: 4, style: 'moss' },
    { x: 219, y: 32, w: 3, style: 'moss' },
  ],

  // Zulu (Rastreo) revela; Estanito llega con su salto alto.
  hiddenPlatforms: [
    { x: 91, y: 19, w: 3 },
  ],

  // Lilo (Embestida) rompe.
  breakables: [
    { x: 138, y: 33, w: 1, h: 3 },
  ],

  // Poli (Trepar).
  climbables: [
    { x: 158, y: 24, w: 1, h: 12 },
  ],

  gates: [
    { id: 'gate-garden', x: 178, y: 28, w: 1, h: 8 },
    { id: 'gate-arena-in', x: 202, y: 31, w: 1, h: 5, startsOpen: true },
    { id: 'gate-arena-out', x: 230, y: 31, w: 1, h: 5, startsOpen: true },
  ],

  doors: [
    { id: 'door-garden', x: 236, y: 32, w: 2, h: 4 },
  ],

  receptors: [],
  hazards: [],

  // ─── Mecanismos (misión: 2) ─────────────────────────────────────────
  levers: [
    { id: 'lever-ruins', x: 100, y: 35, movers: ['lift-ruins'], mission: true },
  ],
  movers: [
    { id: 'lift-ruins', x: 101, y: 36, w: 3, to: { y: 22 }, speed: 46, pauseMs: 1100 },
  ],
  plates: [
    { id: 'plate-fountain', x: 166, y: 35, gates: ['gate-garden'], openMs: 5000, latchX: 180, mission: true },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    // Llaves (misión principal)
    { id: 'key-gold', kind: 'key', variant: 'gold', x: 74, y: 26 },
    { id: 'key-rose', kind: 'key', variant: 'rose', x: 120, y: 21 },
    { id: 'key-sky', kind: 'key', variant: 'sky', x: 191, y: 26 },
    // Huellas doradas (secundaria)
    { id: 'paw-high', kind: 'goldenPaw', x: 96, y: 15 },
    { id: 'paw-tunnel', kind: 'goldenPaw', x: 113, y: 35 },
    { id: 'paw-wall', kind: 'goldenPaw', x: 140, y: 35 },
    // Rescate (secundaria)
    { id: 'rescue-bunny', kind: 'rescue', x: 134, y: 20 },
    // Extras
    { id: 'chest-poli', kind: 'chest', x: 160, y: 23 },
    { id: 'heart-ruins', kind: 'heart', x: 141, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 194, y: 35 },
    // Monedas (secundaria: 50; hay 58, 4 de ellas en el túnel)
    ...coins('entry-a', 12, 31, 4),
    ...coins('entry-b', 18, 28, 4),
    ...coins('entry-c', 25, 31, 3),
    ...coins('entry-d', 35, 35, 5),
    ...coins('terrace-a', 53, 32, 4),
    ...coins('terrace-b', 59, 29, 4),
    ...coins('terrace-c', 65, 26, 4),
    ...coins('high-a', 81, 23, 4),
    ...coins('high-b', 88, 21, 2),
    ...coins('ruins', 106, 21, 3),
    ...coins('tunnel', 108, 35, 4),
    ...coins('rescue', 133, 20, 1),
    ...coins('rescue-b', 135, 20, 1),
    ...coins('roof', 139, 31, 4),
    ...coins('fountain', 150, 35, 4),
    ...coins('key3-a', 182, 32, 2),
    ...coins('key3-b', 186, 29, 2),
    ...coins('exit', 240, 35, 3),
  ],

  // ─── Enemigos ───────────────────────────────────────────────────────
  enemies: [
    // 1 — babosas: salto anunciado
    { id: 'slime-entry-1', type: 'slime', rank: 'normal', x: 22, y: 35, range: [16, 30] },
    { id: 'slime-entry-2', type: 'slime', rank: 'normal', x: 40, y: 35, range: [33, 43] },
    // 2 — cuervo: picada anunciada; babosa veterana (salta hacia vos)
    { id: 'crow-terrace', type: 'crow', rank: 'normal', x: 70, y: 21, range: [62, 80] },
    { id: 'slime-terrace', type: 'slime', rank: 'veteran', x: 86, y: 35, range: [81, 99] },
    { id: 'crow-high', type: 'crow', rank: 'normal', x: 92, y: 13, range: [86, 99] },
    // 3 — ruinas: abeja (carga) y babosa en la cima; cuervo veterano en la escalera
    { id: 'slime-ruins', type: 'slime', rank: 'normal', x: 110, y: 21, range: [106, 117] },
    { id: 'bee-ruins', type: 'bee', rank: 'normal', x: 116, y: 17 },
    { id: 'crow-stairs', type: 'crow', rank: 'veteran', x: 136, y: 17, range: [127, 142] },
    // 4 — jardín de fuentes: topo solo, abeja sola, luego combinados
    { id: 'mole-fountain', type: 'mole', rank: 'normal', x: 153, y: 35, range: [148, 157] },
    { id: 'bee-fountain', type: 'bee', rank: 'normal', x: 164, y: 30 },
    { id: 'mole-plate', type: 'mole', rank: 'veteran', x: 172, y: 35, range: [168, 176] },
    { id: 'bee-key3', type: 'bee', rank: 'veteran', x: 188, y: 22 },
    { id: 'slime-key3', type: 'slime', rank: 'elite', x: 190, y: 35, range: [183, 199] },
  ],

  boss: { id: 'flor-devoradora', type: 'devouringFlower', x: 224, y: 35, arena: [202, 230] },
  arena: { triggerX: 205, gates: ['gate-arena-in', 'gate-arena-out'] },

  checkpoints: [
    { x: 96, y: 35 },    // 3 — entrada a las ruinas
    { x: 147, y: 35 },   // 4 — jardín de fuentes
    { x: 181, y: 35 },   // 4 — tras la reja temporal
    { x: 199, y: 35 },   // 5 — antes de la arena
  ],

  signs: [
    { x: 6, y: 35, text: 'Jardines perdidos\n3 llaves · 2 mecanismos · Flor Devoradora' },
    { x: 98, y: 35, text: 'Palanca (E): ascensor a las ruinas' },
    { x: 124, y: 35, text: 'Túnel: sólo salchichas' },
    { x: 163, y: 35, text: 'La placa abre la reja unos segundos' },
    { x: 197, y: 35, text: '¡La Flor Devoradora! Pisala cuando quede aturdida' },
    { x: 233, y: 35, text: 'Puerta del jardín' },
  ],

  /**
   * Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4.
   * Los tramos marcados `lift` usan el ascensor (mecanismo 1).
   */
  mainRoute: [
    { x: 3, y: 35 }, { x: 43, y: 35 }, { x: 47, y: 35 },
    { x: 53, y: 32 }, { x: 59, y: 29 }, { x: 66, y: 26 }, { x: 74, y: 26 },
    { x: 77, y: 30 }, { x: 81, y: 35 }, { x: 100, y: 35 },
    { x: 102, y: 21, lift: true }, { x: 120, y: 21 },
    { x: 124, y: 35 }, { x: 135, y: 32 }, { x: 139, y: 31 }, { x: 145, y: 35 },
    { x: 166, y: 35 }, { x: 181, y: 35 },
    { x: 183, y: 32 }, { x: 187, y: 29 }, { x: 191, y: 26 }, { x: 195, y: 35 },
    { x: 224, y: 35 }, { x: 244, y: 35 },
  ],
});
