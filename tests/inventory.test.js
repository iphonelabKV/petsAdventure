import { describe, it, expect } from 'vitest';
import SaveSystem, { createMemoryStorage, migrate, SAVE_KEY, SAVE_VERSION } from '../src/systems/SaveSystem.js';
import InventorySystem from '../src/systems/InventorySystem.js';
import { mergeRewards, applyReward } from '../src/systems/RewardSystem.js';
import ProgressionSystem from '../src/systems/ProgressionSystem.js';
import { ITEMS } from '../src/data/items/index.js';

const fresh = () => new SaveSystem(createMemoryStorage());

describe('InventorySystem', () => {
  it('suma, cuenta y quita objetos del catálogo', () => {
    const inv = new InventorySystem(fresh());
    expect(inv.add('storyPage', 2)).toBe(2);
    expect(inv.count('storyPage')).toBe(2);
    expect(inv.remove('storyPage')).toBe(true);
    expect(inv.count('storyPage')).toBe(1);
    expect(inv.remove('storyPage', 5)).toBe(false);
  });

  it('respeta el tope de cada objeto', () => {
    const inv = new InventorySystem(fresh());
    expect(inv.add('greatPawShard', 9)).toBe(ITEMS.greatPawShard.stack);
    expect(inv.add('greatPawShard', 1)).toBe(0);
  });

  it('ignora objetos desconocidos y cantidades inválidas', () => {
    const inv = new InventorySystem(fresh());
    expect(inv.add('dragonEgg', 1)).toBe(0);
    expect(inv.add('treat', -3)).toBe(0);
    expect(inv.list()).toEqual([]);
  });

  it('borra la entrada al llegar a cero y lista para la interfaz', () => {
    const inv = new InventorySystem(fresh());
    inv.add('treat', 1);
    expect(inv.list()).toEqual([expect.objectContaining({ id: 'treat', count: 1, kind: 'consumable' })]);
    inv.remove('treat');
    expect(inv.items).toEqual({});
  });
});

describe('RewardSystem', () => {
  it('acumula recompensas en un único formato', () => {
    const r = mergeRewards({ coins: 5, xp: 10 }, null, { coins: 2, items: { treat: 1 } }, { items: { treat: 2 } });
    expect(r).toEqual({ coins: 7, xp: 10, items: { treat: 3 } });
  });

  it('cobra monedas y objetos en la partida', () => {
    const save = fresh();
    const paid = applyReward(save, { coins: 12, items: { storyPage: 1 } });
    expect(save.data.coins).toBe(12);
    expect(save.data.inventory).toEqual({ storyPage: 1 });
    expect(paid.items).toEqual({ storyPage: 1 });
  });

  it('el cierre de nivel informa los objetos entregados', () => {
    const progression = new ProgressionSystem(fresh());
    const report = progression.completeLevel({ levelId: 'world1-level1', missions: [], collected: {}, usedPets: ['alma'] });
    expect(report.items).toEqual({});
    expect(report.coins).toBeGreaterThanOrEqual(0);
  });
});

describe('Guardado v2+', () => {
  it('la versión actual incluye inventario', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(2);
    expect(fresh().data.inventory).toEqual({});
  });

  it('migra una partida v1 sin perder datos', () => {
    const v1 = { version: 1, coins: 40, pets: { alma: { xp: 120 } }, levels: { 'world1-level1': { completed: true } }, selectedCharacterId: 'zulu' };
    const storage = createMemoryStorage({ [SAVE_KEY]: JSON.stringify(v1) });
    const save = new SaveSystem(storage);
    expect(save.data.version).toBe(SAVE_VERSION);
    expect(save.data.coins).toBe(40);
    expect(save.data.pets.alma.xp).toBe(120);
    expect(save.data.levels['world1-level1'].completed).toBe(true);
    expect(save.data.selectedCharacterId).toBe('zulu');
    expect(save.data.inventory).toEqual({});
  });

  it('limpia cantidades inválidas del inventario', () => {
    const out = migrate({ version: 2, inventory: { treat: 2, storyPage: -1, greatPawShard: 'x' } });
    expect(out.inventory).toEqual({ treat: 2 });
  });
});

describe('Guardado v3', () => {
  it('migra una partida v2 agregando escenas vistas y mundos completos', () => {
    const v2 = { version: 2, coins: 7, inventory: { treat: 1 }, levels: { 'world1-level2': { completed: true } } };
    const out = migrate(v2);
    expect(out.version).toBe(3);
    expect(out.cutscenesSeen).toEqual([]);
    expect(out.worldsCompleted).toEqual([]);
    expect(out.inventory).toEqual({ treat: 1 });
    expect(out.levels['world1-level2'].completed).toBe(true);
  });

  it('limpia ids inválidos o repetidos', () => {
    const out = migrate({ version: 3, cutscenesSeen: ['a', 'a', 3, null], worldsCompleted: 'x' });
    expect(out.cutscenesSeen).toEqual(['a']);
    expect(out.worldsCompleted).toEqual([]);
  });
});
