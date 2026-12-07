/**
 * Novedades (changelog). Fechas = fecha real del commit en el repositorio;
 * `date: null` cuando el trabajo es anterior al repositorio o no está
 * publicado. No hay todavía versiones PUBLICADAS: `version` indica la versión
 * de desarrollo de package.json. Al publicar, agregar la entrada arriba.
 *
 * Cuando llegue CHANGELOG.md (paquete PATARIA_WEB_PORTAL) esta lista puede
 * reemplazarse por ese documento.
 */
export const RELEASES = Object.freeze([
  {
    id: 'mobile-architecture',
    title: 'Juego en el celular y carga más rápida',
    version: '0.1.0 · sin publicar',
    date: null,
    status: 'inProgress',
    added: [
      'Controles táctiles: palanca, saltar, atacar, habilidad, usar, cambiar, pausa y pantalla completa (aparecen al tocar la pantalla)',
      'Página /juego/: el juego sin el portal, a pantalla completa',
      'Pausa automática al cambiar de pestaña, minimizar o poner el celular en vertical',
      'El portal muestra los mundos, niveles, enemigos y jefes a partir de los datos del juego, con capturas del Mundo 2',
    ],
    improved: [
      'Cada nivel descarga su arte y su música cuando se va a jugar: el arranque baja de unos 25 MB a unos 13 MB',
      'Las ilustraciones de las escenas se liberan al terminar, y el siguiente nivel se anticipa en segundo plano',
      'Imágenes del juego recomprimidas sin pérdida de calidad',
      'Base preparada para una futura app de Android (sin APK todavía)',
    ],
    fixed: [],
  },
  {
    id: 'world2-level3',
    title: 'Mundo 2 · Nivel 6 — El Árbol Ancestral',
    version: '0.1.0 · sin publicar',
    date: null,
    status: 'inProgress',
    added: [
      'Cuatro zonas: raíces profundas, ramas elevadas, cámara de vitalidad y corazón del árbol',
      'Tres núcleos de vitalidad que abren el corazón (uno se enciende con el rayo de Jumper)',
      'Seis enemigos nuevos: raíz corrupta, hongo somnífero, escarabajo rúnico, enredadera trampa, espíritu del bosque y guardián del árbol',
      'Jefe del Mundo 2: el Guardián de las Raíces, en tres fases, con avisos y descansos claros',
      'Fragmento del Equilibrio al purificarlo; se abre el acceso al Mundo 3: Costa de las Mareas (próximamente)',
      'Escenas de entrada, del Guardián y de cierre; música y sonido del capítulo',
    ],
    improved: [],
    fixed: [],
  },
  {
    id: 'audio',
    title: 'Sonido del reino',
    version: '0.1.0 · sin publicar',
    date: null,
    status: 'inProgress',
    added: [
      'Música para el menú, el mapa, cada mundo, los jefes y las escenas narrativas',
      'Ambientes por escenario: aldea, bosque y molino',
      'Efectos de saltos, pasos, habilidades, armas, enemigos, mecanismos y coleccionables',
      'Ajustes de sonido (tecla O): volumen general, música, ambiente, efectos, interfaz y silencio, guardados en el navegador',
      'El botón Sonido de la página Jugar silencia o activa el juego',
    ],
    improved: [],
    fixed: [],
  },
  {
    id: 'world2-level2',
    title: 'Mundo 2 · Nivel 5 — Sendero Encantado II',
    version: '0.1.0 · sin publicar',
    date: null,
    status: 'inProgress',
    added: [
      'Sendero lunar con cuatro santuarios de viento, corrientes ascendentes y tres cristales conductores',
      'Paloma: escudo de viento (Q) que bloquea y refleja ráfagas, y planeo manteniendo el salto',
      'El rayo de Jumper Wire Estanito energiza los cristales a distancia',
      'Minijefe Liria, la Lechuza del Sendero (picado, descanso vulnerable y ráfagas)',
      'Escenas de entrada, de Liria y de cierre, que llevan hacia El Árbol Ancestral',
    ],
    improved: ['Nuevas variantes de comportamiento de las criaturas del bosque'],
    fixed: [],
  },
  {
    id: 'world2-level1',
    title: 'Mundo 2 · Nivel 4 — Sendero Encantado',
    version: '0.1.0 · sin publicar',
    date: null,
    status: 'inProgress',
    added: [
      'Nuevo nivel en el Bosque de los Susurros: tres runas, santuario y puerta final',
      'Minijefe Guardián Ciervo Místico (tres fases, invoca raicitas y lanza orbes rúnicos)',
      'Seis criaturas del bosque: slime espinoso, murciélago del susurro, duende de esporas, raicita, búho vigía maldito y enjambre embrujado',
      'Escenas de entrada, santuario y cierre que enlazan el molino con Raíces profundas',
      'Primer rayo eléctrico de Jumper Wire Estanito (tecla K) al completar el nivel',
    ],
    improved: [],
    fixed: [],
  },
  {
    id: 'portal',
    title: 'Portal oficial y publicación (en preparación)',
    version: '0.1.0 · sin publicar',
    date: null,
    status: 'inProgress',
    added: [
      'Portal web con secciones de historia, personajes, mundos, bestiario, armamento, manual, galería y documentación',
      'Página Jugar con pantalla completa, indicador de carga y guía de controles',
      'Exportar e importar la partida como archivo JSON',
      'Configuración para Cloudflare Workers (recursos estáticos)',
    ],
    improved: [
      'Los controles del juego salen de una única configuración que también usa el manual',
      'El teclado del juego sólo actúa con el juego enfocado: no mueve la página',
    ],
    fixed: [],
  },
  {
    id: 'world1',
    title: 'Mundo 1 completo: El molino abandonado',
    version: '0.1.0 · desarrollo',
    date: '2026-12-06',
    status: 'available',
    added: [
      'Nivel 1-3 "El molino abandonado" en cinco zonas',
      'Jefe Espantapájaros Encantado con tres fases',
      'Seis enemigos nuevos con versiones veterana y élite',
      'Sistema de armas: una por mascota, ataque con J',
      'Escenas narrativas entre capítulos, repetibles desde el mapa',
      'Esmeralda de la Vida y finalización del Mundo 1',
    ],
    improved: [
      'Alma y Lilo intercambian roles: Alma fuerza (Embestida y martillo), Lilo velocidad (Impulso y dagas)',
      'Jumper Wire Estanito pasa a ser el héroe más poderoso',
    ],
    fixed: [
      'La arena del jefe ya no se puede saltear por el techo ni cerrarse con la mascota afuera',
      'La bandera final exige las misiones principales',
    ],
  },
  {
    id: 'world1-level2',
    title: 'Los jardines perdidos y la arquitectura consolidada',
    version: '0.1.0 · desarrollo',
    date: '2026-12-06',
    status: 'available',
    added: [
      'Nivel 1-2 "Los jardines perdidos" con misiones principales y secundarias',
      'Minijefe Flor Devoradora',
      'Mapa del reino, pantalla de resultados y guardado de progreso',
      'Inventario y recompensas',
    ],
    improved: ['Arquitectura por capas: Event Bus, máquina de estados, pools de objetos y contenido por datos'],
    fixed: [],
  },
  {
    id: 'foundations',
    title: 'Fases 1 a 3: base jugable, siete mascotas y habilidades',
    version: '0.1.0 · desarrollo',
    date: null,
    status: 'available',
    added: [
      'Movimiento, salto, cámara y colisiones',
      'Las siete mascotas con cambio en pleno nivel (1–7 y Tab)',
      'Habilidades modulares: Impulso, Rastreo, Embestida, Llamado, Doble salto, Ronroneo y Trepar',
      'Actualización gráfica de Villa Patitas',
    ],
    improved: [],
    fixed: [],
  },
]);
