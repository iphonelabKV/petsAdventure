import { DISPLAY } from '../core/constants.js';

/**
 * Estilos de texto compartidos. `resolution` = zoom de presentación: el texto
 * se rasteriza a 1920×1080 y se ve nítido aunque el mundo sea 640×360.
 * Paleta de la interfaz medieval (madera, pergamino, oro).
 */
const SERIF = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
const SANS = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
const BASE = { fontFamily: SANS, color: '#fff7e6', resolution: DISPLAY.ZOOM };

export const UI_COLORS = Object.freeze({
  gold: '#ffd98a',
  goldHex: 0xffd98a,
  parchment: '#f3e2bf',
  ink: '#3b2414',
  wood: 0x4a2c18,
  woodDark: 0x2b1a10,
  night: 0x1b1030,
});

export const TEXT_STYLES = Object.freeze({
  title: { ...BASE, fontFamily: SERIF, fontSize: '28px', fontStyle: 'bold', color: '#ffe6a8', stroke: '#3b2414', strokeThickness: 6 },
  subtitle: { ...BASE, fontFamily: SERIF, fontSize: '14px', color: '#ffd98a', stroke: '#3b2414', strokeThickness: 4 },
  body: { ...BASE, fontSize: '12px', stroke: '#2b1a10', strokeThickness: 3 },
  small: { ...BASE, fontSize: '10px', stroke: '#2b1a10', strokeThickness: 3 },
  tiny: { ...BASE, fontSize: '8px', stroke: '#2b1a10', strokeThickness: 2 },
  hud: { ...BASE, fontFamily: SERIF, fontSize: '12px', fontStyle: 'bold', color: '#ffe6a8', stroke: '#2b1a10', strokeThickness: 3 },
  /** Texto oscuro sobre pergamino. */
  parchment: { ...BASE, fontSize: '10px', color: '#3b2414' },
  parchmentTitle: { ...BASE, fontFamily: SERIF, fontSize: '15px', fontStyle: 'bold', color: '#3b2414' },
});
