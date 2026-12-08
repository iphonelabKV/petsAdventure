import Ability from './Ability.js';
import { DEPTH } from '../core/constants.js';

const AFTERIMAGE_EVERY_MS = 40;

/**
 * Base para habilidades de "ráfaga" horizontal (Impulso de Lilo, Embestida de Alma):
 * durante `params.durationMs` la mascota avanza a `params.speed` sin gravedad.
 * Toma el control de MovementComponent mediante `movement.override`.
 */
export default class BurstAbility extends Ability {
  running = false;

  activate() {
    if (this.running) return { ok: false };
    const { pet } = this;
    this.running = true;
    /** Enemigos ya golpeados en esta ráfaga: un impacto por objetivo. */
    this.hits = new Set();
    this.remaining = this.params.durationMs;
    this.direction = pet.movement.facing;
    this.afterimageTimer = 0;
    // El primer frame todavía ve el "bloqueado" del paso de física anterior
    // (p. ej. arrancar pegada a una pared): no cortar por eso.
    this.ignoreWallThisFrame = true;
    pet.body.setAllowGravity(false);
    pet.body.setVelocity(this.direction * this.params.speed, 0);
    pet.movement.override = this;
    this.onStart();
    return { ok: true };
  }

  /** Llamado por MovementComponent mientras la ráfaga tiene el control. */
  updateMovement(delta, input, body) {
    this.remaining -= delta;
    body.setVelocity(this.direction * this.params.speed, 0);
    this.#spawnAfterimage(delta);
    const hitWall = this.direction > 0 ? body.blocked.right : body.blocked.left;
    if (this.remaining <= 0 || (hitWall && !this.ignoreWallThisFrame)) this.end();
    this.ignoreWallThisFrame = false;
  }

  get movementState() {
    return 'special';
  }

  /** Termina la ráfaga devolviendo el control y una velocidad razonable. */
  end() {
    if (!this.running) return;
    this.running = false;
    const { pet } = this;
    if (!pet.body) return; // la escena se está cerrando
    pet.body.setAllowGravity(true);
    pet.body.setVelocityX(this.direction * pet.movement.stats.maxSpeed);
    if (pet.movement.override === this) pet.movement.override = null;
    this.onEnd();
  }

  detach() {
    this.end();
  }

  onStart() {}
  onEnd() {}

  #spawnAfterimage(delta) {
    this.afterimageTimer -= delta;
    if (this.afterimageTimer > 0) return;
    this.afterimageTimer = AFTERIMAGE_EVERY_MS;
    const { pet } = this;
    const ghost = this.scene.add.image(pet.x, pet.y, pet.texture.key)
      .setOrigin(pet.originX, pet.originY).setFlipX(pet.flipX)
      .setAlpha(0.45).setTint(this.afterimageTint ?? 0xffffff).setDepth(DEPTH.PLAYER - 1);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 200, onComplete: () => ghost.destroy() });
  }
}
