/**
 * Mundo 2 · Nivel 6 — El Árbol Ancestral (paquete 06, PATARIA_LEVEL_06).
 * Progresión: `world2-level3` (data/progression/worlds.js). Geometría: 'arbol-ancestral'.
 * Cierre del Bosque de los Susurros: jefe del mundo y Fragmento del Equilibrio.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Dificultad 42/100 (perfil `ancientTree`): avisos ≥ 0,8 s, de a 2–3 amenazas.
 *
 * El CAMINO PRINCIPAL sube de a 3 tiles como máximo y salta huecos de ≤ 4: lo
 * recorre cualquier mascota. Los 3 núcleos se restauran con E (el tercero es
 * un cristal conductor: también lo enciende el rayo de Jumper, K).
 *
 * Zonas (izquierda → derecha):
 *  A  0–84    Raíces profundas: entrada, CHECKPOINT antes del descenso,
 *             raíces y enredaderas con aviso, NÚCLEO 1 tras un combate corto.
 *  B  85–172  Ramas elevadas: rama-puente con el NÚCLEO 2 (ruta normal por
 *             escalones). Corriente de aire hacia el MIRADOR SECRETO (alto);
 *             RAÍZ SECRETA (baja) tras una pared agrietada. CHECKPOINT al salir.
 *  C  173–236 Cámara de vitalidad: NÚCLEO 3 (cristal conductor, E o K), dos
 *             rescates. Los 3 núcleos abren la reja del corazón.
 *  D  237–299 Corazón del árbol: CHECKPOINT, escena, arena con suelo seguro y
 *             plataformas laterales opcionales: GUARDIÁN DE LAS RAÍCES (3 fases).
 *             Al purificarlo aparece el FRAGMENTO DEL EQUILIBRIO. Portal de salida.
 */

function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

/** Núcleo de vitalidad: palanca con arte propio y pulso al restaurarse. */
const core = (id, x, y, extra = {}) => ({
  id, x, y, art: 'vitalityCore', glow: 'corePulse', missionTarget: 'vitalityCore', group: 'vitality', gates: ['gate-heart'], mission: true, ...extra,
});

export const ARBOL_ANCESTRAL = Object.freeze({
  id: 'arbol-ancestral',
  name: 'Bosque de los Susurros — El Árbol Ancestral',
  artTheme: 'ancientTree',
  widthTiles: 300,
  heightTiles: 40,
  backgroundColor: '#0b0d18',
  spawn: { x: 3, y: 29 },
  goal: { x: 294, y: 35 },
  /** Corazón del árbol (LEVEL_THEMES.ancientTree.backdrops), con fundido. */
  backdrops: [
    { key: 'heart', from: 236, to: 299, tint: 0xb4b4cc },
  ],

  solids: [
    // A — Meseta de entrada y descenso entre raíces
    { x: 0, y: 30, w: 20, h: 10, style: 'soil' },
    { x: 20, y: 32, w: 4, h: 8, style: 'soil' },
    { x: 24, y: 34, w: 4, h: 6, style: 'soil' },
    { x: 28, y: 36, w: 22, h: 4, style: 'soil' },
    { x: 53, y: 36, w: 247, h: 4, style: 'soil' },
    // B — Raíz secreta: techo pisable y pared este (la oeste es agrietada)
    { x: 108, y: 32, w: 8, h: 1, style: 'ruin' },
    { x: 115, y: 33, w: 1, h: 3, style: 'ruin' },
    // B — Mirador secreto (sólo por la corriente o el planeo)
    { x: 146, y: 21, w: 9, h: 1, style: 'ruin' },
    // C/D — Muro de la reja del corazón y columnas de la arena, hasta el borde
    { x: 236, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 244, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 284, y: 0, w: 1, h: 32, style: 'ruin' },
  ],

  platforms: [
    // A — Raíz con la primera semilla
    { x: 42, y: 32, w: 4, style: 'root' },
    // B — Escalones a la rama-puente, la rama y la bajada
    { x: 90, y: 33, w: 4, style: 'root' },
    { x: 96, y: 30, w: 4, style: 'root' },
    { x: 102, y: 27, w: 22, style: 'root' },
    { x: 126, y: 30, w: 4, style: 'root' },
    { x: 132, y: 33, w: 4, style: 'root' },
    // B — Escalón al techo de la raíz secreta; base de la corriente
    { x: 105, y: 34, w: 2, style: 'root' },
    { x: 156, y: 32, w: 3, style: 'root' },
    // C — Pedestal del cristal conductor y repisa del segundo rescate
    { x: 196, y: 33, w: 4, style: 'root' },
    { x: 201, y: 30, w: 8, style: 'root' },
    { x: 220, y: 33, w: 6, style: 'root' },
    // D — Arena: plataformas laterales opcionales (3 tiles libres debajo: el Guardián pasa por abajo)
    { x: 250, y: 32, w: 3, style: 'root' },
    { x: 277, y: 32, w: 3, style: 'root' },
  ],

  // Alma (Embestida) o el martillo la rompen: raíz secreta (opcional).
  breakables: [
    { x: 108, y: 33, w: 1, h: 3 },
  ],
  hiddenPlatforms: [],
  climbables: [],

  gates: [
    { id: 'gate-heart', x: 236, y: 32, w: 1, h: 4 },
    { id: 'gate-arena-in', x: 244, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 284, y: 32, w: 1, h: 4, startsOpen: true },
  ],
  doors: [],
  receptors: [],
  hazards: [],

  // ─── Núcleos de vitalidad (3) ────────────────────────────────────────
  levers: [
    core('core-roots', 80, 35),
    core('core-branches', 120, 26),
    core('core-chamber', 205, 29, { art: 'conductor', glow: null, conductor: true }),
  ],
  movers: [],
  plates: [],
  /** Corriente hacia el mirador: activa desde el inicio, sobre una plataforma apartada. */
  fans: [
    { id: 'wind-lookout', x: 156, y: 31, w: 3, h: 12, force: 1900, maxRise: 230, startsActive: true },
  ],
  cores: [],

  secrets: [
    { id: 'secret-lookout', x: 146, y: 17, w: 9, h: 4, text: '¡Mirador secreto de las copas!' },
    { id: 'secret-root', x: 109, y: 33, w: 6, h: 3, text: '¡Raíz secreta!' },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    { id: 'balance-fragment', kind: 'balanceFragment', x: 264, y: 35, appearsOn: 'boss' },
    { id: 'seed-roots', kind: 'ancientSeed', x: 43, y: 31 },
    { id: 'seed-branch', kind: 'ancientSeed', x: 112, y: 26 },
    { id: 'seed-chamber', kind: 'ancientSeed', x: 202, y: 29 },
    { id: 'rescue-chamber', kind: 'rescue', x: 184, y: 35 },
    { id: 'rescue-ledge', kind: 'rescue', x: 223, y: 32 },
    { id: 'paw-roots', kind: 'goldenPaw', x: 68, y: 35 },
    { id: 'paw-lookout', kind: 'goldenPaw', x: 149, y: 20 },
    { id: 'paw-root', kind: 'goldenPaw', x: 111, y: 35 },
    { id: 'chest-lookout', kind: 'chest', x: 152, y: 20 },
    { id: 'chest-root', kind: 'chest', x: 113, y: 35 },
    { id: 'heart-branch', kind: 'heart', x: 98, y: 29 },
    { id: 'heart-gate', kind: 'heart', x: 234, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 251, y: 31 },
    ...coins('plateau', 4, 29, 6),
    ...coins('descent-a', 21, 31, 2),
    ...coins('descent-b', 25, 33, 2),
    ...coins('roots-a', 30, 35, 8),
    ...coins('root-plat', 44, 31, 2),
    ...coins('roots-b', 54, 35, 5),
    ...coins('roots-c', 62, 35, 5),
    ...coins('roots-d', 73, 35, 4),
    ...coins('branch-a', 86, 35, 4),
    ...coins('branch-b', 90, 32, 3),
    ...coins('branch-c', 96, 29, 2),
    ...coins('branch-d', 114, 26, 6),
    ...coins('branch-e', 126, 29, 3),
    ...coins('branch-f', 136, 35, 8),
    ...coins('branch-g', 150, 35, 4),
    ...coins('branch-h', 160, 35, 8),
    ...coins('lookout', 147, 20, 2),
    ...coins('chamber-a', 174, 35, 8),
    ...coins('chamber-b', 196, 32, 3),
    ...coins('chamber-c', 206, 29, 2),
    ...coins('chamber-d', 210, 35, 8),
    ...coins('chamber-e', 220, 32, 2),
    ...coins('chamber-f', 226, 35, 6),
    ...coins('heart', 237, 35, 2),
    ...coins('exit', 286, 35, 5),
  ],

  // ─── Enemigos (2–3 amenazas a la vez como máximo) ───────────────────
  enemies: [
    // A — raíces profundas
    { id: 'root-a', type: 'corruptedRoot', rank: 'normal', x: 36, y: 35, range: [30, 48] },
    { id: 'vine-a', type: 'vineTrap', rank: 'normal', x: 59, y: 35, range: [58, 60] },
    { id: 'shroom-a', type: 'sleepShroom', rank: 'normal', x: 71, y: 35, range: [70, 72] },
    // B — ramas elevadas
    { id: 'spirit-b', type: 'forestSpirit', rank: 'normal', x: 100, y: 22, range: [96, 110] },
    { id: 'shroom-b', type: 'sleepShroom', rank: 'normal', x: 107, y: 26, range: [106, 108] },
    { id: 'beetle-b', type: 'runeBeetle', rank: 'normal', x: 140, y: 35, range: [136, 149] },
    { id: 'vine-b', type: 'vineTrap', rank: 'normal', x: 154, y: 35, range: [153, 155] },
    { id: 'root-b', type: 'corruptedRoot', rank: 'veteran', x: 165, y: 35, range: [160, 170] },
    // C — cámara de vitalidad
    { id: 'guard-c', type: 'treeGuard', rank: 'elite', x: 190, y: 35, range: [186, 195] },
    { id: 'spirit-c', type: 'forestSpirit', rank: 'veteran', x: 214, y: 26, range: [210, 218] },
    { id: 'beetle-c', type: 'runeBeetle', rank: 'veteran', x: 229, y: 35, range: [226, 233] },
  ],

  boss: { id: 'root-guardian', type: 'rootGuardian', x: 270, y: 35, arena: [244, 284] },
  arena: { triggerX: 248, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [245, 284], y: [0, 36] } },

  checkpoints: [
    { x: 16, y: 29 },    // raíces profundas: antes del descenso
    { x: 172, y: 35 },   // salida de las ramas / cámara de vitalidad
    { x: 240, y: 35 },   // antes del Guardián
  ],

  signs: [
    { x: 6, y: 29, text: 'El Árbol Ancestral\n3 núcleos · Guardián de las Raíces' },
    { x: 77, y: 35, text: 'Núcleo de vitalidad:\nE para restaurarlo' },
    { x: 153, y: 35, text: 'Corriente de aire:\nsube al mirador' },
    { x: 193, y: 35, text: 'Cristal conductor: E,\no el rayo de Jumper (K)' },
    { x: 233, y: 35, text: 'Los 3 núcleos abren\nel corazón del árbol' },
  ],

  /** Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4. */
  mainRoute: [
    { x: 3, y: 29 }, { x: 16, y: 29 }, { x: 21, y: 31 }, { x: 25, y: 33 }, { x: 30, y: 35 },
    { x: 49, y: 35 }, { x: 53, y: 35 }, { x: 80, y: 35 }, { x: 89, y: 35 }, { x: 91, y: 32 },
    { x: 97, y: 29 }, { x: 103, y: 26 }, { x: 120, y: 26 }, { x: 127, y: 29 }, { x: 133, y: 32 },
    { x: 137, y: 35 }, { x: 172, y: 35 }, { x: 197, y: 32 }, { x: 203, y: 29 }, { x: 205, y: 29 },
    { x: 210, y: 35 }, { x: 235, y: 35 }, { x: 240, y: 35 }, { x: 249, y: 35 }, { x: 270, y: 35 },
    { x: 286, y: 35 }, { x: 294, y: 35 },
  ],
});
