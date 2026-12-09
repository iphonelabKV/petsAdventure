import { TILE_SIZE, DEPTH } from '../core/constants.js';
import { TILE_ART, ATLASES, ART_SCALE, FX_ANIMATIONS, LEVEL_THEMES, hasArt, addArtImage, objectArt } from '../data/art/artAssets.js';
import { fxAnimKey } from '../core/AnimationRegistry.js';
import { SOLID_KIND, setGateOpen } from './LevelBuilder.js';
import { burst } from '../factories/EffectFactory.js';
import { TEXT_STYLES } from '../ui/textStyles.js';
import { audioCue } from '../core/audioCue.js';

/** Distancia (px) a la que se puede usar una palanca con E. */
const LEVER_REACH = 22;
/** Margen para no cerrar una reja encima de la mascota. */
const GATE_CLEARANCE = 4;
/** Pausa entre avisos de "puerta cerrada". */
const DOOR_HINT_COOLDOWN_MS = 2500;

/**
 * Mecanismos interactivos que cualquier mascota puede usar (nunca dependen
 * de una mascota concreta, así no hay bloqueos por elegir mal):
 *
 *  - Palanca (E): pone en marcha plataformas móviles. Queda activada.
 *      levers: [{ id, x, y, movers: [moverId], mission: true }]
 *    Con `group` y `gates`: cuando TODAS las palancas del grupo están
 *    activadas se abren esas rejas (p. ej. las 3 runas del santuario).
 *  - Plataforma móvil: va y viene entre su origen y `to`.
 *      movers: [{ id, x, y, w, to: { x?, y? }, speed, pauseMs, startsActive, style, art }]
 *    `style`: textura del tema; `art`: objeto del tema que viaja encima (vagoneta).
 *  - Placa de presión: pisarla abre rejas por `openMs`. Al cruzar `latchX`
 *    (tile) la reja queda trabada abierta (para poder volver).
 *      plates: [{ id, x, y, gates: [gateId], openMs, latchX, mission: true }]
 *  - Ventilador: corriente de aire hacia arriba sobre su base (la mascota
 *    sube flotando). Se enciende con una palanca (`fans` en la palanca).
 *      fans: [{ id, x, y, w, h, force, maxRise, startsActive }]
 *  - Núcleo (E): necesita `needs.count` coleccionables de `needs.kind`
 *    (engranajes); al activarlo abre sus rejas para siempre.
 *      cores: [{ id, x, y, needs: { kind, count }, gates: [gateId], mission: true }]
 *  - Puerta final (doors en LevelBuilder): se abre al completar las
 *    misiones principales; tocarla cerrada avisa qué falta.
 *
 * Los ids activados se guardan en el intento (LevelRunState), así un
 * reinicio desde checkpoint conserva palancas y placas.
 */
export default class MechanismSystem {
  constructor(scene, { level, levelData, runState, callbacks = {} }) {
    this.levelData = levelData;
    this.scene = scene;
    this.level = level;
    this.run = runState;
    this.callbacks = callbacks;
    this.theme = levelData.artTheme ?? null;
    this.movers = new Map();
    this.moverGroup = scene.physics.add.group({ allowGravity: false, immovable: true });
    (levelData.movers ?? []).forEach((m) => this.#addMover(m));
    this.fans = new Map();
    (levelData.fans ?? []).forEach((f) => this.#addFan(f));
    this.levers = (levelData.levers ?? []).map((l) => this.#addLever(l));
    this.#openLeverGroups({ silent: true });
    this.cores = (levelData.cores ?? []).map((c) => this.#addCore(c));
    this.plates = (levelData.plates ?? []).map((p) => this.#addPlate(p));
    this.doorHintAt = -Infinity;
    this.doorsOpen = false;
  }

  bindPet(pet) {
    this.pet = pet;
    this.scene.physics.add.collider(pet, this.moverGroup);
  }

  // ─── Construcción ─────────────────────────────────────────────────────

  #addMover(m) {
    const themed = m.style && LEVEL_THEMES[this.theme]?.tiles?.[m.style];
    const texture = themed && hasArt(this.scene, themed) ? themed
      : hasArt(this.scene, TILE_ART['tile-wood']) ? TILE_ART['tile-wood'] : 'tile-wood';
    const ts = this.scene.add.tileSprite(m.x * TILE_SIZE, m.y * TILE_SIZE, m.w * TILE_SIZE, TILE_SIZE, texture)
      .setOrigin(0).setDepth(DEPTH.PLATFORMS);
    if (texture !== 'tile-wood') ts.setTileScale(ART_SCALE);
    this.moverGroup.add(ts);
    ts.body.setAllowGravity(false).setImmovable(true);
    ts.body.pushable = false;
    ts.setData({ kind: SOLID_KIND.MOVER });
    const from = { x: m.x * TILE_SIZE, y: m.y * TILE_SIZE };
    const to = { x: (m.to?.x ?? m.x) * TILE_SIZE, y: (m.to?.y ?? m.y) * TILE_SIZE };
    const mover = {
      def: m, sprite: ts, from, to, heading: to, pause: 0,
      active: Boolean(m.startsActive) || this.run.activated.has(m.id),
    };
    // Vagoneta (u otro objeto del tema) apoyada sobre la plataforma: sólo visual.
    const art = m.art && objectArt(this.scene, this.theme, m.art);
    if (art && hasArt(this.scene, art.atlas, art.frame)) {
      mover.art = addArtImage(this.scene, 0, 0, { ...art, origin: [0.5, 0] }).setDepth(DEPTH.PLATFORMS + 1);
    }
    // Rieles: guía visual del recorrido.
    const rail = this.scene.add.graphics().setDepth(DEPTH.DECOR_BACK + 1);
    rail.lineStyle(1, 0x3b2414, 0.6);
    const cx = (m.w * TILE_SIZE) / 2;
    rail.lineBetween(from.x + cx, from.y + 8, to.x + cx, to.y + 8);
    this.movers.set(m.id, mover);
  }

  #addLever(l) {
    const feet = { x: l.x * TILE_SIZE + TILE_SIZE / 2, y: (l.y + 1) * TILE_SIZE };
    // `art`: objeto del tema en lugar de la palanca (santuario de viento, cristal conductor).
    const art = (l.art && objectArt(this.scene, this.theme, l.art)) || objectArt(this.scene, this.theme, 'lever');
    const sprite = hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, feet.x, feet.y + 1, art)
      : this.scene.add.image(feet.x, feet.y, 'sign-post').setOrigin(0.5, 1);
    sprite.setDepth(DEPTH.DECOR);
    const prompt = this.scene.add.text(feet.x, feet.y - 26, 'E', { ...TEXT_STYLES.hud, backgroundColor: '#2b1a10cc', padding: { x: 3, y: 1 } })
      .setOrigin(0.5, 1).setDepth(DEPTH.UI - 1).setVisible(false);
    this.scene.tweens.add({ targets: prompt, y: prompt.y - 2, duration: 400, yoyo: true, repeat: -1 });
    const lever = { def: l, sprite, prompt, ...feet, on: false };
    if (l.art) sprite.setTint(0x6f6a90); // apagado hasta activarlo
    if (this.run.activated.has(l.id)) this.#setLever(lever, true, { silent: true });
    return lever;
  }

  #addFan(f) {
    const base = { x: (f.x + f.w / 2) * TILE_SIZE, y: (f.y + 1) * TILE_SIZE };
    const art = objectArt(this.scene, this.theme, 'fan');
    const sprite = art && hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, base.x, base.y + 1, art)
      : this.scene.add.rectangle(base.x, base.y, f.w * TILE_SIZE, 6, 0x8a7a5a).setOrigin(0.5, 1);
    sprite.setDepth(DEPTH.DECOR);
    // Zona de la corriente: desde la base hacia arriba `h` tiles.
    const zone = {
      left: f.x * TILE_SIZE, right: (f.x + f.w) * TILE_SIZE,
      top: (f.y + 1 - f.h) * TILE_SIZE, bottom: base.y,
    };
    const fan = { def: f, sprite, zone, ...base, active: Boolean(f.startsActive) || this.run.activated.has(f.id), puffAt: 0 };
    this.fans.set(f.id, fan);
    this.#fanLook(fan);
  }

  #fanLook(fan) {
    if (fan.spin) fan.spin.remove();
    fan.spin = null;
    fan.sprite.setAlpha(fan.active ? 1 : 0.75);
    if (fan.active && fan.sprite.setFlipX) {
      fan.spin = this.scene.time.addEvent({ delay: 90, loop: true, callback: () => fan.sprite.setFlipX(!fan.sprite.flipX) });
    }
  }

  #addCore(c) {
    const center = { x: c.x * TILE_SIZE + TILE_SIZE / 2, y: (c.y + 1) * TILE_SIZE - 12 };
    const art = objectArt(this.scene, this.theme, 'core');
    const sprite = art && hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, center.x, center.y, art)
      : this.scene.add.circle(center.x, center.y, 10, 0xb8c0c8).setStrokeStyle(2, 0x3b2414);
    sprite.setDepth(DEPTH.DECOR);
    const prompt = this.scene.add.text(center.x, center.y - 18, 'E', { ...TEXT_STYLES.hud, backgroundColor: '#2b1a10cc', padding: { x: 3, y: 1 } })
      .setOrigin(0.5, 1).setDepth(DEPTH.UI - 1).setVisible(false);
    const label = this.scene.add.text(center.x, center.y + 14, '', { ...TEXT_STYLES.small, fontSize: '8px' })
      .setOrigin(0.5, 0).setDepth(DEPTH.DECOR + 1);
    const core = { def: c, sprite, prompt, label, ...center, on: false, hintAt: -Infinity };
    if (this.run.activated.has(c.id)) this.#setCore(core, { silent: true });
    return core;
  }

  /** Coleccionables de un tipo ya juntados en el intento. */
  #countCollected(kind) {
    return (this.levelData.collectibles ?? []).filter((i) => i.kind === kind && this.run.collected.has(i.id)).length;
  }

  #addPlate(p) {
    const feet = { x: p.x * TILE_SIZE + TILE_SIZE / 2, y: (p.y + 1) * TILE_SIZE };
    const art = objectArt(this.scene, this.theme, 'plate');
    const sprite = hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, feet.x, feet.y + 1, art)
      : this.scene.add.rectangle(feet.x, feet.y, 14, 3, 0xd94a3a).setOrigin(0.5, 1);
    sprite.setDepth(DEPTH.DECOR);
    return {
      def: p, sprite, ...feet, pressed: false, openUntil: 0,
      latched: (p.gates ?? []).every((g) => this.run.activated.has(`latch:${g}`)),
      baseScaleY: sprite.scaleY,
    };
  }

  // ─── Actualización ────────────────────────────────────────────────────

  update(delta, input) {
    const dt = delta / 1000;
    this.movers.forEach((m) => {
      this.#carry(m);
      this.#updateMover(m, dt);
      m.art?.setPosition(m.sprite.x + m.sprite.width / 2, m.sprite.y - 2);
    });
    if (!this.pet) return;
    this.levers.forEach((l) => this.#updateLever(l, input));
    this.fans.forEach((f) => this.#updateFan(f, dt));
    this.cores.forEach((c) => this.#updateCore(c, input));
    this.plates.forEach((p) => this.#updatePlate(p));
    this.#checkDoorContact();
  }

  #updateMover(m, dt) {
    const body = m.sprite.body;
    if (!m.active) {
      body.setVelocity(0, 0);
      return;
    }
    if (m.pause > 0) {
      m.pause -= dt * 1000;
      body.setVelocity(0, 0);
      return;
    }
    const dx = m.heading.x - m.sprite.x;
    const dy = m.heading.y - m.sprite.y;
    // Nunca aplastar a la mascota: si baja y la tiene debajo, vuelve a subir.
    if (dy > 0 && this.#petBelow(m.sprite)) {
      m.heading = m.heading === m.to ? m.from : m.to;
      m.pause = 400;
      body.setVelocity(0, 0);
      return;
    }
    const d = Math.hypot(dx, dy);
    const speed = m.def.speed ?? 50;
    if (d <= speed * dt) {
      body.reset(m.heading.x, m.heading.y);
      m.heading = m.heading === m.to ? m.from : m.to;
      m.pause = m.def.pauseMs ?? 700;
      return;
    }
    body.setVelocity((dx / d) * speed, (dy / d) * speed);
  }

  /**
   * Quien está parado sobre una plataforma que se mueve de costado viaja con
   * ella (vagoneta de la mina): se le suma lo que la plataforma avanzó en el
   * último cuadro. Las que suben y bajan ya lo llevan por la colisión.
   */
  #carry(m) {
    const x = m.sprite.x;
    const dx = x - (m.lastX ?? x);
    m.lastX = x;
    if (!dx || !this.pet?.body) return;
    [this.pet, ...(this.riders ?? [])].forEach((r) => {
      const b = r?.body;
      if (!b) return;
      const onTop = Math.abs(b.bottom - m.sprite.y) <= 3 && b.right > x && b.left < x + m.sprite.width;
      if (onTop && (b.blocked.down || b.touching.down || b.velocity.y >= 0)) r.x += dx;
    });
  }

  /** Otros cuerpos que viajan sobre las plataformas (compañero autónomo). */
  addRider(sprite) {
    this.riders = [...(this.riders ?? []).filter((r) => r !== sprite), sprite];
  }

  /** ¿La mascota está justo debajo de la plataforma (a punto de quedar aplastada)? */
  #petBelow(sprite) {
    const p = this.pet?.body;
    if (!p) return false;
    const left = sprite.x;
    const right = sprite.x + sprite.width;
    const bottom = sprite.y + sprite.height;
    return p.right > left + 1 && p.left < right - 1 && p.top >= bottom - 3 && p.top <= bottom + 6;
  }

  #updateLever(lever, input) {
    const near = Math.abs(this.pet.x - lever.x) <= LEVER_REACH && Math.abs(this.pet.y - lever.y) <= 20;
    lever.prompt.setVisible(near && !lever.on);
    if (near && input.interactPressed && !lever.on) this.#setLever(lever, true);
  }

  #setLever(lever, on, { silent = false } = {}) {
    lever.on = on;
    if (lever.def.art) {
      if (on) lever.sprite.clearTint();
      // Brillo al encenderse: el del cristal conductor o el que pida la palanca (`glow`, FX_ANIMATIONS).
      const glowId = lever.def.conductor ? 'conductor' : lever.def.glow;
      const fx = glowId && FX_ANIMATIONS[glowId];
      if (on && fx && this.scene.anims.exists(fxAnimKey(glowId)) && !lever.glow) {
        const big = glowId !== 'conductor';
        lever.glow = this.scene.add.sprite(lever.x, lever.y - (big ? 12 : 14), fx.atlas, `${fx.prefix}0`)
          .setScale(ART_SCALE * (big ? 0.45 : 0.35)).setAlpha(0.85).setDepth(DEPTH.DECOR + 1).play(fxAnimKey(glowId));
      }
    } else {
      lever.sprite.setFlipX(on);
    }
    lever.prompt.setVisible(false);
    (lever.def.movers ?? []).forEach((id) => {
      const mover = this.movers.get(id);
      if (mover) mover.active = on;
    });
    (lever.def.fans ?? []).forEach((id) => {
      const fan = this.fans.get(id);
      if (fan) {
        fan.active = on;
        this.#fanLook(fan);
      }
    });
    if (silent) return;
    this.run.activated.add(lever.def.id);
    (lever.def.movers ?? []).forEach((id) => this.run.activated.add(id));
    (lever.def.fans ?? []).forEach((id) => this.run.activated.add(id));
    burst(this.scene, lever.x, lever.y - 10, 0xffd84a, 12);
    this.scene.cameras.main.shake(80, 0.002);
    audioCue(lever.def.cue ?? (lever.def.art === 'windShrine' ? 'windShrine' : (lever.def.conductor ? 'conductor' : 'lever')));
    this.callbacks.onActivated?.({ id: lever.def.id, kind: 'lever', mission: lever.def.mission !== false, target: lever.def.missionTarget, story: lever.def.story });
    this.#openLeverGroups({ silent: false });
  }

  /**
   * Energía a distancia (rayo eléctrico de Jumper): activa un cristal
   * conductor (`levers[].conductor`) tocado por el disparo. Devuelve true si
   * activó alguno. Siempre hay alternativa: el mismo cristal se usa con E.
   */
  energize(x, y, flag = 'conductor') {
    // `flag`: 'conductor' (rayo de Jumper) o 'pulley' (flecha de tracción de Zulu).
    const lever = this.levers.find((l) => l.def[flag] && !l.on
      && Math.abs(l.x - x) <= 12 && y >= l.y - 30 && y <= l.y + 2);
    if (!lever) return false;
    this.#setLever(lever, true);
    return true;
  }

  /**
   * Grupos de palancas completos → abren sus rejas (una vez). Un grupo que se
   * completa ahora (no al restaurar) avisa con `onGroupComplete` (p. ej. los
   * interruptores de luz que aturden a Leviathor: `levers[].bossStun`).
   */
  #openLeverGroups({ silent }) {
    this.completedGroups ??= new Set();
    const groups = new Set(this.levers.map((l) => l.def.group).filter(Boolean));
    groups.forEach((group) => {
      const members = this.levers.filter((l) => l.def.group === group);
      if (!members.every((l) => l.on)) return;
      this.openGates(members.flatMap((l) => l.def.gates ?? []), { silent });
      if (this.completedGroups.has(group)) return;
      this.completedGroups.add(group);
      if (!silent) this.callbacks.onGroupComplete?.(group, members.map((l) => l.def));
    });
  }

  /** Abre rejas por id (palancas, o la arena al cambiar de fase el jefe). */
  openGates(ids, { silent = false } = {}) {
    ids.forEach((id) => {
      const gate = this.level.gates.get(id);
      if (!gate || gate.getData('open')) return;
      setGateOpen(this.scene, gate, true, { instant: silent });
      if (!silent) {
        audioCue('gate');
        this.scene.cameras.main.flash(180, 140, 240, 255);
        burst(this.scene, gate.x + gate.width / 2, gate.y + gate.height / 2, 0x8ef0ff, 18);
      }
    });
  }

  /** Corriente de aire: empuja hacia arriba hasta `maxRise` px/s. */
  #updateFan(fan, dt) {
    if (!fan.active) return;
    const now = this.scene.time.now;
    if (now > fan.puffAt) {
      fan.puffAt = now + 140;
      const x = fan.zone.left + Math.random() * (fan.zone.right - fan.zone.left);
      const puff = this.scene.add.rectangle(x, fan.zone.bottom - 6, 1, 5, 0xeaf6ff, 0.7).setDepth(DEPTH.DECOR + 1);
      this.scene.tweens.add({ targets: puff, y: fan.zone.top + 8, alpha: 0, duration: 900, onComplete: () => puff.destroy() });
    }
    const b = this.pet.body;
    const inside = b.right > fan.zone.left && b.left < fan.zone.right && b.bottom > fan.zone.top && b.top < fan.zone.bottom;
    if (!inside) return;
    const force = fan.def.force ?? 1900;
    const maxRise = fan.def.maxRise ?? 230;
    b.velocity.y = Math.max(-maxRise, b.velocity.y - force * dt);
  }

  #updateCore(core, input) {
    if (core.on) return;
    const near = Math.abs(this.pet.x - core.x) <= LEVER_REACH + 4 && Math.abs(this.pet.y - (core.y + 12)) <= 24;
    const need = core.def.needs ?? { kind: 'gear', count: 4 };
    const have = this.#countCollected(need.kind);
    core.label.setText(`${Math.min(have, need.count)}/${need.count}`);
    core.prompt.setVisible(near);
    if (!near || !input.interactPressed) return;
    if (have >= need.count) {
      this.#setCore(core);
    } else {
      this.scene.cameras.main.shake(60, 0.002);
      this.callbacks.onCoreBlocked?.({ have, need: need.count, kind: need.kind });
    }
  }

  #setCore(core, { silent = false } = {}) {
    core.on = true;
    core.prompt.setVisible(false);
    core.label.setText('');
    this.scene.tweens.add({ targets: core.sprite, angle: 360, duration: 1600, repeat: -1 });
    (core.def.gates ?? []).forEach((id) => {
      const gate = this.level.gates.get(id);
      if (gate) setGateOpen(this.scene, gate, true, { instant: silent });
    });
    if (silent) return;
    this.run.activated.add(core.def.id);
    burst(this.scene, core.x, core.y, 0xb8f0ff, 22);
    this.scene.cameras.main.flash(160, 200, 240, 255);
    audioCue('core');
    this.callbacks.onActivated?.({ id: core.def.id, kind: 'core', mission: core.def.mission !== false });
  }

  #updatePlate(plate) {
    const body = this.pet.body;
    const onIt = this.pet.movement.onGround
      && Math.abs(this.pet.x - plate.x) <= 10
      && Math.abs(body.bottom - plate.y) <= 3;
    const now = this.scene.time.now;
    if (onIt) {
      if (!plate.pressed) this.#pressPlate(plate);
      plate.openUntil = now + (plate.def.openMs ?? 4000);
    } else if (plate.pressed) {
      plate.pressed = false;
      this.scene.tweens.add({ targets: plate.sprite, scaleY: plate.baseScaleY, duration: 120 });
    }
    // Trabar abierta al cruzar.
    if (!plate.latched && plate.def.latchX != null && this.pet.x > plate.def.latchX * TILE_SIZE) {
      plate.latched = true;
      plate.def.gates.forEach((g) => this.run.activated.add(`latch:${g}`));
    }
    this.#gates(plate).forEach((gate) => {
      if (plate.latched) {
        setGateOpen(this.scene, gate, true);
        gate.setAlpha(0.55);
        return;
      }
      const shouldOpen = now < plate.openUntil;
      if (shouldOpen) setGateOpen(this.scene, gate, true);
      else if (gate.getData('open') && !this.#petInside(gate)) setGateOpen(this.scene, gate, false);
      this.#timerLook(gate, plate.openUntil - now);
    });
  }

  #pressPlate(plate) {
    plate.pressed = true;
    this.scene.tweens.add({ targets: plate.sprite, scaleY: plate.baseScaleY * 0.55, duration: 80 });
    if (this.run.activated.has(plate.def.id)) return;
    this.run.activated.add(plate.def.id);
    burst(this.scene, plate.x, plate.y - 4, 0xff8a5a, 10);
    audioCue('plate');
    this.callbacks.onActivated?.({ id: plate.def.id, kind: 'plate', mission: plate.def.mission !== false });
  }

  /** Últimos 1,2 s de la reja abierta: parpadea para avisar que se cierra. */
  #timerLook(gate, remaining) {
    if (!gate.getData('open')) return;
    const warn = remaining > 0 && remaining < 1200;
    gate.setAlpha(warn && Math.floor(remaining / 120) % 2 ? 0.95 : 0.55);
  }

  #gates(plate) {
    return (plate.def.gates ?? []).map((id) => this.level.gates.get(id)).filter(Boolean);
  }

  #petInside(gate) {
    const b = this.pet.body;
    const gx = gate.x;
    const gw = gate.width;
    const gy = gate.y;
    const gh = gate.getData('fullHeight') ?? gate.height;
    return b.right > gx - GATE_CLEARANCE && b.left < gx + gw + GATE_CLEARANCE && b.bottom > gy && b.top < gy + gh;
  }

  // ─── Puerta final ─────────────────────────────────────────────────────

  /** Abre las puertas finales (misiones principales completas). */
  openDoors({ instant = false } = {}) {
    if (this.doorsOpen) return;
    this.doorsOpen = true;
    this.level.doors.forEach((door) => {
      setGateOpen(this.scene, door, true, { instant });
      const lock = door.getData('lock');
      if (instant) lock?.destroy();
      else {
        burst(this.scene, door.x + door.width / 2, door.y + door.height / 2, 0xffd84a, 20);
        this.scene.tweens.add({ targets: lock, y: lock.y - 20, alpha: 0, duration: 500, onComplete: () => lock.destroy() });
      }
    });
  }

  #checkDoorContact() {
    if (this.doorsOpen || !this.level.doors.size) return;
    const now = this.scene.time.now;
    if (now - this.doorHintAt < DOOR_HINT_COOLDOWN_MS) return;
    const touching = [...this.level.doors.values()].some((door) => {
      const b = this.pet.body;
      return b.right >= door.x - 2 && b.left <= door.x + door.width + 2 && b.bottom > door.y && b.top < door.y + door.height;
    });
    if (touching) {
      this.doorHintAt = now;
      this.callbacks.onDoorBlocked?.();
    }
  }
}
