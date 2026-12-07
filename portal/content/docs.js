/**
 * Registro de documentos del portal (sección Documentación).
 *
 * Fuentes:
 *  - técnicos: los .md del repositorio que son PÚBLICOS (docs/GDD.md,
 *    docs/ARCHITECTURE.md, docs/DEPLOYMENT.md, docs/PORTAL.md, README.md).
 *    CLAUDE.md, docs/CLAUDE_anterior.md y las notas internas NO se publican.
 *  - editoriales: portal/content/editorial/<NOMBRE>.md, que llegan con el
 *    paquete PATARIA_WEB_PORTAL. Copiar los archivos ahí con su nombre
 *    (PLAYER_GUIDE.md, LORE.md, …) y aparecen solos. Si existe un editorial
 *    con el mismo nombre que un técnico (GDD.md, ARCHITECTURE.md), gana el
 *    editorial.
 *
 * Carga diferida: cada documento es su propio chunk (sólo se descarga al abrirlo).
 */
// README.md de esa carpeta es sólo una nota para el equipo: no se publica.
const editorial = import.meta.glob(['./editorial/*.md', '!./editorial/README.md'], { query: '?raw', import: 'default' });
const technical = {
  'GDD.md': () => import('../../docs/GDD.md?raw').then((m) => m.default),
  'ARCHITECTURE.md': () => import('../../docs/ARCHITECTURE.md?raw').then((m) => m.default),
  'DEPLOYMENT.md': () => import('../../docs/DEPLOYMENT.md?raw').then((m) => m.default),
  'PORTAL.md': () => import('../../docs/PORTAL.md?raw').then((m) => m.default),
  'README.md': () => import('../../README.md?raw').then((m) => m.default),
};

const fromEditorial = (file) => editorial[`./editorial/${file}`] ?? null;

/** group: 'player' | 'technical'. file: nombre del .md. */
export const DOCS = Object.freeze([
  { id: 'player-guide', file: 'PLAYER_GUIDE.md', group: 'player', title: 'Guía del jugador' },
  { id: 'lore', file: 'LORE.md', group: 'player', title: 'Historia (lore)' },
  { id: 'characters', file: 'CHARACTERS.md', group: 'player', title: 'Personajes' },
  { id: 'combat', file: 'COMBAT_GUIDE.md', group: 'player', title: 'Guía de combate' },
  { id: 'bestiary', file: 'BESTIARY.md', group: 'player', title: 'Bestiario' },
  { id: 'worlds', file: 'WORLDS.md', group: 'player', title: 'Mundos' },
  { id: 'faq', file: 'FAQ.md', group: 'player', title: 'Preguntas frecuentes' },
  { id: 'gdd', file: 'GDD.md', group: 'technical', title: 'Documento de diseño (GDD)' },
  { id: 'architecture', file: 'ARCHITECTURE.md', group: 'technical', title: 'Arquitectura de software' },
  { id: 'portal', file: 'PORTAL.md', group: 'technical', title: 'Portal web' },
  { id: 'deployment', file: 'DEPLOYMENT.md', group: 'technical', title: 'Compilación y despliegue' },
  { id: 'readme', file: 'README.md', group: 'technical', title: 'Instalación y desarrollo' },
  { id: 'roadmap', file: 'ROADMAP.md', group: 'technical', title: 'Roadmap (documento)' },
  { id: 'changelog', file: 'CHANGELOG.md', group: 'technical', title: 'Changelog (documento)' },
  { id: 'credits', file: 'CREDITS.md', group: 'technical', title: 'Créditos (documento)' },
]);

/** Cargador del documento o null si todavía no existe (pendiente del paquete). */
export function docLoader(doc) {
  return fromEditorial(doc.file) ?? technical[doc.file] ?? null;
}

export const availableDocs = () => DOCS.filter((d) => docLoader(d));

/**
 * Enlace dentro de un .md → URL del portal. Los .md registrados abren su
 * página de documentación; los demás .md (privados o internos) no se enlazan.
 */
export function resolveDocLink(href) {
  const [path, hash] = href.split('#');
  if (!path) return { href: `#${hash ?? ''}` };
  if (/^(https?:|mailto:)/i.test(path)) return { href };
  const file = path.split('/').pop();
  if (file.toLowerCase().endsWith('.md')) {
    const doc = DOCS.find((d) => d.file.toLowerCase() === file.toLowerCase() && docLoader(d));
    return doc ? { href: `/documentacion/?doc=${doc.id}${hash ? `#${hash}` : ''}` } : null;
  }
  if (path.startsWith('/')) return { href };
  return null; // rutas relativas a archivos del repositorio: no existen en el sitio
}

/** Texto editorial puntual (p. ej. LORE.md en la página Historia) o null. */
export async function loadEditorial(file) {
  const load = fromEditorial(file);
  return load ? load() : null;
}
