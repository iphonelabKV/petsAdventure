import Phaser from 'phaser';
import { DEPTH, EVENTS, DEBUG_PHYSICS } from '../core/constants.js';
import EventBus from '../core/EventBus.js';
import { WEAPONS, SECONDARY_WEAPONS, WEAPON_HIT_GRACE_MS, getWeapon, secondaryWeaponOf } from '../data/weapons.js';
import { ATLASES } from '../data/art/artAssets.js';
import WeaponSystem from './WeaponSystem.js';
import { SOLID_KIND } from './LevelBuilder.js';
import { breakBlock } from './LevelMechanics.js';
import { burst } from '../factories/EffectFactory.js';
import { audioCue } from '../core/audioCue.js';
import { applyMark } from '../abilities/tracker.js';
import { LILO_COMBAT, newCombo, comboHit, counterFactor } from '../abilities/liloCombat.js';

/** Alto en pantalla del arma que se dibuja junto a la mascota (px lógicos). */
const WEAPON_HEIGHT = 13;
/** Alto del efecto de corte/impacto. */
const FX_HEIGHT = 18;

/**
 * Ataques con arma de la mascota activa (tecla J). Conecta WeaponSystem
 * (reglas puras) con la escena:
 *  - melee: hitbox (rectángulo) delante de la mascota durante la fase activa;
 *    daña enemigos vulnerables una vez por golpe y, con el martillo, rompe
 *    paredes agrietadas.
 *  - projectile / boomerang: proyectiles del jugador en un grupo con pool
 *    (Phaser `group.get`), con tiempo de vida (TTL); chocan con sólidos.
 *  - Arte: icono del arma (atlas del nivel 3) que se balancea, y efecto
 *    (fx_slash / fx_burst / fx_magic). Sin arte: formas dibujadas.
 *
 * K: ataque secundario de la mascota (SECONDARY_WEAPONS) si ya se desbloqueó
 * (`isUnlocked(levelId)`); usa su propio cooldown.
 *
 * No conoce teclas: recibe `input.attackPressed` / `secondaryPressed` de InputSystem.
 */
export default class WeaponController {
  constructor({ scene, pet, level, enemies, isUnlocked = () => false, energize = () => false, grapple = null, support = null, smash = () => 0 }) {
    this.scene = scene;
    this.pet = pet;
    this.level = level;
    this.enemies = enemies;
    this.isUnlocked = isUnlocked;
    /** Disparos con `energizes` (rayo eléctrico) activan cristales conductores (MechanismSystem.energize). */
    this.energize = energize;
    /** Gancho de Zulu (GrappleController) si el nivel tiene anclas. */
    this.grapple = grapple;
    /** Aura de Manchis (K): `(now) => acción | null` (abilities/ManchisAura). */
    this.support = support;
    /** Golpes sobre cristales, piso frágil y placas pesadas (GlacierSystem.strike, nivel 10). */
    this.smash = smash;
    /** Impacto descendente de Alma en curso ({ weapon }) o null. */
    this.dive = null;
    this.system = new WeaponSystem({ ...WEAPONS, ...SECONDARY_WEAPONS });
    this.swing = null;
    /** Combo de Lilo, esquiva y contraataque (abilities/liloCombat.js). */
    this.combo = newCombo();
    this.dodgeUntil = 0;
    this.counterUntil = 0;
    this.hasArt = scene.textures.exists(ATLASES.L3_OBJECTS.key);
    this.#ensureTextures();

    this.shots = scene.physics.add.group({ allowGravity: false, maxSize: 24 });
    scene.physics.add.collider(this.shots, level.solids, (shot) => this.#onShotWall(shot), (shot, block) => shot.active && block.body.enable);
    if (enemies) {
      scene.physics.add.overlap(this.shots, enemies.group, (shot, enemy) => this.#onShotHit(shot, enemy));
    }

    this.icon = scene.add.image(0, 0, this.hasArt ? ATLASES.L3_OBJECTS.key : 'weapon-fallback')
      .setDepth(DEPTH.PLAYER + 1).setVisible(false);
  }

  get weapon() {
    return getWeapon(this.pet.character.weaponId);
  }

  update(input, now = this.scene.time.now) {
    const character = this.pet.character;
    if (input.attackPressed && character.weaponId) this.#start(now);
    else if (input.secondaryPressed) this.#startSecondary(now);
    if (this.dive) this.#updateDive(now);
    if (this.swing) this.#updateSwing(now);
    this.#updateShots(now);
    this.grapple?.update(this.scene.game.loop.delta, this.#canHook());
  }

  /** ¿La mascota activa puede usar el gancho? (Zulu con su secundario desbloqueado). */
  #canHook() {
    const weapon = secondaryWeaponOf(this.pet.character.id);
    return Boolean(weapon?.hook && this.isUnlocked(weapon.unlockedBy));
  }

  /** Estado del arma para el HUD. */
  status(now = this.scene.time.now) {
    const id = this.pet.character.weaponId;
    if (!id) return null;
    return { weapon: getWeapon(id), ...this.system.status(this.pet.character.id, id, now) };
  }

  /** Cambio de mascota o daño: se corta el golpe en curso (y el combo vuelve a empezar). */
  interrupt() {
    this.system.cancel();
    this.swing = null;
    this.combo = newCombo();
    this.counterUntil = 0;
    this.dive = null;
    this.icon.setVisible(false);
    this.grapple?.cancel();
  }

  destroy() {
    this.interrupt();
    this.grapple?.destroy();
    this.system.removeAllListeners();
  }

  // ─── Golpe ────────────────────────────────────────────────────────────

  /** ¿La mascota activa tiene un ataque secundario desbloqueado? (botón táctil K). */
  secondaryReady() {
    const weapon = secondaryWeaponOf(this.pet.character.id);
    return Boolean(weapon && this.isUnlocked(weapon.unlockedBy));
  }

  /** K: ataque secundario (bloqueado → aviso con cómo desbloquearlo). */
  #startSecondary(now) {
    const weapon = secondaryWeaponOf(this.pet.character.id);
    if (!weapon) return;
    if (!this.isUnlocked(weapon.unlockedBy)) {
      EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: weapon.lockedMessage ?? 'Todavía no está desbloqueado' });
      return;
    }
    if (weapon.hook && this.grapple?.tryStart(now)) return;
    if (weapon.dodge) {
      this.#dodge(now, weapon);
      return;
    }
    if (weapon.seismic) {
      this.#seismic(now, weapon);
      return;
    }
    if (weapon.support) {
      // Aura de Manchis: la aplica GameScene (vida, compañero, estados).
      const swing = this.system.attack(`${this.pet.character.id}:secondary`, weapon.id, now);
      if (!swing) return;
      swing.released = true;
      if (this.support?.(now)) EventBus.emit(EVENTS.WEAPON_USED, { characterId: this.pet.character.id, weaponId: weapon.id });
      return;
    }
    if (this.#start(now, weapon, `${this.pet.character.id}:secondary`) && weapon.projectile?.marks) audioCue('trackerShot');
  }

  #start(now, weapon = this.weapon, slot = this.pet.character.id) {
    const swing = this.system.attack(slot, weapon.id, now);
    if (!swing) return false;
    this.swing = swing;
    this.facing = this.pet.movement.facing;
    swing.multiplier = 1;
    if (weapon.combo) {
      const hit = comboHit(this.combo, now, this.system.readyAt.get(slot) ?? now);
      this.combo = hit.combo;
      swing.multiplier = hit.multiplier;
      swing.comboStep = hit.step;
      if (hit.step > 0) audioCue('combo');
    }
    const counter = counterFactor(now, this.counterUntil);
    if (counter > 1) {
      swing.multiplier *= counter;
      swing.counter = true;
      this.counterUntil = 0;
      this.enemies?.playFx?.('parry', this.pet.x + this.facing * 12, this.pet.y - 10, { scale: 0.2 });
      audioCue('counter');
    }
    this.pet.animator.playPose('ability', weapon.windupMs + Math.max(weapon.activeMs, 80));
    EventBus.emit(EVENTS.WEAPON_USED, { characterId: this.pet.character.id, weaponId: weapon.id });
    this.#showIcon(weapon);
    return true;
  }

  #updateSwing(now) {
    const swing = this.swing;
    const weapon = swing.weapon;
    const phase = swing.phase(now);
    this.#placeIcon(weapon, phase, now);
    if (phase === 'active') {
      if (weapon.kind === 'melee') {
        if (!swing.fxShown) {
          swing.fxShown = true;
          this.#slashFx(weapon);
          // Tercer golpe del combo o contraataque: corte grande del paquete 08.
          if (swing.comboStep === 2 || swing.counter) {
            const r = this.hitboxRect(weapon);
            this.enemies?.playFx?.('comboSlash', r.centerX, r.centerY, { scale: 0.22 })?.setFlipX(this.facing < 0);
          }
        }
        if (weapon.seismic && !swing.seismicShown) {
          swing.seismicShown = true;
          this.#seismicFx(swing);
        }
        this.#meleeHits(swing);
      } else if (!swing.released) {
        swing.released = true;
        this.#fire(weapon);
      }
    }
    if (phase === 'done') {
      this.swing = null;
      this.icon.setVisible(false);
    }
  }

  /** Rectángulo de la hitbox en coordenadas de mundo. */
  hitboxRect(weapon = this.weapon, facing = this.facing ?? this.pet.movement.facing) {
    const { width, height, offsetX, offsetY } = weapon.hitbox;
    const cx = this.pet.x + facing * offsetX;
    const cy = this.pet.y + offsetY;
    return new Phaser.Geom.Rectangle(cx - width / 2, cy - height / 2, width, height);
  }

  #meleeHits(swing) {
    const weapon = swing.weapon;
    const rect = this.hitboxRect(weapon);
    // Sólo con ?debug=1: dibuja la hitbox del arma (nunca en producción).
    if (DEBUG_PHYSICS && !swing.debugShown) {
      swing.debugShown = true;
      const dbg = this.scene.add.rectangle(rect.centerX, rect.centerY, rect.width, rect.height).setStrokeStyle(1, 0xff3b3b).setDepth(DEPTH.PLAYER + 5);
      this.scene.time.delayedCall(weapon.activeMs, () => dbg.destroy());
    }
    (this.enemies?.enemies ?? []).forEach((enemy) => {
      if (!enemy.alive || !enemy.body?.enable) return;
      const b = enemy.body;
      if (!Phaser.Geom.Intersects.RectangleToRectangle(rect, new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height))) return;
      if (!swing.tryHit(enemy.enemyId ?? enemy)) return;
      this.#damage(enemy, weapon, this.pet.x, swing.multiplier);
    });
    if (weapon.breaksWalls) {
      this.level.solids.getChildren().forEach((block) => {
        if (!block.body?.enable || block.getData('kind') !== SOLID_KIND.BREAKABLE) return;
        if (!Phaser.Geom.Intersects.RectangleToRectangle(rect, block.getBounds())) return;
        if (swing.tryHit(block)) breakBlock(this.scene, block);
      });
    }
    // Cristales (nivel 10); el impacto descendente además quiebra el piso que pisa.
    this.smash(rect, weapon, (k) => swing.tryHit(k));
    if (swing.fromAbove) {
      const b = this.pet.body;
      this.smash(new Phaser.Geom.Rectangle(b.x - 6, b.bottom - 3, b.width + 12, 8), weapon, (k) => swing.tryHit(k), { fromAbove: true });
    }
  }

  // ─── Martillo sísmico de Alma (nivel 10) ──────────────────────────────

  /** En el piso: golpe con onda. En el aire: cae en picada y golpea al aterrizar. */
  #seismic(now, weapon) {
    if (this.dive || this.swing) return;
    const body = this.pet.body;
    const grounded = body.blocked.down || body.touching.down;
    if (grounded) {
      this.#start(now, weapon, `${this.pet.character.id}:secondary`);
      return;
    }
    if (!this.system.status(`${this.pet.character.id}:secondary`, weapon.id, now).ready) return;
    this.dive = { weapon };
    body.setVelocity(0, weapon.diveSpeed);
    this.pet.animator.playPose('ability', 400);
    audioCue('dive');
  }

  #updateDive(now) {
    const { weapon } = this.dive;
    const body = this.pet.body;
    if (body.blocked.down || body.touching.down) {
      this.dive = null;
      if (this.#start(now, weapon, `${this.pet.character.id}:secondary`)) this.swing.fromAbove = true;
      return;
    }
    body.setVelocityX(0);
    if (body.velocity.y < weapon.diveSpeed) body.setVelocityY(weapon.diveSpeed);
  }

  #seismicFx(swing) {
    const x = this.pet.x;
    const y = this.pet.body.bottom;
    this.scene.cameras.main.shake(swing.fromAbove ? 220 : 160, swing.fromAbove ? 0.01 : 0.007);
    this.enemies?.playFx?.(swing.fromAbove ? 'hammerImpact' : 'seismicWave', x, y + 2, { scale: 0.32, originY: 1 });
    burst(this.scene, x, y - 2, 0xc8b0ff, 14);
    audioCue('seismic');
  }

  /** Aplica el daño; un enemigo blindado puede rechazarlo (devuelve false). */
  #damage(enemy, weapon, fromX, multiplier = 1) {
    // Marca del rastreador: se aplica aunque el golpe rebote (no cambia la invulnerabilidad).
    if (weapon.projectile?.marks && enemy.alive && applyMark(enemy, this.scene.time.now)) this.#markFx(enemy);
    const armorBreakMs = weapon.armorBreak && this.isUnlocked(weapon.armorBreak) ? weapon.armorBreakMs : 0;
    const landed = enemy.hit(weapon.damage * multiplier, { grace: WEAPON_HIT_GRACE_MS, fromX, source: 'weapon', armorBreakMs });
    if (landed) {
      burst(this.scene, enemy.x, enemy.y - 8, weapon.color, 6);
      if (enemy.alive && !enemy.isBoss && enemy.body?.enable && weapon.knockback) {
        const dir = Math.sign(enemy.x - fromX) || this.facing || 1;
        enemy.body.setVelocityX(dir * weapon.knockback);
      }
    } else {
      // Rebote metálico: sin daño (blindaje, defensa o fuera de ventana).
      burst(this.scene, enemy.x, enemy.y - 8, 0xb8b8c8, 3);
    }
    return landed;
  }

  // ─── Esquiva de Lilo ──────────────────────────────────────────────────

  #dodge(now, weapon) {
    const swing = this.system.attack(`${this.pet.character.id}:secondary`, weapon.id, now);
    if (!swing) return;
    swing.released = true; // no tiene fase activa: no bloquea el arma principal
    const { invulnerableMs, speed } = LILO_COMBAT.dodge;
    const dir = this.pet.movement.facing || 1;
    this.dodgeUntil = now + invulnerableMs;
    this.pet.invulnerableUntil = Math.max(this.pet.invulnerableUntil, now + invulnerableMs);
    if (!this.pet.movement.override) this.pet.body.setVelocityX(dir * speed);
    this.pet.animator.playPose('ability', invulnerableMs);
    this.enemies?.playFx?.('dashTrail', this.pet.x - dir * 6, this.pet.y - 8, { scale: 0.2 })?.setFlipX(dir < 0);
    audioCue('dodge');
    EventBus.emit(EVENTS.WEAPON_USED, { characterId: this.pet.character.id, weaponId: weapon.id });
  }

  /** ¿La mascota está esquivando? (un golpe ahora es una esquiva perfecta). */
  isDodging(now = this.scene.time.now) {
    return now < this.dodgeUntil;
  }

  /** Esquiva perfecta: deja listo el contraataque. */
  perfectDodge(now = this.scene.time.now) {
    if (!this.isDodging(now) || this.counterUntil > now) return false;
    this.counterUntil = now + LILO_COMBAT.counter.windowMs;
    this.enemies?.playFx?.('parry', this.pet.x, this.pet.y - 10, { scale: 0.22 });
    audioCue('perfectDodge');
    EventBus.emit(EVENTS.ABILITY_FEEDBACK, { message: '¡Esquiva perfecta! Contraataque listo' });
    return true;
  }

  // ─── Proyectiles ──────────────────────────────────────────────────────

  #fire(weapon) {
    const def = weapon.projectile;
    const dir = this.facing || 1;
    const x = this.pet.x + dir * 8;
    const y = this.pet.y - 9;
    const shot = this.shots.get(x, y);
    if (!shot) return null;
    this.scene.tweens.killTweensOf(shot);
    shot.enableBody(true, x, y, true, true);
    const ownArt = def.atlas && this.scene.textures.exists(def.atlas) && this.scene.textures.get(def.atlas).has(def.art);
    const useArt = this.hasArt && weapon.kind === 'boomerang';
    if (ownArt) {
      shot.setTexture(def.atlas, def.art);
      shot.setScale(def.displayHeight / shot.frame.height);
    } else if (useArt) {
      shot.setTexture(ATLASES.L3_OBJECTS.key, weapon.art);
      shot.setScale(def.size / shot.frame.height * 1.4);
    } else {
      shot.setTexture(`weapon-shot-${def.id}`).setScale(1);
    }
    shot.setDepth(DEPTH.PLAYER + 1).setAlpha(1).setFlipX(dir < 0).setAngle(0);
    shot.body.setAllowGravity(false);
    shot.body.setSize(def.size / shot.scaleX, def.size / shot.scaleY, true);
    shot.setVelocity(dir * def.speed, 0);
    shot.setData({
      weapon, spawnedAt: this.scene.time.now, expires: this.scene.time.now + def.lifeMs,
      baseY: y, dir, returning: false, hits: new Set(),
    });
    if (weapon.kind === 'boomerang') this.scene.tweens.add({ targets: shot, angle: dir * 360, duration: 320, repeat: -1 });
    return shot;
  }

  #updateShots(now) {
    this.shots.getChildren().forEach((shot) => {
      if (!shot.active) return;
      const { weapon, expires, spawnedAt, baseY, dir } = shot.data.values;
      const def = weapon.projectile;
      if (now > expires) {
        this.#popShot(shot);
        return;
      }
      if ((def.energizes && this.energize(shot.x, shot.y)) || (def.pulls && this.energize(shot.x, shot.y, 'pulley'))) {
        if (def.pulls) audioCue('pulley');
        this.#popShot(shot);
        return;
      }
      if (def.wave) shot.y = baseY + Math.sin((now - spawnedAt) / 90) * def.wave * 0.3;
      if (weapon.kind === 'boomerang' && now - spawnedAt > def.returnAfterMs) {
        // Vuelve hacia la mascota; al alcanzarla se recoge.
        shot.setData('returning', true);
        const angle = Phaser.Math.Angle.Between(shot.x, shot.y, this.pet.x, this.pet.y - 9);
        shot.setVelocity(Math.cos(angle) * def.speed, Math.sin(angle) * def.speed);
        if (Phaser.Math.Distance.Between(shot.x, shot.y, this.pet.x, this.pet.y - 9) < 10) this.#popShot(shot, false);
      } else if (!def.wave) {
        shot.setVelocityY(0);
        shot.setVelocityX(dir * def.speed);
      }
    });
  }

  #onShotHit(shot, enemy) {
    if (!shot.active || !enemy.alive) return;
    const { weapon, hits } = shot.data.values;
    const key = enemy.enemyId ?? enemy;
    if (hits.has(key)) return;
    hits.add(key);
    this.#damage(enemy, weapon, shot.x - Math.sign(shot.body.velocity.x || 1) * 10);
    if (!weapon.projectile.pierce) this.#popShot(shot);
  }

  #onShotWall(shot) {
    const { weapon } = shot.data.values;
    // El escudo rebota y vuelve en vez de romperse.
    if (weapon.kind === 'boomerang') {
      shot.setData('spawnedAt', this.scene.time.now - weapon.projectile.returnAfterMs);
      return;
    }
    this.#popShot(shot);
  }

  #popShot(shot, withFx = true) {
    if (!shot.active) return;
    if (withFx) burst(this.scene, shot.x, shot.y, shot.data.values.weapon.color, 4);
    this.scene.tweens.killTweensOf(shot);
    shot.disableBody(true, true);
  }

  /** Proyectiles del jugador activos (depuración / pruebas en navegador). */
  get activeShots() {
    return this.shots.getChildren().filter((s) => s.active);
  }

  // ─── Visual ───────────────────────────────────────────────────────────

  /** Marca visible sobre el enemigo mientras dura (efecto `mark` del paquete 07). */
  #markFx(enemy) {
    audioCue('mark');
    const ms = enemy.markedUntil - this.scene.time.now;
    const fx = this.enemies?.playFx?.('mark', enemy.x, enemy.y - (enemy.displayHeight ?? 16) - 4, { scale: 0.22, ms });
    if (fx) {
      const follow = () => { if (fx.active && enemy.active) fx.setPosition(enemy.x, enemy.body ? enemy.body.top - 6 : enemy.y - 20); };
      this.scene.events.on('postupdate', follow);
      this.scene.time.delayedCall(ms, () => this.scene.events.off('postupdate', follow));
    } else {
      enemy.setTint?.(0x9ffcff);
    }
  }

  #showIcon(weapon) {
    if (this.hasArt && this.scene.textures.get(ATLASES.L3_OBJECTS.key).has(weapon.art)) {
      this.icon.setTexture(ATLASES.L3_OBJECTS.key, weapon.art);
      this.icon.setScale(WEAPON_HEIGHT / this.icon.frame.height);
    } else {
      this.icon.setTexture('weapon-fallback').setScale(1).setTint(weapon.color);
    }
    this.icon.setVisible(true).setAlpha(1).setFlipX(this.facing < 0);
  }

  /** Balanceo: atrás en la preparación, barrido en la fase activa, quieto al recuperar. */
  #placeIcon(weapon, phase, now) {
    const dir = this.facing || 1;
    const swing = this.swing;
    let angle = 0;
    if (weapon.kind === 'melee') {
      const t = phase === 'windup'
        ? (now - swing.startedAt) / Math.max(1, weapon.windupMs)
        : phase === 'active' ? (now - swing.activeFrom) / Math.max(1, weapon.activeMs) : 1;
      angle = phase === 'windup' ? -60 * t : -60 + 150 * Math.min(1, phase === 'active' ? t : 1);
    } else {
      angle = phase === 'windup' ? -10 : 0;
    }
    this.icon.setPosition(this.pet.x + dir * 9, this.pet.y - 9);
    this.icon.setAngle(dir * angle);
    this.icon.setAlpha(phase === 'recover' ? 0.6 : 1);
  }

  #slashFx(weapon) {
    const rect = this.hitboxRect(weapon);
    const dir = this.facing || 1;
    let fx;
    if (this.hasArt && this.scene.textures.get(ATLASES.L3_OBJECTS.key).has(weapon.fx)) {
      fx = this.scene.add.image(rect.centerX, rect.centerY, ATLASES.L3_OBJECTS.key, weapon.fx);
      fx.setScale((FX_HEIGHT / fx.frame.height) * (weapon.hitbox.height / 20));
    } else {
      fx = this.scene.add.image(rect.centerX, rect.centerY, 'weapon-slash-fallback').setTint(weapon.color);
    }
    fx.setDepth(DEPTH.PLAYER + 2).setFlipX(dir < 0).setAlpha(0.95);
    this.scene.tweens.add({
      targets: fx, alpha: 0, scale: fx.scale * 1.15, duration: Math.max(140, weapon.activeMs + 60),
      onComplete: () => fx.destroy(),
    });
  }

  /** Texturas de respaldo (sin atlas) y de proyectiles. */
  #ensureTextures() {
    const make = (key, w, h, draw) => {
      if (this.scene.textures.exists(key)) return;
      const g = this.scene.make.graphics({ x: 0, y: 0 }, false);
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
      this.scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    };
    make('weapon-fallback', 4, 14, (g) => g.fillStyle(0xffffff).fillRect(1, 0, 2, 14).fillRect(0, 10, 4, 2));
    make('weapon-slash-fallback', 20, 20, (g) => g.lineStyle(2, 0xffffff).beginPath().arc(4, 10, 12, -1.2, 1.2).strokePath());
    [...Object.values(WEAPONS), ...Object.values(SECONDARY_WEAPONS)].forEach((w) => {
      const def = w.projectile;
      if (!def) return;
      const key = `weapon-shot-${def.id}`;
      if (def.length) {
        make(key, def.length, 3, (g) => g.fillStyle(0x3a2a18).fillRect(0, 0, def.length, 3).fillStyle(def.color).fillRect(0, 1, def.length - 2, 1).fillStyle(0xffffff).fillRect(def.length - 3, 0, 3, 3));
      } else {
        const s = def.size;
        make(key, s, s, (g) => g.fillStyle(0x1a1020).fillCircle(s / 2, s / 2, s / 2).fillStyle(def.color).fillCircle(s / 2, s / 2, s / 2 - 1).fillStyle(0xffffff, 0.7).fillCircle(s / 2 - 1, s / 2 - 1, 1));
      }
    });
  }
}
