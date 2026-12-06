import { describe, it, expect, vi } from 'vitest';
import AbilitySystem from '../src/systems/AbilitySystem.js';
import { ABILITIES } from '../src/data/abilities.js';

const DEFS = {
  dash: { id: 'dash', type: 'active', cooldownMs: 1000 },
  purr: { id: 'purr', type: 'active', cooldownMs: 500, maxCharges: 2 },
  doubleJump: { id: 'doubleJump', type: 'passive' },
};

describe('AbilitySystem', () => {
  it('una habilidad activa arranca lista', () => {
    const sys = new AbilitySystem(DEFS);
    expect(sys.canUse('alma', 'dash', 0)).toEqual({ ok: true, reason: null });
    expect(sys.status('alma', 'dash', 0).ready).toBe(true);
  });

  it('las pasivas no se "usan"', () => {
    const sys = new AbilitySystem(DEFS);
    expect(sys.canUse('estanito', 'doubleJump', 0).reason).toBe('passive');
    expect(sys.commit('estanito', 'doubleJump', 0)).toBe(false);
  });

  it('commit inicia el cooldown y emite "used"', () => {
    const sys = new AbilitySystem(DEFS);
    const used = vi.fn();
    sys.on('used', used);
    expect(sys.commit('alma', 'dash', 100)).toBe(true);
    expect(used).toHaveBeenCalledWith({ characterId: 'alma', abilityId: 'dash' });
    expect(sys.canUse('alma', 'dash', 600).reason).toBe('cooldown');
    expect(sys.status('alma', 'dash', 600).progress).toBeCloseTo(0.5);
    expect(sys.canUse('alma', 'dash', 1100).ok).toBe(true);
  });

  it('las cargas se agotan y no vuelven con el tiempo', () => {
    const sys = new AbilitySystem(DEFS);
    expect(sys.commit('manchis', 'purr', 0)).toBe(true);
    expect(sys.commit('manchis', 'purr', 1000)).toBe(true);
    expect(sys.canUse('manchis', 'purr', 99999).reason).toBe('no-charges');
    expect(sys.status('manchis', 'purr', 99999)).toMatchObject({ charges: 0, maxCharges: 2, ready: false });
  });

  it('el estado es por mascota: cambiar de mascota no reinicia cooldowns', () => {
    const sys = new AbilitySystem(DEFS);
    sys.commit('alma', 'dash', 0);
    // Otra mascota con la misma habilidad tiene su propio estado...
    expect(sys.canUse('otra', 'dash', 10).ok).toBe(true);
    // ...y la de Alma sigue en cooldown aunque "se haya cambiado" entretanto.
    expect(sys.canUse('alma', 'dash', 10).reason).toBe('cooldown');
  });

  it('rechaza ids desconocidos', () => {
    const sys = new AbilitySystem(DEFS);
    expect(() => sys.canUse('alma', 'volar', 0)).toThrow();
  });

  it('funciona con las definiciones reales del juego', () => {
    const sys = new AbilitySystem(ABILITIES);
    expect(sys.commit('manchis', 'purr', 0)).toBe(true);
    expect(sys.status('manchis', 'purr', 0).charges).toBe(ABILITIES.purr.maxCharges - 1);
  });
});
