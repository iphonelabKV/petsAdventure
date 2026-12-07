import './styles/portal.css';
import { renderHeader, renderFooter } from './components/layout.js';
import { replace, h } from './components/dom.js';

/**
 * Entrada única del portal. Cada página HTML (site/) declara
 * <body data-page="id">; acá se dibujan cabecera y pie y se carga SÓLO el
 * módulo de esa sección (import dinámico: cada sección es un chunk; Phaser
 * sólo se descarga en /jugar/).
 *
 * Contrato de un módulo de página: `export function render(main) {}`.
 */
const PAGE_MODULES = {
  home: () => import('./pages/home.js'),
  play: () => import('./pages/play.js'),
  story: () => import('./pages/story.js'),
  characters: () => import('./pages/characters.js'),
  worlds: () => import('./pages/worlds.js'),
  manual: () => import('./pages/manual.js'),
  bestiary: () => import('./pages/bestiary.js'),
  weapons: () => import('./pages/weapons.js'),
  gallery: () => import('./pages/gallery.js'),
  news: () => import('./pages/news.js'),
  roadmap: () => import('./pages/roadmap.js'),
  docs: () => import('./pages/docs.js'),
  credits: () => import('./pages/credits.js'),
  notFound: () => import('./pages/notFound.js'),
};

async function boot() {
  const pageId = document.body.dataset.page;
  renderHeader(document.getElementById('site-header'), pageId);
  renderFooter(document.getElementById('site-footer'));
  const main = document.getElementById('main');
  const load = PAGE_MODULES[pageId] ?? PAGE_MODULES.notFound;
  try {
    const page = await load();
    main.classList.add(`page-${pageId}`);
    replace(main);
    page.render(main);
  } catch (err) {
    console.error('[portal]', err);
    replace(main, h('div', { class: 'container' }, h('h1', null, 'No se pudo cargar esta sección'),
      h('p', null, 'Probá recargar la página.')));
  }
}

boot();
