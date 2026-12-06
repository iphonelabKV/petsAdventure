import Ability from './Ability.js';
import { burst } from '../factories/EffectFactory.js';

/** Manchis — Ronroneo: cura corazones del equipo (cargas limitadas por intento). */
export default class PurrAbility extends Ability {
  activate() {
    const { health } = this.ctx;
    if (health.current >= health.max) return { ok: false, message: 'La vida ya está completa' };
    health.heal(this.params.heal);
    const { pet } = this;
    burst(this.scene, pet.x, pet.y - pet.height / 2, 0xff8fb0, 14);
    this.scene.tweens.add({ targets: pet, scaleX: 1.15, scaleY: 1.15, duration: 120, yoyo: true, repeat: 1 });
    return { ok: true };
  }
}
