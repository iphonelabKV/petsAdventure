import { TILE_SIZE, DEPTH } from '../core/constants.js';
import { FX_ANIMATIONS } from '../data/art/artAssets.js';
import { fxAnimKey } from '../core/AnimationRegistry.js';
import { audioCue } from '../core/audioCue.js';
import { currentState, STORM_DEFAULTS } from './StormModel.js';

export { STORM_DEFAULTS };

/**
 * Tormenta del faro (nivel 9): peligros fijos con ciclo calma → aviso → golpe,
 * calculado con `currentState` (systems/SeaModel.js, puro y probado).
 *
 *   levelData.storm = { strikes: [{ id, kind: 'lightning'|'wave', x, y, w, h, offsetMs?, periodMs? }] }
 *
 *  - lightning: columna (x, w en tiles) sobre el suelo `y`; aviso titilante en
 *    el piso (no depende sólo del color) y rayo.
 *  - wave: ola baja (h tiles, ≤ 2) que barre la franja: se salta o se espera
 *    sobre una roca.
 * Daña sólo mientras golpea (con la invulnerabilidad normal de la mascota).
 * El aviso dura ≥ 1,1 s y siempre hay huecos sin golpe entre dos peligros.
 */
export default class StormSystem {
  constructor(scene, { levelData, onHit }) {
    this.scene = scene;
    this.onHit = onHit;
    this.elapsed = 0;
    this.strikes = (levelData.storm?.strikes ?? []).map((def) => this.#create(def));
  }

  bindPet(pet) {
    this.pet = pet;
  }

  #create(def) {
    const kind = def.kind ?? 'lightning';
    const h = (def.h ?? (kind === 'wave' ? 2 : 6)) * TILE_SIZE;
    const rect = { x: def.x * TILE_SIZE, w: def.w * TILE_SIZE, bottom: (def.y + 1) * TILE_SIZE, h };
    const cx = rect.x + rect.w / 2;
    const mark = this.scene.add.rectangle(cx, rect.bottom - 1, rect.w, 2, kind === 'wave' ? 0xbff4ff : 0xffe08a, 0.9)
      .setDepth(DEPTH.PLAYER + 1).setVisible(false);
    return { def, kind, rect, cx, mark, fx: null, phase: 'calm' };
  }

  update(delta) {
    this.elapsed += delta;
    const now = this.scene.time.now;
    this.strikes.forEach((s) => {
      const { phase } = currentState({ ...STORM_DEFAULTS, ...s.def }, this.elapsed, STORM_DEFAULTS);
      if (phase !== s.phase) this.#enter(s, phase);
      if (phase === 'warning') s.mark.setAlpha(0.35 + 0.6 * Math.abs(Math.sin(this.elapsed / 90)));
      if (phase === 'active' && this.pet?.body && this.#touches(s)) this.onHit?.({ x: s.cx, config: { damage: 1 } }, now);
    });
  }

  #touches(s) {
    const b = this.pet.body;
    return b.right > s.rect.x && b.left < s.rect.x + s.rect.w && b.bottom > s.rect.bottom - s.rect.h && b.top < s.rect.bottom;
  }

  #enter(s, phase) {
    s.phase = phase;
    s.fx?.destroy();
    s.fx = null;
    s.mark.setVisible(phase === 'warning');
    const onScreen = this.scene.cameras.main.worldView.contains(s.cx, s.rect.bottom - 8);
    if (phase === 'warning') {
      s.fx = this.#fx('stormWarning', s.cx, s.rect.bottom + 5, { w: s.rect.w + 12, h: 12 });
      if (onScreen) audioCue('stormWarning');
    } else if (phase === 'active') {
      s.fx = s.kind === 'wave'
        ? this.#fx('tidalWave', s.cx, s.rect.bottom, { w: s.rect.w * 1.1, h: s.rect.h * 1.25 })
        : this.#fx('lightning', s.cx, s.rect.bottom, { w: Math.max(s.rect.w, 28), h: s.rect.h * 1.1 });
      if (!s.fx) s.fx = this.scene.add.rectangle(s.cx, s.rect.bottom - s.rect.h / 2, s.rect.w, s.rect.h, s.kind === 'wave' ? 0x8ef0ff : 0xfff1b0, 0.6).setDepth(DEPTH.PLAYER + 1);
      if (onScreen) audioCue(s.kind === 'wave' ? 'splash' : 'lightning');
    }
  }

  /** Efecto cuya parte visible (`box` del cuadro) ocupa w × h px apoyada en `bottom`. */
  #fx(id, x, bottom, { w, h }) {
    const fx = FX_ANIMATIONS[id];
    if (!fx || !this.scene.anims.exists(fxAnimKey(id))) return null;
    const [x0, y0, x1, y1] = fx.box ?? [0, 0, 128, 128];
    const sprite = this.scene.add.sprite(x, bottom, fx.atlas, `${fx.prefix}0`);
    const fw = sprite.frame.realWidth;
    const fh = sprite.frame.realHeight;
    return sprite.setOrigin((x0 + x1) / 2 / fw, y1 / fh)
      .setScale(w / (x1 - x0), h / (y1 - y0)).setDepth(DEPTH.PLAYER + 1).play(fxAnimKey(id));
  }

  /** Reaparición: el ciclo vuelve a la calma. */
  reset() {
    this.elapsed = 0;
    this.strikes.forEach((s) => this.#enter(s, 'calm'));
  }

  destroy() {
    this.strikes.forEach((s) => {
      s.fx?.destroy();
      s.mark.destroy();
    });
    this.strikes = [];
  }
}
