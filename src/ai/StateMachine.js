/**
 * Máquina de estados finita y genérica para la IA (enemigos, jefes, NPCs).
 * Sin Phaser: se prueba en Node y la usa cualquier entidad por composición.
 *
 * Cada estado es un objeto opcional con:
 *   enter(ctx, data)   al entrar (data = lo que se pasó a `go`)
 *   update(ctx, dt)    cada frame; puede devolver el nombre de otro estado
 *   exit(ctx, next)    al salir
 *   duration           ms; al cumplirse se llama `done(ctx)` o se va a `next`
 *   next               estado al que pasa al cumplirse `duration`
 *   done(ctx)          alternativa a `next`: devuelve el próximo estado o
 *                      [estado, { duration, data }]
 *
 * `ctx` es el dueño (p. ej. la entidad). `elapsed` cuenta ms en el estado actual.
 */
export default class StateMachine {
  /**
   * @param ctx     dueño de la máquina (se pasa a cada callback)
   * @param states  { [name]: State }
   * @param initial estado inicial
   */
  constructor(ctx, states, initial) {
    this.ctx = ctx;
    this.states = states;
    this.current = null;
    this.elapsed = 0;
    this.duration = Infinity;
    this.history = [];
    if (initial) this.go(initial);
  }

  get state() {
    return this.current;
  }

  is(...names) {
    return names.includes(this.current);
  }

  /** Cambia de estado. `duration` (ms) sobreescribe la del estado. */
  go(name, { data, duration } = {}) {
    const next = this.states[name];
    if (!next) throw new Error(`StateMachine: estado desconocido "${name}"`);
    const prev = this.current;
    if (prev) this.states[prev].exit?.(this.ctx, name);
    this.current = name;
    this.elapsed = 0;
    const fromState = typeof next.duration === 'function' ? next.duration(this.ctx) : next.duration;
    this.duration = duration ?? fromState ?? Infinity;
    this.history.push(name);
    if (this.history.length > 20) this.history.shift();
    next.enter?.(this.ctx, data);
    return this;
  }

  /** Avanza `dtMs`. Resuelve transiciones por tiempo o por lo que devuelva update. */
  update(dtMs) {
    if (!this.current) return;
    const state = this.states[this.current];
    this.elapsed += dtMs;
    const wanted = state.update?.(this.ctx, dtMs);
    if (wanted && wanted !== this.current) {
      this.go(wanted);
      return;
    }
    if (this.elapsed >= this.duration) {
      const after = state.done ? state.done(this.ctx) : state.next;
      if (Array.isArray(after)) this.go(after[0], after[1]);
      else if (after) this.go(after);
      else this.duration = Infinity;
    }
  }

  /** Tiempo restante en el estado (ms). */
  get remaining() {
    return Math.max(0, this.duration - this.elapsed);
  }
}
