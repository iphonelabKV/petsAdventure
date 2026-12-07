/**
 * Mundo 1 · Nivel 3 — El molino abandonado (paquete 03).
 * Progresión: `world1-level3` (data/progression/worlds.js). Geometría: 'molino-abandonado'.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Para objetos e ítems, `y` es la fila donde apoyan los pies; voladores: fila del centro.
 * Duración prevista 12–18 min, dificultad 3/5 (perfil `mill`: más vida y velocidad que el 1-2).
 *
 * El CAMINO PRINCIPAL sube de a 3 tiles como máximo y salta huecos de ≤ 4:
 * lo recorre cualquier mascota. Los tramos `lift` usan un mecanismo
 * (montacargas, corriente del ventilador o plataforma móvil). Ningún objetivo
 * principal exige una habilidad o un arma concretas.
 *
 * Zonas (izquierda → derecha):
 *  1  0–73    Campos dorados: babosa acorazada, cuervo veterano, muñeco de paja.
 *             ENGRANAJE 1 en las terrazas. Ruta alta → huella 1. Jaula (RESCATE 1).
 *             Checkpoint al final de la zona.
 *  2  74–142  Interior del molino: MECANISMO 1 (palanca → montacargas) al piso alto,
 *             ENGRANAJE 2. Engranajes vivientes y espíritu. SALA SECRETA tras una
 *             pared agrietada (Embestida de Alma o martillo): cofre + huella 2.
 *  3  143–212 Catacumbas mecánicas: topo acorazado, babosa veterana, espíritu élite,
 *             engranaje veterano. ENGRANAJE 3. MECANISMO 2 (placa → reja temporal).
 *             RESCATE 2. Checkpoint al final de la zona.
 *  4  213–259 Torre del viento: MECANISMO 3 (palanca → ventilador: la corriente sube
 *             a la mascota). Piso alto con plataforma móvil, ENGRANAJE 4, NÚCLEO
 *             (E con los 4 engranajes) que abre la reja de salida. Huella 3 en la cornisa.
 *  5  260–323 Checkpoint antes de la arena. ESPANTAPÁJAROS ENCANTADO (3 fases).
 *             Al vencerlo aparece la ESMERALDA DE LA VIDA. Puerta del molino y bandera.
 */

/** Fila de monedas sobre una superficie: ids estables `coin-<prefijo>-<i>`. */
function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

export const MOLINO_ABANDONADO = Object.freeze({
  id: 'molino-abandonado',
  name: 'Villa Patitas — El molino abandonado',
  artTheme: 'mill',
  widthTiles: 324,
  heightTiles: 40,
  backgroundColor: '#f2c98a',
  spawn: { x: 3, y: 35 },
  goal: { x: 318, y: 35 },

  /** Fondos por zona (LEVEL_THEMES.mill.backdrops), con fundido entre zonas. */
  backdrops: [
    { key: 'interior', from: 77, to: 139 },
    { key: 'catacombs', from: 145, to: 209 },
    { key: 'interior', from: 215, to: 257 },
  ],

  solids: [
    // Suelo
    { x: 0, y: 36, w: 40, h: 4 },
    { x: 43, y: 36, w: 31, h: 4 },
    { x: 74, y: 36, w: 8, h: 4, style: 'gear' },
    { x: 82, y: 37, w: 3, h: 3, style: 'gear' },     // foso del montacargas
    { x: 85, y: 36, w: 58, h: 4, style: 'gear' },
    { x: 143, y: 36, w: 14, h: 4, style: 'ruin' },
    { x: 160, y: 36, w: 53, h: 4, style: 'ruin' },
    { x: 213, y: 36, w: 111, h: 4, style: 'ruin' },
    // 1 — Terrazas de los campos
    { x: 50, y: 33, w: 8, h: 3, style: 'ruin' },
    { x: 58, y: 30, w: 6, h: 6, style: 'ruin' },
    // 2 — Molino: muro de entrada (abertura en filas 32–35), techo y piso alto
    { x: 74, y: 8, w: 2, h: 24, style: 'brick' },
    { x: 76, y: 8, w: 65, h: 1, style: 'brick' },
    { x: 85, y: 24, w: 28, h: 1, style: 'gear' },
    // 2 — Sala secreta (techo pisable, pared derecha)
    { x: 125, y: 31, w: 10, h: 1, style: 'brick' },
    { x: 134, y: 32, w: 1, h: 4, style: 'brick' },
    // 3 — Catacumbas: muro, techo y columna sobre la reja
    { x: 141, y: 8, w: 2, h: 24, style: 'brick' },
    { x: 143, y: 20, w: 68, h: 1, style: 'brick' },
    { x: 188, y: 21, w: 1, h: 7, style: 'brick' },
    // 4 — Torre: muro de entrada, techo, piso alto, muro este y columna del núcleo
    { x: 211, y: 4, w: 2, h: 28, style: 'brick' },
    { x: 213, y: 3, w: 47, h: 1, style: 'brick' },
    { x: 223, y: 13, w: 12, h: 1, style: 'gear' },
    { x: 242, y: 13, w: 18, h: 1, style: 'gear' },
    { x: 258, y: 14, w: 2, h: 22, style: 'brick' },
    { x: 254, y: 4, w: 1, h: 4, style: 'brick' },
    // 5 — Arena: columnas sobre las rejas, techo; muro de la puerta final.
    // La columna oeste sube hasta el borde del mapa: el techo de la arena
    // queda a la altura del piso alto de la torre y no debe poder caminarse
    // (saltaba la arena y encerraba a la mascota afuera al activarla).
    { x: 264, y: 0, w: 1, h: 31, style: 'brick' },
    { x: 300, y: 14, w: 1, h: 17, style: 'brick' },
    { x: 264, y: 13, w: 37, h: 1, style: 'brick' },
    { x: 306, y: 14, w: 2, h: 18, style: 'brick' },
  ],

  platforms: [
    // 1 — Ruta alta de los campos (huella 1)
    { x: 12, y: 33, w: 4, style: 'bridge' },
    { x: 18, y: 30, w: 4, style: 'bridge' },
    { x: 24, y: 27, w: 3, style: 'moss' },
    // 2 — Escalón a la sala secreta
    { x: 121, y: 33, w: 2, style: 'bridge' },
    // 3 — Cornisa del engranaje 3
    { x: 172, y: 33, w: 4, style: 'gear' },
    // 4 — Cornisa de la huella 3
    { x: 228, y: 9, w: 2, style: 'bridge' },
    // 5 — Arena: para esquivar y alcanzar al jefe
    { x: 270, y: 33, w: 3, style: 'bridge' },
    { x: 280, y: 30, w: 4, style: 'bridge' },
    { x: 291, y: 33, w: 3, style: 'bridge' },
  ],

  // Alma (Embestida) o el martillo la rompen: sala secreta (opcional).
  breakables: [
    { x: 125, y: 32, w: 1, h: 4 },
  ],

  hiddenPlatforms: [],
  climbables: [],

  gates: [
    { id: 'gate-catacombs', x: 188, y: 28, w: 1, h: 8 },
    { id: 'gate-core', x: 254, y: 8, w: 1, h: 5 },
    { id: 'gate-arena-in', x: 264, y: 31, w: 1, h: 5, startsOpen: true },
    { id: 'gate-arena-out', x: 300, y: 31, w: 1, h: 5, startsOpen: true },
  ],

  doors: [
    { id: 'door-mill', x: 306, y: 32, w: 2, h: 4 },
  ],

  receptors: [],
  hazards: [],

  // ─── Mecanismos (misión: 3) + núcleo ────────────────────────────────
  levers: [
    { id: 'lever-lift', x: 80, y: 35, movers: ['lift-mill'], mission: true },
    { id: 'lever-fan', x: 216, y: 35, fans: ['fan-tower'], mission: true },
  ],
  movers: [
    { id: 'lift-mill', x: 82, y: 36, w: 3, to: { y: 24 }, speed: 46, pauseMs: 1100 },
    { id: 'bridge-tower', x: 235, y: 13, w: 3, to: { x: 239 }, speed: 34, pauseMs: 700, startsActive: true },
  ],
  plates: [
    { id: 'plate-catacombs', x: 182, y: 35, gates: ['gate-catacombs'], openMs: 5000, latchX: 190, mission: true },
  ],
  fans: [
    { id: 'fan-tower', x: 219, y: 35, w: 3, h: 24, force: 1900, maxRise: 230 },
  ],
  cores: [
    { id: 'core-mill', x: 250, y: 12, needs: { kind: 'gear', count: 4 }, gates: ['gate-core'], mission: true },
  ],

  /** Sala secreta: entrar cumple la secundaria. */
  secrets: [
    { id: 'secret-mill', x: 126, y: 32, w: 8, h: 4, text: '¡Sala secreta del molinero!' },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    // Engranajes (misión principal: 4)
    { id: 'gear-fields', kind: 'gear', x: 61, y: 29 },
    { id: 'gear-interior', kind: 'gear', x: 108, y: 23 },
    { id: 'gear-catacombs', kind: 'gear', x: 174, y: 32 },
    { id: 'gear-tower', kind: 'gear', x: 247, y: 12 },
    // Esmeralda de la Vida: aparece al vencer al jefe
    { id: 'emerald-life', kind: 'emerald', x: 282, y: 29, appearsOn: 'boss' },
    // Huellas doradas (secundaria)
    { id: 'paw-fields', kind: 'goldenPaw', x: 25, y: 26 },
    { id: 'paw-secret', kind: 'goldenPaw', x: 128, y: 35 },
    { id: 'paw-tower', kind: 'goldenPaw', x: 229, y: 8 },
    // Rescates (secundaria: 2)
    { id: 'rescue-fields', kind: 'rescue', x: 66, y: 35 },
    { id: 'rescue-catacombs', kind: 'rescue', x: 200, y: 35 },
    // Extras
    { id: 'chest-secret', kind: 'chest', x: 131, y: 35 },
    { id: 'heart-interior', kind: 'heart', x: 110, y: 35 },
    { id: 'heart-tower', kind: 'heart', x: 250, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 261, y: 35 },
    // Monedas (secundaria: 75; hay 105, ninguna exige habilidades)
    ...coins('fields-a', 6, 35, 5),
    ...coins('fields-b', 12, 32, 4),
    ...coins('fields-c', 18, 29, 4),
    ...coins('fields-d', 30, 35, 6),
    ...coins('fields-e', 44, 35, 5),
    ...coins('fields-f', 51, 32, 5),
    ...coins('fields-g', 58, 29, 3),
    ...coins('fields-h', 68, 35, 3),
    ...coins('mill-a', 76, 35, 4),
    ...coins('mill-b', 88, 23, 6),
    ...coins('mill-c', 100, 23, 5),
    ...coins('mill-d', 90, 35, 6),
    ...coins('mill-e', 114, 35, 5),
    ...coins('mill-f', 127, 30, 5),
    ...coins('crypt-a', 145, 35, 6),
    ...coins('crypt-b', 162, 35, 5),
    ...coins('crypt-c', 172, 32, 2),
    ...coins('crypt-d', 192, 35, 5),
    ...coins('crypt-e', 203, 35, 4),
    ...coins('tower-a', 224, 12, 5),
    ...coins('tower-b', 243, 12, 3),
    ...coins('tower-c', 230, 35, 5),
    ...coins('exit', 310, 35, 4),
  ],

  // ─── Enemigos ───────────────────────────────────────────────────────
  enemies: [
    // 1 — cada especie nueva se presenta sola
    { id: 'slime-fields', type: 'armoredSlime', rank: 'normal', x: 30, y: 35, range: [26, 38] },
    { id: 'crow-fields', type: 'veteranCrow', rank: 'normal', x: 52, y: 24, range: [44, 60] },
    { id: 'puppet-fields', type: 'strawPuppet', rank: 'normal', x: 69, y: 35, range: [63, 72] },
    // 2 — interior
    { id: 'gear-mill-low', type: 'livingGear', rank: 'normal', x: 100, y: 35, range: [92, 112] },
    { id: 'spirit-mill', type: 'millSpirit', rank: 'normal', x: 98, y: 19 },
    { id: 'puppet-mill-up', type: 'strawPuppet', rank: 'normal', x: 104, y: 23, range: [92, 111] },
    { id: 'gear-mill-2', type: 'livingGear', rank: 'normal', x: 118, y: 35, range: [114, 121] },
    // 3 — catacumbas: combinaciones
    { id: 'mole-crypt', type: 'armoredMole', rank: 'normal', x: 150, y: 35, range: [146, 155] },
    { id: 'slime-crypt', type: 'armoredSlime', rank: 'veteran', x: 168, y: 35, range: [162, 177] },
    { id: 'spirit-crypt', type: 'millSpirit', rank: 'elite', x: 180, y: 27 },
    { id: 'gear-crypt', type: 'livingGear', rank: 'veteran', x: 200, y: 35, range: [192, 207] },
    // 4 — torre
    { id: 'puppet-tower', type: 'strawPuppet', rank: 'veteran', x: 240, y: 35, range: [232, 250] },
    { id: 'spirit-tower', type: 'millSpirit', rank: 'normal', x: 232, y: 8 },
    { id: 'crow-tower', type: 'veteranCrow', rank: 'normal', x: 250, y: 6, range: [244, 253] },
  ],

  boss: { id: 'espantapajaros', type: 'scarecrow', x: 292, y: 35, arena: [264, 300] },
  // bounds: la arena sólo se activa con la mascota adentro (entre rejas y bajo el techo).
  arena: { triggerX: 268, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [265, 300], y: [14, 36] } },

  checkpoints: [
    { x: 71, y: 35 },    // fin de la zona 1
    { x: 208, y: 35 },   // fin de la zona 3
    { x: 262, y: 35 },   // antes del jefe
  ],

  signs: [
    { x: 5, y: 35, text: 'El molino abandonado\n4 engranajes · 3 mecanismos · núcleo · jefe' },
    { x: 78, y: 35, text: 'Palanca (E): montacargas al piso alto' },
    { x: 119, y: 35, text: 'Una pared agrietada... ¿qué habrá detrás?' },
    { x: 179, y: 35, text: 'La placa abre la reja unos segundos' },
    { x: 214, y: 35, text: 'Palanca (E): enciende el ventilador. ¡Dejate llevar!' },
    { x: 244, y: 12, text: 'Núcleo: colocá los 4 engranajes (E)' },
    { x: 260, y: 35, text: 'Golpeá al Espantapájaros cuando quede aturdido' },
    { x: 303, y: 35, text: 'Puerta del molino' },
  ],

  /**
   * Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4.
   * `lift`: montacargas (mecanismo 1), corriente del ventilador (mecanismo 3)
   * o plataforma móvil del piso alto.
   */
  mainRoute: [
    { x: 3, y: 35 }, { x: 39, y: 35 }, { x: 43, y: 35 },
    { x: 51, y: 32 }, { x: 59, y: 29 }, { x: 61, y: 29 }, { x: 66, y: 35 }, { x: 71, y: 35 },
    { x: 80, y: 35 }, { x: 83, y: 23, lift: true }, { x: 108, y: 23 }, { x: 113, y: 35 },
    { x: 122, y: 32 }, { x: 126, y: 30 }, { x: 135, y: 35 }, { x: 141, y: 35 },
    { x: 156, y: 35 }, { x: 160, y: 35 }, { x: 173, y: 32 }, { x: 182, y: 35 }, { x: 189, y: 35 },
    { x: 208, y: 35 }, { x: 216, y: 35 },
    { x: 220, y: 12, lift: true }, { x: 224, y: 12 }, { x: 234, y: 12 }, { x: 236, y: 12 },
    { x: 242, y: 12, lift: true }, { x: 247, y: 12 }, { x: 250, y: 12 }, { x: 257, y: 12 },
    { x: 261, y: 35 }, { x: 271, y: 32 }, { x: 282, y: 29 }, { x: 292, y: 35 }, { x: 318, y: 35 },
  ],
});
