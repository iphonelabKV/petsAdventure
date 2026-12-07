import { h, replace } from './dom.js';
import { PAGES, SITE } from '../site.config.js';
import { BUILD } from '../build.js';

/**
 * Cabecera y pie comunes. La navegación es de enlaces reales (MPA): cada
 * sección es su propia página, así que no hay estado ni listeners que
 * "limpiar" entre secciones; al salir, el navegador descarta la página entera.
 */
export function renderHeader(container, currentId) {
  const link = (page) => h('a', {
    href: page.path, class: 'nav__link', 'aria-current': page.id === currentId ? 'page' : null,
  }, page.label);

  const more = PAGES.filter((p) => p.nav === 'more');
  const moreActive = more.some((p) => p.id === currentId);
  const moreButton = h('button', {
    type: 'button', class: ['nav__link', 'nav__more-btn', moreActive && 'is-active'], 'aria-expanded': 'false', 'aria-controls': 'nav-more',
  }, 'Más ', h('span', { 'aria-hidden': 'true' }, '▾'));
  const moreList = h('ul', { id: 'nav-more', class: 'nav__more', hidden: true }, more.map((p) => h('li', null, link(p))));
  const setMore = (open) => { moreButton.setAttribute('aria-expanded', String(open)); moreList.hidden = !open; };
  moreButton.addEventListener('click', () => setMore(moreList.hidden));
  document.addEventListener('click', (e) => { if (!moreButton.contains(e.target) && !moreList.contains(e.target)) setMore(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !moreList.hidden) { setMore(false); moreButton.focus(); } });

  const menuButton = h('button', { type: 'button', class: 'nav__toggle', 'aria-expanded': 'false', 'aria-controls': 'site-nav' },
    h('span', { class: 'nav__toggle-bars', 'aria-hidden': 'true' }), h('span', { class: 'visually-hidden' }, 'Menú'));
  const nav = h('nav', { id: 'site-nav', class: 'nav', 'aria-label': 'Secciones del sitio' },
    h('ul', { class: 'nav__list' },
      PAGES.filter((p) => p.nav === 'main').map((p) => h('li', null, link(p))),
      h('li', { class: 'nav__more-item' }, moreButton, moreList)));
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });

  replace(container,
    h('div', { class: 'site-header__inner container' },
      h('a', { href: '/', class: 'brand', 'aria-label': `${SITE.name}, inicio` },
        h('img', { class: 'brand__icon', src: '/portal/img/ui/paw.webp', alt: '', width: 40, height: 40 }),
        h('span', { class: 'brand__text' },
          h('span', { class: 'brand__name' }, SITE.name),
          h('span', { class: 'brand__tagline' }, SITE.tagline))),
      menuButton,
      nav,
      currentId !== 'play' ? h('a', { href: '/jugar/', class: 'btn btn--gold header-cta' }, 'Jugar ahora') : null));
}

export function renderFooter(container) {
  replace(container,
    h('div', { class: 'container site-footer__inner' },
      h('div', { class: 'site-footer__brand' },
        h('p', { class: 'site-footer__name' }, SITE.fullName),
        h('p', null, SITE.tagline),
        h('p', { class: 'site-footer__version' }, `Versión ${BUILD.version} · ${BUILD.stage}`)),
      h('nav', { 'aria-label': 'Todas las secciones' },
        h('ul', { class: 'site-footer__links' }, PAGES.map((p) => h('li', null, h('a', { href: p.path }, p.label))))),
      h('p', { class: 'site-footer__note' },
        'Proyecto en desarrollo. El progreso se guarda sólo en este navegador. ',
        h('a', { href: SITE.repository, rel: 'noopener noreferrer' }, 'Código en GitHub'), '.')));
}
