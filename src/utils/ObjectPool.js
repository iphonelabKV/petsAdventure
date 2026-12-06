/**
 * Object Pool genérico (sin Phaser): reutiliza objetos en vez de crear y
 * destruir uno por cada chispa, proyectil o efecto.
 *
 *   const pool = new ObjectPool({
 *     create: () => scene.add.image(0, 0, 'fx-spark'),
 *     reset:  (obj) => obj.setVisible(true).setActive(true),  // al sacarlo
 *     release:(obj) => obj.setVisible(false).setActive(false),// al devolverlo
 *     max: 200,                                               // tope de libres guardados
 *   });
 *   const spark = pool.acquire();  …  pool.release(spark);
 *
 * Si se supera `max`, el objeto devuelto se descarta con `discard` (p. ej. destroy).
 */
export default class ObjectPool {
  constructor({ create, reset, release, discard, max = 256 } = {}) {
    if (typeof create !== 'function') throw new Error('ObjectPool: falta create()');
    this.createFn = create;
    this.resetFn = reset;
    this.releaseFn = release;
    this.discardFn = discard;
    this.max = max;
    this.free = [];
    this.inUse = new Set();
    this.created = 0;
  }

  /** Saca un objeto libre (o crea uno nuevo). */
  acquire(...args) {
    const obj = this.free.pop() ?? this.#make();
    this.inUse.add(obj);
    this.resetFn?.(obj, ...args);
    return obj;
  }

  /** Devuelve un objeto al pool. Ignora objetos ajenos o ya devueltos. */
  release(obj) {
    if (!this.inUse.delete(obj)) return false;
    this.releaseFn?.(obj);
    if (this.free.length < this.max) this.free.push(obj);
    else this.discardFn?.(obj);
    return true;
  }

  /** Devuelve todos los objetos en uso. */
  releaseAll() {
    [...this.inUse].forEach((obj) => this.release(obj));
  }

  /** Descarta todo (al cerrar la escena). */
  clear() {
    [...this.inUse, ...this.free].forEach((obj) => this.discardFn?.(obj));
    this.inUse.clear();
    this.free = [];
  }

  get size() {
    return { free: this.free.length, inUse: this.inUse.size, created: this.created };
  }

  #make() {
    this.created += 1;
    return this.createFn();
  }
}
