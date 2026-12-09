import { DEPTH, EVENTS, TILE_SIZE } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { audioCue } from '../core/audioCue.js';
import { getCharacter } from '../data/characters.js';
import { getWeapon, WEAPON_HIT_GRACE_MS } from '../data/weapons.js';
import { ATLASES, hasArt, addArtImage } from '../data/art/artAssets.js';
import { COMPANION_AI, modeConfig } from '../data/companionAi.js';
import { decide, shouldJump, companionAttack, pickTarget, supportAction } from '../ai/companionBrain.js';
import { burst } from '../factories/EffectFactory.js';
import Pet from '../entities/Pet.js';
import { contactHurts, isStunned } from './meleeRules.js';
import HealthSystem from './HealthSystem.js';

const ICONS = { follow: 'companion_follow', catchup: 'companion_follow', attack: 'companion_attack', recover: 'companion_recover' };
/** Estados de jefe en los que el compañero se aparta (aviso y ataque). */
const BOSS_THREAT = new Set(['windup', 'attack', 'combo']);
const NO_INPUT = Object.freeze({ left: false, right: false, up: false, down: false, jumpPressed: false, jumpHeld: false });

/**
 * Compañero autónomo V1 (data/companionAi.js). Reutiliza la entidad Pet
 * (física, movimiento y animación de la mascota) con una vida PROPIA y una
 * entrada sintética que decide ai/companionBrain.js.
 *
 * - Sin colisión con la mascota del jugador; choca con el nivel.
 * - No toca coleccionables ni mecanismos (esos sistemas sólo miran al jugador).
 * - Recibe daño de enemigos, proyectiles y peligros en su vida propia; a 0 se
 *   retira (estado recover) y vuelve en el próximo checkpoint (o tras `recoverMs`).
 * - Combate: guarda distancia, esquiva ataques avisados, no golpea escudos.
 * - El XP de lo que derrota lo cuenta LevelSession una sola vez, como siempre.
 */
export default class CompanionSystem {
  constructor(scene, { level, enemies, player, characterId, cfg = COMPANION_AI, mode, teamHealth = null }) {
    this.scene = scene;
    this.level = level;
    this.enemies = enemies;
    this.player = player;
    this.base = cfg;
    this.cfg = modeConfig(mode, cfg);
    this.teamHealth = teamHealth;
    this.supportReadyAt = 0;
    this.health = new HealthSystem(cfg.hp);
    const x = player.x - player.movement.facing * cfg.followDistanceTiles * TILE_SIZE * 0.6;
    this.pet = new Pet(scene, x, player.y - 2, getCharacter(characterId), this.health);
    this.pet.setDepth(DEPTH.PLAYER - 1);
    this.state = 'follow';
    this.recoverUntil = 0;
    this.nextAttackAt = 0;
    this.lastRegroupAt = -Infinity;
    this.stuckMs = 0;
    this.colliders = [
      scene.physics.add.collider(this.pet, level.solids, null, (pet, block) => block.body.enable),
      scene.physics.add.overlap(this.pet, enemies.group, (pet, enemy) => enemy.harmful && !isStunned(enemy, scene.time.now) && contactHurts(pet.body, enemy.body) && this.#hurt(enemy.x)),
      scene.physics.add.overlap(this.pet, enemies.projectiles, (pet, p) => { if (p.active) { enemies.shots.pop(p); this.#hurt(p.x); } }),
      scene.physics.add.overlap(this.pet, level.hazards, () => this.#hurt()),
      scene.physics.add.overlap(this.pet, enemies.hazards, (pet, zone) => zone.getData('armed') && this.#hurt()),
    ];
    this.icon = this.#makeIcon();
    this.alive = true;
  }

  get characterId() {
    return this.pet.character.id;
  }

  get mode() {
    return this.cfg.mode;
  }

  /** V2: ofensivo · defensivo · seguir. */
  setMode(mode) {
    this.cfg = modeConfig(mode, this.base);
  }

  /** Cambio de mascota del jugador a la del compañero: se intercambian los papeles. */
  swapTo(characterId) {
    if (!characterId || characterId === this.characterId) return;
    this.pet.setCharacter(getCharacter(characterId));
  }

  /** ¿Está fuera de combate? (Manchis puede revitalizarlo). */
  get isDown() {
    return this.alive && this.state === 'recover';
  }

  /** Aura de Manchis: vuelve ya, con `hpRatio` de su vida (≥ 1). */
  revitalize(hpRatio) {
    if (!this.isDown) return false;
    this.#revive();
    const hp = Math.max(1, Math.round(this.health.max * hpRatio));
    if (hp < this.health.max) this.health.damage(this.health.max - hp);
    return true;
  }

  /** Checkpoint: si estaba retirado, vuelve ya. */
  onCheckpoint() {
    if (this.state === 'recover') this.#revive();
  }

  update(time, delta) {
    const pet = this.pet;
    if (!this.alive || !pet.body) return;
    const now = this.scene.time.now;
    if (this.state === 'recover') {
      if (now >= this.recoverUntil) this.#revive();
      this.#placeIcon();
      return;
    }
    const player = this.player;
    const enemy = this.#target(now);
    const moving = Math.abs(pet.body.velocity.x) > 5;
    const fallen = pet.y > this.level.worldHeight + TILE_SIZE;
    const s = {
      dx: player.x - pet.x, dy: player.y - pet.y, recovering: false, fallen,
      stuck: this.stuckMs >= this.cfg.stuckMs,
      enemy: enemy ? {
        dx: enemy.x - pet.x, dy: enemy.y - pet.y,
        gap: Math.abs(enemy.body.center.x - pet.body.center.x) - enemy.body.halfWidth - pet.body.halfWidth,
        threat: ['telegraph', 'act'].includes(enemy.currentAttack?.phase) || BOSS_THREAT.has(enemy.aiState),
        shielded: enemy.blocks?.(pet.x) === true,
        cooling: now < this.nextAttackAt,
      } : null,
    };
    const d = decide(s, this.cfg);
    this.state = d.state;
    this.stuckMs = d.dir !== 0 && !moving ? this.stuckMs + delta : 0;
    if (d.regroup) {
      this.#regroup(now);
      pet.update(time, delta, NO_INPUT);
      this.#placeIcon();
      return;
    }
    pet.movement.speedFactor = d.state === 'catchup' ? 1.3 : 1;
    const onGround = pet.movement.onGround;
    const jump = (d.jump && onGround) || shouldJump({
      onGround, dir: d.dir, dx: s.dx, dy: s.dy,
      blockedAhead: d.dir > 0 ? pet.body.blocked.right : d.dir < 0 && pet.body.blocked.left,
      gapAhead: d.dir !== 0 && onGround && !this.#groundAt(pet.x + d.dir * (pet.body.width / 2 + 6), pet.body.bottom + 4)
        && s.dy <= TILE_SIZE, // no saltar un hueco si el jugador está abajo
    });
    const input = { ...NO_INPUT, left: d.dir < 0, right: d.dir > 0, jumpPressed: jump, jumpHeld: !onGround && pet.body.velocity.y < 0 };
    pet.update(time, delta, input);
    if (d.face && d.dir === 0) pet.movement.facing = d.face;
    if (d.attack && enemy) this.#attack(enemy, now);
    this.#support(now, enemy);
    this.#placeIcon();
  }

  destroy() {
    if (!this.alive) return;
    this.alive = false;
    this.colliders.forEach((c) => c.world && c.destroy());
    this.icon?.destroy();
    this.pet.destroy();
    this.health.removeAllListeners?.();
  }

  // ─── Combate ──────────────────────────────────────────────────────────

  /** V2: marcado por Zulu o amenaza al jugador primero; en defensivo, sólo cerca del jugador. */
  #target(now) {
    const list = (this.enemies.enemies ?? []).filter((e) => e.alive && !e.buried && e.body?.enable);
    const picked = pickTarget(list.map((e) => ({
      e, x: e.x, y: e.y,
      marked: (e.markedUntil ?? 0) > now,
      threat: ['telegraph', 'act'].includes(e.currentAttack?.phase) || BOSS_THREAT.has(e.aiState),
    })), { petX: this.pet.x, petY: this.pet.y, playerX: this.player.x, playerY: this.player.y }, this.cfg);
    return picked?.e ?? null;
  }

  /** V2: apoyo con enfriamiento (Manchis cura, Paloma cubre). Nunca activa misiones. */
  #support(now, enemy) {
    const player = this.player;
    const near = enemy && Math.abs(enemy.x - player.x) < this.cfg.threatToPlayerTiles * TILE_SIZE
      && (['telegraph', 'act'].includes(enemy.currentAttack?.phase) || BOSS_THREAT.has(enemy.aiState));
    const team = this.teamHealth;
    const def = supportAction(this.characterId, {
      now, readyAt: this.supportReadyAt, teamHurt: Boolean(team && team.current < team.max), threatNearPlayer: Boolean(near),
      playerPoisoned: Boolean(this.scene.aura?.poisoned),
    }, this.cfg);
    if (!def) return;
    this.supportReadyAt = now + def.cooldownMs;
    if (def.kind === 'heal') team.heal(def.amount);
    if (def.purifies) this.scene.aura?.cleanse();
    if (def.kind === 'guard') player.invulnerableUntil = Math.max(player.invulnerableUntil ?? 0, now + def.ms);
    this.pet.animator.playPose('ability', 300);
    burst(this.scene, player.x, player.y - 10, def.kind === 'heal' ? 0xff8ab0 : 0x9ffcff, 8);
    audioCue('companionRecover');
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: def.message });
  }

  #attack(enemy, now) {
    if (now < this.nextAttackAt) return;
    const weapon = this.pet.character.weaponId ? getWeapon(this.pet.character.weaponId) : null;
    const { damage, cooldownMs } = companionAttack(weapon, this.cfg);
    this.nextAttackAt = now + cooldownMs;
    this.pet.animator.playPose('ability', 220);
    audioCue('companionAttack');
    if (enemy.hit(damage, { grace: WEAPON_HIT_GRACE_MS, fromX: this.pet.x, source: 'companion' })) {
      burst(this.scene, enemy.x, enemy.y - 8, weapon?.color ?? 0xffffff, 4);
    }
  }

  #hurt(fromX) {
    const pet = this.pet;
    if (this.state === 'recover' || pet.isInvulnerable) return;
    this.health.damage(1);
    pet.invulnerableUntil = this.scene.time.now + this.cfg.hurtInvulnerableMs;
    const away = fromX === undefined ? -pet.movement.facing : Math.sign(pet.x - fromX) || -pet.movement.facing;
    pet.body.setVelocity(away * this.cfg.hurtKnockback, -this.cfg.hurtKnockback * 0.9);
    pet.animator.playPose('hurt');
    this.scene.tweens.add({ targets: pet, alpha: 0.35, duration: 90, yoyo: true, repeat: 3, onComplete: () => pet.active && pet.setAlpha(1) });
    if (this.health.isDepleted) this.#retire();
  }

  /** Vida agotada: se retira (no bloquea nada) y vuelve después. */
  #retire() {
    this.state = 'recover';
    this.recoverUntil = this.scene.time.now + this.cfg.recoverMs;
    this.scene.tweens.killTweensOf(this.pet);
    this.pet.setAlpha(0);
    this.pet.body.enable = false;
    audioCue('companionRecover');
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: `${this.pet.character.name} queda fuera de combate: vuelve en el próximo checkpoint` });
  }

  #revive() {
    this.health.reset();
    this.state = 'follow';
    this.pet.body.enable = true;
    this.#regroup(this.scene.time.now, true);
  }

  /** Reaparece junto al jugador (con fundido); nunca más de una vez cada `regroupCooldownMs`. */
  #regroup(now, force = false) {
    if (!force && now - this.lastRegroupAt < this.cfg.regroupCooldownMs) return;
    const player = this.player;
    if (!force && !player.movement.onGround) return; // espera a que el jugador pise firme
    this.lastRegroupAt = now;
    this.stuckMs = 0;
    const x = player.x - player.movement.facing * 14;
    this.pet.respawnAt(x, player.y - 1);
    this.pet.setAlpha(0);
    this.scene.tweens.add({ targets: this.pet, alpha: 1, duration: 260 });
    burst(this.scene, x, player.y - 8, 0x9ffcff, 6);
  }

  #groundAt(x, y) {
    return this.level.solids.getChildren().some((s) => {
      const b = s.body;
      return b?.enable && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
    });
  }

  // ─── Ícono de estado (paquete 07) ─────────────────────────────────────

  #makeIcon() {
    const key = ATLASES.L7_OBJECTS.key;
    if (!hasArt(this.scene, key, ICONS.follow)) return null;
    return addArtImage(this.scene, this.pet.x, this.pet.y, { atlas: key, frame: ICONS.follow, scale: 0.13 }).setDepth(DEPTH.PLAYER + 2).setAlpha(0.9);
  }

  #placeIcon() {
    if (!this.icon) return;
    const frame = ICONS[this.state] ?? ICONS.follow;
    if (this.icon.frame.name !== frame) this.icon.setFrame(frame);
    this.icon.setPosition(this.pet.x, this.pet.y - this.pet.height - 6).setVisible(this.state !== 'recover' || this.scene.time.now % 600 < 300);
    if (this.state === 'recover') this.icon.setPosition(this.player.x + 12, this.player.y - this.player.height - 8);
  }
}
