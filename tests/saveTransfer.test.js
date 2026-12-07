import { describe, it, expect } from 'vitest';
import { createDefaultSave, createMemoryStorage, SAVE_KEY, SAVE_VERSION } from '../src/systems/SaveSystem.js';
import {
  exportSave, parseImport, writeImportedSave, readCurrentSave, BACKUP_KEY, MAX_IMPORT_BYTES, exportFileName,
} from '../src/systems/SaveTransfer.js';

const sample = () => {
  const s = createDefaultSave(1000);
  s.coins = 42;
  s.levels['world1-level1'] = { completed: true, timesCompleted: 1, bestTimeMs: 5000, missions: {}, collected: {} };
  s.pets.alma.xp = 120;
  s.inventory.emeraldOfLife = 1;
  return s;
};

describe('exportar / importar partida', () => {
  it('ida y vuelta conserva la partida', () => {
    const text = exportSave(sample(), new Date('2026-12-06T10:00:00Z'));
    const res = parseImport(text);
    expect(res.ok).toBe(true);
    expect(res.save.coins).toBe(42);
    expect(res.save.inventory.emeraldOfLife).toBe(1);
    expect(res.summary).toMatchObject({ levelsCompleted: 1, coins: 42, totalXp: 120 });
    expect(JSON.parse(text).format).toBe('salchilandia-save');
  });

  it('acepta el JSON crudo de una partida y migra versiones viejas', () => {
    const res = parseImport(JSON.stringify({ version: 1, coins: 5, pets: { alma: { xp: 3 } } }));
    expect(res.ok).toBe(true);
    expect(res.migratedFrom).toBe(1);
    expect(res.save.version).toBe(SAVE_VERSION);
    expect(res.save.inventory).toEqual({});
    expect(res.save.cutscenesSeen).toEqual([]);
  });

  it('rechaza datos inválidos sin lanzar errores', () => {
    const cases = [
      '', '   ', 'no es json', '[]', 'null', '42', '{}',
      JSON.stringify({ format: 'otro-juego', save: {} }),
      JSON.stringify({ format: 'salchilandia-save', formatVersion: 99, save: {} }),
      JSON.stringify({ version: SAVE_VERSION + 1, coins: 1 }),
      JSON.stringify({ version: -1, coins: 1 }),
      JSON.stringify({ version: 3, coins: 'mucho' }),
      JSON.stringify({ version: 3, levels: 'x' }),
      'x'.repeat(MAX_IMPORT_BYTES + 1),
    ];
    cases.forEach((text) => {
      const res = parseImport(text);
      expect(res.ok, text.slice(0, 40)).toBe(false);
      expect(typeof res.error).toBe('string');
    });
  });

  it('no deja pasar valores dañinos: normaliza números y listas', () => {
    const res = parseImport(JSON.stringify({ version: 3, coins: -50, pets: { alma: { xp: 'x' } }, cutscenesSeen: [1, 'after_1_2', {}], selectedCharacterId: 'dragón' }));
    expect(res.ok).toBe(true);
    expect(res.save.coins).toBe(0);
    expect(res.save.pets.alma.xp).toBe(0);
    expect(res.save.cutscenesSeen).toEqual(['after_1_2']);
    expect(res.save.selectedCharacterId).toBe('alma');
  });

  it('escribir respalda la partida anterior', () => {
    const storage = createMemoryStorage({ [SAVE_KEY]: JSON.stringify(createDefaultSave(1)) });
    const { save } = parseImport(exportSave(sample()));
    expect(writeImportedSave(storage, save)).toBe(true);
    expect(JSON.parse(storage.getItem(BACKUP_KEY)).coins).toBe(0);
    expect(readCurrentSave(storage).coins).toBe(42);
  });

  it('almacenamiento lleno: devuelve false', () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error('QuotaExceeded'); } };
    expect(writeImportedSave(storage, createDefaultSave())).toBe(false);
  });

  it('nombre de archivo con fecha', () => {
    expect(exportFileName(new Date('2026-12-06T23:00:00Z'))).toBe('salchilandia-partida-2026-12-06.json');
  });
});
