/**
 * Rangos de enemigo. Un rango cambia vida y velocidad, pero sobre todo QUÉ
 * PATRONES usa la especie (ver `patterns` en enemyTypes.js): un veterano
 * reacciona al jugador, un élite suma un ataque nuevo. Así subir de rango
 * cambia la forma de jugar, no sólo la cantidad de golpes.
 *
 *  - order      jerarquía (para rankShift de la dificultad)
 *  - hp         golpes que aguanta
 *  - speed      multiplicador de velocidad
 *  - scale      tamaño visual (la hitbox escala con él)
 *  - xp         experiencia que recibe la mascota que lo vence
 *  - promotable puede subir de rango por dificultad (minijefes/jefes no)
 *  - look       pista visual del rango: 'none' | 'warm' | 'gold' | 'boss'
 */
export const ENEMY_RANKS = Object.freeze({
  normal: { id: 'normal', label: 'Común', order: 0, hp: 1, speed: 1, scale: 1, xp: 10, promotable: true, look: 'none' },
  veteran: { id: 'veteran', label: 'Veterano', order: 1, hp: 1, speed: 1.15, scale: 1.1, xp: 20, promotable: true, look: 'warm' },
  elite: { id: 'elite', label: 'Élite', order: 2, hp: 2, speed: 1.2, scale: 1.2, xp: 40, promotable: false, look: 'gold' },
  miniboss: { id: 'miniboss', label: 'Minijefe', order: 3, hp: 3, speed: 1, scale: 2.4, xp: 150, promotable: false, look: 'boss' },
  boss: { id: 'boss', label: 'Jefe', order: 4, hp: 6, speed: 1, scale: 1, xp: 400, promotable: false, look: 'boss' },
});

/** Escalera de rangos que la dificultad puede subir (rankShift). */
export const PROMOTION_LADDER = Object.freeze(['normal', 'veteran', 'elite']);

export function getRank(id) {
  const rank = ENEMY_RANKS[id];
  if (!rank) throw new Error(`Rango de enemigo desconocido: "${id}"`);
  return rank;
}

/** Rango efectivo tras aplicar `rankShift` (nunca pasa de élite ni toca jefes). */
export function promoteRank(rankId, shift = 0) {
  const rank = getRank(rankId);
  if (!rank.promotable || shift <= 0) return rankId;
  const index = PROMOTION_LADDER.indexOf(rankId);
  return PROMOTION_LADDER[Math.min(PROMOTION_LADDER.length - 1, index + shift)];
}
