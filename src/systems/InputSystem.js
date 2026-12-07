import Phaser from 'phaser';
import { GAMEPLAY_KEYS } from '../data/controls.js';

const K = Phaser.Input.Keyboard.KeyCodes;

/**
 * Traduce teclado → intención de juego. El resto del código lee el estado
 * y no sabe qué teclas existen (permite sumar gamepad/táctil sin tocar entidades).
 *
 * Controles:
 *  - ← → / A D            moverse
 *  - ↑ / W                 saltar · trepar (Poli)
 *  - ↓ / S                 bajar trepando (Poli)
 *  - ESPACIO               saltar · saltar desde la pared
 *  - Q                     habilidad de la mascota activa
 *  - J                     atacar con el arma de la mascota activa
 *  - K                     ataque secundario (reservado: se desbloquea más adelante)
 *  - E                     interactuar (palancas)
 *  - 1..n / TAB            cambiar de mascota
 *
 * Las teclas salen de data/controls.js (fuente única, también la usa el
 * manual del portal). Las teclas registradas capturan el evento: el
 * navegador no hace scroll ni mueve el foco mientras se juega.
 */
export default class InputSystem {
  constructor(scene, { switchSlots = 0 } = {}) {
    const kb = scene.input.keyboard;
    this.keyboard = kb;
    const add = (names) => names.map((name) => kb.addKey(K[name]));
    const G = GAMEPLAY_KEYS;
    this.keys = {
      left: add(G.left),
      right: add(G.right),
      up: add(G.up),
      down: add(G.down),
      space: add(G.jump),
      ability: add(G.ability),
      attack: add(G.attack),
      secondary: add(G.secondary),
      interact: add(G.interact),
      next: add(G.nextPet),
      slots: add(G.petSlots.slice(0, switchSlots)),
    };
    this.state = {
      left: false, right: false, up: false, down: false,
      jumpHeld: false, jumpPressed: false, spacePressed: false,
      abilityPressed: false, attackPressed: false, secondaryPressed: false, interactPressed: false, switchSlot: null, switchNext: false,
    };

    // Al perder el foco, soltar todo: evita teclas "pegadas" al volver.
    this.onBlur = () => kb.resetKeys();
    scene.game.events.on(Phaser.Core.Events.BLUR, this.onBlur);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.game.events.off(Phaser.Core.Events.BLUR, this.onBlur);
    });
  }

  /** Llamar una vez por frame, antes de actualizar entidades. */
  update() {
    const JustDown = Phaser.Input.Keyboard.JustDown;
    const isDown = (list) => list.some((k) => k.isDown);
    // Cada acción puede tener varias teclas: evaluar TODAS (JustDown consume).
    const pressed = (list) => list.map((k) => JustDown(k)).some(Boolean);
    const s = this.state;
    s.left = isDown(this.keys.left);
    s.right = isDown(this.keys.right);
    s.up = isDown(this.keys.up);
    s.down = isDown(this.keys.down);

    // JustDown "consume" el evento: evaluar cada tecla una sola vez por frame.
    const upPressed = this.keys.up.map((k) => JustDown(k)).some(Boolean);
    s.spacePressed = pressed(this.keys.space);
    s.jumpPressed = upPressed || s.spacePressed;
    s.jumpHeld = s.up || isDown(this.keys.space);

    s.abilityPressed = pressed(this.keys.ability);
    s.interactPressed = pressed(this.keys.interact);
    s.attackPressed = pressed(this.keys.attack);
    s.secondaryPressed = pressed(this.keys.secondary);
    s.switchNext = pressed(this.keys.next);
    const slot = this.keys.slots.findIndex((k) => JustDown(k));
    s.switchSlot = slot >= 0 ? slot : null;
    return s;
  }
}
