import { h, sectionTitle } from '../components/dom.js';
import { WORLDS } from '../../src/data/progression/worlds.js';
import { pageHero } from '../components/pageHero.js';
import { GALLERY, GALLERY_CATEGORIES, galleryImage, galleryThumb } from '../content/gallery.js';

/**
 * Galería: miniaturas con carga diferida y vista ampliada en un <dialog>
 * (Esc cierra, foco atrapado). Las imágenes con spoiler se ven desenfocadas
 * hasta abrirlas.
 */
export function render(main) {
  let current = 'all';
  const grid = h('div');
  const lightboxImg = h('img', { alt: '' });
  const caption = h('p', { class: 'small', style: { margin: 0 } });
  const close = h('button', { type: 'button', class: 'btn' }, 'Cerrar');
  const lightbox = h('dialog', { class: 'lightbox', 'aria-label': 'Imagen ampliada' }, lightboxImg, h('div', { class: 'lightbox__bar' }, caption, close));
  close.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
  let opener = null;
  lightbox.addEventListener('close', () => opener?.focus());

  const open = (item, button) => {
    opener = button;
    lightboxImg.src = galleryImage(item);
    lightboxImg.alt = item.caption;
    caption.textContent = item.caption;
    lightbox.showModal();
  };

  // Grupos por mundo (en el orden del juego) y, al final, la interfaz general.
  const groups = [...WORLDS.map((w) => ({ id: w.id, title: `Mundo ${w.number}: ${w.name}` })), { id: null, title: 'Interfaz y menús' }];
  const tile = (item) => {
    const button = h('button', { type: 'button', 'aria-label': `Ampliar: ${item.caption}${item.spoiler ? ' (spoiler)' : ''}` },
        h('img', { src: galleryThumb(item), alt: item.caption, width: 480, height: 270, loading: 'lazy', decoding: 'async' }),
        item.spoiler ? h('span', { class: 'gallery-item__veil', 'aria-hidden': 'true' }, '⚠ Spoiler · clic para ver') : null);
    button.addEventListener('click', () => open(item, button));
    return h('li', null, h('figure', { class: ['gallery-item', item.spoiler && 'is-spoiler'] }, button, h('figcaption', null, item.caption)));
  };
  const draw = () => {
    const visible = GALLERY.filter((i) => current === 'all' || i.category === current);
    grid.replaceChildren(...groups.map((g) => {
      const items = visible.filter((i) => (i.world ?? null) === g.id);
      if (!items.length) return null;
      return h('section', { class: 'section', 'aria-label': g.title },
        sectionTitle(g.title, { level: 2 }),
        h('ul', { class: 'gallery-grid' }, items.map(tile)));
    }).filter(Boolean));
  };

  const filterButtons = [{ id: 'all', label: 'Todo' }, ...GALLERY_CATEGORIES].map((c) => {
    const b = h('button', { type: 'button', class: 'btn btn--ghost', 'aria-pressed': String(c.id === current) }, c.label);
    b.addEventListener('click', () => {
      current = c.id;
      filterButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    });
    return b;
  });

  draw();
  main.append(
    pageHero('Galería', 'Capturas reales del juego en Full HD, ordenadas por mundo. Las miniaturas cargan a medida que se ven.'),
    h('div', { class: 'container' },
      h('div', { class: 'filters', role: 'group', 'aria-label': 'Filtrar por categoría' }, filterButtons),
      grid, lightbox));
}
