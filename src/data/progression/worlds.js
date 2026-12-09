/**
 * Estructura del reino: 5 mundos × 3 niveles (CLAUDE.md §7). Sólo datos.
 *
 * Cada nivel:
 *  - id           identificador estable `worldN-levelM` (se guarda en la partida: no renombrar)
 *  - levelDataId  geometría en data/levels (null = todavía no construido)
 *  - missionsId   misiones en data/missions (null = sólo "llegar a la meta")
 *  - difficulty   perfil de data/progression/difficulty.js
 *  - requires     niveles que hay que completar para desbloquearlo
 *                 (por defecto: el anterior en orden). [] = libre desde el inicio.
 *  - bossLevel    el nivel termina con el jefe del mundo
 *  - cutscenes    escenas narrativas (data/cutscenes): { intro, beforeBoss, after }
 *                 (`intro`: al entrar al nivel por primera vez)
 *
 * El orden de este arreglo es el orden de progresión del juego.
 * Mundo 2: los niveles 4 y 5 (world2-level1/2) están construidos; el 6, referencia futura.
 * Mundos 3–5: sólo referencia futura (sin niveles construidos).
 */
export const WORLDS = Object.freeze([
  {
    id: 'world1',
    number: 1,
    name: 'Villa Patitas',
    theme: 'Jardines, molinos y senderos',
    difficulty: 'world1',
    bossId: 'scarecrow',
    levels: [
      { id: 'world1-level1', number: 1, name: 'Campo de entrenamiento', levelDataId: 'training', missionsId: 'world1-level1', difficulty: 'tutorial', requires: [] },
      { id: 'world1-level2', number: 2, name: 'Los jardines perdidos', levelDataId: 'jardines-perdidos', missionsId: 'world1-level2', difficulty: 'garden', cutscenes: { after: 'after_1_2' } },
      {
        id: 'world1-level3', number: 3, name: 'El molino abandonado', levelDataId: 'molino-abandonado', missionsId: 'world1-level3',
        difficulty: 'mill', bossLevel: true, cutscenes: { beforeBoss: 'before_boss', after: 'after_1_3' },
      },
    ],
  },
  {
    id: 'world2',
    number: 2,
    name: 'Bosque de los Susurros',
    theme: 'Hongos saltarines, raíces y lianas',
    difficulty: 'world2',
    bossId: 'rootGuardian',
    levels: [
      {
        id: 'world2-level1', number: 1, name: 'Sendero Encantado', levelDataId: 'sendero-encantado', missionsId: 'world2-level1',
        difficulty: 'forest', cutscenes: { intro: 'intro_2_1', beforeBoss: 'before_guardian_2_1', after: 'after_2_1' },
      },
      {
        // Nivel 5: mismo título que el 4 (paquete 05) → se diferencia con numeración.
        id: 'world2-level2', number: 2, name: 'Sendero Encantado II', levelDataId: 'sendero-lunar', missionsId: 'world2-level2',
        difficulty: 'moonpath', cutscenes: { intro: 'intro_2_2', beforeBoss: 'before_liria_2_2', after: 'after_2_2' },
      },
      {
        id: 'world2-level3', number: 3, name: 'El Árbol Ancestral', levelDataId: 'arbol-ancestral', missionsId: 'world2-level3',
        difficulty: 'ancientTree', bossLevel: true, cutscenes: { intro: 'intro_2_3', beforeBoss: 'before_guardian_2_3', after: 'after_2_3' },
      },
    ],
  },
  {
    id: 'world3',
    number: 3,
    name: 'Costa de las Mareas',
    theme: 'Muelles, barcos y cuevas húmedas',
    difficulty: 'world3',
    bossId: 'leviathor',
    levels: [
      {
        id: 'world3-level1', number: 1, name: 'El naufragio de las almas', levelDataId: 'naufragio-almas', missionsId: 'world3-level1',
        difficulty: 'coast', cutscenes: { intro: 'intro_3_1', beforeBoss: 'before_krakor_3_1', after: 'after_3_1' },
      },
      {
        id: 'world3-level2', number: 2, name: 'Arrecifes Profundos', levelDataId: 'arrecifes-profundos', missionsId: 'world3-level2',
        difficulty: 'deepReef', cutscenes: { intro: 'intro_3_2', after: 'after_3_2' },
      },
      {
        id: 'world3-level3', number: 3, name: 'El Faro del Equilibrio', levelDataId: 'faro-equilibrio', missionsId: 'world3-level3',
        difficulty: 'lighthouseStorm', bossLevel: true,
        cutscenes: { intro: 'intro_3_3', beforeBoss: 'before_leviathor_3_3', after: 'after_3_3' },
      },
    ],
  },
  {
    id: 'world4',
    number: 4,
    name: 'Montañas de Cristal',
    theme: 'Hielo, viento y cristales',
    difficulty: 'world4',
    bossId: 'iceGolem',
    levels: [
      {
        id: 'world4-level1', number: 1, name: 'La Ascensión de los Titanes', levelDataId: null /* EN CURSO: 'ascension-titanes' cuando exista src/data/levels/ascensionTitanes.js (docs/NIVEL10_PENDIENTE.md) */, missionsId: 'world4-level1',
        difficulty: 'titanAscent', cutscenes: { intro: 'intro_4_1', beforeBoss: 'before_poodle_4_1', after: 'after_4_1' },
      },
      { id: 'world4-level2', number: 2, name: 'El Laberinto de Cristal', levelDataId: null, difficulty: 'hard' },
      { id: 'world4-level3', number: 3, name: 'Cumbre del golem', levelDataId: null, difficulty: 'expert', bossLevel: true },
    ],
  },
  {
    id: 'world5',
    number: 5,
    name: 'Reino de las Sombras',
    theme: 'Castillo oscuro, trampas y acertijos',
    difficulty: 'world5',
    bossId: 'shadowKing',
    levels: [
      { id: 'world5-level1', number: 1, name: 'Murallas sombrías', levelDataId: null, difficulty: 'hard' },
      { id: 'world5-level2', number: 2, name: 'Salón de los ecos', levelDataId: null, difficulty: 'expert' },
      { id: 'world5-level3', number: 3, name: 'Trono de las sombras', levelDataId: null, difficulty: 'expert', bossLevel: true },
    ],
  },
]);

/** Todos los niveles en orden de progresión, con su mundo. */
export const LEVEL_SEQUENCE = Object.freeze(
  WORLDS.flatMap((world) => world.levels.map((level) => ({ ...level, worldId: world.id }))),
);

export function getWorld(worldId) {
  const world = WORLDS.find((w) => w.id === worldId);
  if (!world) throw new Error(`Mundo desconocido: "${worldId}"`);
  return world;
}

export function getLevelEntry(levelId) {
  const entry = LEVEL_SEQUENCE.find((l) => l.id === levelId);
  if (!entry) throw new Error(`Nivel desconocido: "${levelId}"`);
  return entry;
}

/** Entrada de progresión que usa una geometría dada (p. ej. 'training' → world1-level1). */
export function findEntryByLevelData(levelDataId) {
  return LEVEL_SEQUENCE.find((l) => l.levelDataId === levelDataId) ?? null;
}

/** Requisitos efectivos de un nivel (explícitos o "el anterior en orden"). */
export function requirementsOf(levelId) {
  const index = LEVEL_SEQUENCE.findIndex((l) => l.id === levelId);
  if (index < 0) throw new Error(`Nivel desconocido: "${levelId}"`);
  const entry = LEVEL_SEQUENCE[index];
  if (entry.requires) return entry.requires;
  return index === 0 ? [] : [LEVEL_SEQUENCE[index - 1].id];
}
