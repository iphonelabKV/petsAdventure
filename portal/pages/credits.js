import { h, sectionTitle } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { CREDIT_GROUPS, TOOLS } from '../content/credits.js';

export function render(main) {
  main.append(
    pageHero('Créditos', 'Quiénes hacen Salchilandia y con qué herramientas.'),
    h('div', { class: 'container' },
      h('div', { class: 'grid grid--2' }, CREDIT_GROUPS.map((g) => h('section', { class: 'panel' },
        h('h2', { style: { fontSize: '1.3rem' } }, g.title), h('ul', null, g.items.map((t) => h('li', null, t)))))),
      h('section', { class: 'section' },
        sectionTitle('Herramientas y licencias'),
        h('div', { class: 'table-wrap' }, h('table', null,
          h('thead', null, h('tr', null, ['Herramienta', 'Uso', 'Licencia'].map((t) => h('th', { scope: 'col' }, t)))),
          h('tbody', null, TOOLS.map((t) => h('tr', null,
            h('th', { scope: 'row' }, h('a', { href: t.url, rel: 'noopener noreferrer' }, t.name)), h('td', null, t.use), h('td', null, t.license))))))),
      h('p', { class: 'muted small' }, 'Fuentes tipográficas: las del sistema operativo del visitante (no se descargan fuentes externas).')));
}
