import { DEPTH, EVENTS, TILE_SIZE } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { audioCue } from '../core/audioCue.js';
import { objectArt, hasArt, addArtImage } from '../data/art/artAssets.js';
import { TRACKER, selectAnchor, hookVelocity, hookShouldEnd } from './tracker.js';

/** Cada cuánto se recalcula el ancla apuntada (ms). */
const AIM_EVERY_MS = 100;
/** Paso del muestreo de línea de visión (px). */
const SIGHT_STEP = 4;

/**
 * Gancho de Zulu (paquete 07). Contextual: con K, si hay un ancla marcada a
 * ≤ 6 tiles hacia donde mira y con línea de visión, Zulu se impulsa hacia
 * ella; si no, K dispara la flecha de tracción (WeaponController).
 *
 * - Tracción controlada (movement.override), sin física de cuerda: velocidad
 *   constante hacia un punto bajo el ancla, con colisión normal (no atraviesa
 *   suelos ni paredes: si queda bloqueada, termina).
 * - Máx. 1,2 s; enfriamiento 1,5 s. Se cancela con daño, cambio de mascota,
 *   pausa o si el ancla deja de estar al alcance. Siempre devuelve gravedad y
 *   control.
 * - Indicador: mientras Zulu puede usarlo, el ancla elegida brilla antes de
 *   activar.
 * Datos: `levelData.anchors: [{ id, x, y }]` (tiles; y = fila del ancla).
 */
export default class GrappleController {
  constructor({ scene, pet, level, anchors = [], theme }) {
    this.scene = scene;
    this.pet = pet;
    this.level = level;
    this.anchors = anchors.map((a) => ({ ...a, px: (a.x + 0.5) * TILE_SIZE, py: (a.y + 0.5) * TILE_SIZE }));
    this.running = false;
    this.cooldownUntil = 0;
    this.aimTimer = 0;
    this.target = null;
    this.sprites = this.anchors.map((a) => this.#drawAnchor(a, theme));
    this.rope = scene.add.graphics().setDepth(DEPTH.PLAYER - 1);
    this.marker = scene.add.circle(0, 0, 7).setStrokeStyle(1, 0x9ffcff, 0.9).setDepth(DEPTH.PLAYER + 2).setVisible(false);
    scene.tweens.add({ targets: this.marker, scale: 1.3, duration: 360, yoyo: true, repeat: -1 });
  }

  get available() {
    return this.anchors.length > 0;
  }

  /** Ancla apuntada ahora (o null). */
  aim() {
    const pet = this.pet;
    const pos = { x: pet.x, y: pet.y - 8, facing: pet.movement.facing };
    const list = this.anchors.map((a) => ({ id: a.id, x: a.px, y: a.py, ref: a }));
    const found = selectAnchor(pos, list, (x0, y0, x1, y1) => this.#lineOfSight(x0, y0, x1, y1));
    return found?.ref ?? null;
  }

  /** Indicador del ancla (sólo si la mascota activa puede usar el gancho). */
  update(delta, enabled) {
    if (this.running) {
      this.#drawRope();
      return;
    }
    this.aimTimer -= delta;
    if (this.aimTimer <= 0) {
      this.aimTimer = AIM_EVERY_MS;
      this.target = enabled && this.available ? this.aim() : null;
    }
    this.marker.setVisible(Boolean(this.target));
    if (this.target) this.marker.setPosition(this.target.px, this.target.py);
  }

  /** K con un ancla apuntada: true si el gancho arrancó (no se dispara la flecha). */
  tryStart(now = this.scene.time.now) {
    if (this.running || !this.available) return false;
    const anchor = this.aim();
    if (!anchor) return false;
    if (now < this.cooldownUntil) {
      audioCue('hookDenied');
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: 'El gancho se está recargando' });
      return true; // no dispara la flecha por error al lado de un ancla
    }
    this.anchor = anchor;
    this.running = true;
    this.elapsed = 0;
    this.ignoreBlockedFrames = 1;
    const body = this.pet.body;
    body.setAllowGravity(false);
    this.pet.movement.override = this;
    this.marker.setVisible(false);
    audioCue('hook');
    this.scene.session?.enemies?.playFx?.('hook', anchor.px, anchor.py, { scale: 0.3 });
    return true;
  }

  /** MovementComponent: tracción hacia el ancla. */
  updateMovement(delta, input, body) {
    this.elapsed += delta;
    // Termina con el centro de la mascota algo por encima del ancla: los pies quedan a la altura de la repisa.
    const goal = { x: this.anchor.px, y: this.anchor.py - 6 };
    const from = { x: this.pet.x, y: this.pet.y - 8 };
    const { vx, vy, distance } = hookVelocity(from, goal);
    const b = body.blocked;
    const blocked = this.ignoreBlockedFrames-- <= 0
      && ((vx > 0 && b.right) || (vx < 0 && b.left) || (vy < 0 && b.up));
    const lost = distance > TRACKER.hook.rangeTiles * TILE_SIZE * 1.5;
    if (hookShouldEnd({ elapsedMs: this.elapsed, distance, blocked }) || lost) {
      this.cancel({ arrived: distance <= TRACKER.hook.arriveDistance });
      return;
    }
    body.setVelocity(vx, vy);
  }

  get movementState() {
    return 'jump';
  }

  /** Termina (o cancela) el gancho y devuelve gravedad y control. */
  cancel({ arrived = false } = {}) {
    if (!this.running) return;
    this.running = false;
    this.cooldownUntil = this.scene.time.now + TRACKER.hook.cooldownMs;
    this.rope.clear();
    const pet = this.pet;
    if (!pet.body) return;
    pet.body.setAllowGravity(true);
    // Al llegar, un pequeño impulso hacia arriba para subir a la repisa.
    const dir = Math.sign(this.anchor.px - pet.x) || pet.movement.facing;
    pet.body.setVelocity(dir * pet.movement.stats.maxSpeed * 0.6, arrived ? -170 : Math.min(pet.body.velocity.y, 0) * 0.3);
    if (pet.movement.override === this) pet.movement.override = null;
  }

  destroy() {
    this.cancel();
    this.sprites.forEach((s) => s?.destroy());
    this.rope.destroy();
    this.marker.destroy();
  }

  // ─── Interno ──────────────────────────────────────────────────────────

  #lineOfSight(x0, y0, x1, y1) {
    const solids = this.level.solids.getChildren().filter((s) => s.body?.enable);
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / SIGHT_STEP);
    for (let i = 1; i < n - 1; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      for (const s of solids) {
        const b = s.body;
        if (x > b.left && x < b.right && y > b.top && y < b.bottom) return false;
      }
    }
    return true;
  }

  #drawRope() {
    if (!this.anchor) return;
    this.rope.clear().lineStyle(1, 0xe8d6a8, 0.9).lineBetween(this.pet.x, this.pet.y - 8, this.anchor.px, this.anchor.py);
  }

  #drawAnchor(a, theme) {
    const art = objectArt(this.scene, theme, 'anchor');
    if (art && hasArt(this.scene, art.atlas, art.frame)) return addArtImage(this.scene, a.px, a.py, art).setDepth(DEPTH.DECOR);
    return this.scene.add.circle(a.px, a.py, 4, 0x9a8a6a).setStrokeStyle(1, 0xffe8a8).setDepth(DEPTH.DECOR);
  }
}
