/**
 * Modelo puro del mar profundo (paquete 08). Sin Phaser: lo usa SeaSystem y
 * lo prueba tests/level8.test.js.
 *
 *  - Agua (`sea.water`): zonas donde la gravedad baja (plataformas sumergidas,
 *    sin motor de nado). Se aplica por posición en cada cuadro: al salir, al
 *    morir o al cambiar de mascota vuelve sola la gravedad normal.
 *  - Corrientes (`sea.currents`): zonas que empujan a un lado con un ciclo
 *    calma → aviso → activa. Fuerza tope (nunca más que `maxDrift`), aviso
 *    previo y refugios (zonas sin corriente) en la geometría del nivel.
 */
export const SEA_DEFAULTS = Object.freeze({
  /** Gravedad dentro del agua (× la del mundo) y caída máxima. */
  waterGravity: 0.55,
  waterMaxFall: 220,
  /** Corriente: ciclo, aviso y fuerza (px/s de arrastre). */
  periodMs: 6000,
  activeMs: 2600,
  warningMs: 1000,
  force: 70,
  /** Tope de arrastre (px/s): una corriente nunca supera esto. */
  maxDrift: 95,
});

/** ¿El punto (px) está dentro del rectángulo de una zona en tiles? */
export function inZone(zone, x, y, tile = 16) {
  return x >= zone.x * tile && x < (zone.x + zone.w) * tile && y > zone.y * tile && y <= (zone.y + zone.h) * tile;
}

/** Zona de agua que contiene el punto (o null). */
export function waterAt(sea, x, y, tile = 16) {
  return (sea?.water ?? []).find((z) => inZone(z, x, y, tile)) ?? null;
}

/**
 * Estado de una corriente a los `t` ms (cada una con su desfase `offsetMs`).
 * @returns { phase: 'calm'|'warning'|'active', strength 0..1 }
 */
export function currentState(current, t, cfg = SEA_DEFAULTS) {
  const period = current.periodMs ?? cfg.periodMs;
  if (current.always) return { phase: 'active', strength: 1 };
  const active = current.activeMs ?? cfg.activeMs;
  const warning = current.warningMs ?? cfg.warningMs;
  const u = (((t + (current.offsetMs ?? 0)) % period) + period) % period;
  const start = period - active;
  if (u >= start) {
    // Sube y baja suave en los bordes (200 ms) para que no sea un tirón.
    const k = Math.min(1, (u - start) / 200, (period - u) / 200);
    return { phase: 'active', strength: Math.max(0, k) };
  }
  if (u >= start - warning) return { phase: 'warning', strength: 0 };
  return { phase: 'calm', strength: 0 };
}

/** Arrastre (px/s) de todas las corrientes activas sobre un punto, con tope. */
export function driftAt(sea, x, y, t, cfg = SEA_DEFAULTS, tile = 16) {
  let drift = 0;
  (sea?.currents ?? []).forEach((c) => {
    if (!inZone(c, x, y, tile)) return;
    const { strength } = currentState(c, t, cfg);
    drift += (c.dir ?? 1) * (c.force ?? cfg.force) * strength;
  });
  return Math.max(-cfg.maxDrift, Math.min(cfg.maxDrift, drift));
}
