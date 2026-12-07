import Emitter from '../core/Emitter.js';

/**
 * Reglas de uso de habilidades: cooldown y cargas. Lógica pura, sin Phaser.
 *
 * El estado se guarda POR MASCOTA: cambiar de personaje no reinicia
 * cooldowns ni devuelve cargas. Se crea una instancia nueva por intento de nivel.
 *
 * Emite 'used' ({ characterId, abilityId }).
 */
export default class AbilitySystem extends Emitter {
  /** @param {Record<string, object>} abilities  definiciones (data/abilities.js) */
  constructor(abilities) {
    super();
    this.abilities = abilities;
    this.states = new Map();
  }

  #stateFor(characterId, ability) {
    const key = `${characterId}:${ability.id}`;
    if (!this.states.has(key)) {
      this.states.set(key, { readyAt: 0, charges: ability.maxCharges ?? Infinity });
    }
    return this.states.get(key);
  }

  #ability(abilityId) {
    const ability = this.abilities[abilityId];
    if (!ability) throw new Error(`Habilidad desconocida: "${abilityId}"`);
    return ability;
  }

  /**
   * ¿Se puede usar ahora? Devuelve { ok, reason }.
   * reason: 'passive' | 'cooldown' | 'no-charges' | null
   */
  canUse(characterId, abilityId, now) {
    const ability = this.#ability(abilityId);
    if (ability.type !== 'active') return { ok: false, reason: 'passive' };
    const state = this.#stateFor(characterId, ability);
    if (state.charges <= 0) return { ok: false, reason: 'no-charges' };
    if (now < state.readyAt) return { ok: false, reason: 'cooldown' };
    return { ok: true, reason: null };
  }

  /** Registra un uso exitoso: inicia cooldown (el de la habilidad u otro dado) y consume una carga. */
  commit(characterId, abilityId, now, cooldownMs = null) {
    const ability = this.#ability(abilityId);
    if (!this.canUse(characterId, abilityId, now).ok) return false;
    const state = this.#stateFor(characterId, ability);
    // Una habilidad contextual puede pedir otro cooldown para este uso (escudo de Paloma).
    state.cooldownMs = cooldownMs ?? ability.cooldownMs ?? 0;
    state.readyAt = now + state.cooldownMs;
    if (Number.isFinite(state.charges)) state.charges -= 1;
    this.emit('used', { characterId, abilityId });
    return true;
  }

  /** Estado legible para HUD: { type, ready, remainingMs, progress (0..1), charges, maxCharges }. */
  status(characterId, abilityId, now) {
    const ability = this.#ability(abilityId);
    if (ability.type !== 'active') return { type: ability.type, ready: true, remainingMs: 0, progress: 1 };
    const state = this.#stateFor(characterId, ability);
    const remainingMs = Math.max(0, state.readyAt - now);
    const cooldown = state.cooldownMs || ability.cooldownMs || 1;
    return {
      type: ability.type,
      ready: remainingMs === 0 && state.charges > 0,
      remainingMs,
      progress: 1 - remainingMs / cooldown,
      charges: Number.isFinite(state.charges) ? state.charges : null,
      maxCharges: ability.maxCharges ?? null,
    };
  }
}
