/**
 * Regla pura de la pausa por motivos (sin Phaser; la usa platform/pause.js).
 * El juego queda en pausa mientras haya al menos un motivo.
 */
export function createPauseState() {
  const reasons = new Set();
  return {
    /** Devuelve true si este motivo hizo pasar de "jugando" a "en pausa". */
    add(reason) {
      const was = reasons.size > 0;
      reasons.add(reason);
      return !was;
    },
    /** Devuelve true si al quitar este motivo el juego debe continuar. */
    remove(reason) {
      return reasons.delete(reason) && reasons.size === 0;
    },
    has: (reason) => reasons.has(reason),
    get paused() { return reasons.size > 0; },
    get reasons() { return [...reasons]; },
    clear() { reasons.clear(); },
  };
}
