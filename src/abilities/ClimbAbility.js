import Ability from './Ability.js';
import { SOLID_KIND } from '../systems/LevelBuilder.js';

/** Tiempo sin contacto con la pared tras el cual se considera que ya no la toca. */
const CONTACT_GRACE_MS = 90;
/** Tras saltar desde la pared, tiempo en que no se vuelve a aferrar. */
const REGRAB_DELAY_MS = 250;

/**
 * Poli — Trepar (pasiva): se aferra a paredes marcadas (SOLID_KIND.CLIMBABLE).
 *  - Para aferrarse: tocar la pared en el aire yendo hacia ella, o tocarla y apretar ↑.
 *  - ↑ / ↓ suben y bajan · ESPACIO salta desde la pared.
 *  - Al llegar arriba, da un pequeño salto para subirse al borde.
 */
export default class ClimbAbility extends Ability {
  attach() {
    this.contact = null;
    this.climbing = false;
    this.regrabAt = 0;
  }

  detach() {
    this.#stopClimbing();
    this.contact = null;
  }

  onSolidContact(block) {
    if (block.getData('kind') !== SOLID_KIND.CLIMBABLE) return;
    const side = block.getBounds().centerX > this.pet.x ? 1 : -1;
    this.contact = { side, time: this.now };
  }

  get #touching() {
    return this.contact !== null && this.now - this.contact.time < CONTACT_GRACE_MS;
  }

  update(delta, input) {
    if (this.climbing || !this.#touching || this.now < this.regrabAt) return;
    const { side } = this.contact;
    const towardWall = side > 0 ? input.right : input.left;
    const onGround = this.pet.movement.onGround;
    if (input.up || (!onGround && towardWall)) this.#startClimbing();
  }

  #startClimbing() {
    const { pet } = this;
    this.climbing = true;
    pet.body.setAllowGravity(false);
    pet.body.setVelocity(0, 0);
    pet.movement.override = this;
    pet.movement.facing = this.contact.side;
  }

  #stopClimbing() {
    if (!this.climbing) return;
    this.climbing = false;
    const { pet } = this;
    if (!pet.body) return; // la escena se está cerrando
    pet.body.setAllowGravity(true);
    if (pet.movement.override === this) pet.movement.override = null;
  }

  get movementState() {
    return 'climb';
  }

  /** Control del movimiento mientras está aferrada (lo llama MovementComponent). */
  updateMovement(delta, input, body, onGround) {
    const { side } = this.contact;
    const { climbSpeed, gripPush, wallJumpX, wallJumpFactor, ledgeHop } = this.params;
    const { movement } = this.pet;

    if (input.spacePressed) {
      this.#stopClimbing();
      body.setVelocityX(-side * wallJumpX);
      movement.facing = -side;
      movement.launch(movement.stats.jumpVelocity * wallJumpFactor);
      this.regrabAt = this.now + REGRAB_DELAY_MS;
      return;
    }
    if (!this.#touching) {
      // Se terminó la pared hacia arriba: subir al borde.
      this.#stopClimbing();
      body.setVelocityX(side * 120);
      movement.launch(ledgeHop);
      return;
    }
    if (onGround && !input.up) {
      this.#stopClimbing();
      return;
    }
    // Empuje leve hacia la pared para mantener el contacto (y el callback de colisión).
    body.setVelocityX(side * gripPush);
    body.setVelocityY(input.up ? -climbSpeed : input.down ? climbSpeed : 0);
  }
}
