import { defineConfig } from 'vite';
import { snapshotPlugin } from './scripts/dev/snapshotPlugin.js';

export default defineConfig({
  // Rutas relativas para que el build funcione en cualquier hosting estático.
  base: './',
  // Herramienta de desarrollo: capturas del canvas a resolución real (sólo `serve`).
  plugins: [snapshotPlugin()],
  server: { port: 5173, open: false },
  build: {
    outDir: 'dist',
    // Phaser es grande: lo separamos en su propio chunk.
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules/phaser') ? 'phaser' : undefined),
      },
    },
  },
});
