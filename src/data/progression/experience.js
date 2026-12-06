/**
 * Experiencia por mascota. Sólo datos + funciones puras.
 *
 * Por ahora el nivel de experiencia es de progreso (se muestra en la
 * selección y en los resultados) y NO modifica stats: el balance de las
 * mascotas sigue igual. Ver docs/PROGRESION.md para la propuesta de bonos.
 */
export const XP_CONFIG = Object.freeze({
  MAX_LEVEL: 10,
  /** XP total para llegar al nivel L (L ≥ 1): 50·(L−1)·L → 0, 100, 300, 600… */
  STEP: 50,
  /** XP de completar un nivel, repartida a cada mascota que se usó en él. */
  LEVEL_CLEAR: 60,
  /** Bonus a la mascota activa al terminar (la que llega a la meta). */
  FINISHER_BONUS: 20,
});

export function xpForLevel(level) {
  const L = Math.max(1, Math.min(XP_CONFIG.MAX_LEVEL, Math.floor(level)));
  return XP_CONFIG.STEP * (L - 1) * L;
}

/** Nivel y progreso dentro del nivel para una XP total. */
export function levelFromXp(xp) {
  const total = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  while (level < XP_CONFIG.MAX_LEVEL && total >= xpForLevel(level + 1)) level++;
  const floor = xpForLevel(level);
  const ceil = level < XP_CONFIG.MAX_LEVEL ? xpForLevel(level + 1) : floor;
  return {
    level,
    xp: total,
    intoLevel: total - floor,
    toNext: level < XP_CONFIG.MAX_LEVEL ? ceil - total : 0,
    progress: ceil > floor ? (total - floor) / (ceil - floor) : 1,
    isMax: level >= XP_CONFIG.MAX_LEVEL,
  };
}
