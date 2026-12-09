/**
 * Vista del portal sobre los DATOS REALES del juego (src/data). Funciones
 * puras: el portal nunca copia a mano estadísticas, armas, enemigos ni
 * mundos; si el juego cambia, el portal cambia solo.
 *
 * Probado en tests/portal.test.js. No importa Phaser.
 */
import { CHARACTERS, CHARACTER_ORDER, getStatRatings, maxJumpHeight } from '../../src/data/characters.js';
import { ABILITIES } from '../../src/data/abilities.js';
import { WEAPONS, weaponDps } from '../../src/data/weapons.js';
import { ENEMY_TYPES, BOSS_TYPES } from '../../src/data/enemies/enemyTypes.js';
import { ENEMY_RANKS } from '../../src/data/enemies/enemyRanks.js';
import { WORLDS } from '../../src/data/progression/worlds.js';
import { LEVELS } from '../../src/data/levels/index.js';
import { ITEMS } from '../../src/data/items/index.js';
import { PHYSICS, TILE_SIZE } from '../../src/core/constants.js';
import { PET_PROFILES, ATTACK_LABELS, MOVEMENT_LABELS, FUTURE_BOSSES, WORLD_FRAGMENTS, WORLD_STORIES, WORLD_MECHANICS, WORLD_BANNERS } from '../content/catalog.js';
import { BUILD } from '../build.js';

export const STATUS = Object.freeze({
  available: { id: 'available', label: 'Disponible' },
  inProgress: { id: 'inProgress', label: 'En desarrollo' },
  next: { id: 'next', label: 'Próximamente' },
  planned: { id: 'planned', label: 'Planificado' },
});

const tiles = (px) => Math.round((px / TILE_SIZE) * 10) / 10;

// ─── Armas ──────────────────────────────────────────────────────────────

/** Alcance aproximado en tiles: hitbox (cuerpo a cuerpo) o recorrido del proyectil. */
export function weaponReachTiles(weapon) {
  if (weapon.kind === 'melee') return tiles(weapon.hitbox.offsetX + weapon.hitbox.width / 2);
  const { speed, lifeMs, returnAfterMs } = weapon.projectile;
  const travel = speed * ((returnAfterMs ?? lifeMs) / 1000);
  return tiles(travel);
}

export function weaponRange(weapon) {
  if (weapon.kind === 'melee') return { id: 'short', label: 'Corta distancia' };
  if (weapon.kind === 'boomerang') return { id: 'medium', label: 'Media distancia' };
  return { id: 'long', label: 'Larga distancia' };
}

const KIND_LABELS = { melee: 'Cuerpo a cuerpo', projectile: 'Proyectil', boomerang: 'Arrojadiza (vuelve)' };

export function weaponView(id) {
  const w = WEAPONS[id];
  const dps = weaponDps(w);
  return {
    id,
    name: w.name,
    owner: w.owner,
    ownerName: CHARACTERS[w.owner]?.name ?? '—',
    kind: w.kind,
    kindLabel: KIND_LABELS[w.kind] ?? w.kind,
    range: weaponRange(w),
    reachTiles: weaponReachTiles(w),
    damage: w.damage,
    attacksPerSecond: Math.round((1000 / w.cooldownMs) * 100) / 100,
    dps: Math.round(dps * 100) / 100,
    phases: { windupMs: w.windupMs, activeMs: w.activeMs, recoverMs: w.recoverMs },
    pierce: Boolean(w.projectile?.pierce),
    breaksWalls: Boolean(w.breaksWalls),
    evolution: w.evolution ?? null,
    image: `/portal/img/weapons/${id}.webp`,
  };
}

/** Todas las armas implementadas, de mayor a menor DPS. */
export function weaponList() {
  return Object.keys(WEAPONS).map(weaponView).sort((a, b) => b.dps - a.dps);
}

// ─── Personajes ─────────────────────────────────────────────────────────

const STAT_LABELS = { speed: 'Velocidad', jump: 'Salto', control: 'Control', power: 'Daño (arma)' };

/** Ratings 0..1 de movimiento (del juego) + daño relativo del arma. */
export function characterRatings(character) {
  const maxDps = Math.max(...Object.values(WEAPONS).map(weaponDps));
  const weapon = WEAPONS[character.weaponId];
  return { ...getStatRatings(character), power: weapon ? weaponDps(weapon) / maxDps : 0 };
}

/**
 * Fortalezas y debilidades DERIVADAS de los datos: el rating más alto y el
 * más bajo del roster, más rasgos del arma. Nada inventado.
 */
export function strengthsAndWeaknesses(id) {
  const all = CHARACTER_ORDER.map((cid) => [cid, characterRatings(CHARACTERS[cid])]);
  const mine = Object.fromEntries(all)[id];
  const strengths = [];
  const weaknesses = [];
  Object.keys(STAT_LABELS).forEach((stat) => {
    const values = all.map(([, r]) => r[stat]).sort((a, b) => a - b);
    const rank = values.indexOf(mine[stat]);
    if (mine[stat] >= values[values.length - 2]) strengths.push(`${STAT_LABELS[stat]} entre las más altas`);
    else if (rank <= 1) weaknesses.push(`${STAT_LABELS[stat]} entre las más bajas`);
  });
  const weapon = WEAPONS[CHARACTERS[id].weaponId];
  if (weapon?.breaksWalls) strengths.push('Su arma rompe paredes agrietadas');
  if (weapon?.projectile?.pierce) strengths.push('Su arma atraviesa enemigos');
  if (weapon?.kind !== 'melee') strengths.push('Ataca a distancia');
  if (weapon?.kind === 'melee' && weaponReachTiles(weapon) < 1.3) weaknesses.push('Alcance de ataque muy corto');
  return { strengths, weaknesses };
}

export function characterView(id) {
  const c = CHARACTERS[id];
  const ability = ABILITIES[c.abilityId];
  const weapon = c.weaponId ? weaponView(c.weaponId) : null;
  const ratings = characterRatings(c);
  const profile = PET_PROFILES[id] ?? {};
  return {
    id,
    name: c.name,
    species: c.description,
    role: c.role,
    personality: profile.personality ?? null,
    summary: profile.summary ?? null,
    ability: ability && {
      name: ability.name,
      description: ability.description,
      type: ability.type === 'passive' ? 'Pasiva' : 'Activa (Q)',
      cooldownS: ability.cooldownMs ? ability.cooldownMs / 1000 : null,
      charges: ability.maxCharges ?? null,
    },
    weapon,
    stats: Object.entries(STAT_LABELS).map(([key, label]) => ({ key, label, value: Math.round(ratings[key] * 100) / 100 })),
    raw: {
      maxSpeed: c.stats.maxSpeed,
      jumpTiles: tiles(maxJumpHeight(c, PHYSICS.GRAVITY_Y)),
    },
    ...strengthsAndWeaknesses(id),
    smallTunnels: ['alma', 'zulu', 'lilo'].includes(id),
    evolution: c.evolution ?? null,
    portrait: `/portal/img/pets/${id}-portrait.webp`,
    pose: `/portal/img/pets/${id}-pose.webp`,
  };
}

export const characterList = () => CHARACTER_ORDER.map(characterView);

// ─── Mundos ─────────────────────────────────────────────────────────────

/** Niveles de datos construidos (levelDataId que existe en data/levels). */
const isBuilt = (level) => Boolean(level.levelDataId && LEVELS[level.levelDataId]);

const builtCount = (world) => world.levels.filter(isBuilt).length;

/**
 * Estado de un mundo según sus niveles construidos: completo → disponible;
 * alguno → en desarrollo; ninguno → "próximamente" si es el primero sin
 * construir después de uno disponible (el siguiente en la fila), si no planificado.
 */
export function worldStatus(world) {
  const built = builtCount(world);
  if (built === world.levels.length) return STATUS.available;
  if (built > 0) return STATUS.inProgress;
  const index = WORLDS.indexOf(world);
  const previous = WORLDS[index - 1];
  if (previous && builtCount(previous) === previous.levels.length) return STATUS.next;
  return STATUS.planned;
}

/** Especies que aparecen en un nivel construido (sin repetir). */
function speciesInLevel(levelDataId) {
  const data = LEVELS[levelDataId];
  if (!data) return [];
  return [...new Set((data.enemies ?? []).map((e) => e.type))];
}

export function worldView(world) {
  const status = worldStatus(world);
  const builtBoss = BOSS_TYPES[world.bossId];
  const enemies = [...new Set(world.levels.filter(isBuilt).flatMap((l) => speciesInLevel(l.levelDataId)))];
  const fragment = WORLD_FRAGMENTS[world.id] ?? null;
  const minibosses = [...new Set(world.levels.filter(isBuilt).map((l) => LEVELS[l.levelDataId].boss?.type).filter(Boolean))]
    .filter((t) => t !== world.bossId && BOSS_TYPES[t]).map((t) => BOSS_TYPES[t].name);
  return {
    id: world.id,
    number: world.number,
    name: world.name,
    theme: world.theme,
    story: WORLD_STORIES[world.id] ?? null,
    mechanics: WORLD_MECHANICS[world.id] ?? [],
    banner: WORLD_BANNERS[world.id] ?? null,
    levelsBuilt: builtCount(world),
    minibosses,
    status,
    levels: world.levels.map((l) => ({
      id: l.id,
      number: l.number,
      name: l.name,
      built: isBuilt(l),
      difficulty: l.difficulty,
      bossLevel: Boolean(l.bossLevel),
    })),
    enemies: enemies.map((t) => ENEMY_TYPES[t]?.name ?? t),
    boss: builtBoss
      ? { name: builtBoss.name, title: builtBoss.title, built: true }
      : { name: FUTURE_BOSSES[world.bossId] ?? 'Por revelar', built: false },
    fragment: fragment && { ...fragment, item: fragment.itemId ? ITEMS[fragment.itemId]?.name ?? null : null },
  };
}

export const worldList = () => WORLDS.map(worldView);

// ─── Bestiario ──────────────────────────────────────────────────────────

/** Dónde aparece una especie o jefe: [{ world, level }]. */
export function appearances(typeId) {
  const out = [];
  WORLDS.forEach((world) => world.levels.filter(isBuilt).forEach((level) => {
    const data = LEVELS[level.levelDataId];
    const inEnemies = (data.enemies ?? []).some((e) => e.type === typeId);
    if (inEnemies || data.boss?.type === typeId) out.push({ world: world.name, level: `${world.number}-${level.number} ${level.name}` });
  }));
  return out;
}

const RANK_ORDER = ['normal', 'veteran', 'elite'];

function traitsOf(type) {
  const traits = [];
  traits.push(type.gravity ? 'Terrestre' : 'Volador');
  if (type.armor === 'front') traits.push('Blindaje frontal');
  if (type.stompable === 'recover') traits.push('Sólo se lo puede pisar mientras está aturdido');
  else if (type.stompable) traits.push('Se lo puede pisar');
  else traits.push('No se lo puede pisar');
  return traits;
}

function weaknessesOf(type) {
  const out = [];
  if (type.armor === 'front') out.push('Atacarlo por detrás o en su recuperación');
  if (type.stompable === 'recover') out.push('Esperar a que quede aturdido tras rodar');
  if (!type.gravity) out.push('Armas a distancia (Zulu, Manchis, Paloma)');
  out.push('Toda acción enemiga tiene aviso y una ventana de recuperación');
  return out;
}

export function enemyView(id) {
  const type = ENEMY_TYPES[id];
  const ranks = RANK_ORDER.filter((r) => type.patterns?.[r]).map((r) => {
    const pattern = type.patterns[r];
    return {
      id: r,
      label: ENEMY_RANKS[r].label,
      hp: ENEMY_RANKS[r].hp + (type.toughness ?? 0),
      movement: MOVEMENT_LABELS[pattern.movement?.id] ?? pattern.movement?.id ?? '—',
      attacks: (pattern.attacks ?? []).map((a) => ATTACK_LABELS[a.id] ?? a.id),
    };
  });
  return {
    id,
    name: type.name,
    category: 'enemy',
    categoryLabel: 'Enemigo',
    ranks,
    traits: traitsOf(type),
    weaknesses: weaknessesOf(type),
    damage: type.damage,
    appearances: appearances(id),
    image: `/portal/img/bestiary/${id}.webp`,
  };
}

export function bossView(id) {
  const boss = BOSS_TYPES[id];
  const rank = boss.rank ?? 'boss';
  return {
    id,
    name: boss.name,
    title: boss.title,
    category: rank,
    categoryLabel: ENEMY_RANKS[rank]?.label ?? 'Jefe',
    phases: boss.phases?.length ?? 1,
    phaseTitles: Object.values(boss.phaseTitles ?? {}),
    maxSummons: boss.maxSummons ?? 0,
    appearances: appearances(id),
    image: `/portal/img/bestiary/${id}.webp`,
  };
}

export function bestiary() {
  return {
    // Las ilusiones (copias del Caniche) son parte del jefe, no una especie.
    enemies: Object.keys(ENEMY_TYPES).filter((id) => !ENEMY_TYPES[id].illusion).map(enemyView),
    bosses: Object.keys(BOSS_TYPES).map(bossView),
  };
}

// ─── Resumen para la portada ────────────────────────────────────────────

const joinNames = (list) => (list.length <= 1 ? list.join('') : `${list.slice(0, -1).join(', ')} y ${list.at(-1)}`);

/**
 * Estado del proyecto DERIVADO de los datos: mundos completos, en desarrollo
 * y el siguiente. Reemplaza los textos fijos ("Mundo 1 jugable").
 */
export function projectStatus() {
  const views = WORLDS.map((w) => ({ world: w, status: worldStatus(w) }));
  const available = views.filter((v) => v.status.id === 'available').map((v) => v.world);
  const inProgress = views.filter((v) => v.status.id === 'inProgress').map((v) => v.world);
  const next = views.find((v) => v.status.id === 'next')?.world ?? null;
  const playable = [...available, ...inProgress];
  const numbers = playable.map((w) => w.number);
  const stage = playable.length
    ? `En desarrollo · ${numbers.length === 1 ? 'Mundo' : 'Mundos'} ${joinNames(numbers.map(String))} ${numbers.length === 1 ? 'jugable' : 'jugables'}`
    : 'En desarrollo';
  return {
    stage,
    version: BUILD.version,
    available: available.map((w) => ({ id: w.id, number: w.number, name: w.name })),
    inProgress: inProgress.map((w) => ({ id: w.id, number: w.number, name: w.name })),
    next: next && { id: next.id, number: next.number, name: next.name },
    playableLevels: WORLDS.flatMap((w) => w.levels.filter(isBuilt).map((l) => ({ id: l.id, world: w.number, number: l.number, name: l.name }))),
    /** Frase para la portada y los mundos: qué se puede jugar y qué sigue. */
    sentence: [
      available.length ? `${available.length === 1 ? 'Disponible completo' : 'Disponibles completos'}: ${joinNames(available.map((w) => w.name))}.` : '',
      inProgress.length ? `En desarrollo: ${joinNames(inProgress.map((w) => w.name))}.` : '',
      next ? `Próximamente: ${next.name}.` : '',
    ].filter(Boolean).join(' '),
  };
}

export function projectSummary() {
  const levels = WORLDS.flatMap((w) => w.levels);
  return {
    worldsAvailable: WORLDS.filter((w) => worldStatus(w).id === 'available').length,
    abilities: new Set(CHARACTER_ORDER.map((id) => CHARACTERS[id].abilityId)).size,
    worlds: WORLDS.length,
    levelsPlanned: levels.length,
    levelsBuilt: levels.filter(isBuilt).length,
    pets: CHARACTER_ORDER.length,
    weapons: Object.keys(WEAPONS).length,
    enemySpecies: Object.keys(ENEMY_TYPES).length,
    bossesBuilt: Object.keys(BOSS_TYPES).length,
  };
}
