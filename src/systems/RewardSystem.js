import InventorySystem from './InventorySystem.js';

/**
 * Recompensas: un único formato para misiones, cofres, jefes y niveles.
 *
 *   reward = { coins?, xp?, items?: { [itemId]: n } }
 *
 * `mergeRewards` las acumula (puro); `applyReward` las cobra sobre la partida:
 * monedas al tesoro, objetos al inventario. La experiencia se reparte aparte
 * (ProgressionSystem decide a qué mascotas), por eso aquí sólo se suma.
 */
export function emptyReward() {
  return { coins: 0, xp: 0, items: {} };
}

export function mergeRewards(...rewards) {
  return rewards.reduce((acc, r) => {
    if (!r) return acc;
    acc.coins += Math.max(0, Math.floor(r.coins ?? 0));
    acc.xp += Math.max(0, Math.floor(r.xp ?? 0));
    Object.entries(r.items ?? {}).forEach(([id, n]) => {
      acc.items[id] = (acc.items[id] ?? 0) + Math.max(0, Math.floor(n));
    });
    return acc;
  }, emptyReward());
}

/**
 * Cobra monedas y objetos (no guarda: lo hace quien llama).
 * Devuelve lo que se entregó de verdad (los objetos respetan su tope).
 */
export function applyReward(saveSystem, reward) {
  const r = mergeRewards(reward);
  saveSystem.data.coins += r.coins;
  const inventory = new InventorySystem(saveSystem);
  const items = {};
  Object.entries(r.items).forEach(([id, n]) => {
    const got = inventory.add(id, n);
    if (got) items[id] = got;
  });
  return { coins: r.coins, xp: r.xp, items };
}
