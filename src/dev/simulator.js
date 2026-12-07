/**
 * Simulador para pruebas manuales/automatizadas en desarrollo (sólo `npm run dev`).
 *
 * Pausa el bucle real del juego y avanza frames a mano a 60 FPS, así los
 * resultados no dependen de que la ventana esté visible ni del rendimiento.
 *
 * Uso en la consola del navegador:
 *   await SIM.start('alma')        // abre el nivel con esa mascota y pausa el bucle
 *   SIM.place(25, 29)              // teletransporta (en tiles; y = fila donde apoyan los pies)
 *   SIM.down('ArrowRight'); SIM.sim(500); SIM.up('ArrowRight')
 *   SIM.tap('KeyQ')                // habilidad
 *   SIM.info()                     // { char, tx, ty, hp, ground, state }
 *   SIM.resume()                   // vuelve al bucle real
 *   await SIM.shot('nombre')       // captura Full HD → <tmp>/salchilandia-snapshots/
 */
const KEY_CODES = {
  ArrowRight: 39, ArrowLeft: 37, ArrowUp: 38, ArrowDown: 40, Space: 32, KeyQ: 81, KeyJ: 74, KeyK: 75, KeyH: 72, KeyR: 82, KeyE: 69, KeyM: 77, Escape: 27, Enter: 13, Tab: 9,
  Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53, Digit6: 54, Digit7: 55,
};
const FRAME_MS = 1000 / 60;
const TILE = 16;

export function installSimulator(game) {
  // El teclado del juego escucha su contenedor (portal), no la ventana.
  const keyTarget = () => game.input.keyboard?.target ?? window;
  const sim = {
    game,
    time: performance.now(),

    get scene() {
      return game.scene.getScene('GameScene');
    },

    /** Abre GameScene con la mascota dada (espera a que termine la carga). */
    async start(characterId = 'alma', data = {}) {
      for (let i = 0; i < 100 && !game.scene.isActive('MenuScene') && !game.scene.isActive('GameScene'); i++) {
        await new Promise((r) => setTimeout(r, 100));
      }
      game.loop.sleep();
      this.active = true; // el portal no despierta el bucle mientras el simulador lo controla
      const from = game.scene.isActive('GameScene') ? 'GameScene' : 'MenuScene';
      game.scene.getScene(from).scene.start('GameScene', { characterId, ...data });
      this.sim(600);
      return this.info();
    },

    step(frames = 1) {
      for (let i = 0; i < frames; i++) {
        this.time += FRAME_MS;
        game.step(this.time, FRAME_MS);
      }
    },
    sim(ms) {
      this.step(Math.round(ms / FRAME_MS));
    },
    resume() {
      this.active = false;
      game.loop.wake();
    },

    down(code) {
      keyTarget().dispatchEvent(new KeyboardEvent('keydown', { code, key: code, keyCode: KEY_CODES[code] }));
    },
    up(code) {
      keyTarget().dispatchEvent(new KeyboardEvent('keyup', { code, key: code, keyCode: KEY_CODES[code] }));
    },
    tap(code, ms = 50) {
      this.down(code);
      this.sim(ms);
      this.up(code);
      this.step(1);
    },

    /** Captura el canvas a resolución real y la guarda vía el plugin de Vite. */
    shot(name = 'shot', region = null) {
      return new Promise((resolve) => {
        const done = (img) => fetch(`/__snapshot?name=${name}`, { method: 'POST', body: img.src })
          .then((r) => r.text()).then(resolve);
        if (region) game.renderer.snapshotArea(region.x, region.y, region.w, region.h, done);
        else game.renderer.snapshot(done);
        this.step(1);
      });
    },

    place(tileX, tileY) {
      this.scene.pet.respawnAt(tileX * TILE + TILE / 2, (tileY + 1) * TILE);
      this.sim(200);
    },
    info() {
      const s = this.scene;
      const p = s.pet;
      return {
        char: s.team.activeId,
        tx: +(p.x / TILE).toFixed(1),
        ty: +(p.y / TILE).toFixed(1),
        hp: s.health.current,
        ground: p.movement.onGround,
        state: p.movement.state,
      };
    },
  };
  window.SIM = sim;
  return sim;
}
