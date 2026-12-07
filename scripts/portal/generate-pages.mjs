/**
 * Genera las páginas HTML del portal (site/) desde portal/site.config.js.
 *   node scripts/portal/generate-pages.mjs          (lo corre `npm run build`)
 *   SITE_URL=https://salchilandia.<sub>.workers.dev node scripts/portal/generate-pages.mjs
 *
 * Con SITE_URL: Open Graph con URLs absolutas, <link rel="canonical"> y
 * public/sitemap.xml. Sin SITE_URL: rutas relativas y sin sitemap (los
 * buscadores necesitan URLs absolutas; se agrega al conocer el dominio).
 * Siempre escribe public/robots.txt.
 */
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, NOT_FOUND_PAGE, GAME_PAGE, SITE, fullTitle } from '../../portal/site.config.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE_URL = (process.env.SITE_URL ?? '').replace(/\/+$/, '');
const OG_IMAGE = '/portal/img/og-image.jpg';
/** Raíz de Vite: las páginas viven en site/ (así la raíz del repositorio queda limpia). */
const SITE_DIR = join(ROOT, 'site');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const abs = (path) => (SITE_URL ? `${SITE_URL}${path}` : path);

export function renderPage(page, { noindex = false } = {}) {
  const title = fullTitle(page);
  const meta = [
    `<meta name="description" content="${esc(page.description)}" />`,
    noindex ? '<meta name="robots" content="noindex" />' : '',
    SITE_URL && !noindex ? `<link rel="canonical" href="${esc(abs(page.path))}" />` : '',
    '<meta property="og:type" content="website" />',
    `<meta property="og:site_name" content="${esc(SITE.fullName)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:image" content="${esc(abs(OG_IMAGE))}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:locale" content="es_AR" />',
    SITE_URL && !noindex ? `<meta property="og:url" content="${esc(abs(page.path))}" />` : '',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].filter(Boolean).join('\n    ');
  return `<!DOCTYPE html>
<!-- Generado por scripts/portal/generate-pages.mjs desde portal/site.config.js. No editar a mano. -->
<html lang="${SITE.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(title)}</title>
    ${meta}
    <meta name="theme-color" content="#2b1a10" />
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <script type="module" src="/portal/main.js"></script>
  </head>
  <body data-page="${page.id}">
    <a class="skip-link" href="#main">Saltar al contenido</a>
    <header id="site-header" class="site-header"></header>
    <main id="main" class="site-main" tabindex="-1">
      <h1>${esc(page.title)}</h1>
      <p>${esc(page.description)}</p>
      <noscript><p>Este sitio necesita JavaScript para mostrar su contenido y el juego.</p></noscript>
    </main>
    <footer id="site-footer" class="site-footer"></footer>
  </body>
</html>
`;
}

/**
 * Página del juego sin portal. Una sola plantilla para la web (/juego/, rutas
 * absolutas) y para la app Android (app/index.html, rutas relativas).
 */
export function renderGamePage({ script, base }) {
  return `<!DOCTYPE html>
<!-- Generado por scripts/portal/generate-pages.mjs (renderGamePage). No editar a mano. -->
<html lang="${SITE.lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, user-scalable=no" />
    <title>${esc(GAME_PAGE.title)}</title>
    <meta name="description" content="${esc(GAME_PAGE.description)}" />
    <meta name="theme-color" content="#0e1022" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <link rel="icon" type="image/png" sizes="32x32" href="${base}favicon-32.png" />
    <link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />
    <script type="module" src="${script}"></script>
  </head>
  <body>
    <div id="game" class="app-game" tabindex="0" role="application" aria-label="Juego Salchilandia"></div>
    <div id="loader" class="app-loader" role="status"><p>Cargando el reino…</p><div class="app-loader__bar"><span class="app-loader__fill"></span></div></div>
    <noscript><p>Salchilandia necesita JavaScript.</p></noscript>
  </body>
</html>
`;
}

export function renderRobots() {
  return `User-agent: *\nAllow: /\nDisallow: /404.html\n${SITE_URL ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : ''}`;
}

export function renderSitemap() {
  const urls = PAGES.map((p) => `  <url><loc>${esc(abs(p.path))}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function main() {
  for (const page of PAGES) {
    const file = join(SITE_DIR, page.file);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, renderPage(page));
  }
  await writeFile(join(SITE_DIR, NOT_FOUND_PAGE.file), renderPage(NOT_FOUND_PAGE, { noindex: true }));
  // Juego sin portal: web (/juego/) y app (app/index.html, misma plantilla).
  await mkdir(dirname(join(SITE_DIR, GAME_PAGE.file)), { recursive: true });
  await writeFile(join(SITE_DIR, GAME_PAGE.file), renderGamePage({ script: '/app/boot.js', base: '/' }));
  await writeFile(join(ROOT, 'app', 'index.html'), renderGamePage({ script: './boot.js', base: './' }));
  await writeFile(join(ROOT, 'public', 'robots.txt'), renderRobots());
  const sitemap = join(ROOT, 'public', 'sitemap.xml');
  if (SITE_URL) await writeFile(sitemap, renderSitemap());
  else await rm(sitemap, { force: true });
  console.log(`Portal: ${PAGES.length + 1} páginas + juego generados${SITE_URL ? ` para ${SITE_URL} (+ sitemap)` : ' (sin SITE_URL: sin sitemap)'}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
