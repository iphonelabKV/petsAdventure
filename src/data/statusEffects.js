/**
 * Estados negativos de la mascota (sin Phaser). Hoy sólo el veneno del pez
 * león (nivel 9): limitado y sin daño propio, para que la vida compartida de
 * 3 corazones no se pierda "sola". Manchis lo purifica; también se va al
 * cambiar de nivel o reaparecer.
 */
export const POISON = Object.freeze({
  durationMs: 5000,
  /** Velocidad máxima mientras dura (×). */
  speedFactor: 0.8,
  /** Tinte de la mascota envenenada. */
  tint: 0xb8f08a,
});

/** ¿Sigue envenenada? */
export const isPoisoned = (status, now) => Boolean(status && now < (status.poisonUntil ?? 0));

/** Envenena (no se acumula: renueva la duración, nunca la suma). */
export function poison(status, now, cfg = POISON) {
  return { ...status, poisonUntil: now + cfg.durationMs };
}

/** Purifica: quita los estados negativos. */
export function purify(status) {
  return { ...status, poisonUntil: 0 };
}
