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
  // ─── Nivel 1-3: El molino abandonado (paquete 03, atlas `art-l3-enemies`) ───
  // Más duros que los del jardín: `toughness` suma vida sobre la del rango
  // (pensado para las armas), y cada uno exige leer una ventana distinta.

  /** Babosa acorazada: el caparazón frena golpes de frente; vulnerable de espaldas o tras saltar. */
  armoredSlime: {
    id: 'armoredSlime',
    pack: 'l3',
    name: 'Babosa acorazada',
    gravity: true,
    body: { width: 16, height: 12 },
    displayHeight: 17,
    speed: 26,
    damage: 1,
    stompable: true,
    toughness: 1,
    armor: 'front',
    anims: {
      idle: { frames: ['idle_0', 'idle_1', 'idle_2', 'idle_1'], fps: 4 },
      move: { frames: ['idle_0', 'idle_1', 'idle_2', 'idle_1'], fps: 6 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['jump'], fps: 1 },
      land: { frames: ['land'], fps: 1 },
      recover: { frames: ['land'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 80 } }, attacks: [{ id: 'hop', params: { range: 70, cooldownMs: 2300, jumpVelocity: 250, telegraphMs: 520, recoverMs: 750 } }] },
      veteran: {
        movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } },
        attacks: [{ id: 'leap', params: { range: 110, cooldownMs: 2300, jumpVelocity: 320, telegraphMs: 520, recoverMs: 700 } }],
      },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } },
        attacks: [
          { id: 'leap', params: { range: 120, cooldownMs: 2200, jumpVelocity: 330, telegraphMs: 480, recoverMs: 650 } },
          { id: 'hop', params: { range: 50, cooldownMs: 1600, jumpVelocity: 220, telegraphMs: 380, recoverMs: 600 } },
        ],
      },
    },
  },

  /** Cuervo veterano: dos picadas seguidas, cada una con su aviso. */
  veteranCrow: {
    id: 'veteranCrow',
    pack: 'l3',
    name: 'Cuervo veterano',
    gravity: false,
    body: { width: 14, height: 11 },
    displayHeight: 17,
    speed: 50,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: {
      idle: { frames: ['fly'], fps: 1 },
      move: { frames: ['fly', 'recover'], fps: 5 },
      telegraph: { frames: ['idle_1'], fps: 1 },
      attack: { frames: ['dive'], fps: 1 },
      recover: { frames: ['recover'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'swoop', params: { range: 90, cooldownMs: 2600, speed: 210, telegraphMs: 520, recoverMs: 520, chain: 2 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'swoop', params: { range: 100, cooldownMs: 2300, speed: 225, telegraphMs: 480, recoverMs: 480, chain: 2 } }] },
      elite: {
        movement: { id: 'fly', params: { bob: 4 } },
        attacks: [
          { id: 'swoop', params: { range: 100, cooldownMs: 2300, speed: 225, telegraphMs: 460, recoverMs: 460, chain: 2 } },
          { id: 'drop', params: { range: 22, cooldownMs: 1900, telegraphMs: 320, recoverMs: 200, projectile: 'feather' } },
        ],
      },
    },
  },

  /** Topo acorazado: avisa con tierra, emerge, golpea y se vuelve a esconder. */
  armoredMole: {
    id: 'armoredMole',
    pack: 'l3',
    name: 'Topo acorazado',
    gravity: true,
    body: { width: 15, height: 12 },
    displayHeight: 17,
    speed: 50,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      hidden: { frames: ['hidden'], fps: 1 },
      idle: { frames: ['idle', 'peek'], fps: 2 },
      move: { frames: ['hidden'], fps: 1 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      emerge: { frames: ['emerge'], fps: 1, repeat: 0 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['peek'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'burrow', params: { hiddenMs: 1500, warnMs: 700, upMs: 1500, follow: 55, range: 130 } }, attacks: [] },
      veteran: { movement: { id: 'burrow', params: { hiddenMs: 1300, warnMs: 600, upMs: 1400, follow: 70, range: 150 } }, attacks: [] },
      elite: {
        movement: { id: 'burrow', params: { hiddenMs: 1300, warnMs: 600, upMs: 1500, follow: 70, range: 150 } },
        attacks: [{ id: 'throw', params: { range: 150, cooldownMs: 1900, telegraphMs: 400, recoverMs: 300, projectile: 'clod', count: 2 } }],
      },
    },
  },

  /** Muñeco de paja: se acerca y ataca con la horquilla a corta distancia. */
  strawPuppet: {
    id: 'strawPuppet',
    pack: 'l3',
    name: 'Muñeco de paja',
    gravity: true,
    body: { width: 13, height: 19 },
    displayHeight: 21,
    speed: 34,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      idle: { frames: ['idle'], fps: 1 },
      move: { frames: ['walk_0', 'walk_1'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack', 'attack_1'], fps: 8 },
      recover: { frames: ['idle'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'swipe', params: { range: 34, cooldownMs: 1800, speed: 150, durationMs: 220, telegraphMs: 520, recoverMs: 650 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 40, cooldownMs: 1500, speed: 170, durationMs: 240, telegraphMs: 460, recoverMs: 600 } }] },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } },
        attacks: [
          { id: 'swipe', params: { range: 40, cooldownMs: 1500, speed: 170, durationMs: 240, telegraphMs: 440, recoverMs: 580 } },
          { id: 'hop', params: { range: 70, cooldownMs: 2600, jumpVelocity: 260, telegraphMs: 420, recoverMs: 500 } },
        ],
      },
    },
  },

  /** Engranaje viviente: gira y rueda hacia vos; después queda aturdido (ahí se lo pisa). */
  livingGear: {
    id: 'livingGear',
    pack: 'l3',
    name: 'Engranaje viviente',
    gravity: true,
    body: { width: 16, height: 16 },
    displayHeight: 18,
    speed: 22,
    damage: 1,
    stompable: 'recover',
    toughness: 1,
    anims: {
      idle: { frames: ['idle_0', 'idle_1', 'idle_2'], fps: 4 },
      move: { frames: ['idle_0', 'idle_1', 'idle_2'], fps: 6 },
      telegraph: { frames: ['spin_0', 'idle_0'], fps: 10 },
      attack: { frames: ['spin_0', 'spin_1'], fps: 12 },
      recover: { frames: ['recover'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol' }, attacks: [{ id: 'roll', params: { range: 110, cooldownMs: 2600, speed: 190, durationMs: 900, telegraphMs: 600, recoverMs: 1300 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true } }, attacks: [{ id: 'roll', params: { range: 130, cooldownMs: 2300, speed: 215, durationMs: 950, telegraphMs: 540, recoverMs: 1200 } }] },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true } },
        attacks: [
          { id: 'roll', params: { range: 140, cooldownMs: 2200, speed: 230, durationMs: 1000, telegraphMs: 500, recoverMs: 1100 } },
          { id: 'hop', params: { range: 50, cooldownMs: 2000, jumpVelocity: 240, telegraphMs: 400, recoverMs: 700 } },
        ],
      },
    },
  },

  /** Espíritu del molino: flota y lanza una llama lenta apuntada. */
  millSpirit: {
    id: 'millSpirit',
    pack: 'l3',
    name: 'Espíritu del molino',
    gravity: false,
    body: { width: 12, height: 13 },
    displayHeight: 18,
    speed: 26,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: {
      idle: { frames: ['idle_0', 'idle_1', 'idle_2', 'idle_3'], fps: 5 },
      move: { frames: ['idle_0', 'idle_1', 'idle_2', 'idle_3'], fps: 6 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['telegraph'], fps: 1 },
      recover: { frames: ['idle_3'], fps: 1 },
      hurt: { frames: ['hurt'], fps: 1 },
      defeat: { frames: ['hurt', 'defeat'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 16 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 2600, speed: 95, telegraphMs: 700, recoverMs: 500, projectile: 'wisp' } }] },
      veteran: { movement: { id: 'hover', params: { radius: 14, chase: 50, leash: 110 } }, attacks: [{ id: 'shoot', params: { range: 170, cooldownMs: 2300, speed: 105, telegraphMs: 620, recoverMs: 450, projectile: 'wisp' } }] },
      elite: {
        movement: { id: 'hover', params: { radius: 14, chase: 60, leash: 120 } },
        attacks: [
          { id: 'shoot', params: { range: 170, cooldownMs: 2100, speed: 110, telegraphMs: 600, recoverMs: 450, projectile: 'wisp' } },
          { id: 'dart', params: { range: 90, cooldownMs: 3000, speed: 180, durationMs: 420, telegraphMs: 600, recoverMs: 600 } },
        ],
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
    phaseTitles: { 2: '¡furiosa!' },
    defeatText: '¡Flor Devoradora vencida!',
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

  /**
   * Jefe del Mundo 1 (nivel 1-3). Tres fases por vida restante. Sólo recibe
   * daño en sus ventanas de recuperación (aturdido tras cada secuencia):
   * pisotón, Impulso/Embestida o cualquier arma. Cada ataque se anuncia.
   *  1 (100–65 %): golpe con salto (onda en el suelo) y zarpazo.
   *  2 (65–30 %):  hojas en abanico, viento que empuja, invoca muñecos (máx. 2).
   *  3 (30–0 %):   combina los anteriores con pausas más cortas.
   */
  scarecrow: {
    id: 'scarecrow',
    name: 'Espantapájaros Encantado',
    title: 'Guardián del molino',
    rank: 'boss',
    phaseTitles: { 2: 'despierta el viento', 3: '¡furia del molino!' },
    defeatText: '¡Espantapájaros Encantado vencido!',
    /** Base 22 × vida del nivel (1,3) → 29 de vida en el 1-3. */
    hp: 22,
    /** Daño máximo por golpe (el arma más fuerte no lo saltea). */
    maxHitDamage: 2,
    body: { width: 24, height: 40 },
    /** Escala sobre el atlas del paquete 1 (cuadros de 132×112): ≈ 52 px lógicos. */
    scale: 1.4,
    pivot: { x: 0.5, y: 0.97 },
    maxSummons: 2,
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['slam'], ['swipe'], ['slam', 'swipe']],
        idleMs: 1000, windupMs: 800, recoverMs: 2000,
        slam: { jumpVelocity: 380, waveWidth: 34, waveMs: 420 },
        swipe: { speed: 170, durationMs: 380 },
      },
      {
        id: 2, fromHpRatio: 0.65,
        sequence: [['leaves'], ['wind', 'leaves'], ['summon'], ['slam', 'leaves']],
        idleMs: 850, windupMs: 720, recoverMs: 1800,
        slam: { jumpVelocity: 400, waveWidth: 38, waveMs: 420 },
        swipe: { speed: 190, durationMs: 380 },
        leaves: { count: 3, spread: 0.32, speed: 120 },
        wind: { force: 300, durationMs: 1300 },
      },
      {
        id: 3, fromHpRatio: 0.3,
        sequence: [['slam', 'leaves'], ['wind', 'slam'], ['summon', 'leaves', 'swipe'], ['leaves', 'slam']],
        idleMs: 650, windupMs: 640, recoverMs: 1500,
        slam: { jumpVelocity: 420, waveWidth: 42, waveMs: 400 },
        swipe: { speed: 210, durationMs: 400 },
        leaves: { count: 5, spread: 0.26, speed: 135 },
        wind: { force: 340, durationMs: 1400 },
      },
    ],
  },
});

/** Proyectiles: arte del atlas de objetos del nivel 2 (con respaldo dibujado). */
export const PROJECTILES = Object.freeze({
  clod: { id: 'clod', gravity: true, size: 6, color: 0x7a4b2a, lifeMs: 2500, art: null },
  feather: { id: 'feather', gravity: false, size: 5, color: 0x2b2b3a, lifeMs: 2600, art: null },
  seed: { id: 'seed', gravity: true, size: 7, color: 0xd9426a, lifeMs: 3200, art: 'seed', displayHeight: 8 },
  /** Llama lenta del espíritu del molino (cuadro del atlas de enemigos del nivel 3). */
  wisp: { id: 'wisp', gravity: false, size: 7, color: 0xc07aff, lifeMs: 3600, art: 'millSpirit_attack', atlas: 'art-l3-enemies', displayHeight: 9 },
  /** Hoja del Espantapájaros (fase 2). */
  leaf: { id: 'leaf', gravity: false, size: 6, color: 0xd9a040, lifeMs: 3000, art: 'fx_leaf_0', atlas: 'art-l3-objects', displayHeight: 7 },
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
    pack: type.pack ?? 'l2',
    armor: type.armor ?? null,
    name: type.name,
    art: type.id,
    legacyArt: type.legacyArt,
    anims: type.anims,
    rank: rankId,
    hp: scaleHp(rank.hp + (type.toughness ?? 0), d.enemyHp ?? 1),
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
