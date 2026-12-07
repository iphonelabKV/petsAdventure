import { describe, it, expect } from 'vitest';
import { createPauseState } from '../src/platform/pauseState.js';
import { stickDirections } from '../src/platform/stick.js';
import { touchContext, actionButtons, PAUSE_ACTIONS } from '../src/platform/touchModel.js';
import { KEY_CODES } from '../src/platform/keys.js';
import { GAMEPLAY_KEYS } from '../src/data/controls.js';

describe('Pausa por motivos', () => {
  it('pausa con el primer motivo y sólo continúa al quitar el último', () => {
    const p = createPauseState();
    expect(p.add('focus')).toBe(true);
    expect(p.add('hidden')).toBe(false);
    expect(p.remove('focus')).toBe(false);
    expect(p.paused).toBe(true);
    expect(p.remove('hidden')).toBe(true);
    expect(p.paused).toBe(false);
  });

  it('quitar un motivo que no estaba no reanuda nada', () => {
    const p = createPauseState();
    p.add('touch-menu');
    expect(p.remove('portrait')).toBe(false);
    expect(p.reasons).toEqual(['touch-menu']);
  });
});

describe('Palanca virtual', () => {
  const R = 100;
  it('zona muerta en el centro', () => {
    expect(stickDirections(10, 10, R)).toEqual({ left: false, right: false, up: false, down: false });
  });
  it('horizontal sin saltar; arriba sólo con recorrido y casi vertical', () => {
    expect(stickDirections(70, 0, R)).toMatchObject({ right: true, up: false });
    expect(stickDirections(-70, -40, R)).toMatchObject({ left: true, up: false });
    expect(stickDirections(0, -80, R)).toMatchObject({ up: true, left: false, right: false });
    expect(stickDirections(0, -40, R).up).toBe(false);
    expect(stickDirections(10, 80, R).down).toBe(true);
  });
});

describe('Controles táctiles', () => {
  it('contexto según escenas activas', () => {
    expect(touchContext([])).toBe('none');
    expect(touchContext(['PreloadScene'])).toBe('none');
    expect(touchContext(['GameScene', 'HUDScene', 'AssetLoaderScene'])).toBe('gameplay');
    expect(touchContext(['HUDScene', 'CutsceneScene', 'AssetLoaderScene'])).toBe('menu');
    expect(touchContext(['MenuScene', 'AssetLoaderScene'])).toBe('menu');
  });

  it('cada botón y acción de pausa usa una tecla real del juego', () => {
    const gameplayKeys = new Set(Object.values(GAMEPLAY_KEYS).flat());
    const named = { Space: 'SPACE', KeyJ: 'J', KeyQ: 'Q', KeyE: 'E', KeyK: 'K', Tab: 'TAB' };
    actionButtons({ secondary: true }).forEach((b) => {
      expect(KEY_CODES[b.code], b.id).toBeDefined();
      expect(gameplayKeys.has(named[b.code]), `${b.id} → ${b.code}`).toBe(true);
    });
    PAUSE_ACTIONS.filter((a) => a.code).forEach((a) => expect(KEY_CODES[a.code], a.id).toBeDefined());
  });

  it('el ataque secundario sólo aparece desbloqueado', () => {
    expect(actionButtons().find((b) => b.id === 'secondary').visible).toBe(false);
    expect(actionButtons({ secondary: true }).find((b) => b.id === 'secondary').visible).toBe(true);
  });
});
