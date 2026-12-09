/**
 * Mundo 4 · Nivel 10 — La Ascensión de los Titanes (paquete 10, PATARIA_LEVEL_10).
 * Progresión: `world4-level1` (data/progression/worlds.js). Geometría: 'ascension-titanes'.
 * Primer capítulo de las Montañas de Cristal: jefe Caniche Cristalino Arcano y
 * el Sello del Titán (recompensa del capítulo; no es un fragmento de la Gran Huella).
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Dificultad global 65/100 (perfil `titanAscent`); duración objetivo 25–35 min.
 *
 * GLACIAR (`glacier`, systems/GlacierSystem.js): hielo resbaladizo, cristales
 * que se rompen a golpes (cualquier mascota; el martillo de Alma de un golpe),
 * cristales reforzados (sólo el martillo de Alma), piso frágil que se quiebra y
 * vuelve, bloques y placas pesadas (fuerza ancestral de Alma).
 *
 * El camino principal sube de a 3 tiles como máximo y salta huecos de ≤ 4
 * (salvo la mina, que se cruza en una vagoneta que pone en marcha una palanca):
 * lo recorre cualquiera de las 7 mascotas. Los cristales del camino caen con
 * cualquier arma (3 golpes). Alma (martillo sísmico, impacto descendente,
 * fuerza ancestral) sólo abre atajos y secretos; Jumper puede encender el
 * reactor a distancia con su rayo (opcional).
 *
 * Zonas (izquierda → derecha):
 *  1  0–83    Valle de las auroras: nieve, hielo, primer cristal; cámara bajo el
 *             piso frágil (cualquiera); nicho tras un cristal reforzado (Alma).
 *  2  84–163  Aldea congelada: 2 palancas abren el portón; placa pesada (Alma)
 *             abre el sótano secreto.
 *  3  164–249 Minas del titán (CHECKPOINT): vagoneta sobre el abismo, muro de
 *             cristal, bloque pesado → placa → bóveda (Alma).
 *  4  250–329 Islas del vacío (CHECKPOINT): saltos precisos, hielo y piso
 *             frágil; corriente de viento a la isla de la aurora (secreto).
 *  5  330–389 Reactor ancestral (CHECKPOINT): 3 núcleos (E o rayo de Jumper)
 *             abren el santuario.
 *  6  390–479 Santuario del titán: CHECKPOINT, arena del caniche, Sello del Titán.
 */

function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

/** Palanca de la aldea: las 2 abren el portón. */
const villageLever = (id, x, y) => ({
  id, x, y, group: 'village', gates: ['gate-village'], missionTarget: 'villageLever', mission: true,
});

/** Núcleo del reactor: los 3 (E o rayo de Jumper, en cualquier orden) abren el santuario. */
const reactorCore = (id, x, y) => ({
  id, x, y, art: 'reactor', glow: 'conductor', conductor: true, group: 'reactor', gates: ['gate-reactor'],
  missionTarget: 'reactorCore', mission: true, cue: 'conductor',
});

export const ASCENSION_TITANES = Object.freeze({
  id: 'ascension-titanes',
  name: 'Montañas de Cristal — La Ascensión de los Titanes',
  artTheme: 'crystal',
  widthTiles: 480,
  heightTiles: 40,
  backgroundColor: '#141a36',
  spawn: { x: 3, y: 35 },
  goal: { x: 476, y: 35 },
  /** Un solo panorama del paquete, teñido por zona. */
  backdrops: [
    { key: 'village', from: 84, to: 164, tint: 0xb8c4ec },
    { key: 'mines', from: 164, to: 250, tint: 0x8a80b8 },
    { key: 'islands', from: 250, to: 330, tint: 0xc8d8ff },
    { key: 'reactor', from: 330, to: 390, tint: 0x9a90d8 },
    { key: 'sanctuary', from: 390, to: 480, tint: 0xd0b8f0 },
  ],

  glacier: {
    ice: [
      { x: 30, y: 36, w: 12 },
      { x: 266, y: 32, w: 3 },
      { x: 285, y: 32, w: 3 },
      { x: 310, y: 31, w: 3 },
    ],
    crystals: [
      // 1 — Primer cristal del camino (3 golpes; el martillo lo rompe de uno)
      { id: 'crystal-valley', x: 52, y: 32, w: 1, h: 4 },
      // 1 — Cristal reforzado del nicho del titán (sólo Alma)
      { id: 'crystal-niche', x: 48, y: 23, w: 1, h: 3, alma: true, secret: true },
      // 3 — Muro de cristal de la mina (camino)
      { id: 'crystal-mine', x: 210, y: 30, w: 1, h: 6 },
      // 5 — Atajo del reactor (Alma): cristal reforzado bajo la pasarela
      { id: 'crystal-reactor', x: 360, y: 33, w: 1, h: 3, alma: true },
    ],
    fragile: [
      // 1 — Piso frágil sobre la cámara (no vuelve: se sale saltando)
      { id: 'fragile-chamber', x: 20, y: 36, w: 4, respawnMs: Infinity },
      // 1 — Puente frágil sobre la grieta (se puede saltar)
      { id: 'fragile-crack', x: 62, y: 36, w: 4 },
      // 4 — Islas frágiles
      { id: 'fragile-isle-a', x: 272, y: 33, w: 3 },
      { id: 'fragile-isle-b', x: 297, y: 31, w: 3 },
    ],
    heavyBlocks: [
      { id: 'block-mine', x: 222, y: 34, w: 2, h: 2, toX: 226 },
    ],
    heavyPlates: [
      { id: 'plate-cellar', x: 94, y: 35, w: 2, gates: ['gate-cellar'] },
      { id: 'plate-mine', x: 226, y: 35, w: 2, gates: ['gate-mine-vault'] },
    ],
  },

  solids: [
    // 1 — Valle: suelo, cámara bajo el piso frágil, hielo, nicho del titán
    { x: 0, y: 36, w: 20, h: 4, style: 'snow' },
    { x: 20, y: 39, w: 4, h: 1, style: 'crystalrock' },
    { x: 24, y: 36, w: 6, h: 4, style: 'snow' },
    { x: 30, y: 36, w: 12, h: 4, style: 'ice' },
    { x: 42, y: 36, w: 20, h: 4, style: 'snow' },
    { x: 46, y: 20, w: 8, h: 3, style: 'crystalrock' },
    { x: 54, y: 20, w: 1, h: 6, style: 'crystalrock' },
    // 1→2 — Después de la grieta (62–65), suelo de la aldea
    { x: 66, y: 36, w: 98, h: 4, style: 'snow' },
    // 2 — Portón de la aldea (muro sobre la reja) y sótano secreto
    { x: 120, y: 0, w: 1, h: 32, style: 'crystalrock' },
    { x: 136, y: 28, w: 13, h: 1, style: 'crystalrock' },
    { x: 136, y: 29, w: 1, h: 3, style: 'crystalrock' },
    { x: 148, y: 29, w: 1, h: 7, style: 'crystalrock' },
    // 3 — Minas: piso, techo y bóveda
    { x: 164, y: 36, w: 20, h: 4, style: 'crystalrock' },
    { x: 164, y: 0, w: 86, h: 24, style: 'crystalrock' },
    { x: 200, y: 36, w: 50, h: 4, style: 'crystalrock' },
    { x: 244, y: 24, w: 1, h: 5, style: 'crystalrock' },
    // 4 — Islas: orillas
    { x: 250, y: 36, w: 6, h: 4, style: 'snow' },
    { x: 323, y: 36, w: 7, h: 4, style: 'snow' },
    // 5 — Reactor: piso, muro sobre la compuerta, pasarela del atajo
    { x: 330, y: 36, w: 60, h: 4, style: 'reactor' },
    { x: 380, y: 0, w: 1, h: 28, style: 'reactor' },
    { x: 356, y: 32, w: 8, h: 1, style: 'reactor' },
    // 6 — Santuario: piso y muros de la arena
    { x: 390, y: 36, w: 90, h: 4, style: 'crystalrock' },
    { x: 397, y: 0, w: 1, h: 32, style: 'crystalrock' },
    { x: 446, y: 0, w: 1, h: 32, style: 'crystalrock' },
  ],

  platforms: [
    // 1 — Subida al nicho del titán (opcional)
    { x: 34, y: 33, w: 3, style: 'snow' },
    { x: 38, y: 30, w: 3, style: 'snow' },
    { x: 42, y: 27, w: 3, style: 'snow' },
    { x: 45, y: 26, w: 9, style: 'crystalrock' },
    // 2 — Palanca alta de la aldea y techo de la casa
    { x: 106, y: 33, w: 3, style: 'snow' },
    { x: 110, y: 31, w: 5, style: 'snow' },
    // 2 — Escalones al techo del sótano (el camino pasa por arriba)
    { x: 129, y: 33, w: 3, style: 'snow' },
    { x: 132, y: 30, w: 3, style: 'snow' },
    { x: 152, y: 32, w: 4, style: 'snow' },
    // 3 — Subida a la bóveda de la mina
    { x: 230, y: 32, w: 3, style: 'crystalrock' },
    { x: 234, y: 29, w: 11, style: 'crystalrock' },
    // 4 — Islas del vacío (las frágiles están en `glacier`)
    { x: 259, y: 34, w: 4, style: 'snow' },
    { x: 266, y: 32, w: 3, style: 'ice' },
    { x: 278, y: 31, w: 4, style: 'snow' },
    { x: 285, y: 32, w: 3, style: 'ice' },
    { x: 291, y: 30, w: 3, style: 'snow' },
    { x: 303, y: 29, w: 4, style: 'snow' },
    { x: 310, y: 31, w: 3, style: 'ice' },
    { x: 316, y: 33, w: 4, style: 'snow' },
    // 4 — Isla de la aurora (secreta, con la corriente de viento)
    { x: 300, y: 23, w: 3, style: 'snow' },
    { x: 305, y: 20, w: 5, style: 'snow' },
    // 5 — Reactor: plataformas al núcleo alto
    { x: 343, y: 33, w: 3, style: 'reactor' },
    { x: 347, y: 30, w: 6, style: 'reactor' },
    // 6 — Arena: refugios (4 tiles libres debajo: el jefe pasa)
    { x: 404, y: 31, w: 3, style: 'crystalrock' },
    { x: 420, y: 31, w: 4, style: 'crystalrock' },
    { x: 437, y: 31, w: 3, style: 'crystalrock' },
  ],

  breakables: [],
  hiddenPlatforms: [],
  climbables: [],
  anchors: [],

  gates: [
    { id: 'gate-village', x: 120, y: 32, w: 1, h: 4 },
    { id: 'gate-cellar', x: 136, y: 32, w: 1, h: 4 },
    { id: 'gate-mine-vault', x: 238, y: 24, w: 1, h: 5 },
    { id: 'gate-reactor', x: 380, y: 28, w: 1, h: 8 },
    { id: 'gate-arena-in', x: 397, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 446, y: 32, w: 1, h: 4, startsOpen: true },
  ],
  doors: [],
  receptors: [],
  hazards: [],

  levers: [
    // 2 — Portón de la aldea (las 2, cualquier orden)
    villageLever('lever-village-low', 100, 35),
    villageLever('lever-village-high', 112, 30),
    // 3 — Vagoneta de la mina
    { id: 'lever-cart', x: 180, y: 35, movers: ['cart-mine'], mission: false },
    // 5 — Núcleos del reactor
    reactorCore('core-reactor-a', 338, 35),
    reactorCore('core-reactor-b', 350, 29),
    reactorCore('core-reactor-c', 370, 35),
  ],
  movers: [
    // 3 — Vagoneta sobre el abismo (va y viene sola una vez encendida)
    { id: 'cart-mine', x: 184, y: 36, w: 3, to: { x: 196 }, speed: 40, pauseMs: 1200, style: 'crystalrock', art: 'cart' },
  ],
  plates: [],
  /** 4 — Corriente de viento a la isla de la aurora (opcional). */
  fans: [
    { id: 'wind-aurora', x: 304, y: 28, w: 2, h: 9, force: 1900, maxRise: 150, startsActive: true },
  ],
  cores: [],

  secrets: [
    { id: 'secret-titan-niche', x: 49, y: 23, w: 5, h: 3, text: '¡El nicho del titán!' },
    { id: 'secret-cellar', x: 137, y: 29, w: 11, h: 7, text: '¡El sótano helado de la aldea!' },
    { id: 'secret-mine-vault', x: 239, y: 24, w: 5, h: 5, text: '¡La bóveda de la mina!' },
    { id: 'secret-aurora-isle', x: 305, y: 17, w: 5, h: 3, text: '¡La isla de la aurora!' },
  ],

  collectibles: [
    { id: 'titan-seal', kind: 'titanSeal', x: 421, y: 35, appearsOn: 'boss' },
    { id: 'rescue-village', kind: 'rescue', x: 132, y: 35 },
    { id: 'rescue-mine', kind: 'rescue', x: 246, y: 35 },
    { id: 'rescue-isle', kind: 'rescue', x: 280, y: 30 },
    { id: 'paw-niche', kind: 'goldenPaw', x: 51, y: 25 },
    { id: 'paw-cellar', kind: 'goldenPaw', x: 142, y: 35 },
    { id: 'paw-vault', kind: 'goldenPaw', x: 241, y: 28 },
    { id: 'paw-aurora', kind: 'goldenPaw', x: 307, y: 19 },
    { id: 'rune-chamber', kind: 'runeShard', x: 22, y: 38 },
    { id: 'rune-niche', kind: 'runeShard', x: 52, y: 25 },
    { id: 'rune-vault', kind: 'runeShard', x: 242, y: 28 },
    { id: 'heart-valley', kind: 'heart', x: 72, y: 35 },
    { id: 'heart-village', kind: 'heart', x: 158, y: 35 },
    { id: 'heart-mine', kind: 'heart', x: 202, y: 35 },
    { id: 'heart-isles', kind: 'heart', x: 326, y: 35 },
    { id: 'heart-reactor', kind: 'heart', x: 379, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 421, y: 30 },
    ...coins('start', 4, 35, 6),
    ...coins('start-b', 12, 35, 4),
    ...coins('chamber', 20, 38, 2),
    ...coins('ice', 31, 35, 10),
    ...coins('climb', 38, 29, 3),
    ...coins('ledge', 45, 25, 3),
    ...coins('valley', 56, 35, 5),
    ...coins('village-a', 68, 35, 12),
    ...coins('village-b', 86, 35, 8),
    ...coins('plate', 96, 35, 4),
    ...coins('village-c', 110, 30, 5),
    ...coins('village-d', 122, 35, 8),
    ...coins('cellar', 139, 35, 3),
    ...coins('roof', 152, 31, 4),
    ...coins('mine-a', 166, 35, 12),
    ...coins('mine-b', 201, 35, 8),
    ...coins('mine-c', 212, 35, 8),
    ...coins('mine-d', 234, 28, 4),
    ...coins('mine-e', 240, 35, 5),
    ...coins('isle-shore', 252, 35, 3),
    ...coins('isle-a', 259, 33, 4),
    ...coins('isle-b', 278, 30, 3),
    ...coins('isle-c', 291, 29, 3),
    ...coins('isle-d', 303, 28, 4),
    ...coins('isle-e', 316, 32, 4),
    ...coins('aurora', 305, 19, 2),
    ...coins('reactor-a', 332, 35, 5),
    ...coins('reactor-b', 347, 29, 3),
    ...coins('reactor-c', 364, 35, 5),
    ...coins('reactor-d', 372, 35, 6),
    ...coins('sanctuary', 384, 35, 4),
    ...coins('exit', 448, 35, 26),
  ],

  // ─── Enemigos (2 amenazas fuertes a la vez como máximo) ──────────────
  enemies: [
    // 1 — Valle
    { id: 'wolf-1', type: 'crystalWolf', rank: 'normal', x: 46, y: 35, range: [43, 51] },
    { id: 'eagle-1', type: 'spectralEagle', rank: 'normal', x: 60, y: 28, range: [54, 66] },
    { id: 'wolf-1b', type: 'crystalWolf', rank: 'normal', x: 76, y: 35, range: [70, 82] },
    // 2 — Aldea
    { id: 'scorpion-2', type: 'glacierScorpion', rank: 'normal', x: 104, y: 35, range: [97, 118] },
    { id: 'wolf-2', type: 'crystalWolf', rank: 'veteran', x: 128, y: 35, range: [123, 134] },
    { id: 'eagle-2', type: 'spectralEagle', rank: 'normal', x: 142, y: 24, range: [136, 150] },
    { id: 'yeti-2', type: 'armoredYeti', rank: 'normal', x: 158, y: 35, range: [150, 162] },
    // 3 — Minas
    { id: 'scorpion-3', type: 'glacierScorpion', rank: 'normal', x: 172, y: 35, range: [167, 178] },
    { id: 'sentinel-3', type: 'ancientSentinel', rank: 'normal', x: 216, y: 35, range: [212, 220] },
    { id: 'elemental-3', type: 'prismElemental', rank: 'normal', x: 230, y: 28, range: [226, 236] },
    { id: 'wolf-3', type: 'crystalWolf', rank: 'veteran', x: 248, y: 35, range: [245, 249] },
    // 4 — Islas
    { id: 'eagle-4', type: 'spectralEagle', rank: 'normal', x: 276, y: 26, range: [268, 284] },
    { id: 'eagle-4b', type: 'spectralEagle', rank: 'veteran', x: 300, y: 25, range: [292, 310] },
    { id: 'elemental-4', type: 'prismElemental', rank: 'normal', x: 319, y: 28, range: [315, 324] },
    // 5 — Reactor
    { id: 'elemental-5', type: 'prismElemental', rank: 'veteran', x: 356, y: 27, range: [352, 362] },
    { id: 'yeti-5', type: 'armoredYeti', rank: 'veteran', x: 372, y: 35, range: [366, 378] },
    { id: 'sentinel-5', type: 'ancientSentinel', rank: 'veteran', x: 386, y: 35, range: [382, 389] },
  ],

  boss: { id: 'crystalPoodle', type: 'crystalPoodle', x: 440, y: 35, arena: [399, 445] },
  arena: {
    triggerX: 401, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [398, 446], y: [0, 36] },
  },

  checkpoints: [
    { x: 165, y: 35 },   // 3 — minas
    { x: 251, y: 35 },   // 4 — islas
    { x: 331, y: 35 },   // 5 — reactor
    { x: 394, y: 35 },   // 6 — antes del jefe
  ],

  signs: [
    { x: 2, y: 35, text: 'La Ascensión de los Titanes\nreactor · Caniche Cristalino' },
    { x: 28, y: 35, text: 'Hielo: cuesta frenar' },
    { x: 50, y: 35, text: 'Cristal: rompelo a golpes\n(el martillo de Alma, de uno)' },
    { x: 87, y: 35, text: 'Mové las 2 palancas (E)\npara abrir el portón' },
    { x: 92, y: 35, text: 'Placa pesada:\nfuerza ancestral de Alma' },
    { x: 167, y: 35, text: 'La vagoneta cruza el abismo:\npalanca (E)' },
    { x: 253, y: 35, text: 'Islas del vacío:\npiso frágil, no te quedes quieto' },
    { x: 333, y: 35, text: 'Encendé los 3 núcleos\n(E, o el rayo de Jumper)' },
    { x: 392, y: 35, text: 'El santuario del titán' },
  ],

  /** Camino principal (pies, en tiles): cada tramo sube ≤ 3; termina en la meta. */
  mainRoute: [
    { x: 3, y: 35 }, { x: 19, y: 35 }, { x: 25, y: 35 }, { x: 41, y: 35 }, { x: 51, y: 35 },
    { x: 53, y: 35 }, { x: 61, y: 35 }, { x: 66, y: 35 }, { x: 100, y: 35 }, { x: 107, y: 32 },
    { x: 112, y: 30 }, { x: 118, y: 35 }, { x: 122, y: 35 }, { x: 130, y: 32 }, { x: 133, y: 29 },
    { x: 140, y: 27 }, { x: 153, y: 31 }, { x: 163, y: 35 }, { x: 180, y: 35 },
    { x: 185, y: 35 }, { x: 200, y: 35 }, { x: 209, y: 35 }, { x: 211, y: 35 }, { x: 222, y: 33 },
    { x: 228, y: 35 }, { x: 249, y: 35 }, { x: 255, y: 35 }, { x: 260, y: 33 }, { x: 267, y: 31 },
    { x: 273, y: 32 }, { x: 279, y: 30 }, { x: 286, y: 31 }, { x: 292, y: 29 }, { x: 298, y: 30 },
    { x: 304, y: 28 }, { x: 311, y: 30 }, { x: 317, y: 32 }, { x: 323, y: 35 }, { x: 338, y: 35 },
    { x: 344, y: 32 }, { x: 350, y: 29 }, { x: 357, y: 31 }, { x: 370, y: 35 }, { x: 379, y: 35 }, { x: 394, y: 35 },
    { x: 440, y: 35 }, { x: 476, y: 35 },
  ],
});
