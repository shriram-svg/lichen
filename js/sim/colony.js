/**
 * colony.js — colony registry & lifecycle bookkeeping (pure, sim core).
 *
 * Tracks each colony's identity and per-colony data: seed position, birth
 * generation, trait jitter (growth rate, lifespan), live cell count, and
 * alive/dead status. Holds the seed point used for center-outward death
 * ordering. No grid mutation happens here.
 */

/**
 * Create an empty colony registry.
 *
 * @param {object} rng - injected rng used to jitter per-colony traits.
 * @returns {{
 *   create: (x: number, y: number, birthGeneration: number) => number, // new colony id
 *   get: (id: number) => {
 *     id: number,
 *     seedX: number,
 *     seedY: number,
 *     birthGeneration: number,
 *     growthRate: number,  // per-colony jitter
 *     lifespan: number,    // per-colony jitter, in generations
 *     cellCount: number,
 *     alive: boolean,
 *   },
 *   markDead: (id: number) => void,
 *   aliveColonies: () => number[], // ids of colonies still alive
 *   addCell: (id: number) => void,
 *   removeCell: (id: number) => void,
 *   reset: () => void,
 * }}
 */
export function createColonies(rng) {
  let registry = new Map();
  let nextId = 1;

  return {
    create(x, y, birthGeneration) {
      const id = nextId;
      nextId += 1;
      registry.set(id, {
        id,
        seedX: x,
        seedY: y,
        birthGeneration,
        growthRate: 0.35 + rng.next() * 0.4, // per-colony jitter
        lifespan: 400 + rng.nextInt(800), // generations, per-colony jitter
        cellCount: 0,
        alive: true,
      });
      return id;
    },
    get: (id) => registry.get(id),
    markDead(id) {
      const c = registry.get(id);
      if (c) c.alive = false;
    },
    aliveColonies() {
      const out = [];
      for (const c of registry.values()) if (c.alive) out.push(c.id);
      return out;
    },
    addCell(id) {
      const c = registry.get(id);
      if (c) c.cellCount += 1;
    },
    removeCell(id) {
      const c = registry.get(id);
      if (c) c.cellCount -= 1;
    },
    reset() {
      registry = new Map();
      nextId = 1;
    },
  };
}
