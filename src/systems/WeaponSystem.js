import Emitter from '../core/Emitter.js';

/**
 * Reglas de ataque con armas. Lógica pura, sin Phaser.
 *
 *  - Cooldown POR MASCOTA (cambiar de mascota no lo reinicia).
 *  - Un ataque pasa por windup → active → recover → idle.
 *  - Cada ataque es un `Swing` con su propio registro de impactos:
 *    `swing.tryHit(targetId)` sólo devuelve true la primera vez.
 *
 * Emite 'attack' ({ characterId, weaponId, swingId }).
 */
export class Swing {
  constructor(id, characterId, weapon, startedAt) {
    this.id = id;
    this.characterId = characterId;
    this.weapon = weapon;
    this.startedAt = startedAt;
    this.hits = new Set();
    this.released = false; // proyectil ya disparado
  }

  get activeFrom() {
    return this.startedAt + this.weapon.windupMs;
  }

  get activeUntil() {
    return this.activeFrom + this.weapon.activeMs;
  }

  get endsAt() {
    return this.activeUntil + this.weapon.recoverMs;
  }

  phase(now) {
    if (now < this.activeFrom) return 'windup';
    if (now < this.activeUntil || (this.weapon.activeMs === 0 && !this.released)) return 'active';
    if (now < this.endsAt) return 'recover';
    return 'done';
  }

  /** Primer impacto de este golpe sobre `targetId` → true; los siguientes → false. */
  tryHit(targetId) {
    if (this.hits.has(targetId)) return false;
    this.hits.add(targetId);
    return true;
  }
}

export default class WeaponSystem extends Emitter {
  /** @param {Record<string, object>} weapons  definiciones (data/weapons.js) */
  constructor(weapons) {
    super();
    this.weapons = weapons;
    this.readyAt = new Map();
    this.current = null;
    this.nextSwingId = 1;
  }

  #weapon(id) {
    const weapon = this.weapons[id];
    if (!weapon) throw new Error(`Arma desconocida: "${id}"`);
    return weapon;
  }

  /** { ok, reason } — reason: 'busy' (otro golpe en curso) | 'cooldown' | null. */
  canAttack(characterId, weaponId, now) {
    this.#weapon(weaponId);
    if (this.current && this.current.phase(now) !== 'done') return { ok: false, reason: 'busy' };
    if (now < (this.readyAt.get(characterId) ?? 0)) return { ok: false, reason: 'cooldown' };
    return { ok: true, reason: null };
  }

  /** Inicia un ataque. Devuelve el Swing o null. */
  attack(characterId, weaponId, now) {
    if (!this.canAttack(characterId, weaponId, now).ok) return null;
    const weapon = this.#weapon(weaponId);
    const cooldown = Math.max(weapon.cooldownMs, weapon.windupMs + weapon.activeMs + weapon.recoverMs);
    this.readyAt.set(characterId, now + cooldown);
    this.current = new Swing(this.nextSwingId++, characterId, weapon, now);
    this.emit('attack', { characterId, weaponId, swingId: this.current.id });
    return this.current;
  }

  /** Corta el golpe en curso (cambio de mascota, daño recibido). El cooldown sigue. */
  cancel() {
    this.current = null;
  }

  /** Estado para HUD: { ready, progress (0..1), remainingMs }. */
  status(characterId, weaponId, now) {
    const weapon = this.#weapon(weaponId);
    const remainingMs = Math.max(0, (this.readyAt.get(characterId) ?? 0) - now);
    return { ready: remainingMs === 0, remainingMs, progress: 1 - remainingMs / weapon.cooldownMs };
  }
}
