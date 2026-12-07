/**
 * Mundo 3 · Nivel 7 — El naufragio de las almas (paquete 07, PATARIA_LEVEL_07).
 * Progresión: `world3-level1` (data/progression/worlds.js). Geometría: 'naufragio-almas'.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Dificultad global 46/100 (perfil `coast`): avisos ≥ 0,85 s, de a 2 amenazas.
 *
 * MAREAS (`tide`, systems/TideSystem.js): cada 14 s el agua de las cubetas sube
 * 2 tiles en 3 s, con aviso de 1,5 s (espuma titilante, sonido y mensaje). Las
 * cubetas tienen 3 tiles de fondo: en pleamar el agua queda bajo el nivel del
 * suelo, así que el CAMINO PRINCIPAL (muelles y plataformas) siempre está seco.
 * En bajamar el agua sólo frena. Con la marea alta (≥ media subida) el agua
 * que toca a la mascota 1,2 s le quita 1 corazón y la devuelve al último suelo
 * seco; saltar no reinicia la cuenta (nunca muerte instantánea).
 *
 * El camino principal sube de a 3 tiles como máximo y salta huecos de ≤ 4: lo
 * recorre cualquier mascota, sin gancho, sin poleas y sin romper nada.
 *
 * Zonas (izquierda → derecha):
 *  A  0–74    Playa: tutorial de marea (cubeta chica con muelle), cangrejos,
 *             rastro de Zulu (Rastreo revela plataformas) hacia un COFRE.
 *  B  75–149  Muelles hundidos: muelles sobre la cubeta grande, escalera al
 *             casco del barco con el SELLO 1. Polea opcional (E o flecha de
 *             Zulu) que sube al mástil con un COFRE. Rescate. CHECKPOINT.
 *  C  150–225 Gruta bioluminiscente: la bajamar deja caminar el fondo hasta
 *             el SELLO 2 (isla de escape en el medio). Medusas y pirañas sólo
 *             en el agua. Rescate. Repisa con ancla (secreto cómodo para Zulu).
 *  D  226–283 Templo de las mareas: SELLO 3 y el PRISMA MARINO sobre un
 *             pedestal (E subiendo, o flecha de tracción de Zulu desde la
 *             repisa). Tesoro del capitán en un nicho con ancla. CHECKPOINT.
 *  E  284–319 Abismo del prisma: reja que abren los 3 sellos + prisma, arena
 *             con zonas secas y marea acotada: KRAKOR (2 fases). Salida.
 */

function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

/** Sello marino: palanca con arte propio; los 3 sellos y el prisma abren el abismo. */
const seal = (id, x, y) => ({
  id, x, y, art: 'seal', glow: 'bubbles', missionTarget: 'marineSeal', group: 'abyss', gates: ['gate-abyss'], mission: true,
});

export const NAUFRAGIO_ALMAS = Object.freeze({
  id: 'naufragio-almas',
  name: 'Costa de las Mareas — El naufragio de las almas',
  artTheme: 'coast',
  widthTiles: 320,
  heightTiles: 40,
  backgroundColor: '#0a1a2a',
  spawn: { x: 3, y: 35 },
  goal: { x: 318, y: 35 },
  /** Gruta y templo: el mismo fondo marino, teñido (no hay fondos nativos en el paquete). */
  backdrops: [
    { key: 'cave', from: 150, to: 226, tint: 0x6f9ac0 },
    { key: 'temple', from: 226, to: 319, tint: 0x9ab8d8 },
  ],

  /** Mareas: ciclo del paquete 07 y cubetas (x, w en tiles; bottomY = fila del fondo). */
  tide: {
    periodMs: 14000, transitionMs: 3000, warningMs: 1500, rangeTiles: 2,
    basins: [
      { id: 'beach-pool', x: 30, w: 8, bottomY: 39 },
      { id: 'docks', x: 75, w: 20, bottomY: 39 },
      { id: 'cave', x: 160, w: 24, bottomY: 39 },
      { id: 'temple', x: 254, w: 8, bottomY: 39 },
      // La arena de Krakor NO tiene marea: agua sobre el piso sin cubeta parecía un error.
    ],
  },

  /** Anclas del gancho de Zulu (tiles). Ninguna es obligatoria. */
  anchors: [
    { id: 'anchor-cave', x: 209, y: 25 },
    { id: 'anchor-captain', x: 248, y: 25 },
  ],

  solids: [
    // Suelo y fondos de las cubetas (3 tiles de profundidad)
    { x: 0, y: 36, w: 30, h: 4, style: 'sand' },
    { x: 30, y: 39, w: 8, h: 1, style: 'sand' },
    { x: 38, y: 36, w: 37, h: 4, style: 'sand' },
    { x: 75, y: 39, w: 20, h: 1, style: 'sand' },
    { x: 95, y: 36, w: 65, h: 4, style: 'sand' },
    { x: 160, y: 39, w: 24, h: 1, style: 'reef' },
    { x: 184, y: 36, w: 70, h: 4, style: 'reef' },
    { x: 254, y: 39, w: 8, h: 1, style: 'reef' },
    { x: 262, y: 36, w: 58, h: 4, style: 'reef' },
    // C — Techo de la gruta
    { x: 150, y: 0, w: 76, h: 15, style: 'reef' },
    // C — Repisa del ancla (secreto) · D — nicho del capitán
    { x: 210, y: 26, w: 5, h: 1, style: 'reef' },
    { x: 244, y: 26, w: 4, h: 1, style: 'ruin' },
    // E — Muro del abismo y columnas de la arena, hasta el borde
    { x: 284, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 288, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 316, y: 0, w: 1, h: 32, style: 'ruin' },
  ],

  platforms: [
    // A — Muelle de la poza
    { x: 33, y: 34, w: 2, style: 'dock' },
    // B — Muelles sobre la cubeta grande
    { x: 76, y: 34, w: 4, style: 'dock' },
    { x: 82, y: 33, w: 4, style: 'dock' },
    { x: 88, y: 34, w: 5, style: 'dock' },
    // B — Escalera al casco y cubierta del barco (SELLO 1)
    { x: 100, y: 33, w: 3, style: 'dock' },
    { x: 104, y: 30, w: 3, style: 'dock' },
    { x: 108, y: 27, w: 10, style: 'dock' },
    // B — Mástil (polea, opcional)
    { x: 127, y: 20, w: 4, style: 'dock' },
    // C — Pasarelas de la gruta (pleamar segura) e isla de escape del fondo
    { x: 161, y: 33, w: 4, style: 'reef' },
    { x: 168, y: 32, w: 4, style: 'reef' },
    { x: 175, y: 33, w: 4, style: 'reef' },
    { x: 181, y: 34, w: 3, style: 'reef' },
    { x: 172, y: 36, w: 2, style: 'reef' },
    // C — Repisa del rescate y escalón al ancla
    { x: 198, y: 33, w: 4, style: 'reef' },
    { x: 205, y: 30, w: 2, style: 'reef' },
    // D — Escalones del templo, repisa de Zulu, puente y pedestal del prisma
    { x: 246, y: 33, w: 3, style: 'ruin' },
    { x: 250, y: 30, w: 3, style: 'ruin' },
    { x: 255, y: 33, w: 3, style: 'dock' },
    { x: 259, y: 33, w: 2, style: 'dock' },
    { x: 262, y: 33, w: 2, style: 'ruin' },
    { x: 264, y: 30, w: 3, style: 'ruin' },
    // E — Arena: plataformas laterales opcionales (3 tiles libres debajo)
    { x: 292, y: 32, w: 3, style: 'ruin' },
    { x: 310, y: 32, w: 3, style: 'ruin' },
  ],

  breakables: [],
  /** Rastro de Zulu (Rastreo, Q): escalones ocultos hacia el cofre de la playa. */
  hiddenPlatforms: [
    { x: 50, y: 33, w: 3 },
    { x: 54, y: 30, w: 3 },
    { x: 58, y: 27, w: 3 },
  ],
  climbables: [],

  gates: [
    { id: 'gate-abyss', x: 284, y: 32, w: 1, h: 4 },
    { id: 'gate-arena-in', x: 288, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 316, y: 32, w: 1, h: 4, startsOpen: true },
  ],
  doors: [],
  receptors: [],
  hazards: [],

  // ─── Sellos (3), prisma y polea ──────────────────────────────────────
  levers: [
    seal('seal-docks', 114, 26),
    seal('seal-cave', 170, 38),
    seal('seal-temple', 228, 35),
    // Prisma Marino: mecanismo de tracción. E en el pedestal o flecha de Zulu (K) desde la repisa.
    { id: 'prism', x: 265, y: 29, art: 'prism', glow: 'prismPulse', missionTarget: 'marinePrism', group: 'abyss', gates: ['gate-abyss'], mission: true, pulley: true },
    // Polea del mástil (opcional): E o flecha de Zulu.
    { id: 'pulley-mast', x: 121, y: 35, art: 'pulley', pulley: true, movers: ['lift-mast'] },
  ],
  movers: [
    { id: 'lift-mast', x: 123, y: 35, w: 3, to: { y: 21 }, speed: 46, pauseMs: 1100 },
  ],
  plates: [],
  fans: [],
  cores: [],

  secrets: [
    { id: 'secret-trail', x: 54, y: 24, w: 8, h: 6, text: '¡Rastro del explorador!' },
    { id: 'secret-cave', x: 210, y: 22, w: 5, h: 4, text: '¡Repisa de la gruta!' },
    { id: 'secret-captain', x: 244, y: 22, w: 4, h: 4, text: '¡Nicho del capitán!' },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    { id: 'captain-treasure', kind: 'captainTreasure', x: 245, y: 25 },
    { id: 'chest-trail', kind: 'chest', x: 59, y: 26 },
    { id: 'chest-mast', kind: 'chest', x: 129, y: 19 },
    { id: 'chest-cave', kind: 'chest', x: 212, y: 25 },
    { id: 'rescue-docks', kind: 'rescue', x: 140, y: 35 },
    { id: 'rescue-cave', kind: 'rescue', x: 199, y: 32 },
    { id: 'paw-pool', kind: 'goldenPaw', x: 34, y: 38 },
    { id: 'paw-deck', kind: 'goldenPaw', x: 116, y: 26 },
    { id: 'paw-cave', kind: 'goldenPaw', x: 165, y: 38 },
    { id: 'heart-docks', kind: 'heart', x: 102, y: 32 },
    { id: 'heart-cave', kind: 'heart', x: 186, y: 35 },
    { id: 'heart-temple', kind: 'heart', x: 279, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 293, y: 31 },
    ...coins('beach-a', 5, 35, 8),
    ...coins('beach-b', 16, 35, 10),
    ...coins('pool', 33, 33, 2),
    ...coins('beach-c', 40, 35, 8),
    ...coins('beach-d', 62, 35, 10),
    ...coins('trail', 51, 32, 2),
    ...coins('dock-a', 76, 33, 4),
    ...coins('dock-b', 82, 32, 4),
    ...coins('dock-c', 88, 33, 5),
    ...coins('deck-a', 96, 35, 3),
    ...coins('deck-b', 104, 29, 3),
    ...coins('deck-c', 108, 26, 5),
    ...coins('yard', 126, 35, 12),
    ...coins('yard-b', 141, 35, 8),
    ...coins('cave-a', 151, 35, 8),
    ...coins('cave-walk', 161, 32, 4),
    ...coins('cave-walk-b', 168, 31, 4),
    ...coins('cave-walk-c', 175, 32, 4),
    ...coins('cave-floor', 162, 38, 6),
    ...coins('cave-b', 186, 35, 10),
    ...coins('cave-c', 198, 32, 3),
    ...coins('cave-d', 214, 35, 10),
    ...coins('temple-a', 227, 35, 8),
    ...coins('temple-b', 236, 35, 8),
    ...coins('temple-c', 246, 32, 3),
    ...coins('temple-d', 250, 29, 3),
    ...coins('temple-e', 255, 32, 6),
    ...coins('temple-f', 268, 35, 10),
    ...coins('exit', 318, 35, 2),
  ],

  // ─── Enemigos (al principio, 2 amenazas fuertes como máximo) ─────────
  enemies: [
    // A — Playa
    { id: 'crab-a', type: 'coralCrab', rank: 'normal', x: 20, y: 35, range: [14, 28] },
    { id: 'crab-b', type: 'coralCrab', rank: 'normal', x: 46, y: 35, range: [42, 56] },
    { id: 'ray-a', type: 'shadowRay', rank: 'normal', x: 66, y: 29, range: [60, 73] },
    // B — Muelles
    { id: 'piranha-b', type: 'crystalPiranha', rank: 'normal', x: 85, y: 38, range: [84, 86] },
    { id: 'ray-b', type: 'shadowRay', rank: 'normal', x: 86, y: 27, range: [78, 94] },
    { id: 'sailor-b', type: 'spectralSailor', rank: 'normal', x: 112, y: 26, range: [109, 116] },
    { id: 'crab-c', type: 'coralCrab', rank: 'veteran', x: 136, y: 35, range: [130, 146] },
    // C — Gruta
    { id: 'jelly-c1', type: 'electricJelly', rank: 'normal', x: 166, y: 28, range: [162, 170] },
    { id: 'jelly-c2', type: 'electricJelly', rank: 'veteran', x: 178, y: 28, range: [175, 182] },
    { id: 'piranha-c', type: 'crystalPiranha', rank: 'normal', x: 178, y: 38, range: [177, 179] },
    { id: 'crab-d', type: 'coralCrab', rank: 'normal', x: 192, y: 35, range: [188, 197] },
    { id: 'turtle-c', type: 'corruptTurtle', rank: 'normal', x: 218, y: 35, range: [212, 223] },
    // D — Templo
    { id: 'sailor-t', type: 'spectralSailor', rank: 'veteran', x: 238, y: 35, range: [232, 244] },
    { id: 'jelly-t', type: 'electricJelly', rank: 'normal', x: 258, y: 32, range: [255, 261] }, // bajo la línea de la flecha al prisma
    { id: 'turtle-t', type: 'corruptTurtle', rank: 'elite', x: 273, y: 35, range: [268, 280] },
  ],

  boss: { id: 'krakor', type: 'krakor', x: 306, y: 35, arena: [289, 316] },
  arena: { triggerX: 292, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [289, 316], y: [0, 36] } },

  checkpoints: [
    { x: 72, y: 35 },    // muelles
    { x: 150, y: 35 },   // gruta
    { x: 281, y: 35 },   // antes del abismo (Krakor)
  ],

  signs: [
    { x: 6, y: 35, text: 'El naufragio de las almas\n3 sellos · Prisma · Krakor' },
    { x: 26, y: 35, text: 'La marea sube cada 14 s:\nla espuma titila antes' },
    { x: 48, y: 35, text: 'Zulu (Q) revela\nel rastro escondido' },
    { x: 119, y: 35, text: 'Polea: E, o la flecha\nde tracción de Zulu (K)' },
    { x: 158, y: 35, text: 'Bajamar: el fondo\nse puede caminar' },
    { x: 203, y: 35, text: 'Ancla: Zulu usa K\npara el gancho' },
    { x: 248, y: 35, text: 'Prisma Marino: E en el pedestal,\no la flecha de Zulu desde la repisa' },
    { x: 282, y: 35, text: '3 sellos y el prisma\nabren el abismo' },
  ],

  /** Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4. */
  mainRoute: [
    { x: 3, y: 35 }, { x: 29, y: 35 }, { x: 33, y: 33 }, { x: 38, y: 35 }, { x: 74, y: 35 },
    { x: 76, y: 33 }, { x: 82, y: 32 }, { x: 88, y: 33 }, { x: 95, y: 35 }, { x: 100, y: 32 },
    { x: 104, y: 29 }, { x: 108, y: 26 }, { x: 114, y: 26 }, { x: 118, y: 35 }, { x: 159, y: 35 },
    { x: 161, y: 32 }, { x: 168, y: 31 }, { x: 175, y: 32 }, { x: 181, y: 33 }, { x: 184, y: 35 },
    { x: 228, y: 35 }, { x: 253, y: 35 }, { x: 255, y: 32 }, { x: 259, y: 32 }, { x: 262, y: 32 },
    { x: 264, y: 29 }, { x: 265, y: 29 }, { x: 267, y: 35 }, { x: 281, y: 35 }, { x: 292, y: 35 },
    { x: 306, y: 35 }, { x: 318, y: 35 },
  ],
});
