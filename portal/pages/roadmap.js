import { h, statusBadge } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { ROADMAP } from '../content/roadmap.js';
import { STATUS } from '../data/gameData.js';

/** Roadmap: se edita sólo en portal/content/roadmap.js. */
export function render(main) {
  const legend = h('p', { class: 'btn-row' }, Object.values(STATUS).map((s) => statusBadge(s)));
  main.append(
    pageHero('Roadmap', 'El estado real del desarrollo. Las etapas planificadas pueden cambiar de orden.'),
    h('div', { class: 'container' },
      legend,
      h('ol', { class: 'timeline' }, ROADMAP.map((item) => h('li', { class: ['panel', item.status !== 'available' && 'panel--wood', 'roadmap-item'], id: item.id },
        h('h2', { style: { fontSize: '1.35rem', margin: 0 } }, item.title),
        statusBadge(STATUS[item.status]),
        h('ul', null, item.items.map((t) => h('li', null, t))))))));
}
