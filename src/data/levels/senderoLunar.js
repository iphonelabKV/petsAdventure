/**
 * Mundo 2 · Nivel 5 — Sendero Encantado II (paquete 05, PATARIA_LEVEL_05).
 * Progresión: `world2-level2` (data/progression/worlds.js). Geometría: 'sendero-lunar'.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Dificultad 5/15 (perfil `moonpath`): avisos ≥ 0,6 s, combinaciones limitadas.
 *
 * El CAMINO PRINCIPAL sube de a 3 tiles como máximo y salta huecos de ≤ 4: lo
 * recorre cualquier mascota. Los 4 santuarios y los 3 cristales están sobre el
 * camino y se usan con E; el rayo de Jumper (K) energiza cristales a distancia.
 * Las corrientes de viento nacen SOBRE plataformas apartadas del camino: son
 * atajos opcionales hacia rutas altas (el planeo de Paloma las aprovecha).
 *
 * Bloques (izquierda → derecha):
 *  A  0–87    Sendero lunar (tutorial de viento): SANTUARIO 1 enciende la
 *             corriente hacia el mirador (huella 1). CRISTAL 1. Búho de ráfagas
 *             para estrenar el escudo de Paloma. Checkpoint al entrar a B.
 *  B  88–175  Terrazas y puentes sobre raíces: SANTUARIO 2 en la terraza alta;
 *             su corriente sube al puente de las copas (SECRETO 1, huella 2,
 *             cofre). Ruta baja con raicitas que avisan en el suelo. SANTUARIO 3
 *             y su corriente a una cornisa. CRISTAL 2.
 *  C  176–229 Antesala: SECRETO 2 tras pared agrietada (huella 3, cofre).
 *             SANTUARIO 4, CRISTAL 3. Los santuarios abren la reja del viento y
 *             los cristales la de la tormenta. Checkpoint antes de Liria.
 *  D  230–279 Santuario aéreo: LIRIA (2 fases). Al liberarla aparece el NÚCLEO
 *             DE LA TORMENTA. Puerta del santuario y portal hacia el nivel 6.
 */

function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

/** Santuario de viento: palanca con arte propio que enciende una corriente. */
const shrine = (id, x, y, fan) => ({
  id, x, y, fans: [fan], art: 'windShrine', missionTarget: 'windShrine', group: 'winds', gates: ['gate-wind'], mission: true,
});
/** Cristal conductor: E o el rayo de Jumper (K). */
const conductor = (id, x, y) => ({
  id, x, y, art: 'conductor', conductor: true, missionTarget: 'conductor', group: 'storm', gates: ['gate-storm'], mission: true,
});

export const SENDERO_LUNAR = Object.freeze({
  id: 'sendero-lunar',
  name: 'Bosque de los Susurros — Sendero Encantado II',
  artTheme: 'moonpath',
  widthTiles: 280,
  heightTiles: 40,
  backgroundColor: '#0a0d1e',
  spawn: { x: 3, y: 35 },
  goal: { x: 276, y: 35 },
  /** Santuario aéreo oscurecido (LEVEL_THEMES.moonpath.backdrops), con fundido. */
  backdrops: [
    { key: 'sky', from: 228, to: 279, tint: 0x55557a },
  ],

  solids: [
    // Suelo con pozas luminosas (piso de la poza 1 tile más abajo)
    { x: 0, y: 36, w: 38, h: 4, style: 'soil' },
    { x: 38, y: 37, w: 3, h: 3, style: 'soil' },
    { x: 41, y: 36, w: 33, h: 4, style: 'soil' },
    { x: 74, y: 37, w: 4, h: 3, style: 'soil' },
    { x: 78, y: 36, w: 48, h: 4, style: 'soil' },
    { x: 126, y: 37, w: 3, h: 3, style: 'soil' },
    { x: 129, y: 36, w: 29, h: 4, style: 'soil' },
    { x: 158, y: 37, w: 4, h: 3, style: 'soil' },
    { x: 162, y: 36, w: 118, h: 4, style: 'soil' },
    // A — Mirador del viento (sólo por la corriente 1)
    { x: 33, y: 23, w: 7, h: 1, style: 'ruin' },
    // B — Terrazas (santuario 2 arriba)
    { x: 96, y: 33, w: 6, h: 3, style: 'ruin' },
    { x: 102, y: 30, w: 6, h: 6, style: 'ruin' },
    // B — Puente de las copas (corriente 2) y cornisa de la corriente 3
    { x: 117, y: 19, w: 18, h: 1, style: 'ruin' },
    { x: 157, y: 23, w: 7, h: 1, style: 'ruin' },
    // C — Sala secreta: techo pisable y pared este (la oeste es agrietada)
    { x: 180, y: 32, w: 8, h: 1, style: 'ruin' },
    { x: 187, y: 33, w: 1, h: 3, style: 'ruin' },
    // C — Cornisa de la corriente 4
    { x: 206, y: 23, w: 6, h: 1, style: 'ruin' },
    // C/D — Muros de las rejas del viento y de la tormenta, sellados hasta el borde
    { x: 222, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 224, y: 0, w: 1, h: 32, style: 'ruin' },
    // D — Arena: columnas sobre las rejas
    { x: 230, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 264, y: 0, w: 1, h: 32, style: 'ruin' },
    // D — Muro de la puerta del santuario
    { x: 270, y: 0, w: 2, h: 32, style: 'ruin' },
  ],

  platforms: [
    // A — Raíces del sendero y base de la corriente 1
    { x: 30, y: 32, w: 3, style: 'root' },
    { x: 50, y: 32, w: 4, style: 'root' },
    { x: 56, y: 29, w: 4, style: 'root' },
    // B — Base de la corriente 2, bajada del puente, base de la corriente 3
    { x: 114, y: 32, w: 3, style: 'root' },
    { x: 137, y: 23, w: 3, style: 'root' },
    { x: 141, y: 27, w: 3, style: 'root' },
    { x: 145, y: 31, w: 3, style: 'root' },
    { x: 154, y: 32, w: 3, style: 'root' },
    // C — Escalón al techo de la sala secreta; base de la corriente 4
    { x: 177, y: 33, w: 2, style: 'root' },
    { x: 203, y: 32, w: 3, style: 'root' },
    // D — Arena: para esquivar los picados y alcanzar a Liria
    { x: 236, y: 33, w: 3, style: 'root' },
    { x: 245, y: 30, w: 5, style: 'root' },
    { x: 256, y: 33, w: 3, style: 'root' },
  ],

  // Alma (Embestida) o el martillo la rompen: sala secreta 2 (opcional).
  breakables: [
    { x: 180, y: 33, w: 1, h: 3 },
  ],
  hiddenPlatforms: [],
  climbables: [],

  gates: [
    { id: 'gate-wind', x: 222, y: 32, w: 1, h: 4 },
    { id: 'gate-storm', x: 224, y: 32, w: 1, h: 4 },
    { id: 'gate-arena-in', x: 230, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 264, y: 32, w: 1, h: 4, startsOpen: true },
  ],

  doors: [
    { id: 'door-sky', x: 270, y: 32, w: 2, h: 4 },
  ],

  receptors: [],

  hazards: [
    { x: 38, y: 36, w: 3, style: 'water' },
    { x: 74, y: 36, w: 4, style: 'water' },
    { x: 126, y: 36, w: 3, style: 'water' },
    { x: 158, y: 36, w: 4, style: 'water' },
  ],

  // ─── Santuarios de viento (4) y cristales conductores (3) ───────────
  levers: [
    shrine('shrine-path', 14, 35, 'wind-path'),
    conductor('conductor-path', 62, 35),
    shrine('shrine-terrace', 105, 29, 'wind-bridge'),
    shrine('shrine-roots', 150, 35, 'wind-roots'),
    conductor('conductor-roots', 170, 35),
    shrine('shrine-gate', 199, 35, 'wind-gate'),
    conductor('conductor-gate', 214, 35),
  ],
  movers: [],
  plates: [],
  /** Corrientes ascendentes (apagadas hasta despertar su santuario). */
  fans: [
    { id: 'wind-path', x: 30, y: 31, w: 3, h: 10, force: 1900, maxRise: 230 },
    { id: 'wind-bridge', x: 114, y: 31, w: 3, h: 14, force: 1900, maxRise: 240 },
    { id: 'wind-roots', x: 154, y: 31, w: 3, h: 10, force: 1900, maxRise: 230 },
    { id: 'wind-gate', x: 203, y: 31, w: 3, h: 10, force: 1900, maxRise: 230 },
  ],
  cores: [],

  secrets: [
    { id: 'secret-canopy', x: 117, y: 15, w: 18, h: 4, text: '¡Puente secreto de las copas!' },
    { id: 'secret-ruins', x: 181, y: 33, w: 6, h: 3, text: '¡Cámara oculta del sendero!' },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    { id: 'storm-core', kind: 'stormCore', x: 247, y: 29, appearsOn: 'boss' },
    { id: 'paw-lookout', kind: 'goldenPaw', x: 38, y: 22 },
    { id: 'paw-canopy', kind: 'goldenPaw', x: 126, y: 18 },
    { id: 'paw-ruins', kind: 'goldenPaw', x: 183, y: 35 },
    { id: 'chest-canopy', kind: 'chest', x: 132, y: 18 },
    { id: 'chest-ruins', kind: 'chest', x: 185, y: 35 },
    { id: 'heart-terrace', kind: 'heart', x: 98, y: 32 },
    { id: 'heart-ledge', kind: 'heart', x: 160, y: 22 },
    { id: 'heart-gate', kind: 'heart', x: 226, y: 35 },
    ...coins('lookout', 34, 22, 3),
    ...coins('path-a', 6, 35, 6),
    ...coins('path-b', 43, 35, 5),
    ...coins('path-c', 50, 31, 4),
    ...coins('path-d', 56, 28, 4),
    ...coins('path-e', 66, 35, 6),
    ...coins('terrace-a', 80, 35, 6),
    ...coins('terrace-b', 96, 32, 2),
    ...coins('terrace-c', 102, 29, 2),
    ...coins('roots-a', 109, 35, 6),
    ...coins('canopy', 118, 18, 7),
    ...coins('roots-b', 129, 35, 6),
    ...coins('roots-c', 137, 22, 3),
    ...coins('roots-d', 145, 30, 3),
    ...coins('ledge', 158, 22, 2),
    ...coins('roots-e', 163, 35, 6),
    ...coins('gate-a', 180, 31, 6),
    ...coins('gate-b', 190, 35, 6),
    ...coins('ledge-gate', 207, 22, 4),
    ...coins('gate-c', 216, 35, 4),
    ...coins('sky-a', 237, 32, 2),
    ...coins('sky-b', 257, 32, 2),
    ...coins('exit', 266, 35, 3),
  ],

  // ─── Enemigos (variantes por comportamiento de las especies del 04) ──
  enemies: [
    // A — de a una amenaza: picado, salto anunciado, ráfaga (escudo)
    { id: 'bat-path', type: 'whisperBat', rank: 'normal', x: 47, y: 29, range: [42, 56] },
    { id: 'slime-path', type: 'thornSlime', rank: 'normal', pattern: 'anticipate', x: 70, y: 35, range: [65, 73] },
    { id: 'owl-path', type: 'owlScout', rank: 'normal', pattern: 'gale', x: 86, y: 28, range: [82, 92] },
    // B — terrazas y raíces
    { id: 'rootling-roots', type: 'rootling', rank: 'normal', pattern: 'warned', x: 112, y: 35, range: [109, 124] },
    { id: 'bat-roots', type: 'whisperBat', rank: 'normal', pattern: 'twin', x: 133, y: 30, range: [129, 140] },
    { id: 'slime-roots', type: 'thornSlime', rank: 'normal', x: 147, y: 35, range: [143, 152] },
    { id: 'owl-roots', type: 'owlScout', rank: 'normal', pattern: 'gale', x: 167, y: 27, range: [163, 174] },
    // C — antesala (veteranos, nunca más de dos a la vez)
    { id: 'rootling-gate', type: 'rootling', rank: 'veteran', pattern: 'warned', x: 194, y: 35, range: [189, 198] },
    { id: 'bat-gate', type: 'whisperBat', rank: 'veteran', pattern: 'twin', x: 209, y: 29, range: [204, 216] },
    { id: 'slime-gate', type: 'thornSlime', rank: 'veteran', pattern: 'anticipate', x: 218, y: 35, range: [216, 221] },
  ],

  boss: { id: 'liria', type: 'liria', x: 252, y: 35, arena: [230, 264] },
  arena: { triggerX: 234, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [231, 264], y: [0, 36] } },

  checkpoints: [
    { x: 88, y: 35 },    // entrada a las terrazas
    { x: 176, y: 35 },   // antesala
    { x: 227, y: 35 },   // antes de Liria
  ],

  signs: [
    { x: 4, y: 35, text: 'Sendero Encantado II\n4 santuarios · 3 cristales · Liria' },
    { x: 11, y: 35, text: 'Santuario de viento: E\nenciende su corriente' },
    { x: 27, y: 35, text: 'Paloma: mantené SALTO\nen el aire para planear' },
    { x: 59, y: 35, text: 'Cristal conductor: E,\no el rayo de Jumper (K)' },
    { x: 79, y: 35, text: 'Ráfagas: Q de Paloma\nlas bloquea de frente' },
    { x: 220, y: 35, text: 'Viento y tormenta\nabren el santuario' },
    { x: 267, y: 35, text: 'Santuario aéreo' },
  ],

  /** Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4. */
  mainRoute: [
    { x: 3, y: 35 }, { x: 14, y: 35 }, { x: 37, y: 35 }, { x: 41, y: 35 }, { x: 62, y: 35 },
    { x: 73, y: 35 }, { x: 78, y: 35 }, { x: 95, y: 35 }, { x: 97, y: 32 }, { x: 103, y: 29 },
    { x: 105, y: 29 }, { x: 109, y: 35 }, { x: 125, y: 35 }, { x: 129, y: 35 }, { x: 150, y: 35 },
    { x: 157, y: 35 }, { x: 162, y: 35 }, { x: 170, y: 35 }, { x: 176, y: 35 }, { x: 177, y: 32 },
    { x: 181, y: 31 }, { x: 189, y: 35 }, { x: 199, y: 35 }, { x: 214, y: 35 }, { x: 221, y: 35 },
    { x: 227, y: 35 }, { x: 237, y: 32 }, { x: 247, y: 29 }, { x: 252, y: 35 }, { x: 269, y: 35 },
    { x: 276, y: 35 },
  ],
});
