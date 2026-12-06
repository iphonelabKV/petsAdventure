/**
 * Checkpoints de un nivel. Lógica pura: recibe la posición del jugador y
 * decide cuál es el punto de reaparición vigente.
 *
 * Un checkpoint se activa al pasar su x (de izquierda a derecha) y nunca
 * retrocede a uno anterior.
 */
export default class CheckpointSystem {
  /**
   * @param {{x:number,y:number}} spawn         punto inicial (px, pies)
   * @param {{x:number,y:number}[]} checkpoints puntos en px (pies), cualquier orden
   * @param {number} [startIndex=-1]           índice ya activado (al reiniciar)
   */
  constructor(spawn, checkpoints = [], startIndex = -1) {
    this.spawn = spawn;
    this.points = [...checkpoints].sort((a, b) => a.x - b.x);
    this.activeIndex = Math.min(startIndex, this.points.length - 1);
  }

  /** Punto de reaparición vigente. */
  get respawnPoint() {
    return this.activeIndex >= 0 ? this.points[this.activeIndex] : this.spawn;
  }

  /** Actualiza con la x del jugador. Devuelve el índice recién activado o -1. */
  update(playerX) {
    let activated = -1;
    for (let i = this.activeIndex + 1; i < this.points.length; i++) {
      if (playerX >= this.points[i].x) activated = i;
      else break;
    }
    if (activated >= 0) this.activeIndex = activated;
    return activated;
  }
}
