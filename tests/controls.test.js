import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONTROL_GUIDE, GAMEPLAY_KEYS, rowKeysText } from '../src/data/controls.js';

/**
 * Los controles publicados (portal y README) deben coincidir con el código.
 * Gameplay: InputSystem lee GAMEPLAY_KEYS. Menús y mapa: cada escena escucha
 * `keydown-<TECLA>`; acá se compara la guía con el código fuente.
 */
const sceneKeys = (scene) => new Set(
  [...readFileSync(`src/scenes/${scene}.js`, 'utf8').matchAll(/keydown-([A-Z0-9]+)/g)].map((m) => m[1]),
);

describe('controles', () => {
  it('InputSystem usa GAMEPLAY_KEYS (sin teclas escritas a mano)', () => {
    const src = readFileSync('src/systems/InputSystem.js', 'utf8');
    expect(src).toContain("from '../data/controls.js'");
    expect(src).not.toMatch(/addKey\(K\.[A-Z]/);
  });

  it('cada tecla de menú/mapa documentada la escucha su escena', () => {
    CONTROL_GUIDE.flatMap((g) => g.rows).filter((r) => r.scene).forEach((row) => {
      const keys = sceneKeys(row.scene);
      row.keys.filter((k) => !['ONE', 'SEVEN'].includes(k)).forEach((k) => {
        expect(keys.has(k), `${row.scene} no escucha ${k} (${row.action})`).toBe(true);
      });
    });
  });

  it('cada tecla escuchada por el mapa y los menús está documentada', () => {
    ['WorldMapScene', 'MenuScene', 'CutsceneScene', 'VictoryScene', 'HUDScene', 'AudioSettingsScene'].forEach((scene) => {
      const documented = new Set(CONTROL_GUIDE.flatMap((g) => g.rows).filter((r) => r.scene === scene).flatMap((r) => r.keys));
      sceneKeys(scene).forEach((k) => expect(documented.has(k), `${scene}: ${k} sin documentar`).toBe(true));
    });
  });

  it('la guía de juego cubre todas las acciones de GAMEPLAY_KEYS', () => {
    const documented = new Set(CONTROL_GUIDE.find((g) => g.id === 'game').rows.flatMap((r) => r.keys));
    ['left', 'right', 'up', 'down', 'jump', 'ability', 'attack', 'secondary', 'interact', 'nextPet']
      .forEach((action) => GAMEPLAY_KEYS[action].forEach((k) => expect(documented.has(k), `${action}: ${k}`).toBe(true)));
  });

  it('texto legible', () => {
    expect(rowKeysText({ keys: ['LEFT', 'A'] })).toBe('← · A');
    expect(rowKeysText({ keys: ['LEFT', 'ONE', 'SEVEN'], range: true })).toBe('← · 1–7');
  });
});
