/**
 * Datos de la compilación (inyectados por vite.config.js con `define`).
 * version: package.json · commit: hash corto (Workers Builds o git local) ·
 * date: fecha de la compilación (ISO, real). En pruebas: valores por defecto.
 */
/* global __BUILD_INFO__ */
export const BUILD = Object.freeze(typeof __BUILD_INFO__ !== 'undefined'
  ? __BUILD_INFO__
  : { version: '0.0.0', commit: 'local', date: null });
