import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { snapshotPlugin } from './scripts/dev/snapshotPlugin.js';
import { PAGES, NOT_FOUND_PAGE, GAME_PAGE } from './portal/site.config.js';
import { projectStatus } from './portal/data/gameData.js';

/**
 * Portal + juego, sitio estático multipágina (MPA):
 *  - una página HTML por sección (portal/site.config.js) en site/ → dist/<seccion>/index.html
 *  - el juego (Phaser) se carga sólo en /jugar/ (import dinámico, chunk propio)
 *    y en /juego/ (juego sin portal, app/boot.js; comparte chunks y /assets/)
 *  - la app Android se compila aparte: vite.app.config.js → dist-app/
 *  - base '/': el sitio se publica en la raíz de un Worker (Cloudflare Workers
 *    Static Assets). Las rutas absolutas funcionan en todas las secciones.
 */
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const SITE = resolve(ROOT, 'site');

/** Versión y commit visibles en el portal (sin datos privados). */
function buildInfo() {
  const { version } = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
  let commit = (process.env.WORKERS_CI_COMMIT_SHA ?? '').slice(0, 7);
  if (!commit) {
    try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { commit = 'local'; }
  }
  return { version, commit, date: new Date().toISOString().slice(0, 10), stage: projectStatus().stage };
}
const input = Object.fromEntries([...PAGES, NOT_FOUND_PAGE, GAME_PAGE].map((p) => [p.id, resolve(SITE, p.file)]));

export default defineConfig({
  // Las páginas HTML están en site/ (generadas); el código en portal/ y src/.
  root: SITE,
  publicDir: resolve(ROOT, 'public'),
  base: '/',
  // El código del portal vive en portal/ (fuera de site/): /portal/*.js|css
  // apunta ahí. Las imágenes /portal/img/… siguen saliendo de public/portal.
  resolve: {
    alias: [
      { find: /^\/portal\/(.+\.(?:js|css))$/, replacement: `${resolve(ROOT, 'portal')}/$1` },
      // Página del juego sin portal (/juego/): su código vive en app/.
      { find: /^\/app\/(.+\.(?:js|css))$/, replacement: `${resolve(ROOT, 'app')}/$1` },
    ],
  },
  define: { __BUILD_INFO__: JSON.stringify(buildInfo()) },
  // Herramienta de desarrollo: capturas del canvas a resolución real (sólo `serve`).
  plugins: [snapshotPlugin()],
  server: { port: 5173, open: false },
  preview: { port: 4173 },
  // Vitest: las pruebas viven en tests/ (fuera de la raíz de Vite).
  test: { root: ROOT, include: ['tests/**/*.test.js'] },
  build: {
    outDir: resolve(ROOT, 'dist'),
    // Código con hash en /_app/ (caché permanente, ver public/_headers). /assets/
    // queda para el arte del juego (public/assets), que no lleva hash.
    assetsDir: '_app',
    emptyOutDir: true,
    // Phaser es grande: lo separamos en su propio chunk.
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      input,
      output: {
        manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined),
      },
    },
  },
});
