import { TILE_SIZE, DEPTH, EVENTS } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { audioCue } from '../core/audioCue.js';
import { ART_SCALE, LEVEL_THEMES, hasArt, addArtImage, objectArt } from '../data/art/artAssets.js';
import { burst } from '../factories/EffectFactory.js';
import {
  crystalDamage, crystalHp, stepFragile, standsOn, tractionAt, stepPush,
} from './glacierRules.js';

/** Pausa entre avisos de "hace falta la fuerza de Alma". */
const HINT_COOLDOWN_MS = 3000;

/**
 * Montañas de Cristal (Mundo 4 · Nivel 10). Datos: `levelData.glacier`.
 * Las reglas están en glacierRules.js (puro); acá se dibujan y se aplican.
 *
 *   glacier: {
 *     ice:         [{ x, y, w }]                      superficie resbaladiza (fila sólida y)
 *     crystals:    [{ id, x, y, w, h, hp, alma }]     bloques que se rompen a golpes
 *     fragile:     [{ id, x, y, w, respawnMs }]       piso que se quiebra y vuelve
 *     heavyBlocks: [{ id, x, y, w, h, toX }]          sólo Alma los empuja (hasta toX)
 *     heavyPlates: [{ id, x, y, w, gates }]           Alma o un bloque pesado las hunden
 *   }
 * Cristales rotos, bloques movidos y placas hundidas quedan en el intento
 * (LevelRunState.activated), así un reinicio desde checkpoint los conserva.
 * El martillo de Alma y su martillo sísmico entran por `strike()`.
 */
export default class GlacierSystem {
  constructor(scene, { level, levelData, runState, mechanisms, canUseStrength = () => false }) {
    this.scene = scene;
    this.level = level;
    this.run = runState;
    this.mechanisms = mechanisms;
    this.canUseStrength = canUseStrength;
    this.theme = levelData.artTheme;
    const g = levelData.glacier ?? {};
    this.iceSpans = (g.ice ?? []).map((z) => ({ x0: z.x * TILE_SIZE, x1: (z.x + z.w) * TILE_SIZE, top: z.y * TILE_SIZE }));
    this.crystals = (g.crystals ?? []).filter((c) => !this.run.activated.has(`crystal:${c.id}`)).map((c) => this.#addCrystal(c));
    this.fragile = (g.fragile ?? []).map((f) => this.#addFragile(f));
    this.plates = (g.heavyPlates ?? []).map((p) => this.#addPlate(p));
    this.blocks = (g.heavyBlocks ?? []).map((b) => this.#addBlock(b));
    this.bodies = [];
    this.hintAt = -Infinity;
  }

  bindPet(pet) {
    this.pet = pet;
  }

  /** Otros cuerpos afectados por el hielo (compañero autónomo). */
  addBody(sprite) {
    if (sprite && !this.bodies.includes(sprite)) this.bodies.push(sprite);
  }

  removeBody(sprite) {
    if (sprite?.movement) sprite.movement.traction = 1;
    this.bodies = this.bodies.filter((b) => b !== sprite);
  }

  update(delta, input) {
    const dt = delta;
    [this.pet, ...this.bodies].forEach((s) => {
      if (s?.movement && s.body) s.movement.traction = tractionAt(this.#feet(s), this.iceSpans);
    });
    if (!this.pet) return;
    this.fragile.forEach((f) => this.#updateFragile(f, dt));
    this.blocks.forEach((b) => this.#updateBlock(b, input, dt));
    this.plates.forEach((p) => this.#updatePlate(p));
  }

  /**
   * Golpe sobre un rectángulo (arma cuerpo a cuerpo, martillo sísmico o
   * impacto descendente). `tryHit(obj)` evita dañar dos veces con un golpe.
   * `fromAbove`: el impacto descendente rompe el piso frágil que pisa.
   */
  strike(rect, weapon, tryHit = () => true, { fromAbove = false } = {}) {
    let hits = 0;
    this.crystals.forEach((c) => {
      if (c.broken || !overlaps(rect, c.sprite.getBounds())) return;
      if (!tryHit(c.sprite)) return;
      const dmg = crystalDamage(c.def, weapon);
      if (dmg <= 0) {
        burst(this.scene, rect.centerX, rect.centerY, 0xb8c8e8, 3);
        audioCue('shieldBlock');
        this.#hint('Cristal reforzado: sólo el martillo de Alma lo quiebra');
        return;
      }
      c.hp -= dmg;
      hits += 1;
      if (c.hp <= 0) this.#breakCrystal(c);
      else {
        audioCue('crystalHit');
        this.scene.tweens.add({ targets: c.sprite, x: c.sprite.x + 1, duration: 40, yoyo: true, repeat: 1 });
        burst(this.scene, c.sprite.x + c.sprite.width / 2, c.sprite.y + c.sprite.height / 2, 0xc8b8ff, 5);
      }
    });
    if (fromAbove) {
      this.fragile.forEach((f) => {
        if (f.state.phase === 'broken' || !overlaps(rect, f.sprite.getBounds())) return;
        this.#breakFragile(f);
        hits += 1;
      });
      this.plates.forEach((p) => {
        if (!p.pressed && overlaps(rect, p.zone)) this.#pressPlate(p);
      });
    }
    return hits;
  }

  /** Reaparición: el piso frágil vuelve entero. */
  reset() {
    this.fragile.forEach((f) => this.#restoreFragile(f));
  }

  destroy() {
    [this.pet, ...this.bodies].forEach((s) => { if (s?.movement) s.movement.traction = 1; });
  }

  // ─── Construcción ─────────────────────────────────────────────────────

  #tile(style, x, y, w, h) {
    const key = LEVEL_THEMES[this.theme]?.tiles?.[style];
    const useArt = key && hasArt(this.scene, key);
    const ts = this.scene.add.tileSprite(x * TILE_SIZE, y * TILE_SIZE, w * TILE_SIZE, h * TILE_SIZE, useArt ? key : 'tile-stone')
      .setOrigin(0).setDepth(DEPTH.PLATFORMS);
    if (useArt) {
      ts.setTileScale(ART_SCALE);
      ts.setTilePosition((x * TILE_SIZE) / ART_SCALE, 0);
    }
    this.level.solids.add(ts);
    return ts;
  }

  #addCrystal(c) {
    const sprite = this.#tile('crystal', c.x, c.y, c.w ?? 1, c.h ?? 2);
    sprite.setData('kind', 'crystal');
    if (c.alma) sprite.setTint(0xd8b0ff);
    // Racimo de cristal encima (sólo visual).
    const art = objectArt(this.scene, this.theme, c.alma ? 'crystalReinforced' : 'crystalCluster');
    const deco = art && hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, (c.x + (c.w ?? 1) / 2) * TILE_SIZE, (c.y + (c.h ?? 2)) * TILE_SIZE + 1, art).setDepth(DEPTH.PLATFORMS + 1)
      : null;
    return { def: c, sprite, deco, hp: crystalHp(c), broken: false };
  }

  #breakCrystal(c) {
    c.broken = true;
    this.run.activated.add(`crystal:${c.def.id}`);
    const { centerX, centerY } = c.sprite.getBounds();
    burst(this.scene, centerX, centerY, 0xd8c8ff, 18);
    this.#fx('crystalBreak', centerX, c.sprite.y + c.sprite.height, 0.35);
    this.scene.cameras.main.shake(110, 0.005);
    audioCue('crystalBreak');
    c.sprite.destroy();
    c.deco?.destroy();
    if (c.def.secret) EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡El martillo abrió un paso oculto!' });
  }

  #addFragile(f) {
    const sprite = this.#tile('ice', f.x, f.y, f.w, 1);
    sprite.setData('kind', 'fragile').setTint(0xcfe6ff);
    const crack = this.scene.add.graphics().setDepth(DEPTH.PLATFORMS + 1);
    crack.lineStyle(1, 0x5a7ab8, 0.9);
    for (let i = 0; i < f.w; i++) {
      const x0 = (f.x + i) * TILE_SIZE;
      const y0 = f.y * TILE_SIZE;
      crack.lineBetween(x0 + 3, y0 + 2, x0 + 8, y0 + 7).lineBetween(x0 + 8, y0 + 7, x0 + 13, y0 + 3);
    }
    return {
      def: f, sprite, crack, state: { phase: 'solid', t: 0 },
      span: { x0: f.x * TILE_SIZE - 4, x1: (f.x + f.w) * TILE_SIZE + 4, top: f.y * TILE_SIZE },
    };
  }

  #updateFragile(f, dt) {
    const standing = [this.pet, ...this.bodies].some((s) => s?.body && standsOn(this.#feet(s), f.span));
    const blocked = this.pet && overlaps(this.pet.body, f.sprite.getBounds());
    const before = f.state.phase;
    f.state = stepFragile(f.state, { standing, dt, blocked, respawnMs: f.def.respawnMs });
    if (before === f.state.phase) return;
    if (f.state.phase === 'cracking') {
      audioCue('iceCrack');
      f.shake = this.scene.tweens.add({ targets: [f.sprite, f.crack], x: '+=1', duration: 50, yoyo: true, repeat: -1 });
    } else if (f.state.phase === 'broken') this.#breakFragile(f);
    else if (f.state.phase === 'solid') this.#restoreFragile(f);
  }

  #breakFragile(f) {
    f.state = { phase: 'broken', t: 0 };
    f.shake?.stop();
    f.shake = null;
    f.sprite.body.enable = false;
    f.sprite.setAlpha(0.12);
    f.crack.setAlpha(0);
    const b = f.sprite.getBounds();
    burst(this.scene, b.centerX, b.centerY, 0xcfe6ff, 10);
    audioCue('breakWall');
  }

  #restoreFragile(f) {
    f.shake?.stop();
    f.shake = null;
    f.state = { phase: 'solid', t: 0 };
    f.sprite.setPosition(f.def.x * TILE_SIZE, f.def.y * TILE_SIZE).setAlpha(1);
    f.crack.setPosition(0, 0).setAlpha(1);
    f.sprite.body.enable = true;
    f.sprite.body.updateFromGameObject();
  }

  #addPlate(p) {
    const x = (p.x + (p.w ?? 2) / 2) * TILE_SIZE;
    const feetY = (p.y + 1) * TILE_SIZE;
    const art = objectArt(this.scene, this.theme, 'heavyPlate');
    const sprite = art && hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, x, feetY + 2, art).setDepth(DEPTH.DECOR)
      : this.scene.add.rectangle(x, feetY, (p.w ?? 2) * TILE_SIZE, 4, 0x8a8fa8).setOrigin(0.5, 1).setDepth(DEPTH.DECOR);
    const plate = {
      def: p, sprite, pressed: false,
      zone: { x: p.x * TILE_SIZE, y: feetY - 6, width: (p.w ?? 2) * TILE_SIZE, height: 10, right: (p.x + (p.w ?? 2)) * TILE_SIZE, bottom: feetY + 4 },
      span: { x0: p.x * TILE_SIZE, x1: (p.x + (p.w ?? 2)) * TILE_SIZE, top: feetY },
    };
    if (this.run.activated.has(`heavyPlate:${p.id}`)) this.#pressPlate(plate, { silent: true });
    return plate;
  }

  #updatePlate(p) {
    if (p.pressed) return;
    if (!standsOn(this.#feet(this.pet), p.span)) return;
    if (this.canUseStrength(this.pet)) this.#pressPlate(p);
    else this.#hint('Placa pesada: hace falta la fuerza ancestral de Alma');
  }

  #pressPlate(p, { silent = false } = {}) {
    if (p.pressed) return;
    p.pressed = true;
    this.run.activated.add(`heavyPlate:${p.def.id}`);
    const art = objectArt(this.scene, this.theme, 'heavyPlateOn');
    if (art && p.sprite.setFrame && hasArt(this.scene, art.atlas, art.frame)) p.sprite.setFrame(art.frame);
    else p.sprite.setTint?.(0x8ef0ff);
    this.mechanisms.openGates(p.def.gates ?? [], { silent });
    if (!silent) {
      audioCue('heavyPlate');
      this.scene.cameras.main.shake(140, 0.006);
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡La fuerza ancestral hunde la placa!' });
    }
  }

  #addBlock(b) {
    const moved = this.run.activated.has(`heavy:${b.id}`);
    const x = moved ? b.toX : b.x;
    const sprite = this.#tile('crystalrock', x, b.y, b.w ?? 2, b.h ?? 2);
    sprite.setData('kind', 'heavy').setTint(0xb8c0d8);
    const art = objectArt(this.scene, this.theme, 'heavyBlock');
    const deco = art && hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, sprite.x + sprite.width / 2, sprite.y + sprite.height + 1, art).setDepth(DEPTH.PLATFORMS + 1)
      : null;
    return { def: b, sprite, deco, held: 0, moving: false, done: moved };
  }

  #updateBlock(b, input, dt) {
    if (b.done || b.moving) return;
    const pet = this.pet;
    const dir = Math.sign(b.def.toX - b.def.x);
    const box = b.sprite.getBounds();
    const touching = Math.abs(pet.body.bottom - box.bottom) <= 6
      && (dir > 0 ? Math.abs(pet.body.right - box.left) <= 2 : Math.abs(pet.body.left - box.right) <= 2);
    const pressing = touching && ((input?.right ? 1 : 0) - (input?.left ? 1 : 0)) === dir;
    const strong = this.canUseStrength(pet);
    if (pressing && !strong) this.#hint('Bloque pesado: sólo la fuerza ancestral de Alma lo mueve');
    const step = stepPush(b.held, { strong, pressing, towardTarget: true, dt });
    b.held = step.held;
    if (step.ready) this.#slide(b);
  }

  #slide(b) {
    b.moving = true;
    audioCue('heavyPush');
    const toPx = b.def.toX * TILE_SIZE;
    const offset = b.deco ? b.deco.x - b.sprite.x : 0;
    this.scene.tweens.add({
      targets: b.sprite, x: toPx, duration: Math.abs(toPx - b.sprite.x) * 12, ease: 'Sine.easeInOut',
      onUpdate: () => {
        b.sprite.body.updateFromGameObject();
        b.deco?.setX(b.sprite.x + offset);
      },
      onComplete: () => {
        b.moving = false;
        b.done = true;
        this.run.activated.add(`heavy:${b.def.id}`);
        this.scene.cameras.main.shake(120, 0.005);
        // ¿Quedó sobre una placa pesada? La hunde.
        const box = b.sprite.getBounds();
        this.plates.forEach((p) => { if (!p.pressed && overlaps(box, p.zone)) this.#pressPlate(p); });
      },
    });
  }

  // ─── Utilidades ───────────────────────────────────────────────────────

  #feet(s) {
    const body = s.body;
    return { x: body.center.x, bottom: body.bottom, onGround: body.blocked.down || body.touching.down };
  }

  #fx(id, x, y, scale) {
    this.scene.session?.enemies?.playFx?.(id, x, y, { scale, originY: 1 });
  }

  #hint(message) {
    const now = this.scene.time.now;
    if (now - this.hintAt < HINT_COOLDOWN_MS) return;
    this.hintAt = now;
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message });
  }
}

function overlaps(a, b) {
  const ax = a.x ?? a.left; const ay = a.y ?? a.top;
  const bx = b.x ?? b.left; const by = b.y ?? b.top;
  return ax < bx + b.width && ax + a.width > bx && ay < by + b.height && ay + a.height > by;
}
