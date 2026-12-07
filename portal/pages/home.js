import { h, img, sectionTitle, statusBadge } from '../components/dom.js';
import { SITE } from '../site.config.js';
import { BUILD } from '../build.js';
import { characterList, worldList, projectSummary, projectStatus } from '../data/gameData.js';
import { RELEASES } from '../content/changelog.js';
import { worldBanner } from '../components/worldBanner.js';

export function render(main) {
  const summary = projectSummary();
  const status = projectStatus();
  const hero = h('section', { class: 'hero', 'aria-labelledby': 'hero-title' },
    h('img', { class: 'hero__bg', src: '/assets/art/world1/bg-villa-patitas-menu.webp', alt: '', 'aria-hidden': 'true', fetchpriority: 'high', decoding: 'async' }),
    h('div', { class: 'hero__content' },
      h('h1', { id: 'hero-title', class: 'hero__title' }, SITE.name),
      h('p', { class: 'hero__subtitle' }, SITE.tagline),
      h('p', { class: 'hero__pitch' },
        'Una aventura de plataformas en pixel art: siete mascotas recorren el reino de Pataria para recuperar los fragmentos de la Gran Huella. ',
        'Cada una tiene su habilidad y su arma; combinarlas abre caminos y secretos.'),
      h('div', { class: 'hero__meta' },
        h('span', { class: 'badge badge--inProgress' }, status.stage),
        h('span', { class: 'badge badge--planned' }, `Versión ${BUILD.version}`)),
      h('div', { class: 'btn-row' },
        h('a', { href: '/jugar/', class: 'btn btn--gold btn--big' }, '▶ Jugar ahora'),
        h('a', { href: '/historia/', class: 'btn btn--ghost' }, 'Conocer la historia'))));

  const facts = h('section', { class: 'container section', 'aria-label': 'El proyecto en números' },
    h('div', { class: 'panel panel--wood' },
      h('div', { class: 'facts' },
        [
          [summary.pets, 'mascotas jugables'],
          [`${summary.levelsBuilt} / ${summary.levelsPlanned}`, 'niveles jugables'],
          [`${summary.worldsAvailable} / ${summary.worlds}`, 'mundos completos'],
          [summary.weapons, 'armas'],
          [summary.enemySpecies, 'especies de enemigos'],
          [summary.bossesBuilt, 'jefes y minijefes'],
        ].map(([value, label]) => h('div', { class: 'fact' }, h('span', { class: 'fact__value' }, String(value)), h('span', { class: 'fact__label' }, label))))));

  const pets = h('section', { class: 'container section' },
    sectionTitle('Los siete héroes', { lead: 'Tres salchichas, una border collie y tres gatos. Cambiá de mascota en cualquier momento del nivel.' }),
    h('div', { class: 'pet-strip' }, characterList().map((c) => h('a', { class: 'pet-chip', href: `/personajes/#${c.id}` },
      img(c.portrait, `Retrato de ${c.name}`, { width: 96, height: 96 }), h('span', null, c.name)))),
    h('p', null, h('a', { href: '/personajes/' }, 'Ver fichas completas →')));

  const worlds = h('section', { class: 'container section' },
    sectionTitle('El reino de Pataria', { lead: `Cinco mundos, quince niveles y cinco jefes. ${status.sentence}` }),
    h('div', { class: 'grid grid--3' }, worldList().map((w) => h('a', { class: ['panel', 'world-card', `world-card--${w.status.id}`], href: `/mundos/#${w.id}`, style: { textDecoration: 'none' } },
      worldBanner(w, { width: 640, height: 240 }),
      h('div', { class: 'world-card__body' },
        h('div', { class: 'card-title' }, h('h3', null, `${w.number}. ${w.name}`), statusBadge(w.status)),
        h('p', { class: 'muted' }, w.theme),
        h('p', { class: 'small muted' }, `${w.levelsBuilt} de ${w.levels.length} niveles jugables`))))),
    h('p', null, h('a', { href: '/mundos/' }, 'Explorar los mundos →')));

  const latest = RELEASES.slice(0, 3);
  const news = h('section', { class: 'container section' },
    sectionTitle('Últimas novedades'),
    h('div', { class: 'grid grid--3' }, latest.map((r) => h('article', { class: 'panel' },
      h('h3', null, r.title),
      h('p', { class: 'muted small' }, r.date ? h('time', { datetime: r.date }, r.date) : 'Sin fecha', ' · ', r.version),
      h('ul', null, r.added.slice(0, 4).map((t) => h('li', null, t)))))),
    h('p', null, h('a', { href: '/novedades/' }, 'Todas las novedades →')));

  const more = h('section', { class: 'container section' },
    h('div', { class: 'grid grid--3' },
      [
        ['Manual del jugador', 'Controles, misiones, guardado y preguntas frecuentes.', '/manual/'],
        ['Bestiario y armamento', 'Enemigos, jefes y las siete armas con sus datos reales.', '/bestiario/'],
        ['Documentación técnica', 'Diseño de juego, arquitectura y despliegue del proyecto.', '/documentacion/'],
      ].map(([title, text, href]) => h('a', { class: 'panel panel--wood', href, style: { textDecoration: 'none' } },
        h('h3', null, title), h('p', { class: 'muted' }, text)))));

  main.append(hero, facts, pets, worlds, news, more);
}
