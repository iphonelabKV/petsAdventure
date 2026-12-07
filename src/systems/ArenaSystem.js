import { TILE_SIZE } from '../core/constants.js';
import { setGateOpen } from './LevelBuilder.js';

/** ¿La posición (px) activa la arena? Pura, para poder probarla. */
export function isInsideArena(def, x, y) {
  if (x < def.triggerX * TILE_SIZE) return false;
  if (!def.bounds) return true;
  const [x1, x2] = def.bounds.x;
  const [y1, y2] = def.bounds.y;
  return x <= x2 * TILE_SIZE && y >= y1 * TILE_SIZE && y <= y2 * TILE_SIZE && x >= x1 * TILE_SIZE;
}

/**
 * Arena de minijefe / jefe. Al cruzar `triggerX` (tile) se cierran sus rejas
 * y el jefe despierta; al vencerlo se vuelven a abrir. Si el jugador cae
 * (sin corazones) se reinicia desde el checkpoint previo y la arena vuelve
 * a estar abierta: nunca queda encerrado sin salida.
 *
 * Datos: arena: { triggerX, gates: [gateId], bounds? }  (las rejas con startsOpen: true)
 *  - bounds { x: [desde, hasta], y: [desde, hasta] } (tiles): si está, la arena
 *    sólo se activa con la mascota DENTRO de ese rectángulo, así nunca se
 *    cierra con la mascota afuera (por ejemplo, pasando por el techo).
 *
 * `callbacks.intro(done)` (opcional): presentación antes del combate (escena
 * narrativa). Las rejas se cierran al entrar; el jefe despierta con `done()`.
 */
export default class ArenaSystem {
  constructor(scene, { level, levelData, boss, callbacks = {} }) {
    this.scene = scene;
    this.def = levelData.arena ?? null;
    this.gates = (this.def?.gates ?? []).map((id) => level.gates.get(id)).filter(Boolean);
    this.boss = boss;
    this.callbacks = callbacks;
    this.state = !this.def ? 'none' : boss ? 'waiting' : 'cleared';
  }

  update(pet) {
    if (this.state !== 'waiting' || !pet) return;
    if (!isInsideArena(this.def, pet.x, pet.y)) return;
    this.gates.forEach((gate) => setGateOpen(this.scene, gate, false));
    if (this.callbacks.intro) {
      this.state = 'intro';
      this.callbacks.intro(() => this.#start());
    } else {
      this.#start();
    }
  }

  #start() {
    if (this.state === 'fighting' || this.state === 'cleared') return;
    this.state = 'fighting';
    this.scene.cameras.main.shake(200, 0.004);
    this.boss.activate();
    this.callbacks.onStart?.(this.boss);
  }

  /** El jefe fue vencido. */
  clear() {
    if (this.state === 'cleared') return;
    this.state = 'cleared';
    this.scene.time.delayedCall(600, () => this.gates.forEach((gate) => setGateOpen(this.scene, gate, true)));
  }

  get fighting() {
    return this.state === 'fighting';
  }
}
