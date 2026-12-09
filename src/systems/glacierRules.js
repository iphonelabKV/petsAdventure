/**
 * Reglas puras de las Montañas de Cristal (Mundo 4 · Nivel 10), sin Phaser,
 * con pruebas en tests/level10.test.js. GlacierSystem sólo las aplica.
 *
 *  - Cristales destructibles: cualquier golpe cuerpo a cuerpo los daña (los
 *    del camino principal caen con cualquier mascota). El martillo de Alma y
 *    su martillo sísmico (`breaksWalls`) los rompen de un golpe. Los cristales
 *    reforzados (`alma: true`) sólo ceden al martillo: guardan secretos y
 *    atajos, nunca el camino principal.
 *  - Piso frágil: se quiebra un rato después de pisarlo y vuelve a aparecer;
 *    el impacto descendente de Alma lo rompe al instante.
 *  - Hielo: menos agarre (acelerar y frenar cuesta más), nunca empuja solo.
 *  - Fuerza ancestral: sólo Alma (con su evolución) mueve bloques pesados y
 *    hunde placas pesadas; las rutas que lo piden son opcionales.
 */

/** Agarre sobre hielo (multiplica aceleración y frenado en el piso). */
export const ICE_TRACTION = 0.22;
/** Cuánto aguanta el piso frágil con alguien encima antes de quebrarse (ms). */
export const FRAGILE_MS = 650;
/** Cuánto tarda en volver el piso frágil (ms). */
export const FRAGILE_RESPAWN_MS = 4000;
/** Empuje sostenido contra un bloque pesado para moverlo (ms). */
export const HEAVY_PUSH_MS = 300;

/** Daño de un golpe a un cristal: Infinity = se rompe; 0 = rebota. */
export function crystalDamage(crystal, weapon) {
  if (!weapon || weapon.kind !== 'melee') return 0;
  if (weapon.breaksWalls) return Infinity;
  if (crystal.alma) return 0;
  return 1;
}

/**
 * Vida inicial de un cristal. Los reforzados tienen 1: sólo el martillo de Alma
 * les hace daño (el resto hace 0), así que nunca se rompen por desgaste.
 * (No usar Infinity: Infinity − Infinity da NaN y el cristal no caería nunca.)
 */
export function crystalHp(crystal) {
  return crystal.alma ? 1 : (crystal.hp ?? 3);
}

/**
 * Piso frágil: avanza su estado un cuadro.
 * state: { phase: 'solid' | 'cracking' | 'broken', t }
 */
export function stepFragile(state, { standing, dt, blocked = false, respawnMs = FRAGILE_RESPAWN_MS, crackMs = FRAGILE_MS }) {
  const s = { ...state, t: state.t + dt };
  if (s.phase === 'solid') return standing ? { phase: 'cracking', t: 0 } : { phase: 'solid', t: 0 };
  if (s.phase === 'cracking') return s.t >= crackMs ? { phase: 'broken', t: 0 } : s;
  // Roto: vuelve cuando pasó el tiempo y nadie ocupa su lugar.
  if (s.t >= respawnMs && !blocked) return { phase: 'solid', t: 0 };
  return s;
}

/** ¿Los pies (x, bottom) están sobre el tramo [x0, x1] cuya superficie es `top`? */
export function standsOn({ x, bottom, onGround }, { x0, x1, top }, tolerance = 3) {
  return Boolean(onGround) && x >= x0 && x <= x1 && Math.abs(bottom - top) <= tolerance;
}

/** Agarre según el piso. */
export function tractionAt(feet, iceSpans) {
  return iceSpans.some((span) => standsOn(feet, span)) ? ICE_TRACTION : 1;
}

/**
 * Empuje de un bloque pesado: { held, ready }. Cuenta mientras la mascota con
 * fuerza ancestral camina contra el bloque, en la dirección de su destino.
 */
export function stepPush(held, { strong, pressing, towardTarget, dt }) {
  if (!strong || !pressing || !towardTarget) return { held: 0, ready: false };
  const next = held + dt;
  return { held: next, ready: next >= HEAVY_PUSH_MS };
}
