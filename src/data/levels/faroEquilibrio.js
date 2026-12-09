/**
 * Mundo 3 · Nivel 9 — El Faro del Equilibrio (paquete 09, PATARIA_LEVEL_09).
 * Progresión: `world3-level3` (data/progression/worlds.js). Geometría: 'faro-equilibrio'.
 * Cierre de la Costa de las Mareas: jefe final Leviathor y TERCER fragmento.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Dificultad global 60/100 (perfil `lighthouseStorm`): avisos ≥ 0,85 s.
 *
 * TORMENTA (`storm`, systems/StormSystem.js): rayos (columnas) y olas bajas
 * con aviso de 1,1 s que titila en el piso; siempre hay hueco sin golpe.
 * MAR (`sea`, sólo en la fosa): agua con gravedad reducida y corrientes con
 * refugios, igual que en el nivel 8.
 *
 * El camino principal sube de a 3 tiles como máximo y salta huecos de ≤ 4
 * (salvo el puente del faro, que se cruza en una plataforma móvil que va sola):
 * lo recorre cualquiera de las 7 mascotas, sin compañero, sin gancho, sin
 * electricidad y sin romper nada. Gancho (Zulu), rastro (Zulu), trepar (Poli),
 * doble salto (Jumper) y escudo (Paloma) sólo abren atajos y secretos.
 *
 * Zonas (izquierda → derecha), un checkpoint por zona y antes del jefe:
 *  1  0–83    Acantilados de la tormenta: playa con olas, acantilado con rayos;
 *             ruta alta opcional (huella). Rastro de Zulu → CUEVA SECRETA.
 *  2  84–163  Observatorio perdido: 3 ESPEJOS (E, cualquier orden) abren el
 *             nicho del NÚCLEO 1 (escena del observatorio).
 *  3  164–243 Fosa Nautilus: agua y corrientes; NÚCLEO 2 en el fondo, entre
 *             dos refugios. Rescate.
 *  4  244–323 Cementerio de barcos: cubiertas, polea (E o flecha de Zulu) y
 *             escalera al NÚCLEO 3 en el mástil; ancla del gancho. Rastro de
 *             Zulu → COFA SECRETA. Rescate.
 *  5  324–379 Ascenso del faro: escalera con rayos; los 3 núcleos abren la
 *             LINTERNA (misión "luz") y la linterna abre el puente a la cúpula.
 *  6  380–469 Cúpula del equilibrio: CHECKPOINT, arena de LEVIATHOR (4 fases).
 *             En la fase 3 caen los escombros y quedan dos interruptores de luz
 *             (ventaja opcional: lo aturden). Fragmento de las Mareas.
 * Los núcleos se pueden activar en cualquier orden (se puede volver atrás); la
 * linterna sólo exige los tres. Coleccionables opcionales nunca bloquean.
 */

function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

/** Espejo del observatorio: los 3 (cualquier orden) abren el nicho del núcleo 1. */
const mirror = (id, x, y) => ({
  id, x, y, art: 'mirror', glow: 'lightCore', group: 'mirrors', gates: ['gate-core-obs'], mission: false, cue: 'mirror',
});

/** Núcleo de luz: los 3 abren la linterna del faro. Persisten al morir. */
const core = (id, x, y, extra = {}) => ({
  id, x, y, art: 'lightCore', glow: 'lightCore', missionTarget: 'lightCore', group: 'cores', gates: ['gate-beacon'], mission: true, cue: 'lightCore', ...extra,
});

/** Interruptor de luz de la arena (fase 3): los 2 aturden a Leviathor 3,5 s. */
const lightSwitch = (id, x, y) => ({
  id, x, y, art: 'lightCore', glow: 'lightCore', group: 'light-core', bossStun: 3500, mission: false, cue: 'mirror',
});

export const FARO_EQUILIBRIO = Object.freeze({
  id: 'faro-equilibrio',
  name: 'Costa de las Mareas — El Faro del Equilibrio',
  artTheme: 'lighthouse',
  widthTiles: 470,
  heightTiles: 40,
  backgroundColor: '#0a1024',
  spawn: { x: 3, y: 35 },
  goal: { x: 467, y: 35 },
  /** Un solo fondo del paquete, teñido por zona. */
  backdrops: [
    { key: 'observatory', from: 84, to: 164, tint: 0x9aa8d8 },
    { key: 'trench', from: 164, to: 244, tint: 0x5a78a8 },
    { key: 'graveyard', from: 244, to: 324, tint: 0x8a90b8 },
    { key: 'ascent', from: 324, to: 380, tint: 0xc0b0e0 },
    { key: 'dome', from: 380, to: 470, tint: 0xa080d0 },
  ],

  storm: {
    strikes: [
      // 1 — Olas de la playa y de la orilla (bajas: se saltan); rayos del acantilado con refugio (44–46).
      { id: 'wave-beach', kind: 'wave', x: 7, y: 35, w: 9, h: 2, periodMs: 6000 },
      { id: 'wave-shore', kind: 'wave', x: 63, y: 35, w: 10, h: 2, periodMs: 6000, offsetMs: 3000 },
      { id: 'bolt-cliff-a', kind: 'lightning', x: 41, y: 29, w: 3 },
      { id: 'bolt-cliff-b', kind: 'lightning', x: 47, y: 29, w: 3, offsetMs: 2600 },
      // 4 — Rayo sobre la cubierta media.
      { id: 'bolt-deck', kind: 'lightning', x: 262, y: 29, w: 3, offsetMs: 1200 },
      // 5 — Rayos de la escalera del faro (de a uno).
      { id: 'bolt-tower-a', kind: 'lightning', x: 339, y: 23, w: 3 },
      { id: 'bolt-tower-b', kind: 'lightning', x: 351, y: 14, w: 4, offsetMs: 2600 },
    ],
  },

  sea: {
    water: [
      { id: 'trench', x: 168, y: 18, w: 62, h: 21 },
    ],
    currents: [
      // 3 — Fosa: refugios en 183–185, 196–203 (núcleo 2) y 214–216.
      { id: 'trench-a', x: 173, y: 34, w: 10, h: 5, dir: 1 },
      { id: 'trench-b', x: 186, y: 34, w: 10, h: 5, dir: -1, offsetMs: 2000 },
      { id: 'trench-c', x: 204, y: 34, w: 10, h: 5, dir: 1, offsetMs: 1000 },
      { id: 'trench-d', x: 217, y: 34, w: 10, h: 5, dir: -1, offsetMs: 3000 },
    ],
  },

  solids: [
    // 1 — Playa, acantilado (dos escalones) y orilla
    { x: 0, y: 36, w: 24, h: 4, style: 'sand' },
    { x: 24, y: 33, w: 14, h: 7, style: 'reef' },
    { x: 38, y: 30, w: 14, h: 10, style: 'reef' },
    { x: 52, y: 33, w: 8, h: 7, style: 'reef' },
    { x: 60, y: 36, w: 24, h: 4, style: 'sand' },
    // 2 — Observatorio: piso, techo, nicho del núcleo 1 (techo y pared)
    { x: 84, y: 36, w: 80, h: 4, style: 'ruin' },
    { x: 84, y: 0, w: 80, h: 12, style: 'ruin' },
    { x: 141, y: 12, w: 8, h: 11, style: 'ruin' },
    { x: 149, y: 12, w: 1, h: 15, style: 'ruin' },
    // 3 — Fosa (3 tiles de fondo)
    { x: 164, y: 36, w: 8, h: 4, style: 'reef' },
    { x: 172, y: 39, w: 56, h: 1, style: 'reef' },
    { x: 228, y: 36, w: 16, h: 4, style: 'reef' },
    // 4 — Cementerio de barcos
    { x: 244, y: 36, w: 80, h: 4, style: 'dock' },
    // 5 — Faro: piso, puente alto (dos tramos) y techo del puente
    { x: 324, y: 36, w: 56, h: 4, style: 'ruin' },
    { x: 355, y: 16, w: 11, h: 1, style: 'ruin' },
    { x: 371, y: 16, w: 9, h: 1, style: 'ruin' },
    { x: 355, y: 0, w: 25, h: 12, style: 'ruin' },
    // 6 — Cúpula: piso, muros de la arena y techos de los nichos de luz
    { x: 380, y: 36, w: 90, h: 4, style: 'ruin' },
    { x: 386, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 432, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 387, y: 20, w: 4, h: 5, style: 'ruin' },
    { x: 428, y: 20, w: 4, h: 5, style: 'ruin' },
  ],

  platforms: [
    // 1 — Roca refugio de la playa, ruta alta del acantilado (HUELLA 1)
    { x: 17, y: 33, w: 3, style: 'reef' },
    { x: 40, y: 26, w: 3, style: 'reef' },
    { x: 45, y: 23, w: 3, style: 'reef' },
    { x: 50, y: 26, w: 3, style: 'reef' },
    // 1 — Repisa de la cueva secreta
    { x: 14, y: 23, w: 6, style: 'reef' },
    // 2 — Balcón del espejo alto, estante de la HUELLA 2, escalera al nicho y su piso
    { x: 104, y: 33, w: 3, style: 'ruin' },
    { x: 108, y: 30, w: 6, style: 'ruin' },
    { x: 115, y: 27, w: 3, style: 'ruin' },
    { x: 134, y: 33, w: 3, style: 'ruin' },
    { x: 138, y: 30, w: 3, style: 'ruin' },
    { x: 141, y: 27, w: 8, style: 'ruin' },
    // 3 — Repisas sumergidas (HUELLA 3)
    { x: 178, y: 36, w: 3, style: 'reef' },
    { x: 186, y: 33, w: 4, style: 'reef' },
    { x: 220, y: 36, w: 3, style: 'reef' },
    // 4 — Cubiertas (rescate arriba) y escalera del mástil al NÚCLEO 3
    { x: 252, y: 33, w: 6, style: 'dock' },
    { x: 260, y: 30, w: 6, style: 'dock' },
    { x: 268, y: 27, w: 6, style: 'dock' },
    { x: 284, y: 33, w: 3, style: 'dock' },
    { x: 288, y: 30, w: 3, style: 'dock' },
    { x: 292, y: 27, w: 3, style: 'dock' },
    { x: 296, y: 24, w: 3, style: 'dock' },
    { x: 300, y: 22, w: 4, style: 'dock' },
    // 4 — Cofa secreta
    { x: 313, y: 13, w: 5, style: 'dock' },
    // 5 — Escalera del faro
    { x: 327, y: 33, w: 3, style: 'ruin' },
    { x: 331, y: 30, w: 3, style: 'ruin' },
    { x: 335, y: 27, w: 3, style: 'ruin' },
    { x: 339, y: 24, w: 3, style: 'ruin' },
    { x: 343, y: 21, w: 3, style: 'ruin' },
    { x: 347, y: 18, w: 3, style: 'ruin' },
    { x: 351, y: 15, w: 4, style: 'ruin' },
    // 6 — Arena: refugios (4 tiles libres debajo: el jefe pasa) y nichos de luz
    { x: 390, y: 32, w: 3, style: 'ruin' },
    { x: 408, y: 32, w: 4, style: 'ruin' },
    { x: 428, y: 32, w: 3, style: 'ruin' },
    { x: 387, y: 29, w: 3, style: 'ruin' },
    { x: 429, y: 29, w: 3, style: 'ruin' },
  ],

  breakables: [],
  /** Rastro de Zulu (Rastreo, Q): escalones ocultos a la cueva y a la cofa secretas. */
  hiddenPlatforms: [
    { x: 6, y: 32, w: 3 },
    { x: 9, y: 29, w: 3 },
    { x: 12, y: 26, w: 2 },
    { x: 306, y: 19, w: 3 },
    { x: 310, y: 16, w: 3 },
  ],
  climbables: [],
  /** Anclas del gancho de Zulu (opcionales). */
  anchors: [
    { id: 'anchor-cliff', x: 46, y: 19 },
    { id: 'anchor-mast', x: 297, y: 17 },
  ],

  gates: [
    { id: 'gate-core-obs', x: 141, y: 23, w: 1, h: 4 },
    { id: 'gate-beacon', x: 358, y: 12, w: 1, h: 4 },
    { id: 'gate-dome', x: 374, y: 12, w: 1, h: 4 },
    { id: 'gate-arena-in', x: 386, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 432, y: 32, w: 1, h: 4, startsOpen: true },
    // Escombros que caen en la fase 3 y descubren los interruptores de luz.
    { id: 'gate-rubble-a', x: 390, y: 25, w: 1, h: 4 },
    { id: 'gate-rubble-b', x: 428, y: 25, w: 1, h: 4 },
  ],
  doors: [],
  receptors: [],
  hazards: [],

  levers: [
    // 2 — Espejos (cualquier orden) y NÚCLEO 1 (escena del observatorio, una vez)
    mirror('mirror-floor', 96, 35),
    mirror('mirror-balcony', 112, 29),
    mirror('mirror-far', 128, 35),
    core('core-observatory', 146, 26, { story: 'observatory_3_3' }),
    // 3 — NÚCLEO 2, en el fondo de la fosa
    core('core-trench', 200, 38),
    // 4 — NÚCLEO 3, en el mástil; polea opcional (E o flecha de Zulu) del ascensor
    core('core-mast', 302, 21),
    { id: 'pulley-mast', x: 308, y: 35, art: 'pulley', pulley: true, movers: ['lift-mast'], mission: false },
    // 5 — Linterna del faro: misión "luz"; abre el puente a la cúpula
    { id: 'beacon', x: 362, y: 15, art: 'beacon', glow: 'lightBeam', missionTarget: 'beacon', group: 'beacon', gates: ['gate-dome'], mission: true, cue: 'lightCore' },
    // 6 — Interruptores de luz (tras los escombros de la fase 3)
    lightSwitch('light-a', 388, 28),
    lightSwitch('light-b', 430, 28),
  ],
  movers: [
    { id: 'lift-mast', x: 304, y: 35, w: 3, to: { y: 22 }, speed: 46, pauseMs: 1100 },
    // 5 — Puente del faro: va y viene solo sobre el hueco de 5 tiles.
    { id: 'drift-bridge', x: 366, y: 16, w: 3, to: { x: 368 }, speed: 30, pauseMs: 900, startsActive: true },
  ],
  plates: [],
  fans: [],
  cores: [],

  secrets: [
    { id: 'secret-cliff-cave', x: 14, y: 19, w: 6, h: 4, text: '¡Cueva secreta del acantilado!' },
    { id: 'secret-crows-nest', x: 313, y: 9, w: 5, h: 4, text: '¡La cofa secreta del galeón!' },
  ],

  collectibles: [
    { id: 'tide-fragment', kind: 'tideFragment', x: 409, y: 35, appearsOn: 'boss' },
    { id: 'rescue-shore', kind: 'rescue', x: 78, y: 35 },
    { id: 'rescue-trench', kind: 'rescue', x: 224, y: 38 },
    { id: 'rescue-deck', kind: 'rescue', x: 271, y: 26 },
    { id: 'paw-cliff', kind: 'goldenPaw', x: 46, y: 22 },
    { id: 'paw-observatory', kind: 'goldenPaw', x: 116, y: 26 },
    { id: 'paw-trench', kind: 'goldenPaw', x: 188, y: 32 },
    { id: 'paw-crows-nest', kind: 'goldenPaw', x: 315, y: 12 },
    { id: 'heart-shore', kind: 'heart', x: 58, y: 32 },
    { id: 'heart-observatory', kind: 'heart', x: 152, y: 35 },
    { id: 'heart-trench', kind: 'heart', x: 232, y: 35 },
    { id: 'heart-graveyard', kind: 'heart', x: 320, y: 35 },
    { id: 'heart-dome', kind: 'heart', x: 382, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 409, y: 31 },
    ...coins('beach', 3, 35, 4),
    ...coins('cliff-low', 26, 32, 10),
    ...coins('cliff-high-a', 40, 25, 3),
    ...coins('cliff-high-b', 50, 25, 3),
    ...coins('shore', 74, 35, 3),
    ...coins('cave', 15, 22, 4),
    ...coins('obs-a', 86, 35, 8),
    ...coins('obs-b', 108, 29, 3),
    ...coins('obs-c', 118, 35, 9),
    ...coins('obs-d', 142, 26, 3),
    ...coins('obs-e', 150, 35, 12),
    ...coins('trench-a', 165, 35, 6),
    ...coins('trench-b', 174, 38, 8),
    ...coins('trench-c', 196, 38, 3),
    ...coins('trench-d', 205, 38, 8),
    ...coins('trench-e', 229, 35, 10),
    ...coins('deck-a', 246, 35, 6),
    ...coins('deck-b', 252, 32, 6),
    ...coins('deck-c', 260, 29, 3),
    ...coins('deck-d', 276, 35, 6),
    ...coins('mast', 284, 32, 3),
    ...coins('mast-b', 292, 26, 3),
    ...coins('nest', 313, 12, 2),
    ...coins('yard', 310, 35, 9),
    ...coins('tower-a', 325, 35, 2),
    ...coins('tower-b', 331, 29, 3),
    ...coins('tower-c', 343, 20, 3),
    ...coins('bridge', 355, 15, 2),
    ...coins('bridge-b', 375, 15, 4),
    ...coins('dome', 381, 35, 4),
    ...coins('exit', 436, 35, 28),
  ],

  // ─── Enemigos (2 amenazas fuertes a la vez como máximo) ──────────────
  enemies: [
    // 1 — Acantilados
    { id: 'manta-1', type: 'abyssalManta', rank: 'normal', x: 30, y: 27, range: [26, 36] },
    { id: 'corsair-1', type: 'spectralCorsair', rank: 'normal', x: 45, y: 29, range: [40, 51] },
    { id: 'snail-1', type: 'coralSnail', rank: 'normal', x: 70, y: 35, range: [64, 80] },
    // 2 — Observatorio
    { id: 'corsair-2', type: 'spectralCorsair', rank: 'normal', x: 100, y: 35, range: [93, 106] },
    { id: 'orb-2', type: 'nauticalOrb', rank: 'normal', x: 122, y: 28, range: [117, 128] },
    { id: 'snail-2', type: 'coralSnail', rank: 'veteran', x: 132, y: 35, range: [128, 137] },
    { id: 'manta-2', type: 'abyssalManta', rank: 'normal', x: 156, y: 29, range: [150, 162] },
    // 3 — Fosa
    { id: 'lionfish-3', type: 'lionfish', rank: 'normal', x: 180, y: 30, range: [174, 188] },
    { id: 'manta-3', type: 'abyssalManta', rank: 'veteran', x: 208, y: 28, range: [200, 216] },
    { id: 'lionfish-3b', type: 'lionfish', rank: 'normal', x: 222, y: 30, range: [218, 227] },
    { id: 'snail-3', type: 'coralSnail', rank: 'normal', x: 236, y: 35, range: [230, 242] },
    // 4 — Cementerio
    { id: 'corsair-4', type: 'spectralCorsair', rank: 'veteran', x: 262, y: 29, range: [260, 265] },
    { id: 'golem-4', type: 'tideGolem', rank: 'elite', x: 278, y: 35, range: [274, 283] },
    { id: 'orb-4', type: 'nauticalOrb', rank: 'veteran', x: 312, y: 28, range: [308, 318] },
    { id: 'corsair-4b', type: 'spectralCorsair', rank: 'normal', x: 318, y: 35, range: [313, 322] },
    // 5 — Ascenso
    { id: 'manta-5', type: 'abyssalManta', rank: 'veteran', x: 338, y: 20, range: [332, 346] },
    { id: 'lionfish-5', type: 'lionfish', rank: 'veteran', x: 362, y: 13, range: [360, 372] },
  ],

  boss: { id: 'leviathor', type: 'leviathor', x: 424, y: 35, arena: [388, 430] },
  arena: {
    triggerX: 391, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [387, 431], y: [0, 36] },
    /** Transformación por fase (LevelSession → MechanismSystem.openGates). */
    phaseGates: { 3: ['gate-rubble-a', 'gate-rubble-b'] },
  },

  checkpoints: [
    { x: 85, y: 35 },    // 2 — observatorio
    { x: 165, y: 35 },   // 3 — fosa
    { x: 245, y: 35 },   // 4 — cementerio
    { x: 325, y: 35 },   // 5 — faro
    { x: 383, y: 35 },   // 6 — antes del jefe
  ],

  signs: [
    { x: 2, y: 35, text: 'El Faro del Equilibrio\n3 núcleos · luz · Leviathor' },
    { x: 21, y: 35, text: 'Ola: el piso titila antes.\nSaltala o esperá en la roca' },
    { x: 37, y: 32, text: 'Rayo: esperá entre\nlos dos golpes' },
    { x: 89, y: 35, text: 'Mové los 3 espejos (E)\npara abrir el nicho del núcleo' },
    { x: 168, y: 35, text: 'Fosa Nautilus: el núcleo\nespera entre las corrientes' },
    { x: 248, y: 35, text: 'El núcleo del mástil:\nescalera o polea (E)' },
    { x: 328, y: 35, text: 'Con los 3 núcleos\nse enciende la linterna' },
    { x: 384, y: 35, text: 'Leviathor despierta' },
  ],

  /** Camino principal (pies, en tiles): cada tramo sube ≤ 3; termina en la meta. */
  mainRoute: [
    { x: 3, y: 35 }, { x: 23, y: 35 }, { x: 25, y: 32 }, { x: 39, y: 29 }, { x: 51, y: 29 },
    { x: 53, y: 32 }, { x: 61, y: 35 }, { x: 95, y: 35 }, { x: 105, y: 32 }, { x: 110, y: 29 },
    { x: 127, y: 35 }, { x: 135, y: 32 }, { x: 139, y: 29 }, { x: 146, y: 26 }, { x: 163, y: 35 },
    { x: 173, y: 38 }, { x: 179, y: 35 }, { x: 187, y: 32 }, { x: 200, y: 38 }, { x: 221, y: 35 },
    { x: 229, y: 35 }, { x: 285, y: 32 }, { x: 289, y: 29 }, { x: 293, y: 26 }, { x: 297, y: 23 },
    { x: 302, y: 21 }, { x: 325, y: 35 }, { x: 328, y: 32 }, { x: 332, y: 29 }, { x: 336, y: 26 },
    { x: 340, y: 23 }, { x: 344, y: 20 }, { x: 348, y: 17 }, { x: 352, y: 14 }, { x: 356, y: 15 },
    { x: 362, y: 15 }, { x: 372, y: 15 }, { x: 379, y: 15 }, { x: 383, y: 35 }, { x: 424, y: 35 },
    { x: 467, y: 35 },
  ],
});
