/**
 * input.js — click/keyboard handlers → engine API calls (ui layer, DOM-touching).
 *
 * Controls:
 *   click — canvas coords → grid coords → engine.seedAt (no-op on any
 *           non-empty cell; only EMPTY cells seed a new colony)
 *   S     — cycle speed multiplier 1x / 10x / 100x
 *   C     — engine.clear() (fresh void)
 */

/**
 * Bind input handlers to the canvas and document.
 *
 * @param {HTMLCanvasElement} canvas - the #field canvas.
 * @param {object} engine - engine from createEngine().
 * @param {{
 *   cellSize: number,               // px per cell, for coord conversion
 *   cycleSpeed: () => number,       // advance 1x→10x→100x→1x, returns new multiplier
 * }} controls - orchestration hooks provided by main.js.
 * @returns {void}
 */
export function bindInput(canvas, engine, controls) {
  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    // Scale-aware: CSS size may differ from the canvas pixel size.
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const x = Math.floor(px / controls.cellSize);
    const y = Math.floor(py / controls.cellSize);
    const maxX = Math.floor(canvas.width / controls.cellSize);
    const maxY = Math.floor(canvas.height / controls.cellSize);
    if (x < 0 || y < 0 || x >= maxX || y >= maxY) return;
    engine.seedAt(x, y); // returns null on any non-EMPTY cell — no-op by contract
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "s" || event.key === "S") {
      controls.cycleSpeed();
    } else if (event.key === "c" || event.key === "C") {
      engine.clear();
    }
  });
}
