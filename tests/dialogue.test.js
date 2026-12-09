import { describe, it, expect } from 'vitest';
import DialogueRunner from '../src/systems/DialogueRunner.js';
import { CUTSCENES, getCutscene, cutscenesOfWorld } from '../src/data/cutscenes/index.js';
import { LEVEL_SEQUENCE } from '../src/data/progression/worlds.js';

const pages = [{ speaker: 'Alma', text: 'Hola' }, { speaker: 'Zulu', text: 'Vamos' }];

describe('DialogueRunner', () => {
  it('escribe el texto de a poco', () => {
    const d = new DialogueRunner(pages, { charsPerSecond: 10 });
    d.update(200);
    expect(d.visibleText).toBe('Ho');
    expect(d.typing).toBe(true);
  });

  it('avanzar completa la página antes de pasar a la siguiente', () => {
    const d = new DialogueRunner(pages);
    expect(d.advance()).toBe('typing-complete');
    expect(d.visibleText).toBe('Hola');
    expect(d.advance()).toBe('next');
    expect(d.page.speaker).toBe('Zulu');
    expect(d.visibleText).toBe('');
  });

  it('termina en la última página y omitir termina siempre', () => {
    const d = new DialogueRunner(pages);
    d.advance(); d.advance(); d.advance();
    expect(d.advance()).toBe('end');
    expect(d.finished).toBe(true);
    const s = new DialogueRunner(pages);
    expect(s.skip()).toBe('end');
    expect(s.finished).toBe(true);
  });

  it('no avanza solo (sin autoavance)', () => {
    const d = new DialogueRunner(pages);
    d.update(60000);
    expect(d.index).toBe(0);
  });
});

describe('Escenas narrativas (datos)', () => {
  it('las tres escenas del storyboard existen con páginas e ilustración', () => {
    ['after_1_2', 'before_boss', 'after_1_3'].forEach((id) => {
      const c = getCutscene(id);
      expect(c.pages.length).toBeGreaterThan(0);
      expect(c.imageKey).toBeTruthy();
      c.pages.forEach((p) => { expect(p.speaker).toBeTruthy(); expect(p.text).toBeTruthy(); });
    });
    expect(cutscenesOfWorld('world1').map((c) => c.id)).toEqual(['after_1_2', 'before_boss', 'after_1_3']);
  });

  it('toda escena referida por un nivel existe', () => {
    LEVEL_SEQUENCE.forEach((l) => Object.values(l.cutscenes ?? {}).forEach((id) => expect(CUTSCENES[id]).toBeTruthy()));
  });

  it('los hablantes son del roster canónico de siete (o narrador/villano)', () => {
    const allowed = new Set(['Narrador', 'Espantapájaros', 'Guardián Ciervo', 'Liria', 'Guardián de las Raíces', 'Krakor', 'Leviathor', 'Caniche Cristalino', 'Alma', 'Zulu', 'Lilo', 'Paloma', 'Jumper Wire Estanito', 'Manchis', 'Poli']);
    Object.values(CUTSCENES).forEach((c) => c.pages.forEach((p) => expect(allowed.has(p.speaker)).toBe(true)));
  });
});
