import { describe, it, expect, vi } from 'vitest';
import ObjectPool from '../src/utils/ObjectPool.js';

describe('ObjectPool', () => {
  const make = (opts = {}) => {
    let n = 0;
    return new ObjectPool({ create: () => ({ id: ++n, on: false }), reset: (o, v) => { o.on = true; o.v = v; }, release: (o) => { o.on = false; }, ...opts });
  };

  it('reutiliza objetos devueltos en lugar de crear nuevos', () => {
    const pool = make();
    const a = pool.acquire(1);
    pool.release(a);
    const b = pool.acquire(2);
    expect(b).toBe(a);
    expect(b.v).toBe(2);
    expect(pool.size.created).toBe(1);
  });

  it('llama reset al sacar y release al devolver', () => {
    const pool = make();
    const a = pool.acquire();
    expect(a.on).toBe(true);
    pool.release(a);
    expect(a.on).toBe(false);
  });

  it('ignora devoluciones dobles u objetos ajenos', () => {
    const pool = make();
    const a = pool.acquire();
    expect(pool.release(a)).toBe(true);
    expect(pool.release(a)).toBe(false);
    expect(pool.release({})).toBe(false);
    expect(pool.size.free).toBe(1);
  });

  it('descarta lo que excede el máximo de libres', () => {
    const discard = vi.fn();
    const pool = make({ max: 1, discard });
    const [a, b] = [pool.acquire(), pool.acquire()];
    pool.release(a);
    pool.release(b);
    expect(pool.size.free).toBe(1);
    expect(discard).toHaveBeenCalledWith(b);
  });

  it('releaseAll y clear vacían el pool', () => {
    const discard = vi.fn();
    const pool = make({ discard });
    pool.acquire(); pool.acquire();
    pool.releaseAll();
    expect(pool.size).toEqual({ free: 2, inUse: 0, created: 2 });
    pool.clear();
    expect(discard).toHaveBeenCalledTimes(2);
    expect(pool.size.free).toBe(0);
  });

  it('exige create()', () => {
    expect(() => new ObjectPool({})).toThrow();
  });
});
