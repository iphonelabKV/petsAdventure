import { describe, it, expect, vi } from 'vitest';
import HealthSystem from '../src/systems/HealthSystem.js';

describe('HealthSystem', () => {
  it('empieza con la vida máxima', () => {
    const h = new HealthSystem(3);
    expect(h.current).toBe(3);
    expect(h.isDepleted).toBe(false);
  });

  it('rechaza un máximo inválido', () => {
    expect(() => new HealthSystem(0)).toThrow();
    expect(() => new HealthSystem(2.5)).toThrow();
  });

  it('daño y curación respetan los límites y emiten "changed"', () => {
    const h = new HealthSystem(3);
    const changed = vi.fn();
    h.on('changed', changed);
    h.heal(1);
    expect(changed).not.toHaveBeenCalled();
    h.damage(1);
    expect(h.current).toBe(2);
    expect(changed).toHaveBeenLastCalledWith(2, 3);
    h.heal(5);
    expect(h.current).toBe(3);
  });

  it('emite "depleted" una sola vez al llegar a 0', () => {
    const h = new HealthSystem(2);
    const depleted = vi.fn();
    h.on('depleted', depleted);
    h.damage(5);
    h.damage(1);
    expect(h.current).toBe(0);
    expect(depleted).toHaveBeenCalledTimes(1);
  });

  it('no se puede curar estando en 0; reset restaura', () => {
    const h = new HealthSystem(3);
    h.damage(3);
    h.heal(1);
    expect(h.current).toBe(0);
    h.reset();
    expect(h.current).toBe(3);
  });
});
