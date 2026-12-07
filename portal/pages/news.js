import { h } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { RELEASES } from '../content/changelog.js';
import { STATUS } from '../data/gameData.js';

export function render(main) {
  const list = (title, items) => (items.length ? [h('h4', null, title), h('ul', null, items.map((t) => h('li', null, t)))] : null);
  main.append(
    pageHero('Novedades', 'Lo que fue cambiando en Salchilandia. Todavía no hay una versión pública: las fechas son las del repositorio.'),
    h('div', { class: 'container' },
      h('ol', { class: 'timeline' }, RELEASES.map((r) => h('li', { class: 'panel release', id: r.id },
        h('h3', null, r.title, h('span', { class: ['badge', `badge--${r.status}`] }, STATUS[r.status].label)),
        h('p', { class: 'muted small' }, r.date ? h('time', { datetime: r.date }, r.date) : 'Sin fecha de publicación', ` · versión ${r.version}`),
        list('Nuevo', r.added), list('Mejoras', r.improved), list('Correcciones', r.fixed))))));
}
