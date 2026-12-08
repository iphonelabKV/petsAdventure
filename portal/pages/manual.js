import { h, sectionTitle } from '../components/dom.js';
import { pageHero } from '../components/pageHero.js';
import { CONTROL_GUIDE, rowKeysText } from '../../src/data/controls.js';
import { TEAM } from '../../src/core/constants.js';
import { XP_CONFIG } from '../../src/data/progression/experience.js';
import { characterList, projectStatus } from '../data/gameData.js';
import { SECONDARY_WEAPONS } from '../../src/data/weapons.js';

/**
 * Manual del jugador. Todo lo que dice sale del código o de su
 * configuración: controles (data/controls.js), vida y cambio (TEAM),
 * experiencia (XP_CONFIG), habilidades y armas (characters/abilities/weapons).
 * Si una función no existe todavía, se dice explícitamente.
 */
const bolt = Object.values(SECONDARY_WEAPONS ?? {})[0];
const keys = (row) => rowKeysText(row).split(' · ').map((k) => h('kbd', null, k));

export function render(main) {
  const pets = characterList();
  const sections = [
    ['comenzar', 'Cómo comenzar', [
      h('ol', null,
        h('li', null, 'Entrá a ', h('a', { href: '/jugar/' }, 'Jugar'), ' y esperá la carga.'),
        h('li', null, 'En el menú, ', h('kbd', null, 'Enter'), ' o clic para empezar.'),
        h('li', null, 'Elegí tu mascota inicial y confirmá.'),
        h('li', null, 'En el mapa del reino elegí un nivel desbloqueado y presioná ', h('kbd', null, 'Enter'), '.')),
      h('p', null, 'El primer nivel, ', h('em', null, 'Campo de entrenamiento'), ', enseña a moverse, saltar y usar las habilidades.')]],
    ['seleccion', 'Selección de personajes', [
      h('p', null, 'Las siete mascotas están disponibles desde el inicio. La que elijas es la que empieza cada nivel; durante el nivel podés cambiar a cualquiera de las otras.')]],
    ['controles', 'Controles', [
      h('p', null, 'En la computadora se juega con el teclado. En el portal, el teclado sólo actúa sobre el juego cuando está enfocado (hacé clic sobre él). ',
        h('kbd', null, 'Shift'), '+', h('kbd', null, 'Tab'), ' devuelve el foco a la página.'),
      h('h3', null, 'Celular (controles táctiles)'),
      h('p', null, 'En un teléfono aparecen los controles táctiles; si conectás un teclado se ocultan solos. En computadoras (aunque tengan pantalla táctil) y tabletas se juega con teclado. Se juega en horizontal: en vertical el juego se pausa y pide girar el teléfono.'),
      h('ul', null,
        h('li', null, h('strong', null, 'Palanca (izquierda): '), 'mover; empujarla bien hacia arriba sube escaleras y trepa, hacia abajo baja.'),
        h('li', null, h('strong', null, 'Botones (derecha): '), 'saltar (el más grande), atacar, habilidad, usar y cambiar de mascota. El botón del ataque secundario aparece sólo cuando la mascota activa lo tiene desbloqueado.'),
        h('li', null, h('strong', null, 'Ⅱ Pausa: '), 'continuar, ver misiones, ajustes de sonido, reiniciar desde el checkpoint o volver al mapa.'),
        h('li', null, h('strong', null, '⛶ Pantalla completa. '), 'En los menús aparecen flechas, Aceptar y Volver.'),
        h('li', null, 'Se pueden tocar varios botones a la vez (por ejemplo, correr y saltar).')),
      h('p', null, 'Para jugar sin el portal y a pantalla completa abrí ', h('a', { href: '/juego/' }, '/juego/'), '.'),
      CONTROL_GUIDE.map((group) => h('div', { class: 'section' },
        h('h3', null, group.title),
        h('div', { class: 'table-wrap' }, h('table', null,
          h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Acción'), h('th', { scope: 'col' }, 'Teclas'))),
          h('tbody', null, group.rows.map((row) => h('tr', null, h('td', null, row.action), h('td', null, keys(row)))))))))]],
    ['movimiento', 'Movimiento y saltos', [
      h('p', null, 'Cada mascota tiene su velocidad y su salto. Mantener el botón de salto hace el salto más alto; soltarlo antes lo acorta.'),
      h('ul', null,
        h('li', null, 'Jumper Wire Estanito tiene doble salto: un salto extra en el aire por cada aterrizaje.'),
        h('li', null, 'Poli trepa paredes: ', h('kbd', null, '↑'), '/', h('kbd', null, '↓'), ' para subir o bajar y ', h('kbd', null, 'Espacio'), ' para saltar desde la pared.'),
        h('li', null, 'Paloma planea: mantené el salto mientras cae para bajar despacio (un tiempo limitado por salto).'),
        h('li', null, 'Alma, Zulu y Lilo (las salchichas) entran en los túneles bajos de un bloque.'),
        h('li', null, 'En el bosque hay corrientes de aire que elevan a cualquier mascota.'))]],
    ['habilidades', 'Habilidades', [
      h('p', null, 'Cada mascota tiene una habilidad natural, independiente de su arma. Las activas se usan con ', h('kbd', null, 'Q'), '; las pasivas funcionan solas.'),
      h('div', { class: 'table-wrap' }, h('table', null,
        h('thead', null, h('tr', null, ['Mascota', 'Habilidad', 'Tipo', 'Qué hace'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', null, pets.map((c) => h('tr', null, h('td', null, c.name), h('td', null, c.ability.name), h('td', null, c.ability.type), h('td', null, c.ability.description)))))),
      h('p', { class: 'small muted' }, 'Las recargas y los usos son de cada mascota y no se reinician al cambiar.')]],
    ['cambio', 'Cambio de mascota', [
      h('p', null, 'Usá ', h('kbd', null, '1'), '–', h('kbd', null, '7'), ' para una mascota concreta o ', h('kbd', null, 'Tab'), ' para la siguiente. ',
        `El cambio conserva posición, velocidad y salto, tiene una espera de ${TEAM.SWITCH_COOLDOWN_MS} ms y se bloquea si la nueva mascota no entra en el lugar (por ejemplo, dentro de un túnel).`),
      h('p', null, `La vida es compartida por todo el equipo: ${TEAM.MAX_HEALTH} corazones. Cambiar de mascota no la recupera.`)]],
    ['ataques', 'Ataques y armas', [
      h('p', null, 'Cada mascota ataca con su arma usando ', h('kbd', null, 'J'), '. Todo ataque tiene preparación, golpe y recuperación, y cada golpe daña una sola vez a cada enemigo. ',
        'La tecla ', h('kbd', null, 'K'), ' es el ataque secundario: hoy sólo lo tiene Jumper Wire Estanito',
        bolt ? ` (${bolt.name})` : '', ', que se desbloquea al completar el Sendero Encantado y también energiza cristales conductores.'),
      h('p', null, 'Paloma, además de su arma, usa ', h('kbd', null, 'Q'), ' como escudo de viento cuando no hay un mecanismo cerca: bloquea de frente y devuelve una ráfaga.'),
      h('p', null, 'También se puede vencer a muchos enemigos saltándoles encima. Ningún camino obligatorio exige un arma concreta. ',
        h('a', { href: '/armamento/' }, 'Ver todas las armas'), '.')]],
    ['misiones', 'Misiones', [
      h('ul', null,
        h('li', null, h('strong', null, 'Principales: '), 'obligatorias. Abren la puerta final y permiten terminar el nivel en la bandera.'),
        h('li', null, h('strong', null, 'Secundarias: '), 'opcionales (monedas, huellas doradas, rescates, secretos, jefe sin daño…). Dan recompensas extra.')),
      h('p', null, 'La lista aparece en pantalla; ', h('kbd', null, 'M'), ' alterna entre vista compacta y expandida.')]],
    ['coleccionables', 'Coleccionables', [
      h('p', null, 'Monedas, huellas doradas, llaves, engranajes, corazones, cofres y animales para rescatar. Algunas huellas y cofres sólo se alcanzan con la habilidad de una mascota concreta: volver con otra es parte de la exploración.')]],
    ['experiencia', 'Experiencia y recompensas', [
      h('p', null, `Al completar un nivel, cada mascota que usaste recibe ${XP_CONFIG.LEVEL_CLEAR} XP más lo que ganó venciendo enemigos, y la que llega a la meta suma ${XP_CONFIG.FINISHER_BONUS} XP. Hay ${XP_CONFIG.MAX_LEVEL} niveles de experiencia.`),
      h('p', null, 'Por ahora la experiencia muestra tu progreso y no cambia las estadísticas. Las misiones dan monedas, experiencia y objetos. Cada mundo termina con un fragmento de la Gran Huella: la Esmeralda de la Vida (Mundo 1) y el Fragmento del Equilibrio (Mundo 2).')]],
    ['refugio', 'Refugio de Pataria', [
      h('p', null, 'El Refugio (organizar el equipo, ver coleccionables, la historia de Paloma y sus crías) está planificado y todavía no existe en el juego. Mientras tanto, el mapa del reino muestra el progreso de cada nivel (', h('kbd', null, 'H'), ' abre la historia de lo recorrido).')]],
    ['checkpoints', 'Checkpoints, derrota y reintentos', [
      h('ul', null,
        h('li', null, 'Al tocar un checkpoint se guarda la partida en curso.'),
        h('li', null, 'Caer a un pozo quita un corazón y te devuelve al último checkpoint.'),
        h('li', null, 'Sin corazones, el nivel se reinicia desde el último checkpoint con la vida completa. Lo ya conseguido en el intento se conserva.'),
        h('li', null, h('kbd', null, 'R'), ' reinicia desde el último checkpoint en cualquier momento.'),
        h('li', null, 'Desde el mapa, ', h('kbd', null, 'C'), ' continúa una partida guardada en un checkpoint.'))]],
    ['guardado', 'Guardado y progresión', [
      h('p', null, 'El progreso se guarda automáticamente en este navegador (LocalStorage): niveles, misiones, monedas, experiencia, objetos y escenas vistas.'),
      h('ul', null,
        h('li', null, 'Los niveles se desbloquean en orden. Al completar los tres niveles de un mundo se desbloquea el siguiente.'),
        h('li', null, 'Borrar los datos del navegador borra la partida.'),
        h('li', null, 'El juego descarga el arte y la música de cada nivel recién cuando lo vas a jugar (y anticipa el siguiente): el arranque es más rápido y la partida no cambia.'),
        h('li', null, 'Para llevar tu partida a otro navegador o a la versión publicada, usá ', h('strong', null, 'Exportar / Importar partida'), ' en la página ', h('a', { href: '/jugar/' }, 'Jugar'), '.'))]],
    ['pantalla', 'Pantalla completa y configuración', [
      h('p', null, 'El botón ', h('em', null, 'Pantalla completa'), ' de la página Jugar agranda el juego; ', h('kbd', null, 'Esc'), ' sale de la pantalla completa (el navegador usa esa tecla primero). El juego se pausa solo al cambiar de pestaña o minimizar, y continúa al volver.'),
      h('p', null, 'Sonido: la tecla ', h('kbd', null, 'O'), ' (o el botón ', h('em', null, '♪ Sonido'), ' del menú y del mapa) abre los ajustes de volumen general, música, ambiente, efectos e interfaz, y la opción de silenciar. El botón ', h('em', null, 'Sonido'), ' de la página Jugar silencia o activa todo. El navegador habilita el audio después del primer clic o tecla.'),
      h('p', null, 'Se guardan en el navegador las preferencias de sonido y la vista de misiones (', h('kbd', null, 'M'), ').')]],
  ];

  const faq = [
    ['¿Se puede jugar en el celular?', 'Sí, en el navegador y en horizontal, con controles táctiles. Para más espacio usá /juego/ a pantalla completa. Una app para Android está planificada (todavía no hay APK).'],
    ['¿Por qué no aparece mi partida?', 'Las partidas se guardan por navegador y por sitio. Exportala desde donde jugaste e importala en el nuevo lugar.'],
    ['Las flechas mueven la página en vez de la mascota', 'Hacé clic sobre el juego: el teclado sólo lo controla cuando está enfocado.'],
    ['¿Cuántos mundos hay?', `Hay cinco planificados. ${projectStatus().sentence} Los demás llegan en próximas versiones.`],
    ['¿Necesito una mascota concreta para terminar un nivel?', 'No. Las habilidades abren atajos, secretos y coleccionables opcionales; el camino principal se puede hacer con cualquiera.'],
  ];

  const index = h('nav', { class: 'panel panel--wood', 'aria-label': 'Índice del manual' },
    h('h2', null, 'Índice'),
    h('ul', { class: 'chips' }, [...sections.map(([id, title]) => h('li', null, h('a', { href: `#${id}` }, title))), h('li', null, h('a', { href: '#faq' }, 'Preguntas frecuentes'))]));

  main.append(
    pageHero('Manual del jugador', 'Todo lo necesario para recorrer Pataria. Los controles de esta página son los mismos que usa el juego.'),
    h('div', { class: 'container' },
      index,
      sections.map(([id, title, content]) => h('section', { class: 'section', 'aria-labelledby': id },
        sectionTitle(title, { id }), h('div', { class: 'panel' }, content))),
      h('section', { class: 'section', 'aria-labelledby': 'faq' },
        sectionTitle('Preguntas frecuentes', { id: 'faq' }),
        h('div', { class: 'grid', style: { gap: '0.75rem' } }, faq.map(([q, a]) => h('details', { class: 'panel' }, h('summary', null, h('strong', null, q)), h('p', { style: { marginTop: '0.75rem' } }, a)))))));
}
