/**
 * grid.js — typed-array-backed cell grid (pure, sim core).
 *
 * Pure data structure holding per-cell colony id, state, and age.
 * No simulation rules live here; the engine operates on this structure.
 * Backing stores: Uint16Array (colony ids), Uint8Array (state),
 * Uint16Array (age) — a full-window grid at 3px cells is ~250k+ cells.
 */

/** Cell state constants. */
export const EMPTY = 0;
export const ALIVE = 1;
export const FRONTIER = 2;
export const HUSK = 3;

/**
 * Create a grid of width × height cells.
 *
 * @param {number} width  - grid width in cells.
 * @param {number} height - grid height in cells.
 * @returns {{
 *   width: number,
 *   height: number,
 *   get: (x: number, y: number) => {state: number, colony: number, age: number},
 *   set: (x: number, y: number, state: number, colony: number, age: number) => void,
 *   getState: (x: number, y: number) => number,
 *   getColony: (x: number, y: number) => number,
 *   neighbors: (x: number, y: number) => Array<[number, number]>, // in-bounds 8-neighborhood
 *   forEachCell: (fn: (x: number, y: number, state: number, colony: number) => void) => void,
 *   clear: () => void, // reset every cell to EMPTY
 * }}
 */
export function createGrid(width, height) {
  const size = width * height;
  const colonyArr = new Uint16Array(size);
  const stateArr = new Uint8Array(size);
  const ageArr = new Uint16Array(size);
  const idx = (x, y) => y * width + x;

  return {
    width,
    height,
    get(x, y) {
      const i = idx(x, y);
      return { state: stateArr[i], colony: colonyArr[i], age: ageArr[i] };
    },
    set(x, y, state, colony, age) {
      const i = idx(x, y);
      stateArr[i] = state;
      colonyArr[i] = colony;
      ageArr[i] = age;
    },
    getState: (x, y) => stateArr[idx(x, y)],
    getColony: (x, y) => colonyArr[idx(x, y)],
    neighbors(x, y) {
      const out = [];
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) out.push([nx, ny]);
        }
      }
      return out;
    },
    forEachCell(fn) {
      for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
          const i = y * width + x;
          fn(x, y, stateArr[i], colonyArr[i]);
        }
      }
    },
    clear() {
      colonyArr.fill(0);
      stateArr.fill(EMPTY);
      ageArr.fill(0);
    },
  };
}
