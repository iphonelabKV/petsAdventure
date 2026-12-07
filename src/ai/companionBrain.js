/**
 * Decisiones del compañero autónomo (V1). Puro: sin Phaser; lo usa
 * systems/CompanionSystem.js y lo prueba tests/level7.test.js.
 *
 * Estados: follow · catchup · attack · recover (COMPANION_AI.states).
 */
import { COMPANION_AI } from '../data/companionAi.js';

const TILE = 16;

/**
 * @param s { dx, dy (jugador − compañero, px), recovering, enemy: { dx, dy } | null }
 * @returns { state, dir (-1|0|1), regroup: bool, attack: bool }
 */
export function decide(s, cfg = COMPANION_AI) {
  if (s.recovering) return { state: 'recover', dir: 0, regroup: false, attack: false };
  const dist = Math.abs(s.dx);
  const far = Math.hypot(s.dx, s.dy) > cfg.regroupDistanceTiles * TILE || s.fallen || s.stuck;
  if (far) return { state: 'catchup', dir: Math.sign(s.dx), regroup: true, attack: false };
  if (dist > cfg.catchupDistanceTiles * TILE) return { state: 'catchup', dir: Math.sign(s.dx), regroup: false, attack: false };
  const e = s.enemy;
  if (e && Math.abs(e.dx) <= cfg.engageRangeTiles * TILE && Math.abs(e.dy) <= 2 * TILE) {
    const inReach = Math.abs(e.dx) <= cfg.attackRangeTiles * TILE;
    return { state: 'attack', dir: inReach ? 0 : Math.sign(e.dx), regroup: false, attack: inReach, face: Math.sign(e.dx) || 1 };
  }
  const dir = dist > cfg.followDistanceTiles * TILE ? Math.sign(s.dx) : 0;
  return { state: 'follow', dir, regroup: false, attack: false };
}

/** ¿Saltar? Bloqueado de frente, hueco adelante o jugador bastante más alto y cerca. */
export function shouldJump({ onGround, blockedAhead, gapAhead, dx, dy, dir }) {
  if (!onGround || dir === 0) return false;
  if (blockedAhead || gapAhead) return true;
  return dy < -2 * TILE && Math.abs(dx) < 4 * TILE;
}

/** Daño y enfriamiento del ataque básico a partir del arma de la mascota. */
export function companionAttack(weapon, cfg = COMPANION_AI) {
  return {
    damage: (weapon?.damage ?? 1) * cfg.damageMultiplier,
    cooldownMs: (weapon?.cooldownMs ?? 600) * cfg.attackCooldownMultiplier,
  };
}
