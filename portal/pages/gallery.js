import { h } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { GALLERY, GALLERY_CATEGORIES, galleryImage, galleryThumb } from '../content/gallery.js';

/**
 * Galería: miniaturas con carga diferida y vista ampliada en un <dialog>
 * (Esc cierra, foco atrapado). Las imágenes con spoiler se ven desenfocadas
 * hasta abrirlas.
 */
export function render(main) {
  let current = 'all';
  const grid = h('ul', { class: 'gallery-grid' });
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

  const draw = () => {
    grid.replaceChildren(...GALLERY.filter((i) => current === 'all' || i.category === current).map((item) => {
      const button = h('button', { type: 'button', 'aria-label': `Ampliar: ${item.caption}${item.spoiler ? ' (spoiler)' : ''}` },
        h('img', { src: galleryThumb(item), alt: item.caption, width: 480, height: 270, loading: 'lazy', decoding: 'async' }),
        item.spoiler ? h('span', { class: 'gallery-item__veil', 'aria-hidden': 'true' }, '⚠ Spoiler · clic para ver') : null);
      button.addEventListener('click', () => open(item, button));
      return h('li', null, h('figure', { class: ['gallery-item', item.spoiler && 'is-spoiler'] }, button, h('figcaption', null, item.caption)));
    }));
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
    pageHero('Galería', 'Capturas reales del juego en Full HD. El arte conceptual y los retratos oficiales llegan con el paquete de recursos del portal.'),
    h('div', { class: 'container' },
      h('div', { class: 'filters', role: 'group', 'aria-label': 'Filtrar por categoría' }, filterButtons),
      grid, lightbox));
}
