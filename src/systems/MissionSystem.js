import Emitter from '../core/Emitter.js';

/**
 * Misiones de un nivel. Lógica pura: recibe hechos (`record`) y lleva la cuenta.
 * Cada hecho trae un `id` único: el mismo objeto nunca cuenta dos veces
 * (p. ej. al reiniciar desde un checkpoint con la llave ya juntada).
 *
 * Objetivos que pueden fallar: `failOn: '<tipo de hecho>'` (p. ej. 'damage'
 * para "terminar sin recibir daño"). Un hecho de ese tipo lo marca fallido y
 * queda fallido el resto del intento (también tras volver a un checkpoint:
 * el estado viaja en el snapshot bajo la clave `$failed`).
 *
 * Emite:
 *  - 'progress'  (objective)  cambió el avance de un objetivo
 *  - 'completed' (objective)  un objetivo se completó
 *  - 'failed'    (objective)  un objetivo quedó fallido
 *  - 'main-completed' ()      se completaron todas las principales
 */
export default class MissionSystem extends Emitter {
  /**
   * @param definition { main: [], secondary: [] } (data/missions)
   * @param snapshot   avance previo { [objectiveId]: string[] } (opcional)
   */
  constructor(definition, snapshot = {}) {
    super();
    const build = (kind) => (definition[kind] ?? []).map((def) => ({
      ...def,
      kind,
      done: new Set(snapshot[def.id] ?? []),
      failed: (snapshot.$failed ?? []).includes(def.id),
    }));
    this.objectives = [...build('main'), ...build('secondary')];
    this.definition = definition;
  }

  /**
   * Informa un hecho del juego.
   * @param {{type:string, target:string, id:string}} fact
   * @returns {object[]} objetivos que avanzaron
   */
  record({ type, target, id }) {
    if (!id) throw new Error('MissionSystem.record: cada hecho necesita un id único');
    const wasMainComplete = this.mainComplete;
    const advanced = [];
    this.objectives.forEach((objective) => {
      if (objective.failOn === type && !objective.failed && !this.isComplete(objective)) {
        objective.failed = true;
        this.emit('failed', objective);
        return;
      }
      if (objective.failed) return;
      if (objective.type !== type || objective.target !== target) return;
      if (objective.done.has(id) || this.isComplete(objective)) return;
      objective.done.add(id);
      advanced.push(objective);
      this.emit('progress', objective);
      if (this.isComplete(objective)) this.emit('completed', objective);
    });
    if (!wasMainComplete && this.mainComplete) this.emit('main-completed');
    return advanced;
  }

  isComplete(objective) {
    return !objective.failed && objective.done.size >= objective.count;
  }

  get(id) {
    return this.objectives.find((o) => o.id === id) ?? null;
  }

  progress(id) {
    const o = this.get(id);
    if (!o) return null;
    return { current: Math.min(o.done.size, o.count), count: o.count, complete: this.isComplete(o), failed: o.failed };
  }

  get main() {
    return this.objectives.filter((o) => o.kind === 'main');
  }

  get secondary() {
    return this.objectives.filter((o) => o.kind === 'secondary');
  }

  /** ¿Están todas las principales que abren la puerta? ('reach' se cumple al cruzarla). */
  get mainComplete() {
    return this.gateObjectives().every((o) => this.isComplete(o));
  }

  /** Principales que faltan (para el cartel de la puerta). */
  missingMain() {
    return this.gateObjectives().filter((o) => !this.isComplete(o));
  }

  gateObjectives() {
    return this.main.filter((o) => o.type !== 'reach' && o.type !== 'finish');
  }

  /** Avance serializable para guardar. */
  snapshot() {
    const data = Object.fromEntries(this.objectives.map((o) => [o.id, [...o.done]]));
    const failed = this.objectives.filter((o) => o.failed).map((o) => o.id);
    if (failed.length) data.$failed = failed;
    return data;
  }

  /** Vista para el HUD / resultados. */
  view() {
    return this.objectives.map((o) => ({
      id: o.id,
      kind: o.kind,
      text: o.text,
      short: o.short ?? o.text,
      current: Math.min(o.done.size, o.count),
      count: o.count,
      complete: this.isComplete(o),
      failed: o.failed,
      reward: o.reward ?? null,
    }));
  }
}
