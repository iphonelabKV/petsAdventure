/**
 * Decisiones del compañero autónomo (V1). Puro: sin Phaser; lo usa
 * systems/CompanionSystem.js y lo prueba tests/level7.test.js.
 *
 * Estados: follow · catchup · attack · recover (COMPANION_AI.states).
 */
import { COMPANION_AI } from '../data/companionAi.js';

const TILE = 16;

/**
 * @param s { dx, dy (jugador − compañero, px), recovering, fallen, stuck,
 *            enemy: { dx, dy, gap, threat, shielded, cooling } | null }
 *   gap: distancia horizontal de borde a borde entre los cuerpos (px); si
 *        falta, se usa |dx|. Las distancias de combate se miden con ella.
 *   threat: el enemigo está avisando o ejecutando un ataque.
 *   shielded: tiene escudo frontal mirando al compañero (bloquea golpes).
 *   cooling: el ataque del compañero todavía se está enfriando.
 * @returns { state, dir (-1|0|1), regroup: bool, attack: bool, face?, jump? }
 *
 * Combate (V1.1): no se queda pegado al enemigo. Se aleja de los ataques
 * avisados, guarda distancia mientras se enfría su golpe o el enemigo se cubre
 * con el escudo, y golpea desde el borde de su alcance.
 */
export function decide(s, cfg = COMPANION_AI) {
  if (s.recovering) return { state: 'recover', dir: 0, regroup: false, attack: false };
  const dist = Math.abs(s.dx);
  const far = Math.hypot(s.dx, s.dy) > cfg.regroupDistanceTiles * TILE || s.fallen || s.stuck;
  if (far) return { state: 'catchup', dir: Math.sign(s.dx), regroup: true, attack: false };
  if (dist > cfg.catchupDistanceTiles * TILE) return { state: 'catchup', dir: Math.sign(s.dx), regroup: false, attack: false };
  const e = s.enemy;
  const ex = e ? Math.max(0, e.gap ?? Math.abs(e.dx)) : Infinity;
  if (e && ex <= cfg.engageRangeTiles * TILE && Math.abs(e.dy) <= 2 * TILE) {
    const toward = Math.sign(e.dx) || 1;
    const base = { state: 'attack', regroup: false, face: toward };
    // Ataque avisado cerca: retroceder fuera de su alcance.
    // Si ya está encima, además salta hacia atrás.
    if (e.threat && ex < cfg.evadeRangeTiles * TILE) return { ...base, dir: -toward, attack: false, jump: ex < cfg.dodgeJumpTiles * TILE };
    // Demasiado cerca (el contacto lastima) o esperando: guardar distancia.
    const waiting = e.cooling || e.shielded;
    if (ex < cfg.keepAwayTiles * TILE && (waiting || ex < cfg.minGapTiles * TILE)) return { ...base, dir: -toward, attack: !waiting };
    const inReach = ex <= cfg.attackRangeTiles * TILE;
    // Esperando (escudo o enfriamiento): se ubica al borde de su alcance para golpear apenas pueda.
    if (waiting) return { ...base, dir: inReach ? 0 : toward, attack: false };
    return { ...base, dir: inReach ? 0 : toward, attack: inReach };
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

/**
 * V2: a qué enemigo atender. Puro (objetos planos).
 * @param enemies [{ x, y, marked, threat }]
 * @param at { petX, petY, playerX, playerY }
 * Prioriza el marcado por Zulu y el que amenaza al jugador de cerca; en modo
 * defensivo ignora a los que están lejos del jugador (`guardTiles`).
 */
export function pickTarget(enemies, at, cfg = COMPANION_AI) {
  let best = null;
  let bestScore = Infinity;
  enemies.forEach((e) => {
    const toPlayer = Math.abs(e.x - at.playerX) + Math.abs(e.y - at.playerY);
    if (cfg.guardTiles && toPlayer > cfg.guardTiles * TILE) return;
    let score = Math.abs(e.x - at.petX) + Math.abs(e.y - at.petY);
    if (e.marked) score -= 6 * TILE;
    if (e.threat && toPlayer < (cfg.threatToPlayerTiles ?? 3) * TILE) score -= 4 * TILE;
    if (score < bestScore) { best = e; bestScore = score; }
  });
  return best;
}

/**
 * V2: ¿usar el apoyo ahora? Devuelve la definición o null.
 * @param s { now, readyAt, teamHurt, threatNearPlayer, playerPoisoned }
 */
export function supportAction(characterId, s, cfg = COMPANION_AI) {
  const def = cfg.support?.[characterId];
  if (!def || s.now < s.readyAt) return null;
  if (def.kind === 'heal' && (s.teamHurt || (def.purifies && s.playerPoisoned))) return def;
  if (def.kind === 'guard' && s.threatNearPlayer) return def;
  return null;
}
