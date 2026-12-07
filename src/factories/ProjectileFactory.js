import Phaser from 'phaser';
import { DEPTH } from '../core/constants.js';
import { PROJECTILES } from '../data/enemies/enemyTypes.js';
import { ATLASES, ART_SCALE } from '../data/art/artAssets.js';
import { burst } from './EffectFactory.js';

/**
 * Factory de proyectiles con Object Pool (sobre el grupo de física de Phaser):
 * un proyectil que impacta o vence se desactiva y oculta (`disableBody`) y el
 * próximo disparo lo reutiliza con `group.get()`, en vez de destruirlo.
 *
 * Datos: data/enemies/enemyTypes.js → PROJECTILES (clod, feather, seed…).
 * Con arte (`def.art` en el atlas de objetos del nivel 2) usa ese cuadro;
 * si no, una textura placeholder generada `projectile-<id>`.
 */
export default class ProjectileFactory {
  constructor(scene, { maxSize = 48 } = {}) {
    this.scene = scene;
    this.group = scene.physics.add.group({ allowGravity: false, maxSize });
    ProjectileFactory.ensureTextures(scene);
  }

  /** Proyectiles activos. */
  get active() {
    return this.group.getChildren().filter((p) => p.active);
  }

  spawn(kind, x, y, vx, vy) {
    const def = PROJECTILES[kind] ?? PROJECTILES.clod;
    const atlas = def.atlas ?? ATLASES.L2_OBJECTS.key;
    const useArt = Boolean(def.art && this.scene.textures.get(atlas)?.has(def.art));
    const p = this.group.get(x, y);
    if (!p) return null; // pool lleno: se pierde este disparo (no debería pasar)
    this.scene.tweens.killTweensOf(p);
    if (useArt) p.setTexture(atlas, def.art);
    else p.setTexture(`projectile-${def.id}`);
    p.enableBody(true, x, y, true, true);
    p.setDepth(DEPTH.PLAYER + 1).setAngle(0).setAlpha(1).clearTint();
    p.body.setAllowGravity(def.gravity);
    if (useArt) {
      const scale = def.displayHeight / p.frame.height;
      p.setScale(scale);
      const r = def.size / 2 / scale;
      p.body.setCircle(r, p.frame.width / 2 - r, p.frame.height / 2 - r);
    } else {
      p.setScale(1);
      p.body.setCircle(def.size / 2);
    }
    p.setData({ reflected: false, spin: useArt, burst: useArt && !def.atlas ? 'seed_burst' : null, expires: this.scene.time.now + def.lifeMs });
    p.setVelocity(vx, vy);
    if (!def.gravity && !useArt) this.scene.tweens.add({ targets: p, angle: 360, duration: 900, repeat: -1 });
    return p;
  }

  /** Avanza: vence los que pasaron su tiempo y orienta los que giran. */
  update(now) {
    this.active.forEach((p) => {
      if (now > p.getData('expires')) this.pop(p);
      else if (p.getData('spin')) p.rotation = Math.atan2(p.body.velocity.y, p.body.velocity.x);
    });
  }

  /** Impacto: efecto y devolución al pool. */
  pop(p) {
    if (!p.active) return;
    const fx = p.getData('burst');
    const atlas = ATLASES.L2_OBJECTS.key;
    if (fx && this.scene.textures.get(atlas)?.has(fx)) {
      const img = this.scene.add.image(p.x, p.y, atlas, fx).setScale(ART_SCALE * 0.6).setDepth(DEPTH.PLAYER + 1);
      this.scene.tweens.add({ targets: img, alpha: 0, scale: ART_SCALE * 0.8, duration: 300, onComplete: () => img.destroy() });
    } else {
      burst(this.scene, p.x, p.y, 0x8a6038, 5);
    }
    this.scene.tweens.killTweensOf(p);
    p.disableBody(true, true);
  }

  popAll() {
    this.active.forEach((p) => this.pop(p));
  }

  /** Texturas placeholder (círculos) para proyectiles sin arte. */
  static ensureTextures(scene) {
    Object.values(PROJECTILES).forEach((def) => {
      const key = `projectile-${def.id}`;
      if (scene.textures.exists(key)) return;
      const s = def.size;
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0x1a1008).fillCircle(s / 2, s / 2, s / 2);
      g.fillStyle(def.color).fillCircle(s / 2, s / 2, s / 2 - 1);
      g.fillStyle(0xffffff, 0.35).fillCircle(s / 2 - 1, s / 2 - 1, 1);
      g.generateTexture(key, s, s);
      g.destroy();
      scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    });
  }
}
