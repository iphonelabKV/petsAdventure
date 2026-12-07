import { h, img, statusBadge } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { worldList } from '../data/gameData.js';
import { WORLD_MECHANICS, WORLD_BANNERS } from '../content/catalog.js';
import { LEVEL_DIFFICULTY } from '../../src/data/progression/difficulty.js';

/** Dificultad desde los datos del juego (etiqueta y estrellas). */
const difficulty = (id) => {
  const d = LEVEL_DIFFICULTY[id];
  return d ? `${d.label} ${'★'.repeat(d.stars ?? 0)}` : '—';
};

export function render(main) {
  main.append(
    pageHero('Los cinco mundos', 'Del jardín de Villa Patitas al castillo del Reino de las Sombras. Villa Patitas contiene los primeros tres niveles en el código; los otros mundos se construyen por etapas.'),
    h('div', { class: 'container grid', style: { gap: '2rem' } }, worldList().map(card)));
}

function card(w) {
  const available = w.status.id === 'available';
  const banner = WORLD_BANNERS[w.id]
    ? img(WORLD_BANNERS[w.id], `Paisaje de ${w.name}`, { cls: 'world-card__banner', width: 1280, height: 480 })
    : h('div', { class: 'world-card__placeholder', style: { background: 'linear-gradient(135deg, #3f2717, #1a100a)' }, 'aria-hidden': 'true' }, `Mundo ${w.number} · arte en preparación`);
  return h('article', { class: 'panel world-card', id: w.id, 'aria-labelledby': `${w.id}-title` },
    banner,
    h('div', { class: 'world-card__body' },
      h('div', { class: 'card-title' }, h('h2', { id: `${w.id}-title` }, `Mundo ${w.number}: ${w.name}`), statusBadge(w.status)),
      h('p', null, w.theme),
      h('div', { class: 'grid grid--2' },
        h('div', null,
          h('h3', null, 'Niveles'),
          h('ol', null, w.levels.map((l) => h('li', null, `${l.name}`, h('span', { class: 'muted' },
            ` — ${l.built ? 'disponible' : 'planificado'} · ${difficulty(l.difficulty)}${l.bossLevel ? ' · jefe' : ''}`))))),
        h('div', null,
          h('h3', null, 'Mecánicas principales'),
          h('ul', { class: 'chips' }, (WORLD_MECHANICS[w.id] ?? []).map((m) => h('li', null, m))))),
      h('dl', { class: 'kv', style: { marginTop: '1rem' } },
        h('dt', null, 'Jefe'),
        h('dd', null, available ? `${w.boss.name}${w.boss.title ? ` — ${w.boss.title}` : ''}` : `${w.boss.name} (planificado)`),
        h('dt', null, 'Enemigos'),
        h('dd', null, w.enemies.length ? w.enemies.join(', ') : 'Por revelar'),
        h('dt', null, 'Fragmento'),
        h('dd', null, w.fragment ? w.fragment.name : 'Por revelar'))));
}
