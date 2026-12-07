import EventBus from './EventBus.js';
import { EVENTS } from './constants.js';

/**
 * Pide un efecto de sonido sin conocer al AudioManager (que escucha
 * EVENTS.AUDIO_CUE). `id` es una clave de data/audio AUDIO_CUES.
 */
export const audioCue = (id, opts) => EventBus.emit(EVENTS.AUDIO_CUE, id, opts);
