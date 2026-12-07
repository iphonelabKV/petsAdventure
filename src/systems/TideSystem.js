import { DEPTH, EVENTS, TILE_SIZE } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { audioCue } from '../core/audioCue.js';
import { tideConfig, tideState, surfaceY, immersion, tideExposure } from './TideModel.js';

/** Cada cuánto se recuerda el último suelo seco (px de mundo, ms). */
const SAFE_SAMPLE_MS = 200;
/** Distancia (tiles) a una cubeta para avisar de la marea: no se avisa lejos del agua. */
const NOTICE_TILES = 22;

/**
 * Mareas dinámicas (Mundo 3 · Nivel 7). Datos: `levelData.tide`
 *   { periodMs, transitionMs, warningMs, rangeTiles, basins: [{ id, x, w, bottomY }] }
 *
 * - La lógica (TideModel) decide la superficie de cada cubeta; acá sólo se
 *   dibuja (rectángulo translúcido + línea de espuma) y se aplica a la mascota.
 * - Sin motor de nado: dentro del agua se camina más lento por el fondo; las
 *   rutas principales pasan por encima (plataformas y muelles).
 * - Nunca hay muerte instantánea: con marea alta, 1,2 s de contacto con el agua
 *   (o 2,5 s sumergida en bajamar) cuestan 1 corazón y se vuelve al último
 *   suelo seco (`tideExposure`). El aviso llega ≥ 1,5 s antes.
 * - `reset()` reinicia el ciclo (reaparición en checkpoint).
 * El agua va detrás del HUD (otra escena) y no toca cámara ni controles.
 */
export default class TideSystem {
  constructor(scene, { levelData }) {
    this.scene = scene;
    this.cfg = tideConfig(levelData.tide);
    this.basins = levelData.tide.basins ?? [];
    this.elapsed = 0;
    this.lastPhase = 'low';
    this.warned = false;
    this.underMs = 0;
    this.safe = null;
    this.safeTimer = 0;
    this.state = tideState(0, this.cfg);
    this.visuals = this.basins.map((b) => this.#drawBasin(b));
    this.#render();
  }

  bindPet(pet) {
    this.pet = pet;
  }

  reset() {
    this.elapsed = 0;
    this.warned = false;
    this.underMs = 0;
    this.lastPhase = 'low';
  }

  get level() {
    return this.state.level;
  }

  update(delta) {
    this.elapsed += delta;
    this.state = tideState(this.elapsed, this.cfg);
    this.#notify();
    this.#render();
    this.#applyToPet(delta);
  }

  // ─── Mascota ──────────────────────────────────────────────────────────

  #applyToPet(delta) {
    const pet = this.pet;
    if (!pet?.body) return;
    const b = pet.body;
    const where = immersion({ left: b.left, right: b.right, top: b.top, bottom: b.bottom }, this.basins, this.state.level, this.cfg, TILE_SIZE);
    pet.movement.speedFactor = where === 'dry' ? 1 : this.cfg.waterSpeedFactor;
    if (where !== 'dry' && !this.wasWet) audioCue('splash');
    this.wasWet = where !== 'dry';

    this.safeTimer -= delta;
    if (where === 'dry' && pet.movement.onGround && this.safeTimer <= 0) {
      this.safe = { x: pet.x, y: pet.y };
      this.safeTimer = SAFE_SAMPLE_MS;
    }
    const exposure = tideExposure(this.underMs, where, this.state.level, delta, this.cfg);
    this.underMs = exposure.ms;
    if (exposure.hit) {
      pet.invulnerableUntil = 0;
      pet.takeDamage(1);
      if (this.safe && pet.health?.isDepleted !== true) pet.respawnAt(this.safe.x, this.safe.y);
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡La marea te arrastró a tierra firme!' });
    }
  }

  // ─── Aviso y sonido ───────────────────────────────────────────────────

  #nearWater() {
    const x = this.pet?.x ?? 0;
    return this.basins.some((b) => x > (b.x - NOTICE_TILES) * TILE_SIZE && x < (b.x + b.w + NOTICE_TILES) * TILE_SIZE);
  }

  #notify() {
    const { phase, warning } = this.state;
    if (warning && !this.warned) {
      this.warned = true;
      if (this.#nearWater()) {
        audioCue('tideWarning');
        EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡La marea va a subir!' });
        this.#waveFx();
      }
    }
    if (phase !== this.lastPhase) {
      if (phase === 'rising' && this.#nearWater()) audioCue('tideRise');
      if (phase === 'low') this.warned = false;
      this.lastPhase = phase;
    }
  }

  #waveFx() {
    const manager = this.scene.session?.enemies;
    this.basins.forEach((b) => {
      const y = surfaceY(b, 0, this.cfg, TILE_SIZE);
      manager?.playFx?.('wave', (b.x + b.w / 2) * TILE_SIZE, y, { originY: 0.8, scale: 0.35, ms: this.cfg.warningMs });
    });
  }

  // ─── Dibujo ───────────────────────────────────────────────────────────

  #drawBasin(b) {
    const x = b.x * TILE_SIZE;
    const w = b.w * TILE_SIZE;
    const water = this.scene.add.rectangle(x, 0, w, 10, 0x1f7fae, 0.5).setOrigin(0, 0).setDepth(DEPTH.PLAYER + 3);
    const foam = this.scene.add.rectangle(x, 0, w, 2, 0xbff4ff, 0.75).setOrigin(0, 0).setDepth(DEPTH.PLAYER + 3);
    return { b, water, foam, bottom: b.bottomY * TILE_SIZE };
  }

  #render() {
    const level = this.state.level;
    this.visuals.forEach((v) => {
      const y = Math.round(surfaceY(v.b, level, this.cfg, TILE_SIZE));
      v.water.setPosition(v.water.x, y).setSize(v.water.width, Math.max(1, v.bottom - y));
      v.foam.setPosition(v.foam.x, y - 1);
      // Aviso visual: la espuma titila mientras se anuncia la subida.
      v.foam.setAlpha(this.state.warning ? 0.45 + 0.4 * Math.abs(Math.sin(this.elapsed / 120)) : 0.75);
    });
  }

  destroy() {
    this.visuals.forEach((v) => { v.water.destroy(); v.foam.destroy(); });
    this.visuals = [];
    if (this.pet?.movement) this.pet.movement.speedFactor = 1;
  }
}
