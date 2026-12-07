import Phaser from 'phaser';

const K = Phaser.Input.Keyboard.KeyCodes;
const NUMBER_KEYS = [K.ONE, K.TWO, K.THREE, K.FOUR, K.FIVE, K.SIX, K.SEVEN, K.EIGHT, K.NINE];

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
 * Las teclas registradas capturan el evento: el navegador no hace scroll
 * ni mueve el foco mientras se juega.
 */
export default class InputSystem {
  constructor(scene, { switchSlots = 0 } = {}) {
    const kb = scene.input.keyboard;
    this.keyboard = kb;
    this.keys = {
      left: [kb.addKey(K.LEFT), kb.addKey(K.A)],
      right: [kb.addKey(K.RIGHT), kb.addKey(K.D)],
      up: [kb.addKey(K.UP), kb.addKey(K.W)],
      down: [kb.addKey(K.DOWN), kb.addKey(K.S)],
      space: kb.addKey(K.SPACE),
      ability: kb.addKey(K.Q),
      attack: kb.addKey(K.J),
      secondary: kb.addKey(K.K),
      interact: kb.addKey(K.E),
      next: kb.addKey(K.TAB),
      slots: NUMBER_KEYS.slice(0, switchSlots).map((code) => kb.addKey(code)),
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
    const s = this.state;
    s.left = isDown(this.keys.left);
    s.right = isDown(this.keys.right);
    s.up = isDown(this.keys.up);
    s.down = isDown(this.keys.down);

    // JustDown "consume" el evento: evaluar cada tecla una sola vez por frame.
    const upPressed = this.keys.up.map((k) => JustDown(k)).some(Boolean);
    s.spacePressed = JustDown(this.keys.space);
    s.jumpPressed = upPressed || s.spacePressed;
    s.jumpHeld = s.up || this.keys.space.isDown;

    s.abilityPressed = JustDown(this.keys.ability);
    s.interactPressed = JustDown(this.keys.interact);
    s.attackPressed = JustDown(this.keys.attack);
    s.secondaryPressed = JustDown(this.keys.secondary);
    s.switchNext = JustDown(this.keys.next);
    const slot = this.keys.slots.findIndex((k) => JustDown(k));
    s.switchSlot = slot >= 0 ? slot : null;
    return s;
  }
}
