import Emitter from '../core/Emitter.js';

/**
 * Administra qué mascota está activa y las reglas de cambio.
 * Lógica pura (sin Phaser): la escena consulta y aplica el resultado.
 *
 * Fase 2: el roster son las mascotas disponibles en el nivel.
 * Fase 4: se sumará el límite de party (líder + 3) y los compañeros.
 * Mundo 3: compañero IA secundario — preparado en `data/companionAi.js`
 * (`implemented: false`); TeamSystem todavía no lo usa.
 *
 * Emite 'changed' ({ previousId, activeId }).
 */
export default class TeamSystem extends Emitter {
  /**
   * @param {string[]} rosterIds  mascotas disponibles, en orden (teclas 1..n)
   * @param {string}   activeId   mascota inicial (debe estar en el roster)
   * @param {object}   [options]
   * @param {number}   [options.switchCooldownMs=0]  tiempo mínimo entre cambios
   */
  constructor(rosterIds, activeId, { switchCooldownMs = 0 } = {}) {
    super();
    if (!rosterIds.length) throw new Error('El roster no puede estar vacío');
    if (!rosterIds.includes(activeId)) throw new Error(`"${activeId}" no está en el roster`);
    this.rosterIds = [...rosterIds];
    this.activeId = activeId;
    this.switchCooldownMs = switchCooldownMs;
    this.lastSwitchAt = -Infinity;
  }

  get activeIndex() {
    return this.rosterIds.indexOf(this.activeId);
  }

  isOnCooldown(now) {
    return now - this.lastSwitchAt < this.switchCooldownMs;
  }

  /**
   * ¿Se puede cambiar a `id` ahora? Devuelve { ok, reason }.
   * reason: 'unknown' | 'same' | 'cooldown'
   */
  canSwitchTo(id, now) {
    if (!this.rosterIds.includes(id)) return { ok: false, reason: 'unknown' };
    if (id === this.activeId) return { ok: false, reason: 'same' };
    if (this.isOnCooldown(now)) return { ok: false, reason: 'cooldown' };
    return { ok: true, reason: null };
  }

  /** Cambia la mascota activa si las reglas lo permiten. Devuelve true si cambió. */
  switchTo(id, now) {
    if (!this.canSwitchTo(id, now).ok) return false;
    const previousId = this.activeId;
    this.activeId = id;
    this.lastSwitchAt = now;
    this.emit('changed', { previousId, activeId: id });
    return true;
  }

  /** Id de la mascota en la posición `index` (0-based) o null. */
  idAt(index) {
    return this.rosterIds[index] ?? null;
  }

  /** Id siguiente (o anterior con step=-1) en el roster, circular. */
  neighbourId(step = 1) {
    const n = this.rosterIds.length;
    return this.rosterIds[(((this.activeIndex + step) % n) + n) % n];
  }
}
