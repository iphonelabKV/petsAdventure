import { h, img, statBar } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { characterList } from '../data/gameData.js';

/** Siete fichas. Estadísticas, habilidad y arma salen de src/data (gameData.js). */
export function render(main) {
  const pets = characterList();
  main.append(
    pageHero('Los siete héroes', 'Cada mascota tiene una habilidad natural (Q) y un arma propia (J). Las estadísticas de esta página salen directamente de los datos del juego.'),
    h('div', { class: 'container' },
      h('nav', { 'aria-label': 'Ir a un personaje' },
        h('ul', { class: 'jump-nav' }, pets.map((c) => h('li', null, h('a', { class: 'btn btn--ghost', href: `#${c.id}` }, c.name))))),
      h('div', { class: 'grid', style: { gap: '2rem' } }, pets.map(card))));
}

function card(c) {
  const evolution = c.evolution && !c.evolution.implemented
    ? h('p', null, h('strong', null, 'Evolución futura: '), c.evolution.firstPower
      ? 'poderes eléctricos. El primero, un rayo a distancia (tecla K), se desbloquea al completar el Sendero Encantado.'
      : 'poderes eléctricos y ataques a distancia (prevista, todavía no disponible).')
    : null;
  return h('article', { class: 'panel character', id: c.id, 'aria-labelledby': `${c.id}-name` },
    h('div', { class: 'character__art' },
      img(c.pose, `${c.name}, ${c.species.toLowerCase()}`, { width: 304, height: 257, cls: 'character__pose' }),
      img(c.portrait, `Retrato de ${c.name}`, { width: 96, height: 96, cls: 'character__portrait' })),
    h('div', null,
      h('div', { class: 'card-title' }, h('h2', { id: `${c.id}-name` }, c.name), h('span', { class: 'badge badge--available' }, c.role)),
      h('p', { class: 'card-sub muted' }, c.species),
      c.summary ? h('p', null, c.summary) : null,
      c.personality ? h('p', null, h('strong', null, 'Personalidad: '), c.personality) : null,
      h('dl', { class: 'kv' },
        h('dt', null, 'Habilidad'),
        h('dd', null, `${c.ability.name} — ${c.ability.description} `, h('span', { class: 'muted' },
          `(${c.ability.type}${c.ability.cooldownS ? `, recarga ${c.ability.cooldownS} s` : ''}${c.ability.charges ? `, ${c.ability.charges} usos por intento` : ''})`)),
        h('dt', null, 'Arma'),
        h('dd', null, c.weapon ? `${c.weapon.name} — ${c.weapon.kindLabel}, ${c.weapon.range.label.toLowerCase()}` : '—'),
        h('dt', null, 'Movimiento'),
        h('dd', null, `${c.raw.maxSpeed} px/s · salto de ${c.raw.jumpTiles} bloques${c.smallTunnels ? ' · entra en túneles de 1 bloque' : ''}`)),
      h('div', { class: 'character__stats' }, c.stats.map((s) => statBar(s.label, s.value))),
      h('div', { class: 'character__lists' },
        h('div', null, h('h3', null, 'Fortalezas'), h('ul', null, c.strengths.map((t) => h('li', null, t)))),
        c.weaknesses.length ? h('div', null, h('h3', null, 'Debilidades'), h('ul', null, c.weaknesses.map((t) => h('li', null, t)))) : null),
      evolution,
      h('p', { class: 'muted small' }, 'Estadísticas relativas al resto del equipo (0–100). Vista animada: próximamente, con los spritesheets definitivos.')));
}
