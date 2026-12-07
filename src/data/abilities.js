/**
 * Definiciones de habilidades (datos). La lógica de cada una vive en
 * src/abilities/<Nombre>Ability.js y se registra por `id` en src/abilities/index.js.
 *
 *  - type 'active'  → se usa con Q; tiene cooldown y opcionalmente cargas.
 *  - type 'passive' → siempre activa mientras la mascota es la activa.
 *  - params         → valores de balance (provisionales, ajustar con playtesting).
 *
 * Para agregar una habilidad: definirla acá, crear su clase, registrarla en
 * src/abilities/index.js y asignar `abilityId` al personaje en data/characters.js.
 */
export const ABILITIES = Object.freeze({
  dash: {
    id: 'dash',
    name: 'Impulso',
    description: 'Avance rápido horizontal, también en el aire.',
    type: 'active',
    cooldownMs: 1200,
    params: { durationMs: 220, speed: 480 },
  },
  scent: {
    id: 'scent',
    name: 'Rastreo',
    description: 'Revela plataformas ocultas cercanas por unos segundos.',
    type: 'active',
    cooldownMs: 5000,
    params: { revealMs: 7000, warnMs: 1500, radius: 360 },
  },
  charge: {
    id: 'charge',
    name: 'Embestida',
    description: 'Carga hacia adelante que rompe paredes agrietadas.',
    type: 'active',
    cooldownMs: 1500,
    params: { durationMs: 300, speed: 340 },
  },
  command: {
    id: 'command',
    name: 'Llamado · Escudo de viento',
    description: 'Cerca de un receptor de huella lo activa; si no, escudo de viento que bloquea '
      + 'proyectiles de frente (y refleja uno al instante). En el aire, mantener SALTO para planear.',
    type: 'active',
    cooldownMs: 1500,
    params: {
      radius: 80,
      /** Escudo (paquete 05): 1,2 s; los primeros 0,25 s reflejan un proyectil. Cooldown propio. */
      shield: { durationMs: 1200, reflectMs: 250, cooldownMs: 5000 },
      /** Planeo: hasta 1,3 s por salto, caída limitada a `maxFall` px/s. */
      glide: { durationMs: 1300, maxFall: 70 },
    },
  },
  doubleJump: {
    id: 'doubleJump',
    name: 'Doble salto',
    description: 'Un salto extra en el aire por cada aterrizaje.',
    type: 'passive',
    params: { airJumps: 1, velocityFactor: 0.9 },
  },
  purr: {
    id: 'purr',
    name: 'Ronroneo',
    description: 'Cura 1 corazón del equipo. Usos limitados por intento.',
    type: 'active',
    cooldownMs: 1000,
    maxCharges: 2,
    params: { heal: 1 },
  },
  climb: {
    id: 'climb',
    name: 'Trepar',
    description: 'Se aferra a paredes marcadas con arañazos. ESPACIO salta desde la pared.',
    type: 'passive',
    params: { climbSpeed: 95, gripPush: 60, wallJumpX: 190, wallJumpFactor: 0.9, ledgeHop: 230 },
  },
});

export function getAbility(id) {
  const ability = ABILITIES[id];
  if (!ability) throw new Error(`Habilidad desconocida: "${id}"`);
  return ability;
}
