import { getRank, promoteRank } from './enemyRanks.js';
import { scaleHp, scaleDamage } from '../progression/difficulty.js';

/**
 * Especies de enemigo de Villa Patitas. Sólo datos.
 *
 * Arte: atlas `art-l2-enemies` (paquete 02, public/assets/world1/level2) con
 * cuadros `<especie>_<pose>`; `anims` agrupa cuadros por estado. Si ese
 * atlas falta, Enemy.js usa el atlas del paquete 1 (`art-enemies`) y, si
 * tampoco está, una figura de respaldo.
 *
 * Comportamiento (src/entities/enemies/behaviors.js):
 *  movement — cómo se desplaza siempre
 *  attacks  — patrones con AVISO → ACCIÓN → RECUPERACIÓN (ventana segura)
 * `patterns[rango]`: un veterano reacciona más (persigue, avisa menos), un
 * élite suma un ataque nuevo. El nivel 2 presenta cada patrón solo antes de
 * combinarlos (ver data/levels/jardinesPerdidos.js).
 *
 * Unidades: px lógicos, px/s y ms.
 */
export const ENEMY_TYPES = Object.freeze({
  slime: {
    id: 'slime',
    name: 'Slime floral',
    gravity: true,
    body: { width: 14, height: 10 },
    displayHeight: 15,
    speed: 30,
    damage: 1,
    stompable: true,
    anims: {
      idle: { frames: ['idle_0', 'idle_1'], fps: 3 },
      move: { frames: ['idle_0', 'idle_1'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['jump', 'air'], fps: 6, repeat: 0 },
      land: { frames: ['land'], fps: 1 },
      recover: { frames: ['land'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    legacyArt: 'slime',
    patterns: {
      // Reposo, salto anunciado (se aplasta) y aterrizaje.
      normal: { movement: { id: 'patrol' }, attacks: [{ id: 'hop', params: { range: 60, cooldownMs: 2200, jumpVelocity: 230, telegraphMs: 480, recoverMs: 420 } }] },
      // Vigila al jugador y salta en arco calculado para caerle encima.
      veteran: {
        movement: { id: 'patrol', params: { faceTarget: true } },
        attacks: [{ id: 'leap', params: { range: 100, cooldownMs: 2400, jumpVelocity: 320, telegraphMs: 520, recoverMs: 450 } }],
      },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true } },
        attacks: [
          { id: 'leap', params: { range: 120, cooldownMs: 2100, jumpVelocity: 340, telegraphMs: 480, recoverMs: 400 } },
          { id: 'hop', params: { range: 50, cooldownMs: 1400, jumpVelocity: 210, telegraphMs: 340, recoverMs: 300 } },
        ],
      },
    },
  },

  crow: {
    id: 'crow',
    name: 'Cuervo',
    gravity: false,
    body: { width: 13, height: 10 },
    displayHeight: 15,
    speed: 44,
    damage: 1,
    stompable: true,
    anims: {
      idle: { frames: ['idle_0'], fps: 1 },
      move: { frames: ['fly_0', 'fly_1', 'fly_2', 'fly_1'], fps: 9 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['dive'], fps: 1 },
      recover: { frames: ['recover'], fps: 1 },
      hurt: { frames: ['recover'], fps: 1 },
      defeat: { frames: ['recover', 'defeat'], fps: 6, repeat: 0 },
    },
    legacyArt: 'crow',
    patterns: {
      // Patrulla, aviso, picada y recuperación (sube despacio: se lo puede pisar).
      normal: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'swoop', params: { range: 64, cooldownMs: 2800, speed: 170, telegraphMs: 560, recoverMs: 500 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'swoop', params: { range: 84, cooldownMs: 2200, speed: 205, telegraphMs: 460, recoverMs: 420 } }] },
      // Además suelta plumas cuando pasa por encima.
      elite: {
        movement: { id: 'fly', params: { bob: 4 } },
        attacks: [
          { id: 'swoop', params: { range: 90, cooldownMs: 2100, speed: 220, telegraphMs: 420, recoverMs: 400 } },
          { id: 'drop', params: { range: 22, cooldownMs: 1700, telegraphMs: 300, recoverMs: 200, projectile: 'feather' } },
        ],
      },
    },
  },

  mole: {
    id: 'mole',
    name: 'Topo minero',
    gravity: true,
    body: { width: 13, height: 11 },
    displayHeight: 15,
    speed: 46,
    damage: 1,
    stompable: true,
    anims: {
      hidden: { frames: ['hidden'], fps: 1 },
      idle: { frames: ['peek'], fps: 1 },
      move: { frames: ['hidden'], fps: 1 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      emerge: { frames: ['emerge_0', 'emerge_1'], fps: 8, repeat: 0 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['recover'], fps: 1 },
      hurt: { frames: ['recover'], fps: 1 },
      defeat: { frames: ['defeat'], fps: 1 },
    },
    legacyArt: 'mole',
    patterns: {
      // Aviso en el suelo (!), emerge, golpe con el pico si estás cerca, vuelve a esconderse.
      normal: { movement: { id: 'burrow', params: { hiddenMs: 1700, warnMs: 650, upMs: 1300, follow: 0 } }, attacks: [] },
      // Bajo tierra se acerca al jugador antes de asomar.
      veteran: { movement: { id: 'burrow', params: { hiddenMs: 1400, warnMs: 550, upMs: 1100, follow: 60, range: 120 } }, attacks: [] },
      // Además arroja terrones en arco al asomar.
      elite: {
        movement: { id: 'burrow', params: { hiddenMs: 1300, warnMs: 500, upMs: 1300, follow: 70, range: 140 } },
        attacks: [{ id: 'throw', params: { range: 150, cooldownMs: 1800, telegraphMs: 380, recoverMs: 300, projectile: 'clod', count: 1 } }],
      },
    },
  },

  bee: {
    id: 'bee',
    name: 'Abeja',
    gravity: false,
    body: { width: 11, height: 10 },
    displayHeight: 14,
    speed: 40,
    damage: 1,
    stompable: true,
    anims: {
      idle: { frames: ['idle_0', 'fly_0'], fps: 8 },
      move: { frames: ['fly_0', 'fly_1'], fps: 10 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['charge_0', 'charge_1'], fps: 10 },
      recover: { frames: ['recover'], fps: 1 },
      hurt: { frames: ['recover'], fps: 1 },
      defeat: { frames: ['defeat'], fps: 1 },
    },
    legacyArt: 'bee',
    patterns: {
      // Patrulla alrededor de su flor, avisa (zumbido) y carga en línea recta.
      normal: { movement: { id: 'hover', params: { radius: 18 } }, attacks: [{ id: 'dart', params: { range: 90, cooldownMs: 2800, speed: 200, durationMs: 480, telegraphMs: 650, recoverMs: 550 } }] },
      veteran: { movement: { id: 'hover', params: { radius: 14, chase: 80, leash: 120 } }, attacks: [{ id: 'dart', params: { range: 110, cooldownMs: 2300, speed: 230, durationMs: 520, telegraphMs: 560, recoverMs: 480 } }] },
      elite: {
        movement: { id: 'hover', params: { radius: 14, chase: 80, leash: 120 } },
        attacks: [{ id: 'dart', params: { range: 120, cooldownMs: 1900, speed: 250, durationMs: 560, telegraphMs: 480, recoverMs: 400, chain: 2 } }],
      },
    },
  },
});

/** Minijefes / jefes: entidades con máquina de estados por fases. */
export const BOSS_TYPES = Object.freeze({
  devouringFlower: {
    id: 'devouringFlower',
    name: 'Flor Devoradora',
    title: 'Minijefe de los jardines perdidos',
    rank: 'miniboss',
    /** Base 5 × vida del nivel (1,15) → 6 golpes en el nivel 1-2. */
    hp: 5,
    body: { width: 30, height: 34 },
    displayHeight: 52,
    /** Fase 2 al 50 % de la vida. */
    phases: [
      {
        id: 1, fromHpRatio: 1,
        // Ataques alternados de a uno, con pausa y ventana de vulnerabilidad larga.
        sequence: [['seeds'], ['roots']],
        idleMs: 1300, windupMs: 900, recoverMs: 1800,
        seeds: { count: 3, spread: 46, speed: 1 },
        roots: { count: 2, warnMs: 950, activeMs: 750, width: 40, gap: 56 },
      },
      {
        id: 2, fromHpRatio: 0.5,
        // Combina patrones (semillas + raíces) con pausas más cortas, nunca simultáneos.
        sequence: [['seeds', 'roots'], ['roots', 'seeds']],
        idleMs: 800, windupMs: 750, recoverMs: 1400,
        seeds: { count: 4, spread: 40, speed: 1.1 },
        roots: { count: 3, warnMs: 800, activeMs: 700, width: 40, gap: 48 },
      },
    ],
  },
});

/** Proyectiles: arte del atlas de objetos del nivel 2 (con respaldo dibujado). */
export const PROJECTILES = Object.freeze({
  clod: { id: 'clod', gravity: true, size: 6, color: 0x7a4b2a, lifeMs: 2500, art: null },
  feather: { id: 'feather', gravity: false, size: 5, color: 0x2b2b3a, lifeMs: 2600, art: null },
  seed: { id: 'seed', gravity: true, size: 7, color: 0xd9426a, lifeMs: 3200, art: 'seed', displayHeight: 8 },
});

export function getEnemyType(id) {
  const type = ENEMY_TYPES[id];
  if (!type) throw new Error(`Enemigo desconocido: "${id}"`);
  return type;
}

export function getBossType(id) {
  const type = BOSS_TYPES[id];
  if (!type) throw new Error(`Jefe desconocido: "${id}"`);
  return type;
}

/**
 * Configuración final de un enemigo de nivel: especie + rango + dificultad.
 * Pura (testeable). Cada multiplicador se aplica UNA vez, acá.
 *
 * @param spec        { type, rank='normal' } (datos del nivel)
 * @param difficulty  resultado de resolveDifficulty()
 */
export function resolveEnemy(spec, difficulty) {
  const type = getEnemyType(spec.type);
  const rankId = promoteRank(spec.rank ?? 'normal', difficulty?.rankShift ?? 0);
  const rank = getRank(rankId);
  const pattern = type.patterns[rankId] ?? type.patterns.normal;
  const d = difficulty ?? {};
  const scaleAttack = (attack) => ({
    id: attack.id,
    params: {
      ...attack.params,
      range: (attack.params.range ?? 0) * (d.aggroRange ?? 1),
      cooldownMs: (attack.params.cooldownMs ?? 0) * (d.attackCooldown ?? 1),
      telegraphMs: (attack.params.telegraphMs ?? 0) * (d.telegraphMs ?? 1),
      recoverMs: attack.params.recoverMs ?? 400,
      projectileSpeed: d.projectileSpeed ?? 1,
    },
  });
  return {
    type: type.id,
    name: type.name,
    art: type.id,
    legacyArt: type.legacyArt,
    anims: type.anims,
    rank: rankId,
    hp: scaleHp(rank.hp, d.enemyHp ?? 1),
    damage: scaleDamage(type.damage ?? 1, d.enemyDamage ?? 1),
    xp: rank.xp,
    scale: rank.scale,
    look: rank.look,
    gravity: type.gravity,
    stompable: type.stompable,
    body: { ...type.body },
    displayHeight: type.displayHeight,
    speed: type.speed * rank.speed * (d.enemySpeed ?? 1),
    movement: { id: pattern.movement.id, params: { ...(pattern.movement.params ?? {}) } },
    attacks: pattern.attacks.map(scaleAttack),
  };
}
