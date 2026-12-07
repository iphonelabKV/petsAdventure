/**
 * Modelo puro de la marea (paquete 07). Sin Phaser: lo usa TideSystem y lo
 * prueba tests/level7.test.js.
 *
 * Ciclo (periodMs = 14 s, transitionMs = 3 s):
 *   baja (4 s) → sube (3 s) → alta (4 s) → baja el agua (3 s) → …
 * El AVISO empieza `warningMs` (≥ 1,5 s) antes de que el agua suba.
 * `level` va de 0 (bajamar) a 1 (pleamar). La lógica del agua (alto de la
 * superficie por cubeta) está separada de su dibujo.
 */
export const TIDE_DEFAULTS = Object.freeze({
  periodMs: 14000, transitionMs: 3000, warningMs: 1500, rangeTiles: 2,
  /** Profundidad en bajamar (tiles). */
  lowDepthTiles: 0.5,
  /** Velocidad horizontal dentro del agua. */
  waterSpeedFactor: 0.7,
  /** Tiempo totalmente bajo el agua antes de perder 1 corazón y volver a tierra. */
  submergedMs: 2500,
  /** Marea alta: desde este nivel (0..1) el agua que toca a la mascota hace daño… */
  dangerLevel: 0.5,
  /** …tras este tiempo de contacto acumulado (salir del agua lo descuenta de a poco). */
  exposureMs: 1200,
});

const smooth = (t) => t * t * (3 - 2 * t);

export function tideConfig(data = {}) {
  const cfg = { ...TIDE_DEFAULTS, ...data };
  cfg.holdMs = Math.max(0, (cfg.periodMs - 2 * cfg.transitionMs) / 2);
  return cfg;
}

/**
 * Estado de la marea a los `t` ms desde el inicio del ciclo.
 * @returns { phase: 'low'|'rising'|'high'|'falling', level 0..1, warning, msToRise }
 */
export function tideState(t, cfg = tideConfig()) {
  const { periodMs, transitionMs, holdMs, warningMs } = cfg;
  const u = ((t % periodMs) + periodMs) % periodMs;
  if (u < holdMs) {
    const msToRise = holdMs - u;
    return { phase: 'low', level: 0, warning: msToRise <= warningMs, msToRise };
  }
  if (u < holdMs + transitionMs) {
    return { phase: 'rising', level: smooth((u - holdMs) / transitionMs), warning: false, msToRise: 0 };
  }
  if (u < 2 * holdMs + transitionMs) {
    return { phase: 'high', level: 1, warning: false, msToRise: periodMs - u + holdMs };
  }
  const k = (u - 2 * holdMs - transitionMs) / transitionMs;
  return { phase: 'falling', level: 1 - smooth(k), warning: false, msToRise: periodMs - u + holdMs };
}

/** Altura (px) de la superficie del agua de una cubeta { bottomY (fila del fondo) }. */
export function surfaceY(basin, level, cfg = tideConfig(), tile = 16) {
  const depth = (basin.lowDepthTiles ?? cfg.lowDepthTiles) + level * (basin.rangeTiles ?? cfg.rangeTiles);
  return basin.bottomY * tile - depth * tile;
}

/**
 * ¿Qué tanto está metida una caja { left, right, top, bottom } en el agua?
 * @returns 'dry' | 'wading' | 'submerged'
 */
export function immersion(box, basins, level, cfg = tideConfig(), tile = 16) {
  for (const b of basins) {
    const x0 = b.x * tile;
    const x1 = (b.x + b.w) * tile;
    if (box.right <= x0 || box.left >= x1) continue;
    const y = surfaceY(b, level, cfg, tile);
    if (box.bottom <= y) continue;
    return box.top >= y ? 'submerged' : 'wading';
  }
  return 'dry';
}

/**
 * Exposición acumulada al agua peligrosa. Con marea alta, tocar el agua
 * (mojado o sumergido) suma; sumergido suma siempre. Fuera del agua se
 * descuenta a la misma velocidad, así un salto no reinicia la cuenta.
 * @returns { ms, hit } — `hit` = perder 1 corazón (y `ms` vuelve a 0).
 */
export function tideExposure(ms, where, level, delta, cfg = tideConfig()) {
  const high = level >= cfg.dangerLevel && where !== 'dry';
  const limit = high ? cfg.exposureMs : cfg.submergedMs;
  const next = high || where === 'submerged' ? ms + delta : Math.max(0, ms - delta);
  return next >= limit ? { ms: 0, hit: true } : { ms: next, hit: false };
}
