import Enemy from './Enemy.js';
import { ATLASES } from '../../data/art/artAssets.js';
import { getRank } from '../../data/enemies/enemyRanks.js';
import { scaleHp } from '../../data/progression/difficulty.js';
import { DEPTH } from '../../core/constants.js';
import { planRootZones, planSeeds, seedTargets, arcPoint } from '../../ai/flowerPatterns.js';
import StateMachine from '../../ai/StateMachine.js';

const sign = (v) => (v < 0 ? -1 : 1);
/** Altura de la boca respecto de los pies (px lógicos), de donde salen las semillas. */
const MOUTH_Y = 34;
/** Pausa entre dos ataques combinados de la fase 2 (nunca simultáneos). */
const COMBO_GAP_MS = 380;

/**
 * Minijefe del nivel 1-2: Flor Devoradora (data/enemies/enemyTypes.js → BOSS_TYPES.devouringFlower).
 *
 *   dormant → idle → windup (aviso) → attack → [combo → windup …] → recover → idle …
 *                                         hurt (tras un golpe) → windup ↗
 *
 * La IA es una StateMachine (src/ai/StateMachine.js) con un estado por fila
 * de este diagrama; los cálculos de cada ataque son puros (src/ai/flowerPatterns.js).
 *
 * - Semillas: el aviso dibuja la trayectoria punteada y marca dónde caen.
 * - Raíces: el aviso agrieta el suelo (zona marcada) antes de que broten.
 *   Siempre queda suelo libre entre zonas y se pueden saltar.
 * - Recuperación: queda agachada y aturdida; es la ventana para dañarla con
 *   las reglas de combate existentes (pisotón de cualquier mascota, Impulso
 *   o Embestida). Fuera de esa ventana no recibe daño.
 * - Fase 2 (≤ 50 % vida): combina semillas + raíces con pausas más cortas.
 * Arte: atlas `art-l2-boss` (idle, windup, attack, summon, hurt, defeat_0/1).
 * No hay cuadro propio de "recuperación": se usa idle agachado + estrellas.
 */
export default class FlowerBoss extends Enemy {
  constructor(scene, { id, x, y, type, arena, manager, difficulty }) {
    const rank = getRank(type.rank);
    const hasArt = scene.textures.exists(ATLASES.L2_BOSS.key);
    const config = {
      type: type.id, name: type.name, art: 'flower', rank: type.rank,
      hp: scaleHp(type.hp, difficulty?.enemyHp ?? 1), xp: rank.xp, scale: 1, look: 'none',
      gravity: true, stompable: true, body: type.body, displayHeight: type.displayHeight, speed: 0,
      movement: { id: 'patrol', params: {} }, attacks: [],
      artSource: hasArt ? 'boss' : 'fallback', texture: ATLASES.L2_BOSS.key, frame: 'flower_idle',
    };
    super(scene, { id, x, y, config, range: { minX: arena.minX, maxX: arena.maxX }, manager });
    this.type = type;
    this.isBoss = true;
    this.difficulty = difficulty ?? {};
    this.maxHp = config.hp;
    this.queue = [];
    this.sequenceIndex = 0;
    this.pending = null;
    this.previews = [];
    this.body.setImmovable(true);
    this.#frame('idle');
    this.target = null;
    this.ai = new StateMachine(this, this.#states(), 'dormant');
  }

  /**
   * Estado actual de la IA (lectura). No se llama `state` porque Phaser ya usa
   * esa propiedad en todo GameObject (la asigna en el constructor).
   */
  get aiState() {
    return this.ai?.state ?? 'dormant';
  }

  /** Ms restantes en el estado actual (lectura). */
  get timer() {
    return this.ai?.remaining ?? 0;
  }

  /** Estados de la IA. Cada uno sólo hace lo suyo; los tiempos salen de la fase. */
  #states() {
    return {
      dormant: {},
      idle: {
        enter: (boss) => { boss.clearTint(); boss.#frame('idle'); },
        next: 'windup',
      },
      windup: {
        enter: (boss) => {
          const phase = boss.phase;
          if (!boss.queue.length) {
            boss.queue = [...phase.sequence[boss.sequenceIndex % phase.sequence.length]];
            boss.sequenceIndex += 1;
          }
          boss.clearTint();
          boss.ai.duration = boss.#windup(boss.queue.shift(), boss.target);
        },
        next: 'attack',
      },
      attack: {
        enter: (boss) => { boss.ai.duration = boss.#attack(); },
        done: (boss) => (boss.queue.length ? 'combo' : 'recover'),
      },
      combo: {
        enter: (boss) => boss.#frame('idle'),
        duration: COMBO_GAP_MS,
        next: 'windup',
      },
      recover: {
        duration: (boss) => boss.phase.recoverMs,
        enter: (boss) => {
          // Ventana de vulnerabilidad: se agacha, aturdida.
          const ms = boss.ai.duration;
          boss.#frame('idle');
          boss.setTint(0xd8c8ff);
          boss.scene.tweens.add({ targets: boss, scaleY: boss.baseScale * 0.86, duration: 160, yoyo: true, hold: Math.max(0, ms - 320) });
          boss.manager?.dazed(boss, ms);
        },
        exit: (boss) => boss.clearTint(),
        done: (boss) => ['idle', { duration: boss.phase.idleMs }],
      },
      hurt: {
        duration: 650,
        enter: (boss) => {
          boss.clearTint();
          boss.#frame('hurt');
          boss.#clearPreviews();
          boss.pending = null;
          boss.queue = [];
        },
        next: 'windup',
      },
      defeat: {},
    };
  }

  get phase() {
    const ratio = this.hp / this.maxHp;
    const phases = this.type.phases;
    return ratio <= phases[1].fromHpRatio ? phases[1] : phases[0];
  }

  /** El jugador entró a la arena. */
  activate() {
    if (this.aiState !== 'dormant') return;
    this.ai.go('idle', { duration: 700 });
  }

  // ─── Reglas de combate (usadas por EnemyManager) ──────────────────────

  get harmful() {
    return this.alive && ['idle', 'windup', 'attack', 'combo'].includes(this.aiState);
  }

  get stompable() {
    return this.alive && this.aiState === 'recover';
  }

  get vulnerable() {
    return this.stompable && this.scene.time.now >= this.graceUntil;
  }

  hit() {
    if (!this.vulnerable) return false;
    const before = this.phase.id;
    this.hp = Math.max(0, this.hp - 1); // a un jefe siempre se le quita de a un golpe
    this.graceUntil = this.scene.time.now + 700;
    this.manager?.onBossHurt(this);
    if (this.hp <= 0) {
      this.defeat();
      return true;
    }
    this.scene.cameras.main.shake(120, 0.004);
    this.ai.go('hurt');
    if (this.phase.id !== before) this.#phaseChange();
    return true;
  }

  defeat() {
    if (!this.alive) return;
    this.alive = false;
    this.ai.go('defeat');
    this.#clearPreviews();
    this.manager?.clearHazards();
    this.manager?.clearProjectiles();
    this.body.enable = false;
    this.manager?.onEnemyDefeated(this);
    this.#frame('defeat_0');
    this.scene.time.delayedCall(450, () => this.active && this.#frame('defeat_1'));
    this.scene.tweens.add({ targets: this, alpha: 0.85, scaleY: this.scaleY * 0.92, duration: 600 });
  }

  // ─── Ciclo ────────────────────────────────────────────────────────────

  tick({ target, dt }) {
    if (!this.alive || this.aiState === 'dormant') return;
    this.target = target;
    this.setVelocity(0, this.velocity.y);
    if (target && this.aiState !== 'recover') this.setFacing(sign(target.x - this.x));
    this.ai.update(dt * 1000);
  }

  /** Prepara un ataque con su aviso. Devuelve la duración del aviso (ms). */
  #windup(kind, target) {
    const phase = this.phase;
    const windup = phase.windupMs * (this.difficulty.telegraphMs ?? 1);
    this.pending = { kind, plan: kind === 'seeds' ? this.#planSeeds(phase, target) : this.#planRoots(phase, target) };
    this.#frame(kind === 'seeds' ? 'windup' : 'summon');
    this.manager?.alertMark(this, windup);
    if (kind === 'seeds') {
      this.#previewSeeds(this.pending.plan, windup);
      return windup;
    }
    // Las raíces brotan cuando termina el aviso del suelo (nunca antes).
    this.#previewRoots(this.pending.plan, phase.roots.warnMs);
    return Math.max(windup, phase.roots.warnMs);
  }

  /** Lanza el ataque preparado. Devuelve cuánto dura (ms). */

  #attack() {
    const { kind, plan } = this.pending ?? {};
    this.#clearPreviews();
    if (kind === 'seeds') {
      this.#frame('attack');
      plan.forEach((s) => this.manager?.spawnProjectile('seed', s.x0, s.y0, s.vx, s.vy));
    } else if (kind === 'roots') {
      this.#frame('summon');
      plan.zones.forEach((z) => this.manager?.spawnRoots({ x: z.x, w: z.w, groundY: this.groundY, ms: this.phase.roots.activeMs }));
    }
    this.pending = null;
    return kind === 'roots' ? this.phase.roots.activeMs : 520;
  }

  get groundY() {
    return this.body.bottom;
  }

  #planSeeds(phase, target) {
    const gravity = this.scene.physics.world.gravity.y;
    const x0 = this.x + this.facing * 8;
    const y0 = this.groundY - MOUTH_Y;
    const targets = seedTargets({
      playerX: target?.x ?? this.x - 60, minX: this.range.minX, maxX: this.range.maxX,
      count: phase.seeds.count, spread: phase.seeds.spread,
    });
    const vy = -300 * phase.seeds.speed * (this.difficulty.projectileSpeed ?? 1);
    return planSeeds({ x0, y0, groundY: this.groundY, targets, vy, gravity })
      .map((s) => ({ ...s, x0, y0, gravity }));
  }

  #planRoots(phase, target) {
    const zones = planRootZones({
      playerX: target?.x ?? this.x - 60,
      minX: this.range.minX, maxX: this.range.maxX,
      count: phase.roots.count, width: phase.roots.width, gap: phase.roots.gap,
    });
    return { zones };
  }

  /** Trayectoria punteada + marca de impacto en el suelo. */
  #previewSeeds(plan, ms) {
    const g = this.scene.add.graphics().setDepth(DEPTH.PLAYER + 1);
    plan.forEach((s) => {
      for (let t = 0.06; t < s.flight; t += 0.06) {
        const p = arcPoint(s, t);
        g.fillStyle(0x3b1a10, 0.9).fillCircle(p.x, p.y, 1.6);
        g.fillStyle(0xffe18a, 1).fillCircle(p.x, p.y, 1);
      }
      g.lineStyle(1.5, 0xff5a4a, 1).strokeEllipse(s.tx, this.groundY - 1, 14, 5);
    });
    g.setAlpha(0.3);
    this.scene.tweens.add({ targets: g, alpha: 1, duration: Math.max(100, ms * 0.6) });
    this.previews.push(g);
  }

  /** Suelo agrietado y titilante donde van a brotar raíces. */
  #previewRoots(plan, ms) {
    plan.zones.forEach((z) => {
      const warn = this.scene.add.rectangle(z.x, this.groundY - 3, z.w, 6, 0xc0392b, 0.8)
        .setStrokeStyle(1, 0xffe18a, 0.9).setDepth(DEPTH.PLAYER + 1);
      this.scene.tweens.add({ targets: warn, alpha: 0.25, duration: 120, yoyo: true, repeat: -1 });
      this.previews.push(warn);
      this.manager?.rumble({ x: z.x, y: this.groundY, active: true }, ms);
    });
  }

  #clearPreviews() {
    this.previews.forEach((p) => p.destroy());
    this.previews = [];
  }

  #phaseChange() {
    this.scene.cameras.main.flash(180, 255, 220, 230);
    this.manager?.bossPhase?.(this, this.phase.id);
    this.sequenceIndex = 0;
  }

  #frame(name) {
    if (this.source !== 'boss') return;
    const frame = `flower_${name}`;
    if (this.scene.textures.get(ATLASES.L2_BOSS.key).has(frame)) this.setFrame(frame);
  }

  destroy(fromScene) {
    this.#clearPreviews();
    super.destroy(fromScene);
  }
}
