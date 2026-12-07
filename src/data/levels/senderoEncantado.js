/**
 * Mundo 2 · Nivel 4 — Sendero Encantado (paquete 04, PATARIA_LEVEL_04).
 * Progresión: `world2-level1` (data/progression/worlds.js). Geometría: 'sendero-encantado'.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Para objetos e ítems, `y` es la fila donde apoyan los pies; voladores: fila del centro.
 * Dificultad 3/5 con escala del Mundo 2 (perfil `forest`): más amenaza aérea,
 * más verticalidad y pozas luminosas que lastiman.
 *
 * El CAMINO PRINCIPAL sube de a 3 tiles como máximo y salta huecos de ≤ 4:
 * lo recorre cualquier mascota. Ningún objetivo principal exige una habilidad
 * o un arma concretas (el slime espinoso no se pisa, pero se puede esquivar).
 *
 * Bloques (izquierda → derecha):
 *  A  0–73    Entrada al bosque: murciélagos y luciérnagas. SECRETO 1 (lateral):
 *             plataformas ocultas que revela Zulu (Rastreo) hasta un mirador con
 *             huella y cofre. Checkpoint al final.
 *  B  74–145  Plataformas vivas y ruinas: raíces, pozas, terrazas de ruina con la
 *             RUNA 1. Slime espinoso y raicita. Ruta alta → huella 2. RESCATE del
 *             espíritu enjaulado.
 *  C  146–225 Sendero profundo: ruta alta (pasarela de ruinas, RUNA 2) y baja
 *             (RUNA 3). SECRETO 2: sala tras una pared agrietada (Embestida de
 *             Alma o martillo) con huella y cofre. Checkpoint antes del santuario.
 *             Las 3 runas abren la reja del santuario.
 *  D  226–299 Claro ritual: GUARDIÁN CIERVO MÍSTICO (3 fases). Al calmarlo aparece
 *             el CRISTAL ESPIRITUAL. Puerta del santuario y portal de salida.
 */

/** Fila de monedas sobre una superficie: ids estables `coin-<prefijo>-<i>`. */
function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

export const SENDERO_ENCANTADO = Object.freeze({
  id: 'sendero-encantado',
  name: 'Bosque de los Susurros — Sendero Encantado',
  artTheme: 'forest',
  widthTiles: 300,
  heightTiles: 40,
  backgroundColor: '#0b1020',
  spawn: { x: 3, y: 35 },
  goal: { x: 294, y: 35 },

  /** Fondo del claro ritual (LEVEL_THEMES.forest.backdrops), con fundido. */
  backdrops: [
    { key: 'shrine', from: 230, to: 299, tint: 0x8a8aa8 },
  ],

  solids: [
    // Suelo con pozas luminosas (el piso de la poza queda 1 tile más abajo)
    { x: 0, y: 36, w: 30, h: 4, style: 'soil' },
    { x: 30, y: 37, w: 3, h: 3, style: 'soil' },
    { x: 33, y: 36, w: 57, h: 4, style: 'soil' },
    { x: 90, y: 37, w: 4, h: 3, style: 'soil' },
    { x: 94, y: 36, w: 20, h: 4, style: 'soil' },
    { x: 114, y: 37, w: 3, h: 3, style: 'soil' },
    { x: 117, y: 36, w: 43, h: 4, style: 'soil' },
    { x: 160, y: 37, w: 4, h: 3, style: 'soil' },
    { x: 164, y: 36, w: 32, h: 4, style: 'soil' },
    { x: 196, y: 37, w: 3, h: 3, style: 'soil' },
    { x: 199, y: 36, w: 101, h: 4, style: 'soil' },
    // A — Mirador del secreto lateral (sólo por las plataformas ocultas)
    { x: 26, y: 24, w: 7, h: 1, style: 'ruin' },
    // B — Terrazas de ruina (runa 1 arriba)
    { x: 100, y: 33, w: 6, h: 3, style: 'ruin' },
    { x: 106, y: 30, w: 5, h: 6, style: 'ruin' },
    // C — Pasarela alta de ruinas (runa 2)
    { x: 168, y: 30, w: 14, h: 1, style: 'ruin' },
    // C — Sala secreta: techo pisable y pared este (la oeste es agrietada)
    { x: 186, y: 32, w: 9, h: 1, style: 'ruin' },
    { x: 194, y: 33, w: 1, h: 3, style: 'ruin' },
    // C/D — Muro del santuario (la reja se abre con las 3 runas), sellado hasta el borde del mapa
    { x: 226, y: 0, w: 1, h: 32, style: 'ruin' },
    // D — Arena: columnas sobre las rejas, selladas hasta el borde del mapa
    { x: 234, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 268, y: 0, w: 1, h: 32, style: 'ruin' },
    // D — Muro de la puerta del santuario
    { x: 280, y: 0, w: 2, h: 32, style: 'ruin' },
  ],

  platforms: [
    // A — Raíces de la entrada
    { x: 44, y: 32, w: 4, style: 'root' },
    { x: 50, y: 29, w: 4, style: 'root' },
    // B — Sobre la poza 2 y ruta alta (huella 2)
    { x: 89, y: 32, w: 3, style: 'root' },
    { x: 122, y: 32, w: 4, style: 'root' },
    { x: 128, y: 29, w: 4, style: 'root' },
    { x: 134, y: 26, w: 4, style: 'root' },
    // C — Escalón a la pasarela alta y al techo de la sala secreta
    { x: 164, y: 33, w: 3, style: 'root' },
    { x: 182, y: 33, w: 2, style: 'root' },
    // D — Arena: para esquivar y alcanzar al guardián
    { x: 240, y: 33, w: 3, style: 'root' },
    { x: 249, y: 30, w: 5, style: 'root' },
    { x: 260, y: 33, w: 3, style: 'root' },
  ],

  // Alma (Embestida) o el martillo la rompen: sala secreta 2 (opcional).
  breakables: [
    { x: 186, y: 33, w: 1, h: 3 },
  ],

  // Zulu (Rastreo) las revela: secreto lateral 1 (opcional).
  hiddenPlatforms: [
    { x: 13, y: 33, w: 3 },
    { x: 17, y: 30, w: 3 },
    { x: 21, y: 27, w: 3 },
  ],
  climbables: [],

  gates: [
    { id: 'gate-shrine', x: 226, y: 32, w: 1, h: 4 },
    { id: 'gate-arena-in', x: 234, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 268, y: 32, w: 1, h: 4, startsOpen: true },
  ],

  doors: [
    { id: 'door-shrine', x: 280, y: 32, w: 2, h: 4 },
  ],

  receptors: [],

  /** Pozas luminosas: lastiman al caer (se saltan; ≤ 4 tiles). */
  hazards: [
    { x: 30, y: 36, w: 3, style: 'water' },
    { x: 90, y: 36, w: 4, style: 'water' },
    { x: 114, y: 36, w: 3, style: 'water' },
    { x: 160, y: 36, w: 4, style: 'water' },
    { x: 196, y: 36, w: 3, style: 'water' },
  ],

  // ─── Runas del sendero (misión: 3) → abren la reja del santuario ─────
  levers: [
    { id: 'rune-ruins', x: 108, y: 29, group: 'shrine', gates: ['gate-shrine'], mission: true },
    { id: 'rune-high', x: 178, y: 29, group: 'shrine', gates: ['gate-shrine'], mission: true },
    { id: 'rune-low', x: 214, y: 35, group: 'shrine', gates: ['gate-shrine'], mission: true },
  ],
  movers: [],
  plates: [],
  fans: [],
  cores: [],

  /** Entrar a cada zona cumple la secundaria de secretos (2). */
  secrets: [
    { id: 'secret-lookout', x: 26, y: 20, w: 7, h: 4, text: '¡Mirador oculto del bosque!' },
    { id: 'secret-ruins', x: 187, y: 33, w: 7, h: 3, text: '¡Cámara secreta de las ruinas!' },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    // Cristal espiritual: aparece al calmar al guardián
    { id: 'crystal-spirit', kind: 'crystal', x: 251, y: 29, appearsOn: 'boss' },
    // Huellas doradas (secundaria: 3)
    { id: 'paw-lookout', kind: 'goldenPaw', x: 28, y: 23 },
    { id: 'paw-high', kind: 'goldenPaw', x: 136, y: 25 },
    { id: 'paw-ruins', kind: 'goldenPaw', x: 189, y: 35 },
    // Rescate: espíritu enjaulado (secundaria)
    { id: 'rescue-spirit', kind: 'rescue', x: 142, y: 35 },
    // Extras
    { id: 'chest-lookout', kind: 'chest', x: 31, y: 23 },
    { id: 'chest-ruins', kind: 'chest', x: 192, y: 35 },
    { id: 'heart-ruins', kind: 'heart', x: 120, y: 35 },
    { id: 'heart-deep', kind: 'heart', x: 218, y: 35 },
    { id: 'heart-shrine', kind: 'heart', x: 231, y: 35 },
    // Monedas (secundaria: 75; ninguna exige habilidades fuera de los secretos)
    ...coins('lookout', 27, 23, 1),
    ...coins('entry-a', 6, 35, 6),
    ...coins('entry-b', 36, 35, 6),
    ...coins('entry-c', 44, 31, 4),
    ...coins('entry-d', 50, 28, 3),
    ...coins('entry-e', 58, 35, 6),
    ...coins('ruins-a', 76, 35, 6),
    ...coins('ruins-b', 89, 31, 3),
    ...coins('ruins-c', 96, 35, 4),
    ...coins('ruins-d', 100, 32, 5),
    ...coins('ruins-e', 122, 31, 4),
    ...coins('ruins-f', 128, 28, 4),
    ...coins('ruins-g', 132, 35, 6),
    ...coins('deep-a', 148, 35, 6),
    ...coins('deep-b', 166, 35, 6),
    ...coins('deep-c', 169, 29, 8),
    ...coins('deep-d', 186, 31, 5),
    ...coins('deep-e', 200, 35, 6),
    ...coins('deep-f', 208, 35, 4),
    ...coins('shrine-a', 241, 32, 2),
    ...coins('shrine-b', 261, 32, 2),
    ...coins('exit', 284, 35, 6),
  ],

  // ─── Enemigos ───────────────────────────────────────────────────────
  enemies: [
    // A — cada amenaza nueva se presenta sola
    { id: 'bat-entry', type: 'whisperBat', rank: 'normal', x: 40, y: 29, range: [34, 50] },
    { id: 'swarm-entry', type: 'fireflySwarm', rank: 'normal', x: 58, y: 31 },
    { id: 'slime-entry', type: 'thornSlime', rank: 'normal', x: 66, y: 35, range: [62, 71] },
    // B — plataformas vivas y ruinas
    { id: 'slime-ruins', type: 'thornSlime', rank: 'normal', x: 97, y: 35, range: [95, 99] },
    { id: 'bat-ruins', type: 'whisperBat', rank: 'normal', x: 112, y: 27, range: [104, 120] },
    { id: 'rootling-ruins', type: 'rootling', rank: 'normal', x: 126, y: 35, range: [118, 138] },
    { id: 'spore-ruins', type: 'sporeSprite', rank: 'normal', x: 131, y: 31 },
    // C — sendero profundo: combinaciones y veteranos
    { id: 'spore-deep', type: 'sporeSprite', rank: 'normal', x: 158, y: 30 },
    { id: 'owl-deep', type: 'owlScout', rank: 'veteran', x: 174, y: 24, range: [166, 184] },
    { id: 'rootling-deep', type: 'rootling', rank: 'veteran', x: 176, y: 35, range: [167, 184] },
    { id: 'bat-deep', type: 'whisperBat', rank: 'veteran', x: 191, y: 26, range: [184, 200] },
    { id: 'slime-deep', type: 'thornSlime', rank: 'veteran', x: 205, y: 35, range: [200, 212] },
    { id: 'swarm-deep', type: 'fireflySwarm', rank: 'veteran', x: 216, y: 30 },
  ],

  boss: { id: 'guardian-ciervo', type: 'mysticStag', x: 258, y: 35, arena: [234, 268] },
  // bounds: la arena sólo se activa con la mascota adentro (entre rejas).
  arena: { triggerX: 238, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [235, 268], y: [0, 36] } },

  checkpoints: [
    { x: 72, y: 35 },    // fin del bloque A
    { x: 222, y: 35 },   // antes del santuario
    { x: 229, y: 35 },   // antes del guardián
  ],

  signs: [
    { x: 4, y: 35, text: 'Sendero Encantado\n3 runas · cristal espiritual · guardián' },
    { x: 103, y: 32, text: 'Runa del sendero: tocala con E' },
    { x: 184, y: 35, text: 'Las ruinas guardan un secreto...' },
    { x: 223, y: 35, text: 'Las 3 runas abren el santuario' },
    { x: 272, y: 35, text: 'Puerta del santuario' },
  ],

  /**
   * Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4.
   * Recorre las 3 runas y el claro ritual.
   */
  mainRoute: [
    { x: 3, y: 35 }, { x: 29, y: 35 }, { x: 34, y: 35 }, { x: 72, y: 35 },
    { x: 89, y: 35 }, { x: 95, y: 35 }, { x: 101, y: 32 }, { x: 107, y: 29 }, { x: 108, y: 29 },
    { x: 112, y: 35 }, { x: 118, y: 35 }, { x: 142, y: 35 }, { x: 159, y: 35 }, { x: 165, y: 35 },
    { x: 165, y: 32 }, { x: 169, y: 29 }, { x: 178, y: 29 }, { x: 181, y: 29 },
    { x: 183, y: 32 }, { x: 187, y: 31 }, { x: 194, y: 31 }, { x: 199, y: 35 },
    { x: 214, y: 35 }, { x: 222, y: 35 }, { x: 229, y: 35 }, { x: 241, y: 32 },
    { x: 251, y: 29 }, { x: 258, y: 35 }, { x: 279, y: 35 }, { x: 294, y: 35 },
  ],
});
