import BurstAbility from './BurstAbility.js';
import { SOLID_KIND } from '../systems/LevelBuilder.js';
import { breakBlock } from '../systems/LevelMechanics.js';

/** Alma — Embestida: ráfaga que rompe paredes agrietadas al chocarlas. */
export default class ChargeAbility extends BurstAbility {
  afterimageTint = 0xff9a7a;
  /** La embestida pega más fuerte a los enemigos (ver EnemyManager). */
  contactDamage = 2;

  onSolidContact(block) {
    if (!this.running || block.getData('kind') !== SOLID_KIND.BREAKABLE) return;
    breakBlock(this.scene, block);
    // El choque contra la pared rota no debe cortar la embestida.
    this.ignoreWallThisFrame = true;
  }
}
