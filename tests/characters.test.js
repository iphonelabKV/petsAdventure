import { describe, it, expect } from 'vitest';
import {
  CHARACTERS, CHARACTER_ORDER, DEFAULT_CHARACTER_ID, SILHOUETTES,
  getCharacter, getStatRatings, maxJumpHeight,
} from '../src/data/characters.js';
import { TEST_LEVEL } from '../src/data/levels/testLevel.js';

// Constantes duplicadas a propósito para no importar config (que lee window).
const GRAVITY_Y = 1100;
const TILE_SIZE = 16;

describe('roster de personajes (CLAUDE.md §4)', () => {
  it('tiene exactamente 7 personajes con ids únicos', () => {
    expect(CHARACTER_ORDER).toHaveLength(7);
    expect(new Set(CHARACTER_ORDER).size).toBe(7);
    CHARACTER_ORDER.forEach((id) => expect(CHARACTERS[id].id).toBe(id));
  });

  it('Jumper Wire Estanito es un único personaje (gato gris)', () => {
    const cats = Object.values(CHARACTERS).filter((c) => /jumper|estanito/i.test(c.name));
    expect(cats).toHaveLength(1);
    expect(cats[0].name).toBe('Jumper Wire Estanito');
    expect(cats[0].species).toBe('gato');
    expect(cats[0].description).toMatch(/gris/i);
  });

  it('respeta las definiciones de identidad visual', () => {
    expect(getCharacter('alma').description).toMatch(/salchicha marrón clara/i);
    expect(getCharacter('alma').placeholder.silhouette).toBe(SILHOUETTES.DACHSHUND);
    expect(getCharacter('lilo').description).toMatch(/salchicha marrón oscura/i);
    expect(getCharacter('lilo').placeholder.silhouette).toBe(SILHOUETTES.DACHSHUND);
    expect(getCharacter('zulu').description).toMatch(/salchicha gris/i);
    expect(getCharacter('zulu').placeholder.silhouette).toBe(SILHOUETTES.DACHSHUND);
    expect(getCharacter('paloma').description).toMatch(/border collie negra y blanca/i);
    expect(getCharacter('manchis').species).toBe('gato');
    expect(getCharacter('poli').species).toBe('gato');
    expect(getCharacter('poli').description).toMatch(/gata/i);
  });

  it('cada personaje tiene stats válidos y un placeholder distinto', () => {
    const looks = new Set();
    Object.values(CHARACTERS).forEach((c) => {
      ['maxSpeed', 'acceleration', 'deceleration', 'jumpVelocity'].forEach((k) => {
        expect(c.stats[k], `${c.id}.${k}`).toBeGreaterThan(0);
      });
      expect(c.stats.airControl).toBeGreaterThan(0);
      expect(c.stats.airControl).toBeLessThanOrEqual(1);
      looks.add(`${c.placeholder.silhouette}-${c.placeholder.main}`);
      Object.values(getStatRatings(c)).forEach((r) => {
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThanOrEqual(1);
      });
    });
    expect(looks.size).toBe(7);
  });

  it('el personaje por defecto existe', () => {
    expect(() => getCharacter(DEFAULT_CHARACTER_ID)).not.toThrow();
    expect(() => getCharacter('nadie')).toThrow();
  });

  it('todos pueden subir los escalones de 4 tiles del nivel de prueba (ruta principal)', () => {
    // Hitbox ~85% del dibujo; basta con que los pies superen el borde del escalón.
    Object.values(CHARACTERS).forEach((c) => {
      expect(maxJumpHeight(c, GRAVITY_Y), c.id).toBeGreaterThan(4 * TILE_SIZE);
    });
  });
});

describe('nivel de prueba', () => {
  it('spawn y meta están dentro del mundo', () => {
    const { spawn, goal, widthTiles, heightTiles } = TEST_LEVEL;
    [spawn, goal].forEach((p) => {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(widthTiles);
      expect(p.y).toBeLessThan(heightTiles);
    });
  });
});
