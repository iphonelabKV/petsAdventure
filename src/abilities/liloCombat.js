/**
 * Combate de Lilo (paquete 08). Reglas puras, sin Phaser: las usa
 * WeaponController y las prueba tests/level8.test.js.
 *
 *  - Combo triple con las dagas (J): cada golpe dentro de la ventana sube un
 *    paso (×1 → ×1,15 → ×1,35) y el cuarto vuelve a empezar. Recibir daño o
 *    cambiar de mascota lo reinicia.
 *  - Esquiva (K): 180 ms de invulnerabilidad y un paso rápido, enfriamiento 1,6 s.
 *    Nada de invulnerabilidad permanente.
 *  - Esquiva perfecta: si un golpe llega durante la esquiva, el próximo ataque
 *    (dentro de 0,7 s) es un contraataque ×1,5.
 * Con todo esto Jumper Wire Estanito sigue teniendo más daño por segundo.
 */
export const LILO_COMBAT = Object.freeze({
  combo: Object.freeze({ multipliers: Object.freeze([1, 1.15, 1.35]), windowMs: 400 }),
  dodge: Object.freeze({ invulnerableMs: 180, cooldownMs: 1600, speed: 240 }),
  counter: Object.freeze({ windowMs: 700, multiplier: 1.5 }),
});

/** Estado inicial del combo. */
export const newCombo = () => ({ step: -1, until: 0 });

/**
 * Paso del combo de un golpe que empieza a `now`. `readyAt`: cuándo vuelve a
 * estar lista el arma tras este golpe (la ventana corre desde ahí).
 * @returns { step, multiplier, combo } (combo = estado nuevo)
 */
export function comboHit(combo, now, readyAt, cfg = LILO_COMBAT.combo) {
  const chained = combo.step >= 0 && now <= combo.until && combo.step < cfg.multipliers.length - 1;
  const step = chained ? combo.step + 1 : 0;
  return { step, multiplier: cfg.multipliers[step], combo: { step, until: readyAt + cfg.windowMs } };
}

/** Multiplicador final de un golpe con contraataque disponible o no. */
export function counterFactor(now, counterUntil, cfg = LILO_COMBAT.counter) {
  return now <= counterUntil ? cfg.multiplier : 1;
}

/** Daño medio por segundo de un arma con combo (golpes encadenados sin pausa). */
export function comboDps(weapon, cfg = LILO_COMBAT.combo) {
  const avg = cfg.multipliers.reduce((a, b) => a + b, 0) / cfg.multipliers.length;
  return (weapon.damage * avg * 1000) / weapon.cooldownMs;
}
