import { TILE_SIZE, DEPTH } from '../core/constants.js';
import { TILE_ART, ART_SCALE, hasArt, addArtImage, objectArt } from '../data/art/artAssets.js';
import { SOLID_KIND, setGateOpen } from './LevelBuilder.js';
import { burst } from '../factories/EffectFactory.js';
import { TEXT_STYLES } from '../ui/textStyles.js';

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
 *  - Plataforma móvil: va y viene entre su origen y `to`.
 *      movers: [{ id, x, y, w, to: { x?, y? }, speed, pauseMs, startsActive }]
 *  - Placa de presión: pisarla abre rejas por `openMs`. Al cruzar `latchX`
 *    (tile) la reja queda trabada abierta (para poder volver).
 *      plates: [{ id, x, y, gates: [gateId], openMs, latchX, mission: true }]
 *  - Puerta final (doors en LevelBuilder): se abre al completar las
 *    misiones principales; tocarla cerrada avisa qué falta.
 *
 * Los ids activados se guardan en el intento (LevelRunState), así un
 * reinicio desde checkpoint conserva palancas y placas.
 */
export default class MechanismSystem {
  constructor(scene, { level, levelData, runState, callbacks = {} }) {
    this.scene = scene;
    this.level = level;
    this.run = runState;
    this.callbacks = callbacks;
    this.theme = levelData.artTheme ?? null;
    this.movers = new Map();
    this.moverGroup = scene.physics.add.group({ allowGravity: false, immovable: true });
    (levelData.movers ?? []).forEach((m) => this.#addMover(m));
    this.levers = (levelData.levers ?? []).map((l) => this.#addLever(l));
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
    const texture = hasArt(this.scene, TILE_ART['tile-wood']) ? TILE_ART['tile-wood'] : 'tile-wood';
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
    // Rieles: guía visual del recorrido.
    const rail = this.scene.add.graphics().setDepth(DEPTH.DECOR_BACK + 1);
    rail.lineStyle(1, 0x3b2414, 0.6);
    const cx = (m.w * TILE_SIZE) / 2;
    rail.lineBetween(from.x + cx, from.y + 8, to.x + cx, to.y + 8);
    this.movers.set(m.id, mover);
  }

  #addLever(l) {
    const feet = { x: l.x * TILE_SIZE + TILE_SIZE / 2, y: (l.y + 1) * TILE_SIZE };
    const art = objectArt(this.scene, this.theme, 'lever');
    const sprite = hasArt(this.scene, art.atlas, art.frame)
      ? addArtImage(this.scene, feet.x, feet.y + 1, art)
      : this.scene.add.image(feet.x, feet.y, 'sign-post').setOrigin(0.5, 1);
    sprite.setDepth(DEPTH.DECOR);
    const prompt = this.scene.add.text(feet.x, feet.y - 26, 'E', { ...TEXT_STYLES.hud, backgroundColor: '#2b1a10cc', padding: { x: 3, y: 1 } })
      .setOrigin(0.5, 1).setDepth(DEPTH.UI - 1).setVisible(false);
    this.scene.tweens.add({ targets: prompt, y: prompt.y - 2, duration: 400, yoyo: true, repeat: -1 });
    const lever = { def: l, sprite, prompt, ...feet, on: false };
    if (this.run.activated.has(l.id)) this.#setLever(lever, true, { silent: true });
    return lever;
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
    this.movers.forEach((m) => this.#updateMover(m, dt));
    if (!this.pet) return;
    this.levers.forEach((l) => this.#updateLever(l, input));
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

  #updateLever(lever, input) {
    const near = Math.abs(this.pet.x - lever.x) <= LEVER_REACH && Math.abs(this.pet.y - lever.y) <= 20;
    lever.prompt.setVisible(near && !lever.on);
    if (near && input.interactPressed && !lever.on) this.#setLever(lever, true);
  }

  #setLever(lever, on, { silent = false } = {}) {
    lever.on = on;
    lever.sprite.setFlipX(on);
    lever.prompt.setVisible(false);
    (lever.def.movers ?? []).forEach((id) => {
      const mover = this.movers.get(id);
      if (mover) mover.active = on;
    });
    if (silent) return;
    this.run.activated.add(lever.def.id);
    (lever.def.movers ?? []).forEach((id) => this.run.activated.add(id));
    burst(this.scene, lever.x, lever.y - 10, 0xffd84a, 12);
    this.scene.cameras.main.shake(80, 0.002);
    this.callbacks.onActivated?.({ id: lever.def.id, kind: 'lever', mission: lever.def.mission !== false });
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
