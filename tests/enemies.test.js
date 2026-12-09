import { describe, it, expect } from 'vitest';
import { ENEMY_TYPES, BOSS_TYPES, resolveEnemy } from '../src/data/enemies/enemyTypes.js';
import { ENEMY_RANKS, promoteRank } from '../src/data/enemies/enemyRanks.js';
import { resolveDifficulty } from '../src/data/progression/difficulty.js';
import { MOVEMENTS, ATTACKS } from '../src/ai/behaviors.js';

const normal = resolveDifficulty('world1', 'normal');

describe('Rangos', () => {
  it('existen los 5 rangos pedidos', () => {
    expect(Object.keys(ENEMY_RANKS)).toEqual(['normal', 'veteran', 'elite', 'miniboss', 'boss']);
  });

  it('la dificultad sube rangos comunes pero nunca pasa de élite ni toca jefes', () => {
    expect(promoteRank('normal', 1)).toBe('veteran');
    expect(promoteRank('veteran', 5)).toBe('elite');
    expect(promoteRank('miniboss', 2)).toBe('miniboss');
  });
});

describe('Especies', () => {
  it('cada rango común de cada especie tiene patrón y comportamientos existentes', () => {
    Object.values(ENEMY_TYPES).forEach((type) => {
      ['normal', 'veteran', 'elite'].forEach((rank) => {
        const pattern = type.patterns[rank];
        expect(pattern, `${type.id}.${rank}`).toBeTruthy();
        expect(MOVEMENTS[pattern.movement.id], `${type.id} movimiento ${pattern.movement.id}`).toBeTypeOf('function');
        pattern.attacks.forEach((a) => expect(ATTACKS[a.id], `${type.id} ataque ${a.id}`).toBeTypeOf('function'));
      });
    });
  });

  it('subir de rango agrega patrones (no sólo vida)', () => {
    Object.values(ENEMY_TYPES).forEach((type) => {
      const n = resolveEnemy({ type: type.id, rank: 'normal' }, normal);
      const e = resolveEnemy({ type: type.id, rank: 'elite' }, normal);
      const signature = (r) => JSON.stringify([r.movement, r.attacks.map((a) => a.id)]);
      expect(signature(e), type.id).not.toBe(signature(n));
      expect(e.attacks.length, type.id).toBeGreaterThan(0);
    });
  });

  it('la dificultad acorta avisos y acelera, además de promover', () => {
    const hard = resolveDifficulty('world1', 'hard');
    const base = resolveEnemy({ type: 'slime', rank: 'veteran' }, normal);
    const harder = resolveEnemy({ type: 'slime', rank: 'veteran' }, hard);
    expect(harder.rank).toBe('elite');
    expect(harder.speed).toBeGreaterThan(base.speed);
    const leap = harder.attacks.find((a) => a.id === 'leap');
    expect(leap.params.telegraphMs).toBeLessThan(ENEMY_TYPES.slime.patterns.elite.attacks[0].params.telegraphMs);
  });

  it('cada estado de animación apunta a poses existentes del atlas de su paquete', async () => {
    const { readFileSync } = await import('node:fs');
    const atlasFrames = (dir) => new Set(Object.keys(JSON.parse(readFileSync(`public/assets/${dir}/enemies.json`, 'utf8')).frames));
    const packs = { l2: atlasFrames('world1/level2'), l3: atlasFrames('world1/level3'), l4: atlasFrames('world2/level4'), l6: atlasFrames('world2/level6'), l7: atlasFrames('world3/level7'), l8: atlasFrames('world3/level8'), l9: atlasFrames('world3/level9'), l10: atlasFrames('world4/level10') };
    Object.values(ENEMY_TYPES).forEach((type) => {
      const frames = packs[type.pack ?? 'l2'];
      Object.entries(type.anims).forEach(([state, anim]) => {
        anim.frames.forEach((f) => expect(frames.has(`${type.id}_${f}`), `${type.id}.${state} → ${f}`).toBe(true));
      });
    });
  });

  it('todos los comunes tienen su ataque característico con aviso y recuperación', () => {
    Object.values(ENEMY_TYPES).forEach((type) => {
      const n = resolveEnemy({ type: type.id }, normal);
      const telegraphed = n.attacks.length ? n.attacks : [n.movement];
      telegraphed.forEach((a) => {
        const p = a.params;
        expect((p.telegraphMs ?? p.warnMs) > 0, `${type.id} aviso`).toBe(true);
      });
    });
  });

  it('nivel 2: vida ×1,15 redondeada y velocidad ×1,08, aplicadas una vez', () => {
    const garden = resolveDifficulty('world1', 'garden');
    const a = resolveEnemy({ type: 'slime', rank: 'elite' }, normal);
    const b = resolveEnemy({ type: 'slime', rank: 'elite' }, garden);
    expect(b.speed).toBeCloseTo(a.speed * 1.08);
    expect(b.hp).toBe(Math.max(a.hp, Math.round(a.hp * 1.15)));
    expect(b.damage).toBe(1);
  });

  it('Flor Devoradora: minijefe de 2 fases (la 2.ª al 50 %), alterna semillas y raíces', () => {
    const boss = BOSS_TYPES.devouringFlower;
    expect(boss.rank).toBe('miniboss');
    expect(boss.phases).toHaveLength(2);
    expect(boss.phases[1].fromHpRatio).toBe(0.5);
    const attacks = new Set(boss.phases[0].sequence.flat());
    expect([...attacks].sort()).toEqual(['roots', 'seeds']);
    // Fase 2: pausas más cortas pero siempre con ventana de vulnerabilidad.
    expect(boss.phases[1].idleMs).toBeLessThan(boss.phases[0].idleMs);
    expect(boss.phases[1].recoverMs).toBeGreaterThanOrEqual(1000);
    // Las raíces dejan huecos para esquivar.
    boss.phases.forEach((p) => expect(p.roots.gap).toBeGreaterThanOrEqual(40));
  });

  it('nivel 3: seis especies del molino con su comportamiento propio', () => {
    const mill = resolveDifficulty('world1', 'mill');
    const ids = ['armoredSlime', 'veteranCrow', 'armoredMole', 'strawPuppet', 'livingGear', 'millSpirit'];
    ids.forEach((id) => expect(ENEMY_TYPES[id]?.pack, id).toBe('l3'));
    const r = (type) => resolveEnemy({ type }, mill);
    expect(r('armoredSlime').armor).toBe('front');
    expect(r('veteranCrow').attacks[0].params.chain).toBe(2);
    expect(r('armoredMole').movement.id).toBe('burrow');
    expect(r('strawPuppet').attacks[0].id).toBe('swipe');
    expect(r('livingGear').attacks[0].id).toBe('roll');
    expect(r('livingGear').stompable).toBe('recover');
    expect(r('millSpirit').attacks[0].params.projectile).toBe('wisp');
    // Más duros que el jardín: la armadura de la babosa aguanta un golpe más.
    expect(r('armoredSlime').hp).toBeGreaterThan(resolveEnemy({ type: 'slime' }, resolveDifficulty('world1', 'garden')).hp);
  });
});
