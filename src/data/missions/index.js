/**
 * Misiones por nivel (clave = id de progresión `worldN-levelM`). Sólo datos: la
 * lógica vive en systems/MissionSystem.js y las escenas sólo informan hechos
 * ("se juntó la llave key-gold").
 *
 * Objetivo:
 *  - id      estable (se guarda en la partida: no renombrar)
 *  - type    'collect' | 'activate' | 'defeat' | 'rescue' | 'reach' | 'finish'
 *  - target  qué cuenta: tipo de coleccionable ('key', 'goldenPaw', 'coin'),
 *            'mechanism', 'enemy', 'boss:<id>', 'animal', 'door', 'goal', 'level'
 *  - count   cuántos hacen falta (cada id único cuenta una vez)
 *  - failOn  tipo de hecho que lo hace fallar para el resto del intento
 *  - reward  { xp, coins } — sólo secundarias, se pagan UNA vez en la partida
 *  - short   texto corto para el HUD compacto
 *
 * Las principales de tipo collect/activate/defeat bloquean la puerta final;
 * la de tipo 'reach' se cumple al cruzarla.
 */
export const MISSIONS = Object.freeze({
  'world1-level1': {
    main: [
      { id: 'goal', type: 'reach', target: 'goal', count: 1, text: 'Llegá a la bandera del campo', short: 'Meta' },
    ],
    secondary: [],
    completionReward: { xp: 40, coins: 10 },
  },

  'world1-level2': {
    main: [
      { id: 'keys', type: 'collect', target: 'key', count: 3, text: 'Recuperá las 3 llaves del jardín', short: 'Llaves' },
      { id: 'mechanisms', type: 'activate', target: 'mechanism', count: 2, text: 'Activá los 2 mecanismos antiguos', short: 'Mecanismos' },
      { id: 'miniboss', type: 'defeat', target: 'boss:devouringFlower', count: 1, text: 'Vencé a la Flor Devoradora', short: 'Flor Devoradora' },
      { id: 'door', type: 'reach', target: 'door', count: 1, text: 'Cruzá la puerta del jardín', short: 'Puerta' },
    ],
    secondary: [
      { id: 'coins', type: 'collect', target: 'coin', count: 50, text: 'Juntá 50 monedas', short: 'Monedas', reward: { xp: 30, coins: 20 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 3, text: 'Encontrá las 3 huellas doradas', short: 'Huellas', reward: { xp: 60, coins: 30 } },
      { id: 'rescue', type: 'rescue', target: 'animal', count: 1, text: 'Rescatá al conejito enjaulado', short: 'Rescate', reward: { xp: 40, coins: 15 } },
      { id: 'flawless', type: 'finish', target: 'level', count: 1, failOn: 'damage', text: 'Terminá sin recibir daño', short: 'Sin daño', reward: { xp: 50, coins: 25 } },
    ],
    completionReward: { xp: 60, coins: 25 },
  },

  /**
   * Nivel 1-3 — El molino abandonado. El paquete proponía 500 XP y 250
   * monedas por el jefe; adaptado a las unidades del juego (el 1-2 da 60 XP
   * y 25 monedas) queda en 120 XP y 60 monedas + la Esmeralda de la Vida,
   * que se entrega UNA sola vez (primer cierre del nivel).
   */
  'world1-level3': {
    main: [
      { id: 'gears', type: 'collect', target: 'gear', count: 4, text: 'Recuperá los 4 engranajes del molino', short: 'Engranajes' },
      { id: 'mechanisms', type: 'activate', target: 'mechanism', count: 3, text: 'Activá los 3 mecanismos', short: 'Mecanismos' },
      { id: 'core', type: 'activate', target: 'core', count: 1, text: 'Reactivá el núcleo del molino', short: 'Núcleo' },
      { id: 'boss', type: 'defeat', target: 'boss:scarecrow', count: 1, text: 'Vencé al Espantapájaros Encantado', short: 'Espantapájaros' },
      { id: 'emerald', type: 'collect', target: 'emerald', count: 1, text: 'Recuperá la Esmeralda de la Vida', short: 'Esmeralda' },
      { id: 'door', type: 'reach', target: 'door', count: 1, text: 'Cruzá la puerta del molino', short: 'Puerta' },
    ],
    secondary: [
      { id: 'coins', type: 'collect', target: 'coin', count: 75, text: 'Juntá 75 monedas', short: 'Monedas', reward: { xp: 40, coins: 25 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 3, text: 'Encontrá las 3 huellas doradas', short: 'Huellas', reward: { xp: 60, coins: 30 } },
      { id: 'rescues', type: 'rescue', target: 'animal', count: 2, text: 'Rescatá a los 2 animalitos', short: 'Rescates', reward: { xp: 50, coins: 20 } },
      { id: 'secret', type: 'reach', target: 'secret', count: 1, text: 'Descubrí la sala secreta', short: 'Sala secreta', reward: { xp: 40, coins: 20 } },
      { id: 'bossFlawless', type: 'defeat', target: 'boss:scarecrow', count: 1, failOn: 'bossDamage', text: 'Vencé al jefe sin recibir daño', short: 'Jefe sin daño', reward: { xp: 80, coins: 40 } },
    ],
    completionReward: { xp: 120, coins: 60, items: { emeraldOfLife: 1 } },
  },

  /**
   * Mundo 2 · Nivel 4 — Sendero Encantado (paquete 04). Al completarlo por
   * primera vez se entrega el Cristal Espiritual y Jumper Wire Estanito
   * despierta su primer ataque eléctrico a distancia (data/weapons.js).
   */
  'world2-level1': {
    main: [
      { id: 'runes', type: 'activate', target: 'mechanism', count: 3, text: 'Activá las 3 runas del sendero', short: 'Runas' },
      { id: 'guardian', type: 'defeat', target: 'boss:mysticStag', count: 1, text: 'Calmá al Guardián Ciervo Místico', short: 'Guardián' },
      { id: 'crystal', type: 'collect', target: 'crystal', count: 1, text: 'Recuperá el cristal espiritual', short: 'Cristal' },
      { id: 'door', type: 'reach', target: 'door', count: 1, text: 'Cruzá la puerta del santuario', short: 'Santuario' },
    ],
    secondary: [
      { id: 'coins', type: 'collect', target: 'coin', count: 75, text: 'Juntá 75 monedas', short: 'Monedas', reward: { xp: 45, coins: 25 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 3, text: 'Encontrá las 3 huellas doradas', short: 'Huellas', reward: { xp: 60, coins: 30 } },
      { id: 'rescue', type: 'rescue', target: 'animal', count: 1, text: 'Liberá al espíritu atrapado', short: 'Espíritu', reward: { xp: 50, coins: 20 } },
      { id: 'secrets', type: 'reach', target: 'secret', count: 2, text: 'Descubrí los 2 secretos del bosque', short: 'Secretos', reward: { xp: 60, coins: 30 } },
      { id: 'guardianFlawless', type: 'defeat', target: 'boss:mysticStag', count: 1, failOn: 'bossDamage', text: 'Calmá al guardián sin recibir daño', short: 'Guardián sin daño', reward: { xp: 90, coins: 45 } },
    ],
    completionReward: { xp: 140, coins: 70, items: { spiritCrystal: 1 } },
  },
  /** Mundo 2 · Nivel 5 — Sendero Encantado II (paquete 05). */
  'world2-level2': {
    main: [
      { id: 'shrines', type: 'activate', target: 'windShrine', count: 4, text: 'Despertá los 4 santuarios de viento', short: 'Santuarios' },
      { id: 'conductors', type: 'activate', target: 'conductor', count: 3, text: 'Energizá los 3 cristales conductores', short: 'Cristales' },
      { id: 'liria', type: 'defeat', target: 'boss:liria', count: 1, text: 'Liberá a Liria de la tormenta', short: 'Liria' },
      { id: 'core', type: 'collect', target: 'stormCore', count: 1, text: 'Recuperá el núcleo de la tormenta', short: 'Núcleo' },
      { id: 'door', type: 'reach', target: 'door', count: 1, text: 'Cruzá el santuario aéreo', short: 'Santuario' },
    ],
    secondary: [
      { id: 'coins', type: 'collect', target: 'coin', count: 80, text: 'Juntá 80 monedas', short: 'Monedas', reward: { xp: 50, coins: 25 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 3, text: 'Encontrá las 3 huellas doradas', short: 'Huellas', reward: { xp: 65, coins: 30 } },
      { id: 'secrets', type: 'reach', target: 'secret', count: 2, text: 'Descubrí los 2 secretos del sendero', short: 'Secretos', reward: { xp: 65, coins: 30 } },
      { id: 'liriaFlawless', type: 'defeat', target: 'boss:liria', count: 1, failOn: 'bossDamage', text: 'Liberá a Liria sin recibir daño', short: 'Liria sin daño', reward: { xp: 95, coins: 45 } },
    ],
    completionReward: { xp: 155, coins: 75, items: { stormCore: 1 } },
  },

  /**
   * Mundo 2 · Nivel 6 — El Árbol Ancestral (paquete 06). La purificación es el
   * resultado de vencer al Guardián (no es una misión aparte). El fragmento se
   * entrega una sola vez (ProgressionSystem no repite recompensas).
   */
  'world2-level3': {
    main: [
      { id: 'vitality', type: 'activate', target: 'vitalityCore', count: 3, text: 'Restaurá los 3 núcleos de vitalidad', short: 'Núcleos' },
      { id: 'guardian', type: 'defeat', target: 'boss:rootGuardian', count: 1, text: 'Purificá al Guardián de las Raíces', short: 'Guardián' },
      { id: 'balanceFragment', type: 'collect', target: 'balanceFragment', count: 1, text: 'Recuperá el Fragmento del Equilibrio', short: 'Fragmento' },
    ],
    secondary: [
      { id: 'ancientSeeds', type: 'collect', target: 'ancientSeed', count: 3, text: 'Juntá las 3 semillas ancestrales', short: 'Semillas', reward: { xp: 60, coins: 30 } },
      { id: 'rescues', type: 'rescue', target: 'animal', count: 2, text: 'Rescatá a los 2 animales atrapados', short: 'Rescates', reward: { xp: 60, coins: 30 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 3, text: 'Encontrá las 3 huellas doradas', short: 'Huellas', reward: { xp: 70, coins: 30 } },
      { id: 'coins', type: 'collect', target: 'coin', count: 100, text: 'Juntá 100 monedas', short: 'Monedas', reward: { xp: 55, coins: 25 } },
      { id: 'secrets', type: 'reach', target: 'secret', count: 2, text: 'Descubrí el mirador y la raíz secreta', short: 'Secretos', reward: { xp: 65, coins: 30 } },
      { id: 'guardianFlawless', type: 'defeat', target: 'boss:rootGuardian', count: 1, failOn: 'bossDamage', text: 'Purificá al Guardián sin recibir daño', short: 'Guardián sin daño', reward: { xp: 110, coins: 50 } },
    ],
    completionReward: { xp: 175, coins: 85, items: { balanceFragment: 1 } },
  },
  // Mundo 3 · Nivel 7 — El naufragio de las almas (paquete 07). Ningún secundario bloquea la salida.
  'world3-level1': {
    main: [
      { id: 'seals', type: 'activate', target: 'marineSeal', count: 3, text: 'Activá los 3 sellos marinos', short: 'Sellos' },
      { id: 'prism', type: 'activate', target: 'marinePrism', count: 1, text: 'Liberá el Prisma Marino en el templo', short: 'Prisma' },
      { id: 'krakor', type: 'defeat', target: 'boss:krakor', count: 1, text: 'Purificá a Krakor', short: 'Krakor' },
    ],
    secondary: [
      { id: 'chests', type: 'collect', target: 'chest', count: 3, text: 'Abrí los 3 cofres de la expedición', short: 'Cofres', reward: { xp: 60, coins: 30 } },
      { id: 'rescues', type: 'rescue', target: 'animal', count: 2, text: 'Rescatá a los 2 animales del naufragio', short: 'Rescates', reward: { xp: 60, coins: 30 } },
      { id: 'coins', type: 'collect', target: 'coin', count: 120, text: 'Juntá 120 monedas', short: 'Monedas', reward: { xp: 60, coins: 25 } },
      { id: 'captainTreasure', type: 'collect', target: 'captainTreasure', count: 1, text: 'Encontrá el tesoro del capitán', short: 'Tesoro', reward: { xp: 80, coins: 40 } },
    ],
    completionReward: { xp: 185, coins: 90, items: { marinePrism: 1 } },
  },
  // Mundo 3 · Nivel 8 — Arrecifes Profundos (paquete 08). La llave cae al vencer a Abyssara.
  'world3-level2': {
    main: [
      { id: 'valves', type: 'activate', target: 'valve', count: 3, text: 'Abrí las 3 válvulas de presión', short: 'Válvulas' },
      { id: 'seals', type: 'collect', target: 'oceanSeal', count: 4, text: 'Recuperá los 4 sellos oceánicos', short: 'Sellos' },
      { id: 'archive', type: 'activate', target: 'archive', count: 1, text: 'Leé el archivo sumergido', short: 'Archivo' },
      { id: 'abyssara', type: 'defeat', target: 'boss:abyssara', count: 1, text: 'Liberá a Abyssara', short: 'Abyssara' },
      { id: 'lighthouseKey', type: 'collect', target: 'lighthouseKey', count: 1, text: 'Tomá la Llave del Faro', short: 'Llave' },
    ],
    secondary: [
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 3, text: 'Encontrá las 3 huellas doradas', short: 'Huellas', reward: { xp: 70, coins: 30 } },
      { id: 'rescues', type: 'rescue', target: 'animal', count: 2, text: 'Rescatá a los 2 animales atrapados', short: 'Rescates', reward: { xp: 60, coins: 30 } },
      { id: 'secrets', type: 'reach', target: 'secret', count: 1, text: 'Descubrí la sala secreta del coral', short: 'Sala secreta', reward: { xp: 70, coins: 35 } },
      { id: 'coins', type: 'collect', target: 'coin', count: 150, text: 'Juntá 150 monedas', short: 'Monedas', reward: { xp: 65, coins: 30 } },
    ],
    completionReward: { xp: 195, coins: 95, items: { lighthouseKey: 1 } },
  },
  /**
   * Mundo 3 · Nivel 9 — El Faro del Equilibrio (paquete 09). Tercer fragmento
   * (NO es la Llave del Faro del nivel 8). Los núcleos van en cualquier orden.
   */
  'world3-level3': {
    main: [
      { id: 'cores', type: 'activate', target: 'lightCore', count: 3, text: 'Restaurá los 3 núcleos de luz', short: 'Núcleos' },
      { id: 'light', type: 'activate', target: 'beacon', count: 1, text: 'Encendé la linterna del faro', short: 'Luz' },
      { id: 'leviathor', type: 'defeat', target: 'boss:leviathor', count: 1, text: 'Purificá a Leviathor', short: 'Leviathor' },
      { id: 'tideFragment', type: 'collect', target: 'tideFragment', count: 1, text: 'Reclamá el Fragmento de las Mareas', short: 'Fragmento' },
    ],
    secondary: [
      { id: 'rescues', type: 'rescue', target: 'animal', count: 3, text: 'Rescatá a los 3 animales atrapados', short: 'Rescates', reward: { xp: 70, coins: 35 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 4, text: 'Encontrá las 4 huellas doradas', short: 'Huellas', reward: { xp: 80, coins: 35 } },
      { id: 'secrets', type: 'reach', target: 'secret', count: 2, text: 'Descubrí la cueva y la cofa secretas', short: 'Secretos', reward: { xp: 80, coins: 40 } },
      { id: 'coins', type: 'collect', target: 'coin', count: 180, text: 'Juntá 180 monedas', short: 'Monedas', reward: { xp: 70, coins: 30 } },
      { id: 'leviathorFlawless', type: 'defeat', target: 'boss:leviathor', count: 1, failOn: 'bossDamage', text: 'Purificá a Leviathor sin recibir daño', short: 'Leviathor sin daño', reward: { xp: 130, coins: 60 } },
    ],
    completionReward: { xp: 230, coins: 110, items: { tideFragment: 1 } },
  },
  /**
   * Mundo 4 · Nivel 10 — La Ascensión de los Titanes (paquete 10). La
   * recompensa del capítulo es el Sello del Titán (no un fragmento).
   */
  'world4-level1': {
    main: [
      { id: 'village', type: 'activate', target: 'villageLever', count: 2, text: 'Abrí el portón de la aldea congelada', short: 'Portón' },
      { id: 'reactor', type: 'activate', target: 'reactorCore', count: 3, text: 'Encendé los 3 núcleos del reactor', short: 'Reactor' },
      { id: 'poodle', type: 'defeat', target: 'boss:crystalPoodle', count: 1, text: 'Vencé al Caniche Cristalino Arcano', short: 'Caniche' },
      { id: 'titanSeal', type: 'collect', target: 'titanSeal', count: 1, text: 'Reclamá el Sello del Titán', short: 'Sello' },
    ],
    secondary: [
      { id: 'rescues', type: 'rescue', target: 'animal', count: 3, text: 'Rescatá a los 3 animales atrapados', short: 'Rescates', reward: { xp: 70, coins: 35 } },
      { id: 'goldenPaws', type: 'collect', target: 'goldenPaw', count: 4, text: 'Encontrá las 4 huellas doradas', short: 'Huellas', reward: { xp: 80, coins: 35 } },
      { id: 'runeShards', type: 'collect', target: 'runeShard', count: 3, text: 'Juntá los 3 fragmentos rúnicos', short: 'Runas', reward: { xp: 70, coins: 30 } },
      { id: 'secrets', type: 'reach', target: 'secret', count: 4, text: 'Descubrí los 4 secretos de la montaña', short: 'Secretos', reward: { xp: 90, coins: 40 } },
      { id: 'coins', type: 'collect', target: 'coin', count: 180, text: 'Juntá 180 monedas', short: 'Monedas', reward: { xp: 70, coins: 30 } },
      { id: 'poodleFlawless', type: 'defeat', target: 'boss:crystalPoodle', count: 1, failOn: 'bossDamage', text: 'Vencé al caniche sin recibir daño', short: 'Caniche sin daño', reward: { xp: 140, coins: 60 } },
    ],
    completionReward: { xp: 240, coins: 115, items: { titanSeal: 1 } },
  },
});

/** Misiones de un nivel; sin datos → sólo "llegar a la meta". */
export function getMissions(missionsId) {
  return MISSIONS[missionsId] ?? {
    main: [{ id: 'goal', type: 'reach', target: 'goal', count: 1, text: 'Llegá a la meta', short: 'Meta' }],
    secondary: [],
    completionReward: { xp: 0, coins: 0 },
  };
}
