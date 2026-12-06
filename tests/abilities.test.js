import { describe, it, expect } from 'vitest';
import { ABILITIES } from '../src/data/abilities.js';
import { CHARACTERS } from '../src/data/characters.js';
import { TRAINING_LEVEL } from '../src/data/levels/trainingLevel.js';

describe('habilidades (datos)', () => {
  it('cada personaje tiene una habilidad definida y todas son distintas', () => {
    const ids = Object.values(CHARACTERS).map((c) => c.abilityId);
    ids.forEach((id) => expect(ABILITIES[id], id).toBeDefined());
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('las asignaciones respetan CLAUDE.md §4', () => {
    expect(CHARACTERS.alma.abilityId).toBe('dash');
    expect(CHARACTERS.zulu.abilityId).toBe('scent');
    expect(CHARACTERS.lilo.abilityId).toBe('charge');
    expect(CHARACTERS.paloma.abilityId).toBe('command');
    expect(CHARACTERS.jumperWireEstanito.abilityId).toBe('doubleJump');
    expect(CHARACTERS.manchis.abilityId).toBe('purr');
    expect(CHARACTERS.poli.abilityId).toBe('climb');
  });

  it('las activas tienen cooldown; las cargas son enteros positivos', () => {
    Object.values(ABILITIES).forEach((a) => {
      expect(['active', 'passive']).toContain(a.type);
      if (a.type === 'active') expect(a.cooldownMs, a.id).toBeGreaterThan(0);
      if (a.maxCharges !== undefined) {
        expect(Number.isInteger(a.maxCharges) && a.maxCharges > 0).toBe(true);
      }
    });
  });

  it('el rastreo dura más de lo que tarda en avisar', () => {
    expect(ABILITIES.scent.params.revealMs).toBeGreaterThan(ABILITIES.scent.params.warnMs);
  });
});

describe('campo de entrenamiento', () => {
  const L = TRAINING_LEVEL;
  const inside = (o) => o.x >= 0 && o.x < L.widthTiles && o.y >= 0 && o.y < L.heightTiles;

  it('tiene un obstáculo por habilidad', () => {
    expect(L.hiddenPlatforms.length).toBeGreaterThan(0);  // Zulu
    expect(L.breakables.length).toBeGreaterThan(0);       // Lilo
    expect(L.gates.length).toBeGreaterThan(0);            // Paloma
    expect(L.receptors.length).toBeGreaterThan(0);        // Paloma
    expect(L.climbables.length).toBeGreaterThan(0);       // Poli
    expect(L.hazards.length).toBeGreaterThan(0);          // Manchis
  });

  it('cada receptor apunta a rejas que existen', () => {
    const gateIds = new Set(L.gates.map((g) => g.id));
    expect(gateIds.size).toBe(L.gates.length);
    L.receptors.forEach((r) => r.targets.forEach((t) => expect(gateIds.has(t), t).toBe(true)));
  });

  it('spawn, meta, checkpoints y carteles están dentro del mundo', () => {
    [L.spawn, L.goal, ...L.checkpoints, ...L.signs].forEach((p) => expect(inside(p), JSON.stringify(p)).toBe(true));
  });

  it('el túnel mide 1 tile: entran las salchichas y no el resto', () => {
    // Hitbox ≈ 85% del alto del dibujo (Pet.HITBOX_RATIO). Alturas de placeholder:
    const HEIGHTS = { dachshund: 18, dog: 24, cat: 22 };
    const hitbox = (c) => Math.round(HEIGHTS[c.placeholder.silhouette] * 0.85);
    const TUNNEL_PX = 16;
    ['alma', 'zulu', 'lilo'].forEach((id) => expect(hitbox(CHARACTERS[id]), id).toBeLessThan(TUNNEL_PX));
    ['paloma', 'jumperWireEstanito', 'manchis', 'poli'].forEach((id) => {
      expect(hitbox(CHARACTERS[id]), id).toBeGreaterThan(TUNNEL_PX);
    });
  });
});
