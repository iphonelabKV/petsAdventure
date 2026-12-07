import { TILE_SIZE } from '../core/constants.js';
import { setGateOpen } from './LevelBuilder.js';

/**
 * Arena de minijefe / jefe. Al cruzar `triggerX` (tile) se cierran sus rejas
 * y el jefe despierta; al vencerlo se vuelven a abrir. Si el jugador cae
 * (sin corazones) se reinicia desde el checkpoint previo y la arena vuelve
 * a estar abierta: nunca queda encerrado sin salida.
 *
 * Datos: arena: { triggerX, gates: [gateId] }  (las rejas con startsOpen: true)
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
    if (pet.x < this.def.triggerX * TILE_SIZE) return;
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
