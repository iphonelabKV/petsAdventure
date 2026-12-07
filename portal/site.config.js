/**
 * Configuración del portal oficial. Sólo datos (la usa también vite.config.js).
 *
 *  - PAGES: cada sección es una página HTML real (`file`), con su ruta pública
 *    (`path`, siempre con barra final: Cloudflare Workers sirve
 *    /seccion/ → seccion/index.html), título y descripción para SEO.
 *  - `nav`: 'main' en la barra superior, 'more' en el menú "Más"; todas van
 *    al pie de página.
 *
 * Agregar una sección: sumarla acá, crear su HTML (copiar uno existente) y su
 * módulo en portal/pages/<id>.js. tests/portal.test.js verifica la coherencia.
 */
export const SITE = Object.freeze({
  name: 'Salchilandia',
  fullName: 'Salchilandia — Pets Adventure',
  tagline: 'El Reino de las Huellas',
  description: 'Platformer 2D de pixel art medieval: siete mascotas recorren el reino de Pataria para restaurar la Gran Huella. Jugalo gratis en el navegador.',
  lang: 'es',
  repository: 'https://github.com/iphonelabKV/petsAdventure',
  // El estado ("Mundos 1 y 2 jugables") NO va acá: sale de los datos del juego
  // (projectStatus() en portal/data/gameData.js).
});

export const PAGES = Object.freeze([
  { id: 'home', path: '/', file: 'index.html', nav: 'main', label: 'Inicio', title: 'Salchilandia — El Reino de las Huellas', description: SITE.description },
  { id: 'play', path: '/jugar/', file: 'jugar/index.html', nav: 'main', label: 'Jugar', title: 'Jugar', description: 'Jugá Salchilandia en el navegador o en el celular: siete mascotas, armas, jefes y mundos completos.' },
  { id: 'story', path: '/historia/', file: 'historia/index.html', nav: 'main', label: 'Historia', title: 'Historia', description: 'El reino de Pataria, la Gran Huella y los siete héroes.' },
  { id: 'characters', path: '/personajes/', file: 'personajes/index.html', nav: 'main', label: 'Personajes', title: 'Personajes', description: 'Las siete mascotas de Salchilandia: habilidades, armas y estadísticas.' },
  { id: 'worlds', path: '/mundos/', file: 'mundos/index.html', nav: 'main', label: 'Mundos', title: 'Mundos', description: 'Los cinco mundos de Pataria y su estado de desarrollo.' },
  { id: 'manual', path: '/manual/', file: 'manual/index.html', nav: 'main', label: 'Manual', title: 'Manual del jugador', description: 'Controles, misiones, guardado y preguntas frecuentes.' },
  { id: 'bestiary', path: '/bestiario/', file: 'bestiario/index.html', nav: 'more', label: 'Bestiario', title: 'Bestiario', description: 'Enemigos, minijefes y jefes de Pataria.' },
  { id: 'weapons', path: '/armamento/', file: 'armamento/index.html', nav: 'more', label: 'Armamento', title: 'Armamento', description: 'Las armas de las siete mascotas: daño, alcance y velocidad.' },
  { id: 'gallery', path: '/galeria/', file: 'galeria/index.html', nav: 'more', label: 'Galería', title: 'Galería', description: 'Capturas y arte de Salchilandia.' },
  { id: 'news', path: '/novedades/', file: 'novedades/index.html', nav: 'more', label: 'Novedades', title: 'Novedades', description: 'Historial de cambios de Salchilandia.' },
  { id: 'roadmap', path: '/roadmap/', file: 'roadmap/index.html', nav: 'more', label: 'Roadmap', title: 'Roadmap', description: 'Estado de desarrollo: disponible, en desarrollo y planificado.' },
  { id: 'docs', path: '/documentacion/', file: 'documentacion/index.html', nav: 'more', label: 'Documentación', title: 'Documentación técnica', description: 'Diseño de juego, arquitectura de software y despliegue de Salchilandia.' },
  { id: 'credits', path: '/creditos/', file: 'creditos/index.html', nav: 'more', label: 'Créditos', title: 'Créditos', description: 'Quiénes hacen Salchilandia y con qué herramientas.' },
]);

/**
 * Página exclusiva del juego (sin el portal): /juego/. Pantalla completa,
 * controles táctiles; es también la base de la app Android (app/index.html).
 */
export const GAME_PAGE = Object.freeze({ id: 'game', path: '/juego/', file: 'juego/index.html', title: 'Salchilandia', description: 'Salchilandia a pantalla completa: el juego sin el portal, con teclado o controles táctiles.' });

/** Página de error (Cloudflare `not_found_handling: "404-page"`). */
export const NOT_FOUND_PAGE = Object.freeze({ id: 'notFound', path: '/404.html', file: '404.html', title: 'Página no encontrada', description: 'Esta página no existe.' });

export const pageById = (id) => PAGES.find((p) => p.id === id) ?? (id === NOT_FOUND_PAGE.id ? NOT_FOUND_PAGE : null);

/** <title> completo de una página. */
export const fullTitle = (page) => (page.id === 'home' ? page.title : `${page.title} · ${SITE.name}`);
