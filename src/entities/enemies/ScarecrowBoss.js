import { markFactor } from '../../abilities/tracker.js';
import Enemy from './Enemy.js';
import { audioCue } from '../../core/audioCue.js';
import { ATLASES } from '../../data/art/artAssets.js';
import { getRank } from '../../data/enemies/enemyRanks.js';
import { scaleHp } from '../../data/progression/difficulty.js';
import { DEPTH } from '../../core/constants.js';
import { enemyAnimKey, ensureScarecrowAnimations, ensureBossAnimations } from '../../core/AnimationRegistry.js';
import StateMachine from '../../ai/StateMachine.js';
import { phaseForRatio, slamJump, leafFan, canSummon, summonX, splitSlots } from '../../ai/scarecrowPatterns.js';

const sign = (v) => (v < 0 ? -1 : 1);
/** Pausa entre dos ataques encadenados (nunca simultáneos). */
const COMBO_GAP_MS = 420;
/** Invulnerable y quieto al cambiar de fase (rugido). */
const PHASE_ROAR_MS = 1100;
/** Gracia entre golpes durante la ventana (varios golpes por ventana, no infinitos). */
const HIT_GRACE_MS = 400;
/** Altura de las manos respecto de los pies (de donde salen las hojas). */
const HANDS_Y = 30;

/**
 * Arte del jefe: el Espantapájaros usa el atlas del paquete 1; otro jefe con
 * la misma IA (p. ej. el Guardián Ciervo Místico) trae `art` en sus datos.
 */
function bossArt(scene, type) {
  if (!type.art) {
    return { animId: 'scarecrow', hasArt: ensureScarecrowAnimations(scene), texture: ATLASES.BOSS.key, frame: 'scarecrow_idle_0', pivot: type.pivot };
  }
  const { atlas, prefix, manifest } = type.art;
  return {
    animId: type.id,
    hasArt: ensureBossAnimations(scene, type),
    texture: atlas,
    frame: `${prefix}_idle`,
    pivot: type.pivot ?? scene.cache.json.get(manifest)?.boss?.pivot ?? { x: 0.5, y: 0.96 },
  };
}

/**
 * Jefe del Mundo 1: Espantapájaros Encantado (BOSS_TYPES.scarecrow).
 *
 *   dormant → idle → windup (aviso) → attack → [combo → windup …] → recover → idle …
 *                                      roar (cambio de fase, una vez por fase) ↗
 *
 * Ataques (los datos de cada fase dicen cuáles y con qué valores):
 *  - slam:   se agacha (aviso + sombra donde caerá), salta y al caer levanta
 *            una onda baja a ambos lados (se salta).
 *  - swipe:  aviso y avance corto con zarpazo.
 *  - leaves: abanico de hojas lentas apuntado (proyectiles del pool).
 *  - wind:   ráfaga que empuja a la mascota (aviso con hojas que vuelan).
 *  - summon: invoca un muñeco de paja (máx. `maxSummons` vivos).
 *  - split:  duplicación (`type.illusions`): se esconde entre `split.copies`
 *            copias de colores (1 golpe las deshace) y cambia de lugar. Las
 *            copias se van cuando termina el patrón (`split.until`: al entrar
 *            o al salir de la ventana vulnerable), al cambiar de fase y al
 *            vencerlo. El verdadero lleva sombra y gema brillante (`realMarker`).
 *  - coral:  marca en el suelo y algo brota ahí (`coral.count` marcas a
 *            `coral.spacing` px alrededor del jugador: derrumbe, rayos).
 *  - beam:   haz horizontal a `beam.height` px del suelo en toda la arena
 *            (se esquiva quedándose en el suelo o sobre una plataforma).
 * Por fase (datos): `fx` y `projectile` pisan los del jefe; `phaseTints`
 * tiñe al jefe en cada fase. `stun(ms)` lo deja expuesto (interruptores).
 * Otro jefe puede reutilizarla con datos: `art`, `summonType`, `projectile`,
 * `handsY` y `displayHeight` (ver BOSS_TYPES.mysticStag).
 * Sólo recibe daño en `recover` (aturdido, con estrellitas). El daño por
 * golpe se limita a `maxHitDamage`.
 */
export default class ScarecrowBoss extends Enemy {
  constructor(scene, { id, x, y, type, arena, manager, difficulty }) {
    const rank = getRank(type.rank);
    const art = bossArt(scene, type);
    const config = {
      type: type.id, name: type.name, art: art.animId === 'scarecrow' ? 'scarecrow' : type.id, rank: type.rank,
      hp: scaleHp(type.hp, difficulty?.enemyHp ?? 1), xp: rank.xp, scale: type.scale, look: 'none',
      gravity: true, stompable: true, body: type.body, displayHeight: type.displayHeight ?? 52, speed: 0,
      movement: { id: 'patrol', params: {} }, attacks: [], pivot: art.pivot,
      artSource: art.hasArt ? 'boss' : 'fallback', texture: art.texture, frame: art.frame,
    };
    super(scene, { id, x, y, config, range: { minX: arena.minX, maxX: arena.maxX }, manager });
    this.type = type;
    this.animId = art.animId;
    this.isBoss = true;
    this.difficulty = difficulty ?? {};
    this.maxHp = config.hp;
    this.queue = [];
    this.sequenceIndex = 0;
    this.pending = null;
    this.previews = [];
    this.phaseId = 1;
    this.target = null;
    this.summonCount = 0;
    this.illusionsUntil = null;
    this.marker = this.#createMarker();
    this.body.setImmovable(true);
    this.#anim('idle');
    this.ai = new StateMachine(this, this.#states(), 'dormant');
  }

  get aiState() {
    return this.ai?.state ?? 'dormant';
  }

  get phase() {
    return phaseForRatio(this.type.phases, this.hp / this.maxHp);
  }

  activate() {
    if (this.aiState !== 'dormant') return;
    this.ai.go('idle', { duration: 800 });
  }

  // ─── IA ───────────────────────────────────────────────────────────────

  #states() {
    return {
      dormant: {},
      idle: {
        duration: (boss) => boss.phase.idleMs,
        enter: (boss) => { boss.#restTint(); boss.#anim('idle'); },
        next: 'windup',
      },
      windup: {
        enter: (boss) => {
          if (!boss.queue.length) {
            const seq = boss.phase.sequence;
            boss.queue = [...seq[boss.sequenceIndex % seq.length]];
            boss.sequenceIndex += 1;
          }
          boss.ai.duration = boss.#windup(boss.queue.shift());
        },
        next: 'attack',
      },
      attack: {
        enter: (boss) => { boss.ai.duration = boss.#attack(); },
        update: (boss, dt) => boss.#attackUpdate(dt),
        done: (boss) => (boss.queue.length ? 'combo' : 'recover'),
      },
      combo: {
        enter: (boss) => boss.#anim('idle'),
        duration: COMBO_GAP_MS,
        next: 'windup',
      },
      recover: {
        duration: (boss) => boss.phase.recoverMs,
        enter: (boss) => {
          const ms = boss.ai.duration;
          boss.#endIllusions('recover');
          boss.pending = null;
          boss.#anim('hurt');
          boss.setTint(0xd8c8ff);
          boss.manager?.dazed(boss, ms);
        },
        exit: (boss) => { boss.#restTint(); boss.#endIllusions('recoverEnd'); },
        done: (boss) => ['idle', { duration: boss.phase.idleMs }],
      },
      roar: {
        duration: PHASE_ROAR_MS,
        enter: (boss) => {
          boss.#clearPreviews();
          boss.#endIllusions();
          boss.pending = null;
          boss.queue = [];
          boss.sequenceIndex = 0;
          boss.manager?.clearHazards();
          boss.#restTint();
          boss.#anim('windup');
          boss.scene.cameras.main.shake(350, 0.006);
          boss.manager?.alertMark(boss, PHASE_ROAR_MS);
        },
        done: (boss) => ['idle', { duration: boss.phase.idleMs }],
      },
      defeat: {},
    };
  }

  tick({ target, dt }) {
    this.#updateMarker();
    if (!this.alive || this.aiState === 'dormant') return;
    this.target = target;
    const busy = this.aiState === 'attack' && ['slam', 'swipe'].includes(this.pending?.kind);
    if (!busy) this.setVelocity(0, this.velocity.y);
    if (target && !busy && this.aiState !== 'recover') this.setFacing(sign(target.x - this.x));
    this.ai.update(dt * 1000);
  }

  /** Prepara el ataque y su aviso. Devuelve cuánto dura el aviso (ms). */
  #windup(kind) {
    const phase = this.phase;
    const ms = phase.windupMs * (this.difficulty.telegraphMs ?? 1);
    const target = this.target ?? { x: this.x - 60, y: this.y };
    this.pending = { kind };
    this.#anim('windup');
    this.manager?.alertMark(this, ms);
    if (kind === 'slam') {
      const jump = slamJump({
        x: this.x, targetX: target.x, jumpVelocity: phase.slam.jumpVelocity,
        gravity: this.scene.physics.world.gravity.y, minX: this.range.minX + 16, maxX: this.range.maxX - 16,
      });
      this.pending.jump = jump;
      this.#previewLanding(jump.landX, phase.slam.waveWidth, ms);
      // Aviso animado del paquete del jefe (datos: `fx.warning`), mientras dura el aviso.
      this.manager?.playFx(this.#fx('warning'), jump.landX, this.body.bottom, { originY: 1, scale: 0.45, ms });
    } else if (kind === 'swipe') {
      this.pending.dir = sign(target.x - this.x);
      this.telegraph(ms, 'flash');
    } else if (kind === 'leaves') {
      this.telegraph(ms, 'shake');
    } else if (kind === 'wind') {
      this.pending.dir = sign(target.x - this.x);
      this.#previewWind(this.pending.dir, ms);
      // Aviso animado propio (datos: `fx.wind`, p. ej. la corriente de Abyssara).
      this.manager?.playFx(this.#fx('wind'), this.x + this.pending.dir * 34, this.body.bottom - 14, { scale: 0.4, ms })?.setFlipX(this.pending.dir < 0);
    } else if (kind === 'summon') {
      this.telegraph(ms, 'shake');
    } else if (kind === 'split') {
      this.telegraph(ms, 'shake');
      this.manager?.playFx(this.#fx('split'), this.x, this.body.bottom, { originY: 1, scale: 0.5, ms });
    } else if (kind === 'coral') {
      // Coral emergente (Krakor): marca en el suelo bajo el jugador durante todo el aviso.
      // `coral.count` > 1 (Leviathor): varias marcas separadas; siempre queda hueco entre ellas.
      const c = phase.coral ?? {};
      const n = c.count ?? 1;
      this.pending.xs = Array.from({ length: n }, (_, i) => Math.round(Math.max(this.range.minX + 12,
        Math.min(this.range.maxX - 12, target.x + (i - (n - 1) / 2) * (c.spacing ?? 56)))));
      this.pending.xs.forEach((x) => {
        this.manager?.playFx(this.#fx('coral') ?? this.#fx('warning'), x, this.body.bottom, { originY: 1, scale: 0.4, ms });
        if (n > 1) this.#previewMark(x, c.width ?? 26, ms);
      });
    } else if (kind === 'beam') {
      this.telegraph(ms, 'shake');
      this.#previewBeam(phase.beam, ms);
    }
    return ms;
  }

  /** Ejecuta el ataque preparado. Devuelve su duración máxima (ms). */
  #attack() {
    const phase = this.phase;
    const { kind } = this.pending ?? {};
    this.#clearPreviews();
    this.#anim('attack');
    if (kind === 'slam') {
      const { vx, vy, flightMs } = this.pending.jump;
      this.pending.airborne = false;
      this.setVelocity(vx, vy);
      return flightMs + 900; // tope de seguridad: termina al aterrizar
    }
    if (kind === 'swipe') {
      this.setFacing(this.pending.dir);
      this.pending.left = phase.swipe.durationMs;
      return phase.swipe.durationMs + 250;
    }
    if (kind === 'leaves') {
      const t = this.target ?? { x: this.x - 60, y: this.y - 10 };
      const y0 = this.body.bottom - (this.type.handsY ?? HANDS_Y);
      const speed = phase.leaves.speed * (this.difficulty.projectileSpeed ?? 1);
      const kind = phase.projectile ?? this.type.projectile ?? 'leaf';
      leafFan({ x: this.x, y: y0, targetX: t.x, targetY: t.y, count: phase.leaves.count, spread: phase.leaves.spread, speed })
        .forEach((v) => this.manager?.spawnProjectile(kind, this.x + this.facing * 10, y0, v.vx, v.vy));
      return 520;
    }
    if (kind === 'wind') {
      this.manager?.wind(this.pending.dir, phase.wind.force, phase.wind.durationMs);
      this.#windFx(this.pending.dir, phase.wind.durationMs);
      return phase.wind.durationMs;
    }
    if (kind === 'split') {
      this.#split(phase.split ?? {});
      return 650;
    }
    if (kind === 'summon') {
      this.#summon();
      return 600;
    }
    if (kind === 'coral') {
      const c = phase.coral ?? { width: 28, ms: 700 };
      (this.pending.xs ?? []).forEach((x) => this.manager?.spawnRoots({ x, w: c.width, groundY: this.body.bottom, ms: c.ms, fx: this.#fx('coralSpike') ?? 'splash' }));
      return 450;
    }
    if (kind === 'beam') {
      const b = phase.beam;
      this.manager?.spawnBeam({ x0: this.range.minX, x1: this.range.maxX, y: this.body.bottom - b.height, h: b.thickness, ms: b.ms, fx: this.#fx('beam') });
      this.scene.cameras.main.shake(140, 0.004);
      return b.ms;
    }
    return 300;
  }

  /** Cada frame del ataque: el salto termina al tocar el suelo; el zarpazo avanza. */
  #attackUpdate(dt) {
    const p = this.pending;
    if (!p) return null;
    if (p.kind === 'slam') {
      if (!this.onGround) p.airborne = true;
      if (this.x <= this.range.minX || this.x >= this.range.maxX) this.setVelocity(0, this.velocity.y);
      if (p.airborne && this.onGround) {
        this.setVelocity(0, 0);
        const s = this.phase.slam;
        this.manager?.spawnShockwave({ x: this.x, w: s.waveWidth, groundY: this.body.bottom, ms: s.waveMs, fx: this.#fx('shockwave') });
        this.scene.cameras.main.shake(160, 0.006);
        this.pending = null;
        return this.queue.length ? 'combo' : 'recover';
      }
    } else if (p.kind === 'swipe') {
      p.left -= dt;
      const outside = this.facing > 0 ? this.x >= this.range.maxX : this.x <= this.range.minX;
      if (p.left > 0 && !outside) {
        this.setVelocity(this.facing * this.phase.swipe.speed, this.velocity.y);
      } else {
        this.setVelocity(0, this.velocity.y);
      }
    }
    return null;
  }

  #summon() {
    const manager = this.manager;
    if (!manager || !canSummon(manager.summons.length, this.type.maxSummons)) return;
    const tx = this.target?.x ?? this.x - 60;
    const x = summonX({ bossX: this.x, playerX: tx, minX: this.range.minX, maxX: this.range.maxX });
    this.summonCount += 1;
    const tile = 16;
    const tx0 = Math.floor(x / tile);
    const ty = Math.floor((this.body.bottom - 1) / tile);
    manager.summon({
      id: `${this.enemyId}-${this.type.summonType ? 'summon' : 'puppet'}-${this.summonCount}`, type: this.type.summonType ?? 'strawPuppet', rank: 'normal',
      x: tx0, y: ty, range: [Math.floor(this.range.minX / tile), Math.floor(this.range.maxX / tile)],
    });
    manager.dust(x, this.body.bottom);
  }

  /** Duplicación: copias de colores en lugares repartidos; el verdadero cambia de lugar. */
  #split({ copies = 1, pattern, until = 'recoverEnd', lifeMs = 9000 }) {
    const manager = this.manager;
    const ill = this.type.illusions;
    if (!manager || !ill) return;
    this.#endIllusions();
    const tile = 16;
    const slots = splitSlots({ minX: this.range.minX, maxX: this.range.maxX, copies, playerX: this.target?.x ?? this.x });
    manager.playFx(this.#fx('split'), this.x, this.body.bottom, { originY: 1, scale: 0.5 });
    this.setX(slots.real);
    const ty = Math.floor((this.body.bottom - 1) / tile);
    slots.copies.forEach((x, i) => {
      this.summonCount += 1;
      manager.summon({
        id: `${this.enemyId}-copy-${this.summonCount}`, type: ill.copyType, rank: 'normal', pattern,
        tint: ill.tints[i % ill.tints.length], lifeMs,
        x: Math.floor(x / tile), y: ty, range: [Math.floor(this.range.minX / tile), Math.floor(this.range.maxX / tile)],
      });
      manager.playFx(this.#fx('split'), x, this.body.bottom, { originY: 1, scale: 0.5 });
    });
    this.illusionsUntil = until;
    audioCue('bossIllusion');
  }

  /** Retira las copias si su patrón termina ahora (o siempre, sin `when`). */
  #endIllusions(when) {
    if (!this.type.illusions || !this.illusionsUntil) return;
    if (when && this.illusionsUntil !== when) return;
    this.illusionsUntil = null;
    this.manager?.dismissSummons();
  }

  /** Pista del verdadero (`realMarker`): sombra propia y gema del pecho más brillante. */
  #createMarker() {
    const m = this.type.realMarker;
    if (!m) return null;
    const shadow = this.scene.add.ellipse(this.x, this.body.bottom, m.shadowWidth ?? 40, 6, 0x000000, 0.4).setDepth(DEPTH.PLAYER - 2);
    const gem = this.scene.textures.get(m.atlas)?.has?.(m.frame)
      ? this.scene.add.image(this.x, this.y, m.atlas, m.frame)
      : this.scene.add.star(this.x, this.y, 4, 2, 5, 0xffffff);
    gem.setDisplaySize(m.size ?? 9, m.size ?? 9).setDepth(DEPTH.PLAYER + 1).setBlendMode('ADD');
    this.scene.tweens.add({ targets: gem, alpha: { from: 1, to: 0.55 }, duration: 380, yoyo: true, repeat: -1 });
    return { shadow, gem, def: m };
  }

  #updateMarker() {
    if (!this.marker) return;
    const { shadow, gem, def } = this.marker;
    shadow.setPosition(this.x, this.body.bottom - 1);
    gem.setPosition(this.x + this.facing * (def.offsetX ?? 0), this.body.bottom - (def.height ?? 30));
  }

  #destroyMarker() {
    this.marker?.shadow.destroy();
    this.marker?.gem.destroy();
    this.marker = null;
  }

  // ─── Combate ──────────────────────────────────────────────────────────

  get harmful() {
    return this.alive && !['dormant', 'recover', 'defeat'].includes(this.aiState);
  }

  get stompable() {
    return this.alive && this.aiState === 'recover';
  }

  get vulnerable() {
    return this.stompable && this.scene.time.now >= this.graceUntil;
  }

  /**
   * Aturdido desde afuera (interruptores de luz de la arena): corta el ataque
   * en curso y abre una ventana vulnerable de `ms`. No durante un rugido.
   */
  stun(ms) {
    if (!this.alive || ['dormant', 'roar', 'defeat'].includes(this.aiState)) return false;
    this.#clearPreviews();
    this.manager?.clearHazards();
    this.queue = [];
    this.setVelocity(0, this.velocity.y);
    this.ai.go('recover', { duration: ms });
    return true;
  }

  hit(damage = 1) {
    if (!this.vulnerable) return false;
    const before = this.phase.id;
    // Marca de Zulu: +15 % sólo en la ventana vulnerable (no rompe la invulnerabilidad).
    this.hp = Math.max(0, this.hp - Math.min(damage, this.type.maxHitDamage ?? 2) * markFactor(this, this.scene.time.now));
    this.graceUntil = this.scene.time.now + HIT_GRACE_MS;
    this.manager?.onBossHurt(this);
    if (this.hp <= 0) {
      this.defeat();
      return true;
    }
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.active && this.alive && this.aiState === 'recover' && this.setTint(0xd8c8ff));
    if (this.phase.id !== before) this.#phaseChange();
    return true;
  }

  #phaseChange() {
    if (this.phase.id <= this.phaseId) return;
    this.phaseId = this.phase.id;
    this.scene.cameras.main.flash(200, 255, 210, 150);
    this.manager?.bossPhase?.(this, this.phaseId);
    this.ai.go('roar');
  }

  defeat() {
    if (!this.alive) return;
    this.alive = false;
    this.ai.go('defeat');
    this.#clearPreviews();
    this.clearTint();
    this.manager?.clearHazards();
    this.manager?.clearProjectiles();
    this.manager?.wind(1, 0, 0);
    this.manager?.dismissSummons();
    this.illusionsUntil = null;
    this.#destroyMarker();
    this.body.enable = false;
    this.manager?.onEnemyDefeated(this);
    this.#anim('defeat');
  }

  // ─── Visual ───────────────────────────────────────────────────────────

  /** Efecto por datos: el de la fase si lo trae, si no el del jefe. */
  #fx(id) {
    return this.phase.fx?.[id] ?? this.type.fx?.[id];
  }

  /** Color de reposo: el tinte de la fase (`phaseTints`) o ninguno. */
  #restTint() {
    const tint = this.type.phaseTints?.[this.phaseId];
    if (tint) this.setTint(tint);
    else this.clearTint();
  }

  /** Marca roja en el suelo (aviso que no depende sólo del color: titila). */
  #previewMark(x, w, ms) {
    const ground = this.body.bottom;
    const warn = this.scene.add.graphics().setDepth(DEPTH.PLAYER + 1);
    warn.lineStyle(1.5, 0xff5a4a, 1).strokeRect(x - w / 2, ground - 3, w, 3);
    this.scene.tweens.add({ targets: warn, alpha: 0.25, duration: 110, yoyo: true, repeat: Math.max(1, Math.floor(ms / 220)) });
    this.previews.push(warn);
  }

  /** Línea discontinua titilante donde pasará el haz. */
  #previewBeam(beam, ms) {
    const y = this.body.bottom - beam.height;
    const g = this.scene.add.graphics().setDepth(DEPTH.PLAYER + 1);
    g.lineStyle(1.5, 0xffe08a, 1);
    for (let x = this.range.minX; x < this.range.maxX; x += 10) g.lineBetween(x, y, x + 5, y);
    this.scene.tweens.add({ targets: g, alpha: 0.2, duration: 120, yoyo: true, repeat: Math.max(1, Math.floor(ms / 240)) });
    this.previews.push(g);
  }

  #anim(state) {
    if (this.source !== 'boss') return;
    const key = enemyAnimKey(this.animId, state);
    if (this.scene.anims.exists(key)) this.play(key, true);
  }

  /** Sombra y marca roja donde caerá el salto. */
  #previewLanding(x, w, ms) {
    const ground = this.body.bottom;
    const mark = this.scene.add.ellipse(x, ground - 1, 24, 6, 0x000000, 0.35).setDepth(DEPTH.PLAYER - 2);
    const warn = this.scene.add.graphics().setDepth(DEPTH.PLAYER + 1);
    warn.lineStyle(1.5, 0xff5a4a, 1).strokeEllipse(x, ground - 1, 24 + w * 2, 7);
    this.scene.tweens.add({ targets: warn, alpha: 0.3, duration: 120, yoyo: true, repeat: Math.max(1, Math.floor(ms / 240)) });
    this.previews.push(mark, warn);
  }

  /** Hojas que vuelan en la dirección del viento (aviso). */
  #previewWind(dir, ms) {
    const atlas = ATLASES.L3_OBJECTS.key;
    const hasArt = this.scene.textures.get(atlas)?.has?.('fx_wind');
    for (let i = 0; i < 3; i++) {
      const y = this.body.bottom - 8 - i * 12;
      const fx = hasArt
        ? this.scene.add.image(this.x, y, atlas, 'fx_wind').setScale(0.25).setFlipX(dir < 0)
        : this.scene.add.rectangle(this.x, y, 18, 2, 0xffffff, 0.7);
      fx.setDepth(DEPTH.PLAYER + 1).setAlpha(0.2);
      this.scene.tweens.add({ targets: fx, alpha: 0.9, x: this.x + dir * 30, duration: ms, delay: i * 80 });
      this.previews.push(fx);
    }
  }

  #windFx(dir, ms) {
    const atlas = ATLASES.L3_OBJECTS.key;
    const hasArt = this.scene.textures.get(atlas)?.has?.('fx_wind');
    const cam = this.scene.cameras.main;
    const view = cam.worldView;
    for (let i = 0; i < 6; i++) {
      this.scene.time.delayedCall(i * (ms / 6), () => {
        if (!this.scene) return;
        const y = this.body ? this.body.bottom - 6 - Math.random() * 40 : view.centerY;
        const x0 = dir > 0 ? view.x : view.right;
        const fx = hasArt
          ? this.scene.add.image(x0, y, atlas, 'fx_wind').setScale(0.3).setFlipX(dir < 0)
          : this.scene.add.rectangle(x0, y, 20, 2, 0xffffff, 0.6);
        fx.setDepth(DEPTH.PLAYER + 2).setAlpha(0.75);
        this.scene.tweens.add({ targets: fx, x: x0 + dir * view.width, alpha: 0, duration: 700, onComplete: () => fx.destroy() });
      });
    }
  }

  #clearPreviews() {
    this.previews.forEach((p) => p.destroy());
    this.previews = [];
  }

  destroy(fromScene) {
    this.#clearPreviews();
    this.#destroyMarker();
    super.destroy(fromScene);
  }
}
