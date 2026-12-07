/**
 * Reglas puras de las mejoras de Zulu (paquete 07). Sin Phaser: se prueban en
 * tests/level7.test.js y las usan WeaponController, GrappleController y Enemy.
 *
 *  - Gancho: ancla marcada más cercana hacia donde mira, a ≤ 6 tiles y con
 *    línea de visión. Duración máx. 1,2 s; enfriamiento 1,5 s.
 *  - Marca del rastreador: +15 % de daño recibido durante 4 s, enfriamiento
 *    8 s, no se acumula (re-marcar sólo renueva si ya pasó el enfriamiento).
 */
export const TRACKER = Object.freeze({
  hook: { rangeTiles: 6, maxMs: 1200, cooldownMs: 1500, speed: 260, arriveDistance: 10, minDy: -999 },
  mark: { bonus: 0.15, durationMs: 4000, cooldownMs: 8000 },
});

const TILE = 16;

/**
 * Elige el ancla del gancho.
 * @param pet      { x, y, facing }
 * @param anchors  [{ id, x, y }] en px
 * @param hasLineOfSight (x0, y0, x1, y1) → bool (opcional; por defecto libre)
 * @returns el ancla o null
 */
export function selectAnchor(pet, anchors, hasLineOfSight = () => true, rangeTiles = TRACKER.hook.rangeTiles) {
  const range = rangeTiles * TILE;
  let best = null;
  let bestD = Infinity;
  for (const a of anchors ?? []) {
    const dx = a.x - pet.x;
    if (Math.abs(dx) > 2 && Math.sign(dx) !== Math.sign(pet.facing || 1)) continue; // sólo hacia donde mira
    const d = Math.hypot(dx, a.y - pet.y);
    if (d > range || d >= bestD) continue;
    if (!hasLineOfSight(pet.x, pet.y, a.x, a.y)) continue;
    best = a;
    bestD = d;
  }
  return best;
}

/** Velocidad del tirón hacia el ancla (controlado, sin física de cuerda). */
export function hookVelocity(from, to, speed = TRACKER.hook.speed) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const d = Math.hypot(dx, dy) || 1;
  return { vx: (dx / d) * speed, vy: (dy / d) * speed, distance: d };
}

/** ¿Termina el gancho? (llegó, se pasó del tiempo o quedó bloqueado). */
export function hookShouldEnd({ elapsedMs, distance, blocked }) {
  return elapsedMs >= TRACKER.hook.maxMs || distance <= TRACKER.hook.arriveDistance || !!blocked;
}

/**
 * Aplica la marca a un objetivo si corresponde. Devuelve true si marcó.
 * No se acumula: mientras dura (o en enfriamiento) no se renueva.
 */
export function applyMark(target, now, cfg = TRACKER.mark) {
  if (!target) return false;
  if (now < (target.markCooldownUntil ?? 0)) return false;
  target.markedUntil = now + cfg.durationMs;
  target.markCooldownUntil = now + cfg.cooldownMs;
  return true;
}

export function isMarked(target, now) {
  return now < (target?.markedUntil ?? 0);
}

/** Multiplicador de daño recibido (1 o 1,15). Nunca afecta la invulnerabilidad. */
export function markFactor(target, now, cfg = TRACKER.mark) {
  return isMarked(target, now) ? 1 + cfg.bonus : 1;
}
