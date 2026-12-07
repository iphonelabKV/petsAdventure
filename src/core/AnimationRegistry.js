import { ATLASES, ENEMY_PACKS, FX_ANIMATIONS } from '../data/art/artAssets.js';
import { ENEMY_TYPES, BOSS_TYPES } from '../data/enemies/enemyTypes.js';
import { CHARACTER_ORDER } from '../data/characters.js';
import { PET_ART, petAnimKey } from '../data/art/petArt.js';

/**
 * Registro central de animaciones. Todas las animaciones del juego se crean
 * acá, una sola vez, desde los datos (PET_ART y ENEMY_TYPES), cuando termina
 * la carga (PreloadScene). Las entidades sólo piden claves:
 *
 *   pet-<id>-<estado>        mascotas (data/art/petArt.js)
 *   enemy-<especie>-<estado> enemigos (data/enemies/enemyTypes.js → anims)
 *
 * Cada función es idempotente (omite lo ya creado): se puede volver a llamar
 * sin riesgo, p. ej. desde una escena que se abrió sin pasar por la carga.
 * Para un jefe o especie nueva: agregar sus cuadros a los datos, no código.
 */
export function registerAllAnimations(scene) {
  registerPetAnimations(scene);
  ensureEnemyAnimations(scene);
  ensureScarecrowAnimations(scene);
  Object.values(BOSS_TYPES).forEach((type) => type.art && ensureBossAnimations(scene, type));
  ensureFxAnimations(scene);
}

/** Clave de la animación de un efecto (data/art FX_ANIMATIONS). */
export const fxAnimKey = (id) => `fx-${id}`;

/** Efectos animados `fx-<id>` (escudo, reflejo, viento, conductor). Sin atlas: no se crean. */
export function ensureFxAnimations(scene) {
  Object.entries(FX_ANIMATIONS).forEach(([id, { atlas, prefix, frames, fps, repeat }]) => {
    const key = fxAnimKey(id);
    if (scene.anims.exists(key) || !scene.textures.exists(atlas)) return;
    const texture = scene.textures.get(atlas);
    const names = Array.from({ length: frames }, (_, i) => `${prefix}${i}`).filter((f) => texture.has(f));
    if (names.length) scene.anims.create({ key, frames: names.map((frame) => ({ key: atlas, frame })), frameRate: fps, repeat });
  });
}

/** Animaciones `pet-<id>-<estado>`. Se omiten cuadros ausentes (con aviso). */
export function registerPetAnimations(scene) {
  CHARACTER_ORDER.forEach((id) => {
    const art = PET_ART[id];
    if (!scene.textures.exists(art.key)) return;
    const texture = scene.textures.get(art.key);
    Object.entries(art.animations).forEach(([state, anim]) => {
      const key = petAnimKey(id, state);
      if (scene.anims.exists(key)) return;
      const frames = anim.frames.filter((f) => texture.has(f));
      if (frames.length !== anim.frames.length) console.warn(`[Animaciones] ${key}: faltan cuadros`);
      if (!frames.length) return;
      scene.anims.create({
        key,
        frames: frames.map((frame) => ({ key: art.key, frame })),
        frameRate: anim.frameRate,
        repeat: anim.repeat,
      });
    });
  });
}

/** Fuente de arte: atlas del paquete 02, si no el del paquete 1, si no figura dibujada. */
export function enemyArtSource(scene, type) {
  const pack = ENEMY_PACKS[type.pack ?? 'l2'];
  if (pack && scene.textures.exists(pack.atlas.key)) return 'pack';
  // Especies nuevas sin atlas propio: figura de respaldo (el paquete 1 no las tiene).
  if (type.pack && type.pack !== 'l2') return 'fallback';
  if (scene.textures.exists(ATLASES.ENEMIES.key)) return 'legacy';
  return 'fallback';
}

export const enemyAnimKey = (typeId, state) => `enemy-${typeId}-${state}`;

/** Animaciones del Espantapájaros (atlas `art-boss` del paquete 1: 6 cuadros por estado). */
export const SCARECROW_STATES = Object.freeze({
  idle: { fps: 6, repeat: -1 },
  walk: { fps: 9, repeat: -1 },
  windup: { fps: 10, repeat: 0 },
  attack: { fps: 14, repeat: 0 },
  hurt: { fps: 12, repeat: 0 },
  defeat: { fps: 8, repeat: 0 },
});

export function ensureScarecrowAnimations(scene) {
  const key = ATLASES.BOSS.key;
  if (!scene.textures.exists(key)) return false;
  const texture = scene.textures.get(key);
  Object.entries(SCARECROW_STATES).forEach(([state, { fps, repeat }]) => {
    const animKey = enemyAnimKey('scarecrow', state);
    if (scene.anims.exists(animKey)) return;
    const frames = [0, 1, 2, 3, 4, 5].map((i) => `scarecrow_${state}_${i}`).filter((f) => texture.has(f));
    if (frames.length) scene.anims.create({ key: animKey, frames: frames.map((frame) => ({ key, frame })), frameRate: fps, repeat });
  });
  return true;
}

/**
 * Animaciones de un jefe con arte propio en los datos (BOSS_TYPES[*].art):
 * `enemy-<jefe>-<estado>` con cuadros `<prefix>_<pose>` de `art.atlas`.
 * Devuelve false si el atlas no cargó (el jefe usa la figura de respaldo).
 */
export function ensureBossAnimations(scene, type) {
  const { atlas, prefix, anims } = type.art;
  if (!scene.textures.exists(atlas)) return false;
  const texture = scene.textures.get(atlas);
  Object.entries(anims).forEach(([state, { frames, fps = 6, repeat = -1 }]) => {
    const animKey = enemyAnimKey(type.id, state);
    if (scene.anims.exists(animKey)) return;
    const names = frames.map((f) => `${prefix}_${f}`).filter((f) => texture.has(f));
    if (names.length) scene.anims.create({ key: animKey, frames: names.map((frame) => ({ key: atlas, frame })), frameRate: fps, repeat });
  });
  return true;
}

/**
 * Animaciones `enemy-<especie>-<estado>` (se crean una vez por juego).
 * Paquete 02: estados y cuadros de ENEMY_TYPES[*].anims.
 * Paquete 1 (respaldo): idle/move/attack con cuadros `<art>_<pose>_<i>`.
 */
export function ensureEnemyAnimations(scene) {
  Object.values(ENEMY_TYPES).forEach((type) => {
    const source = enemyArtSource(scene, type);
    if (source === 'pack') {
      const key = ENEMY_PACKS[type.pack ?? 'l2'].atlas.key;
      const texture = scene.textures.get(key);
      Object.entries(type.anims).forEach(([state, anim]) => {
        const animKey = enemyAnimKey(type.id, state);
        if (scene.anims.exists(animKey)) return;
        const frames = anim.frames.map((f) => `${type.id}_${f}`).filter((f) => texture.has(f));
        if (!frames.length) return;
        scene.anims.create({
          key: animKey,
          frames: frames.map((frame) => ({ key, frame })),
          frameRate: anim.fps ?? 6,
          repeat: anim.repeat ?? -1,
        });
      });
    } else if (source === 'legacy') {
      const key = ATLASES.ENEMIES.key;
      const texture = scene.textures.get(key);
      ['idle', 'move', 'attack'].forEach((pose) => {
        const animKey = enemyAnimKey(type.id, pose);
        if (scene.anims.exists(animKey)) return;
        const frames = [0, 1, 2, 3].map((i) => `${type.legacyArt}_${pose}_${i}`).filter((f) => texture.has(f));
        if (!frames.length) return;
        scene.anims.create({ key: animKey, frames: frames.map((frame) => ({ key, frame })), frameRate: pose === 'move' ? 9 : 6, repeat: -1 });
      });
    }
  });
}
