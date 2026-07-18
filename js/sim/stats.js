/**
 * stats.js — derived metrics from grid + colony state (pure, sim core).
 *
 * Pure derivations only; kept separate so HUD logic never reaches into
 * engine internals. coverage counts ALIVE + FRONTIER + HUSK cells.
 */

import { EMPTY } from "./grid.js";

/**
 * Number of colonies currently alive.
 *
 * @param {object} colonies - registry from createColonies().
 * @returns {number}
 */
export function colonyCount(colonies) {
  return colonies.aliveColonies().length;
}

/**
 * Total engine steps since load/clear.
 *
 * @param {object} engine - engine from createEngine().
 * @returns {number}
 */
export function generation(engine) {
  return engine.generation();
}

/**
 * Percentage of the grid touched by growth: (alive + frontier + husk) / total.
 *
 * @param {object} grid - grid from createGrid().
 * @returns {number} percentage in [0, 100].
 */
export function coveragePercent(grid) {
  let touched = 0;
  grid.forEachCell((x, y, state) => {
    if (state !== EMPTY) touched += 1;
  });
  return (touched / (grid.width * grid.height)) * 100;
}
