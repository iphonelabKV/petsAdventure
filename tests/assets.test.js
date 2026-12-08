import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import {
  packOf, levelNumber, bootAssets, levelAssets, allBuiltAssets, cutsceneArt, nextBuiltLevel, artEntries, CUTSCENE_IMAGE_KEYS, BOOT_PACK,
} from '../src/data/art/assetGroups.js';
import { LEVEL_SEQUENCE } from '../src/data/progression/worlds.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { LEVEL_AUDIO } from '../src/data/audio/index.js';
import { ENEMY_TYPES, BOSS_TYPES, PROJECTILES } from '../src/data/enemies/enemyTypes.js';
import { ENEMY_PACKS, ATLASES } from '../src/data/art/artAssets.js';
import { LEVELS } from '../src/data/levels/index.js';

const keys = (set) => new Set(set.art.map((e) => e.key));
const built = LEVEL_SEQUENCE.filter((l) => l.levelDataId);

describe('Carga diferida: grupos de recursos', () => {
  it('el paquete sale de la ruta', () => {
    expect(packOf('assets/art/ui/ui.png')).toBe(0);
    expect(packOf('assets/world1/level2/objects.png')).toBe(2);
    expect(packOf('assets/world2/level6/boss.png')).toBe(6);
    expect(levelNumber('world1-level1')).toBe(1);
    expect(levelNumber('world2-level3')).toBe(6);
    expect(BOOT_PACK).toBe(3);
  });

  it('todos los archivos declarados existen', () => {
    artEntries().forEach((e) => {
      const files = e.type === 'atlas' ? [e.image, e.json] : [e.path];
      files.forEach((f) => expect(existsSync(`public/${f}`), f).toBe(true));
    });
  });

  it('el arranque trae el Mundo 1 y no los mundos siguientes ni ilustraciones', () => {
    const boot = bootAssets();
    expect(boot.art.every((e) => e.pack <= BOOT_PACK)).toBe(true);
    expect(boot.art.some((e) => CUTSCENE_IMAGE_KEYS.has(e.key))).toBe(false);
    expect(keys(boot).has(ATLASES.L3_OBJECTS.key)).toBe(true); // íconos de armas del HUD
    expect(keys(boot).has(ATLASES.L4_OBJECTS.key)).toBe(false);
    // Escudo y planeo de Paloma: se usan en todos los niveles (reporte: el escudo rompía el juego en el Mundo 1).
    expect(keys(boot).has(ATLASES.L5_OBJECTS.key)).toBe(true);
    const audio = new Set(boot.audio.map((a) => a.key));
    expect(audio.has('audio-music-menu')).toBe(true);
    expect(audio.has('audio-music-bosque_susurros')).toBe(false);
  });

  it('cada nivel construido tiene todo su arte (enemigos, jefe, proyectiles, tema) y su audio', () => {
    built.forEach((entry) => {
      const set = levelAssets(entry.id);
      const art = keys(set);
      const level = LEVELS[entry.levelDataId];
      (level.enemies ?? []).forEach((e) => {
        const pack = ENEMY_PACKS[ENEMY_TYPES[e.type].pack ?? 'l2'];
        expect(art.has(pack.atlas.key), `${entry.id}: ${e.type}`).toBe(true);
      });
      const boss = level.boss && BOSS_TYPES[level.boss.type];
      if (boss?.art) expect(art.has(boss.art.atlas), `${entry.id}: jefe`).toBe(true);
      Object.values(PROJECTILES).filter((p) => p.atlas).forEach((p) => {
        // Los proyectiles de paquetes anteriores siempre están; los del propio, también.
        if (packOf(artEntries().find((e) => e.key === p.atlas)?.image ?? '') <= levelNumber(entry.id)) expect(art.has(p.atlas)).toBe(true);
      });
      const a = LEVEL_AUDIO[entry.id];
      const audio = new Set(set.audio.map((f) => f.id));
      [a.music, a.ambience, a.boss].filter(Boolean).forEach((id) => expect(audio.has(id), `${entry.id}: ${id}`).toBe(true));
    });
  });

  it('las ilustraciones se piden por escena y existen', () => {
    Object.keys(CUTSCENES).forEach((id) => {
      const art = cutsceneArt(id);
      if (CUTSCENES[id].imageKey) {
        expect(art, id).toBeTruthy();
        expect(existsSync(`public/${art.path}`), art.path).toBe(true);
      }
    });
    expect(allBuiltAssets().art.some((e) => CUTSCENE_IMAGE_KEYS.has(e.key))).toBe(false);
  });

  it('precarga: el siguiente nivel construido', () => {
    expect(nextBuiltLevel('world1-level3')).toBe('world2-level1');
    expect(nextBuiltLevel(built.at(-1).id)).toBeNull();
  });
});
