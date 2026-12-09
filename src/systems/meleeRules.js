/**
 * Reglas del cuerpo a cuerpo (sin Phaser, con pruebas en tests/melee.test.js).
 * Corrección global pedida con el paquete 10. Causas reales encontradas:
 *
 *  1. Alcance corto: las dagas y las garras pasaban sólo ~8 px del cuerpo de
 *     la mascota, así que para pegar había que estar casi tocando al enemigo
 *     y su cuerpo (dañino al contacto) se metía en el de la mascota.
 *  2. Sin reacción al golpe: el retroceso se borraba en el cuadro siguiente,
 *     porque el movimiento del enemigo (patrulla/persecución) reescribía su
 *     velocidad. El enemigo golpeado seguía caminando hacia la mascota.
 *  3. Contacto por roce: el daño por contacto contaba con que los cuerpos
 *     físicos se tocaran un píxel, y la física resuelve el contacto ANTES
 *     del golpe del arma en el mismo cuadro (doble daño en un intercambio).
 *
 * Soluciones (no se hace invulnerable a la mascota al atacar):
 *  - Cuerpo físico ≠ hurtbox ≠ hitbox: el contacto daña sólo si la hurtbox
 *    del enemigo (su cuerpo recortado `CONTACT.insetX/insetY`) toca el
 *    cuerpo de la mascota. Pisotones y ataques activos no cambian.
 *  - Cada arma cuerpo a cuerpo alcanza ≥ `MIN_REACH` px más allá del frente
 *    del cuerpo de la mascota más ancha (sin agrandar ningún cuerpo).
 *  - Un golpe válido aplica aturdimiento breve (hitstun) según el enemigo:
 *    queda quieto con su retroceso y no daña por contacto mientras dura. Los
 *    jefes no se aturden (reglas propias); los blindados, menos.
 */

/** Recorte de la hurtbox de contacto del enemigo respecto de su cuerpo (px). */
export const CONTACT = Object.freeze({ insetX: 4, insetY: 2 });

/** Alcance mínimo de un arma cuerpo a cuerpo más allá del frente del cuerpo (px). */
export const MIN_REACH = 14;

/** Mitad del ancho del cuerpo de la mascota más ancha (salchichas, ~24 px). */
export const WIDEST_PET_HALF = 12;

/** Aturdimiento tras un golpe válido, por rango (ms). */
export const HITSTUN_MS = Object.freeze({ normal: 280, veteran: 230, elite: 160, armored: 140 });

/** Fricción del retroceso durante el aturdimiento (por segundo, factor que queda). */
export const KNOCKBACK_DECAY = 0.02;

/** ¿La hurtbox del enemigo toca el cuerpo de la mascota? (rectángulos {left,right,top,bottom}). */
export function contactHurts(pet, enemy, inset = CONTACT) {
  const left = enemy.left + inset.insetX;
  const right = enemy.right - inset.insetX;
  const top = enemy.top + inset.insetY;
  const bottom = enemy.bottom - inset.insetY;
  if (right <= left) return pet.right > enemy.left && pet.left < enemy.right && pet.bottom > top && pet.top < bottom;
  return pet.right > left && pet.left < right && pet.bottom > top && pet.top < bottom;
}

/** Alcance del arma más allá del frente de un cuerpo de media anchura `half`. */
export function reachBeyond(weapon, half = WIDEST_PET_HALF) {
  const { width, offsetX } = weapon.hitbox;
  return offsetX + width / 2 - half;
}

/**
 * Aturdimiento de un golpe válido.
 * @param enemy { isBoss, rank, armor, hitstunMs? }
 */
export function hitstunFor(enemy) {
  if (enemy.isBoss) return 0;
  if (Number.isFinite(enemy.hitstunMs)) return enemy.hitstunMs;
  if (enemy.armor === 'front') return HITSTUN_MS.armored;
  return HITSTUN_MS[enemy.rank] ?? HITSTUN_MS.normal;
}

/** ¿Está aturdido? */
export const isStunned = (enemy, now) => now < (enemy.stunUntil ?? 0);
