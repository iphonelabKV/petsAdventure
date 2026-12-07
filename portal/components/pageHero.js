import { h } from './dom.js';

/** Encabezado de sección con imagen de fondo opcional (arte del juego). */
export function pageHero(title, lead, { image = '/assets/art/world1/bg-villa-patitas.webp', extra = null } = {}) {
  return h('header', { class: 'page-hero', style: image ? { '--hero-image': `url("${image}")` } : null },
    h('div', { class: 'container' }, h('h1', null, title), lead ? h('p', null, lead) : null, extra));
}
