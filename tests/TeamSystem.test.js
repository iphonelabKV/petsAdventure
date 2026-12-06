import { describe, it, expect, vi } from 'vitest';
import TeamSystem from '../src/systems/TeamSystem.js';
import HealthSystem from '../src/systems/HealthSystem.js';

const ROSTER = ['alma', 'zulu', 'lilo'];

describe('TeamSystem', () => {
  it('valida roster y mascota inicial', () => {
    expect(() => new TeamSystem([], 'alma')).toThrow();
    expect(() => new TeamSystem(ROSTER, 'poli')).toThrow();
  });

  it('cambia de mascota y emite "changed"', () => {
    const team = new TeamSystem(ROSTER, 'alma');
    const changed = vi.fn();
    team.on('changed', changed);
    expect(team.switchTo('lilo', 0)).toBe(true);
    expect(team.activeId).toBe('lilo');
    expect(changed).toHaveBeenCalledWith({ previousId: 'alma', activeId: 'lilo' });
  });

  it('no cambia a la misma mascota ni a una desconocida', () => {
    const team = new TeamSystem(ROSTER, 'alma');
    expect(team.canSwitchTo('alma', 0)).toEqual({ ok: false, reason: 'same' });
    expect(team.canSwitchTo('poli', 0)).toEqual({ ok: false, reason: 'unknown' });
    expect(team.switchTo('poli', 0)).toBe(false);
    expect(team.activeId).toBe('alma');
  });

  it('respeta el cooldown entre cambios', () => {
    const team = new TeamSystem(ROSTER, 'alma', { switchCooldownMs: 300 });
    expect(team.switchTo('zulu', 1000)).toBe(true);
    expect(team.canSwitchTo('lilo', 1200).reason).toBe('cooldown');
    expect(team.switchTo('lilo', 1200)).toBe(false);
    expect(team.switchTo('lilo', 1300)).toBe(true);
  });

  it('el primer cambio no está bloqueado por cooldown', () => {
    const team = new TeamSystem(ROSTER, 'alma', { switchCooldownMs: 300 });
    expect(team.switchTo('zulu', 0)).toBe(true);
  });

  it('recorre el roster de forma circular', () => {
    const team = new TeamSystem(ROSTER, 'lilo');
    expect(team.neighbourId(1)).toBe('alma');
    expect(team.neighbourId(-1)).toBe('zulu');
    expect(team.idAt(1)).toBe('zulu');
    expect(team.idAt(9)).toBeNull();
  });

  it('cambiar de mascota no reinicia la vida compartida', () => {
    const health = new HealthSystem(3);
    const team = new TeamSystem(ROSTER, 'alma');
    health.damage(2);
    team.switchTo('zulu', 0);
    team.switchTo('lilo', 1000);
    expect(health.current).toBe(1);
  });
});
