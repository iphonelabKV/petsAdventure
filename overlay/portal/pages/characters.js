import { h, img, statBar } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { characterList } from '../data/gameData.js';

/** Siete fichas. Estadísticas, habilidad y arma salen de src/data (gameData.js). */
export function render(main) {
  const pets = characterList();
  const detail = h('div', { class: 'hero-detail', 'aria-live': 'polite' });
  const buttons = new Map();
  function select(id) {
    const c = pets.find(p => p.id === id) ?? pets[0];
    buttons.forEach((button,key)=>button.setAttribute('aria-pressed', String(key === c.id)));
    detail.replaceChildren(card(c));
  }
  const selector = h('div', { class: 'roster-grid hero-selector', role:'group', 'aria-label': 'Seleccionar héroe' }, pets.map(c => {
    const button = h('button', { type:'button', class:'roster-card', 'aria-pressed':'false' },
      h('div',{class:'roster-art'},img(c.portrait,'',{width:96,height:96})),h('strong',null,c.name),h('span',{class:'roster-role'},c.role));
    buttons.set(c.id,button);
    button.addEventListener('click',()=>{select(c.id);history.replaceState(null,'','#'+c.id);});
    return button;
  }));
  main.append(pageHero('Los siete héroes','Cada mascota tiene una habilidad natural y un arma propia. Elegí una para explorar su ficha.'), h('div',{class:'container'},selector,detail));
  const fromHash = () => select(location.hash.slice(1));
  fromHash(); window.addEventListener('hashchange',fromHash);
}

function card(c) {
  const evolution = c.evolution && !c.evolution.implemented
    ? h('p', null, h('strong', null, 'Evolución futura: '), 'poderes eléctricos y ataques a distancia (prevista, todavía no disponible).')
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
