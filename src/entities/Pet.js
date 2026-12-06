import Phaser from 'phaser';
import { DEPTH } from '../core/constants.js';
import MovementComponent from '../components/MovementComponent.js';
import PetAnimator from '../components/PetAnimator.js';

const INVULNERABLE_MS = 1000;
/** Proporción de la hitbox respecto del dibujo (más permisiva al jugar). */
const HITBOX_RATIO = { width: 0.7, height: 0.85 };

/**
 * Cuerpo jugable. Es UNA sola entidad física que puede "encarnar" a cualquier
 * mascota con `setCharacter()`: así el cambio conserva posición, velocidad y
 * estado de salto (coyote / buffer) sin trucos.
 *
 * Compone:
 *  - movement → física de plataformas (MovementComponent), con los stats de la mascota
 *  - animator → representación visual (PetAnimator)
 *  - health   → vida COMPARTIDA del equipo, inyectada desde la escena
 */
export default class Pet extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, character, sharedHealth) {
    super(scene, x, y, PetAnimator.textureFor(character));
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(DEPTH.PLAYER);
    this.setCollideWorldBounds(true);

    this.health = sharedHealth;
    this.invulnerableUntil = 0;
    this.character = character;
    this.movement = new MovementComponent(this, { ...character.stats });
    this.animator = new PetAnimator(this, character);
    this.#applyHitbox();
  }

  /**
   * Hitbox (en px) que tendría `character`, apoyada en los pies del sprite.
   * Se mide sobre el placeholder (no sobre el arte): la actualización gráfica
   * no cambia el área de colisión. `character.hitbox` puede fijarla a mano.
   */
  static hitboxFor(scene, character) {
    if (character.hitbox) return { ...character.hitbox };
    const frame = scene.textures.getFrame(PetAnimator.textureFor(character));
    return {
      width: Math.round(frame.width * HITBOX_RATIO.width),
      height: Math.round(frame.height * HITBOX_RATIO.height),
    };
  }

  /** Rectángulo en coordenadas de mundo que ocuparía la hitbox de `character` aquí. */
  hitboxRectFor(character) {
    const { width, height } = Pet.hitboxFor(this.scene, character);
    return { x: this.x - width / 2, y: this.y - height, width, height };
  }

  /** Cambia la mascota encarnada. La escena valida antes que haya espacio. */
  setCharacter(character) {
    this.character = character;
    this.movement.setStats({ ...character.stats });
    this.animator.setCharacter(character);
    this.setTexture(PetAnimator.textureFor(character));
    this.#applyHitbox();
  }

  #applyHitbox() {
    const { width, height } = Pet.hitboxFor(this.scene, this.character);
    this.body.setSize(width, height, false);
    this.body.setOffset((this.width - width) / 2, this.height - height);
  }

  update(time, delta, input) {
    this.movement.update(delta, input);
    this.animator.update(delta, this.movement.state, this.movement.facing);
  }

  get isInvulnerable() {
    return this.scene.time.now < this.invulnerableUntil;
  }

  /** Devuelve true si el daño se aplicó (no estaba invulnerable). */
  takeDamage(amount = 1) {
    if (this.isInvulnerable || this.health.isDepleted) return false;
    this.health.damage(amount);
    this.invulnerableUntil = this.scene.time.now + INVULNERABLE_MS;
    this.animator.playPose('hurt');
    this.scene.tweens.add({
      targets: this, alpha: 0.3, duration: 90, yoyo: true, repeat: 4,
      onComplete: () => this.setAlpha(1),
    });
    return true;
  }

  /** Reubica (respawn / checkpoint) sin velocidad residual. */
  respawnAt(x, y) {
    this.body.reset(x, y);
    this.body.setAllowGravity(true);
    this.setAngle(0);
  }
}
