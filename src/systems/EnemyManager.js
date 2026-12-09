import { DEPTH } from '../core/constants.js';
import { ensureEnemyAnimations } from '../entities/enemies/Enemy.js';
import { createEnemy, createBoss } from '../factories/EnemyFactory.js';
import ProjectileFactory from '../factories/ProjectileFactory.js';
import { ATLASES, ART_SCALE, FX_ANIMATIONS } from '../data/art/artAssets.js';
import { fxAnimKey } from '../core/AnimationRegistry.js';
import { burst } from '../factories/EffectFactory.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { contactHurts, isStunned } from './meleeRules.js';
import { audioCue } from '../core/audioCue.js';

/** Rebote al pisar un enemigo (px/s hacia arriba). */
const STOMP_BOUNCE = 300;
/** Tolerancia para considerar que el jugador cae "desde arriba" (px). */
const STOMP_TOLERANCE = 7;

/** Alto de las raíces de la Flor (px lógicos): bajas, se saltan. */
const ROOT_HEIGHT = 14;
/** Alto del dibujo de las raíces (un poco más alto que su zona de daño: se ve antes de tocarla). */
const ROOT_VISUAL_HEIGHT = 20;
const ROOT_FRAMES = ['root_0', 'root_1', 'root_2', 'root_3', 'root_4', 'root_5'];

/**
 * Actualiza enemigos, jefes y proyectiles de un nivel, y resuelve el
 * contacto con la mascota:
 *  - cae encima de un enemigo pisable → lo golpea y rebota
 *  - Impulso (Lilo) / Embestida (Alma) en curso → lo golpea (Embestida: 2)
 *  - cualquier otro contacto con un enemigo dañino → daño al jugador
 *
 * Datos de nivel (tiles): enemies: [{ id, type, rank, x, y, range: [minX, maxX] }]
 *                         boss:    { id, type, x, y, arena: [minX, maxX] }
 * La creación se delega en factories/EnemyFactory (enemigos y jefes) y
 * factories/ProjectileFactory (proyectiles reciclados con Object Pool).
 * Peligros temporales (raíces de la Flor): zonas que dañan mientras duran.
 * Comunica hechos por callbacks: onDefeated(enemy), onPlayerHit(source),
 * onBossHurt(boss), onBossPhase(boss, phaseId).
 */
export default class EnemyManager {
  constructor(scene, { level, levelData, difficulty, defeatedIds = new Set(), callbacks = {} }) {
    this.scene = scene;
    this.level = level;
    this.difficulty = difficulty;
    this.callbacks = callbacks;
    this.group = scene.physics.add.group({ allowGravity: true });
    this.shots = new ProjectileFactory(scene);
    this.projectiles = this.shots.group;
    this.hazards = scene.physics.add.staticGroup();
    ensureEnemyAnimations(scene);

    (levelData.enemies ?? []).forEach((spec) => {
      if (defeatedIds.has(spec.id)) return;
      this.#spawnEnemy(spec);
    });
    this.boss = levelData.boss && !defeatedIds.has(levelData.boss.id) ? this.#spawnBoss(levelData.boss) : null;

    scene.physics.add.collider(this.group, level.solids, null, (enemy, block) => block.body.enable);
    scene.physics.add.collider(this.projectiles, level.solids, (p) => this.shots.pop(p), (p, block) => p.active && block.body.enable);
  }

  /** Conecta el contacto con la mascota (llamar tras crearla). */
  bindPet(pet) {
    this.pet = pet;
    this.scene.physics.add.overlap(pet, this.group, (p, enemy) => this.#onContact(enemy));
    this.scene.physics.add.overlap(pet, this.projectiles, (p, projectile) => {
      if (!projectile.active || projectile.getData('reflected')) return;
      if (this.#guarded(projectile)) return;
      this.shots.pop(projectile);
      this.callbacks.onPlayerHit?.(projectile);
    });
    // Proyectiles reflejados por el escudo de Paloma: dañan una vez al primer enemigo.
    this.scene.physics.add.overlap(this.projectiles, this.group, (projectile, enemy) => {
      if (!projectile.active || !projectile.getData('reflected') || !enemy.alive) return;
      enemy.hit(1, { fromX: projectile.x });
      this.shots.pop(projectile);
    });
    this.scene.physics.add.overlap(pet, this.hazards, (p, zone) => {
      if (zone.getData('armed')) this.callbacks.onPlayerHit?.(zone);
    });
  }

  get enemies() {
    return this.group.getChildren();
  }

  /**
   * Escudo de viento (`pet.guard`, habilidad de Paloma): bloquea lo que llega
   * de frente; en la ventana inicial refleja UN proyectil (sin cadenas: uno
   * reflejado ya no vuelve a reflejarse ni daña a la mascota).
   */
  #guarded(projectile) {
    const guard = this.pet?.guard;
    const now = this.scene.time.now;
    if (!guard || now >= guard.until) return false;
    const side = Math.sign(projectile.x - this.pet.x) || guard.facing;
    if (side !== guard.facing) return false;
    if (now < guard.reflectUntil && !guard.reflected) {
      guard.reflected = true;
      audioCue('shieldReflect');
      const v = projectile.body.velocity;
      projectile.setVelocity(-v.x || guard.facing * 160, -v.y);
      projectile.setData({ reflected: true, expires: now + 1500 }).setTint(0x9ffcff);
      burst(this.scene, projectile.x, projectile.y, 0x9ffcff, 10);
      if (this.scene.anims.exists(fxAnimKey('reflect')) && this.scene.textures.exists(ATLASES.L5_OBJECTS.key)) {
        const fx = this.scene.add.sprite(this.pet.x + guard.facing * 10, this.pet.y - 10, ATLASES.L5_OBJECTS.key, 'reflect_0')
          .setScale(ART_SCALE * 0.6).setFlipX(guard.facing < 0).setDepth(DEPTH.PLAYER + 2);
        fx.play(fxAnimKey('reflect')).once('animationcomplete', () => fx.destroy());
      }
    } else {
      this.shots.pop(projectile);
      audioCue('shieldBlock');
      burst(this.scene, projectile.x, projectile.y, 0xbff4ff, 6);
    }
    return true;
  }

  #spawnEnemy(spec) {
    const enemy = createEnemy(this.scene, spec, { difficulty: this.difficulty, manager: this });
    this.group.add(enemy);
    enemy.body.setAllowGravity(enemy.config.gravity);
    return enemy;
  }

  #spawnBoss(spec) {
    const boss = createBoss(this.scene, spec, { difficulty: this.difficulty, manager: this });
    this.group.add(boss);
    boss.body.setAllowGravity(true);
    return boss;
  }

  update(delta) {
    const dt = Math.min(delta, 50) / 1000;
    const target = this.pet && this.pet.active ? { x: this.pet.x, y: this.pet.y - 6 } : null;
    this.enemies.forEach((enemy) => enemy.tick({ target, dt }));
    this.#applyWind(dt);
    this.shots.update(this.scene.time.now);
  }

  // ─── Combate ──────────────────────────────────────────────────────────

  #onContact(enemy) {
    if (!enemy.alive || !enemy.body.enable) return;
    const pet = this.pet;
    const burstAbility = pet.movement.override;
    if (burstAbility?.running && burstAbility.contactDamage) {
      // Una ráfaga golpea una vez a cada enemigo y lo atraviesa sin recibir daño.
      if (burstAbility.hits?.has(enemy)) return;
      if (enemy.vulnerable) {
        burstAbility.hits?.add(enemy);
        enemy.hit(burstAbility.contactDamage);
        return;
      }
    }
    const body = pet.body;
    const fromAbove = body.velocity.y > 0 && body.bottom <= enemy.body.top + STOMP_TOLERANCE;
    if (fromAbove && enemy.stompable) {
      if (enemy.hit(1)) {
        body.setVelocityY(-STOMP_BOUNCE);
        burst(this.scene, enemy.x, enemy.body.top, 0xfff1b8, 8);
      }
      return;
    }
    // Roce (systems/meleeRules.js): daña sólo si la hurtbox recortada del enemigo
    // toca a la mascota y no está aturdido por un golpe que acaba de recibir.
    if (!enemy.harmful || isStunned(enemy, this.scene.time.now)) return;
    if (!contactHurts(body, enemy.body)) return;
    this.callbacks.onPlayerHit?.(enemy);
  }

  // ─── Avisos para entidades ────────────────────────────────────────────

  onEnemyDefeated(enemy) {
    burst(this.scene, enemy.x, enemy.y - 6, enemy.isBoss ? 0xffd84a : 0xc8f08f, enemy.isBoss ? 24 : 12);
    // Efecto de derrota del jefe por datos (p. ej. purificación del Guardián de las Raíces).
    this.playFx(enemy.type?.defeatFx, enemy.x, enemy.y - 24, { scale: 0.8 });
    this.callbacks.onDefeated?.(enemy);
  }

  /**
   * Efecto animado por datos (`FX_ANIMATIONS`). Sin arte cargado no hace nada.
   * Los que no terminan solos (repeat -1) se quitan a los `ms`.
   */
  playFx(fxId, x, y, { scale = 0.5, ms = 0, originY = 0.5 } = {}) {
    const fx = fxId && FX_ANIMATIONS[fxId];
    if (!fx || !this.scene.anims.exists(fxAnimKey(fxId))) return null;
    const s = this.scene.add.sprite(x, y, fx.atlas, `${fx.prefix}0`).setOrigin(0.5, originY)
      .setScale(ART_SCALE * scale).setDepth(DEPTH.PLAYER + 2);
    s.play(fxAnimKey(fxId));
    if (ms > 0) this.scene.time.delayedCall(ms, () => s.destroy());
    else s.once('animationcomplete', () => s.destroy());
    return s;
  }

  onBossHurt(boss) {
    this.callbacks.onBossHurt?.(boss);
  }

  bossPhase(boss, phaseId) {
    this.callbacks.onBossPhase?.(boss, phaseId);
  }

  /** Signo "!" sobre un enemigo durante su aviso de ataque. */
  alertMark(enemy, ms) {
    const mark = this.scene.add.text(enemy.x, enemy.body.top - 4, '!', { ...TEXT_STYLES.hud, color: '#ff6a4a' })
      .setOrigin(0.5, 1).setDepth(DEPTH.PLAYER + 3);
    const follow = () => mark.active && enemy.active && mark.setPosition(enemy.x, enemy.body.top - 4);
    this.scene.events.on('postupdate', follow);
    this.scene.time.delayedCall(Math.max(150, ms), () => {
      this.scene.events.off('postupdate', follow);
      mark.destroy();
    });
  }

  dust(x, y) {
    burst(this.scene, x, y - 2, 0xb08a5a, 8);
  }

  /** Tierra que salta del suelo durante `ms` (aviso de topo o de raíces). */
  rumble(source, ms = 540) {
    const x = source.x;
    const y = source.body?.bottom ?? source.y;
    const n = Math.max(3, Math.floor(ms / 90));
    for (let i = 0; i < n; i++) {
      this.scene.time.delayedCall(i * 90, () => source.active !== false
        && burst(this.scene, x + (Math.random() - 0.5) * 18, y - 2, 0x8a6038, 3));
    }
  }

  // ─── Peligros temporales ──────────────────────────────────────────────

  /** Raíces que brotan del suelo en [x - w/2, x + w/2] durante `ms`. */
  /** `fx`: efecto animado en lugar de la enredadera (coral de Krakor). */
  spawnRoots({ x, w, groundY, ms, fx = null }) {
    const zone = this.scene.add.zone(x, groundY - ROOT_HEIGHT / 2, w - 4, ROOT_HEIGHT);
    this.hazards.add(zone);
    zone.setData('armed', true);
    const visuals = [];
    const hasArt = this.scene.textures.exists(ATLASES.L2_OBJECTS.key);
    const fxSprite = fx ? this.playFx(fx, x, groundY + 1, { originY: 1, scale: 0.5, ms }) : null;
    if (fxSprite) {
      visuals.push(fxSprite);
    } else if (hasArt) {
      const vine = this.scene.add.image(x, groundY + 1, ATLASES.L2_OBJECTS.key, ROOT_FRAMES[0])
        .setOrigin(0.5, 1).setDepth(DEPTH.PLAYER + 1);
      // Alto fijo y legible (≈ 20 px lógicos) aunque el cuadro de crecimiento sea chico.
      const fit = () => vine.setScale((w * 1.05) / vine.frame.width, ROOT_VISUAL_HEIGHT / vine.frame.height);
      fit();
      visuals.push(vine);
      // Crece cuadro a cuadro (root_0 → root_5) y se retrae al final.
      ROOT_FRAMES.forEach((f, i) => this.scene.time.delayedCall(i * 45, () => vine.active && (vine.setFrame(f), fit())));
      this.scene.time.delayedCall(Math.max(0, ms - 200), () => {
        [...ROOT_FRAMES].reverse().forEach((f, i) => this.scene.time.delayedCall(i * 35, () => vine.active && (vine.setFrame(f), fit())));
      });
    } else {
      visuals.push(this.scene.add.rectangle(x, groundY - ROOT_HEIGHT / 2, w, ROOT_HEIGHT, 0x5a8a2a).setDepth(DEPTH.PLAYER + 1));
    }
    burst(this.scene, x, groundY - 3, fx ? 0x7fe8ff : 0x6fae3a, 8);
    const remove = () => {
      zone.setData('armed', false);
      zone.destroy();
      visuals.forEach((v) => v.destroy());
    };
    zone.setData('remove', remove);
    this.scene.time.delayedCall(ms, () => zone.active && remove());
    return zone;
  }

  clearHazards() {
    [...this.hazards.getChildren()].forEach((z) => z.getData('remove')?.());
  }

  clearProjectiles() {
    this.shots.popAll();
  }

  /**
   * Onda de choque al aterrizar (Espantapájaros): franja baja que daña
   * durante `ms` a ambos lados del impacto. Se esquiva saltando.
   */
  spawnShockwave({ x, w, groundY, ms, fx = null }) {
    this.playFx(fx, x, groundY, { originY: 1, scale: 0.6 });
    [-1, 1].forEach((dir) => {
      const cx = x + dir * (w / 2 + 6);
      const zone = this.scene.add.zone(cx, groundY - 5, w, 10);
      this.hazards.add(zone);
      zone.setData('armed', true);
      const dust = this.scene.add.rectangle(cx, groundY - 3, w, 6, 0xd9b26a, 0.7).setDepth(DEPTH.PLAYER + 1);
      this.scene.tweens.add({ targets: dust, scaleX: 1.3, alpha: 0, duration: ms });
      for (let i = 0; i < 3; i++) burst(this.scene, cx + dir * i * 10, groundY - 3, 0xb08a5a, 3);
      const remove = () => {
        zone.setData('armed', false);
        zone.destroy();
        dust.destroy();
      };
      zone.setData('remove', remove);
      this.scene.time.delayedCall(ms, () => zone.active && remove());
    });
  }

  /**
   * Haz de energía horizontal (Leviathor, fase 4): franja de `h` px centrada
   * en `y`, de `x0` a `x1`, que daña durante `ms`. Quien queda en el suelo o
   * sobre una plataforma no lo toca; saltar adentro sí.
   */
  spawnBeam({ x0, x1, y, h, ms, fx = null }) {
    const w = x1 - x0;
    const zone = this.scene.add.zone(x0 + w / 2, y, w, h);
    this.hazards.add(zone);
    zone.setData('armed', true);
    const glow = this.scene.add.rectangle(x0 + w / 2, y, w, h, 0xfff1b0, 0.55).setDepth(DEPTH.PLAYER + 1);
    const core = this.scene.add.rectangle(x0 + w / 2, y, w, Math.max(2, h / 4), 0xffffff, 0.9).setDepth(DEPTH.PLAYER + 1);
    const visuals = [glow, core];
    for (let x = x0 + 24; x < x1; x += 72) {
      const s = this.playFx(fx, x, y, { scale: 0.3, ms });
      if (s) visuals.push(s);
    }
    this.scene.tweens.add({ targets: glow, alpha: 0.25, duration: 90, yoyo: true, repeat: -1 });
    const remove = () => {
      zone.setData('armed', false);
      zone.destroy();
      visuals.forEach((v) => v.destroy());
    };
    zone.setData('remove', remove);
    this.scene.time.delayedCall(ms, () => zone.active && remove());
    return zone;
  }

  /** Ráfaga de viento: empuja a la mascota en `dir` durante `ms` (no daña). */
  wind(dir, force, ms) {
    this.windUntil = this.scene.time.now + ms;
    this.windForce = dir * force;
  }

  #applyWind(dt) {
    if (!this.pet?.body || !(this.scene.time.now < (this.windUntil ?? 0))) return;
    // El escudo de viento de Paloma, de cara a la ráfaga, la corta.
    const guard = this.pet.guard;
    if (guard && this.scene.time.now < guard.until && guard.facing === -Math.sign(this.windForce)) return;
    const v = this.pet.body.velocity;
    v.x = Math.max(-260, Math.min(260, v.x + this.windForce * dt));
  }

  /** Invoca un enemigo (jefe). Devuelve la entidad; muere con su invocador. */
  summon(spec) {
    const enemy = this.#spawnEnemy(spec);
    enemy.summoned = true;
    return enemy;
  }

  /** Invocaciones vivas. */
  get summons() {
    return this.enemies.filter((e) => e.summoned && e.alive);
  }

  /** Retira las invocaciones (al vencer al jefe). */
  dismissSummons() {
    this.summons.forEach((e) => e.defeat());
  }

  /** Estrellitas de "aturdido" (ventana para pisarlo). */
  dazed(enemy, ms) {
    const stars = this.scene.add.text(enemy.x, enemy.body.top - 2, '✦ ✦', { ...TEXT_STYLES.small, color: '#ffe6a8' })
      .setOrigin(0.5, 1).setDepth(DEPTH.PLAYER + 3);
    this.scene.tweens.add({ targets: stars, angle: { from: -10, to: 10 }, duration: 200, yoyo: true, repeat: -1 });
    this.scene.time.delayedCall(ms, () => stars.destroy());
  }

  // ─── Proyectiles ──────────────────────────────────────────────────────

  spawnProjectile(kind, x, y, vx, vy) {
    return this.shots.spawn(kind, x, y, vx, vy);
  }

  destroy() {
    this.callbacks = {};
  }

  /** ¿El jefe sigue vivo y peleando? (para el HUD). */
  get bossAlive() {
    return !!this.boss?.alive;
  }
}
