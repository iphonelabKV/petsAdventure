import { TEST_LEVEL } from './testLevel.js';
import { TRAINING_LEVEL } from './trainingLevel.js';
import { TRAINING_DECOR } from './decor/trainingDecor.js';
import { JARDINES_PERDIDOS } from './jardinesPerdidos.js';
import { JARDINES_PERDIDOS_DECOR } from './decor/jardinesPerdidosDecor.js';
import { MOLINO_ABANDONADO } from './molinoAbandonado.js';
import { MOLINO_ABANDONADO_DECOR } from './decor/molinoAbandonadoDecor.js';
import { SENDERO_ENCANTADO } from './senderoEncantado.js';
import { SENDERO_ENCANTADO_DECOR } from './decor/senderoEncantadoDecor.js';
import { SENDERO_LUNAR } from './senderoLunar.js';
import { SENDERO_LUNAR_DECOR } from './decor/senderoLunarDecor.js';
import { ARBOL_ANCESTRAL } from './arbolAncestral.js';
import { ARBOL_ANCESTRAL_DECOR } from './decor/arbolAncestralDecor.js';
import { NAUFRAGIO_ALMAS } from './naufragioAlmas.js';
import { NAUFRAGIO_ALMAS_DECOR } from './decor/naufragioAlmasDecor.js';
import { ARRECIFES_PROFUNDOS } from './arrecifesProfundos.js';
import { ARRECIFES_PROFUNDOS_DECOR } from './decor/arrecifesProfundosDecor.js';
import { FARO_EQUILIBRIO } from './faroEquilibrio.js';
import { FARO_EQUILIBRIO_DECOR } from './decor/faroEquilibrioDecor.js';
import { ASCENSION_TITANES } from './ascensionTitanes.js';
import { ASCENSION_TITANES_DECOR } from './decor/ascensionTitanesDecor.js';

/**
 * Decoración por nivel (sólo visual). Vive aparte de la geometría para que la
 * actualización gráfica no toque los datos jugables del nivel.
 */
export const LEVEL_DECOR = Object.freeze({
  [TRAINING_LEVEL.id]: TRAINING_DECOR,
  [JARDINES_PERDIDOS.id]: JARDINES_PERDIDOS_DECOR,
  [MOLINO_ABANDONADO.id]: MOLINO_ABANDONADO_DECOR,
  [SENDERO_ENCANTADO.id]: SENDERO_ENCANTADO_DECOR,
  [SENDERO_LUNAR.id]: SENDERO_LUNAR_DECOR,
  [ARBOL_ANCESTRAL.id]: ARBOL_ANCESTRAL_DECOR,
  [NAUFRAGIO_ALMAS.id]: NAUFRAGIO_ALMAS_DECOR,
  [ARRECIFES_PROFUNDOS.id]: ARRECIFES_PROFUNDOS_DECOR,
  [FARO_EQUILIBRIO.id]: FARO_EQUILIBRIO_DECOR,
  [ASCENSION_TITANES.id]: ASCENSION_TITANES_DECOR,
});

/** Registro de niveles disponibles. Se elige uno con ?level=<id> en la URL. */
export const LEVELS = Object.freeze({
  [TRAINING_LEVEL.id]: TRAINING_LEVEL,
  [JARDINES_PERDIDOS.id]: JARDINES_PERDIDOS,
  [MOLINO_ABANDONADO.id]: MOLINO_ABANDONADO,
  [SENDERO_ENCANTADO.id]: SENDERO_ENCANTADO,
  [SENDERO_LUNAR.id]: SENDERO_LUNAR,
  [ARBOL_ANCESTRAL.id]: ARBOL_ANCESTRAL,
  [NAUFRAGIO_ALMAS.id]: NAUFRAGIO_ALMAS,
  [ARRECIFES_PROFUNDOS.id]: ARRECIFES_PROFUNDOS,
  [FARO_EQUILIBRIO.id]: FARO_EQUILIBRIO,
  [ASCENSION_TITANES.id]: ASCENSION_TITANES,
  [TEST_LEVEL.id]: TEST_LEVEL,
});

export const DEFAULT_LEVEL_ID = TRAINING_LEVEL.id;

export function getLevel(id) {
  return LEVELS[id] ?? LEVELS[DEFAULT_LEVEL_ID];
}
