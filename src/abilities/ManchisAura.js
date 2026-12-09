import EventBus from '../core/EventBus.js';
import { DEPTH, EVENTS } from '../core/constants.js';
import { audioCue } from '../core/audioCue.js';
import { burst } from '../factories/EffectFactory.js';
import { ART_SCALE, FX_ANIMATIONS } from '../data/art/artAssets.js';
import { fxAnimKey } from '../core/AnimationRegistry.js';
import { POISON, isPoisoned, poison, purify } from '../data/statusEffects.js';
import { MANCHIS_SUPPORT, newSupportState, chooseSupport, spendSupport, absorbHit } from './manchisSupport.js';

const MESSAGES = Object.freeze({
  revive: 'Manchis revitaliza al compañero',
  heal: 'Aura de Manchis: +1 corazón y purificación',
  purify: 'Manchis purifica el veneno',
  barrier: 'Barrera espiritual: detiene el próximo golpe',
  barrierActive: 'La barrera ya está activa',
  cooldown: 'El aura todavía se está recargando',
});
const FX = Object.freeze({ revive: 'revive', heal: 'healAura', purify: 'purifyAura', barrier: 'spiritBarrier' });

/**
 * Aura guardiana de Manchis (K) y estados de la mascota (veneno). La regla
 * vive en manchisSupport.js / data/statusEffects.js; esto sólo la aplica:
 * vida del equipo, compañero, efectos y mensajes. Uno por GameScene; el
 * estado se pierde al reiniciar el nivel (cargas "por intento").
 */
export default class ManchisAura {
  constructor({ scene, pet, health, companion, enemies }) {
    this.scene = scene;
    this.pet = pet;
    this.health = health;
    this.companion = companion; // () => CompanionSystem | null
    this.enemies = enemies;
    this.state = newSupportState();
    this.status = {};
    this.barrierFx = null;
    this.nextPoisonPuff = 0;
  }

  /** K de Manchis. Devuelve la acción hecha (o null). */
  use(now = this.scene.time.now) {
    const companion = this.companion();
    const pick = chooseSupport(this.state, {
      now,
      teamHurt: this.health.current < this.health.max,
      poisoned: isPoisoned(this.status, now),
      companionDown: Boolean(companion?.isDown),
    });
    if (!pick.action) {
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: MESSAGES[pick.reason] });
      return null;
    }
    this.state = spendSupport(this.state, pick.action, now);
    if (pick.action === 'revive') companion.revitalize(MANCHIS_SUPPORT.revive.hpRatio);
    if (pick.action === 'heal') this.health.heal(MANCHIS_SUPPORT.heal.amount);
    if (pick.action === 'heal' || pick.action === 'purify') this.status = purify(this.status);
    const at = pick.action === 'revive' ? companion.pet : this.pet;
    if (pick.action === 'barrier') this.#showBarrier(now);
    else this.enemies?.playFx?.(FX[pick.action], at.x, at.y - 8, { scale: 0.35 });
    burst(this.scene, at.x, at.y - 10, pick.action === 'barrier' ? 0x9ffcff : 0x8aff9a, 12);
    this.pet.animator.playPose('ability', 320);
    audioCue(pick.action === 'barrier' ? 'barrier' : 'auraHeal');
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: MESSAGES[pick.action] });
    return pick.action;
  }

  /** Golpe entrante: la barrera lo absorbe una vez. */
  absorb(now = this.scene.time.now) {
    const { absorbed, state } = absorbHit(this.state, now);
    if (!absorbed) return false;
    this.state = state;
    this.#hideBarrier();
    burst(this.scene, this.pet.x, this.pet.y - 10, 0x9ffcff, 16);
    audioCue('barrier');
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: 'La barrera detuvo el golpe' });
    return true;
  }

  /** Golpe de un enemigo venenoso (pez león). */
  poison(now = this.scene.time.now) {
    const was = isPoisoned(this.status, now);
    this.status = poison(this.status, now);
    if (!was) {
      audioCue('poison');
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡Veneno! Más lenta por 5 s (Manchis lo purifica)' });
    }
  }

  get poisoned() {
    return isPoisoned(this.status, this.scene.time.now);
  }

  update(now = this.scene.time.now) {
    const poisoned = isPoisoned(this.status, now);
    if (this.pet.movement) this.pet.movement.statusFactor = poisoned ? POISON.speedFactor : 1;
    if (poisoned && now >= this.nextPoisonPuff) {
      this.nextPoisonPuff = now + 450;
      burst(this.scene, this.pet.x, this.pet.y - 12, POISON.tint, 3);
    }
    if (this.barrierFx) {
      if (now >= this.state.barrierUntil) this.#hideBarrier();
      else this.barrierFx.setPosition(this.pet.x, this.pet.y - 8);
    }
  }

  /** Purificación desde afuera (Manchis compañera): sólo los estados. */
  cleanse() {
    this.status = purify(this.status);
    if (this.pet.movement) this.pet.movement.statusFactor = 1;
  }

  /** Reaparición: el veneno se va (la barrera también). */
  clear() {
    this.status = purify(this.status);
    this.state = { ...this.state, barrierUntil: 0 };
    this.#hideBarrier();
    if (this.pet.movement) this.pet.movement.statusFactor = 1;
  }

  destroy() {
    this.#hideBarrier();
  }

  #showBarrier() {
    this.#hideBarrier();
    const fx = FX_ANIMATIONS.spiritBarrier;
    if (fx && this.scene.anims.exists(fxAnimKey('spiritBarrier'))) {
      this.barrierFx = this.scene.add.sprite(this.pet.x, this.pet.y - 8, fx.atlas, `${fx.prefix}0`)
        .setScale(ART_SCALE * 0.32).setAlpha(0.8).setDepth(DEPTH.PLAYER + 1).play(fxAnimKey('spiritBarrier'));
    } else {
      this.barrierFx = this.scene.add.circle(this.pet.x, this.pet.y - 8, 14, 0x9ffcff, 0.25).setDepth(DEPTH.PLAYER + 1);
    }
  }

  #hideBarrier() {
    this.barrierFx?.destroy();
    this.barrierFx = null;
  }
}
