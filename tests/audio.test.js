import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import {
  AUDIO_CATALOG, AUDIO_CUES, LEVEL_AUDIO, SCENE_MUSIC, CUTSCENE_MUSIC, audioFiles, collectCue, levelAudio, SPECIES_VOICE,
} from '../src/data/audio/index.js';
import {
  DEFAULT_AUDIO_SETTINGS, sanitizeAudioSettings, effectiveVolume, loadAudioSettings, saveAudioSettings, createThrottle, AUDIO_SETTINGS_KEY,
} from '../src/systems/audio/audioSettings.js';
import { createMemoryStorage } from '../src/systems/SaveSystem.js';
import { LEVEL_SEQUENCE } from '../src/data/progression/worlds.js';
import { CUTSCENES } from '../src/data/cutscenes/index.js';
import { CHARACTERS } from '../src/data/characters.js';

describe('Catálogo de audio', () => {
  it('todos los archivos existen en public/ (79, con el ambiente de cristal)', () => {
    const files = audioFiles();
    expect(files).toHaveLength(79);
    files.forEach((f) => expect(existsSync(`public/${f.path}`), f.path).toBe(true));
    expect(new Set(files.map((f) => f.key)).size).toBe(files.length);
  });

  it('música y ambientes en bucle; efectos y UI no', () => {
    Object.values(AUDIO_CATALOG.music).forEach((e) => expect(e.loop).toBe(true));
    Object.values(AUDIO_CATALOG.ambience).forEach((e) => expect(e.loop).toBe(true));
    expect(AUDIO_CATALOG.ambience.crystal).toBeTruthy();
    expect(AUDIO_CATALOG.effects.crystal).toBeTruthy();
  });

  it('cada cue apunta a un sonido existente', () => {
    Object.entries(AUDIO_CUES).forEach(([id, cue]) => {
      expect(AUDIO_CATALOG[cue.category ?? 'effects'][cue.sound], id).toBeTruthy();
    });
  });

  it('coleccionables: tesoros y corazón', () => {
    expect(collectCue('coin')).toBe('collect:coin');
    expect(collectCue('stormCore')).toBe('collect:treasure');
    expect(collectCue('heart')).toBe(null);
  });

  it('voces sólo por especie verificada', () => {
    Object.values(CHARACTERS).forEach((c) => expect(SPECIES_VOICE[c.species], c.id).toBeTruthy());
  });
});

describe('Audio por nivel (requisito de todo nivel nuevo)', () => {
  it('los 15 niveles tienen música, ambiente y pasos válidos', () => {
    LEVEL_SEQUENCE.forEach(({ id }) => {
      const a = LEVEL_AUDIO[id];
      expect(a, id).toBeTruthy();
      expect(AUDIO_CATALOG.music[a.music], id).toBeTruthy();
      expect(AUDIO_CATALOG.ambience[a.ambience], id).toBeTruthy();
      expect(AUDIO_CATALOG.effects[`step_${a.steps}`], id).toBeTruthy();
      if (a.boss) expect(AUDIO_CATALOG.music[a.boss], id).toBeTruthy();
    });
  });

  it('los niveles de jefe tienen música de jefe', () => {
    LEVEL_SEQUENCE.filter((l) => l.bossLevel).forEach(({ id }) => expect(LEVEL_AUDIO[id].boss, id).toMatch(/^boss_/));
  });

  it('tabla del paquete', () => {
    expect(levelAudio('world1-level1')).toMatchObject({ music: 'villa_patitas', ambience: 'village' });
    expect(levelAudio('world1-level3')).toMatchObject({ ambience: 'mill', boss: 'boss_1' });
    expect(levelAudio('world2-level2')).toMatchObject({ music: 'bosque_susurros', ambience: 'forest' });
    expect(levelAudio('desconocido').music).toBe('villa_patitas');
  });

  it('escenas y cinemáticas usan música existente', () => {
    [...Object.values(SCENE_MUSIC), ...Object.values(CUTSCENE_MUSIC)]
      .forEach((m) => expect(AUDIO_CATALOG.music[m], m).toBeTruthy());
    Object.keys(CUTSCENE_MUSIC).filter((k) => k !== 'default')
      .forEach((id) => expect(CUTSCENES[id], id).toBeTruthy());
  });
});

describe('Preferencias de audio', () => {
  it('valores iniciales del paquete', () => {
    expect(DEFAULT_AUDIO_SETTINGS).toMatchObject({ master: 0.8, music: 0.4, ambience: 0.25, effects: 0.65, ui: 0.55, muted: false });
  });

  it('normaliza basura y limita a 0..1', () => {
    expect(sanitizeAudioSettings(null)).toEqual({ ...DEFAULT_AUDIO_SETTINGS });
    expect(sanitizeAudioSettings({ master: 3, music: -1, ui: 'x', muted: 'si' }))
      .toMatchObject({ master: 1, music: 0, ui: 0.55, muted: false });
  });

  it('volumen efectivo y silencio', () => {
    const s = sanitizeAudioSettings({ master: 0.5, effects: 0.5 });
    expect(effectiveVolume(s, 'effects', 0.8)).toBeCloseTo(0.2);
    expect(effectiveVolume({ ...s, muted: true }, 'effects')).toBe(0);
  });

  it('guarda y carga; tolera datos rotos y almacenamiento caído', () => {
    const store = createMemoryStorage();
    expect(saveAudioSettings({ ...DEFAULT_AUDIO_SETTINGS, music: 0.1, muted: true }, store)).toBe(true);
    expect(loadAudioSettings(store)).toMatchObject({ music: 0.1, muted: true });
    store.setItem(AUDIO_SETTINGS_KEY, '{roto');
    expect(loadAudioSettings(store)).toEqual({ ...DEFAULT_AUDIO_SETTINGS });
    const broken = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(loadAudioSettings(broken)).toEqual({ ...DEFAULT_AUDIO_SETTINGS });
    expect(saveAudioSettings(DEFAULT_AUDIO_SETTINGS, broken)).toBe(false);
  });

  it('limitador: intervalo y máximo simultáneo', () => {
    const t = createThrottle();
    expect(t.allow('a', { throttleMs: 100 }, 0)).toBe(true);
    expect(t.allow('a', { throttleMs: 100 }, 50)).toBe(false);
    expect(t.allow('a', { throttleMs: 100 }, 150)).toBe(true);
    expect(t.allow('b', { max: 1 }, 0, 1)).toBe(false);
  });
});
