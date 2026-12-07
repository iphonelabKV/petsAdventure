import { h, img, sectionTitle, spoiler, statusBadge } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { renderMarkdown } from '../components/markdown/render.js';
import { loadEditorial, resolveDocLink } from '../content/docs.js';
import { CUTSCENES } from '../../src/data/cutscenes/index.js';
import { IMAGES } from '../../src/data/art/artAssets.js';
import { worldList } from '../data/gameData.js';

/**
 * Historia. Base verificable: la premisa del proyecto (CLAUDE.md §2) y los
 * diálogos REALES de las escenas del juego (data/cutscenes). Cuando llegue
 * LORE.md (PATARIA_WEB_PORTAL) se muestra arriba como texto principal.
 */
const imagePath = (key) => {
  const path = Object.values(IMAGES).find((i) => i.key === key)?.path;
  return path ? `/${path}` : null;
};

export function render(main) {
  const lore = h('div');
  loadEditorial('LORE.md').then((text) => {
    if (text) lore.replaceWith(h('section', { class: 'container section panel panel--wood' }, renderMarkdown(text, { resolveLink: resolveDocLink }).element));
  });

  const premise = h('section', { class: 'container section' },
    h('div', { class: 'grid grid--2' },
      h('article', { class: 'panel' },
        h('h2', null, 'El reino de Pataria'),
        h('p', null, 'Pataria es un reino mágico protegido por una reliquia ancestral: ', h('strong', null, 'la Gran Huella'), '.'),
        h('p', null, 'Una fuerza oscura rompió el equilibrio del reino al partir la reliquia en ', h('strong', null, 'cinco fragmentos'),
          ' y esparcirlos por distintas regiones. Desde entonces los caminos se volvieron peligrosos, las criaturas del reino se corrompieron, aparecieron obstáculos mágicos y la capital cayó en sombras.')),
      h('article', { class: 'panel' },
        h('h2', null, 'Los siete héroes'),
        h('p', null, 'Un equipo de mascotas emprende la aventura para restaurar el reino: Alma, Zulu y Lilo, tres salchichas; Paloma, una border collie; y tres gatos: Jumper Wire Estanito, Manchis y Poli.'),
        h('p', null, 'Cada una aporta su habilidad. Juntas recorren los cinco mundos en busca de los fragmentos.'),
        h('p', null, h('a', { href: '/personajes/' }, 'Conocer a los héroes →')))));

  const jumper = h('section', { class: 'container section' },
    h('article', { class: 'panel panel--wood' },
      h('div', { class: 'grid grid--2', style: { alignItems: 'center' } },
        h('div', null,
          h('h2', null, 'Jumper Wire Estanito'),
          h('p', null, 'Un único gato gris, el más poderoso del grupo: domina el aire con su doble salto y empuña la espada ancestral.'),
          h('p', null, 'Su historia completa llegará con los textos definitivos. El juego ya adelanta que su poder crecerá: una evolución eléctrica lo espera más adelante en la aventura.'),
          h('p', { class: 'muted small' }, 'Texto provisional: se reemplaza con LORE.md del paquete editorial.')),
        img('/portal/img/pets/jumperWireEstanito-pose.webp', 'Jumper Wire Estanito con su capa roja', { width: 304, height: 257, cls: 'character__pose' }))));

  const chapters = h('section', { class: 'container section' },
    sectionTitle('Capítulos de la aventura', { lead: 'Cada mundo es un capítulo y guarda un fragmento de la Gran Huella.' }),
    h('ol', { class: 'timeline' }, worldList().map((w) => h('li', { class: 'panel panel--wood roadmap-item' },
      h('div', null, h('h3', null, `Capítulo ${w.number}: ${w.name}`), h('p', { class: 'muted' }, w.theme)),
      statusBadge(w.status)))));

  const scenes = Object.values(CUTSCENES);
  const cutscenes = h('section', { class: 'container section' },
    sectionTitle('Escenas de la aventura', { lead: 'Las escenas narrativas del juego con sus diálogos, en orden. Contienen spoilers de los mundos ya disponibles.' }),
    h('div', { class: 'grid', style: { gap: '1rem' } }, scenes.map((scene) => {
      const src = imagePath(scene.imageKey);
      return spoiler(scene.title,
        h('div', { class: 'grid grid--2' },
          src ? img(src, `Ilustración de la escena "${scene.title}"`, { width: 1920, height: 1080 }) : null,
          h('div', null, scene.pages.map((p) => h('p', null, h('strong', null, `${p.speaker}: `), p.text)))));
    })));

  main.append(
    pageHero('La historia de Pataria', 'Una reliquia rota, cinco fragmentos perdidos y siete mascotas dispuestas a recuperarlos.'),
    lore, premise, jumper, chapters, cutscenes);
}
