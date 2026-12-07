/**
 * Verifica la compilación pública (dist/) antes de publicar:
 *  - están todas las páginas del portal y la 404;
 *  - no hay archivos privados o de trabajo (zip, láminas originales, paquetes
 *    PATARIA_*, .env, Markdown interno, mapas de código fuente);
 *  - no hay secretos evidentes en los archivos de texto;
 *  - respeta los límites de Cloudflare Workers Static Assets (plan gratuito):
 *    20.000 archivos por versión y 25 MiB por archivo.
 *
 *   npm run check:dist     (también corre al final de `npm run build`)
 *   node scripts/portal/check-dist.mjs dist-app   (compilación del juego solo: `npm run build:app`)
 */
import { readdir, stat, readFile } from 'node:fs/promises';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, NOT_FOUND_PAGE, GAME_PAGE } from '../../portal/site.config.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = join(ROOT, 'dist');
export const LIMITS = Object.freeze({ maxFiles: 20000, maxFileBytes: 25 * 1024 * 1024 });

const FORBIDDEN = [
  [/\.zip$/i, 'archivo comprimido'],
  [/(^|\/)PATARIA_/i, 'paquete de arte original'],
  [/(^|\/)(art_)?originals?\//i, 'lámina original'],
  [/(^|\/)\.env/i, 'variables de entorno'],
  [/\.md$/i, 'documento Markdown suelto'],
  [/\.map$/i, 'mapa de código fuente'],
  [/(^|\/)(docs|tests|scripts|node_modules|src)\//i, 'carpeta del repositorio'],
  [/\.(heic|cr2|psd|aseprite|kra|xcf)$/i, 'archivo de trabajo o foto original'],
  [/(^|\/)capturas\//i, 'captura sin procesar'],
];
const SECRETS = [
  [/ghp_[A-Za-z0-9]{20,}/, 'token de GitHub'],
  [/github_pat_[A-Za-z0-9_]{20,}/, 'token de GitHub'],
  [/AKIA[0-9A-Z]{16}/, 'clave de AWS'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'clave privada'],
  [/CLOUDFLARE_API_TOKEN\s*[:=]\s*['"]?[A-Za-z0-9_-]{20,}/, 'token de Cloudflare'],
  [/[A-Za-z0-9._%+-]+@(gmail|hotmail|outlook|yahoo)\.[a-z.]+/i, 'correo personal'],
  [/\/home\/[a-z0-9_-]+\//i, 'ruta local de una computadora'],
];
const TEXT = /\.(html|js|css|json|txt|xml|svg)$/i;

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(full));
    else out.push(full);
  }
  return out;
}

/** Archivos que debe tener cada compilación. */
export const PORTAL_FILES = Object.freeze([...PAGES, NOT_FOUND_PAGE, GAME_PAGE].map((p) => p.file));
export const APP_FILES = Object.freeze(['index.html']);

export async function checkDist(dist = DIST, { required = PORTAL_FILES } = {}) {
  const errors = [];
  const files = await walk(dist);
  let total = 0;
  let biggest = { file: null, size: 0 };
  for (const file of files) {
    const rel = relative(dist, file).split('\\').join('/');
    const { size } = await stat(file);
    total += size;
    if (size > biggest.size) biggest = { file: rel, size };
    if (size > LIMITS.maxFileBytes) errors.push(`${rel}: ${(size / 1048576).toFixed(1)} MiB supera 25 MiB`);
    FORBIDDEN.forEach(([re, what]) => { if (re.test(rel)) errors.push(`${rel}: ${what} no debe publicarse`); });
    if (TEXT.test(rel) && size < 5 * 1048576) {
      const text = await readFile(file, 'utf8');
      SECRETS.forEach(([re, what]) => { if (re.test(text)) errors.push(`${rel}: posible ${what}`); });
    }
  }
  if (files.length > LIMITS.maxFiles) errors.push(`${files.length} archivos superan el límite de ${LIMITS.maxFiles}`);
  for (const file of required) {
    if (!files.some((f) => relative(dist, f).split('\\').join('/') === file)) errors.push(`falta ${file}`);
  }
  return { errors, files: files.length, totalBytes: total, biggest };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = process.argv[2] ? join(ROOT, process.argv[2]) : DIST;
  const isApp = target !== DIST;
  const { errors, files, totalBytes, biggest } = await checkDist(target, { required: isApp ? APP_FILES : PORTAL_FILES });
  console.log(`${relative(ROOT, target)}/: ${files} archivos, ${(totalBytes / 1048576).toFixed(1)} MiB. Mayor: ${biggest.file} (${(biggest.size / 1048576).toFixed(2)} MiB).`);
  if (errors.length) {
    console.error(`✗ ${errors.length} problema(s):\n  - ${errors.join('\n  - ')}`);
    process.exit(1);
  }
  console.log(isApp ? '✓ Sin archivos privados ni secretos (compilación del juego para la app).' : '✓ Sin archivos privados ni secretos; dentro de los límites de Cloudflare Workers (plan gratuito).');
}
