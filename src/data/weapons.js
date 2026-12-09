/**
 * Armas de las mascotas (actualización 03). Sólo datos: la lógica vive en
 * systems/WeaponSystem.js (reglas puras) y systems/WeaponController.js (Phaser).
 *
 * Los ataques son INDEPENDIENTES de las habilidades (Q): J ataca con el arma
 * de la mascota activa; K queda reservada para un ataque secundario que se
 * desbloquea por mascota (SECONDARY_WEAPONS): hoy sólo el rayo de Jumper
 * Wire Estanito, al completar el Sendero Encantado (nivel 4).
 *
 * Cada golpe tiene tres fases: windup (preparación, sin daño) → active
 * (la hitbox o el proyectil existe) → recover (no se puede volver a atacar).
 * Un mismo golpe daña UNA sola vez a cada objetivo.
 *
 * kind:
 *  - 'melee'      hitbox delante de la mascota durante `activeMs`
 *  - 'projectile' dispara `projectile` en línea recta (pool + TTL)
 *  - 'boomerang'  proyectil que vuelve a la mascota (atraviesa enemigos)
 *
 * Unidades: px lógicos, px/s, ms. `hitbox.offsetX` se mide hacia donde mira.
 * Alcance: toda hitbox cuerpo a cuerpo pasa ≥ MIN_REACH px el frente del cuerpo
 * más ancho (systems/meleeRules.js) para golpear sin entrar en el roce dañino.
 * Balance (DPS = damage / cooldown): Jumper Wire Estanito es el más fuerte,
 * ≈ 25 % por encima del siguiente (prueba en tests/weapons.test.js).
 * Ninguna ruta del juego exige un arma: los enemigos también se pisan.
 *
 * Arte: icono `art` en el atlas de objetos del nivel 3; efecto `fx` del mismo
 * atlas. Si faltan, se dibuja un placeholder.
 */
export const WEAPON_KINDS = Object.freeze({ MELEE: 'melee', PROJECTILE: 'projectile', BOOMERANG: 'boomerang' });

export const WEAPONS = Object.freeze({
  hammer: {
    id: 'hammer',
    name: 'Martillo mágico',
    owner: 'alma',
    kind: 'melee',
    damage: 2,
    cooldownMs: 900,
    windupMs: 200,
    activeMs: 110,
    recoverMs: 260,
    hitbox: { width: 30, height: 24, offsetX: 19, offsetY: -12 },
    knockback: 170,
    /** El martillo también rompe paredes agrietadas (igual que la Embestida). */
    breaksWalls: true,
    /**
     * Rompearmaduras (evolución de Alma, desde completar El Faro del Equilibrio):
     * atraviesa la coraza frontal y la deja abierta `armorBreakMs` (para todos).
     */
    armorBreak: 'world3-level3',
    armorBreakMs: 5000,
    art: 'weapon_hammer',
    fx: 'fx_burst',
    color: 0xffb35a,
  },
  daggers: {
    id: 'daggers',
    name: 'Dagas gemelas',
    owner: 'lilo',
    kind: 'melee',
    damage: 1,
    cooldownMs: 380,
    windupMs: 50,
    activeMs: 90,
    recoverMs: 100,
    hitbox: { width: 22, height: 16, offsetX: 17, offsetY: -9 },
    knockback: 110,
    /** Combo triple de Lilo (abilities/liloCombat.js, paquete 08). */
    combo: true,
    art: 'weapon_daggers',
    fx: 'fx_slash',
    color: 0xd8e6ff,
  },
  crossbow: {
    id: 'crossbow',
    name: 'Ballesta',
    owner: 'zulu',
    kind: 'projectile',
    damage: 1,
    cooldownMs: 650,
    windupMs: 120,
    activeMs: 0,
    recoverMs: 200,
    projectile: { id: 'bolt', speed: 340, lifeMs: 900, size: 5, length: 10, color: 0xe8d6a8, pierce: false },
    knockback: 80,
    art: 'weapon_crossbow',
    fx: 'fx_spark',
    color: 0xe8d6a8,
  },
  shield: {
    id: 'shield',
    name: 'Escudo mágico',
    owner: 'paloma',
    kind: 'boomerang',
    damage: 1,
    cooldownMs: 950,
    windupMs: 120,
    activeMs: 0,
    recoverMs: 200,
    projectile: { id: 'shield', speed: 260, lifeMs: 1500, size: 10, returnAfterMs: 360, color: 0x8ac8ff, pierce: true },
    knockback: 120,
    art: 'weapon_shield',
    fx: 'fx_magic',
    color: 0x8ac8ff,
  },
  sword: {
    id: 'sword',
    name: 'Espada ancestral',
    owner: 'jumperWireEstanito',
    kind: 'melee',
    damage: 2,
    cooldownMs: 525,
    windupMs: 70,
    activeMs: 130,
    recoverMs: 140,
    hitbox: { width: 32, height: 24, offsetX: 21, offsetY: -12 },
    knockback: 150,
    art: 'weapon_sword',
    fx: 'fx_slash',
    color: 0x9af0ff,
    /**
     * Evolución eléctrica: el primer poder (rayo a distancia, tecla K) se
     * despierta al completar el nivel 4. La evolución completa sigue prevista.
     */
    evolution: { element: 'electric', implemented: false, firstPower: 'thunderBolt' },
  },
  orbs: {
    id: 'orbs',
    name: 'Orbes mágicos',
    owner: 'manchis',
    kind: 'projectile',
    damage: 1,
    cooldownMs: 600,
    windupMs: 140,
    activeMs: 0,
    recoverMs: 180,
    projectile: { id: 'orb', speed: 210, lifeMs: 1100, size: 8, wave: 10, color: 0xd8a8ff, pierce: false },
    knockback: 60,
    art: 'weapon_orbs',
    fx: 'fx_magic',
    color: 0xd8a8ff,
  },
  claws: {
    id: 'claws',
    name: 'Garras encantadas',
    owner: 'poli',
    kind: 'melee',
    damage: 1,
    cooldownMs: 330,
    windupMs: 40,
    activeMs: 80,
    recoverMs: 90,
    hitbox: { width: 20, height: 17, offsetX: 16, offsetY: -9 },
    knockback: 110,
    art: 'weapon_claws',
    fx: 'fx_slash',
    color: 0xc8ff9a,
  },
});

/**
 * Ataques secundarios (tecla K). Usan las mismas reglas que las armas, con
 * cooldown propio (no comparten el de J) y se desbloquean al completar el
 * nivel `unlockedBy` (id de progresión). Proyectil con arte del paquete 04.
 */
export const SECONDARY_WEAPONS = Object.freeze({
  thunderBolt: {
    id: 'thunderBolt',
    name: 'Rayo de Estanito',
    owner: 'jumperWireEstanito',
    kind: 'projectile',
    element: 'electric',
    damage: 2,
    cooldownMs: 1500,
    windupMs: 120,
    activeMs: 0,
    recoverMs: 200,
    projectile: { id: 'bolt', speed: 320, lifeMs: 650, size: 8, color: 0x9af0ff, pierce: true, energizes: true, art: 'fx_bolt', atlas: 'art-l4-objects', displayHeight: 9 },
    knockback: 110,
    art: 'weapon_sword',
    fx: 'fx_spark',
    color: 0x9af0ff,
    unlockedBy: 'world2-level1',
    lockedMessage: 'La chispa todavía duerme: completá el Sendero Encantado',
  },
  /**
   * Flecha de tracción de Zulu (paquete 07). K: si hay un ancla apuntada, el
   * gancho (abilities/GrappleController); si no, esta flecha: activa poleas
   * autorizadas (`levers[].pulley`) y deja la MARCA DEL RASTREADOR (+15 % de
   * daño recibido 4 s, enfriamiento 8 s, no se acumula; abilities/tracker.js).
   * Daño modesto: Jumper sigue siendo el más fuerte. Sin disparo perforante.
   */
  trackerArrow: {
    id: 'trackerArrow',
    name: 'Flecha de tracción',
    owner: 'zulu',
    kind: 'projectile',
    damage: 1,
    cooldownMs: 1100,
    windupMs: 120,
    activeMs: 0,
    recoverMs: 220,
    projectile: { id: 'trackerBolt', speed: 330, lifeMs: 800, size: 5, length: 12, color: 0x9ffcff, pierce: false, pulls: true, marks: true },
    knockback: 60,
    hook: true,
    art: 'weapon_crossbow',
    fx: 'fx_spark',
    color: 0x9ffcff,
    unlockedBy: 'world2-level3',
    lockedMessage: 'Zulu todavía no domina el gancho: completá el Árbol Ancestral',
  },
  /**
   * Esquiva de Lilo (paquete 08). K: paso rápido con 180 ms de invulnerabilidad
   * (enfriamiento 1,6 s). Si un golpe llega durante la esquiva, el próximo
   * ataque es un contraataque ×1,5 (abilities/liloCombat.js). No hace daño.
   */
  liloDodge: {
    id: 'liloDodge',
    name: 'Esquiva',
    owner: 'lilo',
    kind: 'dodge',
    dodge: true,
    damage: 0,
    cooldownMs: 1600,
    windupMs: 0,
    activeMs: 0,
    recoverMs: 0,
    art: 'weapon_daggers',
    color: 0xd8e6ff,
    unlockedBy: 'world3-level1',
    lockedMessage: 'Lilo todavía no aprendió a esquivar: completá El naufragio de las almas',
  },
  /**
   * Martillo sísmico de Alma (paquete 10, evolución desde completar El Faro del
   * Equilibrio). K en el piso: golpe pesado con onda a los dos lados que daña,
   * rompe cristales y atraviesa corazas. K en el aire: IMPACTO DESCENDENTE
   * (cae rápido; al tocar el piso da el mismo golpe y quiebra el piso frágil y
   * hunde placas pesadas bajo sus patas). `ancestralStrength`: además mueve
   * bloques pesados y hunde placas pesadas (GlacierSystem). DPS bajo: Jumper
   * sigue siendo el más fuerte.
   */
  seismicHammer: {
    id: 'seismicHammer',
    name: 'Martillo sísmico',
    owner: 'alma',
    kind: 'melee',
    seismic: true,
    damage: 2,
    cooldownMs: 2200,
    windupMs: 240,
    activeMs: 140,
    recoverMs: 380,
    hitbox: { width: 76, height: 22, offsetX: 0, offsetY: -6 },
    knockback: 190,
    breaksWalls: true,
    armorBreak: 'world3-level3',
    armorBreakMs: 5000,
    ancestralStrength: true,
    diveSpeed: 430,
    art: 'weapon_hammer',
    fx: 'fx_burst',
    color: 0xc8b0ff,
    unlockedBy: 'world3-level3',
    lockedMessage: 'La fuerza ancestral de Alma todavía duerme: completá El Faro del Equilibrio',
  },
  /**
   * Aura guardiana de Manchis (paquete 09). K: revitaliza al compañero caído,
   * cura 1 corazón y purifica, o levanta una barrera (abilities/manchisSupport.js).
   * No hace daño: Manchis sigue atacando con sus orbes (J).
   */
  manchisAura: {
    id: 'manchisAura',
    name: 'Aura guardiana',
    owner: 'manchis',
    kind: 'support',
    support: true,
    damage: 0,
    cooldownMs: 600,
    windupMs: 0,
    activeMs: 0,
    recoverMs: 0,
    art: 'weapon_orbs',
    color: 0x8aff9a,
    unlockedBy: 'world3-level2',
    lockedMessage: 'El aura de Manchis todavía duerme: completá Arrecifes Profundos',
  },
});

/** Ataque secundario de una mascota (o null). */
export function secondaryWeaponOf(characterId) {
  return Object.values(SECONDARY_WEAPONS).find((w) => w.owner === characterId) ?? null;
}

/** Golpes de arma: gracia corta del enemigo (deja que el DPS del arma cuente). */
export const WEAPON_HIT_GRACE_MS = 120;

export function getWeapon(id) {
  const weapon = WEAPONS[id];
  if (!weapon) throw new Error(`Arma desconocida: "${id}"`);
  return weapon;
}

/** Daño por segundo teórico (un objetivo, un impacto por ataque). */
export function weaponDps(weapon) {
  return (weapon.damage * 1000) / weapon.cooldownMs;
}
