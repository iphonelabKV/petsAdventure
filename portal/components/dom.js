/**
 * Creación de DOM sin innerHTML: todo el texto entra como textContent, así
 * ningún dato (ni Markdown, ni datos del juego) puede inyectar HTML o scripts.
 *
 *   h('a', { href: '/jugar/', class: 'btn' }, 'Jugar')
 *   h('ul', null, items.map((i) => h('li', null, i)))
 *
 * attrs: `class`, `dataset`, `style` (objeto), `on<Evento>` (función),
 * booleanos (`hidden: true`), el resto como atributo. null/false = omitido.
 */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    Object.entries(attrs).forEach(([key, value]) => {
      if (value === null || value === undefined || value === false) return;
      if (key === 'class') el.className = Array.isArray(value) ? value.filter(Boolean).join(' ') : value;
      else if (key === 'dataset') Object.assign(el.dataset, value);
      else if (key === 'style' && typeof value === 'object') {
        // CSSOM (no atributo style): compatible con una CSP sin 'unsafe-inline' en atributos.
        Object.entries(value).forEach(([prop, v]) => {
          if (v === null || v === undefined) return;
          if (prop.startsWith('--')) el.style.setProperty(prop, v);
          else el.style[prop] = v;
        });
      }
      else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
      else if (value === true) el.setAttribute(key, '');
      else el.setAttribute(key, String(value));
    });
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  children.flat(Infinity).forEach((child) => {
    if (child === null || child === undefined || child === false) return;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  });
  return el;
}

/** Vacía un elemento y le pone hijos nuevos. */
export function replace(el, ...children) {
  el.replaceChildren();
  return append(el, children);
}

/** Imagen con carga diferida, tamaño reservado (sin saltos de diseño) y alt obligatorio. */
export function img(src, alt, { width, height, eager = false, cls } = {}) {
  return h('img', {
    src, alt, width, height, class: cls, decoding: 'async', loading: eager ? 'eager' : 'lazy',
  });
}

/** Encabezado de sección con divisor de la interfaz del juego. */
export function sectionTitle(text, { level = 2, id, lead } = {}) {
  return h('div', { class: 'section-title' },
    h(`h${level}`, { id }, text),
    h('img', { class: 'section-title__divider', src: '/portal/img/ui/divider.webp', alt: '', width: 220, height: 24, 'aria-hidden': 'true' }),
    lead ? h('p', { class: 'lead' }, lead) : null);
}

/** Etiqueta de estado: Disponible / En desarrollo / Planificado. */
export function statusBadge(status) {
  return h('span', { class: ['badge', `badge--${status.id}`] }, status.label);
}

/** Barra de estadística accesible (0..1). */
export function statBar(label, value) {
  const pct = Math.round(value * 100);
  return h('div', { class: 'stat' },
    h('span', { class: 'stat__label' }, label),
    h('span', {
      class: 'stat__bar', role: 'meter', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct,
    }, h('span', { class: 'stat__fill', style: { width: `${pct}%` } })),
    h('span', { class: 'stat__value' }, `${pct}`));
}

/** Contenido con aviso de spoiler (<details> nativo: accesible por teclado). */
export function spoiler(summary, ...content) {
  return h('details', { class: 'spoiler' },
    h('summary', null, h('span', { class: 'spoiler__icon', 'aria-hidden': 'true' }, '⚠'), ` Spoiler: ${summary}`),
    h('div', { class: 'spoiler__body' }, content));
}
