import { CHARACTER_ORDER, DEFAULT_CHARACTER_ID } from '../data/characters.js';

/**
 * Guardado persistente (LocalStorage). Lógica pura con almacenamiento
 * inyectable: en el juego se usa `window.localStorage`, en las pruebas un
 * objeto en memoria.
 *
 * Compatibilidad:
 *  - Cada partida lleva `version`. `migrate()` lleva cualquier versión
 *    anterior (o una partida sin versión) a la actual, paso a paso.
 *  - Campos faltantes se completan con valores por defecto; campos
 *    desconocidos (de versiones futuras) se conservan.
 *  - Si el JSON está roto, se respalda en `<key>.corrupt` y se empieza de cero
 *    (nunca se pierde en silencio).
 *  - Mascotas o niveles nuevos que no estaban en la partida se agregan solos.
 */
export const SAVE_KEY = 'salchilandia.save';
export const SAVE_VERSION = 3;

export function createDefaultSave(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    selectedCharacterId: DEFAULT_CHARACTER_ID,
    coins: 0,
    /** Niveles completados: { [levelId]: LevelRecord } */
    levels: {},
    /** Experiencia por mascota: { [characterId]: { xp } } */
    pets: Object.fromEntries(CHARACTER_ORDER.map((id) => [id, { xp: 0 }])),
    /** Partida en curso (checkpoint): { levelId, checkpointIndex, characterId, state } | null */
    run: null,
    /** Inventario: { [itemId]: cantidad } (catálogo en data/items) */
    inventory: {},
    /** Escenas narrativas ya vistas (ids de data/cutscenes). Se pueden repetir desde el mapa. */
    cutscenesSeen: [],
    /** Mundos completados (ids). El desbloqueo de niveles se deriva de `levels`. */
    worldsCompleted: [],
    // companionId: compañero autónomo elegido (Mundo 3+); null = modo solitario.
    settings: { missionLogExpanded: false, companionId: 'zulu', companionMode: 'offensive' },
  };
}

/** Registro de un nivel completado. */
export function createLevelRecord() {
  return {
    completed: false,
    timesCompleted: 0,
    bestTimeMs: null,
    missions: {},      // { [objectiveId]: true } objetivos cumplidos alguna vez
    collected: {},     // { goldenPaw: ['gp1', …], chest: […] } coleccionables permanentes
  };
}

/**
 * Migraciones: MIGRATIONS[n] lleva una partida de versión n a n+1.
 * v0 = cualquier dato previo sin versión (el prototipo sólo recordaba la mascota).
 */
const MIGRATIONS = {
  0: (old) => {
    const fresh = createDefaultSave(old?.createdAt ?? Date.now());
    if (old && typeof old.activeCharacterId === 'string') fresh.selectedCharacterId = old.activeCharacterId;
    if (old && typeof old.selectedCharacterId === 'string') fresh.selectedCharacterId = old.selectedCharacterId;
    return fresh;
  },
  // v1 → v2: aparece el inventario. No se toca nada más.
  1: (old) => ({ ...old, inventory: {} }),
  // v2 → v3: escenas vistas y mundos completados. No se toca nada más.
  2: (old) => ({ ...old, cutscenesSeen: [], worldsCompleted: [] }),
};

/** Lleva cualquier objeto a una partida válida de la versión actual. */
export function migrate(data) {
  let save = data && typeof data === 'object' ? data : {};
  let version = Number.isInteger(save.version) ? save.version : 0;
  while (version < SAVE_VERSION) {
    save = MIGRATIONS[version](save);
    version += 1;
    save.version = version;
  }
  return normalize(save);
}

/** Completa campos faltantes sin borrar los desconocidos. */
function normalize(save) {
  const defaults = createDefaultSave(save.createdAt ?? Date.now());
  const out = { ...defaults, ...save };
  out.pets = { ...defaults.pets };
  Object.entries(save.pets ?? {}).forEach(([id, pet]) => {
    out.pets[id] = { xp: Math.max(0, Number(pet?.xp) || 0) };
  });
  out.levels = {};
  Object.entries(save.levels ?? {}).forEach(([id, record]) => {
    out.levels[id] = { ...createLevelRecord(), ...record };
  });
  out.settings = { ...defaults.settings, ...(save.settings ?? {}) };
  out.coins = Math.max(0, Number(save.coins) || 0);
  const ids = (list) => [...new Set((Array.isArray(list) ? list : []).filter((v) => typeof v === 'string'))];
  out.cutscenesSeen = ids(save.cutscenesSeen);
  out.worldsCompleted = ids(save.worldsCompleted);
  out.inventory = {};
  Object.entries(save.inventory ?? {}).forEach(([id, n]) => {
    const count = Math.floor(Number(n));
    if (count > 0) out.inventory[id] = count;
  });
  if (!CHARACTER_ORDER.includes(out.selectedCharacterId)) out.selectedCharacterId = DEFAULT_CHARACTER_ID;
  if (out.run && (typeof out.run !== 'object' || typeof out.run.levelId !== 'string')) out.run = null;
  return out;
}

/** Almacenamiento en memoria (pruebas / navegador sin LocalStorage). */
export function createMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    dump: () => Object.fromEntries(data),
  };
}

export default class SaveSystem {
  /**
   * @param storage objeto con getItem/setItem/removeItem (LocalStorage-like)
   * @param key     clave de almacenamiento
   */
  constructor(storage, key = SAVE_KEY) {
    this.storage = storage ?? createMemoryStorage();
    this.key = key;
    this.data = this.#load();
  }

  #load() {
    let raw = null;
    try {
      raw = this.storage.getItem(this.key);
    } catch {
      return createDefaultSave();
    }
    if (raw == null) return createDefaultSave();
    try {
      return migrate(JSON.parse(raw));
    } catch {
      try { this.storage.setItem(`${this.key}.corrupt`, raw); } catch { /* sin espacio: se ignora */ }
      this.loadError = 'corrupt';
      return createDefaultSave();
    }
  }

  /** Escribe la partida. Devuelve false si el almacenamiento falló (lleno, privado…). */
  save() {
    this.data.updatedAt = Date.now();
    try {
      this.storage.setItem(this.key, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  /** Borra todo y empieza de cero. */
  reset() {
    this.data = createDefaultSave();
    return this.save();
  }

  levelRecord(levelId) {
    if (!this.data.levels[levelId]) this.data.levels[levelId] = createLevelRecord();
    return this.data.levels[levelId];
  }

  petXp(characterId) {
    return this.data.pets[characterId]?.xp ?? 0;
  }

  addPetXp(characterId, amount) {
    if (!this.data.pets[characterId]) this.data.pets[characterId] = { xp: 0 };
    this.data.pets[characterId].xp += Math.max(0, Math.floor(amount));
    return this.data.pets[characterId].xp;
  }
}

/** Instancia compartida del juego (LocalStorage si existe). */
let shared = null;
export function getSave() {
  if (!shared) {
    let storage = null;
    try {
      storage = typeof window !== 'undefined' ? window.localStorage : null;
    } catch {
      storage = null;
    }
    shared = new SaveSystem(storage ?? createMemoryStorage());
  }
  return shared;
}

/**
 * Olvida la instancia compartida: la próxima llamada a getSave() vuelve a
 * leer el almacenamiento. Lo usa el portal después de importar una partida
 * (el juego se vuelve a crear y debe ver los datos nuevos).
 */
export function resetSharedSave() {
  shared = null;
}
