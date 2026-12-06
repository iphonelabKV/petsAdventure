import { DEPTH } from '../core/constants.js';
import ObjectPool from '../utils/ObjectPool.js';

/**
 * Efectos visuales con Object Pool. Una escena reutiliza siempre las mismas
 * chispas (textura `fx-spark`) en lugar de crear y destruir imágenes.
 *
 * El pool vive en la escena y se limpia solo al cerrarla (evento SHUTDOWN).
 */
const POOLS = new WeakMap();

function sparkPool(scene) {
  let pool = POOLS.get(scene);
  if (pool) return pool;
  pool = new ObjectPool({
    create: () => scene.add.image(0, 0, 'fx-spark').setDepth(DEPTH.PLAYER + 2),
    reset: (img, x, y, tint) => img.setPosition(x, y).setTint(tint).setAlpha(1).setVisible(true).setActive(true),
    release: (img) => img.setVisible(false).setActive(false),
    discard: (img) => img.destroy(),
    max: 160,
  });
  POOLS.set(scene, pool);
  scene.events.once('shutdown', () => {
    pool.clear();
    POOLS.delete(scene);
  });
  return pool;
}

/** Pequeña lluvia de chispas (feedback visual). */
export function burst(scene, x, y, tint, count = 10) {
  const pool = sparkPool(scene);
  for (let i = 0; i < count; i++) {
    const p = pool.acquire(x, y, tint);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 14 + Math.random() * 18;
    scene.tweens.add({
      targets: p,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist,
      alpha: 0,
      duration: 320 + Math.random() * 160,
      ease: 'Quad.easeOut',
      onComplete: () => pool.release(p),
    });
  }
}

/** Estado del pool de chispas (depuración). */
export function effectStats(scene) {
  return POOLS.get(scene)?.size ?? null;
}
