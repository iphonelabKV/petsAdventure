/**
 * Catálogo de objetos de inventario (Data-Driven).
 *
 *   id        clave estable (se guarda en la partida: no renombrar)
 *   name      nombre visible
 *   kind      'key'        objeto de historia (fragmentos de la Gran Huella)
 *             'lore'       fragmento de historia coleccionable
 *             'consumable' se gasta al usarlo (efecto en `effect`)
 *             'accessory'  cosmético futuro para el Refugio
 *   stack     cantidad máxima que se puede tener
 *   effect    datos del efecto (los interpreta el sistema que lo use)
 *
 * Las monedas NO son un objeto: son la moneda del reino (`save.coins`).
 * Las llaves de un nivel tampoco: viven en el estado de la partida en curso.
 */
export const ITEMS = Object.freeze({
  greatPawShard: { id: 'greatPawShard', name: 'Fragmento de la Gran Huella', kind: 'key', stack: 5 },
  /** Reliquia del jefe del Mundo 1 (nivel 1-3). Se entrega una sola vez. */
  emeraldOfLife: { id: 'emeraldOfLife', name: 'Esmeralda de la Vida', kind: 'key', stack: 1 },
  /** Cristal del Sendero Encantado (Mundo 2, nivel 4). Se entrega una sola vez. */
  spiritCrystal: { id: 'spiritCrystal', name: 'Cristal Espiritual', kind: 'key', stack: 1 },
  /** Núcleo de la tormenta (Mundo 2, nivel 5). Objeto de misión: NO es un fragmento de la Gran Huella. */
  stormCore: { id: 'stormCore', name: 'Núcleo de la Tormenta', kind: 'key', stack: 1 },
  /** Segundo fragmento de la Gran Huella (Mundo 2, nivel 6). Se entrega una sola vez. */
  balanceFragment: { id: 'balanceFragment', name: 'Fragmento del Equilibrio', kind: 'key', stack: 1 },
  /**
   * Prisma Marino (Mundo 3, nivel 7): llave de tránsito hacia los Arrecifes
   * Profundos. NO es un fragmento de la Gran Huella (el tercero es del nivel 9).
   */
  marinePrism: { id: 'marinePrism', name: 'Prisma Marino', kind: 'key', stack: 1 },
  /**
   * Recompensa del nivel 8 (Arrecifes Profundos): abre el Faro del Equilibrio.
   * NO es un fragmento: el tercero queda para el nivel 9.
   */
  lighthouseKey: { id: 'lighthouseKey', name: 'Llave del Faro', kind: 'key', stack: 1 },
  /** Tercer fragmento de la Gran Huella (Mundo 3, nivel 9). Se entrega una sola vez. */
  tideFragment: { id: 'tideFragment', name: 'Fragmento de las Mareas', kind: 'key', stack: 1 },
  /** Recompensa del nivel 10 (no es un fragmento de la Gran Huella). */
  titanSeal: { id: 'titanSeal', name: 'Sello del Titán', kind: 'key', stack: 1 },
  runeShard: { id: 'runeShard', name: 'Fragmento rúnico', kind: 'material', stack: 99 },
  storyPage: { id: 'storyPage', name: 'Página de la crónica', kind: 'lore', stack: 99 },
  treat: { id: 'treat', name: 'Galletita', kind: 'consumable', stack: 9, effect: { heal: 1 } },
});

export function getItem(id) {
  return ITEMS[id] ?? null;
}
