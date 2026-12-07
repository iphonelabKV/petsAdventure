/**
 * Palanca virtual: posición del dedo relativa al centro → direcciones.
 * Regla pura (con pruebas). Arriba también es "saltar" en el juego, así que
 * pide más recorrido y un ángulo casi vertical para evitar saltos sin querer.
 */
export const STICK = Object.freeze({ deadZone: 0.28, upZone: 0.62, upCone: 0.6, downZone: 0.55 });

export function stickDirections(dx, dy, radius, t = STICK) {
  const nx = dx / radius;
  const ny = dy / radius;
  const dist = Math.hypot(nx, ny);
  const dirs = { left: false, right: false, up: false, down: false };
  if (dist < t.deadZone) return dirs;
  dirs.left = nx < -t.deadZone;
  dirs.right = nx > t.deadZone;
  // Vertical: sólo si domina claramente sobre lo horizontal.
  const steep = Math.abs(nx) <= Math.abs(ny) * t.upCone;
  dirs.up = ny < -t.upZone && steep;
  dirs.down = ny > t.downZone && steep;
  return dirs;
}

/** Teclas de cada dirección (las mismas flechas del teclado). */
export const STICK_KEYS = Object.freeze({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' });
