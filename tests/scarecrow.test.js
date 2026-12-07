import { describe, it, expect } from 'vitest';
import { BOSS_TYPES } from '../src/data/enemies/enemyTypes.js';
import { phaseForRatio, slamJump, leafFan, canSummon, summonX } from '../src/ai/scarecrowPatterns.js';

const boss = BOSS_TYPES.scarecrow;

describe('Espantapájaros Encantado', () => {
  it('tres fases: 100–65 %, 65–30 %, 30–0 %', () => {
    expect(boss.phases.map((p) => p.fromHpRatio)).toEqual([1, 0.65, 0.3]);
    expect(phaseForRatio(boss.phases, 1).id).toBe(1);
    expect(phaseForRatio(boss.phases, 0.66).id).toBe(1);
    expect(phaseForRatio(boss.phases, 0.65).id).toBe(2);
    expect(phaseForRatio(boss.phases, 0.31).id).toBe(2);
    expect(phaseForRatio(boss.phases, 0.3).id).toBe(3);
    expect(phaseForRatio(boss.phases, 0).id).toBe(3);
  });

  it('cada fase tiene aviso, recuperación y ataques definidos', () => {
    boss.phases.forEach((p) => {
      expect(p.windupMs).toBeGreaterThan(500);
      expect(p.recoverMs).toBeGreaterThanOrEqual(1400);
      p.sequence.flat().forEach((kind) => expect(['slam', 'swipe', 'leaves', 'wind', 'summon']).toContain(kind));
      p.sequence.flat().filter((k) => k !== 'summon').forEach((kind) => expect(p[kind], `${p.id}.${kind}`).toBeTruthy());
    });
    // La fase 1 sólo salta y golpea; la 2 suma proyectiles, viento e invocaciones.
    expect(new Set(boss.phases[0].sequence.flat())).toEqual(new Set(['slam', 'swipe']));
    expect(boss.phases[1].sequence.flat()).toEqual(expect.arrayContaining(['leaves', 'wind', 'summon']));
  });

  it('el salto cae donde apunta, sin salir de la arena', () => {
    const j = slamJump({ x: 100, targetX: 900, jumpVelocity: 380, gravity: 1100, minX: 50, maxX: 400 });
    expect(j.landX).toBe(400);
    expect(100 + j.vx * (j.flightMs / 1000)).toBeCloseTo(400);
  });

  it('abanico de hojas centrado en el jugador', () => {
    const fan = leafFan({ x: 0, y: 0, targetX: 100, targetY: 0, count: 3, spread: 0.3, speed: 100 });
    expect(fan).toHaveLength(3);
    expect(fan[1].vx).toBeCloseTo(100);
    expect(fan[1].vy).toBeCloseTo(0);
    expect(fan[0].vy).toBeCloseTo(-fan[2].vy);
  });

  it('nunca más de 2 invocaciones vivas, del lado opuesto al jugador', () => {
    expect(boss.maxSummons).toBe(2);
    expect(canSummon(1, 2)).toBe(true);
    expect(canSummon(2, 2)).toBe(false);
    expect(summonX({ bossX: 200, playerX: 100, minX: 0, maxX: 400 })).toBeGreaterThan(200);
    expect(summonX({ bossX: 390, playerX: 100, minX: 0, maxX: 400 })).toBeLessThanOrEqual(392);
  });
});
