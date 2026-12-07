/**
 * Galería del portal. Cada imagen sale de una captura real del juego
 * (docs/capturas/…, Full HD). `npm run portal:assets` genera la versión web
 * (public/portal/gallery/<id>.webp, 1600 px) y su miniatura (<id>-thumb.webp).
 *
 * Para sumar una: agregar la entrada con `source`, correr el script.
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
  { id: 'jardines-inicio', source: 'docs/capturas/nivel_1-2/jardines-inicio.jpg', category: 'levels', caption: 'Los jardines perdidos (nivel 1-2): entrada' },
  { id: 'jardines-ruinas', source: 'docs/capturas/nivel_1-2/jardines-ruinas.jpg', category: 'levels', caption: 'Los jardines perdidos: ruinas y ascensor' },
  { id: 'campos-dorados', source: 'docs/capturas/nivel_1-3/campos-dorados.jpg', category: 'levels', caption: 'El molino abandonado (nivel 1-3): campos dorados' },
  { id: 'interior-molino', source: 'docs/capturas/nivel_1-3/interior-molino.jpg', category: 'levels', caption: 'Interior del molino' },
  { id: 'catacumbas', source: 'docs/capturas/nivel_1-3/catacumbas.jpg', category: 'levels', caption: 'Catacumbas del molino' },
  { id: 'torre-viento', source: 'docs/capturas/nivel_1-3/torre-viento.jpg', category: 'levels', caption: 'Torre del viento' },
  { id: 'arma-martillo', source: 'docs/capturas/nivel_1-3/arma-martillo.jpg', category: 'combat', caption: 'Alma ataca con el martillo' },
  { id: 'arma-escudo', source: 'docs/capturas/nivel_1-3/arma-escudo.jpg', category: 'combat', caption: 'Paloma lanza su escudo' },
  { id: 'flor-aviso', source: 'docs/capturas/nivel_1-2/flor-aviso.jpg', category: 'bosses', caption: 'Flor Devoradora: aviso de ataque', spoiler: true },
  { id: 'flor-semillas', source: 'docs/capturas/nivel_1-2/flor_semillas.jpg', category: 'bosses', caption: 'Flor Devoradora: lluvia de semillas', spoiler: true },
  { id: 'jefe-aviso', source: 'docs/capturas/nivel_1-3/jefe-aviso.jpg', category: 'bosses', caption: 'Espantapájaros Encantado', spoiler: true },
  { id: 'jefe-hojas', source: 'docs/capturas/nivel_1-3/jefe-hojas-invocacion.jpg', category: 'bosses', caption: 'Espantapájaros: hojas e invocación', spoiler: true },
  { id: 'escena-rumbo', source: 'docs/capturas/nivel_1-3/escena-rumbo-al-molino.jpg', category: 'cutscenes', caption: 'Escena: Rumbo al molino', spoiler: true },
  { id: 'escena-jefe', source: 'docs/capturas/nivel_1-3/escena-antes-del-jefe.jpg', category: 'cutscenes', caption: 'Escena: El corazón del molino', spoiler: true },
  { id: 'escena-victoria', source: 'docs/capturas/nivel_1-3/escena-victoria.jpg', category: 'cutscenes', caption: 'Escena: La Esmeralda de la Vida', spoiler: true },
  { id: 'mapa-reino', source: 'docs/capturas/nivel_1-2/mapa-reino.jpg', category: 'interface', caption: 'Mapa del reino' },
  { id: 'seleccion', source: 'docs/capturas/nivel_1-2/seleccion-mascota.jpg', category: 'interface', caption: 'Selección de mascota' },
  { id: 'victoria', source: 'docs/capturas/nivel_1-2/victoria-v2.jpg', category: 'interface', caption: 'Pantalla de resultados' },
]);

export const galleryImage = (item) => `/portal/gallery/${item.id}.webp`;
export const galleryThumb = (item) => `/portal/gallery/${item.id}-thumb.webp`;
