/**
 * Créditos. Los nombres de personas NO se inventan: quedan como pendientes
 * hasta que el equipo los confirme (CREDITS.md del paquete editorial).
 * Herramientas y licencias: verificadas en package.json / node_modules.
 */
export const CREDIT_GROUPS = Object.freeze([
  { title: 'Creación y dirección del proyecto', items: ['Pendiente de confirmar (CREDITS.md)'] },
  { title: 'Mascotas protagonistas', items: ['Alma, Zulu, Lilo, Paloma, Jumper Wire Estanito, Manchis y Poli: las mascotas reales que inspiran a los héroes de Pataria'] },
  { title: 'Desarrollo de software', items: ['Pendiente de confirmar (CREDITS.md)', 'Desarrollo asistido con Claude Code (Anthropic)'] },
  { title: 'Dirección artística y diseño gráfico', items: ['Paquetes de arte PATARIA_ART_PACK, PATARIA_LEVEL_02 y PATARIA_LEVEL_03 — autoría y licencia pendientes de confirmar'] },
]);

export const TOOLS = Object.freeze([
  { name: 'Phaser 3', use: 'Motor de juego (Arcade Physics)', license: 'MIT', url: 'https://phaser.io' },
  { name: 'Vite', use: 'Servidor de desarrollo y compilación', license: 'MIT', url: 'https://vite.dev' },
  { name: 'Vitest', use: 'Pruebas automáticas', license: 'MIT', url: 'https://vitest.dev' },
  { name: 'sharp', use: 'Preparación de imágenes', license: 'Apache-2.0', url: 'https://sharp.pixelplumbing.com' },
  { name: 'Wrangler', use: 'Despliegue en Cloudflare Workers', license: 'MIT o Apache-2.0', url: 'https://developers.cloudflare.com/workers/wrangler/' },
  { name: 'Cloudflare Workers', use: 'Alojamiento (recursos estáticos)', license: 'Servicio', url: 'https://workers.cloudflare.com' },
]);
