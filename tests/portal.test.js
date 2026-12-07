import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { worldList, worldStatus, projectStatus, projectSummary, bestiary, characterList } from '../portal/data/gameData.js';
import { WORLDS } from '../src/data/progression/worlds.js';
import { LEVELS } from '../src/data/levels/index.js';
import { GALLERY, galleryImage, galleryThumb } from '../portal/content/gallery.js';
import { FUTURE_BOSSES } from '../portal/content/catalog.js';
import { BOSS_TYPES } from '../src/data/enemies/enemyTypes.js';

const pub = (url) => join('public', url);
const built = (w) => w.levels.filter((l) => l.levelDataId && LEVELS[l.levelDataId]).length;

describe('Portal sincronizado con los datos del juego', () => {
  it('el estado de cada mundo sale de sus niveles construidos', () => {
    WORLDS.forEach((w) => {
      const s = worldStatus(w).id;
      if (built(w) === w.levels.length) expect(s, w.id).toBe('available');
      else if (built(w) > 0) expect(s, w.id).toBe('inProgress');
      else expect(['next', 'planned'], w.id).toContain(s);
    });
    // Sólo un mundo puede ser "próximamente".
    expect(worldList().filter((w) => w.status.id === 'next').length).toBeLessThanOrEqual(1);
  });

  it('la frase de estado nombra los mundos disponibles y coincide con el resumen', () => {
    const status = projectStatus();
    const summary = projectSummary();
    expect(status.available.length).toBe(summary.worldsAvailable);
    expect(status.playableLevels.length).toBe(summary.levelsBuilt);
    status.available.forEach((w) => expect(status.sentence).toContain(w.name));
    expect(status.stage).toMatch(/^En desarrollo/);
  });

  it('ningún texto del portal fija "Mundo 1 jugable" a mano', () => {
    const files = ['portal/site.config.js', ...readdirSync('portal/pages').map((f) => `portal/pages/${f}`)];
    files.forEach((f) => expect(readFileSync(f, 'utf8'), f).not.toMatch(/Mundo 1 (jugable|completo)|sólo el Mundo 1/i));
  });

  it('los jefes que ya existen no figuran como futuros', () => {
    Object.keys(FUTURE_BOSSES).forEach((id) => expect(BOSS_TYPES[id], id).toBeUndefined());
  });

  it('todo mundo jugable tiene portada, relato, mecánicas y fragmento con imagen', () => {
    worldList().filter((w) => w.levelsBuilt > 0).forEach((w) => {
      expect(w.banner, w.id).toBeTruthy();
      expect(existsSync(pub(w.banner)), w.banner).toBe(true);
      expect(w.story, w.id).toBeTruthy();
      expect(w.mechanics.length, w.id).toBeGreaterThan(0);
      if (w.status.id === 'available') {
        expect(w.fragment?.item, w.id).toBeTruthy();
        expect(existsSync(pub(w.fragment.image)), w.fragment.image).toBe(true);
      }
    });
  });

  it('el bestiario tiene imagen para cada enemigo y jefe del juego', () => {
    const { enemies, bosses } = bestiary();
    [...enemies, ...bosses].forEach((e) => expect(existsSync(pub(e.image)), e.image).toBe(true));
    enemies.forEach((e) => expect(e.appearances.length, `${e.id} sin nivel`).toBeGreaterThan(0));
  });

  it('las fichas de las mascotas tienen retrato y pose', () => {
    characterList().forEach((c) => [c.portrait, c.pose].forEach((p) => expect(existsSync(pub(p)), p).toBe(true)));
  });

  it('galería: cada captura tiene fuente, versión web, miniatura y mundo válido', () => {
    const worldIds = new Set(WORLDS.map((w) => w.id));
    GALLERY.forEach((g) => {
      expect(existsSync(g.source), g.source).toBe(true);
      expect(existsSync(pub(galleryImage(g))), g.id).toBe(true);
      expect(existsSync(pub(galleryThumb(g))), g.id).toBe(true);
      expect(g.world === null || worldIds.has(g.world), g.id).toBe(true);
    });
    // Cada mundo jugable tiene capturas propias.
    worldList().filter((w) => w.levelsBuilt > 0).forEach((w) => expect(GALLERY.some((g) => g.world === w.id), w.id).toBe(true));
  });
});
