import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cp, copyFile } from 'node:fs/promises';

/**
 * Compilación INDEPENDIENTE del juego (sin portal): base de la futura app
 * Android con Capacitor (docs/ANDROID.md).
 *
 *   npm run dev:app     juego solo en desarrollo
 *   npm run build:app   → dist-app/ (rutas relativas, sin conexión: todo local)
 *
 * Mismo código que el portal (src/ y app/boot.js); sólo cambian la raíz y la
 * salida. El arte y el audio se copian de public/assets (una única fuente).
 */
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = resolve(ROOT, 'dist-app');

/** Copia sólo lo que el juego necesita de public/ (no el arte del portal). */
function copyGameAssets() {
  return {
    name: 'salchilandia-copy-game-assets',
    apply: 'build',
    async closeBundle() {
      await cp(resolve(ROOT, 'public/assets'), resolve(OUT, 'assets'), {
        recursive: true,
        filter: (src) => !src.endsWith('.gitkeep'),
      });
      for (const f of ['favicon-32.png', 'apple-touch-icon.png']) await copyFile(resolve(ROOT, 'public', f), resolve(OUT, f));
    },
  };
}

export default defineConfig(({ command }) => ({
  root: resolve(ROOT, 'app'),
  // Relativa: funciona desde file://, https://localhost (Capacitor) o una subcarpeta.
  base: './',
  // En desarrollo se sirven los assets desde public/; al compilar se copian.
  publicDir: command === 'serve' ? resolve(ROOT, 'public') : false,
  plugins: [copyGameAssets()],
  server: { port: 5174, open: false },
  preview: { port: 4174 },
  build: {
    outDir: OUT,
    emptyOutDir: true,
    assetsDir: '_app',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: { manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined) },
    },
  },
}));
