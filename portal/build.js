/**
 * Datos de la compilación (inyectados por vite.config.js con `define`).
 * version: package.json · commit: hash corto (Workers Builds o git local) ·
 * date: fecha de la compilación (ISO, real) · stage: estado del proyecto,
 * calculado de los datos del juego (projectStatus) al compilar, para que el pie
 * no cargue src/data en todas las páginas. En pruebas: valores por defecto.
 */
/* global __BUILD_INFO__ */
export const BUILD = Object.freeze(typeof __BUILD_INFO__ !== 'undefined'
  ? __BUILD_INFO__
  : { version: '0.0.0', commit: 'local', date: null, stage: 'En desarrollo' });
