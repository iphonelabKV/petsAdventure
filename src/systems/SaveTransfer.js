import { SAVE_KEY, SAVE_VERSION, migrate } from './SaveSystem.js';

/**
 * Exportar / importar la partida como archivo JSON (lógica pura).
 *
 * Por qué existe: LocalStorage es por dominio. Una partida jugada en
 * localhost no aparece en el sitio publicado (ni al revés). Con esto el
 * jugador se lleva su partida en un archivo.
 *
 * Formato del archivo (versionado e independiente del formato interno):
 *   { format: 'salchilandia-save', formatVersion: 1, exportedAt, saveVersion, save }
 *
 * Importar:
 *  - valida estructura y tamaño, rechaza partidas de versiones FUTURAS;
 *  - acepta el archivo exportado o el JSON crudo de la partida (versiones 0..actual);
 *  - migra con `migrate()` (misma regla que el juego: nunca borra campos).
 *  - NO escribe nada: devuelve un resultado; quien llama confirma con el
 *    jugador y recién después usa `writeImportedSave()` (que respalda la actual).
 */
export const EXPORT_FORMAT = 'salchilandia-save';
export const EXPORT_FORMAT_VERSION = 1;
export const MAX_IMPORT_BYTES = 512 * 1024;
export const BACKUP_KEY = `${SAVE_KEY}.backup`;

export function exportSave(saveData, now = new Date()) {
  const payload = {
    format: EXPORT_FORMAT,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    saveVersion: saveData?.version ?? SAVE_VERSION,
    save: saveData,
  };
  return JSON.stringify(payload, null, 2);
}

/** Nombre de archivo sugerido: salchilandia-partida-AAAA-MM-DD.json */
export const exportFileName = (now = new Date()) => `salchilandia-partida-${now.toISOString().slice(0, 10)}.json`;

/** Resumen legible de una partida (para confirmar antes de reemplazar). */
export function describeSave(save) {
  const levels = Object.values(save.levels ?? {}).filter((l) => l?.completed).length;
  const xp = Object.values(save.pets ?? {}).reduce((sum, p) => sum + (Number(p?.xp) || 0), 0);
  return {
    levelsCompleted: levels,
    coins: save.coins ?? 0,
    totalXp: xp,
    worldsCompleted: (save.worldsCompleted ?? []).length,
    updatedAt: Number.isFinite(save.updatedAt) ? new Date(save.updatedAt).toISOString() : null,
  };
}

const fail = (error) => ({ ok: false, error });

/**
 * @param {string} text  contenido del archivo
 * @returns {{ ok: true, save, summary, migratedFrom } | { ok: false, error }}
 */
export function parseImport(text) {
  if (typeof text !== 'string' || !text.trim()) return fail('El archivo está vacío.');
  if (text.length > MAX_IMPORT_BYTES) return fail('El archivo es demasiado grande para ser una partida.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return fail('El archivo no es un JSON válido.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail('El archivo no contiene una partida.');

  let raw = data;
  if (data.format !== undefined) {
    if (data.format !== EXPORT_FORMAT) return fail('El archivo no es una partida de Salchilandia.');
    if (!Number.isInteger(data.formatVersion) || data.formatVersion > EXPORT_FORMAT_VERSION) {
      return fail('El archivo se exportó con una versión más nueva del juego.');
    }
    raw = data.save;
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return fail('El archivo no contiene una partida.');
  const version = raw.version === undefined ? 0 : raw.version;
  if (!Number.isInteger(version) || version < 0) return fail('La versión de la partida no es válida.');
  if (version > SAVE_VERSION) return fail('La partida es de una versión más nueva del juego. Actualizá la página e intentá de nuevo.');
  // Debe parecerse a una partida: al menos uno de sus campos conocidos.
  const known = ['levels', 'pets', 'coins', 'selectedCharacterId', 'activeCharacterId', 'inventory', 'version'];
  if (!known.some((k) => k in raw)) return fail('El archivo no contiene una partida.');
  const typeChecks = [['levels', 'object'], ['pets', 'object'], ['inventory', 'object'], ['coins', 'number']];
  const wrong = typeChecks.find(([k, t]) => k in raw && raw[k] !== null && typeof raw[k] !== t);
  if (wrong) return fail(`El campo "${wrong[0]}" de la partida no es válido.`);

  let save;
  try {
    save = migrate(structuredClone(raw));
  } catch {
    return fail('No se pudo leer la partida.');
  }
  return { ok: true, save, summary: describeSave(save), migratedFrom: version };
}

/**
 * Escribe la partida importada. Antes respalda la actual en BACKUP_KEY.
 * @returns {boolean} false si el almacenamiento falló.
 */
export function writeImportedSave(storage, save) {
  try {
    const current = storage.getItem(SAVE_KEY);
    if (current) storage.setItem(BACKUP_KEY, current);
    storage.setItem(SAVE_KEY, JSON.stringify({ ...save, updatedAt: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

/** Lee la partida actual (migrada) o null si no hay. */
export function readCurrentSave(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    return raw ? migrate(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
