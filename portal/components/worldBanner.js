import { h, img } from './dom.js';

/**
 * Portada de un mundo: arte REAL del juego (catalog.WORLD_BANNERS) o, si el
 * mundo todavía no tiene arte, un marco con su número y estado. Nunca
 * imágenes genéricas.
 */
export function worldBanner(world, { width, height }) {
  if (world.banner) return img(world.banner, `Paisaje de ${world.name}`, { cls: 'world-card__banner', width, height });
  return h('div', { class: ['world-card__placeholder', `world-card__placeholder--${world.status.id}`], 'aria-hidden': 'true' },
    h('span', { class: 'world-card__placeholder-number' }, `Mundo ${world.number}`),
    h('span', { class: 'world-card__placeholder-note' }, world.status.id === 'next' ? 'Próximamente' : 'Arte en preparación'));
}
