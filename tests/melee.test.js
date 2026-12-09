import { describe, it, expect } from 'vitest';
import { WEAPONS, weaponDps } from '../src/data/weapons.js';
import { CONTACT, MIN_REACH, WIDEST_PET_HALF, HITSTUN_MS, contactHurts, reachBeyond, hitstunFor, isStunned } from '../src/systems/meleeRules.js';

const melee = Object.values(WEAPONS).filter((w) => w.kind === 'melee');
const box = (left, right, top = 0, bottom = 16) => ({ left, right, top, bottom });

describe('Combate cuerpo a cuerpo (corrección global, paquete 10)', () => {
  it('toda arma cuerpo a cuerpo golpea desde fuera del roce dañino', () => {
    expect(melee.map((w) => w.id).sort()).toEqual(['claws', 'daggers', 'hammer', 'sword']);
    melee.forEach((w) => {
      // Más allá del frente de la mascota más ancha, contando el recorte de la hurtbox del enemigo.
      expect(reachBeyond(w), w.id).toBeGreaterThanOrEqual(MIN_REACH);
      expect(reachBeyond(w) + CONTACT.insetX, w.id).toBeGreaterThan(MIN_REACH);
      // La hitbox no empieza detrás de la mascota (no golpea a la espalda).
      expect(w.hitbox.offsetX - w.hitbox.width / 2, w.id).toBeGreaterThanOrEqual(0);
    });
  });

  it('la espada de Jumper tiene el mayor alcance y sigue siendo la más fuerte', () => {
    const sword = WEAPONS.sword;
    melee.filter((w) => w !== sword).forEach((w) => {
      expect(reachBeyond(sword)).toBeGreaterThan(reachBeyond(w));
      expect(weaponDps(sword)).toBeGreaterThan(weaponDps(w));
    });
  });

  it('roce: un toque de borde no daña; meterse en el enemigo sí', () => {
    const enemy = box(100, 116);
    expect(contactHurts(box(80, 100), enemy)).toBe(false);
    expect(contactHurts(box(80, 100 + CONTACT.insetX), enemy)).toBe(false);
    expect(contactHurts(box(80, 105), enemy)).toBe(true);
    expect(contactHurts(box(111, 130), enemy)).toBe(true);
    expect(contactHurts(box(113, 130), enemy)).toBe(false);
    // Desde arriba sin meterse: no daña (el pisotón se resuelve antes).
    expect(contactHurts(box(102, 114, -16, 1), enemy)).toBe(false);
    // Enemigos muy finos: la hurtbox no desaparece.
    expect(contactHurts(box(95, 101), box(100, 106))).toBe(true);
  });

  it('aturdimiento al recibir un golpe válido: jefes no, blindados menos, rango baja la duración', () => {
    expect(hitstunFor({ isBoss: true, rank: 'normal' })).toBe(0);
    expect(hitstunFor({ rank: 'normal' })).toBe(HITSTUN_MS.normal);
    expect(hitstunFor({ rank: 'elite' })).toBeLessThan(hitstunFor({ rank: 'veteran' }));
    expect(hitstunFor({ rank: 'normal', armor: 'front' })).toBe(HITSTUN_MS.armored);
    expect(hitstunFor({ rank: 'normal', hitstunMs: 50 })).toBe(50);
    Object.values(HITSTUN_MS).forEach((ms) => expect(ms).toBeLessThanOrEqual(300));
    expect(isStunned({ stunUntil: 1000 }, 999)).toBe(true);
    expect(isStunned({ stunUntil: 1000 }, 1000)).toBe(false);
    expect(isStunned({}, 0)).toBe(false);
  });

  it('el cuerpo de la mascota más ancha es la referencia (sin agrandar cuerpos)', () => {
    expect(WIDEST_PET_HALF).toBe(12);
  });
});
