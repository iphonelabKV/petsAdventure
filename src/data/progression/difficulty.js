/**
 * Dificultad configurable por mundo y por nivel. Sólo datos + una función pura.
 *
 * Dos capas que se MULTIPLICAN una sola vez (resolveDifficulty):
 *  1. Perfil del nivel (LEVEL_DIFFICULTY): relativo al nivel 1 del mismo mundo.
 *  2. Escala del mundo (WORLD_SCALING): referencia para mundos futuros
 *     (paquete 02). El Mundo 1 vale 1: no altera los niveles 1 y 2.
 *
 * La dificultad no es sólo "más vida": el perfil también cambia avisos,
 * pausas entre ataques, alcance y velocidad de proyectiles, y `rankShift`
 * sube enemigos comunes de rango (lo que les agrega patrones nuevos).
 *
 * Campos:
 *  - enemyHp          multiplicador de vida (se redondea, nunca baja de la base)
 *  - enemyDamage      multiplicador de daño de contacto (se redondea HACIA ABAJO:
 *                     1 corazón nunca pasa a 2 por redondeo; mínimo 1)
 *  - enemySpeed       multiplicador de velocidad de movimiento
 *  - aggroRange       multiplicador del alcance en que reaccionan al jugador
 *  - telegraphMs      multiplicador del aviso previo a un ataque
 *  - attackCooldown   multiplicador de la pausa entre ataques
 *  - projectileSpeed  multiplicador de velocidad de proyectiles
 *  - rankShift        sube N rangos a los enemigos comunes
 */
export const LEVEL_DIFFICULTY = Object.freeze({
  tutorial: {
    label: 'Tutorial', stars: 1,
    enemyHp: 1, enemyDamage: 1, enemySpeed: 1, aggroRange: 1, telegraphMs: 1, attackCooldown: 1, projectileSpeed: 1, rankShift: 0,
  },
  /** Mundo 1 · Nivel 2 — paquete 02: vida ×1,15 y velocidad ×1,08 respecto del nivel 1. */
  garden: {
    label: 'Intermedia', stars: 2,
    enemyHp: 1.15, enemyDamage: 1, enemySpeed: 1.08, aggroRange: 1, telegraphMs: 1, attackCooldown: 1, projectileSpeed: 1, rankShift: 0,
  },
  /** Mundo 1 · Nivel 3 — paquete 03: dificultad 3/5, más exigente que los jardines. */
  mill: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1.3, enemyDamage: 1, enemySpeed: 1.12, aggroRange: 1.1, telegraphMs: 0.92, attackCooldown: 0.92, projectileSpeed: 1.08, rankShift: 0,
  },
  /**
   * Mundo 2 · Nivel 4 — paquete 04 (dificultad 3/5). La escala del Mundo 2
   * (vida ×1,35, velocidad ×1,1) ya lo vuelve más duro que el molino; el
   * perfil suma timing más exigente y más alcance de detección.
   */
  forest: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1, enemyDamage: 1, enemySpeed: 1.04, aggroRange: 1.15, telegraphMs: 0.9, attackCooldown: 0.9, projectileSpeed: 1.1, rankShift: 0,
  },
  /**
   * Mundo 2 · Nivel 5 — paquete 05 (5/15). Respecto del nivel 4 (`forest`):
   * vida ×1,10, daño ×1,05, velocidad ×1,03 (sin acumular con otros perfiles).
   * Los avisos no se acortan más: las ventanas de reacción quedan ≥ 0,6 s.
   */
  moonpath: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1.1, enemyDamage: 1.05, enemySpeed: 1.07, aggroRange: 1.15, telegraphMs: 0.9, attackCooldown: 0.9, projectileSpeed: 1.1, rankShift: 0,
  },
  /**
   * Mundo 2 · Nivel 6 — paquete 06 (42/100 de la campaña). Respecto del nivel 5
   * (`moonpath`): vida ×1,12, daño ×1,08, velocidad ×1,03 (sin acumular). Los
   * avisos casi no se acortan: el jefe necesita ≥ 0,8 s.
   */
  ancientTree: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1.23, enemyDamage: 1.13, enemySpeed: 1.1, aggroRange: 1.15, telegraphMs: 0.97, attackCooldown: 0.9, projectileSpeed: 1.1, rankShift: 0,
  },
  /**
   * Nivel 7 (Mundo 3, dificultad global 46/100): respecto del nivel 6 efectivo
   * (ancientTree × mundo 2) da vida ×1,06, daño ×1,04 y velocidad ×1,02 una vez
   * aplicada la escala del Mundo 3 (1,75 / 1,4 / 1,2). Ver tests/level7.test.js.
   */
  coast: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1.006, enemyDamage: 1.007, enemySpeed: 1.029, aggroRange: 1.15, telegraphMs: 0.97, attackCooldown: 0.9, projectileSpeed: 1.1, rankShift: 0,
  },
  /**
   * Nivel 8 (Mundo 3, dificultad global 51/100): respecto del nivel 7 (`coast`,
   * misma escala del Mundo 3) da vida ×1,06, daño ×1,04 y velocidad ×1,02.
   * Los avisos no se acortan (jefe ≥ 0,8 s). Ver tests/level8.test.js.
   */
  deepReef: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1.066, enemyDamage: 1.047, enemySpeed: 1.05, aggroRange: 1.15, telegraphMs: 0.97, attackCooldown: 0.9, projectileSpeed: 1.1, rankShift: 0,
  },
  /**
   * Nivel 9 (Mundo 3, dificultad global 60/100, jefe final del mundo):
   * respecto del nivel 8 (`deepReef`) da vida ×1,10, daño ×1,05 y velocidad
   * ×1,03; algo más de alcance y cadencia. Los avisos no se acortan (≥ 0,85 s
   * en Leviathor). Ver tests/level9.test.js.
   */
  lighthouseStorm: {
    label: 'Avanzada', stars: 4,
    enemyHp: 1.173, enemyDamage: 1.099, enemySpeed: 1.082, aggroRange: 1.18, telegraphMs: 0.97, attackCooldown: 0.88, projectileSpeed: 1.12, rankShift: 0,
  },
  /**
   * Nivel 10 (Mundo 4, dificultad global 65/100): respecto del nivel 9 efectivo
   * (lighthouseStorm × mundo 3) da vida ×1,06, daño ×1,03 y velocidad ×1,02
   * una vez aplicada la escala del Mundo 4 (2,25 / 1,65 / 1,3). El daño sigue
   * siendo 1 corazón por golpe. Avisos sin acortar (caniche ≥ 0,9 s). Ver
   * tests/level10.test.js.
   */
  titanAscent: {
    label: 'Avanzada', stars: 4,
    enemyHp: 0.967, enemyDamage: 0.961, enemySpeed: 1.018, aggroRange: 1.2, telegraphMs: 0.97, attackCooldown: 0.87, projectileSpeed: 1.13, rankShift: 0,
  },
  normal: {
    label: 'Normal', stars: 2,
    enemyHp: 1, enemyDamage: 1, enemySpeed: 1, aggroRange: 1, telegraphMs: 1, attackCooldown: 1, projectileSpeed: 1, rankShift: 0,
  },
  hard: {
    label: 'Desafiante', stars: 3,
    enemyHp: 1.1, enemyDamage: 1, enemySpeed: 1.1, aggroRange: 1.2, telegraphMs: 0.85, attackCooldown: 0.85, projectileSpeed: 1.15, rankShift: 1,
  },
  expert: {
    label: 'Avanzada', stars: 4,
    enemyHp: 1.2, enemyDamage: 1, enemySpeed: 1.2, aggroRange: 1.35, telegraphMs: 0.7, attackCooldown: 0.7, projectileSpeed: 1.3, rankShift: 1,
  },
});

/**
 * Escala por mundo (referencia del paquete 02 para el futuro; ajustar con pruebas):
 * vida 100/135/175/225/280 %, daño 100/120/140/165/190 %, velocidad 100/110/120/130/140 %.
 * No se aplica el Mundo 2 al nivel 2: cada nivel usa SU mundo.
 */
export const WORLD_SCALING = Object.freeze({
  world1: { hp: 1, damage: 1, speed: 1 },
  world2: { hp: 1.35, damage: 1.2, speed: 1.1 },
  world3: { hp: 1.75, damage: 1.4, speed: 1.2 },
  world4: { hp: 2.25, damage: 1.65, speed: 1.3 },
  world5: { hp: 2.8, damage: 1.9, speed: 1.4 },
});

const PASS_THROUGH = ['aggroRange', 'telegraphMs', 'attackCooldown', 'projectileSpeed'];

/**
 * Dificultad efectiva de un nivel. Claves desconocidas → neutro ('normal' / mundo 1).
 */
export function resolveDifficulty(worldId, profileId = 'normal') {
  const level = LEVEL_DIFFICULTY[profileId] ?? LEVEL_DIFFICULTY.normal;
  const world = WORLD_SCALING[worldId] ?? WORLD_SCALING.world1;
  const round = (v) => +v.toFixed(4);
  const result = {
    id: profileId in LEVEL_DIFFICULTY ? profileId : 'normal',
    label: level.label,
    stars: level.stars,
    enemyHp: round(level.enemyHp * world.hp),
    enemyDamage: round(level.enemyDamage * world.damage),
    enemySpeed: round(level.enemySpeed * world.speed),
    rankShift: level.rankShift ?? 0,
  };
  PASS_THROUGH.forEach((key) => { result[key] = round(level[key] ?? 1); });
  return Object.freeze(result);
}

/** Vida escalada: redondeo al más cercano, nunca menos que la base. */
export function scaleHp(baseHp, multiplier = 1) {
  return Math.max(baseHp, Math.round(baseHp * multiplier));
}

/** Daño escalado: hacia abajo y mínimo 1 (1 corazón no pasa a 2 por redondeo). */
export function scaleDamage(baseDamage, multiplier = 1) {
  return Math.max(1, Math.floor(baseDamage * multiplier + 1e-9));
}
