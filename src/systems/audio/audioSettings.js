/**
 * Preferencias de audio (JavaScript puro, con pruebas en tests/audio.test.js).
 * Se guardan aparte de la partida (no cambia SAVE_VERSION).
 */
export const AUDIO_SETTINGS_KEY = 'salchilandia:audio-settings';

export const DEFAULT_AUDIO_SETTINGS = Object.freeze({
  master: 0.8, music: 0.4, ambience: 0.25, effects: 0.65, ui: 0.55, muted: false,
});

export const VOLUME_CHANNELS = Object.freeze(['master', 'music', 'ambience', 'effects', 'ui']);

const clamp01 = (v, fallback) => (Number.isFinite(Number(v)) && v !== null && v !== ''
  ? Math.min(1, Math.max(0, Math.round(Number(v) * 100) / 100)) : fallback);

/** Normaliza cualquier valor (o basura) a preferencias válidas. */
export function sanitizeAudioSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = { muted: src.muted === true };
  VOLUME_CHANNELS.forEach((ch) => { out[ch] = clamp01(src[ch], DEFAULT_AUDIO_SETTINGS[ch]); });
  return out;
}

/** Volumen final de una categoría (0 si está silenciado). */
export function effectiveVolume(settings, category, relative = 1) {
  if (settings.muted) return 0;
  return Math.min(1, Math.max(0, settings.master * (settings[category] ?? 1) * relative));
}

const storage = (s) => s ?? (typeof localStorage !== 'undefined' ? localStorage : null);

export function loadAudioSettings(store) {
  try {
    const raw = storage(store)?.getItem(AUDIO_SETTINGS_KEY);
    return sanitizeAudioSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return sanitizeAudioSettings(null);
  }
}

export function saveAudioSettings(settings, store) {
  try {
    storage(store)?.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(sanitizeAudioSettings(settings)));
    return true;
  } catch {
    return false; // modo privado / cuota llena: se sigue jugando con lo que haya en memoria
  }
}

/**
 * Limitador de efectos: evita repetir un sonido antes de `throttleMs` y
 * superar `max` instancias simultáneas. Puro: el llamador pasa `now` y la
 * cantidad de instancias que suenan.
 */
export function createThrottle() {
  const last = new Map();
  return {
    allow(id, { throttleMs = 0, max = Infinity } = {}, now = 0, playing = 0) {
      if (playing >= max) return false;
      const prev = last.get(id);
      if (prev !== undefined && now - prev < throttleMs) return false;
      last.set(id, now);
      return true;
    },
    reset() { last.clear(); },
  };
}
