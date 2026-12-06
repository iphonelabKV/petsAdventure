import { ATLASES } from '../data/art/artAssets.js';
import { ENEMY_TYPES } from '../data/enemies/enemyTypes.js';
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
  if (scene.textures.exists(ATLASES.L2_ENEMIES.key)) return 'l2';
  if (scene.textures.exists(ATLASES.ENEMIES.key)) return 'legacy';
  return 'fallback';
}

export const enemyAnimKey = (typeId, state) => `enemy-${typeId}-${state}`;

/**
 * Animaciones `enemy-<especie>-<estado>` (se crean una vez por juego).
 * Paquete 02: estados y cuadros de ENEMY_TYPES[*].anims.
 * Paquete 1 (respaldo): idle/move/attack con cuadros `<art>_<pose>_<i>`.
 */
export function ensureEnemyAnimations(scene) {
  Object.values(ENEMY_TYPES).forEach((type) => {
    const source = enemyArtSource(scene, type);
    if (source === 'l2') {
      const key = ATLASES.L2_ENEMIES.key;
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
