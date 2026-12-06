import Ability from './Ability.js';
import { activateReceptor } from '../systems/LevelMechanics.js';
import { DEPTH } from '../core/constants.js';

/** Paloma — Llamado: activa los receptores de huella cercanos (abren rejas). */
export default class CommandAbility extends Ability {
  activate() {
    const { radius } = this.params;
    const { pet, scene } = this;
    const { receptors, gates } = this.ctx.level;

    const ring = scene.add.image(pet.x, pet.y - 8, 'fx-puff')
      .setTint(0xffc94a).setAlpha(0.5).setDepth(DEPTH.PLAYER - 1);
    scene.tweens.add({
      targets: ring, scale: (radius * 2) / ring.width, alpha: 0, duration: 300,
      onComplete: () => ring.destroy(),
    });

    const nearby = receptors.filter((r) => !r.getData('active')
      && Math.hypot(r.x - pet.x, r.y - pet.y) <= radius);
    if (nearby.length === 0) return { ok: false, message: 'No hay receptores cerca' };
    nearby.forEach((r) => activateReceptor(scene, r, gates));
    return { ok: true };
  }
}
