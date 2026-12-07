import { h, img, statusBadge } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { worldBanner } from '../components/worldBanner.js';
import { worldList, projectStatus } from '../data/gameData.js';
import { GALLERY, galleryThumb, galleryImage } from '../content/gallery.js';
import { LEVEL_DIFFICULTY } from '../../src/data/progression/difficulty.js';

/** Dificultad desde los datos del juego (etiqueta y estrellas). */
const difficulty = (id) => {
  const d = LEVEL_DIFFICULTY[id];
  return d ? `${d.label} ${'★'.repeat(d.stars ?? 0)}` : '—';
};

export function render(main) {
  main.append(
    pageHero('Los cinco mundos', `Del jardín de Villa Patitas al castillo del Reino de las Sombras. ${projectStatus().sentence}`),
    h('div', { class: 'container grid', style: { gap: '2rem' } }, worldList().map(card)));
}

/** Capturas reales del mundo (sin spoilers), de la galería. */
function shots(w) {
  const list = GALLERY.filter((g) => g.world === w.id && !g.spoiler).slice(0, 4);
  if (!list.length) return null;
  return h('div', null,
    h('h3', null, 'Capturas'),
    h('ul', { class: 'world-card__shots' }, list.map((g) => h('li', null,
      h('a', { href: galleryImage(g), 'aria-label': `Ampliar: ${g.caption}` },
        img(galleryThumb(g), g.caption, { width: 480, height: 270 }))))),
    h('p', { class: 'small' }, h('a', { href: '/galeria/' }, 'Más en la galería →')));
}

function card(w) {
  const built = w.status.id === 'available' || w.status.id === 'inProgress';
  return h('article', { class: ['panel', 'world-card', `world-card--${w.status.id}`], id: w.id, 'aria-labelledby': `${w.id}-title` },
    worldBanner(w, { width: 1280, height: 480 }),
    h('div', { class: 'world-card__body' },
      h('div', { class: 'card-title' }, h('h2', { id: `${w.id}-title` }, `Mundo ${w.number}: ${w.name}`), statusBadge(w.status)),
      h('p', { class: 'muted' }, w.theme),
      w.story ? h('p', null, w.story) : null,
      h('div', { class: 'grid grid--2' },
        h('div', null,
          h('h3', null, `Niveles (${w.levelsBuilt} de ${w.levels.length} jugables)`),
          h('ol', null, w.levels.map((l) => h('li', null, `${l.name}`, h('span', { class: 'muted' },
            ` — ${l.built ? 'disponible' : 'planificado'} · ${difficulty(l.difficulty)}${l.bossLevel ? ' · jefe' : ''}`))))),
        h('div', null,
          h('h3', null, built ? 'Mecánicas' : 'Mecánicas previstas'),
          h('ul', { class: 'chips' }, w.mechanics.map((m) => h('li', null, m))))),
      h('dl', { class: 'kv', style: { marginTop: '1rem' } },
        h('dt', null, 'Jefe'),
        h('dd', null, w.boss.built ? `${w.boss.name}${w.boss.title ? ` — ${w.boss.title}` : ''}` : `${w.boss.name} (planificado)`),
        w.minibosses.length ? h('dt', null, 'Minijefes') : null,
        w.minibosses.length ? h('dd', null, w.minibosses.join(', ')) : null,
        h('dt', null, 'Enemigos'),
        h('dd', null, w.enemies.length ? w.enemies.join(', ') : 'Por revelar'),
        h('dt', null, 'Fragmento'),
        h('dd', null, w.fragment
          ? h('span', { class: 'world-card__fragment' }, w.fragment.image ? img(w.fragment.image, '', { width: 28, height: 28 }) : null, w.fragment.name)
          : 'Por revelar')),
      built ? shots(w) : null,
      built ? h('p', null, h('a', { class: 'btn btn--gold', href: '/jugar/' }, `▶ Jugar ${w.name}`)) : null));
}
