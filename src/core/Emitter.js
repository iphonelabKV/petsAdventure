/**
 * Emisor de eventos mínimo y sin dependencias.
 * Se usa en sistemas de lógica pura para poder testearlos en Node sin Phaser.
 */
export default class Emitter {
  #listeners = new Map();

  on(event, fn) {
    if (!this.#listeners.has(event)) this.#listeners.set(event, new Set());
    this.#listeners.get(event).add(fn);
    return this;
  }

  off(event, fn) {
    this.#listeners.get(event)?.delete(fn);
    return this;
  }

  emit(event, ...args) {
    this.#listeners.get(event)?.forEach((fn) => fn(...args));
    return this;
  }

  removeAllListeners() {
    this.#listeners.clear();
    return this;
  }
}
