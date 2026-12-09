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
    personality: 'Seria, algo fastidiada, elegante pero distante. Tiene su carácter.',
  },
});

/** Nombres legibles de los ataques de ai/behaviors.js. */
export const ATTACK_LABELS = Object.freeze({
  hop: 'Salto corto', leap: 'Salto largo', swoop: 'Picada', drop: 'Caída en picada', dart: 'Embestida rápida',
  throw: 'Lanza terrones', swipe: 'Zarpazo', roll: 'Rueda y se aturde', shoot: 'Dispara fuegos fatuos',
  quake: 'Golpe de área (onda que se salta)', call: 'Llama medusas (máx. 2)',
});

/** Nombres legibles de los movimientos de ai/behaviors.js. */
export const MOVEMENT_LABELS = Object.freeze({
  patrol: 'Patrulla', fly: 'Vuela', hover: 'Flota y persigue', burrow: 'Se entierra y asoma',
});

/**
 * Jefes previstos que todavía no existen en el juego. Desde el Mundo 4 los
 * jefes principales se inspirarán en personas y animales reales (fotos por
 * llegar): no se anticipan nombres; el portal muestra "Por revelar".
 */
export const FUTURE_BOSSES = Object.freeze({});

/** Fragmento de la Gran Huella de cada mundo (sólo los que ya existen). */
export const WORLD_FRAGMENTS = Object.freeze({
  world1: { name: 'Esmeralda de la Vida', itemId: 'emeraldOfLife', image: '/portal/img/ui/emerald.webp' },
  world2: { name: 'Fragmento del Equilibrio', itemId: 'balanceFragment', image: '/portal/img/ui/balance-fragment.webp' },
  world3: { name: 'Fragmento de las Mareas', itemId: 'tideFragment', image: '/portal/img/ui/tide-fragment.webp' },
});

/**
 * Relato breve de cada mundo (premisa de CLAUDE.md §2 y §7 y escenas del
 * juego). Los mundos no construidos sólo anticipan su ambientación.
 */
export const WORLD_STORIES = Object.freeze({
  world1: 'El viaje empieza en casa. Los jardines de Villa Patitas se llenaron de criaturas corrompidas y el viejo molino dejó de girar: dentro, un espantapájaros encantado custodia la Esmeralda de la Vida.',
  world2: 'Más allá de la aldea, el Bosque de los Susurros guarda santuarios de viento y runas antiguas. El equipo cruza el Sendero Encantado bajo la luna hasta el Árbol Ancestral, donde el Guardián de las Raíces protege el Fragmento del Equilibrio.',
  world3: 'En la Costa de las Mareas, un barco naufragado guarda almas atrapadas. Zulu sigue el rastro entre playas, muelles y grutas inundadas; tres sellos y el Prisma Marino abren el abismo donde Krakor, el Guardián del Arrecife, custodia el paso hacia los Arrecifes Profundos. Bajo el agua, una ciudad hundida guarda el archivo que señala el Faro del Equilibrio, y Abyssara, la Serpiente del Abismo, vigila su palacio. En el faro, bajo una tormenta que no se mueve del cielo, tres núcleos apagados y Leviathor, el Devorador de las Mareas, custodian el Fragmento de las Mareas.',
  world4: 'Más allá del faro, las Montañas de Cristal despiertan bajo auroras. El equipo cruza el valle, una aldea congelada, las minas del titán y las islas del vacío hasta el reactor ancestral; en el santuario, el Caniche Cristalino Arcano se duplica en reflejos de colores para proteger el Sello del Titán.',
  world5: 'El castillo donde cayó la capital. Trampas, acertijos y todas las habilidades juntas.',
});

/** Mecánicas principales por mundo (CLAUDE.md §7). */
export const WORLD_MECHANICS = Object.freeze({
  world1: ['Plataformas y saltos', 'Palancas, placas y ascensores', 'Paredes rompibles y túneles', 'Corrientes de aire y engranajes'],
  world2: ['Santuarios de viento y corrientes ascendentes', 'Runas, cristales conductores y núcleos de vitalidad', 'Escudo y planeo de Paloma', 'Rayo eléctrico de Jumper (tecla K)', 'Raíces, ramas y zonas oscuras'],
  world3: ['Mareas que suben y bajan: el agua frena y, si te cubre, quita un corazón', 'Sellos marinos y el Prisma Marino', 'Zulu: gancho, flecha rastreadora que tira de poleas y marca enemigos (tecla K)', 'Compañero autónomo opcional (C en el nivel, A en el mapa; V cambia su modo)', 'Zonas bajo el agua y corrientes marinas con refugios', 'Válvulas hidráulicas y sellos oceánicos', 'Lilo: combo triple y esquiva con contraataque (tecla K)', 'Tormenta: rayos y olas con aviso', 'Espejos y núcleos de luz para encender el faro', 'Manchis: aura guardiana (tecla K): cura, purifica, barrera y revitaliza al compañero'],
  world4: ['Hielo resbaladizo y pisos frágiles que se quiebran', 'Cristales que se rompen a golpes (los reforzados, sólo con Alma)', 'Alma: martillo sísmico, impacto descendente, fuerza ancestral y rompearmaduras (tecla K)', 'Placas y bloques pesados, vagonetas sobre el abismo', 'Corrientes de aurora y núcleos del reactor', 'Enemigos blindados y copias de colores del Caniche'],
  world5: ['Trampas y acertijos', 'Combinación de habilidades', 'Jefe final'],
});

/**
 * Fondo de cada mundo en el portal: SÓLO arte del juego. Los mundos sin arte
 * todavía muestran un marco con su nombre (nunca imágenes genéricas).
 */
export const WORLD_BANNERS = Object.freeze({
  world1: '/assets/art/world1/bg-villa-patitas.webp',
  world2: '/assets/world2/level4/bg_forest.webp',
  world3: '/assets/world3/level7/bg_coast.webp',
  world4: '/assets/world4/level10/bg_crystal.webp',
});
