/**
 * Galería del portal. Cada imagen sale de una captura real del juego
 * (docs/capturas/…, Full HD). `npm run portal:assets` genera la versión web
 * (public/portal/gallery/<id>.webp, 1600 px) y su miniatura (<id>-thumb.webp).
 *
 * Para sumar una: agregar la entrada con `source`, correr el script.
 * `world`: id del mundo (data/progression/worlds.js) o null si es general;
 * la galería se agrupa por mundo y la página Mundos muestra las del suyo.
 * `spoiler: true` → se muestra tapada hasta que el visitante la abra.
 * No usar fotografías reales de las mascotas.
 */
export const GALLERY_CATEGORIES = Object.freeze([
  { id: 'levels', label: 'Escenarios' },
  { id: 'combat', label: 'Combate' },
  { id: 'bosses', label: 'Jefes' },
  { id: 'cutscenes', label: 'Cinemáticas' },
  { id: 'interface', label: 'Interfaz' },
]);

export const GALLERY = Object.freeze([
  { id: 'jardines-inicio', source: 'docs/capturas/nivel_1-2/jardines-inicio.jpg', world: 'world1', category: 'levels', caption: 'Los jardines perdidos (nivel 1-2): entrada' },
  { id: 'jardines-ruinas', source: 'docs/capturas/nivel_1-2/jardines-ruinas.jpg', world: 'world1', category: 'levels', caption: 'Los jardines perdidos: ruinas y ascensor' },
  { id: 'campos-dorados', source: 'docs/capturas/nivel_1-3/campos-dorados.jpg', world: 'world1', category: 'levels', caption: 'El molino abandonado (nivel 1-3): campos dorados' },
  { id: 'interior-molino', source: 'docs/capturas/nivel_1-3/interior-molino.jpg', world: 'world1', category: 'levels', caption: 'Interior del molino' },
  { id: 'catacumbas', source: 'docs/capturas/nivel_1-3/catacumbas.jpg', world: 'world1', category: 'levels', caption: 'Catacumbas del molino' },
  { id: 'torre-viento', source: 'docs/capturas/nivel_1-3/torre-viento.jpg', world: 'world1', category: 'levels', caption: 'Torre del viento' },
  { id: 'arma-martillo', source: 'docs/capturas/nivel_1-3/arma-martillo.jpg', world: 'world1', category: 'combat', caption: 'Alma ataca con el martillo' },
  { id: 'arma-escudo', source: 'docs/capturas/nivel_1-3/arma-escudo.jpg', world: 'world1', category: 'combat', caption: 'Paloma lanza su escudo' },
  { id: 'flor-aviso', source: 'docs/capturas/nivel_1-2/flor-aviso.jpg', world: 'world1', category: 'bosses', caption: 'Flor Devoradora: aviso de ataque', spoiler: true },
  { id: 'flor-semillas', source: 'docs/capturas/nivel_1-2/flor_semillas.jpg', world: 'world1', category: 'bosses', caption: 'Flor Devoradora: lluvia de semillas', spoiler: true },
  { id: 'jefe-aviso', source: 'docs/capturas/nivel_1-3/jefe-aviso.jpg', world: 'world1', category: 'bosses', caption: 'Espantapájaros Encantado', spoiler: true },
  { id: 'jefe-hojas', source: 'docs/capturas/nivel_1-3/jefe-hojas-invocacion.jpg', world: 'world1', category: 'bosses', caption: 'Espantapájaros: hojas e invocación', spoiler: true },
  { id: 'escena-rumbo', source: 'docs/capturas/nivel_1-3/escena-rumbo-al-molino.jpg', world: 'world1', category: 'cutscenes', caption: 'Escena: Rumbo al molino', spoiler: true },
  { id: 'escena-jefe', source: 'docs/capturas/nivel_1-3/escena-antes-del-jefe.jpg', world: 'world1', category: 'cutscenes', caption: 'Escena: El corazón del molino', spoiler: true },
  { id: 'escena-victoria', source: 'docs/capturas/nivel_1-3/escena-victoria.jpg', world: 'world1', category: 'cutscenes', caption: 'Escena: La Esmeralda de la Vida', spoiler: true },
  { id: 'sendero-entrada', source: 'docs/capturas/nivel_2-1/sendero-entrada.jpg', world: 'world2', category: 'levels', caption: 'Sendero Encantado (nivel 2-1): entrada al bosque' },
  { id: 'sendero-criaturas', source: 'docs/capturas/nivel_2-1/sendero-criaturas.jpg', world: 'world2', category: 'combat', caption: 'Sendero Encantado: criaturas del bosque' },
  { id: 'sendero-lunar', source: 'docs/capturas/nivel_2-2/sendero-lunar.jpg', world: 'world2', category: 'levels', caption: 'Sendero Encantado II (nivel 2-2): el sendero lunar' },
  { id: 'santuario-viento', source: 'docs/capturas/nivel_2-2/santuario-viento.jpg', world: 'world2', category: 'levels', caption: 'Sendero Encantado II: Paloma entre santuarios de viento' },
  { id: 'arbol-raices', source: 'docs/capturas/nivel_2-3/arbol-raices.jpg', world: 'world2', category: 'levels', caption: 'El Árbol Ancestral (nivel 2-3): raíces profundas' },
  { id: 'camara-vitalidad', source: 'docs/capturas/nivel_2-3/camara-vitalidad.jpg', world: 'world2', category: 'levels', caption: 'El Árbol Ancestral: cámara de vitalidad' },
  { id: 'guardian-ciervo', source: 'docs/capturas/nivel_2-1/guardian-ciervo.jpg', world: 'world2', category: 'bosses', caption: 'Guardián Ciervo Místico', spoiler: true },
  { id: 'liria', source: 'docs/capturas/nivel_2-2/liria.jpg', world: 'world2', category: 'bosses', caption: 'Liria, la Lechuza del Sendero', spoiler: true },
  { id: 'guardian-raices', source: 'docs/capturas/nivel_2-3/guardian-raices.jpg', world: 'world2', category: 'bosses', caption: 'Guardián de las Raíces', spoiler: true },
  { id: 'playa-naufragio', source: 'docs/capturas/nivel_3-1/playa-naufragio.jpg', world: 'world3', category: 'levels', caption: 'El naufragio de las almas (nivel 3-1): la playa' },
  { id: 'muelles-marea', source: 'docs/capturas/nivel_3-1/muelles-marea.jpg', world: 'world3', category: 'levels', caption: 'El naufragio de las almas: muelles con marea alta' },
  { id: 'gruta-sellos', source: 'docs/capturas/nivel_3-1/gruta-sellos.jpg', world: 'world3', category: 'levels', caption: 'El naufragio de las almas: la gruta de los sellos' },
  { id: 'gancho-zulu', source: 'docs/capturas/nivel_3-1/gancho-zulu.jpg', world: 'world3', category: 'levels', caption: 'Zulu y su gancho' },
  { id: 'templo-prisma', source: 'docs/capturas/nivel_3-1/templo-prisma.jpg', world: 'world3', category: 'levels', caption: 'El templo del Prisma Marino' },
  { id: 'krakor', source: 'docs/capturas/nivel_3-1/krakor.jpg', world: 'world3', category: 'bosses', caption: 'Krakor, Guardián del Arrecife', spoiler: true },
  { id: 'ciudad-sumergida', source: 'docs/capturas/nivel_3-2/ciudad-sumergida.jpg', world: 'world3', category: 'levels', caption: 'Arrecifes Profundos (nivel 3-2): la ciudad sumergida' },
  { id: 'bosque-coral', source: 'docs/capturas/nivel_3-2/bosque-coral.jpg', world: 'world3', category: 'levels', caption: 'Arrecifes Profundos: la ruta alta del bosque de coral' },
  { id: 'camara-presion', source: 'docs/capturas/nivel_3-2/camara-presion.jpg', world: 'world3', category: 'levels', caption: 'Arrecifes Profundos: la cámara de presión' },
  { id: 'abismo-corriente', source: 'docs/capturas/nivel_3-2/abismo-corriente.jpg', world: 'world3', category: 'levels', caption: 'El abismo silencioso y sus corrientes' },
  { id: 'abyssara', source: 'docs/capturas/nivel_3-2/abyssara.jpg', world: 'world3', category: 'bosses', caption: 'Abyssara, Serpiente del Abismo', spoiler: true },
  { id: 'faro-acantilados', source: 'docs/capturas/nivel_3-3/acantilados-rayo.jpg', world: 'world3', category: 'levels', caption: 'El Faro del Equilibrio (nivel 3-3): rayos en los acantilados' },
  { id: 'faro-observatorio', source: 'docs/capturas/nivel_3-3/observatorio.jpg', world: 'world3', category: 'levels', caption: 'El observatorio perdido y sus espejos' },
  { id: 'faro-cementerio', source: 'docs/capturas/nivel_3-3/cementerio.jpg', world: 'world3', category: 'levels', caption: 'El cementerio de barcos y el núcleo del mástil' },
  { id: 'faro-ascenso', source: 'docs/capturas/nivel_3-3/ascenso.jpg', world: 'world3', category: 'levels', caption: 'El ascenso del faro bajo la tormenta' },
  { id: 'faro-aura', source: 'docs/capturas/nivel_3-3/aura-manchis.jpg', world: 'world3', category: 'levels', caption: 'Manchis: barrera espiritual del aura guardiana' },
  { id: 'leviathor', source: 'docs/capturas/nivel_3-3/leviathor.jpg', world: 'world3', category: 'bosses', caption: 'Leviathor, el Devorador de las Mareas', spoiler: true },
  { id: 'valle-auroras', source: 'docs/capturas/nivel_4-1/valle-auroras.jpg', world: 'world4', category: 'levels', caption: 'La Ascensión de los Titanes (nivel 4-1): el valle de las auroras' },
  { id: 'aldea-congelada', source: 'docs/capturas/nivel_4-1/aldea-congelada.jpg', world: 'world4', category: 'levels', caption: 'La Ascensión de los Titanes: la aldea congelada' },
  { id: 'minas-titan', source: 'docs/capturas/nivel_4-1/minas-titan.jpg', world: 'world4', category: 'levels', caption: 'La Ascensión de los Titanes: las minas del titán' },
  { id: 'reactor-ancestral', source: 'docs/capturas/nivel_4-1/reactor-ancestral.jpg', world: 'world4', category: 'levels', caption: 'La Ascensión de los Titanes: el reactor ancestral' },
  { id: 'caniche-cristalino', source: 'docs/capturas/nivel_4-1/caniche-cristalino.jpg', world: 'world4', category: 'bosses', caption: 'El Caniche Cristalino Arcano y sus copias', spoiler: true },
  { id: 'mapa-reino', source: 'docs/capturas/nivel_1-2/mapa-reino.jpg', world: null, category: 'interface', caption: 'Mapa del reino' },
  { id: 'seleccion', source: 'docs/capturas/nivel_1-2/seleccion-mascota.jpg', world: null, category: 'interface', caption: 'Selección de mascota' },
  { id: 'victoria', source: 'docs/capturas/nivel_1-2/victoria-v2.jpg', world: null, category: 'interface', caption: 'Pantalla de resultados' },
]);

export const galleryImage = (item) => `/portal/gallery/${item.id}.webp`;
export const galleryThumb = (item) => `/portal/gallery/${item.id}-thumb.webp`;
