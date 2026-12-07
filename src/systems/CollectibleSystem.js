import { TILE_SIZE, DEPTH } from '../core/constants.js';
import { COLLECTIBLE_ART, L2_COLLECTIBLE_ART, hasArt } from '../data/art/artAssets.js';
import { burst } from '../factories/EffectFactory.js';

/**
 * Coleccionables del nivel (llaves, huellas doradas, corazones, cofres,
 * monedas y jaulas de rescate).
 * Datos: collectibles: [{ id, kind, x, y, variant? }] en tiles (y = fila donde apoyan).
 *  - key: `variant` 'gold' | 'rose' | 'sky' elige el color (arte del paquete 02).
 *  - rescue: jaula con un animalito; se abre al tocarla (cualquier mascota).
 *
 * Al tocarlos avisa por `onCollected({ id, kind })`. Los ya tomados en el
 * intento (LevelRunState) no reaparecen tras un reinicio; los cofres abiertos
 * quedan abiertos. Un corazón con la vida llena se deja en su lugar.
 *
 * `appearsOn: 'boss'`: el objeto (p. ej. la Esmeralda) está oculto hasta que
 * se vence al jefe (`revealBossLoot()`, lo llama LevelSession).
 */
export default class CollectibleSystem {
  constructor(scene, { levelData, runState, health, callbacks = {} }) {
    this.scene = scene;
    this.run = runState;
    this.health = health;
    this.callbacks = callbacks;
    this.group = scene.physics.add.staticGroup();
    this.items = (levelData.collectibles ?? []).map((def) => this.#add(def)).filter(Boolean);
  }

  bindPet(pet) {
    this.scene.physics.add.overlap(pet, this.group, (p, zone) => this.#touch(zone.getData('item')));
  }

  /** Cantidad total por tipo (para el HUD: "Llaves 1/3"). */
  totals() {
    const out = {};
    this.items.forEach((item) => { out[item.def.kind] = (out[item.def.kind] ?? 0) + 1; });
    return out;
  }

  /** Arte de un coleccionable: el del paquete 02 si cargó; si no, el base. */
  #artFor(def) {
    const l2 = def.kind === 'key' ? L2_COLLECTIBLE_ART.key[def.variant ?? 'gold'] : L2_COLLECTIBLE_ART[def.kind];
    if (l2 && hasArt(this.scene, l2.atlas, l2.frame)) return l2;
    return COLLECTIBLE_ART[def.kind] ?? (def.kind === 'coin'
      ? { atlas: null, height: 7, color: 0xffd84a }
      : def.kind === 'rescue' ? { atlas: null, height: 18, color: 0xc8a070 } : null);
  }

  #add(def) {
    const art = this.#artFor(def);
    if (!art) return null;
    if (def.kind === 'rescue') return this.#addCage(def, art);
    const taken = this.run.collected.has(def.id);
    if (taken && def.kind !== 'chest') return { def, taken: true };
    const x = def.x * TILE_SIZE + TILE_SIZE / 2;
    const y = (def.y + 1) * TILE_SIZE;
    const isChest = def.kind === 'chest';
    let sprite;
    if (art.atlas && hasArt(this.scene, art.atlas, art.frame)) {
      sprite = this.scene.add.image(x, isChest ? y + 1 : y - 6, art.atlas, taken ? art.openFrame : art.frame)
        .setOrigin(0.5, isChest ? 1 : 0.5);
      sprite.setScale(art.height / sprite.frame.height);
    } else {
      sprite = this.scene.add.circle(x, y - 6, art.height / 2, art.color).setStrokeStyle(1, 0x2b1a10);
    }
    sprite.setDepth(DEPTH.DECOR + 1);
    const isCoin = def.kind === 'coin';
    if (!isChest) {
      this.scene.tweens.add({ targets: sprite, y: sprite.y - (isCoin ? 1.5 : 2.5), duration: 700 + Math.random() * 200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      if (def.kind !== 'heart' && !isCoin) this.#sparkle(sprite);
    }
    const item = { def, sprite, taken, art };
    if (!taken) {
      const zone = this.scene.add.zone(x, y - 7, isCoin ? 10 : 12, isCoin ? 12 : 14);
      this.group.add(zone);
      zone.setData('item', item);
      item.zone = zone;
    }
    if (def.appearsOn && !taken) {
      item.hidden = true;
      sprite.setVisible(false);
      sprite.getData?.('glow')?.setVisible(false);
      item.zone.body.enable = false;
    }
    return item;
  }

  /** Jaula con un animalito: se abre al tocarla y el animal se va saltando. */
  #addCage(def, art) {
    const x = def.x * TILE_SIZE + TILE_SIZE / 2;
    const y = (def.y + 1) * TILE_SIZE;
    const freed = this.run.collected.has(def.id);
    const sprite = art.atlas
      ? this.scene.add.image(x, y + 1, art.atlas, art.frame).setOrigin(0.5, 1)
      : this.scene.add.rectangle(x, y, 16, 18, art.color).setOrigin(0.5, 1).setStrokeStyle(1, 0x3b2414);
    if (art.atlas) sprite.setScale(art.height / sprite.frame.height);
    sprite.setDepth(DEPTH.DECOR + 1);
    const item = { def, sprite, taken: freed, art };
    if (freed) {
      sprite.setAlpha(0.45);
      return item;
    }
    const zone = this.scene.add.zone(x, y - 9, 18, 18);
    this.group.add(zone);
    zone.setData('item', item);
    item.zone = zone;
    this.#sparkle(sprite);
    return item;
  }

  #freeAnimal(item) {
    const { sprite } = item;
    this.scene.tweens.add({ targets: sprite, alpha: 0.45, duration: 300 });
    sprite.getData?.('glow')?.destroy();
    burst(this.scene, sprite.x, sprite.y - 10, 0xfff1b8, 16);
    // El conejito sale saltando (círculo de respaldo si no hay arte propio del animal).
    const bunny = this.scene.add.circle(sprite.x, sprite.y - 5, 3, 0xf3ead8).setStrokeStyle(1, 0x6a5040).setDepth(DEPTH.PLAYER + 1);
    const heart = this.scene.add.text(sprite.x, sprite.y - 24, '♥', { fontFamily: 'serif', fontSize: '10px', color: '#ff6a8a', resolution: 3 })
      .setOrigin(0.5).setDepth(DEPTH.PLAYER + 2);
    this.scene.tweens.add({ targets: heart, y: heart.y - 12, alpha: 0, duration: 900, onComplete: () => heart.destroy() });
    this.scene.tweens.chain({
      targets: bunny,
      tweens: [
        { y: bunny.y - 10, x: bunny.x + 8, duration: 180, ease: 'Quad.easeOut' },
        { y: bunny.y, x: bunny.x + 16, duration: 180, ease: 'Quad.easeIn' },
        { y: bunny.y - 10, x: bunny.x + 26, duration: 180, ease: 'Quad.easeOut' },
        { y: bunny.y, x: bunny.x + 36, alpha: 0, duration: 200, ease: 'Quad.easeIn' },
      ],
      onComplete: () => bunny.destroy(),
    });
  }

  /** Brillo suave para que los objetos importantes se vean de lejos. */
  #sparkle(sprite) {
    const glow = this.scene.add.circle(sprite.x, sprite.y, 9, 0xfff1b8, 0.25).setDepth(DEPTH.DECOR);
    this.scene.tweens.add({ targets: glow, scale: 1.4, alpha: 0.05, duration: 900, yoyo: true, repeat: -1 });
    sprite.setData('glow', glow);
  }

  /** Muestra los objetos que aparecen al vencer al jefe. */
  revealBossLoot() {
    this.items.filter((i) => i.hidden && i.def.appearsOn === 'boss').forEach((item) => {
      item.hidden = false;
      item.sprite.setVisible(true).setAlpha(0);
      item.sprite.getData?.('glow')?.setVisible(true);
      this.scene.tweens.add({ targets: item.sprite, alpha: 1, duration: 600 });
      burst(this.scene, item.sprite.x, item.sprite.y, item.art.color ?? 0xffffff, 20);
      item.zone.body.enable = true;
    });
  }

  #touch(item) {
    if (!item || item.taken || item.hidden) return;
    const { kind, id } = item.def;
    if (kind === 'heart') {
      if (this.health.current >= this.health.max) return;
      this.health.heal(1);
    }
    item.taken = true;
    item.zone?.destroy();
    this.run.collected.add(id);
    if (kind === 'rescue') {
      this.#freeAnimal(item);
      this.callbacks.onCollected?.({ id, kind });
      return;
    }
    const color = item.art.color;
    burst(this.scene, item.sprite.x, item.sprite.y, color, kind === 'goldenPaw' ? 18 : kind === 'coin' ? 4 : 12);
    if (kind === 'chest') {
      const art = COLLECTIBLE_ART.chest;
      if (item.sprite.setTexture && hasArt(this.scene, art.atlas, art.openFrame)) item.sprite.setTexture(art.atlas, art.openFrame);
      this.#coinShower(item.sprite.x, item.sprite.y - 10);
    } else {
      this.scene.tweens.killTweensOf(item.sprite);
      item.sprite.getData?.('glow')?.destroy();
      this.scene.tweens.add({
        targets: item.sprite, y: item.sprite.y - 18, alpha: 0, scale: item.sprite.scale * 1.6, duration: 380,
        ease: 'Quad.easeOut', onComplete: () => item.sprite.destroy(),
      });
    }
    this.callbacks.onCollected?.({ id, kind });
  }

  #coinShower(x, y) {
    for (let i = 0; i < 8; i++) {
      const coin = this.scene.add.circle(x, y, 2.5, 0xffd84a).setStrokeStyle(1, 0x8a5a1a).setDepth(DEPTH.PLAYER + 2);
      this.scene.tweens.add({
        targets: coin, x: x + (Math.random() - 0.5) * 40, y: y - 14 - Math.random() * 16, alpha: 0,
        duration: 500 + Math.random() * 200, ease: 'Quad.easeOut', onComplete: () => coin.destroy(),
      });
    }
  }
}
