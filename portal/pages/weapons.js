import { h, img, sectionTitle } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { weaponList } from '../data/gameData.js';

/** Armamento: sólo armas implementadas (src/data/weapons.js). */
export function render(main) {
  const weapons = weaponList();
  const groups = [
    ['short', 'Corta distancia'],
    ['medium', 'Media distancia'],
    ['long', 'Larga distancia'],
  ];
  main.append(
    pageHero('Armamento', 'Cada mascota tiene un arma exclusiva y la usa con J. Los valores de esta página salen del código del juego.'),
    h('div', { class: 'container' },
      h('section', { class: 'section' },
        sectionTitle('Comparativa'),
        h('div', { class: 'table-wrap' }, h('table', null,
          h('caption', { class: 'visually-hidden' }, 'Armas ordenadas por daño por segundo'),
          h('thead', null, h('tr', null, ['Arma', 'Mascota', 'Tipo', 'Daño', 'Ataques/s', 'Daño/s', 'Alcance'].map((t) => h('th', { scope: 'col' }, t)))),
          h('tbody', null, weapons.map((w) => h('tr', null,
            h('th', { scope: 'row' }, w.name), h('td', null, w.ownerName), h('td', null, w.kindLabel), h('td', null, String(w.damage)),
            h('td', null, String(w.attacksPerSecond)), h('td', null, String(w.dps)), h('td', null, `${w.reachTiles} bloques`)))))),
        h('p', { class: 'muted small' }, 'Alcance aproximado en bloques del nivel. El daño por segundo es teórico (daño ÷ tiempo entre ataques).')),
      groups.map(([id, label]) => {
        const list = weapons.filter((w) => w.range.id === id);
        if (!list.length) return null;
        return h('section', { class: 'section' }, sectionTitle(label), h('div', { class: 'grid grid--3' }, list.map(card)));
      }),
      h('section', { class: 'section' },
        h('div', { class: 'panel panel--wood' },
          h('h2', null, 'Próximamente'),
          h('ul', null,
            h('li', null, 'Ataque secundario (tecla K, ya reservada).'),
            h('li', null, 'Evolución eléctrica de la espada de Jumper Wire Estanito, con ataques a distancia.'),
            h('li', null, 'Rarezas y mejoras de armas: planificadas, todavía no existen en el juego.'))))));
}

function card(w) {
  return h('article', { class: 'panel', id: w.id },
    h('div', { class: 'card-media' }, img(w.image, `Ícono de ${w.name}`, { height: 120 })),
    h('div', { class: 'card-title' }, h('h3', null, w.name), h('span', { class: 'badge badge--available' }, 'Disponible')),
    h('p', { class: 'card-sub muted' }, `Arma exclusiva de ${w.ownerName}`),
    h('dl', { class: 'kv' },
      h('dt', null, 'Tipo'), h('dd', null, w.kindLabel),
      h('dt', null, 'Daño'), h('dd', null, `${w.damage} por golpe · ${w.dps} por segundo`),
      h('dt', null, 'Velocidad'), h('dd', null, `${w.attacksPerSecond} ataques por segundo`),
      h('dt', null, 'Alcance'), h('dd', null, `${w.range.label} (≈ ${w.reachTiles} bloques)`),
      h('dt', null, 'Fases'), h('dd', null, `preparación ${w.phases.windupMs} ms · ${w.kind === 'melee' ? `golpe ${w.phases.activeMs} ms` : 'disparo'} · recuperación ${w.phases.recoverMs} ms`)),
    (w.breaksWalls || w.pierce || w.evolution) ? h('ul', { class: 'chips', style: { marginTop: '0.75rem' } },
      w.breaksWalls ? h('li', null, 'Rompe paredes agrietadas') : null,
      w.pierce ? h('li', null, 'Atraviesa enemigos y vuelve') : null,
      w.evolution ? h('li', null, 'Evolución eléctrica prevista') : null) : null);
}
