import Ability from './Ability.js';
import { activateReceptor } from '../systems/LevelMechanics.js';
import { DEPTH } from '../core/constants.js';
import { fxAnimKey } from '../core/AnimationRegistry.js';
import { ATLASES, ART_SCALE, hasArt } from '../data/art/artAssets.js';
import { burst } from '../factories/EffectFactory.js';

/**
 * Paloma — una sola tecla (Q), según el contexto:
 *  - Llamado: si hay receptores de huella cerca, los activa (abren rejas).
 *  - Escudo de viento: si no, un escudo breve hacia donde mira. Bloquea los
 *    proyectiles de frente y, en sus primeros instantes, refleja UNO.
 *    Lo consulta EnemyManager a través de `pet.guard`.
 * Pasiva — Planeo: en el aire, mantener SALTO mientras cae frena la caída
 * por un tiempo limitado, una vez por salto (se recupera al aterrizar).
 */
export default class CommandAbility extends Ability {
  attach() {
    this.glide = { used: false, active: false, ms: 0 };
  }

  detach() {
    this.#endShield();
    this.#endGlide();
  }

  activate() {
    const { radius, shield } = this.params;
    const { pet, scene } = this;
    const { receptors, gates } = this.ctx.level;
    const nearby = (receptors ?? []).filter((r) => !r.getData('active')
      && Math.hypot(r.x - pet.x, r.y - pet.y) <= radius);
    if (nearby.length > 0) {
      const ring = scene.add.image(pet.x, pet.y - 8, 'fx-puff')
        .setTint(0xffc94a).setAlpha(0.5).setDepth(DEPTH.PLAYER - 1);
      scene.tweens.add({
        targets: ring, scale: (radius * 2) / ring.width, alpha: 0, duration: 300,
        onComplete: () => ring.destroy(),
      });
      nearby.forEach((r) => activateReceptor(scene, r, gates));
      return { ok: true, cue: 'ability:call' };
    }
    if (!shield) return { ok: false, message: 'No hay receptores cerca' };
    this.#startShield(shield);
    return { ok: true, cooldownMs: shield.cooldownMs, cue: 'ability:shield' };
  }

  update(delta, input) {
    this.#updateShield();
    this.#updateGlide(delta, input);
  }

  // ─── Escudo de viento ────────────────────────────────────────────────

  #startShield({ durationMs, reflectMs }) {
    const now = this.now;
    this.#endShield();
    this.pet.guard = { until: now + durationMs, reflectUntil: now + reflectMs, facing: this.pet.movement.facing || 1, reflected: false };
    if (hasArt(this.scene, ATLASES.L5_OBJECTS.key, 'shield_0') && this.scene.anims.exists(fxAnimKey('shield'))) {
      this.shieldFx = this.scene.add.sprite(this.pet.x, this.pet.y, ATLASES.L5_OBJECTS.key, 'shield_0')
        .setScale(ART_SCALE * 0.85).setDepth(DEPTH.PLAYER + 1).setAlpha(0.95);
      this.shieldFx.play(fxAnimKey('shield'));
    } else {
      this.shieldFx = this.scene.add.ellipse(this.pet.x, this.pet.y, 10, 24).setStrokeStyle(2, 0x8ef0ff).setDepth(DEPTH.PLAYER + 1);
    }
    this.pet.animator?.playPose('ability', 300);
  }

  #updateShield() {
    const guard = this.pet.guard;
    if (!guard) return;
    if (this.now >= guard.until) {
      this.#endShield();
      return;
    }
    guard.facing = this.pet.movement.facing || guard.facing;
    const fx = this.shieldFx;
    if (!fx) return;
    fx.setPosition(this.pet.x + guard.facing * 9, this.pet.y - 10);
    // El respaldo (elipse) no tiene setFlipX: llamarlo rompía el juego si faltaba el arte.
    if (fx.setFlipX) fx.setFlipX(guard.facing < 0);
    fx.setAlpha(this.now > guard.until - 250 ? 0.5 : 0.95);
  }

  #endShield() {
    if (this.pet) this.pet.guard = null;
    this.shieldFx?.destroy();
    this.shieldFx = null;
  }

  // ─── Planeo ──────────────────────────────────────────────────────────

  #updateGlide(delta, input) {
    const { glide: params } = this.params;
    if (!params || !this.glide) return;
    const body = this.pet.body;
    if (this.pet.movement.onGround) {
      this.glide.used = false;
      this.glide.ms = 0;
      this.#endGlide();
      return;
    }
    const wants = input.jumpHeld && body.velocity.y > 0 && !this.glide.used;
    if (wants) {
      this.glide.active = true;
      this.glide.ms += delta;
      if (this.glide.ms >= params.durationMs) {
        this.glide.used = true;
        this.#endGlide();
        return;
      }
      body.setVelocityY(Math.min(body.velocity.y, params.maxFall));
      this.#glideFx();
    } else if (this.glide.active) {
      this.glide.used = true; // soltar SALTO termina el planeo de este salto
      this.#endGlide();
    }
  }

  #glideFx() {
    if (!this.glideFx) {
      const art = hasArt(this.scene, ATLASES.L5_OBJECTS.key, 'wind_0') && this.scene.anims.exists(fxAnimKey('wind'));
      this.glideFx = art
        ? this.scene.add.sprite(0, 0, ATLASES.L5_OBJECTS.key, 'wind_0').setScale(ART_SCALE * 0.3).setAlpha(0.8).play(fxAnimKey('wind'))
        : null;
      this.glideFx?.setDepth(DEPTH.PLAYER - 1);
      burst(this.scene, this.pet.x, this.pet.y, 0xbff4ff, 4);
    }
    this.glideFx?.setPosition(this.pet.x, this.pet.y + 2);
  }

  #endGlide() {
    if (this.glide) this.glide.active = false;
    this.glideFx?.destroy();
    this.glideFx = null;
  }
}
