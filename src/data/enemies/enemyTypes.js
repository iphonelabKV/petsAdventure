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
/** Paquete 07: una sola pose por especie (ver coralCrab). */
const L7_ANIMS = Object.freeze({
  idle: { frames: ['idle'], fps: 1 },
  move: { frames: ['idle'], fps: 1 },
  telegraph: { frames: ['idle'], fps: 1 },
  attack: { frames: ['idle'], fps: 1 },
  recover: { frames: ['idle'], fps: 1 },
  hurt: { frames: ['idle'], fps: 1 },
  defeat: { frames: ['idle'], fps: 1, repeat: 0 },
});

/** Paquete 08: cuadros generados desde una pose (scripts/art/procAnim.mjs). */
const L8_MOVE = ['move_0', 'move_1', 'move_2', 'move_3'];
/** Paquete 10: cuadros propios de golpe y caída (y quieto distinto del paso). */
const L10_ANIMS = Object.freeze({
  idle: { frames: ['idle'], fps: 1 },
  move: { frames: L8_MOVE, fps: 8 },
  telegraph: { frames: ['telegraph'], fps: 1 },
  attack: { frames: ['attack'], fps: 1 },
  recover: { frames: ['idle'], fps: 1 },
  hurt: { frames: ['hurt'], fps: 1 },
  defeat: { frames: ['defeat'], fps: 1, repeat: 0 },
});
const L8_ANIMS = Object.freeze({
  idle: { frames: L8_MOVE, fps: 4 },
  move: { frames: L8_MOVE, fps: 7 },
  telegraph: { frames: ['telegraph'], fps: 1 },
  attack: { frames: ['attack'], fps: 1 },
  recover: { frames: L8_MOVE, fps: 3 },
  hurt: { frames: ['idle'], fps: 1 },
  defeat: { frames: ['idle'], fps: 1, repeat: 0 },
});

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

  // ─── Mundo 2 · Nivel 4: Sendero Encantado (paquete 04, atlas `art-l4-enemies`) ───
  // Más rápidos y con más amenaza aérea que Villa Patitas. El slime espinoso
  // no se puede pisar (pide arma o esquivarlo); el resto sí.

  /** Slime espinoso: emboscada corta; las espinas lastiman si se lo pisa. */
  thornSlime: {
    id: 'thornSlime',
    pack: 'l4',
    name: 'Slime espinoso',
    gravity: true,
    body: { width: 16, height: 11 },
    displayHeight: 16,
    speed: 28,
    damage: 1,
    stompable: false,
    toughness: 1,
    anims: {
      idle: { frames: ['idle', 'move'], fps: 3 },
      move: { frames: ['idle', 'move'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      land: { frames: ['move'], fps: 1 },
      recover: { frames: ['move'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 80 } }, attacks: [{ id: 'hop', params: { range: 60, cooldownMs: 2200, jumpVelocity: 240, telegraphMs: 500, recoverMs: 700 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'leap', params: { range: 110, cooldownMs: 2200, jumpVelocity: 320, telegraphMs: 480, recoverMs: 650 } }] },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } },
        attacks: [
          { id: 'leap', params: { range: 120, cooldownMs: 2000, jumpVelocity: 330, telegraphMs: 450, recoverMs: 600 } },
          { id: 'hop', params: { range: 50, cooldownMs: 1500, jumpVelocity: 220, telegraphMs: 360, recoverMs: 550 } },
        ],
      },
      /** Nivel 5: salto largo con aviso marcado (aplastado visible ~0,7 s). */
      anticipate: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'leap', params: { range: 115, cooldownMs: 2500, jumpVelocity: 320, telegraphMs: 720, recoverMs: 700 } }] },
    },
  },

  /** Murciélago del susurro: veloz; aviso y picado en diagonal. */
  whisperBat: {
    id: 'whisperBat',
    pack: 'l4',
    name: 'Murciélago del susurro',
    gravity: false,
    body: { width: 12, height: 9 },
    displayHeight: 14,
    speed: 56,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: {
      idle: { frames: ['fly_0', 'fly_1'], fps: 8 },
      move: { frames: ['fly_0', 'fly_1'], fps: 10 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['dive'], fps: 1 },
      recover: { frames: ['fly_1'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'dive'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 6 } }, attacks: [{ id: 'swoop', params: { range: 90, cooldownMs: 2500, speed: 230, telegraphMs: 460, recoverMs: 480 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'swoop', params: { range: 100, cooldownMs: 2200, speed: 245, telegraphMs: 420, recoverMs: 440, chain: 2 } }] },
      elite: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'swoop', params: { range: 110, cooldownMs: 2000, speed: 255, telegraphMs: 400, recoverMs: 420, chain: 3 } }] },
      /** Nivel 5: picado doble con aviso legible. */
      twin: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'swoop', params: { range: 100, cooldownMs: 2600, speed: 235, telegraphMs: 680, recoverMs: 520, chain: 2 } }] },
    },
  },

  /** Duende de esporas: flota y dispara nubes lentas de esporas. */
  sporeSprite: {
    id: 'sporeSprite',
    pack: 'l4',
    name: 'Duende de esporas',
    gravity: false,
    body: { width: 12, height: 13 },
    displayHeight: 17,
    speed: 20,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: {
      idle: { frames: ['idle_0', 'idle_1'], fps: 4 },
      move: { frames: ['idle_0', 'idle_1'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['idle_1'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 10 } }, attacks: [{ id: 'shoot', params: { range: 140, cooldownMs: 2700, speed: 80, telegraphMs: 720, recoverMs: 500, projectile: 'spore' } }] },
      veteran: { movement: { id: 'hover', params: { radius: 12, chase: 40, leash: 100 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 2300, speed: 90, telegraphMs: 640, recoverMs: 450, projectile: 'spore' } }] },
      elite: {
        movement: { id: 'hover', params: { radius: 12, chase: 50, leash: 110 } },
        attacks: [
          { id: 'shoot', params: { range: 170, cooldownMs: 2100, speed: 95, telegraphMs: 600, recoverMs: 450, projectile: 'spore' } },
          { id: 'drop', params: { range: 24, cooldownMs: 1800, telegraphMs: 320, recoverMs: 200, projectile: 'spore' } },
        ],
      },
    },
  },

  /** Raicita: criatura de raíces que carga a ras del suelo. */
  rootling: {
    id: 'rootling',
    pack: 'l4',
    name: 'Raicita',
    gravity: true,
    body: { width: 13, height: 15 },
    displayHeight: 17,
    speed: 36,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      idle: { frames: ['idle'], fps: 1 },
      move: { frames: ['walk', 'run'], fps: 7 },
      telegraph: { frames: ['idle'], fps: 1 },
      attack: { frames: ['run', 'attack'], fps: 10 },
      recover: { frames: ['idle'], fps: 1 },
      hurt: { frames: ['walk'], fps: 1 },
      defeat: { frames: ['walk', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 70, cooldownMs: 2200, speed: 190, durationMs: 420, telegraphMs: 540, recoverMs: 750 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 80, cooldownMs: 1900, speed: 210, durationMs: 460, telegraphMs: 480, recoverMs: 700 } }] },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } },
        attacks: [
          { id: 'swipe', params: { range: 80, cooldownMs: 1900, speed: 220, durationMs: 460, telegraphMs: 460, recoverMs: 650 } },
          { id: 'hop', params: { range: 50, cooldownMs: 2200, jumpVelocity: 260, telegraphMs: 400, recoverMs: 600 } },
        ],
      },
      /** Nivel 5: viaja bajo tierra y avisa en el suelo (tiembla) antes de salir. */
      warned: { movement: { id: 'burrow', params: { hiddenMs: 1600, warnMs: 720, upMs: 1300, follow: 45, range: 110 } }, attacks: [] },
    },
  },

  /** Búho vigía maldito: vigila desde lo alto, picada doble y plumas. */
  owlScout: {
    id: 'owlScout',
    pack: 'l4',
    name: 'Búho vigía maldito',
    gravity: false,
    body: { width: 14, height: 14 },
    displayHeight: 21,
    speed: 44,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      idle: { frames: ['perch', 'alert'], fps: 2 },
      move: { frames: ['fly'], fps: 1 },
      telegraph: { frames: ['alert'], fps: 1 },
      attack: { frames: ['dive'], fps: 1 },
      recover: { frames: ['fly'], fps: 1 },
      hurt: { frames: ['alert'], fps: 1 },
      defeat: { frames: ['alert', 'dive'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 3 } }, attacks: [{ id: 'swoop', params: { range: 100, cooldownMs: 2600, speed: 215, telegraphMs: 520, recoverMs: 520 } }] },
      veteran: {
        movement: { id: 'fly', params: { bob: 3 } },
        attacks: [
          { id: 'swoop', params: { range: 110, cooldownMs: 2300, speed: 230, telegraphMs: 480, recoverMs: 480, chain: 2 } },
          { id: 'drop', params: { range: 24, cooldownMs: 1800, telegraphMs: 320, recoverMs: 200, projectile: 'feather' } },
        ],
      },
      elite: {
        movement: { id: 'fly', params: { bob: 3 } },
        attacks: [
          { id: 'swoop', params: { range: 120, cooldownMs: 2100, speed: 240, telegraphMs: 450, recoverMs: 450, chain: 2 } },
          { id: 'drop', params: { range: 26, cooldownMs: 1600, telegraphMs: 300, recoverMs: 200, projectile: 'feather' } },
        ],
      },
      /** Nivel 5: dispara ráfagas de viento lentas (Paloma las bloquea o refleja). */
      gale: {
        movement: { id: 'fly', params: { bob: 3 } },
        attacks: [{ id: 'shoot', params: { range: 140, cooldownMs: 2800, speed: 105, telegraphMs: 700, recoverMs: 500, projectile: 'windGust' } }],
      },
    },
  },

  /** Enjambre de luciérnagas embrujadas: persigue y embiste en línea recta. */
  fireflySwarm: {
    id: 'fireflySwarm',
    pack: 'l4',
    name: 'Enjambre embrujado',
    gravity: false,
    body: { width: 14, height: 12 },
    displayHeight: 15,
    speed: 40,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: {
      idle: { frames: ['idle_0', 'idle_1'], fps: 8 },
      move: { frames: ['idle_0', 'idle_1'], fps: 10 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['idle_1'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 20, chase: 60, leash: 120 } }, attacks: [{ id: 'dart', params: { range: 100, cooldownMs: 2600, speed: 200, durationMs: 450, telegraphMs: 580, recoverMs: 520 } }] },
      veteran: { movement: { id: 'hover', params: { radius: 18, chase: 75, leash: 130 } }, attacks: [{ id: 'dart', params: { range: 110, cooldownMs: 2200, speed: 215, durationMs: 480, telegraphMs: 520, recoverMs: 480 } }] },
      elite: { movement: { id: 'hover', params: { radius: 18, chase: 80, leash: 140 } }, attacks: [{ id: 'dart', params: { range: 120, cooldownMs: 1900, speed: 230, durationMs: 500, telegraphMs: 480, recoverMs: 420, chain: 2 } }] },
    },
  },

  // ─── Paquete 06 — El Árbol Ancestral (atlas l6; 4 poses por especie) ──
  // Avisos ≥ 0,8 s y pausas largas: amenazas legibles para el 42/100.

  /** Raíz corrompida: patrulla y carga corta con aviso; queda expuesta al terminar. */
  corruptedRoot: {
    id: 'corruptedRoot',
    pack: 'l6',
    name: 'Raíz corrompida',
    gravity: true,
    body: { width: 16, height: 13 },
    displayHeight: 17,
    speed: 30,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      idle: { frames: ['idle'], fps: 1 },
      move: { frames: ['idle', 'walk'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['walk'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 70, cooldownMs: 2600, speed: 200, durationMs: 420, telegraphMs: 820, recoverMs: 1000 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 80, cooldownMs: 2300, speed: 215, durationMs: 450, telegraphMs: 800, recoverMs: 950 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 85, cooldownMs: 2100, speed: 225, durationMs: 460, telegraphMs: 800, recoverMs: 900 } }] },
    },
  },

  /** Hongo somnífero: quieto; esporas lentas cada ~3 s. */
  sleepShroom: {
    id: 'sleepShroom',
    pack: 'l6',
    name: 'Hongo somnífero',
    gravity: true,
    body: { width: 14, height: 14 },
    displayHeight: 17,
    speed: 0,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      idle: { frames: ['idle_0', 'idle_1'], fps: 2 },
      move: { frames: ['idle_0', 'idle_1'], fps: 2 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['idle_1'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 150 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 3000, speed: 70, telegraphMs: 850, recoverMs: 600, projectile: 'sleepSpore' } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 160 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 2700, speed: 78, telegraphMs: 820, recoverMs: 550, projectile: 'sleepSpore' } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 170 } }, attacks: [{ id: 'shoot', params: { range: 170, cooldownMs: 2500, speed: 82, telegraphMs: 800, recoverMs: 550, projectile: 'sleepSpore' } }] },
    },
  },

  /** Escarabajo rúnico: caparazón frontal; embiste y queda expuesto en la pausa (o por detrás). */
  runeBeetle: {
    id: 'runeBeetle',
    pack: 'l6',
    name: 'Escarabajo rúnico',
    armor: 'front',
    gravity: true,
    body: { width: 18, height: 11 },
    displayHeight: 14,
    speed: 26,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: {
      idle: { frames: ['idle'], fps: 1 },
      move: { frames: ['idle', 'walk'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['idle'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 90, cooldownMs: 2800, speed: 230, durationMs: 520, telegraphMs: 850, recoverMs: 1400 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 95, cooldownMs: 2500, speed: 240, durationMs: 540, telegraphMs: 820, recoverMs: 1300 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 100, cooldownMs: 2300, speed: 250, durationMs: 560, telegraphMs: 800, recoverMs: 1250 } }] },
    },
  },

  /** Enredadera trampa: escondida en su lugar; avisa en el suelo y muerde (alcance fijo). */
  vineTrap: {
    id: 'vineTrap',
    pack: 'l6',
    name: 'Enredadera trampa',
    gravity: true,
    body: { width: 14, height: 16 },
    displayHeight: 19,
    speed: 0,
    damage: 1,
    stompable: false,
    toughness: 1,
    anims: {
      idle: { frames: ['idle'], fps: 1 },
      move: { frames: ['idle'], fps: 1 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack_0', 'attack'], fps: 6 },
      recover: { frames: ['idle'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'burrow', params: { hiddenMs: 1800, warnMs: 850, upMs: 1400, follow: 0, range: 70 } }, attacks: [] },
      veteran: { movement: { id: 'burrow', params: { hiddenMs: 1600, warnMs: 820, upMs: 1400, follow: 0, range: 80 } }, attacks: [] },
      // Élite: al asomar lanza un terrón espinoso (aviso largo).
      elite: {
        movement: { id: 'burrow', params: { hiddenMs: 1500, warnMs: 800, upMs: 1500, follow: 0, range: 80 } },
        attacks: [{ id: 'throw', params: { range: 130, cooldownMs: 2400, telegraphMs: 820, recoverMs: 600, projectile: 'clod', count: 1 } }],
      },
    },
  },

  /** Espíritu del bosque: flota y lanza un orbe lento con pausa larga. */
  forestSpirit: {
    id: 'forestSpirit',
    pack: 'l6',
    name: 'Espíritu del bosque',
    gravity: false,
    body: { width: 11, height: 13 },
    displayHeight: 15,
    speed: 18,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: {
      idle: { frames: ['idle_0', 'idle_1'], fps: 4 },
      move: { frames: ['idle_0', 'idle_1'], fps: 5 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      recover: { frames: ['idle_1'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 10 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 3200, speed: 75, telegraphMs: 850, recoverMs: 700, projectile: 'corruptionOrb' } }] },
      veteran: { movement: { id: 'hover', params: { radius: 12, chase: 35, leash: 100 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 2900, speed: 82, telegraphMs: 820, recoverMs: 650, projectile: 'corruptionOrb' } }] },
      elite: { movement: { id: 'hover', params: { radius: 12, chase: 40, leash: 110 } }, attacks: [{ id: 'shoot', params: { range: 170, cooldownMs: 2700, speed: 86, telegraphMs: 800, recoverMs: 650, projectile: 'corruptionOrb' } }] },
    },
  },

  /** Guardia del árbol (élite): golpe de suelo muy anunciado y recuperación larga. */
  treeGuard: {
    id: 'treeGuard',
    pack: 'l6',
    name: 'Guardia del árbol',
    gravity: true,
    body: { width: 18, height: 22 },
    displayHeight: 26,
    speed: 22,
    damage: 1,
    stompable: true,
    toughness: 3,
    anims: {
      idle: { frames: ['idle'], fps: 1 },
      move: { frames: ['idle', 'walk'], fps: 4 },
      telegraph: { frames: ['telegraph'], fps: 1 },
      attack: { frames: ['attack'], fps: 1 },
      land: { frames: ['attack'], fps: 1 },
      recover: { frames: ['walk'], fps: 1 },
      hurt: { frames: ['telegraph'], fps: 1 },
      defeat: { frames: ['telegraph', 'attack'], fps: 6, repeat: 0 },
    },
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'hop', params: { range: 55, cooldownMs: 2800, jumpVelocity: 220, telegraphMs: 950, recoverMs: 1600 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'hop', params: { range: 60, cooldownMs: 2600, jumpVelocity: 230, telegraphMs: 900, recoverMs: 1500 } }] },
      elite: {
        movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } },
        attacks: [
          { id: 'hop', params: { range: 60, cooldownMs: 2600, jumpVelocity: 240, telegraphMs: 900, recoverMs: 1500 } },
          { id: 'swipe', params: { range: 70, cooldownMs: 3000, speed: 170, durationMs: 380, telegraphMs: 850, recoverMs: 1300 } },
        ],
      },
    },
  },
  // ─── Mundo 3 · Nivel 7 (paquete 07): UNA pose por especie ─────────────
  // Las seis láminas del paquete son poses preliminares, no ciclos: todas las
  // animaciones usan `idle` y el aviso/ataque se lee por tween, tinte y efecto.
  /** Cangrejo de coral: pinza frontal (defensa al frente); tras golpear se recupera expuesto. */
  coralCrab: {
    id: 'coralCrab',
    pack: 'l7',
    name: 'Cangrejo de coral',
    armor: 'front',
    gravity: true,
    body: { width: 18, height: 11 },
    displayHeight: 15,
    speed: 28,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L7_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'swipe', params: { range: 70, cooldownMs: 2700, speed: 190, durationMs: 380, telegraphMs: 850, recoverMs: 1300 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 80, cooldownMs: 2500, speed: 205, durationMs: 400, telegraphMs: 820, recoverMs: 1200 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 85, cooldownMs: 2300, speed: 215, durationMs: 420, telegraphMs: 800, recoverMs: 1150 } }] },
    },
  },

  /** Medusa eléctrica: flota; descarga anunciada hacia abajo (zona de peligro). */
  electricJelly: {
    id: 'electricJelly',
    pack: 'l7',
    name: 'Medusa eléctrica',
    gravity: false,
    body: { width: 12, height: 14 },
    displayHeight: 16,
    speed: 14,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: L7_ANIMS,
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 8 } }, attacks: [{ id: 'drop', params: { range: 40, cooldownMs: 2800, telegraphMs: 900, recoverMs: 800, projectile: 'jellySpark' } }] },
      veteran: { movement: { id: 'hover', params: { radius: 10, chase: 25, leash: 80 } }, attacks: [{ id: 'drop', params: { range: 46, cooldownMs: 2500, telegraphMs: 860, recoverMs: 750, projectile: 'jellySpark' } }] },
      elite: { movement: { id: 'hover', params: { radius: 10, chase: 30, leash: 90 } }, attacks: [{ id: 'drop', params: { range: 50, cooldownMs: 2300, telegraphMs: 850, recoverMs: 700, projectile: 'jellySpark' } }] },
    },
  },

  /** Raya sombría: planea y embiste de costado tras un aviso claro. */
  shadowRay: {
    id: 'shadowRay',
    pack: 'l7',
    name: 'Raya sombría',
    gravity: false,
    body: { width: 20, height: 9 },
    displayHeight: 14,
    speed: 32,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L7_ANIMS,
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 110, cooldownMs: 3200, speed: 170, durationMs: 650, telegraphMs: 900, recoverMs: 1000 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 6 } }, attacks: [{ id: 'dart', params: { range: 120, cooldownMs: 2900, speed: 180, durationMs: 680, telegraphMs: 870, recoverMs: 950 } }] },
      elite: { movement: { id: 'fly', params: { bob: 6 } }, attacks: [{ id: 'dart', params: { range: 130, cooldownMs: 2700, speed: 190, durationMs: 700, telegraphMs: 850, recoverMs: 900, chain: 2 } }] },
    },
  },

  /** Piraña de cristal: emboscada SÓLO en el agua (se esconde, avisa y salta). */
  crystalPiranha: {
    id: 'crystalPiranha',
    pack: 'l7',
    name: 'Piraña de cristal',
    gravity: true,
    body: { width: 14, height: 9 },
    displayHeight: 12,
    speed: 0,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: L7_ANIMS,
    patterns: {
      normal: { movement: { id: 'burrow', params: { hiddenMs: 1900, warnMs: 900, upMs: 1100, follow: 0, range: 60 } }, attacks: [] },
      veteran: { movement: { id: 'burrow', params: { hiddenMs: 1700, warnMs: 860, upMs: 1100, follow: 0, range: 70 } }, attacks: [] },
      // Élite (no se usa en el nivel 7): además salta del agua con aviso.
      elite: {
        movement: { id: 'burrow', params: { hiddenMs: 1600, warnMs: 850, upMs: 1200, follow: 20, range: 70 } },
        attacks: [{ id: 'hop', params: { range: 40, cooldownMs: 2600, jumpVelocity: 240, telegraphMs: 850, recoverMs: 700 } }],
      },
    },
  },

  /** Tortuga corrupta: lenta, caparazón al frente; vulnerable por detrás o en la pausa. */
  corruptTurtle: {
    id: 'corruptTurtle',
    pack: 'l7',
    name: 'Tortuga corrupta',
    armor: 'front',
    gravity: true,
    body: { width: 22, height: 13 },
    displayHeight: 16,
    speed: 16,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L7_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 90 } }, attacks: [{ id: 'swipe', params: { range: 60, cooldownMs: 3200, speed: 150, durationMs: 450, telegraphMs: 950, recoverMs: 1600 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'swipe', params: { range: 65, cooldownMs: 3000, speed: 160, durationMs: 460, telegraphMs: 900, recoverMs: 1500 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 70, cooldownMs: 2800, speed: 170, durationMs: 480, telegraphMs: 880, recoverMs: 1400 } }] },
    },
  },

  /** Marinero espectral: dispara un proyectil espectral con pausa entre tiros. */
  spectralSailor: {
    id: 'spectralSailor',
    pack: 'l7',
    name: 'Marinero espectral',
    gravity: true,
    body: { width: 12, height: 20 },
    displayHeight: 22,
    speed: 20,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L7_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 150 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 3200, speed: 80, telegraphMs: 900, recoverMs: 900, projectile: 'spectralShot' } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 160 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 2900, speed: 86, telegraphMs: 860, recoverMs: 850, projectile: 'spectralShot' } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 170 } }, attacks: [{ id: 'shoot', params: { range: 170, cooldownMs: 2700, speed: 90, telegraphMs: 850, recoverMs: 800, projectile: 'spectralShot' } }] },
    },
  },

  // ─── Mundo 3 · Nivel 8 (paquete 08): UNA pose por especie (como el 07) ──
  /** Anguila eléctrica: flota; aviso largo y descarga hacia abajo. */
  electricEel: {
    id: 'electricEel',
    pack: 'l8',
    name: 'Anguila eléctrica',
    gravity: false,
    body: { width: 18, height: 10 },
    displayHeight: 15,
    speed: 18,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 10 } }, attacks: [{ id: 'drop', params: { range: 44, cooldownMs: 2700, telegraphMs: 900, recoverMs: 800, projectile: 'jellySpark' } }] },
      veteran: { movement: { id: 'hover', params: { radius: 12, chase: 26, leash: 80 } }, attacks: [{ id: 'drop', params: { range: 50, cooldownMs: 2450, telegraphMs: 860, recoverMs: 760, projectile: 'jellySpark' } }] },
      elite: { movement: { id: 'hover', params: { radius: 12, chase: 30, leash: 90 } }, attacks: [{ id: 'drop', params: { range: 54, cooldownMs: 2250, telegraphMs: 850, recoverMs: 720, projectile: 'jellySpark' } }] },
    },
  },

  /** Caballito acorazado: embestida frontal; coraza al frente, expuesto en la pausa. */
  armoredSeahorse: {
    id: 'armoredSeahorse',
    pack: 'l8',
    name: 'Caballito acorazado',
    armor: 'front',
    gravity: true,
    body: { width: 12, height: 20 },
    displayHeight: 22,
    speed: 24,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 90, cooldownMs: 2900, speed: 200, durationMs: 520, telegraphMs: 900, recoverMs: 1400 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 100, cooldownMs: 2700, speed: 210, durationMs: 540, telegraphMs: 860, recoverMs: 1300 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 105, cooldownMs: 2500, speed: 220, durationMs: 560, telegraphMs: 840, recoverMs: 1250 } }] },
    },
  },

  /** Pulpo abisal: tentáculos de largo alcance, siempre avisados. */
  abyssalOctopus: {
    id: 'abyssalOctopus',
    pack: 'l8',
    name: 'Pulpo abisal',
    gravity: true,
    body: { width: 20, height: 15 },
    displayHeight: 20,
    speed: 14,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'swipe', params: { range: 56, cooldownMs: 3000, speed: 120, durationMs: 420, telegraphMs: 950, recoverMs: 1500 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 62, cooldownMs: 2800, speed: 130, durationMs: 430, telegraphMs: 900, recoverMs: 1400 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 66, cooldownMs: 2600, speed: 140, durationMs: 440, telegraphMs: 880, recoverMs: 1350 } }] },
    },
  },

  /** Pez linterna: su luz delata la emboscada; acecha y se lanza tras el aviso. */
  lanternFish: {
    id: 'lanternFish',
    pack: 'l8',
    name: 'Pez linterna',
    gravity: false,
    body: { width: 16, height: 11 },
    displayHeight: 14,
    speed: 26,
    damage: 1,
    stompable: true,
    toughness: 0,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'dart', params: { range: 100, cooldownMs: 3200, speed: 165, durationMs: 600, telegraphMs: 950, recoverMs: 1000 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 110, cooldownMs: 3000, speed: 175, durationMs: 620, telegraphMs: 900, recoverMs: 950 } }] },
      elite: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 120, cooldownMs: 2800, speed: 185, durationMs: 640, telegraphMs: 870, recoverMs: 900 } }] },
    },
  },

  /** Centinela atlante: armadura frontal; golpe lento y descanso largo (vulnerable). */
  atlanteanSentinel: {
    id: 'atlanteanSentinel',
    pack: 'l8',
    name: 'Centinela atlante',
    armor: 'front',
    gravity: true,
    body: { width: 16, height: 24 },
    displayHeight: 28,
    speed: 14,
    damage: 1,
    stompable: false,
    toughness: 3,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'swipe', params: { range: 58, cooldownMs: 3400, speed: 140, durationMs: 420, telegraphMs: 1000, recoverMs: 1900 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 62, cooldownMs: 3200, speed: 150, durationMs: 430, telegraphMs: 950, recoverMs: 1800 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 66, cooldownMs: 3000, speed: 160, durationMs: 440, telegraphMs: 920, recoverMs: 1700 } }] },
    },
  },

  /** Tiburón fantasma (élite): dos embestidas encadenadas y luego una pausa clara. */
  ghostShark: {
    id: 'ghostShark',
    pack: 'l8',
    name: 'Tiburón fantasma',
    gravity: false,
    body: { width: 26, height: 12 },
    displayHeight: 20,
    speed: 30,
    damage: 1,
    stompable: true,
    toughness: 3,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'dart', params: { range: 120, cooldownMs: 3600, speed: 180, durationMs: 650, telegraphMs: 950, recoverMs: 1600, chain: 2 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 130, cooldownMs: 3400, speed: 190, durationMs: 670, telegraphMs: 900, recoverMs: 1500, chain: 2 } }] },
      elite: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 140, cooldownMs: 3200, speed: 200, durationMs: 690, telegraphMs: 880, recoverMs: 1450, chain: 2 } }] },
    },
  },

  // ─── Mundo 3 · Nivel 9 (paquete 09): una pose por especie + cuadros generados ──
  /** Manta abisal: planea alto; descarga eléctrica hacia abajo, siempre avisada. */
  abyssalManta: {
    id: 'abyssalManta',
    pack: 'l9',
    name: 'Manta abisal',
    gravity: false,
    body: { width: 24, height: 10 },
    displayHeight: 14,
    speed: 22,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'drop', params: { range: 46, cooldownMs: 2900, telegraphMs: 950, recoverMs: 850, projectile: 'jellySpark' } }] },
      veteran: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'drop', params: { range: 52, cooldownMs: 2650, telegraphMs: 900, recoverMs: 800, projectile: 'jellySpark' } }] },
      elite: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'drop', params: { range: 56, cooldownMs: 2450, telegraphMs: 880, recoverMs: 760, projectile: 'jellySpark' } }] },
    },
  },

  /** Caracol coral: lento, caparazón al frente; escupe una burbuja con pausa. */
  coralSnail: {
    id: 'coralSnail',
    pack: 'l9',
    name: 'Caracol coral',
    armor: 'front',
    gravity: true,
    body: { width: 18, height: 12 },
    displayHeight: 14,
    speed: 10,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 140 } }, attacks: [{ id: 'shoot', params: { range: 140, cooldownMs: 3400, speed: 78, telegraphMs: 950, recoverMs: 1100, projectile: 'bubbleShot' } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 150 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 3200, speed: 84, telegraphMs: 900, recoverMs: 1050, projectile: 'bubbleShot' } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 160 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 3000, speed: 88, telegraphMs: 880, recoverMs: 1000, projectile: 'bubbleShot' } }] },
    },
  },

  /** Corsario espectral: sablazo con aviso y una pausa larga después (ventana clara). */
  spectralCorsair: {
    id: 'spectralCorsair',
    pack: 'l9',
    name: 'Corsario espectral',
    gravity: true,
    body: { width: 12, height: 22 },
    displayHeight: 24,
    speed: 22,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 64, cooldownMs: 3000, speed: 175, durationMs: 420, telegraphMs: 920, recoverMs: 1700 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 68, cooldownMs: 2800, speed: 185, durationMs: 430, telegraphMs: 880, recoverMs: 1600 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 72, cooldownMs: 2600, speed: 195, durationMs: 440, telegraphMs: 860, recoverMs: 1500 } }] },
    },
  },

  /**
   * Pez león: se lanza tras el aviso; su golpe ENVENENA (data/statusEffects.js):
   * 5 s más lento, sin daño extra. Manchis lo purifica.
   */
  lionfish: {
    id: 'lionfish',
    pack: 'l9',
    name: 'Pez león',
    gravity: false,
    poison: true,
    body: { width: 16, height: 11 },
    displayHeight: 14,
    speed: 24,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 4 } }, attacks: [{ id: 'dart', params: { range: 100, cooldownMs: 3300, speed: 160, durationMs: 600, telegraphMs: 950, recoverMs: 1100 } }] },
      veteran: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 110, cooldownMs: 3100, speed: 170, durationMs: 620, telegraphMs: 900, recoverMs: 1050 } }] },
      elite: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'dart', params: { range: 120, cooldownMs: 2900, speed: 180, durationMs: 640, telegraphMs: 880, recoverMs: 1000 } }] },
    },
  },

  /** Orbe náutico: flota y llama medusas (nunca más de 2 vivas a la vez). */
  nauticalOrb: {
    id: 'nauticalOrb',
    pack: 'l9',
    name: 'Orbe náutico',
    gravity: false,
    body: { width: 16, height: 14 },
    displayHeight: 15,
    speed: 12,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 10 } }, attacks: [{ id: 'call', params: { range: 130, cooldownMs: 6500, telegraphMs: 1100, recoverMs: 1200, summonType: 'electricJelly', max: 2 } }] },
      veteran: { movement: { id: 'hover', params: { radius: 12 } }, attacks: [{ id: 'call', params: { range: 140, cooldownMs: 6000, telegraphMs: 1050, recoverMs: 1150, summonType: 'electricJelly', max: 2 } }] },
      elite: { movement: { id: 'hover', params: { radius: 12 } }, attacks: [{ id: 'call', params: { range: 150, cooldownMs: 5600, telegraphMs: 1000, recoverMs: 1100, summonType: 'electricJelly', max: 2 } }] },
    },
  },

  /** Gólem marea (élite): lento; golpe de área con onda a los dos lados (se salta). */
  tideGolem: {
    id: 'tideGolem',
    pack: 'l9',
    name: 'Gólem marea',
    gravity: true,
    body: { width: 22, height: 28 },
    displayHeight: 32,
    speed: 10,
    damage: 1,
    stompable: false,
    toughness: 4,
    anims: L8_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 100 } }, attacks: [{ id: 'quake', params: { range: 64, cooldownMs: 4200, telegraphMs: 1150, recoverMs: 2100, waveWidth: 40, waveMs: 450, fx: 'tidalSplash' } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'quake', params: { range: 68, cooldownMs: 3900, telegraphMs: 1100, recoverMs: 2000, waveWidth: 44, waveMs: 450, fx: 'tidalSplash' } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'quake', params: { range: 72, cooldownMs: 3700, telegraphMs: 1050, recoverMs: 1900, waveWidth: 48, waveMs: 460, fx: 'tidalSplash' } }] },
    },
  },


  // ─── Mundo 4 · Nivel 10 (paquete 10): 7 cuadros por especie (quieto, paso, ataque, golpe, caída) ──
  /** Lobo cristalino: patrulla rápido y embiste con aviso; pausa larga después. */
  crystalWolf: {
    id: 'crystalWolf',
    pack: 'l10',
    name: 'Lobo cristalino',
    gravity: true,
    body: { width: 20, height: 12 },
    displayHeight: 18,
    speed: 34,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L10_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 70, cooldownMs: 2900, speed: 190, durationMs: 380, telegraphMs: 900, recoverMs: 1500 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 140 } }, attacks: [{ id: 'swipe', params: { range: 74, cooldownMs: 2700, speed: 200, durationMs: 390, telegraphMs: 860, recoverMs: 1400 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 150 } }, attacks: [{ id: 'swipe', params: { range: 78, cooldownMs: 2500, speed: 210, durationMs: 400, telegraphMs: 840, recoverMs: 1300 } }] },
    },
  },

  /** Escorpión glaciar: coraza al frente; lanza una esquirla de hielo con aviso. */
  glacierScorpion: {
    id: 'glacierScorpion',
    pack: 'l10',
    name: 'Escorpión glaciar',
    armor: 'front',
    gravity: true,
    body: { width: 18, height: 12 },
    displayHeight: 15,
    speed: 14,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L10_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 140 } }, attacks: [{ id: 'shoot', params: { range: 140, cooldownMs: 3300, speed: 82, telegraphMs: 950, recoverMs: 1100, projectile: 'crystalShard' } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 150 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 3100, speed: 88, telegraphMs: 900, recoverMs: 1050, projectile: 'crystalShard' } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 160 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 2900, speed: 92, telegraphMs: 880, recoverMs: 1000, projectile: 'crystalShard' } }] },
    },
  },

  /** Águila espectral: planea alto y suelta una esquirla cuando pasa encima. */
  spectralEagle: {
    id: 'spectralEagle',
    pack: 'l10',
    name: 'Águila espectral',
    gravity: false,
    body: { width: 22, height: 12 },
    displayHeight: 18,
    speed: 24,
    damage: 1,
    stompable: true,
    toughness: 1,
    anims: L10_ANIMS,
    patterns: {
      normal: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'drop', params: { range: 44, cooldownMs: 2900, telegraphMs: 950, recoverMs: 850, projectile: 'crystalShard' } }] },
      veteran: { movement: { id: 'fly', params: { bob: 5 } }, attacks: [{ id: 'drop', params: { range: 50, cooldownMs: 2700, telegraphMs: 900, recoverMs: 800, projectile: 'crystalShard' } }] },
      elite: { movement: { id: 'fly', params: { bob: 6 } }, attacks: [{ id: 'drop', params: { range: 54, cooldownMs: 2500, telegraphMs: 880, recoverMs: 760, projectile: 'crystalShard' } }] },
    },
  },

  /**
   * Yeti acorazado: coraza al frente (se golpea por detrás, desde arriba o con
   * el rompearmaduras de Alma); pisotón con onda de hielo a los dos lados.
   */
  armoredYeti: {
    id: 'armoredYeti',
    pack: 'l10',
    name: 'Yeti acorazado',
    armor: 'front',
    gravity: true,
    body: { width: 22, height: 26 },
    displayHeight: 30,
    speed: 12,
    damage: 1,
    stompable: true,
    toughness: 4,
    anims: L10_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'quake', params: { range: 64, cooldownMs: 4200, telegraphMs: 1150, recoverMs: 2100, waveWidth: 40, waveMs: 450, fx: 'iceWave' } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'quake', params: { range: 68, cooldownMs: 3900, telegraphMs: 1100, recoverMs: 2000, waveWidth: 44, waveMs: 450, fx: 'iceWave' } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'quake', params: { range: 72, cooldownMs: 3700, telegraphMs: 1050, recoverMs: 1900, waveWidth: 48, waveMs: 460, fx: 'iceWave' } }] },
    },
  },

  /** Elemental prismático: flota y dispara un orbe de luz con pausa. */
  prismElemental: {
    id: 'prismElemental',
    pack: 'l10',
    name: 'Elemental prismático',
    gravity: false,
    body: { width: 16, height: 16 },
    displayHeight: 18,
    speed: 14,
    damage: 1,
    stompable: true,
    toughness: 2,
    anims: L10_ANIMS,
    patterns: {
      normal: { movement: { id: 'hover', params: { radius: 10 } }, attacks: [{ id: 'shoot', params: { range: 150, cooldownMs: 3400, speed: 80, telegraphMs: 1000, recoverMs: 1100, projectile: 'prismOrb' } }] },
      veteran: { movement: { id: 'hover', params: { radius: 12 } }, attacks: [{ id: 'shoot', params: { range: 160, cooldownMs: 3200, speed: 86, telegraphMs: 950, recoverMs: 1050, projectile: 'prismOrb' } }] },
      elite: { movement: { id: 'hover', params: { radius: 12 } }, attacks: [{ id: 'shoot', params: { range: 170, cooldownMs: 3000, speed: 90, telegraphMs: 900, recoverMs: 1000, projectile: 'prismOrb' } }] },
    },
  },

  /** Centinela ancestral (élite): coraza al frente; mandoble lento con ventana amplia. */
  ancientSentinel: {
    id: 'ancientSentinel',
    pack: 'l10',
    name: 'Centinela ancestral',
    armor: 'front',
    gravity: true,
    body: { width: 22, height: 30 },
    displayHeight: 34,
    speed: 12,
    damage: 1,
    stompable: false,
    toughness: 5,
    anims: L10_ANIMS,
    patterns: {
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 110 } }, attacks: [{ id: 'swipe', params: { range: 62, cooldownMs: 3300, speed: 150, durationMs: 420, telegraphMs: 1050, recoverMs: 2000 } }] },
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 120 } }, attacks: [{ id: 'swipe', params: { range: 66, cooldownMs: 3100, speed: 160, durationMs: 430, telegraphMs: 1000, recoverMs: 1900 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 130 } }, attacks: [{ id: 'swipe', params: { range: 70, cooldownMs: 2900, speed: 170, durationMs: 440, telegraphMs: 960, recoverMs: 1800 } }] },
    },
  },

  /**
   * Copia ilusoria del Caniche Cristalino Arcano (la crea el jefe con `split`):
   * 1 golpe la deshace, no da experiencia ni cuenta para misiones, tiene el
   * color que le da el jefe y se va sola. Patrones: `lone` (una copia, fase 1),
   * `normal` (fase 2) y `triad` (fase 3: embisten juntas y al mismo tiempo).
   */
  prismCopy: {
    id: 'prismCopy',
    pack: 'l10',
    name: 'Copia prismática',
    illusion: true,
    fixedHp: 1,
    lifeMs: 9000,
    gravity: true,
    body: { width: 30, height: 30 },
    displayHeight: 58,
    speed: 28,
    damage: 1,
    stompable: true,
    anims: L10_ANIMS,
    patterns: {
      lone: { movement: { id: 'patrol', params: { faceTarget: true, sight: 200 } }, attacks: [{ id: 'swipe', params: { range: 90, cooldownMs: 3200, speed: 170, durationMs: 480, telegraphMs: 1050, recoverMs: 1500 } }] },
      normal: { movement: { id: 'patrol', params: { faceTarget: true, sight: 220 } }, attacks: [{ id: 'swipe', params: { range: 100, cooldownMs: 3000, speed: 180, durationMs: 500, telegraphMs: 1000, recoverMs: 1400 } }] },
      triad: { movement: { id: 'patrol', params: { faceTarget: true, sight: 260 } }, attacks: [{ id: 'swipe', params: { range: 200, cooldownMs: 2600, speed: 200, durationMs: 520, telegraphMs: 1000, recoverMs: 1300 } }] },
      // Rangos (por si la dificultad sube el rango de una copia): mismo aviso, algo más ágiles.
      veteran: { movement: { id: 'patrol', params: { faceTarget: true, sight: 230 } }, attacks: [{ id: 'swipe', params: { range: 104, cooldownMs: 2900, speed: 190, durationMs: 500, telegraphMs: 980, recoverMs: 1350 } }] },
      elite: { movement: { id: 'patrol', params: { faceTarget: true, sight: 240 } }, attacks: [{ id: 'swipe', params: { range: 108, cooldownMs: 2800, speed: 195, durationMs: 510, telegraphMs: 960, recoverMs: 1300 } }] },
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

  /**
   * Minijefe del Mundo 2 · Nivel 4: Guardián Ciervo Místico. Usa la máquina de
   * estados del Espantapájaros (ScarecrowBoss) con su propio arte (`art`).
   * Sólo recibe daño en su "descanso vulnerable" (se echa al suelo).
   *  1 (100–60 %): embestida (carrera) y pisotón con onda.
   *  2 (60–30 %):  runas en abanico e invoca raicitas (máx. 2).
   *  3 (30–0 %):   combina todo con pausas más cortas.
   */
  mysticStag: {
    id: 'mysticStag',
    name: 'Guardián Ciervo Místico',
    title: 'Guardián del claro ritual',
    rank: 'miniboss',
    phaseTitles: { 2: 'las runas despiertan', 3: '¡furia del bosque!' },
    defeatText: '¡El Guardián Ciervo se calma!',
    /** Base 14 × vida del mundo 2 (1,35) → 19 de vida en el nivel 4. */
    hp: 14,
    maxHitDamage: 2,
    body: { width: 30, height: 34 },
    scale: 1,
    displayHeight: 55,
    handsY: 34,
    maxSummons: 2,
    summonType: 'rootling',
    projectile: 'runeOrb',
    /** Arte: atlas del paquete 04 (cuadros `stag_<pose>`), pivote del manifiesto. */
    art: {
      atlas: 'art-l4-boss',
      prefix: 'stag',
      manifest: 'art-l4-manifest',
      anims: {
        idle: { frames: ['idle'], fps: 1, repeat: -1 },
        walk: { frames: ['run'], fps: 1, repeat: -1 },
        windup: { frames: ['cast'], fps: 1, repeat: 0 },
        attack: { frames: ['run'], fps: 1, repeat: 0 },
        hurt: { frames: ['rest'], fps: 1, repeat: 0 },
        defeat: { frames: ['hurt', 'rest'], fps: 3, repeat: 0 },
      },
    },
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['swipe'], ['slam'], ['swipe', 'slam']],
        idleMs: 1000, windupMs: 820, recoverMs: 2100,
        slam: { jumpVelocity: 360, waveWidth: 36, waveMs: 420 },
        swipe: { speed: 240, durationMs: 650 },
      },
      {
        id: 2, fromHpRatio: 0.6,
        sequence: [['leaves'], ['swipe', 'leaves'], ['summon'], ['slam', 'leaves']],
        idleMs: 850, windupMs: 740, recoverMs: 1900,
        slam: { jumpVelocity: 380, waveWidth: 40, waveMs: 420 },
        swipe: { speed: 255, durationMs: 650 },
        leaves: { count: 3, spread: 0.3, speed: 115 },
      },
      {
        id: 3, fromHpRatio: 0.3,
        sequence: [['swipe', 'leaves'], ['slam', 'swipe'], ['summon', 'leaves'], ['leaves', 'slam']],
        idleMs: 680, windupMs: 660, recoverMs: 1600,
        slam: { jumpVelocity: 400, waveWidth: 42, waveMs: 400 },
        swipe: { speed: 270, durationMs: 680 },
        leaves: { count: 5, spread: 0.25, speed: 125 },
      },
    ],
  },

  /**
   * Liria, la Lechuza del Sendero — minijefe del nivel 5 (no es el jefe del
   * mundo). Reutiliza ScarecrowBoss: `slam` = picado sobre la mascota con
   * aviso de aterrizaje y descanso vulnerable en el suelo; `swipe` = vuelo
   * rasante; desde 50 %, `wind` (ráfaga con señal) y `leaves` (ráfagas de
   * viento: el escudo de Paloma las bloquea). Sin invocaciones.
   * Vida base 15 × mundo 2 (1,35) × nivel 5 (1,1) ≈ 22.
   */
  liria: {
    id: 'liria',
    name: 'Liria, la Lechuza del Sendero',
    title: 'Guardiana del sendero lunar',
    rank: 'miniboss',
    phaseTitles: { 2: '¡la tormenta la envuelve!' },
    defeatText: '¡Liria se libera de la tormenta!',
    hp: 15,
    maxHitDamage: 2,
    body: { width: 28, height: 26 },
    scale: 1,
    displayHeight: 48,
    handsY: 26,
    maxSummons: 0,
    projectile: 'windGust',
    art: {
      atlas: 'art-l5-boss',
      prefix: 'liria',
      manifest: 'art-l5-manifest',
      anims: {
        idle: { frames: ['idle_0', 'idle_1'], fps: 2, repeat: -1 },
        walk: { frames: ['glide_0', 'glide_1'], fps: 5, repeat: -1 },
        windup: { frames: ['cast_0', 'cast_1'], fps: 4, repeat: 0 },
        attack: { frames: ['dive_0', 'dive_1'], fps: 6, repeat: -1 },
        hurt: { frames: ['rest'], fps: 1, repeat: 0 },
        defeat: { frames: ['hurt', 'defeat'], fps: 3, repeat: 0 },
      },
    },
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['slam'], ['swipe'], ['slam', 'swipe']],
        idleMs: 1100, windupMs: 820, recoverMs: 2200,
        slam: { jumpVelocity: 400, waveWidth: 30, waveMs: 380 },
        swipe: { speed: 220, durationMs: 620 },
      },
      {
        id: 2, fromHpRatio: 0.5,
        sequence: [['wind', 'slam'], ['leaves'], ['slam', 'leaves'], ['wind', 'swipe']],
        idleMs: 950, windupMs: 760, recoverMs: 2000,
        slam: { jumpVelocity: 420, waveWidth: 32, waveMs: 380 },
        swipe: { speed: 235, durationMs: 640 },
        leaves: { count: 3, spread: 0.28, speed: 105 },
        wind: { force: 320, durationMs: 1300 },
      },
    ],
  },

  /**
   * Jefe del Mundo 2 · Nivel 6: Guardián de las Raíces (paquete 06). Reutiliza
   * ScarecrowBoss con datos. Umbrales 65 % y 30 %. Avisos ≥ 0,8 s y núcleo
   * expuesto (descanso vulnerable) ≥ 2,4 s tras cada secuencia: se le pega
   * cuerpo a cuerpo a la altura del suelo; no exige electricidad ni reflejo.
   *  1: golpe de suelo (onda) y raíces que avanzan (`swipe`, con marca).
   *  2: orbes de corrupción en abanico e invocación limitada (máx. 2 raíces).
   *  3: combina lo enseñado, de a un ataque por vez, con descanso.
   * Vida base 24 × mundo 2 (1,35) × nivel 6 (1,23) ≈ 40: 2–4 min con armas.
   */
  rootGuardian: {
    id: 'rootGuardian',
    name: 'Guardián de las Raíces',
    title: 'Protector del Árbol Ancestral',
    rank: 'boss',
    phaseTitles: { 2: 'la corrupción despierta', 3: '¡el corazón del árbol late!' },
    defeatText: '¡El Guardián de las Raíces se purifica!',
    defeatFx: 'purify',
    // Efectos del paquete 06: aviso bajo el salto y onda al aterrizar (FX_ANIMATIONS).
    fx: { warning: 'rootWarning', shockwave: 'shockwave' },
    hp: 32,
    maxHitDamage: 2,
    body: { width: 34, height: 40 },
    scale: 1,
    displayHeight: 64,
    handsY: 40,
    maxSummons: 2,
    summonType: 'corruptedRoot',
    projectile: 'corruptionOrb',
    art: {
      atlas: 'art-l6-boss',
      prefix: 'guardian',
      manifest: 'art-l6-manifest',
      anims: {
        idle: { frames: ['idle'], fps: 1, repeat: -1 },
        walk: { frames: ['attack'], fps: 1, repeat: -1 },
        windup: { frames: ['cast'], fps: 1, repeat: 0 },
        attack: { frames: ['slam'], fps: 1, repeat: 0 },
        hurt: { frames: ['hurt'], fps: 1, repeat: 0 },
        defeat: { frames: ['hurt', 'purified'], fps: 2, repeat: 0 },
      },
    },
    // Jefe del Mundo 2: más presión que Liria. Embestidas que cruzan el arena y
    // abanicos desde la fase 1 (no se lo vence de lejos sin moverse); viento en la 3.
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['slam'], ['leaves'], ['swipe', 'slam']],
        idleMs: 800, windupMs: 900, recoverMs: 2400,
        slam: { jumpVelocity: 380, waveWidth: 56, waveMs: 450 },
        swipe: { speed: 260, durationMs: 900 },
        leaves: { count: 3, spread: 0.25, speed: 110 },
      },
      {
        id: 2, fromHpRatio: 0.65,
        sequence: [['slam', 'leaves'], ['summon'], ['swipe', 'slam'], ['leaves', 'swipe']],
        idleMs: 700, windupMs: 900, recoverMs: 2400,
        slam: { jumpVelocity: 400, waveWidth: 64, waveMs: 460 },
        swipe: { speed: 280, durationMs: 950 },
        leaves: { count: 5, spread: 0.22, speed: 120 },
      },
      {
        id: 3, fromHpRatio: 0.3,
        sequence: [['wind', 'slam'], ['leaves', 'swipe'], ['summon', 'slam', 'leaves'], ['swipe', 'slam']],
        idleMs: 600, windupMs: 880, recoverMs: 2400,
        slam: { jumpVelocity: 420, waveWidth: 72, waveMs: 480 },
        swipe: { speed: 300, durationMs: 1000 },
        leaves: { count: 6, spread: 0.2, speed: 130 },
        wind: { force: 300, durationMs: 1200 },
      },
    ],
  },
  /**
   * Krakor (Mundo 3 · Nivel 7, minijefe, DOS fases). Reutiliza ScarecrowBoss.
   *  1 (100–50 %): pinzas (embestida lateral) y ola (salto con onda); núcleo
   *     expuesto tras cada ataque (recover 2,4 s).
   *  2 (50–0 %): suma invocación (máx. 2 cangrejos), coral emergente marcado
   *     en el suelo y burbujas lentas (Paloma puede reflejarlas).
   * Aviso ≥ 850 ms con la dificultad del nivel. Todo se esquiva a pie.
   */
  krakor: {
    id: 'krakor',
    name: 'Krakor',
    title: 'Guardián del Arrecife',
    rank: 'miniboss',
    phaseTitles: { 2: 'el coral despierta' },
    defeatText: '¡Krakor se purifica!',
    defeatFx: 'prismPulse',
    fx: { warning: 'coralWarning', shockwave: 'splash', coral: 'coralWarning', coralSpike: 'splash' },
    hp: 20,
    maxHitDamage: 2,
    body: { width: 40, height: 30 },
    scale: 1,
    displayHeight: 56,
    handsY: 24,
    maxSummons: 2,
    summonType: 'coralCrab',
    projectile: 'bubbleShot',
    art: {
      atlas: 'art-l7-boss',
      prefix: 'krakor',
      manifest: 'art-l7-manifest',
      anims: {
        idle: { frames: ['idle'], fps: 1, repeat: -1 },
        walk: { frames: ['walk'], fps: 1, repeat: -1 },
        windup: { frames: ['rage'], fps: 1, repeat: 0 },
        attack: { frames: ['walk'], fps: 1, repeat: 0 },
        hurt: { frames: ['idle'], fps: 1, repeat: 0 },
        defeat: { frames: ['idle'], fps: 1, repeat: 0 },
      },
    },
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['swipe'], ['slam'], ['swipe', 'slam']],
        idleMs: 900, windupMs: 880, recoverMs: 2400,
        slam: { jumpVelocity: 360, waveWidth: 44, waveMs: 420 },
        swipe: { speed: 230, durationMs: 800 },
      },
      {
        id: 2, fromHpRatio: 0.5,
        sequence: [['coral', 'swipe'], ['summon'], ['leaves', 'slam'], ['coral', 'slam']],
        idleMs: 800, windupMs: 880, recoverMs: 2400,
        slam: { jumpVelocity: 380, waveWidth: 50, waveMs: 430 },
        swipe: { speed: 245, durationMs: 820 },
        leaves: { count: 3, spread: 0.28, speed: 95 },
        coral: { width: 26, ms: 750 },
      },
    ],
  },

  /**
   * Abyssara (Mundo 3 · Nivel 8, minijefe): serpiente marina del palacio.
   *  1 (100–50 %): embestida (swipe) y coletazo (salto con onda, aviso `tailWarning`).
   *  2 (50–0 %): alterna corriente (empuje lateral, reutiliza `wind`) y proyectiles;
   *     nunca dos ataques a la vez (la secuencia es en serie).
   * Aviso ≥ 900 ms, ventana de daño (recover) 2,4 s. Todo se esquiva a pie.
   */
  abyssara: {
    id: 'abyssara',
    name: 'Abyssara',
    title: 'Serpiente del Abismo',
    rank: 'miniboss',
    phaseTitles: { 2: 'la corriente del abismo' },
    defeatText: '¡Abyssara se libera!',
    defeatFx: 'sealPulse',
    fx: { warning: 'tailWarning', shockwave: 'splash', wind: 'seaCurrent' },
    hp: 22,
    maxHitDamage: 2,
    body: { width: 46, height: 30 },
    scale: 1,
    displayHeight: 62,
    handsY: 26,
    projectile: 'bubbleShot',
    art: {
      atlas: 'art-l8-boss',
      prefix: 'abyssara',
      manifest: 'art-l8-manifest',
      anims: {
        idle: { frames: ['move_0', 'move_1', 'move_2', 'move_3'], fps: 4, repeat: -1 },
        walk: { frames: ['move_0', 'move_1', 'move_2', 'move_3'], fps: 7, repeat: -1 },
        windup: { frames: ['rage_0', 'rage_1', 'rage_2', 'rage_3'], fps: 8, repeat: -1 },
        attack: { frames: ['attack'], fps: 1, repeat: 0 },
        hurt: { frames: ['idle'], fps: 1, repeat: 0 },
        defeat: { frames: ['idle'], fps: 1, repeat: 0 },
      },
    },
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['swipe'], ['slam'], ['swipe'], ['slam', 'swipe']],
        idleMs: 950, windupMs: 920, recoverMs: 2400,
        slam: { jumpVelocity: 350, waveWidth: 46, waveMs: 420 },
        swipe: { speed: 235, durationMs: 820 },
      },
      {
        id: 2, fromHpRatio: 0.5,
        sequence: [['wind'], ['leaves'], ['swipe'], ['wind'], ['leaves', 'slam']],
        idleMs: 850, windupMs: 900, recoverMs: 2300,
        slam: { jumpVelocity: 370, waveWidth: 50, waveMs: 430 },
        swipe: { speed: 245, durationMs: 840 },
        wind: { force: 280, durationMs: 1300 },
        leaves: { count: 3, spread: 0.3, speed: 90 },
      },
    ],
  },
  /**
   * Leviathor, el Devorador de las Mareas — jefe final del Mundo 3 (paquete 09).
   * Cuatro fases por vida (75/50/25 %), cada transición una sola vez (rugido
   * invulnerable que limpia avisos y peligros). Ataques siempre de a uno,
   * aviso ≥ 0,85 s y ventana vulnerable de 2,8 s. Ninguno exige una mascota.
   *  F1 mordida (swipe), cola (slam + onda) y ola (wind).
   *  F2 olas, medusas (máx. 3) y burbujas.
   *  F3 derrumbe anunciado (coral ×3 con rocas) y núcleo de luz (disparos); la
   *     arena se transforma: caen los escombros y quedan dos interruptores de
   *     luz que lo aturden (ventaja opcional, `arena.phaseGates` del nivel).
   *  F4 tormenta (rayos ×3), haz de energía (se esquiva sin saltar) y cola.
   * El color de cada fase es un tinte (`phaseTints`), sin cuadros extra.
   */
  leviathor: {
    id: 'leviathor',
    name: 'Leviathor',
    title: 'el Devorador de las Mareas',
    rank: 'boss',
    phaseTitles: { 2: 'las mareas responden', 3: 'el faro se derrumba', 4: 'la tormenta final' },
    defeatText: '¡Leviathor queda purificado!',
    defeatFx: 'purifyAura',
    fx: { warning: 'stormWarning', shockwave: 'tidalSplash', wind: 'tidalWave', coral: 'stormWarning', coralSpike: 'tidalSplash', beam: 'lightBeam' },
    phaseTints: { 2: 0xd8f4ff, 3: 0xe6c8ff, 4: 0xc8d8ff },
    hp: 40,
    maxHitDamage: 2,
    body: { width: 50, height: 34 },
    scale: 1,
    displayHeight: 68,
    handsY: 30,
    projectile: 'bubbleShot',
    summonType: 'electricJelly',
    maxSummons: 3,
    art: {
      atlas: 'art-l9-boss',
      prefix: 'leviathor',
      manifest: 'art-l9-manifest',
      anims: {
        idle: { frames: ['idle', 'idle_b'], fps: 2, repeat: -1 },
        walk: { frames: ['move_0', 'move_1', 'move_2', 'move_3'], fps: 7, repeat: -1 },
        windup: { frames: ['roar_0', 'roar_1', 'roar_2'], fps: 5, repeat: 0 },
        attack: { frames: ['attack'], fps: 1, repeat: 0 },
        hurt: { frames: ['idle'], fps: 1, repeat: 0 },
        defeat: { frames: ['idle'], fps: 1, repeat: 0 },
      },
    },
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['swipe'], ['slam'], ['wind'], ['swipe'], ['slam']],
        idleMs: 950, windupMs: 960, recoverMs: 2900,
        slam: { jumpVelocity: 340, waveWidth: 46, waveMs: 430 },
        swipe: { speed: 230, durationMs: 800 },
        wind: { force: 260, durationMs: 1200 },
      },
      {
        id: 2, fromHpRatio: 0.75,
        sequence: [['wind'], ['summon'], ['leaves'], ['wind'], ['leaves'], ['swipe']],
        idleMs: 900, windupMs: 940, recoverMs: 2900,
        slam: { jumpVelocity: 350, waveWidth: 48, waveMs: 430 },
        swipe: { speed: 240, durationMs: 820 },
        wind: { force: 280, durationMs: 1300 },
        leaves: { count: 3, spread: 0.32, speed: 88 },
      },
      {
        id: 3, fromHpRatio: 0.5,
        sequence: [['coral'], ['leaves'], ['coral'], ['swipe']],
        idleMs: 900, windupMs: 950, recoverMs: 2800,
        swipe: { speed: 245, durationMs: 820 },
        leaves: { count: 4, spread: 0.28, speed: 92 },
        coral: { width: 26, ms: 700, count: 3, spacing: 56 },
        projectile: 'coreShot',
      },
      {
        id: 4, fromHpRatio: 0.25,
        sequence: [['coral'], ['beam'], ['slam'], ['coral'], ['beam'], ['swipe']],
        idleMs: 850, windupMs: 920, recoverMs: 2800,
        slam: { jumpVelocity: 360, waveWidth: 50, waveMs: 440 },
        swipe: { speed: 250, durationMs: 840 },
        coral: { width: 24, ms: 650, count: 3, spacing: 60 },
        beam: { height: 38, thickness: 14, ms: 700 },
        fx: { coral: 'stormWarning', coralSpike: 'lightning' },
      },
    ],
  },

  /**
   * Jefe del Mundo 4 · Nivel 10 — Caniche Cristalino Arcano (paquete 10).
   *  F1 presencia arcana: zarpazo, esquirlas, salto y, a veces, UNA copia falsa.
   *  F2 duplicación: se esconde entre 2 copias (azul hielo y rosa cristal); en
   *     la ventana vulnerable sólo el verdadero recibe daño; 1 golpe deshace una
   *     copia y las que quedan se van al terminar la ventana.
   *  F3 tríada prismática: tres caniches; las copias embisten juntas mientras
   *     él levanta zonas de cristal; al terminar, se van y queda la ventana.
   * El verdadero conserva su color lavanda, su sombra y la gema del pecho
   * brillante (`realMarker`). Las copias nunca bloquean el paso (no chocan).
   */
  crystalPoodle: {
    id: 'crystalPoodle',
    name: 'Caniche Cristalino Arcano',
    title: 'el Guardián de los Espejos',
    rank: 'boss',
    phaseTitles: { 2: 'duplicación', 3: 'tríada prismática' },
    defeatText: '¡Las copias se disuelven! El Caniche Cristalino queda en calma.',
    defeatFx: 'crystalBreak',
    fx: { warning: 'cloneRing', shockwave: 'iceWave', coral: 'cloneRing', coralSpike: 'crystalSpikes', split: 'prismSwirl' },
    phaseTints: { 2: 0xf2ecff, 3: 0xe6ecff },
    hp: 36,
    maxHitDamage: 2,
    body: { width: 34, height: 34 },
    scale: 1,
    displayHeight: 58,
    handsY: 28,
    projectile: 'crystalShard',
    illusions: { copyType: 'prismCopy', tints: [0x9fdcff, 0xffa6dc] },
    realMarker: { atlas: 'art-l10-objects', frame: 'fx_gem', size: 10, height: 30, offsetX: 8, shadowWidth: 40 },
    art: {
      atlas: 'art-l10-boss',
      prefix: 'poodle',
      manifest: 'art-l10-manifest',
      anims: {
        idle: { frames: ['idle', 'idle_1', 'idle_2', 'idle_3', 'idle_4', 'idle_5', 'idle_6', 'idle_7'], fps: 6, repeat: -1 },
        walk: { frames: ['run_0', 'run_1', 'run_2', 'run_3'], fps: 9, repeat: -1 },
        windup: { frames: ['roar_0', 'roar_1', 'roar_2', 'roar_3'], fps: 6, repeat: 0 },
        attack: { frames: ['leap_3'], fps: 1, repeat: 0 },
        hurt: { frames: ['hurt_0'], fps: 1, repeat: 0 },
        defeat: { frames: ['down_0', 'down_1', 'down_2'], fps: 4, repeat: 0 },
      },
    },
    phases: [
      {
        id: 1, fromHpRatio: 1,
        sequence: [['swipe'], ['leaves'], ['split', 'swipe'], ['slam'], ['leaves']],
        idleMs: 950, windupMs: 960, recoverMs: 2900,
        swipe: { speed: 225, durationMs: 760 },
        leaves: { count: 3, spread: 0.3, speed: 86 },
        slam: { jumpVelocity: 330, waveWidth: 44, waveMs: 430 },
        split: { copies: 1, pattern: 'lone', until: 'recoverEnd' },
      },
      {
        id: 2, fromHpRatio: 0.66,
        sequence: [['split', 'leaves'], ['swipe'], ['split', 'swipe'], ['slam']],
        idleMs: 900, windupMs: 950, recoverMs: 3300,
        swipe: { speed: 235, durationMs: 780 },
        leaves: { count: 3, spread: 0.3, speed: 90 },
        slam: { jumpVelocity: 340, waveWidth: 46, waveMs: 430 },
        split: { copies: 2, pattern: 'normal', until: 'recoverEnd' },
      },
      {
        id: 3, fromHpRatio: 0.33,
        sequence: [['split', 'coral'], ['slam'], ['split', 'leaves'], ['swipe']],
        idleMs: 880, windupMs: 950, recoverMs: 3000,
        swipe: { speed: 240, durationMs: 800 },
        leaves: { count: 4, spread: 0.28, speed: 92 },
        slam: { jumpVelocity: 350, waveWidth: 48, waveMs: 440 },
        coral: { width: 26, ms: 700, count: 3, spacing: 58 },
        split: { copies: 2, pattern: 'triad', until: 'recover' },
        projectile: 'prismOrb',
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
  /** Nube de esporas del duende (nivel 4). */
  spore: { id: 'spore', gravity: false, size: 7, color: 0x9dff8a, lifeMs: 3400, art: 'fx_mist', atlas: 'art-l4-objects', displayHeight: 9 },
  /** Runa mágica del Guardián Ciervo (fase 2). */
  runeOrb: { id: 'runeOrb', gravity: false, size: 6, color: 0xb48cff, lifeMs: 3200, art: 'fx_orb', atlas: 'art-l4-objects', displayHeight: 7 },
  /** Ráfaga de viento (búho 'gale' y Liria, nivel 5). */
  windGust: { id: 'windGust', gravity: false, size: 8, color: 0x9ffcff, lifeMs: 3000, art: 'wind_0', atlas: 'art-l5-objects', displayHeight: 9 },
  /** Esporas lentas del hongo somnífero (nivel 6). */
  sleepSpore: { id: 'sleepSpore', gravity: false, size: 7, color: 0xc08aff, lifeMs: 3600, art: 'fx_mist', atlas: 'art-l4-objects', displayHeight: 9 },
  /** Orbe de corrupción (espíritu del bosque y Guardián, nivel 6). */
  corruptionOrb: { id: 'corruptionOrb', gravity: false, size: 7, color: 0xb05cff, lifeMs: 3400, art: 'corruption_orb_0', atlas: 'art-l6-objects', displayHeight: 9 },
  // Paquete 07: chispa de medusa (cae), disparo espectral y burbuja de Krakor (reflejable).
  jellySpark: { id: 'jellySpark', gravity: false, size: 6, color: 0x7ff0ff, lifeMs: 1800, art: 'current_2', atlas: 'art-l7-objects', displayHeight: 10 },
  spectralShot: { id: 'spectralShot', gravity: false, size: 7, color: 0x9fe8ff, lifeMs: 3400, art: 'scan_2', atlas: 'art-l7-objects', displayHeight: 9 },
  bubbleShot: { id: 'bubbleShot', gravity: false, size: 7, color: 0x8fdcff, lifeMs: 3200, art: 'bubbles_2', atlas: 'art-l7-objects', displayHeight: 10 },
  /** Núcleo de luz corrupto de Leviathor (fase 3), cuadro del efecto `core` del paquete 09. */
  /** Paquete 10: esquirla de cristal (escorpión, águila, caniche) y orbe prismático. */
  crystalShard: { id: 'crystalShard', gravity: false, size: 6, color: 0xb8d8ff, lifeMs: 3000, art: 'fx_shard', atlas: 'art-l10-objects', displayHeight: 8 },
  prismOrb: { id: 'prismOrb', gravity: false, size: 7, color: 0xe0a8ff, lifeMs: 3200, art: 'fx_orb', atlas: 'art-l10-objects', displayHeight: 7 },
  coreShot: { id: 'coreShot', gravity: false, size: 7, color: 0xc89cff, lifeMs: 3200, art: 'core_2', atlas: 'art-l9-objects', displayHeight: 11 },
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
  // `spec.pattern`: variante de comportamiento de la misma especie (p. ej. 'gale').
  const pattern = (spec.pattern && type.patterns[spec.pattern]) || type.patterns[rankId] || type.patterns.normal;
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
    poison: Boolean(type.poison),
    name: type.name,
    art: type.id,
    legacyArt: type.legacyArt,
    anims: type.anims,
    rank: rankId,
    // Copias ilusorias (`illusion`): vida fija, sin experiencia ni misiones, color y duración del que las crea.
    hp: type.fixedHp ?? scaleHp(rank.hp + (type.toughness ?? 0), d.enemyHp ?? 1),
    damage: scaleDamage(type.damage ?? 1, d.enemyDamage ?? 1),
    xp: type.illusion ? 0 : rank.xp,
    illusion: Boolean(type.illusion),
    tint: spec.tint ?? null,
    lifeMs: spec.lifeMs ?? type.lifeMs ?? 0,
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
