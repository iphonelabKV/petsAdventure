import { describe, it, expect } from 'vitest';
import CheckpointSystem from '../src/systems/CheckpointSystem.js';

const SPAWN = { x: 10, y: 100 };
const POINTS = [{ x: 300, y: 100 }, { x: 100, y: 100 }, { x: 200, y: 80 }];

describe('CheckpointSystem', () => {
  it('sin checkpoints activados reaparece en el spawn', () => {
    const cp = new CheckpointSystem(SPAWN, POINTS);
    expect(cp.respawnPoint).toBe(SPAWN);
  });

  it('se activan al pasar su x, en orden', () => {
    const cp = new CheckpointSystem(SPAWN, POINTS);
    expect(cp.update(50)).toBe(-1);
    expect(cp.update(150)).toBe(0);
    expect(cp.respawnPoint.x).toBe(100);
  });

  it('saltear varios activa el más lejano alcanzado', () => {
    const cp = new CheckpointSystem(SPAWN, POINTS);
    expect(cp.update(250)).toBe(1);
    expect(cp.respawnPoint.x).toBe(200);
  });

  it('nunca retrocede', () => {
    const cp = new CheckpointSystem(SPAWN, POINTS);
    cp.update(350);
    cp.update(0);
    expect(cp.respawnPoint.x).toBe(300);
  });

  it('puede arrancar desde un checkpoint ya activado (reinicio)', () => {
    const cp = new CheckpointSystem(SPAWN, POINTS, 1);
    expect(cp.respawnPoint.x).toBe(200);
  });
});
