/**
 * Cálculos puros del Espantapájaros Encantado (sin Phaser, con pruebas en
 * tests/scarecrow.test.js). La entidad (entities/enemies/ScarecrowBoss.js)
 * sólo los aplica.
 */

/** Fase vigente según la vida restante: la última cuyo umbral ya se cruzó. */
export function phaseForRatio(phases, ratio) {
  let current = phases[0];
  phases.forEach((p) => { if (ratio <= p.fromHpRatio) current = p; });
  return current;
}

/**
 * Salto hacia `targetX` (golpe con onda): velocidad horizontal para caer
 * ahí con la velocidad vertical dada, sin salir de la arena.
 */
export function slamJump({ x, targetX, jumpVelocity, gravity, minX, maxX }) {
  const landX = Math.max(minX, Math.min(maxX, targetX));
  const flight = (2 * jumpVelocity) / gravity;
  return { landX, vx: (landX - x) / flight, vy: -jumpVelocity, flightMs: flight * 1000 };
}

/**
 * Abanico de hojas apuntado al jugador: `count` direcciones separadas por
 * `spread` radianes, centradas en la dirección al objetivo.
 */
export function leafFan({ x, y, targetX, targetY, count, spread, speed }) {
  const base = Math.atan2(targetY - y, targetX - x);
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = base + (i - (count - 1) / 2) * spread;
    out.push({ vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
  }
  return out;
}

/** ¿Puede invocar otro muñeco? Nunca más de `max` vivos a la vez. */
export function canSummon(aliveSummons, max) {
  return aliveSummons < max;
}

/** Punto de aparición de un muñeco: del lado opuesto al jugador, dentro de la arena. */
export function summonX({ bossX, playerX, minX, maxX, offset = 48 }) {
  const dir = playerX < bossX ? 1 : -1;
  return Math.max(minX + 8, Math.min(maxX - 8, bossX + dir * offset));
}

/**
 * Duplicación (Caniche Cristalino Arcano): `copies + 1` lugares repartidos
 * en la arena, a más de `clear` px del jugador si se puede. El verdadero va
 * a uno al azar (`roll` en [0, 1)); las copias, a los demás. Nunca se
 * superponen: hay al menos `gap` px entre dos lugares.
 */
export function splitSlots({ minX, maxX, copies, playerX, roll = Math.random(), margin = 28, clear = 40, gap = 44 }) {
  const n = copies + 1;
  const left = minX + margin;
  const span = Math.max(0, maxX - margin - left);
  const step = n > 1 ? Math.max(gap, span / (n - 1)) : 0;
  let xs = Array.from({ length: n }, (_, i) => (n > 1 ? left + i * step : left + span / 2));
  xs = xs.map((x) => Math.min(maxX - margin, x));
  // Aleja del jugador el lugar que lo pise (sin salir de la arena).
  xs = xs.map((x) => {
    if (Math.abs(x - playerX) >= clear) return x;
    const pushed = x + (x >= playerX ? clear : -clear);
    return Math.max(left, Math.min(maxX - margin, pushed));
  });
  const real = Math.min(n - 1, Math.floor(roll * n));
  return { real: xs[real], copies: xs.filter((_, i) => i !== real) };
}
