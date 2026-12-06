import DashAbility from './DashAbility.js';
import ScentAbility from './ScentAbility.js';
import ChargeAbility from './ChargeAbility.js';
import CommandAbility from './CommandAbility.js';
import DoubleJumpAbility from './DoubleJumpAbility.js';
import PurrAbility from './PurrAbility.js';
import ClimbAbility from './ClimbAbility.js';

/** Registro id de habilidad (data/abilities.js) → clase que la implementa. */
const ABILITY_CLASSES = Object.freeze({
  dash: DashAbility,
  scent: ScentAbility,
  charge: ChargeAbility,
  command: CommandAbility,
  doubleJump: DoubleJumpAbility,
  purr: PurrAbility,
  climb: ClimbAbility,
});

export function createAbility(definition, ctx) {
  const AbilityClass = ABILITY_CLASSES[definition.id];
  if (!AbilityClass) throw new Error(`Habilidad sin implementación: "${definition.id}"`);
  return new AbilityClass(definition, ctx);
}

export const IMPLEMENTED_ABILITY_IDS = Object.freeze(Object.keys(ABILITY_CLASSES));
