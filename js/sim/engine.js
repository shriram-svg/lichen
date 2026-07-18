/**
 * engine.js — simulation stepper: growth / competition / aging (pure, sim core).
 *
 * The heart of the sim. Maintains the active-frontier set — the single source
 * of truth for both stepping and the FRONTIER render state. step() applies,
 * in order:
 *
 *   (a) growth — frontier cells stochastically claim adjacent EMPTY cells
 *       (probability shaped by neighbor count for organic DLA-like edges);
 *       newly-claimed cells become FRONTIER and join the set; a cell drops
 *       out of the set (reverting to plain ALIVE) once it has no empty
 *       neighbors left.
 *   (b) competition — wherever two rival colonies' ALIVE/FRONTIER cells are
 *       mutually adjacent, the shared border cells fight each step: rng
 *       weighted by local friendly-neighbor count picks a loser, and the
 *       losing cell dies directly to HUSK (no intermediate "contested" state).
 *   (c) aging — colonies accrue age; past their lifespan threshold, cells die
 *       center-outward (ascending distance-from-seed) leaving HUSK cells that
 *       block growth and never revive.
 *
 * Pure: takes rng as an injected dependency; never touches DOM or Math.random.
 */

import { EMPTY, ALIVE, FRONTIER, HUSK } from "./grid.js";

/**
 * Create a simulation engine over a grid and colony registry.
 *
 * @param {object} grid     - grid from createGrid().
 * @param {object} colonies - registry from createColonies().
 * @param {object} rng      - injected rng from createRng().
 * @returns {{
 *   seedAt: (x: number, y: number) => number | null, // new colony id, or null if cell not EMPTY
 *   step: () => void,          // advance one generation
 *   clear: () => void,         // reset grid, colonies, and generation to the fresh void
 *   generation: () => number,  // total steps since load/clear
 *   isFrontier: (x: number, y: number) => boolean, // membership in the active-frontier set
 * }}
 */
export function createEngine(grid, colonies, rng) {
  let gen = 0;
  const frontier = new Set(); // packed y*width+x — the active-frontier set
  const dying = new Map(); // colony id -> {cells: [[x,y],...] asc dist from seed, cursor}

  const key = (x, y) => y * grid.width + x;

  function friendlySupport(x, y, id) {
    let n = 0;
    for (const [nx, ny] of grid.neighbors(x, y)) {
      const s = grid.getState(nx, ny);
      if ((s === ALIVE || s === FRONTIER) && grid.getColony(nx, ny) === id) n += 1;
    }
    return n;
  }

  // Frontier cell with no room left reverts to plain ALIVE and leaves the set.
  function retire(x, y, id) {
    grid.set(x, y, ALIVE, id, grid.get(x, y).age);
    frontier.delete(key(x, y));
  }

  function killToHusk(x, y) {
    const id = grid.getColony(x, y);
    grid.set(x, y, HUSK, id, grid.get(x, y).age);
    frontier.delete(key(x, y));
    colonies.removeCell(id);
  }

  // (a) growth — frontier cells stochastically claim adjacent EMPTY cells.
  function growth() {
    for (const k of Array.from(frontier)) {
      const x = k % grid.width;
      const y = (k - x) / grid.width;
      const id = grid.getColony(x, y);
      const col = colonies.get(id);
      const empties = [];
      for (const [nx, ny] of grid.neighbors(x, y)) {
        if (grid.getState(nx, ny) === EMPTY) empties.push([nx, ny]);
      }
      if (empties.length === 0) {
        retire(x, y, id);
        continue;
      }
      if (!col || !col.alive) continue; // dying colonies stop expanding
      // DLA-like tip advantage: the more open space, the likelier the claim.
      if (rng.next() < col.growthRate * (empties.length / 8)) {
        const [nx, ny] = empties[rng.nextInt(empties.length)];
        grid.set(nx, ny, FRONTIER, id, Math.min(gen, 0xffff));
        frontier.add(key(nx, ny));
        colonies.addCell(id);
        if (empties.length === 1) retire(x, y, id);
      }
    }
  }

  // (b) competition — border duels; loser dies directly to HUSK.
  function competition() {
    for (const k of Array.from(frontier)) {
      if (!frontier.has(k)) continue; // killed earlier this pass
      const x = k % grid.width;
      const y = (k - x) / grid.width;
      if (grid.getState(x, y) !== FRONTIER) continue;
      const id = grid.getColony(x, y);
      for (const [nx, ny] of grid.neighbors(x, y)) {
        const s = grid.getState(nx, ny);
        if (s !== ALIVE && s !== FRONTIER) continue;
        const rival = grid.getColony(nx, ny);
        if (rival === id) continue;
        // Weighted by local friendly-neighbor count (Laplace-smoothed).
        const mine = friendlySupport(x, y, id);
        const theirs = friendlySupport(nx, ny, rival);
        if (rng.next() < (mine + 1) / (mine + theirs + 2)) killToHusk(nx, ny);
        else killToHusk(x, y);
        break; // at most one duel per cell per step
      }
    }
  }

  // (c) aging — past lifespan, cells die center-outward leaving HUSK.
  function startDying(id) {
    const col = colonies.get(id);
    colonies.markDead(id);
    const cells = [];
    grid.forEachCell((x, y, state, colony) => {
      if (colony === id && (state === ALIVE || state === FRONTIER)) cells.push([x, y]);
    });
    const d2 = (c) => (c[0] - col.seedX) ** 2 + (c[1] - col.seedY) ** 2;
    cells.sort((a, b) => d2(a) - d2(b)); // ascending distance-from-seed
    dying.set(id, { cells, cursor: 0 });
  }

  function aging() {
    for (const id of colonies.aliveColonies()) {
      const col = colonies.get(id);
      if (gen - col.birthGeneration >= col.lifespan) startDying(id);
    }
    for (const [id, d] of dying) {
      let budget = Math.max(1, Math.ceil((d.cells.length - d.cursor) * 0.02));
      while (budget > 0 && d.cursor < d.cells.length) {
        const [x, y] = d.cells[d.cursor];
        d.cursor += 1;
        const s = grid.getState(x, y);
        if ((s === ALIVE || s === FRONTIER) && grid.getColony(x, y) === id) {
          killToHusk(x, y);
          budget -= 1;
        }
      }
      if (d.cursor >= d.cells.length) dying.delete(id);
    }
  }

  return {
    seedAt(x, y) {
      if (grid.getState(x, y) !== EMPTY) return null;
      const id = colonies.create(x, y, gen);
      grid.set(x, y, FRONTIER, id, Math.min(gen, 0xffff));
      frontier.add(key(x, y));
      colonies.addCell(id);
      return id;
    },
    step() {
      gen += 1;
      growth();
      competition();
      aging();
    },
    clear() {
      grid.clear();
      colonies.reset();
      frontier.clear();
      dying.clear();
      gen = 0;
    },
    generation: () => gen,
    isFrontier: (x, y) => frontier.has(key(x, y)),
  };
}
