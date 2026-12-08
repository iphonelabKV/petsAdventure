/**
 * Mundo 3 · Nivel 8 — Arrecifes Profundos (paquete 08, PATARIA_LEVEL_08).
 * Progresión: `world3-level2` (data/progression/worlds.js). Geometría: 'arrecifes-profundos'.
 *
 * Unidades en TILES (16 px). Suelo principal: fila 36 (los pies apoyan en la 35).
 * Dificultad global 51/100 (perfil `deepReef`): avisos ≥ 0,85 s, de a 2 amenazas.
 *
 * MAR (`sea`, systems/SeaSystem.js) — sin nado:
 *  - `water`: zonas sumergidas con gravedad reducida (saltos más altos y caída
 *    lenta). Se decide por posición: salir, reaparecer o cambiar de mascota
 *    restaura la gravedad normal.
 *  - `currents`: empuje lateral con tope (nunca supera la velocidad de ninguna
 *    mascota). Ciclo de 6 s: calma → aviso de 1 s (titila y suena) → 2,6 s
 *    activa. Entre dos corrientes siempre queda un REFUGIO sin empuje.
 *
 * El camino principal sube de a 3 tiles como máximo y salta huecos de ≤ 4: lo
 * recorre cualquier mascota, sin habilidades ni armas especiales.
 *
 * Zonas (izquierda → derecha):
 *  A  0–87    Ciudad sumergida: plaza con agua (SELLO 1 en la escalinata),
 *             avenida con dos corrientes y un refugio entre columnas.
 *  B  88–147  Bosque de coral: ruta alta (plataformas, SELLO 2) y ruta baja
 *             (cubeta con corrientes, huella y monedas). Rastro de Zulu hacia
 *             la SALA SECRETA. Rescate. CHECKPOINT antes de la cámara.
 *  C  148–215 Cámara de presión: 3 VÁLVULAS (persistentes) abren la compuerta;
 *             SELLO 3 sobre el chorro de presión.
 *  D  216–283 Abismo silencioso: élites, corrientes, SELLO 4 y el ARCHIVO
 *             (escena) que abre el palacio.
 *  E  284–339 Palacio: CHECKPOINT, arena de ABYSSARA (2 fases, sin corrientes
 *             del mar: la corriente de la fase 2 es del jefe). Llave del Faro.
 */

function coins(prefix, x, y, n) {
  return Array.from({ length: n }, (_, i) => ({ id: `coin-${prefix}-${i + 1}`, kind: 'coin', x: x + i, y }));
}

/** Válvula hidráulica: las 3 abren la compuerta de la cámara de presión. */
const valve = (id, x, y) => ({
  id, x, y, art: 'valve', glow: 'pressureWarning', missionTarget: 'valve', group: 'pressure', gates: ['gate-pressure'], mission: true, cue: 'valve',
});

export const ARRECIFES_PROFUNDOS = Object.freeze({
  id: 'arrecifes-profundos',
  name: 'Costa de las Mareas — Arrecifes Profundos',
  artTheme: 'reef',
  widthTiles: 340,
  heightTiles: 40,
  backgroundColor: '#061426',
  spawn: { x: 3, y: 35 },
  goal: { x: 337, y: 35 },
  /** Abismo y palacio: el mismo fondo submarino, más oscuro. */
  backdrops: [
    { key: 'abyss', from: 216, to: 284, tint: 0x5a78a8 },
    { key: 'palace', from: 284, to: 339, tint: 0x8aa0d0 },
  ],

  sea: {
    water: [
      { id: 'plaza', x: 18, y: 18, w: 28, h: 18 },
      { id: 'avenue', x: 48, y: 22, w: 24, h: 14 },
      { id: 'reef-basin', x: 88, y: 26, w: 30, h: 13 },
      { id: 'chamber', x: 184, y: 14, w: 30, h: 22 },
      { id: 'abyss', x: 216, y: 14, w: 66, h: 22, gravity: 0.5 },
    ],
    currents: [
      // A — Avenida: dos corrientes en contra; refugio entre columnas (57–60).
      { id: 'city-a', x: 50, y: 28, w: 7, h: 8, dir: -1 },
      { id: 'city-b', x: 60, y: 28, w: 9, h: 8, dir: -1, offsetMs: 1500 },
      // B — Ruta baja del coral; refugio en el bolsillo (100–104).
      { id: 'reef-low-a', x: 89, y: 34, w: 11, h: 5, dir: 1 },
      { id: 'reef-low-b', x: 104, y: 34, w: 13, h: 5, dir: -1, offsetMs: 3000 },
      // C — Chorro de la cámara de presión.
      { id: 'chamber-jet', x: 193, y: 30, w: 13, h: 6, dir: -1, periodMs: 5000 },
      // D — Abismo: refugio bajo el arco (238–242).
      { id: 'abyss-a', x: 226, y: 28, w: 12, h: 8, dir: 1 },
      { id: 'abyss-b', x: 242, y: 28, w: 12, h: 8, dir: -1, offsetMs: 2000 },
    ],
  },

  solids: [
    // Suelo: ciudad, cubeta del coral (3 de fondo), coral, cámara, abismo y palacio
    { x: 0, y: 36, w: 88, h: 4, style: 'ruin' },
    { x: 88, y: 39, w: 30, h: 1, style: 'reef' },
    { x: 118, y: 36, w: 30, h: 4, style: 'reef' },
    { x: 148, y: 36, w: 68, h: 4, style: 'ruin' },
    { x: 216, y: 36, w: 68, h: 4, style: 'reef' },
    { x: 284, y: 36, w: 56, h: 4, style: 'ruin' },
    // B — Repisa de la sala secreta
    { x: 135, y: 23, w: 7, h: 1, style: 'reef' },
    // C — Techo de la cámara y muro de la compuerta
    { x: 148, y: 0, w: 68, h: 14, style: 'ruin' },
    { x: 214, y: 14, w: 1, h: 18, style: 'ruin' },
    // D/E — Muro del palacio y columnas de la arena, hasta el borde
    { x: 282, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 288, y: 0, w: 1, h: 32, style: 'ruin' },
    { x: 326, y: 0, w: 1, h: 32, style: 'ruin' },
  ],

  platforms: [
    // A — Escalinata de la plaza (SELLO 1)
    { x: 22, y: 33, w: 3, style: 'ruin' },
    { x: 27, y: 30, w: 3, style: 'ruin' },
    { x: 32, y: 27, w: 5, style: 'ruin' },
    { x: 40, y: 24, w: 3, style: 'ruin' }, // opcional (agua: salto alto)
    // B — Ruta alta del coral (SELLO 2)
    { x: 90, y: 33, w: 3, style: 'reef' },
    { x: 95, y: 31, w: 3, style: 'reef' },
    { x: 100, y: 29, w: 4, style: 'reef' },
    { x: 106, y: 31, w: 3, style: 'reef' },
    { x: 111, y: 33, w: 4, style: 'reef' },
    // C — Escalera a la válvula alta
    { x: 170, y: 33, w: 3, style: 'ruin' },
    { x: 174, y: 30, w: 3, style: 'ruin' },
    { x: 178, y: 27, w: 5, style: 'ruin' },
    // C — Repisa del SELLO 3 (sobre el chorro)
    { x: 188, y: 33, w: 4, style: 'ruin' },
    // D — Repisas del SELLO 4
    { x: 245, y: 33, w: 3, style: 'reef' },
    { x: 249, y: 30, w: 4, style: 'reef' },
    // E — Arena: refugios laterales (3 tiles libres debajo: el jefe pasa)
    { x: 293, y: 32, w: 3, style: 'ruin' },
    { x: 320, y: 32, w: 3, style: 'ruin' },
  ],

  breakables: [],
  /** Rastro de Zulu (Rastreo, Q): escalones ocultos hacia la sala secreta del coral. */
  hiddenPlatforms: [
    { x: 124, y: 32, w: 3 },
    { x: 128, y: 29, w: 3 },
    { x: 132, y: 26, w: 3 },
  ],
  climbables: [],

  gates: [
    { id: 'gate-pressure', x: 214, y: 32, w: 1, h: 4 },
    { id: 'gate-palace', x: 282, y: 32, w: 1, h: 4 },
    { id: 'gate-arena-in', x: 288, y: 32, w: 1, h: 4, startsOpen: true },
    { id: 'gate-arena-out', x: 326, y: 32, w: 1, h: 4, startsOpen: true },
  ],
  doors: [],
  receptors: [],
  hazards: [],

  // ─── Válvulas (3) y archivo ─────────────────────────────────────────
  levers: [
    valve('valve-floor', 158, 35),
    valve('valve-high', 180, 26),
    valve('valve-jet', 209, 35),
    // Archivo sumergido: escena `archive_3_2` (una vez) y abre el palacio.
    { id: 'archive', x: 262, y: 35, art: 'archive', glow: 'sealPulse', missionTarget: 'archive', group: 'palace', gates: ['gate-palace'], mission: true, cue: 'archive', story: 'archive_3_2' },
  ],
  movers: [],
  plates: [],
  fans: [],
  cores: [],

  secrets: [
    { id: 'secret-coral-room', x: 135, y: 19, w: 7, h: 4, text: '¡Sala secreta del coral!' },
  ],

  // ─── Coleccionables ─────────────────────────────────────────────────
  collectibles: [
    { id: 'seal-city', kind: 'oceanSeal', x: 34, y: 26 },
    { id: 'seal-reef', kind: 'oceanSeal', x: 101, y: 28 },
    { id: 'seal-chamber', kind: 'oceanSeal', x: 190, y: 32 },
    { id: 'seal-abyss', kind: 'oceanSeal', x: 251, y: 29 },
    { id: 'lighthouse-key', kind: 'lighthouseKey', x: 308, y: 35, appearsOn: 'boss' },
    { id: 'rescue-city', kind: 'rescue', x: 80, y: 35 },
    { id: 'rescue-reef', kind: 'rescue', x: 142, y: 35 },
    { id: 'paw-plaza', kind: 'goldenPaw', x: 41, y: 23 },
    { id: 'paw-basin', kind: 'goldenPaw', x: 102, y: 38 },
    { id: 'paw-secret', kind: 'goldenPaw', x: 139, y: 22 },
    { id: 'heart-reef', kind: 'heart', x: 120, y: 35 },
    { id: 'heart-chamber', kind: 'heart', x: 186, y: 35 },
    { id: 'heart-abyss', kind: 'heart', x: 272, y: 35 },
    { id: 'heart-arena', kind: 'heart', x: 294, y: 31 },
    ...coins('city-a', 5, 35, 12),
    ...coins('plaza-a', 22, 32, 3),
    ...coins('plaza-b', 27, 29, 3),
    ...coins('plaza-c', 32, 26, 2),
    ...coins('avenue', 48, 35, 8),
    ...coins('refuge', 57, 35, 3),
    ...coins('avenue-b', 64, 35, 12),
    ...coins('high-a', 90, 32, 3),
    ...coins('high-b', 95, 30, 3),
    ...coins('high-c', 106, 30, 3),
    ...coins('high-d', 111, 32, 4),
    ...coins('low-a', 90, 38, 8),
    ...coins('low-b', 106, 38, 10),
    ...coins('secret', 136, 22, 3),
    ...coins('coral', 118, 35, 6),
    ...coins('coral-b', 128, 35, 12),
    ...coins('chamber-a', 150, 35, 6),
    ...coins('chamber-b', 160, 35, 8),
    ...coins('chamber-c', 170, 32, 3),
    ...coins('chamber-d', 174, 29, 3),
    ...coins('chamber-e', 194, 35, 12),
    ...coins('abyss-a', 218, 35, 8),
    ...coins('abyss-b', 230, 35, 8),
    ...coins('abyss-c', 245, 32, 3),
    ...coins('abyss-d', 256, 35, 5),
    ...coins('abyss-e', 264, 35, 14),
    ...coins('palace', 284, 35, 3),
    ...coins('exit', 330, 35, 7),
  ],

  // ─── Enemigos (2 amenazas fuertes a la vez como máximo) ──────────────
  enemies: [
    // A — Ciudad sumergida
    { id: 'eel-a', type: 'electricEel', rank: 'normal', x: 14, y: 30, range: [10, 18] },
    { id: 'lantern-a', type: 'lanternFish', rank: 'normal', x: 38, y: 22, range: [34, 44] },
    { id: 'seahorse-a', type: 'armoredSeahorse', rank: 'normal', x: 74, y: 35, range: [70, 86] },
    // B — Bosque de coral
    { id: 'octopus-b', type: 'abyssalOctopus', rank: 'normal', x: 82, y: 35, range: [78, 87] },
    { id: 'lantern-b', type: 'lanternFish', rank: 'normal', x: 104, y: 25, range: [98, 110] },
    { id: 'eel-b', type: 'electricEel', rank: 'normal', x: 110, y: 34, range: [106, 114] },
    { id: 'seahorse-b', type: 'armoredSeahorse', rank: 'veteran', x: 126, y: 35, range: [121, 134] },
    { id: 'octopus-b2', type: 'abyssalOctopus', rank: 'veteran', x: 138, y: 35, range: [135, 141] },
    // C — Cámara de presión
    { id: 'eel-c', type: 'electricEel', rank: 'veteran', x: 166, y: 30, range: [162, 170] },
    { id: 'lantern-c', type: 'lanternFish', rank: 'normal', x: 186, y: 26, range: [182, 192] },
    { id: 'sentinel-c', type: 'atlanteanSentinel', rank: 'normal', x: 200, y: 35, range: [196, 207] },
    // D — Abismo silencioso (élites)
    { id: 'shark-d', type: 'ghostShark', rank: 'elite', x: 232, y: 27, range: [222, 242] },
    { id: 'lantern-d', type: 'lanternFish', rank: 'veteran', x: 256, y: 28, range: [252, 262] },
    { id: 'sentinel-d', type: 'atlanteanSentinel', rank: 'veteran', x: 272, y: 35, range: [266, 279] },
  ],

  boss: { id: 'abyssara', type: 'abyssara', x: 314, y: 35, arena: [289, 326] },
  arena: { triggerX: 292, gates: ['gate-arena-in', 'gate-arena-out'], bounds: { x: [289, 326], y: [0, 36] } },

  checkpoints: [
    { x: 86, y: 35 },    // entrada al coral
    { x: 146, y: 35 },   // antes de la cámara de presión
    { x: 285, y: 35 },   // antes del jefe
  ],

  signs: [
    { x: 6, y: 35, text: 'Arrecifes Profundos\n3 válvulas · 4 sellos · archivo' },
    { x: 19, y: 35, text: 'Bajo el agua se salta\nmás alto y se cae lento' },
    { x: 47, y: 35, text: 'Corriente: titila antes.\nEsperá en el refugio' },
    { x: 88, y: 35, text: 'Ruta alta o ruta baja:\nlas dos llegan' },
    { x: 150, y: 35, text: 'Abrí las 3 válvulas\npara salir de la cámara' },
    { x: 218, y: 35, text: 'El abismo: el arco\nes un refugio' },
    { x: 280, y: 35, text: 'El archivo abre\nel palacio' },
  ],

  /** Camino principal (pies, en tiles): cada tramo sube ≤ 3 y cruza huecos ≤ 4. */
  mainRoute: [
    { x: 3, y: 35 }, { x: 22, y: 32 }, { x: 27, y: 29 }, { x: 32, y: 26 }, { x: 36, y: 26 },
    { x: 46, y: 35 }, { x: 87, y: 35 }, { x: 90, y: 32 }, { x: 95, y: 30 }, { x: 100, y: 28 },
    { x: 103, y: 28 }, { x: 106, y: 30 }, { x: 111, y: 32 }, { x: 114, y: 32 }, { x: 118, y: 35 },
    { x: 157, y: 35 }, { x: 170, y: 32 }, { x: 174, y: 29 }, { x: 178, y: 26 }, { x: 182, y: 26 },
    { x: 186, y: 35 }, { x: 188, y: 32 }, { x: 191, y: 32 }, { x: 209, y: 35 }, { x: 244, y: 35 },
    { x: 245, y: 32 }, { x: 249, y: 29 }, { x: 252, y: 29 }, { x: 262, y: 35 }, { x: 285, y: 35 },
    { x: 314, y: 35 }, { x: 337, y: 35 },
  ],
});
