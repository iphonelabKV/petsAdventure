import { TILE_SIZE, DEPTH } from '../core/constants.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import {
  ART_SCALE, ATLASES, TILE_ART, LEVEL_OBJECT_ART, LEVEL_THEMES, CHECKPOINT_OFF_TINT, hasArt, addArtImage, objectArt,
} from '../data/art/artAssets.js';

/**
 * Tipos de bloque sólido. Todos viven en UN grupo estático (`solids`) y se
 * distinguen con `gameObject.getData('kind')`. Así hay un solo collider y las
 * habilidades reaccionan según el tipo de lo que tocan.
 */
export const SOLID_KIND = Object.freeze({
  TERRAIN: 'terrain',
  BREAKABLE: 'breakable',     // Alma (embestida)
  HIDDEN: 'hidden',           // Zulu (rastreo) — sin colisión hasta revelarse
  GATE: 'gate',               // Paloma (receptores)
  CLIMBABLE: 'climbable',     // Poli (trepar)
  DOOR: 'door',               // puerta final: se abre al completar las misiones principales
  MOVER: 'mover',             // plataforma móvil (palanca)
});

/** Opacidad de una plataforma oculta: apenas perceptible, como pista. */
export const HIDDEN_ALPHA = 0.12;

/**
 * Construye un nivel a partir de datos (data/levels/*) en unidades de tile.
 *
 * Devuelve:
 * { solids, hazards, hiddenPlatforms, gates, doors, receptors, checkpoints, goal,
 *   spawn, worldWidth, worldHeight }
 *
 * Mecanismos nuevos (palancas, placas, plataformas móviles), coleccionables,
 * enemigos y arena los arman sus propios sistemas a partir de los mismos datos
 * (MechanismSystem, CollectibleSystem, EnemyManager, ArenaSystem).
 *
 * Integración futura con Tiled: un `buildFromTilemap(key)` que devuelva el
 * mismo objeto permite cambiar de formato sin tocar GameScene ni habilidades.
 */
export default class LevelBuilder {
  constructor(scene) {
    this.scene = scene;
  }

  /**
   * @param level  datos del nivel (data/levels)
   * @param decor  decoración visual opcional (data/levels/decor)
   */
  build(level, decor = []) {
    this.theme = level.artTheme ?? null;
    const solids = this.scene.physics.add.staticGroup();
    const hazards = this.scene.physics.add.staticGroup();

    (level.solids ?? []).forEach((b) => (b.style ? this.#addStyledBlock(solids, b) : this.#addGroundBlock(solids, b)));
    (level.platforms ?? []).forEach((p) => (p.style
      ? this.#addStyledBlock(solids, { ...p, h: 1 })
      : this.#addBlock(solids, { ...p, h: 1 }, 'tile-wood', SOLID_KIND.TERRAIN)));
    (level.breakables ?? []).forEach((b) => this.#addBlock(solids, b, 'tile-crack', SOLID_KIND.BREAKABLE));
    (level.climbables ?? []).forEach((b) => this.#addBlock(solids, b, 'tile-climb', SOLID_KIND.CLIMBABLE));

    const hiddenPlatforms = (level.hiddenPlatforms ?? []).map((p) => {
      const block = this.#addBlock(solids, { ...p, h: 1 }, 'tile-ghost', SOLID_KIND.HIDDEN);
      block.setAlpha(HIDDEN_ALPHA);
      block.body.enable = false;
      return block;
    });

    const gates = new Map();
    (level.gates ?? []).forEach((gate) => {
      const block = this.#addBlock(solids, gate, 'tile-gate', SOLID_KIND.GATE);
      block.setData({ gateId: gate.id, open: false });
      if (gate.startsOpen) setGateOpen(this.scene, block, true, { instant: true });
      gates.set(gate.id, block);
    });

    const doors = new Map();
    (level.doors ?? []).forEach((door) => {
      const block = this.#addBlock(solids, door, 'tile-door', SOLID_KIND.DOOR);
      block.setData({ doorId: door.id, open: false });
      const cx = (door.x + door.w / 2) * TILE_SIZE;
      const cy = (door.y + door.h / 2) * TILE_SIZE;
      // Tema con portón propio: el bloque físico queda invisible detrás del arte.
      const doorArt = this.#themeObject('door');
      if (doorArt) {
        const gate = addArtImage(this.scene, cx, (door.y + door.h) * TILE_SIZE + 1, doorArt).setDepth(DEPTH.PLATFORMS + 1);
        block.setAlpha(0);
        block.setData('art', gate);
      }
      const lockArt = objectArt(this.scene, this.theme, 'lock');
      const lock = hasArt(this.scene, lockArt.atlas, lockArt.frame)
        ? addArtImage(this.scene, cx, cy, lockArt)
        : this.scene.add.image(cx, cy, 'ui-heart-full');
      block.setData('lock', lock.setDepth(DEPTH.PLATFORMS + 2));
      doors.set(door.id, block);
    });

    const receptors = (level.receptors ?? []).map((r) => {
      const { x, y } = this.#toFeet(r);
      const image = this.#addObject(x, y, 'receptorOff', 'receptor-off');
      image.setData({ targets: r.targets ?? [], active: false, receptorId: r.id ?? `receptor-${r.x}-${r.y}` });
      return image;
    });

    (level.hazards ?? []).forEach((h) => this.#addHazard(hazards, h));
    (level.signs ?? []).forEach((sign) => this.#addSign(sign));
    decor.forEach((d) => this.#addDecor(d));

    const checkpoints = (level.checkpoints ?? []).map((c) => {
      const feet = this.#toFeet(c);
      const marker = this.#addObject(feet.x, feet.y, 'checkpoint', 'checkpoint-off');
      setCheckpointLook(marker, false);
      return { ...feet, marker };
    });

    return {
      solids,
      hazards,
      hiddenPlatforms,
      gates,
      doors,
      receptors,
      checkpoints,
      goal: level.goal ? this.#addGoal(this.#toFeet(level.goal)) : null,
      spawn: this.#toFeet(level.spawn),
      worldWidth: level.widthTiles * TILE_SIZE,
      worldHeight: level.heightTiles * TILE_SIZE,
    };
  }

  /** Tile (x, y) → punto en px donde apoyan los pies (centro, borde superior del tile de abajo). */
  #toFeet({ x, y }) {
    return { x: x * TILE_SIZE + TILE_SIZE / 2, y: (y + 1) * TILE_SIZE };
  }

  /** Bloque de suelo: cuerpo de tierra + fila de pasto visual. */
  #addGroundBlock(group, block) {
    this.#addBlock(group, block, 'tile-dirt', SOLID_KIND.TERRAIN);
    this.#tileSprite(block.x, block.y, block.w, 1, 'tile-grass').setDepth(DEPTH.PLATFORMS + 1);
  }

  /**
   * Bloque con estilo del tema (ruina, puente de musgo, puente de madera).
   * La textura es de 1 tile de alto en px de pantalla; el cuerpo es el del bloque.
   */
  #addStyledBlock(group, block) {
    const key = LEVEL_THEMES[this.theme]?.tiles?.[block.style];
    if (!key || !hasArt(this.scene, key)) {
      return block.h > 1 || block.style === 'ruin'
        ? this.#addBlock(group, block, 'tile-stone', SOLID_KIND.TERRAIN)
        : this.#addBlock(group, block, 'tile-wood', SOLID_KIND.TERRAIN);
    }
    const ts = this.scene.add
      .tileSprite(block.x * TILE_SIZE, block.y * TILE_SIZE, block.w * TILE_SIZE, (block.h ?? 1) * TILE_SIZE, key)
      .setOrigin(0).setDepth(DEPTH.PLATFORMS);
    ts.setTileScale(ART_SCALE);
    ts.setTilePosition((block.x * TILE_SIZE) / ART_SCALE, 0);
    ts.setData('kind', SOLID_KIND.TERRAIN);
    group.add(ts);
    // Borde visual (pasto) sobre los bloques del estilo, si el tema lo define.
    const top = LEVEL_THEMES[this.theme]?.tops?.[block.style];
    if (top && hasArt(this.scene, top)) {
      const edge = this.scene.add.tileSprite(block.x * TILE_SIZE, block.y * TILE_SIZE - 3, block.w * TILE_SIZE, TILE_SIZE, top)
        .setOrigin(0).setDepth(DEPTH.PLATFORMS + 1);
      edge.setTileScale(ART_SCALE);
      edge.setTilePosition((block.x * TILE_SIZE) / ART_SCALE, 0);
    }
    return ts;
  }

  /** Objeto del tema actual si su arte está cargado (o null). */
  #themeObject(id) {
    const art = LEVEL_THEMES[this.theme]?.objects?.[id];
    return art && hasArt(this.scene, art.atlas, art.frame) ? art : null;
  }

  #addBlock(group, { x, y, w, h }, texture, kind) {
    const ts = this.#tileSprite(x, y, w, h, texture).setDepth(DEPTH.PLATFORMS);
    ts.setData('kind', kind);
    group.add(ts);
    return ts;
  }

  /**
   * TileSprite de w×h tiles con el arte de Villa Patitas si está cargado
   * (textura en px de pantalla → tileScale 1/3) o el placeholder si no.
   * El tamaño del objeto (y por lo tanto del cuerpo físico) no depende del arte.
   */
  #tileSprite(x, y, w, h, placeholder) {
    const artKey = TILE_ART[placeholder];
    const useArt = artKey && hasArt(this.scene, artKey);
    const fallback = this.scene.textures.exists(placeholder) ? placeholder : 'tile-gate';
    const ts = this.scene.add
      .tileSprite(x * TILE_SIZE, y * TILE_SIZE, w * TILE_SIZE, h * TILE_SIZE, useArt ? artKey : fallback)
      .setOrigin(0);
    if (useArt) {
      ts.setTileScale(ART_SCALE);
      // Continuidad del patrón entre bloques vecinos.
      ts.setTilePosition(x * TILE_SIZE / ART_SCALE, 0);
    }
    return ts;
  }

  /** Objeto del nivel: arte si existe (LEVEL_OBJECT_ART), si no el placeholder. */
  #addObject(x, y, artId, placeholder) {
    const art = objectArt(this.scene, this.theme, artId);
    const image = art && hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, x, y, art)
      : this.scene.add.image(x, y, placeholder).setOrigin(0.5, 1);
    image.setData('art', image.texture.key !== placeholder ? artId : null);
    return image.setDepth(DEPTH.DECOR);
  }

  /**
   * Decoración sin física, detrás del terreno (las bases quedan tras el pasto).
   *  { prop, x, y, flip }               atlas de props del paquete 1
   *  { obj, x, y, flip, scale, front }  atlas de objetos del paquete 02
   *  { obj, set: 'l3', … }              atlas de objetos del paquete 03
   *  { obj, set: 'l4', … }              atlas de objetos y decoración del paquete 04
   *  { obj, set: 'l5', … }              piezas sueltas del paquete 05
   *  { obj, set: 'l6', … }              piezas del paquete 06 (Árbol Ancestral)
   *  { obj, set: 'l10', … }             props del paquete 10 (Montañas de Cristal)
   * `front`: delante de la mascota (follaje bajo); se usa poco y nunca tapa caminos.
   */
  #addDecor({ prop, obj, set, x, y, flip = false, scale = 1, front = false, alpha = 1 }) {
    const objects = { l3: ATLASES.L3_OBJECTS.key, l4: ATLASES.L4_OBJECTS.key, l5: ATLASES.L5_OBJECTS.key, l6: ATLASES.L6_OBJECTS.key, l10: ATLASES.L10_OBJECTS.key }[set] ?? ATLASES.L2_OBJECTS.key;
    const atlas = obj ? objects : ATLASES.PROPS.key;
    const frame = obj ?? prop;
    if (!hasArt(this.scene, atlas, frame)) return;
    const feet = this.#toFeet({ x, y });
    addArtImage(this.scene, x * TILE_SIZE, feet.y + 3, { atlas, frame, scale, origin: [0.5, 1] })
      .setFlipX(flip).setAlpha(alpha).setDepth(front ? DEPTH.PLAYER + 2 : DEPTH.DECOR_BACK);
  }

  /** Zarzas: visual de 1 tile, zona de daño algo más baja y angosta (justa al jugar). */
  #addHazard(group, { x, y, w, style }) {
    // `style`: textura del tema (p. ej. pozas luminosas del bosque); si no, zarzas.
    const themed = LEVEL_THEMES[this.theme]?.hazards?.[style];
    const useArt = themed && hasArt(this.scene, themed);
    const ts = this.scene.add
      .tileSprite(x * TILE_SIZE, y * TILE_SIZE, w * TILE_SIZE, TILE_SIZE, useArt ? themed : 'hazard-thorns')
      .setOrigin(0).setDepth(DEPTH.DECOR);
    if (useArt) ts.setTileScale(ART_SCALE);
    group.add(ts);
    ts.body.setSize(w * TILE_SIZE - 4, TILE_SIZE - 6).setOffset(2, 6);
    return ts;
  }

  #addSign({ x, y, text }) {
    const { x: px, y: py } = this.#toFeet({ x, y });
    const post = this.#addObject(px, py, 'sign', 'sign-post');
    this.scene.add
      .text(px, py - post.displayHeight - 4, text, {
        ...TEXT_STYLES.tiny, align: 'center', wordWrap: { width: 150 },
        color: '#3b2414', stroke: '#f3e2bf', strokeThickness: 0,
        backgroundColor: '#f3e2bfee', padding: { x: 4, y: 3 },
      })
      .setOrigin(0.5, 1).setDepth(DEPTH.DECOR);
  }

  /** Meta: bandera visual + zona de detección estática. */
  #addGoal({ x, y }) {
    this.#addObject(x, y, 'goal', 'goal-flag');
    const zone = this.scene.add.zone(x, y - 24, 24, 48);
    this.scene.physics.add.existing(zone, true);
    return zone;
  }
}

/**
 * Abre o cierra una reja reutilizable (placas, arena, puertas). La reja se
 * recoge hacia arriba (escala vertical) y deja de colisionar; al cerrarse
 * recupera su forma exacta, así el cuerpo estático no necesita recalcularse.
 */
export function setGateOpen(scene, gate, open, { instant = false } = {}) {
  if (!gate.active || gate.getData('open') === open) return;
  gate.setData('open', open);
  gate.body.enable = !open;
  const art = gate.getData('art');
  if (art) {
    // Portón con arte: se abre desvaneciéndose hacia atrás (el bloque es invisible).
    const look = { alpha: open ? 0.35 : 1 };
    if (instant) art.setAlpha(look.alpha);
    else scene.tweens.add({ targets: art, ...look, duration: 400 });
    art.setTint(open ? 0xb8d8a0 : 0xffffff);
    return;
  }
  scene.tweens.killTweensOf(gate);
  const target = { scaleY: open ? 0.06 : 1, alpha: open ? 0.55 : 1 };
  if (instant) gate.setScale(1, target.scaleY).setAlpha(target.alpha);
  else scene.tweens.add({ targets: gate, ...target, duration: open ? 260 : 200, ease: open ? 'Quad.easeIn' : 'Quad.easeOut' });
}

/**
 * Aspecto de un checkpoint según su estado. Con arte: estandarte apagado
 * (tinte) o encendido; sin arte: texturas placeholder.
 */
export function setCheckpointLook(marker, active) {
  if (marker.getData('art')) {
    if (active) marker.clearTint(); else marker.setTint(CHECKPOINT_OFF_TINT);
  } else {
    marker.setTexture(active ? 'checkpoint-on' : 'checkpoint-off');
  }
}

/** Aspecto de un receptor (campana de Paloma) según su estado. */
export function setReceptorLook(receptor, active) {
  if (receptor.getData('art')) {
    const art = LEVEL_OBJECT_ART[active ? 'receptorOn' : 'receptorOff'];
    receptor.setTexture(art.atlas, art.frame);
  } else {
    receptor.setTexture(active ? 'receptor-on' : 'receptor-off');
  }
}
