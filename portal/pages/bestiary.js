import { h, img, sectionTitle, spoiler } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { bestiary } from '../data/gameData.js';

/**
 * Bestiario desde ENEMY_TYPES / BOSS_TYPES. Rangos (común, veterano, élite):
 * cada uno cambia los PATRONES de ataque, no sólo la vida. Los jefes van
 * tapados como spoiler. Los jefes de mundos futuros no se muestran.
 */
export function render(main) {
  const { enemies, bosses } = bestiary();
  main.append(
    pageHero('Bestiario', 'Las criaturas corrompidas de Pataria. Todo ataque enemigo tiene un aviso y una ventana para responder.'),
    h('div', { class: 'container' },
      h('section', { class: 'section' },
        sectionTitle('Enemigos', { lead: 'Cada especie existe en rango común, veterano y élite: subir de rango agrega reacciones y ataques nuevos. Agrupados por el mundo donde aparecen primero.' }),
        byWorld(enemies).map(([world, list]) => h('div', { class: 'section' },
          h('h3', null, world),
          h('div', { class: 'grid grid--3' }, list.map(enemyCard))))),
      h('section', { class: 'section' },
        sectionTitle('Minijefes y jefes', { lead: 'Incluyen los jefes de todos los mundos disponibles. Abrí cada ficha si no te importan los spoilers.' }),
        h('div', { class: 'grid grid--2' }, bosses.map(bossCard))),
      h('p', { class: 'muted' }, 'Los enemigos y jefes de los mundos siguientes se agregan al bestiario cuando llegan al juego.')));
}

/** [[mundo, enemigos]] en el orden en que aparecen (los datos ya vienen ordenados). */
function byWorld(enemies) {
  const groups = new Map();
  enemies.forEach((e) => {
    const world = e.appearances[0]?.world ?? 'Sin nivel todavía';
    if (!groups.has(world)) groups.set(world, []);
    groups.get(world).push(e);
  });
  return [...groups];
}

function enemyCard(e) {
  return h('article', { class: 'panel', id: e.id, 'aria-labelledby': `${e.id}-name` },
    h('div', { class: 'card-media' }, img(e.image, e.name, { height: 170 })),
    h('div', { class: 'card-title' }, h('h3', { id: `${e.id}-name` }, e.name), h('span', { class: 'badge badge--planned' }, e.categoryLabel)),
    h('p', { class: 'muted small' }, e.appearances.length ? `Aparece en: ${e.appearances.map((a) => a.level).join(' · ')}` : 'Todavía no aparece en ningún nivel'),
    h('ul', { class: 'chips' }, e.traits.map((t) => h('li', null, t))),
    h('div', { class: 'table-wrap', style: { marginTop: '0.75rem' } }, h('table', null,
      h('thead', null, h('tr', null, ['Rango', 'Vida', 'Ataques'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, e.ranks.map((r) => h('tr', null, h('td', null, r.label), h('td', null, String(r.hp)), h('td', null, `${r.movement}; ${r.attacks.join(', ') || '—'}`)))))),
    h('h4', { style: { marginTop: '0.75rem' } }, 'Cómo vencerlo'),
    h('ul', null, e.weaknesses.map((t) => h('li', null, t))),
    h('p', { class: 'muted small' }, 'Vida en golpes base; aumenta con la dificultad de cada nivel.'));
}

function bossCard(b) {
  return h('article', { class: 'panel', id: b.id },
    h('div', { class: 'card-title' }, h('h3', null, b.categoryLabel), h('span', { class: 'badge badge--inProgress' }, b.appearances[0]?.level ?? '')),
    spoiler(`ver ${b.categoryLabel.toLowerCase()}`,
      h('div', { class: 'card-media' }, img(b.image, b.name, { height: 200 })),
      h('h4', null, `${b.name} — ${b.title}`),
      h('dl', { class: 'kv' },
        h('dt', null, 'Fases'), h('dd', null, String(b.phases)),
        b.phaseTitles.length ? [h('dt', null, 'Cambios de fase'), h('dd', null, b.phaseTitles.join(' · '))] : null,
        b.maxSummons ? [h('dt', null, 'Invocaciones'), h('dd', null, `hasta ${b.maxSummons} a la vez`)] : null,
        h('dt', null, 'Debilidad'), h('dd', null, 'Sólo recibe daño en la ventana de recuperación después de cada ataque.'))));
}
