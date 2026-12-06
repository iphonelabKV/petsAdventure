/**
 * Cálculos puros de los ataques de la Flor Devoradora (sin Phaser, testeables).
 * Garantizan que ningún ataque sea inevitable: siempre queda suelo libre.
 */

/**
 * Zonas de raíces en el suelo de la arena.
 * La primera cae bajo el jugador (obliga a moverse); las demás se reparten a
 * los lados dejando `gap` px libres entre zonas. Si no entran todas, se
 * descartan antes de tapar la arena entera.
 *
 * @returns {{x:number, w:number}[]} x = centro, w = ancho (px)
 */
export function planRootZones({ playerX, minX, maxX, count, width, gap }) {
  const half = width / 2;
  const clampCenter = (x) => Math.max(minX + half, Math.min(maxX - half, x));
  const zones = [{ x: clampCenter(playerX), w: width }];
  const step = width + gap;
  for (let i = 1; zones.length < count && i <= count * 2; i++) {
    const offset = Math.ceil(i / 2) * step * (i % 2 ? 1 : -1);
    const x = zones[0].x + offset;
    if (x - half < minX || x + half > maxX) continue;
    zones.push({ x, w: width });
  }
  return zones.sort((a, b) => a.x - b.x);
}

/** Suelo libre (px) que dejan las zonas dentro de [minX, maxX]. */
export function freeGround(zones, minX, maxX) {
  let free = 0;
  let cursor = minX;
  [...zones].sort((a, b) => a.x - b.x).forEach(({ x, w }) => {
    free += Math.max(0, x - w / 2 - cursor);
    cursor = Math.max(cursor, x + w / 2);
  });
  return free + Math.max(0, maxX - cursor);
}

/**
 * Semillas en arco: velocidad para caer en `targets` (x) partiendo de
 * (x0, y0) con impulso vertical vy (negativo = arriba) y gravedad g,
 * aterrizando a la altura groundY.
 * @returns {{vx:number, vy:number, flight:number, tx:number}[]}
 */
export function planSeeds({ x0, y0, groundY, targets, vy, gravity, maxVx = 260 }) {
  const drop = groundY - y0;
  const flight = (-vy + Math.sqrt(vy * vy + 2 * gravity * drop)) / gravity;
  return targets.map((tx) => {
    const vx = Math.max(-maxVx, Math.min(maxVx, (tx - x0) / flight));
    return { vx, vy, flight, tx: x0 + vx * flight };
  });
}

/** Objetivos de semillas: abanico centrado en el jugador, dentro de la arena. */
export function seedTargets({ playerX, minX, maxX, count, spread }) {
  return Array.from({ length: count }, (_, i) => {
    const x = playerX + (i - (count - 1) / 2) * spread;
    return Math.max(minX + 8, Math.min(maxX - 8, x));
  });
}

/** Punto de una trayectoria balística a tiempo t (vista previa punteada). */
export function arcPoint({ x0, y0, vx, vy, gravity }, t) {
  return { x: x0 + vx * t, y: y0 + vy * t + 0.5 * gravity * t * t };
}
