import Phaser from 'phaser';
import { PHYSICS } from '../core/constants.js';
import { audioCue } from '../core/audioCue.js';

/** Ventanas de tolerancia que hacen que el salto se sienta justo. */
const COYOTE_TIME_MS = 90;     // saltar poco después de dejar el borde
const JUMP_BUFFER_MS = 110;    // apretar salto poco antes de tocar el suelo
const JUMP_CUT_FACTOR = 0.45;  // soltar salto antes → salto más bajo

/**
 * Movimiento de plataformas para un sprite con body Arcade.
 * Recibe los stats del personaje, así cada mascota se siente distinta sólo con datos.
 *
 * Puntos de extensión para habilidades (sin que este sistema las conozca):
 *  - `override`: objeto con `updateMovement(delta, input, body, onGround)` y
 *    `movementState`. Mientras exista, toma el control (impulso, embestida, trepar).
 *  - `maxAirJumps` / `airJumpVelocityFactor`: saltos extra en el aire (doble salto).
 *  - `onAirJump`: callback opcional al hacer un salto aéreo (efectos).
 *
 * Expone `state` ('idle' | 'walk' | 'jump' | 'fall' | lo que diga el override)
 * y `facing` (1 | -1) para el animador.
 */
export default class MovementComponent {
  constructor(sprite, stats) {
    this.sprite = sprite;
    this.stats = stats;
    this.state = 'idle';
    this.facing = 1;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.canCutJump = false;
    this.enabled = true;
    /** Multiplicador de velocidad horizontal (agua de la marea: TideSystem). */
    this.speedFactor = 1;
    /** Estados (veneno): se multiplica aparte para no pisar el agua/marea. */
    this.statusFactor = 1;
    /** Arrastre horizontal externo en px/s (corrientes marinas: SeaSystem). No se acumula. */
    this.drift = 0;
    this.appliedDrift = 0;

    this.override = null;
    this.maxAirJumps = 0;
    this.airJumpVelocityFactor = 1;
    this.airJumpsUsed = 0;
    this.onAirJump = null;

    sprite.body.setMaxVelocityY(PHYSICS.MAX_FALL_SPEED);
  }

  /** Cambia los stats (al cambiar de mascota). El estado de salto se conserva. */
  setStats(stats) {
    this.stats = stats;
  }

  get onGround() {
    const body = this.sprite.body;
    return body.blocked.down || body.touching.down;
  }

  update(delta, input) {
    const body = this.sprite.body;
    const onGround = this.onGround;
    if (onGround) this.airJumpsUsed = 0;

    if (this.override) {
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.canCutJump = false;
      this.override.updateMovement(delta, input, body, onGround);
      this.state = this.override?.movementState ?? this.state;
      this.appliedDrift = 0;
      return;
    }

    const dir = this.enabled ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;

    // Timers de tolerancia.
    this.coyoteTimer = onGround ? COYOTE_TIME_MS : Math.max(0, this.coyoteTimer - delta);
    if (this.enabled && input.jumpPressed) this.jumpBufferTimer = JUMP_BUFFER_MS;
    else this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);

    this.#applyHorizontal(body, dir, onGround, delta);
    this.#applyJump(body, input, onGround);
    this.#updateState(body, onGround, dir);
  }

  /** Salto inmediato con la velocidad dada (lo usan habilidades: salto desde pared). */
  launch(velocityY, sound = 'jump') {
    this.sprite.body.setVelocityY(-velocityY);
    audioCue(sound); // sólo si el salto se ejecutó
    this.canCutJump = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
  }

  #applyHorizontal(body, dir, onGround, delta) {
    const { acceleration, deceleration, airControl } = this.stats;
    const maxSpeed = this.stats.maxSpeed * this.speedFactor * this.statusFactor;
    const dt = delta / 1000;
    // `traction` < 1 sobre hielo (GlacierSystem): acelerar y frenar cuesta más.
    const control = onGround ? (this.traction ?? 1) : airControl;
    let vx = body.velocity.x - this.appliedDrift; // la corriente del cuadro anterior no cuenta como impulso

    if (dir !== 0) {
      // Si viene más rápido que su máximo (tras un impulso), frena gradualmente.
      if (Math.abs(vx) > maxSpeed && Math.sign(vx) === dir) {
        vx -= Math.sign(vx) * deceleration * control * dt;
        if (Math.abs(vx) < maxSpeed) vx = dir * maxSpeed;
      } else {
        vx = Phaser.Math.Clamp(vx + dir * acceleration * control * dt, -maxSpeed, maxSpeed);
      }
      this.facing = dir;
    } else {
      const drop = deceleration * control * dt;
      vx = Math.abs(vx) <= drop ? 0 : vx - Math.sign(vx) * drop;
    }
    body.setVelocityX(vx + this.drift);
    this.appliedDrift = this.drift;
  }

  #applyJump(body, input, onGround) {
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.launch(this.stats.jumpVelocity);
      } else if (!onGround && this.airJumpsUsed < this.maxAirJumps) {
        this.airJumpsUsed += 1;
        this.launch(this.stats.jumpVelocity * this.airJumpVelocityFactor, 'airJump');
        this.onAirJump?.();
      }
    }
    // Salto variable: cortar la subida (una vez) si se suelta el botón.
    if (this.canCutJump && !input.jumpHeld && body.velocity.y < 0) {
      body.setVelocityY(body.velocity.y * JUMP_CUT_FACTOR);
      this.canCutJump = false;
    }
    if (body.velocity.y >= 0) this.canCutJump = false;
  }

  #updateState(body, onGround, dir) {
    if (!onGround) this.state = body.velocity.y < 0 ? 'jump' : 'fall';
    else if (dir !== 0 || Math.abs(body.velocity.x) > 10) this.state = 'walk';
    else this.state = 'idle';
  }
}
