import { DEPTH, EVENTS, PHYSICS, TILE_SIZE } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { audioCue } from '../core/audioCue.js';
import { fxAnimKey } from '../core/AnimationRegistry.js';
import { ART_SCALE, FX_ANIMATIONS } from '../data/art/artAssets.js';
import { SEA_DEFAULTS, waterAt, currentState, driftAt, inZone } from './SeaModel.js';

/** Distancia (tiles) a una corriente para avisar de que se activa. */
const NOTICE_TILES = 14;

/**
 * Mar profundo (Mundo 3 · Nivel 8). Datos: `levelData.sea` { water, currents }.
 * La lógica está en SeaModel (puro); acá sólo se dibuja y se aplica.
 *
 *  - Agua: gravedad reducida por zona (sin nado). Se decide por posición cada
 *    cuadro, así salir del agua, reaparecer o cambiar de mascota la restauran.
 *  - Corrientes: arrastre lateral con tope (`MovementComponent.drift`), aviso
 *    visual y sonoro antes de activarse; los refugios son zonas sin corriente.
 * Afecta a la mascota del jugador y al compañero (si existe). No toca cámara,
 * HUD ni controles.
 */
export default class SeaSystem {
  constructor(scene, { levelData }) {
    this.scene = scene;
    this.sea = levelData.sea;
    this.cfg = { ...SEA_DEFAULTS, ...(this.sea.config ?? {}) };
    this.elapsed = 0;
    this.bodies = [];
    this.phases = new Map();
    this.water = (this.sea.water ?? []).map((z) => this.#drawWater(z));
    this.currents = (this.sea.currents ?? []).map((c) => this.#drawCurrent(c));
  }

  bindPet(pet) {
    this.pet = pet;
  }

  /** Otros cuerpos afectados (compañero autónomo). */
  addBody(sprite) {
    if (sprite && !this.bodies.includes(sprite)) this.bodies.push(sprite);
  }

  removeBody(sprite) {
    this.#restore(sprite);
    this.bodies = this.bodies.filter((b) => b !== sprite);
  }

  /** Reaparición: el ciclo de corrientes vuelve a empezar en calma. */
  reset() {
    this.elapsed = 0;
    this.phases.clear();
  }

  update(delta) {
    this.elapsed += delta;
    this.#notify();
    this.#renderCurrents();
    [this.pet, ...this.bodies].forEach((s) => this.#apply(s));
  }

  // ─── Aplicación ───────────────────────────────────────────────────────

  #apply(sprite) {
    const body = sprite?.body;
    if (!body || !sprite.movement) return;
    const zone = waterAt(this.sea, sprite.x, sprite.y - 4, TILE_SIZE);
    if (zone) {
      const g = zone.gravity ?? this.cfg.waterGravity;
      body.setGravityY(PHYSICS.GRAVITY_Y * (g - 1));
      body.setMaxVelocityY(zone.maxFall ?? this.cfg.waterMaxFall);
    } else {
      this.#restore(sprite);
    }
    sprite.inWater = Boolean(zone);
    sprite.movement.drift = driftAt(this.sea, sprite.x, sprite.y - 4, this.elapsed, this.cfg, TILE_SIZE);
  }

  #restore(sprite) {
    const body = sprite?.body;
    if (!body) return;
    if (body.gravity.y !== 0) body.setGravityY(0);
    if (body.maxVelocity.y !== PHYSICS.MAX_FALL_SPEED) body.setMaxVelocityY(PHYSICS.MAX_FALL_SPEED);
    if (sprite.movement) sprite.movement.drift = 0;
    sprite.inWater = false;
  }

  // ─── Aviso ────────────────────────────────────────────────────────────

  #notify() {
    (this.sea.currents ?? []).forEach((c) => {
      const { phase } = currentState(c, this.elapsed, this.cfg);
      if (this.phases.get(c.id) === phase) return;
      this.phases.set(c.id, phase);
      if (phase !== 'warning' || !this.#near(c)) return;
      audioCue('currentWarning');
      if (inZone(c, this.pet.x, this.pet.y - 4, TILE_SIZE) || this.#near(c, 3)) {
        EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡Se acerca una corriente! Buscá refugio' });
      }
    });
  }

  #near(c, tiles = NOTICE_TILES) {
    const x = this.pet?.x ?? -1e9;
    return x > (c.x - tiles) * TILE_SIZE && x < (c.x + c.w + tiles) * TILE_SIZE;
  }

  // ─── Dibujo ───────────────────────────────────────────────────────────

  #drawWater(z) {
    const x = z.x * TILE_SIZE;
    const y = z.y * TILE_SIZE;
    return this.scene.add.rectangle(x, y, z.w * TILE_SIZE, z.h * TILE_SIZE, 0x1a6fa8, 0.16)
      .setOrigin(0, 0).setDepth(DEPTH.PLAYER + 3);
  }

  #drawCurrent(c) {
    const fx = FX_ANIMATIONS.seaCurrent;
    const art = fx && this.scene.anims.exists(fxAnimKey('seaCurrent'));
    const sprites = [];
    const step = 4;
    for (let tx = c.x + 1; tx < c.x + c.w - 1; tx += step) {
      const px = tx * TILE_SIZE;
      const py = (c.y + c.h / 2) * TILE_SIZE;
      const s = art
        ? this.scene.add.sprite(px, py, fx.atlas, `${fx.prefix}0`).setScale(ART_SCALE * 0.22).play(fxAnimKey('seaCurrent'))
        : this.scene.add.rectangle(px, py, 14, 2, 0x9ffcff, 0.8);
      s.setDepth(DEPTH.DECOR + 1).setAlpha(0).setFlipX?.((c.dir ?? 1) < 0);
      sprites.push(s);
    }
    return { c, sprites };
  }

  #renderCurrents() {
    this.currents.forEach(({ c, sprites }) => {
      const { phase, strength } = currentState(c, this.elapsed, this.cfg);
      const blink = 0.35 + 0.35 * Math.abs(Math.sin(this.elapsed / 110));
      const alpha = phase === 'active' ? 0.25 + 0.6 * strength : phase === 'warning' ? blink : 0.08;
      sprites.forEach((s) => s.setAlpha(alpha));
    });
  }

  destroy() {
    [this.pet, ...this.bodies].forEach((s) => this.#restore(s));
    this.water.forEach((w) => w.destroy());
    this.currents.forEach(({ sprites }) => sprites.forEach((s) => s.destroy()));
    this.water = [];
    this.currents = [];
  }
}
