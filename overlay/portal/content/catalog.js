/**
 * Textos editoriales del portal que NO existen en los datos del juego.
 * Fuente: CLAUDE.md (identidad de personajes, mundos y jefes) y la orden de la
 * etapa del portal. Son provisionales: el paquete PATARIA_WEB_PORTAL
 * (CHARACTERS.md, WORLDS.md, BESTIARY.md…) los reemplaza.
 *
 * Las ESTADÍSTICAS no van acá: salen de src/data (portal/data/gameData.js).
 */
export const PET_PROFILES = Object.freeze({
  alma: {
    summary: 'Especialista en fuerza y resistencia: embiste y derriba obstáculos.',
    personality: 'Curiosa y decidida; donde hay una pared agrietada, Alma encuentra un camino.',
  },
  zulu: {
    summary: 'Especialista en rastreo y exploración: revela caminos y elementos ocultos.',
    personality: 'Observadora; siempre descubre por dónde seguir.',
  },
  lilo: {
    summary: 'Especialista en velocidad e impulso: cruza huecos que nadie más alcanza.',
    personality: 'Valiente y veloz; primero corre, después pregunta.',
  },
  paloma: {
    summary: 'Especialista en coordinación y defensa: activa mecanismos especiales.',
    personality: 'Inteligente y precisa, la estratega del equipo. Espera crías: su historia continúa en el Refugio.',
  },
  jumperWireEstanito: {
    summary: 'El héroe más poderoso: movilidad aérea, doble salto, magia y combate.',
    personality: 'Acróbata incansable; un único gato gris con nombre de leyenda.',
  },
  manchis: {
    summary: 'Especialista en magia y soporte: su ronroneo cura al equipo.',
    personality: 'Protectora y especial; la guardiana del grupo.',
  },
  poli: {
    summary: 'Especialista en agilidad y escalada: trepa paredes con precisión.',
    personality: 'Gata atigrada; su rol en el juego destaca la precisión y la agilidad.',
  },
});

/** Nombres legibles de los ataques de ai/behaviors.js. */
export const ATTACK_LABELS = Object.freeze({
  hop: 'Salto corto', leap: 'Salto largo', swoop: 'Picada', drop: 'Caída en picada', dart: 'Embestida rápida',
  throw: 'Lanza terrones', swipe: 'Zarpazo', roll: 'Rueda y se aturde', shoot: 'Dispara fuegos fatuos',
});

/** Nombres legibles de los movimientos de ai/behaviors.js. */
export const MOVEMENT_LABELS = Object.freeze({
  patrol: 'Patrulla', fly: 'Vuela', hover: 'Flota y persigue', burrow: 'Se entierra y asoma',
});

/** Jefes previstos (CLAUDE.md §9) que todavía no existen en el juego. */
export const FUTURE_BOSSES = Object.freeze({
  rootGuardian: 'Guardián de las raíces',
  captainOctopus: 'Capitán Pulpo',
  iceGolem: 'Golem de hielo',
  shadowKing: 'Rey de las Sombras',
});

/** Fragmento de la Gran Huella de cada mundo (sólo los que ya existen). */
export const WORLD_FRAGMENTS = Object.freeze({
  world1: { name: 'Esmeralda de la Vida', itemId: 'emeraldOfLife', image: '/portal/img/ui/emerald.webp' },
});

/** Mecánicas principales por mundo (CLAUDE.md §7). */
export const WORLD_MECHANICS = Object.freeze({
  world1: ['Plataformas y saltos', 'Palancas, placas y ascensores', 'Paredes rompibles y túneles', 'Corrientes de aire y engranajes'],
  world2: ['Plataformas vegetales', 'Hongos saltarines', 'Raíces y lianas'],
  world3: ['Muelles y barcos', 'Cuevas húmedas', 'Mecanismos de agua', 'Llega el compañero autónomo (IA)'],
  world4: ['Hielo y superficies resbaladizas', 'Viento', 'Cristales y desafíos de precisión'],
  world5: ['Trampas y acertijos', 'Combinación de habilidades', 'Jefe final'],
});

/** Fondo de cada mundo en el portal (sólo el Mundo 1 tiene arte). */
export const WORLD_BANNERS = Object.freeze({
  world1: '/assets/art/world1/bg-villa-patitas.webp',
});
