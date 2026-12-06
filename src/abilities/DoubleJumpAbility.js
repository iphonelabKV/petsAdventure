import Ability from './Ability.js';
import { burst } from '../factories/EffectFactory.js';

/**
 * Jumper Wire Estanito — Doble salto (pasiva).
 * Sólo configura MovementComponent: el contador de saltos aéreos vive ahí y se
 * reinicia al aterrizar, no al cambiar de mascota.
 */
export default class DoubleJumpAbility extends Ability {
  attach() {
    const { movement } = this.pet;
    movement.maxAirJumps = this.params.airJumps;
    movement.airJumpVelocityFactor = this.params.velocityFactor;
    movement.onAirJump = () => {
      burst(this.scene, this.pet.x, this.pet.y, 0xffffff, 8);
      this.pet.animator?.playPose('ability', 320); // giro acrobático (sólo visual)
    };
  }

  detach() {
    const { movement } = this.pet;
    movement.maxAirJumps = 0;
    movement.airJumpVelocityFactor = 1;
    movement.onAirJump = null;
  }
}
