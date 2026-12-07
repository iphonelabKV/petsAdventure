import BurstAbility from './BurstAbility.js';

/** Lilo — Impulso: ráfaga horizontal corta, también en el aire. */
export default class DashAbility extends BurstAbility {
  afterimageTint = 0xffe0b0;
  /** Golpe a enemigos que toca mientras dura el impulso (ver EnemyManager). */
  contactDamage = 1;
}
