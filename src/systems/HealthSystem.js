import Emitter from '../core/Emitter.js';

/**
 * Vida reutilizable (equipo, enemigos, jefes). Lógica pura, sin Phaser.
 * Emite 'changed' (current, max) y 'depleted' cuando llega a 0.
 */
export default class HealthSystem extends Emitter {
  constructor(maxHealth) {
    super();
    if (!Number.isInteger(maxHealth) || maxHealth <= 0) {
      throw new Error(`maxHealth inválido: ${maxHealth}`);
    }
    this.max = maxHealth;
    this.current = maxHealth;
  }

  get isDepleted() {
    return this.current <= 0;
  }

  damage(amount = 1) {
    if (this.isDepleted) return;
    this.#set(this.current - amount);
    if (this.isDepleted) this.emit('depleted');
  }

  heal(amount = 1) {
    if (this.isDepleted) return;
    this.#set(this.current + amount);
  }

  reset() {
    this.#set(this.max);
  }

  #set(value) {
    const next = Math.min(this.max, Math.max(0, value));
    if (next === this.current) return;
    this.current = next;
    this.emit('changed', this.current, this.max);
  }
}
