import { getItem } from '../data/items/index.js';

/**
 * Inventario persistente de la partida. Lógica pura sobre `save.data.inventory`
 * ({ [itemId]: cantidad }). No sabe de escenas: lo usan el cierre de nivel
 * (recompensas), el Refugio y, a futuro, una tienda.
 *
 * Reglas: sólo objetos del catálogo (data/items), cantidades enteras, tope `stack`.
 */
export default class InventorySystem {
  /** @param {import('./SaveSystem.js').default} saveSystem */
  constructor(saveSystem) {
    this.store = saveSystem;
    if (!this.store.data.inventory) this.store.data.inventory = {};
  }

  get items() {
    return this.store.data.inventory;
  }

  count(id) {
    return this.items[id] ?? 0;
  }

  has(id, n = 1) {
    return this.count(id) >= n;
  }

  /** Suma `n`; devuelve cuántos entraron de verdad (respeta el tope). */
  add(id, n = 1) {
    const item = getItem(id);
    const amount = Math.floor(n);
    if (!item || amount <= 0) return 0;
    const before = this.count(id);
    const after = Math.min(item.stack, before + amount);
    this.items[id] = after;
    return after - before;
  }

  /** Resta `n` si alcanza; devuelve true si se pudo. */
  remove(id, n = 1) {
    const amount = Math.floor(n);
    if (amount <= 0 || !this.has(id, amount)) return false;
    const left = this.count(id) - amount;
    if (left > 0) this.items[id] = left;
    else delete this.items[id];
    return true;
  }

  /** Lista para la interfaz: [{ id, name, kind, count }]. */
  list() {
    return Object.entries(this.items)
      .filter(([id, n]) => n > 0 && getItem(id))
      .map(([id, count]) => ({ ...getItem(id), count }));
  }
}
