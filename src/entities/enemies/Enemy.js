import { markFactor } from '../../abilities/tracker.js';
import Phaser from 'phaser';
import { DEPTH } from '../../core/constants.js';
import { ATLASES, ART_SCALE, level2Pivot, ENEMY_PACKS, enemyPivot } from '../../data/art/artAssets.js';
import { ENEMY_TYPES } from '../../data/enemies/enemyTypes.js';
import { MOVEMENTS, ATTACKS } from '../../ai/behaviors.js';
import { enemyArtSource as artSource, enemyAnimKey, ensureEnemyAnimations } from '../../core/AnimationRegistry.js';
import { audioCue } from '../../core/audioCue.js';
import { hitstunFor, isStunned, KNOCKBACK_DECAY } from '../../systems/meleeRules.js';

// Re-export por compatibilidad: las animaciones viven en core/AnimationRegistry.js.
export { enemyAnimKey, ensureEnemyAnimations };

/** Invulnerabilidad tras recibir un golpe (evita dos golpes por un pisotón). */
const HIT_GRACE_MS = 350;
/** El arte de enemigos mira a la derecha. */
const ART_FACES_RIGHT = true;

/**
 * Pose pedida por behaviors.js → estado de animación de la especie, con
 * respaldo si la especie no tiene ese estado.
 */
const POSE_FALLBACK = {
  'attack-fall': 'attack', emerge: 'idle', hidden: 'idle', telegraph: 'attack',
  recover: 'idle', land: 'idle', hurt: 'idle', defeat: 'hurt',
};


/** Textura de respaldo si no cargó ningún atlas de enemigos. */
function fallbackTexture(scene, art) {
  const key = `enemy-fallback-${art}`;
  if (scene.textures.exists(key)) return key;
  const colors = { slime: 0x8fd14f, crow: 0x3a3550, bee: 0xf2c23a, mole: 0x7a5236 };
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x1a1020).fillRoundedRect(0, 2, 40, 44, 12);
  g.fillStyle(colors[art] ?? 0xaa4444).fillRoundedRect(2, 4, 36, 40, 10);
  g.fillStyle(0xffffff).fillCircle(26, 18, 5).fillStyle(0x000000).fillCircle(27, 18, 2);
  g.generateTexture(key, 40, 48);
  g.destroy();
  return key;
}

/**
 * Enemigo común. Física Arcade + comportamiento armado con datos
 * (movement + attacks de behaviors.js). No decide reglas de daño al jugador:
 * eso lo resuelve EnemyManager.
 *
 * Estado expuesto: alive, buried, harmful, stompable, vulnerable.
 */
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param scene
   * @param opts { id, x, y (pies, px), config (resolveEnemy), range {minX,maxX}, manager }
   */
  constructor(scene, { id, x, y, config, range, manager }) {
    const source = config.artSource ?? artSource(scene, config);
    let texture = fallbackTexture(scene, config.art);
    let frame;
    if (source === 'pack') { texture = ENEMY_PACKS[config.pack].atlas.key; frame = `${config.art}_${ENEMY_TYPES[config.art]?.anims.idle.frames[0] ?? 'idle_0'}`; }
    if (source === 'legacy') { texture = ATLASES.ENEMIES.key; frame = `${config.legacyArt}_idle_0`; }
    if (source === 'boss') { texture = config.texture; frame = config.frame; }
    super(scene, x, y, texture, frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.source = source;
    this.hasArt = source !== 'fallback';
    this.enemyId = id;
    this.config = config;
    this.manager = manager;
    this.hp = config.hp;
    this.alive = true;
    this.buried = false;
    this.facing = -1;
    this.home = { x, y: config.gravity ? y : y };
    this.range = range;
    this.speed = config.speed;
    this.gravityY = config.gravity ? scene.physics.world.gravity.y : 0;
    this.graceUntil = 0;
    this.pose = null;

    this.setDepth(DEPTH.PLAYER - 1);
    // Paquete 02: celdas ya a tamaño de pantalla → 1:1 (ART_SCALE) con pivote de pies.
    // Paquete 1 / respaldo: se ajusta al alto pedido.
    const scale = source === 'pack' || source === 'boss'
      ? ART_SCALE * config.scale
      : (config.displayHeight * config.scale) / this.frame.height;
    this.baseScale = scale;
    this.setScale(scale);
    if (source === 'pack' || source === 'boss') {
      const pivot = config.pivot ?? (source === 'boss' ? level2Pivot(scene, 'boss') : enemyPivot(scene, config.pack, config.art));
      this.footOffset = (1 - pivot.y) * this.frame.height;
      this.setOrigin(pivot.x, pivot.y);
    } else {
      this.footOffset = 0;
      this.setOrigin(0.5, 1);
    }
    this.#applyBody(scale);
    this.body.setAllowGravity(config.gravity);
    if (!config.gravity) this.setOrigin(this.originX, 0.5);
    this.#applyLook();

    this.movement = MOVEMENTS[config.movement.id](this, config.movement.params);
    this.attacks = config.attacks.map((a) => ATTACKS[a.id](this, a.params));
    this.currentAttack = null;
    this.setPose('idle');
    // Vida limitada (copias ilusorias): se deshace sola.
    if (config.lifeMs > 0) scene.time.delayedCall(config.lifeMs, () => this.alive && this.defeat());
  }

  /** Hitbox en px lógicos, centrada y apoyada en la base del cuadro. */
  #applyBody(scale) {
    const w = (this.config.body.width * this.config.scale) / scale;
    const h = (this.config.body.height * this.config.scale) / scale;
    this.body.setSize(w, h, false);
    const centerX = this.originX * this.frame.width;
    if (this.config.gravity) {
      // La base de la hitbox coincide con la línea de apoyo del arte.
      const foot = this.frame.height - this.footOffset;
      this.body.setOffset(centerX - w / 2, foot - h);
    } else {
      this.body.setOffset(centerX - w / 2, (this.frame.height - h) / 2);
    }
  }

  /** Pista visual del rango (tamaño ya aplicado): veterano cálido, élite con brillo dorado. */
  #applyLook() {
    if (this.config.tint != null) {
      this.setTint(this.config.tint).setAlpha(0.86);
      return;
    }
    if (this.config.look === 'warm') this.setTint(0xffd2b0);
    if (this.config.look === 'gold') {
      if (this.preFX) this.preFX.addGlow(0xffd84a, 3, 0, false, 0.1, 10);
      else this.setTint(0xffe7a0);
    }
  }

  // ─── API para behaviors.js ────────────────────────────────────────────

  get velocity() {
    return this.body.velocity;
  }

  get onGround() {
    return this.body.blocked.down || this.body.touching.down;
  }

  get blockedAhead() {
    return this.facing > 0 ? this.body.blocked.right : this.body.blocked.left;
  }

  setFacing(dir) {
    this.facing = dir < 0 ? -1 : 1;
    this.setFlipX(ART_FACES_RIGHT ? this.facing < 0 : this.facing > 0);
  }

  /** Pose lógica → animación de la especie (con respaldo). */
  setPose(pose) {
    if (this.pose === pose || !this.hasArt) return;
    this.pose = pose;
    let state = pose;
    for (let i = 0; i < 3 && !this.scene.anims.exists(enemyAnimKey(this.config.art, state)); i++) {
      state = POSE_FALLBACK[state] ?? 'idle';
    }
    const key = enemyAnimKey(this.config.art, state);
    if (this.scene.anims.exists(key) && this.anims.currentAnim?.key !== key) this.play(key, true);
  }

  /** Pequeño avance en la dirección en que mira (picotazo del topo). */
  lunge(px) {
    this.scene.tweens.add({ targets: this, x: this.x + this.facing * px, duration: 90, yoyo: true });
  }

  /**
   * Bajo tierra: el topo con arte propio muestra su cuadro "hidden" (montículo);
   * sin ese cuadro, se oculta y se dibuja un montículo simple.
   */
  setBuried(buried) {
    this.buried = buried;
    const hasHiddenFrame = this.source === 'pack' && this.scene.anims.exists(enemyAnimKey(this.config.art, 'hidden'));
    if (hasHiddenFrame) {
      this.setVisible(true);
      if (buried) this.setPose('hidden');
    } else {
      this.setVisible(!buried);
      if (!this.mound) {
        this.mound = this.scene.add.ellipse(this.x, this.y, 16, 6, 0x6b4426).setDepth(DEPTH.PLAYER - 2);
      }
      this.mound.setVisible(buried && this.alive);
    }
    if (!buried) {
      // Asomar: pequeño "pop".
      this.setScale(this.baseScale, this.baseScale * 0.6);
      this.scene.tweens.add({ targets: this, scaleY: this.baseScale, duration: 140, ease: 'Back.easeOut' });
    }
  }

  /**
   * Aviso visual antes de atacar.
   * kind: 'flash' (parpadeo + !), 'squash' (se aplasta), 'shake' (zumbido), 'land' (polvo al caer)
   */
  telegraph(ms, kind = 'flash') {
    if (this.isBoss) audioCue('bossWarning');
    const { scene } = this;
    if (kind === 'land') {
      this.manager?.dust(this.x, this.body.bottom);
      return;
    }
    this.manager?.alertMark(this, ms);
    if (kind === 'ground') {
      // Topo: el suelo tiembla y levanta tierra donde va a salir.
      this.manager?.rumble(this, ms);
      scene.tweens.add({ targets: this, x: { from: this.x - 1, to: this.x + 1 }, duration: 60, yoyo: true, repeat: Math.max(1, Math.floor(ms / 120)) });
      return;
    }
    if (kind === 'squash') {
      const s0 = this.baseScale;
      scene.tweens.add({
        targets: this, scaleY: s0 * 0.78, scaleX: s0 * 1.12, duration: ms * 0.8, yoyo: true, hold: ms * 0.2,
        onComplete: () => this.active && this.setScale(s0),
      });
    } else if (kind === 'shake') {
      scene.tweens.add({ targets: this, angle: { from: -8, to: 8 }, duration: 50, yoyo: true, repeat: Math.max(1, Math.floor(ms / 100)), onComplete: () => this.active && this.setAngle(0) });
    } else {
      scene.tweens.add({ targets: this, alpha: 0.4, duration: 80, yoyo: true, repeat: Math.max(1, Math.floor(ms / 160)), onComplete: () => this.active && this.setAlpha(1) });
    }
  }

  /** Estrellitas de aturdido durante `ms` (ventana para pisarlo). */
  dazed(ms) {
    this.manager?.dazed(this, ms);
  }

  spawnProjectile(kind, vx, vy) {
    this.manager?.spawnProjectile(kind, this.x, this.y - (this.config.gravity ? 10 : 0), vx, vy);
  }

  // ─── Estado para el combate ───────────────────────────────────────────

  get harmful() {
    return this.alive && !this.buried;
  }

  get stompable() {
    if (!this.alive || this.buried || !this.config.stompable) return false;
    // `stompable: 'recover'` (engranaje): sólo se lo pisa aturdido tras atacar.
    if (this.config.stompable === 'recover') return this.currentAttack?.phase === 'recover';
    return true;
  }

  /** Puede recibir daño de embestidas/impulsos. */
  get vulnerable() {
    return this.alive && !this.buried && this.scene.time.now >= this.graceUntil;
  }

  /**
   * Blindaje frontal (`config.armor === 'front'`): rechaza golpes que vienen
   * del lado al que mira, salvo después de atacar (recuperación). Los
   * pisotones (sin `fromX`) siempre entran por arriba.
   */
  blocks(fromX) {
    if (this.config.armor !== 'front' || fromX === undefined) return false;
    if (this.currentAttack?.phase === 'recover') return false;
    if (this.scene.time.now < (this.armorBrokenUntil ?? 0)) return false; // rompearmaduras de Alma
    return Math.sign(fromX - this.x) === this.facing;
  }

  /**
   * Recibe un golpe. Devuelve true si el golpe contó.
   * @param opts { grace (ms de invulnerabilidad), fromX (origen del golpe), source }
   */
  hit(damage = 1, { grace = HIT_GRACE_MS, fromX, armorBreakMs = 0 } = {}) {
    if (!this.vulnerable) return false;
    // Rompearmaduras: el golpe atraviesa la coraza y la deja abierta un rato.
    if (armorBreakMs > 0 && this.config.armor) {
      if (this.blocks(fromX)) audioCue('armorBreak');
      this.armorBrokenUntil = this.scene.time.now + armorBreakMs;
      this.setAlpha(1);
    } else if (this.blocks(fromX)) {
      this.graceUntil = this.scene.time.now + 150;
      audioCue('shieldBlock');
      this.scene.tweens.add({ targets: this, x: this.x - this.facing * 2, duration: 60, yoyo: true });
      return false;
    }
    this.hp -= damage * markFactor(this, this.scene.time.now);
    this.graceUntil = this.scene.time.now + grace;
    if (this.hp <= 0) {
      this.defeat();
      return true;
    }
    // Reacción al golpe (systems/meleeRules.js): queda quieto con su retroceso y no daña por roce.
    const stun = hitstunFor({ isBoss: this.isBoss, rank: this.config.rank, armor: this.config.armor, hitstunMs: this.config.hitstunMs });
    if (stun > 0) this.stunUntil = this.scene.time.now + stun;
    audioCue(this.isBoss ? 'bossHit' : 'enemyHit');
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => { if (this.active) { this.clearTint(); this.#applyLook(); } });
    this.currentAttack?.cancel?.();
    this.currentAttack = null;
    this.pose = null;
    this.setPose('hurt');
    return true;
  }

  defeat() {
    if (!this.alive) return;
    this.alive = false;
    audioCue(this.isBoss ? 'bossDefeat' : 'enemyDefeat');
    this.body.enable = false;
    this.mound?.destroy();
    this.manager?.onEnemyDefeated(this);
    this.pose = null;
    this.setPose('defeat');
    this.setVisible(true);
    this.scene.tweens.add({
      targets: this, alpha: 0, delay: 260, duration: 280,
      onComplete: () => this.destroy(),
    });
  }

  // ─── Ciclo ────────────────────────────────────────────────────────────

  /** @param ctx { target:{x,y}|null, dt (s) } */
  tick(ctx) {
    if (!this.alive) return;
    this.attacks.forEach((a) => a.tick(ctx.dt));
    if (isStunned(this, this.scene.time.now)) {
      // Aturdido: conserva el retroceso del golpe (que se frena) y no camina ni ataca.
      this.body.velocity.x *= KNOCKBACK_DECAY ** ctx.dt;
      return;
    }
    if (this.currentAttack) {
      if (this.currentAttack.update(ctx)) this.currentAttack = null;
    } else {
      this.movement.update(ctx);
      const ready = this.attacks.find((a) => a.canStart(ctx));
      if (ready) {
        this.currentAttack = ready;
        ready.start(ctx);
      }
    }
    if (this.mound) this.mound.setPosition(this.x, this.body.bottom - 2);
  }

  destroy(fromScene) {
    this.mound?.destroy();
    super.destroy(fromScene);
  }
}
