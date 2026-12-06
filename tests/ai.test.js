import { describe, it, expect } from 'vitest';
import StateMachine from '../src/ai/StateMachine.js';
import { planRootZones, freeGround, planSeeds, seedTargets } from '../src/ai/flowerPatterns.js';
import { BOSS_TYPES } from '../src/data/enemies/enemyTypes.js';

describe('StateMachine', () => {
  it('entra, sale y cambia por tiempo (next) o por lo que devuelve update', () => {
    const log = [];
    const ctx = { ready: false };
    const sm = new StateMachine(ctx, {
      idle: { enter: () => log.push('enter idle'), exit: () => log.push('exit idle'), duration: 100, next: 'warn' },
      warn: { update: (c) => (c.ready ? 'act' : null) },
      act: { duration: 50, done: () => ['idle', { duration: 10 }] },
    }, 'idle');
    sm.update(60);
    expect(sm.state).toBe('idle');
    sm.update(50);
    expect(sm.state).toBe('warn');
    sm.update(1000);
    expect(sm.state).toBe('warn');
    ctx.ready = true;
    sm.update(1);
    expect(sm.state).toBe('act');
    sm.update(50);
    expect(sm.state).toBe('idle');
    expect(sm.duration).toBe(10);
    expect(log).toEqual(['enter idle', 'exit idle', 'enter idle']);
  });

  it('duración como función del dueño y estado desconocido = error', () => {
    const sm = new StateMachine({ ms: 42 }, { a: { duration: (c) => c.ms } }, 'a');
    expect(sm.remaining).toBe(42);
    expect(() => sm.go('nada')).toThrow();
  });
});

describe('Flor Devoradora — ataques sin golpes inevitables', () => {
  const arena = { minX: 3248, maxX: 3680 };
  BOSS_TYPES.devouringFlower.phases.forEach((phase) => {
    it(`fase ${phase.id}: las raíces siempre dejan suelo libre, esté donde esté el jugador`, () => {
      for (let x = arena.minX; x <= arena.maxX; x += 8) {
        const zones = planRootZones({ playerX: x, ...arena, ...phase.roots });
        expect(zones.length).toBeGreaterThan(0);
        expect(freeGround(zones, arena.minX, arena.maxX)).toBeGreaterThanOrEqual(phase.roots.gap);
        for (let i = 1; i < zones.length; i++) {
          const gap = (zones[i].x - zones[i].w / 2) - (zones[i - 1].x + zones[i - 1].w / 2);
          expect(gap).toBeGreaterThanOrEqual(phase.roots.gap);
        }
      }
    });
  });

  it('las semillas caen donde marca el aviso (tx), dentro de la arena', () => {
    const targets = seedTargets({ playerX: 3480, ...arena, count: 4, spread: 40 });
    const seeds = planSeeds({ x0: 3580, y0: 542, groundY: 576, targets, vy: -300, gravity: 1100 });
    seeds.forEach((s, i) => {
      // Cerca de la Flor apuntan justo al objetivo; lejos, el alcance máximo
      // las acorta y el aviso marca ese punto real (nunca miente).
      expect(s.tx).toBeCloseTo(targets[i], 0);
      expect(s.x0 ?? 3580 + s.vx * s.flight).toBeDefined();
      expect(s.tx).toBeGreaterThanOrEqual(arena.minX);
      expect(s.tx).toBeLessThanOrEqual(arena.maxX);
    });
    const far = planSeeds({ x0: 3580, y0: 542, groundY: 576, targets: [3260], vy: -300, gravity: 1100 })[0];
    expect(far.tx).toBeCloseTo(3580 + far.vx * far.flight, 3);
  });
});
