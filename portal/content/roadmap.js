/**
 * Roadmap. Editar SÓLO este archivo para actualizar la página: cada etapa
 * tiene un estado (available | inProgress | planned) y sus puntos.
 */
export const ROADMAP = Object.freeze([
  {
    id: 'phase1-3',
    title: 'Base jugable, siete mascotas y habilidades',
    status: 'available',
    items: ['Movimiento, física y cámara', 'Cambio de mascota en el nivel', 'Habilidades modulares por mascota'],
  },
  {
    id: 'world1',
    title: 'Mundo 1 — Villa Patitas',
    status: 'available',
    items: ['Tres niveles', 'Minijefe Flor Devoradora', 'Jefe Espantapájaros Encantado', 'Armas, misiones, escenas y guardado'],
  },
  {
    id: 'portal',
    title: 'Portal oficial y primera publicación',
    status: 'inProgress',
    items: ['Portal con historia, personajes, mundos y documentación', 'Publicación gratuita en Cloudflare Workers', 'Mundos, bestiario, galería y estado sincronizados con los datos del juego', 'Textos y arte definitivos del paquete PATARIA_WEB_PORTAL'],
  },
  {
    id: 'mobile',
    title: 'Adaptación móvil',
    status: 'inProgress',
    items: ['Controles táctiles: palanca, botones de acción, pausa y pantalla completa (hechos, en prueba)', 'Página /juego/ sin el portal, a pantalla completa (hecha, en prueba)', 'Carga por nivel para arrancar más rápido (hecha, en prueba)', 'Portal adaptado a celulares y tabletas', 'Pruebas en dispositivos reales'],
  },
  {
    id: 'android',
    title: 'App para Android (APK)',
    status: 'planned',
    items: ['Empaquetado con Capacitor a partir de la versión sólo-juego', 'Juego sin conexión y partidas guardadas en el dispositivo', 'Pausa al minimizar, botón Atrás y orientación horizontal', 'Todavía no hay APK publicado'],
  },
  {
    id: 'team',
    title: 'Equipo y compañeros (Fase 4)',
    status: 'planned',
    items: ['Compañeros que siguen a la mascota activa', 'Equipo de hasta 4 mascotas'],
  },
  {
    id: 'hub',
    title: 'Refugio de Pataria',
    status: 'planned',
    items: ['Organizar el equipo y ver coleccionables', 'Historia de Paloma y sus crías', 'El refugio cambia al recuperar fragmentos'],
  },
  {
    id: 'world2',
    title: 'Mundo 2 — Bosque de los Susurros',
    status: 'available',
    items: ['Nivel 4 · Sendero Encantado: jugable, con el minijefe Guardián Ciervo Místico', 'Primer rayo eléctrico de Jumper Wire Estanito (tecla K) al completar el nivel 4', 'Nivel 5 · Sendero Encantado II: escudo y planeo de Paloma, minijefe Liria', 'Nivel 6 · El Árbol Ancestral: jefe Guardián de las Raíces y Fragmento del Equilibrio'],
  },
  {
    id: 'world3',
    title: 'Mundo 3 — Costa de las Mareas',
    status: 'inProgress',
    items: ['Nivel 7 · El naufragio de las almas: mareas, sellos, Prisma Marino y minijefe Krakor (sin publicar)', 'Mejoras de Zulu: gancho, flecha rastreadora y marca (tecla K)', 'Compañero autónomo, primera versión opcional: sigue, ataca y se recupera', 'Nivel 8 · Arrecifes Profundos: corrientes, válvulas, sellos oceánicos y minijefe Abyssara (sin publicar)', 'Mejoras de Lilo (combo y esquiva) y compañero autónomo V2 (modos y apoyo)', 'Nivel 9 · El Faro del Equilibrio: tormenta, núcleos de luz, jefe Leviathor y Fragmento de las Mareas (sin publicar)', 'Evolución de Manchis: aura guardiana (tecla K)'],
  },
  {
    id: 'world4',
    title: 'Mundo 4 — Montañas de Cristal',
    status: 'inProgress',
    items: ['Nivel 10 · La Ascensión de los Titanes: hielo, cristales, reactor ancestral y jefe Caniche Cristalino Arcano (sin publicar)', 'Evolución de Alma: martillo sísmico, impacto descendente, fuerza ancestral y rompearmaduras (tecla K)', 'Niveles 11 y 12: por construir'],
  },
  {
    id: 'world4-5',
    title: 'Mundo 5 — Reino de las Sombras',
    status: 'planned',
    items: ['Tres niveles', 'Jefes inspirados en personas y animales reales (por revelar)', 'Final de la aventura'],
  },
  {
    id: 'online',
    title: 'Servicios en línea (a evaluar)',
    status: 'planned',
    items: ['Guardado en la nube', 'Ranking', 'Estadísticas de jugadores'],
  },
]);
