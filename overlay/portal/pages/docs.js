import { h, replace } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { renderMarkdown } from '../components/markdown/render.js';
import { DOCS, docLoader, resolveDocLink } from '../content/docs.js';
import { SITE } from '../site.config.js';

/**
 * Documentación: lista de documentos + visor Markdown seguro.
 * URL: /documentacion/?doc=<id>#<título>. Los documentos que todavía no
 * llegaron (paquete PATARIA_WEB_PORTAL) se listan como pendientes.
 */
const GROUPS = [['technical', 'Técnica'], ['player', 'Para jugadores']];

export function render(main) {
  const params = new URLSearchParams(window.location.search);
  const available = DOCS.filter((d) => docLoader(d));
  const current = available.find((d) => d.id === params.get('doc')) ?? available.find((d) => d.id === 'gdd') ?? available[0];
  const viewer = h('article', { class: 'panel panel--wood', 'aria-live': 'polite' }, h('p', null, 'Cargando documento…'));
  const toc = h('ul', { class: 'toc' });

  const nav = h('nav', { class: 'docs-nav panel panel--wood', 'aria-label': 'Documentos' },
    GROUPS.map(([group, label]) => [
      h('h2', { style: { fontSize: '1.05rem', marginTop: '0.5rem' } }, label),
      h('ul', null, DOCS.filter((d) => d.group === group).map((d) => h('li', null,
        docLoader(d)
          ? h('a', { href: `/documentacion/?doc=${d.id}`, 'aria-current': d.id === current?.id ? 'page' : null }, d.title)
          : h('span', { class: 'muted small', style: { display: 'block', padding: '0.35rem 0.5rem' } }, `${d.title} · pendiente`),
        d.id === current?.id ? toc : null))),
    ]));

  main.append(
    pageHero('Documentación', 'Salchilandia como proyecto de ingeniería: diseño de juego, arquitectura de software, pruebas y despliegue.'),
    h('div', { class: 'container docs-layout' }, nav, viewer),
    h('div', { class: 'container section' },
      h('p', { class: 'muted small' }, 'El código fuente completo está en ', h('a', { href: SITE.repository, rel: 'noopener noreferrer' }, 'GitHub'),
        '. Los documentos editoriales describen la copia revisada; los datos interactivos se actualizan desde el juego.')));

  if (!current) { replace(viewer, h('p', null, 'Todavía no hay documentos disponibles.')); return; }
  document.title = `${current.title} · Documentación · ${SITE.name}`;
  docLoader(current)().then((text) => {
    const { element, toc: headings } = renderMarkdown(text, { resolveLink: resolveDocLink, resolveImage: (src) => (src.startsWith('/') || /^https:/i.test(src) ? src : null) });
    replace(viewer, element);
    replace(toc, headings.map((t) => h('li', { class: `lvl-${t.level}` }, h('a', { href: `#${t.id}` }, t.text))));
    if (window.location.hash) document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
  }).catch(() => replace(viewer, h('p', null, 'No se pudo cargar el documento.')));
}
