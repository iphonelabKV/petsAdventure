/**
 * Evolución de Manchis (paquete 09) — "Aura guardiana" (K), JavaScript puro
 * con pruebas en tests/level9.test.js. GameScene sólo aplica el resultado.
 *
 * Adaptación al esquema real del juego: la vida del equipo son 3 corazones
 * ENTEROS, así que el 12 % / 15 % / 30 % del paquete se lleva a la unidad
 * mínima y se limita con enfriamientos y cargas (nunca curación infinita):
 *  - Curación en área: +1 corazón y purifica (enfriamiento 18 s, 3 por intento).
 *  - Purificación: quita el veneno aunque la vida esté llena (mismo enfriamiento).
 *  - Barrera espiritual: absorbe el próximo golpe durante 6 s (enfriamiento
 *    22 s); no se acumula ni se renueva mientras está activa.
 *  - Revitalizar al compañero caído: vuelve con 1 de 3 de vida (≈ 30 %),
 *    enfriamiento 60 s. Nunca revive a la mascota principal.
 * Un solo botón, por prioridad: compañero caído → herida/veneno → barrera.
 * Manchis conserva su ataque de orbes (J) y su Ronroneo (Q).
 */
export const MANCHIS_SUPPORT = Object.freeze({
  heal: Object.freeze({ amount: 1, cooldownMs: 18000, chargesPerRun: 3 }),
  barrier: Object.freeze({ durationMs: 6000, cooldownMs: 22000, hits: 1 }),
  revive: Object.freeze({ hpRatio: 0.3, cooldownMs: 60000 }),
});

export function newSupportState() {
  return { healReadyAt: 0, barrierReadyAt: 0, reviveReadyAt: 0, healsUsed: 0, barrierUntil: 0 };
}

/**
 * ¿Qué hace el aura ahora?
 * @param s { now, teamHurt, poisoned, companionDown }
 * @returns { action: 'revive'|'heal'|'purify'|'barrier'|null, reason? }
 */
export function chooseSupport(state, s, cfg = MANCHIS_SUPPORT) {
  if (s.companionDown && s.now >= state.reviveReadyAt) return { action: 'revive' };
  const canHeal = s.now >= state.healReadyAt;
  if (s.teamHurt && canHeal && state.healsUsed < cfg.heal.chargesPerRun) return { action: 'heal' };
  if (s.poisoned && canHeal) return { action: 'purify' };
  if (s.now < state.barrierUntil) return { action: null, reason: 'barrierActive' };
  if (s.now >= state.barrierReadyAt) return { action: 'barrier' };
  return { action: null, reason: 'cooldown' };
}

/** Aplica la acción elegida al estado (enfriamientos, cargas). Devuelve el estado nuevo. */
export function spendSupport(state, action, now, cfg = MANCHIS_SUPPORT) {
  if (action === 'revive') return { ...state, reviveReadyAt: now + cfg.revive.cooldownMs };
  if (action === 'heal') return { ...state, healReadyAt: now + cfg.heal.cooldownMs, healsUsed: state.healsUsed + 1 };
  if (action === 'purify') return { ...state, healReadyAt: now + cfg.heal.cooldownMs };
  if (action === 'barrier') {
    return { ...state, barrierReadyAt: now + cfg.barrier.cooldownMs, barrierUntil: now + cfg.barrier.durationMs };
  }
  return state;
}

/** La barrera absorbe un golpe: devuelve { absorbed, state }. */
export function absorbHit(state, now) {
  if (now >= state.barrierUntil) return { absorbed: false, state };
  return { absorbed: true, state: { ...state, barrierUntil: 0 } };
}

/** Vida con la que vuelve el compañero (de su máximo), al menos 1. */
export const reviveHp = (max, cfg = MANCHIS_SUPPORT) => Math.max(1, Math.round(max * cfg.revive.hpRatio));
