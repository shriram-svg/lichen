/**
 * palette.js — pure color logic (render layer, DOM-free).
 *
 * Assigns each colony a distinct gray tone with subtle hue variation
 * (low-saturation HSL, hue jittered per colony, lightness in a mid-gray
 * band), provides the husk color (dark gray), and exports the single
 * accent color used for frontier cells only.
 */

import { ALIVE, FRONTIER, HUSK } from "../sim/grid.js";

/** The one accent color in the app: frontier (newest growth edge) cells only. */
export const FRONTIER_ACCENT = "#d4ff00";

/** Dark gray for HUSK (dead) cells. */
export const HUSK_COLOR = "#2a2a2a";

/**
 * Color for a colony's ALIVE cells: a distinct near-gray tone derived
 * deterministically from the colony id.
 *
 * @param {number} colonyId
 * @returns {string} CSS color string.
 */
export function colonyColor(colonyId) {
  // Golden-angle hue spread keeps successive ids visually distinct while the
  // low saturation / mid lightness bands keep every colony near-gray.
  const hue = (colonyId * 137.508) % 360;
  const sat = 6 + ((colonyId * 7) % 7); // 6–12% saturation — near-gray
  const light = 52 + ((colonyId * 13) % 20); // 52–71% — mid-gray band
  return `hsl(${hue.toFixed(1)}, ${sat}%, ${light}%)`;
}

/**
 * Resolve the paint color for a cell given its state and colony.
 *
 * @param {number} state    - EMPTY | ALIVE | FRONTIER | HUSK (see grid.js).
 * @param {number} colonyId - owning colony id (ignored for EMPTY/HUSK).
 * @returns {string} CSS color string (black for EMPTY).
 */
export function cellColor(state, colonyId) {
  if (state === FRONTIER) return FRONTIER_ACCENT;
  if (state === ALIVE) return colonyColor(colonyId);
  if (state === HUSK) return HUSK_COLOR;
  return "#000000";
}
