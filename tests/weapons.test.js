import { describe, it, expect, vi } from 'vitest';
import { WEAPONS, weaponDps, getWeapon } from '../src/data/weapons.js';
import { CHARACTERS } from '../src/data/characters.js';
import WeaponSystem from '../src/systems/WeaponSystem.js';

describe('armas (datos)', () => {
  it('cada mascota tiene un arma propia y distinta', () => {
    const ids = Object.values(CHARACTERS).map((c) => c.weaponId);
    ids.forEach((id) => expect(WEAPONS[id], id).toBeDefined());
    expect(new Set(ids).size).toBe(ids.length);
    Object.values(CHARACTERS).forEach((c) => expect(getWeapon(c.weaponId).owner).toBe(c.id));
  });

  it('asignaciones del paquete 03', () => {
    expect(CHARACTERS.alma.weaponId).toBe('hammer');
    expect(CHARACTERS.lilo.weaponId).toBe('daggers');
    expect(CHARACTERS.zulu.weaponId).toBe('crossbow');
    expect(CHARACTERS.paloma.weaponId).toBe('shield');
    expect(CHARACTERS.jumperWireEstanito.weaponId).toBe('sword');
    expect(CHARACTERS.manchis.weaponId).toBe('orbs');
    expect(CHARACTERS.poli.weaponId).toBe('claws');
  });

  it('fases coherentes: el cooldown cubre windup + active + recover', () => {
    Object.values(WEAPONS).forEach((w) => {
      expect(w.cooldownMs, w.id).toBeGreaterThanOrEqual(w.windupMs + w.activeMs + w.recoverMs);
      if (w.kind === 'melee') expect(w.hitbox && w.activeMs > 0, w.id).toBeTruthy();
      else expect(w.projectile?.lifeMs, w.id).toBeGreaterThan(0);
    });
  });

  it('Jumper Wire Estanito tiene ≈ 25 % más DPS que el siguiente', () => {
    const sword = weaponDps(WEAPONS.sword);
    const next = Math.max(...Object.values(WEAPONS).filter((w) => w.id !== 'sword').map(weaponDps));
    expect(sword / next).toBeGreaterThanOrEqual(1.2);
    expect(sword / next).toBeLessThanOrEqual(1.35);
  });
});

describe('WeaponSystem', () => {
  it('fases windup → active → recover → done', () => {
    const sys = new WeaponSystem(WEAPONS);
    const swing = sys.attack('alma', 'hammer', 1000);
    const w = WEAPONS.hammer;
    expect(swing.phase(1000)).toBe('windup');
    expect(swing.phase(1000 + w.windupMs)).toBe('active');
    expect(swing.phase(1000 + w.windupMs + w.activeMs)).toBe('recover');
    expect(swing.phase(1000 + w.windupMs + w.activeMs + w.recoverMs)).toBe('done');
  });

  it('proyectil: queda activo hasta dispararse', () => {
    const sys = new WeaponSystem(WEAPONS);
    const swing = sys.attack('zulu', 'crossbow', 0);
    expect(swing.phase(500)).toBe('active');
    swing.released = true;
    expect(swing.phase(WEAPONS.crossbow.windupMs + 10)).toBe('recover');
  });

  it('un golpe daña una sola vez a cada objetivo', () => {
    const swing = new WeaponSystem(WEAPONS).attack('poli', 'claws', 0);
    expect(swing.tryHit('e1')).toBe(true);
    expect(swing.tryHit('e1')).toBe(false);
    expect(swing.tryHit('e2')).toBe(true);
  });

  it('cooldown por mascota y bloqueo mientras hay un golpe en curso', () => {
    const sys = new WeaponSystem(WEAPONS);
    const onAttack = vi.fn();
    sys.on('attack', onAttack);
    expect(sys.attack('lilo', 'daggers', 0)).not.toBeNull();
    expect(onAttack).toHaveBeenCalledWith(expect.objectContaining({ characterId: 'lilo', weaponId: 'daggers' }));
    expect(sys.canAttack('lilo', 'daggers', 100).reason).toBe('busy');
    expect(sys.canAttack('lilo', 'daggers', 300).reason).toBe('cooldown');
    // Otra mascota tras el golpe en curso: su cooldown es propio.
    expect(sys.canAttack('poli', 'claws', 300).ok).toBe(true);
    expect(sys.status('lilo', 'daggers', 190).progress).toBeCloseTo(0.5);
    expect(sys.canAttack('lilo', 'daggers', 380).ok).toBe(true);
  });

  it('cancelar corta el golpe pero conserva el cooldown', () => {
    const sys = new WeaponSystem(WEAPONS);
    sys.attack('alma', 'hammer', 0);
    sys.cancel();
    expect(sys.canAttack('alma', 'hammer', 10).reason).toBe('cooldown');
    expect(() => sys.attack('alma', 'lanza', 2000)).toThrow();
  });
});
