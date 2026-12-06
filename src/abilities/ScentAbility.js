import Ability from './Ability.js';
import { setHiddenPlatformRevealed } from '../systems/LevelMechanics.js';
import { DEPTH } from '../core/constants.js';

/**
 * Zulu — Rastreo: revela las plataformas ocultas en un radio por unos segundos.
 * Los temporizadores son de la escena: siguen corriendo aunque se cambie de mascota.
 */
export default class ScentAbility extends Ability {
  activate() {
    const { radius, revealMs, warnMs } = this.params;
    const { pet } = this;
    const nearby = this.ctx.level.hiddenPlatforms.filter((p) => {
      const b = p.getBounds();
      return Math.hypot(b.centerX - pet.x, b.centerY - pet.y) <= radius;
    });

    this.#pulse(0x8fd3ff);
    if (nearby.length === 0) return { ok: false, message: 'Zulu no encuentra rastros cerca' };

    nearby.forEach((platform) => this.#reveal(platform, revealMs, warnMs));
    return { ok: true };
  }

  #reveal(platform, revealMs, warnMs) {
    const { scene } = this;
    platform.getData('timers')?.forEach((t) => t.remove());
    scene.tweens.killTweensOf(platform);
    setHiddenPlatformRevealed(platform, true);

    const warn = scene.time.delayedCall(revealMs - warnMs, () => {
      scene.tweens.add({ targets: platform, alpha: 0.35, duration: 120, yoyo: true, repeat: -1 });
    });
    const hide = scene.time.delayedCall(revealMs, () => {
      scene.tweens.killTweensOf(platform);
      setHiddenPlatformRevealed(platform, false);
    });
    platform.setData('timers', [warn, hide]);
  }

  /** Onda expansiva que muestra el alcance del rastreo. */
  #pulse(tint) {
    const { pet, scene } = this;
    const ring = scene.add.image(pet.x, pet.y - 8, 'fx-puff')
      .setTint(tint).setAlpha(0.5).setDepth(DEPTH.PLAYER - 1);
    const targetScale = (this.params.radius * 2) / ring.width;
    scene.tweens.add({
      targets: ring, scale: targetScale, alpha: 0, duration: 450, ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }
}
