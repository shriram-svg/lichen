/**
 * hud.js — HUD DOM updates (ui layer, DOM-touching).
 *
 * Owns the three monospace readouts (colonies / generation / coverage %)
 * plus the passive speed indicator. Reads derived stats only — never
 * reaches into engine internals.
 */

/**
 * Create a HUD updater bound to the #hud readout elements.
 *
 * @returns {{
 *   updateHud: (stats: {
 *     colonies: number,
 *     generation: number,
 *     coveragePercent: number,
 *     speed: number, // current multiplier (1 | 10 | 100)
 *   }) => void,
 * }}
 */
export function createHud() {
  const coloniesEl = document.getElementById("hud-colonies");
  const generationEl = document.getElementById("hud-generation");
  const coverageEl = document.getElementById("hud-coverage");
  const speedEl = document.getElementById("hud-speed");

  return {
    updateHud(stats) {
      coloniesEl.textContent = `colonies ${stats.colonies}`;
      generationEl.textContent = `generation ${stats.generation}`;
      coverageEl.textContent = `coverage ${stats.coveragePercent.toFixed(1)}%`;
      speedEl.textContent = `${stats.speed}x`;
    },
  };
}
