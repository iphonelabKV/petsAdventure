import { h } from '../dom.js';
import { parseMarkdown, tableOfContents } from './parse.js';

/**
 * Árbol de parse.js → DOM. Sólo crea elementos de una lista cerrada y pone
 * el texto con textContent (vía h()). No hay innerHTML: el contenido nunca
 * puede ejecutar HTML o scripts.
 *
 * options.resolveLink(href) → { href, internal } | null
 *   Permite convertir enlaces a otros .md en navegación interna del portal.
 * options.resolveImage(src) → src | null
 */
export function renderMarkdown(source, options = {}) {
  const blocks = parseMarkdown(source);
  const root = h('div', { class: 'md' });
  blocks.forEach((b) => root.append(renderBlock(b, options)));
  return { element: root, toc: tableOfContents(blocks) };
}

function renderInline(nodes, options) {
  return nodes.map((n) => {
    switch (n.type) {
      case 'text': return n.text;
      case 'code': return h('code', null, n.text);
      case 'strong': return h('strong', null, renderInline(n.children, options));
      case 'em': return h('em', null, renderInline(n.children, options));
      case 'image': {
        const src = n.src && (options.resolveImage ? options.resolveImage(n.src) : n.src);
        if (!src) return n.alt ? h('span', { class: 'md__missing' }, `[imagen: ${n.alt}]`) : '';
        return h('img', { src, alt: n.alt, title: n.title, loading: 'lazy', decoding: 'async' });
      }
      case 'link': {
        const children = renderInline(n.children, options);
        const resolved = n.href && (options.resolveLink ? options.resolveLink(n.href) : { href: n.href });
        if (!resolved) return h('span', null, children);
        const external = /^https?:/i.test(resolved.href);
        return h('a', {
          href: resolved.href, title: n.title,
          rel: external ? 'noopener noreferrer' : null,
          target: external ? '_blank' : null,
        }, children, external ? h('span', { class: 'visually-hidden' }, ' (se abre en otra pestaña)') : null);
      }
      default: return '';
    }
  });
}

function renderBlock(b, options) {
  switch (b.type) {
    case 'heading': return h(`h${Math.min(6, b.level + (options.headingShift ?? 0))}`, { id: b.id }, renderInline(b.children, options));
    case 'paragraph': return h('p', null, renderInline(b.children, options));
    case 'hr': return h('hr');
    case 'code': return h('pre', { class: 'md__code', dataset: { lang: b.lang || 'texto' } }, h('code', null, b.text));
    case 'diagram':
      return h('figure', { class: 'md__diagram' },
        h('pre', null, h('code', null, b.text)),
        h('figcaption', null, 'Diagrama (texto Mermaid). La vista gráfica se agrega con el paquete de documentación definitivo.'));
    case 'quote': {
      const q = h('blockquote');
      b.children.forEach((c) => q.append(renderBlock(c, options)));
      return q;
    }
    case 'list': {
      const list = h(b.ordered ? 'ol' : 'ul', { start: b.ordered && b.start !== 1 ? b.start : null });
      b.items.forEach((item) => list.append(h('li', null, renderInline(item.children, options), item.sub.map((s) => renderBlock(s, options)))));
      return list;
    }
    case 'table':
      return h('div', { class: 'table-wrap', tabindex: 0, role: 'region', 'aria-label': 'Tabla' },
        h('table', null,
          h('thead', null, h('tr', null, b.header.map((cell, c) => h('th', { scope: 'col', style: b.align[c] ? { textAlign: b.align[c] } : null }, renderInline(cell, options))))),
          h('tbody', null, b.rows.map((row) => h('tr', null, row.map((cell, c) => h('td', { style: b.align[c] ? { textAlign: b.align[c] } : null }, renderInline(cell, options))))))));
    default: return '';
  }
}
