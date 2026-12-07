import { EVENTS } from '../core/constants.js';
import { ABILITIES, getAbility } from '../data/abilities.js';
import { createAbility } from '../abilities/index.js';
import AbilitySystem from './AbilitySystem.js';
import EventBus from '../core/EventBus.js';

const DENIED_MESSAGES = {
  'no-charges': 'No quedan usos',
};

/**
 * Puente entre las reglas (AbilitySystem, puro) y las habilidades concretas
 * (src/abilities). Mantiene una instancia por mascota para que su estado
 * interno sobreviva a los cambios, y conecta la habilidad de la mascota activa.
 */
export default class AbilityController {
  /** @param {{scene, pet, level, health}} ctx */
  constructor(ctx) {
    this.ctx = ctx;
    this.rules = new AbilitySystem(ABILITIES);
    this.instances = new Map();
    this.current = null;
    this.characterId = null;
  }

  /** Desconecta la habilidad actual (cancela ráfagas, suelta paredes, quita pasivas). */
  detachCurrent() {
    this.current?.detach();
    this.current = null;
  }

  setCharacter(character) {
    this.detachCurrent();
    this.characterId = character.id;
    if (!this.instances.has(character.id)) {
      this.instances.set(character.id, createAbility(getAbility(character.abilityId), this.ctx));
    }
    this.current = this.instances.get(character.id);
    this.current.attach();
  }

  /** Corta lo que esté en curso (daño, meta) sin cambiar de mascota. */
  interrupt() {
    if (!this.current) return;
    this.current.detach();
    this.current.attach();
  }

  update(delta, input) {
    if (input.abilityPressed) this.tryActivate();
    this.current?.update(delta, input);
  }

  tryActivate() {
    if (!this.current) return false;
    const { definition } = this.current;
    const now = this.ctx.scene.time.now;
    const check = this.rules.canUse(this.characterId, definition.id, now);
    if (!check.ok) {
      const message = check.reason === 'passive'
        ? `${definition.name} es pasiva: siempre está activa`
        : DENIED_MESSAGES[check.reason];
      if (message) EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message });
      return false;
    }
    const result = this.current.activate();
    if (result.ok) {
      this.rules.commit(this.characterId, definition.id, now, result.cooldownMs ?? null);
      EventBus.emit(EVENTS.ABILITY_USED, { characterId: this.characterId, abilityId: definition.id, cue: result.cue ?? null });
    } else if (result.message) {
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: result.message });
    }
    return result.ok;
  }

  onSolidContact(block) {
    this.current?.onSolidContact(block);
  }

  /** Estado para el HUD de la habilidad de la mascota activa. */
  status() {
    if (!this.current) return null;
    const { definition } = this.current;
    return {
      definition,
      ...this.rules.status(this.characterId, definition.id, this.ctx.scene.time.now),
    };
  }

  /**
   * Al cerrar la escena: no se "desconecta" (el cuerpo físico ya no existe),
   * sólo se sueltan las referencias.
   */
  destroy() {
    this.current = null;
    this.instances.clear();
  }
}
