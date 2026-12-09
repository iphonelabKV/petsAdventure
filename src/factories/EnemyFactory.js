import { TILE_SIZE } from '../core/constants.js';
import { resolveEnemy, getBossType } from '../data/enemies/enemyTypes.js';
import Enemy from '../entities/enemies/Enemy.js';
import FlowerBoss from '../entities/enemies/FlowerBoss.js';
import ScarecrowBoss from '../entities/enemies/ScarecrowBoss.js';

/**
 * Factory de enemigos y jefes. Convierte una entrada de datos de nivel
 * (en tiles) en la entidad lista para usar:
 *
 *   enemies: [{ id, type, rank, x, y, range: [minX, maxX] }]
 *   boss:    { id, type, x, y, arena: [minX, maxX] }
 *
 * Un enemigo común es siempre `Enemy` configurado por datos (tipo + rango +
 * dificultad). Cada jefe tiene su clase propia, registrada por id de tipo:
 * para sumar el jefe de otro mundo basta con `registerBoss('<tipo>', ClaseDelJefe)`.
 */
const BOSS_CLASSES = new Map([
  ['devouringFlower', FlowerBoss],
  ['scarecrow', ScarecrowBoss],
  // Mismo patrón de fases del Espantapájaros, con arte y ataques propios por datos.
  ['mysticStag', ScarecrowBoss],
  ['liria', ScarecrowBoss],
  ['rootGuardian', ScarecrowBoss],
  ['krakor', ScarecrowBoss],
  ['abyssara', ScarecrowBoss],
  ['leviathor', ScarecrowBoss],
  ['crystalPoodle', ScarecrowBoss],
]);

export function registerBoss(typeId, BossClass) {
  BOSS_CLASSES.set(typeId, BossClass);
}

export function hasBossClass(typeId) {
  return BOSS_CLASSES.has(typeId);
}

const tileCenter = (t) => t * TILE_SIZE + TILE_SIZE / 2;

/** Crea un enemigo común. `manager` recibe sus avisos (EnemyManager). */
export function createEnemy(scene, spec, { difficulty, manager }) {
  const config = resolveEnemy(spec, difficulty);
  const feetY = (spec.y + 1) * TILE_SIZE;
  const [minX, maxX] = spec.range ?? [spec.x - 4, spec.x + 4];
  const y = config.gravity ? feetY : tileCenter(spec.y);
  const enemy = new Enemy(scene, {
    id: spec.id, x: tileCenter(spec.x), y, config, manager,
    range: { minX: tileCenter(minX), maxX: tileCenter(maxX) },
  });
  return enemy;
}

/** Crea el jefe de un nivel. */
export function createBoss(scene, spec, { difficulty, manager }) {
  const Boss = BOSS_CLASSES.get(spec.type);
  if (!Boss) throw new Error(`EnemyFactory: no hay clase de jefe para "${spec.type}"`);
  const [minX, maxX] = spec.arena;
  return new Boss(scene, {
    id: spec.id, x: tileCenter(spec.x), y: (spec.y + 1) * TILE_SIZE, type: getBossType(spec.type),
    arena: { minX: minX * TILE_SIZE + TILE_SIZE, maxX: maxX * TILE_SIZE }, manager, difficulty,
  });
}
